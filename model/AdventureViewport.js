/* Screen-space viewport; world coordinates and simulation are unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureViewport=api;})(globalThis,function(){
 'use strict';
 const TOP=152,BOTTOM=104,SHIFT=34;
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
 function area(s){const w=s.w,h=s.h;const top=Math.min(TOP,Math.floor(h*.3)),bottom=Math.min(BOTTOM,Math.floor(h*.2));return {x:0,y:top,w,h:Math.max(1,h-top-bottom)};}
 function bounds(s){return active(s)&&s.map&&Number.isFinite(s.w)&&Number.isFinite(s.h)?area(s):{x:0,y:0,w:s.w,h:s.h};}
 function axis(length,view,position,offset){return Math.round((length<=view?(length-view)/2:Math.max(0,Math.min(length-view,position-view/2)))-offset);}
 function camera(s){const v=area(s),m=s.map;s.cameraX=axis(m.COLUMNS*m.SIZE,v.w,s.pc.x,v.x);s.cameraY=axis(m.LINES*m.SIZE,v.h,s.pc.y,v.y);return true;}
 function clipPath(s){if(!active(s)||!s.map)return false;const c=s.ctx,v=area(s);if(typeof c.rect!=='function'||typeof c.clip!=='function')return false;c.beginPath();c.rect(v.x,v.y,v.w,v.h);c.clip();return true;}
 function world(s,draw){if(!active(s)||!s.map)return draw();const c=s.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);clipPath(s);return draw();}finally{c.restore();}}
 function chrome(s){const c=s.ctx,v=area(s);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#17151c';c.fillRect(0,0,s.w,v.y);c.fillRect(0,v.y+v.h,s.w,s.h-v.y-v.h);c.fillStyle='#9e8969';c.fillRect(0,v.y-1,s.w,1);c.fillRect(0,v.y+v.h,s.w,1);}finally{c.restore();}}
 function bottomIconY(s,y,size){if(!active(s))return y;const v=area(s);return Math.max(v.y+v.h+size/2+2,Math.min(s.h-size/2-2,y));}
 function hudLayout(base,unlocked){const shift=unlocked?SHIFT:0;return {...base,margin:base.margin+shift,barX:base.barX+shift};}
 return Object.freeze({TOP,BOTTOM,SHIFT,active,area,bounds,axis,camera,clipPath,world,chrome,bottomIconY,hudLayout});
});
