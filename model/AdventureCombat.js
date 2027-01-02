/* Adventure combat profile. Legacy collision, immunity and shield checks stay in the engine. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureAttributeMath'):root.BMAdventureAttributeMath,common?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview,common?require('./AdventureMana'):root.BMAdventureMana,common?require('../utils/AdventureDamageNumbers'):root.BMAdventureDamageNumbers,common?require('./AdventureCombatEffects'):root.BMAdventureCombatEffects,common?require('./AdventureStatusSystem'):root.BMAdventureStatusSystem,common?require('./AdventureProgression'):root.BMAdventureProgression,common?require('./AdventureUltimate'):root.BMAdventureUltimate);if(common)module.exports=api;else root.BMAdventureCombat=api;})(globalThis,function(math,attributes,mana,numbers,effects,status,progression,ultimate){
 'use strict';
 const config=Object.freeze({variation:.15,contactDamage:20,projectileDamage:18,trapDamage:15,fallDamageRatio:.10,heartHeal:15,manaHeartRestore:20,heartChance:.18,swordInterval:.5,magicCooldown:2.5,hitStun:.3});
 const active=s=>attributes().active(s)&&s._bmAdventure.combatEnabled===true;
 // Mechanical property of an acquired skill level (AdventureSkills.trait), or `none`.
 const trait=(scene,key,none=0)=>active(scene)?(typeof module==='object'&&module.exports?require('./AdventureSkills'):globalThis.BMAdventureSkills).trait(scene,key)??none:none;
 const sessions=new WeakMap(),lootSessions=new WeakMap();
 // Independent run-local loot stream: never consumes dungeon or damage RNG.
 function lootState(scene){const run=scene._bmAdventure;let state=lootSessions.get(run);if(!state){let n=2166136261;for(const c of 'loot:'+String(run.seed??2026)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}state={n,claimed:new WeakSet()};lootSessions.set(run,state);}return state;}
 const money=()=>typeof module==='object'&&module.exports?require('./AdventureMoney'):globalThis.BMAdventureMoney;
 const lootRank=e=>!e?.props?.summoned&&(e?._bmAdventureVariantClassification??e?._bmAdventureVariantReward?.classification)==='elite'?'elite':'common';
 // One exclusive roll per definitive death; common enemies never yield mana hearts. Elites always yield money.
 function lootKind(u,enemy=null){if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError('Sorteio de loot inválido');const E=money().economy;
  if(lootRank(enemy)==='elite')return 'money';
  const heart=(enemy?.props?.summoned?null:enemy?._bmAdventureVariantReward?.heartChance)??config.heartChance;return u<heart?'heart':u<heart+E.commonMoneyChance?'money':null;}
 // Elite only, on top of the money: at most one potion.
 function elitePotion(u){if(!Number.isFinite(u)||u<0||u>=1)throw new RangeError('Sorteio de loot inválido');const C=money().economy.elitePotionChance;return u<C['hp-potion']?'hp-potion':u<C['hp-potion']+C['mana-potion']?'mana-potion':null;}
 function queueLoot(scene,enemy){if(!active(scene)||!enemy||enemy.vidas!==0||enemy.drop!=null||enemy.props?.summoned||enemy.props?.bmAbyssEnemy||enemy.props?.bmProjectileGuard)return null;
  const state=lootState(scene);if(state.claimed.has(enemy))return null;state.claimed.add(enemy);
  const next=()=>(state.n=(Math.imul(state.n,1664525)+1013904223)>>>0)/4294967296;
  const elite=lootRank(enemy)==='elite',kind=elite?'money':lootKind(next(),enemy);if(!kind)return null;
  const stage=scene.estagio,run=scene._bmAdventure,x=enemy.x,y=enemy.y;let ticks=60,done=false;
  const value=kind==='money'?money().rollValue(lootRank(enemy),(run.phaseIndex??0)+1,next()):0,extra=elite?elitePotion(next()):kind==='money'?null:kind;
  const event=()=>{if(done)return;if(--ticks>0)return;done=true;const i=stage.eventos.indexOf(event);if(i>=0)stage.eventos.splice(i,1);
   if(!active(scene)||scene._bmAdventure!==run||scene.estagio!==stage)return;
    // Money is only scattered here; the balance changes when Lyra collects the coins.
    if(kind==='money'){money().drop(scene,value,{x,y});if(!extra)return;}
    const item=extra==='heart'?scene.gamer.criarPoder(extra,x/32,y/32):globalThis.BMAdventureConsumables.createPickup(extra,0,0);
    item.x=x;item.y=y;item._bmAdventureLoot=true;globalThis.BMAdventureRewardRuntime?.tagDrop(scene,item,extra);stage.sprites.push(item);scene.incluirInimigos();
  };stage.eventos.push(event);return kind;
 }
 function rng(scene){const run=scene._bmAdventure;let n=sessions.get(run);if(n===undefined){n=2166136261;for(const c of String(run.seed??2026)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}}n=(Math.imul(n,1664525)+1013904223)>>>0;sessions.set(run,n);return n/4294967296;}
 function roll(base,u,variation=config.variation){if(!Number.isFinite(base)||base<0||!Number.isFinite(u)||u<0||u>1||!Number.isFinite(variation)||variation<0||variation>1)throw new RangeError('Dano aleatório inválido');return base*(1+variation*(2*u-1));}
 function sync(scene){if(!active(scene)||!scene.pc)return null;const p=scene.pc,max=attributes().value(scene,'hp');p.maxVidas=max;p.vidas=Math.max(0,Math.min(max,p.vidas));return {current:p.vidas,max};}
 function initialize(scene){if(!attributes().active(scene)||!scene.pc)return false;if(active(scene))return true;scene._bmAdventure.combatEnabled=true;progression.snapshot(scene);ultimate.initialize(scene);const p=scene.pc;p.maxVidas=attributes().value(scene,'hp');p.vidas=p.maxVidas;if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('bmAdventureStatus')==='demo')status.apply(scene,p,'fortification',{intensity:3,source:{owner:'environment',id:'demo'}});
  // Diagnostic: Lyra starts the partida with this much HP, so any source can deliver the last blow.
  const hp=typeof location!=='undefined'?Number(new URLSearchParams(location.search).get('bmAdventureHP')):0;if(hp>0)p.vidas=Math.min(p.maxVidas,Math.max(1,Math.round(hp)));return true;}
 // One native enemy from a budget entry; also used by the arena.
 function createEnemy(scene,p){const e=p.cost!==undefined&&p.kind==='morcego'?scene.gamer.criarInimigo(p.kind,p.x,p.y,{speed:52}):scene.gamer.criarInimigo(p.kind,p.x,p.y);if(!e)throw Error('Fábrica de inimigo indisponível: '+p.kind);e.vidas=e.maxVidas=p.hp;e._bmAdventureDefense=p.defense;e._bmAdventureContactDamage=p.damage;e._bmAdventureXP=p.xp;if(p.cost!==undefined){e._bmAdventureBudgetCost=p.cost;e._bmAdventureEnemyKind=p.kind;if(p.kind==='necromante')Object.defineProperty(e,'direcao',{get:()=>0,set(){},enumerable:true});/* visual: a summoner always faces down, whoever writes the direction */}globalThis.BMAdventureSkeleton?.mark(e,p);globalThis.BMAdventureNecromancer?.mark(e,p);globalThis.BMAdventureShieldCounter?.mark(e,p);globalThis.BMAdventureOgreImpact?.mark(e,p);globalThis.BMAdventurePursuitVariants?.mark(e,p);globalThis.BMAdventureSlime?.mark(e,p);globalThis.BMAdventureEliteDeployment?.markReward(e,p);globalThis.BMAdventureVariantBalance?.apply(e,p);(typeof module==='object'&&module.exports?require('./AdventureVariantRewards'):globalThis.BMAdventureVariantRewards)?.apply(e,p);return e;}
 // BM_ADVENTURE_CONTENT_PLACEMENT_V2: native spawn transaction with validated budget entries.
 function spawnExperimentalEnemies(scene,positions=null){
  if(!active(scene)||scene._bmAdventure.combatSpawned)return false;
  const definitions=[['diabinho',6,3,65,5,16],['ogro',11,8,115,20,28]];
  const legacy=definitions.map(([kind,x,y,hp,defense,damage])=>({kind,x,y,hp,defense,damage,xp:progression.config.experimentalEnemyXp[kind]}));
  let entries=legacy;
  if(positions!==null){
   if(!Array.isArray(positions)||positions.length>6||new Set(positions.map(p=>p?.x+','+p?.y)).size!==positions.length||positions.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||scene.map?.cells?.[p.x]?.[p.y]?.tipo!==0))throw Error('Posições de combate inválidas');
   const budgeted=positions.some(p=>p.cost!==undefined);
   if(budgeted){
    const B=typeof module==='object'&&module.exports?require('./AdventureEnemyBudget'):globalThis.BMAdventureEnemyBudget;
    if(!B||positions.some(p=>!(p.baseCost===undefined?B.valid(p):((typeof module==='object'&&module.exports?require('./AdventureVariantRewards'):globalThis.BMAdventureVariantRewards).project(p)!==null))||!Number.isInteger(p.slot)||p.slot<0||p.slot>=6||p.difficulty!==positions[0].difficulty)||new Set(positions.map(p=>p.slot)).size!==positions.length)throw Error('Orçamento de combate inválido');
    entries=positions;
   }else{
    if(positions.length>2||new Set(positions.map(p=>p.kind)).size!==positions.length||positions.some(p=>!legacy.some(v=>v.kind===p.kind)))throw Error('Posições de combate legadas inválidas');
    entries=legacy.flatMap(v=>{const p=positions.find(q=>q.kind===v.kind);return p?[{...v,x:p.x,y:p.y}]:[];});
   }
  }
  const created=entries.map(p=>createEnemy(scene,p));
  scene._bmAdventure.combatSpawned=true;globalThis.BMAdventureCombatTelemetry?.roster(scene,created,entries);scene.estagio.sprites.push(...created);scene.incluirInimigos();return true;
 }
 // Remove every reference to the defeated enemy. Keep the native stage-loading
 // cursor aligned with the remaining list, including removals before that cursor.
 function removeEnemy(scene,enemy){if(!active(scene))return false;
  effects.clear(scene,enemy);
  const stage=scene.estagio?.sprites;if(Array.isArray(stage))for(let i=stage.length-1;i>=0;i--)if(stage[i]===enemy){stage.splice(i,1);if(i<scene.spriteCounter)scene.spriteCounter--;}
  const live=scene.spritesE;for(let i=live.length-1;i>=0;i--)if(live[i]===enemy)live.splice(i,1);
  return true;
 }
 function value(scene,id){return attributes().value(scene,id);}
 function speed(scene,base){const certified=globalThis.BMAdventureMimicRuntime?.speed(scene);if(active(scene)&&certified!=null)return certified;return active(scene)?math.movement(base,value(scene,'movementSpeed')):base;}
 // Terrain that slows Lyra: a resistance removes part of the penalty. Terrain that speeds her up is untouched.
 function terrain(scene,factor){return factor<1?1-(1-factor)*(1-trait(scene,'terrainResistance')/100):factor;}
 // Common hit stun: `atingido` keeps running for the hurt face and the invulnerability; a resistance only frees the movement earlier.
 function stunned(p){const s=p.scene,resistance=s?.pc===p&&p.vidas>0?trait(s,'stunResistance'):0;return p.atingido>(resistance?config.hitStun*resistance/100+1e-9:0);}
 // Maestria da espada II/III: share of the speed Lyra keeps while her own blow lasts; 0 leaves the native lock alone.
 function swordMobility(p){const s=p?.scene,share=s?.pc===p?trait(s,'swordMobility'):0;return share&&s.spritesT.some(t=>t.pc===p&&t.props?.modelo==='espada'&&!t._collisionExpired&&!s.toRemove.includes(t))?share/100:0;}
 function swordInterval(scene,base){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene))return base;return active(scene)?math.attackInterval(base,value(scene,'attackSpeed')):base;}
 // What every reduction of recharge leaves of a time of magic: the recharge itself and the stages of the charge.
 function magicPace(scene){return active(scene)?math.cooldown(1,value(scene,'cooldownReduction')):1;}
 function magicCooldown(scene,base){return active(scene)?config.magicCooldown*magicPace(scene):base;}
 // Sobrecarga arcana (Reserva arcana II/III): percent and threshold of the level, and whether a cast made now, before paying its mana, has it. null without the property.
 function overload(scene){const o=trait(scene,'overload',null);if(!o)return null;const {current,max}=mana.snapshot(scene);return {...o,active:current*100>=max*o.threshold};}
 function recoverMana(scene,amount){const delta=mana.restore(scene,amount);globalThis.BMAdventureCombatTelemetry?.add(scene,'manaRestored',delta);if(delta>0)numbers.emit(scene,scene.pc,delta,'mana');return delta;}
 // Results of the phase: HP really removed, reported where it is removed.
 const phaseStat=(scene,field,amount)=>globalThis.BMAdventurePhaseStats?.add(scene,field,amount);
 // Game Over: the blow that empties the life of Lyra tells what it was; `describe` runs only then.
 const deathCause=(scene,describe)=>{const D=globalThis.BMAdventureDeathCause;if(D)D.record(scene,describe(D));};
 // What a definitive defeat gives, in one place: experience, charge and, during the Convergência arcana, mana.
  // BM_SLIME_V1: each half of a slime gives its share; what belongs to one defeat waits for the last of the family.
 const concludes=e=>globalThis.BMAdventureSlime?.concludes(e)??true;
 function credit(scene,e,source){progression.awardEnemy(scene,e,source);ultimate.awardEnemy(scene,e,source);if(concludes(e))globalThis.BMAdventureConvergence?.defeated(scene,e,source);}
 // All player-originated damage uses one HP/indicator/reward transaction.
 function settleSkeletonDeath(scene,e,source){if(!active(scene)||!e?._bmSkeletonReturned||e._bmSkeletonPending||e._bmSkeletonSettled||e.vidas!==0)return false;e._bmSkeletonSettled=true;globalThis.BMAdventureCombatTelemetry?.defeat(scene,e);credit(scene,e,source);return true;}
 // A boss with a last stand is only defeated after it: what a fatal blow gives waits until then.
 function settleBoss(scene,e,source){globalThis.BMAdventureCombatTelemetry?.defeat(scene,e);credit(scene,e,source);}
 function applyEnemyDamage(scene,e,damage,kind,source){if(e._bmInvulnerable||globalThis.BMAdventureSlime?.spared(e,source))return 0;if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene)&&source?.owner==='player')return 0;if(!(e.vidas>0)||!(damage>0))return 0;if((kind==='magic'||kind==='burn')&&globalThis.BMAdventureShieldCounter?.magicBlock(scene,e,false,source?.shot))return 0;/* life below which this moment of the fight does not let it fall: the rest of the blow is lost, and is not shown */const room=e.vidas-(e._bmWard?.floor??0);if(!(room>0))return 0;const received=source===effects.FLAME?damage:Math.round(damage*(1+(status.modifiers(scene,e).damageTakenPercent||0)/100)*(globalThis.BMAdventureNecromancer?.damageMultiplier(scene,e)??1));/* a pulse of the flaming blade already carries both from its blow */const applied=Math.min(room,received);e.vidas-=applied;e._bmWard?.struck();if(e._bmBoss)e._bmHitKind=kind;const fatal=e.vidas===0;globalThis.BMAdventureCombatTelemetry?.add(scene,'damageDealt',applied,kind);if(source?.owner==='player')phaseStat(scene,'damageDealt',applied);const deferred=fatal&&(!!globalThis.BMAdventureSkeleton?.intercept(scene,e,source)||!!globalThis.BMAdventureSlime?.intercept(scene,e,source)||!!globalThis.BMAdventureBossRuntime?.defers(scene,e,source));if(fatal)globalThis.BMAdventureSlime?.fallen(e);if(fatal&&!deferred&&concludes(e)){globalThis.BMAdventureCombatTelemetry?.defeat(scene,e);}
  numbers.trace(scene,'hit',{kind,damage:applied,hpAfter:e.vidas,fatal,x:e.x,y:e.y});numbers.emit(scene,e,applied,kind,{fatal});
  // 15D.1: any damage dealt by Lyra provokes the enemy that took it, at any distance.
  if(!fatal&&applied>0&&source?.owner==='player'&&active(scene)){e.provocou=true;e._bmDamageProvoked=true;}
  if(fatal){effects.clear(scene,e);if(!deferred){credit(scene,e,source);}}return applied;
 }
 // factor: multiplies the attack before Defense, with the single rounding of always.
 function hitEnemy(scene,e,shot,factor=1){if(globalThis.BMAdventurePuzzleCombatIsolation?.canHit(scene,shot)===false)return 0;if(!active(scene)){e.vidas--;return 1;}if(!(e.vidas>0))return 0;const magic=shot.props.modelo==='fireball',sword=shot.props.modelo==='espada',kind=magic?'magic':'physical',base=(magic?shot._bmMagicAttack??value(scene,'magicAttack'):value(scene,'physicalAttack'))*factor,damage=math.damage(roll(base,rng(scene)),Math.max(0,(e._bmAdventureDefense||0)+(status.modifiers(scene,e).physicalDefense||0)));
  const applied=applyEnemyDamage(scene,e,damage,kind,{owner:'player',shot});globalThis.BMAdventureCombatTelemetry?.impact(scene,shot,e,applied);if(sword&&e.vidas>0)effects.ignite(scene,e,applied);return applied;
 }
 function eruptionHit(scene,e,d,origin=scene.pc){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene))return 0;if(!active(scene)||!(e.vidas>0)||!d||d.id!=='eruption')return 0;const immune=globalThis.BMAdventureShieldCounter?.magicImmune(scene,e,origin);if(immune&&(!(d.physicalMultiplier>0)||!globalThis.BMAdventureShieldCounter.rear(e,origin))){globalThis.BMAdventureShieldCounter.magicBlock(scene,e,false,origin);return 0;}const base=value(scene,'physicalAttack')*d.physicalMultiplier+(immune?0:value(scene,'magicAttack')*d.magicMultiplier);const defense=Math.max(0,(e._bmAdventureDefense||0)+(status.modifiers(scene,e).physicalDefense||0));const damage=math.damage(roll(base,rng(scene)),defense);const dealt=applyEnemyDamage(scene,e,damage,'eruption',{owner:'player',origin:'ultimate',id:d.id});if(dealt>0&&e.vidas>0)status.apply(scene,e,'fragility',{intensity:Math.round((d.fragilityMultiplier-1)*100),duration:d.fragilityDuration,source:{owner:'player',id:d.id}});return dealt;}
 function tickEffects(scene,dt,onDeath){if(!active(scene))return 0;return effects.tick(scene,dt,(target,amount,source,id)=>{if(target===scene.pc){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene)&&source?.owner==='enemy')return;const applied=Math.min(target.vidas,amount);target.vidas-=applied;globalThis.BMAdventureCombatTelemetry?.add(scene,'damageReceived',applied,id);phaseStat(scene,'damageReceived',applied);numbers.emit(scene,target,applied,'received',{fatal:target.vidas===0});if(target.vidas===0){if(applied>0)deathCause(scene,D=>D.periodic(source,id));status.clear(scene,target);}}else if(applyEnemyDamage(scene,target,amount,id,source)>0&&target.vidas===0)onDeath(target);});}
 function prepareShot(scene,shot){return effects.prepareShot(scene,shot);}
 function projectileImpact(scene,shot,enemy){if(globalThis.BMAdventurePuzzleCombatIsolation?.canHit(scene,shot)===false)return {accepted:false,stop:false};return effects.impact(scene,shot,enemy);}
 // Reflexos (Passos ligeiros III): an attack of an enemy or boss took HP and Lyra survived; a new one renews it. Any other damage leaves it alone.
 // Who struck comes from the description of the cause of death, not from the form of the blow, which is only for Guarda de ferro.
 function reflexes(scene,describe){const r=trait(scene,'reflexes',null),D=globalThis.BMAdventureDeathCause;if(!r)return;if(!(scene.pc.vidas>0))status.remove(scene,scene.pc,'reflexes');else if(D?.hostile(describe(D)))status.apply(scene,scene.pc,'reflexes',{intensity:r.speed,duration:r.duration,source:{owner:'player',id:'quick-steps'}});}
 /* form: how the blow reaches Lyra (contact, projectile or other), whatever routine delivers it. Only Guarda de ferro reads it, before
  * Defense and with a single rounding. It is neither the name of the attack, nor its physical or arcane nature, nor the cause of death. */
 const FORMS=Object.freeze({contact:'contactReduction',projectile:'projectileReduction'});
 const taken=(scene,form)=>(100-(FORMS[form]?trait(scene,FORMS[form]):0))/100;
 function hurt(scene,raw,kind,describe,own=false,form='other'){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene)&&(kind==='contact'||kind==='projectile'&&!own))return 0;if(!active(scene)){scene.pc.vidas--;return 1;}sync(scene);const p=scene.pc,defense=value(scene,'physicalDefense'),multiplier=taken(scene,form),amount=Math.min(p.vidas,math.damage(raw*multiplier,defense,math.config.playerDefenseConstant));p.vidas-=amount;numbers.trace(scene,'received',{form,raw,multiplier,defense,damage:amount});if(amount>0)reflexes(scene,describe);globalThis.BMAdventureCombatTelemetry?.add(scene,'damageReceived',amount,kind);phaseStat(scene,'damageReceived',amount);numbers.emit(scene,p,amount,'received');if(amount>0&&p.vidas===0)deathCause(scene,describe);return amount;}
 function contact(scene,e){return hurt(scene,e?._bmAdventureContactDamage??config.contactDamage,'contact',D=>D.enemy(e),false,'contact');}
 function ogreImpact(scene,e,multiplier){return hurt(scene,(e?._bmAdventureContactDamage??config.contactDamage)*multiplier,'contact',D=>D.enemy(e));}
 function projectile(scene,e){return hurt(scene,e?._bmAdventureDamage??config.projectileDamage,'projectile',D=>D.projectile(e),e?.props?.bmDamageOrigin==='hostileProjectileLab',e?._bmDamageForm??'projectile');}
 function trap(scene,spike,hazard='spikes'){return hurt(scene,active(scene)?(globalThis.BMAdventureSpikeRuntime?.damage(scene,spike)??config.trapDamage):config.trapDamage,'trap',D=>D.hazard(hazard));}
 function mimicContact(scene){return hurt(scene,config.contactDamage,'mimic',D=>D.hazard('mimic'),false,'contact');}
 // Fall damage is a share of effective max HP: no defense, variance or difficulty. PitFallSystem applies it.
 function fall(scene,hazard='hole'){const {current,max}=sync(scene),amount=Math.max(1,Math.round(max*config.fallDamageRatio)),applied=Math.min(current,amount);globalThis.BMAdventureCombatTelemetry?.add(scene,'damageReceived',applied,'fall');phaseStat(scene,'damageReceived',applied);if(applied===current)status.remove(scene,scene.pc,'reflexes');numbers.emit(scene,scene.pc,applied,'received',{fatal:applied===current});if(applied>0&&applied===current)deathCause(scene,D=>D.hazard(hazard));return amount;}
  function heal(scene,full=false){return restoreHealth(scene,full?Infinity:config.heartHeal);}
  function restoreHealth(scene,requested){
   if(!active(scene)||!(requested>0))return 0;
   const {current,max}=sync(scene);
   const amount=Math.min(max-current,requested);
   if(current<=0||amount<=0)return 0;
   scene.pc.vidas+=amount;
   globalThis.BMAdventureCombatTelemetry?.add(scene,'healed',amount);
   numbers.emit(scene,scene.pc,amount,'heal');
   return amount;
  }
  return Object.freeze({config,active,roll,initialize,spawnExperimentalEnemies,createEnemy,removeEnemy,sync,speed,terrain,stunned,swordMobility,taken,swordInterval,magicPace,magicCooldown,overload,hitEnemy,eruptionHit,tickEffects,prepareShot,projectileImpact,contact,ogreImpact,projectile,trap,fall,mimicContact,heal,restoreHealth,recoverMana,lootKind,elitePotion,queueLoot,settleSkeletonDeath,settleBoss});
});
