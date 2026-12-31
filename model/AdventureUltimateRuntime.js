/* Orquestra os efeitos implementados; o catálogo/energia permanecem no modelo. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./AdventureUltimate'):root.BMAdventureUltimate,common?require('./AdventureEruption'):root.BMAdventureEruption);if(common)module.exports=api;else root.BMAdventureUltimateRuntime=api;})(globalThis,function(root,U,E){
 'use strict';
 const runs=new WeakMap(),convergence=()=>root.BMAdventureConvergence;
 const implemented=new Set(['arcane-convergence','eruption','temporal-rupture']);
 function state(scene){if(!U.active(scene))return null;let s=runs.get(scene._bmAdventure);if(!s){s={held:true,eruption:null,charged:false};runs.set(scene._bmAdventure,s);}return s;}
 function allowed(scene){return U.active(scene)&&scene.pc?.vidas>0&&!scene.paused;}
 function activate(scene){if(globalThis.BMAdventureRefugeRuntime?.active(scene))return false;if(!allowed(scene)||U.suspended(scene))return false;const u=U.snapshot(scene);if(!u?.ready||!implemented.has(u.acquired)||state(scene).eruption)return false;if(u.acquired==='eruption'&&(!scene.map||!Number.isFinite(scene.pc.x)||!Number.isFinite(scene.pc.y)))return false;const d=U.activate(scene);if(!d)return false;if(d.id==='eruption')state(scene).eruption=E.create(scene,d);if(d.id==='temporal-rupture')scene.assets?.play?.('ultimateTime');convergence()?.sync(scene);return true;}
 // Called once per active simulation step, before native player behaviour. A fresh press is required.
 function step(scene,dt,held=false){const s=state(scene);if(!s)return false;if(!allowed(scene)){s.held=true;return false;}if(!Number.isFinite(dt)||dt<0)return false;
  const u=U.snapshot(scene);if(u.demo&&u.acquired&&!s.charged&&new URLSearchParams(root.location?.search||'').get('bmAdventureUltimateCharge')==='full'){s.charged=true;for(let i=0;i<10;i++)U.awardPuzzle(scene,'__ultimateDemoCharge:'+i);}
  if(s.eruption){if(s.eruption.map!==scene.map||E.done(s.eruption))s.eruption=null;else E.advance(s.eruption,dt);}
  // An eruption already set off goes on while Lyra falls or listens; what lasts with her waits, and nothing new starts.
  if(U.suspended(scene)){s.held=true;return false;}
  U.tick(scene,dt);convergence()?.sync(scene,dt);
  const edge=!!held&&!s.held;s.held=!!held;return edge&&activate(scene);
 }
 function suspend(scene){const s=state(scene);if(s)s.held=true;}
 function resolveImpact(scene,onDeath){if(globalThis.BMAdventurePuzzleCombatIsolation?.inside(scene))return 0;const s=state(scene);if(!s||!allowed(scene))return 0;return E.impact(scene,s.eruption,onDeath);}
 // Chamador explícito de fim de fase/run. Não usar em portas ou troca de sala.
 function endPhase(scene,preserveCharge=false){const s=scene?._bmAdventure&&runs.get(scene._bmAdventure);if(s){s.held=true;s.eruption=null;}convergence()?.stop(scene);return U.clearForPhase(scene,preserveCharge);}
 function leaveMap(scene){const s=state(scene);if(s){s.held=true;s.eruption=null;}convergence()?.leaveMap();}
 // Lyra entered a puzzle with isolated combat: what lasts waits outside (see U.suspended); an eruption is lost, as in a change of map.
 function isolate(scene){leaveMap(scene);convergence()?.hush(scene);}
 // 20 quadros visuais, sem alterar os 30 ticks lógicos da Erupção.
 function eruptionFrame(age){const impact=E.config.impactFrame/E.config.fps,total=E.config.frames/E.config.fps;if(!Number.isFinite(age)||age<0||age>=total)return null;return age<impact?Math.min(8,Math.floor(age/impact*9)):Math.min(19,9+Math.floor((age-impact)/(total-impact)*11));}
 function eruptionVisual(scene){if(!allowed(scene))return null;const cast=state(scene)?.eruption;if(!cast||cast.map!==scene.map)return null;const index=eruptionFrame(cast.age);return index===null?null:{index,x:cast.x,y:cast.y,alpha:.86*Math.min(1,Math.max(0,(E.config.frames/E.config.fps-cast.age)/.22))};}
 // Original RPG Maker frames, packed without resampling: Fire2 0..5, Breath 6..20, Explosion1 21..32.
 const fireAnchors=[[96,151],[96,154],[96,151],[96,153],[96,158],[96,155]];
 function eruptionLayers(age){
  const impact=E.config.impactFrame/E.config.fps,total=E.config.frames/E.config.fps;
  if(!Number.isFinite(age)||age<0||age>=total)return [];
  const t=age-impact,layers=[],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const add=(frame,x,y,w,h,alpha,ax=96,ay=96)=>{if(alpha>0)layers.push({frame,x,y,w,h,alpha,ax,ay});};
  // Warm ground glow: small at first, then expands and fades at the fixed cast origin.
  if(t<0){const q=clamp(age/impact,0,1);add(21+Math.min(3,Math.floor(q*4)),0,0,44+100*q,32+72*q,.25+.23*q);}
  else {const q=clamp(t/.95,0,1);add(21+Math.min(11,4+Math.floor(q*8)),0,0,220+64*q,160+48*q,.55*(1-q));}
  // Broad, ground-oriented shockwave. Peak coincides with the existing damage tick.
  if(t>=0&&t<.65){const q=t/.65;add(6+Math.min(14,6+Math.floor(q*9)),0,0,180+112*Math.min(1,q*2),136+84*Math.min(1,q*2),.64*(1-q*.85));}
  // Independent tongues around the perimeter: symmetrical pairs, fixed ground anchors.
  const fire=(a,x,y,scale,opacity)=>{if(a<0||a>=.54)return;const i=Math.min(5,Math.floor(a/.09));const [ax,ay]=fireAnchors[i];add(i,x,y,192*scale,192*scale,opacity*Math.min(1,(.54-a)/.12),ax,ay);};
  const ring=[];for(let i=0;i<8;i++){const angle=i*Math.PI/4;ring.push({x:Math.cos(angle)*94,y:Math.sin(angle)*94,delay:(i%2)*.045});}ring.sort((a,b)=>a.y-b.y);
  // Painter order: rear flames, compact central eruption, foreground flames.
  for(const p of ring.filter(p=>p.y<-.001))fire(t+.055-p.delay,p.x,p.y,.36,.82);
  fire(t+.18,0,0,.68,.88);
  for(const p of ring.filter(p=>p.y>=-.001))fire(t+.055-p.delay,p.x,p.y,.36,.82);
  return layers;
 }
 function draw(scene){const e=eruptionVisual(scene);if(e){const img=scene.assets?.img?.('ultimateEruption'),ctx=scene.ctx;if(!ctx||!img||img.complete===false||(img.naturalWidth||img.width)!==960||(img.naturalHeight||img.height)!==1344)return false;const x=e.x-(scene.cameraX||0),y=e.y-(scene.cameraY||0);ctx.save();try{const base=Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1;for(const l of eruptionLayers(state(scene).eruption.age)){ctx.globalAlpha=base*l.alpha;ctx.drawImage(img,(l.frame%5)*192,Math.floor(l.frame/5)*192,192,192,x+l.x-l.w*l.ax/192,y+l.y-l.h*l.ay/192,l.w,l.h);}}finally{ctx.restore();}return true;}return false;}
 return Object.freeze({activate,step,suspend,eruptionVisual,resolveImpact,endPhase,leaveMap,isolate,draw,eruptionFrame,eruptionLayers});
});
