/* Gives the plan its natural body. Two layers: the skeleton, blocks of two cells that follow each link from room to room and are always
 * open, so that what the plan joins is joined by construction; and the depth fields of chambers and galleries, which widen it. The deepest
 * area owns a cell. Rock stays between areas that the plan does not join. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalStructure'));if(common)module.exports=api;else root.BMAdventureNaturalCarving=api;})(globalThis,function(S,Plan){'use strict';
const VOID=-2,{clamp,dist}=Plan;
const blob=(x,y,rx,ry,turn=0)=>({x,y,rx,ry,c:Math.cos(turn),s:Math.sin(turn)});
/* A chamber: one ellipse and two smaller lobes, never the same twice. */
function chamber(q,r){const turn=r()*3.14,out=[blob(q.x,q.y,q.rx,q.ry)];for(let i=0;i<2;i++){const a=turn+i*(1.6+r()*1.6),k=.45+r()*.3;out.push(blob(q.x+Math.cos(a)*q.rx*.55,q.y+Math.sin(a)*q.ry*.55,q.rx*k,q.ry*k,r()*3.14));}return out;}
/* Depth inside the area, in cells; negative outside. */
function field(w,h,{blobs=[],path=[]}){const v=new Float32Array(w*h).fill(-9),box=(q,k,f)=>{for(let y=Math.max(1,Math.floor(q.y-k));y<=Math.min(h-2,q.y+k);y++)for(let x=Math.max(1,Math.floor(q.x-k));x<=Math.min(w-2,q.x+k);x++){const d=f(x-q.x,y-q.y);if(d>v[y*w+x])v[y*w+x]=d;}};
 for(const b of blobs)box(b,Math.max(b.rx,b.ry)+3,(X,Y)=>(1-Math.hypot((X*b.c+Y*b.s)/b.rx,(Y*b.c-X*b.s)/b.ry))*Math.min(b.rx,b.ry));for(const q of path)box(q,q.r+2,(X,Y)=>q.r-Math.hypot(X,Y));return v;}
/* Blocks (upper left cells) through the points, one step of one cell at a time. */
function blocks(points){const out=[{...points[0]}];for(const q of points)for(let c=out.at(-1);c.x!==q.x||c.y!==q.y;c=out.at(-1)){const X=q.x-c.x,Y=q.y-c.y;out.push(Math.abs(X)>Math.abs(Y)?{x:c.x+Math.sign(X),y:c.y}:{x:c.x,y:c.y+Math.sign(Y)});}return out;}
const four=q=>[q,{x:q.x+1,y:q.y},{x:q.x,y:q.y+1},{x:q.x+1,y:q.y+1}];

function carve({w,h,anchors,rooms,links,pit,p,stream}){
 const r=stream('formas'),radius=S.noise(stream('largura')(),4),isPit=(x,y)=>!!pit?.is(x,y),touches=(q,k=0)=>{for(let y=q.y-k;y<=q.y+1+k;y++)for(let x=q.x-k;x<=q.x+1+k;x++)if(isPit(x,y))return true;return false;};
 const areas=rooms.map(q=>({kind:'room',room:q.id,a:q.id})),bodies=rooms.map(q=>({blobs:q.kind==='ilha'?[]:q.kind==='passagem'?[blob(q.x,q.y,q.rx,q.ry)]:chamber(q,r),path:[]})),bones=[],into=(q,[a,b,c,d])=>({x:clamp(Math.floor(q.x),a+1,c-2),y:clamp(Math.floor(q.y),b+1,d-2)}),all=[0,0,w-1,h-1];
 // A winding leg inside some bounds: blocks of its skeleton. Rooms moved by a hollow may be anywhere.
 const leg=(a,b,bounds)=>blocks(S.path([a,b],p.sway,r).map(q=>into(q,pit?all:bounds))),width=(list,s)=>list.map((q,i)=>({x:q.x+.5,y:q.y+.5,r:Math.max(p.narrow,(p.narrow+p.wide)/2+radius(i*.8,s*97)*(p.wide-p.narrow)*.8)})),bone=(list,area,own=false)=>bones.push({list,area,own}),until=list=>{const i=list.findIndex(q=>touches(q));return i<0?list:list.slice(0,i);};
 for(const q of rooms)if(q.kind!=='ilha')bone([into(q,pit?all:q.bounds)],q.id,true);
 for(const [i,q] of anchors.entries()){const o=Plan.home(rooms,q),list=until(leg(q,o,o.bounds));bodies[o.id].blobs.push(blob(q.x,q.y,2.1,2.1));bodies[o.id].path.push(...width(list,50+i));bone(list,o.id);}
 const kept=[];for(const q of links){const a=rooms[q.a],b=rooms[q.b],s=q.start,x=q.axis==='x',at=k=>x?{x:q.seam+k,y:s}:{x:s,y:q.seam+k},g=[at(-2),at(-1),at(0),at(1)],first=leg(a,g[0],a.bounds),last=leg(g[3],b,b.bounds),list=blocks([...first,...g,...last]);if(pit&&list.some(c=>touches(c)))continue;kept.push(q);const id=areas.length;
  areas.push({kind:'link',a:q.a,b:q.b,origin:q.origin,fused:q.fused});if(q.fused){const k=Math.max(2,Math.min(a.rx,a.ry,b.rx,b.ry)*.75),wide=(l,o)=>bodies[o].path.push(...l.map(c=>({x:c.x+.5,y:c.y+.5,r:k})));wide([...first,g[0],g[1]],q.a);wide([g[2],g[3],...last],q.b);bodies.push({});bone(blocks([...first,g[0]]),q.a);bone([g[1],g[2]],id);bone(blocks([g[3],...last]),q.b);}
  else{bodies.push({path:width(list,q.a*31+q.b)});bone(list,id);bone([g[1],g[2]],id,true);}}
 const fields=bodies.map(b=>field(w,h,b));
 // Pockets: small rooms in the rock left inside a room's bounds, each at the end of a branch of its own.
 for(let i=0;i<(p.pockets??0);i++){const r=stream('ramo:'+i),free=S.clearance(w,h,(x,y)=>x>1&&y>1&&x<w-2&&y<h-2&&fields.every(f=>f[y*w+x]<-.9));let best=null;for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)if(free(x,y)>=2){const o=Plan.home(rooms,{x,y}),[a,b,c,d]=o.bounds,far=dist(o,{x,y});if(far<4||x<a+2||x>c-2||y<b+2||y>d-2)continue;const s=free(x,y)+Math.min(far,9)*.35+r()*3;if(!best||s>best.s)best={x,y,s,o};}
  if(!best)break;const k=Math.min(2.4,1.2+r()*.6+free(best.x,best.y)*.25),id=areas.length,q={id,kind:'bolsao',x:best.x,y:best.y,rx:k*(.9+r()*.3),ry:k*(.9+r()*.3)},list=leg(best.o,q,best.o.bounds);rooms.push(q);kept.push({a:best.o.id,b:id,origin:'ramo',fused:false});
  areas.push({kind:'room',room:id,a:id},{kind:'link',a:best.o.id,b:id,origin:'ramo',fused:false});fields.push(field(w,h,{blobs:chamber(q,r)}),field(w,h,{path:width(list,200+i)}));bone([into(q,best.o.bounds)],id,true);bone(list,id+1);}
 if(pit){ // The bank: blocks all along the hollow, wider here and narrower there, of the nearest room.
  const n=S.noise(stream('margem')(),p.grain),land=rooms.filter(q=>q.kind!=='ilha'),near=q=>land.reduce((a,b)=>dist(b,q)<dist(a,q)?b:a);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){if(isPit(x,y))continue;const d=Math.min(...pit.cells.map(q=>dist(q,{x,y}))),v=Math.max(2.05,p.edge*(1+.45*n(x,y)))-d;if(v>0){const f=fields[near({x,y}).id];f[y*w+x]=Math.max(f[y*w+x],v);}if(x<w-2&&y<h-2&&!touches({x,y})&&touches({x,y},1))bone([{x,y}],near({x,y}).id);}
  // Each group of rooms reaches the bank at least once.
  const g=new Map(land.map(q=>[q.id,q.id])),find=i=>g.get(i)===i?i:find(g.get(i));for(const l of kept)g.set(find(l.a),find(l.b));for(const id of new Set(land.map(q=>find(q.id)))){let best=null;for(const q of land.filter(q=>find(q.id)===id))for(const c of pit.cells){const d=dist(q,c);if(!best||d<best.d)best={q,c,d};}const list=until(blocks([into(best.q,all),into(best.c,all)]));if(list.length){const f=field(w,h,{path:width(list,id+400)});f.forEach((v,i)=>{if(v>fields[best.q.id][i])fields[best.q.id][i]=v;});bone(list,best.q.id);}}}
 // Rooms fused one after the other are one space: no wall is kept inside it.
 const one=new Map(rooms.map(q=>[q.id,q.id])),space=i=>one.get(i)===i?i:space(one.get(i));for(const q of kept)if(q.fused)one.set(space(q.a),space(q.b));const ends=areas.map((a,i)=>a.kind==='room'?[space(i)]:[space(a.a),space(a.b)]),friend=(i,j)=>i===j||!!pit&&areas[i].kind==='room'&&areas[j].kind==='room'||ends[i].some(q=>ends[j].includes(q));
 const owner=S.grid(w,h,-1),core=S.grid(w,h,0),claim=S.grid(w,h,-1),n=S.noise(stream('borda')(),p.grain),fine=S.noise(stream('borda-fina')(),1.6),tilt=areas.map((_,i)=>S.noise(stream('divisa:'+i)(),2.6));
 const val=(o,x,y)=>{const f=fields[o][y*w+x];if(f<-4)return -9;const e=(n(x,y)*.75+fine(x,y)*.35)*p.rough;return f+(areas[o].kind==='link'?e*.45:e)+tilt[o](x,y)*.55*p.rough;},deepest=(x,y,test)=>{let top=-1,v=-9;for(let o=0;o<areas.length;o++)if(test(o)){const a=val(o,x,y);if(a>v){v=a;top=o;}}return {top,v};};
 for(const b of bones)for(const q of b.list)for(const c of four(q))if(S.inside(owner,c.x,c.y)&&!isPit(c.x,c.y)){if(b.own){owner[c.y][c.x]=b.area;}if(claim[c.y][c.x]<0||b.own)claim[c.y][c.x]=b.area;core[c.y][c.x]=2;}
 for(const q of anchors)for(let y=q.y-1;y<=q.y+1;y++)for(let x=q.x-1;x<=q.x+1;x++)if(S.inside(owner,x,y)&&!isPit(x,y)){if(claim[y][x]<0)claim[y][x]=Plan.home(rooms,q).id;core[y][x]=2;}
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){if(isPit(x,y)){owner[y][x]=VOID;continue;}const c=claim[y][x];if(c>=0){if(owner[y][x]<0){const t=deepest(x,y,o=>friend(o,c));owner[y][x]=t.v>0?t.top:c;}continue;}
  const {top,v}=deepest(x,y,()=>true);if(v<=0||S.RING.some(([a,b])=>{const c=claim[y+b]?.[x+a]??-1;return c>=0&&!friend(c,top);}))continue;let split=false;for(let o=0;!split&&o<areas.length;o++)split=!friend(o,top)&&val(o,x,y)>Math.max(0,v-p.rock);if(!split)owner[y][x]=top;}
 for(const q of rooms)if(q.kind==='ilha')for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(dist(q,{x,y})<=q.rx+(q.rx>1.6?fine(x,y)*.6:0)&&isPit(x,y)){owner[y][x]=q.id;if(dist(q,{x,y})<1.5)core[y][x]=2;}
 return {owner,core,areas,rooms,links:kept,friend};}
return Object.freeze({VOID,blob,field,blocks,carve});});
