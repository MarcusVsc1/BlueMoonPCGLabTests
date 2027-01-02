'use strict';
// 15M.1D.3: every phase offers an equipment, and a refused phase is planned again a limited number of times.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),load=require('../core/game-loader').createLoader(root,{preparation:'current'});
const Recovery=require('../../model/AdventurePlanningRecovery'),plain=v=>JSON.parse(JSON.stringify(v));
const game=(seed,before)=>{const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureTheme=fortaleza&bmAdventureDifficulty='+(1+seed%5));before?.(c);vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);return c;};
const rows=c=>plain(c.BMAdventureRewardRuntime.snapshot(c.s,{phase:0}).opportunities),treasure=r=>r.source.startsWith('encounter:');
const gear=c=>rows(c).filter(r=>r.category==='equipment');
// The treasure on its own map: offered, taken once, and never on another map.
function take(c,row){c.row=row;return plain(vm.runInContext(`(()=>{const R=BMAdventureRewardRuntime,run=s._bmAdventure,[x,y]=row.source.split(':')[1].split(',').map(Number),home=run.mapIndex,p={x,y};
 run.mapIndex=row.map;const added=R.addedTreasure(s),item=R.treasureEquipment(s,p),other=R.treasureEquipment(s,{x:x+1,y});s.estagio.sprites.push(item);s.incluirInimigos();
 const seen=()=>R.snapshot(s,{phase:0}).opportunities.find(o=>o.source===row.source&&o.map===row.map),out={id:item.props.equipmentId,other,added,offered:seen().available,free:R.canTakeEquipment(s,item)};
 R.acquired(s,item);R.acquired(s,item);out.taken=seen().acquired;out.again=R.canTakeEquipment(s,item);out.rows=R.snapshot(s,{phase:0}).opportunities.length;run.mapIndex=home;out.elsewhere=[R.treasureEquipment(s,p),R.addedTreasure(s).length];return out;})()`,c));}
const taken=(c,g)=>{const n=rows(c).length,q=take(c,g);assert.deepEqual({...q,added:undefined},{id:g.type,other:null,added:undefined,offered:1,free:true,taken:1,again:false,rows:n,elsewhere:[null,0]});return q;};

// Nothing in the plan is equipment: one optional-room treasure becomes it, a monetary one when there is any.
for(const [seed,money] of [[26,1],[10,0]]){
 const c=game(seed),all=rows(c),found=gear(c);assert.equal(found.length,1,'seed '+seed);assert(treasure(found[0]));
 assert.equal(all.filter(r=>treasure(r)&&r.category==='money').length,money,'the other treasures stay');
 assert(all.some(r=>r.category==='skill'));assert.deepEqual(rows(game(seed)),all,'determinism');assert.deepEqual(taken(c,found[0]).added,[]);
}
// A phase that already offers one keeps its rewards.
{const c=game(1);assert(gear(c).length>0&&!gear(c).some(treasure));}
// No optional-room treasure at all: a gray chest of its own, on reachable floor that it cannot close.
{
 const c=game(26,c=>{const R=c.BMAdventureRewardRuntime,M=c.BMAdventurePhaseMaterialization;c.BMAdventurePhaseMaterialization={...M,isPrepared:()=>true};
  c.BMAdventureRewardRuntime={...R,prepare:(s,p,...a)=>R.prepare(s,c.pkg={...p,record:id=>{const r=p.record(id);return {...r,encounter:{...r.encounter,rewards:[]}};}},...a)};});
 const [g,...more]=gear(c);assert(g&&!more.length);const [x,y]=g.source.split(':')[1].split(',').map(Number),m=c.pkg.permanentMatrix(g.map),{descriptor,encounter}=c.pkg.record(g.map);
 assert(!c.BMAdventurePhaseTopology.obstacleMaps(c.pkg).has(g.map)&&![c.pkg.graph.entry,c.pkg.arena?.mapId].includes(g.map));
 assert(c.pkg.puzzleIndex.all.every(({mapId,plan:{rect:r}})=>mapId!==g.map||x<r.x-1||y<r.y-1||x>r.x+r.w||y>r.y+r.h));
 for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)assert.equal(m[y+b][x+a],0);assert(c.BMAdventureInfluence.distance(m,descriptor.portals)[y][x]>=4);
 assert(encounter.enemies.every(e=>Math.abs(e.x-x)+Math.abs(e.y-y)>=3));assert.deepEqual(taken(c,g).added.map(p=>[p.x,p.y]),[[x,y]]);
}

// 15M.3.1: in F2 the additional equipment that was drawn and found no puzzle takes a treasure that is already there: gold first, then a heart.
// Without any, it is not delivered and no chest is made for it. F1 is left as it was.
{
 const S=require('../../model/AdventureRewardSelection');assert(!S.equipmentBudgets[0].convert&&S.equipmentBudgets[1].convert);
 const second=(seed,d,rewards)=>{const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventurePhase=2&bmAdventureDestination=cavernas&bmAdventureDifficulty=${d}`);
  if(rewards){const R=c.BMAdventureRewardRuntime,M=c.BMAdventurePhaseMaterialization;c.BMAdventurePhaseMaterialization={...M,isPrepared:()=>true};c.BMAdventureRewardRuntime={...R,prepare:(s,p,...a)=>R.prepare(s,{...p,record:id=>{const r=p.record(id);return {...r,encounter:{...r.encounter,rewards:rewards(r.encounter.rewards)}};}},...a)};}
  vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);return [c,plain(c.BMAdventureRewardRuntime.snapshot(c.s,{phase:1}).opportunities)];};
 const [c,all]=second(46,2),gears=all.filter(r=>r.category==='equipment'),[row]=gears.filter(treasure);assert.equal(c.BMAdventureRewardRuntime.equipmentPlan(c.s).target,2);assert.equal(gears.length,2);assert(row&&gears.filter(treasure).length===1);
 c.row=row;const got=plain(vm.runInContext(`(()=>{const R=BMAdventureRewardRuntime,run=s._bmAdventure,[x,y]=row.source.split(':')[1].split(',').map(Number);run.mapIndex=row.map;const added=R.addedTreasure(s).length,item=R.treasureEquipment(s,{x,y});s.estagio.sprites.push(item);s.incluirInimigos();R.acquired(s,item);R.acquired(s,item);return {id:item.props.equipmentId,added,taken:R.snapshot(s,{phase:1}).opportunities.find(o=>o.source===row.source&&o.map===row.map).acquired,level:R.equipmentPlan(s).offers[0].level};})()`,c));
 assert.deepEqual(got,{id:row.type,added:0,taken:1,level:0});
 const [,bare]=second(46,2,()=>[]);assert.equal(bare.filter(r=>r.category==='equipment').length,1);assert(!bare.some(treasure),'no chest of its own');
}

// The loop alone: the first attempt untouched, a limit, the causes told, and a programming error never tried again.
{
 const cfg={seed:'9',x:1},pkg={seed:'9'};assert.equal(Recovery.plan(cfg,c=>{assert.equal(c,cfg);return pkg;}),pkg);
 const seeds=[],no=c=>{seeds.push(c.seed);throw Recovery.refusal('sem lugar '+c.seed);};
 assert.throws(()=>Recovery.plan(cfg,no),e=>Recovery.exhausted(e.message)&&seeds.every(s=>e.message.includes('sem lugar '+s)));assert.deepEqual(seeds,['9','9:retry:1','9:retry:2','9:retry:3']);assert.equal(Recovery.ATTEMPTS,4);
 let n=0;assert.throws(()=>Recovery.plan(cfg,()=>{n++;throw TypeError('x');}),TypeError);assert.equal(n,1);
}
// The real planner, refused on purpose: recovered, validated, published and rewarded with the player's seed; the Worker's plan is the same.
const refuse=(c,times,seen=[])=>{const O=c.BMAdventureObstaclePackage;c.BMAdventureObstaclePackage={...O,create(cfg,...a){seen.push(cfg.seed);if(seen.length<=times)throw c.BMAdventurePlanningRecovery.refusal('recusa de teste');return O.create(cfg,...a);}};return seen;};
{
 let cfg,pkg;const c=game(7,c=>{refuse(c,2);const M=c.BMAdventurePhaseMaterialization;c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,q,live){pkg=p;cfg=q;return M.prepareLocal(p,q,live);}};});
 const told=plain(c.BMAdventurePhases.planningStatus(c.s).recovery);assert.deepEqual(told,{seed:'7',attempt:2,causes:['recusa de teste','recusa de teste']});
 assert.equal(c.s._bmAdventure.seed,'7');assert.equal(c.BMAdventurePhases.status(c.s).seed,'7');assert.equal(pkg.seed,'7:retry:2');assert(gear(c).length>0);
 const P=c.BMAdventurePlanningProtocol;for(const r of [{...told,attempt:1},{...told,attempt:4},{...told,seed:'8'},{...told,causes:[]}])assert.throws(()=>P.validatePackage({...pkg,recovery:r},cfg,0),'forged recovery');
 assert.throws(()=>{const {recovery,...bare}=pkg;P.validatePackage(bare,cfg,0);},/package identity/);
 const w=require('../../labs/cavernas/plan-node').load({lab:false});refuse(w,2);assert.equal(w.BMAdventurePlanningProtocol.encode(w.run(plain(cfg))),P.encode(pkg),'Worker and Sync');
}
// Every attempt refused: the gate stays shut with the reason, and nothing is planned again on the next touch.
{
 let seen;const c=load(7,12,false,'bmAdventurePlanning=sync&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3');seen=refuse(c,99);c.console={...console,error(){}};
 const steps=n=>vm.runInContext(`(()=>{for(let i=0;i<${n};i++){s._bmTimingStep=.1;BMAdventurePhases.advance(s,()=>{throw Error('mapa');});}return BMAdventureAntechamberRuntime.status(s);})()`,c);
 vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);',c);const shut=steps(60);assert(Recovery.exhausted(shut.error),String(shut.error));assert.equal(shut.phase,'closed');assert.equal(seen.length,4);
 const {gate}=c.BMAdventurePreparation.layout;c.s.pc.x=(gate.x+gate.w/2)*32;for(const y of [gate.y+1.2,gate.y+4,gate.y+1.2]){c.s.pc.y=y*32;steps(2);}assert(Recovery.exhausted(steps(1).error));assert.equal(seen.length,4,'never planned again');
}
console.log('phase guarantees: ok');
