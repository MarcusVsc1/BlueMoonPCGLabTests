/* BM_REFUGE_V1 — the Astral Refuge in play: Lyra taking shape, the button that only talks to Aion, the portals and the drawing.
 * BossRuntime owns the sequence of fixed rooms after a phase and calls this one for the interlude; the partida goes on untouched.
 * A conversation is only an integration point here (converse): its content, the memory of Aion and the shop come later. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureRefuge'):root.BMAdventureRefuge,common?require('./AdventureRefugeArt'):root.BMAdventureRefugeArt,common?require('./AdventureRefugeHUD'):root.BMAdventureRefugeHUD);if(common)module.exports=api;else root.BMAdventureRefugeRuntime=api;})(globalThis,function(root,R,A,HUD){'use strict';
const MUSIC='assets/magical.ogg',ARRIVE=.95,ITEM=1.6,key=k=>'refuge:'+k;
/* What the portals lead to. passage: the way on while the partida has a single real next phase; it says nothing about the Witch,
 * whose compulsory phase will have its own kind. sample: two portals, diagnostics only (?bmRefugePortals=2). */
const destinations=Object.freeze({passage:Object.freeze([{kind:'passage',color:'#b484ff'}]),sample:Object.freeze([{kind:'sample',color:'#58c8ff'},{kind:'sample',color:'#ff7a35'}])});
const query=()=>new URLSearchParams(root.location?.search||'');
const leads=()=>query().get('bmRefugePortals')==='2'?destinations.sample:destinations.passage;
const room=()=>R.rooms[leads().length];
const rooms=new WeakMap(); // map of the room -> state; a new partida or a new visit brings a new map
const state=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s.map?rooms.get(s.map)??null:null;
const active=s=>!!state(s);

/* ---- resources ---- asked for in the corridor of the boss; the room is only revealed with all of them settled. */
const img=a=>k=>a.img(key(k));
function load(s){const a=s.assets;for(const [k,f] of Object.entries(A.files))if(!a.img(key(k)))a.loadImage(key(k),'assets/'+f);if(!a.audios?.[MUSIC])a.loadAudio(MUSIC,MUSIC);}
function ready(s){load(s);return Object.keys(A.files).every(k=>s.assets.img(key(k))?.complete!==false);}
let art=null; // the last composition: the same portals are never composed twice in a row
function compose(s){const l=room().layout,refine=query().get('bmRefugeRefine')??'floor,clouds,seal',on=k=>refine.split(',').includes(k),id=l.portals.length+refine;if(art?.id===id)return art;
 const get=img(s.assets),began=root.performance?.now?.()??0;
 art={id,sky:art?.sky??A.sky(get('sky')),still:A.still(get,l,R.puffs(l,!on('clouds')),on('floor')?A.style:{...A.style,calm:0}),drifts:art?.drifts??A.drifts(get,A.style.tone),aion:A.aion(get),arch:A.arch(get),seal:A.sigil(get),turning:on('seal'),beams:A.beams(get),swirls:new Map(leads().map(d=>[d.color,A.swirl(get,d.color)])),build:0};
 art.build=(root.performance?.now?.()??0)-began;return art;}

/* ---- visit ---- */
function enter(s){const st={layout:room().layout,leads:leads(),clock:0,t:0,stage:'arrive',held:true,glow:leads().map(()=>0),item:0,seen:null,talks:0,cost:{frames:0,ms:0,max:0}};rooms.set(s.map,st);
 try{compose(s);}catch(error){root.console?.error?.('[Blue Moon] arte do Refúgio',error);} // the room still works and can be left
 // The phase is over: what was still burning or running from the fight does not follow Lyra here. Unspent charge is kept.
 root.BMAdventureStatusSystem?.clear(s,s.pc);root.BMAdventureUltimateRuntime?.endPhase(s,true);root.BMAdventurePhaseStats?.freeze(s);
 root.BMAdventureMusic.start(s,MUSIC,true);}
const locked=s=>state(s)?.stage==='arrive';
const portals=(s,target)=>state(s).layout.portals.map((p,i)=>({kind:'phase',target,x:p.x,y:p.y-8,label:'',open:true,blockingReasons:[],pendingRequirements:[],destination:state(s).leads[i].kind,portal:i}));
const crossing=(s,p)=>R.crossing(state(s).layout.portals[p.portal],s.pc);
/* Runs with the simulation. busy: a conversation is on screen. Returns the pages of a conversation when Lyra starts one. */
function step(s,dt,busy){const st=state(s);if(!st)return null;st.clock+=dt;st.t+=dt;
 st.glow=st.layout.portals.map((p,i)=>st.glow[i]+(R.approach(p,s.pc)-st.glow[i])*(1-Math.exp(-dt*5)));
 const node=s.inventory?.consumables?.selected,seen=node?.item?.props?.consumableId+':'+node?.quantity;if(!busy&&(st.seen!==null&&seen!==st.seen||s.inventoryHUD?.reveal>0||s.inventoryHUD?.flash>0))st.item=ITEM;else st.item=Math.max(0,st.item-dt);st.seen=seen;
 // Only a new press counts: what was already down on arrival, or during a conversation, does nothing until it is up.
 const held=typeof input!=='undefined'&&!!input.comandos?.espada?.valor,edge=held&&!st.held;st.held=held||busy;
 if(st.stage==='arrive'){if(st.t>=ARRIVE){st.stage='free';root.BMAdventureAionRuntime?.encounter(s);}return null;}
 if(!edge||busy||!R.near(st.layout,s.pc))return null;st.talks++;return conversation?.(s)??null;}
/* converse(scene) returns the pages to show, or null. The game has none yet; ?bmRefugeTalk=1 shows a sample. */
let conversation=query().get('bmRefugeTalk')==='1'?()=>[{speaker:'Aion',portrait:'aion',text:'[Diagnóstico] Interação com Aion. O retrato fica sempre do lado direito.'},{speaker:'Lyra',portrait:'lyra',text:'[Diagnóstico] Texto de teste, sem valor narrativo.'}]:null;
const converse=fn=>{conversation=fn;};

/* ---- drawing ---- around the characters that the scene draws. */
const now=()=>root.performance?.now?.()??0;
const lyra=st=>st.stage==='arrive'?Math.max(0,Math.min(1,(st.t/ARRIVE-.3)/.5)):1;
function things(st,front,feet){const l=st.layout,list=[...l.portals.map((p,i)=>[p.y-R.CELL,c=>A.portal(c,p,i,st.clock,st.glow[i],art.arch,st.leads[i].color,art.swirls.get(st.leads[i].color))]),[l.aion.y,c=>A.drawAion(c,l.aion,art.aion,st.clock)]];return list.filter(([y])=>y>feet===front);}
function floor(s){const st=state(s);if(!st)return false;const c=s.ctx,began=now();st.spent=0;if(!art)return true;c.save();try{c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;c.drawImage(art.sky,0,0);A.ambient(c,st.clock,false,art.drifts);c.translate(-R.CAMERA,0);c.drawImage(art.still,0,0);A.drawSeal(c,art.seal,st.layout.aion,art.turning?R.seal(st.clock):{angle:0,alpha:.55});}finally{c.restore();}st.spent+=now()-began;return true;}
function layer(s,front){const st=state(s);if(!st||!art)return;const c=s.ctx,began=now(),a=lyra(st);if(front)c.globalAlpha=1;c.save();try{c.globalAlpha=1;c.imageSmoothingEnabled=true;c.translate(-R.CAMERA,0);for(const [,draw] of things(st,front,s.pc.y+6))draw(c);
  if(front){if(st.stage==='arrive')A.arrival(c,art.beams,s.pc,st.t/ARRIVE);c.translate(R.CAMERA,0);A.ambient(c,st.clock,true,art.drifts);}else A.shadow(c,s.pc,a);}finally{c.restore();}
 if(!front)c.globalAlpha=a; // Lyra is drawn between the two halves
 st.spent+=now()-began;if(front){const k=st.cost;k.frames++;k.ms+=st.spent;k.max=Math.max(k.max,st.spent);}}
// Illustrative values of ?bmRefugeHud=high: drawn, never written to the partida.
const HIGH=Object.freeze({level:99,hp:12345,maxHp:12345,xp:1234567,nextXp:2345678,gold:9999999,mana:Object.freeze({current:4321,max:9876})});
function hud(s){const st=state(s);if(!st)return false;HUD.draw(s,query().get('bmRefugeHud')==='high'?HIGH:undefined,Math.min(1,st.item/.4));return true;}
const debugging=()=>query().get('bmRefugeDebug')==='1';
function debug(s){const st=state(s);if(!st||!debugging())return;const l=st.layout,c=s.ctx,Z=R.CELL;c.save();c.translate(-R.CAMERA,0);c.font='bold 10px monospace';c.textAlign='center';
 for(let y=0;y<R.ROWS;y++)for(let x=0;x<R.COLS;x++){const v=l.grid[y][x];if(!v)continue;c.fillStyle=l.solid.has(y*R.COLS+x)?'rgba(255,48,72,.55)':v===2?'rgba(90,200,255,.32)':'rgba(70,255,150,.26)';c.fillRect(x*Z+.5,y*Z+.5,Z-1,Z-1);}
 const tag=(v,x,y,color)=>{c.lineWidth=3;c.strokeStyle='#000';c.strokeText(v,x,y);c.fillStyle=color;c.fillText(v,x,y);},rect=(color,x,y,w,h)=>{c.strokeStyle=color;c.lineWidth=2;c.strokeRect(x,y,w,h);};
 for(const [i,p] of l.portals.entries()){rect('#ff5cf0',p.x-Z*1.5,p.y-Z,Z*3,Z-R.DEPTH);tag('travessia · '+st.leads[i].kind,p.x,p.y+30,'#ff9cf6');}
 const T=R.TALK,y=l.aion.y-6;rect('#ffcf66',l.aion.x-T.x,y-T.up,T.x*2,T.up+T.down);tag('Aion'+(R.near(l,s.pc)?' · ao alcance':''),l.aion.x,y+T.down+11,'#ffcf66');
 rect('#4dd2ff',l.start.x-6,l.start.y-6,12,12);const b=CollisionSystem.box(s.pc);rect('#fff',b.x-b.w/2,b.y-b.h/2,b.w,b.h);tag(`${Math.round(s.pc.x)},${Math.round(s.pc.y)} · HP ${s.pc.vidas} · Mana ${s.pc.mana}`,s.pc.x,s.pc.y+22,'#fff');c.restore();}
function status(s){const st=state(s);if(!st)return null;const k=st.cost;return {stage:st.stage,clock:st.clock,portals:st.leads.map(d=>d.kind),glow:[...st.glow],near:R.near(st.layout,s.pc),talks:st.talks,item:st.item,lyra:lyra(st),cost:{frames:k.frames,mean:k.ms/Math.max(1,k.frames),max:k.max,build:art?.build??0}};}
return Object.freeze({MUSIC,ARRIVE,destinations,room,active,load,ready,enter,locked,portals,crossing,step,converse,portrait:s=>s.assets.img(key('face')),floor,layer,hud,debug,status});});
