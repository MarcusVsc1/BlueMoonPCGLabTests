/* Offline native composition. All physical geometry comes from the existing
 * family planners. No publication or scene hooks. Whole-map separation first. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(n=>c?require('./'+n):root['BM'+n]);if(c)module.exports=api;else root.BMAdventureObstacleJointPlan=api;})(globalThis,function(get){'use strict';
const ck=(v,m)=>{if(!v)throw Error('Joint obstacle draft: '+m);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,sorted=s=>[...s].sort((a,b)=>a-b);
function spec(ids,B){ck(Array.isArray(ids)&&ids.length<=3&&ids.every(id=>typeof id==='string'&&Object.hasOwn(B.catalog,id)&&id!=='none'),'candidate');const ds=ids.map(id=>B.catalog[id]);ck(new Set(ds.map(d=>d.family)).size===ds.length,'duplicate family');return ds.sort((a,b)=>['lava','key-door','lever'].indexOf(a.family)-['lava','key-door','lever'].indexOf(b.family));}
function lavaMaps(v){if(!v)return new Set();const p=v.plan;return new Set([...p.terrains.map(t=>t.mapId),...(p.boots?[p.boots.mapId]:[]),...v.testOffers.map(o=>o.mapId),...p.mechanisms.map(m=>m.mapId)]);}
function doorsOf(d){return d?(d.doors??[d.door]):[];}
function doorMaps(d){return new Set(doorsOf(d).flatMap(o=>[o.mountMap,o.targetMap,o.keyMap]));}
function doorContract(d,g){if(!d)return null;const doors=doorsOf(d);return {obstacles:doors.map(o=>({id:o.id,family:'key-door',at:o.keyMap,edge:o.edge})),requiredNodes:g.nodes.map(n=>n.id),requirements:d.requirements??[{id:'door_required',target:doors[0].targetComponent,scope:'physical',withoutActions:[doors[0].id+':open']}]};}
function candidate(pkg,ds){const P=get('AdventurePhaseTopology'),C=get('AdventureObstacleContract'),J=get('AdventureObstacleComposition'),L=get('AdventureLeverPhasePlan'),Local=get('AdventureLocalObstaclePlan'),V=get('AdventureLavaPhasePlan'),K=get('AdventureKeyDoorPlan'),Pair=get('AdventureKeyDoorComposition');const entries=pkg.puzzles.registry.entries,top=P.validateRegistry(pkg.graph,pkg.maps,entries),g=top.projected,overlays={},byFamily=new Map(ds.map(d=>[d.family,d]));const refused=(reason,detail={})=>({status:'refused',reason,detail});
 const lava=byFamily.get('lava');if(lava){const r=V.create(pkg,lava.mode);if(r.status!=='planned')return refused('lava:'+r.reason);V.validate(pkg,lava.mode,r);overlays.environment=r;}
 const env=overlays.environment,envMaps=lavaMaps(env),door=byFamily.get('key-door');if(door){const planner=door.cost===2?Pair:K,source=env?{...pkg,environment:env}:pkg,r=planner.create(source,door.mode);if(r.status!=='planned')return refused('key-door:'+r.reason);planner.validate(source,door.mode,r);overlays.keyDoor=r;}
 const kd=overlays.keyDoor,dm=doorMaps(kd);if([...dm].some(id=>envMaps.has(id)))return refused('spatial-family-overlap');const contract=doorContract(kd,g),global=contract?{status:'planned',plan:contract,certificate:C.certify(g,contract),placements:[]}:null;if(global&&!global.certificate.valid)return refused('door-contract');
 const reserved=new Set([...envMaps,...dm,...entries.map(e=>e.mapId),pkg.graph.entry,pkg.graph.exit]);const lever=byFamily.get('lever'),attempts=[];let local=null,joint=null;
 if(lever){for(const m of [...pkg.maps].sort((a,b)=>a.mapId-b.mapId)){if(reserved.has(m.mapId)||!m.descriptor.spatial||m.descriptor.portals.some(p=>p.phase))continue;const raw=L.input(m,pkg.seed),r=Local.create(raw);if(r.status!=='planned'){attempts.push({mapId:m.mapId,status:r.status,reason:r.reason});continue;}ck(same(Local.certify(raw,r.plan),r.certificate),'local replay');const trial=J.compose(top,entries,global,r);attempts.push({mapId:m.mapId,status:trial.valid?'planned':'refused',reason:trial.valid?null:'joint-contract',issues:trial.issues});if(trial.valid){local=r;joint=trial;break;}}if(!local)return refused('lever:no-separated-certified-map',{attempts,reserved:sorted(reserved)});overlays.lever={status:'planned',reason:null,seed:pkg.seed,local,joint:J.compose(top,entries,null,local),attempts};}
 else joint=J.compose(top,entries,global,null);
  return certify(overlays,joint);
 }
 function certifyFunctional(pkg,overlays){
  const entries=pkg.puzzles.registry.entries;
  const top=get('AdventurePhaseTopology').validateRegistry(pkg.graph,pkg.maps,entries);
  const C=get('AdventureObstacleContract'),J=get('AdventureObstacleComposition');
  const occupied=lavaMaps(overlays.environment),doors=doorMaps(overlays.keyDoor);
  const lever=overlays.lever;
  if([...doors].some(id=>occupied.has(id))||(lever&&(occupied.has(lever.local.mapId)||doors.has(lever.local.mapId))))
   return {status:'refused',reason:'spatial-family-overlap',detail:{}};
  const plan=doorContract(overlays.keyDoor,top.projected);
  const global=plan?{status:'planned',plan,certificate:C.certify(top.projected,plan),placements:[]}:null;
  if(global&&!global.certificate.valid)return {status:'refused',reason:'door-contract',detail:{issues:global.certificate.issues}};
  // The lever shares only its own already-protected puzzle reservation.
  const remaining=entries.filter(e=>e.id!==lever?.rewardSource);
  return certify(overlays,J.compose(top,remaining,global,lever?.local??null));
 }
 function certify(overlays,joint){
  const refused=(reason,detail={})=>({status:'refused',reason,detail});
  if(!joint.valid)return refused('joint-contract',{issues:joint.issues});
  const C=get('AdventureObstacleContract'),env=overlays.environment,local=overlays.lever?.local??null;
  const envMaps=lavaMaps(env),dm=doorMaps(overlays.keyDoor);
 // Environmental lava preserves all native dry portal routes. Its optional
 // island is a leaf, never a cut on the main graph. Model access opportunity,
 // not equipment persistence or damage survival. Linked puzzle completion
 // is assumed solvable locally; runtime validation remains a later gate.
 const graph=structuredClone(joint.graph),plan=structuredClone(joint.plan),mainNodes=graph.nodes.map(n=>n.id),lavaTargets=[];let next=Math.max(...mainNodes)+1;
 if(env){const p=env.plan;for(const t of p.terrains.filter(t=>t.mode==='optional')){ck(p.boots,'optional lava missing boots');const id=next++,gate=key(t.mapId,id),o={id:'lava_'+t.mapId,family:'lava',at:p.boots.mapId,edges:[gate],policy:'risk'};const m=p.mechanisms.find(m=>m.mapId===t.mapId);if(m)o.drainAt=m.mapId;graph.nodes.push({id});graph.edges.push({a:t.mapId,b:id});plan.obstacles.push(o);plan.requiredNodes.push(id);lavaTargets.push({mapId:t.mapId,node:id,bootsMap:p.boots.mapId,drainMap:m?.mapId??null,linkedPuzzle:m?.puzzleId??null});}}
 const certificate=C.certify(graph,plan),prepared=C.prepare(graph,plan);if(!certificate.valid||certificate.permissive&&(!certificate.permissive.complete||certificate.permissive.trappedStates!==0))return refused('combined-state-contract',{issues:certificate.issues});
 const disabled=plan.obstacles.filter(o=>o.family==='lava').flatMap(o=>[o.id+':collect',...(o.drainAt!==undefined?[o.id+':drain']:[])]),dry=C.explore(prepared,{withoutActions:disabled});const dryActions=plan.obstacles.filter(o=>o.family!=='lava').flatMap(o=>o.family==='lever'?[o.id+':toggle']:[o.id+':collect',o.id+':open']);if(!dry.complete||!dry.exitReachable||dry.trappedStates!==0||!mainNodes.every(n=>dry.reachable.includes(n))||!dryActions.every(a=>dry.actions.includes(a)))return refused('lava-required-for-progression');
 const parallelProof=[];for(const r of plan.requirements.filter(r=>r.withoutActions.length===2))for(const action of r.withoutActions){const e=C.explore(prepared,{withoutActions:[action]});parallelProof.push({id:r.id,without:action,complete:e.complete,reachable:e.reachable.includes(r.target)});}if(parallelProof.some(p=>!p.complete||!p.reachable))return refused('parallel-alternative-lost');
 return {status:'planned',overlays,proof:{graph,plan,certificate,dry,mainNodes,lavaTargets,parallelProof,leverImpact:joint.leverImpact,spatial:{lava:sorted(envMaps),doors:sorted(dm),lever:local?.mapId??null},scope:'separated native geometry and abstract component states; lava optional access assumes boots retained or drain solved; no HP, combat, puzzle execution or live publication proof'}};
}
 function select(input,baseFor,skillMinimum){const B=get('AdventureObstacleBudgetPlan');ck(input&&typeof input.seed==='string'&&input.seed.length&&[2,3].includes(input.budget)&&Array.isArray(input.order)&&input.order.length<=16&&typeof baseFor==='function','request');const order=input.order.map(ids=>spec(ids,B));ck(new Set(order.map(ds=>ds.map(d=>d.id).join('|'))).size===order.length&&(!order.some(ds=>!ds.length)||!order.at(-1).length),'order/fallback');if(!order.length||order.at(-1).length)order.push([]);const cache=new Map(),attempts=[];let graph=null;
 for(const ds of order){const ids=ds.map(d=>d.id),cost=ds.reduce((n,d)=>n+d.cost,0),limit=input.budget-cost;if(limit<0){attempts.push({ids,status:'refused',reason:'budget-exhausted',localLimit:limit});continue;}if(!cache.has(limit)){const p=baseFor(limit);B.checkBase(p,input.seed,limit);if(graph===null)graph=p.graph;else ck(same(graph,p.graph),'graph changed');cache.set(limit,p);}const base=cache.get(limit),r=candidate(base,ds);if(r.status==='refused'){attempts.push({ids,status:'refused',reason:r.reason,detail:r.detail,localLimit:limit});continue;}
  if(skillMinimum&&!skillMinimum({...base,...r.overlays})){attempts.push({ids,status:'refused',reason:'skill-offer-minimum',detail:{},localLimit:limit});continue;}
  const locals=base.puzzles.registry.entries.map(e=>({id:e.id,family:e.family,source:'local',mapId:e.mapId})),slots=locals.slice(),environmental=[];for(const d of ds){const p=r.overlays[d.family==='lava'?'environment':d.family==='key-door'?'keyDoor':'lever'];const a=B.account(base,d,p,input.budget);slots.push(...a.slots.filter(s=>s.source==='obstacle'));environmental.push(...a.environmental);}ck(slots.length===locals.length+cost&&slots.length<=input.budget&&new Set(slots.map(s=>s.id)).size===slots.length,'ledger');const ledger={total:input.budget,localLimit:limit,localSpent:locals.length,obstacleSpent:cost,spent:slots.length,unused:input.budget-slots.length,slots,environmental};attempts.push({ids,status:'planned',reason:null,localLimit:limit});return {status:'joint-draft',seed:input.seed,selected:ids,base,overlays:r.overlays,ledger,proof:r.proof,attempts};}
  if(attempts.some(a=>a.reason==='skill-offer-minimum'))throw get('AdventurePlanningRecovery').refusal('Joint obstacle draft: fallback unavailable (skill-offer-minimum)');
 throw get('AdventurePlanningRecovery').refusal('Joint obstacle draft: fallback unavailable');}
function validate(input,baseFor,draft){ck(same(select(input,baseFor),draft),'noncanonical draft');return true;}
 return Object.freeze({select,validate,certifyFunctional});});
