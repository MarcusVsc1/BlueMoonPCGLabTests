'use strict';
// 15I.3B — escadarias de cenário: só desenho em passagens entre paredes, sem efeito sobre mapa, movimento, inimigos ou portais.
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'});
const D=require('../../model/AdventureDecorationPlan'),C=require('../../model/AdventureDecorationCatalog');
const plain=o=>JSON.parse(JSON.stringify(o)),F=C.get(C.FIRST).flights,total={maps:0,flights:0,carpets:0,wide:0};
function enter(seed,query){const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureDecoration=1&'+query);let published;const M=c.BMAdventurePhaseMaterialization;
 c.BMAdventurePhaseMaterialization={...M,prepareLocal:(...a)=>published=M.prepareLocal(...a)};c.BMAdventureMode.start(c.cena1);for(let i=0;i<3;i++)c.cena1.passo(1/60);c.BMTestEnterDungeon(c.cena1);return {c,published};}

for(const [seed,theme] of [[4,'fortaleza'],[6,'fortaleza'],[5,'ruinas'],[2,'ruinas'],[5,'cavernas'],[4,'santuario']]){const {c,published}=enter(seed,'bmAdventureTheme='+theme),phases=c.BMAdventurePhases;
 for(const id of published.mapIds){const source=phases.decorationSource(c.cena1,id),{matrix}=source,where=`${theme} ${seed} mapa ${id+1}`,on=D.plan(source),off=D.plan(source,{stairs:false}),w=on.width,{blocked}=D.survey(source);total.maps++;
  assert.deepEqual(plain(D.plan(source)),plain(on),where+': determinística');assert.equal(off.flights.length,0);
  // Ligar ou desligar as escadas não muda paredes, peças nem composições; só estende tapetes que chegam a elas.
  assert.deepEqual(plain([on.walls,on.items,on.hidden,on.regions.map(r=>[r.kind,r.volumes])]),plain([off.walls,off.items,off.hidden,off.regions.map(r=>[r.kind,r.volumes])]),where);
  on.regions.forEach((r,i)=>{for(const k of off.regions[i].floor?.cells??[])assert(r.floor.cells.includes(k),where+': tapete aprovado preservado');assert.equal(r.floor?.style,off.regions[i].floor?.style);});
  const bases=new Set(on.items.flatMap(D.footprint).map(p=>p.y*w+p.x)),seat=new Set(on.items.filter(p=>p.element==='throne').flatMap(D.footprint).map(p=>p.y*w+p.x)),at=new Map();[...on.regions.map(r=>r.floor),...on.flights.map(f=>f.runner)].forEach((o,i)=>{for(const k of o?.cells??[]){assert(!at.has(k),where+': tapetes sobrepostos');at.set(k,o);if(seat.has(k))continue; // o trono fica sobre a própria passadeira
   assert.equal(matrix[k/w|0][k%w],0,where);assert(blocked[k]<2&&!bases.has(k),where+': tapete em área funcional');}});
  assert(on.flights.length<=6);for(const f of on.flights){total.flights++;total.wide+=f.w>=3;assert(f.w>=F.width[0]&&f.w<=F.width[1]&&f.h===2);
   // De parede a parede, com patamar livre em cima e embaixo e longe de tudo que é funcional, sólido ou encoberto.
   for(let y=f.y;y<f.y+f.h;y++)assert(matrix[y][f.x-1]===6&&matrix[y][f.x+f.w]===6,where+': largura toda entre paredes');
   for(let y=f.y-1;y<=f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++){const k=y*w+x;assert.equal(matrix[y][x],0,where);assert.equal(blocked[k],0,where+': área protegida');assert(!bases.has(k)&&!on.hidden.includes(k),where+': peça sobre a escada');}
   if(f.carpet){total.carpets++;const {x,w:cw,style}=f.carpet,o=at.get(f.y*w+x);assert(x>=f.x&&x+cw<=f.x+f.w);assert.equal(o?.style,style,where+': mesma cor');
    // A passadeira segue, com a mesma largura, pelos degraus e pelos dois patamares.
    for(let y=f.y-1;y<=f.y+f.h;y++)for(let i=0;i<cw;i++)assert.equal(at.get(y*w+x+i),o,where+': tapete interrompido');}
   else for(let y=f.y;y<f.y+f.h;y++)for(let x=f.x;x<f.x+f.w;x++)assert(!at.has(y*w+x),where+': tapete sob degrau de pedra');}
 }}
assert(total.flights>=12&&total.carpets>=4&&total.wide>=total.flights*.7&&total.flights<=total.maps,JSON.stringify(total));

{ // Travessia real nos dois sentidos: mesma distância que em piso comum, sem colisão, interação ou troca de mapa.
 const z=32;let site=null;
 for(const seed of [1,3]){const r=enter(seed,'bmAdventureTheme='+(seed===1?'cavernas':'ruinas')),p=r.c.BMAdventureDecorationRuntime.current(r.c.cena1).plan;if(p.flights.length){site={r,flight:p.flights[0]};break;}}
 assert(site,'escada natural no mapa 1');const q=site.r.c.cena1,V=require('node:vm').runInContext('CollisionSystem',site.r.c),fl=site.flight,run=(x,y,dir)=>{q.spritesE.length=0;Object.assign(q.pc,{x,y,vx:0,vy:0});V.sync(q.pc,q.map);for(let i=0;i<42;i++){q.pc.vx=0;q.pc.vy=dir*135;V.move(q.pc,1/60);}return (q.pc.y-y)*dir;};
 const index=q._bmAdventure.mapIndex,X=(fl.x+fl.w/2)*z,low=(fl.y+fl.h+.5)*z,high=(fl.y-.5)*z;for(const [y,d] of [[low,-1],[high,1]])assert(Math.abs(run(X,y,d)-135*.7)<.01,'velocidade e passagem livres');
 for(let i=0;i<60;i++){Object.assign(q.pc,{x:X,y:(fl.y+1)*z,vx:0,vy:0});q.pc.vidas=100;q.passo(1/60);}assert.equal(q._bmAdventure.mapIndex,index);assert(!site.r.c.BMAdventureMode.transitionActive(q));
 assert(!site.r.c.BMAdventureMode.phaseStatus(q).portals.some(p=>Math.hypot(p.x-X,p.y-(fl.y+1)*z)<96),'longe das escadas funcionais');
}
{ // Parâmetro de comparação.
 const R=require('../../utils/AdventureDecorationRuntime');assert(R.configuration('?bmAdventureDecoration=1').stairs);assert(!R.configuration('?bmAdventureDecoration=1&bmAdventureDecorationStairs=0').stairs);assert(!R.configuration('?bmAdventureDecoration=0').enabled&&!R.configuration('?bmAdventureDecoration=0').stairs&&!R.configuration('?bmAdventureDecoration=0').volumes);
 // 15I.4: ligada por padrão, na mesma configuração aprovada com o parâmetro explícito.
 assert.deepEqual(R.configuration(''),R.configuration('?bmAdventureDecoration=1'));const {enabled,density,volumes,stairs}=R.configuration('');assert.deepEqual({enabled,density,volumes,stairs},{enabled:true,density:'medium',volumes:true,stairs:true});
}
console.log('OK stairs',JSON.stringify(total));
