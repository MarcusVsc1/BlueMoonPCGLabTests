/* Map-local portal conditions and puzzle completion. Native progression owns credits. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapContracts=api;})(globalThis,function(){'use strict';
 const sessions=new WeakMap();
 const idOk=id=>typeof id==='string'&&id.trim()!=='';
 const hostile=e=>e?.props?.tipo==='npc'&&e.props.hostile!==false&&e.vidas>0;
 function mapState(run,phase,index,create=true){let maps=sessions.get(run);if(!maps&&create){maps=new Map();sessions.set(run,maps);}const key=JSON.stringify([phase,index]);let s=maps?.get(key);if(!s&&create){s={gates:new Map(),puzzles:new Map()};maps.set(key,s);functionalStates.set(s,{run,maps,phase,index});}return s;}
 function clearPhase(run){sessions.delete(run);}
 function gate(s,target,id,satisfied=false){if(!Number.isInteger(target)||!idOk(id)||typeof satisfied!=='boolean')throw Error('Requisito de portal inválido');let gates=s.gates.get(target);if(!gates)s.gates.set(target,gates=new Map());if(gates.has(id))return false;gates.set(id,satisfied);return true;}
 function setGate(s,target,id,satisfied){if(typeof satisfied!=='boolean')throw Error('Estado de requisito inválido');const gates=s?.gates.get(target);if(!gates?.has(id))return false;gates.set(id,satisfied);return true;}
 function evaluate(s,target,{visited=false,phase=false,hostiles=0,sourceSafe=true,destinationSafe=true}={}){const pending=[...(s?.gates.get(target)||[])].filter(([,v])=>!v).map(([id])=>id);const reasons=[];if(!sourceSafe)reasons.push('terrain');if(!destinationSafe)reasons.push('destination');if(pending.length)reasons.push('requirement');if((phase||!visited)&&hostiles>0)reasons.push('hostiles');return {open:reasons.length===0,blockingReasons:reasons,pendingRequirements:pending};}
 function registerPuzzle(s,id,{xp=0,ultimate=false,skill=false}={}){/* Puzzles never credit XP or Ultimate charge; both come from combat only. */if(!idOk(id)||xp!==0||ultimate!==false||typeof skill!=='boolean')throw Error('Contrato de puzzle inválido');const prior=s.puzzles.get(id);if(prior){if(prior.xp!==xp||prior.ultimate!==ultimate||prior.skill!==skill)throw Error('Contrato de puzzle divergente: '+id);return false;}s.puzzles.set(id,{xp,ultimate,skill,complete:false,claimed:false,claiming:false});return true;}
 function completePuzzle(s,id){const p=s?.puzzles.get(id);if(!p||p.complete)return false;p.complete=true;return true;}
 function puzzle(s,id){const p=s?.puzzles.get(id);return p?Object.freeze({xp:p.xp,ultimate:p.ultimate,skill:p.skill,complete:p.complete,claimed:p.claimed}):null;}
 function claimPuzzle(s,id,credit){const p=s?.puzzles.get(id);if(!p?.complete||p.claimed||p.claiming)return false;p.claiming=true;try{credit(p);p.claimed=true;return true;}finally{p.claiming=false;}}
 // Functional entitlements are separate from XP, ultimate and skill credits.
 const functionalFamilies=new Set(['sokoban','mirrors','mimic','maze','maze-passage','spikes','barriers','projectiles','abyss']);
 const functionalKinds=new Set(['key','boots','lever']);
 const functionalStates=new WeakMap();
 function functionalContext(s){const v=functionalStates.get(s);return v&&sessions.get(v.run)===v.maps?v:null;}
 function functionalSpec(s,raw){
  const v=functionalContext(s);if(!v)throw Error('Functional reward: stale map');
  const fields=['sourceId','family','kind','targetId','targetMap'];
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==fields.length||!fields.every(k=>Object.hasOwn(raw,k))||!idOk(raw.sourceId)||!idOk(raw.targetId)||!functionalFamilies.has(raw.family)||!functionalKinds.has(raw.kind)||!Number.isSafeInteger(raw.targetMap)||raw.targetMap<0)throw Error('Functional reward: invalid specification');
  if(raw.family==='maze-passage')throw Error('Functional reward: passage puzzle has no material reward');
  if(raw.kind==='lever'&&(raw.family==='maze'||raw.targetMap!==v.index))throw Error('Functional reward: lever requires non-corner puzzle in the same map');
  return Object.freeze(Object.fromEntries(fields.map(k=>[k,raw[k]])));
 }
 function registerFunctionalReward(s,id,raw){
  const v=functionalContext(s),p=s?.puzzles.get(id);if(!v||!p)return false;
  const spec=functionalSpec(s,raw),prior=p.functional;
  if(prior){if(JSON.stringify(prior.spec)!==JSON.stringify(spec))throw Error('Functional reward: divergent binding');return false;}
  if(p.complete)throw Error('Functional reward: binding after completion');
  for(const other of v.maps.values()){
   if(functionalStates.get(other)?.phase!==v.phase)continue;
   for(const q of other.puzzles.values())if(q.functional&&(q.functional.spec.sourceId===spec.sourceId||q.functional.spec.kind===spec.kind&&q.functional.spec.targetId===spec.targetId))throw Error('Functional reward: duplicate source or target');
  }
  p.functional={spec,claimed:false,claiming:false};return true;
 }
 function functionalRewardStatus(s,id){
  const v=functionalContext(s),p=s?.puzzles.get(id),f=p?.functional;if(!v||!f)return null;
  return Object.freeze({...f.spec,rewardId:rewardId(v.phase,v.index,id)+':functional',phaseIndex:v.phase,mapIndex:v.index,puzzleId:id,complete:p.complete,claimed:f.claimed,available:p.complete&&!f.claimed&&!f.claiming});
 }
 function claimFunctionalReward(s,id,deliver){
  const p=s?.puzzles.get(id),f=p?.functional,status=functionalRewardStatus(s,id);
  if(!status?.available)return false;
  if(typeof deliver!=='function')throw Error('Functional reward: delivery adapter required');
  f.claiming=true;
  try{const result=deliver(status);if(result!==true&&result!==false)throw Error('Functional reward: adapter must return boolean synchronously');if(result===false)return false;f.claimed=true;return true;}finally{f.claiming=false;}
 }
 function rewardId(phase,index,id){return 'adventure-puzzle:'+JSON.stringify([phase,index,id]);}
 return Object.freeze({hostile,mapState,clearPhase,gate,setGate,evaluate,registerPuzzle,completePuzzle,puzzle,claimPuzzle,rewardId,registerFunctionalReward,functionalRewardStatus,claimFunctionalReward});
});
