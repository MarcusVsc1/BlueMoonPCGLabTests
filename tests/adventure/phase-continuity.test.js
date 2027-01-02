'use strict';
// 15M.3: o que atravessa da F1 para a F2 e o que recomeça, pelas passagens reais (chefe, resultados, Refúgio). As lutas não são jogadas.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'});
function scenario(charge){
 const s=cena1,M=BMAdventureMode,P=BMAdventurePhases,E=BMAdventureEquipment,U=BMAdventureUltimate,C=BMAdventureCampaign,ck=(v,m)=>{if(!v)throw Error(m);},J=v=>JSON.parse(JSON.stringify(v));
 M.start(s);const run=s._bmAdventure,pc=s.pc,inv=s.inventory;
 BMAdventureProgression.awardMilestone(s,'teste',430);BMAdventureSkills.acquire(s,BMAdventureSkills.catalog[0].id);
 const want={full:'eruption',partial:'eruption',active:'temporal-rupture'}[charge];U.offer(s);ck(U.acquire(s,want),'ultimate');
 BMTestEnterDungeon(s);
 const search=location.search;location.search='?bmAdventureEquipment=sword-steel.2';ck(E.replace(s,E.available(s)[0]),'equipar');location.search=search;
 // As botas antilava só existem na lava de uma fase: a oferta é entregue aqui, a troca é a nativa.
 const L=BMAdventureLavaRuntime,boots=Object.freeze({x:0,y:0,item:Object.freeze({id:'boots-teste',slot:'boots',name:'Botas antilava',description:'',bonuses:Object.freeze({movementSpeed:5}),traits:Object.freeze({lavaImmune:true})})});globalThis.BMAdventureLavaRuntime={...L,offers:()=>[boots]};ck(E.replace(s,boots)&&s.hasLavaTerrainProtection(),'botas');globalThis.BMAdventureLavaRuntime=L;
 BMAdventureMoney.credit(s,77);for(const id of ['hp-potion','mana-potion','mana-potion']){const p=BMAdventureConsumables.createPickup(id,0,0);if(p)inv.add(p);}
 const vistos=[],seen=()=>BMAdventurePhases.graphDiscovery(s).visited,g=M.phaseStatus(s).graph,go=j=>{for(const e of [...s.spritesE,...s.estagio.sprites])if(e?.props?.tipo==='npc')e.vidas=0;const p=M.phaseStatus(s).portals.find(p=>p.target===j);s.pc.x=160;s.pc.y=160;M.stepPhase(s);pc.x=p.x;pc.y=p.y;CollisionSystem.sync(pc,s.map);ck(M.stepPhase(s),'portal '+j);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);};
 for(const j of g.spine.slice(1))go(j);vistos.push(seen());go(g.count);
 for(let i=0;i<(charge==='partial'?1:200)&&!U.snapshot(s).ready;i++)U.awardPuzzle(s,'teste:'+i);
 const own=()=>J({hp:pc.vidas,mana:pc.mana,nivel:BMAdventureProgression.snapshot(s),habilidades:BMAdventureSkills.snapshot(s),equipamentos:E.snapshot(s),ouro:BMAdventureMoney.balance(s),pocoes:[...inv.consumables.nodes()].map(n=>[n.item.props?.consumableId,n.quantity]),selecionada:inv.consumables.selected?.item.props?.consumableId??null,ultimate:U.snapshot(s).acquired,dificuldade:run.difficulty??null,seed:run.seed});
 let before=null,energy=0;
 BMTestCrossBoss(s,()=>{pc.vidas=31;pc.mana=7;before=own();energy=U.snapshot(s).energy;
  // Sujeira de combate até o último instante antes do portal.
  Object.assign(pc,{spCD:2,swCD:.4,globalCD:1,charStop:.7,imune:3,lavaImmunity:true});BMAdventureStatusSystem.apply(s,pc,'burn',{});inv.add({keyId:0,props:{tipo:'poder',subtipo:'colecionavel'}});
  if(charge==='active'){U.activate(s);}});
 const after=own(),u=U.snapshot(s),left=J({spCD:pc.spCD,swCD:pc.swCD,globalCD:pc.globalCD,charStop:pc.charStop,imune:pc.imune,lava:pc.lavaImmunity,protegida:s.hasLavaTerrainProtection(),status:BMAdventureStatusSystem.snapshot(pc)??null,chaves:[...inv.consumables.nodes()].filter(n=>n.item.keyId!=null).length}),antessala=M.phaseStatus(s).preparation,inimigos=s.spritesE.length+s.spritesTE.length;BMTestEnterDungeon(s);vistos.push(seen());
 return {before,after,energy,left,u:{energy:u.energy,ready:u.ready,remaining:u.remaining},phase:run.phaseIndex,tema:C.themeOf(run),antessala,inimigos,vistos,mesma:run===s._bmAdventure&&pc===s.pc&&inv===s.inventory,historico:J(C.journey(run)),chefe1:true,stats:J(BMAdventurePhaseStats.snapshot(s)),total:J(BMAdventurePhaseStats.total(s))};}
for(const charge of ['full','partial','active']){
 const r=JSON.parse(JSON.stringify(vm.runInContext(`(${scenario})(${JSON.stringify(charge)})`,load(3,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureRoom=empty&bmAdventureUltimate=demo'),{timeout:110000})));
 if(process.argv.includes('--ver'))console.log(JSON.stringify(r,null,1).slice(0,3800));
 assert.equal(r.phase,1);assert.equal(r.tema,'cavernas');assert(r.antessala&&r.mesma&&!r.inimigos);assert.deepEqual(r.after,r.before,'atravessa igual: '+charge);
 assert.equal(r.before.hp,31,'sem cura');assert.equal(r.before.mana,7,'sem recarga de Mana');assert(r.before.ouro>=77);assert(r.before.pocoes.length===2&&r.before.pocoes.some(([,n])=>n===2)&&r.before.selecionada,'poções e roleta de verdade: '+JSON.stringify([r.before.pocoes,r.before.selecionada]));assert(r.before.equipamentos.some(i=>i.level===2));assert(r.vistos[0]>1&&r.vistos[1]===1,'descoberta recomeça: '+r.vistos);
 if(charge==='active')assert.deepEqual(r.u,{energy:0,ready:false,remaining:0});else{assert(r.energy>0);assert.equal(r.u.energy,r.energy);assert.equal(r.u.ready,charge==='full');}
 for(const k of ['spCD','swCD','globalCD','charStop','imune'])assert(!(r.left[k]>0),k+' não atravessa: '+r.left[k]);assert(!r.left.lava);assert.equal(r.left.chaves,0,'chaves');assert(r.left.protegida,'botas antilava seguem protegendo');assert(!Object.keys(r.left.status??{}).length,'estados: '+JSON.stringify(r.left.status));
}
console.log('phase-continuity: ok');
