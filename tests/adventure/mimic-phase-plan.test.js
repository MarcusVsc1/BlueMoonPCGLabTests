'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {pinPreBarrierFamilies:pinned}=require('../core/adventure-flow');
const root=path.resolve(__dirname,'../..'),load=n=>require(path.join(root,'model',n+'.js')),plain=x=>JSON.parse(JSON.stringify(x));
function unit(){const A=load('AdventureMimicPhasePlan'),R=load('AdventureRectangularRegion'),S=load('AdventurePuzzleSpatialSelector'),fixtures=require('./spatial-fixtures.json');
 const maps=fixtures.map((f,i)=>({id:i+1,descriptorId:'fixture-'+i,seed:String(f.seed),role:'optional',matrix:f.before,anchors:f.anchors,start:f.anchors[0],sources:{}})),before=JSON.stringify(maps),key=p=>`${p.x},${p.y}`;
 let strict=0;const I={structural:()=>({})},Placement={plan(m,o){const blocked=new Set((o.excludedCells||[]).map(key));assert((o.excludedCells||[]).every(p=>m[p.y][p.x]===0));strict++;const enemies=[];outer:for(let y=1;y<m.length-1;y++)for(let x=1;x<m[0].length-1;x++)if(m[y][x]===0&&!blocked.has(`${x},${y}`)){enemies.push({x,y,slot:0,kind:'morcego',cost:3});break outer;}return {enemies,rewards:[],budget:{spent:3*enemies.length}};}};
 const c=vm.createContext({BMAdventureContentPlacement:Placement,BMAdventureInfluence:I});vm.runInContext(fs.readFileSync(path.join(root,'model/AdventurePuzzleContentValidator.js'),'utf8'),c);let calls=0;
 function sample({room:r,entry,portal,level}){const tiles=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(x!==entry[0]||y!==entry[1])tiles.push([x,y]);const [wall,gate,trigger,spawn,objective,reward]=tiles;return {accepted:true,layout:{room:r,entrance:entry,portal,walls:[wall],gate,trigger,spawn,objective:{kind:'individual',mimic:[objective]},reward,mode:'direct',style:'sparse'},inputs:[{dx:1,dy:0,frames:1}],native:{passed:true,contacts:0,complete:1,reward},difficulty:{level},metrics:{}};}
 const D={R,S,C:c.BMAdventurePuzzleContentValidator,P:{plan:o=>++calls===1?{accepted:false,reason:'fixture-refusal',attempts:1,failures:{fixture:1}}:sample(o)}};const opts={maps,seed:'mimic-fixture',level:1,optionsFor:()=>({sources:{}}),body:{w:12,h:12,standardSpd:135},collision:{},dependencies:D};
 const a=A.create(opts);assert.equal(a.status,'planned');assert.equal(a.diagnostics.failures.length,1);assert.equal(a.internalEdits.length,2);assert(a.excludedCells.every(p=>a.matrix[p.y][p.x]===0));assert(a.content.every(v=>!v.missing.length&&v.retainedRewards));assert.equal(JSON.stringify(maps),before);assert(Object.isFrozen(a.layout));calls=0;assert.deepEqual(plain(A.create(opts)),plain(a));
 const bad=A.create({...opts,maxChecks:2,dependencies:{...D,P:{plan:()=>({accepted:false,reason:'fixture-refusal'})}}});assert.equal(bad.status,'refused');assert(!bad.matrix);assert.equal(bad.diagnostics.attempts.length,2);assert.equal(JSON.stringify(maps),before);
 const prepared=R.prepare(maps.find(m=>m.id===a.mapId).matrix,a.candidate,{margin:0,anchors:maps.find(m=>m.id===a.mapId).anchors});const malformed=sample({room:a.rect,entry:[a.candidate.door.inside.x,a.candidate.door.inside.y],portal:[a.candidate.door.x,a.candidate.door.y],level:1});malformed.layout.walls.push(malformed.layout.trigger);assert.equal(A.adapt(prepared,a.candidate,malformed).reason,'invalid-internal-layout');malformed.native.passed=false;assert.equal(A.adapt(prepared,a.candidate,malformed).reason,'invalid-native-certificate');assert.equal(A.policy.dimensions.length,36);return {fixtures:maps.length,syntheticMimicDependency:true,actualSpatialSelector:true,actualContentValidator:true,alternate:true,determinism:true,immutable:true,wallMaskRecomputed:true,strictChecks:strict,invalidLayoutRejected:true,invalidCertificateRejected:true,refusalNoCommit:true};}
function native(complete){const loader=require('../core/game-loader').createLoader(root),themes=['fortaleza','ruinas','cavernas','santuario'],seeds=complete?8:2,examples=[];for(let seed=1;seed<=seeds;seed++){const theme=themes[(seed-1)%4],difficulty=seed%2?1:3,c=loader(seed,12,true,`bmAdventureBudget=tactical&bmAdventureDifficulty=${difficulty}&bmAdventureTheme=${theme}`);const results=plain(vm.runInContext(`(()=>{const s=cena1,H=BMAdventurePhases,G=BMAdventureMapGenerator,M=BMAdventureMode,C=CollisionSystem,ck=(v,m)=>{if(!v)throw Error(m);};M.start(s);const graph=BMAdventureMapGraph.generate(String(s._bmAdventure.seed),'diverse'),old=s._bmAdventure.mapIndex,liveMap=s.map,enemyCount=s.spritesE.length,body={w:s.pc.w,h:s.pc.h,standardSpd:s.pc.standardSpd||135,collisionBox:{...s.pc.collisionBox},hurtBox:{...s.pc.hurtBox}};
 function snapshot(){const all=[];try{for(const n of graph.nodes){s._bmAdventure.mapIndex=n.id;const d=H.current(s);all.push({id:n.id,descriptor:JSON.stringify(d),matrix:G.matrix(d)});}}finally{s._bmAdventure.mapIndex=old;}return all;}
 const original=snapshot(),before=JSON.stringify(original),out=[];for(let level=1;level<=4;level++){const start=Date.now(),p=H.mimicPlan(s,level),ms=Date.now()-start;ck(p===H.mimicPlan(s,level),'cache');ck(JSON.stringify(snapshot())===before&&s.map===liveMap&&s.spritesE.length===enemyCount,'runtime alterado');if(p.status==='refused'){out.push({level,status:p.status,reason:p.reason,ms,diagnostics:p.diagnostics});continue;}ck(p.status==='planned'&&p.level===level&&p.mapId!==0&&p.mapId!==graph.exit,'mapa/nivel');ck(p.candidate.editPercent<=5&&p.candidate.combatLoss<=.3&&p.candidate.detour===0,'limites');const base=original.find(d=>d.id===p.mapId).matrix.map(r=>r.slice());for(const e of [...p.edits,...p.internalEdits]){ck(base[e.y][e.x]===e.from,'edicao');base[e.y][e.x]=e.to;}ck(JSON.stringify(base)===JSON.stringify(p.matrix),'matriz');ck(p.excludedCells.every(v=>p.matrix[v.y][v.x]===0),'mascara');ck(p.content.every(v=>!v.missing.length&&v.afterSpent>=v.baselineSpent&&v.retainedRewards),'conteudo');const replay=BMMimicCornerPlanner.replay(p.layout,p.inputs,C,body);ck(replay.passed&&replay.complete===1&&replay.contacts===0,'replay fisico');out.push({level,status:p.status,ms,map:p.mapId,rect:p.rect,tier:p.tier,editPercent:p.candidate.editPercent,combatLoss:p.candidate.combatLoss,internalWalls:p.internalEdits.length,layout:p.layout,inputs:p.inputs,native:replay,difficulty:p.difficulty,metrics:p.metrics,content:p.content,diagnostics:p.diagnostics,body});}return out;})()`,c,{timeout:600000}));examples.push({seed,theme,difficulty,results});}
 const accepted=examples.flatMap(x=>x.results).filter(x=>x.status==='planned');assert(accepted.length>0,'Nenhum Mimico certificado');return {seeds,byLevel:[1,2,3,4].map(level=>{const p=examples.flatMap(e=>e.results).filter(r=>r.level===level);return {level,accepted:p.filter(r=>r.status==='planned').length,refused:p.filter(r=>r.status==='refused').length,meanMs:p.reduce((n,v)=>n+v.ms,0)/p.length,maxMs:Math.max(...p.map(v=>v.ms))};}),descriptorsUnchanged:true,runtimeUnchanged:true,nativeReplay:accepted.length,examples};}
function passage(){
 const loadGame=require('../core/game-loader').createLoader(root,{preparation:'current'});
 const context=pinned(loadGame(1012,12,false,'bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync'));
 context.assert=assert;
 return vm.runInContext(`(()=>{
  const s=cena1,M=BMAdventureMode,C=CollisionSystem,R=BMAdventureMimicRuntime;
  const P=BMAdventurePlanningProtocol,material=BMAdventurePhaseMaterialization;
  const planner=BMAdventureMimicPassagePlan;
  let pkg,cfg,inputs;
  globalThis.BMAdventureMimicPassagePlan={create(options){
      const result=planner.create(options);
      if(result.status==='planned')inputs=options;
      return result;
  }};
  globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(plan,config,...args){
      pkg=plan;cfg=config;return material.prepareLocal(plan,config,...args);
  }};
  M.start(s);BMTestEnterDungeon(s);
  const entries=pkg.puzzles.registry.entries,entry=entries.find(e=>e.family==='mimic-passage'),p=entry.plan;
  assert.equal(entry.level,1);
  assert.equal(entries.filter(e=>e.family.startsWith('mimic')).length,1);
  assert(bmAdventureRewards().opportunities.some(r=>r.type==='skill-choice'));
  assert(!bmAdventureRewards().opportunities.some(r=>r.source===entry.id));
  const bad=structuredClone(pkg);
  bad.puzzles.registry.entries.find(e=>e.id===entry.id).plan.native.complete=0;
  assert.throws(()=>P.validatePackage(bad,cfg,0),/mimic native passage certificate/);
  const t=p.topology,up=t.portals.find(q=>q.side===t.entrySide).target,down=t.portals.find(q=>q.side!==t.entrySide).target;
  const pos=([x,y])=>{s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;C.sync(s.pc,s.map);};
  function go(target){
      for(const e of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(e))e.vidas=0;
      const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
      const x=s.map.cells.findIndex((column,i)=>column.some((cell,j)=>cell.tipo===0&&
          ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32)));
      const y=s.map.cells[x].findIndex((cell,j)=>cell.tipo===0&&
          ports.every(q=>Math.hypot(q.x-(x+.5)*32,q.y-(j+.5)*32)>32));
      pos([x,y]);M.stepPhase(s);
      assert(portal?.open,'portal '+target);
      Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
      assert(M.stepPhase(s));for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
      assert(!M.transitionActive(s));
  }
  assert.equal(s._bmAdventure.mapIndex,up);
  go(entry.mapId);
  const rec=R.record(s),exit=p.layout.exits[0];
  assert(rec.path&&!rec.item&&!rec.completed);
  assert(C.solid(s.map,...exit.portal,s.pc));
  const progress=()=>JSON.stringify([BMAdventureProgression.snapshot(s),BMAdventureUltimate.snapshot(s),bmAdventureRewards()]);
  pos(p.layout.portal);
  s.pc.onTP=false;
  const spd=rec.referenceSpeed,active=()=>rec.game?.status().active;
  const tick=(dx,dy,dt=1/60)=>{s.pc.vx=dx*spd;s.pc.vy=dy*spd;s.mover(dt);};
  for(const a of p.native.approach.slice(1)){
      for(const axis of ['x','y']){
          const goal=(a[axis==='x'?0:1]+.5)*32;
          let limit=100;
          while(!active()&&Math.abs(goal-s.pc[axis])>1e-6&&limit--){
              const dx=goal-s.pc[axis];tick(axis==='x'?Math.sign(dx):0,axis==='y'?Math.sign(dx):0,Math.min(1/60,Math.abs(dx)/spd));
          }
      }
      if(active())break;
  }
  assert(active(),JSON.stringify({pc:[s.pc.x,s.pc.y],state:rec.game?.status(),approach:p.native.approach,trigger:p.layout.trigger}));
  const before=progress();
  for(const {dx,dy,frames} of p.inputs)for(let j=0;j<frames&&!rec.completed;j++)tick(dx,dy);
  assert(rec.completed);
  assert.equal(progress(),before);
  assert.equal(s.map.cells[exit.portal[0]][exit.portal[1]].tipo,0);
  go(down);
  go(entry.mapId);
  assert.strictEqual(R.record(s),rec);
  assert(R.record(s).completed&&!C.solid(s.map,...exit.portal,s.pc));
  const certifiedLevels=[entry.level];
  for(const level of [2,3,4]){
      // Known N4 native layout seed for this geometry; the natural phase stays N1.
      const directed=planner.create({...inputs,level,seed:level===4?inputs.seed+':n4c':inputs.seed});
      assert.equal(directed.status,'planned',directed.reason);
      assert.equal(directed.difficulty.level,level);
      assert(directed.native.passed&&directed.native.complete===1);
      certifiedLevels.push(level);
  }
  return {seed:1012,mapId:entry.mapId,naturalLevel:entry.level,certifiedLevels,completion:true,revisit:true};
 })()`,context,{timeout:35000});
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--passage')?passage():
    {unit:unit(),...(process.argv.includes('--unit-only')?{}:{native:native(process.argv.includes('--complete'))})},null,2));
module.exports={unit,native};
