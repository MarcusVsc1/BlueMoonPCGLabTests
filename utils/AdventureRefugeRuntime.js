/* BM_REFUGE_V1 — the Astral Refuge in play: Lyra taking shape, the button that only talks to Aion, the portals and the drawing.
 * BossRuntime owns the sequence of fixed rooms after a phase and calls this one for the interlude; the partida goes on untouched.
 * The Refuge and Aion are independent: whoever leads Lyra here says whether he is present, and without him the room keeps only his
 * place, with the seal out. What he says and his menu are AdventureAionTalk. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureRefuge'):root.BMAdventureRefuge,common?require('./AdventureRefugeArt'):root.BMAdventureRefugeArt,common?require('./AdventureRefugeHUD'):root.BMAdventureRefugeHUD,common?require('./AdventureAionTalk'):root.BMAdventureAionTalk,common?require('../model/AdventureCampaign'):root.BMAdventureCampaign,common?require('./AdventureDestination'):root.BMAdventureDestination);if(common)module.exports=api;else root.BMAdventureRefugeRuntime=api;})(globalThis,function(root,R,A,HUD,Talk,Campaign,Gate){'use strict';
const MUSIC='assets/magical.ogg',ARRIVE=.95,ITEM=1.6,key=k=>'refuge:'+k;
const query=()=>new URLSearchParams(root.location?.search||'');
/* Where the portals lead: one for each destination that the campaign offers, in the colour of its theme. ?bmRefugePortals=: diagnostics, these themes
 * (separated by commas) or 2 for two of those that exist, whatever the campaign would offer. */
function asked(){const v=query().get('bmRefugePortals'),all=Object.keys(Campaign.themes),list=v==='2'?all:(v??'').split(',').filter(id=>all.includes(id));return list.length?list.slice(0,2):undefined;}
const leads=s=>(Campaign.offer(s._bmAdventure,asked())?.shown??[Campaign.FIRST]).map(id=>Campaign.themes[id]); // no phase after this one: only diagnostics get here
const room=(s,aion=true)=>(aion?R.rooms:R.alone)[leads(s).length];
const rooms=new WeakMap(); // map of the room -> state; a new partida or a new visit brings a new map
const state=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s.map?rooms.get(s.map)??null:null;
const active=s=>!!state(s);

/* ---- resources ---- asked for in the corridor of the boss; the room is only revealed with all of them settled. */
const img=a=>k=>a.img(key(k));
function load(s){const a=s.assets;for(const [k,f] of Object.entries(A.files))if(!a.img(key(k)))a.loadImage(key(k),'assets/'+f);if(!a.audios?.[MUSIC])a.loadAudio(MUSIC,MUSIC);}
function ready(s){load(s);return Object.keys(A.files).every(k=>s.assets.img(key(k))?.complete!==false);}
let art=null; // the last composition: the same portals are never composed twice in a row
const swirls=new Map(); // colour of a theme -> the light inside its portals, made once
function compose(s){const l=state(s).layout,refine=query().get('bmRefugeRefine')??'floor,clouds,seal',on=k=>refine.split(',').includes(k),id=l.portals.length+refine,get=img(s.assets);for(const {portal} of state(s).leads)if(!swirls.has(portal))swirls.set(portal,A.swirl(get,portal));if(art?.id===id)return art;
 const began=root.performance?.now?.()??0;
 art={id,sky:art?.sky??A.sky(get('sky')),still:A.still(get,l,R.puffs(l,!on('clouds')),on('floor')?A.style:{...A.style,calm:0}),drifts:art?.drifts??A.drifts(get,A.style.tone),aion:A.aion(get),arch:A.arch(get),seal:A.sigil(get),out:A.sigil(get,'#5f6a8c'),turning:on('seal'),beams:A.beams(get),build:0};
 art.build=(root.performance?.now?.()??0)-began;return art;}

/* ---- visit ---- */
function enter(s,here=room(s)){const st={layout:here.layout,aion:here.aion,leads:leads(s),chosen:null,ask:null,left:null,clock:0,t:0,stage:'arrive',held:true,glow:here.layout.portals.map(()=>0),item:0,seen:null,talks:0,cost:{frames:0,ms:0,max:0}};rooms.set(s.map,st);if(st.aion)Talk.open(s);
 try{compose(s);}catch(error){root.console?.error?.('[Blue Moon] arte do Refúgio',error);} // the room still works and can be left
 // The phase is over: what was still burning or running from the fight does not follow Lyra here. Unspent charge is kept.
 root.BMAdventureStatusSystem?.clear(s,s.pc);root.BMAdventureUltimateRuntime?.endPhase(s,true);root.BMAdventurePhaseStats?.freeze(s);
 root.BMAdventureMusic.start(s,MUSIC,true);}
const locked=s=>state(s)?.stage==='arrive'||modal(s);
// Aion, or a portal, has the attention of Lyra: approach, menu, conversation or question. The buttons are theirs, over a scene that goes on.
const modal=s=>active(s)&&(Talk.busy(s)||!!state(s).ask);
// A portal lets Lyra through only after she said so.
const portals=(s,target)=>state(s).layout.portals.map((p,i)=>({kind:'phase',target,x:p.x,y:p.y-8,label:'',open:state(s).chosen===i,blockingReasons:[],pendingRequirements:[],destination:state(s).leads[i].id,portal:i}));
const crossing=(s,p)=>R.crossing(state(s).layout.portals[p.portal],s.pc);
/* Inside an arch the portal asks. After a no, it asks again only once Lyra has stepped out of it. */
function thresholds(s,st){const i=st.layout.portals.findIndex(p=>R.crossing(p,s.pc));if(i<0)st.left=null;else if(st.chosen===null&&!st.ask&&st.left!==i){st.ask={portal:i,question:Gate.ask(st.leads[i])};s.pc.vx=s.pc.vy=0;}}
function feed(s,data,latched){const st=state(s),a=st?.ask;if(!a)return Talk.feed(s,data,latched);const answer=Gate.press(a.question,data,latched);if(!answer)return;try{s.assets.play(answer==='move'?'bmMenuCursor':'bmMenuDecision',.65);}catch(_){}
 if(answer==='move')return;st.ask=null;if(answer==='go'&&Campaign.choose(s._bmAdventure,st.leads[a.portal].id))st.chosen=a.portal;else st.left=a.portal;}
function menu(s){const a=state(s)?.ask;if(a)Gate.draw(s.ctx,s.assets,a.question,Talk.hints().confirm,s.w,s.h);else Talk.draw(s);}
/* Runs with the simulation. busy: Aion has the buttons, or they are still down since. Returns the pages of a conversation when one starts. */
function step(s,dt,busy){const st=state(s);if(!st)return null;st.clock+=dt;st.t+=dt;
 st.glow=st.layout.portals.map((p,i)=>st.glow[i]+(R.approach(p,s.pc)-st.glow[i])*(1-Math.exp(-dt*5)));
 const node=s.inventory?.consumables?.selected,seen=node?.item?.props?.consumableId+':'+node?.quantity;if(!busy&&(st.seen!==null&&seen!==st.seen||s.inventoryHUD?.reveal>0||s.inventoryHUD?.flash>0))st.item=ITEM;else st.item=Math.max(0,st.item-dt);st.seen=seen;
 // Only a new press counts: what was already down on arrival, or during a conversation, does nothing until it is up.
 const held=typeof input!=='undefined'&&!!input.comandos?.espada?.valor,edge=held&&!st.held;st.held=held||busy;
 if(st.stage==='arrive'){if(st.t>=ARRIVE){st.stage='free';if(st.aion){root.BMAdventureAionRuntime?.encounter(s);Talk.arrived(s);}}return null;}
 if(!busy&&!Talk.busy(s))thresholds(s,st);
 if(!st.aion)return null;if(edge&&!busy&&!Talk.busy(s)&&R.near(st.layout,s.pc)&&R.facing(st.layout,s.pc)){st.talks++;Talk.menu(s);}return Talk.step(s,dt);}

/* ---- drawing ---- around the characters that the scene draws. */
const now=()=>root.performance?.now?.()??0;
const lyra=st=>st.stage==='arrive'?Math.max(0,Math.min(1,(st.t/ARRIVE-.3)/.5)):1;
function things(st,front,feet){const l=st.layout,list=[...l.portals.map((p,i)=>[p.y-R.CELL,c=>A.portal(c,p,i,st.clock,st.glow[i],art.arch,st.leads[i].portal,swirls.get(st.leads[i].portal))]),...(st.aion?[[l.aion.y,c=>A.drawAion(c,l.aion,art.aion,st.clock)]]:[])];return list.filter(([y])=>y>feet===front);}
function floor(s){const st=state(s);if(!st)return false;const c=s.ctx,began=now();st.spent=0;if(!art)return true;c.save();try{c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;c.drawImage(art.sky,0,0);A.ambient(c,st.clock,false,art.drifts);c.translate(-R.CAMERA,0);c.drawImage(art.still,0,0);if(st.aion)A.drawSeal(c,art.seal,st.layout.aion,art.turning?R.seal(st.clock):{angle:0,alpha:.55});else A.drawSeal(c,art.out,st.layout.aion,{angle:0,alpha:.3});}finally{c.restore();}st.spent+=now()-began;return true;}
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
 for(const [i,p] of l.portals.entries()){rect('#ff5cf0',p.x-Z*1.5,p.y-Z,Z*3,Z-R.DEPTH);tag('travessia · '+st.leads[i].id,p.x,p.y+30,'#ff9cf6');}
 const T=R.TALK,y=l.aion.y-6;if(st.aion){rect('#ffcf66',l.aion.x-T.x,y-T.up,T.x*2,T.up+T.down);tag('Aion'+(R.near(l,s.pc)?' · ao alcance':''),l.aion.x,y+T.down+11,'#ffcf66');}
 rect('#4dd2ff',l.start.x-6,l.start.y-6,12,12);const b=CollisionSystem.box(s.pc);rect('#fff',b.x-b.w/2,b.y-b.h/2,b.w,b.h);tag(`${Math.round(s.pc.x)},${Math.round(s.pc.y)} · HP ${s.pc.vidas} · Mana ${s.pc.mana}`,s.pc.x,s.pc.y+22,'#fff');c.restore();}
function status(s){const st=state(s);if(!st)return null;const k=st.cost;return {stage:st.stage,clock:st.clock,portals:st.leads.map(d=>d.id),ask:st.ask&&{theme:st.leads[st.ask.portal].id,choice:st.ask.question.choice},chosen:st.chosen===null?null:st.leads[st.chosen].id,glow:[...st.glow],aion:st.aion,near:st.aion&&R.near(st.layout,s.pc),talk:Talk.status(s),talks:st.talks,item:st.item,lyra:lyra(st),cost:{frames:k.frames,mean:k.ms/Math.max(1,k.frames),max:k.max,build:art?.build??0}};}
return Object.freeze({MUSIC,ARRIVE,room,active,load,ready,enter,locked,aion:s=>!!state(s)?.aion,modal,portals,crossing,step,guide:s=>{if(modal(s))Talk.guide(s,state(s).layout.aion);},skippable:Talk.skippable,said:Talk.said,feed,blur:Talk.blur,menu,portrait:s=>s.assets.img(key('face')),floor,layer,hud,debug,status});});
