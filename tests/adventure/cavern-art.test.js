'use strict';
// 15M.3: o visual das Cavernas em produção — folha, cena de cada mapa, repintura parcial, salas fixas e som.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..'),at=p=>require(path.join(root,p));
const Atlas=at('utils/AdventureCavernAtlas'),Scenery=at('utils/AdventureCavernScenery'),Shop=at('utils/AdventureCavernWorkshop'),Painter=at('utils/AdventureCavernPainter'),Rooms=at('utils/AdventureCavernRooms'),Ambience=at('utils/AdventureCavernAmbience'),Catalog=at('model/AdventureDecorationCatalog'),Boss=at('model/AdventureBossRooms');
(async()=>{
 const bytes=fs.readFileSync(path.join(root,Atlas.SRC)),W=bytes.readUInt32BE(16),H=bytes.readUInt32BE(20),art=await Atlas.art(bytes),inside=([x,y,w,h])=>x>=0&&y>=0&&x+w<=W&&y+h<=H;
 for(const [n,c] of Object.entries(Atlas.CUTS))assert(inside(c),n);const cave=Catalog.room('cavernas');for(const e of cave.volumes.elements)for(const l of e.layers)assert(inside(l.rect),e.id);
 assert.equal(Catalog.get('cavernas'),null,'os mapas não recebem decoração da Fortaleza');assert.equal(Catalog.room('fortaleza'),Catalog.get('fortaleza'));
 const answer=Shop.create(art),paint=q=>answer(q);

 /* ---- um plano real da F2 ---- */
 const c=at('tests/core/game-loader').createLoader(root,{preparation:'current'})(5,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventurePhase=2&bmAdventureDestination=cavernas');
 const maps=JSON.parse(vm.runInContext(`(()=>{const s=cena1,M=BMAdventureMode,P=BMAdventurePhases,out=[];M.start(s);BMTestEnterDungeon(s);const p=P.published(s);for(const id of p.mapIds){const q=BMAdventureCavernScenery.of(p,id);out.push({id,map:{...q.map},ground:q.ground,regions:q.regions,walls:q.walls,holes:q.holes,options:{...q.options,keep:[...q.options.keep]}});}return JSON.stringify(out);})()`,c,{timeout:60000})).map(q=>({...q,options:{...q.options,keep:new Set(q.options.keep)}}));
 assert(maps.length>=5&&maps.length<=9);assert(maps.some(q=>q.walls.length),'um Sokoban nesta seed');
 for(const q of maps){for(const b of q.options.boards)for(const k of b.cells)assert(Atlas.CUTS[k.tile],k.tile);}
 // Resolver o Sokoban: o pedaço previsto, colado na imagem, dá a mesma imagem que o mapa pintado por inteiro.
 const q=maps.find(q=>q.walls.length),[live]=Scenery.next(q,q.map.terrain),whole=paint({id:1,map:q.map,regions:q.regions,options:q.options}),cells=[];live.forEach((r,y)=>r.forEach((v,x)=>{if(v!==q.map.terrain[y][x])cells.push([x,y]);}));assert.equal(cells.length,q.walls.length);
 const view=Painter.touched(cells,whole.W,whole.H),part=paint({id:1,map:q.map,regions:q.regions,options:q.options,key:'k',live,view}),full=paint({id:1,map:q.map,regions:q.regions,options:q.options,live}),mix=whole.frames[0].data.slice();
 for(let y=0;y<part.frames[0].h;y++)mix.set(part.frames[0].data.subarray(y*part.frames[0].w*4,(y+1)*part.frames[0].w*4),((part.view.y0+y)*whole.W+part.view.x0)*4);assert(Buffer.compare(Buffer.from(mix.buffer),Buffer.from(full.frames[0].data.buffer))===0,'repintura parcial = mapa inteiro');
 assert(part.frames[0].w*part.frames[0].h<whole.W*whole.H,'só o trecho tocado');

 /* ---- salas fixas ---- */
 const arenas=['talos','vesper','balthor','behemoth'].map(id=>[id,Rooms.boss(Boss.room('arena',id+'-cavernas'),id),Boss.room('arena',id+'-cavernas')]);
 for(const [id,s,room] of [['antessala',Rooms.antechamber(),null],['corredor',Rooms.boss(Boss.room('approach')),Boss.room('approach')],...arenas]){
  assert(s,id);assert.equal(s.regions.at.length,s.map.terrain.length);if(room){assert.equal(s.map.terrain.length,room.lines,id);room.matrix.forEach((r,y)=>r.forEach((v,x)=>assert.equal(s.map.terrain[y][x],v===6?6:0,id)));}
  // Só a porta por onde Lyra entrou muda a imagem; portão que abre e obstáculos de Behemoth, não.
  const grid=s.ground[0].map((_,x)=>s.ground.map(r=>({tipo:r[x]})));for(const l of grid)for(const k of l)if(k.tipo===0)k.tipo=6;const now=Scenery.now(s,grid);now.forEach((r,y)=>r.forEach((v,x)=>assert.equal(v,s.doors.has(x+','+y)?6:s.ground[y][x],id)));
  assert.equal(Scenery.next(s,s.ground).length,s.doors.size?1:0);const r=paint({id,map:s.map,regions:s.regions,options:s.options});assert.equal(r.W,s.ground[0].length*32);assert(r.lights.length||['balthor','behemoth'].includes(id),id+' tem luz');}
 assert.equal(Rooms.antechamber().sound,'base');assert(arenas.every(([,s])=>s.sound==='none'));

 /* ---- som ---- */
 const made=[],track=()=>{const a={paused:true,volume:0,play(){a.paused=false;},pause(){a.paused=true;}};made.push(a);return a;},own=Ambience.create({make:track,effect:(a,v)=>{a.volume=v;}});
 const g=Array.from({length:12},(_,y)=>Array.from({length:30},(_,x)=>x<6?1:x>22?3:0)),place={ground:g,regions:{at:g.map(r=>r.map(()=>0)),regions:[{identity:'rochosa'}]}},s={pc:{x:16,y:160},map:{}},heard=()=>made.filter(a=>!a.paused&&a.volume>0).length,go=(sec,q,still)=>{for(let i=0;i<sec*60;i++){own.step(s,1/60,q,still);assert(heard()<=2,'gotas e no máximo mais uma');}};
 go(3,place,false);assert.equal(own.status().rio>0,true);assert.equal(own.status().vento,0);s.pc.x=29*32;go(8,place,false);assert.equal(own.status().rio,0);assert(own.status().vento>0);
 s.map._bmCombatArenas=[{state:'active'}];go(3,place,false);assert.equal(own.status().gotas,.4);delete s.map._bmCombatArenas;go(1,place,true);assert.equal(heard(),0,'pausa, conversa, derrota');go(2,place,false);assert(heard()>0);go(2,null,true);assert.deepEqual(own.status().tracks,[],'fontes soltas ao sair');assert.equal(heard(),0);
 console.log('cavern-art: ok',maps.length,'mapas,',arenas.length+2,'salas');
})().catch(e=>{console.error(e);process.exit(1);});
