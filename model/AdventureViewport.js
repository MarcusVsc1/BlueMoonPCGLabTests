/* Screen-space viewport; world coordinates and simulation are unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureViewport=api;})(globalThis,function(){
 'use strict';
 const TOP=152,BOTTOM=0,SHIFT=34;
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
 // The Astral Refuge has no band: its background fills the canvas and its camera never moves.
 const whole=s=>globalThis.BMAdventureRefugeRuntime?.active(s)===true;
 function area(s){const w=s.w,h=s.h;if(whole(s))return {x:0,y:0,w,h};const top=Math.min(TOP,Math.floor(h*.3));return {x:0,y:top,w,h:Math.max(1,h-top)};}
 function bounds(s){return active(s)&&s.map&&Number.isFinite(s.w)&&Number.isFinite(s.h)?area(s):{x:0,y:0,w:s.w,h:s.h};}
 function axis(length,view,position,offset){return Math.round((length<=view?(length-view)/2:Math.max(0,Math.min(length-view,position-view/2)))-offset);}
 // The northern outer wall rises above the logical map: the camera may go that far (BM_ARCHITECTURE_V1).
 function camera(s){if(whole(s)){s.cameraX=globalThis.BMAdventureRefuge.CAMERA;s.cameraY=0;return true;}const v=area(s),m=s.map,north=globalThis.BMAdventureArchitectureRuntime?.margin(s)??0;s.cameraX=axis(m.COLUMNS*m.SIZE,v.w,s.pc.x,v.x);s.cameraY=axis(m.LINES*m.SIZE+north,v.h,s.pc.y+north,v.y)-north;return true;}
 function clipPath(s){if(!active(s)||!s.map)return false;const c=s.ctx,v=area(s);if(typeof c.rect!=='function'||typeof c.clip!=='function')return false;c.beginPath();c.rect(v.x,v.y,v.w,v.h);c.clip();return true;}
 function world(s,draw){if(!active(s)||!s.map)return draw();const c=s.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);clipPath(s);return draw();}finally{c.restore();}}
 function chrome(s){const c=s.ctx,v=area(s);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#17151c';c.fillRect(0,0,s.w,v.y);c.fillStyle='#9e8969';c.fillRect(0,v.y-1,s.w,1);}finally{c.restore();}}
 // Screen-space resource panel: same vertical extent as the graph.
 function resourcePanel(s){const top=area(s).y;return {x:s.w-136,y:8,w:128,h:Math.max(0,top-16)};}
 function consumableLayout(s){
  const top=area(s).y, box=resourcePanel(s),scale=Math.max(0,Math.min(56/64,(top-82)/64)),cx=box.x+box.w/2,cy=top-28-32*scale;
  return {cx,cy,scale,x:cx-32*scale,y:cy-32*scale,w:64*scale,h:64*scale,clip:{x:box.x+1,y:52,w:box.w-2,h:Math.max(0,top-76)}};
 }
 function consumableIcon(l,p){return {x:l.cx+(p.x-56)*l.scale,y:l.cy+(p.y+66)*.1*l.scale,size:p.size*l.scale};}
 // Compatibility for callers outside the Adventure roulette: no bottom band.
 function bottomIconY(s,y,size){return y;}
 function hudLayout(base,unlocked){const shift=unlocked?SHIFT:0;return {...base,margin:base.margin+shift,barX:base.barX+shift};}
 return Object.freeze({TOP,BOTTOM,SHIFT,active,area,bounds,axis,camera,clipPath,world,chrome,bottomIconY,resourcePanel,consumableLayout,consumableIcon,hudLayout});
});
