/* Run-local combat effects. No rendering, collision overrides or procedural RNG. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureSkills'):root.BMAdventureSkills,common?require('./AdventureStatusSystem'):root.BMAdventureStatusSystem);if(common)module.exports=api;else root.BMAdventureCombatEffects=api;})(globalThis,function(skills,status){
 'use strict';
 const sessions=new WeakMap();
 const active=s=>skills.active(s)&&s._bmAdventure.combatEnabled===true;
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{shots:new WeakMap()});return sessions.get(run);}
 function effect(scene,kind){if(!active(scene))return 0;return skills.snapshot(scene).reduce((v,s)=>s.current.effect?.kind===kind?s.current.effect.value:v,0);}
 // damage: final damage of the blow; who survives it took all of it, so the life left never cuts it. The percentage is the total of one application, fixed at its creation.
 const FLAME=Object.freeze({owner:'player',id:'flame-blade'});
 function ignite(scene,enemy,damage){const burn=active(scene)?skills.trait(scene,'burn'):null;if(!burn||!(enemy?.vidas>0)||!Number.isFinite(damage)||damage<=0)return false;
  return status.apply(scene,enemy,'burn',{intensity:Math.round(damage*burn.percent/100),limit:burn.limit,source:FLAME});
 }
 const burnStacks=(scene,enemy)=>status.stacks(scene,enemy,'burn',FLAME.id);
 function burnSnapshot(scene,enemy){const b=status.snapshot(scene,enemy).find(v=>v.stacks&&v.source.id===FLAME.id);return b?{remaining:b.remaining,stacks:b.stacks}:null;}
 function clear(scene,enemy){status.clear(scene,enemy);}
 function tick(scene,dt,apply){return status.tick(scene,dt,event=>apply(event.target,event.amount,event.source,event.id));}
 // Capture the acquired level when the fireball is cast. A penetration is
 // an enemy passed through; the next hit after the allowance ends stops it.
 function prepareShot(scene,shot){const s=state(scene);if(!s||shot?.props?.modelo!=='fireball')return 0;if(!s.shots.has(shot))s.shots.set(shot,{remaining:effect(scene,'pierce'),hit:new WeakSet(),spent:false});return s.shots.get(shot).remaining;}
 function impact(scene,shot,enemy){const s=state(scene);if(!s||shot?.props?.modelo!=='fireball')return {accepted:true,stop:true};prepareShot(scene,shot);const p=s.shots.get(shot);
  if(p.spent||p.hit.has(enemy))return {accepted:false,stop:p.spent};
  p.hit.add(enemy);if(p.remaining>0){p.remaining--;return {accepted:true,stop:false};}p.spent=true;return {accepted:true,stop:true};
 }
 return Object.freeze({active,effect,FLAME,ignite,burnStacks,burnSnapshot,clear,tick,prepareShot,impact});
});
