/* Balthor — the page of the combat laboratory: a temporary partida of the real game in his arena, with the fight of the game itself
 * (AdventureBalthorFight, AdventureBalthorBattle, AdventureBalthorView) started at any moment and with other numbers. Only
 * balthor-combate-lab.html loads this; the game knows nothing of it. */
(function(root){'use strict';
const O=root.BMBalthorCombatOptions,S=root.BMAdventureBalthorArena,C=root.BMAdventureBossCatalog,F=root.BMAdventureBossFighter,D=root.BMAdventureBossDiagnostics,Snd=root.BMBalthorSounds,Z=32,M0=root.BMAdventureMode,A=S.arena,BOSS=C.get('balthor'),TRACK=BOSS.music.src,WON='assets/victory.ogg';
let cfg=null,scene=null,sound=null,brain=null,fight=null,trail=0,flash=0,clock=0,paused=false,queued=0,stale=true,offers=[],serial=0,turn=0,bar=0,over=0,again=false,loop=null,picks={},cost={n:0,total:0};
const U=()=>root.BMAdventureUltimate,b=()=>fight.course,put=(x,y,d)=>{fight.put(x,y);if(d!==undefined)scene.pc.direcao=d;},top=(dx=0,dy=0,d=3)=>put(S.CX+dx,A.pyramid.anchor.y+18+dy,d);
/* ---- Lyra ---- through the routines of the game. */
function learn(){const s=scene,want=O.lyra(cfg),E=root.BMAdventureEquipment;offers=want.gear.map(id=>({x:0,y:0,item:E.get(id,0)}));D.build(s,want,offers);
 if(cfg.suprema!=='nenhuma'){if(!U().snapshot(s)?.acquired&&U().offer(s))U().acquire(s,cfg.suprema);if(cfg.energia!=='vazia')charge();}}
const charge=()=>{for(let i=0;i<10&&U().snapshot(scene).energy<100;i++)U().awardPuzzle(scene,'laboratorio-'+serial++);};
/* ---- a new fight ---- a new temporary partida each time: nothing of the previous one is left. */
function restart(){const s=scene;brain?.style.leave(brain);root.BMAdventureDamageNumbers?.clearForPhase?.(s);s.paused=false;M0.start(s);root.BMAdventureAionRuntime?.disqualify(s,'laboratório de Balthor');s._bmAdventure.roomId='balthor-combate-lab';s._bmAdventure.mapIndex=root.BMAdventureBossRooms.INDEX.arena;
 for(const k of ['spritesE','spritesT','spritesTE','spritesXP','spritesO','spritesPoder','spritesEV','spritesTP','spritesSpike','toRemove'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;s.boss=null;
 s.estagio.mapa=s.map=new Grid({COLUMNS:S.COLUMNS,LINES:S.LINES,SIZE:Z,assets:s.assets,m:S.matrix()});Object.assign(s.pc,{charStop:0,atingido:0,imune:0,swCD:0,globalCD:0,spCD:0,direcao:3,_bmLavaHit:0});clock=bar=over=turn=flash=0;loop=null;
 const boss=O.boss(cfg);brain=F.create(s,boss,A.pyramid.anchor,{hall:S.hall,room:{theme:cfg.tema},random:C.stream(cfg.semente==='novo'?Math.random():cfg.semente),fx:{clear(){},size:0},image:id=>s.assets.img('boss:balthor:img:'+id),play:speak()});brain.watch=event;fight=brain.fight;s.adicionar(brain.e);s.estagio.sprites.push(brain.e);trail=boss.attributes.hp;learn();root.BMAdventureMusic.reset(s);arrange();s.updateCameraPosition();stale=true;api.onset?.();}
function second(){const v=b();v.phase=2;v.yawned=true;fight.life(Math.round(v.K.hp*v.K.bocejo.vida));}
const START={
 completa(){fight.shut=0;fight.closing=false;put(S.start.x,S.start.y+34,3);},
 sequencia(){b().cycle();put(S.CX,450,3);},
 parcial(){spent(1);b().tower(b().order[0],'dissipada');put(S.CX,450,3);},
 helice(){solo();again3(()=>3);put(420,452,1);},
 angulos(){solo();again3(()=>turn++%4);put(S.CX,440,3);},
 dissipar(){solo();for(let i=0;i<4;i++)b().tower(i,'energizada');put(S.CX-170,430,1);},
 cortar(){solo();again3(()=>3);b().charge(3,.2);put(A.towers[3].x+34,A.towers[3].y-4,1);},
 varias(){spent(3);put(S.CX,450,3);},
 'colapso-preparo'(){all();put(S.CX,450,3);},
 colapso(){all();put(S.CX,450,3);},
 residual1(){leftover(2);},residual2(){leftover(1,2);},residual(){leftover(0,1,3);},
 travessia(){leftover(0);put(650,340,3);},
 incompleto(){for(let i=0;i<4;i++)b().tower(i,i>1?'dissipada':'energizada');b().residual_();b().t=b().K.residual-2;put(S.CX,450,3);},
 abertura(){gone();b().open();put(S.CX,450,3);},
 fisica(){opened();top(0,4);},magica(){opened();top(0,10);},escorregar(){opened(b().K.janela-b().K.aviso-1);top(40,0,1);},
 ciclo2(){b().cycles=1;b().cycle();put(S.CX,450,3);},giratorios(){b().cycle();put(S.CX,450,3);},
 bocejo(){fight.life(Math.round(b().K.hp*b().K.bocejo.vida));b().due=true;b().reset();b().set('folego');put(S.CX,A.pyramid.front+20,0);},
 fase2(){b().cycle();put(S.CX,450,3);},
 conexoes(){solo();b().tower(3,'energizada');b().tower(1,'energizada');b().wire(3);b().wire(1);put(S.CX,450,3);},
 limiar(){opened();fight.life(b().floor()+30);top(0,4);},vitoria(){opened();fight.life(1);top(0,4);},
 derrota(){solo();again3(()=>3);b().charge(3,.4);put(S.CX,446,3);scene.pc.vidas=1;}};
START['completa-magica']=START.completa;START.convergencia=START.magica;START.erupcao=START.ruptura=START.fisica;
/* Towers that stay as they are: the cycle without its sequence; or one tower after another, for ever. */
const solo=()=>{b().reset();b().set('ciclo');},again3=next=>{loop=()=>{const v=b();v.reset();v.order=[next()];v.thrown=true;};loop();b().charge(b().order[0]);},all=()=>{for(let i=0;i<4;i++)b().tower(i,'energizada');b().collapse_();},leftover=(...l)=>{for(let i=0;i<4;i++)b().tower(i,l.includes(i)?'energizada':'dissipada');b().residual_();put(S.CX,450,3);},gone=()=>{for(let i=0;i<4;i++)b().tower(i,'dissipada');},opened=(t=0)=>{gone();b().set('aberta',t);event('vulneravel');};
/* The cycle with its first n towers already used and still energised, one second before what follows. */
const spent=n=>{const v=b();v.cycle();if(v.current>=0)v.tower(v.current,'inativa');v.volley=null;v.thrown=true;v.used=n;v.fired=v.order.slice(0,n);for(const i of v.fired){v.tower(i,'energizada');v.wire(i);}v.pause(v.K.descanso-1);};
function arrange(){const id=cfg.cenario,late=cfg.fase==='2'||['fase2','conexoes','giratorios','vitoria'].includes(id);if(late&&id!=='bocejo')second();fight.clear();fight.shut=1;fight.closing=true;fight.awake=1;START[id]();if(b().state!=='dormindo'){bar=1;tune();}}
/* ---- events ---- */
/* Sounds: the choice of the panel where there is one; the others are those of the catalog. */
const speak=()=>Object.assign(id=>{const own={ronco:'sono',bocejo:'bocejocurto'}[id]??id,o=BOSS.sounds[id];if(cfg.som!=='1')return;if(Snd.events[own]&&id!=='escorregar')sound.play(own);else scene.assets.play('boss:balthor:sfx:'+id,o.gain,o.pitch?.[0]??1);},{stop(){}});
function event(type,d={}){if(type==='descanso')loop?.();if(type==='ferido')flash=1;if(type==='derrota')root.BMAdventureMusic.fade(scene,1.6);if(O.scenarios[cfg.cenario].again?.includes(type))again=true;api.onevent?.(type,d);}
const tune=()=>{if(cfg.musica==='1'&&!root.BMAdventureMusic.owns(scene.gamer?.tema))root.BMAdventureMusic.start(scene,TRACK,true);};
/* ---- step ---- called where the game calls the boss. */
function step(dt){const s=scene,p=s.pc,v=b();clock+=dt;flash=Math.max(0,flash-dt*6);trail=Math.max(v.hp,trail-v.K.hp*.45*dt);
 if(v.state==='dormindo'&&!fight.closing&&p.y<S.hall.y+S.hall.h-10)brain.style.slam(brain);
 brain.style.tick(brain,dt,{way:0});if(v.state==='despertando'){fight.awake=Math.min(1,v.t/1.6);if(v.t>=2.2){F.start(brain);tune();}}
 bar=Math.max(0,Math.min(1,bar+(['dormindo','despertando','derrota','repouso'].includes(v.state)?-dt/1.2:dt/.6)));
 if(['derrota','repouso'].includes(v.state)){over+=dt;if(over>=2.4&&over-dt<2.4){brain.style.rest(brain);if(cfg.musica==='1')root.BMAdventureMusic.start(s,WON,false);}}
 root.BMAdventureMusic.step(s,dt);
 if(p.vidas>0){if(cfg.imortal==='1')p.vidas=p.maxVidas;if(cfg.manaInf==='1')p.mana=root.BMAdventureMana.snapshot(s).max;if(cfg.energia==='sempre'&&cfg.suprema!=='nenhuma'&&!U().snapshot(s)?.active)charge();}
 if(again&&p.vidas>0&&!fight.slide){again=false;setTimeout(restart);}}
function overlay(s){const v=b(),K=v.K;root.BMAdventureBossHUD.draw(s,{name:C.fullName(BOSS),ratio:v.hp/K.hp,trail:trail/K.hp,flash,alpha:bar});if(over>4.2){const c=s.ctx,x=s.w/2,y=330;c.save();c.globalAlpha=Math.min(1,(over-4.2)*1.5);c.textAlign='center';c.font='bold 28px "Cinzel", Georgia, serif';c.lineWidth=5;c.strokeStyle='#0b0d18';c.fillStyle='#ffe9b0';c.strokeText('Balthor derrotado',x,y);c.fillText('Balthor derrotado',x,y);c.font='15px Georgia, serif';c.strokeText('R: nova Partida do laboratório',x,y+26);c.fillText('R: nova Partida do laboratório',x,y+26);c.restore();}}
/* ---- commands ---- */
const zoom=()=>{const k=Number(cfg.escala),v=scene.ctx.canvas;Object.assign(v.style,{width:v.width*k+'px',height:v.height*k+'px',imageRendering:'pixelated',margin:'0'});};
function set(values){const old=cfg;cfg=O.choose(cfg,values);history.replaceState(null,'',location.pathname+'?'+O.address(cfg,location.search));zoom();
 if(old.cenario!==cfg.cenario||O.MOUNT.some(k=>old[k]!==cfg[k]))restart();else{if(old.musica!==cfg.musica){if(cfg.musica==='1'&&bar>0)tune();else root.BMAdventureMusic.reset(scene);}
  // Times and measures change at once, in the fight that is going on.
  const next=O.rules(cfg);for(const k of Object.keys(next))if(k!=='hp')fight.K[k]=next[k];}stale=true;api.onset?.();}
function boot(s){scene=s;cfg=O.config(location.search);const Boss=root.BMAdventureBossRuntime,pass=s.passo,failed=[];
 for(const [id,src] of Object.entries(BOSS.images)){const k='boss:balthor:img:'+id;s.assets.loadImage(k,src);s.assets.img(k).addEventListener('error',()=>failed.push(src));}for(const [id,o] of Object.entries(BOSS.sounds))s.assets.loadAudio('boss:balthor:sfx:'+id,o.src);s.assets.loadAudio(TRACK,TRACK);s.assets.loadAudio(WON,WON);
 sound=Snd.create(s.assets,()=>cfg.som==='1',{pick:e=>picks[e]??0,now:()=>clock});
 const fresh=x=>{setTimeout(restart);return M0.start(x);};root.BMAdventurePlanningLifecycle={...root.BMAdventurePlanningLifecycle,start:()=>true};root.BMAdventureMode=Object.freeze({...M0,start:fresh,restart:fresh,stepPhase:()=>false,drawPhase:()=>true});
 root.BMAdventureRewardRuntime=Object.freeze({...root.BMAdventureRewardRuntime,tagDrop:()=>undefined,acquireOffer:()=>undefined});const L=root.BMAdventureLavaRuntime;root.BMAdventureLavaRuntime=Object.freeze({...L,offers:x=>root.BMAdventureMode.active(x)&&offers.length?offers:L.offers(x)});
 // What the runtime of the bosses answers to the game, answered by this arena.
 root.BMAdventureBossRuntime=Object.freeze({...Boss,room:()=>null,source:()=>null,portals:()=>[],descriptor:()=>({id:'balthor-combate-lab',role:'boss-arena',columns:S.COLUMNS,lines:S.LINES,start:S.start,walls:[],exit:null,portals:[],generated:false}),locked:()=>false,modal:()=>false,hold:()=>false,floor(){},ground:()=>{if(!brain)return false;brain.style.ground(brain,s.ctx);return true;},carried:()=>!!brain?.style.carries(brain),added:(x,o)=>{if(brain)brain.style.born(brain,o);},limit:(o,box,delta,axis)=>brain&&o.scene===s?brain.style.limit(brain,o,box,delta,axis):delta,
  defers:()=>false,lastStand:()=>false,defeated(x,e){if(e!==brain?.e)return false;brain.style.stop(brain);return true;},impactShot:F.dissipate,step:(x,dt)=>{if(fight)step(dt);},layer:(x,front)=>{if(brain)brain.style.layer(brain,s.ctx,s.pc.y,front);},offset:()=>brain?.style.offset(brain)??null,overlay:x=>{if(fight)overlay(x);},debug(){if(fight)root.BMBalthorCombatPanel?.diagram(api);}});
 s.passo=function(dt){if(!fight||!root.BMAdventureMode.active(s))return pass.call(this,dt);if(paused&&!queued){if(stale)this.bmRenderFrame();stale=false;return;}if(paused){queued--;stale=true;}const from=performance.now();pass.call(this,(paused?api.tick:dt)*Number(cfg.velocidade));cost.n++;cost.total+=performance.now()-from;api.onframe?.();};
 addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName))return;if(e.code==='KeyR'&&!(BMGameOver.isActive?.()))restart();});
 s.paused=true;const wait=()=>{const bad=[...failed,...Object.values(s.assets.images).filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src.split('/').slice(3).join('/'))];if(bad.length){const p=document.createElement('p');p.id='labfail';p.textContent='Não carregou: '+[...new Set(bad)].join(', ')+'. Recarregue a página.';p.style.cssText='color:#ffd0a0;background:#401818;padding:12px;font:15px Arial;position:fixed;left:8px;top:8px;z-index:10';document.body.append(p);return;}
  if(s.assets.progresso()<100)return requestAnimationFrame(wait);s.paused=false;zoom();restart();root.BMBalthorCombatPanel?.open(api);root.__labReady=true;};requestAnimationFrame(wait);}
const api={boot,set,restart,charge,picks,tick:1/60,options:O,sounds:Snd,structure:S,arena:A,onframe:null,onset:null,onevent:null,pause(v=!paused){paused=v;return paused;},frame(){paused=true;queued++;},put:(x,y,d)=>put(x,y,d),
 get cfg(){return cfg;},get scene(){return scene;},get fight(){return fight;},get brain(){return brain;},get clock(){return clock;},get paused(){return paused;},cost(){const r=cost.total/Math.max(1,cost.n);cost={n:0,total:0};return r;}};
root.BMBalthorCombat=api;})(globalThis);
