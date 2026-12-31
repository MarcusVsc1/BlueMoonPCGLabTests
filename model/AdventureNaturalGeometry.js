/* Natural maps from a template of the Adventure (size, entrance, portals): plan, carving, finish, crossings, reading and certificate. Pure and
 * seeded: seed, template, identity and parameters decide the map. A refused attempt tries again with its own numbers, a fixed number of
 * times; no other identity ever takes the place of the one asked. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureNaturalIdentities'),q('AdventureNaturalStructure'),q('AdventureNaturalCarving'),q('AdventureNaturalFinish'),q('AdventureNaturalCrossings'),q('AdventureNaturalRegions'),q('AdventureNaturalCertificate'));if(common)module.exports=api;else root.BMAdventureNaturalGeometry=api;})(globalThis,function(S,T,I,Plan,Carving,Finish,Crossings,R,C){'use strict';
const ATTEMPTS=8,{Refusal}=Plan,{VOID}=Carving;
/* The plan as plain rectangles and right-angled corridors, to compare. */
function plain(w,h,{rooms,links},anchors){const m=S.grid(w,h,T.ROCK),rect=(a,b,c,d)=>{for(let y=Math.max(1,Math.round(b));y<=Math.min(h-2,Math.round(d));y++)for(let x=Math.max(1,Math.round(a));x<=Math.min(w-2,Math.round(c));x++)m[y][x]=T.FLOOR;},leg=(a,b)=>{rect(Math.min(a.x,b.x),a.y-.5,Math.max(a.x,b.x),a.y+.5);rect(b.x-.5,Math.min(a.y,b.y),b.x+.5,Math.max(a.y,b.y));};
 for(const q of rooms)rect(q.x-q.rx*.8,q.y-q.ry*.8,q.x+q.rx*.8,q.y+q.ry*.8);for(const l of links){const g=l.axis==='x'?{x:l.seam,y:l.start+.5}:{x:l.start+.5,y:l.seam};leg(rooms[l.a],g);leg(g,rooms[l.b]);}for(const q of anchors){rect(q.x-1,q.y-1,q.x+1,q.y+1);leg(q,Plan.home(rooms,q));}return m;}
function attempt(template,p,stream,hollowKind,trace){
 const w=template.columns,h=template.lines,anchors=template.spatial.anchors,entry=template.spatial.reference,exit=template.exit??null,{rooms,links}=Plan.plan(w,h,anchors,p,stream),stages=trace?[plain(w,h,{rooms,links},anchors)]:null,pit=p.hollow?Plan.hollow(w,h,anchors,p,stream):null;if(pit)Plan.around(w,h,rooms,pit,p,stream);
 const body=Carving.carve({w,h,anchors,rooms,links,pit,p,stream}),{owner,areas}=body,paint=()=>owner.map(row=>row.map(o=>o===VOID?hollowKind:o<0?T.ROCK:areas[o].kind==='crossing'?T.CROSSING:T.FLOOR));if(trace)stages.push(paint());
 Finish.smooth(body,p.smooth);Finish.pillars(body,anchors,p.pillars??0,C.SQUARE,stream('pilares'));if(pit)Crossings.lay(body,p.crossings,stream('travessias'));const before=new Set(owner.flat()),pruned=Finish.prune(body,entry),after=new Set(owner.flat());
 for(const q of rooms)if(!q.gone&&!after.has(q.id))throw new Refusal(before.has(q.id)?'sala-isolada':'sala-sem-piso');if(!anchors.every(q=>owner[q.y][q.x]>=0))throw new Refusal('entrada-isolada');
 const terrain=paint(),told=R.describe({terrain,owner:owner.map(row=>row.map(o=>Math.max(-1,o))),areas,rooms:rooms.filter(q=>!q.gone),entry,exit,hollow:pit?p.edge:0}),walk=(x,y)=>T.walkable(terrain[y]?.[x]);
 for(const e of told.edges)if(e.kind==='travessia'){const off=(x,y)=>walk(x,y)&&told.owner[y][x]!==e.via,d=S.distances(w,h,off,[entry]);e.required=terrain.some((row,y)=>row.some((_,x)=>off(x,y)&&d(x,y)<0));}
 for(const q of told.rooms)q.anchors=anchors.filter(a=>told.roomAt[a.y][a.x]===q.id).length;
 const map={terrain,...told,areas:areas.map(({kind,room,a,b,origin,fused,length})=>kind==='room'?{kind,room}:kind==='link'?{kind,a,b,origin,fused}:{kind,a,b,length}),anchors,entry,exit:exit?{x:exit.x,y:exit.y}:null},certificate=C.certify(map);
 if(!certificate.ok)throw new Refusal('certificado:'+certificate.failures.map(f=>f.id).join('+'),map);if(trace)map.stages=stages;return {map,certificate,pruned};}
/* template: {id, columns, lines, spatial, exit} as AdventureSpatialContract.attach makes it. hollowKind: what the hollow is made of. With
 * trace, `stages` keeps the plain plan and the natural body before it is finished. */
function generate(template,{seed,identity,params={},trace=false,hollowKind=T.ABYSS,attempts=ATTEMPTS}){
 if(seed==null||!template?.spatial||!Number.isInteger(attempts)||attempts<1||attempts>ATTEMPTS||!T.impassable(hollowKind))throw Error('Contrato de geometria natural inválido');
 const p=I.params(identity,params),refusals=[],base={identity,seed:String(seed),params:p};
 for(let i=0;i<attempts;i++)try{const {map,certificate,pruned}=attempt(template,p,label=>S.random(`${seed}:${template.id}:${template.columns}x${template.lines}:${identity}:${i}:${label}`),hollowKind,trace);return R.freeze({ok:true,...base,...map,certificate,metrics:{...R.measure(map),pruned},attempts:i+1,refusals});}
 catch(e){if(!(e instanceof Refusal))throw e;refusals.push(e.reason);}
 return R.freeze({ok:false,...base,attempts,refusals});}
return Object.freeze({ATTEMPTS,generate});});
