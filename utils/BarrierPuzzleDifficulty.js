/* Intrinsic difficulty, independent of optional rewards, runtime and enemies. */
(function(root){'use strict';
const node=typeof module==='object'&&module.exports;
const State=node?require('./BarrierPuzzleState'):root.BarrierPuzzleState;
const Solver=node?require('./BarrierPuzzleSolver'):root.BarrierPuzzleSolver;
const Generator=node?require('./BarrierPuzzleGenerator'):root.BarrierPuzzleGenerator;
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(x,y,m)=>`${x},${y},${m}`;
const families=[['sequential','complementary'],['sequential','independent'],['sequential','crossed'],['branched','independent'],['branched','crossed'],['interdependent','complementary'],['interdependent','independent'],['interdependent','crossed']];
function classify(layout,certificate){
 const {explorationReward,...base}=layout; // secondary pickup must never influence the level
 const cert=certificate?.groups&&certificate.directions?.every(d=>d.switches)?certificate:Solver.solve(base);
 if(!cert.certified||!cert.directions.length||cert.directions.some(d=>!d.solvable||d.bypass||!Number.isInteger(d.minToggles)))return {level:null,reason:'uncertified'};
 const s=State.create(base),cache=new Map();
 function component(x,y,mask){const k=key(x,y,mask);if(cache.has(k))return cache.get(k);const q=[[x,y]],seen=new Set([k]);let first=y*s.w+x;for(let i=0;i<q.length;i++){const [a,b]=q[i];first=Math.min(first,b*s.w+a);for(const [dx,dy] of DIR){const xx=a+dx,yy=b+dy,kk=key(xx,yy,mask);if(!seen.has(kk)&&!State.blocked(s,xx,yy,mask)){seen.add(kk);q.push([xx,yy]);}}}const id=key(first%s.w,Math.floor(first/s.w),mask);for(const v of seen)cache.set(v,id);return id;}
 const directions=cert.directions.map(d=>{
  const toggles=d.solution.filter(e=>e.action==='toggle'),options=new Map();
  for(const sw of d.switches){for(const [from,to] of sw.regionTransitions){const k=key(from.x,from.y,from.mask);if(!options.has(k))options.set(k,new Set());options.get(k).add(from.mask^to.mask);}}
  // Count distinct circuit choices at regions visited by a minimum-action witness.
  // Multiple copies of the same circuit do not inflate the count.
  const relevant=new Set();for(const e of toggles){const {x,y,mask}=e.from,k=component(x,y,mask);if((options.get(k)?.size||0)>=2)relevant.add(k);}
  const choices=relevant.size,repeat=toggles.length-new Set(toggles.map(e=>e.switchId)).size;
  const masks=new Set(toggles.map(e=>s.switches[e.switchId][2]));const n=d.minToggles;
  const tradeoffs=toggles.filter(e=>(e.from.mask&~e.to.mask)!==0&&(e.to.mask&~e.from.mask)!==0).length;
  // Provisional bands: length alone cannot reach N4. A one-action puzzle stays N1.
  const advanced=choices>=2&&masks.size>=2&&(tradeoffs>=2||n>=4);
  const level=n===1?1:n===2?(choices>0?2:1):advanced?4:n===3?(choices>0?3:2):3;
  return {side:d.side,minToggles:n,choiceRegions:choices,repeatedSwitchActions:repeat,distinctUsedMasks:masks.size,tradeoffActions:tradeoffs,level};
 });
 return {level:Math.min(...directions.map(d=>d.level)),maxDirectionalLevel:Math.max(...directions.map(d=>d.level)),directions};
}
// The caller can constrain family, or request all supported combinations with "auto".
// No relaxation or lower-level fallback; consume one shared, bounded candidate budget.
function generate({level,seed=1,w=10,h=10,mode='corner',topology='auto',variant='auto',maxAttempts=600,entry=null,interiorGoal=false,exit=null,persistentPath=false}={}){
 if(![1,2,3,4].includes(level)||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>2000||![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||!['corner','path'].includes(mode)||!['auto','sequential','branched','interdependent'].includes(topology)||!['auto','complementary','independent','crossed'].includes(variant))throw RangeError('Invalid difficulty generation options');
 let pool=families.filter(([t,v])=>(topology==='auto'||t===topology)&&(variant==='auto'||v===variant));
 if(!pool.length)return {accepted:false,attempts:0,failures:{},reason:'Combinação topológica indisponível'};
 // A single deterministic sequence; seed changes do not mutate the dungeon RNG.
 // Rotate families by seed; prioritize multi-circuit topology at N4 without changing compatibility.
 let hash=2166136261;for(const c of String(seed))hash=Math.imul(hash^c.charCodeAt(0),16777619);const rotate=a=>{if(!a.length)return [];const i=(hash>>>0)%a.length;return a.slice(i).concat(a.slice(0,i));};
 if(level===4&&mode==='path'&&pool.some(([t,v])=>t==='interdependent'&&v==='crossed')){const p=pool.find(([t,v])=>t==='interdependent'&&v==='crossed');pool=Array(10).fill(p).concat(rotate(pool.filter(q=>q!==p)));}else if(level===4){const preferred=pool.filter(([t,v])=>t!=='sequential'&&v==='crossed');const other=pool.filter(p=>!preferred.includes(p));pool=preferred.length?rotate(preferred).flatMap(p=>[p,p,p]).concat(other):rotate(pool);}else if(level===1){const preferred=pool.filter(([t,v])=>t==='sequential'&&v==='complementary');pool=preferred.concat(rotate(pool.filter(p=>!preferred.includes(p))));}else pool=rotate(pool);
 let attempts=0,round=0;const failures={},seenLevels={};const add=(k,n=1)=>{failures[k]=(failures[k]||0)+n;};
 while(attempts<maxAttempts){const [t,v]=pool[round%pool.length],chunk=Math.min(30,maxAttempts-attempts),r=Generator.generate({seed:`${seed}|difficulty|${level}|${round++}`,w,h,mode,topology:t,variant:v,maxAttempts:chunk,entry,interiorGoal,exit,minToggles:level===1?1:level===2?2:3});
  attempts+=r.attempts;for(const [k,n] of Object.entries(r.failures))add(k,n);if(!r.accepted){if(!r.attempts)break;continue;}
  const difficulty=classify(r.layout,r.certificate);seenLevels[difficulty.level]=(seenLevels[difficulty.level]||0)+1;
  if(difficulty.level!==level||difficulty.maxDirectionalLevel!==level){add('difficultyMismatch');continue;}
  const persistence=persistentPath&&mode==='path'?Solver.certifyPersistent(r.layout):null;
  if(persistence&&!persistence.certified){add('persistentUnsafe');continue;}
  return {...r,...(persistence?{persistence}:{}),attempts,failures,requestedLevel:level,difficulty,seenLevels,layout:{...r.layout,...(persistence?{persistentPath:true}:{}),description:`Seed ${seed} — ${w}x${h} — N${level} — ${difficulty.directions.map(d=>d.minToggles).join('/')} acionamentos mínimos`}};
 }
 return {accepted:false,attempts,failures,requestedLevel:level,seenLevels,reason:'Sem layout certificado no nível solicitado dentro do orçamento'};
}
const api={classify,generate};if(node)module.exports=api;else root.BarrierPuzzleDifficulty=api;
})(typeof globalThis==='object'?globalThis:this);
