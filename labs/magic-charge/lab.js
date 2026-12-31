/* Laboratory of the magic charge — the page itself: rooms, real Lyra, enemies and bosses, and the experimental rules put around the native fight.
 * Only magic-charge-lab.html loads this. Rules: model/AdventureMagicCharge and AdventureMagicImpact. Look: utils/AdventureMagicArt. */
(function(root){'use strict';
const Charge=root.BMAdventureMagicCharge,Impact=root.BMAdventureMagicImpact,Art=root.BMAdventureMagicArt,O=root.BMMagicLabOptions,S=root.BMMagicLabScenarios,Snd=root.BMMagicLabSounds,Z=32;
const IMAGES='labs/magic-charge/recursos/animations/',LABS=IMAGES;
let cfg=null,scene=null,art=null,sound=null,room=null,home=null,targets=[],clock=0,paused=false,queued=0,stale=true,Boss=null,N=null,boost=1,waiting=false;
let charge=Charge.create(),since=0,quiet=true,lastHurt=0,lastMap=null,casting=null,log=[],cost={n:0,ms:0,max:0,total:0},spent=0,demo=null,muteNative=false;
const M0=root.BMAdventureMode,Scn=()=>S.list[cfg.scene],native=()=>!!scene&&root.BMAdventureMode.active(scene)&&root.BMAdventureCombat.active(scene),directed=()=>!!room&&!room.boss&&root.BMAdventureMode.active(scene);
const skill=id=>root.BMAdventureSkills.snapshot(scene).find(d=>d.id===id)?.level??0,times=()=>O.timesOf(cfg),stages=()=>Charge.LEVELS[skill('focus')].stages;
const note=(type,o={})=>{log.push({t:+clock.toFixed(4),type,...o});if(log.length>300)log.shift();};
const say=event=>sound.play(cfg,event,clock);
const timed=f=>{const t=performance.now();try{return f();}finally{spent+=performance.now()-t;}};

/* ---- charge ---- */
function interrupt(reason){for(const e of Charge.cancel(charge,reason)){note('cancel',{reason});sound.stop(cfg,'start');sound.stop(cfg,'hold');say('cancel');if(scene.pc)art.cancel(scene.pc.x,scene.pc.y-9,charge.stage);}since=0;quiet=true;}
/* Around the native commands of Lyra. The shot itself leaves through them, with their cooldown, cost, origin and locks. */
function command(p,run){const k=input.comandos,s=scene,dt=s._bmTimingStep||0,orders=script(p,dt),keys=['esquerda','direita','cima','baixo','espada','fireball'],before=keys.map(n=>k[n].valor);
 if(orders)for(const n of keys)if(n in orders)k[n].valor=orders[n];if(orders?.face!==undefined&&p.charStop<=0)p.direcao=orders.face;
 try{const reach=stages(),held=!!k.fireball.valor;
  if(p.atingido>lastHurt+1e-9&&!(root.BMAdventureSkills.trait(s,'stunResistance')>=100))interrupt('dano');lastHurt=p.atingido;
  if(!reach){if(Charge.charging(charge))interrupt('habilidade');casting={stage:0};run.call(p);return;}
  const locked=p.charStop>0||p.globalCD>0,strikes=!!k.espada.valor&&!locked&&p.swCD<=0;if(strikes)interrupt('espada');
  const blocked=root.BMAdventureRefugeRuntime?.active(s)||root.BMAdventurePuzzleCombatIsolation?.blocksMagic(s);if(blocked)interrupt('sala sem magia');
  const events=Charge.step(charge,{held,dt,stages:reach,times:times(),free:!locked&&!strikes&&!blocked&&p.spCD<=0,mana:p.mana>=root.BMAdventureMana.cost(s)});since+=dt;let fire=null;
  for(const e of events){if(e.type==='start'){since=0;quiet=true;note('start');}
   else if(e.type==='stage'){since=0;sound.stop(cfg,'start');say('stage'+e.stage);note('stage',{stage:e.stage,after:+charge.time.toFixed(4)});if(e.stage===reach)say('hold');}
   else if(e.type==='empty'){say('empty');note('empty');}
   else if(e.type==='fire')fire=e.stage;}
  if(quiet&&charge.time!==null&&charge.stage===0&&charge.time>=Snd.START){quiet=false;say('start');}
  k.fireball.valor=fire===null?0:1;casting=fire===null?null:{stage:fire};if(fire!==null){sound.stop(cfg,'start');sound.stop(cfg,'hold');}run.call(p);
 }finally{casting=null;keys.forEach((n,i)=>k[n].valor=before[i]);if(cfg.cooldown==='curta'&&p.spCD>.45)p.spCD=.45;}}
/* A shot of Lyra receives its cast; the common one keeps the native drawing. */
function throwShot(t){const stage=casting?.stage??0,spec=Charge.SHOTS[stage],over=1+Number(cfg.over)/100;Impact.register(t,{cast:Impact.cast({over}),power:spec.power,blast:spec.blast,bonus:Impact.RULES.bonus[skill('piercing')]});
 const size=O.HITBOX[cfg.hit][stage];Object.assign(t,{_magic:{stage,size,over:over>1,born:{x:t.x,y:t.y},t:0}});if(cfg.wall==='acompanha')t.collisionBox={...t.collisionBox,w:size,h:size};
 const move=t.mover,draw=t.desenhar;t.mover=function(dt){this._magic.t+=dt;return move.call(this,dt);};
 t.desenhar=function(c){const m=this._magic;if(!stage){draw.call(this,c);if(m.over)timed(()=>{const {x,y}=place(this);art.overload(scene.ctx,x,y,m.t,0,this.opacity);});return;}
  timed(()=>art.shot(scene.ctx,{...place(this),dir:this.direcao,stage,t:m.t,gone:Math.hypot(this.x-m.born.x,this.y-m.born.y),over:m.over,alpha:this.opacity}));};
 art.flash(t.x,t.y,stage);note('shot',{stage,cast:Impact.of(t).cast.id,x:t.x,y:t.y,dir:t.direcao,mana:scene.pc.mana});}
const place=t=>({x:t.x-scene.cameraX,y:t.y-scene.cameraY});

/* ---- impacts ---- the engine seen by AdventureMagicImpact. */
const world={
 enemies:()=>scene.spritesE.filter(e=>!scene.toRemove.includes(e)),body:e=>CollisionSystem.box(e,'hurtBox'),
 touches(shot,e){const b=shot.collisionBox,a=shot._collisionSweep?.a,n=shot._magic.size,old=[b.w,b.h,a?.w,a?.h];b.w=b.h=n;if(a)a.w=a.h=n;try{return e.colidiuCom(shot);}finally{[b.w,b.h]=old;if(a)[,,a.w,a.h]=old;}},
 reachable:(e,shot)=>!e._bmWitchHidden&&CombatArena.canHit(scene,e,shot)&&(root.BMAdventurePuzzleCombatIsolation?.canHit(scene,shot)??true),
 immune:e=>!!root.BMAdventureShieldCounter?.magicImmune(scene,e),clear:(x,y,ex,ey)=>root.BMAdventureEruption.clearLine(scene.map,x,y,ex,ey),
 accept:(shot,e)=>root.BMAdventureCombat.projectileImpact(scene,shot,e),
 // The native formula, with the attack multiplied before Defense and a single rounding.
 hit(e,shot,factor){boost=factor;try{return root.BMAdventureCombat.hitEnemy(scene,e,shot);}finally{boost=1;}},
 block(e){muteNative=!!Snd.pick(cfg,'block');try{root.BMAdventureShieldCounter.magicBlock(scene,e);}finally{muteNative=false;}e.imune=Math.max(e.imune,Impact.RULES.grace);},
 death:e=>{scene.bmResolveEnemyDeath(e);note('death',{kind:e._bmAdventureEnemyKind??e.props?.modelo});},stop(shot){shot.imune=3;scene.toRemove.push(shot);},
 emit(e){const stage=e.shot._magic.stage,kind=e.e?._bmAdventureEnemyKind??(e.e?._bmBoss?cfg.scene:null);
  if(e.type==='block'){art.block(e.x,e.y,e.shot.direcao);say('block');note('block',{cast:e.cast.id,x:e.x,y:e.y});}
  else if(e.type==='direct'){note('direct',{cast:e.cast.id,x:e.x,y:e.y,damage:e.damage,factor:+e.factor.toFixed(3),order:e.order,kind,stop:e.stop,ex:e.e.x,ey:e.e.y});
   if(stage===0||stage===1&&!Snd.pick(cfg,'impact')||stage===2&&!Snd.pick(cfg,'blast'))scene.assets.play('explosion');else if(stage===1)say('impact');
   if(stage===0)scene.adicionar(new Animation({x:e.e.x,y:e.e.y,imagem:'explosion'}));else art.hit(e.x,e.y,stage);}
  else{art.blast(e.x,e.y,e.radius);say('blast');note('blast',{cast:e.cast.id,x:e.x,y:e.y,hits:e.hits.map(h=>({damage:h.damage,x:h.e.x,y:h.e.y}))});}}};
function impacts(s){Impact.watch();const mine=s.spritesT.filter(t=>t._magic);if(s.pc.vidas>0)for(const t of mine){if(s.toRemove.includes(t)||t._collisionExpired)continue;Impact.resolve(t,world);
  if(t._collisionWall&&!Impact.of(t).done&&!t._magic.ended){t._magic.ended=true;note('wall',{cast:Impact.of(t).cast.id,x:t.x,y:t.y,travel:Math.hypot(t.x-t._magic.born.x,t.y-t._magic.born.y)});if(t._magic.stage){art.wall(t.x,t.y,t._magic.stage);say('wall');}}}
 return mine;}

/* ---- demonstration ---- presses the same commands as the player. */
const WALK={lateral:[[0,-1],[0,1]],frente:[[1,0],[-1,0]],giro:[[1,0],[0,1],[-1,0],[0,-1]]},TAPS=[.05,.1,.15,.2];
function script(p,dt){if(cfg.auto==='0'&&cfg.walk==='manual')return null;const out={};
 if(cfg.walk!=='manual'){const list=WALK[cfg.walk],leg=cfg.walk==='giro'?.7:.9,[x,y]=list[Math.floor(clock/leg)%list.length];Object.assign(out,{esquerda:x<0?1:0,direita:x>0?1:0,cima:y<0?1:0,baixo:y>0?1:0});}
 if(cfg.auto==='0')return out;const D=demo??={n:0,t:0,hold:null,rest:0},t=times();D.rest-=dt;Object.assign(out,{fireball:0,espada:0});
 const free=p.spCD<=0&&p.globalCD<=0&&p.charStop<=0;
 if(D.hold===null){if(D.sword&&free&&D.rest<=0){out.espada=1;D.sword=false;D.rest=.5;return out;}if(!free||D.rest>0)return out;
  const kind={ciclo:['normal','menor','maxima'][D.n%3],cancelar:'cancelar',alternar:'menor',toques:'toque'}[cfg.auto]??cfg.auto;D.hold={normal:.1,menor:t[0]+.25,maxima:t[1]+.35,cancelar:t[0]+.4,toque:TAPS[D.n%4]}[kind];if(stages()===0)D.hold=.1;D.kind=kind;D.t=0;D.n++;}
 D.t+=dt;if(D.t<=D.hold){out.fireball=1;return out;}
 if(D.kind==='cancelar'){out.fireball=1;out.espada=1;}
 if(cfg.walk!=='giro')out.face=Number(cfg.dir);
 D.sword=cfg.auto==='alternar';D.hold=null;D.rest=cfg.cooldown==='curta'?.35:.5;return out;}

/* ---- rooms ---- */
const plain=()=>S.themes[cfg.theme].plain,framed=()=>directed()&&cfg.theme==='fortaleza';
function fixture(r){return root.BMAdventureAntechamberRuntime.fixture({matrix:r.matrix.map(l=>l.map(v=>v===S.WALL?S.WALL:0)),layout:r.layout,index:r.index,gateOf:()=>({phase:'closed',t:0,error:null})});}
function mountMap(r,at){const s=scene;for(const k of ['spritesE','spritesT','spritesTE','spritesXP','spritesO','spritesPoder','spritesEV','spritesTP','spritesSpike','toRemove'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;s.boss=null;
 s.estagio.mapa=s.map=new Grid({COLUMNS:r.columns,LINES:r.lines,SIZE:Z,assets:s.assets,m:r.matrix.map(l=>[...l])});home=at;Object.assign(s.pc,{...home,vx:0,vy:0,direcao:Number(cfg.dir),charStop:0,atingido:0,imune:0,swCD:0,globalCD:0,spCD:0});CollisionSystem.sync(s.pc,s.map);}
function spawn(){const C=root.BMAdventureEnemyCatalog,f=CollisionSystem.direction(Number(cfg.dir)),turn=(x,y)=>f.x?[x*f.x,y]:[y,x*f.y];
 for(const [i,d] of (Scn().foes??[]).entries()){const v=d.elite?root.BMAdventureElitePlan.catalog.find(o=>o.kind===d.kind):null,[x,y]=turn(d.x,d.y);
  const e=root.BMAdventureCombat.createEnemy(scene,{...C.stats(d.kind,1),x:5,y:5,slot:i,...(v?{variantId:v.id,variantClassification:'elite'}:{})});Object.assign(e,{x:home.x+x,y:home.y+y});CollisionSystem.sync(e,scene.map);if(d.dir!==undefined&&d.kind!=='necromante')e.direcao=d.dir;
  if(cfg.hp==='1')e.vidas=e.maxVidas=9999;targets.push(e);scene.estagio.sprites.push(e);}
 scene.incluirInimigos();}
function arena(){const C=root.BMAdventureEnemyCatalog,rect={x:12,y:4,w:8,h:7},door={x:11,y:7};root.BMAdventureArenaRuntime.mount(scene,{mapId:scene._bmAdventure.mapIndex,changes:[],rect,door,enemies:['ogro','diabinho','caveira'].map((k,i)=>({...C.stats(k,1),slot:i}))});}
function bossEnter(){const q=new URLSearchParams(location.search);q.set('bmBossId',Scn().boss);history.replaceState(null,'',location.pathname+'?'+q);const s=scene,run=s._bmAdventure;run.mapIndex=root.BMAdventureBossRooms.INDEX.arena;
 const boss=Boss.bossOf(s),r=root.BMAdventureBossRooms.room('arena',boss.arenas.fortaleza);room={...r,boss:true};mountMap(r,{x:12.5*Z,y:(r.lines-3)*Z});Boss.enter(s,'arena');const stage=()=>Boss.status(s)?.stage;
 for(let i=0;i<900&&stage()!=='combat';i++){Boss.step(s,.05);if(Boss.talking(s))Boss.feed(s,.05,{held:new Set(i%2?['back']:[]),any:false,focused:true});}
 const b=Boss.brain(s);if(!b)throw Error('Chefe não iniciado');targets=[b.e];force();}
const force=()=>{const b=Scn().boss&&Boss.brain(scene);if(b)b.force=Scn().attack&&!b.court?Scn().attack:null;};
function learn(){for(const [id,k] of [['focus','focus'],['piercing','pierce'],['vitality','vitality'],['quick-steps','steps'],['blade-mastery','mastery']])for(let i=0;i<Number(cfg[k]);i++)root.BMAdventureSkills.acquire(scene,id);const p=scene.pc;root.BMAdventureCombat.sync(scene);p.vidas=p.maxVidas;p.mana=root.BMAdventureMana.snapshot(scene).max;}
/* A new temporary partida each time: nothing of a fight reaches the next one. */
function enter(){const s=scene;clear('reinício');clock=0;demo=null;targets=[];log=[];sound.reset();sound.clearLog();root.BMAdventureDamageNumbers.clearForPhase(s);
 const q=O.address(cfg,location.search);q.delete('bmBossId');if(Scn().free){q.set('seed',cfg.seed);q.set('bmAdventureTheme',S.themes[cfg.theme].phase??'fortaleza');}else{q.delete('seed');q.set('bmAdventureTheme','fortaleza');}history.replaceState(null,'',location.pathname+'?'+q);
 room=null;waiting=!!Scn().free;planning(waiting);s.paused=false;M0.start(s);root.BMAdventureAionRuntime?.disqualify(s,'laboratório de carga mágica');
 if(!waiting){s._bmAdventure.roomId='magic-charge-lab';if(Scn().boss)bossEnter();else{s._bmAdventure.mapIndex=root.BMAdventureBossRooms.INDEX.arena;const r=S.room(cfg.scene,cfg.theme,root.BMAdventureBossRooms);room={...r,fixture:fixture(r)};mountMap(r,{x:S.HOME.x*Z,y:S.HOME.y*Z});if(Number(cfg.dir)!==2&&Scn().foes){const f=CollisionSystem.direction(Number(cfg.dir));home={x:(12.5-f.x*5)*Z,y:(7.5-f.y*3.5)*Z};Object.assign(s.pc,home);CollisionSystem.sync(s.pc,s.map);}spawn();if(Scn().arena)arena();}
  learn();root.BMAdventureMode.updateCamera(s);}
 lastMap=s.map;}
function clear(reason){interrupt(reason);charge=Charge.create();charge.armed=false;Impact.reset();art.clear();lastHurt=0;}
/* Free fight: the antechamber of the real phase opens by itself when it is ready; Lyra is taken through it. */
function arrive(){const s=scene,st=M0.phaseStatus(s);if(!st?.preparation){learn();waiting=false;note('fase',{seed:cfg.seed});return;}if(root.BMAdventureAntechamberRuntime.status(s)?.phase==='open'&&!M0.transitionActive(s)){const g=root.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*Z,y:(g.y+.6)*Z});CollisionSystem.sync(s.pc,s.map);}}
let planning=()=>{};

/* ---- frame ---- */
const layer={x:-99,y:-99,w:0,h:0,props:{tipo:'boom'},mover(){},comportar(){},colidiuCom:()=>false,desenhar(){timed(()=>art.draw(scene.ctx,scene.cameraX,scene.cameraY));}};
function onLyra(front){if(charge.time===null)return;const p=scene.pc,s=scene,w=s.w/2,h=s.h/2,t=times(),reach=stages(),st=charge.stage,from=st?t[st-1]:0,next=st>=reach?1:Math.min(1,(charge.time-from)/(t[st]-from));
 const x=w+Math.round(p.x-w)-s.cameraX,y=h+Math.round(p.y-h)-s.cameraY;timed(()=>art.charge(s.ctx,{x,y,dir:p.direcao,frame:p.vx===0&&p.vy===0?1:Math.floor(p.frame)%3},{time:charge.time,stage:st,stages:reach,next,since},front));}
function simulate(dt,step){clock+=dt;spent=0;const s=scene,began=performance.now(),p=s.pc;if(cfg.still==='1')s.bmEnemyShouldAct=()=>false;else delete s.bmEnemyShouldAct;
 timed(()=>art.step(dt));if(waiting)arrive();if(cfg.life==='1'&&p.vidas>0)p.vidas=p.maxVidas;if(cfg.mana==='1')p.mana=root.BMAdventureMana.snapshot(s).max;if(cfg.hp==='1'&&!Scn().boss)for(const e of targets)if(e.vidas>0)e.vidas=e.maxVidas;
 if(!s.spritesXP.includes(layer)){layer.scene=s;s.spritesXP.push(layer);}
 if(s.paused)interrupt('pausa');if(root.BMAbyss?.isFalling(p))interrupt('queda');if(!(p.vidas>0))interrupt('morte');
 step.call(s,dt);if(s.map!==lastMap){lastMap=s.map;interrupt('troca de mapa');Impact.reset();art.clear();}if(cfg.hp==='1'&&Scn().boss){const b=Boss.brain(s);if(b&&b.e.vidas>0&&Boss.status(s)?.stage==='combat'){b.e.vidas=b.e.maxVidas;b.seen=b.e.vidas;}}if(Scn().attack)force();
 const total=performance.now()-began;cost.n++;cost.ms+=spent;cost.total+=total;cost.max=Math.max(cost.max,spent);api.onframe?.();}

/* ---- commands of the panel ---- */
const apply=()=>{art.set({charge:cfg.charge,palette:cfg.palette,power:Number(cfg.power),projectile:cfg.projectile,size:cfg.size,explosion:cfg.explosion,time:Number(cfg.time)});art.prepare();sound.prepare(cfg);scale();};
function scale(){const c=scene.ctx.canvas,k=Number(cfg.scale);Object.assign(c.style,{width:k>1?c.width*k+'px':'',height:k>1?c.height*k+'px':'',imageRendering:'pixelated'});}
function set(values){const old=cfg;cfg=O.choose(cfg,values);const q=O.address(cfg,location.search);history.replaceState(null,'',location.pathname+'?'+q);apply();if(Object.keys(O.options).some(k=>O.options[k].mount&&old[k]!==cfg[k])||'dir' in values)enter();if(old.auto!==cfg.auto)demo=null;stale=true;api.onset?.();}
/* Blows on Lyra through the native routines, to see what each one does to the charge. */
const blows={golpe(){const p=scene.pc;if(p.imune>0)return;root.BMAdventureCombat.contact(scene,targets[0]??{_bmAdventureContactDamage:20});p.imune=2;p.atingido=.3;scene.assets.play('damage');note('golpe');},
 queimadura(){root.BMAdventureStatusSystem.apply(scene,scene.pc,'burn',{intensity:6,source:{owner:'enemy',id:'lab'}});note('queimadura');},
 empurrao(){CollisionSystem.axis(scene.pc,scene.map,-28,'x');note('empurrão');},
 pocao(){const I=root.BMAdventureConsumables,item=I.createPickup('hp-potion',0,0);if(cfg.life==='1')scene.pc.vidas=Math.max(1,scene.pc.maxVidas-30);if(scene.inventory.collect(scene,item))I.useSelected(scene);},
 semMana(){set({mana:'0'});scene.pc.mana=0;}};

function boot(s){scene=s;cfg=O.config(location.search);N=root.BMAdventureCombat;Boss=root.BMAdventureBossRuntime;sound=Snd.create(s.assets);const G=root.BMAdventureAttributePreview,I=root.BMAdventureConsumables,L=root.BMAdventurePlanningLifecycle;
 const names=new Set(Object.values(Art.clips).map(c=>c.sheet));for(const n of names)if(!s.assets.img('magic-lab:'+n))s.assets.loadImage('magic-lab:'+n,LABS+n+'.png');
 const pose=(dir,f)=>({img:s.assets.img('hero'),x:s.pc.imgX*144+f*48,y:s.pc.imgY*192+dir*48+1,w:48,h:47});
 art=Art.create({image:n=>s.assets.img('magic-lab:'+n)??s.assets.img(n),pose});
 planning=real=>{root.BMAdventurePlanningLifecycle=real?L:{...L,start:()=>true};};
 const again=()=>{if(cfg)setTimeout(enter);return M0.start(s);};
 root.BMAdventureMode=Object.freeze({...M0,start:again,restart:again,stepPhase:x=>room?false:M0.stepPhase(x),drawPhase:x=>room?true:M0.drawPhase(x)});
 root.BMAdventureBossRuntime=Object.freeze({...Boss,room:x=>directed()?framed()?room.fixture.sealed||room.fixture.masonry:null:Boss.room(x),source:x=>directed()?framed()?room.fixture.source(x):null:Boss.source(x),descriptor:(x,i)=>directed()?{id:room.id,role:'boss-arena',columns:room.columns,lines:room.lines,start:home,walls:[],exit:null,portals:[],generated:false,room}:Boss.descriptor(x,i),portals:(x,a)=>directed()?[]:Boss.portals(x,a),debug(x){Boss.debug(x);if(native()&&cfg.diag==='1')root.BMMagicLabDiagnostics.draw(x,api);}});
 // The directed rooms are outside the planned maps: what falls there is native, but does not enter the history of rewards of a phase.
 const W=root.BMAdventureRewardRuntime;root.BMAdventureRewardRuntime=Object.freeze({...W,tagDrop:(...v)=>directed()?undefined:W.tagDrop(...v),createPuzzleItems:(x,f,a,b,...v)=>directed()?[x.gamer.criarPoder('heart',a,b)]:W.createPuzzleItems(x,f,a,b,...v)});
 // The attack of one hit is multiplied where the native formula reads it.
 root.BMAdventureAttributePreview=Object.freeze({...G,value:(x,id)=>G.value(x,id)*(id==='magicAttack'?boost:1)});
 const used=f=>function(...a){const r=f(...a);if(r&&native())interrupt('consumível');return r;};root.BMAdventureConsumables=Object.freeze({...I,use:used(I.use),useSelected:used(I.useSelected)});
 const add=s.adicionar,step=s.passo,hits=s.checaColisao,map=s.desenharMapa,play=s.assets.play;
 s.adicionar=function(e){if(e?.props?.tipo==='pc'&&!e._magicLab){e._magicLab=true;const act=e.comportar,draw=e.desenhar;e.comportar=function(){return native()?command(this,act):act.call(this);};e.desenhar=function(c){if(!native())return draw.call(this,c);onLyra(false);draw.call(this,c);onLyra(true);};}
  if(e?.props?.modelo==='fireball'&&e.props.tipo==='tiro'&&native())throwShot(e);return add.call(this,e);};
 // The native loop never sees these shots: the order along the trajectory, the cast and the shield are the experiment.
 s.checaColisao=function(dt){if(!native())return hits.call(this,dt);const mine=timed(()=>impacts(this)),old=mine.map(t=>t.imune);for(const t of mine)t.imune=1;try{return hits.call(this,dt);}finally{mine.forEach((t,i)=>t.imune=old[i]);}};
 s.assets.play=function(key,...a){if(key==='shot'&&casting?.stage&&native()&&Snd.pick(cfg,'shot'+casting.stage)){say('shot'+casting.stage);return;}if(muteNative&&key==='sword3')return;if(cfg.volume==='0'&&['shot','explosion','sword','sword2','sword3'].includes(key))return;if(!String(key).startsWith('magic-lab:'))sound.note({t:clock,native:key,volume:a[0]??1,rate:a[1]??1});return play.call(this,key,...a);};
 s.desenharMapa=function(){const p=plain();if(!directed()||!p)return map.call(this);const c=this.ctx,m=this.map;c.fillStyle='#15171e';c.fillRect(0,0,this.w,this.h);for(let x=0;x<m.COLUMNS;x++)for(let y=0;y<m.LINES;y++){const v=Number(m.cells[x][y].tipo);c.fillStyle=v>=6?'#3b4050':p[(x+y)%2];c.fillRect(x*Z-this.cameraX,y*Z-this.cameraY,Z,Z);}};
 s.passo=function(dt){if(!cfg||!root.BMAdventureMode.active(s))return step.call(this,dt);if(paused&&!queued){if(stale)this.bmRenderFrame();stale=false;return;}if(paused){queued--;stale=true;}simulate((paused?1/60:dt)*Number(cfg.speed),step);};
 addEventListener('blur',()=>interrupt('perda de foco'));addEventListener('gamepaddisconnected',()=>interrupt('controle desconectado'));
 // The pause menu stops calling the scene, so the charge is let go at the moment the game is paused.
 let held=!!s.paused;Object.defineProperty(s,'paused',{configurable:true,enumerable:true,get:()=>held,set(v){held=v;if(v)interrupt('pausa');}});
 s.paused=true;const wait=()=>{if(s.assets.progresso()<100)return requestAnimationFrame(wait);s.paused=false;enter();apply();root.BMMagicLabPanel?.open(api);root.__labReady=true;};requestAnimationFrame(wait);}
const api={boot,set,enter,interrupt,blows,options:O,sounds:Snd,scenarios:S,onframe:null,onset:null,
 pause(v=!paused){paused=v;return paused;},frame(){paused=true;queued++;},get cfg(){return cfg;},get scene(){return scene;},get art(){return art;},get sound(){return sound;},get log(){return log;},get charge(){return charge;},get clock(){return clock;},get targets(){return targets;},get paused(){return paused;},times,stages,skill,
 cost(reset=false){const r={frames:cost.n,mean:cost.ms/Math.max(1,cost.n),max:cost.max,total:cost.total/Math.max(1,cost.n)};if(reset)cost={n:0,ms:0,max:0,total:0};return r;}};
root.BMMagicLab=api;})(globalThis);
