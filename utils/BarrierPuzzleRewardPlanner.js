/* Optional enrichment after main certification. No reward economy, RNG or Scene dependency. */
(function(root){'use strict';
const S=typeof module==='object'&&module.exports?require('./BarrierPuzzleState'):root.BarrierPuzzleState;
const key=p=>`${p[0]},${p[1]}`,DIR=[[1,0],[-1,0],[0,1],[0,-1]];
// Search exact discrete states (cell, mask, primary done, item collected).
function audit(layout,reward,side,mask){
 const s=S.create(layout),persistent=s.persistentPath,n=s.w*s.h,masks=1<<s.groups,N=n*masks*4,forced=new Set(reward.openCells.map(key));
 const goal=s.terminals[1-side],target=key(reward.cell),id=(x,y,m,p)=>((p*masks+m)*n+y*s.w+x);
 const decode=k=>[k%n%s.w,Math.floor(k%n/s.w),Math.floor(k/n)%masks,Math.floor(k/(n*masks))];
 const blocked=(x,y,m,p)=>x<0||y<0||x>=s.w||y>=s.h||s.fixed.has(key([x,y]))||(!(!persistent&&p&1&&forced.has(key([x,y])))&&s.barrierMap.has(key([x,y]))&&!!(m&(1<<s.barrierMap.get(key([x,y])))));
 const normalize=(x,y,m,p)=>{if(key([x,y])===target)p|=2;if(x===goal[0]&&y===goal[1])p|=1;return id(x,y,p===3&&!persistent?0:m,p);};
 const start=normalize(...s.terminals[side],mask,0),dist=new Float64Array(N).fill(Infinity),rev=Array.from({length:N},()=>[]),edges=Array.from({length:N},()=>[]),q=[start],seen=new Set(q),wins=[];dist[start]=0;let minPrimary=Infinity,pre=false;
 function add(u,v,c){edges[u].push([v,c]);rev[v].push(u);if(!seen.has(v)){seen.add(v);q.push(v);}}
 for(let i=0;i<q.length;i++){const u=q[i],[x,y,m,p]=decode(u);if(p===3){wins.push(u);continue;}if(p===2)pre=true;
  for(const [dx,dy] of DIR){const xx=x+dx,yy=y+dy;if(!blocked(xx,yy,m,p))add(u,normalize(xx,yy,m,p),0);}
  for(const [sx,sy,bits] of s.switches)if(Math.abs(x-sx)+Math.abs(y-sy)<=1&&!blocked(x,y,m^bits,p))add(u,normalize(x,y,m^bits,p),1);
 }
 // Relax costs 0/1; only strict improvements are queued.
 const prev=new Int32Array(N).fill(-1),queue=[start];for(let i=0;i<queue.length;i++){const u=queue[i];for(const [v,c] of edges[u])if(dist[v]>dist[u]+c){dist[v]=dist[u]+c;prev[v]=u;queue.push(v);}}
 for(const u of q)if(decode(u)[3]&1)minPrimary=Math.min(minPrimary,dist[u]);
 const back=new Set(wins),b=[...wins];for(let i=0;i<b.length;i++)for(const u of rev[b[i]])if(!back.has(u)){back.add(u);b.push(u);}
 let minBoth=Infinity,best=-1;for(const u of wins)if(dist[u]<minBoth){minBoth=dist[u];best=u;}const trace=[];for(let k=best;k!==-1;k=prev[k])trace.push(decode(k));trace.reverse();
 // Legacy corner completion requires a permanent corridor at every mask.
 // Persistent paths never force open gates; the full traversal certificate covers safety.
 let freeRoute=!persistent;for(let m=0;!persistent&&m<masks;m++){const a=[s.terminals[0]],seen=new Set(a.map(key));for(let i=0;i<a.length;i++)for(const [dx,dy] of DIR){const p=[a[i][0]+dx,a[i][1]+dy];if(!blocked(...p,m,1)&&!seen.has(key(p))){seen.add(key(p));a.push(p);}}if(!seen.has(key(s.terminals[1])))freeRoute=false;}
 return {side,mask,states:q.length,minPrimary,minBoth,extra:minBoth-minPrimary,reachableBeforePrimary:pre,softlocks:q.length-back.size,freeRoute,solution:trace};
}
function plan(result,{requested=false,type='heart'}={}){
 if(!result?.accepted||!requested)return {included:false,reason:requested?'no-main-layout':'not-requested'};
 if(!['heart','manaHeart'].includes(type))throw Error('Invalid exploration reward type');
 const l=result.layout,c=result.certificate;if(!c?.certified||!l.gates||!l.regionCells||(l.persistentPath&&!result.persistence?.certified))return {included:false,reason:'missing-certification'};
 const [a,b]=l.terminalRegions,adj=l.regionCells.map(()=>[]);l.gates.forEach((g,i)=>{const [u,v]=g.regions;adj[u].push([v,i]);adj[v].push([u,i]);});
 const routes=[];function walk(u,rs,gs){if(u===b){routes.push({rs,gs});return;}for(const [v,i] of adj[u])if(!rs.includes(v))walk(v,rs.concat(v),gs.concat(i));}walk(a,[a],[]);routes.sort((x,y)=>x.gs.length-y.gs.length||x.gs.join(',').localeCompare(y.gs.join(',')));
 const occupied=new Set([...l.switches,...l.terminals,...l.barriers,...l.walls].map(key));let attempts=0;
 for(const route of routes){const openCells=route.gs.flatMap(i=>l.gates[i].cells.map(p=>p.slice()));for(let region=0;region<l.regionCells.length;region++){if(route.rs.includes(region))continue;const free=l.regionCells[region].filter(p=>!occupied.has(key(p)));if(!free.length)continue;
  // Prefer a cell deep in the optional region, away from the gates.
  const near=l.gates.filter(g=>g.regions.includes(region)).flatMap(g=>g.cells);const distance=p=>Math.min(...near.map(q=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])));free.sort((a,b)=>distance(b)-distance(a));
  for(const cell of free.slice(0,2)){if(++attempts>80)return {included:false,reason:'placement-budget',attempts:attempts-1};const persistent=l.persistentPath===true;const reward={cell:cell.slice(),type,openCells:persistent?[]:openCells,openGateIds:persistent?[]:route.gs.slice()};
   const dirs=c.directions.map(d=>audit(l,reward,d.side,d.initialMask));if(dirs.some((d,i)=>d.softlocks||(!persistent&&!d.freeRoute)||!d.reachableBeforePrimary||d.minPrimary!==c.directions[i].minToggles||!(d.extra>=1)))continue;
   const entries=persistent?result.persistence?.entries:c.extraEntries;if(!entries)continue;const extraEntries=entries.map(d=>audit(l,reward,d.side,d.initialMask));if(extraEntries.some(d=>d.softlocks||(!persistent&&!d.freeRoute)||!Number.isFinite(d.minBoth)))continue;
   return {included:true,attempts,reward,certificate:{directions:dirs,extraEntries}};
  }
 }}return {included:false,reason:'no-meaningful-detour',attempts};
}
const api={plan,audit};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleRewardPlanner=api;
})(typeof globalThis==='object'?globalThis:this);
