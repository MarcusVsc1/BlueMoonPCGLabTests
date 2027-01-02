/* Rectangular, single-access spatial provider; no scene, solver or RNG state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureRectangularRegion=api;})(globalThis,function(){
'use strict';
const DIR=[[1,0],[-1,0],[0,1],[0,-1]], LIMITS=[2,5];
const dimensions=()=>Array.from({length:6},(_,i)=>i+5).flatMap(w=>Array.from({length:6},(_,i)=>i+5).filter(h=>w*h<=70).map(h=>({w,h})));
function analyze(m, anchors, opts={}){
 if(!Array.isArray(m)||m.length<3||!Array.isArray(m[0])||m[0].length<3||m.some(r=>r.length!==m[0].length||r.some(v=>v!==0&&v!==6)))throw Error('Matriz de geometria invalida');
 const H=m.length,W=m[0].length,N=W*H,area=(W-2)*(H-2),margin=opts.margin??2,cap=opts.editCap??5,sizes=opts.dimensions??dimensions(),limits=opts.limits??LIMITS.filter(l=>l<=cap);
 if(!Number.isInteger(margin)||margin<0||!Number.isFinite(cap)||cap<0||cap>100||!Array.isArray(sizes)||!sizes.length||sizes.some(({w,h})=>!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1)||!Array.isArray(limits)||limits.some(l=>!Number.isFinite(l)||l<0||l>cap))throw Error('Contrato retangular invalido');
 if(m.some((r,y)=>r.some((v,x)=>(y===0||x===0||y===H-1||x===W-1)&&v!==6)))throw Error('Borda externa aberta');
 if(!Array.isArray(anchors)||anchors.some(p=>!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<1||p.y<1||p.x>=W-1||p.y>=H-1))throw Error('Ancora invalida');
 const floor=Uint8Array.from(m.flat(),v=>v===0?1:0),total=floor.reduce((a,b)=>a+b,0),idx=(x,y)=>y*W+x;
 const a=[...new Set(anchors.map(p=>idx(p.x,p.y)))];if(!a.length||a.some(i=>!floor[i]))throw Error('Ancora fora do piso');
 const nbr=Array.from({length:N},(_,i)=>{const x=i%W,y=(i-x)/W;return DIR.map(([dx,dy])=>[x+dx,y+dy]).filter(([x,y])=>x>=0&&y>=0&&x<W&&y<H).map(([x,y])=>idx(x,y)).filter(j=>floor[j]);});
 const q=new Int32Array(N),blockedCells=new Uint8Array(N);
 // Loop by index: the engine makes `for...of` over these small lists slower after many calls. The order is the same.
 const bfs=(start,blocked)=>{const d=new Int16Array(N).fill(-1);let tail=0;if(floor[start]&&(!blocked||!blocked[start])){q[tail++]=start;d[start]=0;}for(let k=0;k<tail;k++){const i=q[k],next=d[i]+1;const near=nbr[i];for(let n=0;n<near.length;n++){const j=near[n];if(d[j]<0&&(!blocked||!blocked[j])){d[j]=next;q[tail++]=j;}}}return {d,count:tail};};
 const base=a.map(i=>bfs(i,null));if(base[0].count!==total)throw Error('Geometria original desconectada');
 const near=Float64Array.from(floor,(_,i)=>floor[i]?Math.min(...base.map(b=>b.d[i])):0),central=new Float64Array(N);let pairs=0;
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){pairs++;const len=base[i].d[a[j]];for(let k=0;k<N;k++)if(floor[k]&&base[i].d[k]+base[j].d[k]===len)central[k]++;}
 const prefix=v=>{const p=Array.from({length:H+1},()=>new Float64Array(W+1));for(let y=0;y<H;y++)for(let x=0;x<W;x++)p[y+1][x+1]=v[idx(x,y)]+p[y][x+1]+p[y+1][x]-p[y][x];return p;};
 const F=prefix(floor),C=prefix(central),D=prefix(near),sum=(p,x,y,w,h)=>p[y+h][x+w]-p[y][x+w]-p[y+h][x]+p[y][x];
 const counts={rectangles:0,anchor:0,cost:0,access:0,disconnect:0,acceptedRectangles:0,acceptedDoors:0},byLimit=Object.fromEntries(limits.map(l=>[l,{rectangles:0,doors:0,bySize:{}}]));
 const inc=(o,k,n=1)=>o[k]=(o[k]||0)+n,fnv=(s,h)=>{for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h;},start=2166136261,named=fnv(`${opts.seed}:${opts.id}:`,start),known=opts.seed!=null&&opts.id!=null,tieOf=(place,own)=>known?own:fnv(`${opts.seed??0}:${opts.id??''}:${place}`,start)>>>0; // the name of the map is read once
 for(const {w,h} of sizes)for(let y=1;y+h<=H-1;y++)for(let x=1;x+w<=W-1;x++){
  counts.rectangles++;const L=x-1,T=y-1,R=x+w,B=y+h,ow=w+2,oh=h+2,inside=i=>{const xx=i%W,yy=(i-xx)/W;return xx>=L&&xx<=R&&yy>=T&&yy<=B;};
  if(a.some(inside)){counts.anchor++;continue;}
  const innerFloor=sum(F,x,y,w,h),outerFloor=sum(F,L,T,ow,oh),rimFloor=outerFloor-innerFloor,carve=w*h-innerFloor,rimCount=ow*oh-w*h;
  // Interior is simulated as fully available, not as a generated board. This is
  // a conservative geometric opening cost; MCTS may eventually retain walls.
  if(100*(carve+Math.max(0,rimFloor-1))>cap*area){counts.cost++;continue;}
  const doors=[];for(const [dx,dy] of DIR){const n=dx?h:w;for(let t=0;t<n;t++){const xx=dx?(dx===1?R:L):x+t,yy=dy?(dy===1?B:T):y+t,ox=xx+dx,oy=yy+dy,ax=ox+dx,ay=oy+dy;
    if(ax<1||ay<1||ax>=W-1||ay>=H-1||!floor[idx(ox,oy)]||!floor[idx(ax,ay)])continue;
    const open=1-floor[idx(xx,yy)],seal=rimFloor-floor[idx(xx,yy)],edits=carve+open+seal;if(100*edits<=cap*area)doors.push({x:xx,y:yy,inside:{x:xx-dx,y:yy-dy},outside:{x:ox,y:oy},approach:{x:ax,y:ay},open,seal,edits});}}
  if(!doors.length){counts.access++;continue;}
  blockedCells.fill(0);for(let yy=T;yy<=B;yy++)blockedCells.fill(1,yy*W+L,yy*W+R+1);
  const ext=bfs(a[0],blockedCells);if(ext.count!==total-outerFloor||!ext.count){counts.disconnect++;continue;}
  let detour=0,maxDetour=0;for(let i=0;i<a.length-1;i++){const d=i===0?ext.d:bfs(a[i],blockedCells).d;for(let j=i+1;j<a.length;j++){const delta=d[a[j]]-base[i].d[a[j]];detour+=delta;maxDetour=Math.max(maxDetour,delta);}}
  const zx=Math.max(1,L-margin),zy=Math.max(1,T-margin),zr=Math.min(W-2,R+margin),zb=Math.min(H-2,B+margin),zoneFloor=sum(F,zx,zy,zr-zx+1,zb-zy+1),maskFloor=zoneFloor-outerFloor;
  const pathExposure=pairs&&outerFloor?sum(C,L,T,ow,oh)/(pairs*outerFloor):0,anchorDistance=outerFloor?sum(D,L,T,ow,oh)/outerFloor:0;
  counts.acceptedRectangles++;counts.acceptedDoors+=doors.length;
  const zxAnchor=a.some(i=>{const xx=i%W,yy=(i-xx)/W;return xx>=zx&&xx<=zr&&yy>=zy&&yy<=zb;});
  // Report overlap with anchors separately; native placement already excludes them.
  if(zxAnchor)counts.maskAnchor=(counts.maskAnchor||0)+1;
  const make=door=>({rect:{x,y,w,h},door,edits:door.edits,editPercent:100*door.edits/area,carve,seal:door.seal,openDoor:door.open,wallReuse:(rimCount-1-door.seal)/(rimCount-1),naturalFloor:innerFloor/(w*h),anchorDistance,detour,maxDetour,pathExposure,originalFloor:total,exteriorFloor:ext.count,maskFloor,combatFloor:ext.count-maskFloor,combatLoss:zoneFloor/total,maskAnchor:zxAnchor,tie:tieOf(`${x},${y},${w},${h},${door.x},${door.y}`,bestTie)});
  // For these objectives all doors on a rectangle differ only in edits/reuse;
  // minimum cost dominates the other doors. Uniform control is sampled separately.
  let best=null,bestTie=Infinity;for(const door of doors){if(best&&door.edits>best.edits)continue;const tie=fnv(`${x},${y},${w},${h},${door.x},${door.y}`,named)>>>0;if(!best||door.edits<best.edits||tie<bestTie){best=door;bestTie=tie;}}
  const q=make(best);
  for(const lim of limits){if(q.editPercent>lim)continue;const b=byLimit[lim];b.rectangles++;b.doors+=doors.filter(d=>100*d.edits<=lim*area).length;inc(b.bySize,`${w}x${h}`);}
  opts.onCandidate?.(q);

 }
 return {counts,byLimit,originalFloor:total,interiorArea:area,anchors:a.length};
}
function simulate(m,q){const copy=m.map(r=>r.slice()),{x,y,w,h}=q.rect;for(let yy=y-1;yy<=y+h;yy++)for(let xx=x-1;xx<=x+w;xx++)copy[yy][xx]=(xx>=x&&xx<x+w&&yy>=y&&yy<y+h)||(xx===q.door.x&&yy===q.door.y)?0:6;return copy;}
function mask(m,q,margin=2,anchors=[]){const {x,y,w,h}=q.rect,keys=new Set(anchors.map(p=>`${p.x},${p.y}`)),all=[],excludedCells=[],overlap=[];for(let yy=Math.max(1,y-1-margin);yy<=Math.min(m.length-2,y+h+margin);yy++)for(let xx=Math.max(1,x-1-margin);xx<=Math.min(m[0].length-2,x+w+margin);xx++){if(m[yy][xx]!==0)continue;const p={x:xx,y:yy};all.push(p);(keys.has(`${xx},${yy}`)?overlap:excludedCells).push(p);}return {all,excludedCells,overlap};}
function prepare(m,q,opts={}){const matrix=simulate(m,q),ex=mask(matrix,q,opts.margin??2,opts.anchors??[]),edits=[];for(let y=0;y<m.length;y++)for(let x=0;x<m[0].length;x++)if(matrix[y][x]!==m[y][x])edits.push({x,y,from:m[y][x],to:matrix[y][x]});if(edits.length!==q.edits)throw Error('Custo de intervencao divergente');return {matrix,edits,...ex};}
return Object.freeze({analyze,simulate,mask,prepare,dimensions,LIMITS});});
