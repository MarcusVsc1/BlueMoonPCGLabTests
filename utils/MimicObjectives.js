/* Blue Moon 1C — objective policies independent of generation and rendering. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicRuntime'));else root.BMMimicObjectives=factory(root.BMMimicRuntime);})(globalThis,function(R){
'use strict';
function create(config){
 const {scene,room,trigger,spawn,objective,collision:C,onComplete=()=>{},onDeath=()=>{}}=config;
 const z=scene.map.SIZE||32, pc=scene.pc, kind=objective?.kind, targets=objective?.mimic, player=objective?.player;
 if(!['individual','simultaneous','sequential'].includes(kind)||!Array.isArray(targets)||targets.length<(kind==='sequential'?2:1)||(kind!=='sequential'&&targets.length!==1))throw Error('Objetivo inválido');
 const key=p=>p.join(',');const all=[...targets,...(kind==='simultaneous'?[player]:[])];
 for(const p of all)if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||p[0]<room.x||p[0]>=room.x+room.w||p[1]<room.y||p[1]>=room.y+room.h||C.solid(scene.map,...p,pc))throw Error('Sensor inválido');
 if(new Set(all.map(key)).size!==all.length||all.some(p=>key(p)===key(trigger)||key(p)===key(spawn)))throw Error('Sensores sobrepostos');
 let progress=0,done=false;const clear=()=>{if(!done)progress=0;};
 const rt=R.create({...config,onDeath:(m,a)=>{clear();onDeath(m,a);}});
 // Sensor is generous but never extends outside its tile; checks both axes on same tick.
 const at=(actor,p)=>!!actor&&Math.abs(actor.x-(p[0]+.5)*z)<=z*.25&&Math.abs(actor.y-(p[1]+.5)*z)<=z*.25;
 function status(){const s=rt.status();return {...s,objective:{kind,progress,total:targets.length,playerOn:kind==='simultaneous'&&at(pc,player),mimicOn:targets.map(p=>at(s.active,p)),completed:done}};}
 function update(intent,dt){if(!(dt>0&&Number.isFinite(dt)))return status();const s=rt.update(intent,dt);if(done)return status();if(!s.active||pc.vidas<=0){clear();return status();}if(kind==='sequential'){if(at(s.active,targets[progress]))progress++;}else if(at(s.active,targets[0])&&(kind!=='simultaneous'||at(pc,player)))progress=1;
 if(progress===targets.length){done=true;rt.complete();onComplete();}return status();}
 function resetAttempt(){if(done)return false;clear();return rt.resetAttempt();}
 return Object.freeze({capture:rt.capture,hit:rt.hit,renderState:rt.renderState,status,update,resetAttempt});
}
return Object.freeze({create});});
