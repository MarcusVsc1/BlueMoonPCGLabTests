/* BM_BOSS_V2 — the encounter with the boss of a phase: approach corridor, arena, conversation, fight, last stand if the boss
 * has one, defeat, rewards, results of the phase and interlude. Everything about the boss comes from its catalog entry; the fight itself is AdventureBossFighter. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureBossCatalog'):root.BMAdventureBossCatalog,common?require('../model/AdventureBossRooms'):root.BMAdventureBossRooms,common?require('./AdventureEffects'):root.BMAdventureEffects,common?require('./AdventureBossFighter'):root.BMAdventureBossFighter,common?require('../model/AdventureBossDialogues'):root.BMAdventureBossDialogues,common?require('./AdventureAsides'):root.BMAdventureAsides);if(common)module.exports=api;else root.BMAdventureBossRuntime=api;})(globalThis,function(root,C,R,Fx,F,Texts,Asides){'use strict';
const SIZE=R.SIZE,TIMES=Object.freeze({close:.6,present:.9,rewards:.35,bar:.6,themeFade:1.2,victoryFade:.2}),VICTORY='assets/victory.ogg';
const query=()=>new URLSearchParams(root.location?.search||'');
const runs=new WeakMap(),rooms=new WeakMap();
/* Looks of a boss made from its own sheet: hue, saturation and brightness of the purples (body) and of the pinks (wings); gold, white
 * and black stay. The file is never touched. Without pixels to read, the original look is used. */
function recolor(img,{body,wings,all}){const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,o=root.document.createElement('canvas');o.width=w;o.height=h;const c=o.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);const data=c.getImageData(0,0,w,h),d=data.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),k=mx-mn,sat=mx?k/mx:0;let hue=k?mx===r?((g-b)/k+6)%6:mx===g?(b-r)/k+2:(r-g)/k+4:0;hue*=60;
  const to=sat<.1&&!all?null:hue>=215&&hue<318?body:hue>=318||hue<18&&g<.75?wings:all?body:null;if(!to)continue;const S=Math.min(1,sat*to[1]),V=Math.min(1,mx*to[2]),f=n=>{const q=(n+to[0]/60)%6;return Math.round(255*V*(1-S*Math.max(0,Math.min(q,4-q,1))));};d[i]=f(5);d[i+1]=f(3);d[i+2]=f(1);}
 c.putImageData(data,0,0);return o;}
// image(id): a sheet of the boss, or one of its looks, made once.
function images(s,boss){const made=new Map(),plain=id=>s.assets.img(key(boss,'img',id)),tint=query().get('bmBossTint');return id=>{let r=boss.recolors?.[id];if(!r)return plain(id);if(id==='fury'&&boss.recolors[tint])r=boss.recolors[tint];const base=plain(r.of);if(!F.ready(base))return base;if(!made.has(id)){let o=base;try{o=recolor(base,r);}catch(error){root.console?.warn?.('[Blue Moon] recolor do chefe',id,error);}made.set(id,o);}return made.get(id);};}
const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
const Campaign=root.BMAdventureCampaign,themeId=run=>Campaign.themeOf(run);

// Theme of the arena, and of the form of who has several. ?bmBossTheme=: any theme that the boss has. Diagnostics.
const arenaTheme=(run,boss)=>{const asked=query().get('bmBossTheme');return boss&&Object.hasOwn(boss.arenas,asked??'')?asked:themeId(run);};

/* ---- plan ---- drawn once per phase, from the seed alone, among those that the partida has not met. */
const draw=(run,phase,defeated)=>C.draw(String(run.seed),{phase,theme:Campaign.themeOf(run,phase),level:run.level??1,defeated});
function bossOf(s){const run=s?._bmAdventure;if(!run||run.preparationFlow!==true)return null;let m=runs.get(run);if(!m){runs.set(run,m={drawn:new Map(),defeated:[]});for(let i=0;i<run.phaseIndex;i++)m.defeated.push(draw(run,i,m.defeated).id);} // a partida that a shortcut began further on
 if(!m.drawn.has(run.phaseIndex)){const boss=C.get(query().get('bmBossId')??'')??draw(run,run.phaseIndex,m.defeated);m.drawn.set(run.phaseIndex,C.grown(C.formOf(boss,arenaTheme(run,boss)),Campaign.growthOf(run.phaseIndex).boss));}
 return m.drawn.get(run.phaseIndex);}
// First room after the last map of the phase; null when the phase has no boss.
const first=s=>active(s)&&bossOf(s)?R.INDEX.approach:null;
// Illustrative numbers of ?bmBoss=results: shown on the screen, never written to the record of the phase.
const SAMPLE=Object.freeze({seconds:1122,kills:27,damageDealt:4386,damageReceived:312});
// Diagnostics: ?bmBoss=corridor|arena|results|interlude leaves the antechamber straight to that room.
function direct(s){const i={corridor:R.INDEX.approach,arena:R.INDEX.arena,results:R.INDEX.arena,interlude:Campaign.last(s._bmAdventure)?undefined:R.INDEX.interlude}[query().get('bmBoss')];return i!==undefined&&first(s)!==null?i:null;}
const Refuge=()=>root.BMAdventureRefugeRuntime;
const roleOf=s=>active(s)&&R.isRoom(s._bmAdventure,s._bmAdventure.mapIndex)?R.byIndex(s._bmAdventure.mapIndex):null;
/* Whether Aion waits in the Refuge that follows the phase: a decision of the progression, never of the room. After F1 he always does, and
 * no other phase leads there yet; the encounters with the Witch and the last battle will add theirs here. ?bmRefugeAion=0: diagnostics. */
const aionAfter=s=>s._bmAdventure.phaseIndex===0&&query().get('bmRefugeAion')!=='0';
function roomAt(s,index){if(index===R.INDEX.interlude)return Refuge().room(s,aionAfter(s));const boss=bossOf(s);return R.room(R.byIndex(index),boss?.arenas[arenaTheme(s._bmAdventure,boss)]);}
const descriptors=new Map();
function descriptor(s,index){const r=roomAt(s,index);if(!r)throw Error('Sala de chefe inexistente: '+index);if(!descriptors.has(r))descriptors.set(r,Object.freeze({id:r.id,role:'boss-'+r.role,columns:r.columns,lines:r.lines,...(r.size?{size:r.size}:{}),start:r.start,walls:Object.freeze([]),exit:null,portals:Object.freeze([]),generated:false,room:r}));return descriptors.get(r);}
const next={approach:R.INDEX.arena,arena:R.INDEX.interlude};
// The gate at the north of the room, or the portals of the interlude. after: where the interlude leads.
function portals(s,after){const role=roleOf(s);if(role==='interlude')return Refuge().portals(s,after);const r=roomAt(s,s._bmAdventure.mapIndex),st=rooms.get(s.map),x=(r.gate.x+r.gate.w/2)*SIZE,y=(r.gate.y+.5)*SIZE;return [{kind:'next',target:next[role],x,y,label:'',open:st?.gate.phase==='open',blockingReasons:[],pendingRequirements:[]}];}
const atGate=(s,p)=>roleOf(s)==='interlude'?Refuge().crossing(s,p):R.inGate(roomAt(s,s._bmAdventure.mapIndex),s.pc);

/* ---- resources ---- only of the drawn boss, asked for when Lyra reaches the corridor. */
const key=(boss,kind,id)=>`boss:${boss.id}:${kind}:${id}`;
function load(s,boss){const a=s.assets;for(const [id,src] of Object.entries(boss.images))if(!a.img(key(boss,'img',id)))a.loadImage(key(boss,'img',id),src);
 for(const [id,o] of Object.entries(boss.sounds))if(!a.audios?.[key(boss,'sfx',id)])a.loadAudio(key(boss,'sfx',id),o.src);
 if(!a.audios?.[key(boss,'bgm','theme')])a.loadAudio(key(boss,'bgm','theme'),boss.music.src); // decoded ahead: it must start on time
 if(!a.audios?.[VICTORY])a.loadAudio(VICTORY,VICTORY);
 Refuge().load(s);
 root.BMAdventureIntro?.preload?.();}
function player(s,boss){const last=new Map(),play=id=>{const o=boss.sounds[id];if(!o)return;const now=clock(s);if(o.gap&&now-(last.get(id)??-1)<o.gap)return;last.set(id,now);const [a,b]=o.pitch??[1,1];try{s.assets.play(key(boss,'sfx',id),o.gain,a+Math.random()*(b-a));}catch(error){root.console?.warn?.('[Blue Moon] som do chefe',id,error);}};
 // A long sound that something interrupts.
 play.stop=id=>{const own=s.assets.audios?.[key(boss,'sfx',id)];for(const c of s.assets.channels??[])if(own&&c.audio?.src===own.src&&!c.audio.paused){c.audio.pause();c.fim=0;}};return play;}
const clock=s=>rooms.get(s.map)?.clock??0;

/* ---- music ---- */
const Music=root.BMAdventureMusic,start=(s,src,loop)=>Music.start(s,src,loop),fade=(s,time)=>Music.fade(s,time),musicStep=(s,dt)=>Music.step(s,dt);

/* ---- rooms ---- */
// The black of a crossing waits for the art of the room behind it.
const styleOf=boss=>F.styles[boss?.movement?.type];
const ready=(s,index)=>{if(index===R.INDEX.interlude)return Refuge().ready(s);const boss=index===R.INDEX.arena?bossOf(s):null;return styleOf(boss)?.ready?.(boss,id=>s.assets.img(key(boss,'img',id)))??true;};
function enter(s,role){const boss=bossOf(s),r=roomAt(s,R.INDEX[role]),sample=role==='arena'&&query().get('bmBoss')==='results',open=role!=='arena'||sample;load(s,boss);
 const st={role,boss,room:r,clock:0,t:0,gate:{phase:open?'open':'closed',t:0,error:null},stage:open?'free':'enter',results:null,sample,talk:null,shut:false,brain:null,fx:null,bar:null,remains:null,reward:null,asides:Asides.create()};rooms.set(s.map,st);
 if(role==='interlude')return Refuge().enter(s,r);
 if(open)for(const c of r.gate.cells)s.map.cells[c.x][c.y].tipo=0;
 if(sample)Object.assign(s.pc,{x:(r.gate.x+r.gate.w/2)*SIZE,y:(r.gate.y+3)*SIZE});
 if(role!=='arena'||sample&&!styleOf(boss)?.settle)return;
 const image=images(s,boss),fx=Fx.create(image),q=query(),h=r.hall,run=s._bmAdventure;st.fx=fx;
 st.brain=F.create(s,boss,{x:(h.x+h.w/2)*SIZE,y:(h.y+(boss.movement?3:2))*SIZE},{hall:{x:h.x*SIZE,y:h.y*SIZE,w:h.w*SIZE,h:h.h*SIZE},room:r,random:C.stream(`${run.seed}:${run.phaseIndex}:${boss.id}:combat-v1`),fx,image,play:player(s,boss)});
 st.brain.say=which=>{if(st.stage!=='combat'||st.ask)return false;st.ask=which;return true;};
 st.brain.aside=(id,how)=>st.stage==='combat'&&s.pc.vidas>0&&st.asides.say(id,Texts.aside(boss,id),how);
 if(sample){st.brain.style.settle(st.brain);return;} // whoever stays in the room after the defeat is there
 s.estagio.sprites.push(st.brain.e);s.incluirInimigos();
 // Diagnostics: starting life, a single attack and the level of Lyra. Off without the parameter.
 const hp=Number(q.get('bmBossHP')),force=q.get('bmBossAttack'),level=Number(q.get('bmBossLevel'));if(hp>0)setHp(s,hp);if(boss.attacks[force]&&force!==boss.finale)st.brain.force=force;
 if(Number.isInteger(level)&&level>1&&level<=20){let xp=0;for(let i=run.level??1;i<level;i++)xp+=root.BMAdventureProgression.required(i);root.BMAdventureProgression.awardMilestone(s,'debug:boss-level',xp);}
 root.BMAdventureBossDiagnostics?.enter(s);}
const state=s=>active(s)&&s.map?rooms.get(s.map)??null:null;
const FIGHTING=['combat','parley','terminal'];
const to=(st,stage)=>{st.stage=stage;st.t=0;};
function closeDoor(s,st){st.shut=true;for(const c of st.room.door)s.map.cells[c.x][c.y].tipo=R.WALL;if(!st.brain?.style.slam?.(st.brain))sound(s,themeGate(s)?.sound);}
const themeGate=s=>root.BMAdventureDecorationCatalog?.room(themeId(s._bmAdventure))?.antechamber.gate;
const sound=(s,k)=>{try{if(k)s.assets.play(k);}catch(_){}};
/* Runs with the simulation, after the collisions of the step. */
function step(s,dt){if(!(dt>0))return;dt=Math.min(dt,.1);musicStep(s,dt);const st=state(s);if(!st)return;st.clock+=dt;st.t+=dt;st.fx?.step(dt);if(!s.paused)st.asides.step(dt);
 if(st.gate.phase==='opening'&&(st.gate.t+=dt)>=root.BMAdventureAntechamberRuntime.OPENING-1e-9){st.gate.phase='open';for(const c of st.room.gate.cells)s.map.cells[c.x][c.y].tipo=0;}
 if(st.bar){const b=st.bar,q=st.brain.e.vidas/st.brain.e.maxVidas;if(q<b.ratio){b.flash=1;b.hold=.35;b.ratio=q;}else b.ratio=q;b.flash=Math.max(0,b.flash-dt*6);b.hold-=dt;if(b.hold<=0)b.trail=Math.max(b.ratio,b.trail-dt*.45);b.alpha=FIGHTING.includes(st.stage)?Math.min(1,b.alpha+dt/TIMES.bar):b.alpha-dt/TIMES.bar;if(b.alpha<=0&&!FIGHTING.includes(st.stage))st.bar=null;}
 if(st.role==='interlude'){const pages=Refuge().step(s,dt,st.stage==='settle');if(pages){converse(s,st,pages,{aion:Refuge().portrait(s)},Refuge().skippable(s));if(!st.talk)Refuge().said(s,false);}
  if(Refuge().modal(s))to(st,'settle');else if(st.stage==='settle'&&!heldInput())to(st,'free');} // the button that ended it all cannot start another
 if(st.role!=='arena')return;
 st.brain?.style.tick?.(st.brain,dt,{way:st.gate.phase==='open'?1:st.gate.phase==='opening'?st.gate.t/root.BMAdventureAntechamberRuntime.OPENING:0});
 if(st.stage==='enter'){if(R.inHall(st.room,s.pc,s.pc.h)){freeze(s);closeDoor(s,st);to(st,'closing');}}
 else if(st.stage==='closing'){if(st.t>=(st.boss.presentation?.close??TIMES.close)&&!st.brain.style.arriving?.(st.brain)){to(st,'present');talk(s,st,'intro');}}
 else if(st.stage==='present'){if(!talking(s)&&(st.talked||st.t>=(st.boss.presentation?.present??TIMES.present))&&!st.brain.style.react?.(st.brain)){if(!st.replied&&!st.skipped&&Texts.get(st.boss.dialogue)?.reply){st.replied=true;talk(s,st,'reply');}else to(st,'release');}}
 else if(st.stage==='release'){if(!heldInput())fight(s,st);}
 else if(st.stage==='combat'){if(st.ending){st.ending=false;tools.kill(s);}else if(st.ask){to(st,'parley');talk(s,st,st.ask);}}
 // The boss has something to say in the middle of the fight: it waits for the words, and Lyra for her buttons to be up.
 else if(st.stage==='parley'){if(!talking(s)&&!heldInput()){st.ask=null;to(st,'combat');st.brain.style.resume?.(st.brain);}}
 // Only a living Lyra gets here: her death ends the step of the scene before it.
 else if(st.stage==='terminal'){if(s.pc.vidas>0&&F.finaleStep(st.brain,root.BMAdventureTemporal?root.BMAdventureTemporal.delta(s,st.brain.e,'enemy',dt):dt))conclude(s,st);}
 else if(st.stage==='defeat'&&st.hush){if(st.t>=st.hush){st.hush=0;talk(s,st,'final');}}
 else if(st.stage==='defeat'){if(!talking(s)&&!(st.talked&&heldInput())){const past=st.t;to(st,'vanish');if(st.boss.defeat.since)st.t=past;if(st.boss.defeat.stays){st.brain.style.rest(st.brain);return;}st.brain.play('defeat');const d=st.boss.defeat,b=st.brain;st.fx.add(st.boss.clips[d.flash],{x:b.e.x,y:b.e.y-20});for(let i=0;i<9;i++){const a=i*2.4,k=10+i%4*9;st.fx.add(st.boss.clips[d.clip],{x:b.e.x+Math.cos(a)*k,y:b.e.y-20+Math.sin(a)*k*.9,delay:i*d.duration/11,layer:'top'});}}}
 else if(st.stage==='vanish'){const p=Math.min(1,st.t/st.boss.defeat.duration);if(!st.boss.defeat.stays)st.remains={dark:Math.min(1,p*1.6),alpha:p<.45?1:1-(p-.45)/.55};if(p>=1){st.remains=null;reward(s,st);to(st,'rewards');}}
 else if(st.stage==='rewards'){if(st.t>=TIMES.rewards){st.gate.phase='opening';st.gate.t=0;sound(s,themeGate(s)?.sound);to(st,'free');}}}
function fight(s,st){to(st,'combat');st.ending=!!st.boss.finale&&query().get('bmBossAttack')===st.boss.finale; // diagnostics: straight to the last stand
 st.bar={ratio:1,trail:1,flash:0,hold:0,alpha:0};st.bar.ratio=st.bar.trail=st.brain.e.vidas/st.brain.e.maxVidas;F.start(st.brain);root.BMAdventureBossDiagnostics?.fight(s,st.brain);start(s,st.boss.music.src,st.boss.music.loop);}
const heldInput=()=>{if(typeof input==='undefined')return false;return ['espada','fireball','ultimate','resetSokoban'].some(k=>!!input.comandos?.[k]?.valor)||talkHeld;};
function freeze(s){s.pc.vx=s.pc.vy=0;}
/* Lyra stands still and cannot act from the closing of the passage until every button of the conversation is up. */
const locked=s=>{const st=state(s);return !!st&&(['closing','present','release','parley','settle'].includes(st.stage)||!!st.talk||!!Refuge()?.locked(s)||st.stage==='defeat'&&st.talked);};
// Moved by the boss, for a moment without command. Unlike a conversation, nothing else stops: not even the time of an Ultimate.
// The death of Lyra: whatever she was saying is cut.
const silence=s=>{state(s)?.asides.clear();};
const carried=s=>{const b=state(s)?.brain;return !!b?.style.carries?.(b);};

/* ---- conversation ---- over the live room, with the window and the controls of the prologue. */
let talkInput={held:new Set(),any:false,focused:true},talkHeld=false;const latched=new Set();
const face={lyra:{side:'left'}}; // everyone else speaks from the right
function talk(s,st,which){const pages=Texts.get(st.boss.dialogue)?.[which],p=st.boss.portrait;st.talked=!!pages?.length;if(st.talked)converse(s,st,pages,p?{boss:{image:s.assets.img(key(st.boss,'img',p.asset)),sx:p.sx,sy:p.sy,sw:p.sw,sh:p.sh}}:{},true,which);}
// source: page of the conversation that each laid page came from; a long one makes several.
function converse(s,st,pages,faces,skippable=true,which=null){const images={hud:s.assets.img('hud'),lyra:s.assets.img('lyraAdventurePortrait'),...faces};latched.clear();freeze(s);
 try{const laid=pages.flatMap((x,i)=>root.BMMessageWindow.layout(s.ctx,[x.portrait?{...x,side:face[x.portrait]?.side??'right'}:x],images).map((y,k)=>({...y,source:i,wait:k?0:x.wait})));st.talk={which,shown:-1,images,pages:laid,time:0,read:false,sequence:root.BMMessageSequence.create({pages:laid,skippable})};}catch(error){root.console?.error?.('[Blue Moon] diálogo',error);st.talk=null;}}
const talking=s=>!!state(s)?.talk;
function talkStep(s,dt){const st=state(s);if(!st)return;const {held,focused,any}=talkInput;talkHeld=any;if(!st.talk){if(Refuge()?.modal(s))Refuge().feed(s,talkInput,latched);latched.clear();return;}if(!focused){latched.clear();return;}
 const action=held.has('confirm')||latched.has('confirm'),cancel=['back','start'].some(k=>held.has(k)||latched.has(k));latched.clear();st.talk.time+=dt;const now=st.talk.sequence.step(dt,{action,cancel});const at=st.talk.sequence.snapshot().page;if(now==='complete'&&at===st.talk.pages.length-1)st.talk.read=true;
 // Looks and sounds that go with a line. Nothing may depend on them: a conversation can be skipped.
 const from=st.talk.pages[at]?.source;if(from!==st.talk.shown&&now!=='closing'&&now!=='closed'){st.talk.shown=from;st.brain?.style.cue?.(st.brain,st.talk.which,from);}
 if(now==='closed'){const {read}=st.talk;st.skipped=st.talk.sequence.snapshot().skipped;st.talk=null;if(st.role==='interlude')Refuge().said(s,read);}}
// Called by the main loop with the real buttons while a conversation or its release is on screen.
function feed(s,dt,data){talkInput=data;talkHeld=data.any;talkStep(s,dt);}
const modal=s=>{const st=state(s);return !!st&&(!!st.talk||!!Refuge()?.modal(s)||st.stage==='release'||st.stage==='parley'||st.stage==='settle'||st.stage==='defeat'&&!!st.talked);};

/* ---- defeat ---- Three separate moments: the life ends (a boss with a finale still has its last stand), the defeat, the rewards. */
const standing=(s,e)=>{const st=state(s);return st?.brain?.e===e&&st.stage==='combat'&&!!st.boss.finale&&query().get('bmBossFinale')!=='0'?st:null;};
// The blow that empties the life: true when its awards must wait for the defeat.
function defers(s,e,source){const st=standing(s,e);if(st)st.due=source;return !!st;}
// Instead of the common death. The boss leaves the lists of the scene: nothing can hit it any more, whatever the source.
function lastStand(s,e){const st=standing(s,e);if(!st||st.skip)return false;if(!(s.pc?.vidas>0))return true; // both fell at once: no victory
 if(!F.lastStand(st.brain))return false;to(st,'terminal');return true;}
function conclude(s,st){const e=st.brain.e;BMGameOver.kill(s);if(st.due)root.BMAdventureCombat.settleBoss(s,e,st.due);defeated(s,e);}
function defeated(s,e){const st=state(s);if(!st||st.brain?.e!==e||!['combat','terminal'].includes(st.stage))return false;st.asides.clear();F.stop(st.brain);s.boss=null;e.imune=0;root.BMAdventurePhaseStats?.add(s,'kills',1);fade(s,st.boss.music.fadeOut);to(st,'defeat');freeze(s);const d=st.boss.defeat;if(!d.stays)st.remains={dark:0,alpha:1};runs.get(s._bmAdventure)?.defeated.push(st.boss.id);if(d.reaction)st.hush=d.reaction;else talk(s,st,'final');return true;}
/* XP once, coins and a blue chest, from where the boss fell. Heals nothing. */
function reward(s,st){const {boss,brain:{e}}=st,run=s._bmAdventure,rnd=C.stream(`${run.seed}:${run.phaseIndex}:${boss.id}:rewards-v1`),w=boss.rewards,id=`boss:${run.phaseIndex}:${boss.id}`;
 root.BMAdventureProgression.awardMilestone(s,id,w.xp);
 if(w.gold){const [a,b]=w.gold;st.gold=a+Math.floor(rnd()*(b-a+1));root.BMAdventureMoney?.drop(s,st.gold,st.room.reward?.coins??{x:e.x,y:e.y});}
 if(w.equipment){const rarity=w.equipment.shares?root.BMAdventureRewardSelection.rarityOf(w.equipment.shares,rnd()):w.equipment.rarity,E=root.BMAdventureEquipment,worn=new Map(E.snapshot(s).map(i=>[i.slot,i])),pool=Object.keys(E.catalog).map(k=>E.get(k)).filter(i=>i.rarity===rarity&&worn.get(i.slot)?.id!==i.id),better=pool.filter(i=>worn.get(i.slot)?.rarity!==rarity),list=better.length?better:pool,item=list[Math.floor(rnd()*list.length)],at=chestCell(s,st,e);
  const sprite=root.BMAdventureRewardRuntime.createBossItem(s,id,item.id,at.x,at.y);if(sprite){st.reward={items:[sprite],color:'blue'};s.estagio.sprites.push(sprite);s.incluirInimigos();}}}
// Nearest free cell to the fallen boss that neither covers Lyra nor blocks the way out; the arena may have places of its own, in order.
function chestCell(s,st,e){const own=st.room.reward?.cells;if(own)return own.find(c=>Math.hypot((c.x+.5)*SIZE-s.pc.x,(c.y+.5)*SIZE-s.pc.y)>=44)??own.at(-1);
 const h=st.room.hall,g=st.room.gate,cells=[];for(let y=h.y+1;y<h.y+h.h-1;y++)for(let x=h.x+1;x<h.x+h.w-1;x++)if(Number(s.map.cells[x][y].tipo)===0&&!(y<h.y+3&&x>=g.x-1&&x<=g.x+g.w)&&Math.hypot((x+.5)*SIZE-s.pc.x,(y+.5)*SIZE-s.pc.y)>=44)cells.push({x,y,d:Math.hypot((x+.5)*SIZE-e.x,(y+.5)*SIZE-e.y)});return cells.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x)[0];}
const chest=s=>state(s)?.reward??null;

/* ---- results ---- of the phase, at the gate of the arena. True while they hold Lyra there. */
function results(s){const st=state(s);if(st?.role!=='arena'||st.results==='closed')return false;if(st.results)return true;st.results='open';
 const S=root.BMAdventurePhaseStats,run=s._bmAdventure;S.freeze(s);freeze(s);root.BMAdventureUltimateRuntime?.endPhase(s,true);root.BMAdventureStatusSystem?.remove(s,s.pc,'reflexes');s.inventory.dropKeys(s); // the phase ends here, and its keys with it
 root.BMAdventurePhaseResults.open({phaseIndex:run.phaseIndex,theme:Campaign.themes[themeId(run)].name,boss:`${C.fullName(st.boss)}, ${st.boss.fallen}`,stats:st.sample?SAMPLE:S.snapshot(s)});start(s,VICTORY,false);return true;}
/* By the main loop instead of the simulation. True when the player goes on; the crossing then follows by itself. After the last phase that exists there
 * is nowhere to go: the summary of the partida comes next, and then 'end', which is not a victory and unlocks nothing. */
function resultsStep(s,dt,data){const P=root.BMAdventurePhaseResults,st=state(s);Music.level(s,data.focused?P.fading():.35);if(!P.step(dt,data))return false;if(st.results==='ending')return 'end';if(!Campaign.last(s._bmAdventure)){st.results='closed';return true;}
 st.results='ending';s._bmAdventure.outcome='content-end';for(const k of ['BMAdventureRewardRuntime','BMAdventureCombatTelemetry'])root[k]?.finish(s,'content-end');P.ending({phases:s._bmAdventure.phaseIndex+1,level:s._bmAdventure.level??1,...root.BMAdventurePhaseStats.total(s)});return false;}

/* ---- drawing ---- */
const fixtures=new WeakMap();
function fixture(r){let f=fixtures.get(r);if(!f)fixtures.set(r,f=root.BMAdventureAntechamberRuntime.fixture({matrix:r.matrix,layout:r.layout,index:r.index,gateOf:s=>rooms.get(s.map)?.gate??{phase:'closed',t:0,error:null},shut:r.role==='arena'?r.door:null,role:r.role}));return f;}
function room(s){const st=state(s);if(!st?.room.layout||st.role==='interlude')return null;const f=fixture(st.room);return st.shut?f.sealed:f.masonry;}
const source=s=>{const st=state(s);return st?.room.layout&&st.role!=='interlude'?fixture(st.room).source(s):null;};
// An arena that paints itself, floor and walls.
function ground(s){const b=state(s)?.brain;if(!b?.style.ground||!s.ctx)return false;b.style.ground(b,s.ctx);return true;}
function floor(s){const st=state(s);if(!st?.fx||!s.ctx)return;F.drawFloor(st.brain,s.ctx);st.fx.draw(s.ctx,s.cameraX,s.cameraY,'floor');}
// Around Lyra: what stands behind her (front=false) and before her.
function layer(s,front){Refuge()?.layer(s,front);const st=state(s);if(!st?.fx||!s.ctx)return;const line=s.pc.y;if(!st.remains&&(st.boss.defeat.stays||['enter','closing','present','release','combat','parley','terminal'].includes(st.stage)))F.layer(st.brain,s.ctx,line,front);if(st.remains&&(st.brain.e.y>line)===front)F.drawRemains(st.brain,s.ctx,st.remains.dark,st.remains.alpha);st.fx.draw(s.ctx,s.cameraX,s.cameraY,'world',{line,front});if(front)st.fx.draw(s.ctx,s.cameraX,s.cameraY,'top');}
function overlay(s){const st=state(s);if(!st||!s.ctx)return;if(st.results==='closed')root.BMAdventurePhaseResults.dim(s); // the room stays dark until it fades out
 if(st.bar)root.BMAdventureBossHUD.draw(s,{...st.bar,name:C.fullName(st.boss)});
 st.asides.draw(s);
 if(st.role==='interlude')Refuge().menu(s);
 if(st.talk){const c=s.ctx,v=st.talk.sequence.snapshot();c.save();try{c.setTransform(1,0,0,1,0,0);c.scale(s.w/860,s.h/640);root.BMMessageWindow.draw(c,st.talk.images,st.talk.pages[v.page],{open:v.open,revealed:v.revealed,complete:v.state==='complete',closing:v.state==='closing',time:st.talk.time});}finally{c.restore();}}}
const debugging=()=>query().get('bmBossDebug')==='1';
function debug(s){Refuge()?.debug(s);const st=state(s);if(st?.brain&&s.ctx&&debugging()&&st.stage!=='free')F.drawDebug(st.brain,s.ctx);}

/* ---- lifecycle ---- */
// Leaving a room on the way to another map or phase.
function leaving(s,role){const st=state(s);if(st){st.asides.clear();st.fx?.clear();st.brain?.style.leave?.(st.brain);Fx.calm(s);}if(role==='interlude'||role==='last')fade(s,TIMES.themeFade);if(role==='arena')fade(s,TIMES.victoryFade);}
// Restart, title or a new partida: our track, stop and shake end here.
function reset(s){const old=s.map&&rooms.get(s.map),b=old?.brain;old?.asides.clear();if(b){b.style.leave?.(b);s.boss=null;/* or he would stay in the way of Lyra, unseen */}Fx.calm(s);latched.clear();talkHeld=false;root.BMAdventurePhaseResults?.close();Music.reset(s);}
/* ---- diagnostics ---- used from the console, with the fight on screen. */
function setHp(s,hp){const b=state(s)?.brain;if(b?.state==='finale')return false;if(!b||!(b.e.vidas>0)||!(hp>0))return false;const v=Math.max(1,Math.min(b.e.maxVidas,Math.round(hp<=1?b.e.maxVidas*hp:hp)));if(b.style.life)b.style.life(b,v);else b.e.vidas=b.seen=v;return true;}
// The partida of whoever uses them no longer reaches the real memory of Aion.
const tools=Object.freeze(Object.fromEntries(Object.entries({setHp,
 force(s,id){const b=state(s)?.brain;if(!b)return false;b.force=b.boss.attacks[id]?id:null;return b.force;},
 half(s){const b=state(s)?.brain;return !!b&&setHp(s,b.e.maxVidas/2);},
 kill(s){const st=state(s),e=st?.brain?.e;if(st?.stage!=='combat')return false;e.vidas=0;s.bmResolveEnemyDeath(e);return true;},
 // Straight to the defeat, without the last stand of who has one.
 finish(s){const st=state(s);if(!st?.brain)return false;if(st.stage==='terminal'){conclude(s,st);return true;}if(st.stage!=='combat')return false;st.skip=true;st.brain.e.vidas=0;s.bmResolveEnemyDeath(st.brain.e);return true;},
 // Beside the western wall, charging at it.
 wall(s){const b=state(s)?.brain;if(!b||!Object.values(b.boss.attacks).some(a=>a.type==='charge')||b.state==='idle'||b.state==='defeat')return false;const h=b.hall;b.e.x=h.x+90;b.e.y=h.y+h.h/2;s.pc.x=h.x+20;s.pc.y=b.e.y+40;F.begin(b,Object.keys(b.boss.attacks).find(k=>b.boss.attacks[k].type==='charge'));b.angle=Math.PI;b.e.direcao=1;return true;}}).map(([k,f])=>[k,(s,...a)=>{root.BMAdventureAionRuntime?.disqualify(s,'ferramenta: '+k);return f(s,...a);}])));
function status(s){const st=state(s);if(!st)return null;const b=st.brain;return {role:st.role,boss:st.boss.id,stage:st.stage,time:st.t,gate:st.gate.phase,shut:st.shut,talking:!!st.talk,aside:st.asides.snapshot(),read:!!st.talk?.read,locked:locked(s),bar:st.bar?{...st.bar}:null,results:st.results,gold:st.gold??null,reward:st.reward?.items[0]?.props.equipmentId??null,fight:b&&{course:b.style.status?.(b)??null,state:b.state,t:b.t,attack:b.attack,stage:b.stage,tone:b.tone,hp:b.e.vidas,maxHp:b.e.maxVidas,defense:b.e._bmAdventureDefense,cooldowns:{...b.cooldowns},history:[...b.history],shapes:b.shapes.length,effects:b.fx.size,x:b.e.x,y:b.e.y,hitWall:b.hitWall,echoes:b.echoes.length,court:b.court?.pattern??null,immune:b.immune,harmless:b.harmless,show:b.show?.kind??null,finale:b.last?{phase:b.last.phase,t:b.last.t,end:b.last.times.end}:null,shots:s.spritesTE.length}};}
/* Hooks of the scene for the boss of this room: what enters it, where Lyra may go, and the shake of the camera. */
const own=(s,hook)=>{const b=state(s)?.brain;return b?.style[hook]?b:null;};
const added=(s,o)=>{const b=own(s,'born');if(b)b.style.born(b,o);},limit=(o,box,delta,axis)=>{const b=own(o.scene,'limit');return b?b.style.limit(b,o,box,delta,axis):F.limit(o,box,delta,axis);},offset=s=>{const b=own(s,'offset');return b?.style.offset(b)??Fx.offset(s);};
return Object.freeze({TIMES,bossOf,first,direct,isRoom:(s,i)=>R.isRoom(s?._bmAdventure,i),after:(s,i)=>[next[R.byIndex(i)]??[]].flat(),descriptor,portals,atGate,ready,enter,step,musicStep,silence,ownsTheme:t=>Music.owns(t),locked,carried,added,modal,talking,feed,latch:n=>{if(n)latched.add(n);},blur:()=>{latched.clear();Refuge()?.blur();},
 defers,lastStand,defeated,chest,results,resultsStep,room,source,ground,floor,layer,overlay,debug,leaving,reset,status,tools,brain:s=>state(s)?.brain??null,fallen:s=>runs.get(s?._bmAdventure)?.defeated.at(-1)??null,limit,impactShot:p=>F.dissipate(p),hold:Fx.hold,offset});});
