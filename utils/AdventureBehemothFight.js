/* BM_BEHEMOTH_V1 — Behemoth in the engine: a style of AdventureBossFighter. He is a native enemy, so sword, magic, Defense, burn, skills,
 * equipment and Ultimates are those of the game; his course is AdventureBehemothBattle and his drawing AdventureBehemothView.
 * Obstacles are wall cells of the map while they stand: Lyra, every magic and he himself are stopped by the game's own collision. */
(function(root){'use strict';
const A=root.BMAdventureBehemothArena,B=root.BMAdventureBehemothBattle,C=root.BMAdventureBehemothCatalog,Snd=root.BMAdventureBehemothSounds,F=root.BMAdventureBossFighter,Z=A.Z,CAST='eruption';
/* Visible body by direction, in parts of the sprite: what Lyra can strike. The ground body never changes. */
/* What makes Lyra speak of each special: the first thing of it to be seen, how long until it is, and the state it must come from. */
const CUES=Object.freeze({fortaleza:['tiro',.1,'cerco'],cavernas:['salva-aviso',.2],ruinas:['dominio',.6],santuario:['julgamento-aviso',.3],vulcao:['erupcao',.6],neve:['congela',.3]});
const SEEN=Object.freeze([{w:.62,h:.82},{w:.9,h:.68},{w:.9,h:.68},{w:.62,h:.82}].map(Object.freeze));
function mount(b){const {scene,e}=b,K=C.merge(b.boss.rules),body=b.boss.body,size=b.boss.size,M=C.themes[b.room.theme],
  // The room of the game is the same for every partida; the obstacles belong to this fight.
  room=b.room.obstacles?b.room:{...b.room,obstacles:A.arrange({semente:b.random(),pecas:M.pecas.map(p=>p[1])})};let erupted=false,side=0;
 const f=b.fight={K,room,size,course:null,view:null,numb:0,grace:0,closed:false,walkIn:null,/* arrival: null, 'vem', 'fala', 'urra' or 'pronto' */arrival:null,way:null};let lava=null,rang=0,breath=0;
 // Silences what still sounds of this fight, but one of its sounds.
 const hush=but=>{for(const id of Object.keys(b.boss.sounds))if(id!==but)b.play.stop?.(id);};
 const note=(type,d={})=>{f.view?.event(type,d);if(type==='derrota')hush('ferido');for(const id of Snd.moments[type]?.(d,M.som)??[])b.play(id);if(type==='furia')b.aside?.(d.kind==='permanente'?'permanente':'furia',{priority:d.kind==='permanente'?2:1});else{const [cue,delay,from]=CUES[b.boss.variant];if(type===cue&&(!from||f.course.state===from))b.aside?.('especial',{priority:3,delay});}b.watch?.(type,d);},targets=root.BMAdventureBehemothTargets.create(scene,f,note);
 const tile=(x,y,v)=>{const q=scene.map?.cells?.[x]?.[y];if(q)q.tipo=v;};
 const cells=()=>{for(const o of f.course.obstacles)for(let i=0;i<o.w;i++)tile(o.c+i,o.r,o.live?A.WALL:A.FLOOR);if(f.closed)for(let x=12;x<15;x++)tile(x,15,A.WALL);};
 const box=()=>F.playerBox(scene),push=(x,y)=>targets.free(()=>{const p=scene.pc,was=p.x+p.y;if(x)CollisionSystem.axis(p,scene.map,x,'x');if(y)CollisionSystem.axis(p,scene.map,y,'y');CollisionSystem.sync(p,scene.map);return p.x+p.y!==was;});
 /* May Lyra stand here, clear of walls, pillars and of him? */
 const clear=(x,y,r)=>{if(!A.inHall({x:x-6,y:y-6,w:12,h:12}))return false;for(const [u,v] of [[-5.9,-5.9],[5.9,-5.9],[-5.9,5.9],[5.9,5.9]])if(CollisionSystem.solid(scene.map,Math.floor((x+u)/Z),Math.floor((y+v)/Z),scene.pc))return false;return targets.open(x,y)&&!(r&&B.touch(r,{x,y,w:13,h:13}));};
 /* The nearest free place around her. r: what she must be out of. */
 const nearest=r=>{const p=scene.pc,turn=r?Math.atan2(p.y-r.y,p.x-r.x):0;for(let d=2;d<=260;d+=2)for(let i=0;i<24;i++){const a=i/24*Math.PI*2+turn,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(clear(x,y,r)){Object.assign(p,{x,y,vx:0,vy:0});CollisionSystem.sync(p,scene.map);return;}}};let lost=0;
 const host={lyra:()=>({x:scene.pc.x,y:scene.pc.y,box:box()}),hurt:kind=>{const p=scene.pc,was=p.vidas,hit=F.strike(b,K.damage[kind],kind==='contato'?null:kind);lost=was-Math.max(0,p.vidas);return hit;},
  // What the last blow really took from her; and what feeds him, seen as any other cure.
  lost:()=>lost,heal(n){if(!(e.vidas>0)||c.state==='derrota')return;const hp=Math.min(e.maxVidas,e.vidas+n),up=hp-e.vidas;if(!(up>0))return;c.hp=e.vidas=b.seen=hp;root.BMAdventureDamageNumbers?.emit(scene,e,up,'heal');},
  shove:push,expel(r){if(!(scene.pc.vidas>0))return;const him=r??(c.solid()?{x:c.x,y:c.y,...body}:null);if(!targets.open(scene.pc.x,scene.pc.y,11)||him&&B.touch(him,box()))nearest(him);},
  /* Run over: she slides to the side of the charge, never ahead of it. Held on both sides, he goes over her. to: the only side allowed. */
  aside(r,dir,to){if(to)return push(to.x*4,to.y*4);const p=scene.pc,flat=dir===1||dir===2;if(!side)side=(flat?p.y-r.y:p.x-r.x)<0?-1:1;const go=()=>push(flat?0:side*4,flat?side*4:0);if(!go()){side=-side;go();}},
  // Never left inside him: the nearest free place.
  eject(r){side=0;const p=scene.pc;if(p.vidas>0&&B.touch(r,box()))nearest(r);},
  /* The whole ground shakes: Lyra loses her commands for a moment, wherever she is. No damage, no invulnerability, nothing of a hit. */
  numb(time){if(scene.pc.vidas>0)f.numb=time;},
  // He has come: Lyra speaks, he roars, and he waits there for the word of the encounter.
  speaks(){if(f.arrival==='vem')f.arrival='fala';return f.arrival==='fala';},
  ready(){if(!f.arrival)return true;f.arrival='pronto';return false;},
  on(type,d){if(type==='destruido')for(let i=0;i<d.o.w;i++)tile(d.o.c+i,d.o.r,A.FLOOR);if(type==='comeco'){f.closed=true;cells();}note(type,d);}};
 const c=f.course=B.create({rules:K,body,obstacles:room.obstacles,random:b.random,host,variant:b.boss.variant});
 /* Only the Erupção breaks obstacles, at its impact and before its damage is counted: a pillar that falls protects nobody. */
 function eruption(){const v=root.BMAdventureUltimateRuntime.eruptionVisual(scene);if(!v){erupted=false;return;}if(erupted||v.index<9)return;erupted=true;const r=root.BMAdventureUltimate.catalog.find(d=>d.id===CAST).radius;c.smash(q=>B.near(v,r,{x:q.x+q.w/2,y:q.y+q.h/2,w:q.w,h:q.h}),'erupcao');}
 /* In the air nothing reaches him: his box is far and, for the Erupção, he is as just struck. Only what he already carries, the burn, goes on. */
 const AWAY=1e5;
 function sync(){const s=SEEN[c.dir],h=s.h*size,air=c.state==='salto',q=c.seen(),at={x:q.x,y:q.y};Object.assign(e,{...at,direcao:c.dir,vx:0,vy:0,frame:c.frame,_bmBossSolid:c.solid(),_bmInvulnerable:!c.reachable()&&!air||c.sealed(),_bmAdventureDefense:K.defense,_bmAdventureContactDamage:K.damage.contato,hurtBox:{w:s.w*size,h,offsetX:0,offsetY:body.h/2+3-h/2-(air?AWAY:0)}});if(air)e.imune=Math.max(e.imune||0,1e-3);b.state=c.state==='derrota'?'defeat':c.reachable()?'move':'idle';}
 /* The variants with a special: 50% of life is a floor until it, and what does not reach him is seen and heard. */
 let clock=1,shot=null;const rung=new WeakSet(),block=(at=shot)=>{shot=null;if(clock-rang<.2)return;rang=clock;const q=c.seen();note('bloqueio',at?{x:at.x,y:at.y}:{x:q.x,y:q.y-body.h*.6});};
 if(c.theme)e._bmWard=Object.freeze({immune(o){if(!c.sealed())return false;shot=o??null;return true;},block:()=>block(),get floor(){return c.floor();},struck(){if(c.floor()>0&&e.vidas<=c.floor()){c.hp=e.vidas;note('ferido');sync();}}});
 /* Ice and lava of a variant: the rules of the game, by the place of Lyra instead of by the tile. */
 if(c.theme?.onLava)scene.updateLavaTerrain=function(q,dt){return Object.getPrototypeOf(this).updateLavaTerrain.call(this,c.theme.onLava(this.pc.x,this.pc.y)?{tipo:5}:q,dt);};
 function terrain(dt){const p=scene.pc;if(lava){lava.tipo=A.FLOOR;lava=null;}if(c.theme?.onIce)p.desaceleracao=c.theme.onIce(p.x,p.y)&&c.state!=='derrota'?.95**(60*dt):1;
  // Speed and magic look at the tile under her feet: it is lava for as long as she stands there.
  if(c.theme?.onLava?.(p.x,p.y)){const q=scene.map?.cells?.[Math.floor(p.x/Z)]?.[Math.floor(p.y/Z)];if(q&&q.tipo===A.FLOOR){q.tipo=5;lava=q;}}}
 /* dt: already slowed by the Ruptura; real: the clock of Lyra. */
 Object.assign(e,{desenhar(){},mover(dt,real=dt){e.imune=Math.max(0,(e.imune||0)-real);e.atingido=Math.max(0,(e.atingido||0)-real);if(f.arrival||!(e.vidas>0)||!(scene.pc?.vidas>0))return;eruption();
   if(e.vidas<c.hp){c.wounded(e.vidas);note('ferido');}c.step(dt);sync();targets.sync();},
  // He stops up to one step (55 px/s: 0.9 px) before her: the area of contact is that much larger, or it would hurt by chance.
  colidiuCom(o){if(o===scene.pc)return c.contact()&&!(f.numb>0)&&!(f.grace>0)&&CollisionSystem.overlaps({x:c.x,y:c.y,w:body.w+3,h:body.h+3},box());if(!c.reachable()||!CollisionSystem.intersects(this,o))return false;if(o.props?.modelo!=='espada')return true;// Refused, the blade gives neither its cut nor its sound: only the answer of the carapace, once for each swing.
   const seal=q=>{if(!q)return false;if(!c.sealed())return true;if(!rung.has(o)){rung.add(o);block(q);}return false;};
   // The blade does not reach him through a pillar.
   const p=scene.pc,h=CollisionSystem.box(this,'hurtBox'),spots=o._swordBlade?.filter(q=>CollisionSystem.overlaps(q,h,false))??[];return seal((spots.length?spots:[{x:Math.max(h.x-h.w/2,Math.min(h.x+h.w/2,p.x)),y:Math.max(h.y-h.h/2,Math.min(h.y+h.h/2,p.y))}]).find(q=>root.BMAdventureEruption.clearLine(scene.map,p.x,p.y,q.x,q.y)));}});
 /* After the blows of the step: what is only seen, and the clock of Lyra. */
 /* Commands back while he is upon her: contact waits until she is out, or until she could have been. */
 const against=()=>CollisionSystem.overlaps({x:c.x,y:c.y,w:body.w+3,h:body.h+3},box()),LEAVE=.6;let sizzle=.4;
 function tick(dt){const p=scene.pc;clock+=dt;if(f.arrival){c.step(dt);sync();}
  if(p.vidas>0&&!f.arrival&&!['entrada','espera','salto','derrota'].includes(c.state)&&(breath-=dt)<=0){breath=c.state==='exausto'?1.5:c.fury||c.irritation>1?1.4:2.4;note(c.state==='exausto'?'folego':'respiracao');}
  if(f.grace>0)f.grace=against()?Math.max(0,f.grace-dt):0;if(f.numb>0){
   // Vitalidade III: the charge of the magic waits; the state of the button is read again when her commands return.
   if(root.BMAdventureSkills.trait(scene,'stunResistance')>=100)root.BMAdventureMagic?.hold();
   f.numb=Math.max(0,f.numb-dt);p._bmLavaHit=f.numb>0?Math.max(p._bmLavaHit||0,.05):0;if(!f.numb){f.grace=against()?LEAVE:0;note('livre');}}terrain(dt);targets.scorch();
  // The burn he carries does not reach him either: said now and then, not at each of its beats.
  if(c.theme&&c.sealed()&&root.BMAdventureCombatEffects.burnStacks(scene,e)>0&&(sizzle-=dt)<=0){sizzle=1;block();}
  if(f.walkIn){const w=f.walkIn;w.t+=dt;const k=Math.min(1,w.t/w.time);p.y=w.from+(w.to-w.from)*k;p.direcao=3;p.frame+=8*dt;CollisionSystem.sync(p,scene.map);if(k<1)p.vy=-1;else{p.vy=0;f.walkIn=null;}}
  if(c.state==='derrota')c.step(dt);f.view?.step(dt,root.BMAdventureTemporal.delta(scene,e,'enemy',dt));}
 Object.assign(f,{targets,release(){targets.clear();if(lava)lava.tipo=A.FLOOR;lava=null;delete scene.updateLavaTerrain;scene.pc.desaceleracao=1;},hush,note,cells,tick,sync,eject:()=>host.eject({x:c.x,y:c.y,...body}),
  enter(){f.walkIn={t:0,time:1.3,from:A.start.y+58,to:A.start.y};c.enter();sync();},
  // The southern door falls behind Lyra and he comes in, by the time of the encounter.
  arrive(){f.closed=true;note('porta');f.arrival='vem';c.enter();cells();sync();},
  // The room as he leaves it, without a fight: diagnostics of the results.
  settle(){f.closed=true;c.state='derrota';for(const o of c.obstacles)if(o.intro)o.live=false;cells();f.view.step(9);sync();},
  life(hp){c.hp=e.vidas=b.seen=Math.max(1,Math.min(e.maxVidas,Math.round(hp)));}});
 f.view=root.BMAdventureBehemothView.create(scene,f,{b,image:b.image});cells();sync();}
for(const k of ['pisao','salto','floco','estilhaco','bomba','rocha','geiser','canhao','cerco','cristal','ricochete','fragmento','raiz','espinho','planta','pilar','julgamento','eco'])F.kinds[k]??={};
F.styles.colosso={solid:true,mount,// Resources that must be there before the room is seen: the arena is his.
 ready:(boss,image)=>Object.keys(boss.images).every(id=>image(id)?.complete!==false),
 slam(b){b.fight.arrive();},arriving:b=>b.fight.arrival==='vem',
 // His answer to the intro is the roar of the arrival. True while it lasts.
 react(b){const f=b.fight;if(f.arrival==='fala')f.arrival='urra';return f.arrival==='urra';},
 start(b){const f=b.fight;f.arrival=null;if(['investida','pisao','salto'].includes(b.force))f.course.only=b.force;f.course.begin();f.sync();},stop(b){const f=b.fight;f.numb=f.grace=0;f.release();b.scene.pc._bmLavaHit=0;f.course.wounded(0);f.sync();},settle:b=>b.fight.settle(),rest(){},life:(b,hp)=>b.fight.life(hp),
 tick(b,dt,encounter){if(encounter)b.fight.way=encounter.way;b.fight.tick(dt);},leave(b){b.fight.release();b.fight.hush();b.scene.pc._bmLavaHit=0;},
 // Without her commands: the tremor of the stomp and his arrival.
 carries:b=>b.fight.numb>0||b.fight.course.state==='entrada',
 limit(b,s,box,delta,axis){const d=F.limit(s,box,delta,axis);return s===b.scene.pc?b.fight.targets.stops(box,d,axis):d;},ground:(b,c)=>b.fight.view.ground(c),layer:(b,c,line,front)=>b.fight.view.layer(c,line,front),offset:b=>b.fight.view.offset(),
 status(b){const c=b.fight.course;return {state:c.state,kind:c.kind,stage:c.stage,irritation:c.irritation,fury:c.fury,run:c.run,carapace:c.carapace,obstacles:c.obstacles.filter(o=>o.live).length,numb:b.fight.numb};}};
root.BMAdventureBehemothFight=Object.freeze({SEEN});})(globalThis);
