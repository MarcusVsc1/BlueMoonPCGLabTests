/* Run-local combat effects. No rendering, collision overrides or procedural RNG. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureSkills'):root.BMAdventureSkills,common?require('./AdventureStatusSystem'):root.BMAdventureStatusSystem);if(common)module.exports=api;else root.BMAdventureCombatEffects=api;})(globalThis,function(skills,status){
 'use strict';
 const config=Object.freeze({burnTicks:3,burnInterval:1});
 const sessions=new WeakMap();
 const active=s=>skills.active(s)&&s._bmAdventure.combatEnabled===true;
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{shots:new WeakMap()});return sessions.get(run);}
 function effect(scene,kind){if(!active(scene))return 0;return skills.snapshot(scene).reduce((v,s)=>s.current.effect?.kind===kind?s.current.effect.value:v,0);}
 // Use final direct damage: defense is not applied a second time. No stacks.
 // A weaker hit cannot replace a stronger remaining burn; a refresh never
 // resets the next tick clock (rapid attacks cannot postpone ticks forever).
 function ignite(scene,enemy,damage){const s=state(scene),percent=effect(scene,'burnDamage');if(!s||!(enemy?.vidas>0)||!Number.isFinite(damage)||damage<=0||!percent)return false;
  return status.apply(scene,enemy,'burn',{intensity:Math.max(1,Math.round(damage*percent/100)),source:{owner:'player',id:'flame-blade'}});
 }
 function burnSnapshot(scene,enemy){const b=status.snapshot(scene,enemy).find(v=>v.id==='burn');return b?{remaining:b.remaining,ticks:b.ticks,next:b.next}:null;}
 function clear(scene,enemy){status.clear(scene,enemy);}
 function tick(scene,dt,apply){return status.tick(scene,dt,event=>apply(event.target,event.amount,event.source,event.id));}
 // Capture the acquired level when the fireball is cast. A penetration is
 // an enemy passed through; the next hit after the allowance ends stops it.
 function prepareShot(scene,shot){const s=state(scene);if(!s||shot?.props?.modelo!=='fireball')return 0;if(!s.shots.has(shot))s.shots.set(shot,{remaining:effect(scene,'pierce'),hit:new WeakSet(),spent:false});return s.shots.get(shot).remaining;}
 function impact(scene,shot,enemy){const s=state(scene);if(!s||shot?.props?.modelo!=='fireball')return {accepted:true,stop:true};prepareShot(scene,shot);const p=s.shots.get(shot);
  if(p.spent||p.hit.has(enemy))return {accepted:false,stop:p.spent};
  p.hit.add(enemy);if(p.remaining>0){p.remaining--;return {accepted:true,stop:false};}p.spent=true;return {accepted:true,stop:true};
 }
 return Object.freeze({config,active,effect,ignite,burnSnapshot,clear,tick,prepareShot,impact});
});
