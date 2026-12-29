/* BM_FLAME_ART_V1 — fire on the blade of Lyra and on whoever burns. Drawing only: it never reads or changes damage, hitboxes, life or the
 * RNG of the game, and it never reads pixels back: the outlines come ready in AdventureFlameShapes. The game uses it through AdventureFlames
 * (looks C, B and D, the approved ones); the other looks exist for flame-blade-lab.html.
 * Flames are small cellular fires computed once, in loops, and kept as sheets; per frame there are only drawImage and fillRect calls.
 * Everything is a function of the time of the simulation, so 30, 60 and 144 FPS show the same picture at the same instant. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(root,common?require('./AdventureFlameShapes'):root.BMAdventureFlameShapes);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureFlameArt=api;})(globalThis,function(root,Shapes){'use strict';
const SRC=48,DRAWN=25,K=DRAWN/SRC,PAD=14,CELL=SRC+PAD*2,LOOP=16,FPS=20,LIFE=.25; // sword: 48 px of the sheet drawn in 25; it lives .25 s
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=v=>v-Math.floor(v);
const hash=(a,b=0,c=0)=>fract(Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453);
const RAMP=[[0,96,14,6],[.2,150,26,8],[.42,216,62,14],[.62,250,132,28],[.8,255,204,78],[.93,255,242,172],[1,255,253,238]];
function heat(v){v=clamp(v);let i=1;while(i<RAMP.length-1&&RAMP[i][0]<v)i++;const a=RAMP[i-1],b=RAMP[i],q=clamp((v-a[0])/(b[0]-a[0]));return [1,2,3].map(n=>Math.round(a[n]+(b[n]-a[n])*q));}
const css=(v,alpha=1)=>`rgba(${heat(v).join()},${alpha})`;

/* ---- fire ---- each cell takes the heat of the one below, a little colder and to one side. The noise repeats every `loop` frames and a
 * cell remembers no more than `h` steps, so after warming up the sequence closes on itself. */
function burn({w,h,source,cool,loop=LOOP,steps=2,sway=.9,rough=0,pull=0}){let g=new Float32Array(w*h);const out=[],period=loop*steps,warm=Math.ceil(h/period+1)*period;
 for(let n=0;n<warm+period;n++){const k=n%period,o=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const under=(y+1)*w+x,cold=y+1>=h||!(g[under]||x>0&&g[under-1]||x>1&&g[under-2]||x<w-1&&g[under+1]||x<w-2&&g[under+2]);if(cold){const s=source(x,y,k);if(s>0)o[y*w+x]=s*(.72+.28*hash(x>>1,k>>1,y>>1));continue;} // nothing to rise: most of the cell
   const r=hash(x,y,k),from=clamp(x+Math.round((hash(y>>2,k>>2,7)+r-1)*sway*1.4+(hash(k,x,y)<pull?Math.sign(x-(w-1)/2):0)),0,w-1),below=y+1<h?g[(y+1)*w+from]:0;
   o[y*w+x]=Math.max(0,below-cool*(.35+1.3*hash(x,k,y))*(1+rough*(2*hash((x+(k>>3))>>2,k>>3,5)-1)));const s=source(x,y,k);if(s>0)o[y*w+x]=Math.max(o[y*w+x],s*(.72+.28*hash(x>>1,k>>1,y>>1)));}
  g=o;if(n>=warm&&(n-warm)%steps===steps-1)out.push(o);}
 return out;}

/* ---- blade ---- */
/* Steel is grey and the hilt is gold: the blade is every grey pixel in front of the guard. data: RGBA of the 48x48 cell; dir: 0 down, 1 left,
 * 2 right, 3 up. at(x,y) = {u: 0 guard..1 tip, l: luminance} or null. */
function bladeMask(data,dir){const horizontal=dir===1||dir===2,forward=dir===0||dir===2,px=(x,y)=>{const i=(y*SRC+x)*4,[r,g,b,a]=[data[i],data[i+1],data[i+2],data[i+3]],mx=Math.max(r,g,b);return {a,l:(.3*r+.59*g+.11*b)/255,s:mx?(mx-Math.min(r,g,b))/mx:0};};
 const steel=[];for(let y=0;y<SRC;y++)for(let x=0;x<SRC;x++){const p=px(x,y);if(p.a>=64&&p.s<.22&&p.l>.5)steel.push([x,y]);}
 if(!steel.length)return {cells:new Map(),axis:SRC/2,from:0,to:0,at:()=>null};
 const along=steel.map(p=>horizontal?p[0]:p[1]),across=steel.map(p=>horizontal?p[1]:p[0]).sort((a,b)=>a-b),lo=across[Math.floor(across.length*.02)]-1,hi=across[Math.floor(across.length*.98)]+1,a=Math.min(...along),b=Math.max(...along)+1,cells=new Map();
 for(let y=0;y<SRC;y++)for(let x=0;x<SRC;x++){const p=px(x,y),t=horizontal?x:y,c=horizontal?y:x;if(p.a<64||p.s>=.22||c<lo||c>hi||t<a-1||t>b)continue;cells.set(y*SRC+x,{x,y,l:p.l,a:p.a/255,u:clamp(forward?(t-a)/(b-a):1-(t-a)/(b-a))});}
 return {cells,axis:(lo+hi+1)/2,from:a,to:b,horizontal,forward,at:(x,y)=>x<0||x>=SRC?null:cells.get(y*SRC+x)??null};}
// The same mask without the image: Shapes.blade was written from assets/object.png by bladeMask (tests/adventure/flame-blade.test.js checks it).
function readyBlade(dir){const {axis,from,to,runs}=Shapes.blade[dir],horizontal=dir===1||dir===2,forward=dir===0||dir===2,cells=new Map();
 for(const r of runs.split(' ')){const n=i=>parseInt(r.substr(i,2),36),y=n(0);for(let i=4,x=n(2);i<r.length;i+=4,x++){const t=horizontal?x:y;cells.set(y*SRC+x,{x,y,l:n(i)/255,a:n(i+2)/255,u:clamp(forward?(t-from)/(to-from):1-(t-from)/(to-from))});}}
 return {cells,axis,from,to,horizontal,forward,at:(x,y)=>x<0||x>=SRC?null:cells.get(y*SRC+x)??null};}
// Colour of hot steel: keeps the light and dark of the art. level 1: glowing iron; 2: white-hot.
const steelHeat=(p,level)=>clamp((level===2?.27:.17)+(level===2?.68:.66)*p.l+.05*Math.sin(p.u*9));

function canvas(w,h){const o=root.document.createElement('canvas');o.width=w;o.height=h;return o;}
function fill(w,h,put){const o=canvas(w,h),c=o.getContext('2d'),im=c.createImageData(w,h),d=im.data;put((x,y,rgb,a)=>{if(x<0||y<0||x>=w||y>=h)return;const i=(y*w+x)*4;d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2];d[i+3]=Math.round(255*clamp(a));});c.putImageData(im,0,0);return o;}
// A canvas as source is copied at every drawImage; a bitmap is not (18 times cheaper in Edge).
function still(o){if(!o?.getContext||typeof root.OffscreenCanvas!=='function'||!root.OffscreenCanvas.prototype.transferToImageBitmap)return o;const q=new root.OffscreenCanvas(o.width,o.height);q.getContext('2d',{willReadFrequently:true}).drawImage(o,0,0);return q.transferToImageBitmap();}
// Frames side by side; heat below the threshold is nothing.
const strip=(frames,w,h,veil=()=>1)=>fill(w*frames.length,h,set=>frames.forEach((f,n)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=f[y*w+x];if(v>.1)set(n*w+x,y,heat(v*1.04),clamp((v-.1)*3.4)*veil(x,y));}}));

/* ---- looks ---- light: halo over the scene; flame: 0 none, 1 low, 2 full; trail: seconds of what the blade already crossed; arc: strength of
 * the sweep of fire (the native sword does not turn: this one is only drawn). embers: per blow. */
const swordLooks=Object.freeze({
 low:Object.freeze({A:{name:'Metal incandescente',steel:1,glow:0,light:0,flame:0,embers:0,trail:0,arc:0},
  B:{name:'Incandescência com brilho',steel:1,glow:.7,light:.16,flame:0,embers:0,trail:0,arc:0},
  C:{name:'Incandescência com brasas',steel:1,glow:.5,light:.12,flame:0,embers:9,trail:0,arc:0},
  D:{name:'Incandescência com rastro curto',steel:1,glow:.5,light:.12,flame:0,embers:4,trail:.1,arc:0}}),
 high:Object.freeze({A:{name:'Chama aderente',steel:2,glow:.6,light:.16,flame:1,embers:0,trail:0,arc:0},
  B:{name:'Chama com rastro',steel:2,glow:.7,light:.2,flame:2,embers:7,trail:.13,arc:0},
  C:{name:'Arco flamejante',steel:2,glow:.9,light:.22,flame:0,embers:5,trail:0,arc:1},
  D:{name:'Fogo com partículas',steel:2,glow:.7,light:.34,flame:1,embers:20,trail:0,arc:0},
  E:{name:'Composição híbrida',steel:2,glow:.7,light:.22,flame:2,embers:10,trail:.1,arc:.7}})});
const POWER=Object.freeze([null,{alpha:.72,size:0,embers:.5},{alpha:.92,size:1,embers:1},{alpha:1,size:2,embers:1.7}]);
const lookOf=(level,style)=>{const set=swordLooks[level>=3?'high':'low'];return level>0?set[style]??set.A:null;};
/* tongues: flames for 1, 2 and 3 applications; where: share of the height of the body, from its top; size: added to the size of the flames. */
const burnLooks=Object.freeze({
 A:{name:'Chamas na base',tongues:[2,3,5],where:[.82,1],size:0,embers:[2,4,7],light:[.1,.16,.24]},
 B:{name:'Chamas distribuídas',tongues:[3,5,7],where:[.42,.98],size:-1,embers:[1,3,5],light:[.08,.14,.2]},
 C:{name:'Brasas e brilho',tongues:[0,1,2],where:[.7,.95],size:-1,embers:[9,16,26],light:[.3,.46,.62]},
 D:{name:'Composição híbrida',tongues:[2,3,4],where:[.66,.98],size:0,embers:[4,7,11],light:[.16,.26,.38]}});
const TONGUES=Object.freeze([{w:9,h:15,cool:.08},{w:11,h:21,cool:.056},{w:14,h:29,cool:.04},{w:18,h:39,cool:.029},{w:24,h:52,cool:.021}]);

/* ---- sheets ---- built once per art sheet, on first use. image(name): 'object' (sword) and 'flame' (native fire). */
function create({image}){
 const made=new Map(),once=(k,f)=>{if(!made.has(k))made.set(k,still(f()));return made.get(k);};let built=0;
 const timed=f=>{const t=root.performance?.now?.()??0,r=f();built+=(root.performance?.now?.()??0)-t;return r;};
 const mask=(s,dir)=>once('mask'+dir,()=>readyBlade(dir));
 const steel=(s,dir,level)=>once(`steel${dir}:${level}`,()=>timed(()=>fill(SRC,SRC,set=>{for(const p of mask(s,dir).cells.values())set(p.x,p.y,heat(steelHeat(p,level)),p.a*(level===2?.96:.88));})));
 // The light of the metal: its own silhouette, blurred once.
 const glow=(s,dir,level)=>once(`glow${dir}:${level}`,()=>timed(()=>{const o=canvas(CELL,CELL),c=o.getContext('2d'),a=fill(SRC,SRC,set=>{for(const p of mask(s,dir).cells.values())set(p.x,p.y,level===2?[255,170,60]:[255,104,28],1);});for(const [blur,q] of [[4,.95],[9,.75]]){c.shadowColor=level===2?'#ffa53a':'#ff6a1e';c.shadowBlur=blur;c.globalAlpha=q;c.drawImage(a,PAD,PAD);}return o;}));
 /* Fire of the blade, one strip for each direction. It is fed by the edges and rises; over the metal it is almost clear, so that the sword
  * stays readable, and beyond the tip it is cut short. */
 const blaze=(s,dir,size)=>once(`blaze${dir}:${size}`,()=>timed(()=>{const m=mask(s,dir),beyond=(x,y)=>{const t=m.horizontal?x:y;return m.forward?t-m.to:m.from-1-t;},
  source=(x,y,k)=>{const p=m.at(x-PAD,y-PAD),c=(m.horizontal?y:x)-PAD+.5-m.axis,t=y-PAD,lick=(t+k)%(LOOP*2)>>2;if(!p&&!m.horizontal&&Math.abs(c)<4+hash(lick,c<0?3:4)*6&&t>m.from+1&&t<m.to-1&&hash(lick,c<0?1:2)>.42)return .98-.075*Math.abs(c);if(!p||p.u<.06)return 0;const edge=m.horizontal?c<0:Math.abs(c)>.8;return edge?1.04-.14*Math.abs(p.u-.55):0;};
  return strip(burn({w:CELL,h:CELL,source,cool:(m.horizontal?[.09,.06,.043]:[.12,.08,.058])[size],sway:1,rough:.6}),CELL,CELL,(x,y)=>(m.at(x-PAD,y-PAD)?.34:1)*clamp(1-Math.max(0,beyond(x-PAD,y-PAD))/6));}));
 /* Sweep of fire that ends on the blade, drawn for the right and turned for the others. Native px doubled; the hand is at its centre. */
 const ARC=112,arcFrames=12;
 const arc=()=>once('arc',()=>timed(()=>fill(ARC*arcFrames,ARC,set=>{for(let n=0;n<arcFrames;n++)for(let y=0;y<ARC;y++)for(let x=0;x<ARC;x++){const dx=(x+.5-ARC/2)/2,dy=(y+.5-ARC/2)/2,r=Math.hypot(dx,dy),q=(r-7)/14.5;if(q<0||q>1)continue;const a=Math.atan2(dy,dx),v=(a+1.35)/1.35;if(v<0||v>1.02)continue;
  const t=(n+.5)*LIFE/arcFrames,age=t-v*.085;if(age<0)continue;const grain=hash(Math.floor(r*.8),Math.floor(a*3.2+hash(Math.floor(r*.8))*3))*.7+hash(x>>1,y>>1,n>>1)*.3,life=.07+.13*q*(.6+.6*grain),h=(1-age/life)*(.62+.5*Math.sin(Math.PI*clamp(q*.92+.08)))*(.82+.3*grain);const lead=clamp(age/.03);if(h>.12)set(n*ARC+x,y,heat(.3+Math.min(.5,h*.52)*lead),clamp((h-.12)*1.9)*clamp(grain*1.7-.18-.25*(1-h))*(.35+.65*lead));}})));
 const tongue=size=>once('tongue'+size,()=>timed(()=>{const {w,h,cool}=TONGUES[size],mid=(w-1)/2;return strip(burn({w,h,cool,sway:.8,rough:.35,pull:.34,source:(x,y)=>{const q=Math.abs(x-mid)/(w*.36),d=h-1-y;return d<Math.max(2,h*.16)&&q<1?1.05-.5*q*q-.06*d:0;}}),w,h,(x,y)=>clamp((h-y)/(h*.12+1)));}));
 // Native art, for the comparison: the fireball without its shadow. Its round light has a hard rim, so the halo is a gradient made once.
 const wisp=()=>once('wisp',()=>timed(()=>{const o=canvas(48*3,40),c=o.getContext('2d');for(let i=0;i<3;i++)c.drawImage(image('flame'),i*48,193,48,40,i*48,0,48,40);return o;}));
 const halo=()=>once('halo',()=>timed(()=>{const o=canvas(64,64),c=o.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);for(const [at,a] of [[0,1],[.25,.72],[.5,.36],[.75,.1],[1,0]])g.addColorStop(at,`rgba(255,132,46,${a})`);c.fillStyle=g;c.fillRect(0,0,64,64);return o;}));
 // Whatever fails in the middle of a drawing, the context goes back to how the game had it.
 function scoped(c,f){c.save();try{f();}finally{c.restore();}}
 function light(c,x,y,r,alpha){if(alpha>0)scoped(c,()=>{c.globalCompositeOperation='lighter';c.globalAlpha*=Math.min(1,alpha);c.drawImage(halo(),x-r,y-r,r*2,r*2);});}
 const frame=(t,n=LOOP)=>((Math.floor(t*FPS+1e-6)%n)+n)%n;

 /* ---- the blow ---- */
 let jobs=null;const MAX=64,embers=Array.from({length:MAX},()=>({on:false,x:0,y:0,vx:0,vy:0,t:0,life:1,size:1}));let next=0,clock=0,swings=[],serial=0,look=null,power=2,source='procedural';
 const poseOf=s=>({x:s.x-12.5,y:s.y-12.5}); // top left corner of the drawn cell, as in desenhaEspada
 const bladePoint=(w,u,pose)=>{const m=w.mask,t=(m.forward?m.from+(m.to-m.from)*u:m.to-(m.to-m.from)*u)*K,c=m.axis*K;return m.horizontal?{x:pose.x+t,y:pose.y+c}:{x:pose.x+c,y:pose.y+t};};
 function begin(sword){if(!look)return null;const w={sword,dir:sword.direcao,age:0,done:null,fired:0,id:++serial,look,power,mask:mask(sword,sword.direcao),past:[{t:0,...poseOf(sword)}],hand:{...sword._swordHand}};swings.push(w);if(swings.length>3)swings.shift();return w;}
 /* After the simulation of the step: the pose of the sword is already the one that will be drawn. */
 function step(dt){if(!(dt>0))return;clock+=dt;
  for(const e of embers)if(e.on){e.t+=dt;if(e.t>=e.life){e.on=false;continue;}const slow=Math.exp(-2.2*dt);e.x+=e.vx*dt;e.y+=e.vy*dt;e.vx*=slow;e.vy=e.vy*slow-26*dt;}
  for(const w of swings){w.age+=dt;const gone=w.sword._collisionExpired;if(!gone){w.past.push({t:w.age,...poseOf(w.sword)});if(w.past.length>48)w.past.shift();}else w.done??=w.age;
   const total=Math.round(w.look.embers*POWER[w.power].embers);while(w.fired<total&&(w.fired+.5)/total*LIFE*.9<=w.age){if(!gone){const n=w.fired,r=i=>hash(w.id,n,i),at=bladePoint(w,.2+.8*r(1),w.past.at(-1)),e=embers[next];next=(next+1)%MAX;const side=(r(2)-.5)*44;Object.assign(e,{on:true,x:at.x,y:at.y,vx:w.mask.horizontal?(r(3)-.5)*36:side*1.3,vy:w.mask.horizontal?side-22:(r(3)-.5)*24-8,t:0,life:.2+.24*r(4),size:r(5)<.3?2:1.4});}w.fired++;}}
  swings=swings.filter(w=>w.done===null||w.age-w.done<Math.max(.12,w.look.trail));}
 // Where the blade was at an earlier instant of the blow, whatever the frame rate.
 function at(w,t){const p=w.past;let i=p.length-1;while(i>0&&p[i].t>t)i--;const a=p[i],b=p[i+1];if(!b)return a;const q=clamp((t-a.t)/(b.t-a.t));return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q};}
 /* Before the sword and Lyra, at the depth of the native attacks: what stays on the way, fixed in the world. */
 function under(c,X,Y){for(const w of swings){const p=POWER[w.power],{trail,arc:sweep,steel:hot}=w.look;
   if(trail>0){const now=w.age,n=6,last=at(w,now),ghosts=[],ended=w.done===null?1:clamp(1-(now-w.done)/trail);let kept=null;for(let i=n;i>=1;i--){const lag=trail*i/n,t=now-lag;if(t<0)continue;const q=at(w,t),far=Math.hypot(q.x-last.x,q.y-last.y);if(w.done===null&&far<.6)continue;if(w.done!==null&&t>w.done||kept&&Math.hypot(q.x-kept.x,q.y-kept.y)<1.2)continue; // one ghost for each place: standing still they would add up to a second blade
     kept=q;ghosts.push([q,(1-lag/trail*.85)*ended+(w.done!==null&&far<.6?.7*ended:0)]);}
    scoped(c,()=>{for(const [q,f] of ghosts){c.globalCompositeOperation='lighter';c.globalAlpha=(w.done===null?.3:.12)*f*p.alpha;c.drawImage(glow(w.sword,w.dir,hot),q.x-X-PAD*K,q.y-Y-PAD*K,CELL*K,CELL*K);if(w.look.flame){c.globalCompositeOperation='source-over';c.globalAlpha=Math.min(1,.55*f)*p.alpha;c.drawImage(blaze(w.sword,w.dir,0),frame(clock+f)*CELL,0,CELL,CELL,q.x-X-PAD*K,q.y-Y-PAD*K,CELL*K,CELL*K);}}});}
   if(sweep>0&&w.age<LIFE){const n=Math.min(arcFrames-1,Math.floor(w.age/LIFE*arcFrames));scoped(c,()=>{c.translate(w.hand.x-X,w.hand.y-Y);if(w.dir===1)c.scale(-1,1);else if(w.dir===3)c.rotate(-Math.PI/2);else if(w.dir===0)c.rotate(Math.PI/2);c.globalAlpha=Math.min(1,sweep*p.alpha);c.drawImage(arc(),n*ARC,0,ARC,ARC,-ARC/4,-ARC/4,ARC/2,ARC/2);});}}}
 // Over the native drawing of the sword, in the same cell: the alignment is the one of the sword itself.
 function over(c,sword,X,Y){const w=swings.find(v=>v.sword===sword);if(!w||sword._collisionExpired)return;const l=w.look,p=POWER[w.power],q=poseOf(sword),x=q.x-X,y=q.y-Y,box=[x-PAD*K,y-PAD*K,CELL*K,CELL*K],flicker=.9+.1*Math.sin(clock*31);
  const mid=bladePoint(w,.6,q);light(c,mid.x-X,mid.y-Y,w.look.steel===2?25:20,l.light*p.alpha*flicker);
  scoped(c,()=>{if(l.steel){c.globalAlpha=1;c.drawImage(steel(sword,w.dir,l.steel),x,y,DRAWN,DRAWN);}
  if(l.glow){c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,l.glow*p.alpha*.62*flicker);c.drawImage(glow(sword,w.dir,l.steel||1),...box);c.globalCompositeOperation='source-over';}
  if(l.flame){const size=clamp(p.size+l.flame-2,0,2);c.globalAlpha=p.alpha;
   if(source!=='recurso')c.drawImage(blaze(sword,w.dir,size),frame(clock)*CELL,0,CELL,CELL,...box);
   if(source!=='procedural')for(let i=0;i<3;i++){const a=bladePoint(w,.25+.3*i,q),h=[7,9,12][size]*(source==='recurso'?1:.8),f=(frame(clock,30)+i*2)%3;c.globalAlpha=p.alpha*.8;c.drawImage(wisp(),f*48,0,48,40,a.x-X-h*.6,a.y-Y-h*.82,h*1.2,h);}}
  });}
 // Loose embers, in the world: they stay where they were let go.
 function loose(c,X,Y){scoped(c,()=>{for(const e of embers)if(e.on){const q=e.t/e.life;c.fillStyle=css(.88-.62*q);c.globalAlpha=q>.7?(1-q)/.3:1;c.fillRect(e.x-X-e.size/2,e.y-Y-e.size/2,e.size,e.size);}});}
 function clear(){for(const e of embers)e.on=false;swings=[];}

 /* ---- whoever burns ---- a function of the time and of the target only: nothing is kept, so nothing can be left behind.
  * body: silhouette in canvas px {x,y,w,h, at(u,q): a point of it}; front: side to keep clear, or null. */
 function burning(c,body,{level,style='D',t=clock,seed=1,alpha=1,power:strength=2,front=null}={}){const l=burnLooks[style];level=Math.min(3,level|0);if(!l||!(level>0)||!(alpha>0))return;
  const p=POWER[strength],i=level-1,big=body.h>44?2:body.h>25?1:0,count=l.tongues[i]?l.tongues[i]+(big===2&&style!=='C'?1:0):0,x0=body.x+body.w/2;
  scoped(c,()=>{c.globalAlpha=alpha;light(c,x0,body.y+body.h*.62,Math.max(body.w,body.h)*(.62+.08*i),l.light[i]*p.alpha*(.88+.12*Math.sin(t*17+seed)));
  for(let k=0;k<count;k++){const q=l.where[0]+(l.where[1]-l.where[0])*(count===1?.8:fract(k*.618+.35));let u=clamp(count===1?.86:k/(count-1)+.1*(hash(seed,k)-.5));if(front)u=front<0?.5+.5*u:.5*u;
   const size=clamp(big+l.size+(level===3?1:0)-(level>1?k%2:0),0,TONGUES.length-1),{w,h}=TONGUES[size],s=.62,at=body.at(.06+.88*u,q),x=at.x,y=at.y+1;
   c.globalAlpha=alpha*p.alpha*(level===1?.86:.95);c.drawImage(tongue(size),frame(t+hash(seed,k,3)*LOOP/FPS)*w,0,w,h,x-w*s/2,y-h*s,w*s,h*s);}
  const n=Math.round(l.embers[i]*p.embers*(big===2?1.6:1));
  for(let k=0;k<n;k++){const life=.55+.5*hash(seed,k,1),z=t/life+hash(seed,k,2),turn=Math.floor(z),q=z-turn,r=hash(seed+k,turn),at=.35+.6*hash(seed-k,turn,5),from=body.at(r,at),x=from.x+Math.sin(q*6+k)*2,y=from.y-q*(body.h*.55+6),z2=hash(k,seed)<.45?2:1.5;
   c.fillStyle=css(1-.6*q);c.globalAlpha=alpha*Math.min(1,q*8)*(q>.65?(1-q)/.35:1);c.fillRect(x-z2/2,y-z2/2,z2,z2);}
  });}
 return Object.freeze({begin,step,under,over,loose,clear,burning,
  set({level=0,style='A',power:p=2,source:s='procedural',without=[]}={}){const l=lookOf(level,style);power=POWER[p]?p:2;source=s;look=l?{...l,...Object.fromEntries(without.map(k=>[k,0]))}:null;},
  /* What the looks of the game need (C at levels I and II, B at III, D on whoever burns), in small jobs: one for each call, true while there
   * is more to do. */
  warm(){jobs??=[halo,...[0,1,2,3].map(i=>()=>tongue(i)),...[0,1,2,3].flatMap(d=>[1,2].flatMap(n=>[()=>steel(null,d,n),()=>glow(null,d,n)])),...[0,1,2,3].flatMap(d=>[0,1].map(n=>()=>blaze(null,d,n)))];jobs.shift()?.();return jobs.length>0;},
  // Everything that would be built on first use, so that no blow pays for it.
  prepare(sword){for(let d=0;d<4;d++){for(const n of [1,2]){steel(sword,d,n);glow(sword,d,n);}for(const n of [0,1,2])blaze(sword,d,n);}arc();wisp();halo();TONGUES.forEach((_,i)=>tongue(i));return built;},
  sheets:{mask,steel,glow,blaze,tongue,arc,wisp,halo},
  status:()=>({clock,look,power,swings:swings.length,embers:embers.filter(e=>e.on).length,sheets:made.size,built,past:swings.map(w=>w.past.map(p=>({...p})))})});}

/* Outline of a cell of a sheet, from its runs of opaque pixels. x,y,k (place): where the cell is drawn and its scale. The box is always the one of the body, never the floor below it: a flyer burns in the air. */
function shapeOf(runs){const rows=new Map();for(const r of runs){if(!rows.has(r.y))rows.set(r.y,{n:0,runs:[]});const v=rows.get(r.y);v.n+=r.w;v.runs.push(r);}
 const n=y=>rows.get(y)?.n??0,top=Math.min(...rows.keys());let end=Math.max(...rows.keys());
 // Some sheets bring the shadow in the drawing, under a gap or a thread of pixels: it is floor, not body.
 for(let y=end;y>end-8&&y>top;y--)if(n(y)<=4){end=y;break;}while(end>top&&n(end)<10)end--;
 const body=[...rows].filter(([y])=>y<=end).flatMap(([,v])=>v.runs);const x0=Math.min(...body.map(r=>r.x)),x1=Math.max(...body.map(r=>r.x+r.w)),mid=(x0+x1)/2,reach=(end+1-top)*.42;
 // Wings beat and leave the fire in the air: it takes only the trunk.
 for(const v of rows.values()){const near=v.runs.map(r=>{const a=Math.max(r.x,mid-reach),b=Math.min(r.x+r.w,mid+reach);return {x:a,w:b-a};}).filter(r=>r.w>0);if(near.length){v.runs=near;v.n=near.reduce((n,r)=>n+r.w,0);}}
 return {rows,y0:top,y1:end+1,x0,x1};}
const known=new WeakMap(),silhouette=(runs,x,y,k)=>{let s=known.get(runs);if(!s)known.set(runs,s=shapeOf(runs));return place(s,x,y,k);};
function place(s,x,y,k){
 return {x:x+s.x0*k,y:y+s.y0*k,w:(s.x1-s.x0)*k,h:(s.y1-s.y0)*k,
  // Point of the body at the share q of its height and u of its opaque width: never in the air between two wings.
  at(u,q){let l=Math.min(s.y1-1,Math.floor(s.y0+(s.y1-s.y0)*q));while(l>s.y0&&!s.rows.has(l))l--;const v=s.rows.get(l);let left=clamp(u)*v.n;for(const r of v.runs){if(left<=r.w)return {x:x+(r.x+left)*k,y:y+(l+1)*k};left-=r.w;}const r=v.runs.at(-1);return {x:x+(r.x+r.w)*k,y:y+(l+1)*k};}};}
/* Outline of whoever is known, ready in AdventureFlameShapes; any other gets a plain oval of the size of a common sprite. */
const bodies=new Map();
function body(key){let s=bodies.get(key);if(s)return s;const text=Shapes.bodies[key],rows=new Map(),put=(y,runs)=>rows.set(y,{runs,n:runs.reduce((n,r)=>n+r.w,0)});
 if(text){const [top,...lines]=text.split(' ');lines.forEach((l,i)=>{if(l==='-')return;const runs=[];for(let k=0;k<l.length;k+=4)runs.push({x:parseInt(l.substr(k,2),36),w:parseInt(l.substr(k+2,2),36)});put(Number(top)+i,runs);});}
 else for(let y=12;y<44;y++){const w=Math.max(2,Math.round(26*Math.sqrt(1-((y-27.5)/16)**2)));put(y,[{x:24-w/2,w}]);}
 const all=[...rows.values()].flatMap(v=>v.runs),x0=Math.min(...all.map(r=>r.x)),x1=Math.max(...all.map(r=>r.x+r.w));s={rows,y0:Math.min(...rows.keys()),y1:Math.max(...rows.keys())+1,x0,x1};bodies.set(key,s);return s;}
return Object.freeze({SRC,DRAWN,CELL,PAD,LOOP,FPS,LIFE,TONGUES,POWER,swordLooks,burnLooks,lookOf,heat,burn,bladeMask,readyBlade,steelHeat,shapeOf,silhouette,body,place,create});});
