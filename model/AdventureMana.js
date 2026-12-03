/* Mana da Aventura, independente dos valores demonstrativos de progressão. */
(function(root,factory){const commonJS=typeof module==='object'&&module.exports;const api=factory(commonJS?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview,commonJS?()=>require('./AdventureUltimate'):()=>root.BMAdventureUltimate);if(commonJS)module.exports=api;else root.BMAdventureMana=api;})(globalThis,function(getAttributes,getUltimate){
 'use strict';
 const MAX=50,COST=5;
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s._bmAdventure.stageIndex===s.stageIndex;
 function initialize(player){player.maxMana=MAX;player.mana=MAX;}
 function cost(scene){return active(scene)?COST*(getUltimate()?.magicManaMultiplier(scene)??1):1;}
 function snapshot(scene){
  const p=scene?.pc;
  const max=active(scene)?Math.max(1,getAttributes().value(scene,'maxMana')):(Number.isFinite(p?.maxMana)&&p.maxMana>0?p.maxMana:MAX);
  return {max,current:Math.max(0,Math.min(max,Number.isFinite(p?.mana)?p.mana:0))};
 }
 // Aumento de capacidade não regenera mana. Redução descarta apenas o excedente.
 function syncCapacity(scene){if(!active(scene)||!scene.pc)return null;const s=snapshot(scene);getAttributes().syncHealth?.(scene);scene.pc.maxMana=s.max;scene.pc.mana=s.current;return s;}
 // Futuras fontes de recuperação chamarão este método; nenhum relógio regenera mana.
 function restore(scene,amount){if(!active(scene)||!scene.pc||!Number.isFinite(amount)||amount<=0)return 0;const {max,current}=syncCapacity(scene);const delta=Math.min(max-current,amount);scene.pc.mana=current+delta;return delta;}
 return Object.freeze({MAX,COST,active,initialize,cost,snapshot,syncCapacity,restore});
});
