/* Directed environmental lava overlay. Native matrix remains the baseline;
 * reservations are checked against the certified encounter and puzzle registry. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(()=>common?require('./AdventureEnvironmentalLavaPlan'):root.BMAdventureEnvironmentalLavaPlan,()=>common?require('./AdventureTerrainRegion'):root.BMAdventureTerrainRegion,()=>common?require('./AdventurePuzzleRewardSpatial'):root.BMAdventurePuzzleRewardSpatial,()=>common?require('./AdventureObstacleSelectionPolicy'):root.BMAdventureObstacleSelectionPolicy,()=>common?require('./AdventurePhaseTopology'):root.BMAdventurePhaseTopology);if(common)module.exports=api;else root.BMAdventureLavaPhasePlan=api;})(globalThis,function(getE,getR,getReward,getPolicy,getTopology){'use strict';
const modes=Object.freeze(['spatial','optional','focus','drain','drain-puzzle','drain-unlock','reward-optional','reward-lever','reward-lever-sokoban','reward-lever-mirrors','reward-lever-mimic','reward-lever-barriers']),ck=(v,m)=>{if(!v)throw Error('Lava phase: '+m);},key=p=>`${p.x},${p.y}`,rank=(s,k)=>{let h=2166136261;for(const c of s+'|'+k)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const sort=(a,s,f)=>a.slice().sort((x,y)=>rank(s,f(x))-rank(s,f(y))||(f(x)<f(y)?-1:f(x)>f(y)?1:0));
const linked=mode=>mode==='drain-puzzle'||mode==='drain-unlock'||mode==='reward-lever'||!!rewardLeverFamily(mode),draining=mode=>mode.startsWith('drain')||mode==='reward-lever'||!!rewardLeverFamily(mode),optional=mode=>mode==='optional'||mode==='reward-optional'||draining(mode);
const rewardFamily=e=>['sokoban','mirrors','mimic','maze','spikes','barriers','projectiles','abyss'].includes(e?.family)&&[e.plan?.rect?.x,e.plan?.rect?.y,e.plan?.rect?.w,e.plan?.rect?.h].every(Number.isInteger)&&e.plan.rect.w>0&&e.plan.rect.h>0;
const bootSource=(pkg,id,mode)=>mode==='reward-optional'?pkg.puzzles.registry.entries.find(e=>e.mapId===id&&rewardFamily(e)):null;
const settings=mode=>({focus:mode==='focus',mechanismChance:draining(mode)?1:0});
 const rewardLeverFamily=mode=>({'reward-lever-sokoban':'sokoban','reward-lever-mirrors':'mirrors','reward-lever-mimic':'mimic','reward-lever-barriers':'barriers'})[mode]??null;
 const rewardDrain=mode=>mode==='reward-lever'||!!rewardLeverFamily(mode);
function compatibleRewardLever(pkg,e){
 const m=pkg.maps.find(m=>m.mapId===e.mapId),r=e.plan?.rect,mat=m?.permanentMatrix??m?.matrix;
 if(!m||!rewardFamily(e)||!Array.isArray(mat)||!mat.length||!Array.isArray(mat[0]))return false;
 const h=mat.length,w=mat[0].length;
 if(!w||r.x<0||r.y<0||r.x+r.w>w||r.y+r.h>h||!mat.every(row=>Array.isArray(row)&&row.length===w&&row.every(v=>v===0||v===6)))return false;
 const d=m.descriptor;if(!Array.isArray(d?.portals)||!d.portals.length||!Array.isArray(d?.spatial?.anchors))return false;
 if(![...d.portals,...d.spatial.anchors].every(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&mat[p.y]?.[p.x]===0))return false;
 // The native environmental proof requires connected permanent floor.
 const start=d.portals[0],q=[start],seen=new Set([start.x+','+start.y]);
 for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:q[i].x+dx,y:q[i].y+dy},k=p.x+','+p.y;if(mat[p.y]?.[p.x]===0&&!seen.has(k)){seen.add(k);q.push(p);}}
 return seen.size===mat.reduce((n,row)=>n+row.filter(v=>v===0).length,0);
}
function entryFor(pkg,id,mode){const family=rewardLeverFamily(mode);if(family)return pkg.puzzles.registry.entries.find(e=>e.mapId===id&&e.family===family&&compatibleRewardLever(pkg,e))??null;return linked(mode)?pkg.puzzles.registry.entries.find(e=>e.mapId===id&&(mode==='reward-lever'?e.family==='spikes':['maze','spikes'].includes(e.family))&&e.plan?.rect):null;}
function proofPackage(pkg,entry){return entry?{...pkg,puzzles:{...pkg.puzzles,registry:{...pkg.puzzles.registry,entries:pkg.puzzles.registry.entries.filter(e=>e.id!==entry.id)}}}:pkg;}
function raw(m,seed,E,entry){const r=E.fromMap(m,`${seed}:${m.mapId}`),reserved=new Map();for(const p of [...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])]){for(let y=Math.max(0,p.y-1);y<=Math.min(r.matrix.length-1,p.y+1);y++)for(let x=Math.max(0,p.x-1);x<=Math.min(r.matrix[0].length-1,p.x+1);x++){const q={x,y};reserved.set(key(q),q);}}if(entry){const {x,y,w,h}=entry.plan.rect;ck([x,y,w,h].every(Number.isInteger)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=r.matrix[0].length&&y+h<=r.matrix.length,'puzzle rect');for(let j=Math.max(0,y-1);j<Math.min(r.matrix.length,y+h+1);j++)for(let i=Math.max(0,x-1);i<Math.min(r.matrix[0].length,x+w+1);i++){const q={x:i,y:j};reserved.set(key(q),q);}}return {...r,reservedCells:[...reserved.values()]};}
 function eligible(pkg,mode,{sourceId,excludedMaps}={}){const used=new Set(pkg.puzzles.registry.entries.map(e=>e.mapId));return pkg.maps.filter(m=>{
  if(excludedMaps?.has(m.mapId)||m.mapId===pkg.graph.entry||m.mapId===pkg.graph.exit||!m.descriptor.spatial||!m.descriptor.portals.length)return false;
  if(!linked(mode))return !used.has(m.mapId);
  const source=entryFor(pkg,m.mapId,mode);
  return !!source&&(!sourceId||source.id===sourceId);
 });}
function sites(m,seed,terrains,E,R,cfg,entry){const r=raw(m,seed,E,entry),p=R.prepare({...r,anchors:[...r.portals,...r.anchors]}),t=terrains.find(t=>t.mapId===m.mapId),safe=t?new Set(E.certify(r,t,cfg,R).safeTiles.map(key)):null;return p.eligible.map(p.point).filter(q=>!safe||safe.has(key(q)));}
 // Protection source is on a different dry map. Puzzle-bound boots use the puzzle's delivery anchor.
 function protectionMaps(pkg,terrains,seed,mode,{sourceId,excludedMaps}={}){
 const wet=new Set(terrains.map(t=>t.mapId)),used=new Set(pkg.puzzles.registry.entries.map(e=>e.mapId)),distance=new Map([...wet].map(id=>[id,0])),q=[...wet];
 for(let i=0;i<q.length;i++)for(const e of pkg.graph.edges){const n=e.a===q[i]?e.b:e.b===q[i]?e.a:null;if(n!==null&&!distance.has(n)){distance.set(n,distance.get(q[i])+1);q.push(n);}}
  return sort(pkg.maps.filter(m=>{
   if(wet.has(m.mapId)||excludedMaps?.has(m.mapId)||m.mapId===pkg.graph.entry||m.mapId===pkg.graph.exit||!m.descriptor.spatial||!m.descriptor.portals.length||!distance.has(m.mapId))return false;
   if(mode!=='reward-optional')return !used.has(m.mapId);
   const source=bootSource(pkg,m.mapId,mode);
   return !!source&&(!sourceId||source.id===sourceId);
  }),seed,m=>String(m.mapId)).sort((a,b)=>distance.get(a.mapId)-distance.get(b.mapId));
}
 function protectionSites(m,seed,terrains,E,R,cfg,entry=null){
  if(entry)return [getReward().planSite(m,entry)].filter(Boolean);
 const r=raw(m,seed,E,entry),p=R.prepare({...r,anchors:[...r.portals,...r.anchors]}),start=p.id(r.portals[0]),reachable=new Set(R.components(p,p.floor).find(c=>c.includes(start))??[]);
 return sites(m,seed,terrains,E,R,cfg,entry).filter(q=>reachable.has(p.id(q))&&m.matrix[q.y]?.[q.x]===0&&m.descriptor.portals.every(p=>Math.abs(p.x-q.x)+Math.abs(p.y-q.y)>=4));
}
 function create(pkg,mode,E=getE(),R=getR(),selection){ck(modes.includes(mode),'mode');const seed=`${pkg.seed}:lava:${mode}`,cfg=settings(mode),maps=sort(eligible(pkg,mode,selection),seed,m=>String(m.mapId)),terrains=[];for(const m of maps){if(terrains.length>=(cfg.focus?3:1))break;const r=raw(m,seed,E,entryFor(pkg,m.mapId,mode));let result; if(optional(mode)){const p=R.prepare({...r,anchors:[...r.portals,...r.anchors]});for(const q of sort(p.eligible.map(p.point),r.seed,key)){result=E.create(r,{mode:'optional',target:{id:'optional:'+m.mapId,cell:q},settings:cfg},R);if(result.status==='planned'){const dry=new Set(result.certificate.safeTiles.map(key));if(!linked(mode)||r.reservedCells.every(c=>r.matrix[c.y][c.x]!==0||dry.has(key(c))))break;result=null;}}}else result=E.create(r,{mode:'spatial',settings:cfg},R);if(result?.status==='planned')terrains.push(result.plan);}
if(!terrains.length)return {status:'refused',reason:'no-compatible-terrain',plan:null,testOffers:[]};
// Ambient terrain brings no offer, dependency or mechanism.
if(selection?.ambient){const result={status:'planned',reason:null,plan:{seed,terrains,boots:null,mechanisms:[]},testOffers:[]};validate(pkg,mode,result,E,R,selection);return result;}
let boots=null;const testOffers=[],used=new Set();function site(id,kind){for(const m of maps){if(linked(mode)&&m.mapId!==terrains[0].mapId)continue;for(const q of sort(sites(m,seed,terrains,E,R,cfg,entryFor(pkg,m.mapId,mode)),seed, key)){const k=m.mapId+':'+key(q);if(used.has(k))continue;used.add(k);return {id,mapId:m.mapId,cell:q,kind};}}return null;}
 let b=null;if(optional(mode)){for(const m of protectionMaps(pkg,terrains,seed,mode,selection)){const q=sort(protectionSites(m,seed,terrains,E,R,cfg,bootSource(pkg,m.mapId,mode)),seed,key)[0];if(q){b={id:'lava-boots',mapId:m.mapId,cell:q,kind:'boots'};used.add(m.mapId+':'+key(q));break;}}}else b=site('lava-boots','boots');if(!b)return {status:'refused',reason:'no-equipment-site',plan:null,testOffers:[]};if(optional(mode))boots={id:b.id,mapId:b.mapId,cell:b.cell,kind:'guaranteed-equipment-pickup',slot:'boots',trait:'lavaImmune'};else testOffers.push(b);
const wind=site('lava-wind','wind');if(wind)testOffers.push(wind);
 const mechanisms=[];
 if(draining(mode)){
  const t=terrains[0],m=maps.find(m=>m.mapId===t.mapId),entry=entryFor(pkg,t.mapId,mode);
  const mechanism={kind:linked(mode)?'puzzle':'independent',mapId:t.mapId,activation:mode==='drain-puzzle'?'on-complete':(mode==='drain-unlock'||rewardDrain(mode))?'unlock':'touch'};
  if(entry)Object.assign(mechanism,{puzzleId:entry.id,puzzleMapId:entry.mapId,family:entry.family});
  if(mechanism.activation!=='on-complete'){
   const position=rewardDrain(mode)?getReward().planPosition(m,entry,{mechanism:true}):null;
   const cell=rewardDrain(mode)?position?.cell:sort(sites(m,seed,terrains,E,R,cfg,entry),seed,key).find(q=>!used.has(m.mapId+':'+key(q)));
   if(!cell||used.has(m.mapId+':'+key(cell))||t.cells.some(q=>key(q)===key(cell)))return {status:'refused',reason:'no-mechanism-site',plan:null,testOffers:[]};
   mechanism.cell=cell;
   if(position)mechanism.pixel={x:position.x,y:position.y};
  }
  mechanisms.push(mechanism);
 }
 const plan={seed,terrains,boots,mechanisms},result={status:'planned',reason:null,plan,testOffers};
 validate(pkg,mode,result,E,R,selection);return result;}
 // Sokoban boots appear once the board is solved: certify their map as planPosition delivers them (published
 // matrix, inner walls gone). Only for this proof; the plan's permanent matrix is untouched.
 const solvedBootSite=(pkg,source)=>source?.family!=='sokoban'?pkg:{...pkg,maps:pkg.maps.map(m=>m.mapId===source.mapId?{...m,permanentMatrix:m.matrix}:m)};
 function validate(pkg,mode,result,E=getE(),R=getR(),selection){ck(modes.includes(mode)&&result&&Object.keys(result).length===4&&Array.isArray(result.testOffers),'environment payload');if(result.status==='refused'){ck(['no-compatible-terrain','no-equipment-site','no-mechanism-site'].includes(result.reason)&&result.plan===null&&!result.testOffers.length,'refusal');return true;}ck(result.status==='planned'&&result.reason===null,'status');const p=result.plan,cfg=settings(mode),maps=eligible(pkg,mode,selection),byId=new Map(maps.map(m=>[m.mapId,m]));ck(p.seed===`${pkg.seed}:lava:${mode}`&&p.mechanisms.length===(draining(mode)?1:0)&&p.terrains.every(t=>t.mode===(optional(mode)?'optional':'spatial')),'policy');const link=linked(mode)?entryFor(pkg,p.terrains[0]?.mapId,mode):null;ck(!linked(mode)||link,'linked puzzle');const source=bootSource(pkg,p.boots?.mapId,mode);E.certifyPhase(proofPackage(proofPackage(solvedBootSite(pkg,source),link),source),{...p,mechanisms:[]},cfg,R);for(const t of p.terrains){const m=byId.get(t.mapId);ck(m,'terrain map');const r=raw(m,p.seed,E,entryFor(pkg,m.mapId,mode)),proof=E.certify(r,t,cfg,R),safe=new Set(proof.safeTiles.map(key));ck([...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[]),...(m.placement?.enemies??[]),...(m.placement?.rewards??[])].every(q=>safe.has(key(q))),'encounter isolated');ck(!linked(mode)||r.reservedCells.every(q=>r.matrix[q.y][q.x]!==0||safe.has(key(q))),'puzzle or reserved cell isolated');ck(t.cells.every(q=>m.matrix[q.y]?.[q.x]===0),'overlay changes puzzle matrix');}
  const used=new Set(),ids=new Set();const checkSite=(o,kind)=>{ck(o&&o.kind===kind&&typeof o.id==='string'&&!ids.has(o.id)&&byId.has(o.mapId)&&(!linked(mode)||o.mapId===p.terrains[0].mapId),'offer');const k=o.mapId+':'+key(o.cell);ck(!used.has(k)&&sites(byId.get(o.mapId),p.seed,p.terrains,E,R,cfg,entryFor(pkg,o.mapId,mode)).some(q=>key(q)===key(o.cell)),'offer collision or not dry');used.add(k);ids.add(o.id);};if(p.boots){const b=p.boots,candidates=protectionMaps(pkg,p.terrains,p.seed,mode,selection),m=candidates.find(m=>m.mapId===b.mapId);ck(optional(mode)&&b.id==='lava-boots'&&b.kind==='guaranteed-equipment-pickup'&&m&&protectionSites(m,p.seed,p.terrains,E,R,cfg,bootSource(pkg,m.mapId,mode)).some(q=>key(q)===key(b.cell)),'remote dry boots site');const preferred=candidates.find(m=>protectionSites(m,p.seed,p.terrains,E,R,cfg,bootSource(pkg,m.mapId,mode)).length);ck(preferred?.mapId===b.mapId,'nearest eligible protection map');used.add(b.mapId+':'+key(b.cell));ids.add(b.id);}ck(result.testOffers.length<=2&&result.testOffers.every(o=>o.id===(o.kind==='boots'?'lava-boots':'lava-wind')&&['boots','wind'].includes(o.kind)),'test offers');for(const o of result.testOffers)checkSite(o,o.kind);ck(selection?.ambient?mode==='spatial'&&!p.boots&&!result.testOffers.length:optional(mode)?!!p.boots&&!result.testOffers.some(o=>o.kind==='boots'):!p.boots&&result.testOffers.some(o=>o.kind==='boots'), 'boot source');
  if(draining(mode)){
   const m=p.mechanisms[0],t=p.terrains[0];
   ck(m.mapId===t.mapId&&m.kind===(linked(mode)?'puzzle':'independent')&&m.activation===(mode==='drain-puzzle'?'on-complete':(mode==='drain-unlock'||rewardDrain(mode))?'unlock':'touch'),'mechanism policy');
   const fields=['kind','mapId','activation',...(linked(mode)?['puzzleId','puzzleMapId','family']:[]),...(m.activation!=='on-complete'?['cell']:[]),...(rewardDrain(mode)?['pixel']:[])];
   ck(Object.keys(m).length===fields.length&&fields.every(k=>Object.hasOwn(m,k)),'mechanism fields');
   if(linked(mode))ck(m.puzzleMapId===t.mapId&&m.puzzleId===link.id&&m.family===link.family,'puzzle reward link');
   if(m.activation!=='on-complete'){
    const cell=key(m.cell),record=byId.get(m.mapId);
    ck(!used.has(m.mapId+':'+cell)&&!t.cells.some(q=>key(q)===cell),'mechanism collision');
    if(rewardDrain(mode)){
     const anchor=getReward().planPosition(record,link,{mechanism:true});
     ck(anchor&&key(anchor.cell)===cell&&key(anchor)===key(m.pixel)&&Object.keys(m.pixel).length===2,'mechanism reward anchor');
    }else ck(sites(record,p.seed,p.terrains,E,R,cfg,link).some(q=>key(q)===cell),'mechanism site');
   }
  }
  return true;}
// Decided last, on a map no puzzle or obstacle uses, so it changes nothing already planned. A phase has
// one lava map: functional lava wins.
function appendAmbient(pkg,reserved=null){
 if(pkg.environment?.status==='planned'||!getPolicy().ambientLava({seed:pkg.seed,phaseId:pkg.phaseId}))return pkg;
 const excludedMaps=getTopology().obstacleMaps(pkg);if(pkg.extraPuzzle?.status==='planned')excludedMaps.add(pkg.extraPuzzle.entry.mapId);
 if(reserved!==null)excludedMaps.add(reserved);
 const environment=create(pkg,'spatial',undefined,undefined,{ambient:true,excludedMaps});
 return environment.status==='planned'?Object.freeze({...pkg,environment}):pkg;
}
function overlay(matrix,environment,id){const out=matrix.map(r=>r.slice()),t=environment?.plan?.terrains.find(v=>v.mapId===id);if(t)for(const p of t.cells){ck(out[p.y]?.[p.x]===0,'overlay nonfloor');out[p.y][p.x]=5;}return out;}
return Object.freeze({modes,create,validate,appendAmbient,overlay});});
