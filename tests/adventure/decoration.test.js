'use strict';
// 15I.3 — vestir da Fortaleza sobre mapas reais da F1: superfícies de parede e piso, sem efeito sobre a partida.
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'});
const P=require('../../model/AdventureDecorationPlan'),C=require('../../model/AdventureDecorationCatalog');
const theme=C.forPhase(0),K=P.prepare(theme),plain=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const random=Math.random;
function enter(seed,query=''){ // mesma sequência de Math.random em todas as variantes
 let n=1;Math.random=()=>(n=n*16807%2147483647)/2147483647;const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+query);let published;const M=c.BMAdventurePhaseMaterialization;
 c.BMAdventurePhaseMaterialization={...M,prepareLocal:(...a)=>published=M.prepareLocal(...a)};c.BMAdventureMode.start(c.cena1);for(let i=0;i<3;i++)c.cena1.passo(1/60);c.BMTestEnterDungeon(c.cena1);return {c,published};}
const functional=p=>plain({maps:p.mapIds.map(i=>{const r=p.record(i);return [p.matrix(i),r.descriptor,r.placement,r.variantBudget,r.encounter];}),arena:p.arena,environment:p.environment,keyDoor:p.keyDoor,lever:p.lever,puzzles:p.puzzles.registry?.entries,joint:p.joint});
const live=c=>plain({pc:[c.cena1.pc.x,c.cena1.pc.y,c.cena1.pc.vidas],sprites:['spritesE','spritesO','spritesTP','spritesPoder'].flatMap(k=>c.cena1[k]||[]).map(s=>[s.x,s.y,s.vidas,s.props?.tipo,s.props?.subtipo]),cells:c.cena1.map.cells.map(col=>col.map(v=>v.tipo))});

{ // O tema pertence à fase; o que não combina com a Fortaleza continua guardado, sem ser desenhado.
 const used=[...theme.volumes.elements,...theme.walls.elements].map(e=>e.id),kept=new Set(C.reserve.items.map(i=>i[0]));
 for(const id of ['ivy-hanging','vine','rubble-pile','moss-wide','panel-plain','crack-long'])assert(kept.has(id)&&!used.includes(id),id);
 assert(used.length>=15&&C.reserve.items.length>=50);assert.equal(C.forPhase(0).id,'fortaleza');assert.equal(C.forPhase(1),null);
}
const seen={kinds:new Set(),floors:new Set(),walls:{low:0,medium:0,high:0},maps:0};
try{for(const [seed,query] of [[4,'&bmAdventureTheme=fortaleza'],[7,''],[6,'&bmAdventureTheme=fortaleza'],[3,'&bmAdventureTheme=ruinas'],[2,'&bmAdventureTheme=cavernas'],[5,'&bmAdventureTheme=santuario']]){
 const off=enter(seed,query+'&bmAdventureDecoration=0'),base=functional(off.published),label=`seed ${seed}${query}`;
 // Só superfícies: mesmo plano funcional e mesma simulação da 15I.2B.
 const on=enter(seed,query+'&bmAdventureDecoration=1&bmAdventureDecorationVolumes=0');
 assert.deepEqual(functional(on.published),base,label+': plano funcional intacto');assert.equal(on.published.volumes,undefined);assert.equal(off.published.volumes,undefined);
 assert.equal(off.c.BMAdventureDecorationRuntime.status(off.c.cena1),null,'desligada a pedido');
 const first=on.c.BMAdventureDecorationRuntime.current(on.c.cena1);assert(first.plan?.valid,label);assert.equal(first.pieces.length,0);
 for(let i=0;i<40;i++){off.c.cena1.passo(1/60);on.c.cena1.passo(1/60);}
 assert.deepEqual(live(on.c),live(off.c),label+': colisões, inimigos e aleatoriedade iguais após 40 quadros');
 assert.equal(on.c.BMAdventureDecorationRuntime.current(on.c.cena1),first,'uma única execução por mapa');
 const sources=on.published.mapIds.map(i=>freeze(plain({...on.c.BMAdventurePhases.decorationSource(on.c.cena1,i),published:null})));
 for(const density of ['low','medium','high']){
  const plans=sources.map(s=>P.plan(s,{density}));seen.walls[density]+=plans.reduce((n,p)=>n+p.walls.length,0);
  [...sources].reverse().forEach((s,i)=>assert.deepEqual(plain(P.plan(s,{density})),plain(plans[sources.length-1-i]),'ordem de visita'));
  plans.forEach((p,i)=>{const s=sources[i],w=p.width,where=`${label} mapa ${i+1} ${density}`,used=new Set();seen.maps++;assert(p.valid,where);assert.equal(p.items.length,0);
   for(const r of p.regions){seen.kinds.add(r.kind);if(!r.floor)continue;seen.floors.add(r.floor.type);
    for(const c of r.floor.cells){assert.equal(s.matrix[c/w|0][c%w],0,where+': tapete no piso');assert(p.blocked[c]<2,where+': tapete fora de área funcional');}}
   for(const o of p.walls){const e=K.wall.get(o.element),key=o.y*w+o.x;assert(!used.has(key));used.add(key);
    // Pendurado em face alta e virada ao piso, nunca vizinho a outro ornamento nem sobre escada ou área funcional.
    assert.equal(s.matrix[o.y][o.x],6,where);assert.equal(s.matrix[o.y+1][o.x],0,where);assert(o.half>=e.min);assert(p.blocked[key+w]<2,where);
    assert(!(s.descriptor.portals||[]).some(q=>Math.abs(q.x-o.x)<=1&&q.y-o.y>=0&&q.y-o.y<=2),where+': escada');}
   for(const o of p.walls)assert(!p.walls.some(q=>q.y===o.y&&q.x===o.x+1),where+': respiro entre ornamentos');
   for(const o of p.walls)assert(!p.walls.some(q=>q!==o&&q.element===o.element&&Math.max(Math.abs(q.x-o.x),Math.abs(q.y-o.y))<=1),where+': iguais nunca encostados, nem na diagonal');});
 }
}}finally{Math.random=random;}
assert(seen.walls.low<seen.walls.medium*.75&&seen.walls.medium<seen.walls.high*.9,JSON.stringify(seen.walls));
assert(seen.kinds.size===6&&['runner','threshold'].every(k=>seen.floors.has(k))&&seen.floors.size>=4,JSON.stringify([[...seen.kinds],[...seen.floors]]));
console.log('OK decoration',JSON.stringify({maps:seen.maps,walls:seen.walls,kinds:[...seen.kinds],floors:[...seen.floors]}));
