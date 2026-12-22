/* Directed physical key/door planning on the native projected phase graph. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(()=>c?require('./AdventurePhaseTopology'):root.BMAdventurePhaseTopology,()=>c?require('./AdventurePuzzleTopology'):root.BMAdventurePuzzleTopology,()=>c?require('./AdventureObstacleContract'):root.BMAdventureObstacleContract,()=>c?require('./AdventurePuzzleRewardSpatial'):root.BMAdventurePuzzleRewardSpatial);if(c)module.exports=api;else root.BMAdventureKeyDoorPlan=api;})(globalThis,function(getP,getT,getC,getReward){'use strict';
const modes=Object.freeze(['mandatory','optional','reward-mandatory','reward-optional']),ck=(v,m)=>{if(!v)throw Error('Key/door: '+m);},edge=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),rank=(s,k)=>{let h=2166136261;for(const c of s+'|'+k)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;},cellKey=p=>`${p.x},${p.y}`;
function setup(pkg,mode){ck(modes.includes(mode)&&pkg.puzzles?.registry,'configuration');const P=getP(),T=getT(),C=getC(),top=P.validateRegistry(pkg.graph,pkg.maps,pkg.puzzles.registry.entries),g=top.projected,seed=`${pkg.seed}:key-door:${mode}`,byId=new Map(pkg.maps.map(m=>[m.mapId,m])),reserved=new Set(pkg.puzzles.registry.entries.map(e=>e.mapId));const env=pkg.environment?.plan,environmentReserved=new Set();if(env){for(const t of env.terrains)environmentReserved.add(t.mapId);if(env.boots)environmentReserved.add(env.boots.mapId);for(const o of pkg.environment.testOffers)environmentReserved.add(o.mapId);for(const m of env.mechanisms)environmentReserved.add(m.mapId);for(const id of environmentReserved)reserved.add(id);}return {P,T,C,top,g,seed,byId,reserved,environmentReserved,passageMaps:new Set(pkg.puzzles.registry.entries.filter(e=>e.family==='maze-passage').map(e=>e.mapId))};}
function sites(m){const mat=m.permanentMatrix,w=m.descriptor.columns,h=m.descriptor.lines,anchors=[...(m.descriptor.portals??[]),...(m.descriptor.spatial?.anchors??[]),...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])],blocked=new Set();for(const p of anchors)if(Number.isInteger(p.x)&&Number.isInteger(p.y))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)blocked.add(`${p.x+dx},${p.y+dy}`);const start=m.descriptor.portals[0];if(!start||mat[start.y]?.[start.x]!==0)return [];const seen=new Set([cellKey(start)]),q=[start];for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=cellKey(p);if(mat[p.y]?.[p.x]===0&&!seen.has(k)){seen.add(k);q.push(p);}}return q.filter(p=>p.x>0&&p.x<w-1&&p.y>0&&p.y<h-1&&!blocked.has(cellKey(p))&&m.matrix[p.y]?.[p.x]===0&&m.descriptor.portals.every(a=>Math.abs(a.x-p.x)+Math.abs(a.y-p.y)>=4)&&[[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>mat[p.y+dy]?.[p.x+dx]===0)).map(p=>({x:p.x,y:p.y}));}
function safeMount(m,portal){const mat=m.permanentMatrix,blocked=cellKey(portal),points=[...m.descriptor.portals,...(m.descriptor.spatial?.anchors??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[]),...(m.placement?.enemies??[]),...(m.placement?.rewards??[])].filter(p=>cellKey(p)!==blocked&&mat[p.y]?.[p.x]===0);if(!points.length)return false;const seen=new Set([cellKey(points[0])]),q=[points[0]];for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=cellKey(p);if(k!==blocked&&mat[p.y]?.[p.x]===0&&!seen.has(k)){seen.add(k);q.push(p);}}return points.every(p=>seen.has(cellKey(p)))&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>seen.has(`${portal.x+dx},${portal.y+dy}`));}
// Destination is never modified by this gate. Allow an ordinary puzzle on
// that side only when its reciprocal arrival is certified floor. Keep the
// full exclusions for key and mount maps, passage puzzles and lava maps.
const rewardFamily=e=>['sokoban','mirrors','mimic','maze','spikes'].includes(e?.family)&&[e.plan?.rect?.x,e.plan?.rect?.y,e.plan?.rect?.w,e.plan?.rect?.h].every(Number.isInteger)&&e.plan.rect.w>0&&e.plan.rect.h>0;
 function candidates(pkg,mode,s,{strict=false,sourceId}={}){
   const reward=mode.startsWith('reward-'),baseMode=reward?mode.slice(7):mode,source=id=>pkg.puzzles.registry.entries.find(e=>e.mapId===id&&rewardFamily(e)&&(!sourceId||e.id===sourceId));
 const {T,top,g,byId,reserved,environmentReserved,passageMaps}=s,out=[],counts={edges:0,projected:0,cut:0,mountEligible:0,destinationEligible:0,safeMount:0,beforeReachable:0,keyMaps:0,keySites:0,candidates:0,certified:0};
 const eligible=id=>id!==pkg.graph.entry&&id!==pkg.graph.exit&&!reserved.has(id)&&byId.get(id)?.descriptor.spatial;
 const graphEdges=new Set(g.edges.map(e=>edge(e.a,e.b))),siteCache=new Map();
 for(const e of pkg.graph.edges){counts.edges++;const k=edge(e.a,e.b);if(!graphEdges.has(k)||passageMaps.has(e.a)||passageMaps.has(e.b))continue;counts.projected++;
  const cut=T.evaluate(g,{blockedEdges:[k]});if(!cut.unreachable.length||cut.exitReachable!==(baseMode==='optional'))continue;counts.cut++;
  const mount=cut.reachable.includes(e.a)?e.a:e.b,to=mount===e.a?e.b:e.a;if(!eligible(mount)||to===pkg.graph.entry)continue;counts.mountEligible++;
  const dest=byId.get(to),reciprocal=dest?.descriptor.portals.find(p=>!p.phase&&p.target===mount);
  if(environmentReserved.has(to)||(strict&&reserved.has(to))||!reciprocal||dest.matrix[reciprocal.y]?.[reciprocal.x]!==0||dest.permanentMatrix[reciprocal.y]?.[reciprocal.x]!==0)continue;counts.destinationEligible++;
  const m=byId.get(mount),portal=m.descriptor.portals.find(p=>!p.phase&&p.target===to);
  if(!portal||[...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[]),...(m.placement?.enemies??[]),...(m.placement?.rewards??[])].some(p=>cellKey(p)===cellKey(portal))||m.matrix[portal.y]?.[portal.x]!==0||m.permanentMatrix[portal.y]?.[portal.x]!==0||!safeMount(m,portal))continue;counts.safeMount++;
  const before=T.evaluate(g,{blockedEdges:[k,...top.individual.map(p=>p.gate)]});if(!before.reachable.includes(mount))continue;counts.beforeReachable++;
  const target=baseMode==='mandatory'?g.exit:cut.unreachable.find(id=>byId.has(id));if(target===undefined)continue;
  for(const id of before.reachable){if(id===pkg.graph.entry||id===pkg.graph.exit||id===mount||id===to||!(reward?source(id)&&!environmentReserved.has(id)&&byId.get(id)?.descriptor.spatial:eligible(id)))continue;counts.keyMaps++;
    if(!siteCache.has(id)){
     const map=byId.get(id),points=reward?[getReward().planSite(map,source(id))].filter(Boolean)
       :sites(map).sort((a,b)=>rank(s.seed,`${id}:${cellKey(a)}`)-rank(s.seed,`${id}:${cellKey(b)}`)||a.y-b.y||a.x-b.x);
     siteCache.set(id,points);
    }
    const pts=siteCache.get(id);if(!pts.length)continue;counts.keySites++;
   out.push({id:'door_1',edge:k,mountMap:mount,targetMap:to,keyMap:id,keyCell:pts[0],doorCell:{x:portal.x,y:portal.y},targetComponent:target,color:rank(s.seed,k)%12,...(reward?{rewardSource:source(id).id}:{})});
  }
 }
 counts.candidates=out.length;out.sort((a,b)=>rank(s.seed,`${a.edge}:${a.keyMap}`)-rank(s.seed,`${b.edge}:${b.keyMap}`)||a.keyMap-b.keyMap||a.edge.localeCompare(b.edge));return {out,counts};
}
function certify(s,d){return s.C.certify(s.g,{obstacles:[{id:d.id,family:'key-door',at:d.keyMap,edge:d.edge}],requiredNodes:s.g.nodes.map(n=>n.id),requirements:[{id:'door_required',target:d.targetComponent,scope:'physical',withoutActions:[d.id+':open']}]});}
function search(pkg,mode,s,opts){const {out,counts}=candidates(pkg,mode,s,opts);for(const d of out){const c=certify(s,d);if(c.valid){counts.certified++;return {result:{status:'planned',reason:null,door:d},counts};}}return {result:{status:'refused',reason:'no-compatible-key-door',door:null},counts};}
 function create(pkg,mode,options){return search(pkg,mode,setup(pkg,mode),options).result;}
function diagnose(pkg,mode){const s=setup(pkg,mode),strict=search(pkg,mode,s,{strict:true}),current=search(pkg,mode,s);return {strictStatus:strict.result.status,currentStatus:current.result.status,strict:strict.counts,current:current.counts};}
function validate(pkg,mode,result){const expected=create(pkg,mode);ck(same(result,expected),'noncanonical or uncertified result');return true;}
return Object.freeze({modes,create,validate,diagnose,geometry:Object.freeze({setup,sites,safeMount})});});
