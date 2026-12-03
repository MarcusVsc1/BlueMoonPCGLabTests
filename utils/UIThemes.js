'use strict';
// Catálogo global de UI. Coordenadas em células de 96x96 de assets/hud.png.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMUIThemes=api;})(globalThis,function(){
 const CELL=96, WIDTH=576, HEIGHT=768;
 const frameRows=[['metal-brown','metal-silver','metal-gold'],['line-red','line-blue','line-green'],['corners-gray','corners-red','corners-blue'],['round-red','round-green','round-white'],['rainbow-gold','rainbow-green','rainbow-pink'],['shadow-brown','shadow-green','shadow-teal'],['vine-brown','vine-green','vine-silver'],['ornate-gold','ornate-red','ornate-silver']];
 const backgroundRows=[['stripe-red','stripe-gray','stripe-blue'],['square-blue','square-yellow','square-orange'],['bevel-gray','bevel-blue','bevel-red'],['pattern-pink','pattern-green','pattern-purple'],['flat-red','flat-green','flat-purple'],['inset-brown','inset-green','inset-rose'],['flat-ochre','flat-leaf','flat-gray'],['detail-ochre','detail-leaf','detail-gray']];
 function catalog(rows,offset){return Object.freeze(Object.fromEntries(rows.flatMap((row,y)=>row.map((id,x)=>[id,Object.freeze({id,x:(x+offset)*CELL,y:y*CELL,w:CELL,h:CELL,slice:id.startsWith('ornate-')?40:id.startsWith('vine-')?44:32})]))));}
 const frames=catalog(frameRows,0),backgrounds=catalog(backgroundRows,3);
 const base=Object.freeze({frame:'ornate-red',background:'detail-gray',borderSize:16,backgroundBorderSize:16,padding:22,backgroundOpacity:1,backgroundTint:Object.freeze([255,255,255]),frameOpacity:1,frameTint:Object.freeze([255,255,255]),fallbackBackground:'#33333b',fallbackBorder:'#b66e51',textColor:'#fff6e6',mutedTextColor:'#e0d9cb',selectedTextColor:'#fff1b6',selectedFill:'rgba(255,220,150,0.15)',font:'16px Arial',titleFont:'26px Medieval, Georgia, serif'});
 function theme(o){return Object.freeze({...base,...o,backgroundTint:Object.freeze([...(o.backgroundTint||base.backgroundTint)]),frameTint:Object.freeze([...(o.frameTint||base.frameTint)])});}
 const dark=[115,115,128], deep=[91,91,105];
 const themes=Object.freeze({
  dialogue:theme({textColor:'#211e23',mutedTextColor:'#39333b',selectedTextColor:'#49291e'}),pause:theme({backgroundTint:dark}),settings:theme({backgroundTint:dark}),controls:theme({backgroundTint:dark}),
  character:theme({frame:'vine-brown',background:'detail-ochre',backgroundTint:[102,103,114]}),equipment:theme({frame:'vine-brown',background:'detail-ochre',backgroundTint:[102,103,114]}),
  skillChoice:theme({frame:'ornate-silver',backgroundTint:deep,fallbackBorder:'#afb8ca'}),shop:theme({frame:'ornate-gold',background:'detail-ochre',backgroundTint:[140,128,113],fallbackBorder:'#c5ac63'}),
  reward:theme({frame:'ornate-gold',background:'bevel-blue',backgroundTint:[120,130,155],fallbackBorder:'#c5ac63'}),confirmation:theme({frame:'metal-silver',backgroundTint:dark,fallbackBorder:'#afb8ca'}),
  defeat:theme({backgroundTint:[85,65,65]}),victory:theme({frame:'ornate-gold',background:'detail-ochre',backgroundTint:[127,112,90],fallbackBorder:'#c5ac63'}),
  title:theme({frame:'ornate-silver',backgroundTint:deep}),modeSelection:theme({backgroundTint:dark}),
  portrait:theme({frame:'vine-brown',background:null,borderSize:10,padding:0}),consumable:theme({frame:'metal-silver',background:null,borderSize:7,padding:0}),
  statusPositive:theme({frame:'round-green',background:null,borderSize:5,padding:0}),statusNegative:theme({frame:'round-red',background:null,borderSize:5,padding:0}),statusNeutral:theme({frame:'round-white',background:null,borderSize:5,padding:0}),ultimate:theme({frame:'ornate-gold',background:null,borderSize:10,padding:0}),ultimateIcon:theme({frame:'metal-gold',background:null,borderSize:13,padding:0})
 });
 function resolve(name='dialogue',overrides={}){const t=typeof name==='string'?themes[name]:name;if(!t)throw new RangeError('Tema de UI desconhecido: '+name);return theme({...t,...overrides});}
 return Object.freeze({CELL,WIDTH,HEIGHT,frames,backgrounds,themes,resolve});
});
