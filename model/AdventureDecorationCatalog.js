/* BM_DECORATION_V2 — declarative decoration data. The visual theme belongs to the PHASE, never to the geometric identity.
 * Coordinates are source pixels (48px grid); a map cell shows 48 source pixels in 32. Nothing below is a rule of the game:
 * a volume only declares its art, and stands on one solid cell, or on "cells" of them side by side.
 * Three vocabularies, each solved by the same HSWFC: compositions (regions), volumes (free-standing slots), walls (faces). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureDecorationCatalog=api;})(globalThis,function(){'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const L=(sheet,x,y,w,h,more)=>({sheet,rect:[x,y,w,h],...more});
const flame=(x,y,more)=>L('flame',x,y,48,48,{frames:3,...more});

const fortaleza={
 id:'fortaleza',label:'Fortaleza da Bruxa',title:'Fortaleza',
 // asset: key in AssetsManager; flame, dungeonB and scenery are already loaded by the game.
 sheets:{insideC:{asset:'decorationInsideC',src:'assets/Inside_C.png'},castleExterior:{asset:'decorationCastleExterior',src:'assets/castelo exterior.png'},dungeonC:{asset:'decorationDungeonC',src:'assets/dungeon c.png'},furniture:{asset:'decorationFurniture',src:'assets/Dungeon_C.png'},
  insideA5:{asset:'decorationInsideA5',src:'assets/Inside_A5.png'},flame:{asset:'flame',src:'assets/flame.png'},dungeonB:{asset:'adventureStairs',src:'assets/dungeon b.png'},scenery:{asset:'cenario',src:'assets/cenario.png'}},

 /* What a region is. needs: smallest hall; slots: free-standing roles; floor: flat surfaces it may receive.
  * weights: multipliers on the wall taxonomy; share: ornaments per wall cell at medium density;
  * flight: how much this space asks for a raised access. */
 compositions:{
  taxonomy:{root:{monumental:3,plain:1.6,study:.3},monumental:{ceremonial:3,quad:2.6,gallery:2,entrance:1.6,throne:4},study:{library:1},plain:{sober:3,corridor:1}},
  rules:[{deny:['ceremonial','ceremonial']},{deny:['quad','quad']},{deny:['gallery','gallery']}],
  limits:{ceremonial:1,quad:1,gallery:2,entrance:2,throne:1,library:1},
  phaseLimits:{throne:1},
  kinds:{
   ceremonial:{label:'Salão cerimonial',color:'#f0c75e',floor:{runner:1},flight:3,share:.5,weights:{light:1.2,heraldry:3,window:.7}},
   quad:{label:'Salão de quatro colunas',color:'#6fb7ff',floor:{rug:3,cross:2,relief:2,bare:1},flight:1.6,share:.45,weights:{light:1.4,heraldry:1.6,window:1}},
   gallery:{label:'Galeria',color:'#d98cf0',floor:{runner:3,bare:1},flight:2,share:.5,weights:{light:1,heraldry:1,window:2.4}},
   entrance:{label:'Entrada monumental',color:'#ff9d5c',floor:{threshold:3,bare:1},flight:3,share:.45,weights:{light:2,heraldry:1.8,window:.7}},
   // furniture: a composition that is nothing without its solid pieces. carpet: its own colours instead of carpetFor.
   throne:{label:'Salão do trono',color:'#ff5a6e',furniture:true,floor:{runner:1},carpet:{wine:4,royal:1},flight:2,share:.7,weights:{empty:.3,light:.3,heraldry:4,window:.4}},
   library:{label:'Biblioteca',color:'#c98a4b',furniture:true,floor:{rug:2,bare:1},carpet:{arabesque:3,royal:1.5,wine:1},flight:1,share:.4,weights:{light:1.8,heraldry:.5,window:1.6}},
   sober:{label:'Salão sóbrio',color:'#9aa4b5',floor:{bare:1},flight:1,share:.38,weights:{light:1.4,heraldry:.8,window:1.2}},
   corridor:{label:'Corredor',color:'#5f6b7a',floor:{bare:1},flight:.7,share:.3,weights:{light:2,heraldry:.25,window:.3}},
  }},

 /* Free-standing pieces. role "row" repeats along a colonnade; role "accent" marks its rhythm, its head or a passage. */
 volumes:{
  taxonomy:{root:{empty:0,row:1,accent:1,seat:1,shelf:1},seat:{},shelf:{},row:{column:1},column:{'column-round':1.2,'column-fluted':1},accent:{sculpture:3,light:1.2},
   sculpture:{guardian:2.4,angel:1.6,arcane:1},light:{},guardian:{},angel:{},arcane:{},'column-round':{},'column-fluted':{}},
  // One order of columns per colonnade, whatever stands between them.
  rules:[{deny:['column-round','column-fluted']},{deny:['sculpture','light']},{deny:['guardian','angel']},{deny:['guardian','arcane']},{deny:['angel','arcane']},
   // Neighbouring bookcases always alternate.
   {deny:['books-narrow','books-narrow']},{deny:['books-wide-end','books-wide']}],
  // cap: this column is drawn for a wall, with half of its round top (its first row is only the border of that cut). Standing
  // free it needs the whole ellipse: the other half is the same stone mirrored above the cut, "h" pixels high.
  elements:[
   {id:'pillar-round',parents:{'column-round':1},label:'Coluna redonda',layers:[L('insideC',576,337,48,117,{cap:{x:23,rx:21.3,h:16}})]},
   {id:'pillar-fluted',parents:{'column-fluted':1},label:'Pilastra canelada',layers:[L('insideC',624,336,48,118)]},
   {id:'knight',parents:{guardian:1},label:'Guerreiro de pedra',layers:[L('insideC',576,240,48,96)]},
   {id:'angel-left',parents:{angel:1},label:'Anjo (esquerda)',mirror:'angel-right',side:'left',layers:[L('insideC',432,240,48,96)]},
   {id:'angel-right',parents:{angel:1},label:'Anjo (direita)',mirror:'angel-left',side:'right',layers:[L('insideC',480,240,48,96)]},
   {id:'hooded',parents:{arcane:1},label:'Figura encapuzada',layers:[L('insideC',528,240,48,96)]},
   {id:'warden',parents:{arcane:.8},label:'Guardiã com orbe',layers:[L('insideC',480,480,48,96)]},
   {id:'candelabrum',parents:{light:1},label:'Pedestal com candelabro',layers:[L('insideC',624,240,48,48),flame(144,96,{dy:-15})]},
   // Wider than its two cells only by the shadow drawn with it.
   {id:'throne',parents:{seat:1},cells:2,shaded:true,label:'Trono vermelho',layers:[L('furniture',495,674,114,94)]},
   {id:'books-narrow',parents:{shelf:1},label:'Estante estreita',layers:[L('furniture',624,384,48,96)]},
   {id:'books-wide',parents:{shelf:1.4},cells:2,sockets:{next:['wide']},label:'Estante larga',layers:[L('furniture',672,384,96,96)]},
   // The second cell of the wide one: only a place in the line, never a piece.
   {id:'books-wide-end',parents:{shelf:1},label:'Estante larga (segunda célula)',part:true,initiative:0,sockets:{prev:['wide']},layers:[]},
  ]},

 /* Wall ornaments: one wall cell each, hung on faces at least "min" half cells high and "run" cells wide.
  * palette: one variant per region, [group, name, weight]. */
 walls:{
  taxonomy:{root:{empty:1,ornament:1.4},ornament:{light:3,heraldry:2.4,window:2},light:{},heraldry:{banner:3,crest:1.4,arms:.8},banner:{},crest:{},arms:{},window:{}},
  rules:[{deny:['ornament','ornament']}],
  spacing:[{node:'light',radius:2},{node:'banner',radius:1},{node:'window',radius:1},{node:'crest',radius:4},{node:'arms',radius:5}],
  elements:[
   {id:'torch-gold',parents:{light:1},palette:['light','gold',3],min:3,label:'Tocha',layers:[flame(0,0)]},
   {id:'torch-blue',parents:{light:1},palette:['light','blue',2],min:3,label:'Tocha arcana',layers:[flame(0,48)]},
   {id:'sconce',parents:{light:1},palette:['light','sconce',1],min:3,label:'Candelabro de parede',layers:[flame(0,144)]},
   // No banner exists in the sheets: this is the front of a blue altar cloth, cut along its own golden hem.
   {id:'banner-navy',parents:{banner:1},palette:['banner','navy',3],min:3,run:3,label:'Estandarte azul-escuro (pano de altar tingido)',layers:[L('insideC',432,371,48,53,{clip:'banner',dye:'navy'})]},
   {id:'banner-wine',parents:{banner:1},palette:['banner','wine',2],min:3,run:3,label:'Estandarte vinho (pano de altar tingido)',layers:[L('insideC',432,371,48,53,{clip:'banner',dye:'wine'})]},
   {id:'crest-blue',parents:{crest:1},min:3,label:'Escudo azul e dourado',layers:[L('insideC',480,48,48,48)]},
   {id:'swords',parents:{arms:1},palette:['arms','swords',1],min:3,run:3,label:'Espadas cruzadas',layers:[L('insideC',480,0,48,48)]},
   {id:'axes',parents:{arms:1},palette:['arms','axes',1],min:3,run:3,label:'Machados cruzados',layers:[L('insideC',528,0,48,48)]},
   {id:'window-gothic',parents:{window:1},min:3,run:3,label:'Janela gótica',layers:[L('castleExterior',151,397,34,58)]},
  ]},

 /* Flat surfaces. carpets are complete A2 autotiles; reliefs are 2x2 slabs used in mirrored pairs. */
 // The original red of this carpet reads as lava on the floor, so its cloth is dyed; the golden pattern stays.
 carpets:{royal:{sheet:'scenery',x:192,y:432,dye:'navy',label:'Tapete azul-escuro e dourado'},wine:{sheet:'scenery',x:192,y:432,dye:'wine',label:'Tapete vinho e dourado'},arabesque:{sheet:'scenery',x:288,y:432,label:'Tapete ardósia de arabescos'}},
 carpetFor:{runner:{royal:3,wine:3},rug:{royal:2,wine:1,arabesque:2},cross:{royal:3,wine:1},threshold:{royal:2,wine:3}},
 // Colour a cloth takes at medium brightness; golden pixels are never touched. Applied to a cached copy, not to the files.
 dyes:{navy:[34,52,104],wine:[104,22,34]},
 /* Scenery stairs: flat art two cells high in a passage between two wall faces, as tall as those faces. Never a portal, a
  * slope or a collider. Each strip is [left, middle, right, single] in 48px cells; the steps repeat downwards.
  * The two ornate strips are the originals of the carpets below, border for border, so they share their dye. */
 flights:{
  taxonomy:{root:{level:1.6,flight:1},flight:{stone:1,ornate:2.5},stone:{plain:1},ornate:{royal:3,wine:3,arabesque:1.4}},
  tiles:['level','plain','royal','wine','arabesque'],width:[2,7],
  // Shortest way round, in cells, for a level change to be believable; distance between two flights; carpet beyond the steps.
  detour:20,spacing:9,runner:[2,4],
  stone:{grey:{sheet:'insideA5',x:0,y:432,weight:3},pale:{sheet:'insideA5',x:192,y:384,weight:1}},
  carpets:{royal:{sheet:'insideA5',x:0,y:480},wine:{sheet:'insideA5',x:0,y:480},arabesque:{sheet:'insideA5',x:192,y:480}}},
 reliefs:[L('dungeonC',96,672,96,96),L('dungeonC',0,672,96,96)],
 /* What this theme gives to the preparation room of its phase (AdventurePreparation): one resource per role, and its gate.
  * gate: a sheet of leaves drawn in w x h frames; from: first row with art; stages: [column,row] from closed to open. The
  * columns are variants of the joint; the middle one closes on a dark joint, with mirrored leaves. The last stage is the dark passage. */
 antechamber:{roles:{column:'pillar-round',sentinel:'knight',torch:'torch-blue',window:'window-gothic'},carpet:'royal',stone:'grey',
  glow:{role:'torch',color:[92,170,255]},ambient:'#ccd6f4',
  gate:{asset:'adventureGateFortress',src:'assets/biggate1.png',w:144,h:144,from:8,stages:[[1,0],[1,1],[1,2],[1,3]],sound:'door'}},
};

/* Kept for other phases: art that does not fit the Fortaleza (vegetation, decay, olive panels, warm stone) or that needs a
 * footprint or a role nobody asked for yet. [id, label, sheet, x, y, w, h]. Nothing here is drawn. */
const reserve={sheets:{castleB:'assets/Castelo B.png',castleExterior:'assets/castelo exterior.png',insideC:'assets/Inside_C.png',insideA5:'assets/Inside_A5.png',dungeonB:'assets/dungeon b.png',scenery:'assets/cenario.png'},
 // half: the top is a half ellipse, right only against a wall; standing free it needs a cap, like pillar-round.
 half:['column-round','column-round-broken','column-ruin-ivy'],
 items:[
  ['column-round','Coluna redonda','castleB',0,48,48,118],
  ['column-square','Pilastra canelada','castleB',48,0,48,120],
  ['column-relief','Pilar com relevo','castleB',96,0,48,121],
  ['column-round-broken','Coluna rachada','castleB',0,192,48,118],
  ['column-square-broken','Pilastra rachada','castleB',48,144,48,118],
  ['column-relief-broken','Pilar rachado','castleB',96,144,48,121],
  ['column-round-ivy','Coluna com hera','castleB',0,365,48,143],
  ['column-square-ivy','Pilastra com hera','castleB',48,480,48,132],
  ['column-relief-ivy','Pilar com hera','castleB',96,480,48,134],
  ['column-ruin-ivy','Coluna em ruína','castleB',0,528,48,118],
  ['angel-left','Anjo (esquerda)','castleB',144,528,48,96],
  ['angel-right','Anjo (direita)','castleB',192,528,48,96],
  ['gargoyle','Gárgula','castleExterior',336,0,48,96],
  ['knight','Cavaleiro de pedra','castleExterior',336,96,48,96],
  ['obelisk','Obelisco','castleExterior',288,144,48,96],
  ['angel-ivy-left','Anjo com hera (esquerda)','castleB',144,432,48,96],
  ['angel-ivy-right','Anjo com hera (direita)','castleB',192,432,48,96],
  ['stele','Estela','castleB',624,336,48,96],
  ['tablet','Pedestal gravado','castleB',435,48,42,48],
  ['plinth','Base de estátua vazia','castleB',240,528,48,48],
  ['plinth-broken','Base quebrada','castleB',240,576,48,48],
  ['plinth-moss','Base quebrada com musgo','castleB',240,480,48,48],
  ['stele-ivy','Estela com hera','castleB',576,336,48,96],
  ['panel-plain','Painel liso','castleB',720,624,48,48],
  ['panel-plaque','Painel com relevo','castleB',624,624,96,48],
  ['panel-grille','Painel com grade','castleB',244,96,42,46],
  ['panel-window','Painel com janela','castleExterior',153,337,28,46],
  ['panel-crack','Painel rachado','castleB',576,528,48,48],
  ['panel-ivy','Painel com hera','castleB',624,720,96,48],
  ['bench-book','Livro sobre a mureta','insideC',192,384,48,48],
  ['bench-scrolls','Pergaminhos sobre a mureta','insideC',144,480,48,48],
  ['bench-library','Pilhas de livros sobre a mureta','castleB',0,672,96,74],
  ['lectern-book','Livro sobre pedestal','insideC',192,384,48,48],
  ['vases','Vasos','castleB',528,336,48,96],
  ['rubble-block','Bloco desmoronado','castleB',480,144,48,48],
  ['rubble-pile','Pedras soltas','castleB',480,240,48,48],
  ['rubble-block-moss','Bloco com plantas','castleB',480,192,48,48],
  ['rubble-pile-moss','Pedras com musgo','castleB',528,240,48,48],
  ['ivy-hanging','Hera pendente','castleExterior',0,72,48,96],
  ['vine','Trepadeira','dungeonB',384,144,48,48],
  ['pebbles','Pedriscos','dungeonB',48,288,48,48],
  ['crack-small','Rachadura','castleB',576,528,48,48],
  ['crack-long','Rachadura longa','castleB',576,432,48,94],
  ['sprouts','Brotos','dungeonB',192,288,48,48],
  ['papers','Folhas soltas','insideC',0,480,48,48],
  ['moss-small','Musgo 2×2','scenery',576,288,96,144],
  ['moss-wide','Musgo 3×2','scenery',576,288,96,144],
  ['moss-tall','Musgo 2×3','scenery',576,288,96,144],
  ['dragon','Dragão de pedra 2×2','insideC',528,480,96,96],
  ['armor-steel','Armadura de aço','insideC',384,192,48,48],
  ['armor-silver','Armadura de prata','insideC',432,192,48,48],
  ['armor-blue','Armadura azul','insideC',480,192,48,48],
  ['armor-gold','Armadura dourada','insideC',528,192,48,48],
  ['sword-rack','Suporte de espadas','insideC',672,240,48,96],
  ['spear-rack','Suporte de lanças','insideC',720,240,48,96],
  ['golden-idol','Estátua dourada','dungeonB',576,336,48,96],
  ['skull-column','Caveira sobre coluna','castleExterior',288,0,48,144],
  ['stairs-wood','Escada de madeira','insideA5',0,384,192,48],
  ['stairs-broken','Escada de pedra rachada','insideA5',192,432,192,48],
  // Raised slabs of one cell: alone or in a panel they read as pressure plates (compared in 15I.3B).
  ['slab-cross','Laje ardósia (cruz)','insideA5',192,672,48,48],
  ['slab-flower','Laje ardósia (flor)','insideA5',240,672,48,48],
  ['slab-sun','Laje dourada (sol)','insideA5',288,672,48,48],
  ['slab-whirl','Laje dourada (espiral)','insideA5',336,672,48,48],
  ['slab-gold','Laje dourada lisa','insideA5',336,720,48,48],
  ['slab-slate','Laje ardósia lisa','insideA5',240,720,48,48],
  ['checker','Piso xadrez','insideA5',288,192,48,48],
  ['arched-window','Janela em arco','castleExterior',624,552,48,72],
 ]};

/* Single place for density: weight of the plain compositions, share of ornaments on the walls, weight and quota of stairs. */
const density={low:{plain:3.2,walls:.55,flights:.45,flightMax:1},medium:{plain:1,walls:1,flights:1,flightMax:2},high:{plain:.3,walls:1.4,flights:2,flightMax:3}};
// The theme of a phase is a decision of the campaign (AdventureCampaign.themeOf); FIRST is the one of whoever does not say.
const themes=freeze({fortaleza}),FIRST='fortaleza';
/* camp: the column of its gate sheet under the lanterns of the antechamber. Themes that dress only the fixed rooms of their phase: the maps of the caverns have a painter of their own. Same shape, without what no room uses. The cuts are
 * already at the size of the map. approach, arena: other pieces for the same roles there; a role that is null is not placed. */
const cut=(x,y,w,h,more)=>L('caverns',x,y,w,h,{scale:1.5,...more}),none={taxonomy:{root:{empty:1}},rules:[],elements:[]};
const piece=(id,label,...layers)=>({id,parents:{piece:1},label,layers});
const rooms=freeze({cavernas:{id:'cavernas',label:'Cavernas',title:'Cavernas',sheets:{caverns:{asset:'adventureCaverns',src:'assets/adventure-caverns.png?bmCavernArt=2'}},
 compositions:{taxonomy:{root:{sober:1}},rules:[],kinds:{sober:{label:'Câmara'}}},flights:{taxonomy:{root:{level:1}},tiles:['level']},walls:none,
 volumes:{taxonomy:{root:{empty:0,piece:1},piece:{}},rules:[],elements:[
  piece('lamp-post','Poste com lanterna',cut(0,934,22,64)),
  piece('load','Caixa de minério',cut(24,934,32,32)),
  piece('spire','Pináculo de rocha',cut(58,934,32,64)),
  piece('crystal-azul','Cristal azul',cut(962,512,30,63)),
  piece('crystal-violeta','Cristal violeta',cut(30,768,30,63))]},
 antechamber:{roles:{column:'lamp-post',sentinel:'load',torch:null,window:null},approach:{column:'spire',sentinel:'crystal-azul'},camp:1,
  gate:{asset:'adventureGateCaverns',src:'assets/adventure-cavern-gate.png',w:96,h:96,from:0,scale:1,stages:[[0,0],[0,1],[0,2],[0,3]],sound:'door'}}}});
const own=(o,id)=>Object.hasOwn(o,id)?o[id]:null,room=id=>own(rooms,id)??own(themes,id);
return Object.freeze({themes,rooms,room,FIRST,reserve:freeze(reserve),density:freeze(density),get:id=>Object.hasOwn(themes,id)?themes[id]:null});});
