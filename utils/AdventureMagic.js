/* BM_MAGIC_V1 — the magic of Lyra in the Adventure: button, shots, impacts, look and sound around the rules of AdventureMagicCharge and
 * AdventureMagicImpact. Without Concentração II the button stays native. Whoever throws several shots at once (AdventureConvergence) gives the
 * same cast to launch(), and its own voice: look and sound of what these shots do. Whatever fails in the drawing turns the drawing off and nothing else. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureMagicCharge'):root.BMAdventureMagicCharge,common?require('../model/AdventureMagicImpact'):root.BMAdventureMagicImpact,common?require('./AdventureMagicArt'):root.BMAdventureMagicArt);if(common)module.exports=api;else root.BMAdventureMagic=api;})(globalThis,function(root,Charge,Impact,Art){'use strict';
// Approved look, of the many that AdventureMagicArt knows.
const LOOK=Object.freeze({charge:'E',palette:'B',power:3,projectile:'aderente',size:'100-125-150',explosion:'C',time:.35});
// Approved sounds: [key, volume, rate]. The common shot and its impact keep the sounds of the game.
const SOUNDS=Object.freeze({start:['magicRaise2',.26],stage1:['magicIce3',.48],stage2:['magicFlash2',.5],shot1:['magicShot3',.5,1.15],shot2:['magicSkill2',.55],impact:['magicIce2',.4],blast:['magicExplosion1',.55,1.1],wall:['magicEvasion1',.3],block:['magicParry',.55],cancel:['magicCancel1',.4],empty:['magicBuzzer1',.25]});
const START=.25,GAP=.07; // a tap makes no sound of charge; two equal sounds almost together are one
const REFUSAL=.25;
let art=null,off=false,charge=Charge.create(),since=0,quiet=true,hurt=0,lava=false,refused=false,refusal=0,ran=false,clock=0,scene=null,map=null,seen=null,last=new Map(),blasts=[];
const active=s=>!!s&&root.BMAdventureCombat.active(s),level=(s,id)=>root.BMAdventureSkills.snapshot(s).find(d=>d.id===id)?.level??0,reachOf=s=>Charge.LEVELS[level(s,'focus')].stages,timesOf=s=>Charge.TIMES.map(t=>t*root.BMAdventureCombat.magicPace(s));
const note=(type,o)=>seen?.({type,t:clock,...o});
const draw=f=>{if(off||!art)return false;try{f(art);return true;}catch(e){off=true;console.warn('Efeitos da magia desligados:',e);return false;}};
/* Once, at the loading screen: every picture is made before the first shot. */
function warm(assets){if(art||off)return;try{const a=Art.create({image:n=>assets.img(n)});a.set(LOOK);a.prepare();art=a;}catch(e){off=true;console.warn('Efeitos da magia desligados:',e);}}

/* ---- sound ---- */
function say(event){const [key,volume,rate=1]=SOUNDS[event];if(clock-(last.get(event)??-9)<GAP)return;last.set(event,clock);let v=volume;
 if(event==='blast'){blasts=blasts.filter(t=>clock-t<=.35);v*=[1,.7,.5,.4][Math.min(3,blasts.length)];blasts.push(clock);}
 scene.assets.play(key,v,rate);}
function hush(...events){for(const e of events){const src=scene?.assets.audios?.[SOUNDS[e][0]]?.src;if(src)for(const c of scene.assets.channels)if(c.audio.src===src&&!c.audio.paused)c.audio.pause();}}

/* ---- charge ---- */
const busy=()=>Charge.charging(charge)||charge.pending!==null;
/* Interrupted by the fight: only what was being charged is lost, without any cost. */
function cancel(reason){if(!busy())return false;const stage=charge.stage;Charge.cancel(charge,reason);hush('start','stage1','stage2');say('cancel');draw(a=>a.cancel(scene.pc.x,scene.pc.y-9,stage));note('cancel',{reason});return true;}
/* The button was taken away from the player (menu, focus, map, conversation, death): whatever it was doing, a new press is needed. */
function disarm(reason){const had=busy();Charge.cancel(charge,reason);if(!had)return;hush('start','stage1','stage2');note('cancel',{reason});}
function enter(s){if(scene===s&&map===s.map)return;disarm('troca de mapa');scene=s;map=s.map;hurt=s.pc.atingido;lava=false;refusal=0;Impact.reset();draw(a=>a.clear());}
/* Lava that hurts Lyra: no charge starts or stays there, whatever the pulses, the invulnerability or the skills. Only the boots allow it. */
function onLava(s){const p=s.pc,z=s.map.SIZE;return Number(CollisionSystem.tile(s.map,Math.floor(p.x/z),Math.floor(p.y/z))?.tipo)===5&&!s.hasLavaTerrainProtection();}
function scorch(s){const now=onLava(s);if(now&&!lava&&!cancel('lava'))disarm('lava');return lava=now;}
/* No mana: one discreet sound and one pulse of the bar for each press. */
function refuse(s){if(refused||!active(s))return;enter(s);refused=true;refusal=REFUSAL;say('empty');note('empty');}
/* Called at every step before the native commands. null: native control; false: nothing leaves now; 0, 1 or 2: stage of the shot that leaves now. */
function command(p){const s=p.scene;if(s?.pc!==p||!active(s))return null;ran=true;enter(s);
 const k=input.comandos,held=!!k.fireball.valor,reach=reachOf(s);if(!held)refused=false;
 const struck=p.atingido>hurt+1e-9;hurt=p.atingido;if(!reach){disarm('habilidade');return null;}
 if(struck&&!(root.BMAdventureSkills.trait(s,'stunResistance')>=100))cancel('dano');
 if(root.BMAdventureBossRuntime?.locked(s)){disarm('conversa');return false;}
 if(root.BMAdventureBossRuntime?.carried(s)){disarm('escorregamento');return false;}
 const burning=scorch(s),locked=p.charStop>0||p.globalCD>0,strikes=!!k.espada.valor&&!locked&&p.swCD<=0;if(strikes)cancel('espada');
 const blocked=root.BMAdventureRefugeRuntime?.active(s)||root.BMAdventurePuzzleCombatIsolation?.blocksMagic(s);if(blocked)cancel('sala sem magia');
 const dt=s._bmTimingStep||0;let fire=false;since+=dt;
 for(const e of Charge.step(charge,{held,dt,stages:reach,times:timesOf(s),tap:burning,free:!locked&&!strikes&&!blocked&&p.spCD<=0,mana:p.mana>=root.BMAdventureMana.cost(s)})){
  if(e.type==='start'){since=0;quiet=true;note('start');}
  else if(e.type==='stage'){since=0;hush('start','stage1');say('stage'+e.stage);note('stage',{stage:e.stage,after:charge.time});}
  else if(e.type==='empty')refuse(s);
  else if(e.type==='fire'){fire=e.stage;hush('start');}}
 if(quiet&&charge.stage===0&&charge.time>=START){quiet=false;say('start');}
 return fire;}
/* After the movement and the hits of the step, before its drawing. */
function step(s,dt){if(!active(s)){if(busy())disarm('fim');return;}enter(s);clock+=dt;refusal=Math.max(0,refusal-dt);draw(a=>a.step(dt));scorch(s);if(BMAbyss.isFalling(s.pc))cancel('queda');}
/* Once per frame of the page: a scene that did not run (any menu, map, transition or death) must not see the button go up later. */
function frame(){if(!ran)disarm('pausa');ran=false;}
const hold=()=>{ran=true;}; // the short stop of an impact is not a pause

/* ---- shots ---- */
/* A cast made now, before its mana is paid: Sobrecarga arcana is decided here, once, for its shots and explosions. */
const conjure=(s,group=null)=>{const o=root.BMAdventureCombat.overload(s);return Impact.cast({over:o?.active?1+o.percent/100:1,group});};
/* Returns true when the shot has a sound of its own. cast: shared by everything thrown together. The attack of the shot is the one of this moment. */
function launch(s,t,stage=0,cast=conjure(s),voice=null){const spec=Charge.SHOTS[stage],born={x:t.x,y:t.y};let age=0;enter(s);
 Impact.register(t,{cast,power:spec.power,blast:spec.blast,bonus:Impact.RULES.bonus[level(s,'piercing')]});t._bmMagic={stage,ended:false,voice};t._bmMagicAttack=root.BMAdventureAttributePreview.value(s,'magicAttack');
 if(reachOf(s)&&!voice)draw(a=>a.flash(t.x,t.y,stage));note('shot',{stage,shot:t,cast:cast.id,over:cast.over});if(voice)return true;if(!stage)return false;
 const move=t.mover,plain=t.desenhar;t.mover=function(dt){age+=dt;return move.call(this,dt);};
 t.desenhar=function(c){if(!draw(a=>a.shot(s.ctx,{x:this.x-s.cameraX,y:this.y-s.cameraY,dir:this.direcao,stage,t:age,gone:Math.hypot(this.x-born.x,this.y-born.y),alpha:this.opacity})))plain.call(this,c);};
 say('shot'+stage);return true;}

/* ---- impacts ---- the engine as AdventureMagicImpact sees it. */
const boom=e=>{scene.adicionar(new Animation({x:e.x,y:e.y,imagem:'explosion'}));scene.assets.play('explosion');};
const world={
 enemies:()=>scene.spritesE.filter(e=>!scene.toRemove.includes(e)),body:e=>CollisionSystem.box(e,'hurtBox'),
 // Only against enemies the charged shot is larger; walls always meet the native box.
 touches(shot,e){const b=shot.collisionBox??shot,a=shot._collisionSweep?.a,n=Charge.SHOTS[shot._bmMagic.stage].size,old=[b.w,b.h,a?.w,a?.h];b.w=b.h=n;if(a)a.w=a.h=n;try{return e.colidiuCom(shot);}finally{[b.w,b.h]=old;if(a)[,,a.w,a.h]=old;}},
 reachable:(e,shot)=>!e._bmWitchHidden&&CombatArena.canHit(scene,e,shot)&&(root.BMAdventurePuzzleCombatIsolation?.canHit(scene,shot)??true),
 immune:(e,shot)=>!!root.BMAdventureShieldCounter?.magicImmune(scene,e,shot),clear:(x,y,ex,ey)=>root.BMAdventureEruption.clearLine(scene.map,x,y,ex,ey),
 accept:(shot,e)=>root.BMAdventureCombat.projectileImpact(scene,shot,e),
 // A common shot spent on who takes nothing still bursts, as always.
 hit(e,shot,factor){const damage=root.BMAdventureCombat.hitEnemy(scene,e,shot,factor);if(!damage){const {stage,voice}=shot._bmMagic;if(voice)voice.none(scene,shot);else if(!stage)boom(e);}return damage;},
 block(e,shot){root.BMAdventureShieldCounter.magicBlock(scene,e,true,shot);root.BMAdventureCombatTelemetry?.impact(scene,shot,e,0,true);e.imune=Math.max(e.imune,Impact.RULES.grace);},
 death:e=>{scene.bmResolveEnemyDeath(e);note('death',{e});},stop(shot){shot.imune=3;scene.toRemove.push(shot);},
 emit(v){const {stage,voice}=v.shot._bmMagic;note(v.type,{...v,cast:v.cast.id,stage});
  if(voice)voice[v.type](scene,v);
  else if(v.type==='block'){draw(a=>a.block(v.x,v.y,v.shot.direcao));say('block');}
  else if(v.type==='blast'){draw(a=>a.blast(v.x,v.y,v.radius));say('blast');}
  else if(!stage)boom(v.e);
  else{draw(a=>a.hit(v.x,v.y,stage));if(stage===1)say('impact');}}};
function impacts(s){if(!active(s))return;enter(s);Impact.watch();
 for(const t of s.spritesT){if(t.props.modelo!=='fireball'||s.toRemove.includes(t)||t._collisionExpired||t.imune>0)continue;if(!Impact.of(t))launch(s,t,0,Impact.cast());
  Impact.resolve(t,world);const m=t._bmMagic;
  if(t._collisionWall&&!Impact.of(t).done&&!m.ended){m.ended=true;note('wall',{shot:t,x:t.x,y:t.y,stage:m.stage});if(m.voice)m.voice.wall(s,t);else if(m.stage){draw(a=>a.wall(t.x,t.y,m.stage));say('wall');}}}}

/* ---- drawing ---- */
function lyra(s,front){if(charge.time===null||s!==scene||!active(s))return;const p=s.pc,w=s.w/2,h=s.h/2,t=charge.times,reach=reachOf(s),top=t[reach-1],st=charge.stage,from=st?t[st-1]:0,next=st>=reach?1:Math.min(1,(charge.time-from)/(t[st]-from));
 // The pictures follow the progress of a shortened charge; once full they go on at their own pace.
 const shown=Math.min(charge.time,top)*Charge.TIMES[0]/t[0]+Math.max(0,charge.time-top);
 draw(a=>a.charge(s.ctx,{x:w+Math.round(p.x-w)-s.cameraX,y:h+Math.round(p.y-h)-s.cameraY,dir:p.direcao,frame:0},{time:shown,stage:st,stages:reach,next,since},front));}
const effects=s=>{if(s===scene)draw(a=>a.draw(s.ctx,s.cameraX,s.cameraY));};
return Object.freeze({LOOK,SOUNDS,warm,command,refuse,cancel,disarm,step,frame,hold,launch,impacts,lyra,effects,conjure,
 // 0 to 1 and back, for the bar of mana.
 refusal:()=>refusal>0?Math.sin(Math.PI*(1-refusal/REFUSAL)):0,
 observe(f){seen=f;},status:()=>({off,ready:!!art,charge:{...charge},lava,refusal,...art?.status()})});});
