/* Bounded, deterministic recovery of a phase the planner refused. The first attempt is the player's own seed, untouched; each
 * later one plans the whole phase again from a seed derived from it, under the same rules. A recovered package carries the
 * derived seed in `seed`, so that every draw and certificate replays from it, and the player's seed in `recovery`. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePlanningRecovery=api;})(globalThis,function(){'use strict';
const ATTEMPTS=4,EXHAUSTED='Fase recusada em todas as tentativas';
const seedFor=(seed,attempt)=>attempt?`${seed}:retry:${attempt}`:seed;
// Only what the planner declares as "no valid phase here" is tried again: a programming error must surface at once.
const refusal=message=>Object.assign(Error(message),{planRefusal:true});
function plan(cfg,once){const causes=[];
 for(let attempt=0;attempt<ATTEMPTS;attempt++){
  try{const pkg=once(attempt?{...cfg,seed:seedFor(cfg.seed,attempt)}:cfg);
   return attempt?Object.freeze({...pkg,recovery:Object.freeze({seed:cfg.seed,attempt,causes:Object.freeze(causes)})}):pkg;
  }catch(error){if(!error?.planRefusal)throw error;causes.push(String(error.message));}
 }
 throw Error(`${EXHAUSTED} (${ATTEMPTS}): ${causes.join(' | ')}`);}
const exhausted=reason=>String(reason??'').includes(EXHAUSTED);
const playerSeed=pkg=>pkg.recovery?pkg.recovery.seed:pkg.seed;
function valid(r,cfg){return !!r&&Object.keys(r).sort().join()==='attempt,causes,seed'&&r.seed===cfg.seed&&Number.isInteger(r.attempt)&&r.attempt>0&&r.attempt<ATTEMPTS&&
 Array.isArray(r.causes)&&r.causes.length===r.attempt&&r.causes.every(c=>typeof c==='string'&&c.length>0&&c.length<=512);}
return Object.freeze({ATTEMPTS,seedFor,refusal,plan,exhausted,playerSeed,valid});});
