/* Ruptura Temporal: clocks locais, sem alterar o relógio global. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureUltimate'):root.BMAdventureUltimate);if(common)module.exports=api;else root.BMAdventureTemporal=api;})(globalThis,function(U){
 'use strict';
 function definition(scene){const s=U.snapshot(scene);return s?.active&&s.acquired==='temporal-rupture'&&scene.pc?.vidas>0&&!U.suspended(scene)?s.definition:null;}
 function scale(scene,e,kind){const d=definition(scene);if(!d||!e||e===scene.pc)return 1;const p=e.props||{};if(p.bmMimic||p.bmPuzzleMimic||p.bmPuzzle||/puzzle|hostileProjectileLab/i.test(p.bmDamageOrigin||''))return 1;
  if(kind==='projectile')return p.tipo==='tiroE'&&p.modelo!=='mirrorMagic'?d.projectileTimeScale:1;
  if(kind==='enemy')return e===scene.boss||e===scene.bruxa||p.boss==1||e._bmAdventureUltimateKind==='boss'||e.imagem==='bruxa'?d.bossTimeScale:d.enemyTimeScale;
  return 1;
 }
 function delta(scene,e,kind,dt){return dt*scale(scene,e,kind);}
 function behavior(scene,e,kind){if(typeof e?.comportar!=='function')return;const factor=scale(scene,e,kind);if(factor===1)return e.comportar();const old=scene._bmTimingStep;try{scene._bmTimingStep=old*factor;return e.comportar();}finally{scene._bmTimingStep=old;}}
 return Object.freeze({definition,scale,delta,behavior});
});
