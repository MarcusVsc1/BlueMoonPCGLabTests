'use strict';
// 15E.4F.2.1: natural arenas share the equipment budget and leave the ambient lava alone.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
function workerPlan(cfg){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){const file=path.join(root,'model',url.split('?')[0]);vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});}};
    c.importScripts('AdventurePlanningWorker.js');c.input=JSON.stringify(cfg);
    return vm.runInContext('JSON.stringify(BMAdventurePhasePuzzles.planPhase(JSON.parse(input),BMAdventurePuzzleNative.dependencies()))',c,{timeout:120000});
}
function start(seed){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync');let pkg,cfg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;cfg=k;return M.prepareLocal(p,k,...r);}};
    vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);
    return {c,s:c.s,pkg,cfg};
}
const kinds=new Set();let arenas=0,alone=0,shared=0,checked=0;
for(let seed=1;seed<=40;seed++){
    const g=start(seed),{c,s,pkg}=g,R=c.BMAdventureRewardRuntime,plan=R.equipmentPlan(s),rows=R.snapshot(s,{phase:0}).opportunities;
    const own=plan.offers.filter(o=>o.family==='arena');
    assert(plan.offers.length+plan.functional.length<=plan.target,`seed ${seed}: budget`);
    assert(rows.some(r=>r.category==='skill'),`seed ${seed}: skill minimum`);
    if(!pkg.arena){assert.equal(own.length,0,`seed ${seed}: offer without arena`);continue;}
    arenas++;const a=pkg.arena;
    for(const e of a.enemies){kinds.add(e.kind);assert(!e.variantId,`seed ${seed}: no elite in the arena`);}
    assert(!a.directed);assert.equal(own.length,1,`seed ${seed}: one equipment per arena`);
    assert.equal(rows.filter(r=>r.family==='arena').length,1);assert.equal(rows.filter(r=>r.map===a.mapId&&r.family==='arena')[0].category,'equipment');
    plan.offers.length>1?shared++:alone++;
    assert(![pkg.graph.entry,pkg.extraPuzzle.entry?.mapId,...c.BMAdventurePhaseTopology.obstacleMaps(pkg),...pkg.puzzles.registry.entries.map(e=>e.mapId)].includes(a.mapId),`seed ${seed}: free map`);
    if(checked<6){checked++;
        assert.equal(workerPlan(g.cfg),JSON.stringify(pkg),`seed ${seed}: sync/Worker`);
        assert(c.BMAdventurePlanningProtocol.validatePackage(pkg,g.cfg,0));
        for(const bad of [{...pkg,arena:{...a,mapId:pkg.graph.entry}},{...pkg,arena:{...a,enemies:a.enemies.slice(1)}}])
            assert.throws(()=>c.BMAdventurePlanningProtocol.validatePackage(bad,g.cfg,0),`seed ${seed}: tampered arena`);
    }
}
// 15K.4A.2.1: the six common species are eligible for the arena of a normal partida.
assert.deepEqual([...kinds].sort(),['caveira','diabinho','escudeiro','morcego','necromante','ogro']);
assert(arenas>=10&&alone>0&&shared>0,`coverage ${arenas}/${alone}/${shared}`);
console.log(`arena natural: ok (${arenas}/40, alone ${alone}, with puzzle ${shared})`);
