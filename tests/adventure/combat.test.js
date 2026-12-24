'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const C=require('../../model/AdventureCombat'),N=require('../../utils/AdventureDamageNumbers'),A=require('../../model/AdventureAttributePreview'),E=require('../../model/AdventureEquipment'),S=require('../../model/AdventureSkills'),H=require('../../utils/AdventureHUD');
globalThis.location={search:'?bmAdventureEquipment=demo'}; // fixed offers are debug-only test data
const scene=()=>({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true,seed:2026},pc:{vidas:7,maxVidas:7,x:288,y:192,mana:20,maxMana:50}});
function unit(){const s=scene();assert(!C.active(s));assert(C.initialize(s,true));assert.equal(s.pc.vidas,105);assert.equal(H.snapshot(s).hp,105);let sum=0;for(let i=0;i<=10000;i++){let d=C.roll(29,i/10000);assert(d>=29*.85-1e-9&&d<=29*1.15+1e-9);sum+=d;}assert(Math.abs(sum/10001-29)<1e-9);
 const e={vidas:100,maxVidas:100,x:100,y:100,props:{},_bmAdventureDefense:20};const damage=C.hitEnemy(s,e,{props:{modelo:'espada'}});assert(damage>=21&&damage<=28);assert.equal(e.vidas,100-damage);assert.equal(s.pc.mana,20);assert.equal(N.snapshot(s)[0].text,String(damage));
 const m=C.hitEnemy(s,e,{props:{modelo:'fireball'}});assert(m>=16&&m<=22);assert.equal(N.snapshot(s).at(-1).kind,'magic');assert.equal(s.pc.mana,20);
 e.vidas=1;assert.equal(C.hitEnemy(s,e,{props:{modelo:'espada'}}),1);assert.equal(s.pc.mana,20);assert.equal(C.hitEnemy(s,e,{props:{modelo:'espada'}}),0);assert.equal(s.pc.mana,20);e.vidas=1;e.props.summoned=true;C.hitEnemy(s,e,{props:{modelo:'fireball'}});assert.equal(s.pc.mana,20);
 assert.equal(C.contact(s,{_bmAdventureContactDamage:20}),17);assert.equal(s.pc.vidas,88);assert.equal(H.snapshot(s).hp,88);assert.equal(C.heal(s),15);assert.equal(C.heal(s,true),2);assert.equal(C.heal(s),0);
 assert(A.allocate(s,'hp'));assert.deepEqual([s.pc.vidas,s.pc.maxVidas],[105,110]);assert(C.heal(s,true));assert(A.reset(s));assert.deepEqual([s.pc.vidas,s.pc.maxVidas],[105,105]);assert(S.acquire(s,'vitality'));assert.deepEqual([s.pc.vidas,s.pc.maxVidas],[105,110]);assert(E.replace(s,E.available(s).find(x=>x.item.slot==='body')));assert.deepEqual([s.pc.vidas,s.pc.maxVidas],[105,107]);
 assert.equal(C.speed(s,135),148.5);assert.equal(C.swordInterval(s,.5),.5/1.2);assert.equal(C.magicCooldown(s,2),2.375);s.ctx={save(){},restore(){},setTransform(){},strokeText(){},fillText(){}};s.assets={img:()=>null};N.draw(s);const count=N.snapshot(s).length;N.update(s,.4);assert.equal(N.snapshot(s).length,count);s.paused=true;N.update(s,2);assert.equal(N.snapshot(s).length,count);s.paused=false;N.update(s,.71);assert.equal(N.snapshot(s).length,0);
 const q=scene();C.initialize(q,true);q.pc.vidas=1;assert.equal(C.contact(q,{}),1);assert.equal(q.pc.vidas,0);assert.equal(C.heal(q,true),0);q._bmAdventure={stageIndex:4,attributePointsDemo:true};assert(!C.active(q));assert.equal(N.snapshot(q).length,0);q._bmMode='traditional';q.pc.vidas=7;C.contact(q,{});assert.equal(q.pc.vidas,6);assert.equal(C.speed(q,135),135);assert.equal(C.magicCooldown(q,2),2);
 const pixels=new Uint8ClampedArray([255,255,255,255,128,128,128,127,0,0,0,255,90,40,70,0]);N.tint(pixels,[255,86,86]);assert.deepEqual([...pixels],[255,86,86,255,128,43,43,127,0,0,0,255,90,13,24,0]);for(let i=0;i<10;i++)assert.deepEqual(N.glyph(String(i),364,216),[i*28,144,28,36]);assert.deepEqual(N.glyph('+',364,216),[308,180,28,36]);
 let canvases=0,readbacks=0;const img={width:364,height:216};const make=()=>{canvases++;return {getContext:()=>({drawImage(){},getImageData(){readbacks++;return {data:new Uint8ClampedArray([255,255,255,255])}},putImageData(){}})}};const a=N.atlases(img,make);assert.equal(Object.keys(a).length,8);assert(a.eruption);assert.strictEqual(N.atlases(img,make),a);assert.equal(canvases,8);assert.equal(readbacks,7);
 // Fatal hits at melee distance: keep the lethal value even after the target
 // is deleted, and an explicit mana pickup cannot hide the damage.
 function disjoint(items){for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=N.bounds(items[i]),b=N.bounds(items[j]);assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,JSON.stringify({a,b,items}));}}
 const lethal=scene();C.initialize(lethal,true);const victim={x:lethal.pc.x+8,y:lethal.pc.y,vidas:1,props:{}};
 assert.equal(C.hitEnemy(lethal,victim,{props:{modelo:'espada'}}),1);assert.equal(victim.vidas,0);assert.equal(lethal.pc.mana,20);assert.equal(C.recoverMana(lethal,4),4);
 const values=N.snapshot(lethal);assert.deepEqual(values.map(v=>[v.kind,v.text]),[['physical','1'],['mana','+4']]);disjoint(values);
 victim.x=9999;victim.y=9999;assert.deepEqual(N.snapshot(lethal),values);N.update(lethal,.2);disjoint(N.snapshot(lethal));
 const victim2={x:lethal.pc.x+8,y:lethal.pc.y,vidas:2,props:{}};assert.equal(C.hitEnemy(lethal,victim2,{props:{modelo:'fireball'}}),2);assert.equal(lethal.pc.mana,24);assert.equal(C.recoverMana(lethal,3),3);assert.deepEqual(N.snapshot(lethal).slice(-2).map(v=>[v.kind,v.text]),[['magic','2'],['mana','+3']]);
 for(let i=0;i<8;i++)N.emit(lethal,lethal.pc,i+10,i%2?'received':'heal');disjoint(N.snapshot(lethal));N.update(lethal,.2);disjoint(N.snapshot(lethal));
 const paints=[];lethal.ctx={save(){},restore(){},setTransform(){},strokeText(){},fillText(t){paints.push(t)}};lethal.assets={img:()=>null};N.draw(lethal);assert.equal(paints.length,N.snapshot(lethal).length);assert(paints.indexOf('+4')<paints.indexOf('1'));assert(paints.indexOf('+3')<paints.indexOf('2'));
 N.update(lethal,1.11);assert.equal(N.snapshot(lethal).length,0);
 // No mana indicator at full mana; a fatal hit must still appear. The first
 // visible frame cannot be lost even when rendering is delayed.
 const full=scene();C.initialize(full,true);full.pc.mana=50;
 const target={x:full.pc.x,y:full.pc.y,vidas:1,props:{}};
 C.hitEnemy(full,target,{props:{modelo:'fireball'}});assert.deepEqual(N.snapshot(full).map(v=>[v.kind,v.text,v.fatal]),[['magic','1',true]]);
 N.update(full,2);assert.equal(N.snapshot(full)[0].age,0);
 full.w=860;full.h=640;full.cameraX=-142;full.cameraY=-128;target.x=9999;
 const seen=[];full.ctx={globalCompositeOperation:'destination-out',filter:'opacity(0)',save(){},restore(){},setTransform(){},strokeText(){},fillText(t,x,y){seen.push({t,x,y,alpha:this.globalAlpha,composition:this.globalCompositeOperation,filter:this.filter})}};full.assets={img:()=>null};
 N.draw(full);assert.equal(seen.length,1);assert.equal(seen[0].t,'1');assert.equal(seen[0].alpha,1);assert.equal(seen[0].composition,'source-over');assert.equal(seen[0].filter,'none');assert(N.snapshot(full)[0].painted);
 N.update(full,1.09);assert.equal(N.snapshot(full).length,1);N.update(full,.02);assert.equal(N.snapshot(full).length,0);
 // Bitmap path: ensure actual drawImage calls occur, not just queued values.
 const bit=scene();C.initialize(bit,true);bit.pc.mana=50;bit.w=860;bit.h=640;
 const calls=[];const oldDoc=global.document;global.document={createElement:make};
 try{bit.assets={img:()=>img};bit.ctx={save(){},restore(){},setTransform(){},drawImage(...args){calls.push(args)}};C.hitEnemy(bit,{x:200,y:200,vidas:12,props:{}},{props:{modelo:'espada'}});N.draw(bit);assert.equal(calls.length,2);assert(N.snapshot(bit)[0].painted);assert.equal(calls[0][1],28);assert.equal(calls[1][1],56);}finally{if(oldDoc===undefined)delete global.document;else global.document=oldDoc;}

 // The final render pass must run after any later HUD/tutorial paint, exactly
 // once per queued frame; no rendering in pause or on an unqueued frame.
 const pass=scene();C.initialize(pass,true);pass.assets={img:()=>null};pass.w=860;pass.h=640;
 const order=[];pass.ctx={save(){},restore(){},setTransform(){},strokeText(){},fillText(t){order.push(t)}};
 N.emit(pass,pass.pc,6,'physical',{fatal:true});N.beginFrame(pass);N.schedule(pass);order.push('later-paint');assert(N.finishFrame(pass));assert.deepEqual(order,['later-paint','6']);assert(!N.finishFrame(pass));
 N.beginFrame(pass);N.schedule(pass);pass.paused=true;assert(!N.finishFrame(pass));pass.paused=false;assert(!N.finishFrame(pass));
 N.beginFrame(pass);N.schedule(pass);N.beginFrame(pass);assert(!N.finishFrame(pass));
 assert.equal(N.bounds(N.snapshot(pass)[0]).h,24);N.update(pass,.81);assert.equal(N.snapshot(pass).length,1);N.update(pass,.3);assert.equal(N.snapshot(pass).length,0);
 assert.equal(N.changedPixels(new Uint8ClampedArray([1,2,3,255,0,0,0,0]),new Uint8ClampedArray([2,2,3,255,0,0,0,0])),1);assert.equal(N.changedPixels(null,new Uint8ClampedArray(4)),null);
 // The stage list and runtime list must not register the same enemy twice.
 const loading=scene();C.initialize(loading,true);loading.estagio={sprites:[]};loading.spritesE=[];loading.spriteCounter=0;
 loading.gamer={criarInimigo:(kind,x,y)=>({x:x*32+16,y:y*32+16,props:{tipo:'npc'},kind})};
 loading.adicionar=function(e){this.spritesE.push(e);};
 loading.incluirInimigos=function(){while(this.spriteCounter<this.estagio.sprites.length){const e=this.estagio.sprites[this.spriteCounter];this.adicionar(e);this.spriteCounter++;}};
 assert(C.spawnExperimentalEnemies(loading));assert.equal(loading.spriteCounter,2);loading.incluirInimigos();loading.incluirInimigos();
 assert.equal(loading.spritesE.length,2);assert.equal(new Set(loading.spritesE).size,2);assert(!C.spawnExperimentalEnemies(loading));
 const dead=loading.spritesE[0],survivor=loading.spritesE[1];dead.vidas=1;
 loading.spritesE.push(dead); // defensive cleanup of a previously duplicated reference
 assert.equal(C.hitEnemy(loading,dead,{props:{modelo:'espada'}}),1);assert.equal(C.hitEnemy(loading,dead,{props:{modelo:'espada'}}),0);
 assert(C.removeEnemy(loading,dead));assert.deepEqual(loading.spritesE,[survivor]);assert.deepEqual(loading.estagio.sprites,[survivor]);assert.equal(loading.spriteCounter,1);
 const newEnemy=loading.gamer.criarInimigo('diabinho',3,3);loading.estagio.sprites.push(newEnemy);loading.incluirInimigos();assert.deepEqual(loading.spritesE,[survivor,newEnemy]);
 loading._bmMode='traditional';assert(!C.removeEnemy(loading,survivor));assert.deepEqual(loading.spritesE,[survivor,newEnemy]);
 return {uniqueStageRegistration:true,deadReferencesRemoved:true,stageCursorAligned:true,rollChecks:10001,mean:sum/10001,hitAndDefense:true,actualHp:true,noAutomaticMana:true,summonKillExcluded:true,capacityNoFreeHeal:true,traditionalIsolation:true,bitmapGlyphs:11,palettes:8,cache:true,alphaPreserved:true,simulationTime:true,fatalNumberPersistent:true,explicitManaIndicator:true,noOverlap:true,damagePaintPriority:true,fullManaFatal:true,delayedFirstDraw:true,canvasStateIsolation:true,bitmapDrawCalls:true,finalPass:true,pauseIsolation:true,fatalVisibility:true,pixelDifference:true};}
function test(root=path.resolve(__dirname,'../..')){
 const result=unit();
 const c=require('../core/game-loader').createLoader(root)(2026,12,true);
 const data=vm.runInContext(`(()=>{
  BMAdventureMode.start(cena1);
  if(!BMAdventureCombat.active(cena1))throw Error("Combate não iniciado automaticamente");
  // Reproduce actual startup: the old test skipped the stage loader and missed duplicates.
  cena1.gameDefiner();cena1.gameDefiner();
  const uniqueSpawn=cena1.spritesE.length===2&&new Set(cena1.spritesE).size===2&&cena1.spriteCounter===cena1.estagio.sprites.length;
  const p=cena1.pc,e=cena1.spritesE[0],initial=[p.vidas,p.maxVidas,cena1.spritesE.length];
  // Exercise the original collision path, including contact and invulnerability.
  e.x=p.x;e.y=p.y;const original=p.vidas;p.imune=0;
  cena1.checaColisao(1/60);const contact=original-p.vidas,again=p.vidas;
  cena1.checaColisao(1/60);const immunity=again===p.vidas;
  // Use the actual input handler to spawn a sword; swordPose recomputes its
  // world position from the player's hand, so relocating the sword is invalid.
  e.x=p.x+80;e.y=p.y+80;p.imune=2;p.atingido=0;p.charStop=0;p.swCD=0;p.globalCD=0;p.direcao=2;
  input.comandos.espada.valor=1;p.comportar();input.comandos.espada.valor=0;
  const sword=cena1.spritesT.find(t=>t.props.modelo==='espada');
  if(!sword||!CollisionSystem.swordPose(sword))throw Error('Espada nativa não criada ou sem pose');
  sword.imune=0;e.imune=0;
  const blade=CollisionSystem.box(sword,'attackBox');
  const old=e.vidas;
  const outside=!e.colidiuCom(sword);
  cena1.checaColisao(1/60);const miss=e.vidas===old&&!sword._hitEnemies?.has(e);
  const target=CollisionSystem.swordHurtBox(e);
  e.x+=blade.x-target.x;e.y+=blade.y-target.y;
  const overlaps=e.colidiuCom(sword);
  if(!overlaps)throw Error('Alvo fora da hitbox nativa: '+JSON.stringify({blade,target:CollisionSystem.swordHurtBox(e)}));
  cena1.checaColisao(1/60);const hit=old-e.vidas,repeated=e.vidas;
  // Clear hit immunity so this exercises the one-hit-per-swing guard itself.
  e.imune=0;cena1.checaColisao(1/60);
  const noDuplicate=repeated===e.vidas&&sword._hitEnemies?.has(e)===true;
  const numbers=BMAdventureDamageNumbers.snapshot(cena1).map(x=>x.kind),hud=BMAdventureHUD.snapshot(cena1).hp;
  // Verify actual movement, not just the formula: the native collision cap
  // must honor Adventure's speed bonus without changing the base speed.
  const base=p.standardSpd;p.charStop=0;p.atingido=0;p.vx=base*2;p.vy=0;
  const x=p.x;CollisionSystem.move(p,.1);const distance=p.x-x;
  const expected=BMAdventureCombat.speed(cena1,base)*.1;
  const basePreserved=p.standardSpd===base;
  // Same native limiter in the traditional configuration must remain unchanged.
  const mode=cena1._bmMode;cena1._bmMode='traditional';p.vx=base*2;p.vy=0;
  const tx=p.x;CollisionSystem.move(p,.1);const traditionalDistance=p.x-tx;cena1._bmMode=mode;
  // A second native enemy, killed by the existing swing after repositioning
  // the target to the real blade. Never replace intersects with a stub.
  const victim=cena1.spritesE.find(v=>v!==e);e.x=p.x+100;e.y=p.y+100;
  victim.vidas=1;victim.imune=0;p.imune=2;p.mana=20;
  const liveCount=cena1.spritesE.length;cena1.adicionar(victim);const duplicateRejected=cena1.spritesE.length===liveCount;
  // Simulate a stale duplicate from a prior registration; cleanup must remove both.
  cena1.spritesE.push(victim);
  CollisionSystem.swordPose(sword);const lastBlade=CollisionSystem.box(sword,'attackBox'),hurt=CollisionSystem.swordHurtBox(victim);
  victim.x+=lastBlade.x-hurt.x;victim.y+=lastBlade.y-hurt.y;
  const nativeOverlap=victim.colidiuCom(sword),numberCount=BMAdventureDamageNumbers.snapshot(cena1).length;
  cena1.checaColisao(1/60);const killed=victim.vidas===0&&cena1.toRemove.includes(victim);cena1.removeSprites();
  cena1.gameDefiner();
  const removed=!cena1.spritesE.includes(victim)&&!cena1.estagio.sprites.includes(victim)&&cena1.spritesE.length===1;
  const cursorAligned=cena1.spriteCounter===cena1.estagio.sprites.length;
  const beforeRecheck=BMAdventureDamageNumbers.snapshot(cena1).length,manaAfterKill=p.mana;
  cena1.checaColisao(1/60);cena1.removeSprites();
  const noGhostHit=BMAdventureDamageNumbers.snapshot(cena1).length===beforeRecheck&&p.mana===manaAfterKill;
  const fatalNumbers=BMAdventureDamageNumbers.snapshot(cena1).slice(numberCount).map(v=>[v.kind,v.text]);
  return {uniqueSpawn,duplicateRejected,cursorAligned,noGhostHit,initial,contact,immunity,outside,miss,overlaps,hit,noDuplicate,numbers,hud,current:p.vidas,distance,expected,basePreserved,traditionalDistance,traditionalExpected:base*.1,nativeOverlap,killed,removed,fatalNumbers};
 })()`,c);
 const v=JSON.parse(JSON.stringify(data));
 assert(v.uniqueSpawn&&v.duplicateRejected&&v.cursorAligned&&v.noGhostHit,JSON.stringify(v));
 assert.deepEqual(v.initial,[105,105,2]);assert.equal(v.contact,14);assert(v.immunity);
 assert(v.outside&&v.miss&&v.overlaps,JSON.stringify(v));
 assert(v.hit>=23&&v.hit<=32,JSON.stringify(v));assert(v.noDuplicate,JSON.stringify(v));
 assert(v.numbers.includes('received')&&v.numbers.includes('physical'));assert.equal(v.hud,v.current);
 assert(Math.abs(v.distance-v.expected)<1e-7&&v.basePreserved,JSON.stringify(v));
 assert(Math.abs(v.traditionalDistance-v.traditionalExpected)<1e-7,JSON.stringify(v));
 assert(v.nativeOverlap&&v.killed&&v.removed,JSON.stringify(v));assert.deepEqual(v.fatalNumbers,[['physical','1']]);
 return {...result,native:v};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
