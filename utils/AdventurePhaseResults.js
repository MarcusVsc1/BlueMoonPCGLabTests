/* BM_PHASE_RESULTS_V1 — results of a finished phase, over the room where it ended, and the summary of a partida that has no further phase to go to. Informative only: it receives the texts and the
 * numbers, draws them and says when the player asked to go on. Who opens it decides what comes next. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer);if(common)module.exports=api;else root.BMAdventurePhaseResults=api;})(globalThis,function(root,UI){'use strict';
const FADE=.25,LEAVE=.6,TIMES=Object.freeze({title:.25,seconds:.5,kills:.75,damageDealt:1,damageReceived:1.25,end:1.25,complete:1.5}),DIM=.72,RECT=Object.freeze({x:150,y:62,w:560,h:516});
// The reward window, darkened: a page of text needs more contrast than a prize.
const LOOK=Object.freeze({frame:'ornate-gold',background:'bevel-blue',backgroundTint:Object.freeze([48,54,78]),fallbackBackground:'#1d2236',fallbackBorder:'#c5ac63'});
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX'],number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0}),two=n=>String(n).padStart(2,'0');
const time=seconds=>{const t=Math.floor(seconds),h=Math.floor(t/3600);return (h?two(h)+':':'')+two(Math.floor(t/60)%60)+':'+two(t%60);};
const ROWS=Object.freeze([['seconds','Tempo de conclusão',time],['kills','Inimigos derrotados',n=>number.format(n)],['damageDealt','Dano infligido',n=>number.format(n)],['damageReceived','Dano recebido',n=>number.format(n)]]);
/* The partida goes no further today. Neither a victory nor a defeat: it says so, adds up what Lyra did and leads to the title. */
const SUMMARY=Object.freeze([['phases','Fases concluídas',n=>number.format(n)],['level','Nível alcançado',n=>number.format(n)],['seconds','Tempo total',time],...ROWS.slice(1)]);
const rows=(list,stats)=>list.map(([id,label,format])=>({id,label,value:format(stats[id])}));
let view=null; // held: whether the button was down in the last step; null = not known yet, so it must be seen up first
// data: {phaseIndex, theme, boss, stats}, everything already chosen by the caller.
const show=(v,leave=0)=>{view={...v,leave,leaving:null,time:0,held:null,pressed:false};};
function open({phaseIndex,theme,boss,stats}){show({phase:'FASE '+(ROMAN[phaseIndex]??phaseIndex+1),theme,title:'FASE CONCLUÍDA',boss,rows:rows(ROWS,stats),hint:'Pressione o botão de ação para continuar'});}
function ending(stats){show({phase:'MODO AVENTURA',theme:'Você concluiu todas as fases disponíveis nesta versão da Aventura.',title:'FIM DO CONTEÚDO DISPONÍVEL',boss:null,rows:rows(SUMMARY,stats),hint:'Pressione o botão de ação para voltar ao menu principal'},LEAVE);}
const active=()=>!!view;
function close(){view=null;}
// A new press on the keyboard, already without the automatic repeat.
function latch(name){if(view&&name==='confirm')view.pressed=true;}
function blur(){if(view){view.held=null;view.pressed=false;}}
// pad: menu buttons down now on the controller. True when the player leaves the screen, at any moment of the presentation.
function step(dt,{pad=new Set(),focused=true}={}){if(!view)return false;if(!focused){blur();return false;}
 const down=pad.has('confirm'),pressed=view.pressed||view.held===false&&down;view.held=down;view.pressed=false;view.time+=dt;if(view.leaving!==null)view.leaving+=dt;else if(pressed)view.leaving=0;if(view.leaving===null||view.leaving<view.leave)return false;close();return true;}
// 1 until the player leaves a screen that darkens on the way out.
const fading=()=>view?.leaving!=null&&view.leave?1-ease(view.leaving/view.leave):1;
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},shown=at=>ease((view.time-at)/FADE);
function dim(s,alpha=1){const c=s.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=alpha;c.fillStyle=`rgba(4,8,16,${DIM})`;c.fillRect(0,0,s.w,s.h);}finally{c.restore();}}
function draw(s){if(!view||!s.ctx)return;dim(s,shown(0));const c=s.ctx,ui=UI.colors(LOOK),cx=RECT.x+RECT.w/2,left=RECT.x+66,right=RECT.x+RECT.w-66;
 c.save();try{c.setTransform(1,0,0,1,0,0);const k=Math.min(s.w/860,s.h/640);c.translate((s.w-860*k)/2,(s.h-640*k)/2);c.scale(k,k);c.textBaseline='middle';
  const text=(t,x,y,font,color,align='center')=>{c.font=font;c.fillStyle=color;c.textAlign=align;c.fillText(t,x,y,RECT.w-80);},line=y=>{c.fillStyle=UI.palette.bar;c.fillRect(left,y,right-left,1);};
  c.globalAlpha=shown(TIMES.title);UI.panel(c,s.assets,RECT,LOOK);
  const end=view.leave>0,at=i=>view.rows.length===ROWS.length?TIMES[view.rows[i].id]:TIMES.seconds+i*.15,gap=176/view.rows.length;
  text(view.phase,cx,118,'700 24px "Cinzel", Georgia, serif',UI.palette.selectedBorder);text(end?view.title:view.theme,cx,154,end?'700 27px "Cinzel", Georgia, serif':'500 26px "Alegreya", Georgia, serif',end?ui.title:ui.text);if(end)text(view.theme,cx,202,'500 19px "Alegreya", Georgia, serif',ui.text);else text(view.title,cx,202,'700 36px "Cinzel", Georgia, serif',ui.title);line(240);line(436);
  view.rows.forEach((r,i)=>{c.globalAlpha=shown(at(i));const y=251+gap*(i+.5);text(r.label,left,y,'500 25px "Alegreya", Georgia, serif',ui.muted,'left');text(r.value,right,y,'700 24px "Cinzel", Georgia, serif',ui.title,'right');});
  c.globalAlpha=shown(TIMES.end);if(view.boss)text(view.boss,cx,472,'500 23px "Alegreya", Georgia, serif',ui.selected);text(view.hint,cx,526,'500 19px "Alegreya", Georgia, serif',ui.muted);
  if(fading()<1){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1-fading();c.fillStyle='#000';c.fillRect(0,0,s.w,s.h);}
 }finally{c.restore();}}
const snapshot=()=>view?{phase:view.phase,theme:view.theme,title:view.title,boss:view.boss,time:view.time,rows:view.rows.map(r=>({...r,alpha:shown(TIMES[r.id])}))}:null;
return Object.freeze({TIMES,time,open,ending,fading,active,close,latch,blur,step,draw,dim,snapshot});});
