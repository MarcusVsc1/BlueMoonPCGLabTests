'use strict';
// 15M.3: botas antilava na F1 e de novo na F2, pela travessia real: seguem com Lyra, podem ser trocadas e a F2 oferece as suas.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'});
function scenario(){
 const s=cena1,M=BMAdventureMode,P=BMAdventurePhases,E=BMAdventureEquipment,R=BMAdventureRewardRuntime,ck=(v,m)=>{if(!v)throw Error(m);},out=[];M.start(s);
 {const K=BMAdventureKeyDoorRuntime;globalThis.BMAdventureKeyDoorRuntime={...K,closed:()=>false};}
 const at=()=>s._bmAdventure.mapIndex,go=j=>{for(const e of [...s.spritesE,...s.estagio.sprites])if(e?.props?.tipo==='npc')e.vidas=0;const p=M.phaseStatus(s).portals.find(p=>p.target===j);ck(p,'sem portal '+j);s.pc.x=-99;s.pc.y=-99;M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;CollisionSystem.sync(s.pc,s.map);ck(M.stepPhase(s),'portal '+j);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);};
 const walk=(g,to)=>{const from=at(),prev=new Map([[from,null]]),q=[from];while(q.length){const n=q.shift();for(const e of g.edges)for(const [a,b] of [[e.a,e.b],[e.b,e.a]])if(a===n&&!prev.has(b)){prev.set(b,n);q.push(b);}}const l=[];for(let n=to;n!==from;n=prev.get(n))l.unshift(n);l.forEach(go);};
 for(const phase of [0,1]){BMTestEnterDungeon(s);const g=M.phaseStatus(s).graph,plan=P.published(s).environment.plan,r={worn:s.hasLavaTerrainProtection()};
  walk(g,plan.boots.mapId);globalThis.BMAdventureFunctionalRewardRuntime={...BMAdventureFunctionalRewardRuntime,deferred:()=>false}; R.release(s,'lava-boots'); // o puzzle que as guarda não é jogado aqui
  const find=()=>E.available(s).find(o=>o.item.traits?.lavaImmune);r.offered=!!find();
  // Trocadas na fase nova antes de chegar às dela: as botas comuns tiram a proteção.
  if(phase){const plain={shop:true,item:E.get('boots-wind')},sells=BMAdventureAionShop;globalThis.BMAdventureAionShop={...sells,sells:()=>true};ck(E.replace(s,plain),'troca');globalThis.BMAdventureAionShop=sells;r.swapped=!s.hasLavaTerrainProtection();}
  ck(E.replace(s,find()),'pegar');r.after=s.hasLavaTerrainProtection();r.again=!!find();r.ledger=R.snapshot(s).opportunities.filter(o=>o.type==='anti-lava-boots').map(o=>[o.phase,o.acquired]);
  if(phase){const plain={shop:true,item:E.get('boots-wind')},sells=BMAdventureAionShop;globalThis.BMAdventureAionShop={...sells,sells:()=>true};E.replace(s,plain);globalThis.BMAdventureAionShop=sells;}
  for(const t of plan.terrains)walk(g,t.mapId);walk(g,g.exit);r.exit=at()===g.exit;r.unprotected=!s.hasLavaTerrainProtection();go(g.count);out.push(r);if(!phase)BMTestCrossBoss(s);}
 return JSON.stringify(out);}
const [one,two]=JSON.parse(vm.runInContext(`(${scenario})()`,load(104,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureDifficulty=5'),{timeout:110000}));
assert(!one.worn&&one.offered&&one.after&&!one.again);assert.deepEqual(one.ledger,[[0,1]]);
assert(two.worn,'seguem com Lyra');assert(two.offered,'a F2 oferece as suas');assert(two.swapped&&two.after&&!two.again);assert.deepEqual(two.ledger,[[0,1],[1,1]]);assert(two.exit&&two.unprotected,'sem botas, a fase vai até o fim');
console.log('phase-lava: ok');
