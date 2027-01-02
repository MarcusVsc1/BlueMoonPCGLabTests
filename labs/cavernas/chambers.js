/* Laboratory — natural chambers of a grid: open places that a few cells can close. It knows no theme, identity, tileset, enemy or puzzle: it asks what can
 * be walked, what is shallow and what must stay outside, and tells cells. What a chamber is good for is the question of whoever asks.
 * Around each open point the ground is taken up to some steps; the fewest cells that part it from the outside are its accesses (a minimum cut, the one nearest
 * to the centre), so the necks of the cave are found by themselves and the inside is, by construction, everything they close. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(common?require('../../model/AdventureNaturalShapes'):root.BMAdventureNaturalShapes);if(common)module.exports=api;else root.BMNaturalChambers=api;})(globalThis,function(S){'use strict';
/* open: least clearance of a centre (2: a 3 x 3 square). steps: how much ground is taken around it. slack: how much further an access may be. */
const config=Object.freeze({open:2,centres:16,steps:Object.freeze([2,3,4,5,6,7]),slack:4,maxGates:12});
/* The fewest cells between `from` and `out`; null when more than `max`. Paths that share no cell, one at a time. */
function cut(w,h,walk,from,out,max){const n=w*h,src=new Uint8Array(n),dst=new Uint8Array(n),through=new Uint8Array(n),flow=new Uint8Array(n*4),step=[1,-1,w,-w],back=[1,0,3,2];for(const v of from)src[v]=1;for(const v of out){if(src[v])return null;dst[v]=1;}
 const prev=new Int32Array(n*2),queue=new Int32Array(n*2);
 // Node 2v: before the cell; 2v+1: after it. A cell of the middle lets one path through.
 for(let paths=0;;paths++){prev.fill(-1);let a=0,b=0,end=-1;const push=(node,p)=>{if(prev[node]===-1){prev[node]=p;queue[b++]=node;}};for(const v of from){prev[2*v]=-2;push(2*v+1,-2);}
  while(a<b&&end<0){const node=queue[a++],v=node>>1;if(node&1){for(let d=0;d<4;d++){const u=v+step[d];if(!walk[u]||src[u])continue;if(dst[u]){prev[2*u]=node;end=u;break;}push(2*u,node);}if(through[v]&&!src[v])push(2*v,node);}
   else{if(!through[v])push(2*v+1,node);for(let d=0;d<4;d++){const u=v+step[d];if(u>=0&&u<n&&walk[u]&&flow[u*4+back[d]])push(2*u+1,node);}}}
  if(end<0){const inside=[],gates=[];for(let v=0;v<n;v++)if(walk[v]){if(src[v]||prev[2*v+1]!==-1)inside.push(v);else if(prev[2*v]!==-1)gates.push(v);}return {inside,gates};}
  if(paths===max)return null;
  for(let node=2*end;node>=0;){const p=prev[node];if(p<0)break;const u=p>>1,v=node>>1;if(u===v)through[v]=node&1?1:0;else{const d=step.indexOf(v-u);if(p&1)flow[u*4+d]++;else flow[v*4+back[d]]--;}node=p;}}}
/* What can be said of a set of cells and its accesses. narrow: no 3 x 3 square covers them; useful: the others; roomy: those that a 4 x 4 square covers. */
function describe(w,h,walk,shallow,inside,gates){const own=new Uint8Array(w*h),gate=new Set(gates),is=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&own[y*w+x]===1,at=v=>({x:v%w,y:(v-v%w)/w});for(const v of inside)own[v]=1;
 const cells=inside.map(at),clear=S.clearance(w,h,is),narrow=S.thin(w,h,is,3),close=S.thin(w,h,is,4),wet=cells.filter(p=>shallow(p.x,p.y)),core=cells.filter(p=>clear(p.x,p.y)>=2),contour=cells.filter(p=>clear(p.x,p.y)===1);
 const x=Math.min(...cells.map(p=>p.x)),y=Math.min(...cells.map(p=>p.y)),bounds={x,y,w:Math.max(...cells.map(p=>p.x))-x+1,h:Math.max(...cells.map(p=>p.y))-y+1};
 // Whatever is not walked and touches only the chamber: a pillar, a pool, a pit.
 const wide=(a,b)=>a>=x-1&&b>=y-1&&a<=x+bounds.w&&b<=y+bounds.h&&!is(a,b),obstacles=S.components(w,h,wide).filter(l=>l.every(p=>!walk[p.y*w+p.x]&&p.x>=x&&p.y>=y&&p.x<x+bounds.w&&p.y<y+bounds.h));
 const accesses=S.components(w,h,(a,b)=>gate.has(b*w+a)).map(l=>({cells:l,width:l.length}));for(let i=0;i<accesses.length;i++)for(let j=accesses.length-1;j>i;j--)if(accesses[i].cells.some(p=>accesses[j].cells.some(q=>Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))<=1))){accesses[i]={cells:[...accesses[i].cells,...accesses[j].cells],width:accesses[i].width+accesses[j].width};accesses.splice(j,1);j=accesses.length;}
 const useful=cells.length-narrow.length,open=Math.max(...cells.map(p=>clear(p.x,p.y)));
 return {cells,gates:gates.map(at),accesses,core,contour,narrow,wet,obstacles,bounds,total:cells.length,useful,roomy:cells.length-close.length,dry:cells.length-wet.length,open,parts:S.components(w,h,is).length,fill:cells.length/(bounds.w*bounds.h),score:useful*(useful/cells.length)+(cells.length-close.length)/2-3*gates.length};}
/* outside: cells that no chamber may have, inside or as an access. Best first; the same input gives the same list. */
function detect({w,h,walk:test,shallow=()=>false,outside=[]},opts={}){const o={...config,...opts},walk=new Uint8Array(w*h),clear=S.clearance(w,h,(x,y)=>x>0&&y>0&&x<w-1&&y<h-1&&test(x,y)),out=new Set(outside.map(p=>p.y*w+p.x)),tops=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(test(x,y))walk[y*w+x]=1;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const c=clear(x,y);if(c>=o.open&&S.RING.every(([a,b])=>clear(x+a,y+b)<=c))tops.push({x,y,c});}
 const centres=[],seen=new Map(),on=(x,y)=>walk[y*w+x]===1;for(const t of tops.sort((a,b)=>b.c-a.c||a.y-b.y||a.x-b.x))if(centres.length<o.centres&&!centres.some(q=>Math.abs(q.x-t.x)+Math.abs(q.y-t.y)<=2))centres.push(t);
 // Necks (no 3 x 3 square covers them) and the ground beside what must stay outside are left for the accesses.
 const near=new Set(outside.flatMap(p=>[p,...S.DIR.map(([a,b])=>({x:p.x+a,y:p.y+b}))]).map(p=>p.y*w+p.x));for(const p of S.thin(w,h,on,3))near.add(p.y*w+p.x);
 for(const centre of centres){const d=S.distances(w,h,on,[centre]),free=S.distances(w,h,(x,y)=>on(x,y)&&!near.has(y*w+x),[centre]);for(const r of o.steps){const from=[],far=[];for(let v=0;v<w*h;v++)if(walk[v]){const x=v%w,y=(v-x)/w,n=d(x,y),m=free(x,y);if(m>=0&&m<=r)from.push(v);else if(n<0||n>r+o.slack||out.has(v))far.push(v);}
   if(!far.length||!from.length)continue;const q=cut(w,h,walk,from,far,o.maxGates);if(!q||!q.gates.length)continue;const k=q.inside.join();if(!seen.has(k))seen.set(k,{centre:{x:centre.x,y:centre.y},...describe(w,h,walk,shallow,q.inside,q.gates)});}}
 return [...seen.values()].sort((a,b)=>b.score-a.score||a.centre.y-b.centre.y||a.centre.x-b.centre.x||a.total-b.total);}
return Object.freeze({config,cut,describe,detect});});
