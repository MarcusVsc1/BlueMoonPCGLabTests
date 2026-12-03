'use strict';
// Estilo compartilhado de menus; não contém estado, navegação ou regras de jogo.
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./UIThemes'),require('./UIWindowRenderer'));else root.BMUIMenuRenderer=factory(root.BMUIThemes,root.BMUIWindowRenderer);})(globalThis,function(T,R){
 const palette=Object.freeze({row:'#312b30',rowBorder:'#77645d',selectedRow:'#65442e',selectedBorder:'#d6aa70',title:'#fff0d2',warning:'#ffd1bb',track:'#252027',bar:'#caa572'});
 function panel(c,assets,r,name){const t=T.resolve(name),img=assets?.img?.('hud');
  // Fundo e moldura são passes separados: mesmo em file://, fallback escuro fica atrás dos adornos.
  const base=R.draw(c,img,r,t,{frame:null});
  if(base.asset&&!base.background.tinted&&t.background!==null){c.save();try{c.globalCompositeOperation='source-over';c.globalAlpha*=t.backgroundOpacity;c.fillStyle=t.fallbackBackground;c.fillRect(r.x,r.y,r.w,r.h);}finally{c.restore();}}
  const frame=R.draw(c,img,r,t,{background:null});return {background:base.background,frame:frame.frame,content:frame.content,asset:frame.asset};
 }
 function row(c,r,selected){c.save();try{c.fillStyle=selected?palette.selectedRow:palette.row;c.fillRect(r.x,r.y,r.w,r.h);c.strokeStyle=selected?palette.selectedBorder:palette.rowBorder;c.lineWidth=1;c.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);}finally{c.restore();}}
 function colors(name){const t=T.resolve(name);return {text:t.textColor,muted:t.mutedTextColor,selected:t.selectedTextColor,title:palette.title,warning:palette.warning};}
 return Object.freeze({panel,row,colors,palette});
});
