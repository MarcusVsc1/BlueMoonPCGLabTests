/* Laboratory of the Convergência arcana — loaded right after model/AdventureUltimate.js, before whoever keeps a reference to it. With `on` false
 * the bar is that of the game. */
(function(root){'use strict';
const U=root.BMAdventureUltimate,own=U.catalog.find(d=>d.id==='arcane-convergence').duration,H=root.BMConvergenceHook={native:U,on:()=>false,duration:()=>own,frozen:()=>false,award(){}};
const mine=s=>H.on()&&U.arcaneActive(s);
root.BMAdventureUltimate=Object.freeze({...U,
 // The bar of the HUD keeps showing the share that is left, whatever the duration chosen.
 tick:(s,dt)=>U.tick(s,mine(s)?H.frozen()?0:dt*own/H.duration():dt),
 awardEnemy(s,e,source){H.award(s,e,source);return U.awardEnemy(s,e,source);}});})(globalThis);
