/* Progressão da Aventura: XP da run, nível e recompensas únicas. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?()=>require('./AdventureMana'):()=>root.BMAdventureMana,common?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview);if(common)module.exports=api;else root.BMAdventureProgression=api;})(globalThis,function(getMana,getAttributes){
 'use strict';
 const config=Object.freeze({baseXp:100,growthXp:40,exponent:1.35,defaultEnemyXp:20,eliteXpMultiplier:2,experimentalEnemyXp:Object.freeze({diabinho:40,ogro:65})});
 const sessions=new WeakMap();
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s._bmAdventure.combatEnabled===true;
 function required(level){if(!Number.isSafeInteger(level)||level<1)throw new RangeError('Nível inválido');const n=Math.round(config.baseXp+config.growthXp*(level-1)**config.exponent);if(!Number.isSafeInteger(n))throw new RangeError('XP inválido');return n;}
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{xp:0,totalXp:0,claimed:new WeakSet(),milestones:new Set()});if(run.level===undefined)run.level=1;return sessions.get(run);}
 function snapshot(scene){const s=state(scene);if(!s)return null;const level=scene._bmAdventure.level;return {level,xp:s.xp,nextXp:required(level),totalXp:s.totalXp};}
 function grant(scene,amount){if(!Number.isSafeInteger(amount)||amount<0)throw new RangeError('XP inválido');const s=state(scene);if(!s||!(scene.pc?.vidas>0)||amount===0)return null;
  if(!Number.isSafeInteger(s.totalXp+amount)||!Number.isSafeInteger(s.xp+amount))throw new RangeError('XP fora do intervalo');
  const before=scene._bmAdventure.level;let level=before,xp=s.xp+amount;
  while(xp>=required(level)){xp-=required(level);level++;}
  // Max HP before the level changes: the gain is healed, so the HP already lost stays the same.
  const hpBefore=level!==before?getAttributes().value(scene,'hp'):null;
  s.xp=xp;s.totalXp+=amount;scene._bmAdventure.level=level;
  if(level!==before){getAttributes().syncHealth(scene,hpBefore);getMana().syncCapacity(scene);} // mana não recarrega
  return {...snapshot(scene),gained:amount,levelsGained:level-before};
 }
 function rewardFor(enemy){if(enemy?.props?.tipo!=='npc'||enemy.props.summoned)return 0;if(enemy._bmFamilyShare)return enemy._bmFamilyShare.xp;/* half of a slime: a share of what the family was worth */const base=enemy._bmAdventureXP??config.defaultEnemyXp;
  // Elites: a flat multiple of the conventional XP. It replaces the cost-ratio reward, never stacks with it.
  const xp=enemy._bmAdventureVariantClassification==='elite'?base*config.eliteXpMultiplier:enemy._bmAdventureVariantReward?.xp??base;return Number.isSafeInteger(xp)&&xp>0?xp:0;}
 function awardEnemy(scene,enemy,source){const s=state(scene);if(!s||source?.owner!=='player'||enemy?.vidas!==0||!(scene.pc?.vidas>0)||s.claimed.has(enemy))return null;const xp=rewardFor(enemy);if(!xp)return null;const result=grant(scene,xp);if(result){s.claimed.add(enemy);if(enemy._bmFamilyShare?.last!==false)globalThis.BMAdventurePhaseStats?.add(scene,'kills',1);}return result;}
 // Para a futura conclusão de fase, com identificador único dentro da run.
 // Não há fase real concluível na sala experimental; nenhum chamador automático ainda.
 function awardMilestone(scene,id,amount){const s=state(scene);if(!s||typeof id!=='string'||!id.trim()||s.milestones.has(id))return null;const result=grant(scene,amount);if(result)s.milestones.add(id);return result;}
 return Object.freeze({config,active,required,snapshot,grant,rewardFor,awardEnemy,awardMilestone});
});
