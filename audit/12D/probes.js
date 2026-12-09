'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'), source=f=>fs.readFileSync(path.join(root,f),'utf8');
const G=require('../../model/AdventureMapGenerator'), geometry=require('../../model/AdventureGeometry');
const phases=require('../../model/AdventurePhases'), T=require('../../model/AdventureThemeProfiles');
const I=require('../../model/AdventureInfluence'), B=require('../../model/AdventureEnemyBudget'), C=require('../../model/AdventureContentPlacement');
const graph=require('../../model/AdventureMapGraph');
const stats=arr=>{const a=[...arr].sort((x,y)=>x-y);return {n:a.length,min:a[0],median:a[Math.ceil(.5*a.length)-1],p95:a[Math.ceil(.95*a.length)-1],max:a.at(-1),mean:arr.reduce((s,v)=>s+v,0)/arr.length};};
const rawFields={}, comparisons={}, benchmarks={}, mutation=[], faults={};
const time=(key,fn)=>{const t=performance.now(),v=fn();(benchmarks[key]??=[]).push(performance.now()-t);return v;};
const floor=m=>m.flat().filter(v=>v===0).length;
// Instrument copies at module boundaries; the provider, partition and repair implementations are unchanged.
let alg;
const providers=Object.fromEntries(geometry.ids.map(k=>[k,(...args)=>{alg=k;return geometry.providers[k](...args);}]));
const instrumented={...geometry,providers,repair(m,anchors){
    const r=rawFields[alg]??={n:0,empty:0,fragmented:0,initialFloor:0,finalFloor:0,added:0};
    const old=floor(m),parts=geometry.components(m).length,count=geometry.repair(m,anchors),after=floor(m);
    r.n++;r.empty+=+(parts===0);r.fragmented+=+(parts>1);r.initialFloor+=old;r.finalFloor+=after;r.added+=after-old;
    return count;
}};
function standalone(file,dependencies){
    const mod={exports:{}};
    vm.runInNewContext(source('model/'+file+'.js'),{module:mod,require:id=>{assert(id in dependencies);return dependencies[id];}});
    return mod.exports;
}
const multi=standalone('AdventureGeometryMultiregion',{'./AdventureGeometry':instrumented,'./AdventureThemeProfiles':T});
function stream(seed){
    let n=G.hash(seed);return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n*max/4294967296);};
}
for(let seed=0;seed<256;seed++){
    const g=graph.generate(seed),node=g.nodes[1];
    const variants=Object.keys(T.catalog).map(theme=>{
        const P=phases({active:()=>true,theme:()=>theme}),s={_bmAdventure:{seed,mapIndex:1}};
        const d=P.current(s),m=P.matrix(d),raw=m.map(r=>r.slice());
        for(const e of d.generation.refinement.edits)raw[e.y][e.x]=6;
        return {m,raw,d};
    });
    for(let i=0;i<3;i++)for(let j=i+1;j<4;j++){
        const a=variants[i],b=variants[j],k=[node.size,a.d.generation.theme,b.d.generation.theme].join('/');
        const r=comparisons[k]??={n:0,identical:0,rawDiff:0,refinedDiff:0};
        const dist=(a,b)=>a.flat().reduce((s,v,i)=>s+Number(v!==b[i]),0);
        const changes=dist(a.m,b.m.flat());r.n++;r.identical+=+(changes===0);
        if(changes===0&&r.example===undefined)r.example=seed;
        const area=(a.d.columns-2)*(a.d.lines-2);r.rawDiff+=dist(a.raw,b.raw.flat())/area;r.refinedDiff+=changes/area;
    }
    const d=variants[seed%4].d;
    const reserved=[[1,1],[Math.floor(d.start.x/32),Math.floor(d.start.y/32)],[6,3],[11,8],...d.portals.filter(p=>p.x!==d.exit.x||p.y!==d.exit.y).map(p=>[p.x,p.y]),[d.exit.x,d.exit.y]];
    multi.compose('multiregion',d.columns,d.lines,label=>stream(`${seed}:${d.id}:multiregion:${label}`),reserved,T.get(d.generation.theme));
}
for(const [w,h] of [[20,14],[30,22],[60,44]]){
    for(let i=0;i<24;i++){
        const base={id:'bench',columns:w,lines:h,start:{x:112,y:208},exit:{x:w-3,y:h-3}};
        const prefix=`${w}x${h}/`;
        for(const alg of [...geometry.ids,'bsp-cellular','multiregion','multiregion-refined']){
            const d=time(prefix+alg,()=>G.generate(base,i,alg));
            if(alg!=='multiregion-refined')continue;
            const m=time(prefix+'matrix',()=>G.matrix(d)),sources={entries:[{x:1,y:1}],portals:[d.exit],exits:[d.exit]};
            const fields=time(prefix+'structural',()=>I.structural(m,sources));
            const encounter=time(prefix+'budget',()=>B.plan({seed:i,id:'bench',size:'large',role:'optional',difficulty:5}));
            time(prefix+'placement',()=>C.plan(m,{seed:i,id:'bench',role:'optional',sources,fields,encounter}));
        }
    }
}
// Counterexample to the exported connectivity predicate: the start is a wall.
const broken=[[6,6,6,6,6],[6,6,0,6,6],[6,6,6,6,6],[6,0,6,6,6],[6,6,6,6,6]];
faults.connected={m:broken,actual:G.connected(broken),components:geometry.components(broken).length};
// Check wall distance vs actual 3x3 footprint; a diagonal wall is inside the square.
const diagonal=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>+(x===0||y===0||x===6||y===6||x===2&&y===2)*6));
faults.diagonal={cell:[3,3],clearance:I.clearance(diagonal)[3][3],square3Free:false};
// Run an existing test against a mutated copy in memory. First verify the original case passes.
const load=require('../../tests/core/game-loader').createLoader(root);
const enemyTest=require('../../tests/adventure/enemy-budget.test');
const influenceTest=require('../../tests/adventure/influence.test');
enemyTest.native(root);
function mutated(name,file,from,to,test){
    const old=fs.readFileSync;let replacements=0;
    fs.readFileSync=function(f,...args){
        const s=old.call(this,f,...args);if(typeof s!=='string'||path.resolve(f)!==path.join(root,file))return s;
        assert(s.includes(from));replacements++;return s.replace(from,to);
    };
    let message=null;
    try{test();}catch(e){message=e.message.slice(0,380);}finally{fs.readFileSync=old;}
    assert(replacements>0);mutation.push({name,file,replacements,detected:message!==null,message});
}
mutated('bat speed 52 -> 5','model/AdventureCombat.js','e.vm=52','e.vm=5',()=>enemyTest.native(root));
mutated('wrong HP on budgeted enemies','model/AdventureCombat.js','e.maxVidas=p.hp','e.maxVidas=p.hp+(p.cost?1:0)',()=>enemyTest.native(root));
// A bad heat gradient can survive the VM smoke that only checks distance zero at sources.
mutated('no propagation beyond sources','model/AdventureInfluence.js','1-d[y][x]/radius','1-d[y][x]*radius',()=>influenceTest.native(root));
// Independent all-pairs oracle (Floyd-Warshall) on disconnected, non-enclosed rectangles.
let checked=0;
for(let seed=0;seed<32;seed++){
    const rand=stream(seed),w=6,h=5,m=Array.from({length:h},()=>Array.from({length:w},()=>rand(3)?0:6));m[0][0]=m[h-1][w-1]=0;
    const n=w*h,dist=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>{
        if(m[Math.floor(i/w)][i%w]||m[Math.floor(j/w)][j%w])return Infinity;
        return i===j?0:Math.abs(i%w-j%w)+Math.abs(Math.floor(i/w)-Math.floor(j/w))===1?1:Infinity;
    }));
    for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)dist[i][j]=Math.min(dist[i][j],dist[i][k]+dist[k][j]);
    const src=[{x:0,y:0},{x:w-1,y:h-1,strength:2}], heat=I.heat(m,src),d=I.distance(m,src);
    for(let j=0;j<n;j++){const y=Math.floor(j/w),x=j%w,nearest=Math.min(dist[0][j],dist[n-1][j]);
        assert.equal(d[y][x],Number.isFinite(nearest)?nearest:null);
        assert.equal(heat[y][x],m[y][x]?null:Math.max(0,1-dist[0][j]/5)+2*Math.max(0,1-dist[n-1][j]/5));checked++;
    }
}
// Demonstrate stale navigation after changing a tile on a real stage, only in the VM.
faults.changedTile=vm.runInContext(`(()=>{const s=cena1;BMAdventureMode.start(s);const l=BMAdventurePhases.influence(s).layers;
    const x=5,y=5;s.map.cells[x][y].tipo=6;const fresh=BMAdventurePhases.influence(s).layers;return {cell:[x,y],engineSolid:CollisionSystem.solid(s.map,x,y,s.pc),distance:fresh.entryDistance[y][x],sameMatrix:l.entryDistance===fresh.entryDistance};})()`,load(42,12));
// Search for RNG fallback and compare a full sequence, not a single coincident draw.
faults.seedOwners=[42,137,98765].map(seed=>vm.runInContext(`(()=>{const s=cena1;BMAdventureMode.start(s);const loot=[];
    for(let i=0;i<20;i++)loot.push(BMAdventureCombat.queueLoot(s,{vidas:0,props:{tipo:'npc'},x:80,y:80}));
    return {phaseSeed:BMAdventureMode.phaseStatus(s).seed,runSeed:s._bmAdventure.seed??null,loot};})()`,load(seed,12)));
fs.writeFileSync(path.join(__dirname,'probes.json'),JSON.stringify({rawFields,comparisons,benchmarksMs:Object.fromEntries(Object.entries(benchmarks).map(([k,v])=>[k,stats(v)])),faults,mutation,independentFieldCells:checked},null,2));
