/* Finite, deterministic barrier solver. Pure logic; no Scene, RNG or lab dependency. */
(function(root){'use strict';
const S=typeof module==='object'&&module.exports?require('./BarrierPuzzleState'):root.BarrierPuzzleState;
const DIR=[[1,0],[-1,0],[0,1],[0,-1]], INF=Infinity;
// Each state is a cell and a mask. A cell is a safe standing position, not a pixel pose.
// Movement costs zero activations; a sword activation costs one. Goal is absorbing.
function model(layout){
 const s=S.create(layout),n=s.w*s.h,N=n*(1<<s.groups),id=(x,y,m)=>m*n+y*s.w+x;
 const decode=k=>({x:k%n%s.w,y:Math.floor(k%n/s.w),mask:Math.floor(k/n)});
 const blocked=(x,y,m)=>S.blocked(s,x,y,m);
 // Components are diagnostic only. Exact cell graph avoids incorrectly merging
 // positions that end up in different components after a switch closes a passage.
 const regions=new Int32Array(N).fill(-1);
 for(let k=0;k<N;k++){const {x,y,mask}=decode(k);if(regions[k]!==-1||blocked(x,y,mask))continue;
  const q=[k];regions[k]=k;for(let i=0;i<q.length;i++){const a=decode(q[i]);for(const [dx,dy] of DIR){const xx=a.x+dx,yy=a.y+dy;if(blocked(xx,yy,mask))continue;const v=id(xx,yy,mask);if(regions[v]===-1){regions[v]=k;q.push(v);}}}}
 return {s,n,N,id,decode,blocked,regions};
}
function graph(M,side,initialMask,disabled=-1,absorbing=true){
 const {s,N,id,decode,blocked}=M,start=id(...s.terminals[side],initialMask),goal=s.terminals[1-side];
 const edges=Array.from({length:N},()=>[]),reverse=Array.from({length:N},()=>[]),seen=new Uint8Array(N),q=[start],wins=[];seen[start]=1;
 const add=(u,v,sw=-1)=>{const e={from:u,to:v,switchId:sw,cost:sw<0?0:1};edges[u].push(e);reverse[v].push(e);if(!seen[v]){seen[v]=1;q.push(v);}};
 for(let i=0;i<q.length;i++){const u=q[i],{x,y,mask}=decode(u);if(x===goal[0]&&y===goal[1]){wins.push(u);if(absorbing)continue;}
  for(const [dx,dy] of DIR){const xx=x+dx,yy=y+dy;if(!blocked(xx,yy,mask))add(u,id(xx,yy,mask));}
  for(let j=0;j<s.switches.length;j++){if(j===disabled)continue;const [sx,sy,bits]=s.switches[j];const next=mask^bits;
   // Same/cardinal-neighbor crystal, never close a gate on the player cell.
   if(Math.abs(x-sx)+Math.abs(y-sy)<=1&&!blocked(x,y,next))add(u,id(x,y,next),j);
  }
 }
 // Bucketed 0/1 shortest paths. At most N-1 activations on a simple shortest path.
 function distances(starts,back){const d=new Float64Array(N).fill(INF),buckets=Array.from({length:N},()=>[]);for(const k of starts){d[k]=0;buckets[0].push(k);}for(let cost=0;cost<N;cost++){const b=buckets[cost];for(let i=0;i<b.length;i++){const u=b[i];if(d[u]!==cost)continue;for(const e of (back?reverse:edges)[u]){const v=back?e.from:e.to,nd=cost+e.cost;if(nd<d[v]){d[v]=nd;buckets[nd].push(v);}}}}return d;}
 const from=distances([start],false),to=distances(wins,true),min=to[start],soft=q.filter(k=>!Number.isFinite(to[k]));
 return {start,q,wins,edges,from,to,min,soft,seen};
}
function finite(n){return Number.isFinite(n)?n:null;}
function basic(M,side,mask,disabled=-1){return graph(M,side,mask,disabled);}
function direction(M,side,mask,{diagnostics=true}={}){
 const {s,id,decode,regions}=M,G=basic(M,side,mask),{q,wins,edges,from,to,min,soft,start}=G;
 // Shortest movement witness among all minimum-activation paths.
 const prev=new Map([[start,null]]),walk=[start];let end=null;
 if(Number.isFinite(min))for(let i=0;i<walk.length;i++){const u=walk[i];if(to[u]===0&&wins.includes(u)){end=u;break;}for(const e of edges[u])if(from[u]+e.cost+to[e.to]===min&&!prev.has(e.to)){prev.set(e.to,e);walk.push(e.to);}}
 const trace=[];for(let k=end;k!==null&&k!==start;){const e=prev.get(k);if(!e)throw Error('Broken witness');trace.push({action:e.switchId<0?'move':'toggle',...(e.switchId<0?{}:{switchId:e.switchId}),from:decode(e.from),to:decode(e.to)});k=e.from;}trace.reverse();
 const result={side,initialMask:mask,states:q.length,goalStates:wins.length,solvable:Number.isFinite(min),minToggles:finite(min),bypass:min===0,softlockCount:soft.length,softlockExamples:soft.slice(0,8).map(decode),safe:soft.length===0&&Number.isFinite(min),exitMasks:[...new Set(q.filter(k=>{const a=decode(k);return a.x===s.terminals[side][0]&&a.y===s.terminals[side][1];}).map(k=>decode(k).mask))].sort((a,b)=>a-b),solution:trace};
 if(!diagnostics)return result;
 const signatureSets=s.switches.map(()=>new Set()),optimal=new Set(),useful=s.switches.map(()=>0),accessMasks=s.switches.map(()=>new Set()),choices=new Map(),groupCross=s.barriers.map(()=>0);
 for(const u of q)for(const e of edges[u]){
  if(e.switchId<0){if(Number.isFinite(min)&&from[u]+to[e.to]===min){const a=decode(e.to);for(let j=0;j<s.barriers.length;j++)if(a.x===s.barriers[j][0]&&a.y===s.barriers[j][1])groupCross[j]++;}continue;}
  const j=e.switchId;accessMasks[j].add(decode(u).mask);if(!Number.isFinite(to[e.to]))continue;useful[j]++;
  const sig=`${regions[u]}>${regions[e.to]}`;signatureSets[j].add(sig);
  if(from[u]+1+to[e.to]===min)optimal.add(j);
  const region=regions[u];if(!choices.has(region))choices.set(region,new Set());choices.get(region).add(regions[e.to]);
 }
 result.switches=s.switches.map((sw,j)=>{const removed=basic(M,side,mask,j),coverage=signatureSets[j],equivalent=[];for(let k=0;k<s.switches.length;k++)if(k!==j&&sw[2]===s.switches[k][2]&&coverage.size&&[...coverage].every(a=>signatureSets[k].has(a)))equivalent.push(k);
  return {id:j,cell:sw.slice(0,2),toggleMask:sw[2],accessibleMasks:[...accessMasks[j]].sort((a,b)=>a-b),usefulTransitions:useful[j],regionTransitions:[...coverage].map(v=>v.split('>').map(Number).map(decode)),onSomeOptimal:optimal.has(j),requiredForSolution:result.solvable&&!Number.isFinite(removed.min),requiredForMinimum:result.solvable&&removed.min>min,without:{solvable:Number.isFinite(removed.min),minToggles:finite(removed.min),softlockCount:removed.soft.length},dispensableForMinimumAndSafety:result.safe&&removed.min===min&&removed.soft.length===0,coveredBySameMask:equivalent};});
 result.decisionRegions=[...choices].filter(([,v])=>v.size>1).map(([k,v])=>({region:decode(k),distinctSuccessors:v.size}));
 result.optimalBarrierCells=s.barriers.filter((_,j)=>groupCross[j]>0).map(b=>[...b]);
 return result;
}
function solve(layout,{diagnostics=true,checkCrossEntry=true}={}){
 const M=model(layout),{s,id,blocked}=M,sides=s.mode==='path'?[0,1]:[0],directions=sides.map(side=>direction(M,side,s.initialMask,{diagnostics}));
 // A partially explored room may be abandoned. Same-side reentry is already
 // included in the graph. For paths, conservatively test other-side reentry
 // with any mask reachable at an exit before completion (external detour).
 const extra=[],seen=new Set(directions.map(d=>`${d.side}:${d.initialMask}`)),queue=[...directions];
 if(checkCrossEntry&&s.mode==='path')for(let i=0;i<queue.length;i++){const d=queue[i];for(const mask of d.exitMasks){const side=1-d.side,k=`${side}:${mask}`;if(seen.has(k))continue;seen.add(k);const a=direction(M,side,mask,{diagnostics});extra.push(a);queue.push(a);}}
 // Once completed, mask=0 and switches are disabled permanently.
 const start=s.terminals[0],goal=s.terminals[1],visited=new Set([id(...start,0)]),cells=[start];for(let i=0;i<cells.length;i++){const [x,y]=cells[i];for(const [dx,dy] of DIR){const xx=x+dx,yy=y+dy;if(blocked(xx,yy,0))continue;const k=id(xx,yy,0);if(!visited.has(k)){visited.add(k);cells.push([xx,yy]);}}}
 const returnOpen=visited.has(id(...goal,0));
 const result={mode:s.mode,dimensions:[s.w,s.h],directions,extraEntries:extra,returnAfterCompletion:returnOpen,solvable:directions.every(d=>d.solvable),safe:directions.concat(extra).every(d=>d.safe)&&returnOpen,bypass:directions.some(d=>d.bypass),crossEntryBypass:extra.some(d=>d.bypass)};
 result.certified=result.safe&&!result.bypass;
 if(diagnostics){result.switches=s.switches.map((sw,j)=>({id:j,cell:sw.slice(0,2),toggleMask:sw[2],dispensableInAllInitialDirections:directions.every(d=>d.switches[j].dispensableForMinimumAndSafety),dispensableAcrossCertifiedEntries:directions.concat(extra).every(d=>d.switches[j].dispensableForMinimumAndSafety),coveredByAlternativeInEveryUsefulEntry:directions.concat(extra).every(d=>d.switches[j].usefulTransitions===0||d.switches[j].coveredBySameMask.length>0),neverUseful:directions.concat(extra).every(d=>d.switches[j].usefulTransitions===0),necessaryDirections:directions.filter(d=>d.switches[j].requiredForSolution).map(d=>d.side),optimalDirections:directions.filter(d=>d.switches[j].onSomeOptimal).map(d=>d.side)}));
  result.groups=Array.from({length:s.groups},(_,group)=>{const gates=s.barriers.filter(b=>b[2]===group);const stripped={...layout,barriers:layout.barriers.filter(b=>b[2]!==group)};const alt=model(stripped);const entries=directions.concat(extra);const without=entries.map(d=>{const original=basic(M,d.side,d.initialMask),a=basic(alt,d.side,d.initialMask);return {side:d.side,initialMask:d.initialMask,minToggles:finite(a.min),softlockCount:a.soft.length,changesReachability:a.q.length!==original.q.length||a.q.some(k=>!original.seen[k]),changesTransitionGraph:a.q.some(k=>a.edges[k].length!==original.edges[k].length)};});return {group,barrierCount:gates.length,controlledBy:s.switches.flatMap((sw,j)=>sw[2]&(1<<group)?[j]:[]),onSomeOptimalRoute:directions.some(d=>d.optimalBarrierCells.some(b=>b[2]===group)),withoutBarriers:without,changesMinimum:without.some((a,i)=>a.minToggles!==entries[i].minToggles),changesSafety:without.some((a,i)=>(a.softlockCount===0)!==(entries[i].softlockCount===0)),noReachableGraphEffect:without.every(a=>!a.changesReachability&&!a.changesTransitionGraph),noBarrier:gates.length===0};});}
 return result;
}
// Nonabsorbing traversal graph. Any mask at either portal can be carried to
// either portal via the rest of the dungeon. Close this entry set to a fixed point.
// Initial difficulty remains the existing first-arrival metric.
function certifyPersistent(layout){
 const M=model({...layout,explorationReward:undefined}),{s,decode}=M;
 if(s.mode!=='path')throw Error('Persistent certification requires path');
 const queue=[],seen=new Set(),entries=[];
 const enqueue=(side,mask)=>{const k=`${side}:${mask}`;if(!seen.has(k)){seen.add(k);queue.push({side,mask});}};
 enqueue(0,s.initialMask);enqueue(1,s.initialMask);
 for(let i=0;i<queue.length;i++){
  const {side,mask}=queue[i],g=graph(M,side,mask,-1,false),exitMasks=[new Set(),new Set()];
  for(const k of g.q){const a=decode(k);for(let j=0;j<2;j++)if(a.x===s.terminals[j][0]&&a.y===s.terminals[j][1])exitMasks[j].add(a.mask);}
  for(const masks of exitMasks)for(const m of masks){enqueue(0,m);enqueue(1,m);}
  entries.push({side,initialMask:mask,states:g.q.length,solvable:Number.isFinite(g.min),safe:g.soft.length===0&&Number.isFinite(g.min),minToggles:finite(g.min),softlockCount:g.soft.length,exitMasks:exitMasks.map(m=>[...m].sort((a,b)=>a-b))});
 }
 const safe=entries.every(e=>e.safe),bypass=entries.slice(0,2).some(e=>e.minToggles===0);
 return {safe,bypass,certified:safe&&!bypass,entries};
}
function traverse(layout,side,mask){if(![0,1].includes(side))throw Error('Invalid side');const M=model({...layout,explorationReward:undefined});if(M.s.mode!=='path'||!Number.isInteger(mask)||mask<0||mask>=(1<<M.s.groups))throw Error('Invalid path/mask');return direction(M,side,mask,{diagnostics:false});}
const api={solve,certifyPersistent,traverse};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleSolver=api;
})(typeof globalThis==='object'?globalThis:this);
