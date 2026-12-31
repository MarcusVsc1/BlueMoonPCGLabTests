/* Laboratory of the Convergência arcana — look: aura, activation, end, shots, impacts and dissipation. Drawing only: it never decides damage,
 * range or limits. Same clock, same picture. Every picture is prepared once, and no pixel is ever read. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMConvergenceArt=api;})(globalThis,function(root){'use strict';
const TAU=Math.PI*2,LYRA=30,hash=n=>{let h=Math.imul(n+1,374761393);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;},clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>1-(1-t)*(1-t);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),range=(a,b)=>Array.from({length:Math.abs(b-a)+1},(_,i)=>a+(b>=a?i:-i));
/* From the edge to the core. F: every sheet keeps its own colours and what is drawn by code takes those of the column of light. */
const palettes=Object.freeze({A:{name:'Azul arcano',ramp:['#14318f','#2f6df0','#9cc9ff','#ffffff']},B:{name:'Violeta e lilás',ramp:['#4a1a8f','#9a4df0','#d9b3ff','#ffffff']},C:{name:'Azul e ciano',ramp:['#0a4c86','#0fb4dc','#97f1ff','#ffffff']},D:{name:'Branco e dourado',ramp:['#8a6a1c','#efc64e','#fff0ba','#ffffff']},
 E:{name:'Azul e violeta com núcleo branco',ramp:['#3a1f9c','#5a6cff','#c9b8ff','#ffffff']},F:{name:'Cores originais dos recursos',ramp:['#1b2fa8','#3f6cff','#a9d0ff','#ffffff'],original:true},G:{name:'Turquesa (sugestão extra)',ramp:['#04534f','#0fc7a4','#9dffe6','#ffffff']}});
const STEEL=['#4b5568','#93a0b8','#d5dde9','#ffffff'];
/* Cells of 192 px, five to a row. at: point of the cell that must fall on the given place. gamma under 1 lights up dark sheets. */
const clips=Object.freeze({pillar:{sheet:'tktk_Light_6',frames:[9,10,11,12,13,14,15,14,13,12,11,10],at:[96,150],gamma:.75},rise:{sheet:'tktk_Light_6',frames:range(0,11),at:[96,150],gamma:.75},seal:{sheet:'tktk_Chanting_6',frames:[10,11,12,13,12,11],at:[96,104]},flames:{sheet:'StateUp1',frames:range(2,13),at:[96,166]},
 comet:{sheet:'tktk_Light_8',frames:[2,3,4,3],at:[70,97]},photon:{sheet:'HitSpecial1',frames:[0,1],at:[150,93]},sphere:{sheet:'tktk_Wind_1',frames:range(3,14),at:[96,96],gamma:2.2},burst:{sheet:'Holy3',frames:[0,1,2,3,5,6,8,9,10,11,12,13],at:[96,96]},
 star:{sheet:'HitIce',frames:[0,1],at:[96,96],gamma:1.6},shards:{sheet:'HitIce',frames:[2,3,4,5],at:[96,96]},sparks:{sheet:'HitPhoton',frames:range(0,4),at:[96,96]},sonic:{sheet:'Sonic',frames:range(0,5),at:[96,96]},barrier:{sheet:'tktk_Buff_4',frames:range(2,8),at:[96,96]}});
const auras=Object.freeze({A:{name:'Aderente: contorno e brilho',outline:1,motes:.5},B:{name:'Ascendente: energia que sobe dos pés',rising:1,ground:1,tongues:1},C:{name:'Orbital: três núcleos',orbit:1,ground:.6},D:{name:'Círculo arcano sob os pés',rune:1,wisps:1},E:{name:'Biblioteca: coluna de luz (tktk_Light_6)',clip:'pillar',size:86},G:{name:'Biblioteca: chamas (StateUp1)',clip:'flames',size:72},H:{name:'Biblioteca: círculo (tktk_Chanting_6)',clip:'seal',size:78,flat:1},F:{name:'Híbrida: círculo, três núcleos e contorno',outline:.6,rune:.8,orbit:1,rising:.35,tongues:.4}});
const starts=Object.freeze({convergir:{name:'Convergir e irromper (Holy3)'},expandir:{name:'Anel que se expande'},coluna:{name:'Coluna que se ergue (tktk_Light_6)'}}),ends=Object.freeze({breve:{name:'Dissipação breve (0,25 s)',life:.25},gradual:{name:'Aura enfraquece no último 1,5 s'},cristais:{name:'Fragmentos que se afastam (HitIce)',life:.45}});
const shots=Object.freeze({A:{name:'Bola de fogo recolorida'},B:{name:'Esfera arcana (tktk_Wind_1)'},C:{name:'Cometa com rastro (tktk_Light_8)'},D:{name:'Cristal estrelado'},E:{name:'Fóton da biblioteca (HitSpecial1)'},F:{name:'Híbrido: núcleo, estrela e cauda'}});
const sides=Object.freeze({igual:{name:'Os três iguais',k:1,glow:1,tail:1},maior:{name:'Central maior',k:1,glow:1,tail:1,center:1.2},brilho:{name:'Laterais com menos brilho',k:1,glow:.62,tail:1},rastro:{name:'Laterais sem rastro',k:1,glow:1,tail:0},completa:{name:'Laterais menores e com rastro curto',k:.84,glow:.88,tail:.45,center:1.1}});
const impacts=Object.freeze({estrela:{name:'Estrela curta (HitIce)',clip:'star',size:40},cristais:{name:'Fragmentos (HitIce)',clip:'shards',size:52},fotons:{name:'Fótons (HitPhoton)',clip:'sparks',size:46},anel:{name:'Anel e centelha'},sonico:{name:'Onda sônica (Sonic)',clip:'sonic',size:40}});
const POWER=Object.freeze([null,{count:.55,glow:.5,alpha:.62,name:'Discreta'},{count:1,glow:.8,alpha:.85,name:'Moderada'},{count:1.7,glow:1.1,alpha:1,name:'Elaborada'}]);
// Centre of the body and point of the feet, from the centre of collision of Lyra.
const BODY=[0,-9],FEET=[0,3];

/* Brightness to ramp by the browser itself: LibreWolf gives false values to whoever reads the pixels of a canvas. */
function filter(doc,ramp,gamma){const id='bm-conv-'+ramp.join('').replaceAll('#','')+String(gamma).replace('.','_');if(!doc.getElementById(id)){const c=ramp.map(rgb),N='http://www.w3.org/2000/svg',el=(tag,at,...kids)=>{const e=doc.createElementNS(N,tag);for(const [k,v] of Object.entries(at))e.setAttribute(k,v);e.append(...kids);return e;},light='.25 .55 .2 0 0',
 at=(v,j)=>{const p=v*(c.length-1),k=Math.min(c.length-2,Math.floor(p));return (c[k][j]+(c[k+1][j]-c[k][j])*(p-k))/255;},table=j=>Array.from({length:65},(_,i)=>at(Math.pow(i/64,gamma),j).toFixed(4)).join(' ');
 doc.body.append(el('svg',{width:0,height:0,style:'position:absolute','aria-hidden':'true'},el('filter',{id,x:0,y:0,width:'100%',height:'100%','color-interpolation-filters':'sRGB'},el('feColorMatrix',{type:'matrix',values:[light,light,light,'0 0 0 1 0'].join(' ')}),el('feComponentTransfer',{},...['R','G','B'].map((n,j)=>el('feFunc'+n,{type:'table',tableValues:table(j)}))))));}return `url(#${id})`;}

/* image(name): a loaded sheet; pose(dir,frame): where that position of Lyra is in her own sheet. */
function create({image,pose}){let look={aura:'F',power:2,palette:'C',shot:'F',sides:'completa',impact:'estrela',start:'convergir',startTime:.35,end:'breve'},fx=[],built=0,cost=0;
 const canvas=(w,h)=>{const o=root.document.createElement('canvas');o.width=Math.max(1,Math.ceil(w));o.height=Math.max(1,Math.ceil(h));return o;},cache=new Map(),memo=(key,make)=>{let v=cache.get(key);if(v===undefined){v=make();if(v!==null)cache.set(key,v);}return v;};
 const usable=i=>i&&i.complete!==false&&(i.naturalWidth||i.width)>0,ramp=()=>palettes[look.palette].ramp,P=()=>POWER[look.power],timed=f=>{const t=root.performance.now();try{return f();}finally{cost+=root.performance.now()-t;}};
 /* Frames of a sheet at their final size, turned around the anchor. colors null: as they are. */
 function strip(id,size,turn=0,colors=palettes[look.palette].original?null:ramp()){const deg=Math.round(turn*180/Math.PI);return memo(['s',id,Math.round(size),deg,colors?.join()].join('|'),()=>{const k=clips[id],img=image(k.sheet);if(!usable(img))return null;const z=size/192,n=Math.ceil(size*(deg%90?1.5:1.35));
  const made=new Map();return k.frames.map(f=>{if(made.has(f))return made.get(f);const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';if(colors)c.filter=filter(root.document,colors,k.gamma??1);c.translate(n/2,n/2);c.rotate(deg*Math.PI/180);c.drawImage(img,f%5*192,Math.floor(f/5)*192,192,192,-k.at[0]*z,-k.at[1]*z,size,size);made.set(f,o);return o;});});}
 /* Small shapes by code, at the resolution of the game. shade(x,y) gives [0..1 from edge to core, alpha] or null. */
 function plot(key,w,h,colors,shade){return memo(['p',key,w,h,colors.join()].join('|'),()=>{const o=canvas(w,h),c=o.getContext('2d'),m=colors.map(rgb);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=shade(x+.5-w/2,y+.5-h/2);if(!v||!(v[1]>.01))continue;const p=clamp(v[0])*(m.length-1),k=Math.min(m.length-2,Math.floor(p)),q=[0,1,2].map(j=>Math.round(m[k][j]+(m[k+1][j]-m[k][j])*(p-k)));c.fillStyle=`rgba(${q},${clamp(v[1]).toFixed(3)})`;c.fillRect(x,y,1,1);}return o;});}
 const halo=(r,col=ramp())=>plot('halo'+r,r*2,r*2,col,(x,y)=>{const p=Math.hypot(x,y)/r;return p>=1?null:[.45,Math.pow(1-p,1.7)*.6];}),pool=(w,h,col=ramp())=>plot('pool',w,h,col,(x,y)=>{const p=Math.hypot(x/(w/2),y/(h/2));return p>=1?null:[.4,Math.pow(1-p,1.3)*.6];}),
  orb=(r,col=ramp())=>plot('orb'+r,r*2+1,r*2+1,col,(x,y)=>{const q=Math.hypot(x+r*.18,y+r*.22)/r;return Math.hypot(x,y)>r+.2?null:[1-Math.floor(q*3.4)/3.4*.95,1];}),ring=(r,w,col=ramp())=>plot('ring'+r+'.'+w,r*2+4,r*2+4,col,(x,y)=>{const p=Math.abs(Math.hypot(x,y)-r);return p>w?null:[1-p/w*.6,1-p/w*.35];}),
  star=(r,col=ramp())=>plot('star'+r,r*2+1,r*2+1,col,(x,y)=>{const a=Math.abs(x),b=Math.abs(y),v=a*b*1.6+(a+b)*.5;return v>r*.5?null:[1-v/r*.9,1-v/r];}),mote=(n,col=ramp())=>plot('mote'+n,n,n,col,(x,y)=>{const p=Math.hypot(x,y)/(n/2+.15);return p>1.02?null:[1-p*.45,1];}),
  wisp=(h,col=ramp())=>plot('wisp'+h,3,h,col,(x,y)=>[.9-.5*Math.abs(x),(.5-y/h)*(1-Math.abs(x)*.5)<0?0:(.5+y/h)*.75*(1-Math.abs(x)*.5)]);
 /* A crystal lying along the angle of flight. */
 const crystal=(len,wide,deg)=>{const a=deg*Math.PI/180,n=len+4;return plot(['crystal',len,wide,deg].join(),n,n,ramp(),(x,y)=>{const u=x*Math.cos(a)+y*Math.sin(a),v=-x*Math.sin(a)+y*Math.cos(a),f=u>0?u/(len*.36):-u/(len*.64),q=f+Math.abs(v)/(wide/2);return q>1?null:[v<0?1-q*.45:.62-q*.4,1];});};
 const put=(c,o,x,y,alpha=1)=>{if(!o||!(alpha>.01))return;c.globalAlpha=Math.min(1,alpha);c.drawImage(o,Math.round(x-o.width/2),Math.round(y-o.height/2));};

 /* Circle on the floor, already in perspective: two rings, a star of six points and twelve marks. A sixth of a turn repeats: twelve pictures are enough. */
 const TURNS=12;function rune(w){return memo(['rune',w,ramp().join()].join('|'),()=>Array.from({length:TURNS},(_,i)=>{const h=Math.round(w*.5),R=w/2,turn=i/TURNS*TAU/6;return plot('rune'+w+'.'+i,w,h,ramp(),(x,y)=>{const u=x/R,v=y/(h/2),p=Math.hypot(u,v),a=Math.atan2(v,u)+turn,thin=1.3/R;if(p>1)return null;let l=0;
  l=Math.max(l,1-Math.abs(p-.95)/(thin*1.5),.85-Math.abs(p-.72)/(thin*1.4));for(let k=0;k<6;k++){const d=Math.cos(a-k*TAU/6)*p;if(p<.73)l=Math.max(l,.95-Math.abs(d-.36)/(thin*1.3));}
  if(p>.76&&p<.91&&Math.abs(((a/(TAU/12))%1+1)%1-.5)<.13)l=Math.max(l,.8);return l>.12?[.25+l*.6,.35+l*.65]:[0,.3*(1-p*.4)];});}));}
 /* A tongue of energy: wide at the foot, bent at the point. */
 const tongue=(h,bend)=>plot('tongue'+h+'.'+bend,11,h,ramp(),(x,y)=>{const k=(h/2-y)/h,half=4.2*Math.pow(1-k,.75)*(.55+.45*Math.min(1,k*5)),d=Math.abs(x-Math.sin(k*2.6)*bend*2.4);return d>half?null:[.3+(1-d/half)*.65*(1-k*.5),(1-k*.85)*(.45+.5*(1-d/half))];});

 /* Outline of Lyra, every position of her walk: rings from the outside to the inside, then her own shape is cut out. */
 function outlines(){return memo('outline'+ramp().join(),()=>{if(!usable(pose?.(0,0)?.img))return null;const wide=3,n=LYRA+wide*2,out=[],shape=(q,r)=>{const o=canvas(n,n),c=o.getContext('2d');c.imageSmoothingEnabled=false;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(Math.hypot(i,j)<=r+.01)c.drawImage(q.img,q.x,q.y,q.w,q.h,wide+i,wide+j,LYRA,LYRA);return o;};
  for(let dir=0;dir<4;dir++)for(let f=0;f<3;f++){const q=pose(dir,f),o=canvas(n,n),c=o.getContext('2d'),cut=m=>{c.globalAlpha=1;c.globalCompositeOperation='destination-out';c.drawImage(m,0,0);};for(let r=wide;r>=1;r--){const m=shape(q,r),k=m.getContext('2d');cut(m);k.globalCompositeOperation='source-in';k.fillStyle=ramp()[r===1?2:1];k.fillRect(0,0,n,n);c.globalCompositeOperation='source-over';c.globalAlpha=[0,1,.55,.25][r];c.drawImage(m,0,0);}cut(shape(q,0));out.push(o);}return out;});}

 /* ---- aura ---- p: {x,y,dir,frame} on the screen; q: {t, cast: seconds since the last salvo, left: seconds of Ultimate}. Behind Lyra and before her. */
 function around(c,p,q,front){const L=auras[look.aura],k0=q.swell??0,W=k0?Object.fromEntries(['count','glow','alpha'].map(n=>[n,P()[n]+(Math.max(P()[n],POWER[3][n])*1.15-P()[n])*k0])):P(),t=q.t,x=p.x,fy=p.y+FEET[1],bx=x+BODY[0],by=p.y+BODY[1],beat=.5+.5*Math.sin(t*5),kick=q.cast>=0&&q.cast<.22?1-q.cast/.22:0,fade=clamp(t/Math.max(.05,look.startTime))*(look.end==='gradual'?clamp(.25+q.left/2):1);c.save();c.imageSmoothingEnabled=false;
  if(!front){if(L.ground||L.rune||L.clip)put(c,pool(56,26),x,fy,(.5+.15*beat+.25*kick)*W.glow*fade);
   if(L.rune){const o=rune(look.power===3?64:look.power===2?56:46);if(o)put(c,o[Math.floor(t*8)%TURNS],x,fy,(.72+.16*beat+.2*kick)*W.alpha*L.rune*fade);}
   if(L.outline){const o=outlines();if(o)put(c,o[p.dir*3+p.frame],bx,by,(.6+.25*beat+.25*kick)*W.alpha*L.outline*fade);put(c,halo(24),bx,by,(.3+.15*beat+.3*kick)*W.glow*L.outline*fade);}
   if(L.wisps)for(let i=0,n=Math.round(6*W.count);i<n;i++){const a=i/n*TAU+.4,k=(t*.9+hash(i+60))%1;if(Math.sin(a)<0)put(c,wisp(20),x+Math.cos(a)*22,fy+Math.sin(a)*10-9-k*6,Math.sin(k*Math.PI)*.8*fade);}}
  else if(L.wisps)for(let i=0,n=Math.round(6*W.count);i<n;i++){const a=i/n*TAU+.4,k=(t*.9+hash(i+60))%1;if(Math.sin(a)>=0)put(c,wisp(20),x+Math.cos(a)*22,fy+Math.sin(a)*10-9-k*6,Math.sin(k*Math.PI)*.6*fade);}
  if(L.clip){const o=strip(L.clip,L.size);if(o){const m=o[Math.floor(t*12)%o.length];
    // Whole behind her; before her only the near edge of the base, so that she is never covered.
    if(!front)put(c,m,x,fy,W.alpha*.9*fade);else if(!L.flat){c.globalAlpha=.55*W.alpha*fade;const h=Math.round(m.height/2-2);c.drawImage(m,0,h+4,m.width,m.height-h-4,Math.round(x-m.width/2),Math.round(fy-m.height/2)+h+4,m.width,m.height-h-4);}}}
  if(L.tongues){const n=Math.round(9*W.count*L.tongues)+3;for(let i=0;i<n;i++){const a=(i+.5)/n*TAU,near=Math.sin(a)>.25;if(near!==front)continue;const live=.5+.5*Math.sin(t*(7+hash(i)*5)+i*2.1),h=2*Math.round((near?6:12)+live*(near?3:7)),o=tongue(h,Math.sin(t*6+i*1.7)>0?1:-1);put(c,o,x+Math.cos(a)*15,fy+Math.sin(a)*6-h/2+1,(near?.7:.95)*W.alpha*(.55+.45*live)*fade);}}
  if(L.rising)for(let i=0,n=Math.round(14*W.count*L.rising);i<n;i++){if((i%3===0)!==front)continue;const v=.75+hash(i+7)*.6,k=(t*v+hash(i+40))%1,a=hash(i*13+5)*TAU,r=8+hash(i*5+2)*13;put(c,i%4===0?wisp(12):mote(k>.6?2:3),x+Math.cos(a)*r*(1-k*.35),fy+Math.sin(a)*r*.42-k*(30+hash(i)*12),Math.sin(k*Math.PI)*W.alpha*fade);}
  if(L.motes)for(let i=0,n=Math.round(10*W.count*L.motes);i<n;i++){if((i%2===0)!==front)continue;const k=(t*1.1+hash(i+21))%1,a=hash(i*17+3)*TAU;put(c,mote(k>.5?2:3),bx+Math.cos(a)*(11+k*7),by+Math.sin(a)*(13+k*7)-k*5,Math.sin(k*Math.PI)*W.alpha*fade);}
  // Three nuclei, one for each shot: at a salvo they open and flash.
  if(L.orbit)for(let i=0;i<3;i++){const a=t*3.3+i*TAU/3,near=Math.sin(a)>0,R=21+kick*5;if(near!==front)continue;for(let j=6;j>=1;j--){const b=a-j*.17;put(c,mote(j>3?2:3),bx+Math.cos(b)*R,by+3+Math.sin(b)*R*.38,(.9-j*.13)*W.alpha*fade);}const u=bx+Math.cos(a)*R,v=by+3+Math.sin(a)*R*.38;put(c,halo(9),u,v,W.glow*(1+kick)*fade);put(c,orb(3),u,v,fade);if(kick>.35)put(c,star(6),u,v,kick);}
  c.restore();}
 function aura(s,front,q){if(!q)return;const p=s.pc,w=s.w/2,h=s.h/2;timed(()=>around(s.ctx,{x:w+Math.round(p.x-w)-s.cameraX,y:h+Math.round(p.y-h)-s.cameraY,dir:p.direcao,frame:p.vx===0&&p.vy===0?1:Math.floor(p.frame)%3},q,front));for(const f of fx)if(f.follow){f.x=p.x;f.y=p.y;}}

 /* ---- shots ---- x,y: centre of the box of 12 px; ux,uy: direction of flight. Nothing is born behind Lyra: gone limits the tail. */
 /* The sheet of the game already leans with each direction. */
 function flame(dir,size){return memo(['flame',dir,size,ramp().join()].join('|'),()=>{const img=image('flame');if(!usable(img))return null;return [0,1,2].map(f=>{const o=canvas(size,size),c=o.getContext('2d');c.imageSmoothingQuality='high';c.filter=filter(root.document,ramp(),1);c.drawImage(img,f*48,192+dir*48+1,48,47,0,0,size,size);return o;});});}
 function missile(c,{x,y,ux,uy,side=0,t,gone=99,alpha=1}){const S=sides[look.sides],k=side?S.k:S.center??1,glow=side?S.glow:1,tail=side?S.tail:1,W=P(),kind=look.shot,deg=Math.round(Math.atan2(uy,ux)*180/Math.PI),turn=deg*Math.PI/180,beat=.5+.5*Math.sin(t*16),a=alpha*glow;c.save();c.imageSmoothingEnabled=false;
  put(c,halo(Math.round(12*k)),x,y,.6*W.glow*a);
  const motes=(n,len,wide)=>{n=Math.round(n*W.count*tail);for(let i=0;i<n;i++){const q=(t*3.6+hash(i))%1,d=4+q*len;if(d>gone)continue;const v=(hash(i*17+3)-.5)*wide*(1-q*.5);put(c,mote(q>.55?2:3),x-ux*d-uy*v,y-uy*d+ux*v,(1-q)*a);}};
  if(kind==='A'){const dir=Math.abs(ux)>=Math.abs(uy)?ux<0?1:2:uy<0?3:0,o=flame(dir,Math.round(32*k));if(o)put(c,o[Math.floor(t*8)%3],x,y,a);}
  else if(kind==='B'){motes(6,16,8);const o=strip('sphere',Math.round(30*k));if(o)put(c,o[Math.floor(t*16)%o.length],x,y,a);put(c,orb(Math.max(2,Math.round(4*k))),x,y,a);}
  else if(kind==='C'){const o=strip('comet',Math.round((tail<1?40:52)*k),turn+Math.PI);if(o&&gone>10)put(c,o[Math.floor(t*14)%o.length],x,y,a);put(c,orb(Math.max(2,Math.round(4*k))),x,y,a);}
  else if(kind==='D'){motes(7,18,6);put(c,crystal(Math.round(22*k),Math.round(10*k),deg),x-ux*2,y-uy*2,a);put(c,star(Math.round((6+beat*2)*k)),x+ux*3,y+uy*3,.9*a);}
  else if(kind==='E'){const o=strip('photon',Math.round((tail<1?46:62)*k),turn);if(o)put(c,o[gone>14?Math.floor(t*10)%2:1],x,y,a);}
  else{if(tail>0){const n=Math.round(10*tail);for(let i=n;i>=1;i--){const d=i*2.5;if(d<=gone)put(c,mote(i<n*.4?5:i<n*.75?3:2),x-ux*d,y-uy*d,(1-i/(n+1.5))*.85*a);}}motes(5,24,9);put(c,star(Math.round((9+beat*3)*k)),x,y,.85*a);put(c,orb(Math.max(3,Math.round(4.4*k))),x,y,a);}
  c.restore();return true;}

 /* ---- short effects ---- world coordinates, clock of the simulation. */
 const add=(kind,x,y,life,o={})=>{fx.push({kind,x,y,life,t:0,...o});if(fx.length>40)fx.shift();};
 const hit=(x,y,{side=0,through=false,nth=1,none=false}={})=>add('hit',x,y,none?.12:through?.14:.2,{side,k:none?.5:nth>1?.6:through?.75:1}),wall=(x,y,side)=>add('wall',x,y,.2,{side}),block=(x,y)=>add('block',x,y,.32);
 const pickFrame=(o,k)=>o?.[Math.min(o.length-1,Math.floor(k*o.length))];
 function step(dt){if(!fx.length)return;for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<f.life);}
 function draw(c,camX,camY){c.save();c.imageSmoothingEnabled=false;for(const f of fx){const x=f.x-camX,y=f.y-camY,k=f.t/f.life,W=P();
  if(f.kind==='hit'){const I=impacts[look.impact];if(I.clip)put(c,pickFrame(strip(I.clip,Math.round(I.size*f.k)),k),x,y,(1-k*.6)*W.alpha);else{put(c,star(Math.round(10*f.k)),x,y,1-k);put(c,ring(Math.round((4+ease(k)*8)*f.k),1),x,y,1-k);}}
  else if(f.kind==='wall')put(c,pickFrame(strip('sparks',f.side?26:32),k),x,y,1-k*.5);
  else if(f.kind==='block'){put(c,pickFrame(strip('barrier',44,0,STEEL),k),x,y,1-k*.6);for(let i=0;i<5;i++){const a=hash(i+9)*TAU,r=6+ease(k)*14;put(c,mote(2,STEEL),x+Math.cos(a)*r,y+Math.sin(a)*r,1-k);}}
  else if(f.kind==='start'){const by=y+BODY[1];if(look.start==='convergir')put(c,pickFrame(strip('burst',104),k),x,by,.95);else if(look.start==='coluna')put(c,pickFrame(strip('rise',104),k),x,y+FEET[1],1-k*.3);if(look.start!=='coluna'){const from=look.start==='convergir'?.45:0;if(k>from){const q=(k-from)/(1-from);put(c,ring(Math.max(3,Math.round(6+ease(q)*34)),2),x,by,1-q);if(look.start==='expandir'){put(c,ring(Math.max(3,Math.round(4+ease(q)*22)),1),x,by,1-q);put(c,star(16),x,by,1-q);}}}}
  else if(f.kind==='end'){const by=y+BODY[1];if(look.end==='cristais')put(c,pickFrame(strip('shards',88),k),x,by,1-k*.5);else{put(c,ring(Math.max(3,Math.round(6+ease(k)*16)),1),x,by,1-k);for(let i=0,n=Math.round(10*W.count);i<n;i++){const a=hash(i+3)*TAU,r=8+ease(k)*(12+hash(i)*10);put(c,mote(k>.5?2:3),x+Math.cos(a)*r,by+Math.sin(a)*r*.8+k*k*6,1-k);}}}}
  c.restore();}
 const start=p=>add('start',p.x,p.y,look.startTime,{follow:true}),end=(p,calm=true)=>{if(calm)add('end',p.x,p.y,ends[look.end].life??.35,{follow:true});};

 /* Everything the current look may need, before it is needed. angles: degrees of the fan. */
 function prepare(angle=20){const began=root.performance.now(),c=canvas(1,1).getContext('2d'),kept=fx;fx=[];for(let dir=0;dir<4;dir++)for(let i=0;i<48;i++)for(const front of [false,true])around(c,{x:0,y:0,dir,frame:i%3},{t:i*.143,cast:i%8*.03,left:9},front);
  for(const base of [0,90,180,-90])for(const side of [0,-1,1]){const a=(base+side*angle)*Math.PI/180;for(let i=0;i<16;i++)missile(c,{x:0,y:0,ux:Math.cos(a),uy:Math.sin(a),side,t:i*.06});}
  start({x:0,y:0});end({x:0,y:0});for(const o of [{},{through:true},{nth:2},{none:true}])hit(0,0,o);wall(0,0,0);wall(0,0,1);block(0,0);for(let i=0;i<40;i++){draw(c,0,0);step(1/60);}fx=kept;return built=root.performance.now()-began;}
 return Object.freeze({set(v){look={...look,...v};},prepare,aura,around,start,end,hit,wall,block,salvo(){},shot:(c,o)=>timed(()=>missile(c,o)),step,effects:(c,x,y)=>{if(fx.length)timed(()=>draw(c,x,y));},clear(){fx=[];},
  status(){const all=[...cache.values()].flat().filter(o=>o?.width),pics=[...new Set(all)];return {built,effects:fx.length,kinds:fx.map(f=>f.kind),pictures:pics.length,pixels:pics.reduce((n,o)=>n+o.width*o.height,0),look:{...look}};},cost(reset){const v=cost;if(reset)cost=0;return v;}});}
return Object.freeze({palettes,clips,auras,starts,ends,shots,sides,impacts,POWER,create,sheets:[...new Set(Object.values(clips).map(c=>c.sheet))]});});
