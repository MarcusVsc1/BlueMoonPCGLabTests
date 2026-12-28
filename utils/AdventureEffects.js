/* BM_EFFECTS_V1 — sheet effects of a scene: chosen frames of a sheet, with speed, scale, rotation, mirror, opacity, blend, anchor and
 * depth. Damage never depends on it. Also the feel of an impact: a short stop of the simulation and a shake of the world camera. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureEffects=api;})(globalThis,function(){'use strict';
const usable=i=>!!i&&i.complete!==false&&(i.naturalWidth||i.width)>0;
const LIMIT=80; // more than any boss needs; the oldest go first
const frameOf=(clip,t,loop)=>{const i=Math.floor(t*(clip.fps||12)+1e-9),n=clip.frames.length;return loop?clip.frames[i%n]:i<n?clip.frames[i]:null;};
/* One frame of a clip with its anchor at (x,y), canvas px. */
function paint(c,img,clip,index,{x,y,w=clip.w,h=clip.h,angle=0,flip=false,alpha=1}={}){
 if(!usable(img)||!Number.isInteger(index)||!(w>0)||!(h>0)||!(alpha>0))return false;const cell=clip.cell||192,cols=clip.columns||5;
 c.save();try{c.globalAlpha*=Math.min(1,alpha*(clip.alpha??1));c.globalCompositeOperation=clip.blend||'source-over';c.imageSmoothingEnabled=true;c.translate(x,y);if(angle)c.rotate(angle);if(flip)c.scale(-1,1);
  c.drawImage(img,index%cols*cell,Math.floor(index/cols)*cell,cell,cell,-w*(clip.ax??.5),-h*(clip.ay??.5),w,h);}finally{c.restore();}return true;}
/* image(sheet) gives the loaded sheet. follow: something with x,y, kept as the anchor while the effect lives. */
function create(image){let list=[];
 return Object.freeze({
  add(clip,o={}){if(!clip)return null;const e={clip,t:-(o.delay||0),x:o.x||0,y:o.y||0,follow:o.follow||null,dx:o.dx||0,dy:o.dy||0,w:o.w,h:o.h,angle:o.angle||0,flip:!!o.flip,alpha:o.alpha??1,loop:!!o.loop,life:o.life??(o.loop?Infinity:clip.frames.length/(clip.fps||12)),fade:o.fade||0,layer:o.layer||clip.layer||'world',tag:o.tag||null};list.push(e);if(list.length>LIMIT)list.shift();return e;},
  step(dt){for(const e of list)e.t+=dt;list=list.filter(e=>e.t<e.life);},
  stop(tag){list=list.filter(e=>e.tag!==tag);},clear(){list=[];},get size(){return list.length;},
  // front: only what stands before (true) or behind (false) the line, for the layer sorted by depth.
  draw(c,camX,camY,layer,{line=null,front=false}={}){for(const e of list){if(e.t<0||e.layer!==layer)continue;const x=(e.follow?.x??e.x)+(e.follow?e.dx:0),y=(e.follow?.y??e.y)+(e.follow?e.dy:0);if(line!==null&&(y>line)!==front)continue;
    const left=e.life-e.t;paint(c,image(e.clip.sheet),e.clip,frameOf(e.clip,e.t,e.loop),{x:x-camX,y:y-camY,w:e.w,h:e.h,angle:e.angle,flip:e.flip,alpha:e.alpha*(e.fade&&left<e.fade?left/e.fade:1)});}}});}
/* ---- impact ---- one per scene; the HUD is drawn outside the shaken camera. */
const feel=new WeakMap();
function impact(s,{hitstop=0,shake=0,amplitude=0}={}){feel.set(s,{stop:hitstop,shake,length:shake,amplitude,n:0});}
/* true while the simulation must hold still. The shake runs on the same clock, so it is seen during the stop too. */
function hold(s,dt){const f=feel.get(s);if(!f)return false;f.n++;const held=f.stop>1e-9;f.stop-=dt;f.shake-=dt;if(f.stop<=1e-9&&f.shake<=1e-9)feel.delete(s);return held;}
function offset(s){const f=feel.get(s);if(!f||!(f.shake>0))return {x:0,y:0};const a=f.amplitude*Math.min(1,f.shake/f.length+.35);return {x:Math.round(a*(f.n%2?1:-1)),y:Math.round(a*Math.cos(f.n*2.3)*.7)};}
const calm=s=>feel.delete(s);
return Object.freeze({create,paint,frameOf,impact,hold,offset,calm});});
