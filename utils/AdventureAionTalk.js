/* BM_AION_TALK_V1 — meeting Aion in the Refuge: the dialogue that starts by itself, the menu of the action button and the voluntary
 * conversations. RefugeRuntime calls it only where Aion is; BossRuntime shows the pages, in the window of the prologue, and says when
 * they end. What was told is kept by AionRuntime: this file holds only what is on screen, so nothing here restarts a count. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureAionDialogues'):root.BMAdventureAionDialogues,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer);if(common)module.exports=api;else root.BMAdventureAionTalk=api;})(globalThis,function(root,D,UI){'use strict';
/* The services of Aion are entries here. run: what choosing it does. */
const OPTIONS=Object.freeze([{label:'Comprar',run:s=>serve(s,'shop')},{label:'Aprimorar equipamento',run:s=>serve(s,'upgrade')},{label:'Conversar',run:s=>converse(s)},{label:'Sair',run:s=>leave(s)}]);
const FRONT=26,PATIENCE=3,LOOK=Object.freeze({frame:'ornate-gold',background:'bevel-blue',backgroundTint:Object.freeze([48,54,78]),fallbackBackground:'#1d2236',fallbackBorder:'#c5ac63'}),BOX=Object.freeze({x:500,y:380,w:268,pad:20,head:36,row:36,gap:6});
const A=()=>root.BMAdventureAionRuntime,rooms=new WeakMap(),of=s=>rooms.get(s.map)??null,SERVICES=Object.freeze({shop:()=>root.BMAdventureAionShopMenu,upgrade:()=>root.BMAdventureAionUpgradeMenu}); // map of the room -> what is on screen
let lost=false; // the window lost the focus: what is held when it comes back is not a new press
const open=s=>{rooms.set(s.map,{phase:'idle',choice:0,down:null,say:null,current:null,back:'idle',t:0,service:null});root.BMAdventureAionShop?.open(s);};
const busy=s=>!!of(s)&&of(s).phase!=='idle';
function facts(s){const p=A()?.partida(s),known=A()?.profile(s);return {context:A()?.context(s)??null,portals:root.BMAdventureRefugeRuntime.status(s)?.portals.length??0,told:p?.told??[],visit:p?.visit.told??[],talks:p?.visit.talks??0,shown:known?.dialogues??{},pending:(A()?.milestones(s)??[]).filter(m=>m.pending).map(m=>m.id)};}
function say(s,pages,dialogue=null,voluntary=false){const t=of(s);t.phase='talk';t.say=pages;t.current={dialogue,voluntary};if(dialogue)A().select(s,dialogue.id);}

/* ---- by itself ---- once Lyra has taken shape and the meeting is recorded. She walks up to Aion first. */
function arrived(s){const d=D.automatic(facts(s));if(!d)return;const t=of(s);Object.assign(t,{phase:'approach',back:'idle',next:d,t:0});}
// Instead of the commands of the player, before the movement of the step: her own speed and collision.
function guide(s,aion){const t=of(s);if(t?.phase!=='approach')return;const pc=s.pc,dx=aion.x-pc.x,dy=aion.y+FRONT-pc.y,far=Math.hypot(dx,dy),v=root.BMAdventureCombat.speed(s,pc.standardSpd);
 if(far<=2||t.t>=PATIENCE){pc.direcao=3;t.t=PATIENCE;return;} // she faces Aion even if something held her on the way
 const k=Math.min(v,far/(s._bmTimingStep||1/60))/far;pc.vx=dx*k;pc.vy=dy*k;pc.direcao=Math.abs(dx)>Math.abs(dy)?dx<0?1:2:dy<0?3:0;}
/* Runs with the simulation. Returns the pages to show, once. */
function step(s,dt){const t=of(s);if(t?.phase==='approach'){if(t.t>=PATIENCE)say(s,t.next.pages,t.next);else t.t+=dt;}const pages=t?.say??null;if(pages)t.say=null;return pages;}
// What starts by itself is heard to the end; what Lyra asked for may be cut short.
const skippable=s=>!of(s)?.current?.dialogue?.auto;
/* The conversation left the screen. read: its last line was fully shown; a conversation cut short was never told. */
function said(s,read){const t=of(s);if(t?.phase!=='talk')return;const {dialogue,voluntary}=t.current;t.current=null;
 if(dialogue){if(read)A().present(s,dialogue.id,dialogue.milestone?[dialogue.milestone]:[],voluntary);else A().select(s,null);}
 t.phase=t.back;t.down=null;}

/* ---- menu ---- */
function menu(s){Object.assign(of(s),{phase:'menu',back:'menu',choice:0,down:null});}
// Not a conversation: it counts nothing. Closing it goes back to the menu, on the same option.
function serve(s,phase){const m=SERVICES[phase]()?.open(s);if(m)Object.assign(of(s),{phase,service:m,down:null});}
function leave(s){Object.assign(of(s),{phase:'idle',back:'idle'});}
function converse(s){const f=facts(s),p=A()?.partida(s),t=of(s);t.draw??=root.BMAdventureBossCatalog.stream(`${p?.id}:${p?.visits}:${f.visit.length}:aion-v1`); // its own stream, from the identity of the partida
 const d=f.talks<D.LIMIT?D.draw(f,t.draw):null;say(s,d?d.pages:D.farewell(t.draw),d,!!d);}
const sound=(s,k)=>{try{s.assets.play(k,.65);}catch(_){}};
// By the main loop, with the real buttons. Only a new press counts: what was already down when the menu appeared does nothing.
function feed(s,{held,focused},latched){const t=of(s);if(t?.phase!=='menu'&&!t?.service)return;if(!focused||lost||!t.down){lost=false;t.down=focused?new Set(held):null;return;}
 const pressed=k=>latched.has(k)||held.has(k)&&!t.down.has(k),n=OPTIONS.length,go=['up','down','left','right','back','start','confirm'].find(pressed);t.down=new Set(held);
 if(t.service){const done=go&&SERVICES[t.phase]().action(s,t.service,go);if(done)sound(s,done==='decision'?'bmMenuDecision':'bmMenuCursor');if(done==='close')Object.assign(t,{phase:'menu',service:null});return;}
 if(go==='up'||go==='down'){t.choice=(t.choice+(go==='up'?n-1:1))%n;sound(s,'bmMenuCursor');}
 else if(go==='confirm'){sound(s,'bmMenuDecision');OPTIONS[t.choice].run(s);}
 else if(go==='back'||go==='start')leave(s);}
function hints(){const K=root.BMControls,yes=K?K.combo('confirm'):'Enter',no='Esc'+(K?' / '+K.padLabel(K.preferred(),'fire'):'');return {browse:`← →: categoria  •  ↑ ↓: selecionar  •  ${yes}: comprar  •  ${no}: voltar`,upgrade:`↑ ↓: selecionar  •  ${yes}: aprimorar  •  ${no}: voltar`,confirm:`← →: selecionar  •  ${yes}: confirmar  •  ${no}: cancelar`};}
function draw(s){const t=of(s);if(t?.service&&s.ctx){SERVICES[t.phase]().draw(s,t.service,hints(),LOOK);return;}if(t?.phase!=='menu'||!s.ctx)return;const c=s.ctx,b=BOX,ui=UI.colors(LOOK),h=b.pad*2+b.head+OPTIONS.length*(b.row+b.gap)-b.gap;
 c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.scale(s.w/860,s.h/640);c.textBaseline='middle';c.textAlign='center';UI.panel(c,s.assets,{x:b.x,y:b.y,w:b.w,h},LOOK);
  const text=(v,y,font,color)=>{c.font=font;c.fillStyle=color;c.fillText(v,b.x+b.w/2,y,b.w-b.pad*2-8);};text('Aion',b.y+b.pad+12,'700 22px "Cinzel", Georgia, serif',ui.title);
  OPTIONS.forEach((o,i)=>{const y=b.y+b.pad+b.head+i*(b.row+b.gap),on=i===t.choice;UI.row(c,{x:b.x+b.pad,y,w:b.w-b.pad*2,h:b.row},on);text(o.label,y+b.row/2+1,'500 21px "Alegreya", Georgia, serif',on?ui.selected:ui.text);});
 }finally{c.restore();}}

/* Diagnostics: one dialogue chosen by hand, whatever its condition. Never over the real profile. */
function direct(s,id){const t=of(s),d=D.get(id);if(!t||!d||!['idle','menu'].includes(t.phase)||A().partida(s)?.store==='profile')return false;t.back=t.phase;say(s,d.pages,d);return true;}
const status=s=>{const t=of(s);return t?{phase:t.phase,choice:t.choice,options:OPTIONS.map(o=>o.label),dialogue:t.current?.dialogue?.id??null,service:t.service&&{tab:t.service.tab??null,row:t.service.row,confirm:t.service.confirm?.choice??null}}:null;};
return Object.freeze({open,busy,arrived,guide,step,skippable,said,menu,feed,blur:()=>{lost=true;},hints,draw,facts,direct,status});});
