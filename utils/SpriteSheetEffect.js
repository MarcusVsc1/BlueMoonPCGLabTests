/* Renderizador de animações por tempo, sem relógio de parede ou estado global de Canvas. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMSpriteSheetEffect=api;})(globalThis,function(){
 'use strict';
 function frame(elapsed,first,last,fps,loop=false){if(!Number.isFinite(elapsed)||elapsed<0||!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<first||!(fps>0))return null;const i=Math.floor(elapsed*fps+1e-9),n=last-first+1;return loop?first+i%n:i<n?first+i:null;}
 function draw(c,img,index,{cell=192,columns=5,x,y,size,alpha=1}={}){if(!img||img.complete===false||!Number.isInteger(index)||index<0||!Number.isFinite(x)||!Number.isFinite(y)||!(size>0)||!(alpha>0))return false;const sx=index%columns*cell,sy=Math.floor(index/columns)*cell;if(sx+cell>(img.naturalWidth||img.width||0)||sy+cell>(img.naturalHeight||img.height||0))return false;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=Math.min(1,alpha);c.shadowBlur=0;c.imageSmoothingEnabled=true;c.drawImage(img,sx,sy,cell,cell,x-size/2,y-size/2,size,size);}finally{c.restore();}return true;}
 return Object.freeze({frame,draw});
});
