/* Native placement compatibility; no enemies spawned and no scene changes. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureContentPlacement'):root.BMAdventureContentPlacement,typeof module==='object'&&module.exports?require('./AdventureInfluence'):root.BMAdventureInfluence,typeof module==='object'&&module.exports?require('./AdventureSpatialContract'):root.BMAdventureSpatialContract);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleContentValidator=api;})(globalThis,function(Placement,I,Spatial){
'use strict';
const key=p=>`${p.x},${p.y}`,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
function components(m,blocked){const forbidden=new Set(blocked.map(key)),seen=new Set(),sizes=[];for(let y=1;y<m.length-1;y++)for(let x=1;x<m[0].length-1;x++){const k=`${x},${y}`;if(m[y][x]!==0||forbidden.has(k)||seen.has(k))continue;const q=[[x,y]];seen.add(k);for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){const a=q[i][0]+dx,b=q[i][1]+dy,k=`${a},${b}`;if(m[b]?.[a]===0&&!forbidden.has(k)&&!seen.has(k)){seen.add(k);q.push([a,b]);}}sizes.push(q.length);}return sizes.sort((a,b)=>b-a);}
function compare(base,next){const missing=base.enemies.filter(e=>!next.enemies.some(p=>p.slot===e.slot&&p.kind===e.kind));const spent=p=>p.budget?.spent??p.enemies.reduce((n,e)=>n+(e.cost??1),0);return {missing:missing.map(({kind,slot,cost})=>({kind,slot,cost})),baselineEnemies:base.enemies.length,afterEnemies:next.enemies.length,baselineSpent:spent(base),afterSpent:spent(next),baselineRewards:base.rewards.length,afterRewards:next.rewards.length,retainedRewards:base.rewards.every(r=>next.rewards.some(p=>p.kind===r.kind))&&next.rewards.length>=base.rewards.length};}
// optionsFor returns one or more exact native placement option sets, e.g. N1/N3
// in a benchmark, or just the current encounter in production. Baseline is cached
// only inside this validator (one phase snapshot).
function create({optionsFor,placement=Placement,influence=I,requireConnected=true}={}){if(typeof optionsFor!=='function')throw Error('Opcoes de encontro ausentes');const cache=new WeakMap();return ({map,prepared})=>{
 // Only snapshots explicitly carrying the procedural reservation opt in.
 // Legacy fixtures and standalone agents keep their historical contract.
 if(map.protectedAnchors!=null){
  if(Spatial.clearanceViolations(map.matrix,map.protectedAnchors).length)throw Error('Reserva espacial invalida na matriz-base');
  if(prepared.matrix.length!==map.matrix.length||prepared.matrix.some((row,i)=>row.length!==map.matrix[i].length))throw Error('Dimensoes do puzzle divergentes');
  const blocked=Spatial.clearanceViolations(prepared.matrix,map.protectedAnchors);
  if(blocked.length)return {ok:false,reason:'arrival-clearance',blocked};
 }
 const sizes=components(prepared.matrix,prepared.all);if(!sizes.length||requireConnected&&sizes.length!==1)return {ok:false,reason:'enemy-domain-disconnected',components:sizes};
 // Shared map: its encounter was settled before, and AdventurePuzzleSharing already chose the place around it.
 if(map.shared)return {ok:true,components:sizes,anchorOverlap:prepared.overlap?.length??0,results:[]};
 let b=cache.get(map);if(!b){const options=optionsFor(map);if(!Array.isArray(options)||!options.length)throw Error('Encontros ausentes');b=options.map(opts=>({opts,base:placement.plan(map.matrix,{...opts,fields:influence.structural(map.matrix,opts.sources)})}));cache.set(map,b);}
 const blocked=new Set(prepared.all.map(key)),results=[];for(const {opts,base} of b){const next=placement.plan(prepared.matrix,{...opts,fields:influence.structural(prepared.matrix,opts.sources),excludedCells:prepared.excludedCells});for(const p of [...next.enemies,...next.rewards]){if(prepared.matrix[p.y]?.[p.x]!==0||blocked.has(key(p)))return {ok:false,reason:'placement-overlap',components:sizes};if(['escudeiro','necromante'].includes(p.kind))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(blocked.has(key({x:p.x+dx,y:p.y+dy})))return {ok:false,reason:'placement-footprint-overlap',components:sizes};}const summary=compare(base,next);results.push(summary);if(summary.missing.length||summary.afterSpent<summary.baselineSpent||!summary.retainedRewards)return {ok:false,reason:'content-loss',components:sizes,results};}return {ok:true,components:sizes,anchorOverlap:prepared.overlap.length,results};};}
return Object.freeze({create,components,compare});});
