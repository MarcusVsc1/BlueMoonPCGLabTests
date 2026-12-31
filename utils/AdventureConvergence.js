/* BM_CONVERGENCE_V1 — Convergência arcana: while the Ultimate lasts, salvos of three shots leave by themselves in the direction of Lyra.
 * Its only clock is the time left in AdventureUltimate: whatever freezes the bar freezes the wait for the next salvo with it.
 * Movement, collision, damage, shields, bosses and rewards are those of the game; impacts go through AdventureMagic. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureUltimate'):root.BMAdventureUltimate,common?require('./AdventureConvergenceArt'):root.BMAdventureConvergenceArt);if(common)module.exports=api;else root.BMAdventureConvergence=api;})(globalThis,function(root,U,Art){'use strict';
const D=U.catalog.find(d=>d.id==='arcane-convergence'),BUTTONS=['espada','fireball'],EPS=1e-7;
// Approved sounds: [key, volume, rate]. One event for the whole salvo, never one for each shot.
const SOUNDS=Object.freeze({start:['convergenceStart',.6],salvo:['convergenceSalvo',.3],impact:['convergenceImpact',.35],block:['magicParry',.5],mana:['convergenceMana',.22],end:['convergenceEnd',.3,1.2]});
const GAP=.09; // two equal impacts almost together are one sound
let era={}; // shots of the Convergência carry it; the end of the phase, of Lyra or of the partida changes it, the end of the time does not
let art=null,off=false,st=null,seen=null,clock=0,last=new Map();const held=new Set(),paid=new WeakSet();
const note=(type,o)=>seen?.({type,...o}),active=s=>root.BMAdventureCombat.active(s)&&U.arcaneActive(s),elapsed=s=>D.duration-U.snapshot(s).remaining;
const draw=f=>{if(off||!art)return false;try{f(art);return true;}catch(e){off=true;console.warn('Efeitos da Convergência desligados:',e);return false;}};
/* Once, at the loading screen: every picture is made before the first salvo. */
function warm(assets){if(art||off)return;try{const a=Art.create({image:n=>assets.img(n)});a.prepare(D.angle);art=a;}catch(e){off=true;console.warn('Efeitos da Convergência desligados:',e);}}
function say(s,event){if(event!=='salvo'&&clock-(last.get(event)??-9)<GAP)return;last.set(event,clock);const [key,volume,rate=1]=SOUNDS[event];s.assets?.play?.(key,volume,rate);}

/* ---- rules ---- */
/* Effective recharge of the common magic (equipment and global limit already inside), then the factor of the Ultimate, once. */
const interval=s=>root.BMAdventureCombat.magicCooldown(s,0)*D.cooldownFactor;
/* Centre, left and right of a direction, as unit vectors. */
const fan=({x,y})=>[0,-1,1].map(side=>{const a=side*D.angle*Math.PI/180;return {side,x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};});
// Bosses, summoned enemies, copies and pieces of puzzles return no mana.
const kindOf=e=>e?.props?.tipo!=='npc'||e.props.summoned||e.props.bmMimic||e.props.bmPuzzleMimic||e._bmBoss||e._bmAdventureUltimateKind==='boss'?null:e._bmAdventureVariantClassification==='elite'?'elite':'enemy';

/* ---- life of the Ultimate ---- */
function begin(s){st={run:s._bmAdventure,next:0,at:0,cast:-9,salvos:0};root.BMAdventureMagic?.disarm('Convergência');for(const b of BUTTONS)held.add(b);s.pc.spCD=0;draw(a=>a.start(s.pc));say(s,'start');note('start');}
function finish(s,dt){
 // A salvo due inside the last step still belongs to the Ultimate: without this a slow screen would lose it. Never one of the final instant itself.
 if(D.duration-st.at<=dt+EPS)while(st.next<D.duration-EPS)salvo(s);
 note('end',{reason:'tempo',salvos:st.salvos});st=null;draw(a=>a.end(s.pc));say(s,'end');}
/* The phase, the partida or Lyra ended: nothing of it stays. */
function stop(s){era={};if(st){note('end',{reason:'interrompida',salvos:st.salvos});st=null;draw(a=>a.clear());hush(s);}for(let i=(s.spritesT?.length??0)-1;i>=0;i--)if(s.spritesT[i]._bmMagic?.voice===voice)s.spritesT.splice(i,1);}
/* The sound of the activation, if it is still playing. */
function hush(s){const src=s.assets?.audios?.[SOUNDS.start[0]]?.src;if(src)for(const c of s.assets.channels??[])if(c.audio.src===src&&!c.audio.paused)c.audio.pause();}
/* Right after the clock of the Ultimate moved by dt, or when it was activated. */
function sync(s,dt=0){if(active(s)){if(st?.run!==s._bmAdventure)begin(s);}else if(st){if(s.pc?.vidas>0&&st.run===s._bmAdventure)finish(s,dt);else stop(s);}}

/* ---- salvos ---- */
function salvo(s){const p=s.pc,Magic=root.BMAdventureMagic,cast=Magic.conjure(s,st),born=p.direcao;cast.met=new Map();
 for(const d of fan(CollisionSystem.direction(born))){let age=0,from=null;
  const t=new Sprite({x:p.x,y:p.y,imagem:'flame',direcao:born,vm:220,w:12,h:12,imgX:0,imgY:1,imune:0,props:{tipo:'tiro',modelo:'fireball'},desenhar:desenhaTiro,
   // A mirror gives the shot one of the four directions; until then it keeps its own angle.
   mover(dt){const q=this.direcao===born?d:CollisionSystem.direction(this.direcao);age+=dt;this.frame+=8*dt;this.vx=q.x*this.vm;this.vy=q.y*this.vm;CollisionSystem.moveProjectile(this,dt);}});
  alinharOrigemFireball(t,p);from={x:t.x,y:t.y};root.BMAdventureCombat.prepareShot(s,t);Magic.launch(s,t,0,cast,voice);Object.assign(t._bmMagic,{side:d.side,era});
  const plain=t.desenhar;t.desenhar=function(c){const v=Math.hypot(this.vx,this.vy),u=v?{x:this.vx/v,y:this.vy/v}:d;if(!draw(a=>a.shot(s.ctx,{x:this.x-s.cameraX,y:this.y-s.cameraY,ux:u.x,uy:u.y,side:d.side,t:age,gone:Math.hypot(this.x-from.x,this.y-from.y),alpha:this.opacity})))plain.call(this,c);};
  s.adicionar(t);root.BMAdventureCombatTelemetry?.attack(s,t,'magic');}
 say(s,'salvo');note('salvo',{at:st.next,cast:cast.id,over:cast.over,dir:born,n:++st.salvos});st.cast=st.next;st.next+=interval(s);}
/* The native commands of Lyra, then the salvos, so that each one leaves with the direction of that moment. Not called while she has no control
 * (fall, conversation of a boss, transition): then nothing leaves. In a puzzle with isolated combat she has her own commands back. A wait longer than one interval gives a single salvo, never the lost ones. */
function drive(p){const s=p.scene;if(!root.BMAdventureCombat.active(s)){held.clear();return p.comportar();}
 const k=input.comandos,on=!!st&&active(s)&&!U.suspended(s);
 if(!on){for(const b of BUTTONS)if(!k[b].valor)held.delete(b);}
 else if(held.size<BUTTONS.length){root.BMAdventureMagic?.disarm('Convergência');for(const b of BUTTONS)held.add(b);} // back from a puzzle
 if(!held.size)return p.comportar();
 // Sword and manual magic do not exist now; a button that was down when it ended must go up first.
 const before=[...held].map(b=>[b,k[b].valor]);for(const [b] of before)k[b].valor=0;try{p.comportar();}finally{for(const [b,v] of before)k[b].valor=v;}
 if(!on)return;const t=st.at=elapsed(s);if(t-st.next>interval(s))st.next=t;while(st.next<=t+EPS&&st.next<D.duration-EPS)salvo(s);}

/* ---- impacts ---- what AdventureMagic tells of these shots. */
const voice=Object.freeze({
 direct(s,v){const n=(v.cast.met.get(v.e)??0)+1;v.cast.met.set(v.e,n);draw(a=>a.hit(v.x,v.y,{through:!v.stop,nth:n}));say(s,'impact');},
 block(s,v){draw(a=>a.block(v.x,v.y));say(s,'block');},
 none(s,shot){draw(a=>a.hit(shot.x,shot.y,{none:true}));},
 wall(s,shot){draw(a=>a.wall(shot.x,shot.y,shot._bmMagic.side));}});

/* ---- mana of a kill ---- called where the game credits a defeat: only what Lyra defeated, for good, once.
 * After the time is over only a shot of the Convergência still gives it. */
function defeated(s,e,source){if(source?.owner!=='player'||e?.vidas!==0||!(s.pc?.vidas>0)||paid.has(e)||!active(s)&&source.shot?._bmMagic?.era!==era)return 0;const kind=kindOf(e);if(!kind)return 0;paid.add(e);
 const max=root.BMAdventureMana.snapshot(s).max,back=root.BMAdventureCombat.recoverMana(s,Math.ceil(+(max*D.manaPerKill[kind]).toFixed(9)));if(back)say(s,'mana');note('kill',{e,kind,back});return back;}

/* ---- drawing ---- */
function step(s,dt){clock+=dt;draw(a=>a.step(dt));}
const lyra=(s,front)=>{if(!st||!active(s)||U.suspended(s))return;const t=elapsed(s);draw(a=>a.aura(s,front,{t,cast:t-st.cast}));};
const effects=s=>{if(root.BMAdventureCombat.active(s))draw(a=>a.draw(s.ctx,s.cameraX,s.cameraY,U.suspended(s)));};
return Object.freeze({SOUNDS,warm,interval,fan,kindOf,sync,stop,hush,drive,defeated,step,lyra,effects,
 // Another map of the same phase: the Ultimate goes on, what was drawn in the former one does not.
 leaveMap(){draw(a=>a.clear());},observe(f){seen=f;},status:()=>({off,ready:!!art,held:[...held],...(st&&{next:st.next,salvos:st.salvos}),...art?.status()})});});
