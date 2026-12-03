/* Floating values using the original bitmap, palette cache and simulation time. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../model/AdventureViewport'):root.BMAdventureViewport);if(common)module.exports=api;else root.BMAdventureDamageNumbers=api;})(globalThis,function(V){
 'use strict';
 const palette=Object.freeze({physical:[255,255,255],magic:[130,186,255],eruption:[255,196,91],burn:[255,159,68],received:[255,86,86],critical:[255,211,78],heal:[104,229,128],mana:[189,149,255]});
 const sessions=new WeakMap(),cache=new WeakMap(),duration=.8,fatalDuration=1.1;
 const lifespan=item=>item.fatal?fatalDuration:duration;
 const diagnostic=typeof location!=='undefined'&&new URLSearchParams(location.search).get('bmAdventureDamageTrace')==='1';
 function trace(scene,type,details){if(!diagnostic)return;const s=state(scene);if(!s)return;const event={type,...details};s.events.push(event);if(s.events.length>300)s.events.shift();console.info('[AdventureDamage]',event);}
 function diagnostics(scene){return (state(scene)?.events||[]).map(e=>({...e}));}
 function tint(data,rgb){for(let i=0;i<data.length;i+=4){for(let k=0;k<3;k++)data[i+k]=Math.round(data[i+k]*rgb[k]/255);}return data;}
 function glyph(ch,w,h){let col,row;if(/^[0-9]$/.test(ch)){col=Number(ch);row=4;}else if(ch==='+'){col=11;row=5;}else return null;const x=Math.round(col*w/13),y=Math.round(row*h/6);return [x,y,Math.round((col+1)*w/13)-x,Math.round((row+1)*h/6)-y];}
 function atlases(image,makeCanvas){if(!image||image.complete===false)return null;const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;if(!w||!h)return null;if(cache.has(image))return cache.get(image);const maps={};try{for(const [kind,rgb] of Object.entries(palette)){const c=makeCanvas();c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);if(kind!=='physical'){const pixels=g.getImageData(0,0,w,h);tint(pixels.data,rgb);g.putImageData(pixels,0,0);}maps[kind]=c;}}catch(_){return null;}cache.set(image,maps);return maps;}
 function state(scene){const run=scene?._bmAdventure;if(!run)return null;if(!sessions.has(run))sessions.set(run,{items:[],events:[],serial:0,queued:false});return sessions.get(run);}
 // Every value has the same rise velocity, so disjoint world-space rectangles
 // remain disjoint throughout their common lifetime. Reserve a small gap for outlines.
 const recovery=kind=>kind==='heal'||kind==='mana';
 function bounds(item){const h=item.kind==='critical'||item.fatal?24:18,w=Math.round(h*28/36),width=item.text.length*w;return {x:item.x-width/2,y:item.y-24*item.age/duration-h,w:width,h,cellWidth:w};}
 function overlaps(a,b,gap=3){return a.x<b.x+b.w+gap&&a.x+a.w+gap>b.x&&a.y<b.y+b.h+gap&&a.y+a.h+gap>b.y;}
 function place(scene,s,item){const baseX=item.x,baseY=item.y,b=bounds(item),half=b.w/2;
  const left=Number.isFinite(scene.w)?(scene.cameraX||0)+half+2:-Infinity,right=Number.isFinite(scene.w)?(scene.cameraX||0)+scene.w-half-2:Infinity;
  const occupied=s.items.map(bounds),step=Math.max(16,Math.ceil(b.w/2)+4);
  // Prefer the target's vicinity; alternate left/right and use additional rows.
  for(const dy of [0,-22,22,-44,44,-66,66,-88,88])for(const dx of [0,-step,step,-2*step,2*step,-3*step,3*step]){
   item.x=Math.max(left,Math.min(right,baseX+dx));item.y=baseY+dy;
   if(!occupied.some(other=>overlaps(bounds(item),other)))return;
  }
  // Extreme saturation: preserve a visible damage value via paint priority below.
  item.x=Math.max(left,Math.min(right,baseX));item.y=baseY;
 }
 function emit(scene,target,amount,kind,options={}){const s=state(scene);if(!s||!palette[kind]||!Number.isFinite(amount)||amount<=0||!Number.isFinite(target?.x)||!Number.isFinite(target?.y))return false;
  const item={id:++s.serial,fatal:options.fatal===true,painted:false,x:target.x,y:target.y+(recovery(kind)?12:-20),kind,text:(recovery(kind)?'+':'')+Math.round(amount),age:0};
  place(scene,s,item);s.items.push(item);trace(scene,'emit',{id:item.id,kind,text:item.text,fatal:item.fatal,x:item.x,y:item.y});
  if(s.items.length>128){const i=s.items.findIndex(v=>recovery(v.kind));const removed=s.items.splice(i<0?0:i,1)[0];trace(scene,'evicted',{id:removed.id,painted:removed.painted});}return true;}
 function update(scene,dt){const s=state(scene);if(!s||scene.paused||!Number.isFinite(dt)||dt<=0)return;for(const item of s.items){if(item.fatal&&!item.painted)continue;item.age+=dt;}
  s.items=s.items.filter(x=>{if(x.age<lifespan(x))return true;trace(scene,'expire',{id:x.id,painted:x.painted});return false;});}
 // Queue during the scene render; present exactly once after the game owner
 // has finished all rendering for this animation frame. No separate DOM canvas.
 function beginFrame(scene){const s=state(scene);if(s)s.queued=false;}
 function schedule(scene){const s=state(scene);if(s)s.queued=true;}
 function finishFrame(scene){const s=state(scene);if(!s?.queued)return false;s.queued=false;if(scene.paused)return false;draw(scene);return true;}
 function sample(c,x,y,w,h){try{const data=c.getImageData(x,y,w,h)?.data;return data&&data.length===w*h*4?new Uint8ClampedArray(data):null;}catch(_){return null;}}
 function changedPixels(a,b){if(!a||!b||a.length!==b.length)return null;let changed=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changed++;}return changed;}
 function draw(scene){const s=state(scene);if(!s?.items.length)return;const c=scene.ctx,image=scene.assets.img('adventureDialogue'),maps=atlases(image,()=>document.createElement('canvas'));c.save();try{
  c.setTransform(1,0,0,1,0,0);V.clipPath(scene);const view=V.bounds(scene);c.imageSmoothingEnabled=false;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.shadowOffsetX=0;c.shadowOffsetY=0;if('filter' in c)c.filter='none';
  for(const item of [...s.items.filter(v=>recovery(v.kind)),...s.items.filter(v=>!recovery(v.kind))]){
   const b=bounds(item),h=b.h,w=b.cellWidth,width=b.w;
   const rawX=Math.round(b.x-(scene.cameraX||0)),rawY=Math.round(b.y-(scene.cameraY||0));
   const x=Number.isFinite(scene.w)?Math.max(1,Math.min(scene.w-width-1,rawX)):rawX;
   const y=Number.isFinite(view.h)?Math.max(view.y+1,Math.min(view.y+view.h-h-1,rawY)):rawY;
   c.globalAlpha=Math.max(0,Math.min(1,(lifespan(item)-item.age)/.3));
   // In trace mode measure the actual destination, not merely drawImage calls.
   // Read back only the first frame of each indicator; never every animation tick.
   const before=diagnostic&&!item.painted?sample(c,x,y,width,h):null;
   let bitmap=false;
   if(maps){try{const a=maps[item.kind];for(let i=0;i<item.text.length;i++){const g=glyph(item.text[i],a.width,a.height);if(!g)throw Error('Glifo ausente');c.drawImage(a,...g,x+i*w,y,w,h);}bitmap=true;}catch(e){trace(scene,'bitmap-error',{id:item.id,message:String(e.message||e)});}}
   if(!bitmap){c.font=`bold ${h}px monospace`;c.textAlign='center';c.textBaseline='top';c.strokeStyle='#000';c.lineWidth=3;c.fillStyle=`rgb(${palette[item.kind].join(',')})`;c.strokeText(item.text,x+width/2,y);c.fillText(item.text,x+width/2,y);}
   if(!item.painted){item.painted=true;trace(scene,'first-draw',{id:item.id,kind:item.kind,text:item.text,fatal:item.fatal,x,y,alpha:c.globalAlpha,renderer:bitmap?'bitmap':'fallback'});if(diagnostic){const changed=changedPixels(before,sample(c,x,y,width,h));trace(scene,'pixel-draw',{id:item.id,fatal:item.fatal,text:item.text,changedPixels:changed,area:width*h,verified:changed!==null&&changed>0});}}
  }
 }finally{c.restore();}}
 function snapshot(scene){return (state(scene)?.items||[]).map(x=>({...x}));}
 function clearForPhase(scene){const s=state(scene);if(!s)return false;s.items.length=0;s.queued=false;return true;}
 return Object.freeze({palette,tint,glyph,atlases,emit,update,draw,snapshot,bounds,duration,fatalDuration,trace,diagnostics,beginFrame,schedule,finishFrame,changedPixels,clearForPhase});
});
