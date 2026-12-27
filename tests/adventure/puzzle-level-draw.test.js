'use strict';
// 15H.5: each F1 puzzle vacancy draws its own level (75/25); a drawn N2 becomes N1 only after every family refused.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const S=require('../../model/AdventurePuzzleFamilySelector'),P=require('../../model/AdventurePlanningProtocol');
const Sokoban=require('../../model/AdventureSokobanPlan'),Maze=require('../../model/AdventureMazePhasePlan');
const {createLoader}=require('../core/game-loader'),{workerPlan}=require('./barrier-phase-plan.test.js');
const load=createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});

function policy(){
    const expected=[{1:.75,2:.25},{1:.4,2:.6},{2:1},{2:.75,3:.25},{2:.4,3:.6},{3:1},{3:.75,4:.25},{3:.4,4:.6},{4:1}];
    expected.forEach((row,phase)=>{
        const seen={};for(let seed=1;seed<=4000;seed++){const level=S.level(String(seed),phase,1);seen[level]=(seen[level]??0)+1/4000;}
        assert.deepEqual(Object.keys(seen),Object.keys(row),'F'+(phase+1));
        for(const level in row)assert(Math.abs(seen[level]-row[level])<.03,'F'+(phase+1)+' N'+level+' '+seen[level]);
    });
    assert.equal(S.level('7',0,'extra'),S.level('7',0,'extra'));
    assert.throws(()=>S.level('1',9,1));
}

function phase(seed,query='bmAdventurePlanning=sync'){
    const c=load(seed,12,false,query),material=c.BMAdventurePhaseMaterialization;let pkg,cfg;
    c.BMAdventurePhaseMaterialization={...material,prepareLocal(p,k,...rest){pkg=p;cfg=k;return material.prepareLocal(p,k,...rest);}};
    vm.runInContext('BMAdventureMode.start(cena1);BMTestEnterDungeon(cena1);',c);
    return {c,pkg,cfg:JSON.parse(JSON.stringify(cfg)),history:JSON.parse(vm.runInContext('JSON.stringify(bmAdventureRewards().opportunities)',c))};
}
// Every vacancy with the level it was drawn and what it published.
const vacancies=(cfg,pkg)=>[...pkg.puzzles.registry.slots.map((s,i)=>({key:s.slot,record:s,entry:pkg.puzzles.registry.entries[i]??null})),
    ...(pkg.extraPuzzle?[{key:'extra',record:pkg.extraPuzzle,entry:pkg.extraPuzzle.entry??null}]:[])].map(v=>({...v,drawn:S.level(cfg.seed,0,v.key)}));
const validate=(pkg,cfg)=>P.validatePackage(P.copy(pkg),P.configuration(cfg),pkg.phaseId);

// Seeds taken from the 100-seed measurement: mixed levels, double N2, N2 extra corner, N2 passages, both abyss widths.
function natural(){
    const seen=new Set();
    for(const seed of [36,57,75,85,98]){
        const {pkg,cfg,history}=phase(seed);
        assert.equal(cfg.naturalLevel,0,'natural F1 draws');
        const published=[];
        for(const {key,record,entry,drawn} of vacancies(cfg,pkg)){
            if(!entry)continue;
            const p=entry.plan,where=`seed ${seed} slot ${key} ${entry.family}`;
            assert.equal(entry.level,record.fallback?1:drawn,where+': drawn level');
            assert.equal(p.level,entry.level,where+': certified level');
            if(entry.family==='sokoban')assert(Sokoban.meets(p.boardPlan.analysis,entry.level),where);
            if(entry.family.startsWith('maze'))assert(Maze.meets(Maze.measure(p.rect,p.matrix,p.route),entry.level),where);
            if(entry.family.startsWith('abyss')){
                const [low,high]=entry.level===1?[3,4]:[4,7];
                assert(p.geometry.score>=low&&p.geometry.score<=high,where+': score '+p.geometry.score);
                assert.equal(p.surfaceWidth,entry.level===1?32:24,where+': width');
                seen.add('abyss'+entry.level);
            }
            for(const reward of history.filter(r=>r.source===entry.id)){
                assert(!entry.family.endsWith('-passage'),where+': a passage has no reward');
                assert.equal(reward.level,entry.level,where+': reward level');
                if(reward.category==='consumable'){assert.equal(reward.quantity,entry.level,where+': potions');seen.add('potion'+entry.level);}
            }
            published.push(entry);
            if(entry.level===2){if(entry.family.endsWith('-passage'))seen.add('passageN2');if(key==='extra')seen.add('extraN2');
                if(entry.family==='sokoban')seen.add('sokobanN2');if(entry.family.startsWith('maze'))seen.add('mazeN2');}
        }
        if(new Set(published.map(e=>e.level)).size===2)seen.add('mixed');
        if(published.filter(e=>e.level===2).length>=2)seen.add('doubleN2');
        assert.equal(JSON.stringify(phase(seed).pkg),JSON.stringify(pkg),`seed ${seed}: determinism`);
        assert.equal(workerPlan(cfg),JSON.stringify(pkg),`seed ${seed}: sync/Worker`);
        assert(validate(pkg,cfg));
    }
    for(const need of ['mixed','doubleN2','extraN2','passageN2','sokobanN2','mazeN2','abyss1','abyss2'])assert(seen.has(need),'sample lost '+need);
    return [...seen].sort();
}

// The receiver refuses a level the draw did not allow.
function forged(){
    const {pkg,cfg}=phase(85),entries=pkg.puzzles.registry.entries,one=entries.findIndex(e=>e.level===1);
    const raised=structuredClone(pkg);raised.puzzles.registry.entries[one].level=2;
    assert.throws(()=>validate(raised,cfg),/registry identity/);
    const excuse=structuredClone(pkg);excuse.puzzles.registry.slots[one].fallback={from:2,attempts:excuse.puzzles.registry.slots[one].attempts};
    assert.throws(()=>validate(excuse,cfg),/level fallback/);
    return true;
}

// No family certifies N2: every drawn N2 is published as N1, never labelled N2.
function fallback(){
    const {c,cfg}=phase(85);
    c.input=JSON.stringify(cfg);
    const pkg=vm.runInContext(`(()=>{const deps=BMAdventurePuzzleNative.dependencies(),only={...deps};
        for(const [name,m] of Object.entries(deps))if(/Plan$/.test(name)&&typeof m?.create==='function')
            only[name]={...m,create:a=>a.level===2?{status:'refused',reason:'test-no-n2'}:m.create(a)};
        return BMAdventurePhasePuzzles.planPhase(JSON.parse(input),only);})()`,c,{timeout:120000});
    let used=0;
    for(const {key,record,entry,drawn} of vacancies(cfg,pkg)){
        if(entry){assert.equal(entry.level,1,'slot '+key);assert.equal(entry.plan.level,1);}
        assert.equal(!!record.fallback,drawn===2,'slot '+key+': fallback record');
        if(record.fallback){used++;assert(record.fallback.attempts.some(a=>a.variants.some(v=>v.reason==='test-no-n2')));}
    }
    assert(used>0);assert(validate(pkg,cfg));
    return used;
}

// An explicit level is still forced on every vacancy, without a draw or a fallback.
function forced(){
    for(const level of [1,2]){
        const {pkg,cfg}=phase(85,`bmAdventurePlanning=sync&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}`);
        assert.equal(cfg.naturalLevel,level);
        for(const e of pkg.puzzles.registry.entries)assert.equal(e.level,level);
        assert(pkg.puzzles.registry.slots.every(s=>!s.fallback));assert(validate(pkg,cfg));
    }
    return true;
}

if(require.main===module){policy();console.log(JSON.stringify({policy:true,natural:natural(),forged:forged(),fallbackSlots:fallback(),forced:forced()}));}
