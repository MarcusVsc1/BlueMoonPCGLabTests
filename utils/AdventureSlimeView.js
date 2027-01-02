/* BM_SLIME_VIEW_V1 — how the slime looks and sounds: jelly that squashes, stretches and wobbles around its feet, the shadow on the real spot while it is
 * in the air, the body that parts in two and the ball of goo. Nothing here touches position, collision or damage. */
(function(root){'use strict';
const Slime=root.BMAdventureSlime,TAU=Math.PI*2,FADE=.35;
// From the local library. Quiet, lower with the distance, and never two of the same kind on top of each other.
const SOUNDS=Object.freeze({hop:['slimeHop',.16,.75],land:['magicEvasion1',.1,.55],split:['slimeSplit',.34,1.25],splash:['slimeGoo',.2,1.4]}),GAP=.11,NEAR=96,FAR=288;
let last={};
function say(s,name,at){const now=performance.now()/1000,d=Math.hypot(at.x-s.pc.x,at.y-s.pc.y),near=Math.max(0,Math.min(1,(FAR-d)/(FAR-NEAR)));if(!near||now-(last[name]??-1)<GAP)return;last[name]=now;const [key,volume,rate]=SOUNDS[name];try{s.assets.play(key,volume*near,rate);}catch(e){/* a missing sound never stops the fight */}}
const COLORS=Object.freeze({common:Object.freeze({edge:'#15558f',body:'#34c3dc',light:'#c9f5f8'}),shooter:Object.freeze({edge:'#5c1780',body:'#a244d8',light:'#e6c4f4'})}),colors=e=>COLORS[Slime.shooter(e)?'shooter':'common'];
const violet=e=>{const img=Slime.shooter(e)?e.scene.assets.img('adventureSlimeViolet'):null;return img&&img.complete!==false&&(img.naturalWidth||img.width)>0?img:null;};
function shadow(c,x,y,w,alpha){c.save();c.globalAlpha*=alpha;c.fillStyle='#0c0a14';c.beginPath();c.ellipse(x,y,w,w*.36,0,0,TAU);c.fill();c.restore();}

/* ---- body ---- {x,y}: the scale of the jelly at this moment. */
function jelly({phase,q,landed},idle){const still=.022*Math.sin(idle*2.6),ring=.2*Math.exp(-landed*9)*Math.cos(landed*22);
 if(phase==='windup'){const k=q*q*(3-2*q);return {x:1+.13*k,y:1-.22*k};}
 if(phase==='air'){const k=.13*Math.sin(Math.PI*q)-.22*Math.max(0,1-q*6);return {x:1-k*.55,y:1+k};}
 return {x:1+(ring+still)*.6,y:1-ring-still};}
/* Called inside the native drawing, with the origin at the enemy. Everything up to end() follows the body, the fire of the blade included. */
function begin(c,e){const L=Slime.look(e),k=e.renderSize/30,feet=e.h/2,j=jelly(L,performance.now()/1000+e.h),sheet=violet(e),z=Math.round(L.z*2)/2;
 if(Slime.isHalf(e)&&e.vidas===e.maxVidas)c.globalAlpha=1; // just born: the grace of the split does not blink
 if(z>0)shadow(c,0,feet-1,9.5*k*(1-.25*z/12),.34*(1-.3*z/12));
 c.save();c.translate(0,feet-z);c.scale(j.x,j.y);c.translate(0,-feet);
 return {sheet,frame:L.phase==='air'?(L.hops%2?0:2):1,bar:{x:-e.lifebar/2,y:-10.3*k-9-z}};}
const end=c=>c.restore();
/* ---- division ---- the body parts in two that slide to where the halves will be. Under the sprites, like the fallen skeletons. */
function draw(s){const c=s.ctx,list=Slime.splits(s);if(!c||!list.length)return;
 for(const d of list){const e=d.enemy,q=Math.min(1,d.age/Slime.config.split.duration),go=q<.3?0:1-(1-(q-.3)/.7)**2,z=Slime.config.size[Slime.shooter(e)?'shooter':'common'],k=z.whole+(z.half-z.whole)*Math.min(1,q*1.4),sheet=violet(e)??e.scene.assets.img('monster'),sx=violet(e)?0:144,feet=6,wide=1+.35*Math.sin(Math.PI*Math.min(1,q/.55)),tall=1-.24*Math.sin(Math.PI*Math.min(1,q/.55)),C=colors(e);
  const at=d.at.map(p=>({x:d.x+(p.x-d.x)*go-s.cameraX,y:d.y+(p.y-d.y)*go-s.cameraY})),[a,b]=at,gap=Math.hypot(a.x-b.x,a.y-b.y);
  c.save();try{if(go>0&&q<.8){c.strokeStyle=C.body;c.globalAlpha=.8*(1-q);c.lineCap='round';c.lineWidth=Math.max(1,9*k*(1-gap/60));c.beginPath();c.moveTo(a.x,a.y+feet*.3);c.lineTo(b.x,b.y+feet*.3);c.stroke();c.globalAlpha=1;}
   for(const [i,p] of (go?[...at.entries()].sort((u,v)=>u[1].y-v[1].y):[[0,a]])){c.save();c.translate(p.x,p.y+feet*k);c.scale(go?1+(wide-1)*.5:wide,go?1-(1-tall)*.5:tall);c.drawImage(sheet,sx+48,(go?(i?2:1):0)*48+1,48,48,-15*k,-30*k,30*k,30*k);c.restore();}
  }finally{c.restore();}}}
/* ---- goo ---- */
function shot(c,o){const s=o.scene,x=o.x-s.cameraX,y=o.y-s.cameraY,r=o._bmGooSize/2,C=COLORS.shooter,f=o._stationaryFade;c.save();try{
  if(f){if(!o._bmSplashed){o._bmSplashed=true;say(s,'splash',o);}const q=Math.min(1,f.age/FADE);c.globalAlpha=1-q;c.fillStyle=C.body;for(let i=0;i<6;i++){const a=i*TAU/6+.4,d=r*(.5+1.9*q*(i%2?1:.7));c.beginPath();c.arc(x+Math.cos(a)*d,y-5+Math.sin(a)*d*.7+7*q*q,Math.max(.4,r*.42*(1-q)),0,TAU);c.fill();}return;}
  // A small ball with a tail of two drops, along its flight; it pulses a little.
  const t=performance.now()/1000,ux=Math.cos(o.a),uy=Math.sin(o.a),p=1+.1*Math.sin(t*26);shadow(c,x,y+5,r*.8,.25);
  c.globalAlpha=.75;c.fillStyle=C.body;for(const [d,k] of [[1.5,.5],[2.3,.3]]){c.beginPath();c.arc(x-ux*r*d,y-5-uy*r*d+Math.sin(t*30+d)*.6,r*k,0,TAU);c.fill();}
  c.globalAlpha=1;c.translate(x,y-5);c.rotate(o.a);c.scale(p,2-p);c.fillStyle=C.edge;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.fillStyle=C.body;c.beginPath();c.arc(0,0,r-1,0,TAU);c.fill();c.rotate(-o.a);c.fillStyle=C.light;c.beginPath();c.arc(-r*.3,-r*.35,r*.28,0,TAU);c.fill();
 }finally{c.restore();}}
root.BMAdventureSlimeView=Object.freeze({begin,end,draw,shot,jelly,SOUNDS,hop:(s,e)=>say(s,'hop',e),land:(s,e)=>say(s,'land',e),split:(s,e)=>say(s,'split',e)});})(globalThis);
