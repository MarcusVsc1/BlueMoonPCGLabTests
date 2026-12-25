'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),A=require('../../model/AdventureMazeRuntime'),I=require('../../model/AdventurePuzzleCombatIsolation');
const root=path.resolve(__dirname,'../..');
function unit(){const matrix=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>x===0||y===0||x===8||y===8?6:0));matrix[3][4]=6;const map={SIZE:32,cells:matrix[0].map((_,x)=>matrix.map(row=>({tipo:row[x]})))},stage={mapa:map,sprites:[]},s={map,estagio:stage,stageIndex:4,_bmAdventure:{mapIndex:2},pc:{x:112,y:112},spritesE:[],spritesT:[],toRemove:[],gamer:{criarPoder:(kind,x,y)=>({kind,x,y})},incluirInimigos(){this.added=(this.added||0)+1;}};const p={status:'planned',mapId:2,rect:{x:3,y:3,w:5,h:5},candidate:{door:{x:2,y:3,outside:{x:1,y:3}}},goal:{x:7,y:7},matrix};const r=A.mount(s,p,I);assert.equal(A.mount(s,p,I),r);assert.equal(s.added,1);assert.equal(stage.sprites.length,1);assert(I.inside(s));assert(!I.blocksMagic(s));assert(I.blocksMovement({props:{tipo:'npc'},scene:s},map,3,3));const shot={props:{tipo:'tiro',modelo:'fireball'}};I.tagShot(s,shot);assert(!I.canHit(s,shot));s.pc.x=80;assert(I.inside(s));s.pc.x=48;assert(!I.inside(s)&&!I.canHit(s,shot));let draws=0;const D={draw(room,scene){assert.deepEqual(room,{cells:[{x:3,y:3}],roomWidth:5,roomHeight:5});assert.equal(scene,s);draws++;}};assert(A.draw(s,D));assert(!A.collect(s,{},I));const prev=s.map;s.map={};assert(!A.draw(s,D));assert(!A.collect(s,r.item,I));s.map=prev;assert(A.draw(s,D));s.stageIndex=0;assert(!A.draw(s,D));s.stageIndex=4;assert(A.collect(s,r.item,I));assert(!A.collect(s,r.item,I));s.pc.x=112;assert(A.draw(s,D)&&I.inside(s)&&A.status(s).dark);assert(I.blocksMovement({props:{tipo:'npc'},scene:s},map,3,3));assert(!I.canHit(s,{}));assert(!I.blocksMagic(s));const afterShot={props:{tipo:'tiro',modelo:'fireball'}};I.tagShot(s,afterShot);s.pc.x=48;assert(!I.inside(s)&&!I.canHit(s,afterShot));assert(A.draw(s,D));assert.equal(draws,4);assert.equal(stage.sprites.length,1);assert.equal(s.spritesE.length,0);assert.equal(map.cells[4][3].tipo,6);assert(A.status(s).completed);return {mountOnce:true,darkNativeContract:true,revisit:true,stageGuard:true,unrelatedRewardIgnored:true,collectionOnce:true,geometryPreserved:true,door:true,noRing:true,magicAllowed:true,shotIsolation:true,darkAfterCollection:true,isolationAfterCollection:true,noAmbush:true};}
function native(complete){const loader=require('../core/game-loader').createLoader(root,{preparation:'current'}),examples=[],themes=['fortaleza','ruinas','cavernas','santuario'],seeds=complete?24:4;for(let seed=1;seed<=seeds;seed++){const difficulty=Math.floor((seed-1)/4)%2?3:1,c=loader(seed,12,true,`bmAdventurePuzzle=maze&bmAdventureBudget=tactical&bmAdventureDifficulty=${difficulty}&bmAdventureTheme=${themes[(seed-1)%4]}`);const result=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const s=cena1,M=BMAdventureMode,H=BMAdventurePhases,A=BMAdventureMazeRuntime,I=BMAdventurePuzzleCombatIsolation,C=CollisionSystem,ck=(v,m)=>{if(!v)throw Error(m);};M.start(s);BMTestEnterDungeon(s);const p=H.activeMazePlan(s);ck(p,'plano ausente');if(p.status==='refused')return {status:p.status,reason:p.reason};ck(p===H.activeMazePlan(s),'cache');const graph=BMAdventureMapGraph.generate(String(s._bmAdventure.seed),'diverse'),queue=[[0]],seen=new Set([0]);let route;for(let i=0;i<queue.length;i++){const a=queue[i];if(a.at(-1)===p.mapId){route=a;break;}for(const n of BMAdventureMapGraph.neighbors(graph,a.at(-1)))if(!seen.has(n)){seen.add(n);queue.push([...a,n]);}}ck(route&&route.length>1,'rota');function go(j){for(const e of [...new Set([...s.spritesE,...s.estagio.sprites])])if(e?.props?.tipo==='npc'&&e.props.hostile!==false)e.vidas=0;s.pc.x=s.pc.y=160;M.stepPhase(s);const portal=M.phaseStatus(s).portals.find(v=>v.target===j);ck(portal?.open,'portal');s.pc.x=portal.x;s.pc.y=portal.y;ck(M.stepPhase(s),'transicao');for(let k=0;k<100&&M.transitionActive(s);k++)M.tickTransition(s,1/60);ck(!M.transitionActive(s),'fade');}
for(const j of route.slice(1))go(j);const map=s.map,stage=s.estagio,r=A.record(s),pc=s.pc,placement=H.placement(s),door=p.candidate.door;ck(r&&H.current(s).mazeGeometry===p&&A.mount(s,p)===r,'montagem');ck(stage.sprites.filter(v=>v===r.item).length===1&&s.spritesPoder.includes(r.item),'reward');const verify=()=>{for(let y=0;y<p.matrix.length;y++)for(let x=0;x<p.matrix[y].length;x++)ck(C.tile(map,x,y)?.tipo===p.matrix[y][x],'grid divergente');};verify();const blocked=new Set(p.excludedCells.map(v=>v.x+','+v.y));ck([...placement.enemies,...placement.rewards].every(v=>!blocked.has(v.x+','+v.y)),'posicionamento');ck(M.phaseStatus(s).remainingEnemies===placement.enemies.length,'roster');ck(p.content.every(v=>!v.missing.length&&v.afterSpent>=v.baselineSpent&&v.retainedRewards),'conteudo');let draws=0;const D={draw(room,scene){ck(room.cells[0].x===p.rect.x&&room.roomHeight===p.rect.h&&scene===s,'mascara');draws++;}};ck(A.draw(s,D)&&A.status(s).dark,'escuro');const prev=route.at(-2);go(prev);ck(!A.record(s)&&!A.draw(s,D),'outro mapa');go(p.mapId);ck(s.map===map&&A.record(s)===r&&!r.completed&&A.draw(s,D),'revisita incompleta');ck(stage.sprites.filter(v=>v===r.item).length===1,'duplicacao');
function at(q){Object.assign(pc,{x:(q.x+.5)*32,y:(q.y+.5)*32,vx:0,vy:0,onTP:false,charStop:0,atingido:0,imune:0,desaceleracao:1});C.sync(pc,map);}at(door);ck(I.inside(s)&&!I.blocksMagic(s)&&!I.canHit(s,{}),'porta');ck(C.solid(map,p.entry.x,p.entry.y,{props:{tipo:'npc'},scene:s,atravessa:0}),'npc');at(door.outside);ck(!I.inside(s),'sem anel');for(const e of s.spritesE)e.vidas=0;s.spritesE=[];s.spritesT=[];s.spritesTE=[];at(p.entry);let steps=0;for(const v of p.route.slice(1)){const x=(v.x+.5)*32,y=(v.y+.5)*32;for(let i=0;i<32;i++){pc.vx=Math.sign(x-pc.x)*60;pc.vy=Math.sign(y-pc.y)*60;C.move(pc,1/60);steps++;}ck(Math.abs(pc.x-x)<1e-5&&Math.abs(pc.y-y)<1e-5,'rota fisica');}pc.vx=pc.vy=0;ck(!r.completed&&pc.colidiuCom(r.item),'colisao recompensa');s.checaColisao(1/60);if(r.item.props.moneyValue)for(let i=0;i<60;i++)BMAdventureMoney.update(s,1/60);BMTestClaimPuzzleSkill(s,r.item);ck(r.completed&&I.region(s)&&I.inside(s)&&A.draw(s,D)&&A.status(s).dark,'conclusao escura');ck(!I.canHit(s,{})&&!I.blocksMagic(s),'combate apos coleta');ck(C.solid(map,p.entry.x,p.entry.y,{props:{tipo:'npc'},scene:s,atravessa:0}),'npc apos coleta');ck(!s.spritesE.length,'sem emboscada');ck(s.toRemove.includes(r.item)||r.item.props.moneyValue&&!s.spritesPoder.includes(r.item),'coleta nativa');s.removeSprites();ck(!s.spritesPoder.includes(r.item),'remocao');verify();go(prev);go(p.mapId);ck(A.record(s)===r&&r.completed&&A.draw(s,D)&&A.status(s).dark&&I.region(s)&&!s.spritesPoder.includes(r.item),'revisita concluida');at(door);ck(I.inside(s)&&!I.canHit(s,{})&&!I.blocksMagic(s),'isolamento revisita');at(door.outside);ck(!I.inside(s)&&I.canHit(s,{}),'exterior livre');verify();return {status:'planned',map:p.mapId,rect:p.rect,certificate:p.certificate,content:p.content,steps,draws,revisit:true,rewardOnce:true,geometryPreserved:true,darkAfterCollection:true,isolationAfterCollection:true,noAmbush:true};})()`,c,{timeout:240000})));examples.push({seed,...result});}const accepted=examples.filter(v=>v.status==='planned');assert(accepted.length>0);return {seeds,accepted:accepted.length,refused:seeds-accepted.length,replayed:accepted.length,examples};}
function rewardFogUnit(){
 const c=require('../core/game-loader').createLoader(root)(113,12,true);
 c.assert=assert;
 return vm.runInContext(`(()=>{
  const R=BMAdventureMazeRuntime,D=BMDarkRoom,menu=BMAdventureEquipmentMenu,materials=BMAdventureRewardRuntime;
  for(const level of [1,2]){
   assert.notEqual(materials.selectMaterial(113,0,{id:'phase:0:map:4:maze',family:'maze',level}).type,'heart');
   assert.equal(materials.selectMaterial(113,0,{id:'phase:0:map:4:spikes',family:'spikes',level}).type,'heart');
  }
  assert.equal(materials.selectMaterial(113,0,{id:'passage',family:'maze-passage',level:1}),null);
  const matrix=Array.from({length:9},()=>Array(9).fill(0));
  const map={SIZE:32,cells:matrix[0].map((_,x)=>matrix.map(row=>({tipo:row[x]})))};
  const stage={mapa:map,sprites:[]};
  const seen=[],ctx=new Proxy({canvas:{width:576,height:384},globalAlpha:1,
      fillText(text){seen.push(text);},drawImage(){seen.push('mask');}},{get:(o,k)=>k in o?o[k]:()=>{}});
  const s={_bmMode:'adventure',_bmAdventure:{stageIndex:4,mapIndex:5},stageIndex:4,map,estagio:stage,
      ctx,assets:{img:()=>null},cameraX:16,cameraY:0,pc:{x:264,y:239,vidas:20},
      gamer:{criarPoder:(_kind,x,y)=>({x:x*32+16,y:y*32+16})},incluirInimigos(){}};
  const p={status:'planned',mapId:5,rect:{x:3,y:3,w:5,h:5},
      candidate:{door:{x:2,y:3,outside:{x:1,y:3}}},goal:{x:7,y:7},matrix};
  // The mounted object is the same here whether it uses a potion sprite or the skill marker.
  globalThis.BMAdventureRewardRuntime=undefined;
  globalThis.BMAdventureFunctionalRewardRuntime=undefined;
  const r=R.mount(s,p,{register(){}});
  const reward=r.item,key={x:reward.x,y:reward.y,_bmAdventureKeyDoorKey:'key'};
  const boots={x:reward.x,y:reward.y,item:{id:'lava-boots',slot:'boots',name:'Botas antilava'}};
  const bindings={replaces:(_s,family)=>family==='maze',
      bound:(_s,kind,id)=>kind==='key'&&id==='key'||kind==='boots'&&id===boots.item.id,
      drawReward:(_s,_id,_ctx,draw)=>{seen.push('effect');draw();}};
  globalThis.BMAdventureFunctionalRewardRuntime=bindings;
  globalThis.BMAdventureLavaRuntime={offers:()=>[boots]};
  reward.desenhar=()=>seen.push('pickup');
  key.desenhar=()=>seen.push('key');
  Object.assign(s,{spritesPoder:[reward],spritesO:[key],spritesSpike:[],sokobans:[],spritesE:[],
      spritesXP:[],spritesT:[],spritesTE:[],spritesTP:[],spritesEV:[],extras:[],paintCorridor:[],darkRooms:[]});
  function check(visible){
   assert.equal(D.reveals(r.room,s,reward),visible);
   assert.equal(R.pickupVisible(s,reward,D),visible);
   assert.equal(R.pickupVisible(s,key,D),visible);
   assert.equal(R.pickupVisible(s,{...key,_bmAdventureKeyDoorKey:'unbound'},D),true);
   seen.length=0;
   menu.drawOffers(s);
   assert.equal(seen.length,0,'HUD never paints the maze offer');
   Scene.prototype.desenhar.call(s);
   assert.deepEqual(seen,visible?['pickup','key','effect','B','Botas antilava','mask']:['mask'],
       'only revealed rewards are painted, and always before the mask');
  }
  check(false); // Outside, even near the reward through the outer wall.
  s.pc.x=160;check(false);
  s.pc.x=210;check(true);
  s.pc.x=170;check(false);
  assert.strictEqual(BMAdventureEquipment.available(s)[0],boots);
  assert.strictEqual(stage.sprites[0],reward);
  assert(R.collect(s,reward));
  return 'Névoa da recompensa: OK';
 })()`,c);
}
if(require.main===module){
 if(process.argv.includes('--reward-fog'))console.log(rewardFogUnit());
 else console.log(JSON.stringify({unit:unit(),...(process.argv.includes('--unit-only')?{}:{native:native(process.argv.includes('--complete'))})},null,2));
}
module.exports={unit,native};
