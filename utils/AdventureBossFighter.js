/* BM_BOSS_V2 — a boss in combat: explicit states, attacks and drawing, all read from its catalog entry.
 * idle -> move -> select -> prepare -> execute -> recover -> move ..., plus transition (stage change) and defeat.
 * Open tables, filled here with what Talos needs and by AdventureBossPhantoms with the rest: `styles` (how it moves, with optional
 * hooks: step, states, touch, layer, floor... and, for whoever paints and rules its own arena, those of AdventureBalthorFight), `kinds` (attacks) and `finales` (what it still does with no life left).
 * It is a native enemy, so Lyra's attacks, Defense, burn, damage numbers and hit invulnerability are the ones of every enemy. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureBossAttacks'):root.BMAdventureBossAttacks,common?require('../model/AdventureBossAI'):root.BMAdventureBossAI,common?require('../model/AdventureBossCatalog'):root.BMAdventureBossCatalog);if(common)module.exports=api;else root.BMAdventureBossFighter=api;})(globalThis,function(root,G,AI,C){'use strict';
const TILE=G.TILE,LYRA=135,RED='226,58,44',brains=new WeakMap(),styles={},finales={};
const bodyOf=e=>({x:e.x,y:e.y,w:e.collisionBox.w,h:e.collisionBox.h}),playerBox=s=>CollisionSystem.box(s.pc);
const toLyra=b=>Math.atan2(b.scene.pc.y-b.e.y,b.scene.pc.x-b.e.x);
// Space between the two bodies: 0 when they touch.
const gap=b=>{const a=bodyOf(b.e),p=playerBox(b.scene);return Math.hypot(Math.max(0,Math.abs(a.x-p.x)-(a.w+p.w)/2),Math.max(0,Math.abs(a.y-p.y)-(a.h+p.h)/2));};
const face=(b,a)=>{const c=Math.cos(a),s=Math.sin(a);b.e.direcao=Math.abs(c)>Math.abs(s)?(c<0?1:2):(s<0?3:0);};
function walls(map,b){for(let x=Math.floor((b.x-b.w/2+.01)/TILE);x<=Math.floor((b.x+b.w/2-.01)/TILE);x++)for(let y=Math.floor((b.y-b.h/2+.01)/TILE);y<=Math.floor((b.y+b.h/2-.01)/TILE);y++)if(!(Number(map.cells[x]?.[y]?.tipo)<6))return true;return false;}
// How far the body can travel along an angle before a wall.
function clearance(map,body,angle,max){for(let d=2;d<=max;d+=2)if(walls(map,{...body,x:body.x+Math.cos(angle)*d,y:body.y+Math.sin(angle)*d}))return d-2;return max;}
/* A blow outside the contact rules: native Defense, invulnerability and death. `form`, of the kind of attack, says how it reaches Lyra
 * (see AdventureCombat): 'contact' for bodies that run into her; without one it is an area. Shots are projectiles of their own. */
function strike(b,damage,attack=b.attack){const s=b.scene,p=s.pc;if(!(p.vidas>0)||p.imune>0)return false;p.atingido=.3;BMAdventureCombat.projectile(s,{_bmAdventureDamage:damage,_bmDamageForm:kinds[b.boss.attacks[attack]?.type]?.form??'other',_bmDamageSource:C.damageSource(b.boss,attack)});s.assets.play('damage');if(!BMGameOver.fatal(s,b.boss.name))p.imune=2;return true;}
const fire=(b,shapes,damage)=>{const box=playerBox(b.scene);return shapes.some(h=>G.hits(h,box))&&strike(b,damage);};

// from: whoever fires it, the boss unless said. The name of the attack goes with it, whatever happens to the boss later.
function shot(b,a,angle,{from=b.e,damage=a.damage,reach=Math.max(0,G.edge({...bodyOf(b.e)},angle)-6)}={}){const p=b.boss.projectiles[a.projectile],v=a.speed*LYRA;
 b.scene.adicionar(new Sprite({x:from.x+Math.cos(angle)*reach,y:from.y+Math.sin(angle)*reach,w:p.body,h:p.body,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v,_bmAdventureDamage:damage,_bmDamageSource:C.damageSource(b.boss,b.attack),_bmBossShot:{brain:b,clip:p,angle,t:0},props:{tipo:'tiroE',modelo:'boss',bmDamageOrigin:'boss'},
  mover(dt){this._bmBossShot.t+=dt;CollisionSystem.moveProjectile(this,dt);if(this._collisionWall)dissipate(this);},
  desenhar(c){const d=this._bmBossShot,s=this.scene;if(!d.spent)root.BMAdventureEffects.paint(c,b.image(d.clip.sheet),d.clip,root.BMAdventureEffects.frameOf(d.clip,d.t,true),{x:this.x-s.cameraX,y:this.y-s.cameraY,angle:d.clip.directional?d.angle:0});}}));}
function dissipate(p){const d=p._bmBossShot,own=d.brain.style.dissipate;if(own)return own(d.brain,p);if(d.spent)return;d.spent=true;d.brain.fx.add(d.brain.boss.clips.burst,{x:p.x,y:p.y});d.brain.play('dissipate');}

// Paths of the projectiles, as lanes from the boss to the wall.
function paths(b,a,angles){const w=b.boss.projectiles[a.projectile].body,box={x:b.e.x,y:b.e.y,w,h:w};return angles.map(v=>({...G.lane(box,v,clearance(b.scene.map,box,v,1000)),half:w/2}));}
/* One entry per kind of attack. aim: shapes of the danger; start: the blow; run(dt): true when the execution ends. mobile: the boss
 * keeps moving meanwhile; ownSound: it plays its own sound; flaps: walking frames during the blow. */
const kinds={
 cone:{aim(b,a){b.shapes=[G.cone(bodyOf(b.e),b.angle,a)];},
  start(b,a){fire(b,b.shapes,a.damage);const r=G.edge(bodyOf(b.e),b.angle)+a.range*TILE*.55;a.clips.forEach((id,k)=>{for(const off of k?[0]:[-.62,0,.62])b.fx.add(b.boss.clips[id],{x:b.e.x+Math.cos(b.angle+off)*r,y:b.e.y+Math.sin(b.angle+off)*r});});},run:b=>b.t>=.25},
 circle:{aim(b,a){b.shapes=[G.circle(b.e,a.radius)];},
  prepare(b,a){const r=a.radius*TILE;if(a.prepareClip)b.fx.add(b.boss.clips[a.prepareClip],{x:b.e.x,y:b.e.y,w:r*2,h:r*2,tag:'prepare'});},
  start(b,a){fire(b,b.shapes,a.damage);const r=a.radius*TILE;b.waves.push({x:b.e.x,y:b.e.y,r,t:0,life:.38});if(a.clip)b.fx.add(b.boss.clips[a.clip],{x:b.e.x,y:b.e.y,w:r*2,h:r*3.4});},run:b=>b.t>=.38},
 charge:{form:'contact',flaps:true,aim(b,a){const body=bodyOf(b.e);b.length=clearance(b.scene.map,body,b.angle,a.range*TILE);b.shapes=[G.lane(body,b.angle,b.length)];},
  start(b,a){b.travelled=0;b.trail=0;b.origin={x:b.e.x,y:b.e.y};},
  run(b,a,dt){const e=b.e,s=b.scene,map=s.map,c=Math.cos(b.angle),n=Math.sin(b.angle);let left=a.speed*LYRA*dt;
   for(b.trail-=dt;b.trail<=0;b.trail+=.07)b.fx.add(b.boss.clips[a.trail],{x:e.x-c*30,y:e.y-14-n*22,angle:b.angle});
   while(left>1e-9){const d=Math.min(4,left,a.range*TILE-b.travelled);if(d<=1e-9)return true;left-=d;
    const body=bodyOf(e),next={...body,x:e.x+c*d,y:e.y+n*d};
    if(walls(map,next)){hitWall(b,a);return true;}
    if(G.hits(G.lane(body,b.angle,d),playerBox(s)))strike(b,a.damage);
    if(!(s.pc.vidas>0))return true;
    if(!shove(b,next,c,n))return true;
    e.x=next.x;e.y=next.y;b.travelled+=d;}
   return b.travelled>=a.range*TILE-1e-6;}},
 // marks: the paths of the projectiles, drawn fainter than a region that hurts at once.
 volley:{aim(b,a){b.angles=G.volley(b.angle,a);b.marks=paths(b,a,b.angles);},start(b,a){for(const v of b.angles)shot(b,a,v);},run:b=>b.t>=.2},
 bombard:{aim(b,a){b.shapes=G.bombard({x:b.scene.pc.x,y:b.scene.pc.y},b.hall,a,b.random);},
  start(b,a){fire(b,b.shapes,a.damage);for(const h of b.shapes){b.fx.add(b.boss.clips[a.clip],{x:h.x,y:h.y,w:h.r*3.7,h:h.r*3.7});b.waves.push({x:h.x,y:h.y,r:h.r,t:0,life:.3});}},run:b=>b.t>=.35},
 radial:{ownSound:true,prepare(b,a){if(a.prepareClip)b.fx.add(b.boss.clips[a.prepareClip],{x:b.e.x,y:b.e.y-18,tag:'prepare'});},start(b){b.wave=0;},
  run(b,a){while(b.wave<a.waves&&b.t>=b.wave*a.interval-1e-9){for(const v of G.wave(a,b.wave))shot(b,a,v);b.play(a.sound);b.wave++;}return b.wave>=a.waves&&b.t>=(a.waves-1)*a.interval+.15;}}};

/* Lyra never shares the place of the boss: she is carried along and aside. Pinned against a wall, it is the boss that stops. */
function shove(b,next,c,n){const s=b.scene,p=s.pc,over=()=>CollisionSystem.overlaps(next,playerBox(s),false);if(!over())return true;
 const side=(-(p.x-b.e.x)*n+(p.y-b.e.y)*c)<0?-1:1,push=(x,y)=>{CollisionSystem.axis(p,s.map,x,'x');CollisionSystem.axis(p,s.map,y,'y');};
 push(c*4-n*side*2,n*4+c*side*2);for(let i=0;i<14&&over();i++)push(-n*side*3,c*side*3);for(let i=0;i<14&&over();i++)push(n*side*3,-c*side*3);return !over();}
function hitWall(b,a){const w=a.wall,x=b.e.x+Math.cos(b.angle)*24,y=b.e.y+Math.sin(b.angle)*18;b.hitWall=true;if(!w)return;for(const id of w.clips)b.fx.add(b.boss.clips[id],{x,y:y-(id===w.clips[0]?16:0)});for(const id of w.sounds)b.play(id);root.BMAdventureEffects.impact(b.scene,{hitstop:w.hitstop,shake:w.shake,amplitude:w.amplitude});}

const set=(b,state)=>{b.state=state;b.t=0;b.e._bmAdventureDefense=state==='recover'?b.boss.attributes.recoveryDefense:b.boss.attributes.defense;};
const pause=b=>{const [x,y]=b.boss.stages[b.stage].pause;b.wait=x+b.random()*(y-x);};
const context=b=>{const d=gap(b),a=toLyra(b);return {distance:d,cooldowns:b.cooldowns,history:b.history,stage:b.stage,echoes:b.echoes.length,hp:b.e.vidas/b.e.maxVidas,time:b.time,
 space:id=>{const k=b.boss.attacks[id];if(k.type!=='charge')return 1;const free=clearance(b.scene.map,bodyOf(b.e),a,k.range*TILE);return free<TILE*2.5?0:Math.min(1,free/Math.max(1,d));}};};
// The attack in course, with the numbers of the stage in which it began.
const specOf=b=>b.spec?.id===b.attack?b.spec:b.boss.attacks[b.attack];
function begin(b,id){const a=b.spec={...b.boss.attacks[id],...b.boss.stages[b.stage].attacks[id]?.with,id};b.attack=id;b.angle=toLyra(b);b.shapes=[];b.marks=[];b.angles=null;b.hitWall=false;face(b,b.angle);b.history.unshift(id);b.history.length=Math.min(4,b.history.length);set(b,'prepare');kinds[a.type].aim?.(b,a);kinds[a.type].prepare?.(b,a);if(a.prepareSound)b.play(a.prepareSound);}
function walk(b,dt){const e=b.e,a=toLyra(b),d=gap(b);face(b,a);b.moving=d>10;if(!b.moving)return;const from=[e.x,e.y];e.vx=Math.cos(a)*b.boss.attributes.speed*LYRA;e.vy=Math.sin(a)*b.boss.attributes.speed*LYRA;CollisionSystem.move(e,dt);
 if(Math.hypot(e.x-from[0],e.y-from[1])<.01){b.moving=false;return;}
 const sp=b.boss.sprite,before=Math.floor(b.walk);b.walk+=sp.fps*dt;const now=Math.floor(b.walk);if(now!==before&&sp.steps.includes(now%sp.walk.length))b.play('step');}
/* dt: already scaled by the Temporal Rupture. real: for the native invulnerability between two hits. */
function step(b,dt,real){const e=b.e;b.t+=dt;b.wing+=dt*b.boss.sprite.fps;b.flash=Math.max(0,b.flash-dt);e.imune=b.state==='idle'||b.immune?1:Math.max(0,e.imune-real);b.moving=false;e.vx=e.vy=0;
 for(const w of b.waves)w.t+=dt;b.waves=b.waves.filter(w=>w.t<w.life);
 b.struck=e.vidas<b.seen;if(b.struck){b.flash=.12;if(e.vidas>0)b.play('hurt');}b.seen=e.vidas;
 if(b.state==='idle'||b.state==='defeat'||!(e.vidas>0)||!(b.scene.pc?.vidas>0))return;
 b.time+=dt;const style=b.style;for(const k of Object.keys(b.cooldowns))b.cooldowns[k]=Math.max(0,b.cooldowns[k]-dt);
 const stage=b.boss.stages[b.stage];if(stage.sparks&&b.state!=='transition'&&(b.spark-=dt)<=0){const [x,y]=stage.sparks.every;b.spark=x+b.random()*(y-x);b.fx.add(b.boss.clips[stage.sparks.clip],{follow:e,dx:(b.random()-.5)*34,dy:-14-b.random()*34});}
 style.step?.(b,dt);
 if(b.state==='move'){const next=AI.nextStage(b.boss.stages,b.stage,context(b));
  if(next!==null){style.leaveStage?.(b);b.stage=next;const t=b.boss.stages[next].transition;b.spark=.4;if(t){set(b,'transition');b.tone=0;b.play(t.sound);t.clips.forEach((id,i)=>b.fx.add(b.boss.clips[id],{follow:e,dy:i?-20:0,loop:true,life:t.duration,fade:.3}));return;}}
  style.move(b,dt);b.wait-=dt;if(b.wait<=0)set(b,'select');}
 else if(b.state==='select'){const id=b.force??AI.choose(stage,context(b),b.random);if(id)begin(b,id);else{set(b,'move');b.wait=.25;}}
 else if(b.state==='prepare'){const a=specOf(b),k=kinds[a.type];if(k.mobile)style.move(b,dt);k.during?.(b,a);
  if(a.lock&&k.aim&&b.t<a.prepare-a.lock){b.angle=toLyra(b);face(b,b.angle);k.aim(b,a);}
  if(b.t>=a.prepare-1e-9){b.fx.stop('prepare');b.cooldowns[b.attack]=a.cooldown;set(b,'execute');if(a.sound&&!k.ownSound)b.play(a.sound);k.start(b,a);}}
 else if(b.state==='execute'){const a=specOf(b);if(kinds[a.type].mobile)style.move(b,dt);if(kinds[a.type].run(b,a,dt)){b.shapes=[];b.marks=[];b.angles=null;set(b,'recover');}}
 else if(b.state==='recover'){const a=specOf(b);if(kinds[a.type].mobile)style.move(b,dt);if(b.t>=a.recover-1e-9){set(b,'move');pause(b);}}
 else if(b.state==='transition'){b.tone=Math.min(1,b.t/stage.transition.duration);if(b.t>=stage.transition.duration-1e-9){b.tone=1;set(b,'move');b.wait=.3;}}
 else style.states?.[b.state]?.(b,dt);}
styles.walk={solid:true,move:walk};

/* ---- drawing ---- */
// The look of the current stage over the one before it: [sheet, opacity]. Both sheets share layout and silhouette.
function skins(b){const at=i=>b.boss.stages.slice(0,i+1).findLast(s=>s.skin)?.skin??b.boss.sprite.asset,from=at(b.stage-1),to=at(b.stage);return b.tone<1&&from!==to?[[from,1],[to,b.tone]]:[[to,1]];}
const ready=img=>!!img&&img.complete!==false&&!!(img.naturalWidth||img.width);
function sheetFrame(b){const sp=b.boss.sprite;return {row:sp.rows[b.e.direcao],col:b.moving||b.state==='execute'&&kinds[b.boss.attacks[b.attack]?.type]?.flaps?sp.walk[Math.floor(b.state==='execute'?b.t*14:b.walk)%sp.walk.length]:sp.idle};}
function draw(b,c){if(b.style.layer)return;const e=b.e,s=b.scene,sp=b.boss.sprite;const {row,col}=sheetFrame(b);let x=e.x-s.cameraX-sp.size/2,y=e.y-s.cameraY+sp.base-sp.size;
 if(b.state==='prepare'){const a=specOf(b),p=b.t/a.prepare;if(a.type==='cone')y-=7*Math.sin(Math.min(1,p*1.15)*Math.PI/2);else x+=p>.35?Math.round(Math.sin(b.t*55)*p):0;}
 else if(b.state==='transition')x+=Math.round(Math.sin(b.t*70)*1.4);
 c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(b.flash>0)c.filter='brightness(1.7)';for(const [id,alpha] of skins(b)){const img=b.image(id);if(!ready(img))continue;c.globalAlpha=alpha;c.drawImage(img,col*sp.cell,row*sp.cell,sp.cell,sp.cell,x,y,sp.size,sp.size);}}finally{c.restore();}root.BMAdventureFlames?.boss(c,b);}
/* The defeated body: darkened by a Multiply that touches only its own pixels, then faded. */
let scratch=null;
function drawRemains(b,c,dark,alpha){const sp=b.boss.sprite,looks=skins(b).filter(([id])=>ready(b.image(id)));if(!(alpha>0)||!looks.length)return;const s=b.scene,{row,col}=sheetFrame(b),n=sp.cell;scratch??=root.document.createElement('canvas');scratch.width=scratch.height=n;const o=scratch.getContext('2d'),put=id=>o.drawImage(b.image(id),col*n,row*n,n,n,0,0,n,n);
 for(const [id,q] of looks){o.globalAlpha=q;put(id);}o.globalAlpha=dark;o.globalCompositeOperation='multiply';o.fillStyle=b.boss.defeat.tint;o.fillRect(0,0,n,n);o.globalAlpha=1;o.globalCompositeOperation='destination-in';put(looks[0][0]);o.globalCompositeOperation='source-over';
 c.save();try{c.globalAlpha=alpha;c.imageSmoothingEnabled=true;c.drawImage(scratch,b.e.x-s.cameraX-sp.size/2,b.e.y-s.cameraY+sp.base-sp.size-(b.boss.movement?.lift??0),sp.size,sp.size);}finally{c.restore();}}
const trace=(c,points,x,y)=>{c.beginPath();points.forEach(([a,b],i)=>i?c.lineTo(a-x,b-y):c.moveTo(a-x,b-y));c.closePath();};
/* On the floor: the exact region of the damage, over the hall only, and the wave of the arcane blows. */
function drawFloor(b,c){const s=b.scene,x=s.cameraX,y=s.cameraY,h=b.hall;c.save();try{c.beginPath();c.rect(h.x-x,h.y-y,h.w,h.h);c.clip();b.style.floor?.(b,c,x,y);
  const p=b.state==='prepare'?Math.min(1,b.t/specOf(b).prepare):b.tell,{wave='140,196,255',ember='255,214,120'}=b.boss.palette??{};if(p!=null){for(const shape of [...b.shapes,...b.marks]){c.globalAlpha=b.marks.includes(shape)?.6:1;trace(c,G.outline(shape),x,y);c.fillStyle=`rgba(${RED},${(.13+.2*p+(p>.75?.07*Math.sin(b.t*38):0)).toFixed(3)})`;c.fill();c.strokeStyle=`rgba(${RED},${(.45+.4*p).toFixed(3)})`;c.lineWidth=1.5;c.stroke();}c.globalAlpha=1;}
  c.globalCompositeOperation='lighter';for(const w of b.waves){const q=w.t/w.life;c.beginPath();c.arc(w.x-x,w.y-y,w.r*Math.min(1,.25+q*.9),0,Math.PI*2);c.strokeStyle=`rgba(${wave},${(.85*(1-q)).toFixed(3)})`;c.lineWidth=5*(1-q)+1.5;c.stroke();c.fillStyle=`rgba(${ember},${(.16*(1-q)).toFixed(3)})`;c.fill();}
 }finally{c.restore();}}
function drawDebug(b,c){const s=b.scene,x=s.cameraX,y=s.cameraY,box=(r,color)=>{c.strokeStyle=color;c.strokeRect(r.x-r.w/2-x,r.y-r.h/2-y,r.w,r.h);};c.save();try{c.lineWidth=1;box(bodyOf(b.e),'#ff5a4d');box(CollisionSystem.box(b.e,'hurtBox'),'#61e07a');box(playerBox(s),'#ffd84d');box(CollisionSystem.box(s.pc,'hurtBox'),'#61e07a');for(const p of s.spritesTE)box(CollisionSystem.box(p),'#ff5a4d');c.strokeStyle='#ff5a4d';for(const h of b.shapes){trace(c,G.outline(h),x,y);c.stroke();}
  const extra=b.style.debug?.(b,c,x,y,box),r=v=>v.toFixed(1),lines=[`${b.boss.id} ${b.state} ${b.attack??'-'} t=${r(b.t)} etapa ${b.stage+1}`,`HP ${b.e.vidas}/${b.e.maxVidas} DEF ${b.e._bmAdventureDefense} dist ${Math.round(gap(b))} espera ${r(Math.max(0,b.wait))}`,Object.entries(b.cooldowns).filter(e=>e[1]>0).map(([k,v])=>k+' '+r(v)).join('  ')||'sem recargas','efeitos '+b.fx.size+'  projeteis '+s.spritesTE.length,...(extra?[extra]:[])];c.font='11px monospace';c.textAlign='left';c.textBaseline='top';c.fillStyle='#000a';c.fillRect(8,s.h-14-lines.length*14,470,6+lines.length*14);c.fillStyle='#fff';lines.forEach((t,i)=>c.fillText(t,14,s.h-10-(lines.length-i)*14));}finally{c.restore();}}

/* hall: the free floor in px. image(sheet), play(sound), fx: given by the encounter, which owns their resources. */
function create(scene,boss,at,{hall,room=null,random,fx,image,play,hp=boss.attributes.hp}){const style=styles[boss.movement?.type??'walk'];if(!style)throw Error('Movimento de chefe desconhecido: '+boss.movement.type);const {body,hurt,attributes:t}=boss;
 const e=new Sprite({x:at.x,y:at.y,w:body.w,h:body.h,direcao:0,vidas:hp,maxVidas:hp,standardSpd:t.speed*LYRA,imagem:'boss:'+boss.id,collisionBox:{...body},hurtBox:{...hurt},props:{tipo:'npc',boss:1,modelo:'boss'},
  _bmBoss:boss.id,_bmBossSolid:style.solid,_bmDamageSource:C.damageSource(boss),_bmAdventureEnemyKind:boss.id,_bmAdventureUltimateKind:'boss',_bmAdventureXP:0,_bmAdventureDefense:t.defense,_bmAdventureContactDamage:t.contactDamage,
  mover(dt,real=dt){step(b,dt,real);},desenhar(c){draw(b,c);},
  // Against a solid body touching is enough to be hurt, since the two never overlap; whoever flies is met by overlapping.
  colidiuCom(o){if(b.state==='idle'||b.state==='defeat')return false;if(o!==scene.pc)return CollisionSystem.intersects(this,o);if(style.touch&&!style.touch(b))return false;const a=bodyOf(this);if(!style.solid)return CollisionSystem.overlaps(a,playerBox(scene),false);return CollisionSystem.overlaps({...a,w:a.w+1,h:a.h+1},playerBox(scene));}});
 const b={e,scene,boss,style,spec:null,tell:null,echoes:[],trails:[],court:null,show:null,last:null,flyer:null,immune:false,harmless:false,struck:false,calm:0,lift:0,rise:0,wing:0,resting:null,hall,room,random,fx,image,play,state:'idle',t:0,time:0,stage:0,tone:1,cooldowns:{},history:[],wait:0,walk:0,spark:1,flash:0,seen:hp,attack:null,angle:Math.PI/2,shapes:[],marks:[],angles:null,waves:[],moving:false,force:null,hitWall:false};brains.set(e,b);style.mount?.(b);return b;}
const start=b=>{set(b,'move');b.wait=.5;b.e.imune=0;b.style.start?.(b);};
// Nothing of the fight outlives the boss: no blow, marking, illusion or projectile.
function stop(b){set(b,'defeat');b.shapes=[];b.marks=[];b.angles=null;b.waves=[];b.tell=null;b.resting=null;b.fx.clear();b.style.stop?.(b);const s=b.scene;for(const p of s.spritesTE)if(p._bmBossShot){p._bmBossShot.spent=true;p._collisionExpired=true;if(!s.toRemove.includes(p))s.toRemove.push(p);}root.BMAdventureEffects.calm(s);}
/* The last stand of a boss that has one: its life is gone and so is everything of the fight; what follows only has to be survived. */
const finaleOf=b=>{const a=b.boss.attacks[b.boss.finale];return a?[finales[a.type],a]:null;};
function lastStand(b){const f=finaleOf(b);if(!f)return false;stop(b);b.state='finale';b.attack=b.boss.finale;f[0].begin(b,f[1]);return true;}
// true when it is over; the caller decides the defeat.
function finaleStep(b,dt){const [f,a]=finaleOf(b);b.t+=dt;b.time+=dt;if(!f.step(b,a,dt))return false;f.end?.(b);stop(b);return true;}
// Whoever is not drawn as a common enemy: the boss and his copies, behind Lyra or before her.
const layer=(b,c,line,front)=>b.style.layer?.(b,c,line,front,b.state==='finale');
/* Clamps one axis of Lyra against the boss, or of the boss against Lyra. Same rule as the chests; an overlap is never deepened. */
function limit(s,box,delta,axis){const scene=s.scene,e=scene?.boss;if(!delta||!e?._bmBossSolid||!(e.vidas>0)||s!==scene.pc&&s!==e)return delta;const other=s===e?scene.pc:e;if(!other||!(other.vidas>0))return delta;
 const o=CollisionSystem.box(other),h=axis==='x',d=Math.sign(delta);if(Math.abs(h?box.y-o.y:box.x-o.x)>=(h?box.h+o.h:box.w+o.w)/2-.01)return delta;
 const at=h?box.x:box.y,to=h?o.x:o.y,room=(to-at)*d-(h?box.w+o.w:box.h+o.h)/2;if((to-at)*d<=0)return delta;return d*Math.min(Math.abs(delta),Math.max(0,room));}
return Object.freeze({styles,finales,strike,fire,shot,paths,set,skins,ready,playerBox,specOf,lastStand,finaleStep,layer,create,start,stop,step,begin,draw,drawRemains,drawFloor,drawDebug,dissipate,limit,clearance,gap,kinds,brain:e=>brains.get(e)??null});});
