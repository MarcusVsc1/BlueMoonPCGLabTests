'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const C=require('../../model/AdventureCombat'),S=require('../../model/AdventureSkills'),F=require('../../model/AdventureCombatEffects'),N=require('../../utils/AdventureDamageNumbers');
const enemy=(hp=100,props={})=>({vidas:hp,maxVidas:hp,x:160,y:120,props});
const sword=()=>({props:{modelo:'espada'}}),fire=()=>({props:{modelo:'fireball'}});
function make(){const s={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,seed:2026},pc:{vidas:7,maxVidas:7,mana:20,maxMana:50,x:100,y:100},spritesE:[],toRemove:[]};C.initialize(s,true);return s;}
function unit(){
 let burnChecks=0,pierceChecks=0;
 const plain=make(),noSkill=enemy();plain.spritesE.push(noSkill);C.hitEnemy(plain,noSkill,sword());assert.equal(F.burnSnapshot(plain,noSkill),null);assert.equal(C.tickEffects(plain,3,()=>assert.fail('unexpected death')),0);
 for(let level=1;level<=3;level++)for(const hz of [30,60,120]){
  const s=make(),e=enemy(1000);s.spritesE.push(e);for(let i=0;i<level;i++)assert(S.acquire(s,'flame-blade'));
  const direct=C.hitEnemy(s,e,sword()),hp=e.vidas,expected=Math.round(direct*[30,45,60][level-1]/100);assert.equal(F.burnSnapshot(s,e).remaining,expected);assert.equal(s.pc.mana,20);
  for(let i=0;i<hz*3;i++)C.tickEffects(s,1/hz,()=>assert.fail('unexpected death'));
  assert.equal(hp-e.vidas,expected);assert.equal(F.burnSnapshot(s,e),null);assert.equal(s.pc.mana,20);assert.equal(N.snapshot(s).filter(n=>n.kind==='burn').reduce((sum,n)=>sum+Number(n.text),0),expected);burnChecks++;
 }
 const s=make(),e=enemy(1000);S.acquire(s,'flame-blade');s.spritesE.push(e);assert(F.ignite(s,e,50));C.tickEffects(s,.6,()=>{});const now=()=>F.burnSnapshot(s,e).stacks,next=now()[0].next;assert(F.ignite(s,e,20),'level I: the newer blow takes the place');assert(F.ignite(s,e,70));assert.deepEqual([now().length,now()[0].next,now()[0].remaining],[1,next,21]);s.paused=true;C.tickEffects(s,10,()=>{});assert.equal(now()[0].next,next);s.paused=false;const before=e.vidas;C.tickEffects(s,.4,()=>{});assert.equal(before-e.vidas,7);assert.equal(F.burnSnapshot(s,e).remaining,14);
 // The same reference twice cannot deal double periodic damage.
 s.spritesE.push(e);C.tickEffects(s,1,()=>{});assert.equal(e.vidas,before-14);C.tickEffects(s,1,()=>{});assert.equal(e.vidas,before-21);C.tickEffects(s,.6,()=>{});assert.equal(F.burnSnapshot(s,e),null);
 for(const summoned of [false,true]){const q=make(),v=enemy(1,{summoned});q.spritesE.push(v);S.acquire(q,'flame-blade');assert(F.ignite(q,v,40));let deaths=0;const cb=target=>{assert.strictEqual(target,v);deaths++;q.toRemove.push(target);};C.tickEffects(q,1,cb);C.tickEffects(q,10,cb);assert.equal(deaths,1);assert.equal(v.vidas,0);assert.equal(q.pc.mana,20);assert.equal(N.snapshot(q).filter(n=>n.kind==='burn'&&n.fatal).length,1);assert.equal(F.burnSnapshot(q,v),null);}
 const final=make(),v=enemy(1);S.acquire(final,'flame-blade');final.spritesE.push(v);C.hitEnemy(final,v,sword());assert.equal(F.burnSnapshot(final,v),null);assert.equal(final.pc.mana,20);
 for(let level=0;level<=3;level++){
  const q=make(),shot=fire();for(let i=0;i<level;i++)S.acquire(q,'piercing');assert.equal(C.prepareShot(q,shot),level);
  for(let i=0;i<=level;i++){const target=enemy();assert.deepEqual(C.projectileImpact(q,shot,target),{accepted:true,stop:i===level});assert.equal(C.projectileImpact(q,shot,target).accepted,false);pierceChecks++;}
  assert.deepEqual(C.projectileImpact(q,shot,enemy()),{accepted:false,stop:true});
 }
 const q=make(),oldShot=fire();C.prepareShot(q,oldShot);S.acquire(q,'piercing');assert(C.projectileImpact(q,oldShot,enemy()).stop);const newShot=fire();assert.equal(C.prepareShot(q,newShot),1);assert(!C.projectileImpact(q,newShot,enemy()).stop);
 // Run and mode isolation, including a stale enemy reference.
 const target=enemy();S.acquire(q,'flame-blade');q.spritesE.push(target);F.ignite(q,target,40);q._bmAdventure={stageIndex:4};C.initialize(q,true);assert.equal(F.burnSnapshot(q,target),null);assert.equal(C.prepareShot(q,fire()),0);q._bmMode='traditional';assert.equal(C.tickEffects(q,5,()=>assert.fail('legacy effect')),0);assert.deepEqual(C.projectileImpact(q,fire(),target),{accepted:true,stop:true});assert(!F.ignite(q,target,100));assert.equal(C.hitEnemy(q,target,sword()),1);
 return {burnChecks,frameRates:[30,60,120],noTickDelay:true,pause:true,duplicateEnemyReference:true,killOnce:true,summonedExcluded:true,fatalIndicator:true,pierceChecks,castSnapshot:true,runIsolation:true,traditionalIsolation:true};
}
function test(root=path.resolve(__dirname,'../..')){
 const result=unit(),c=require('../core/game-loader').createLoader(root)(2026,12,true);
 const native=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{
  BMAdventureMode.start(cena1);cena1.gameDefiner();
  const p=cena1.pc,[a,b]=cena1.spritesE;const initial=cena1.spritesE.length===2&&new Set(cena1.spritesE).size===2;
  p.imune=2;p.atingido=0;p.charStop=0;p.swCD=0;p.spCD=0;p.globalCD=0;p.direcao=2;
  BMAdventureSkills.acquire(cena1,'flame-blade');BMAdventureSkills.acquire(cena1,'piercing');
  // Real input handler and sword geometry, not a fake overlap predicate.
  a.x=p.x+80;a.y=p.y+80;b.x=p.x-100;b.y=p.y-60;
  input.comandos.espada.valor=1;p.comportar();input.comandos.espada.valor=0;
  const sword=cena1.spritesT.find(t=>t.props.modelo==='espada');CollisionSystem.swordPose(sword);const blade=CollisionSystem.box(sword,'attackBox'),hurt=CollisionSystem.swordHurtBox(a);a.x+=blade.x-hurt.x;a.y+=blade.y-hurt.y;a.imune=0;
  const startHp=a.vidas,overlap=a.colidiuCom(sword);cena1.checaColisao(1/60);const direct=startHp-a.vidas,burn=BMAdventureCombatEffects.burnSnapshot(cena1,a);
  // Allow the first periodic tick to finish an already-wounded enemy. The
  // regular collision and removal pipeline must remove it on that same tick.
  a.vidas=1;p.mana=20;cena1.toRemove.push(sword);cena1.removeSprites();
  cena1.checaColisao(1);const queued=a.vidas===0&&cena1.toRemove.includes(a);cena1.removeSprites();cena1.gameDefiner();
  const removed=!cena1.spritesE.includes(a)&&!cena1.estagio.sprites.includes(a)&&cena1.spriteCounter===cena1.estagio.sprites.length;
  const burnFatal=BMAdventureDamageNumbers.snapshot(cena1).some(n=>n.kind==='burn'&&n.text==='1'&&n.fatal),mana=p.mana;
  // Add a native enemy through the stage loader after the first death.
  const next=cena1.gamer.criarInimigo('diabinho',4,4);next.vidas=next.maxVidas=100;cena1.estagio.sprites.push(next);cena1.incluirInimigos();
  b.x=p.x+100;b.y=p.y+80;next.x=p.x-100;next.y=p.y+80;p.imune=2;p.atingido=0;p.charStop=0;p.spCD=0;p.globalCD=0;p.direcao=2;
  input.comandos.fireball.valor=1;p.comportar();input.comandos.fireball.valor=0;
  const shot=cena1.spritesT.find(t=>t.props.modelo==='fireball');if(!shot)throw Error('fireball ausente');
  // Align each enemy hurtbox with the actual projectile box; no bypass of intersects.
  function align(e){const box=CollisionSystem.box(shot),hurt=CollisionSystem.box(e,'hurtBox');e.x+=box.x-hurt.x;e.y+=box.y-hurt.y;e.imune=0;return e.colidiuCom(shot);}
  const overlap1=align(b),hp1=b.vidas;cena1.checaColisao(1/60);const first=hp1>b.vidas&&!cena1.toRemove.includes(shot)&&shot.imune===0;
  const after=b.vidas;b.imune=0;cena1.checaColisao(1/60);const once=b.vidas===after;
  b.x=p.x+100;b.y=p.y+100;shot.x+=64;const overlap2=align(next),hp2=next.vidas;cena1.checaColisao(1/60);const second=next.vidas<hp2&&cena1.toRemove.includes(shot);cena1.removeSprites();
  const stopped=!cena1.spritesT.includes(shot);return {initial,overlap,direct,burn:!!burn,queued,removed,burnFatal,mana,overlap1,overlap2,first,once,second,stopped};
 })()`,c)));
 for(const k of ['initial','overlap','burn','queued','removed','burnFatal','overlap1','overlap2','first','once','second','stopped'])assert(native[k],JSON.stringify(native));assert(native.direct>0);assert.equal(native.mana,20);return {...result,native};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
