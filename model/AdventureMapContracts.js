/* Map-local portal conditions and puzzle completion. Native progression owns credits. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapContracts=api;})(globalThis,function(){'use strict';
 const sessions=new WeakMap();
 const idOk=id=>typeof id==='string'&&id.trim()!=='';
 const hostile=e=>e?.props?.tipo==='npc'&&e.props.hostile!==false&&e.vidas>0;
 function mapState(run,phase,index,create=true){let maps=sessions.get(run);if(!maps&&create){maps=new Map();sessions.set(run,maps);}const key=JSON.stringify([phase,index]);let s=maps?.get(key);if(!s&&create){s={gates:new Map(),puzzles:new Map()};maps.set(key,s);}return s;}
 function clearPhase(run){sessions.delete(run);}
 function gate(s,target,id,satisfied=false){if(!Number.isInteger(target)||!idOk(id)||typeof satisfied!=='boolean')throw Error('Requisito de portal inválido');let gates=s.gates.get(target);if(!gates)s.gates.set(target,gates=new Map());if(gates.has(id))return false;gates.set(id,satisfied);return true;}
 function setGate(s,target,id,satisfied){if(typeof satisfied!=='boolean')throw Error('Estado de requisito inválido');const gates=s?.gates.get(target);if(!gates?.has(id))return false;gates.set(id,satisfied);return true;}
 function evaluate(s,target,{visited=false,phase=false,hostiles=0,sourceSafe=true,destinationSafe=true}={}){const pending=[...(s?.gates.get(target)||[])].filter(([,v])=>!v).map(([id])=>id);const reasons=[];if(!sourceSafe)reasons.push('terrain');if(!destinationSafe)reasons.push('destination');if(pending.length)reasons.push('requirement');if((phase||!visited)&&hostiles>0)reasons.push('hostiles');return {open:reasons.length===0,blockingReasons:reasons,pendingRequirements:pending};}
 function registerPuzzle(s,id,{xp=0,ultimate=false,skill=false}={}){if(!idOk(id)||!Number.isSafeInteger(xp)||xp<0||typeof ultimate!=='boolean'||typeof skill!=='boolean')throw Error('Contrato de puzzle inválido');const prior=s.puzzles.get(id);if(prior){if(prior.xp!==xp||prior.ultimate!==ultimate||prior.skill!==skill)throw Error('Contrato de puzzle divergente: '+id);return false;}s.puzzles.set(id,{xp,ultimate,skill,complete:false,claimed:false,claiming:false});return true;}
 function completePuzzle(s,id){const p=s?.puzzles.get(id);if(!p||p.complete)return false;p.complete=true;return true;}
 function puzzle(s,id){const p=s?.puzzles.get(id);return p?Object.freeze({xp:p.xp,ultimate:p.ultimate,skill:p.skill,complete:p.complete,claimed:p.claimed}):null;}
 function claimPuzzle(s,id,credit){const p=s?.puzzles.get(id);if(!p?.complete||p.claimed||p.claiming)return false;p.claiming=true;try{credit(p);p.claimed=true;return true;}finally{p.claiming=false;}}
 function rewardId(phase,index,id){return 'adventure-puzzle:'+JSON.stringify([phase,index,id]);}
 return Object.freeze({hostile,mapState,clearPhase,gate,setGate,evaluate,registerPuzzle,completePuzzle,puzzle,claimPuzzle,rewardId});
});
