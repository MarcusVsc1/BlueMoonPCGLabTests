/* Adventure adapter for the existing optical planner. No map or scene mutation. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMirrorPhasePlan=api;})(globalThis,function(root){'use strict';
const key=p=>`${p.x},${p.y}`,dirs=[[0,1],[-1,0],[1,0],[0,-1]];
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
const dimensions=freeze(Array.from({length:6},(_,i)=>i+5).flatMap(w=>Array.from({length:6},(_,i)=>({w,h:i+5}))));
 const policy=freeze({id:'mirrors',dimensions,margin:0,editCap:5,limits:[2,5],maxChecks:32,arrivalRim:true,preferCenter:true,
 eligible:m=>!['entry','exit','boss'].includes(m.role),band:q=>{const a=q.rect.w*q.rect.h;return a<36?'25-35':a<50?'36-49':a<71?'50-70':'71-100';},
 objectives:q=>[q.editPercent,q.combatLoss,q.detour,q.pathExposure,1-q.naturalFloor],
 tiers:[q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.3,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.3]});
function describe(map,q){const {x,y,w,h}=q.rect,entry=q.door.inside,direction=dirs.findIndex(([dx,dy])=>entry.x+dx===q.door.x&&entry.y+dy===q.door.y);if(direction<0)throw Error('Entrada optica invalida');return {id:`${map.descriptorId}:mirror`,role:'aux',hub:false,occupied:false,geometryVerified:true,x,y,width:w,height:h,entries:[{...entry,direction}],reward:{x:x+Math.floor(w/2),y:y+Math.floor(h/2)},rewardPixel:{x:(x+w/2)*32,y:(y+h/2)*32}};}
function localRoom(d){return {width:d.width+2,height:d.height+2,portals:d.entries.map(e=>[e.x-d.x+1,e.y-d.y+1]),openings:d.entries.map(e=>[e.x-d.x+1+dirs[e.direction][0],e.y-d.y+1+dirs[e.direction][1]]),reward:[d.reward.x-d.x+1,d.reward.y-d.y+1],rewardPixel:[d.rewardPixel.x-(d.x-1)*32,d.rewardPixel.y-(d.y-1)*32]};}
function verifyGeometry(m,d){const {x,y,width:w,height:h}=d,e=d.entries[0],dir=dirs[e.direction],door={x:e.x+dir[0],y:e.y+dir[1]};for(let yy=y-1;yy<=y+h;yy++)for(let xx=x-1;xx<=x+w;xx++){const inside=xx>=x&&xx<x+w&&yy>=y&&yy<y+h;if(m[yy]?.[xx]!==((inside||xx===door.x&&yy===door.y)?0:6))return false;}return true;}
function verifyLayout(d,p){const w=p?.worldLayout;if(!w||w.origin?.x!==d.x-1||w.origin?.y!==d.y-1||w.width!==d.width+2||w.height!==d.height+2||p.level!==undefined&&p.level!==p.difficulty?.level||!p.access?.ok||p.result?.status!=='solved'||!Array.isArray(w.reward)||w.reward[0]!==d.reward.x||w.reward[1]!==d.reward.y||w.rewardPixel?.[0]!==d.rewardPixel.x||w.rewardPixel?.[1]!==d.rewardPixel.y)return false;
 const inside=v=>Array.isArray(v)&&Number.isInteger(v[0])&&Number.isInteger(v[1])&&v[0]>=d.x&&v[0]<d.x+d.width&&v[1]>=d.y&&v[1]<d.y+d.height;
 const rim=v=>Array.isArray(v)&&Number.isInteger(v[0])&&Number.isInteger(v[1])&&v[0]>=d.x-1&&v[0]<=d.x+d.width&&v[1]>=d.y-1&&v[1]<=d.y+d.height&&!inside(v)&&((v[0]===d.x-1||v[0]===d.x+d.width)!==(v[1]===d.y-1||v[1]===d.y+d.height));
 if(!Array.isArray(w.mirrors)||!w.mirrors.length||!w.mirrors.every(v=>inside(v)&&Number.isInteger(v[2])&&v[2]>=0&&v[2]<4)||!Array.isArray(w.emitters)||!w.emitters.length||!w.emitters.every(v=>rim(v)&&Number.isInteger(v[2])&&v[2]>=0&&v[2]<4)||!Array.isArray(w.receivers)||!w.receivers.length||!w.receivers.every(rim))return false;
 const e=d.entries[0],door=[e.x+dirs[e.direction][0],e.y+dirs[e.direction][1]],objects=[...w.mirrors,...w.emitters,...w.receivers];return new Set(objects.map(v=>v.slice(0,2).join(','))).size===objects.length&&objects.every(v=>v[0]!==door[0]||v[1]!==door[1])&&w.mirrors.every(v=>Math.max(Math.abs(v[0]-e.x),Math.abs(v[1]-e.y))>1&&!(Math.abs((v[0]+.5)*32-d.rewardPixel.x)<24&&Math.abs((v[1]+.5)*32-d.rewardPixel.y)<24));}
function create({maps,seed,level,optionsFor,maxChecks=8,maxAttempts=350,dependencies,withInterest=false}={}){if(!Number.isInteger(level)||level<1||level>4||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>1000||typeof optionsFor!=='function')throw Error('Contrato Espelhos invalido');const D=dependencies??{R:root.BMAdventureRectangularRegion,S:root.BMAdventurePuzzleSpatialSelector,C:root.BMAdventurePuzzleContentValidator,Placement:root.BMAdventureContentPlacement,I:root.BMAdventureInfluence,Mirror:root.MirrorRoomPlanner,Generator:root.MirrorGenerator,Solver:root.MirrorSolver};
 if(!D.Mirror?.planRoom||!D.Solver?.verify||!D.Generator?.packingBound)throw Error('Gerador/solver nativo de Espelhos ausente');
 let packingRefusals=0;const failures=[];let opticalAttempts=0;const byId=new Map(maps.map(m=>[String(m.descriptorId),m]));
 const provider={prepare:D.R.prepare,analyze(m,a,o){return D.R.analyze(m,a,{...o,onCandidate:q=>{if(level>=3){const d=describe(byId.get(String(o.id)),q);if(D.Generator.packingBound(localRoom(d))<(level===4?7:5)){packingRefusals++;return;}}o.onCandidate(q);}});}};
 const planner=D.S.create({maps,provider,policy}),validate=D.C.create({optionsFor:map=>[optionsFor(map)]});
 const chosen=planner.select({seed:`${seed}:mirror:n${level}`,maxChecks,validate:({map,candidate,prepared})=>{
  const d=describe(map,candidate);if(!verifyGeometry(prepared.matrix,d))throw Error('Geometria optica nao certificada');const spatial=validate({map,prepared});if(!spatial.ok)return spatial;
  const opticalSeed=hash(`${seed}:${map.descriptorId}:${candidate.tie}:mirror:n${level}`);opticalAttempts++;
  const p=D.Mirror.planRoom(d,{seed:opticalSeed,level,maxAttempts,maxStates:100000});
  if(p.status!=='planned'){failures.push({mapId:map.id,rect:candidate.rect,seed:opticalSeed,reason:p.reason??p.status,attempt:p.attempt??null,rejections:p.rejections??{},search:p.search??null});return {ok:false,reason:'optical-'+(p.reason??p.status)};}
  if(p.difficulty?.level!==level||!verifyLayout(d,p)||!D.Solver.verify(p.layout,p.result))throw Error('Certificado optico divergente');
  const opts=optionsFor(map),fields=D.I.structural(prepared.matrix,opts.sources),base=D.Placement.plan(prepared.matrix,{...opts,fields,excludedCells:prepared.excludedCells});
  let placement=base,interest=null,results=spatial.results;
  if(withInterest&&!map.shared){const A=root.BMAdventureMirrorPlacement||(typeof module==='object'&&module.exports?require('./AdventureMirrorPlacement'):null),contract=A.contract(prepared.matrix,candidate.rect,candidate.door,p.worldLayout,level),control=A.contract(prepared.matrix,candidate.rect,candidate.door,p.worldLayout,level,0);
   const neutral=D.Placement.plan(prepared.matrix,{...opts,fields,puzzlePlacement:control});
   placement=D.Placement.plan(prepared.matrix,{...opts,fields,puzzlePlacement:contract});
   const comparison=D.C.compare(base,placement);if(comparison.missing.length||comparison.afterSpent<comparison.baselineSpent||!comparison.retainedRewards)return {ok:false,reason:'optical-content-loss',components:spatial.components};
   const original=D.Placement.plan(map.matrix,{...opts,fields:D.I.structural(map.matrix,opts.sources)});const final=D.C.compare(original,placement);if(final.missing.length||final.afterSpent<final.baselineSpent||!final.retainedRewards)return {ok:false,reason:'optical-content-loss',components:spatial.components};
   results=[final];interest={contract,weight:A.weights[level],neutralInside:A.count(neutral,candidate.rect),selectedInside:A.count(placement,candidate.rect),neutralCount:neutral.enemies.length};
  }
  return {ok:true,components:spatial.components,results,descriptor:d,opticalSeed,optical:p,placement,interest};
 }});
 const diagnostics={candidates:planner.candidateCount,tierCounts:planner.tierCounts,packingRefusals,attempts:chosen.attempts,opticalAttempts,failures};
 // Keep elapsed time outside deterministic result; caller records it independently.
 if(!chosen.ok)return freeze({status:'refused',kind:'mirrors',level,reason:chosen.reason,diagnostics});
 const v=chosen.validation,p=chosen.prepared;return freeze({status:'planned',kind:'mirrors',level,mapId:Number(chosen.mapId),tier:chosen.tier,band:chosen.band,rect:chosen.candidate.rect,candidate:chosen.candidate,descriptor:v.descriptor,opticalSeed:v.opticalSeed,optical:v.optical,matrix:p.matrix,edits:p.edits,excludedCells:p.excludedCells,placement:v.placement,interest:v.interest,content:v.results,diagnostics});
}
return Object.freeze({create,policy,describe,localRoom,verifyGeometry,verifyLayout});});
