/* Laboratory of Balthor (15L.2A) — B. VISUAL FINISH: which cut-outs of recursos/cenario.png dress the structure in each theme. No measures of the arena here. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMBalthorFinish=api;})(globalThis,function(){'use strict';
/* walls/pyramid: material (top + face); floor: tiles, the later ones rare; dim: shade over the wall tops; light: ambient tint over the floor. */
const themes=Object.freeze({
 fortaleza:{name:'Fortaleza',walls:'fort',floor:['native'],dim:.12,gate:'fort',slab:'fort',wallOrns:[['banner',4.6],['banner',9.4],['banner',17.6],['banner',22.4]],stubs:'garg',
  pyramid:{face:'fort',top:'slab',steps:'grey',corner:'garg',trim:'pale'}},
 cavernas:{name:'Cavernas',walls:'dark',floor:['stone','stone','stone2'],dim:.2,gate:'cave',slab:'dark',wallOrns:[['spire',4.3],['colrockx',7.4],['spire',9.5],['skull',17.5],['colrock',19.6],['spire',22.7]],stubs:'spire',
  pyramid:{face:'rock',top:'gravel',steps:'rock',corner:'spirelet',trim:null,scree:'rubble'}},
 ruinas:{name:'Ruínas',walls:'brown',floor:['cobble','cobble','cobble','cobblex'],dim:.16,gate:'nature',slab:'brown',wallOrns:[['colsand',4.5],['vine',6.7],['colsandx',9],['colsandx',18],['vine',20.3],['colsand',22.5]],stubs:'vine',
  pyramid:{face:'sand',top:'paverx',steps:'ivoryx',corner:'bush',trim:null,scree:'mossrock'}},
 santuario:{name:'Santuário',walls:'blue',floor:['slab','slab','slab','tile'],dim:.1,gate:'plain',slab:'blue',wallOrns:[['colround',4.5],['bannerb',6.7],['colround',9],['colround',18],['bannerb',20.3],['colround',22.5]],stubs:'angel',
  pyramid:{face:'marble',top:'white',steps:'ivory',corner:'orb',trim:null}}});
/* The same construction in every theme (option A of the pyramid). */
const masonry=Object.freeze({face:'brick',top:'paver',steps:'grey',corner:null,trim:'pale'});
const pyramid=(theme,material)=>material==='A'?masonry:themes[theme].pyramid;
const towers=Object.freeze({A:{name:'A — cristal em pedestal de pedra',base:'block'},B:{name:'B — cristal alado em coluna',base:'col'},C:{name:'C — núcleo flutuante em base sólida',base:'drum'}});
const palettes=Object.freeze({amarela:{name:'Amarelo e branco',deep:'#5a3300',mid:'#ffcd1e',core:'#fffce1',crystal:'yellow'},azul:{name:'Azul elétrico e branco',deep:'#061e63',mid:'#3c8cff',core:'#eef7ff',crystal:'blue'},verde:{name:'Verde elétrico e amarelo',deep:'#0d4a12',mid:'#8cf032',core:'#fdffbe',crystal:'green'}});
return Object.freeze({themes,masonry,pyramid,towers,palettes});});
