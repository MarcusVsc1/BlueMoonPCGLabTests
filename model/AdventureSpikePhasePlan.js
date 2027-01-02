/* Natural-floor SpikeAgent adapter: planning only, no scene or geometry changes. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSpikePhasePlan=api;})(globalThis,function(root){'use strict';
const Patterns=typeof module==='object'&&module.exports?require('./AdventureSpikePatterns'):root.BMAdventureSpikePatterns,Timing=typeof module==='object'&&module.exports?require('./AdventureSpikeTiming'):root.BMAdventureSpikeTiming,Solver=typeof module==='object'&&module.exports?require('./AdventureSpikeSolver'):root.BMAdventureSpikeSolver,Damage=typeof module==='object'&&module.exports?require('./AdventureSpikeDamage'):root.BMAdventureSpikeDamage;
const key=p=>`${p.x},${p.y}`,dirs=[[1,0],[-1,0],[0,1],[0,-1]],z=32,rate=60,reserve=12;
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const inside=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const dimensions=freeze(Array.from({length:6},(_,i)=>i+5).flatMap(w=>Array.from({length:6},(_,i)=>({w,h:i+5}))));
const periods=Object.freeze([0,120,100,240,210]);
function cells(r){const a=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)a.push({x,y});return a;}
function room(r){return {cells:cells(r),roomWidth:r.w,roomHeight:r.h};}
function expected(r,level){return cells(r).filter(p=>level>=3||p.x===r.x+Math.floor(r.w/2)||r.w%2===0&&p.x===r.x+r.w/2-1||p.y===r.y+Math.floor(r.h/2)||r.h%2===0&&p.y===r.y+r.h/2-1);}
function layout(r,level,nativeCross){if(!Number.isInteger(level)||level<1||level>4)throw Error('Nivel de espinhos invalido');const original=level<3?nativeCross(room(r)):cells(r),unique=[...new Map(original.map(p=>[key(p),{x:p.x,y:p.y}])).values()].sort((a,b)=>a.y-b.y||a.x-b.x),want=expected(r,level);if(JSON.stringify(unique)!==JSON.stringify(want))throw Error('Padrao nativo de espinhos divergente');return {kind:level<3?'cross':'full',periodTicks:periods[level],rawCount:original.length,duplicateCells:original.length-unique.length,spikes:unique,rewardPixel:{x:(r.x+r.w/2)*z,y:(r.y+r.h/2)*z}};}
function bfs(m,start,allowed){const q=[],prev=new Map();if(m[start.y]?.[start.x]!==0||!allowed(start))return {q,prev};q.push(start);prev.set(key(start),null);for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){const n={x:q[i].x+dx,y:q[i].y+dy},k=key(n);if(m[n.y]?.[n.x]===0&&allowed(n)&&!prev.has(k)){prev.set(k,q[i]);q.push(n);}}return {q,prev};}
function motionFrames(route,speed){if(!Number.isFinite(speed)||speed<=0)return Infinity;let n=0;for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i];if(a.x!==b.x&&a.y!==b.y)throw Error('Segmento diagonal nao certificado');n+=Math.ceil((Math.abs(a.x-b.x)+Math.abs(a.y-b.y))*rate/speed-1e-9);}return n;}
// Conservative: start/end at a safe tile centre, all travel (even safe portions)
// happens in ONE fully retracted interval. No invulnerability or damage assumed.
function certify(m,r,anchors,L,speed){const hazard=new Set(L.spikes.map(key)),safe=p=>!hazard.has(key(p));const entry=bfs(m,anchors[0],safe);if(!anchors.every(p=>entry.prev.has(key(p))))return {ok:false,reason:'anchor-route-exposed'};const goal={x:Math.floor(L.rewardPixel.x/z),y:Math.floor(L.rewardPixel.y/z)},search=bfs(m,goal,p=>inside(r,p)||entry.prev.has(key(p)));const waiting=search.q.find(p=>safe(p)&&entry.prev.has(key(p)));if(!waiting)return {ok:false,reason:'no-safe-waiting-cell'};const path=[];for(let p=waiting;p;p=search.prev.get(key(p)))path.push(p);const points=path.map(p=>({x:(p.x+.5)*z,y:(p.y+.5)*z}));const last=points.at(-1),reward=L.rewardPixel;for(const p of [{x:reward.x,y:last.y},reward])if(key(points.at(-1))!==key(p))points.push({...p});const route=[...points,...points.slice(0,-1).reverse()],frames=motionFrames(route,speed),offTicks=L.periodTicks;let lo=0,hi=1000;for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(motionFrames(route,mid)+reserve<=offTicks)hi=mid;else lo=mid;}const threshold=Math.ceil(hi*100)/100;if(frames+reserve>offTicks)return {ok:false,reason:'insufficient-safe-window',threshold,frames,offTicks};return {ok:true,waiting,goal,rewardPixel:{...reward},route,frames,offTicks,reserveTicks:reserve,slackTicks:offTicks-frames-reserve,minimumSpeed:threshold,certifiedSpeed:speed,distancePx:route.slice(1).reduce((n,p,i)=>n+Math.abs(p.x-route[i].x)+Math.abs(p.y-route[i].y),0)};}
// Natural boundary profile; no terrain edits or changes to the timing model.
function boundaryProfile(m,r,model){
 const floor=(x,y)=>m[y]?.[x]===0;
 const count=(n,p)=>Array.from({length:n},(_,i)=>p(i)).filter(([x,y])=>floor(x,y)).length;
 const north=count(r.w,i=>[r.x+i,r.y-1]),south=count(r.w,i=>[r.x+i,r.y+r.h]);
 const west=count(r.h,i=>[r.x-1,r.y+i]),east=count(r.h,i=>[r.x+r.w,r.y+i]);
 const openSides=[north,south,west,east].filter(v=>v>0).length;
 const axis=model==='stripes'&&['x','y'].includes(r.stripeAxis)?r.stripeAxis:r.w>=r.h?'x':'y';
 const axial=axis==='x'?west+east:north+south;
 const lateral=axis==='x'?north+south:west+east;
 const lateralCapacity=2*(axis==='x'?r.w:r.h);
 const directional=['stripes','halves','linear-wave'].includes(model);
 const preferred=!directional || (axial>0 && lateral/lateralCapacity<=0.2);
 return {north,south,west,east,openSides,axis,axial,lateral,lateralCapacity,directional,preferred,
  kind:openSides<=2?'delimited':'open'};
}
// Both stripe orientations are candidates; use natural walls before aspect ratio.
function stripeOrientations(m,r){
 const options=['x','y'].map(stripeAxis=>{const rect={...r,stripeAxis};return {rect,boundary:boundaryProfile(m,rect,'stripes')};});
 const score=q=>[q.boundary.preferred?0:1,q.boundary.axial>0?0:1,q.boundary.lateral/q.boundary.lateralCapacity,(r.w===r.h||q.rect.stripeAxis===(r.w>r.h?'x':'y'))?0:1];
 const a=score(options[0]),b=score(options[1]);let order=0;for(let i=0;i<a.length&&!order;i++)order=Math.sign(a[i]-b[i]);
 options[0].orientationPreferred=order<=0;options[1].orientationPreferred=order>=0;return options;
}
function analyze(m,anchors,o){const H=m.length,W=m[0].length,stats={rectangles:0,wall:0,anchor:0,accepted:0},F=Array.from({length:H+1},()=>new Int32Array(W+1));for(let y=0;y<H;y++)for(let x=0;x<W;x++)F[y+1][x+1]=(m[y][x]===0?1:0)+F[y][x+1]+F[y+1][x]-F[y][x];const validDimensions=dimensions.filter(r=>Patterns.dimensionsEligible(r,o.model));const total=F[H][W],counts=new Map(validDimensions.map(({w,h})=>[w+':'+h,o.model==='cross'?expected({x:0,y:0,w,h},o.level).length:Patterns.make({x:0,y:0,w,h},o.level,o.model).spikes.length]));const stripeCounts=new Map();if(o.model==='stripes')for(const {w,h} of validDimensions)for(const stripeAxis of ['x','y'])stripeCounts.set(w+':'+h+':'+stripeAxis,Patterns.make({x:0,y:0,w,h,stripeAxis},o.level,o.model).spikes.length);for(const {w,h} of validDimensions)for(let y=1;y+h<H;y++)for(let x=1;x+w<W;x++){stats.rectangles++;const r={x,y,w,h};if(F[y+h][x+w]-F[y][x+w]-F[y+h][x]+F[y][x]!==w*h){stats.wall++;continue;}if(anchors.some(p=>inside(r,p))){stats.anchor++;continue;}const count=counts.get(w+':'+h),anchorDistance=Math.min(...anchors.map(p=>Math.max(0,x-p.x,p.x-x-w+1)+Math.max(0,y-p.y,p.y-y-h+1)));const variants=o.model==='stripes'?stripeOrientations(m,r):[{rect:r,boundary:boundaryProfile(m,r,o.model)}];for(const v of variants){const hazardCount=o.model==='stripes'?stripeCounts.get(w+':'+h+':'+v.rect.stripeAxis):count;stats.accepted++;o.onCandidate({rect:v.rect,editPercent:0,naturalFloor:1,hazardFraction:hazardCount/total,combatLoss:o.level===1?w*h/total:0,anchorDistance,boundary:v.boundary,...(o.model==='stripes'?{orientationPreferred:v.orientationPreferred}:{})});}}return stats;}
const provider={analyze,prepare:(m,q)=>({matrix:m.map(r=>r.slice()),edits:[],rect:q.rect})};
function contract(r,L,level){const all=cells(r),near=p=>Math.abs((p.x+.5)*z-L.rewardPixel.x)<24&&Math.abs((p.y+.5)*z-L.rewardPixel.y)<24;return {enemyExcludedCells:level===1?all:all.filter(near),rewardExcludedCells:all,interests:level===1?[]:[{source:{x:Math.floor(L.rewardPixel.x/z),y:Math.floor(L.rewardPixel.y/z)},region:{...r},radius:Math.max(r.w,r.h),weight:[0,0,1.25,2.5,4][level]}]};}
 function create({maps,seed,level,speed=99,model=level<3?'cross':'full',difficulty=1,optionsFor,nativeCross,dependencies,maxChecks=32}){
  if(!Number.isInteger(level)||level<1||level>4||!Number.isFinite(speed)||speed<=0||typeof nativeCross!=='function')throw Error('Contrato de espinhos invalido');
  const {S,C,I,Placement}=dependencies??{S:root.BMAdventurePuzzleSpatialSelector,C:root.BMAdventurePuzzleContentValidator,I:root.BMAdventureInfluence,Placement:root.BMAdventureContentPlacement};
  if(!Patterns.eligible(model,level))throw Error('Modelo incompativel com nivel');
  const rawDamage=Damage.raw(level,difficulty);
  const policy={level,model,maxChecks:32,preferCenter:true,eligible:m=>['main','optional'].includes(m.role),
   band:q=>{const n=q.rect.w*q.rect.h;return n<36?'25-35':n<50?'36-49':n<71?'50-70':'71-100';},
   objectives:q=>[q.hazardFraction,-q.anchorDistance],
   tiers:model==='stripes'?[q=>q.boundary.preferred&&q.orientationPreferred&&q.combatLoss<=.2,q=>q.boundary.preferred&&q.orientationPreferred&&q.combatLoss<=.3,q=>q.boundary.preferred&&q.combatLoss<=.2,q=>q.boundary.preferred&&q.combatLoss<=.3,q=>q.orientationPreferred&&q.combatLoss<=.2,q=>q.orientationPreferred&&q.combatLoss<=.3,q=>q.combatLoss<=.2,q=>q.combatLoss<=.3]:[q=>q.boundary.preferred&&q.combatLoss<=.2,q=>q.boundary.preferred&&q.combatLoss<=.3,q=>q.combatLoss<=.2,q=>q.combatLoss<=.3]};
  const planner=S.create({maps,provider,policy}),bases=new WeakMap();
  const chosen=planner.select({seed:`${seed}:spikes:n${level}:${model}`,maxChecks,validate:({map,candidate,prepared})=>{
   const r=candidate.rect,drawn=Patterns.make(r,level,model,nativeCross);
   let distancePx=null;
   if(model==='full'){const probe=certify(prepared.matrix,r,map.anchors,layout(r,level,nativeCross),1000);if(!probe.ok)return probe;distancePx=probe.distancePx;}
   // The X is diagnostic only and keeps its open wedges; every other pattern must cost a spike tile.
   let L,cert={ok:false,reason:'reward-without-hazard'};
   for(L of model==='x'?[drawn]:Solver.secure(prepared.matrix,r,map.anchors,drawn)){
    L.timing=Timing.schedule(L,level,distancePx);L.periodTicks=L.timing.periodTicks;L.distancePx=distancePx;L.rawDamage=rawDamage;
    cert=Solver.solve(prepared.matrix,r,map.anchors,L,L.timing,speed);if(cert.ok)break;
   }
   if(!cert.ok)return cert;
   if(map.shared)return {ok:true,L,cert,placement:null,placementContract:contract(r,L,level),summary:null,insideEnemies:0};
   let base=bases.get(map);
   if(!base){const opts=optionsFor(map),fields=I.structural(map.matrix,opts.sources);base={opts,fields,placement:Placement.plan(map.matrix,{...opts,fields})};bases.set(map,base);}
   const placementContract=contract(r,L,level),placement=Placement.plan(prepared.matrix,{...base.opts,fields:base.fields,puzzlePlacement:placementContract}),summary=C.compare(base.placement,placement);
   if(summary.missing.length||summary.afterSpent<summary.baselineSpent||!summary.retainedRewards)return {ok:false,reason:'content-loss'};
   const e=new Set(placementContract.enemyExcludedCells.map(key)),p=new Set(placementContract.rewardExcludedCells.map(key));
   if(placement.enemies.some(v=>e.has(key(v))||['escudeiro','necromante'].includes(v.kind)&&Array.from({length:9},(_,i)=>({x:v.x+i%3-1,y:v.y+Math.floor(i/3)-1})).some(x=>e.has(key(x))))||placement.rewards.some(v=>p.has(key(v))))return {ok:false,reason:'placement-overlap'};
   return {ok:true,L,cert,placement,placementContract,summary,insideEnemies:placement.enemies.filter(v=>inside(r,v)).length};
  }});
  const diagnostics={candidates:planner.candidateCount,tierCounts:planner.tierCounts,spatial:planner.diagnostics,attempts:chosen.attempts};
  if(!chosen.ok)return freeze({status:'refused',kind:'spikes',level,model,reason:chosen.reason,diagnostics});
  const v=chosen.validation;
  return freeze({status:'planned',kind:'spikes',level,model,difficulty,mapId:Number(chosen.mapId),rect:chosen.candidate.rect,candidate:chosen.candidate,matrix:chosen.prepared.matrix,edits:[],layout:v.L,certificate:v.cert,placement:v.placement,placementContract:v.placementContract,content:[v.summary],insideEnemies:v.insideEnemies,diagnostics});
 }
return Object.freeze({create,layout,certify,motionFrames,contract,dimensions,periods,room,expected,boundaryProfile,stripeOrientations});});
