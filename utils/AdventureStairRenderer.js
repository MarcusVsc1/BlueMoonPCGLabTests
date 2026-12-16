/* Presentation only. Stair direction is stable across revisits; no portal logic. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureStairRenderer=api;})(globalThis,function(){
 'use strict';
 const asset='adventureStairs', frames=Object.freeze({up:Object.freeze([96,0,48,48]),down:Object.freeze([96,48,48,48])});
 function direction(portal,from){return portal.kind!=='phase'&&portal.target<from?'up':'down';}
 // The source frames keep their original orientation unless explicitly mirrored.
 function mirrored(portal,from,side){const d=direction(portal,from);return d==='down'&&side==='east'||d==='up'&&side==='west';}
 // KeyColorEnum order. Dark outline, body and highlight of the lock only.
 const locks=Object.freeze([
 ['#74531b','#e4be37','#fff38c'],['#4a285d','#a56acb','#e2b7ff'],['#285332','#65b451','#b1e994'],
 ['#702a2b','#ca4b4a','#ff9a87'],['#28446e','#528bd4','#a2d6ff'],['#44464a','#93999f','#d7dde0'],
 ['#755020','#c58c35','#f7d381'],['#27212f','#514362','#9e8cb2'],['#286371','#60c9d0','#d0fcff'],
 ['#6d3828','#b7714c','#efb181'],['#783d5e','#d381ab','#ffc6df'],['#77735e','#e1e0c6','#fffff4']
 ].map(Object.freeze));
 function drawGrille(c,portal,from,x,y,z,side){const color=portal.keyDoor?.color;if(!Number.isInteger(color)||!locks[color])return false;
  const up=direction(portal,from)==='up',dx=Math.round(x-z/2),dy=Math.round(y-z/2),[dark,base,light]=locks[color];
  c.save();try{c.globalAlpha=1;c.imageSmoothingEnabled=false;c.translate(dx,dy);c.scale(z/32,z/32);if(mirrored(portal,from,side)){c.translate(32,0);c.scale(-1,1);}
   const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
   const shadow='#25272b',iron='#62686c',edge='#aeb3b2',deep='#41464a';
   // Up: an upright portcullis across the entrance, leaving the upper steps visible.
   // Down: a flat grid over the recessed staircase; openings retain source pixels.
   const top=up?13:3,bottom=up?29:28,left=up?3:3,right=up?29:29;
   for(const bx of [left,right-3]){rect(shadow,bx,top,3,bottom-top);rect(iron,bx+1,top+1,2,bottom-top-2);rect(edge,bx+1,top+1,1,bottom-top-2);}
   for(const bx of [8,13,18,23]){rect(shadow,bx,top+2,3,bottom-top-4);rect(iron,bx+1,top+2,2,bottom-top-4);rect(edge,bx+1,top+2,1,bottom-top-4);}
   for(const by of up?[top,bottom-3]:[top,14,bottom-3]){rect(shadow,left,by,right-left,3);rect(iron,left+1,by+1,right-left-2,2);rect(edge,left+1,by,right-left-2,1);}
   // Small rivets, frame feet and an unmistakable color-coded padlock.
   for(const bx of [left+1,right-2])for(const by of [top+1,bottom-2])rect('#d2d0c5',bx,by,1,1);
   if(up){for(const bx of [2,27]){rect(shadow,bx,28,3,2);rect(deep,bx,28,3,1);}}
   const lx=12,ly=up?21:18;rect(shadow,lx+1,ly-4,6,5);rect(edge,lx+2,ly-3,4,1);rect(iron,lx+2,ly-2,1,2);rect(iron,lx+5,ly-2,1,2);
   rect(dark,lx,ly,8,6);rect(base,lx+1,ly+1,6,4);rect(light,lx+1,ly+1,6,1);rect(shadow,lx+4,ly+3,1,2);
  }finally{c.restore();}return true;
 }
 function draw(scene,portal,from,x,y,side=null){const c=scene.ctx,img=scene.assets?.img?.(asset),z=scene.map?.SIZE||32;
  const w=img?.naturalWidth||img?.width,h=img?.naturalHeight||img?.height;
  if(img&&img.complete!==false&&w>=144&&h>=96&&typeof c.drawImage==='function'){
   c.save();try{c.imageSmoothingEnabled=false;c.globalAlpha=portal.open||portal.keyDoor?1:.55;const frame=frames[direction(portal,from)],dx=Math.round(x-z/2),dy=Math.round(y-z/2);if(mirrored(portal,from,side)){c.translate(dx+z,dy);c.scale(-1,1);c.drawImage(img,...frame,0,0,z,z);}else c.drawImage(img,...frame,dx,dy,z,z);}finally{c.restore();}drawGrille(c,portal,from,x,y,z,side);return true;
  }
  // Headless fixtures and an unavailable image retain the former marker.
  c.strokeStyle=portal.open?'#ffe39a':'#837b91';c.fillStyle=portal.open?'rgba(255,195,74,.22)':'rgba(35,30,50,.45)';c.lineWidth=2;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.stroke();drawGrille(c,portal,from,x,y,z,side);return false;
 }
 return Object.freeze({asset,frames,direction,mirrored,draw,drawGrille,locks});
});
