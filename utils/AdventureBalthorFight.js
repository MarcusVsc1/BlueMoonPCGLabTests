/* BM_BALTHOR_V1 — Balthor in the engine: how a boss who never leaves his throne fights. A style of AdventureBossFighter, as the flight of
 * Vesper is: Balthor is a native enemy and his shots are native enemy shots, so life, Defense, skills, equipment, burn, magic and Ultimates
 * are those of the game. The course of the fight is AdventureBalthorBattle; the drawing, AdventureBalthorView. */
(function(root){'use strict';
const S=root.BMAdventureBalthorArena,G=root.BMAdventureBalthorAttacks,B=root.BMAdventureBalthorBattle,F=root.BMAdventureBossFighter,A=S.arena;
const TOP=A.pyramid.tiers.length,SLIDE=240,BREATH=4.6,SHUT=.45,anchor=A.pyramid.anchor,PARTS=S.parts(A),SHIELD=Object.freeze({offsetX:0,offsetY:-46,w:140,h:128});
// Sound of each event; the others are silent.
const SOUNDS=Object.freeze({despertar:['sobressalto','despertar'],irritado:['rugido'],energizar:['energizar'],mira:['mira'],rajada:['rajada'],dissipar:['dissipar'],recusa:['recusa'],bloqueio:['bloqueio'],transferencia:['transferencia'],alerta:['alerta'],colapso:['colapso'],inversao:['inversao'],tiro:['residual'],abrir:['abrir'],vulneravel:['vulneravel'],aviso:['aviso'],tremor:['tremor'],rampa:['fechar'],escorregou:['escorregar'],inspira:['bocejo'],corrente:['corrente'],sopro:['sopro'],virada:['fase2'],ligacao:['ligacao'],lamina:['giratorio'],ricochete:['ricochete'],ferido:['ferido'],derrota:['derrota'],portao:['portao','estrondo'],repouso:['dormir'],bolha:['bolha']});
const high=(x,y)=>S.height(A,x,y)>=TOP-1e-9,meets=(q,r)=>S.cross({x:q.x-q.w/2,y:q.y-q.h/2,w:q.w,h:q.h},r);

/* b: the brain that AdventureBossFighter made. b.fight holds everything of this fight; nothing is kept outside of it. */
function mount(b){const {scene,e}=b,K=B.rulesOf(b.boss),refusals=[-9,-9,-9,-9],swallowed=new WeakSet();let clock=0,erupted=null,snore=0,snoring=false;
 const f=b.fight={K,course:null,view:null,arena:A,slide:null,shield:0,refused:[0,0,0,0],shut:0,closing:false,way:0,awake:0,rage:null,words:null,bubbles:[],theme:b.room.theme};
 function note(type,d={}){f.view?.event(type,d);for(const id of SOUNDS[type]??[])b.play(id);b.watch?.(type,d);}
 /* ---- Balthor ---- the sword needs Lyra up there; a shot meets the shield or the visible body, never the clear corners of the sheet.
  * He does not hurt by touch. */
 Object.assign(e,{x:anchor.x,y:anchor.y,_bmInvulnerable:true,mover(){},desenhar(){},
  colidiuCom(o){if(o===scene.pc)return false;const bare=f.course.vulnerable();if(o.props?.modelo==='espada'&&!(bare&&high(scene.pc.x,scene.pc.y)))return false;const own=this.hurtBox;try{for(const p of bare?PARTS:[SHIELD]){this.hurtBox=p;if(CollisionSystem.intersects(this,o))return true;}return false;}finally{this.hurtBox=own;}}});
 // A valid attack left the top: the place of departure is written when a shot is born (born), and never again. Without one (burn), nothing to ask.
 const from=a=>!a||(a.props?a._bmHigh===true:high(a.x,a.y));
 e._bmWard=Object.freeze({immune(attack){const no=!(f.course.vulnerable()&&from(attack));if(no)f.shield=.25;return no;},block(){f.shield=.25;note('bloqueio');},
  // The first phase has a floor: reached, he is immune from this very blow on, so that nothing else of the same frame counts.
  get floor(){return f.course.floor();},struck(){if(f.course.floor()>0&&e.vidas<=f.course.floor()&&f.course.state==='aberta'){f.course.wounded(e.vidas);e._bmInvulnerable=true;}}});
 const free=()=>{const p=scene.pc;return !f.slide&&p.vidas>0&&!(p.atingido>0);};
 const hurt=kind=>F.strike(b,K.damage[kind],kind);
 const c=f.course=B.create({arena:A,rules:K,random:b.random,lyra:()=>{const p=scene.pc;return {x:p.x,y:p.y,box:F.playerBox(scene,'hurtBox'),free:free(),structure:S.raised(A,p.x,p.y)};},hurt,on,flying:()=>mine().filter(p=>p.kind==='giratorio').length});
 /* ---- shots ---- native: contact, Guarda de ferro, Reflexos and the Ruptura come with them. */
 /* A blade ends on Lyra; a residual shot goes through her, once hurt, and through anything but the outer walls. */
 function shoot(kind,o){const blade=kind==='giratorio',size=blade?18:12,shot=new Sprite({x:o.x,y:o.y,w:size,h:size,vm:o.speed,imagem:'flame',direcao:0,imune:0,desenhar(){},props:{tipo:'tiroE',modelo:'boss',bmDamageOrigin:'boss'},_bmBossShot:{brain:b,kind},_bmAdventureDamage:K.damage[kind],_bmDamageSource:root.BMAdventureBossCatalog.damageSource(b.boss,kind),kind,age:0,left:3,hits:0,trail:[],vx:Math.cos(o.angle)*o.speed,vy:Math.sin(o.angle)*o.speed,
   mover(dt){if(this._bmBossShot.spent)return;this.age+=dt;if(blade){const n=G.bounce(this,dt);this.trail=[{x:this.x,y:this.y},...this.trail].slice(0,7);if(n.hits>this.hits)note('ricochete',{x:n.x,y:n.y});Object.assign(this,{x:n.x,y:n.y,vx:n.vx,vy:n.vy,left:n.left,hits:n.hits});if(n.out)lose(this);}
    else{this.x+=this.vx*dt;this.y+=this.vy*dt;const h=S.hall;if(this.x<h.x+4||this.x>h.x+h.w-4||this.y<h.y-34||this.y>h.y+h.h-4)fade(this);}}});if(!blade){const meet=shot.colidiuCom;shot.colidiuCom=function(q){return !this.through&&meet.call(this,q);};}scene.adicionar(shot);}
 const lose=p=>{p._bmBossShot.spent=true;p._collisionExpired=true;if(!scene.toRemove.includes(p))scene.toRemove.push(p);},fade=p=>{note('sumiu',{x:p.x,y:p.y});lose(p);};
 const mine=()=>scene.spritesTE.filter(p=>p._bmBossShot&&!p._bmBossShot.spent&&!scene.toRemove.includes(p)),clear=()=>{for(const p of mine())fade(p);};
 function on(type,d={}){if(type==='tiro')shoot('residual',d);else if(type==='girar')shoot('giratorio',d);else if(type==='limpar'||type==='inspira')clear();else if(type==='escorrega'){slip();if(!f.slide)loosen();}else if(type==='fechada')loosen();else if(type==='fala'&&!b.say?.('yawn'))f.mute=true;note(type,d);}
 /* ---- slide ---- only the picture and the sound of a hit and of a fall: no damage, no invulnerability, no rule of holes. */
 function slip(){const p=scene.pc;if(!(p.vidas>0)||!S.raised(A,p.x,p.y))return;f.slide={t:0,x:p.x,y:p.y};root.BMAdventureMagic?.disarm('escorregamento');note('escorregou');}
 function put(x,y){const p=scene.pc;p.x=x;p.y=y;p.vx=p.vy=0;CollisionSystem.sync(p,scene.map);}
 function glide(dt){const p=scene.pc,{stair:r,front}=A.pyramid,g=f.slide;g.t+=dt;p.direcao=0;p._bmLavaHit=.1;const lead=g.y<r.y?.22:.08;if(g.t<lead){const k=g.t/lead;put(g.x+(S.CX-g.x)*k,g.y+(Math.max(g.y,r.y+4)-g.y)*k);return;}const y=p.y+SLIDE*dt*Math.min(1,.45+(g.t-lead)*2);put(S.CX,Math.min(y,front+22));if(y>=front+22){p._bmLavaHit=0;f.slide=null;note('desceu');}}
 // The stairs are gone: whoever stood at their very foot is put just outside the stone.
 function loosen(){const p=scene.pc;if(S.free(A,p.x,p.y))return;if(p.y>A.pyramid.stair.y)put(p.x,A.pyramid.front+S.HALF+1);}
 /* ---- towers ---- the sword cuts; any magic is swallowed. */
 function refuse(i,x,y){if(clock-refusals[i]<.22)return;refusals[i]=clock;f.refused[i]=.25;note('recusa',{i,x,y});}
 const swallow=w=>{swallowed.add(w);w.imune=3;w._collisionExpired=true;scene.toRemove.push(w);};
 const weapons=visit=>{for(const w of scene.spritesT)if(!w._collisionExpired&&!scene.toRemove.includes(w))visit(w,w.props?.modelo==='espada',w.props?.modelo==='fireball'&&!(w.imune>0)&&!swallowed.has(w));};
 function touchTowers(){weapons((w,sword,magic)=>{if(sword){for(const t of A.towers)if(w._swordBlade?.some(q=>meets(q,t.hurt)))c.cut(t.i);}
   else if(magic)for(const t of A.towers){if(c.towers[t.i].state==='dissipada'||!meets(CollisionSystem.box(w),{x:t.x-14,y:t.y-78,w:28,h:78}))continue;swallow(w);refuse(t.i,w.x,w.y);break;}});
  const v=root.BMAdventureUltimateRuntime.eruptionVisual(scene),done=v&&v.index>=9;if(done&&erupted!==v.x+','+v.y){erupted=v.x+','+v.y;for(const t of A.towers)if(c.towers[t.i].state!=='dissipada'&&Math.hypot(t.x-v.x,t.low.y-v.y)<=128)refuse(t.i,t.core.x,t.core.y);}else if(!v)erupted=null;}
 /* Asleep after the fight: whoever strikes him only gets one more bubble. */
 const BODY=PARTS.map(p=>({x:p.x-p.w/2,y:p.y-p.h/2,w:p.w,h:p.h}));
 function disturb(){weapons((w,sword,magic)=>{const hit=sword?high(scene.pc.x,scene.pc.y)&&w._swordBlade?.some(q=>BODY.some(r=>meets(q,r))):magic&&BODY.some(r=>meets(CollisionSystem.box(w),r));if(!hit)return;if(magic)swallow(w);if(clock-(f.bubbled??-9)<1)return;f.bubbled=clock;f.bubbles.push({t:0,side:f.bubbles.length%2?1:-1});note('bolha');});}
 const hush=()=>{if(snoring)b.play.stop?.('ronco');snoring=false;};
 const asleep=()=>c.state==='dormindo'&&!f.closing||c.state==='repouso'&&c.t>1.2;
 /* dt: real seconds. The Ruptura slows Balthor, his towers and his timers as it does with the other bosses; never Lyra. */
 function tick(dt){const p=scene.pc;clock+=dt;e.imune=Math.max(0,e.imune-dt);f.shield=Math.max(0,f.shield-dt);f.refused=f.refused.map(v=>Math.max(0,v-dt));if(f.rage!==null)f.rage+=dt;for(const q of f.bubbles)q.t+=dt;f.bubbles=f.bubbles.filter(q=>q.t<1.6);
  if(f.closing&&f.shut<1){f.shut=Math.min(1,f.shut+dt/SHUT);if(f.shut===1)c.wake();}
  // One snore every other breath, as he breathes in.
  if(asleep()){if((snore-=dt)<=0){snore=BREATH*2;snoring=true;b.play('ronco');}}else if(snoring)hush();
  if(e.vidas<c.hp&&!['derrota','repouso'].includes(c.state))c.wounded(e.vidas);
  if(c.state==='repouso')disturb();else if(c.state!=='derrota')touchTowers();
  if(p.vidas>0)c.step(root.BMAdventureTemporal.delta(scene,e,'enemy',dt));if(f.mute){f.mute=false;c.resume();}if(f.slide)glide(dt);e._bmInvulnerable=!c.vulnerable();f.view.step(dt);}
 Object.assign(f,{note,mine,clear,put,tick,hush,high,life(hp){c.hp=e.vidas=b.seen=Math.max(hp,Math.min(e.maxVidas,c.floor()||1));}});
 f.view=root.BMAdventureBalthorView.create(scene,f,{e,image:b.image,fort:()=>{const g=root.BMAdventureDecorationCatalog.get('fortaleza').antechamber.gate;return {...g,img:scene.assets.img(g.asset)};}});}

/* What the encounter asks of him (AdventureBossRuntime). */
const walk=f=>({open:['aberta','rampa'].includes(f.course.state)||['derrota','repouso'].includes(f.course.state)&&!!f.course.fell,gate:!f.closing,way:f.way>=1});
F.kinds.throne={};F.kinds.touch={form:'contact'};
F.styles.throne={solid:false,mount,
 // Resources that must be there before the room is seen: the arena is his.
 ready:(boss,image)=>Object.keys(boss.images).every(id=>image(id)?.complete!==false),
 slam(b){const f=b.fight;f.closing=true;f.hush();f.note('portao');return true;},
 /* Page of a conversation on screen. Only looks and sounds: conversations may be skipped. */
 cue(b,which,page){const f=b.fight;f.words={which,page};if(which==='intro'){f.awake=[.15,.15,.5,.7,.7,.85,.85,1,1][page]??1;if(page===7){f.rage=0;f.note('irritado');}}},
 start(b){const f=b.fight;f.closing=true;f.shut=1;f.awake=1;f.words=null;f.rage=null;f.course.begin();},
 resume(b){b.fight.words=null;b.fight.course.resume();},
 // Beaten: life is already gone; the course stops here and only rest leads out of it.
 stop(b){const f=b.fight,c=f.course;f.slide=null;b.scene.pc._bmLavaHit=0;if(c.floor()>0)c.phase=2;/* diagnostics: beaten before the special */c.wounded(0);f.clear();},
 // The room as he leaves it, without a fight: diagnostics of the results.
 settle(b){b.fight.course.set('repouso');},leave:b=>b.fight.hush(),
 rest(b){b.fight.words=null;b.fight.course.sleep();},
 tick(b,dt,{way}){b.fight.way=way;b.fight.tick(dt);},
 carries:b=>!!b.fight.slide,
 // Where a shot of Lyra leaves from, written once.
 born(b,o){if(o._bmHigh===undefined&&o.props?.tipo==='tiro'&&b.scene.pc)o._bmHigh=high(b.scene.pc.x,b.scene.pc.y);},
 dissipate(b,p){const d=p._bmBossShot;if(d.spent)return;if(p.kind==='residual'){p.through=true;return 'through';}b.fight.note('sumiu',{x:p.x,y:p.y});d.spent=true;p._collisionExpired=true;},
 life:(b,hp)=>b.fight.life(hp),
 /* One axis of Lyra against the pyramid, the towers, the gates and his body: small steps, so that a fast Lyra slides along a wall and never
  * jumps an edge. Whoever is already inside something is not held. */
 limit(b,s,box,delta,axis){const f=b.fight;if(s!==b.scene.pc)return delta;if(f.slide)return 0;const state=walk(f);if(!S.free(A,s.x,s.y,state))return delta;const n=Math.max(1,Math.ceil(Math.abs(delta)/2)),d=delta/n;let go=0;for(let i=0;i<n;i++){const v=go+d;if(!S.free(A,axis==='x'?s.x+v:s.x,axis==='y'?s.y+v:s.y,state))break;go=v;}return go;},
 ground:(b,c)=>b.fight.view.ground(c),layer:(b,c,line,front)=>b.fight.view.layer(c,line,front),offset:b=>b.fight.view.offset(),
 debug(b,c,x,y,box){const f=b.fight,k=f.course;c.strokeStyle='#ff5a4d';for(const d of G.dangers(k,f.K,A)){if(d.box)c.strokeRect(d.box.x-x,d.box.y-y,d.box.w,d.box.h);else for(const run of d.reach?G.strands(d):[[d.p,d.q]]){c.beginPath();run.forEach((q,i)=>i?c.lineTo(q.x-x,q.y-y):c.moveTo(q.x-x,q.y-y));c.stroke();}}for(const t of A.towers){c.strokeStyle='#61e07a';c.strokeRect(t.hurt.x-x,t.hurt.y-y,t.hurt.w,t.hurt.h);c.strokeStyle='#ffd84d';c.strokeRect(t.body.x-x,t.body.y-y,t.body.w,t.body.h);}
  return `${k.state} ${k.stage??''} t=${k.t.toFixed(1)} fase ${k.phase} ciclo ${k.cycles} torres ${k.states().join(' ')}`;},
 status(b){const f=b.fight,k=f.course;return {state:k.state,stage:k.stage,t:k.t,phase:k.phase,hp:k.hp,cycles:k.cycles,yawned:k.yawned,towers:k.states(),links:k.links.length,slide:!!f.slide,shut:f.shut,way:f.way,shots:f.mine().length};}};
root.BMAdventureBalthorFight=Object.freeze({SHIELD,walk});})(globalThis);
