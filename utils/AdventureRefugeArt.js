/* BM_REFUGE_V1 — the drawing of the Astral Refuge. The still layers are composed once in memory from the original sheets, which are
 * never changed; each frame only places them and the few moving pieces. Shared with the laboratory (interlude-lab.js). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureRefuge'):root.BMAdventureRefuge);if(common)module.exports=api;else root.BMAdventureRefugeArt=api;})(globalThis,function(root,R){'use strict';
const {CELL,COLS,ROWS,W,H}=R,Q=24;
const files=Object.freeze({sky:'interlude_parallax.jpeg',npc:'interludenpc.png',face:'interlude_npc_portrait.png',outside:'OutsideB_A4.png',cloud:'Heaven Autotile_A2.png',inside:'Inside_A4.png',floor:'floor.png',dungeonC:'Dungeon_C.png',castle:'Castelo B.png',object2:'object2.png',light:'tktk_Light_6.png'});
/* edge and floor: [sheet,x,y,w,h] repeated; face: 96x96 wall of the front; line and trim: colours of the border; tone: light and
 * shadow of the clouds, sampled from the background; calm: share of `flat`, the mean colour of the paving, laid over its joints. */
const style=Object.freeze({edge:['inside',504,552,48,48],floor:['floor',0,48,48,48],face:['inside',480,624],line:['#f4f7ff','#6d7699'],trim:['#f0ca68','#8f6420'],tone:['#b3c6d8','#46557f'],flat:'#c8c8c8',calm:.4});
const canvas=(w,h)=>{const c=root.document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;};
const paint=(source,color,alpha=1)=>{const o=canvas(source.width,source.height),c=o.getContext('2d');c.drawImage(source,0,0);c.globalCompositeOperation='color';c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,o.width,o.height);c.globalCompositeOperation='destination-in';c.globalAlpha=1;c.drawImage(source,0,0);return o;};
const cut=(image,x,y,w,h)=>{const o=canvas(w,h);o.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);return o;};
// Composed at the scale of the sheets (24 px per cell) and reduced once.
const big=()=>{const c=canvas(COLS*Q,ROWS*Q);c.getContext('2d').imageSmoothingEnabled=false;return c;};

/* The background never moves: one reduction of the 2304x1728 original, covering the canvas with its own proportions. */
function sky(i){const o=canvas(860,640),c=o.getContext('2d'),w=i.naturalWidth,h=i.naturalHeight,k=Math.max(860/w,640/h);c.imageSmoothingQuality='high';c.drawImage(i,(860-w*k)/2,(640-h*k)/2,w*k,h*k);return o;}
/* One cloud from the autotile, lit from above and shaded below. */
function puff(img,shape,y0,y1,tone){const o=big(),c=o.getContext('2d');for(let y=-1;y<=ROWS;y++)for(let x=-1;x<=COLS;x++)if(shape(x,y)){const [sx,sy]=R.quadrant(shape,x,y);c.drawImage(img('cloud'),sx,sy,Q,Q,x*Q,y*Q,Q,Q);}
 if(tone){const m=big();m.getContext('2d').drawImage(o,0,0);const s=c.createLinearGradient(0,y0*Q,0,y1*Q);s.addColorStop(0,tone[0]);s.addColorStop(1,tone[1]);c.globalCompositeOperation='multiply';c.fillStyle=s;c.fillRect(0,0,o.width,o.height);c.globalCompositeOperation='destination-in';c.drawImage(m,0,0);}
 return o;}
const lit=(tone,k)=>tone&&k&&k!==1?tone.map(h=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')):tone;
function heap(img,c,list,tone){const parts=[];for(const [cx,cy,rx,ry,k] of list)parts.push([cx,cy,rx,ry,k],[cx-rx*.42,cy+ry*.45,rx*.6,ry*.72,k],[cx+rx*.38,cy+ry*.6,rx*.62,ry*.7,k]);parts.sort((a,b)=>a[1]-b[1]);
 for(const [cx,cy,rx,ry,k] of parts)c.drawImage(puff(img,R.blob([[cx,cy,rx,ry]]),cy-ry-.5,cy+ry+1.5,lit(tone,k)),0,0);}
const drifts=(img,tone)=>[0,1,2,3,4].map(i=>{const w=12+i*2,o=big(),d=canvas((w+1)*CELL,8*CELL),c=d.getContext('2d');heap(img,o.getContext('2d'),[[w*.34,3,w*.26,1.5],[w*.62,3.3,w*.3,1.7]],tone);c.imageSmoothingQuality='high';c.drawImage(o,0,0,(w+1)*Q,8*Q,0,0,(w+1)*CELL,8*CELL);return d;});

/* Everything still: rock, clouds and floors. m: a style; m.path(c) draws a cloud path instead of the stone bridges and
 * m.ornament(c) decorates the floor (laboratory only). */
function still(img,l,clouds,m=style){const slab=!m.path;
 const pattern=(c,[s,x,y,w,h],mask,flat)=>{const o=big(),g=o.getContext('2d');for(let Y=0;Y<o.height;Y+=h)for(let X=0;X<o.width;X+=w)g.drawImage(img(s),x,y,w,h,X,Y,w,h);if(flat){g.globalAlpha=m.calm;g.fillStyle=flat;g.fillRect(0,0,o.width,o.height);g.globalAlpha=1;}g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);c.drawImage(o,0,0);};
 const outline=(g,p)=>{const x0=p.x0*Q,y0=p.y0*Q,x1=(p.x1+1)*Q,y1=(p.y1+1)*Q,k=p.cut*Q;g.beginPath();for(const [x,y] of [[x0+k,y0],[x1-k,y0],[x1,y0+k],[x1,y1-k],[x1-k,y1],[x0+k,y1],[x0,y1-k],[x0,y0+k]])g.lineTo(x,y);g.closePath();g.fill();};
 // Shrinks a shape by intersecting displaced copies; no pixel is read back.
 const erode=(mask,r)=>{const o=big(),g=o.getContext('2d');g.drawImage(mask,0,0);g.globalCompositeOperation='destination-in';for(let i=0;i<16;i++)g.drawImage(mask,Math.round(Math.cos(i*Math.PI/8)*r),Math.round(Math.sin(i*Math.PI/8)*r));return o;};
 const ring=(c,outer,inner,color)=>{const o=big(),g=o.getContext('2d');g.fillStyle=color;g.fillRect(0,0,o.width,o.height);g.globalCompositeOperation='destination-in';g.drawImage(outer,0,0);g.globalCompositeOperation='destination-out';g.drawImage(inner,0,0);c.drawImage(o,0,0);};
 const stone=big(),g=stone.getContext('2d'),FACE=48;
 // 1. Front faces and rock, in narrow strips that follow the southern outline of each platform. The slanted sides are darker.
 for(const [n,p] of l.plates.entries()){const x0=p.x0*Q,x1=(p.x1+1)*Q,k=p.cut*Q,w=x1-x0,bottom=(p.y1+1)*Q,edge=x=>bottom-Math.max(0,k-Math.min(x-x0,x1-x)),[fs,fx,fy]=m.face;
  for(let x=x0;x<x1;x+=3){const y=Math.round(edge(x+1.5)),side=Math.min(x-x0,x1-x)<k,d=Math.round(R.rock((x-x0+1.5)/w,w*CELL/Q,n%2?31:7)*Q/CELL);
   for(let o=0;o<d;o+=96){const h=Math.min(96,d-o);g.drawImage(img('outside'),(x-x0)%96,144,3,h,x,y+FACE+o,3,h);}
   const sx=fx+24+(x-x0)%48;g.drawImage(img(fs),sx,fy,3,24,x,y,3,24);g.drawImage(img(fs),sx,fy+72,3,24,x,y+24,3,24);
   if(side){g.fillStyle=x-x0<k?'rgba(16,22,58,.34)':'rgba(16,22,58,.5)';g.fillRect(x,y,3,FACE+d);}}
  // A pilaster at each corner of the front.
  for(const x of [x0,x0+k-9,x1-k-9,x1-18]){const y=Math.round(edge(x+9))+(x===x0||x===x1-18?4:0);g.drawImage(img(fs),fx,fy,18,28,x,y,18,28);g.drawImage(img(fs),fx,fy+70,18,26,x,y+24,18,26);}
  const s=g.createLinearGradient(0,bottom-k,0,bottom+FACE+80);s.addColorStop(0,'rgba(44,58,120,.16)');s.addColorStop(.42,'rgba(24,32,78,.42)');s.addColorStop(1,'rgba(9,12,36,.9)');g.globalCompositeOperation='source-atop';g.fillStyle=s;g.fillRect(x0,p.y0*Q,w,(p.y1-p.y0+9)*Q);g.globalCompositeOperation='source-over';}
 // 2. Clouds, from the back to the front, always under the floors: they can never hide a limit or a character.
 const fog=big(),f=fog.getContext('2d');if(clouds.length)heap(img,f,clouds,m.tone);m.path?.(f);
 // 3. Floors: one silhouette, a border of plain stone, paving inside, and the lines between them.
 const mask=big(),k=mask.getContext('2d');k.imageSmoothingEnabled=true;for(const p of l.plates)outline(k,p);if(slab)for(const b of l.bridges)k.fillRect(b.x0*Q,b.y0*Q-Q,(b.x1-b.x0+1)*Q,(b.y1-b.y0+3)*Q);
 const top=big(),t=top.getContext('2d'),m2=erode(mask,2),m4=erode(mask,4),m15=erode(mask,15),m17=erode(mask,17);
 // Bridges have thickness too: a dark flank on each side.
 if(slab)for(const b of l.bridges){t.fillStyle='#29335f';t.fillRect(b.x0*Q-5,b.y0*Q,(b.x1-b.x0+1)*Q+10,(b.y1-b.y0+1)*Q);t.fillStyle='#59669a';t.fillRect(b.x0*Q-2,b.y0*Q,(b.x1-b.x0+1)*Q+4,(b.y1-b.y0+1)*Q);}
 pattern(t,m.edge,mask);pattern(t,m.floor,m17,m.calm?m.flat:null);ring(t,mask,m2,m.line[1]);ring(t,m2,m4,m.line[0]);ring(t,m15,m17,m.line[1]);
 if(m.trim){ring(t,erode(mask,8),erode(mask,10),m.trim[0]);ring(t,erode(mask,10),erode(mask,11),m.trim[1]);}
 // Moonlight: cold, a little stronger near the moon.
 t.globalCompositeOperation='source-atop';const light=t.createLinearGradient(0,13*Q,0,34*Q);light.addColorStop(0,'rgba(150,190,255,.12)');light.addColorStop(1,'rgba(44,62,140,.3)');t.fillStyle=light;t.fillRect(0,0,top.width,top.height);t.globalCompositeOperation='source-over';
 m.ornament?.(t);
 const out=canvas(W,H),s=out.getContext('2d');s.imageSmoothingQuality='high';for(const layer of [stone,fog,top])s.drawImage(layer,0,0,W,H);
 return out;}

/* ---- pieces ---- */
function aion(img,k=36){const c=canvas(k,k),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img('npc'),336,0,48,48,0,0,k,k);return c;}
// hole: opening of the structure, in its own px; the base line is the bottom of the picture.
const arch=img=>({image:paint(cut(img('castle'),288,0,48,96),'#c9d2ee',.55),k:1.2,cx:23,hole:[8,20,30,76]});
const sigil=(img,color='#d9a944')=>paint(cut(img('dungeonC'),0,480,144,144),color);
const swirl=(img,color)=>[144,0].map(x=>paint(cut(img('object2'),x,144,48,48),color));
const halos=new Map();
function halo(color,r){const key=color+r;if(!halos.has(key)){const o=canvas(r*2,r*2),c=o.getContext('2d'),s=c.createRadialGradient(r,r,0,r,r,r);s.addColorStop(0,color+'cc');s.addColorStop(.4,color+'55');s.addColorStop(1,color+'00');c.fillStyle=s;c.fillRect(0,0,r*2,r*2);halos.set(key,o);}return halos.get(key);}

/* ---- each frame ---- in world px, but the ambient, which is in screen px. */
function vortex(c,[dark,bright],x,y,w,h,t,alpha){c.save();c.translate(x,y);c.scale(w/48,h/48);c.globalAlpha=alpha;c.rotate(-t*.5);c.drawImage(dark,-24,-24);c.globalCompositeOperation='lighter';c.globalAlpha=alpha*.85;c.rotate(t*.18);c.scale(.62,.62);c.drawImage(bright,-24,-24);c.restore();}
// near: 0 to 1, Lyra beside it. pulse: 0 to 1.
function portalLight(c,p,color,pulse,near){const a=.42+.12*pulse+.32*near;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=a*.8;c.drawImage(halo(color,64),p.x-74,p.y-104,148,140);c.globalAlpha=a*.7;c.drawImage(halo(color,64),p.x-46,p.y-10,92,34);c.restore();}
function portalHole(c,p,f,color,spin,t,near){const [hx,hy,hw,hh]=f.hole,k=f.k,x=p.x+(hx-f.cx)*k,y=p.y+(hy-f.image.height)*k,w=hw*k,h=hh*k;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle='#0a1030';c.fillRect(x,y,w,h);c.globalAlpha=.4;c.fillStyle=color;c.fillRect(x,y,w,h);vortex(c,spin,x+w/2,y+h/2,w*1.75,h*1.75,t,.85+.15*near);c.restore();}
const portalFrame=(c,p,f,image=f.image)=>c.drawImage(image,Math.round(p.x-f.cx*f.k),Math.round(p.y-f.image.height*f.k),f.image.width*f.k,f.image.height*f.k);
const pulse=(t,i)=>.5+.5*Math.sin(t*1.5+i*1.9);
function portal(c,p,i,t,near,f,color,spin){portalLight(c,p,color,pulse(t,i),near);portalHole(c,p,f,color,spin,t,near);portalFrame(c,p,f);}
// The seal turns on its own plane; the perspective is applied after the turn, so that it stays lying on the floor.
function drawSeal(c,image,{x,y},{angle,alpha}){c.save();c.globalCompositeOperation='multiply';c.globalAlpha=alpha;c.translate(x,y-4);c.scale(124/144,96/144);c.rotate(angle);c.drawImage(image,-72,-72);c.restore();}
function drawAion(c,{x,y},image,t,live=true){const k=image.width,up=3+(live?R.levitation(t):1);c.save();
 if(live){c.globalCompositeOperation='lighter';c.globalAlpha=.3+.06*Math.sin(t*1.1);c.drawImage(halo('#ffd98a',40),x-40,y-k*.55-40);c.globalCompositeOperation='source-over';}
 c.globalAlpha=.42-up*.03;c.fillStyle='#0b1030';c.beginPath();c.ellipse(x,y-1,k*.3,k*.11,0,0,7);c.fill();c.globalAlpha=1;c.drawImage(image,Math.round(x-k/2),y-k-up);c.restore();}
function shadow(c,p,alpha=1){c.save();c.globalAlpha=.32*alpha;c.fillStyle='#0b1030';c.beginPath();c.ellipse(p.x,p.y+5,8,3,0,0,7);c.fill();c.restore();}
function ambient(c,t,front,clouds,rich=false){c.save();
 if(!front){for(let i=0;i<(rich?34:18);i++){const s=R.star(i,t);c.globalAlpha=s.alpha;c.fillStyle='#e6f4ff';c.fillRect(s.x,s.y,2,2);if(i%5===0){c.globalAlpha*=.5;c.fillRect(s.x-2,s.y,6,2);c.fillRect(s.x,s.y-2,2,6);}}
  const n=rich?clouds.length:3;for(let i=0;i<n;i++){const d=clouds[i];c.globalAlpha=.2+.05*i;c.drawImage(d,R.drift(i,t,860+d.width,d.width),330+i*62);}
  if(rich){c.globalCompositeOperation='lighter';c.globalAlpha=.1+.03*Math.sin(t*.6);c.drawImage(halo('#9fd0ff',230),200,-47);}}
 else{c.globalCompositeOperation='lighter';const h=halo('#bfe2ff',6);for(let i=0;i<(rich?44:20);i++){const m=R.mote(i,t);c.globalAlpha=m.alpha;c.drawImage(h,m.x-6,m.y-6);}}
 c.restore();}
/* Lyra taking shape: a pale beam that thins out and a few sparks. q from 0 to 1. */
function arrival(c,beams,p,q){const a=Math.sin(Math.min(1,q)*Math.PI);if(a<=0)return;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.17*a;c.drawImage(beams[Math.floor(q*14.99)%5],p.x-50*(1-.4*q),p.y-104,100*(1-.4*q),124);c.globalAlpha=.3*a;c.drawImage(halo('#bfe2ff',40),p.x-34,p.y-9,68,26);
 const h=halo('#d8ecff',6);for(let i=0;i<7;i++){const u=(q*1.5+i/7)%1;c.globalAlpha=.55*a*Math.sin(u*Math.PI);c.drawImage(h,p.x+Math.cos(i*2.4)*15-6,p.y-u*52-6+Math.sin(i*2.4)*4);}c.restore();}
const beams=img=>[0,1,2,3,4].map(i=>paint(cut(img('light'),(i+5)%5*192,192,192,192),'#a9d4ff'));
return Object.freeze({files,style,Q,canvas,paint,cut,sky,puff,heap,drifts,still,aion,arch,sigil,swirl,halo,vortex,portalLight,portalHole,portalFrame,pulse,portal,drawSeal,drawAion,shadow,ambient,arrival,beams});});
