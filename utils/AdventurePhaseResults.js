/* BM_PHASE_RESULTS_V1 — results of a finished phase, over the room where it ended. Informative only: it receives the texts and the
 * numbers, draws them and says when the player asked to go on. Who opens it decides what comes next. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer);if(common)module.exports=api;else root.BMAdventurePhaseResults=api;})(globalThis,function(root,UI){'use strict';
const FADE=.25,TIMES=Object.freeze({title:.25,seconds:.5,kills:.75,damageDealt:1,damageReceived:1.25,end:1.25,complete:1.5}),DIM=.72,RECT=Object.freeze({x:150,y:62,w:560,h:516});
// The reward window, darkened: a page of text needs more contrast than a prize.
const LOOK=Object.freeze({frame:'ornate-gold',background:'bevel-blue',backgroundTint:Object.freeze([48,54,78]),fallbackBackground:'#1d2236',fallbackBorder:'#c5ac63'});
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX'],number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}),two=n=>String(n).padStart(2,'0');
const time=seconds=>{const t=Math.floor(seconds),h=Math.floor(t/3600);return (h?two(h)+':':'')+two(Math.floor(t/60)%60)+':'+two(t%60);};
const ROWS=Object.freeze([['seconds','Tempo de conclusão',time],['kills','Inimigos derrotados',n=>number.format(n)],['damageDealt','Dano infligido',n=>number.format(n)],['damageReceived','Dano recebido',n=>number.format(n)]]);
let view=null; // held: whether the button was down in the last step; null = not known yet, so it must be seen up first
// data: {phaseIndex, theme, boss, stats}, everything already chosen by the caller.
function open({phaseIndex,theme,boss,stats}){view={phase:'FASE '+(ROMAN[phaseIndex]??phaseIndex+1),theme,boss,rows:ROWS.map(([id,label,format])=>({id,label,value:format(stats[id])})),time:0,held:null,pressed:false};}
const active=()=>!!view;
function close(){view=null;}
// A new press on the keyboard, already without the automatic repeat.
function latch(name){if(view&&name==='confirm')view.pressed=true;}
function blur(){if(view){view.held=null;view.pressed=false;}}
// pad: menu buttons down now on the controller. True when the player leaves the screen, at any moment of the presentation.
function step(dt,{pad=new Set(),focused=true}={}){if(!view)return false;if(!focused){blur();return false;}
 const down=pad.has('confirm'),pressed=view.pressed||view.held===false&&down;view.held=down;view.pressed=false;view.time+=dt;if(pressed)close();return pressed;}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},shown=at=>ease((view.time-at)/FADE);
function dim(s,alpha=1){const c=s.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=alpha;c.fillStyle=`rgba(4,8,16,${DIM})`;c.fillRect(0,0,s.w,s.h);}finally{c.restore();}}
function draw(s){if(!view||!s.ctx)return;dim(s,shown(0));const c=s.ctx,ui=UI.colors(LOOK),cx=RECT.x+RECT.w/2,left=RECT.x+66,right=RECT.x+RECT.w-66;
 c.save();try{c.setTransform(1,0,0,1,0,0);const k=Math.min(s.w/860,s.h/640);c.translate((s.w-860*k)/2,(s.h-640*k)/2);c.scale(k,k);c.textBaseline='middle';
  const text=(t,x,y,font,color,align='center')=>{c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y,RECT.w-80);},line=y=>{c.fillStyle=UI.palette.bar;c.fillRect(left,y,right-left,1);};
  c.globalAlpha=shown(TIMES.title);UI.panel(c,s.assets,RECT,LOOK);
  text(view.phase,cx,118,'700 24px "Cinzel", Georgia, serif',UI.palette.selectedBorder);text(view.theme,cx,154,'500 26px "Alegreya", Georgia, serif',ui.text);text('FASE CONCLUÍDA',cx,202,'700 36px "Cinzel", Georgia, serif',ui.title);line(240);line(436);
  view.rows.forEach((r,i)=>{c.globalAlpha=shown(TIMES[r.id]);const y=273+i*44;text(r.label,left,y,'500 25px "Alegreya", Georgia, serif',ui.muted,'left');text(r.value,right,y,'700 24px "Cinzel", Georgia, serif',ui.title,'right');});
  c.globalAlpha=shown(TIMES.end);text(view.boss,cx,472,'500 23px "Alegreya", Georgia, serif',ui.selected);text('Pressione o botão de ação para continuar',cx,526,'500 19px "Alegreya", Georgia, serif',ui.muted);
 }finally{c.restore();}}
const snapshot=()=>view?{phase:view.phase,theme:view.theme,boss:view.boss,time:view.time,rows:view.rows.map(r=>({...r,alpha:shown(TIMES[r.id])}))}:null;
return Object.freeze({TIMES,time,open,active,close,latch,blur,step,draw,dim,snapshot});});
