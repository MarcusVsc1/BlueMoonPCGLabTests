/* Run-scoped status lifecycle. No dependency on combat, attributes or rendering. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureStatusSystem=api;})(globalThis,function(){
 'use strict';
 const EPS=1e-9;
 const catalog=Object.freeze({
  burn:Object.freeze({id:'burn',name:'Queimadura',category:'negative',color:'#ed963e',type:'periodicDamage',policy:'strongerRefresh',interval:1,ticks:3}),
  fragility:Object.freeze({id:'fragility',name:'Fragilidade',category:'negative',color:'#e6b46b',type:'modifier',policy:'strongerRefresh',attribute:'damageTakenPercent',duration:6}),
  fortification:Object.freeze({id:'fortification',name:'Fortificação',category:'positive',color:'#dfc28b',type:'modifier',policy:'strongerRefresh',attribute:'physicalDefense',duration:20})
 });
 function createSystem(definitions=catalog){
  const runs=new WeakMap();
  const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s._bmAdventure.combatEnabled===true;
  function map(s,target,create=false){if(!active(s)||!target||typeof target!=='object')return null;let targets=runs.get(s._bmAdventure);if(!targets&&create){targets=new WeakMap();runs.set(s._bmAdventure,targets);}let m=targets?.get(target);if(!m&&create){m=new Map();targets.set(target,m);}return m;}
  function remove(s,target,id){return map(s,target)?.delete(id)||false;}
  function clear(s,target){map(s,target)?.clear();}
  function alive(s,t){return t?.vidas>0&&!s.toRemove?.includes(t);}
  function apply(s,target,id,options={}){
   const d=definitions[id];if(!active(s)||!d||!alive(s,target))return false;
   const resistance=target._bmAdventureStatusResistance?.[id];if(resistance===true||resistance?.immune)return false;
   const potency=options.intensity,scale=resistance?.intensityMultiplier??1,durationScale=resistance?.durationMultiplier??1;
   if(!Number.isFinite(potency)||potency<=0||!Number.isFinite(scale)||scale<=0||!Number.isFinite(durationScale)||durationScale<=0)return false;
   const intensity=Math.max(1,Math.round(potency*scale));const periodic=d.type==='periodicDamage';
   const duration=(options.duration??d.duration)*durationScale;
   if(periodic?!(Number.isSafeInteger(d.ticks)&&d.ticks>0&&Number.isFinite(d.interval)&&d.interval>0):!(Number.isFinite(duration)&&duration>0))return false;
   const m=map(s,target,true),old=m.get(id),strength=periodic?old?.remaining:old?.intensity;
   if(old&&(d.policy==='ignore'||(d.policy==='strongerRefresh'&&strength>intensity)))return false;
   const source=Object.freeze({owner:options.source?.owner??'environment',id:options.source?.id??id,...(options.source?.cause?{cause:options.source.cause}:{})});
   if(periodic){const interval=d.interval*durationScale,next=old?Math.min(old.next,interval):interval;m.set(id,{id,intensity,remaining:intensity,ticks:d.ticks,next,interval,duration:interval*d.ticks,source});}
   else m.set(id,{id,intensity,timeLeft:duration,duration,source});
   return true;
  }
  function snapshot(s,target){if(!alive(s,target))return [];return Array.from(map(s,target)?.values()||[],v=>{const d=definitions[v.id],timeLeft=d.type==='periodicDamage'?v.next+Math.max(0,v.ticks-1)*v.interval:v.timeLeft;return {...v,name:d.name,category:d.category,color:d.color,timeLeft:Math.max(0,timeLeft)};});}
  function modifiers(s,target){const out={};for(const v of snapshot(s,target)){const d=definitions[v.id];if(d.type==='modifier')out[d.attribute]=(out[d.attribute]||0)+v.intensity;}return out;}
  function tick(s,dt,dispatch){if(!active(s)||s.paused||!Number.isFinite(dt)||dt<=0||typeof dispatch!=='function')return 0;let count=0;
   for(const target of new Set([s.pc,...(s.spritesE||[])])){const m=map(s,target);if(!m||(typeof CombatArena!=='undefined'&&CombatArena.suspended(s,target)))continue;if(!alive(s,target)){m.clear();continue;}
    for(const [id,v] of [...m]){const d=definitions[id];if(!alive(s,target)){m.clear();break;}if(d.type==='periodicDamage'){
     v.next-=dt;while(v.next<=EPS&&v.ticks>0&&v.remaining>0&&alive(s,target)&&m.get(id)===v){const amount=Math.ceil(v.remaining/v.ticks);v.remaining-=amount;v.ticks--;v.next+=v.interval;dispatch({id,type:d.type,target,amount,source:v.source});count++;}
     if(m.get(id)===v&&(!v.ticks||!v.remaining||!alive(s,target)))m.delete(id);
    }else{v.timeLeft-=dt;if(v.timeLeft<=EPS)m.delete(id);}}
   }return count;
  }
  return Object.freeze({active,apply,remove,clear,snapshot,modifiers,tick});
 }
 return Object.freeze({...createSystem(),catalog,createSystem});
});
