/* Laboratory of the Convergência arcana — the page: rooms, real Lyra, enemies and bosses around the experimental Ultimate of engine.js.
 * Only arcane-convergence-lab.html loads this. */
(function(root){'use strict';
const O=root.BMConvergenceOptions,S=root.BMConvergenceScenarios,Snd=root.BMConvergenceSounds,Art=root.BMConvergenceArt,Z=32,SHEETS='labs/arcane-convergence/recursos/animations/';
let cfg=null,scene=null,art=null,sound=null,game=null,room=null,home=null,targets=[],offers=[],Boss=null,clock=0,paused=false,queued=0,stale=true,waiting=false,demo=0,cost={n:0,total:0,max:0},serial=0;
const M0=root.BMAdventureMode,Scn=()=>S.list[cfg.scene],inside=()=>!!room&&!room.boss&&root.BMAdventureMode.active(scene),framed=()=>inside()&&cfg.theme==='fortaleza',U=()=>root.BMAdventureUltimate;
let planning=()=>{};

/* ---- rooms ---- */
function mount(r,at){const s=scene;for(const k of ['spritesE','spritesT','spritesTE','spritesXP','spritesO','spritesPoder','spritesEV','spritesTP','spritesSpike','toRemove'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;s.boss=null;
 s.estagio.mapa=s.map=new Grid({COLUMNS:r.columns,LINES:r.lines,SIZE:Z,assets:s.assets,m:r.matrix.map(l=>[...l])});home=at;Object.assign(s.pc,{...home,vx:0,vy:0,direcao:Number(cfg.dir),charStop:0,atingido:0,imune:0,swCD:0,globalCD:0,spCD:0});CollisionSystem.sync(s.pc,s.map);if(!r.boss)dig(s.map,r.matrix);}
/* Holes and abyss of the game itself. */
function dig(map,matrix){const d=Scn();if(!d.pits)return;for(const [x,y] of d.pits)map.cells[x][y].tipo=8,PitFallSystem.markPit(map.cells[x][y]);PitFallSystem.enableMap(map);if(!d.abyss)return;
 const rect={x:9,y:5,w:3,h:5},m=matrix.map((l,y)=>l.map((v,x)=>d.pits.some(p=>p[0]===x&&p[1]===y)?6:v));for(let x=9;x<12;x++)for(let y=5;y<10;y++)map.cells[x][y].bmAbyssTerrain=m[y][x]===6?'pit':'floor';const surface=root.BMAdventureAbyssSurface.create({rect,matrix:m,width:24});PitFallSystem.setSurface(map,surface);map.bmAbyssSurface=surface;}
function spawn(){const C=root.BMAdventureEnemyCatalog,f=CollisionSystem.direction(Number(cfg.dir)),turn=(x,y)=>f.x?[x*f.x,y]:[y,x*f.y];
 for(const [i,d] of Scn().foes.entries()){const v=d.elite?root.BMAdventureElitePlan.catalog.find(o=>o.kind===d.kind):null,[x,y]=turn(d.x,d.y),e=root.BMAdventureCombat.createEnemy(scene,{...C.stats(d.kind,1),x:5,y:5,slot:i,...(v?{variantId:v.id,variantClassification:'elite'}:{})});
  Object.assign(e,{x:home.x+x,y:home.y+y});CollisionSystem.sync(e,scene.map);if(d.dir!==undefined)e.direcao=d.dir;if(cfg.hp==='1')e.vidas=e.maxVidas=9999;else if(Scn().weak)e.vidas=1;targets.push(e);scene.estagio.sprites.push(e);}scene.incluirInimigos();}
const forced=()=>{const b=Scn().boss&&Boss.brain(scene);if(b)b.force=Scn().attack&&!b.court?Scn().attack:null;};
function meet(){const q=new URLSearchParams(location.search);q.set('bmBossId',Scn().boss);history.replaceState(null,'',location.pathname+'?'+q);const s=scene;s._bmAdventure.mapIndex=root.BMAdventureBossRooms.INDEX.arena;const boss=Boss.bossOf(s),r=root.BMAdventureBossRooms.room('arena',boss.arenas.fortaleza);room={...r,boss:true};mount(r,{x:12.5*Z,y:(r.lines-3)*Z});Boss.enter(s,'arena');const stage=()=>Boss.status(s)?.stage;
 for(let i=0;i<900&&stage()!=='combat';i++){Boss.step(s,.05);if(Boss.talking(s))Boss.feed(s,.05,{held:new Set(i%2?['back']:[]),any:false,focused:true});}const b=Boss.brain(s);if(!b)throw Error('Chefe não iniciado');targets=[b.e];s.pc.direcao=3;forced();}
/* Level, points, skills and equipment through the routines of the game. */
const diagnostic=(id,slot,name,bonuses)=>({x:0,y:0,item:Object.freeze({id:'lab-'+id,slot,name,description:'Só para diagnóstico.',bonuses:Object.freeze(bonuses)})});
function learn(){const s=scene,G=root.BMAdventureProgression,A=root.BMAdventureAttributePreview,E=root.BMAdventureEquipment,K=root.BMAdventureSkills,p=s.pc,b=O.BRACELETS[cfg.bracelet];
 for(let i=0;G.snapshot(s).level<Number(cfg.level)&&i<99999;i++)G.grant(s,20);const spend=Math.round(A.snapshot(s).points*{todos:1,alto:.75,metade:.5,nenhum:0}[cfg.points]);for(let i=0;i<spend;i++)A.allocate(s,'magicAttack');for(const [id,k] of [['arcane-reserve','reserve'],['piercing','pierce'],['focus','focus'],['quick-steps','steps'],['vitality','vitality']])for(let i=0;i<Number(cfg[k]);i++)K.acquire(s,id);
 offers=[];if(cfg.sword!=='0')offers.push({x:0,y:0,item:E.get('sword-enchanted',Number(cfg.sword)-1)});if(b.gear)offers.push({x:0,y:0,item:E.get(...b.gear)});if(b.haste)offers.push(diagnostic('recarga','bracelet','Bracelete de diagnóstico',{cooldownReduction:b.haste}));if(Number(cfg.manaPlus))offers.push(diagnostic('mana','body','Manto de diagnóstico',{maxMana:Number(cfg.manaPlus)}));for(const o of offers)E.replace(s,o);
 root.BMAdventureCombat.sync(s);p.vidas=Scn().frail?1:p.maxVidas;mana(cfg.manaNow);if(!U().snapshot(s)?.acquired&&U().offer(s))U().acquire(s,cfg.ult);charge();}
function mana(percent){const max=root.BMAdventureMana.snapshot(scene).max,edge=Math.ceil(max*.75-1e-9);scene.pc.mana=String(percent)==='75'?edge:String(percent)==='74'?edge-1:Math.round(max*Number(percent)/100);}
const charge=()=>{for(let i=0;i<10&&U().snapshot(scene).energy<100;i++)U().awardPuzzle(scene,'laboratorio-'+serial++);};
/* A new temporary partida each time: nothing of a fight reaches the next one. */
function enter(){const s=scene;game.reset();clock=0;demo=0;targets=[];root.BMAdventureDamageNumbers.clearForPhase(s);const q=O.address(cfg,location.search);q.delete('bmBossId');q.set('bmAdventureUltimate','demo');if(Scn().free){q.set('seed',cfg.seed);q.set('bmAdventureTheme',S.themes[cfg.theme].plain?'fortaleza':cfg.theme);}else{q.set('bmAdventureTheme','fortaleza');}history.replaceState(null,'',location.pathname+'?'+q);
 room=null;waiting=!!Scn().free;planning(waiting);s.paused=false;M0.start(s);root.BMAdventureAionRuntime?.disqualify(s,'laboratório da Convergência');
 if(!waiting){s._bmAdventure.roomId='arcane-convergence-lab';if(Scn().boss)meet();else{s._bmAdventure.mapIndex=root.BMAdventureBossRooms.INDEX.arena;const r=S.room(cfg.scene,cfg.theme,root.BMAdventureBossRooms),f=CollisionSystem.direction(Number(cfg.dir));room={...r,fixture:root.BMAdventureAntechamberRuntime.fixture({matrix:r.matrix.map(l=>l.map(v=>v===S.WALL?S.WALL:0)),layout:r.layout,index:r.index,gateOf:()=>({phase:'closed',t:0,error:null})})};
   mount(r,Number(cfg.dir)===2?{x:S.HOME.x*Z,y:S.HOME.y*Z}:{x:(12.5-f.x*5)*Z,y:(7.5-f.y*4)*Z});spawn();}learn();root.BMAdventureMode.updateCamera(s);}}
/* Generated phase: its antechamber opens by itself; Lyra is taken through it. */
function arrive(){const s=scene,st=M0.phaseStatus(s);if(!st?.preparation){learn();waiting=false;return;}if(root.BMAdventureAntechamberRuntime.status(s)?.phase==='open'&&!M0.transitionActive(s)){const g=root.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*Z,y:(g.y+.6)*Z});CollisionSystem.sync(s.pc,s.map);}}

/* ---- frame ---- */
const WALK={lateral:[[0,-1],[0,1]],frente:[[1,0],[-1,0]],giro:[[1,0],[0,1],[-1,0],[0,-1]],volta:[[0,-1],[1,0],[0,1],[-1,0]]},ARROWS=['esquerda','direita','cima','baixo'];
function guided(dt,run){if(cfg.walk==='manual')return run();const k=input.comandos,old=ARROWS.map(n=>k[n].valor),list=WALK[cfg.walk],leg=cfg.walk==='giro'?.7:.9,[x,y]=list[Math.floor(clock/leg)%list.length],want=[x<0,x>0,y<0,y>0];ARROWS.forEach((n,i)=>k[n].valor=want[i]?1:0);try{return run();}finally{ARROWS.forEach((n,i)=>k[n].valor=old[i]);}}
function simulate(dt,step){clock+=dt;music();const s=scene,p=s.pc,began=performance.now();if(cfg.still==='1')s.bmEnemyShouldAct=()=>false;else delete s.bmEnemyShouldAct;if(waiting)arrive();
 if(cfg.life==='1'&&p.vidas>0)p.vidas=p.maxVidas;if(cfg.hp==='1'&&!Scn().boss)for(const e of targets)if(e.vidas>0)e.vidas=e.maxVidas;
 if(!waiting&&p.vidas>0&&!U().snapshot(s)?.active){charge();if(cfg.auto==='1'&&(demo+=dt)>1){demo=0;activate();}}
 const b=Scn().boss&&cfg.still==='1'?Boss.brain(s):null,spot=b&&{x:b.e.x,y:b.e.y};if(b&&!b.attack)b.wait=9;
 guided(dt,()=>step.call(s,dt));if(b&&!b.attack&&b.e.vidas>0){Object.assign(b.e,spot);CollisionSystem.sync(b.e,s.map);}if(cfg.hp==='1'&&Scn().boss){const b=Boss.brain(s);if(b&&b.e.vidas>0&&Boss.status(s)?.stage==='combat'){b.e.vidas=b.e.maxVidas;b.seen=b.e.vidas;}}if(Scn().attack)forced();
 const t=performance.now()-began;cost.n++;cost.total+=t;cost.max=Math.max(cost.max,t);api.onframe?.();}

/* ---- commands of the panel ---- */
const activate=()=>root.BMAdventureUltimateRuntime.activate(scene),stop=()=>root.BMAdventureUltimateRuntime.endPhase(scene,true);
function apply(){if(art){art.set({aura:cfg.aura,power:Number(cfg.power),palette:cfg.palette,shot:cfg.shot,sides:cfg.sides,impact:cfg.impact,start:cfg.start,startTime:Number(cfg.startTime),end:cfg.end});art.prepare(cfg.angle);}sound?.prepare();const c=scene.ctx.canvas,k=Number(cfg.scale);Object.assign(c.style,{width:k>1?c.width*k+'px':'',height:k>1?c.height*k+'px':'',imageRendering:'pixelated'});}
function set(values){const old=cfg;cfg=O.choose(cfg,values);const q=O.address(cfg,location.search);history.replaceState(null,'',location.pathname+'?'+q);apply();if(Object.keys(O.options).some(k=>O.options[k].mount&&old[k]!==cfg[k]))enter();stale=true;api.onset?.();}
/* Two configurations side by side in time: 1 and 2. Without a stored one, only the cadence of `one`/`two` changes. */
const slots=[null,null],keep=i=>{slots[i]={...cfg,picks:{...cfg.picks}};};
function flip(i){stop();const own=slots[i],{one,two}=cfg;set(own?{...own,one,two}:{rate:i?two:one});queueMicrotask(()=>{stop();charge();activate();});}
/* The theme of the game goes on underneath; only its volume is taken away. */
let hushed=null;function music(){const t=scene.gamer?.tema;if(!t)return;if(cfg.bgm==='0'){if(t.volume>0){hushed=t.volume;t.volume=0;}}else if(hushed!==null){t.volume=hushed;hushed=null;}}
const blows={golpe(){const p=scene.pc;if(p.imune>0)return;root.BMAdventureCombat.contact(scene,targets[0]??{_bmAdventureContactDamage:20});p.imune=2;p.atingido=.3;scene.assets.play('damage');},
 queimadura(){for(const e of scene.spritesE)root.BMAdventureStatusSystem.apply(scene,e,'burn',{intensity:9,source:{owner:'player',id:'lab'}});},
 pocao(){const I=root.BMAdventureConsumables;if(scene.inventory.collect(scene,I.createPickup('mana-potion',0,0)))I.useSelected(scene);},mana};

function boot(s,{headless=false}={}){scene=s;cfg=O.config(location.search);Boss=root.BMAdventureBossRuntime;const L=root.BMAdventurePlanningLifecycle,W=root.BMAdventureRewardRuntime,V=root.BMAdventureLavaRuntime,step=s.passo,map=s.desenharMapa,play=s.assets.play,img=n=>s.assets.img('convergence:'+n)??s.assets.img(n);
 if(!headless){for(const n of Art.sheets)s.assets.loadImage('convergence:'+n,SHEETS+n+'.png');s.assets.loadImage('ultimateArcane','assets/Magic1.png');art=Art.create({image:img,pose:(dir,f)=>({img:s.assets.img('hero'),x:s.pc.imgX*144+f*48,y:s.pc.imgY*192+dir*48+1,w:48,h:47})});
  sound=Snd.create(s.assets,()=>cfg,{track:()=>BMAudio.create(),volume:(a,v)=>BMSettings.effect(a,v)});}
 game=root.BMConvergence.install(s,{cfg:()=>cfg,art,sound});
 planning=real=>{root.BMAdventurePlanningLifecycle=real?L:{...L,start:()=>true};};const again=()=>{if(cfg)setTimeout(enter);return M0.start(s);};
 root.BMAdventureMode=Object.freeze({...M0,start:again,restart:again,stepPhase:x=>room?false:M0.stepPhase(x),drawPhase:x=>room?true:M0.drawPhase(x)});
 root.BMAdventureBossRuntime=Object.freeze({...Boss,room:x=>inside()?framed()?room.fixture.sealed||room.fixture.masonry:null:Boss.room(x),source:x=>inside()?framed()?room.fixture.source(x):null:Boss.source(x),descriptor:(x,i)=>inside()?{id:room.id,role:'boss-arena',columns:room.columns,lines:room.lines,start:home,walls:[],exit:null,portals:[],generated:false,room}:Boss.descriptor(x,i),portals:(x,a)=>inside()?[]:Boss.portals(x,a),debug(x){Boss.debug(x);if(root.BMAdventureCombat.active(x))root.BMConvergencePanel?.overlay(x,api);}});
 // The rooms are outside the planned maps: what falls there is native, but does not enter the history of rewards of a phase.
 root.BMAdventureRewardRuntime=Object.freeze({...W,tagDrop:(...v)=>inside()?undefined:W.tagDrop(...v),acquireOffer:(...v)=>inside()?undefined:W.acquireOffer(...v)});
 root.BMAdventureLavaRuntime=Object.freeze({...V,offers:x=>root.BMAdventureMode.active(x)&&offers.length?[...offers,...(room?[]:V.offers(x))]:V.offers(x)});
 s.assets.play=function(key,...a){if(cfg.volume==='0'&&['shot','explosion','sword','sword2','sword3','damage'].includes(key))return;return play.call(this,key,...a);};
 s.desenharMapa=function(){const p=S.themes[cfg.theme].plain;if(!inside()||!p)return map.call(this);const c=this.ctx,m=this.map;c.fillStyle='#15171e';c.fillRect(0,0,this.w,this.h);for(let x=0;x<m.COLUMNS;x++)for(let y=0;y<m.LINES;y++){c.fillStyle=Number(m.cells[x][y].tipo)>=6?'#3b4050':p[(x+y)%2];c.fillRect(x*Z-this.cameraX,y*Z-this.cameraY,Z,Z);}};
 s.passo=function(dt){if(!cfg||!root.BMAdventureMode.active(s))return step.call(this,dt);if(paused&&!queued){if(stale)this.bmRenderFrame();stale=false;return;}if(paused){queued--;stale=true;}simulate((paused?1/60:dt)*Number(cfg.speed),step);};
 s.paused=true;const wait=()=>{if(s.assets.progresso()<100)return requestAnimationFrame(wait);s.paused=false;apply();enter();root.BMConvergencePanel?.open(api);root.__labReady=true;};requestAnimationFrame(wait);}
const api={boot,set,keep,flip,get slots(){return slots;},enter,activate,stop,blows,charge,options:O,sounds:Snd,scenarios:S,looks:Art,onframe:null,onset:null,pause(v=!paused){paused=v;return paused;},frame(){paused=true;queued++;},get cfg(){return cfg;},get scene(){return scene;},get art(){return art;},get sound(){return sound;},get game(){return game;},get clock(){return clock;},get targets(){return targets;},get boss(){return Boss.brain(scene);},
 cost(reset){const r={frames:cost.n,mean:cost.total/Math.max(1,cost.n),max:cost.max,look:(art?.cost(reset)??0)/Math.max(1,cost.n)};if(reset)cost={n:0,total:0,max:0};return r;}};
root.BMConvergenceLab=api;})(globalThis);
