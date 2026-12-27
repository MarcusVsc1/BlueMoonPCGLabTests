/* Logical, conservative swept-box certificate. Physical Scene replay belongs to runtime. */
(function(root,f){const a=f(root);if(typeof module==='object'&&module.exports)module.exports=a;else root.BMAdventureSpikeSolver=a;})(globalThis,function(root){'use strict';
const key=p=>`${p.x},${p.y}`,z=32,half=6,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
// Lyra stands still while swinging (0.2 s); the chest releases the reward 0.55 s after the hit.
const SWING=12,RELEASE=33,PICKUP=18,HEART=24;
// Resolved on use: the chest script loads after the planners.
const chest=()=>typeof module==='object'&&module.exports?require('./AdventureChest'):root.BMAdventureChest;
function safeCells(m,anchor,hazards){const safe=p=>m[p.y]?.[p.x]===0&&!hazards.has(key(p)),reach=new Set(),queue=[];if(safe(anchor)){queue.push(anchor);reach.add(key(anchor));}for(let i=0;i<queue.length;i++)for(const [dx,dy] of dirs){const p={x:queue[i].x+dx,y:queue[i].y+dy};if(safe(p)&&!reach.has(key(p))){reach.add(key(p));queue.push(p);}}return reach;}

// Every pixel Lyra can walk to from the entrance without ever touching a spike, retracted or not
// (native feet contact, 1 px grid). For a reward anchor, returns the cells she could take it from.
function exposure(m,r,anchors,spikes){
 const Chest=chest(),reach=safeCells(m,anchors[0],new Map(spikes.map(p=>[key(p),p])));
 const x0=(r.x-1)*z,y0=(r.y-1)*z,W=(r.w+2)*z+1,H=(r.h+2)*z+1,grid=new Uint8Array(W*H);
 const block=(l,rg,t,b)=>{for(let y=Math.max(t-y0,0);y<=Math.min(b-y0,H-1);y++)grid.fill(1,y*W+Math.max(l-x0,0),y*W+Math.max(Math.min(rg-x0,W-1)+1,0));};
 for(let y=r.y-2;y<=r.y+r.h+1;y++)for(let x=r.x-2;x<=r.x+r.w+1;x++)if(m[y]?.[x]!==0)block(x*z-half+1,x*z+z+half-1,y*z-half+1,y*z+z+half-1);
 // Feet 10x10 one pixel below her position against the 24x24 spike: contact while both offsets < 17.
 for(const p of spikes){const x=p.x*z+16,y=p.y*z+16;block(x-16,x+16,y-17,y+15);}
 const stack=[],visit=(x,y)=>{if(x<0||y<0||x>=W||y>=H||grid[y*W+x])return;grid[y*W+x]=2;stack.push(y*W+x);};
 for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++){const inside=x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;if(!inside&&reach.has(key({x,y})))visit(x*z+16-x0,y*z+16-y0);}
 while(stack.length){const i=stack.pop(),x=i%W,y=(i-x)/W;visit(x+1,y);visit(x-1,y);visit(x,y+1);visit(x,y-1);}
 return anchor=>{const cells=new Set();for(let y=anchor.y-32;y<=anchor.y+45;y++)for(let x=anchor.x-40;x<=anchor.x+40;x++){
  if(x<x0||y<y0||x>=x0+W||y>=y0+H||grid[(y-y0)*W+x-x0]!==2)continue;
  // The chest is opened by the sword; a loose heart is taken by walking into it.
  if(Math.abs(x-anchor.x)<=HEART&&Math.abs(y-anchor.y)<=HEART||Chest.strikes({x,y},anchor))cells.add(key({x:Math.floor(x/z),y:Math.floor(y/z)}));
 }return cells;};
}

// Layouts whose reward cannot be taken without stepping on a spike, in order of preference: the
// pattern as drawn; the reward moved to another tile; spikes added around it (single-group only).
// The cross is exempt and used as drawn (accepted design: a diagonal spot may reach its chest). It
// still needs solve() to find a damage-free run.
function secure(m,r,anchors,L){
 if(L.kind==='cross')return [L];
 const exposed=exposure(m,r,anchors,L.spikes),centre=L.rewardPixel;if(!exposed(centre).size)return [L];
 const distance=p=>(p.x-centre.x)**2+(p.y-centre.y)**2,tiles=[];
 for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)tiles.push({x:x*z+16,y:y*z+16});
 tiles.sort((a,b)=>distance(a)-distance(b)||a.y-b.y||a.x-b.x);
 const out=tiles.filter(p=>!exposed(p).size).slice(0,3).map(rewardPixel=>({...L,rewardPixel}));
 if(L.groups.length!==1)return out;
 const spikes=L.spikes.slice(),have=new Set(spikes.map(key));
 for(let cells=exposed(centre);cells.size;cells=exposure(m,r,anchors,spikes)(centre)){
  const added=[...cells].map(k=>{const [x,y]=k.split(',').map(Number);return {x,y,group:L.groups[0]};})
   .filter(p=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h&&!have.has(key(p)));
  if(!added.length)return out;
  for(const p of added){have.add(key(p));spikes.push(p);}
 }
 spikes.sort((a,b)=>a.y-b.y||a.x-b.x);out.push({...L,spikes,guarded:spikes.length-L.spikes.length});
 return out;
}

// A damage-free run: in, strike the solid chest, take the slid reward, out.
function solve(m,r,anchors,L,timing,speed,{maxStates=400000}={}){if(!(Number.isFinite(speed)&&speed>0)||!anchors.length)return {ok:false,reason:'invalid-speed-or-anchors'};const Chest=chest(),hazards=new Map(L.spikes.map(p=>[key(p),1<<p.group])),floor=p=>m[p.y]?.[p.x]===0;const reach=safeCells(m,anchors[0],hazards);if(!anchors.every(p=>reach.has(key(p))))return {ok:false,reason:'anchor-route-exposed'};
const reward=L.rewardPixel,body=Chest.body(reward),blocked=(a,b)=>Math.max(a.x,b.x)+half>body.x-body.w/2&&Math.min(a.x,b.x)-half<body.x+body.w/2&&Math.max(a.y,b.y)+half>body.y-body.h/2&&Math.min(a.y,b.y)-half<body.y+body.h/2;
const nodes=[],index=new Map(),edges=[];function add(p){let i=index.get(key(p));if(i==null){i=nodes.length;index.set(key(p),i);nodes.push(p);edges.push([]);}return i;}
const starts=[];for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++){if(!floor({x,y}))continue;const inside=x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;if(!inside&&!reach.has(key({x,y})))continue;const p={x:x*z+16,y:y*z+16};if(blocked(p,p))continue;const i=add(p);if(!inside)starts.push(i);}if(!starts.length)return {ok:false,reason:'no-safe-waiting-cell'};
// A chest on a tile centre covers that tile's spike: no path enters its contact area. One sitting
// between tiles (even-sided rooms) covers none of them.
const covered=reward.x%z===z/2&&reward.y%z===z/2?key({x:Math.floor(reward.x/z),y:Math.floor(reward.y/z)}):null;
function swept(a,b){let mask=0;for(let y=Math.floor((Math.min(a.y,b.y)-half)/z);y<=Math.floor((Math.max(a.y,b.y)+half-1e-7)/z);y++)for(let x=Math.floor((Math.min(a.x,b.x)-half)/z);x<=Math.floor((Math.max(a.x,b.x)+half-1e-7)/z);x++){if(!floor({x,y}))return -1;if(key({x,y})!==covered)mask|=hazards.get(key({x,y}))||0;}return mask;}
function link(a,b){if(a===b)return;const p=nodes[a],q=nodes[b];if(p.x!==q.x&&p.y!==q.y)throw Error('Diagonal');const mask=swept(p,q);if(mask<0||blocked(p,q))return;const dt=Math.ceil((Math.abs(p.x-q.x)+Math.abs(p.y-q.y))*60/speed-1e-9);edges[a].push({to:b,mask,dt});edges[b].push({to:a,mask,dt});}
const initial=nodes.length;for(let i=0;i<initial;i++)for(const [dx,dy] of [[1,0],[0,1]]){const p=nodes[i],j=index.get(key({x:p.x+dx*z,y:p.y+dy*z}));if(j!=null)link(i,j);}
// Spots right beside the chest (within pickup reach of a reward that could not slide), joined to the
// neighbouring tile centres by an L. The body keeps her 17.2 px away (18.25 from below).
for(const [dx,dy] of [[18,0],[-18,0],[0,19],[0,-19]]){const p={x:reward.x+dx,y:reward.y+dy};if(swept(p,p)<0||blocked(p,p))continue;const i=add(p);for(let j=0;j<initial;j++){const q=nodes[j];if(Math.abs(q.x-p.x)>z||Math.abs(q.y-p.y)>z)continue;for(const corner of [{x:p.x,y:q.y},{x:q.x,y:p.y}]){const k=add(corner);link(j,k);link(k,i);}}}
// Where each strike sends the reward (same rule as the chest) and where it can then be touched.
const slid=(x,y)=>floor({x,y})&&x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h&&!hazards.has(key({x,y}));
const items=[],collectors=[],strikes=nodes.map(p=>{if(swept(p,p)<0||blocked(p,p)||!Chest.strikes(p,reward,1))return -1;const item=Chest.slide(reward,p,slid);let k=items.findIndex(v=>v.x===item.x&&v.y===item.y);if(k<0){k=items.length;items.push(item);collectors.push(new Set(nodes.flatMap((q,j)=>Math.abs(q.x-item.x)<=PICKUP&&Math.abs(q.y-item.y)<=PICKUP&&!blocked(q,q)?[j]:[])));}return collectors[k].size?k:-1;});
if(strikes.every(k=>k<0))return {ok:false,reason:'no-collection-cell'};const masks=nodes.map(p=>swept(p,p));
const cycle=timing.cycleTicks,active=new Int32Array(cycle);for(const p of timing.phases){const mask=p.active.reduce((a,g)=>a|1<<g,0);active.fill(mask,p.start,p.start+p.ticks);}const runs=new Map();function safeRun(mask,t){if(mask<0)return 0;if(mask===0)return Infinity;let a=runs.get(mask);if(!a){a=new Int32Array(cycle);let n=0;for(let i=cycle*2-1;i>=0;i--){n=active[i%cycle]&mask?0:n+1;if(i<cycle)a[i]=n;}if(n===cycle*2)a.fill(0x7fffffff);runs.set(mask,a);}return a[t%cycle];}
// Layers: 0 before the strike; 1..D struck, chest still opening (one per item spot); D+1..2D released; then collected.
const n=nodes.length,spots=items.length,done=2*spots+1,states=n*cycle*2;if(states>maxStates)return {ok:false,reason:'state-budget',states};const total=n*cycle*(done+1),dist=new Int32Array(total).fill(-1),prev=new Int32Array(total).fill(-1),hitAt=new Int32Array(total),heap=[];const code=(i,t,g)=>((g*n+i)*cycle+t%cycle);function push(s,t,from,h){if(dist[s]>=0&&dist[s]<=t)return;dist[s]=t;prev[s]=from;hitAt[s]=h;let i=heap.length;heap.push([s,t]);while(i){let j=(i-1)>>1;if(heap[j][1]<=t)break;heap[i]=heap[j];i=j;}heap[i]=[s,t];}function pop(){const a=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=v[1])break;heap[i]=heap[j];i=j;}heap[i]=v;}return a;}
for(const i of starts)push(code(i,0,0),0,-1,0);const exits=new Set(starts);let found=-1,expanded=0;while(heap.length){const [s,t]=pop();if(dist[s]!==t)continue;const i=Math.floor(s/cycle)%n,g=Math.floor(s/(cycle*n)),h=hitAt[s];expanded++;if(g===done&&exits.has(i)){found=s;break;}if(g>0&&g<=spots&&t-h>=RELEASE){push(code(i,t,g+spots),t,s,h);continue;}if(safeRun(masks[i],t)>=2)push(code(i,t+1,g),t+1,s,h);if(g===0&&strikes[i]>=0&&safeRun(masks[i],t)>=SWING+3)push(code(i,t+SWING,1+strikes[i]),t+SWING,s,t);if(g>spots&&g<done&&collectors[g-spots-1].has(i))push(code(i,t,done),t,s,h);for(const e of edges[i])if(safeRun(e.mask,t)>=e.dt+3)push(code(e.to,t+e.dt,g),t+e.dt,s,h);}
if(found<0)return {ok:false,reason:'no-temporal-route',expanded};const witness=[];for(let s=found;s!==-1;s=prev[s]){const i=Math.floor(s/cycle)%n,g=Math.floor(s/(cycle*n));witness.push({...nodes[i],tick:dist[s],collected:g===done,struck:g>0});}witness.reverse();const hit=witness.findIndex(v=>v.struck),take=witness.find(v=>v.collected);
return {ok:true,kind:'space-time',certifiedSpeed:speed,cycleTicks:cycle,frames:dist[found],expanded,witness,marginTicks:2,bodySize:12,waiting:{x:(witness[0].x-16)/32,y:(witness[0].y-16)/32},rewardPixel:{...reward},strikePixel:{x:witness[hit].x,y:witness[hit].y},itemPixel:{...items[strikes[index.get(key(witness[hit-1]))]]},collectionPixel:{x:take.x,y:take.y}};}
return Object.freeze({solve,exposure,secure});});
