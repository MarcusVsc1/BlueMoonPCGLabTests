'use strict';
// 15E.4E.1: ambient lava is terrain only, drawn apart from functional lava.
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
    const run=code=>vm.runInContext(code,c);run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    return {c,s:c.s,pkg,cfg,run};
}
for(const seed of [7,8,11]){
    const {c,s,pkg,cfg,run}=start(seed),A=c.BMAdventureMode,plan=pkg.environment.plan,[wet,...more]=plan.terrains,id=wet.mapId;
    assert(wet.mode==='spatial'&&!more.length,'one ambient lava map');
    assert(plan.boots===null&&!plan.mechanisms.length&&!pkg.environment.testOffers.length&&wet.target==null,'terrain only');
    assert(![pkg.graph.entry,pkg.graph.exit,pkg.extraPuzzle?.entry?.mapId,...pkg.puzzles.registry.entries.map(e=>e.mapId)].includes(id),'free map');
    assert(!c.BMAdventureRewardRuntime.snapshot(s,{phase:0}).opportunities.some(r=>/lava/.test(r.type+r.family)),'no lava reward');
    assert.equal(c.BMAdventureRewardRuntime.equipmentPlan(s).functional.length,0,'no equipment budget');
    assert.equal(workerPlan(cfg),JSON.stringify(pkg),'sync/Worker');
    // Dry floor joins every portal, enemy and reward.
    const m=pkg.maps.find(m=>m.mapId===id),lava=new Set(wet.cells.map(p=>p.x+','+p.y)),seen=new Set(),q=[m.descriptor.portals[0]];
    for(const p of q){const k=p.x+','+p.y;if(seen.has(k)||lava.has(k)||m.matrix[p.y]?.[p.x]!==0)continue;seen.add(k);for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])q.push({x:p.x+x,y:p.y+y});}
    for(const p of [...m.descriptor.portals,...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])])assert(seen.has(p.x+','+p.y),`seed ${seed}: isolated ${p.x},${p.y}`);
    const count=run('BMAdventurePhases.status(s).total'),visited=new Set();
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;};
    const go=target=>{const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
        put(-99,-99);A.stepPhase(s);put(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);return s._bmAdventure.mapIndex===target;};
    const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===id)return true;visited.add(here);calm();
        for(const p of A.phaseStatus(s).portals){if(p.target<0||p.target>=count||visited.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}
        return false;};
    assert(walk(),`seed ${seed}: route`);
    const tiles=()=>wet.cells.filter(p=>s.map.cells[p.x][p.y].tipo===5).length;
    assert.equal(tiles(),wet.cells.length,'realized');assert(!s.spritesO.some(o=>o.props.subtipo==='alavanca'),'no drain lever');
    // Fight a few seconds on the map with the lava present.
    for(let i=0;i<240;i++){s.pc.vidas=s.pc.maxVidas;s.passo(1/60);}
    const p=wet.cells[0],x=(p.x+.5)*32,y=(p.y+.5)*32;calm();put(x,y);s._bmLavaContact=null;const hp=s.pc.vidas;s.updateLavaTerrain(s.map.cells[p.x][p.y],.1);assert(s.pc.vidas<hp,'damage');
    const moved=tile=>{put((tile.x+.5)*32,(tile.y+.5)*32);s.pc.vx=60;s.pc.vy=0;const from=s.pc.x;run('CollisionSystem').move(s.pc,.05);return s.pc.x-from;};
    const dry=[...seen].map(k=>k.split(',').map(Number)).map(([x,y])=>({x,y})).find(t=>seen.has((t.x+1)+','+t.y));
    assert(moved(p)<moved(dry)*.99,'slower on lava');
    const away=A.phaseStatus(s).portals.find(p=>p.target>=0).target;assert(go(away)&&go(id),'revisit');assert.equal(tiles(),wet.cells.length,'persisted');
    console.log(`ok seed ${seed} map ${id+1}: ${wet.cells.length} tiles`);
}
// Its draw is F1 only and never replaces functional lava.
{
    const {c,pkg}=start(21);// 15I.2B: was 308, before the wall reserveassert.equal(pkg.environment.plan.terrains[0].mode,'optional');
    const P=c.BMAdventureObstacleSelectionPolicy;for(let i=0;i<50;i++)assert(!P.ambientLava({seed:String(i),phaseId:1}));
    assert.equal(c.BMAdventureLavaPhasePlan.appendAmbient(pkg),pkg,'functional lava wins');
}
console.log('lava ambient: ok');
