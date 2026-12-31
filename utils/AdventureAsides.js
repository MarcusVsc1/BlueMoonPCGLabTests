/* BM_ASIDES_V1 — what Lyra says to herself in the middle of a fight: one short line at a time, under the life of the boss, where the HUD has
 * nothing. It never stops the game, asks for a button or waits: there is no queue. A line that finds a more important one on screen is
 * lost, and each is said once by encounter. Whoever uses it owns the encounter: create() at its start, clear() at its end. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./MessageWindow'):root.BMMessageWindow);if(common)module.exports=api;else root.BMAdventureAsides=api;})(globalThis,function(W){'use strict';
const BOX=Object.freeze({x:346,y:104,w:374,h:44}),FADE=.2,FONT='500 17px "Alegreya", Georgia, serif',LINE=17;
// Seconds on screen: 2.5 to 3, by the length of the line.
const time=text=>Math.max(2.5,Math.min(3,1.9+text.length*.025));
function create(){let now=null;const said=new Set();
 return Object.freeze({
  // delay: until what she speaks of has been seen. True when the line will be shown.
  say(id,page,{priority=0,delay=0}={}){if(!page||said.has(id))return false;said.add(id);if(now&&now.priority>priority)return false;now={id,page,priority,t:-delay,time:time(page.text)};return true;},
  step(dt){if(now&&(now.t+=dt)>=now.time)now=null;},clear(){now=null;},
  snapshot:()=>now&&now.t>=0?{id:now.id,text:now.page.text,t:now.t,time:now.time}:null,
  draw(scene){const c=scene.ctx;if(!c||!now||now.t<0)return false;const {x,y,w,h}=BOX,face=scene.assets.img('lyraAdventurePortrait'),S=W.STYLE;
   c.save();try{c.setTransform(1,0,0,1,0,0);c.scale(scene.w/860,scene.h/640);c.globalAlpha=Math.max(0,Math.min(1,now.t/FADE,(now.time-now.t)/FADE));c.fillStyle=S.fill;c.fillRect(x,y,w,h);c.strokeStyle='#9e8969';c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);
    let left=x+10;if(face?.naturalWidth){const n=h-4,m=n*face.naturalWidth/face.naturalHeight;c.drawImage(face,x+3,y+2,m,n);left=x+m+11;}
    c.font=FONT;c.textAlign='left';c.textBaseline='middle';c.fillStyle=S.colors.text;const words=now.page.text.split(' '),lines=W.balance(words,t=>c.measureText(t).width,x+w-8-left);lines.forEach(([a,b],i)=>c.fillText(words.slice(a,b).join(' '),left,y+h/2+1+(i-(lines.length-1)/2)*LINE));
   }finally{c.restore();}return true;}});}
return Object.freeze({BOX,time,create});});
