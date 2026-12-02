/* Mana da Aventura, independente dos valores demonstrativos de progressão. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMana=api;})(globalThis,function(){
 'use strict';
 const MAX=50,COST=5;
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s._bmAdventure.stageIndex===s.stageIndex;
 function initialize(player){player.maxMana=MAX;player.mana=MAX;}
 function cost(scene){return active(scene)?COST:1;}
 function snapshot(scene){const p=scene?.pc;const max=Number.isFinite(p?.maxMana)&&p.maxMana>0?p.maxMana:MAX;return {max,current:Math.max(0,Math.min(max,Number.isFinite(p?.mana)?p.mana:0))};}
 // Futuras fontes de recuperação chamarão este método; nenhum relógio regenera mana.
 function restore(scene,amount){if(!active(scene)||!Number.isFinite(amount)||amount<=0)return 0;const {max,current}=snapshot(scene);const delta=Math.min(max-current,amount);scene.pc.mana=current+delta;return delta;}
 return Object.freeze({MAX,COST,active,initialize,cost,snapshot,restore});
});
