/* Presentation only. Stair direction is stable across revisits; no portal logic. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureStairRenderer=api;})(globalThis,function(){
 'use strict';
 const asset='adventureStairs', frames=Object.freeze({up:Object.freeze([96,0,48,48]),down:Object.freeze([96,48,48,48])});
 function direction(portal,from){return portal.kind!=='phase'&&portal.target<from?'up':'down';}
 function draw(scene,portal,from,x,y){const c=scene.ctx,img=scene.assets?.img?.(asset),z=scene.map?.SIZE||32;
  const w=img?.naturalWidth||img?.width,h=img?.naturalHeight||img?.height;
  if(img&&img.complete!==false&&w>=144&&h>=96&&typeof c.drawImage==='function'){
   c.save();try{c.imageSmoothingEnabled=false;c.globalAlpha=portal.open?1:.55;c.drawImage(img,...frames[direction(portal,from)],Math.round(x-z/2),Math.round(y-z/2),z,z);}finally{c.restore();}return true;
  }
  // Headless fixtures and an unavailable image retain the former marker.
  c.strokeStyle=portal.open?'#ffe39a':'#837b91';c.fillStyle=portal.open?'rgba(255,195,74,.22)':'rgba(35,30,50,.45)';c.lineWidth=2;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.stroke();return false;
 }
 return Object.freeze({asset,frames,direction,draw});
});
