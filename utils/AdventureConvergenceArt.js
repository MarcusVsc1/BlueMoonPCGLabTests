/* BM_CONVERGENCE_V1 — look of the Convergência arcana: aura, activation, end, shots and impacts. Drawing only: it never decides damage, range
 * or limits. Same clock, same picture. Every picture is prepared once, and no pixel is ever read. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureConvergenceArt=api;})(globalThis,function(root){'use strict';
const TAU=Math.PI*2,LYRA=30,TURNS=12,hash=n=>{let h=Math.imul(n+1,374761393);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;},clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>1-(1-t)*(1-t);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// From the edge to the core.
const TURQUOISE=['#04534f','#0fc7a4','#9dffe6','#ffffff'],STEEL=['#4b5568','#93a0b8','#d5dde9','#ffffff'];
/* Cells of 192 px, five to a row. gamma over 1 darkens bright sheets. */
const CLIPS=Object.freeze({burst:{sheet:'Holy3',frames:[0,1,2,3,5,6,8,9,10,11,12,13]},star:{sheet:'HitIce',frames:[0,1],gamma:1.6},sparks:{sheet:'HitPhoton',frames:range(0,4)},barrier:{sheet:'tktk_Buff_4',frames:range(2,8)}});
const GLOW=.8,ALPHA=.85,START=.35,END=.25;
// Side shots look smaller and with a short tail; their damage is the same.
const CENTER={k:1.1,glow:1,tail:1},SIDE={k:.84,glow:.88,tail:.45};
// Centre of the body and point of the feet, from the centre of collision of Lyra.
const BODY=[0,-9],FEET=[0,3];

/* Brightness to ramp by the browser itself: LibreWolf gives false values to whoever reads the pixels of a canvas. */
function filter(doc,ramp,gamma){const id='bm-convergence-'+ramp.join('').replaceAll('#','')+String(gamma).replace('.','_');if(!doc.getElementById(id)){const c=ramp.map(rgb),N='http://www.w3.org/2000/svg',el=(tag,at,...kids)=>{const e=doc.createElementNS(N,tag);for(const [k,v] of Object.entries(at))e.setAttribute(k,v);e.append(...kids);return e;},light='.25 .55 .2 0 0',
 at=(v,j)=>{const p=v*(c.length-1),k=Math.min(c.length-2,Math.floor(p));return (c[k][j]+(c[k+1][j]-c[k][j])*(p-k))/255;},table=j=>Array.from({length:65},(_,i)=>at(Math.pow(i/64,gamma),j).toFixed(4)).join(' ');
 doc.body.append(el('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},el('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'},el('feColorMatrix',{type:'matrix',values:[light,light,light,'0 0 0 1 0'].join(' ')}),el('feComponentTransfer',{},...['R','G','B'].map((n,j)=>el('feFunc'+n,{type:'table',tableValues:table(j)}))))));}return `url(#${id})`;}

/* image(name): a loaded sheet. */
function create({image}){let fx=[];
 const canvas=(w,h)=>{const o=root.document.createElement('canvas');o.width=Math.max(1,Math.ceil(w));o.height=Math.max(1,Math.ceil(h));return o;},cache=new Map(),memo=(key,make)=>{let v=cache.get(key);if(v===undefined){v=make();if(v!==null)cache.set(key,v);}return v;};
 const usable=i=>i&&i.complete!==false&&(i.naturalWidth||i.width)>0;
 function strip(id,size,colors=TURQUOISE){return memo(['s',id,Math.round(size),colors].join('|'),()=>{const k=CLIPS[id],img=image(k.sheet);if(!usable(img))return null;const z=size/192,n=Math.ceil(size*1.35);
  return k.frames.map(f=>{const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.filter=filter(root.document,colors,k.gamma??1);c.translate(n/2,n/2);c.drawImage(img,f%5*192,Math.floor(f/5)*192,192,192,-96*z,-96*z,size,size);return o;});});}
 /* Small shapes by code, at the resolution of the game. shade(x,y) gives [0..1 from edge to core, alpha] or null. */
 function plot(key,w,h,shade,colors=TURQUOISE){return memo(['p',key,w,h,colors].join('|'),()=>{const o=canvas(w,h),c=o.getContext('2d'),m=colors.map(rgb);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=shade(x+.5-w/2,y+.5-h/2);if(!v||!(v[1]>.01))continue;const p=clamp(v[0])*(m.length-1),k=Math.min(m.length-2,Math.floor(p)),q=[0,1,2].map(j=>Math.round(m[k][j]+(m[k+1][j]-m[k][j])*(p-k)));c.fillStyle=`rgba(${q},${clamp(v[1]).toFixed(3)})`;c.fillRect(x,y,1,1);}return o;});}
 const halo=r=>plot('halo'+r,r*2,r*2,(x,y)=>{const p=Math.hypot(x,y)/r;return p>=1?null:[.45,Math.pow(1-p,1.7)*.6];}),pool=(w,h)=>plot('pool',w,h,(x,y)=>{const p=Math.hypot(x/(w/2),y/(h/2));return p>=1?null:[.4,Math.pow(1-p,1.3)*.6];}),
  orb=r=>plot('orb'+r,r*2+1,r*2+1,(x,y)=>{const q=Math.hypot(x+r*.18,y+r*.22)/r;return Math.hypot(x,y)>r+.2?null:[1-Math.floor(q*3.4)/3.4*.95,1];}),ring=(r,w)=>plot('ring'+r+'.'+w,r*2+4,r*2+4,(x,y)=>{const p=Math.abs(Math.hypot(x,y)-r);return p>w?null:[1-p/w*.6,1-p/w*.35];}),
  star=r=>plot('star'+r,r*2+1,r*2+1,(x,y)=>{const a=Math.abs(x),b=Math.abs(y),v=a*b*1.6+(a+b)*.5;return v>r*.5?null:[1-v/r*.9,1-v/r];}),mote=(n,colors)=>plot('mote'+n,n,n,(x,y)=>{const p=Math.hypot(x,y)/(n/2+.15);return p>1.02?null:[1-p*.45,1];},colors),
  wisp=h=>plot('wisp'+h,3,h,(x,y)=>[.9-.5*Math.abs(x),(.5-y/h)*(1-Math.abs(x)*.5)<0?0:(.5+y/h)*.75*(1-Math.abs(x)*.5)]);
 const put=(c,o,x,y,alpha=1)=>{if(!o||!(alpha>.01))return;c.globalAlpha=Math.min(1,alpha);c.drawImage(o,Math.round(x-o.width/2),Math.round(y-o.height/2));};

 /* Circle on the floor, already in perspective: two rings, a star of six points and twelve marks. A sixth of a turn repeats: twelve pictures are enough. */
 function rune(w){return memo('rune'+w,()=>Array.from({length:TURNS},(_,i)=>{const h=Math.round(w*.5),R=w/2,turn=i/TURNS*TAU/6;return plot('rune'+w+'.'+i,w,h,(x,y)=>{const u=x/R,v=y/(h/2),p=Math.hypot(u,v),a=Math.atan2(v,u)+turn,thin=1.3/R;if(p>1)return null;let l=0;
  l=Math.max(l,1-Math.abs(p-.95)/(thin*1.5),.85-Math.abs(p-.72)/(thin*1.4));for(let k=0;k<6;k++){const d=Math.cos(a-k*TAU/6)*p;if(p<.73)l=Math.max(l,.95-Math.abs(d-.36)/(thin*1.3));}
  if(p>.76&&p<.91&&Math.abs(((a/(TAU/12))%1+1)%1-.5)<.13)l=Math.max(l,.8);return l>.12?[.25+l*.6,.35+l*.65]:[0,.3*(1-p*.4)];});}));}
 /* A tongue of energy: wide at the foot, bent at the point. */
 const tongue=(h,bend)=>plot('tongue'+h+'.'+bend,11,h,(x,y)=>{const k=(h/2-y)/h,half=4.2*Math.pow(1-k,.75)*(.55+.45*Math.min(1,k*5)),d=Math.abs(x-Math.sin(k*2.6)*bend*2.4);return d>half?null:[.3+(1-d/half)*.65*(1-k*.5),(1-k*.85)*(.45+.5*(1-d/half))];});
 /* Outline of Lyra, every position of her walk: rings from the outside to the inside, then her own shape is cut out. */
 function outlines(){return memo('outline',()=>{const img=image('hero');if(!usable(img))return null;const wide=3,n=LYRA+wide*2,out=[],shape=(dir,f,r)=>{const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=false;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<=r+.01)c.drawImage(img,f*48,dir*48+1,48,47,wide+i,wide+j,LYRA,LYRA);return o;};
  for(let dir=0;dir<4;dir++)for(let f=0;f<3;f++){const o=canvas(n,n),c=o.getContext('2d'),cut=m=>{c.globalAlpha=1;c.globalCompositeOperation='destination-out';c.drawImage(m,0,0);};for(let r=wide;r>=1;r--){const m=shape(dir,f,r),k=m.getContext('2d');cut(m);k.globalCompositeOperation='source-in';k.fillStyle=TURQUOISE[r===1?2:1];k.fillRect(0,0,n,n);c.globalCompositeOperation='source-over';c.globalAlpha=[0,1,.55,.25][r];c.drawImage(m,0,0);}cut(shape(dir,f,0));out.push(o);}return out;});}

 /* ---- aura ---- p: {x,y,dir,frame} on the screen; q: {t: seconds of Ultimate, cast: seconds since the last salvo}. Behind Lyra and before her. */
 function around(c,p,q,front){const t=q.t,x=p.x,fy=p.y+FEET[1],bx=x+BODY[0],by=p.y+BODY[1],beat=.5+.5*Math.sin(t*5),kick=q.cast>=0&&q.cast<.22?1-q.cast/.22:0,fade=clamp(t/START);c.save();c.imageSmoothingEnabled=false;
  if(!front){put(c,pool(56,26),x,fy,(.5+.15*beat+.25*kick)*GLOW*fade);put(c,rune(56)[Math.floor(t*8)%TURNS],x,fy,(.72+.16*beat+.2*kick)*ALPHA*.8*fade);
   const o=outlines();if(o)put(c,o[p.dir*3+p.frame],bx,by,(.6+.25*beat+.25*kick)*ALPHA*.6*fade);put(c,halo(24),bx,by,(.3+.15*beat+.3*kick)*GLOW*.6*fade);}
  for(let i=0;i<7;i++){const a=(i+.5)/7*TAU,near=Math.sin(a)>.25;if(near!==front)continue;const live=.5+.5*Math.sin(t*(7+hash(i)*5)+i*2.1),h=2*Math.round((near?6:12)+live*(near?3:7));put(c,tongue(h,Math.sin(t*6+i*1.7)>0?1:-1),x+Math.cos(a)*15,fy+Math.sin(a)*6-h/2+1,(near?.7:.95)*ALPHA*(.55+.45*live)*fade);}
  for(let i=0;i<5;i++){if((i%3===0)!==front)continue;const v=.75+hash(i+7)*.6,k=(t*v+hash(i+40))%1,a=hash(i*13+5)*TAU,r=8+hash(i*5+2)*13;put(c,i%4===0?wisp(12):mote(k>.6?2:3),x+Math.cos(a)*r*(1-k*.35),fy+Math.sin(a)*r*.42-k*(30+hash(i)*12),Math.sin(k*Math.PI)*ALPHA*fade);}
  // Three nuclei, one for each shot: at a salvo they open and flash.
  for(let i=0;i<3;i++){const a=t*3.3+i*TAU/3,near=Math.sin(a)>0,R=21+kick*5;if(near!==front)continue;for(let j=6;j>=1;j--){const b=a-j*.17;put(c,mote(j>3?2:3),bx+Math.cos(b)*R,by+3+Math.sin(b)*R*.38,(.9-j*.13)*ALPHA*fade);}const u=bx+Math.cos(a)*R,v=by+3+Math.sin(a)*R*.38;put(c,halo(9),u,v,GLOW*(1+kick)*fade);put(c,orb(3),u,v,fade);if(kick>.35)put(c,star(6),u,v,kick);}
  c.restore();}
 function aura(s,front,q){const p=s.pc,w=s.w/2,h=s.h/2;around(s.ctx,{x:w+Math.round(p.x-w)-s.cameraX,y:h+Math.round(p.y-h)-s.cameraY,dir:p.direcao,frame:p.vx===0&&p.vy===0?1:Math.floor(p.frame)%3},q,front);for(const f of fx)if(f.follow){f.x=p.x;f.y=p.y;}}

 /* ---- shots ---- x,y: centre of the box of 12 px; ux,uy: direction of flight. Nothing is born behind Lyra: gone limits the tail. */
 function shot(c,{x,y,ux,uy,side=0,t,gone=99,alpha=1}){const S=side?SIDE:CENTER,k=S.k,a=alpha*S.glow,beat=.5+.5*Math.sin(t*16),n=Math.round(10*S.tail);c.save();c.imageSmoothingEnabled=false;
  put(c,halo(Math.round(12*k)),x,y,.6*GLOW*a);
  for(let i=n;i>=1;i--){const d=i*2.5;if(d<=gone)put(c,mote(i<n*.4?5:i<n*.75?3:2),x-ux*d,y-uy*d,(1-i/(n+1.5))*.85*a);}
  for(let i=0,m=Math.round(5*S.tail);i<m;i++){const q=(t*3.6+hash(i))%1,d=4+q*24;if(d>gone)continue;const v=(hash(i*17+3)-.5)*9*(1-q*.5);put(c,mote(q>.55?2:3),x-ux*d-uy*v,y-uy*d+ux*v,(1-q)*a);}
  put(c,star(Math.round((9+beat*3)*k)),x,y,.85*a);put(c,orb(Math.max(3,Math.round(4.4*k))),x,y,a);c.restore();}

 /* ---- short effects ---- world coordinates, clock of the simulation. */
 const add=(kind,x,y,life,o={})=>{fx.push({kind,x,y,life,t:0,...o});if(fx.length>40)fx.shift();};
 const hit=(x,y,{through=false,nth=1,none=false}={})=>add('hit',x,y,none?.12:through?.14:.2,{k:none?.5:nth>1?.6:through?.75:1}),wall=(x,y,side)=>add('wall',x,y,.2,{side}),block=(x,y)=>add('block',x,y,.32);
 const start=p=>add('start',p.x,p.y,START,{follow:true}),end=p=>add('end',p.x,p.y,END,{follow:true});
 const pick=(o,k)=>o?.[Math.min(o.length-1,Math.floor(k*o.length))];
 function step(dt){if(!fx.length)return;for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.life);}
 /* hidden: what goes with Lyra is not drawn while she is not there. */
 function draw(c,camX,camY,hidden=false){if(!fx.length)return;c.save();c.imageSmoothingEnabled=false;for(const f of fx){if(hidden&&f.follow)continue;const x=f.x-camX,y=f.y-camY,k=f.t/f.life,by=y+BODY[1];
  if(f.kind==='hit')put(c,pick(strip('star',Math.round(40*f.k)),k),x,y,(1-k*.6)*ALPHA);
  else if(f.kind==='wall')put(c,pick(strip('sparks',f.side?26:32),k),x,y,1-k*.5);
  else if(f.kind==='block'){put(c,pick(strip('barrier',44,STEEL),k),x,y,1-k*.6);for(let i=0;i<5;i++){const a=hash(i+9)*TAU,r=6+ease(k)*14;put(c,mote(2,STEEL),x+Math.cos(a)*r,y+Math.sin(a)*r,1-k);}}
  else if(f.kind==='start'){put(c,pick(strip('burst',104),k),x,by,.95);if(k>.45){const q=(k-.45)/.55;put(c,ring(Math.max(3,Math.round(6+ease(q)*34)),2),x,by,1-q);}}
  else{put(c,ring(Math.max(3,Math.round(6+ease(k)*16)),1),x,by,1-k);for(let i=0;i<10;i++){const a=hash(i+3)*TAU,r=8+ease(k)*(12+hash(i)*10);put(c,mote(k>.5?2:3),x+Math.cos(a)*r,by+Math.sin(a)*r*.8+k*k*6,1-k);}}}
  c.restore();}

 /* Everything that may be needed, before it is needed. */
 function prepare(angle){const c=canvas(1,1).getContext('2d'),kept=fx;fx=[];for(let i=0;i<48;i++)for(const front of [false,true])around(c,{x:0,y:0,dir:0,frame:i%3},{t:i*.143,cast:i%8*.03},front);
  for(const side of [0,-1,1]){const a=side*angle*Math.PI/180;for(let i=0;i<16;i++)shot(c,{x:0,y:0,ux:Math.cos(a),uy:Math.sin(a),side,t:i*.06});}
  start({x:0,y:0});end({x:0,y:0});for(const o of [{},{through:true},{nth:2},{none:true}])hit(0,0,o);wall(0,0,0);wall(0,0,1);block(0,0);for(let i=0;i<40;i++){draw(c,0,0);step(1/60);}fx=kept;}
 return Object.freeze({prepare,around,aura,shot,start,end,hit,wall,block,step,draw,clear(){fx=[];},status:()=>({effects:fx.length,kinds:fx.map(f=>f.kind),pictures:new Set([...cache.values()].flat()).size})});}
return Object.freeze({create});});
