/* BM_DEATH_CAUSE_V1 — what took the last HP of Lyra. AdventureCombat records it in the very blow that empties her life, as plain
 * data, so it outlives the enemy, the projectile and the map. One per partida: the first stands, a new partida has none.
 * Anything that hurts may carry its own `_bmDamageSource` (a boss, its attacks and their projectiles do); the rest is described here. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureDeathCause=api;})(globalThis,function(root){'use strict';
const HAZARDS=Object.freeze({spikes:'Espinhos',lava:'Lava',abyss:'Abismo',hole:'Buraco',mimic:'Mímico',hostileProjectileLab:'Disparador hostil',mirrorPuzzle:'Energia mágica'});
const causes=new WeakMap();
const names=()=>typeof BMGameOver!=='undefined'?BMGameOver:root.BMGameOver;
const hazard=id=>({type:'hazard',id,name:HAZARDS[id]});
function enemy(e){if(!e)return null;if(e._bmDamageSource)return e._bmDamageSource;const elite=e._bmAdventureVariantClassification==='elite';
 return {type:'enemy',id:e._bmAdventureEnemyKind??null,name:names().enemyName(e)+(elite?' Elite':''),elite,variant:e._bmAdventureVariant??null,summoned:!!e.props?.summoned};}
function projectile(p){if(!p)return null;const origin=p.props?.bmDamageOrigin;return p._bmDamageSource??(Object.hasOwn(HAZARDS,origin??'')?hazard(origin):{type:'projectile',id:p.props?.modelo??null,name:names().projectileName(p)});}
// An effect that outlives its author keeps the description taken when it was applied; without one, the effect itself is the cause.
const periodic=(source,id)=>source?.cause?{...source.cause,effect:id}:{type:'status',id,name:root.BMAdventureStatusSystem.catalog[id].name};
// An attack of an enemy or a boss (elites, summons and copies included), never a hazard, a puzzle, an effect or a shot nobody signed:
// a future enemy that shoots gives its projectile a `_bmDamageSource`, as the bosses do.
const hostile=cause=>cause?.type==='enemy'||cause?.type==='boss';
function record(s,cause){const run=s?._bmMode==='adventure'?s._bmAdventure:null;if(run&&cause&&!causes.has(run))causes.set(run,Object.freeze({...cause}));}
const snapshot=s=>causes.get(s?._bmAdventure)??null;
return Object.freeze({hazard,enemy,projectile,periodic,hostile,record,snapshot});});
