/* BM_BOSS_V1 — the encounter with the boss of a phase: approach corridor, arena, conversation, fight, defeat, rewards, results of
 * the phase and interlude. Everything about the boss comes from its catalog entry; the fight itself is AdventureBossFighter. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureBossCatalog'):root.BMAdventureBossCatalog,common?require('../model/AdventureBossRooms'):root.BMAdventureBossRooms,common?require('./AdventureEffects'):root.BMAdventureEffects,common?require('./AdventureBossFighter'):root.BMAdventureBossFighter,common?require('../model/AdventureBossDialogues'):root.BMAdventureBossDialogues);if(common)module.exports=api;else root.BMAdventureBossRuntime=api;})(globalThis,function(root,C,R,Fx,F,Texts){'use strict';
const SIZE=R.SIZE,TIMES=Object.freeze({close:.6,present:.9,rewards:.35,bar:.6,themeFade:1.2,victoryFade:.2}),VICTORY='assets/victory.ogg';
const query=()=>new URLSearchParams(root.location?.search||'');
const runs=new WeakMap(),rooms=new WeakMap();
const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
const themeId=run=>root.BMAdventureDecorationCatalog?.forPhase(run.phaseIndex)?.id??null;

/* ---- plan ---- drawn once per phase, from the seed alone. */
function bossOf(s){const run=s?._bmAdventure;if(!run||run.preparationFlow!==true)return null;let m=runs.get(run);if(!m)runs.set(run,m={drawn:new Map(),defeated:[]});
 if(!m.drawn.has(run.phaseIndex)){const forced=C.get(query().get('bmBossId')??'');m.drawn.set(run.phaseIndex,forced??C.draw(String(run.seed),{phase:run.phaseIndex,theme:themeId(run),level:run.level??1,defeated:m.defeated}));}
 return m.drawn.get(run.phaseIndex);}
// First room after the last map of the phase; null when the phase has no boss.
const first=s=>active(s)&&bossOf(s)?R.INDEX.approach:null;
// Illustrative numbers of ?bmBoss=results: shown on the screen, never written to the record of the phase.
const SAMPLE=Object.freeze({seconds:1122,kills:27,damageDealt:4386,damageReceived:312});
// Diagnostics: ?bmBoss=corridor|arena|results|interlude leaves the antechamber straight to that room.
function direct(s){const i={corridor:R.INDEX.approach,arena:R.INDEX.arena,results:R.INDEX.arena,interlude:R.INDEX.interlude}[query().get('bmBoss')];return i!==undefined&&first(s)!==null?i:null;}
const Refuge=()=>root.BMAdventureRefugeRuntime;
const roleOf=s=>active(s)&&R.isRoom(s._bmAdventure,s._bmAdventure.mapIndex)?R.byIndex(s._bmAdventure.mapIndex):null;
function roomAt(s,index){if(index===R.INDEX.interlude)return Refuge().room();const boss=bossOf(s);return R.room(R.byIndex(index),boss?.arenas[themeId(s._bmAdventure)]);}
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
function player(s,boss){const last=new Map();return id=>{const o=boss.sounds[id];if(!o)return;const now=clock(s);if(o.gap&&now-(last.get(id)??-1)<o.gap)return;last.set(id,now);const [a,b]=o.pitch??[1,1];try{s.assets.play(key(boss,'sfx',id),o.gain,a+Math.random()*(b-a));}catch(error){root.console?.warn?.('[Blue Moon] som do chefe',id,error);}};}
const clock=s=>rooms.get(s.map)?.clock??0;

/* ---- music ---- */
const Music=root.BMAdventureMusic,start=(s,src,loop)=>Music.start(s,src,loop),fade=(s,time)=>Music.fade(s,time),musicStep=(s,dt)=>Music.step(s,dt);

/* ---- rooms ---- */
// The black of a crossing waits for the art of the room behind it.
const ready=(s,index)=>index!==R.INDEX.interlude||Refuge().ready(s);
function enter(s,role){const boss=bossOf(s),r=roomAt(s,R.INDEX[role]),sample=role==='arena'&&query().get('bmBoss')==='results',open=role!=='arena'||sample;load(s,boss);
 const st={role,boss,room:r,clock:0,t:0,gate:{phase:open?'open':'closed',t:0,error:null},stage:open?'free':'enter',results:null,sample,talk:null,shut:false,brain:null,fx:null,bar:null,remains:null,reward:null};rooms.set(s.map,st);
 if(role==='interlude')return Refuge().enter(s);
 if(open)for(const c of r.gate.cells)s.map.cells[c.x][c.y].tipo=0;
 if(sample)Object.assign(s.pc,{x:(r.gate.x+r.gate.w/2)*SIZE,y:(r.gate.y+3)*SIZE});
 if(role!=='arena'||sample)return;
 const image=id=>s.assets.img(key(boss,'img',id)),fx=Fx.create(image),q=query(),h=r.hall,run=s._bmAdventure;st.fx=fx;
 st.brain=F.create(s,boss,{x:(h.x+h.w/2)*SIZE,y:(h.y+2)*SIZE},{hall:{x:h.x*SIZE,y:h.y*SIZE,w:h.w*SIZE,h:h.h*SIZE},random:C.stream(`${run.seed}:${run.phaseIndex}:${boss.id}:combat-v1`),fx,image,play:player(s,boss)});
 s.estagio.sprites.push(st.brain.e);s.incluirInimigos();
 // Diagnostics: starting life, a single attack and the level of Lyra. Off without the parameter.
 const hp=Number(q.get('bmBossHP')),force=q.get('bmBossAttack'),level=Number(q.get('bmBossLevel'));if(hp>0)setHp(s,hp);if(boss.attacks[force])st.brain.force=force;
 if(Number.isInteger(level)&&level>1&&level<=20){let xp=0;for(let i=run.level??1;i<level;i++)xp+=root.BMAdventureProgression.required(i);root.BMAdventureProgression.awardMilestone(s,'debug:boss-level',xp);}}
const state=s=>active(s)&&s.map?rooms.get(s.map)??null:null;
const to=(st,stage)=>{st.stage=stage;st.t=0;};
function closeDoor(s,st){st.shut=true;for(const c of st.room.door)s.map.cells[c.x][c.y].tipo=R.WALL;sound(s,themeGate(s)?.sound);}
const themeGate=s=>root.BMAdventureDecorationCatalog?.forPhase(s._bmAdventure.phaseIndex)?.antechamber?.gate;
const sound=(s,k)=>{try{if(k)s.assets.play(k);}catch(_){}};
/* Runs with the simulation, after the collisions of the step. */
function step(s,dt){if(!(dt>0))return;dt=Math.min(dt,.1);musicStep(s,dt);const st=state(s);if(!st)return;st.clock+=dt;st.t+=dt;st.fx?.step(dt);
 if(st.gate.phase==='opening'&&(st.gate.t+=dt)>=root.BMAdventureAntechamberRuntime.OPENING-1e-9){st.gate.phase='open';for(const c of st.room.gate.cells)s.map.cells[c.x][c.y].tipo=0;}
 if(st.bar){const b=st.bar,q=st.brain.e.vidas/st.brain.e.maxVidas;if(q<b.ratio){b.flash=1;b.hold=.35;b.ratio=q;}else b.ratio=q;b.flash=Math.max(0,b.flash-dt*6);b.hold-=dt;if(b.hold<=0)b.trail=Math.max(b.ratio,b.trail-dt*.45);b.alpha=st.stage==='combat'?Math.min(1,b.alpha+dt/TIMES.bar):b.alpha-dt/TIMES.bar;if(b.alpha<=0&&st.stage!=='combat')st.bar=null;}
 if(st.role==='interlude'){const pages=Refuge().step(s,dt,!!st.talk||st.stage==='settle');if(pages?.length)converse(s,st,pages,{aion:Refuge().portrait(s)});
  if(st.stage==='settle'&&!st.talk&&!heldInput())to(st,'free');} // the button that closed the conversation cannot start another
 if(st.role!=='arena')return;
 if(st.stage==='enter'){if(R.inHall(st.room,s.pc,s.pc.h)){freeze(s);closeDoor(s,st);to(st,'closing');}}
 else if(st.stage==='closing'){if(st.t>=TIMES.close){to(st,'present');talk(s,st,'intro');}}
 else if(st.stage==='present'){if(!talking(s)&&(st.talked||st.t>=TIMES.present))to(st,'release');}
 else if(st.stage==='release'){if(!heldInput())fight(s,st);}
 else if(st.stage==='defeat'){if(!talking(s)&&!(st.talked&&heldInput())){to(st,'vanish');st.brain.play('defeat');const d=st.boss.defeat,b=st.brain;st.fx.add(st.boss.clips[d.flash],{x:b.e.x,y:b.e.y-20});for(let i=0;i<9;i++){const a=i*2.4,k=10+i%4*9;st.fx.add(st.boss.clips[d.clip],{x:b.e.x+Math.cos(a)*k,y:b.e.y-20+Math.sin(a)*k*.9,delay:i*d.duration/11,layer:'top'});}}}
 else if(st.stage==='vanish'){const p=Math.min(1,st.t/st.boss.defeat.duration);st.remains={dark:Math.min(1,p*1.6),alpha:p<.45?1:1-(p-.45)/.55};if(p>=1){st.remains=null;reward(s,st);to(st,'rewards');}}
 else if(st.stage==='rewards'){if(st.t>=TIMES.rewards){st.gate.phase='opening';st.gate.t=0;sound(s,themeGate(s)?.sound);to(st,'free');}}}
function fight(s,st){to(st,'combat');st.bar={ratio:1,trail:1,flash:0,hold:0,alpha:0};st.bar.ratio=st.bar.trail=st.brain.e.vidas/st.brain.e.maxVidas;F.start(st.brain);start(s,st.boss.music.src,st.boss.music.loop);}
const heldInput=()=>{if(typeof input==='undefined')return false;return ['espada','fireball','ultimate','resetSokoban'].some(k=>!!input.comandos?.[k]?.valor)||talkHeld;};
function freeze(s){s.pc.vx=s.pc.vy=0;}
/* Lyra stands still and cannot act from the closing of the passage until every button of the conversation is up. */
const locked=s=>{const st=state(s);return !!st&&(['closing','present','release','settle'].includes(st.stage)||!!st.talk||!!Refuge()?.locked(s)||st.stage==='defeat'&&st.talked);};

/* ---- conversation ---- over the live room, with the window and the controls of the prologue. */
let talkInput={held:new Set(),any:false,focused:true},talkHeld=false;const latched=new Set();
const face={lyra:{side:'left'}}; // everyone else speaks from the right
function talk(s,st,which){const pages=Texts.get(st.boss.dialogue)?.[which],p=st.boss.portrait;st.talked=!!pages?.length;if(st.talked)converse(s,st,pages,{boss:{image:s.assets.img(key(st.boss,'img',p.asset)),sx:p.sx,sy:p.sy,sw:p.sw,sh:p.sh}});}
function converse(s,st,pages,faces){const images={hud:s.assets.img('hud'),lyra:s.assets.img('lyraAdventurePortrait'),...faces};latched.clear();freeze(s);
 try{const laid=root.BMMessageWindow.layout(s.ctx,pages.map(x=>x.portrait?{...x,side:face[x.portrait]?.side??'right'}:x),images);st.talk={images,pages:laid,time:0,sequence:root.BMMessageSequence.create({pages:laid,skippable:true})};}catch(error){root.console?.error?.('[Blue Moon] diálogo',error);st.talk=null;}}
const talking=s=>!!state(s)?.talk;
function talkStep(s,dt){const st=state(s);if(!st?.talk)return;const {held,focused,any}=talkInput;talkHeld=any;if(!focused){latched.clear();return;}
 const action=held.has('confirm')||latched.has('confirm'),cancel=['back','start'].some(k=>held.has(k)||latched.has(k));latched.clear();st.talk.time+=dt;if(st.talk.sequence.step(dt,{action,cancel})==='closed'){st.talk=null;if(st.role==='interlude')to(st,'settle');}}
// Called by the main loop with the real buttons while a conversation or its release is on screen.
function feed(s,dt,data){talkInput=data;talkHeld=data.any;talkStep(s,dt);}
const modal=s=>{const st=state(s);return !!st&&(!!st.talk||st.stage==='release'||st.stage==='settle'||st.stage==='defeat'&&!!st.talked);};

/* ---- defeat ---- */
function defeated(s,e){const st=state(s);if(!st||st.brain?.e!==e||!['combat'].includes(st.stage))return false;F.stop(st.brain);s.boss=null;e.imune=0;root.BMAdventurePhaseStats?.add(s,'kills',1);fade(s,st.boss.music.fadeOut);to(st,'defeat');st.remains={dark:0,alpha:1};runs.get(s._bmAdventure)?.defeated.push(st.boss.id);talk(s,st,'final');return true;}
/* XP once, coins and a blue chest, from where the boss fell. Heals nothing. */
function reward(s,st){const {boss,brain:{e}}=st,run=s._bmAdventure,rnd=C.stream(`${run.seed}:${run.phaseIndex}:${boss.id}:rewards-v1`),w=boss.rewards,id=`boss:${run.phaseIndex}:${boss.id}`;
 root.BMAdventureProgression.awardMilestone(s,id,w.xp);
 if(w.gold){const [a,b]=w.gold;st.gold=a+Math.floor(rnd()*(b-a+1));root.BMAdventureMoney?.drop(s,st.gold,{x:e.x,y:e.y});}
 if(w.equipment){const E=root.BMAdventureEquipment,worn=new Map(E.snapshot(s).map(i=>[i.slot,i])),pool=Object.keys(E.catalog).map(k=>E.get(k)).filter(i=>i.rarity===w.equipment.rarity&&worn.get(i.slot)?.id!==i.id),better=pool.filter(i=>worn.get(i.slot)?.rarity!==w.equipment.rarity),list=better.length?better:pool,item=list[Math.floor(rnd()*list.length)],at=chestCell(s,st,e);
  const sprite=root.BMAdventureRewardRuntime.createBossItem(s,id,item.id,at.x,at.y);if(sprite){st.reward={items:[sprite],color:'blue'};s.estagio.sprites.push(sprite);s.incluirInimigos();}}}
// Nearest free cell to the fallen boss that neither covers Lyra nor blocks the way out.
function chestCell(s,st,e){const h=st.room.hall,g=st.room.gate,cells=[];for(let y=h.y+1;y<h.y+h.h-1;y++)for(let x=h.x+1;x<h.x+h.w-1;x++)if(Number(s.map.cells[x][y].tipo)===0&&!(y<h.y+3&&x>=g.x-1&&x<=g.x+g.w)&&Math.hypot((x+.5)*SIZE-s.pc.x,(y+.5)*SIZE-s.pc.y)>=44)cells.push({x,y,d:Math.hypot((x+.5)*SIZE-e.x,(y+.5)*SIZE-e.y)});return cells.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x)[0];}
const chest=s=>state(s)?.reward??null;

/* ---- results ---- of the phase, at the gate of the arena. True while they hold Lyra there. */
function results(s){const st=state(s);if(st?.role!=='arena'||st.results==='closed')return false;if(st.results)return true;st.results='open';
 const S=root.BMAdventurePhaseStats,run=s._bmAdventure;S.freeze(s);freeze(s);root.BMAdventureUltimateRuntime?.suspend(s);
 root.BMAdventurePhaseResults.open({phaseIndex:run.phaseIndex,theme:root.BMAdventureDecorationCatalog.forPhase(run.phaseIndex).title,boss:`${C.fullName(st.boss)}, ${st.boss.fallen}`,stats:st.sample?SAMPLE:S.snapshot(s)});start(s,VICTORY,false);return true;}
// By the main loop instead of the simulation. True when the player goes on; the crossing then follows by itself.
function resultsStep(s,dt,data){const P=root.BMAdventurePhaseResults;Music.level(s,data.focused?1:.35);if(!P.step(dt,data))return false;state(s).results='closed';return true;}

/* ---- drawing ---- */
const fixtures=new WeakMap();
function fixture(r){let f=fixtures.get(r);if(!f)fixtures.set(r,f=root.BMAdventureAntechamberRuntime.fixture({matrix:r.matrix,layout:r.layout,index:r.index,gateOf:s=>rooms.get(s.map)?.gate??{phase:'closed',t:0,error:null},shut:r.role==='arena'?r.door:null}));return f;}
function room(s){const st=state(s);if(!st||st.role==='interlude')return null;const f=fixture(st.room);return st.shut?f.sealed:f.masonry;}
const source=s=>{const st=state(s);return st&&st.role!=='interlude'?fixture(st.room).source(s):null;};
function floor(s){const st=state(s);if(!st?.fx||!s.ctx)return;F.drawFloor(st.brain,s.ctx);st.fx.draw(s.ctx,s.cameraX,s.cameraY,'floor');}
// Around Lyra: what stands behind her (front=false) and before her.
function layer(s,front){Refuge()?.layer(s,front);const st=state(s);if(!st?.fx||!s.ctx)return;const line=s.pc.y;if(st.remains&&(st.brain.e.y>line)===front)F.drawRemains(st.brain,s.ctx,st.remains.dark,st.remains.alpha);st.fx.draw(s.ctx,s.cameraX,s.cameraY,'world',{line,front});if(front)st.fx.draw(s.ctx,s.cameraX,s.cameraY,'top');}
function overlay(s){const st=state(s);if(!st||!s.ctx)return;if(st.results==='closed')root.BMAdventurePhaseResults.dim(s); // the room stays dark until it fades out
 if(st.bar)root.BMAdventureBossHUD.draw(s,{...st.bar,name:C.fullName(st.boss)});
 if(st.talk){const c=s.ctx,v=st.talk.sequence.snapshot();c.save();try{c.setTransform(1,0,0,1,0,0);c.scale(s.w/860,s.h/640);root.BMMessageWindow.draw(c,st.talk.images,st.talk.pages[v.page],{open:v.open,revealed:v.revealed,complete:v.state==='complete',closing:v.state==='closing',time:st.talk.time});}finally{c.restore();}}}
const debugging=()=>query().get('bmBossDebug')==='1';
function debug(s){Refuge()?.debug(s);const st=state(s);if(st?.brain&&s.ctx&&debugging()&&st.stage!=='free')F.drawDebug(st.brain,s.ctx);}

/* ---- lifecycle ---- */
// Leaving a room on the way to another map or phase.
function leaving(s,role){const st=state(s);if(st){st.fx?.clear();Fx.calm(s);}if(role==='interlude'||role==='last')fade(s,TIMES.themeFade);if(role==='arena')fade(s,TIMES.victoryFade);}
// Restart, title or a new partida: our track, stop and shake end here.
function reset(s){Fx.calm(s);latched.clear();talkHeld=false;root.BMAdventurePhaseResults?.close();Music.reset(s);}
/* ---- diagnostics ---- used from the console, with the fight on screen. */
function setHp(s,hp){const b=state(s)?.brain;if(!b||!(b.e.vidas>0)||!(hp>0))return false;b.e.vidas=b.seen=Math.max(1,Math.min(b.e.maxVidas,Math.round(hp<=1?b.e.maxVidas*hp:hp)));return true;}
// The partida of whoever uses them no longer reaches the real memory of Aion.
const tools=Object.freeze(Object.fromEntries(Object.entries({setHp,
 force(s,id){const b=state(s)?.brain;if(!b)return false;b.force=b.boss.attacks[id]?id:null;return b.force;},
 half(s){const b=state(s)?.brain;return !!b&&setHp(s,b.e.maxVidas/2);},
 kill(s){const st=state(s),e=st?.brain?.e;if(st?.stage!=='combat')return false;e.vidas=0;s.bmResolveEnemyDeath(e);return true;},
 // Beside the western wall, charging at it.
 wall(s){const b=state(s)?.brain;if(!b||b.state==='idle'||b.state==='defeat')return false;const h=b.hall;b.e.x=h.x+90;b.e.y=h.y+h.h/2;s.pc.x=h.x+20;s.pc.y=b.e.y+40;F.begin(b,Object.keys(b.boss.attacks).find(k=>b.boss.attacks[k].type==='charge'));b.angle=Math.PI;b.e.direcao=1;return true;}}).map(([k,f])=>[k,(s,...a)=>{root.BMAdventureAionRuntime?.disqualify(s,'ferramenta: '+k);return f(s,...a);}])));
function status(s){const st=state(s);if(!st)return null;const b=st.brain;return {role:st.role,boss:st.boss.id,stage:st.stage,time:st.t,gate:st.gate.phase,shut:st.shut,talking:!!st.talk,locked:locked(s),bar:st.bar?{...st.bar}:null,results:st.results,gold:st.gold??null,reward:st.reward?.items[0]?.props.equipmentId??null,fight:b&&{state:b.state,t:b.t,attack:b.attack,stage:b.stage,tone:b.tone,hp:b.e.vidas,maxHp:b.e.maxVidas,defense:b.e._bmAdventureDefense,cooldowns:{...b.cooldowns},history:[...b.history],shapes:b.shapes.length,effects:b.fx.size,x:b.e.x,y:b.e.y,hitWall:b.hitWall}};}
return Object.freeze({TIMES,bossOf,first,direct,isRoom:(s,i)=>R.isRoom(s?._bmAdventure,i),descriptor,portals,atGate,ready,enter,step,musicStep,ownsTheme:t=>Music.owns(t),locked,modal,talking,feed,latch:n=>{if(n)latched.add(n);},blur:()=>latched.clear(),
 defeated,chest,results,resultsStep,room,source,floor,layer,overlay,debug,leaving,reset,status,tools,brain:s=>state(s)?.brain??null,fallen:s=>runs.get(s?._bmAdventure)?.defeated.at(-1)??null,limit:F.limit,impactShot:p=>F.dissipate(p),hold:Fx.hold,offset:Fx.offset});});
