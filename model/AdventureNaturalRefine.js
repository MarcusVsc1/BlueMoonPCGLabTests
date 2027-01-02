/* Small natural changes to a certified bare ground, before any environment: the few cells that keep a place from holding a puzzle. What is missing beyond
 * the limit of the planner is opened, the rest stays for the puzzle to pay; the room of a puzzle is never drawn here.
 * Nothing is tried without end: a few seats in order, and with none good the map stays as it was. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureNaturalRegions'),q('AdventureNaturalFinish'),q('AdventureNaturalCertificate'),q('AdventureRectangularRegion'),q('AdventurePassageRegion'),q('AdventurePuzzleSpatialPolicy'),q('AdventureNaturalReservation'));if(common)module.exports=api;else root.BMAdventureNaturalRefine=api;})(globalThis,function(S,T,R,Finish,C,Corner,Passage,Policy,V){'use strict';
/* mode: 'canto', a corner, or 'passagem', a place that parts the accesses of the map. BUDGET: share of the inner area that may change; the puzzle may
 * change 5% more, by the rule of the planner. */
const SEATS=8,BUDGET=.05,NEAR=.1;
const cellsOf=(w,h,f)=>{const l=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(f(x,y))l.push({x,y});return l;},code=(p,w)=>p.y*w+p.x;
/* The places of the families that ask for more room than the smallest ones: 36 cells or more. */
const wide=Policy.sokoban.dimensions.filter(d=>d.w*d.h>=36),need=(kind,small=false)=>Object.freeze({...V[kind==='canto'?'corner':'passage'],...(small?{}:{dimensions:Object.freeze([...wide])})});
/* Floor and rock as asked, then the same finish of the bare geometry, the same reading and the same certificate. null when it does not hold. */
function rebuild(base,open,close,budget){const h=base.terrain.length,w=base.terrain[0].length,owner=base.owner.map(r=>r.slice()),core=S.grid(w,h,0),joined=new Set(base.edges.map(e=>Math.min(e.a,e.b)+','+Math.max(e.a,e.b))),rooms=i=>base.areas[i].kind==='room'?[i]:[base.areas[i].a,base.areas[i].b],friend=(a,b)=>rooms(a).some(p=>rooms(b).some(q=>p===q||joined.has(Math.min(p,q)+','+Math.max(p,q))));
 for(const a of base.anchors)for(let y=a.y-1;y<=a.y+1;y++)for(let x=a.x-1;x<=a.x+1;x++)core[y][x]=2;for(const p of close){if(core[p.y][p.x]===2)return null;owner[p.y][p.x]=-1;}
 for(let left=open.filter(p=>owner[p.y][p.x]<0),n=-1;left.length&&n!==left.length;){n=left.length;left=left.filter(p=>{const near=S.DIR.map(([a,b])=>owner[p.y+b]?.[p.x+a]??-1).filter(o=>o>=0);if(!near.length)return true;owner[p.y][p.x]=near.sort((a,b)=>near.filter(o=>o===b).length-near.filter(o=>o===a).length||a-b)[0];return false;});}
 const body={owner,core,friend};try{Finish.smooth(body,0);Finish.prune(body,base.entry);}catch(e){return null;}
 const terrain=owner.map(r=>r.map(o=>o>=0?T.FLOOR:T.ROCK)),changed=cellsOf(w,h,(x,y)=>terrain[y][x]!==base.terrain[y][x]).length;if(!changed||changed>budget)return null;
 const alive=new Set(owner.flat());if(base.rooms.some(r=>!alive.has(r.id)))return null;const areas=base.areas.map(a=>({...a})),told=R.describe({terrain,owner,areas,rooms:base.rooms.map(r=>({id:r.id,kind:r.kind,bounds:r.bounds,x:r.reference.x,y:r.reference.y})),entry:base.entry,exit:base.exit,hollow:0});for(const q of told.rooms)q.anchors=base.anchors.filter(a=>told.roomAt[a.y][a.x]===q.id).length;
 const map={terrain,...told,areas,anchors:base.anchors,entry:base.entry,exit:base.exit},certificate=C.certify(map);return certificate.ok?{...map,certificate,metrics:{...R.measure(map),pruned:base.metrics.pruned}}:null;}
/* The seats that almost hold a puzzle: read by the analysers of the game with a wider limit. What is over the limit is moved, the cheapest seats first. */
function almost(base,kind,r,budget,accept,n){const m=T.matrix(base.terrain),h=m.length,w=m[0].length,area=(w-2)*(h-2),cap=Math.floor(area*.05),near=Math.max(NEAR,BUDGET+.05)*100,list=[],on=q=>{if(q.combatLoss>.3||kind==='canto'&&q.detour!==0||q.edits>cap+budget)return;list.push({q,s:q.edits+r()*4});};
 if(kind==='canto')Corner.analyze(m,base.anchors,{dimensions:n.dimensions,editCap:near,limits:[near],margin:0,seed:0,id:'refino',onCandidate:on});else Passage.analyze(m,base.anchors,{dimensions:n.dimensions,editCap:near,mazeDistance:true,acceptPartition:accept,onCandidate:on});
 const seen=new Set();return list.sort((a,b)=>a.s-b.s).filter(({q})=>{const k=JSON.stringify(q.rect);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,SEATS).map(({q})=>{const c=q.rect,doors=new Set((q.doors??[q.door]).map(d=>code(d,w))),todo=[];for(let y=c.y-1;y<=c.y+c.h;y++)for(let x=c.x-1;x<=c.x+c.w;x++){const inside=x>=c.x&&x<c.x+c.w&&y>=c.y&&y<c.y+c.h,floor=inside||doors.has(y*w+x);if((m[y][x]===0)===floor)continue;const same=S.DIR.filter(([a,b])=>(m[y+b]?.[x+a]===0)===floor).length;todo.push({x,y,floor,s:same+r()});}
  // Two more than needed: the finish may give some back. Cells that already lean to the change go first, so the outline stays loose.
  const move=todo.sort((a,b)=>b.s-a.s).slice(0,Math.max(2,q.edits-cap+2));return {open:move.filter(p=>p.floor),close:move.filter(p=>!p.floor)};});}
/* accept(sides): whether the graph of the phase takes a passage there. The changed map, and whether only the smallest families fit there; null when it stays. */
function refine(base,{mode,seed,accept}){if(base.terrain.flat().some(T.impassable))return null;
 const h=base.terrain.length,w=base.terrain[0].length,budget=Math.floor((w-2)*(h-2)*BUDGET),r=S.random(`${seed}:refino:${mode}`),holds=(map,n)=>V.all(map,{...n,...(mode==='canto'?{}:{partition:accept,mazeDistance:true})}).length>0;
 // A passage that needs 36 cells rarely has a seat in a small map: then the smallest families are asked for, if they have none.
 const asked=[need(mode),...(mode==='canto'?[]:[need(mode,true)])];if(holds(base,asked[0]))return null;
 for(const n of asked){if(n===asked[1]&&holds(base,n))return null;for(const s of almost(base,mode,r,budget,accept,n)){const map=rebuild(base,s.open,s.close,budget);if(map&&holds(map,n))return {base:R.freeze({...base,...map}),small:n===asked[1]};}}
 return null;}
return Object.freeze({need,refine});});
