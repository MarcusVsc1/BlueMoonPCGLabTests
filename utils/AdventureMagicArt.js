/* Look of the magic: charge around Lyra, charged shots, explosions, dissipation and block. Drawing only: it is told the stage, the time and the
 * place, and never decides damage, range or limits. Same clock, same picture: no random source. Every picture is prepared once (sheets reduced
 * and recoloured, masks, small procedural sprites) and no pixel is read afterwards. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMagicArt=api;})(globalThis,function(root){'use strict';
const TAU=Math.PI*2,LYRA=30,DIRS=Object.freeze([[0,1],[-1,0],[1,0],[0,-1]]);
const hash=n=>{let h=Math.imul(n+1,374761393);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>1-(1-t)*(1-t);

/* ---- colours ---- by stage, from the edge to the core. The common shot never passes through here. */
const palettes=Object.freeze({
 A:{name:'Fogo progressivo',ramp:[null,['#8f2408','#e8590c','#ffa821','#ffe56b'],['#b3560a','#ffb01f','#ffe98a','#ffffff']]},
 B:{name:'Fogo de alta temperatura',ramp:[null,['#b87a12','#ffcf3d','#fff1a0','#ffffff'],['#1747b8','#3f9dff','#bfeaff','#ffffff']]},
 C:{name:'Energia arcana',ramp:[null,['#155a9c','#38b0ea','#a5ecff','#f4feff'],['#3b2bb8','#6a74ff','#c3c8ff','#ffffff']]}});
const STEEL=['#4b5568','#93a0b8','#d5dde9','#ffffff'];
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function gradient(stops){const c=stops.map(rgb),out=new Uint8Array(768);for(let i=0;i<256;i++){const p=i/255*(c.length-1),k=Math.min(c.length-2,Math.floor(p)),f=p-k;for(let j=0;j<3;j++)out[i*3+j]=Math.round(c[k][j]+(c[k+1][j]-c[k][j])*f);}return out;}
/* Luminance to ramp, keeping the transparency: the red rim of a flame stays the dark end and its white heart the light one. gamma: more of the
 * middle colours for sheets that are almost white. */
// The recolouring is done by the browser itself (brightness -> ramp): LibreWolf returns false values to whoever reads the pixels of a canvas.
function recolour(doc,name,lut,gamma=1){const id='bm-magic-'+name.replace(/[^\w]/g,'-');if(!doc.getElementById(id)){const N='http://www.w3.org/2000/svg',el=(tag,at,...kids)=>{const e=doc.createElementNS(N,tag);for(const [k,v] of Object.entries(at))e.setAttribute(k,v);e.append(...kids);return e;},light='.25 .55 .2 0 0',
 table=j=>Array.from({length:65},(_,i)=>(lut[Math.round(255*Math.pow(i/64,gamma))*3+j]/255).toFixed(4)).join(' ');
 doc.body.append(el('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},el('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'},el('feColorMatrix',{type:'matrix',values:[light,light,light,'0 0 0 1 0'].join(' ')}),el('feComponentTransfer',{},...['R','G','B'].map((c,j)=>el('feFunc'+c,{type:'table',tableValues:table(j)}))))));}return `url(#${id})`;}

/* ---- sequences ---- chosen intervals of the sheets of 192 px, five to a row. r: px of the picture, in the sheet, that must match the given radius. */
const range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a+(b>=a?i:-i));
const clips=Object.freeze({
 converge:{sheet:'tktk_Charge_1',frames:range(0,7),r:84},ring:{sheet:'tktk_Charge_2',frames:range(0,5),r:77},sphere:{sheet:'tktk_Wind_1',frames:range(3,14),r:78,gamma:2.2},
 comet:{sheet:'tktk_Fire_10',frames:range(6,11),gamma:1.5},
 blazeRing:{sheet:'HitFire',frames:range(0,7),r:73,gamma:1.3},shock:{sheet:'tktk_Impact_42',frames:range(6,12),r:77,gamma:2.4},burst:{sheet:'tktk_Impact_46',frames:range(0,8),r:68,gamma:1.5},wheel:{sheet:'tktk_Impact_12',frames:range(0,11),r:76,gamma:2},
 puff:{sheet:'HitPhoton',frames:range(0,4),r:80},barrier:{sheet:'tktk_Buff_4',frames:range(2,8),r:80}});
const charges=Object.freeze({A:{name:'Concentração nas mãos',orb:1},B:{name:'Partículas convergentes',motes:1},C:{name:'Aura progressiva',aura:1},D:{name:'Híbrida',orb:1,motes:.6,pulse:1},E:{name:'Biblioteca externa',library:1,pulse:1,clips:['converge','sphere']}});
const projectiles=Object.freeze({chama:{name:'Bola de fogo ampliada e recolorida'},aderente:{name:'Bola de fogo com chama aderente e rastro'},cometa:{name:'Cometa (tktk_Fire_10)',clips:['comet']},nucleo:{name:'Núcleo luminoso com satélites'}});
const explosions=Object.freeze({A:{name:'Fogo circular',clips:['blazeRing'],own:true},B:{name:'Onda de choque arcana',clips:['shock']},C:{name:'Híbrida: núcleo e anel',clips:['burst'],inner:.72,ring:1},D:{name:'Biblioteca externa (roda de energia)',clips:['wheel'],ring:.5}});
const POWER=Object.freeze([null,{count:.6,glow:.5,name:'Discreta'},{count:1,glow:.8,name:'Moderada'},{count:1.7,glow:1.15,name:'Elaborada'}]);
const SIZES=Object.freeze({'100-100-100':[1,1,1],'100-115-130':[1,1.15,1.3],'100-125-150':[1,1.25,1.5],'100-140-180':[1,1.4,1.8]});
const TIMES=Object.freeze({pulse:.28,cancel:.3,puff:.24,block:.32,flash:.12});
// At the hands of Lyra, from her centre of collision, clear of her face; seen from behind, at her side and partly covered by her.
const HAND=Object.freeze([[0,0],[-11,-4],[11,-4],[11,-7]]),BODY=Object.freeze([0,-9]);

function create({image,pose}){
 const canvas=(w,h)=>{const o=root.document?.createElement('canvas')??new OffscreenCanvas(w,h);o.width=Math.max(1,Math.ceil(w));o.height=Math.max(1,Math.ceil(h));return o;};
 const cache=new Map(),memo=(key,make)=>{let v=cache.get(key);if(v===undefined){v=make();if(v!==null)cache.set(key,v);}return v;};
 const usable=i=>i&&i.complete!==false&&(i.naturalWidth||i.width)>0;
 let look={charge:'D',palette:'B',power:2,projectile:'aderente',size:'100-125-150',explosion:'C',time:.35},fx=[],built=0;
 const ramp=stage=>palettes[look.palette].ramp[stage],lut=colors=>memo('lut'+colors.join(),()=>gradient(colors));

 /* Frames of a sheet, each one already at its final size. colors: null keeps the original ones. */
 function strip(id,size,colors,turn=0){return memo(['strip',id,Math.round(size),colors?.join(),turn].join('|'),()=>{const k=clips[id],img=image(k.sheet);if(!usable(img))return null;const n=Math.round(size);
  return k.frames.map(f=>{const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(colors)c.filter=recolour(root.document,colors.join('')+(k.gamma??1),lut(colors),k.gamma);c.translate(n/2,n/2);c.rotate(turn);c.drawImage(img,f%5*192,Math.floor(f/5)*192,192,192,-n/2,-n/2,n,n);return o;});});}
 /* Drawn point by point at the resolution of the game. shade(distance 0..1, x, y) gives [level 0..1, alpha] or null. */
 function plot(key,w,h,colors,shade){return memo(['plot',key,w,h,colors.join()].join('|'),()=>{const o=canvas(w,h),c=o.getContext('2d'),d=c.createImageData(w,h),t=lut(colors);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=shade(x+.5-w/2,y+.5-h/2);if(!v||!(v[1]>0))continue;const i=(y*w+x)*4,l=Math.round(clamp(v[0])*255)*3;d.data[i]=t[l];d.data[i+1]=t[l+1];d.data[i+2]=t[l+2];d.data[i+3]=Math.round(clamp(v[1])*255);}
  c.putImageData(d,0,0);return o;});}
 const orb=(r,colors)=>plot('orb'+r,r*2+1,r*2+1,colors,(x,y)=>{const q=Math.hypot(x+r*.18,y+r*.22)/r,p=Math.hypot(x,y)/(r+.2);return p>1?null:[1-Math.floor(q*3.4)/3.4*.95,1];});
 const halo=(r,colors)=>plot('halo'+r,r*2,r*2,colors,(x,y)=>{const p=Math.hypot(x,y)/r;return p>=1?null:[.45,Math.pow(1-p,1.7)*.62];});
 const ring=(r,w,colors)=>plot('ring'+r+'.'+w,r*2+4,r*2+4,colors,(x,y)=>{const p=Math.abs(Math.hypot(x,y)-r);return p>w?null:[1-p/w*.6,1-p/w*.35];});
 const star=(r,colors)=>plot('star'+r,r*2+1,r*2+1,colors,(x,y)=>{const a=Math.abs(x),b=Math.abs(y),v=a*b*1.6+(a+b)*.5;return v>r*.5?null:[1-v/r*.9,1-v/r];});
 const mote=(n,colors)=>plot('mote'+n,n,n,colors,(x,y)=>{const p=Math.hypot(x,y)/(n/2+.15);return p>1.02?null:[1-p*.45,1];});
 const put=(c,o,x,y,alpha=1)=>{if(!o||!(alpha>.01))return;c.globalAlpha=Math.min(1,alpha);c.drawImage(o,Math.round(x-o.width/2),Math.round(y-o.height/2));};
 const frameOf=(list,t,fps)=>list?.[Math.floor(t*fps)%list.length];

 /* Outline of Lyra: every position of her walk, widened and tinted, prepared together. Only drawing: rings from the outside to the inside, then her own shape is cut out. */
 function outlines(stage){return memo('outline'+stage+look.palette,()=>{if(!usable(pose?.(0,0)?.img))return null;const t=lut(ramp(stage)),wide=stage+2,n=LYRA+wide*2,out=[];
  const shape=(q,r)=>{const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=false;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<=r+.01)c.drawImage(q.img,q.x,q.y,q.w,q.h,wide+i,wide+j,LYRA,LYRA);return o;};
  for(let dir=0;dir<4;dir++)for(let f=0;f<3;f++){const q=pose(dir,f),o=canvas(n,n),c=o.getContext('2d'),cut=m=>{c.globalAlpha=1;c.globalCompositeOperation='destination-out';c.drawImage(m,0,0);};
   for(let r=wide;r>=1;r--){const m=shape(q,r),k=m.getContext('2d'),l=Math.round((r>stage?.35:stage===2&&r===1?1:.72)*255)*3;cut(m);k.globalCompositeOperation='source-in';k.fillStyle=`rgb(${t[l]},${t[l+1]},${t[l+2]})`;k.fillRect(0,0,n,n);c.globalCompositeOperation='source-over';c.globalAlpha=r>stage?.5*(1-(r-stage)/(wide-stage+.6)):1;c.drawImage(m,0,0);}
   cut(shape(q,0));out.push(o);}
  return out;});}

 /* ---- charge ---- p: {x,y (screen),dir,frame}; q: {time, stage, stages, next (0..1 to the next stage), since (seconds in this stage)}. Two layers: behind Lyra and before her. */
 function charge(c,p,q,front){const L=charges[look.charge],P=POWER[look.power],t=q.time,s=q.stage,full=s>=q.stages,tint=ramp(Math.max(1,s)),coming=ramp(Math.min(2,Math.max(1,full?s:s+1))),beat=.5+.5*Math.sin(t*(s===2?11:6));
  const hx=p.x+HAND[p.dir][0],hy=p.y+HAND[p.dir][1],bx=p.x+BODY[0],by=p.y+BODY[1],handFront=p.dir!==3,rise=clamp(t/.2);c.save();c.imageSmoothingEnabled=false;
  if(L.aura){const o=!front&&outlines(Math.max(1,s));if(o){const m=o[p.dir*3+p.frame];put(c,m,bx,by,s===0?.12+.4*q.next:s===1?.68+.14*beat:.86+.14*beat);if(P.glow>.6)put(c,halo(s===2?24:18,tint),bx,by,(s===0?.2*q.next:.3+.12*beat)*P.glow);}
   if(s===2)rising(c,bx,by,t,Math.round(6*P.count),tint,front);else if(!full&&s===1)rising(c,bx,by,t,Math.round(3*P.count*q.next),coming,front);}
  if(L.orb&&handFront===front){const grow=s===0?1+q.next:s===1?3+(full?0:q.next*.6):4.6,r=Math.max(1,Math.round(grow));put(c,halo(s===2?15:s===1?11:8,tint),hx,hy,(.35+.25*s+.12*beat)*P.glow*rise);
   if(s===2)put(c,star(10+Math.round(beat*2),tint),hx,hy,.9);put(c,orb(r,tint),hx,hy,rise);
   // One closed ring says "ready"; two sparks in orbit say "full".
   if(s===1)put(c,ring(6,1,tint),hx,hy,full?.95:.7+.25*beat);
   if(s===2)for(let i=0;i<2;i++){const a=t*7+i*Math.PI;put(c,mote(3,tint),hx+Math.cos(a)*9,hy+Math.sin(a)*5);}}
  if(L.motes){const own=L.orb?[hx,hy]:[bx,by],n=Math.round((s===0?9:full?0:11)*L.motes*P.count);
   // Still to come: the sparks fall in and speed up towards the next stage. Ready: they stay in orbit.
   for(let i=0;i<n;i++){const life=.62-.2*q.next,k=(t/life+hash(i))%1,turn=Math.floor(t/life+hash(i)),a=hash(i*31+turn*7)*TAU+k*1.5,r=(L.orb?20:26)*(1-ease(k))+2;const behind=Math.sin(a)<0;if(behind===front)continue;put(c,mote(k>.6?2:3,s===0?tint:coming),own[0]+Math.cos(a)*r,own[1]+Math.sin(a)*r*.8,Math.min(1,k*3)*rise*(.6+.4*q.next));}
   if(!L.orb&&s>0){const m=s===1?3:6;for(let i=0;i<m;i++){const a=t*(s===1?3.2:5.2)+i*TAU/m,behind=Math.sin(a)<0;if(behind!==front)put(c,mote(s===1?3:4,tint),bx+Math.cos(a)*15,by+6+Math.sin(a)*5);}if(!front)put(c,halo(s===2?22:15,tint),bx,by+4,(.4+.2*beat)*P.glow);if(s===2&&handFront===front)put(c,star(8+Math.round(beat*2),tint),hx,hy,.9);}}
  if(L.library){if(!full){const o=strip('converge',52,coming);if(o&&front)put(c,frameOf(o,t,14),bx,by,(s===0?.5+.4*q.next:.75)*clamp(P.glow+.1));}
   if(handFront===front&&(s>0||q.next>.3)){const o=strip('sphere',s===2?24:s===1?16:10,tint);if(P.glow>.6)put(c,halo(s===2?17:11,tint),hx,hy,.5*P.glow);put(c,frameOf(o,t,s===2?18:12),hx,hy);if(s===1)put(c,ring(7,1,tint),hx,hy,full?.95:.7);if(s===2){put(c,star(9+Math.round(beat*2),tint),hx,hy,.95);}}}
  if(front&&s>0&&q.since<TIMES.pulse){const k=q.since/TIMES.pulse,r=Math.round((s===2?9:6)+ease(k)*(s===2?17:11));put(c,ring(r,s===2?2:1,tint),bx,by,(1-k)*P.glow*1.1);if(s===2)put(c,ring(Math.max(3,r-6),1,tint),bx,by,(1-k)*.8);}
  c.restore();}
 function rising(c,x,y,t,n,colors,front){for(let i=0;i<n;i++){const k=(t*1.5+hash(i+40))%1,side=(hash(i*13+5)-.5)*22;if((i%2===0)!==front)continue;put(c,mote(k>.6?2:3,colors),x+side,y+13-k*28,Math.sin(k*Math.PI)*.95);}}

 /* ---- charged shots ---- x,y: centre of the hit box on the screen. gone: px already travelled, so that no tail is born behind Lyra. */
 const scaleOf=stage=>SIZES[look.size][stage];
 function flames(stage){const k=scaleOf(stage),n=Math.round(32*k),colors=ramp(stage);return memo(['flame',n,colors.join()].join('|'),()=>{const img=image('flame');if(!usable(img))return null;const out=[];
  for(let dir=0;dir<4;dir++)for(let f=0;f<3;f++){const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.filter=recolour(root.document,colors.join('')+1,lut(colors));c.drawImage(img,f*48,192+dir*48+1,48,47,0,0,n,n);out.push(o);}return out;});}
 function shot(c,{x,y,dir,stage,t,gone=99,alpha=1,over=false}){const [dx,dy]=DIRS[dir],colors=ramp(stage),k=scaleOf(stage),P=POWER[look.power],kind=look.projectile,beat=.5+.5*Math.sin(t*16);c.save();c.imageSmoothingEnabled=false;
  const back=(d,side=0)=>[x-dx*d-dy*side,y-dy*d+dx*side];
  if(kind!=='chama')put(c,halo(Math.round(11*k*(stage===2?1.15:1)),colors),x,y,.55*P.glow*alpha);
  const tail=(kind==='nucleo'?16:kind==='aderente'?14:0)*k,n=tail?Math.round((stage===2?9:6)*P.count):0;
  for(let i=0;i<n;i++){const q=(t*3.4+hash(i))%1,d=4+q*tail*(stage===2?1.25:1);if(d>gone)continue;const [u,v]=back(d,(hash(i*17+3)-.5)*9*k*(1-q*.5));put(c,mote(q>.6?2:stage===2?4:3,colors),u,v,(1-q)*alpha);}
  if(kind==='cometa'){const o=strip('comet',46*k,colors,[-Math.PI/2,0,Math.PI,Math.PI/2][dir]);if(o){const i=Math.floor(t*16)%o.length,head=[14,24,31,38,45,55][i]*46*k/192;put(c,o[i],x-dx*head,y-dy*head,alpha);}}
  else if(kind==='nucleo'){const r=Math.round(5*k);put(c,orb(r,colors),x,y,alpha);if(stage===2){put(c,star(Math.round(10+beat*2),colors),x,y,.9*alpha);for(let i=0;i<2;i++){const a=t*13+i*Math.PI;put(c,mote(3,colors),x-dx*4+Math.cos(a)*(dy?9:4),y-dy*4+Math.sin(a)*(dx?9:4),alpha);}}else put(c,ring(r+2,1,colors),x,y,.75*alpha);}
  else{const o=flames(stage);if(o)put(c,o[dir*3+Math.floor(t*8)%3],x,y,alpha);if(kind==='aderente'&&stage===2){put(c,star(Math.round(13+beat*3),['#ffffff','#ffffff']),x,y,.95*alpha);for(let i=0;i<2;i++){const a=t*12+i*Math.PI;put(c,mote(4,colors),x+Math.cos(a)*17,y+Math.sin(a)*16,alpha);}}}
  if(over)corona(c,x,y,t,stage,alpha);c.restore();}
 /* Overload (to be decided later): a broken silver ring turning around the shot, in no colour of the charges. */
 function corona(c,x,y,t,stage,alpha=1){const r=9+stage*3;for(let i=0;i<4;i++){const a=t*9+i*TAU/4;put(c,mote(2,STEEL),x+Math.cos(a)*r,y+Math.sin(a)*r,alpha);put(c,mote(2,STEEL),x+Math.cos(a+.25)*r,y+Math.sin(a+.25)*r,.6*alpha);}}

 /* ---- short effects ---- in world coordinates, on the clock of the simulation. */
 const add=(kind,x,y,life,o={})=>{fx.push({kind,x,y,life,t:0,...o});if(fx.length>48)fx.shift();};
 const near=(x,y)=>fx.some(f=>f.kind==='blast'&&f.t<.16&&Math.hypot(f.x-x,f.y-y)<44);
 /* radius: what the rules used, so that the picture says the truth. Close to another one it keeps only the ring. */
 const blast=(x,y,radius)=>add('blast',x,y,look.time,{radius,plain:near(x,y)});
 const wall=(x,y,stage)=>add('puff',x,y,TIMES.puff,{stage}),block=(x,y,dir)=>add('block',x,y,TIMES.block,{dir}),cancel=(x,y,stage)=>add('cancel',x,y,TIMES.cancel,{stage:Math.max(1,stage)}),flash=(x,y,stage)=>add('flash',x,y,TIMES.flash,{stage}),hit=(x,y,stage)=>add('hit',x,y,.2,{stage});
 function step(dt){for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.life);}
 function draw(c,camX,camY){if(!fx.length)return;c.save();c.imageSmoothingEnabled=false;for(const f of fx){const x=f.x-camX,y=f.y-camY,k=f.t/f.life,P=POWER[look.power];
  if(f.kind==='blast'){const E=explosions[look.explosion],id=E.clips[0],size=192*f.radius*(E.inner??1)/clips[id].r,colors=E.own&&look.palette==='A'?null:ramp(2),o=f.plain?null:strip(id,size,colors),fade=k<.45?1:1-(k-.45)/.55;
   if(o)put(c,o[Math.min(o.length-1,Math.floor(k*o.length))],x,y,.92*Math.min(1,fade*1.25));
   if(E.ring||f.plain){const r=Math.round(f.radius*ease(clamp(k/.4)));if(r>2)put(c,ring(r,2,ramp(2)),x,y,fade*(E.ring||1));}
   if(!f.plain&&k<.3)put(c,star(16,ramp(2)),x,y,1-k/.3);}
  else if(f.kind==='puff'){const o=strip('puff',26+8*f.stage,ramp(f.stage));if(o)put(c,o[Math.min(o.length-1,Math.floor(k*o.length))],x,y,1-k*.5);}
  else if(f.kind==='hit'){put(c,star(8+f.stage*3,ramp(f.stage)),x,y,1-k);put(c,ring(Math.round(4+ease(k)*(6+f.stage*3)),1,ramp(f.stage)),x,y,1-k);}
  else if(f.kind==='block'){const o=strip('barrier',46,STEEL);if(o)put(c,o[Math.min(o.length-1,Math.floor(k*o.length))],x,y,1-k*.6);for(let i=0;i<5;i++){const a=hash(i+9)*TAU,r=6+ease(k)*15;put(c,mote(2,STEEL),x+Math.cos(a)*r,y+Math.sin(a)*r,1-k);}}
  else if(f.kind==='cancel')for(let i=0;i<Math.round(7*P.count);i++){const a=hash(i+3)*TAU,r=4+ease(k)*(10+hash(i)*8);put(c,mote(k>.5?1:2,STEEL),x+Math.cos(a)*r,y+Math.sin(a)*r*.7+k*k*9,(1-k)*.85);}
  else put(c,star(7+f.stage*4,f.stage?ramp(f.stage):STEEL),x,y,1-k);}
  c.restore();}

 /* Everything the current look may need, before the first shot. */
 function prepare(){const began=root.performance?.now()??0,o=root.OffscreenCanvas?new OffscreenCanvas(1,1):canvas(1,1),c=o.getContext('2d'),kept=fx;fx=[];
  for(const stage of [0,1,2])for(const stages of [1,2])if(stage<=stages)for(let dir=0;dir<4;dir++)for(let i=0;i<24;i++)for(const front of [false,true])charge(c,{x:0,y:0,dir,frame:i%3},{time:i*.13,stage,stages,next:i/23,since:i*.012},front);
  for(const stage of [1,2])for(let dir=0;dir<4;dir++)for(let i=0;i<24;i++)shot(c,{x:0,y:0,dir,stage,t:i*.06,over:true});
  blast(0,0,48);blast(0,0,48);for(const s of [1,2]){wall(0,0,s);hit(0,0,s);cancel(0,0,s);flash(0,0,s);}flash(0,0,0);block(0,0,0);for(let i=0;i<60;i++){draw(c,0,0);step(1/60);}
  fx=kept;return built=(root.performance?.now()??0)-began;}
 return Object.freeze({set(v){look={...look,...v};},prepare,charge,shot,overload(c,x,y,t,stage,alpha){c.save();c.imageSmoothingEnabled=false;corona(c,x,y,t,stage,alpha);c.restore();},step,draw,blast,wall,block,cancel,flash,hit,clear(){fx=[];},strip,
  pictures:()=>[...cache.values()].flat().filter(o=>o?.width),
  status(){const pics=[...cache.values()].flat().filter(o=>o?.width);return {effects:fx.length,kinds:fx.map(f=>f.kind),pictures:pics.length,pixels:pics.reduce((n,o)=>n+o.width*o.height,0),built,look:{...look}};}});}
return Object.freeze({palettes,clips,charges,projectiles,explosions,POWER,SIZES,TIMES,HAND,BODY,hash,gradient,create});});
