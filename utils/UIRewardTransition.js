/* Transições de recompensa reutilizáveis. Tempo de interface em segundos. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMUIRewardTransition=api;})(globalThis,function(){
 'use strict';
 const config=Object.freeze({settle:.6,glow:.4,darken:.25,appear:.25,guard:.2,close:.3,manualDarken:.125,manualAppear:.125});
 const clamp=v=>Math.max(0,Math.min(1,v));const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 const step=dt=>Number.isFinite(dt)&&dt>0?Math.min(.1,dt):0;
 const total=config.settle+config.glow,epsilon=1e-8;
 function prelude(){return {elapsed:0,played:false};}
 function advancePrelude(p,dt){p.elapsed=Math.min(total,p.elapsed+step(dt));const cue=!p.played&&p.elapsed+epsilon>=config.settle;if(cue)p.played=true;return {cue,ready:p.elapsed+epsilon>=total};}
 function glowAmount(p){if(!p||p.elapsed<config.settle)return 0;return Math.sin(Math.PI*clamp((p.elapsed-config.settle)/config.glow));}
 function entry(automatic=true){return {automatic,elapsed:0,armed:false,closing:false,blackFrame:false};}
 function timing(t){const darken=t.automatic?config.darken:config.manualDarken,appear=t.automatic?config.appear:config.manualAppear;return {darken,appear,visible:darken+appear,ready:darken+appear+config.guard};}
 // O quadro preto é explicitamente apresentado ao cruzar o ponto de troca,
 // inclusive em FPS nos quais o relógio não cai exatamente nesse instante.
 function advance(t,dt,{held=false,focused=true}={}){
  if(!focused){t.armed=false;return;}
  const d=step(dt);if(d<=0)return;
  const before=t.elapsed,mid=t.closing?config.close/2:timing(t).darken,end=t.closing?config.close:timing(t).ready;
  t.elapsed=Math.min(end,before+d);t.blackFrame=before+epsilon<mid&&t.elapsed+epsilon>=mid;
  if(!t.closing&&t.elapsed+epsilon>=end&&!held)t.armed=true;
 }
 function canInput(t){return !!t&&!t.closing&&t.armed&&t.elapsed+epsilon>=timing(t).ready;}
 function close(t){t.closing=true;t.armed=false;t.elapsed=0;t.blackFrame=false;}
 function finished(t){return t.closing&&t.elapsed+epsilon>=config.close;}
 function view(t){
  if(t.closing){const mid=config.close/2;return {closing:true,progress:ease(t.elapsed/config.close),phase:t.blackFrame?'black':t.elapsed<mid?'from':'world',black:t.blackFrame?1:t.elapsed<mid?ease(t.elapsed/mid):1-ease((t.elapsed-mid)/mid)};}
  const time=timing(t),before=t.elapsed+epsilon<time.darken;
  return {closing:false,phase:t.blackFrame?'black':before?'from':'menu',dim:ease(t.elapsed/time.darken),menu:t.blackFrame?0:ease((t.elapsed-time.darken)/time.appear),music:t.automatic?ease(t.elapsed/time.darken):1};
 }
 // Todas as bases são opacas, mesmo quando a captura contém pixels alpha=0.
 // Nunca desenha um quadro do mundo sobre um menu já desenhado.
 function screen(scene,fn){const c=scene.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;if('filter'in c)c.filter='none';return fn(c);}finally{c.restore();}}
 function black(c,w,h,alpha=1){c.globalAlpha=clamp(alpha);c.fillStyle='#000';c.fillRect(0,0,w,h);c.globalAlpha=1;}
 function base(c,w,h,frame){black(c,w,h);if(frame)c.drawImage(frame,0,0,w,h);}
 // drawMenu é chamado somente depois do preto completo. O retorno mantém
 // o contrato booleano de drawPause, inclusive quando ainda não há menu visível.
 function drawEntry(scene,t,from,drawMenu){const v=view(t),w=scene.w,h=scene.h;return screen(scene,c=>{
  if(v.phase==='black'){black(c,w,h);return true;}
  if(v.phase==='from'){base(c,w,h,from);black(c,w,h,v.dim);return true;}
  black(c,w,h);if(drawMenu()===false)return false;black(c,w,h,1-v.menu);return true;
 });}
 function drawClosing(scene,t,from,world){const v=view(t),w=scene.w,h=scene.h;return screen(scene,c=>{
  if(v.phase==='black'){black(c,w,h);return true;}
  base(c,w,h,v.phase==='from'?from:world);black(c,w,h,v.black);return true;
 });}
 function glow(scene,p){const a=glowAmount(p);if(a<=0||!scene.pc)return;const x=scene.pc.x-(scene.cameraX||0),y=scene.pc.y-(scene.cameraY||0);if(!Number.isFinite(x)||!Number.isFinite(y))return;const c=scene.ctx,r=18+18*clamp((p.elapsed-config.settle)/config.glow);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=.65*a;c.shadowColor='#f3d58a';c.shadowBlur=12;c.strokeStyle='#f3d58a';c.lineWidth=2;c.beginPath();c.ellipse(x,y+6,r,r*.55,0,0,Math.PI*2);c.stroke();}finally{c.restore();}}
 return Object.freeze({config,prelude,advancePrelude,glowAmount,entry,advance,canInput,close,finished,view,drawEntry,drawClosing,glow});
});
