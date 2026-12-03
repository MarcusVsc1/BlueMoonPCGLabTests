'use strict';
// Camada visual global. Não controla inventário, atributos ou temporizadores.
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./UIThemes'):root.BMUIThemes,common?require('./UIWindowRenderer'):root.BMUIWindowRenderer);if(common)module.exports=api;else root.BMUIHUDRenderer=api;})(globalThis,function(T,R){
 function asset(assets){return assets?.img?.('hud');}
 function available(assets){return R.ready(asset(assets));}
 function frame(c,assets,r,theme,overrides={}){if(!available(assets))return false;R.drawFromAssets(c,assets,r,theme,{background:null,...overrides});return true;}
 // A escala nominal de 7/32 omite a faixa clara esquerda de metal-silver
 // com nearest-neighbor. 13/32 preserva as quatro bordas; slots pequenos
 // continuam usando a escala explícita de 3/32, que também preserva as faixas.
 function slot(c,assets,r,theme='consumable',opts={}){const {x,y,w,h}=r;const {bg='#201d29',edge='#9e8969',alpha=1,borderSize=theme==='consumable'?(Math.min(w,h)>=48?13:3):7}=opts;c.save();try{c.globalAlpha=alpha;c.fillStyle=bg;c.fillRect(x,y,w,h);if(!frame(c,assets,r,theme,{borderSize})){c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}finally{c.restore();}}
 // O recorte da textura é proporcional ao preenchimento: não comprime a textura
 // inteira a cada mudança de HP/MP. A barra vertical cresce de baixo para cima.
 function texture(c,assets,id,r,amount,vertical=false){const img=asset(assets),tile=T.backgrounds[id];if(!R.ready(img)||!tile||!Number.isFinite(amount)||amount<=0||r.w<=0||r.h<=0)return false;const length=vertical?r.h:r.w,filled=Math.min(length,amount),ratio=filled/length;const sw=vertical?tile.w:tile.w*ratio,sh=vertical?tile.h*ratio:tile.h;const sy=tile.y+(vertical?tile.h-sh:0),dy=r.y+(vertical?r.h-filled:0);c.save();try{c.imageSmoothingEnabled=false;c.drawImage(img,tile.x,sy,sw,sh,r.x,dy,vertical?r.w:filled,vertical?filled:r.h);}finally{c.restore();}return true;}
 return Object.freeze({available,frame,slot,texture});
});
