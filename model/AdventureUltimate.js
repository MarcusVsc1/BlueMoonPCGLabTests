/* Blue Moon — catálogo, desbloqueio e energia das Ultimates da Aventura. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureUltimate=api;})(globalThis,function(root){
 'use strict';
 const config=Object.freeze({capacity:100,enemy:3,elite:8,puzzle:10,boss:25,offerSize:3,storageKey:'bmAdventureUltimateUnlocked.v1'});
 const catalog=Object.freeze([
  Object.freeze({id:'arcane-convergence',name:'Convergência Arcana',duration:10,cooldownFactor:.15,angle:20,manaPerKill:Object.freeze({enemy:.1,elite:.2}),description:'Dispara sozinha em três direções, para onde Lyra olha, por 10 segundos. Não consome Mana. Cada abate recupera 10% da Mana máxima (elites: 20%). Sem espada nem magia carregada.'}),
  Object.freeze({id:'eruption',name:'Erupção',duration:0,radius:128,physicalMultiplier:2,magicMultiplier:2,fragilityMultiplier:1.2,fragilityDuration:6,description:'Explosão em área: 200% do ataque físico + 200% do ataque mágico. Sobreviventes recebem 20% mais dano por 6 segundos. Alcance: 128 px.'}),
  Object.freeze({id:'temporal-rupture',name:'Ruptura Temporal',duration:8,enemyTimeScale:.3,projectileTimeScale:.3,bossTimeScale:.6,description:'Desacelera inimigos e projéteis hostis em 70% durante 8 segundos. Chefes: 40%. Não afeta puzzles.'})
 ]);
 const byId=new Map(catalog.map(d=>[d.id,d]));
 const sessions=new WeakMap();let unlockedInMemory=false;
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s._bmAdventure.combatEnabled===true;
 const alive=s=>s?.pc?.vidas>0;
 function globallyUnlocked(){if(unlockedInMemory)return true;try{return root.localStorage?.getItem(config.storageKey)==='1';}catch{return false;}}
 // Chamador futuro: exclusivamente a conclusão vitoriosa de uma run real da Aventura.
 // Não chamar na morte de um inimigo, na saída de fase, nem na sala experimental.
 function unlockAfterVictory(scene){if(!active(scene)||!alive(scene))return false;const s=state(scene);if(s.demo)return false;unlockedInMemory=true;try{root.localStorage?.setItem(config.storageKey,'1');}catch{/* fallback durante a sessão */}return true;}
 function demoRequested(){return new URLSearchParams(root.location?.search||'').get('bmAdventureUltimate')==='demo';}
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;let s=sessions.get(run);if(!s){const demo=demoRequested();s={unlocked:demo||globallyUnlocked(),demo,energy:0,acquired:null,remaining:0,offer:null,claimedEnemies:new WeakSet(),claimedIds:new Set()};sessions.set(run,s);}return s;}
 function snapshot(scene){const s=state(scene);if(!s)return null;return Object.freeze({unlocked:s.unlocked,energy:s.energy,acquired:s.acquired,definition:byId.get(s.acquired)||null,remaining:s.remaining,active:s.remaining>0,ready:s.unlocked&&s.acquired!==null&&s.energy===config.capacity&&s.remaining===0,offered:s.offer?Object.freeze(s.offer.slice()):null,demo:s.demo});}
 function initialize(scene){return snapshot(scene);}
 function arcaneActive(scene){const s=state(scene);return !!(s&&alive(scene)&&s.acquired==='arcane-convergence'&&s.remaining>0);}
 // The one answer to "does an Ultimate that lasts wait now?": a fall, a puzzle with its combat isolated, or a presentation or conversation of a
 // boss that holds Lyra. States of the mechanics, never her pose or a sound; being stunned is not one of them. Pause and crossings stop the scene.
 function suspended(scene){return typeof BMAbyss!=='undefined'&&BMAbyss.isFalling(scene?.pc)||!!globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene)||!!globalThis.BMAdventureBossRuntime?.locked(scene);}
 // RNG independente de combate, loot, habilidades e geração procedural.
 function offerOrder(seed){let n=2166136261;for(const c of 'ultimate-offer:'+String(seed??2026)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}const ids=catalog.map(d=>d.id);for(let i=ids.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=Math.floor((n/4294967296)*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}return ids.slice(0,config.offerSize);}
 // O gatilho de oferta (nível/marco) será instalado na 11B. Cancelar não sorteia de novo.
 function offer(scene){const s=state(scene);if(!s||!s.unlocked||s.acquired||!alive(scene))return null;if(!s.offer)s.offer=offerOrder(scene._bmAdventure.seed);return Object.freeze(s.offer.map(id=>byId.get(id)));}
 function acquire(scene,id){const s=state(scene);if(!s||!s.unlocked||s.acquired||!alive(scene)||!s.offer?.includes(id))return false;s.acquired=id;s.offer=null;return true;}
 function award(s,amount,source){if(!s.unlocked||s.remaining>0||source?.origin==='ultimate'||source?.ultimate===true)return 0;const before=s.energy;s.energy=Math.min(config.capacity,s.energy+amount);return s.energy-before;}
 function enemyKind(enemy){if(enemy?.props?.tipo!=='npc'||enemy.props.summoned)return null;if(enemy.props.bmMimic||enemy.props.bmPuzzleMimic)return null;const declared=enemy._bmAdventureUltimateKind;if(declared==='boss'||declared==='elite'||declared==='enemy')return declared;return 'enemy';}
 // The charge of a defeat; half of a slime has its share of the one of the family.
 function worth(enemy){return enemy?._bmFamilyShare?.charge??(enemyKind(enemy)==='boss'?config.boss:(enemy?._bmAdventureVariantReward?.ultimate??config[enemyKind(enemy)]??0));}
 function awardEnemy(scene,enemy,source){const s=state(scene);if(!s||!alive(scene)||source?.owner!=='player'||enemy?.vidas!==0||!enemyKind(enemy)||s.claimedEnemies.has(enemy))return 0;const id=enemy._bmAdventureUltimateRewardId;const key=typeof id==='string'&&id.trim()?'enemy:'+id:null;if(key&&s.claimedIds.has(key))return 0;s.claimedEnemies.add(enemy);if(key)s.claimedIds.add(key);const delta=award(s,worth(enemy),source);globalThis.BMAdventureCombatTelemetry?.add(scene,'ultimateCharge',delta);return delta;}
 // Só o agente/solver deve chamar isto após uma conclusão real. ID estável por run.
 function awardPuzzle(scene,id){const s=state(scene);if(!s||!alive(scene)||typeof id!=='string'||!id.trim())return 0;const key='puzzle:'+id;if(s.claimedIds.has(key))return 0;s.claimedIds.add(key);const delta=award(s,config.puzzle);globalThis.BMAdventureCombatTelemetry?.add(scene,'ultimateCharge',delta);return delta;}
 // API de ciclo de vida. Na 11A nenhum controle chama activate/tick e nenhum efeito é aplicado.
 function activate(scene){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene))return null;const s=state(scene);if(!s||!alive(scene)||!snapshot(scene).ready)return null;const d=byId.get(s.acquired);s.energy=0;s.remaining=d.duration;globalThis.BMAdventureCombatTelemetry?.add(scene,'ultimateActivations',1,d.id);return d;}
 // dt em segundos de simulação ativa (não usar tempo de parede; menus não devem chamar tick).
 function clearForPhase(scene,preserveCharge=false){const run=scene?._bmAdventure,s=run&&sessions.get(run);if(!s)return false;if(!preserveCharge||s.remaining>0)s.energy=0;s.remaining=0;return true;}
 function tick(scene,dt){if(!Number.isFinite(dt)||dt<0)throw new RangeError('Delta de tempo inválido');const s=state(scene);if(!s||!alive(scene))return false;const was=s.remaining>0;s.remaining=Math.max(0,s.remaining-dt);if(s.remaining<1e-9)s.remaining=0;return was&&s.remaining===0;}
 return Object.freeze({config,catalog,active,globallyUnlocked,unlockAfterVictory,initialize,snapshot,offer,acquire,worth,awardEnemy,awardPuzzle,activate,tick,clearForPhase,arcaneActive,suspended});
});
