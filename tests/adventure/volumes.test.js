'use strict';
// 15I.3 — colunas e estátuas: base sólida planejada, circulação, conteúdo nunca escondido e transparência só por Lyra.
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'});
const D=require('../../model/AdventureDecorationPlan'),A=require('../../model/AdventureArchitecture'),C=require('../../model/AdventureDecorationCatalog');
const plain=o=>JSON.parse(JSON.stringify(o)),K=D.prepare(C.get(C.FIRST)),on='&bmAdventureDecoration=1';
function enter(seed,query=''){const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+query);let published,pkg,cfg;const M=c.BMAdventurePhaseMaterialization;
 c.BMAdventurePhaseMaterialization={...M,prepareLocal:(p,f,...a)=>{pkg=p;cfg=f;return published=M.prepareLocal(p,f,...a);}};c.BMAdventureMode.start(c.cena1);for(let i=0;i<3;i++)c.cena1.passo(1/60);c.BMTestEnterDungeon(c.cena1);return {c,published,pkg,cfg};}
const reach=(m,from)=>{const seen=new Set([from.y*m[0].length+from.x]),q=[from];for(let i=0;i<q.length;i++)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i].x+a,y=q[i].y+b,k=y*m[0].length+x;if(m[y]?.[x]===0&&!seen.has(k)){seen.add(k);q.push({x,y});}}return seen;};
const total={pieces:0,maps:0,moved:0,kinds:new Set()};let sample=null;

for(const [seed,theme] of [[4,'fortaleza'],[3,'fortaleza'],[3,'ruinas'],[2,'cavernas'],[5,'santuario']]){
 const query='&bmAdventureTheme='+theme,off=enter(seed,query+'&bmAdventureDecoration=0'),run=enter(seed,query+on),{published}=run,label=theme+' '+seed;sample??=run;
 // O pacote funcional é o mesmo; a peça volumétrica apenas se soma e pode ser repetida por quem recebe.
 const {volumes,...core}=run.pkg;assert.deepEqual(plain(core),plain(off.pkg),label+': puzzles, lava, arena, recompensas e rotas iguais');
 const P=run.c.BMAdventurePlanningProtocol;assert(P.validatePackage(run.pkg,run.cfg,0));const forged={...run.pkg,volumes:plain(volumes)};forged.volumes.maps.find(m=>m.items.length).items[0].x++;assert.throws(()=>P.validatePackage(forged,run.cfg,0),/volume replay/);
 assert.throws(()=>P.validatePackage(run.pkg,off.cfg,0));assert.deepEqual(plain(enter(seed,query+on).pkg.volumes),plain(volumes),label+': determinístico');
 for(const id of published.mapIds){const v=volumes.maps.find(m=>m.mapId===id),record=published.record(id),before=off.published.record(id),raw=off.published.matrix(id),matrix=published.matrix(id),w=raw[0].length,where=`${label} mapa ${id+1}`;
  for(const r of v.regions)if(r.volumes)total.kinds.add(r.kind);total.moved+=v.moves.length;if(!v.items.length)continue;total.maps++;total.pieces+=v.items.length;
  const source={seed:off.published.seed,phaseId:0,mapId:id,matrix:raw,descriptor:before.descriptor,placement:before.placement,arena:off.published.arena,environment:off.published.environment,lever:off.published.lever,keyDoor:off.published.keyDoor},blocked=D.protection(source),bases=new Set(v.items.flatMap(D.footprint).map(p=>p.y*w+p.x)),hidden=new Set(v.hidden),covered=new Set();
  const shelf=p=>p.element.startsWith('books'),seat=p=>p.element==='throne';for(const o of v.items)for(const p of D.footprint(o).map(q=>({...o,...q}))){assert.equal(raw[p.y][p.x],0,where);assert.equal(blocked[p.y*w+p.x],0,where+': base em área protegida');for(const q of D.shadow(p.x,p.y,D.height(K.volume.get(p.element))))if(raw[q.y]?.[q.x]===0){covered.add(q.y*w+q.x);assert.equal(blocked[q.y*w+q.x],0,where+': oclusão de área protegida');}
   // Só as estantes de um grupo se encostam; os candelabros do trono ficam a uma célula dele.
   assert(v.items.every(q=>q===o||q.region===o.region&&q.y===p.y&&(shelf(q)&&shelf(o)||(seat(q)||seat(o)))||D.footprint(q).every(c=>Math.max(Math.abs(c.x-p.x),Math.abs(c.y-p.y))>D.space.gap)),where+': vão entre bases');}
  assert.deepEqual([...covered].sort((a,b)=>a-b),[...hidden]);raw.forEach((r,y)=>r.forEach((t,x)=>assert.equal(matrix[y][x],bases.has(y*w+x)?A.BASE:t,where)));
  // Nenhuma célula perdida: tudo que se alcançava continua alcançável.
  const portal=record.descriptor.portals[0],a=reach(raw,portal),b=reach(matrix,portal);assert.equal(b.size,a.size-[...bases].filter(k=>a.has(k)).length,where+': bolsão inacessível');
  // Inimigos: mesma lista e ordem, nenhum em base ou atrás de peça; só os escondidos mudam de célula.
  const E=record.encounter.enemies,E0=before.encounter.enemies;assert.deepEqual(E.map(({x,y,...e})=>plain(e)),E0.map(({x,y,...e})=>plain(e)));assert.deepEqual(plain(record.placement.enemies.map(e=>[e.x,e.y])),plain(E.map(e=>[e.x,e.y])));
  E.forEach((e,i)=>{const k=e.y*w+e.x,o=E0[i],k0=o.y*w+o.x;assert(!bases.has(k)&&!hidden.has(k),where+': inimigo escondido');if(k!==k0)assert(hidden.has(k0)||bases.has(k0)||['escudeiro','necromante'].includes(e.kind),where+': deslocado sem motivo');});
  for(const p of [...record.descriptor.portals,...record.placement.rewards,...record.encounter.rewards,...(record.placement.arrival?[{x:record.placement.arrival.x/32|0,y:record.placement.arrival.y/32|0}]:[])])assert(!hidden.has(p.y*w+p.x)&&!bases.has(p.y*w+p.x),where+': conteúdo escondido');
 }
}
assert(total.pieces>=30&&['ceremonial','quad','gallery','entrance'].every(k=>total.kinds.has(k)),JSON.stringify([total.pieces,[...total.kinds]]));

{ // Deslocamento dirigido: um inimigo planejado exatamente atrás de uma coluna sai de lá sem se aproximar da chegada.
 const {c,published}=sample,id=published.mapIds.find(i=>published.volumes.maps.find(m=>m.mapId===i).hidden.length),record=published.record(id),src=plain({...c.BMAdventurePhases.decorationSource(c.cena1,id),published:null,volumes:null});src.matrix=src.matrix.map(r=>r.map(v=>v===A.BASE?0:v));
 const w=src.matrix[0].length,at=published.volumes.maps.find(m=>m.mapId===id).hidden[0];src.placement.enemies=[{...src.placement.enemies[0],kind:'ogro',x:at%w,y:at/w|0}];src.placement.rewards=[];
 const v=D.compose(src,{density:published.volumes.density});assert(v.items.length);const now=v.moves[0]?.to??src.placement.enemies[0];assert(!v.hidden.includes(now.y*w+now.x));assert(record);
}
console.log('OK volumes',JSON.stringify({maps:total.maps,pieces:total.pieces,moved:total.moved,kinds:[...total.kinds]}));
