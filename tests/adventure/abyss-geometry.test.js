'use strict';
// 15H.2: geometric score (maneuvers + hairpins) and the directed N1/N2 bands of the Adventure abyss.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
require('../../model/AdventureAbyssPlan');
const {measure,bands}=globalThis.BMAdventureAbyssPlan,Native=require('../../utils/AbyssPathGenerator');
const Families=require('../../model/AdventurePuzzleFamilySelector');
const corner=require('./abyss-corner.test.js'),passage=require('./abyss-passage.test.js');

// ---- metric ----
const step={R:[1,0],L:[-1,0],D:[0,1],U:[0,-1]};
const walk=moves=>[...moves].reduce((p,m)=>{const q=p.at(-1);p.push({x:q.x+step[m][0],y:q.y+step[m][1]});return p;},[{x:0,y:0}]);
const cases=[ // moves, turns, maneuvers, hairpins
    ['RRRRR',0,0,0],['RRRDDD',1,1,0],
    ['RRDDRR',2,2,0],           // conventional turns, opposite senses, 2 steps apart
    ['RRRDRRR',2,1,0],          // single jog
    ['RRDRDD',3,1,0],           // short staircase
    ['RRDRDRDRDD',7,1,0],       // long staircase
    ['RRRDDLLL',2,2,1],         // hairpin
    ['RRRDDDLLL',2,2,0],        // same sense, 3 steps apart
    ['RRRDLLL',2,2,0],          // 1 step, same sense: never a staircase
    ['RRRDDLLLDDRRR',4,4,2],    // two hairpins
    ['RRRDRDRRDDLLL',6,3,1],    // staircase followed by a hairpin
];
const moved=(p,a,b,c,d)=>p.map(q=>({x:a*q.x+b*q.y,y:c*q.x+d*q.y}));
const symmetries=[[1,0,0,1],[0,-1,1,0],[-1,0,0,-1],[0,1,-1,0],[-1,0,0,1],[1,0,0,-1],[0,1,1,0],[0,-1,-1,0]];
function invariant(p){
    const expected=measure(p);
    for(const m of symmetries){assert.deepEqual(measure(moved(p,...m)),expected,'symmetry');assert.deepEqual(measure(moved(p,...m).reverse()),expected,'reversed');}
}
for(const [moves,turns,maneuvers,hairpins] of cases){
    assert.deepEqual(measure(walk(moves)),{cells:moves.length+1,turns,maneuvers,hairpins,score:maneuvers+hairpins},moves);
    invariant(walk(moves));
}
let native=0;
for(let seed=0;seed<40;seed++){const r=Native.generate({width:8,height:8,level:1,mode:'treasure',seed});if(r.ok){invariant(r.path);native++;}}
assert(native>30);
assert.deepEqual(bands,{1:[3,4],2:[4,7]});
const fits=(band,score)=>score>=bands[band][0]&&score<=bands[band][1];
assert.deepEqual([2,3,4,5,6,7,8].map(s=>fits(1,s)),[false,true,true,false,false,false,false]);
assert.deepEqual([2,3,4,5,6,7,8].map(s=>fits(2,s)),[false,false,true,true,true,true,false]);

// ---- real generation: bands, falls, revisit, chest, sync/Worker (inside the reused play flows) ----
// 15I.2B: walls reserve their depth before planning; seeds chosen again for the same scores.
const directed=(mode,band)=>`bmAdventurePlanning=sync&bmAdventureAbyss=${mode}&bmAdventureAbyssLevel=${band}`;
const family=mode=>mode==='passage'?'abyss-passage':'abyss';
function planned(seed,mode,band){
    const g=corner.start(seed,directed(mode,band));
    const entry=g.pkg.puzzles.registry.entries.find(e=>e.family===family(mode));
    return {...g,entry};
}
for(const [mode,band,seed,score] of [['1',1,33,3],['1',1,4,4],['1',2,2,4],['1',2,26,7],['passage',1,1,3],['passage',1,9,4],['passage',2,1,4],['passage',2,9,7]]){
    const {entry,cfg,pkg}=planned(seed,mode,band),p=entry.plan,label=`${family(mode)} N${band} seed ${seed}`;
    assert.equal(cfg.abyssBand,band,label);assert.equal(entry.level,band,label+': the published level is the geometric band (15H.5)');
    pkg.puzzles.registry.slots.forEach((slot,k)=>{const e=pkg.puzzles.registry.entries[k];if(e&&e!==entry)assert.equal(e.level,slot.fallback?1:Families.level(cfg.seed,0,slot.slot),label+': other slots keep their draw');});
    const {requestedLevel,attempts,...m}=p.geometry;
    assert.deepEqual({...m},{...measure(p.route)},label+': metadata');assert.equal(requestedLevel,band);assert(attempts>=1&&attempts<=24);
    assert.equal(m.score,score,label);assert(fits(band,m.score),label);assert(p.rect.w>=6&&p.rect.h>=6,label);
    assert.equal(JSON.stringify(planned(seed,mode,band).pkg),JSON.stringify(pkg),label+': deterministic');
    const out=(mode==='passage'?passage:corner).play(seed,directed(mode,band));assert(out,label);
    if(mode!=='passage')assert(out.chest,label+': chest');
    console.log(label,JSON.stringify(m));
}
// A package whose abyss lost or changed its requested level is refused.
for(const mode of ['1','passage']){
    const {c,pkg,cfg}=planned(mode==='1'?3:9,mode,1);
    for(const edit of [g=>delete g.geometry,g=>{g.geometry.requestedLevel=2;}]){
        const copy=JSON.parse(JSON.stringify(pkg)),e=copy.puzzles.registry.entries.find(v=>v.family===family(mode));
        edit(e.plan);copy.maps.find(v=>v.mapId===e.mapId).descriptor.abyssGeometry=e.plan;
        assert.throws(()=>c.BMAdventurePlanningProtocol.validatePackage(copy,cfg,0),/abyss geometry/);
    }
}
// No candidate in range: refused, never reclassified. The band is made impossible in the VM only.
{
    const source=fs.readFileSync(path.join(root,'model/AdventureAbyssPlan.js'),'utf8');assert(source.includes('[4,7]'));
    const loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
    for(const mode of ['1','passage']){
        const c=loader(mode==='1'?3:2,12,false,directed(mode,2));vm.runInContext(source.replace('[4,7]','[90,99]'),c);
        const real=c.BMAdventureAbyssPlan,results=[];let pkg;const M=c.BMAdventurePhaseMaterialization;
        const reasons=[],S=c.BMAdventurePuzzleSpatialSelector;
        c.BMAdventureAbyssPlan={...real,create(a){
            c.BMAdventurePuzzleSpatialSelector={...S,create(o){const x=S.create(o);return {...x,select(q){const out=x.select(q);
                for(const t of out.attempts)if(t.reason!=='arrival-clearance')reasons.push(t.reason);return out;}};}};
            const p=real.create(a);c.BMAdventurePuzzleSpatialSelector=S;results.push(p);return p;}};
        c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;return M.prepareLocal(p,k,...r);}};
        vm.runInContext('BMAdventureMode.start(cena1);BMTestEnterDungeon(cena1);',c);
        assert(results.length&&results.every(r=>r.status==='refused'),mode);
        assert(reasons.length&&reasons.every(r=>r==='geometry-out-of-band'),mode+': every candidate refused for its geometry');
        assert(pkg.puzzles.registry.entries.every(e=>!e.family.startsWith('abyss')),'the slot falls back to another family');
    }
}
// Without a directed abyss the parameter is ignored; only 1 and 2 exist.
const natural=corner.start(17,'bmAdventurePlanning=sync'),ignored=corner.start(17,'bmAdventurePlanning=sync&bmAdventureAbyssLevel=2');
assert(!('abyssBand' in ignored.cfg));assert.equal(JSON.stringify(ignored.pkg),JSON.stringify(natural.pkg));
assert.equal(natural.entry.plan.geometry.requestedLevel,natural.entry.level,'natural abyss carries its band (15H.5)');
assert.throws(()=>corner.start(3,directed('1',3)),/1 ou 2/);
console.log('abyss geometry: ok');
