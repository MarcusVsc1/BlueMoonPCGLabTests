/* Reads a natural map back: which logical room each cell belongs to, which rooms became one space, the graph that the floor really has, and
 * where the contents of the Adventure could go. It never changes the terrain. An area is what was carved for a room, for a link between two
 * rooms or for a crossing; `owner` holds the area of each walkable cell. A joint that the floor has and the plan had not is written in the
 * graph, with origin 'geometria': the graph never says less than the floor. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=(n,g)=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureGeometryMultiregion'),q('AdventureRectangularRegion'),q('AdventurePassageRegion'),q('AdventurePuzzleSpatialPolicy'));if(common)module.exports=api;else root.BMAdventureNaturalRegions=api;})(globalThis,function(S,T,Multi,Corner,Passage,Policy){'use strict';
// Cells of direct contact from which two rooms are one space, and not two that touch.
const FUSED=4;
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
/* Cells in contact between areas: 'a,b' (a<b) -> number of pairs of cells. */
function contacts(owner){const h=owner.length,w=owner[0].length,out=new Map();for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(const [X,Y] of [[x+1,y],[x,y+1]]){const a=owner[y][x],b=owner[Y]?.[X]??-1;if(a<0||b<0||a===b)continue;const k=a<b?a+','+b:b+','+a;out.set(k,(out.get(k)??0)+1);}return out;}
const joined=(rooms,edges,skip=()=>false)=>{const p=new Map(rooms.map(r=>[r.id,r.id])),find=i=>p.get(i)===i?i:(p.set(i,find(p.get(i))),p.get(i));for(const e of edges)if(!skip(e))p.set(find(e.a),find(e.b));return find;};
/* Rooms by steps in the graph from one of them. */
function steps(rooms,edges,from){const d=new Map([[from,0]]),q=[from],prev=new Map();for(let i=0;i<q.length;i++)for(const e of edges){const n=e.a===q[i]?e.b:e.b===q[i]?e.a:null;if(n!==null&&!d.has(n)){d.set(n,d.get(q[i])+1);prev.set(n,q[i]);q.push(n);}}return {d,prev};}
/* severable: an environment may have cut what the plan joined. A link that lost its floor is then told in `cut`, instead of being an error; a
 * crossing tells its two `ends`, and the rooms come from them. */
function describe({terrain,owner,areas,rooms,entry,exit,hollow=0,severable=false}){
 const h=terrain.length,w=terrain[0].length,walk=(x,y)=>T.walkable(terrain[y]?.[x]),own=owner.map(r=>r.slice()),cells=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(walk(x,y))cells.push({x,y});
 // A piece of a link that does not reach both rooms is a recess of the one it touches.
 areas.forEach((a,i)=>{if(a.kind!=='link')return;for(const part of S.components(w,h,(x,y)=>own[y][x]===i)){const seen=new Map();for(const q of part)for(const [dx,dy] of S.DIR){const n=own[q.y+dy]?.[q.x+dx]??-1;if(n>=0&&n!==i)seen.set(n,(seen.get(n)??0)+1);}
  if(seen.has(a.a)&&seen.has(a.b)||!seen.size)continue;const to=[...seen].sort((p,q)=>(areas[q[0]].kind==='room')-(areas[p[0]].kind==='room')||q[1]-p[1]||p[0]-q[0])[0][0];for(const q of part)own[q.y][q.x]=to;}});
 const count=new Map();for(const {x,y} of cells)count.set(own[y][x],(count.get(own[y][x])??0)+1);
 // Belonging: each cell to the room it walks to first; a tie goes to the lower number. With `severable` nobody belongs across a crossing.
 const roomAt=S.grid(w,h,-1),bridge=(x,y)=>areas[own[y][x]].kind==='crossing',seeds=cells.filter(q=>areas[own[q.y][q.x]].kind==='room').sort((p,q)=>own[p.y][p.x]-own[q.y][q.x]||p.y-q.y||p.x-q.x);for(const q of seeds)roomAt[q.y][q.x]=own[q.y][q.x];
 for(const over of severable?[false,true]:[true])for(let i=0;i<seeds.length;i++){const q=seeds[i];for(const [dx,dy] of S.DIR){const X=q.x+dx,Y=q.y+dy;if(walk(X,Y)&&roomAt[Y][X]<0&&(over||!bridge(X,Y))){roomAt[Y][X]=roomAt[q.y][q.x];seeds.push({x:X,y:Y});}}}
 const live=rooms.filter(r=>count.has(r.id)),touch=contacts(own),near=(a,b)=>touch.has(Math.min(a,b)+','+Math.max(a,b)),edges=[],has=(a,b)=>edges.some(e=>e.a===a&&e.b===b||e.a===b&&e.b===a),add=(a,b,kind,via,origin,more={})=>edges.push({id:edges.length,a:Math.min(a,b),b:Math.max(a,b),kind,via,origin,...more});
 areas.forEach((a,i)=>{if(a.kind==='link'&&count.has(i)&&near(a.a,i)&&near(a.b,i))add(a.a,a.b,'galeria',i,a.origin);if(a.kind==='crossing'&&!a.ruined){const [p,q]=a.ends?a.ends.map(e=>roomAt[e.y][e.x]):[a.a,a.b];add(p,q,'travessia',i,'travessia',{length:a.length});}});
 const planned=new Set(areas.filter(a=>a.kind==='link').map(a=>Math.min(a.a,a.b)+','+Math.max(a.a,a.b)));
 for(const [k,n] of [...touch].sort((p,q)=>p[0]<q[0]?-1:1)){const [i,j]=k.split(',').map(Number),a=areas[i],b=areas[j];
  if(a.kind==='room'&&b.kind==='room'){add(i,j,n>=FUSED?'fusao':'contato',null,planned.has(k)?'particao':'geometria',{contact:n});continue;}
  if(a.kind==='crossing'||b.kind==='crossing')continue;const [r,l,by]=a.kind==='room'?[i,b,j]:b.kind==='room'?[j,a,i]:[null,a,i]; // a room that an environment opened has a higher number than the links
  if(r!==null){if(r!==l.a&&r!==l.b&&!has(r,l.a)&&!has(r,l.b))add(r,l.a,'encontro',by,'geometria');}
  else if(![a.a,a.b].some(q=>q===b.a||q===b.b)&&![a.a,a.b].some(p=>[b.a,b.b].some(q=>has(p,q))))add(a.a,b.a,'encontro',i,'geometria');}
 // Two galleries of a room that share a stretch: the planned link is there, by the areas of both.
 areas.forEach((a,i)=>{if(a.kind==='link'&&!has(a.a,a.b))add(a.a,a.b,'entroncamento',count.has(i)?i:null,a.origin,{through:areas.flatMap((b,j)=>b.kind==='link'&&[b.a,b.b].some(q=>q===a.a||q===a.b)?[j]:[])});});
 // Largest square body that goes from one side of the edge to the other by the areas of the edge.
 for(const e of edges){const set=new Set([e.a,e.b,e.via,...(e.through??[])]),mid=(x,y)=>e.through?false:e.via===null?own[y]?.[x]===e.a&&S.DIR.some(([a,b])=>own[y+b]?.[x+a]===e.b):own[y]?.[x]===e.via,ok=(x,y)=>walk(x,y)&&(set.has(own[y][x])||S.RING.some(([a,b])=>mid(x+a,y+b)));let k=1;for(;k<8;k++){const c=S.sweep(w,h,ok,k+1,(x,y)=>own[y]?.[x]===e.a);if(!cells.some(q=>own[q.y][q.x]===e.b&&c(q.x,q.y)))break;}e.width=areas[e.via]?.width??k;}
 const cut=[];if(severable){const kept=edges.filter(e=>e.kind!=='entroncamento'||e.width>1);for(const e of kept)if(e.kind==='galeria'&&e.width<2)e.kind='contato';
  // Rooms that only meet through what is left of other galleries.
  let one=joined(live,kept);for(const {x,y} of cells)for(const [X,Y] of [[x+1,y],[x,y+1]])if(walk(X,Y)&&!bridge(x,y)&&!bridge(X,Y)){const a=roomAt[y][x],b=roomAt[Y][X];if(one(a)!==one(b)){const e={a:Math.min(a,b),b:Math.max(a,b),kind:'encontro',via:own[y][x],origin:'geometria',width:1};kept.push(e);one=joined(live,kept);}}
  edges.splice(0,edges.length,...kept.map((e,id)=>({...e,id})));areas.forEach((a,i)=>{if(a.kind==='link'&&!has(a.a,a.b))cut.push(i);});}
 const degree=new Map(live.map(r=>[r.id,0]));for(const e of edges)for(const id of [e.a,e.b])degree.set(id,degree.get(id)+1);
 const at=p=>roomAt[p.y]?.[p.x]??-1,from=at(entry),to=exit?at(exit):-1,{d:stage,prev}=steps(live,edges,from),reach=S.distances(w,h,walk,[entry]),spine=new Set([from]);for(let n=to;n!==undefined&&n>=0;n=prev.get(n))spine.add(n);
 const one=joined(live,edges,e=>e.kind!=='fusao'),group=new Map();for(const r of live)group.set(one(r.id),[...(group.get(one(r.id))??[]),r.id]);
 const regions=[],regionAt=S.grid(w,h,-1),put=(kind,list,more={})=>{if(!list.length)return;for(const q of list)regionAt[q.y][q.x]=regions.length;regions.push({id:regions.length,kind,cells:list.length,...more});};
 const mine=new Map();for(const q of cells){const o=own[q.y][q.x];if(!mine.has(o))mine.set(o,[]);mine.get(o).push(q);}
 // The shore: floor within `hollow` cells of what cannot be crossed.
 const pits=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(T.impassable(terrain[y][x]))pits.push({x,y});const shore=(x,y)=>hollow>0&&pits.some(q=>Math.hypot(q.x-x,q.y-y)<=hollow),isle=id=>live.find(r=>r.id===id)?.kind==='ilha',end=id=>degree.get(id)===1&&id!==from&&id!==to;
 const bank=(x,y)=>areas[own[y]?.[x]]?.kind==='room'&&!isle(own[y][x])&&shore(x,y);if(hollow)for(const part of S.components(w,h,(x,y)=>walk(x,y)&&bank(x,y)))put('margem',part,{rooms:[...new Set(part.map(q=>own[q.y][q.x]))].sort((a,b)=>a-b)});
 for(const ids of group.values()){const list=ids.flatMap(id=>mine.get(id)).filter(q=>regionAt[q.y][q.x]<0),r=live.find(q=>q.id===ids[0]);put(ids.length>1?'formacao':r.kind==='ilha'?'ilha':end(r.id)?'ramo':'camara',list,{rooms:ids});}
 areas.forEach((a,i)=>{if(a.kind==='room'||!mine.has(i))return;put(a.kind==='crossing'?'travessia':end(a.a)||end(a.b)?'galeria-de-ramo':'galeria',mine.get(i),{rooms:a.kind==='crossing'&&(a.ends||a.ruined)?(a.ends??[]).map(at):[a.a,a.b]});});
 const info=live.map(r=>{const list=cells.filter(q=>roomAt[q.y][q.x]===r.id),inside=S.clearance(w,h,(x,y)=>own[y][x]===r.id),best=mine.get(r.id).reduce((a,q)=>{const s=inside(q.x,q.y)*10-Math.hypot(q.x-r.x,q.y-r.y);return s>a.s?{...q,s}:a;},{s:-1e9});
  return {id:r.id,kind:r.kind,bounds:r.bounds??null,reference:{x:best.x,y:best.y},cells:list.length,own:mine.get(r.id).length,degree:degree.get(r.id),depth:stage.get(r.id)??-1,distance:reach(best.x,best.y),spine:spine.has(r.id),...(r.from===undefined?{}:{from:r.from}),fused:group.get(one(r.id)).filter(id=>id!==r.id),anchors:0};});
 return {owner:own,roomAt,regionAt,rooms:info,edges,regions,entryRoom:from,exitRoom:to,...(severable?{cut}:{}),fusions:[...group.values()].filter(g=>g.length>1)};}

/* Side of the largest open square that covers each cell. */
function breadth(w,h,test){const v=S.grid(w,h,0);for(let k=1,left=true;left;k++){left=false;const gone=new Set(S.thin(w,h,test,k).map(q=>q.y*w+q.x));for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(test(x,y)&&!gone.has(y*w+x)){v[y][x]=k;left=true;}}return v;}
/* Numbers of one map, to compare and to find odd ones; none of them is a goal by itself. */
function measure(map){const {terrain,regions,rooms,edges,owner,areas,entry,exit}=map,links=edges.filter(e=>!['contato','encontro'].includes(e.kind)),h=terrain.length,w=terrain[0].length,walk=(x,y)=>T.walkable(terrain[y]?.[x]),inner=(w-2)*(h-2),flat=terrain.flat(),n=k=>flat.filter(v=>v===k).length;
 const reach=S.distances(w,h,walk,[entry]),clear=S.clearance(w,h,walk),size=breadth(w,h,walk),widths=[];let floor=0,far=0,open=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(walk(x,y)){floor++;far=Math.max(far,reach(x,y));open+=clear(x,y)>=2;if(['link','crossing'].includes(areas[owner[y][x]]?.kind))widths.push(size[y][x]);}
 const pillar=S.components(w,h,(x,y)=>terrain[y][x]===T.ROCK).filter(c=>c.every(q=>q.x>0&&q.y>0&&q.x<w-1&&q.y<h-1)),spine=rooms.filter(r=>r.spine).map(r=>r.id),side=edges.filter(e=>spine.includes(e.a)!==spine.includes(e.b)),rest=joined(rooms.filter(r=>!r.spine),edges.filter(e=>!spine.includes(e.a)&&!spine.includes(e.b)));
 return {columns:w,lines:h,rooms:rooms.length,regions:regions.length,fusions:map.fusions.reduce((a,g)=>a+g.length-1,0),floor,floorShare:floor/inner,largestRegion:Math.max(...regions.filter(r=>r.kind!=='galeria'&&r.kind!=='travessia').map(r=>r.cells)),largestSquare:Multi.quality(T.matrix(terrain)).largestOpenSquare,openCells:open,
  minWidth:links.length?Math.min(...links.map(e=>e.width)):null,narrowContacts:edges.length-links.length-edges.filter(e=>!links.includes(e)&&e.width>1).length,meanWidth:widths.length?widths.reduce((a,b)=>a+b,0)/widths.length:null,passageCells:widths.length,route:exit?reach(exit.x,exit.y):null,farthest:far,
  branches:new Set(side.map(e=>rest(spine.includes(e.a)?e.b:e.a))).size,deadEnds:rooms.filter(r=>r.degree===1&&r.id!==map.entryRoom&&r.id!==map.exitRoom).length,cycles:edges.length-rooms.length+1,unplanned:edges.filter(e=>e.origin==='geometria').length,
  pillars:pillar.length,pillarCells:pillar.reduce((a,c)=>a+c.length,0),impassable:n(T.ABYSS)+n(T.DEEP),impassableBodies:S.components(w,h,(x,y)=>T.impassable(terrain[y][x])).length,islands:rooms.filter(r=>r.kind==='ilha').length,crossings:edges.filter(e=>e.kind==='travessia').length,requiredCrossings:edges.filter(e=>e.required).length};}

const noted=(terrain,wet)=>r=>{for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++){const v=terrain[y][x];if(v!==T.FLOOR&&v!==T.ROCK&&!(wet&&v===T.SHALLOW))return true;}return false;};
/* Every place for a passage puzzle, as the planner of today sees them. */
function passages({terrain,anchors},{wet=false}={},each){const special=noted(terrain,wet);Passage.analyze(T.matrix(terrain),anchors,{dimensions:Policy.sokoban.dimensions,editCap:5,onCandidate:q=>{if(!special(q.rect))each(q);}});}
/* `wet`: places in shallow water count too. Places with potential, read with the same analysers that plan the puzzles today and with their own limits. Nothing is reserved or carved. */
function candidates(map,{wet=false}={}){const {terrain,anchors,rooms,roomAt,entry}=map,h=terrain.length,w=terrain[0].length,m=T.matrix(terrain),special=noted(terrain,wet);
 const pick=(list,score)=>{const out=[];for(const q of list.sort((a,b)=>score(a)-score(b)||a.rect.y-b.rect.y||a.rect.x-b.rect.x))if(out.length<6&&!out.some(o=>q.rect.x<o.rect.x+o.rect.w+2&&o.rect.x<q.rect.x+q.rect.w+2&&q.rect.y<o.rect.y+o.rect.h+2&&o.rect.y<q.rect.y+q.rect.h+2))out.push(q);return out.map(q=>({rect:q.rect,edits:q.edits}));};
 const corner=[],passage=[];Corner.analyze(m,anchors,{...Policy.sokoban,seed:0,id:'natural',onCandidate:q=>{if(Policy.sokoban.tiers.some(t=>t(q))&&!special(q.rect))corner.push(q);}});
 passages(map,{wet},q=>passage.push(q));
 const walk=(x,y)=>T.walkable(terrain[y]?.[x]),clear=S.clearance(w,h,walk),reach=S.distances(w,h,walk,[entry]),near=(q,l,d)=>l.some(p=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))<d),spots=(test,gap,max,score)=>{const l=[],out=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(terrain[y][x]===T.FLOOR&&test({x,y}))l.push({x,y});l.sort((a,b)=>score(b)-score(a)||a.y-b.y||a.x-b.x);for(const q of l)if(out.length<max&&!near(q,out,gap))out.push(q);return out;};
 const far=q=>reach(q.x,q.y),room=q=>rooms.find(r=>r.id===roomAt[q.y][q.x]);
 return {cantos:pick(corner,q=>q.edits),passagens:pick(passage,q=>q.edits),counts:{cantos:corner.length,passagens:passage.length},
  objetivos:rooms.filter(r=>r.id!==map.entryRoom&&clear(r.reference.x,r.reference.y)>=2).sort((a,b)=>b.distance-a.distance).slice(0,3).map(r=>r.reference),
  recompensas:rooms.filter(r=>r.degree===1&&r.id!==map.entryRoom&&r.id!==map.exitRoom).map(r=>r.reference),
  inimigos:spots(q=>clear(q.x,q.y)>=2&&far(q)>=8&&!near(q,anchors,4),4,16,q=>clear(q.x,q.y)),
  teleportes:spots(q=>clear(q.x,q.y)>=2&&!near(q,anchors,5),6,6,q=>far(q)),
  portais:spots(q=>clear(q.x,q.y)>=2&&(q.x<=3||q.y<=3||q.x>=w-4||q.y>=h-4)&&!near(q,anchors,6),6,6,q=>clear(q.x,q.y)),
  decoracao:spots(q=>clear(q.x,q.y)===1&&!near(q,anchors,2)&&['camara','ramo','formacao','margem'].includes(map.regions[map.regionAt[q.y][q.x]]?.kind)&&!!room(q),2,60,()=>0)};}
return Object.freeze({FUSED,contacts,describe,measure,passages,candidates,freeze});});
