/* BM_DESTINATION_V1 — what a portal of the Refuge asks before it takes Lyra away: the name of the place, what it is like, and two answers.
 * It draws and answers, nothing else: which place it is, and what a yes does, belong to whoever asked. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./UIMenuRenderer'):root.BMUIMenuRenderer);if(common)module.exports=api;else root.BMAdventureDestination=api;})(globalThis,function(UI){'use strict';
const ANSWERS=Object.freeze(['Atravessar','Ficar']),LOOK=Object.freeze({frame:'ornate-gold',background:'bevel-blue',backgroundTint:Object.freeze([48,54,78]),fallbackBackground:'#1d2236',fallbackBorder:'#c5ac63'}),BOX=Object.freeze({x:180,y:318,w:500,h:226,row:40}),PRESS=Object.freeze(['left','right','up','down','back','start','confirm']);
/* place: {name, about, portal}, as in the campaign. */
const ask=place=>({place,choice:0,down:null});
/* With the real buttons. Only a new press counts: what was already down when the question appeared, or when the window came back, does nothing.
 * 'go' or 'stay' when it is answered, 'move' when the other answer is chosen, or null. */
function press(q,{held,focused=true},latched=new Set()){if(!focused||!q.down){q.down=focused?new Set(held):null;return null;}
 const name=PRESS.find(k=>latched.has(k)||held.has(k)&&!q.down.has(k));q.down=new Set(held);if(!name)return null;
 if(name==='back'||name==='start')return 'stay';if(name==='confirm')return q.choice?'stay':'go';q.choice=1-q.choice;return 'move';}
function lines(c,text,width){const out=[];let line='';for(const word of text.split(' ')){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>width){out.push(line);line=word;}else line=next;}return [...out,line];}
function draw(c,assets,q,hint,w=860,h=640){const b=BOX,ui=UI.colors(LOOK),cx=b.x+b.w/2,{name,about,portal}=q.place;
 c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.scale(w/860,h/640);c.textBaseline='middle';c.textAlign='center';UI.panel(c,assets,b,LOOK);
  const text=(v,x,y,font,color)=>{c.font=font;c.fillStyle=color;c.fillText(v,x,y,b.w-48);};
  text(name,cx,b.y+36,'700 28px "Cinzel", Georgia, serif',ui.title);c.fillStyle=portal;c.fillRect(cx-60,b.y+58,120,2);
  c.font='500 21px "Alegreya", Georgia, serif';lines(c,about,b.w-72).slice(0,3).forEach((v,i)=>text(v,cx,b.y+84+i*25,'500 21px "Alegreya", Georgia, serif',ui.text));
  ANSWERS.forEach((v,i)=>{const r={x:b.x+40+i*215,y:b.y+142,w:205,h:b.row},on=i===q.choice;UI.row(c,r,on);text(v,r.x+r.w/2,r.y+r.h/2+1,'500 21px "Alegreya", Georgia, serif',on?ui.selected:ui.text);});
  text(hint,cx,b.y+205,'500 15px "Alegreya", Georgia, serif',ui.muted);}finally{c.restore();}}
return Object.freeze({ANSWERS,ask,press,draw});});
