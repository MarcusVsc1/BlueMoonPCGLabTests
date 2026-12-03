/* Orquestra os efeitos implementados; o catálogo/energia permanecem no modelo. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./AdventureUltimate'):root.BMAdventureUltimate,common?require('../utils/SpriteSheetEffect'):root.BMSpriteSheetEffect);if(common)module.exports=api;else root.BMAdventureUltimateRuntime=api;})(globalThis,function(root,U,FX){
 'use strict';
 const runs=new WeakMap(),fps=20,opening=6/fps,ending=3/fps;
 const implemented=new Set(['arcane-convergence']);
 function state(scene){if(!U.active(scene))return null;let s=runs.get(scene._bmAdventure);if(!s){s={held:true,outro:null,charged:false};runs.set(scene._bmAdventure,s);}return s;}
 function allowed(scene){return U.active(scene)&&scene.pc?.vidas>0&&!scene.paused&&!scene.pc.falling;}
 function activate(scene){if(!allowed(scene))return false;const u=U.snapshot(scene);if(!u?.ready||!implemented.has(u.acquired))return false;const d=U.activate(scene);if(!d)return false;if(d.resetMagicCooldown)scene.pc.spCD=0;state(scene).outro=null;return true;}
 // Called once per active simulation step, before native player behaviour. A fresh press is required.
 function step(scene,dt,held=false){const s=state(scene);if(!s)return false;if(!allowed(scene)){s.held=true;return false;}if(!Number.isFinite(dt)||dt<0)return false;
  const u=U.snapshot(scene);if(u.demo&&u.acquired&&!s.charged&&new URLSearchParams(root.location?.search||'').get('bmAdventureUltimateCharge')==='full'){s.charged=true;for(let i=0;i<10;i++)U.awardPuzzle(scene,'__ultimateDemoCharge:'+i);}
  if(s.outro!==null){s.outro+=dt;if(s.outro>=ending)s.outro=null;}
  const wasArcane=U.arcaneActive(scene);if(U.tick(scene,dt)&&wasArcane){s.outro=0;}
  const edge=!!held&&!s.held;s.held=!!held;return edge&&activate(scene);
 }
 function suspend(scene){const s=state(scene);if(s)s.held=true;}
 function visual(scene){if(!allowed(scene))return null;const s=state(scene),u=U.snapshot(scene);if(U.arcaneActive(scene)){const age=u.definition.duration-u.remaining;if(age<opening)return {index:FX.frame(age,0,5,fps),alpha:.75};return {index:FX.frame(age-opening,6,10,fps,true),alpha:.42+.035*Math.sin((age-opening)*Math.PI*4)};}if(s?.outro!==null&&s?.outro!==undefined){const i=FX.frame(s.outro,11,13,fps);if(i!==null)return {index:i,alpha:.62*(1-s.outro/ending*.65)};}return null;}
 function draw(scene){const v=visual(scene);if(!v)return false;const p=scene.pc;return FX.draw(scene.ctx,scene.assets?.img?.('ultimateArcane'),v.index,{x:p.x-(scene.cameraX||0),y:p.y-(scene.cameraY||0)-8,size:96,alpha:v.alpha});}
 return Object.freeze({activate,step,suspend,visual,draw});
});
