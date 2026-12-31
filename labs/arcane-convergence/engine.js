/* Laboratory of the Convergência arcana — the experimental Ultimate inside the real engine: activation, automatic salvos, impacts, mana of a kill
 * and what ends with it. Movement, collision, damage, shields, bosses and rewards are those of the game. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./rules'):root.BMConvergenceRules);if(common)module.exports=api;else root.BMConvergence=api;})(globalThis,function(root,R){'use strict';
const BUTTONS=['espada','fireball'];
/* cfg(): current choices. art, sound: may be null (tests). */
function install(scene,{cfg,art=null,sound=null}){const Impact=root.BMAdventureMagicImpact,Magic=root.BMAdventureMagic,Runtime=root.BMAdventureUltimateRuntime,H=root.BMConvergenceHook,U=H.native;
 let st=null,now=0,killer=null,map=null,log=[],ran=false,paused=0;const shots=new WeakMap(),paid=new WeakSet(),held=new Set();
 const fresh=()=>({salvos:0,strong:0,shots:0,hits:{central:0,lateral:0},damage:{central:0,lateral:0},triple:0,double:0,walls:0,blocks:0,kills:0,mana:0,overTime:0,time:0,refused:0,lost:0,immune:0,peak:0});let total=fresh();
 const native=()=>cfg().mode!=='nova',active=()=>root.BMAdventureCombat.active(scene)&&U.arcaneActive(scene),on=()=>!native()&&active();
 const note=(type,o={})=>{log.push({t:now,type,...o});if(log.length>6000)log.shift();};
 const level=id=>root.BMAdventureSkills.snapshot(scene).find(d=>d.id===id)?.level??0;
 const reduction=()=>1-root.BMAdventureAttributeMath.cooldown(1,root.BMAdventureAttributePreview.value(scene,'cooldownReduction'));
 // Effective recharge of the common magic, by the routine of the game (the hook takes out the old Ultimate), then the cut of the Ultimate, once.
 const conventional=()=>{const full=R.CONVENTIONAL;return full-(full-root.BMAdventureCombat.magicCooldown(scene,full))*R.GEAR[cfg().gear].share;},pace=()=>conventional()/R.CONVENTIONAL,every=()=>R.at(cfg().profile,st?.clock.t??0,pace());

 /* ---- invulnerability between salvos ---- who left the native 0,3 s on each enemy. A: it holds for the next salvos. B: this Ultimate never bars itself.
  * C: only half the interval of that moment. Whatever raises that time again (another source) is respected, and so is every immunity of a mechanic. */
 const own=new Map();
 function remember(){for(const [e,g] of own)if(!(e.imune>0)||e.imune>g.last+1e-9||!(e.vidas>0))own.delete(e);else g.last=e.imune;}
 const forgiven=e=>{const g=own.get(e),k=cfg().guard;return !!g&&k!=='A'&&(k==='B'||now-g.at>=Math.min(Impact.RULES.grace,every()/2)-1e-9);};
 function resolve(t){const m=shots.get(t),p=Impact.of(t),lent=[];
  for(const e of world.enemies()){if(p.done||!(e.vidas>0)||m.hit.has(e)||!world.touches(t,e))continue;if(e._bmInvulnerable){if(!m.barred.has(e)){m.barred.add(e);total.immune++;}continue;}
   if(!(e.imune>0)||!world.reachable(e,t)||world.immune(e)||Impact.open(e,m.cast))continue;if(forgiven(e)){lent.push([e,e.imune]);e.imune=0;}else if(!m.refused.has(e)){const lost=root.BMAdventureAttributeMath.damage(t._bmMagicAttack*Impact.direct(p),e._bmAdventureDefense||0);m.refused.set(e,lost);total.refused++;total.lost+=lost;}}
  Impact.resolve(t,world);for(const [e,v] of lent)if(e.imune===0&&e.vidas>0&&!m.hit.has(e))e.imune=v;}
 Object.assign(H,{on:()=>!native(),duration:()=>Number(cfg().duration),frozen:()=>cfg().freeze==='1',award:(s,e,source)=>{if(s===scene)credit(e,source);}});

 /* ---- life of the Ultimate ---- */
 function begin(){st={clock:R.clock(),since:0,cast:-9,ending:0};total=fresh();Magic.disarm('Convergência');for(const b of BUTTONS)held.add(b);art?.start(scene.pc);sound?.play('start');sound?.loop(true);note('start',{mana:scene.pc.mana});}
 // The common magic is ready at once: its recharge kept running and no salvo touches it.
 const next=t=>R.after(cfg().profile,t,pace());
 function finish(reason){if(!st)return;const calm=reason==='tempo';
  // A salvo due inside the last frame still belongs to the Ultimate: without this a slow screen would lose it. Never one of the final instant itself.
  if(calm&&!barred()&&!st.clock.late)while(st.clock.next<Number(cfg().duration)-1e-7){st.clock.t=st.clock.next;R.due(st.clock,{next});salvo(scene.pc);}
  note('end',{reason,salvos:total.salvos});art?.end(scene.pc,calm);sound?.loop(false);if(calm)sound?.play('end');st=null;}
 function watch(reason){if(on()){if(!st)begin();}else if(st)finish(reason??(!root.BMAdventureCombat.active(scene)?'saída':scene.pc.vidas>0?'tempo':'morte'));}
 const stunned=()=>{const p=scene.pc;return p.atingido>0&&root.BMAdventureCombat.stunned(p);};
 const barred=()=>{const p=scene.pc;return !(p.vidas>0)||!!root.BMAbyss?.isFalling(p)||!!root.BMAdventureBossRuntime?.locked(scene)||!!root.BMAdventureRefugeRuntime?.active(scene)||!!root.BMAdventurePuzzleCombatIsolation?.inside(scene)||cfg().stun==='B'&&stunned();};

 /* ---- salvos ---- after the native commands of the step, so that each one leaves with the direction of that moment. */
 function salvo(p){const cast=Magic.conjure(scene),c=cfg(),power=root.BMAdventureAttributePreview.value(scene,'magicAttack'),bonus=Impact.RULES.bonus[level('piercing')];cast.met=new Map();
  for(const d of R.fan(CollisionSystem.direction(p.direcao),Number(c.angle))){const side=d.side!==0,t=new Sprite({x:p.x,y:p.y,imagem:'flame',direcao:p.direcao,vm:220,w:12,h:12,imgX:0,imgY:1,imune:0,props:{tipo:'tiro',modelo:'fireball'},desenhar:desenhaTiro,
    mover(dt){this.frame+=8*dt;this.vx=d.x*this.vm;this.vy=d.y*this.vm;m.age+=dt;CollisionSystem.moveProjectile(this,dt);}}),m={side,d,cast,age:0,ended:false,from:null,hit:new Set(),refused:new Map(),barred:new Set()};
   alinharOrigemFireball(t,p);m.from={x:t.x,y:t.y};root.BMAdventureCombat.prepareShot(scene,t);t._bmMagicAttack=power;Impact.register(t,{cast,power:Number(side?c.side:c.center),bonus});shots.set(t,m);
   if(art){const plain=t.desenhar;t.desenhar=function(k){if(!art.shot(scene.ctx,{x:this.x-scene.cameraX,y:this.y-scene.cameraY,ux:d.x,uy:d.y,side,t:m.age,gone:Math.hypot(this.x-m.from.x,this.y-m.from.y),alpha:this.opacity}))plain.call(this,k);};}
   scene.adicionar(t);root.BMAdventureCombatTelemetry?.attack(scene,t,'magic');total.shots++;}
  total.peak=Math.max(total.peak,scene.spritesT.filter(t=>shots.has(t)&&!t._collisionExpired).length);total.salvos++;if(cast.over>1)total.strong++;st.cast=now;art?.salvo(p);sound?.play('salvo',every());note('salvo',{n:total.salvos,at:st.clock.t,cast:cast.id,over:cast.over,dir:p.direcao,mana:p.mana,x:p.x,y:p.y});}
 function command(p,act){watch();const k=input.comandos,busy=on();for(const b of BUTTONS)if(busy)held.add(b);else if(!k[b].valor)held.delete(b);if(!held.size&&!busy)return act.call(p);
  // Sword and magic do not exist for Lyra now; a button that was down when it ended must go up first.
  if(busy)Magic.disarm('Convergência');const before=[...held].map(b=>[b,k[b].valor]);for(const [b] of before)k[b].valor=0;
  try{act.call(p);}finally{for(const [b,v] of before)k[b].valor=v;}
  if(!busy||!st)return;Magic.disarm('Convergência');while(R.due(st.clock,{next,blocked:barred()}))salvo(p);}

 /* ---- impacts ---- the engine as AdventureMagicImpact sees it, with the look and the sounds of the Ultimate. */
 const world={enemies:()=>scene.spritesE.filter(e=>!scene.toRemove.includes(e)),body:e=>CollisionSystem.box(e,'hurtBox'),touches:(t,e)=>e.colidiuCom(t),
  reachable:(e,t)=>!e._bmWitchHidden&&CombatArena.canHit(scene,e,t)&&(root.BMAdventurePuzzleCombatIsolation?.canHit(scene,t)??true),immune:e=>!!root.BMAdventureShieldCounter?.magicImmune(scene,e),clear:()=>true,
  accept:(t,e)=>root.BMAdventureCombat.projectileImpact(scene,t,e),
  hit(e,t,factor){killer=t;try{const damage=root.BMAdventureCombat.hitEnemy(scene,e,t,factor);if(!damage)art?.hit(t.x,t.y,{none:true});return damage;}finally{killer=null;}},
  block(e,t){root.BMAdventureShieldCounter.magicBlock(scene,e,true);root.BMAdventureCombatTelemetry?.impact(scene,t,e,0,true);e.imune=Math.max(e.imune,Impact.RULES.grace);},
  death(e){scene.bmResolveEnemyDeath(e);note('death',{e});},stop(t){t.imune=3;scene.toRemove.push(t);},
  emit(v){const m=shots.get(v.shot);if(v.type==='block'){total.blocks++;note('block',{x:v.x,y:v.y,side:m.side,e:v.e});art?.block(v.x,v.y);sound?.play('block');return;}
   const k=m.side?'lateral':'central',n=(m.cast.met.get(v.e)??0)+1;m.cast.met.set(v.e,n);if(n===2)total.double++;if(n===3)total.triple++;total.hits[k]++;total.damage[k]+=v.damage;m.hit.add(v.e);if(v.e.vidas>0)own.set(v.e,{last:v.e.imune,at:now});
   // Refused at first, but still over the body when the time ran out: it was not lost.
   if(m.refused.has(v.e)){total.refused--;total.lost-=m.refused.get(v.e);m.refused.delete(v.e);}
   note('hit',{e:v.e,side:m.side,cast:v.cast.id,damage:v.damage,factor:v.factor,order:v.order,nth:n,x:v.x,y:v.y,stop:v.stop,over:v.cast.over});art?.hit(v.x,v.y,{side:m.side,through:!v.stop,nth:n});sound?.play('impact');}};
 function impacts(s){const mine=s.spritesT.filter(t=>shots.has(t)),old=mine.map(t=>t.imune);remember();if(mine.length){Impact.watch();
   if(s.pc.vidas>0)for(const t of mine){if(s.toRemove.includes(t)||t._collisionExpired||t.imune>0)continue;resolve(t);const m=shots.get(t);if(t._collisionWall&&!Impact.of(t).done&&!m.ended){m.ended=true;total.walls++;note('wall',{x:t.x,y:t.y,side:m.side});art?.wall(t.x,t.y,m.side);}}
   mine.forEach((t,i)=>{old[i]=t.imune;t.imune=Math.max(t.imune,1);});}
  // The rules of the common magic never see these shots.
  try{return Magic.impacts(s);}finally{mine.forEach((t,i)=>t.imune=old[i]);}}

 /* ---- mana of a kill ---- where the game credits a defeat: once, only what Lyra defeated, the skeleton only for good. */
 const kindOf=e=>e?.props?.tipo!=='npc'||e.props.summoned||e.props.bmMimic||e.props.bmPuzzleMimic?null:e._bmBoss||e._bmAdventureUltimateKind==='boss'?'boss':e._bmAdventureVariantClassification==='elite'?'elite':'enemy';
 function credit(e,source){if(native()||source?.owner!=='player'||e?.vidas!==0||!(scene.pc?.vidas>0)||paid.has(e))return;const own=!!killer&&shots.has(killer);if(cfg().credit==='B'?!own:!active())return;
  const kind=kindOf(e);if(!kind)return;paid.add(e);total.kills++;const max=root.BMAdventureMana.snapshot(scene).max,amount=R.refund(cfg().refund,kind,max),back=amount?root.BMAdventureCombat.recoverMana(scene,amount):0;total.mana+=back;note('kill',{e,kind,amount,back,own,mana:scene.pc.mana});if(back)sound?.play('mana');}

 /* ---- hooks ---- since 15K.7.4E.2 the game has its own Convergência: it only acts in the mode `jogo`. `original` gives back the Ultimate it
  * replaced (no mana, half of the recharge, its old aura), so that the comparisons of 15K.7.4E.1 and 1C stay as they were. */
 const definitive=()=>cfg().mode==='jogo',old=s=>s===scene&&cfg().mode==='original'&&U.arcaneActive(s),Game=root.BMAdventureConvergence,Combat=root.BMAdventureCombat,Mana=root.BMAdventureMana,FX=root.BMSpriteSheetEffect;
 if(Game){const quiet=Object.fromEntries(['sync','stop','defeated','step','lyra','effects','leaveMap'].map(k=>[k,(...a)=>definitive()?Game[k](...a):k==='defeated'?0:undefined]));root.BMAdventureConvergence=Object.freeze({...Game,...quiet,drive:p=>definitive()?Game.drive(p):p.comportar()});
  root.BMAdventureCombat=Object.freeze({...Combat,magicPace:s=>Combat.magicPace(s)*(old(s)?.5:1),magicCooldown:(s,b)=>Combat.magicCooldown(s,b)*(old(s)?.5:1)});root.BMAdventureMana=Object.freeze({...Mana,cost:s=>old(s)?0:Mana.cost(s)});}
 function former(s){if(!old(s)||!FX)return false;const age=U.snapshot(s).definition.duration-U.snapshot(s).remaining,first=age<.3;return FX.draw(s.ctx,s.assets.img('ultimateArcane'),first?FX.frame(age,0,5,20):FX.frame(age-.3,6,10,20,true),{x:s.pc.x-s.cameraX,y:s.pc.y-s.cameraY-8,size:96,alpha:first?.75:.42+.035*Math.sin((age-.3)*Math.PI*4)});}
 const add=scene.adicionar;scene.adicionar=function(e){if(e?.props?.tipo==='pc'&&!e._bmConvergence){e._bmConvergence=true;const act=e.comportar;e.comportar=function(){return root.BMAdventureCombat.active(scene)?command(this,act):act.call(this);};}return add.call(this,e);};
 root.BMAdventureUltimateRuntime=Object.freeze({...Runtime,step(s,...a){const r=Runtime.step(s,...a);if(s===scene){if(r&&!definitive())s.pc.spCD=0;watch();}return r;},activate(s){const r=Runtime.activate(s);if(s===scene){if(r&&!definitive())s.pc.spCD=0;watch();}return r;},
  endPhase(s,...a){const r=Runtime.endPhase(s,...a);if(s===scene)watch('fase');return r;},draw:s=>s===scene&&on()?false:Runtime.draw(s)||former(s)});
 root.BMAdventureMagic=Object.freeze({...Magic,impacts,
  step(s,dt){Magic.step(s,dt);if(s!==scene)return;ran=true;paused=0;now+=dt;if(map!==s.map){map=s.map;art?.clear();}watch();art?.step(dt);sound?.step(dt,now);if(!st)return;st.since+=dt;st.clock.t+=dt;total.time+=dt;if(root.BMAdventureCombat.overload(scene)?.active)total.overTime+=dt;},
  // Once per frame of the page: when the scene did not run (menu, focus, map, death) the continuous sound may not go on alone.
  frame(){Magic.frame();if(!ran&&++paused>2)sound?.hush();ran=false;if(st&&!active())watch();},hold(){Magic.hold();ran=true;},
  lyra(s,front){if(!native()&&s===scene&&root.BMAdventureCombat.active(s))art?.aura(s,front,st&&{t:st.since,cast:now-st.cast,left:U.snapshot(s).remaining/U.snapshot(s).definition.duration*Number(cfg().duration),swell:cfg().swell==='1'?Math.min(1,st.since/Number(cfg().duration)):0});Magic.lyra(s,front);},
  effects(s){Magic.effects(s);if(s===scene)art?.effects(s.ctx,s.cameraX,s.cameraY);}});
 return Object.freeze({on,active,every,conventional,pace,reduction,kindOf,get state(){return st;},get log(){return log;},get total(){return total;},get now(){return now;},shotOf:t=>shots.get(t)??null,reset(){watch();own.clear();log=[];total=fresh();held.clear();art?.clear();sound?.hush();}});}
return Object.freeze({install});});
