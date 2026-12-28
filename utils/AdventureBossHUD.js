/* BM_BOSS_V1 — name and life of the boss, in the space of the map panel, which has nothing to show in the arena. Screen space:
 * the shake of the world never moves it. No numbers, stages or cooldowns. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossHUD=api;})(globalThis,function(root){'use strict';
const BOX=Object.freeze({x:396,y:78,w:324,h:20});
/* view: {name, ratio, trail (recent damage), flash 0..1, alpha} */
function draw(scene,{name,ratio,trail,flash,alpha}){const c=scene.ctx,skin=root.BMUIHUDRenderer;if(!c||!(alpha>0))return false;const {x,y,w,h}=BOX,fill=Math.max(0,Math.min(1,ratio))*(w-6),late=Math.max(0,Math.min(1,trail))*(w-6);
 c.save();try{c.setTransform(1,0,0,1,0,0);c.scale(scene.w/860,scene.h/640);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
  c.font='700 17px "Cinzel", Georgia, serif';c.textAlign='center';c.textBaseline='alphabetic';c.lineWidth=3;c.strokeStyle='#120e18';c.strokeText(name,x+w/2,y-9,w);c.fillStyle='#E8C477';c.fillText(name,x+w/2,y-9,w);
  c.fillStyle='#1b1420';c.fillRect(x,y,w,h);if(late>fill){c.fillStyle='#f3dcae';c.fillRect(x+3+fill,y+3,late-fill,h-6);}
  if(fill>0){const g=c.createLinearGradient(0,y+3,0,y+h-3);g.addColorStop(0,'#d8504a');g.addColorStop(.5,'#a5262c');g.addColorStop(1,'#6d1420');c.fillStyle=g;c.fillRect(x+3,y+3,fill,h-6);if(flash>0){c.fillStyle=`rgba(255,240,220,${(.55*flash).toFixed(3)})`;c.fillRect(x+3,y+3,fill,h-6);}}
  if(!skin?.frame(c,scene.assets,BOX,'ultimate',{borderSize:6})){c.strokeStyle='#9e8969';c.lineWidth=2;c.strokeRect(x+1,y+1,w-2,h-2);}
 }finally{c.restore();}return true;}
return Object.freeze({BOX,draw});});
