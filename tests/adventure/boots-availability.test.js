'use strict';
// An assigned reward follows only its origin's rules, never whether Lyra has seen lava. Real maps.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current',oldLavaWeight:true});
const QUERY='bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync';
const PRELUDE=`
var z=32,s=cena1,M=BMAdventureMode,C=CollisionSystem;
var pkg;{const m=BMAdventurePhaseMaterialization;globalThis.BMAdventurePhaseMaterialization={...m,prepareLocal(p,c,...r){pkg=p;return m.prepareLocal(p,c,...r);}};}
M.start(s);BMTestEnterDungeon(s);
function go(target){const prev=new Map([[s._bmAdventure.mapIndex,null]]),q=[s._bmAdventure.mapIndex];
 for(let i=0;i<q.length;i++)for(const e of pkg.graph.edges){const n=e.a===q[i]?e.b:e.b===q[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,q[i]);q.push(n);}}
 const route=[];for(let n=target;n!==s._bmAdventure.mapIndex;n=prev.get(n))route.unshift(n);
 for(const t of route){for(const e of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(e))e.vidas=0;s.toRemove.push(...s.spritesE);s.removeSprites();
  s.pc.x=s.pc.y=-999;M.stepPhase(s);const p=M.phaseStatus(s).portals.find(v=>v.target===t);assert(p,'portal '+t);
  s.pc.x=p.x;s.pc.y=p.y;C.sync(s.pc,s.map);assert(M.stepPhase(s),'portal recusado '+t);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);}}
const frames=n=>{for(let i=0;i<n;i++){s.pc.imune=99;s.pc.vidas=s.pc.maxVidas;s.passo(1/60);}};
const entry=f=>pkg.puzzles.registry.entries.find(e=>e.family===f);
const opp=e=>bmAdventureRewards().opportunities.filter(o=>o.source===e.id);
const boots=()=>BMAdventureEquipment.available(s).filter(o=>o.item.traits?.lavaImmune);
const unseen=()=>assert(!(pkg.environment?.plan?.terrains??[]).some(t=>t.mapId===s._bmAdventure.mapIndex));
const take=()=>{const o=boots()[0],at=BMAdventureChest.position(s,o);assert(at,'still in a chest');s.pc.x=at.x;s.pc.y=at.y;C.sync(s.pc,s.map);assert(BMAdventureEquipment.nearby(s));assert(BMAdventureEquipment.replace(s,o));};
const revisit=m=>{go(elsewhere(m));go(m);frames(2);};
const elsewhere=m=>pkg.graph.edges.flatMap(e=>e.a===m?[e.b]:e.b===m?[e.a]:[])[0];
`;
const run=(seed,body)=>{const c=load(seed,12,false,QUERY);c.assert=assert;return JSON.parse(vm.runInContext(`(()=>{${PRELUDE}${body}})()`,c,{timeout:280000}));};

// Seed 9: anti-lava boots on spikes, reached without ever having seen lava.
console.log('boots',run(9,`
 const e=entry('spikes'),offers=()=>BMAdventureEquipment.available(s).map(o=>o.item.id),chests=()=>BMAdventureChest.status(s).filter(c=>!c.id.startsWith('money:'));
 assert.deepEqual(opp(e).map(o=>o.type),['anti-lava-boots']);
 go(e.mapId);frames(2);
 assert.deepEqual(offers(),['lava-boots']);
 assert.deepEqual(chests().map(c=>c.color+':'+c.state+':'+c.reward),['red:closed:locked'],'no chest at mount');
 const chest=chests()[0],back=()=>{go(elsewhere(e.mapId));go(e.mapId);frames(2);};
 back();assert.equal(chests().length,1,'duplicated on revisit');assert.equal(chests()[0].state,'closed');
 // Open with the real sword from the tile on the left.
 const stand=()=>{s.pc.x=chest.x-z;s.pc.y=chest.y;s.pc.vx=s.pc.vy=0;s.pc.direcao=2;s.pc.swCD=s.pc.globalCD=s.pc.charStop=s.pc.atingido=0;C.sync(s.pc,s.map);};
 stand();input.comandos.espada.valor=1;frames(1);input.comandos.espada.valor=0;frames(50);
 assert.equal(chests()[0].reward,'available','sword did not open it: '+JSON.stringify(chests()));
 const offer=BMAdventureEquipment.available(s)[0],at=BMAdventureChest.position(s,offer);
 s.pc.x=at.x;s.pc.y=at.y;C.sync(s.pc,s.map);
 assert(BMAdventureEquipment.nearby(s),'not collectable');assert(BMAdventureEquipment.replace(s,offer));
 assert.deepEqual(offers(),[]);back();assert.deepEqual(offers(),[],'reappeared');assert(chests().every(c=>c.state==='gone'&&c.reward==='collected'),JSON.stringify(chests()));
 assert.equal(opp(e)[0].acquired,1);
 return JSON.stringify({map:e.mapId+1,chest:[chest.x,chest.y],acquired:opp(e)[0].acquired});
`));

// Other spike categories: material rewards also start inside a chest, one per planned unit.
// 15I.2B: the wall reserve changed what seeds 1, 59 and 15 plan; replaced by 67, 122 and 44 (same categories and links).
for(const [seed,category] of [[67,'skill'],[122,'consumable']])console.log(category,run(seed,`
 const e=entry('spikes'),planned=opp(e);assert.equal(planned[0].category,'${category}');
 go(e.mapId);frames(2);const items=BMAdventureSpikeRuntime.reward(s).items;
 assert.equal(items.length,planned.reduce((n,o)=>n+o.quantity,0),'planned vs mounted');
 const chests=BMAdventureChest.status(s).filter(c=>!c.id.startsWith('money:'));assert(chests.length&&chests.every(c=>c.color==='red'&&c.reward==='locked'),JSON.stringify(chests));
 go(elsewhere(e.mapId));go(e.mapId);frames(2);
 assert.equal(BMAdventureSpikeRuntime.reward(s).items.length,items.length);assert.equal(BMAdventureChest.status(s).filter(c=>!c.id.startsWith('money:')).length,chests.length);
 return JSON.stringify({seed:${seed},map:e.mapId+1,items:items.length,chests:chests.length});
`));

// Maze: visible from the mount.
// 15F.4: seeds 6, 7 and 4 changed composition with the natural abyss.
console.log('maze',run(25,`
 const b=BMAdventureFunctionalDependencies.bindings(pkg).find(v=>v.kind==='boots');assert.equal(b.family,'maze');
 go(b.sourceMap);frames(2);unseen();assert.equal(boots().length,1,'maze boots hidden');
 revisit(b.sourceMap);assert.equal(boots().length,1);take();revisit(b.sourceMap);assert.equal(boots().length,0);
 return JSON.stringify({map:b.sourceMap+1,collected:true});
`));

// Free boots (no puzzle): in their chest from the start.
console.log('free',run(17,`
 const b=pkg.environment.plan.boots;assert(!BMAdventureFunctionalDependencies.bindings(pkg).some(v=>v.kind==='boots'));
 go(b.mapId);frames(2);unseen();assert.equal(boots().length,1,'free boots hidden');
 const c=BMAdventureChest.status(s).filter(c=>!c.id.startsWith('money:'));assert.deepEqual(c.map(v=>v.color+':'+v.state),['gray:closed'],JSON.stringify(c));
 revisit(b.mapId);assert.equal(BMAdventureChest.status(s).filter(c=>!c.id.startsWith('money:')).length,1,'duplicated chest');assert.equal(boots().length,1);
 return JSON.stringify({map:b.mapId+1});
`));

// Mimic: nothing before solving; the real replay releases the boots.
// 15H.5: seed 2 changed composition with the level draw; replaced by 15 (mimic releases the boots).
console.log('mimic',run(44,`
 const b=BMAdventureFunctionalDependencies.bindings(pkg).find(v=>v.kind==='boots');assert.equal(b.family,'mimic');
 go(b.sourceMap);frames(2);unseen();assert.equal(boots().length,0,'released before solving');
 const rec=BMAdventureMimicRuntime.record(s),plan=BMAdventurePhases.activeMimicPlan(s),native=BMMimicDungeonRuntime.getGame(rec);
 Object.assign(s.pc,{x:(rec.layout.trigger[0]+.5)*z,y:(rec.layout.trigger[1]+.5)*z,vx:0,vy:0,onTP:false,charStop:0,atingido:0});C.sync(s.pc,s.map);
 native.update(native.capture(),1/60);
 for(const {dx,dy,frames:n} of plan.inputs)for(let i=0;i<n&&!rec.completed;i++){s.pc.vx=dx*rec.referenceSpeed;s.pc.vy=dy*rec.referenceSpeed;const intent=native.capture();C.move(s.pc,1/60);native.update(intent,1/60);}
 assert(rec.completed,'not solved');assert.equal(boots().length,1,'not released on completion');
 revisit(b.sourceMap);assert.equal(boots().length,1);take();revisit(b.sourceMap);assert.equal(boots().length,0,'duplicated');
 return JSON.stringify({map:b.sourceMap+1,solved:true});
`));

// Sokoban: blocks placed on the goals; the native completion sequence delivers.
// 15H.5: seed 44 changed composition with the level draw; replaced by 28 (Sokoban releases the boots).
console.log('sokoban',run(28,`
 const b=BMAdventureFunctionalDependencies.bindings(pkg).find(v=>v.kind==='boots');assert.equal(b.family,'sokoban');
 go(b.sourceMap);frames(2);unseen();assert.equal(boots().length,0,'released before solving');
 const puzzle=s.sokobans.find(p=>p._bmAdventureSokoban);
 puzzle.boxes.forEach((box,i)=>{const g=puzzle.goals[i];Object.assign(box,{posX:g.posX,posY:g.posY,x:g.x,y:g.y});delete box._bmRuneSlide;});
 frames(400);assert(!s.sokobans.includes(puzzle),'completion sequence did not finish');assert.equal(boots().length,1,'not released on completion');
 revisit(b.sourceMap);assert.equal(boots().length,1);take();revisit(b.sourceMap);assert.equal(boots().length,0,'duplicated');
 return JSON.stringify({map:b.sourceMap+1,solved:true});
`));
