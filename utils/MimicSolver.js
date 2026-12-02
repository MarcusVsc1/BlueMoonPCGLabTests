/* Blue Moon 2A — pure cardinal tile model. No claims about pixel execution. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicVisual'));else root.BMMimicSolver=factory(root.BMMimicVisual);})(globalThis,function(V){
'use strict';
const dirs=Object.freeze([[1,0],[-1,0],[0,1],[0,-1]].map(Object.freeze));
function normalize(layout){
 const {room:r,mode,objective:o}=layout||{};
 if(!r||![r.x,r.y,r.w,r.h].every(Number.isInteger)||r.w<1||r.h<1||r.w>10||r.h>10||!V.names.includes(mode))throw Error('Sala/modo inválido');
 const n=r.w*r.h,point=(p)=>{if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||p[0]<r.x||p[1]<r.y||p[0]>=r.x+r.w||p[1]>=r.y+r.h)throw Error('Tile fora da sala');return (p[1]-r.y)*r.w+p[0]-r.x;};
 const xy=i=>[i%r.w+r.x,Math.floor(i/r.w)+r.y];
 const blocked=new Set([...(layout.walls||[]),...(layout.gates||[]),...(layout.gate?[layout.gate]:[])].map(point));
 if(!o||!['individual','simultaneous','sequential'].includes(o.kind)||!Array.isArray(o.mimic)||o.mimic.length<(o.kind==='sequential'?2:1)||(o.kind!=='sequential'&&o.mimic.length!==1))throw Error('Objetivo inválido');
 const t=point(layout.trigger),m=point(layout.spawn),targets=o.mimic.map(point),p=o.kind==='simultaneous'?point(o.player):-1;
 const special=[t,m,...targets,...(p<0?[]:[p])];if(new Set(special).size!==special.length||special.some(i=>blocked.has(i)))throw Error('Posições especiais inválidas');
 const next=Array.from({length:n},(_,i)=>dirs.map(([dx,dy])=>{const x=i%r.w+dx,y=Math.floor(i/r.w)+dy;const j=y*r.w+x;return x<0||x>=r.w||y<0||y>=r.h||blocked.has(j)?i:j;}));
 const transform=dirs.map(([x,y])=>{const [a,b]=V.transform(mode,x,y);return dirs.findIndex(d=>d[0]===a&&d[1]===b);});
 return {room:{...r},mode,kind:o.kind,n,blocked,t,m,p,targets,next,transform,xy};
}
function solve(layout,{maxStates=100000,avoidContact=true}={}){
 const a=normalize(layout),{n,next,transform,targets,kind,xy}=a,total=targets.length;
 if(!Number.isInteger(maxStates)||maxStates<1)throw Error('Orçamento inválido');
 const encode=(l,m,k)=>(k*n+l)*n+m;
 const decode=id=>{const m=id%n,l=Math.floor(id/n)%n,k=Math.floor(id/(n*n));return {l,m,k};};
 const start=encode(a.t,a.m,0),q=[start],records=new Map([[start,{parent:null,action:null,dist:0,pre:[]}]]),goals=[];
 let edges=0,contactRejected=0,budgetExceeded=false;
 outer:for(let head=0;head<q.length;head++){
  const id=q[head],{l,m,k}=decode(id),rec=records.get(id);if(k===total){goals.push(id);continue;}
  for(let d=0;d<4;d++){
   const nl=next[l][d],nm=next[m][transform[d]];
   // Crossing/same-tile contact is excluded in this conservative tile model.
   if(avoidContact&&(nl===nm||(nl===m&&nm===l))){contactRejected++;continue;}
   let nk=k;if(nm===targets[k]&&(kind!=='simultaneous'||nl===a.p))nk++;
   if(nl===l&&nm===m&&nk===k)continue;
   const to=encode(nl,nm,nk);let nr=records.get(to);
   if(!nr){if(records.size>=maxStates){budgetExceeded=true;break outer;}nr={parent:id,action:d,dist:rec.dist+1,pre:[]};records.set(to,nr);q.push(to);}
   nr.pre.push(id);edges++;
  }
 }
 // Incomplete graph must not be reported as a proof of impossibility/safety.
 const reverse=new Set(goals),back=[...goals];for(let i=0;i<back.length;i++)for(const p of records.get(back[i]).pre)if(!reverse.has(p)){reverse.add(p);back.push(p);}
 const component=new Set([a.t]),walk=[a.t];for(let i=0;i<walk.length;i++)for(const j of next[walk[i]])if(!component.has(j)){component.add(j);walk.push(j);}
 const rearmPossible=next[a.t].some(j=>j!==a.t);
 const dead=[],unrecoverable=[];let deadCount=0,unrecoverableCount=0;
 const state=id=>{const {l,m,k}=decode(id);return {player:xy(l),mimic:xy(m),progress:k};};
 for(const id of q)if(!reverse.has(id)){deadCount++;if(dead.length<5)dead.push(state(id));if(!rearmPossible||!component.has(decode(id).l)||!goals.length){unrecoverableCount++;if(unrecoverable.length<5)unrecoverable.push(state(id));}}
 const goal=goals[0],actions=[];if(goal!==undefined){let id=goal;while(id!==start){const rec=records.get(id);actions.push({input:dirs[rec.action].slice(),from:state(rec.parent),to:state(id)});id=rec.parent;}actions.reverse();}
 const witness=[];for(const action of actions){const last=witness.at(-1),[x,y]=action.input;if(last&&last[0]===x&&last[1]===y)last[2]++;else witness.push([x,y,1]);}
 return {model:'cardinal-tile',avoidContact,exhaustive:!budgetExceeded,budgetExceeded,solvable:goals.length?true:budgetExceeded?null:false,minMoves:goals.length?records.get(goal).dist:null,states:records.size,edges,goalStates:goals.length,contactRejected,deadEndCount:budgetExceeded?null:deadCount,deadEndExamples:budgetExceeded?[]:dead,recovery:{rearmPossible,unrecoverableCount:budgetExceeded?null:unrecoverableCount,examples:budgetExceeded?[]:unrecoverable,allRecoverable:!budgetExceeded&&goals.length>0&&rearmPossible&&unrecoverableCount===0},witness,actions};
}
return Object.freeze({normalize,solve,dirs});});
