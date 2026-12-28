/* BM_DECORATION_V2 — presentation of the decoration plan. Flat surfaces and wall ornaments live in one cached layer per map;
 * wall flames and free-standing pieces are drawn apart. A piece is ordered by its base: normally below every actor, and after
 * them while somebody stands behind it. Only Lyra makes it transparent. No collider, sprite, tile or RNG call is made here:
 * the solid bases come with the published phase. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureDecorationPlan'):root.BMAdventureDecorationPlan,common?require('../model/AdventureDecorationCatalog'):root.BMAdventureDecorationCatalog,common?require('../model/AdventureArchitecture'):root.BMAdventureArchitecture);if(common)module.exports=api;else root.BMAdventureDecorationRuntime=api;})(globalThis,function(root,P,C,A){'use strict';
const Z=32,SCALE=Z/48,NORTH=A.NORTH*Z,FRAME_MS=140,warned=new Set();
/* Transparency: opacity while Lyra is covered, length of the fade, and share of her body under opaque art that starts and ends it.
 * body: her head and trunk around (x,y), opaque in all twelve frames; hair tips, arms and sword stay out of it. */
const fade=Object.freeze({alpha:.4,ms:125,enter:.3,leave:.2}),body=Object.freeze({x:-9,y:-21,w:18,h:25});
function configuration(search=root.location?.search||''){const q=new URLSearchParams(search),density=q.get('bmAdventureDecorationDensity'),enabled=q.get('bmAdventureDecoration')!=='0';return Object.freeze({enabled,volumes:enabled&&q.get('bmAdventureDecorationVolumes')!=='0',stairs:enabled&&q.get('bmAdventureDecorationStairs')!=='0',density:Object.hasOwn(C.density,density||'')?density:'medium',debug:q.get('bmAdventureDecorationDebug')==='1'});}
const config=configuration(),now=()=>root.performance?.now?.()??0;
// published package -> map id -> entry. A new phase or a new match brings a new package.
const cache=new WeakMap();
// The preparation room is a fixed composition: it wears the same art even with the procedural decoration off.
for(const id of new Set(C.phaseThemes)){const theme=C.get(id);P.prepare(theme);for(const s of Object.values(theme.sheets))if(root.assetsMng&&!root.assetsMng.img(s.asset))root.assetsMng.loadImage(s.asset,s.src);}

function warn(error){const text=String(error?.message||error);if(!warned.has(text)){warned.add(text);root.console?.warn?.('Decoração ignorada: '+text);}}
function entry(source){let maps=cache.get(source.published);if(!maps)cache.set(source.published,maps=new Map());let e=maps.get(source.mapId);
 if(!e){const start=now(),theme=source.theme??C.forPhase(source.phaseId);if(!theme)return null;const {volume,wall}=P.prepare(theme);e={plan:null,theme,flats:[],lights:[],layer:null,hidden:'',source,planMs:0,layerMs:0,last:null,
   // Bases are part of the certified phase: their art never depends on the cosmetic stage below.
   pieces:(source.volumes?.items??[]).map(p=>{const element=volume.get(p.element),h=P.height(element);return {...p,element,h,mid:(p.x+(p.w||1)/2)*Z,left:p.x*Z,top:(p.y+1)*Z-h,right:(p.x+(p.w||1))*Z,bottom:(p.y+1)*Z,line:p.y*Z+Z/2,alpha:1,covering:false};}).sort((a,b)=>a.y-b.y||a.x-b.x)};
  // Decoration can never stop a phase: an unexpected error only leaves this map bare.
  try{const p=e.plan=source.plan??P.plan(source,{density:config.density,stairs:config.stairs});
   for(const r of p.regions)if(r.floor)e.flats.push({floor:r.floor,cells:r.floor.cells});
   for(const f of p.flights){if(f.runner)e.flats.push({floor:f.runner,cells:f.runner.cells});}for(const f of p.flights)e.flats.push({flight:f,cells:f.cells});
   for(const o of p.walls){const w={element:wall.get(o.element),o,cells:[o.y*p.width+o.x,(o.y+1)*p.width+o.x]};(w.element.layers.some(l=>l.frames)?e.lights:e.flats).push(w);}
  }catch(error){warn(error);e.plan=null;}e.planMs=now()-start;maps.set(source.mapId,e);}
 return e;}

const image=(scene,e,k)=>scene.assets.img(e.theme.sheets[k].asset);
/* A dyed copy of one cut: cloth takes the colour, keeps its shading, and gold stays gold. `like` is the cut whose brightness
 * counts as medium, so that the steps of a carpet get exactly the colour of the carpet. */
const dyed=new Map();
function source(scene,e,sheet,[x,y,w,h],dye,like){const img=image(scene,e,sheet);if(!dye)return {img,x,y};const key=[sheet,x,y,dye].join();let o=dyed.get(key);
 if(!o){const canvas=root.document.createElement('canvas'),c=canvas.getContext('2d');canvas.width=w;canvas.height=h;c.drawImage(img,x,y,w,h,0,0,w,h);
  try{const data=c.getImageData(0,0,w,h),p=data.data,to=e.theme.dyes[dye],gold=i=>p[i]>p[i+2]*1.3&&p[i+1]>p[i]*.52,light=i=>p[i]+p[i+1]+p[i+2];let sum=0,n=0;for(let i=0;i<p.length;i+=4)if(p[i+3]&&!gold(i)){sum+=light(i);n++;}
   if(like){sum=like.tone;n=1;}
   for(let i=0;i<p.length;i+=4){if(gold(i)){p[i]*=.9;p[i+1]*=.82;p[i+2]*=.6;continue;}const v=light(i)*n/sum;for(let k=0;k<3;k++)p[i+k]=to[k]*v;}c.putImageData(data,0,0);o={img:canvas,x:0,y:0,tone:sum/n};}
  catch{o={img,x,y};} // file://: pixels cannot be read, the original colours remain
  dyed.set(key,o);}
 return o;}
/* Free-standing round column: the cut plus the other half of its top, mirrored inside the ellipse. One picture per cut, so that
 * neither the smoothing nor the transparency shows a joint. */
const capped=new Map();
function whole(scene,e,l){let o=capped.get(l);if(o)return o;const [x,y,w,h]=l.rect,{x:cx,rx,h:top}=l.cap,img=image(scene,e,l.sheet),canvas=root.document.createElement('canvas'),c=canvas.getContext('2d');canvas.width=w;canvas.height=h+top;
 c.drawImage(img,x,y,w,h,0,top,w,h);c.beginPath();c.ellipse(cx,top,rx,top,0,Math.PI,Math.PI*2);c.clip();c.translate(0,top);c.scale(1,-1);c.drawImage(img,x,y,w,top,0,0,w,top);
 capped.set(l,o={img:canvas,x:0,y:0});return o;}
const ready=(scene,e)=>Object.keys(e.theme.sheets).every(k=>{const i=image(scene,e,k);return i&&i.complete!==false&&i.naturalWidth>0;});
/* Hem of the altar cloth used as a banner, in source pixels of its cut. */
const clips={banner:(c,x,y,k)=>{const p=(a,b)=>[x+a*k,y+b*k];c.beginPath();c.moveTo(...p(0,0));c.lineTo(...p(48,0));c.lineTo(...p(48,43));c.quadraticCurveTo(...p(46,51),...p(34,52));c.lineTo(...p(14,52));c.quadraticCurveTo(...p(2,51),...p(0,43));c.closePath();c.clip();}};
// Bottom-centred on (x,y), in the native 48 -> 32 proportion.
function sprite(c,scene,e,l,x,y,frame=0){const w=l.rect[2],h=l.rect[3]+(l.cap?.h||0),{img,x:sx,y:sy}=l.cap?whole(scene,e,l):source(scene,e,l.sheet,l.rect,l.dye),k=SCALE,dx=x-w*k/2,dy=y-h*k+(l.dy||0);if(l.clip){c.save();clips[l.clip](c,dx,dy,k);}c.drawImage(img,sx+(l.frames?frame%l.frames*w:0),sy,w,h,dx,dy,w*k,h*k);if(l.clip)c.restore();}
const frameAt=(x,y)=>Math.floor(now()/FRAME_MS)+x*5+y*3;
function piece(c,scene,e,p,x,y){for(const l of p.element.layers)sprite(c,scene,e,l,x,y,frameAt(p.x,p.y));}
function ornament(c,scene,e,{element,o},x,y,frame){const face=o.half*Z/2;for(const l of element.layers){const h=l.rect[3]*SCALE;sprite(c,scene,e,l,x+Z/2,y+Z-(face-h)*.6+(l.dy||0),frame);}}

function carpet(c,scene,e,floor){const t=e.theme.carpets[floor.style],{img,x:tx,y:ty}=source(scene,e,t.sheet,[t.x,t.y,96,144],t.dye),set=new Set(floor.cells),w=e.plan.width,has=(x,y)=>x>=0&&x<w&&set.has(y*w+x);
 for(const cell of floor.cells){const x=cell%w,y=cell/w|0;let mask=0;[[0,-1],[1,0],[0,1],[-1,0],[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{if(has(x+a,y+b))mask|=1<<i;});
  BMAutoTile.recipes[mask].forEach(([a,b],i)=>c.drawImage(img,tx+a,ty+b,24,24,x*Z+i%2*16,y*Z+(i>>1)*16,16,16));}}
/* Steps from side to side in stone, then the carpet over them. The strip has left, middle, right and single cells. */
function flight(c,scene,e,f){const F=e.theme.flights,row=(sheet,{img,x,y},x0,w,skip)=>{for(let j=0;j<f.h;j++)for(let i=0;i<w;i++)if(!skip?.(x0+i))c.drawImage(img,x+(w===1?3:i===0?0:i===w-1?2:1)*48,y,48,48,(x0+i)*Z,(f.y+j)*Z,Z,Z);},on=x=>f.carpet&&x>=f.carpet.x&&x<f.carpet.x+f.carpet.w;
 const s=F.stone[f.stone];row(s,{img:image(scene,e,s.sheet),x:s.x,y:s.y},f.x,f.w,on);
 if(!on(f.x)){c.fillStyle='rgba(10,12,20,.42)';c.fillRect(f.x*Z,f.y*Z,Z/2,f.h*Z);} // the wall on the left keeps its shadow
 if(f.carpet){const k=F.carpets[f.carpet.style],t=e.theme.carpets[f.carpet.style];row(k,source(scene,e,k.sheet,[k.x,k.y,192,48],t.dye,t.dye&&source(scene,e,t.sheet,[t.x,t.y,96,144],t.dye)),f.carpet.x,f.carpet.w);}}
function build(scene,e,hidden){const start=now(),p=e.plan,canvas=root.document.createElement('canvas');canvas.width=p.width*Z;canvas.height=p.height*Z+NORTH;const c=canvas.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(0,NORTH);
 e.flats.forEach((f,i)=>{if(hidden[i]==='1')return;if(f.o)return ornament(c,scene,e,f,f.o.x*Z,f.o.y*Z);if(f.flight)return flight(c,scene,e,f.flight);
  if(f.floor.type==='relief')for(const s of f.floor.slabs){const l=e.theme.reliefs[s.i];c.drawImage(image(scene,e,l.sheet),...l.rect,s.x*Z,s.y*Z,2*Z,2*Z);}else carpet(c,scene,e,f.floor);});
 // Contact shadow, on the same side as the shadows of the walls.
 c.fillStyle='rgba(10,12,20,.34)';for(const q of e.pieces){if(q.element.shaded)continue;c.beginPath();c.ellipse(q.mid+5,q.bottom-7,(q.right-q.left)/2+2,9,0,0,Math.PI*2);c.fill();}
 e.layer=canvas;e.layerMs=now()-start;}
// A cell changed by the game (gate, arena wall, drained lava) takes the whole ornament that used it away.
const changed=(map,e,f)=>f.cells.some(c=>{const x=c%e.plan.width,y=c/e.plan.width|0;return map.cells[x]?.[y]?.tipo!==e.source.matrix[y]?.[x];});

/* Who stands behind a piece: feet above its base line and art under its art. */
const art=s=>{const o=s.renderOffset;return {x:s.x+(Number.isFinite(o?.x)?o.x:-15),y:s.y+(Number.isFinite(o?.y)?o.y:-24),w:30,h:30};};
const overlap=(b,p)=>Math.min(Math.min(b.x+b.w,p.right)-Math.max(b.x,p.left),Math.min(b.y+b.h,p.bottom)-Math.max(b.y,p.top));
/* Opaque pixels of a piece at its drawn size, summed once per element: any rectangle is then four reads, never the canvas. */
const shapes=new Map();
function shape(scene,e,element){let s=shapes.get(element);if(s)return s;const w=Z*(element.cells||1),h=Math.ceil(P.height(element)),sum=new Uint32Array((w+1)*(h+1));let solid=(x)=>x>2&&x<w-3; // file://: pixels cannot be read, only the margins go
 try{const canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';for(const l of element.layers)sprite(c,scene,e,l,w/2,h);const {data}=c.getImageData(0,0,w,h);solid=(x,y)=>data[(y*w+x)*4+3]>127;}catch{}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)sum[(y+1)*(w+1)+x+1]=sum[y*(w+1)+x+1]+sum[(y+1)*(w+1)+x]-sum[y*(w+1)+x]+(solid(x,y)?1:0);
 shapes.set(element,s={w,h,sum});return s;}
// Share of Lyra's body under the opaque part of a piece.
function coverage(scene,e,p){const {w,h,sum}=shape(scene,e,p.element),x=Math.round(scene.pc.x+body.x-p.left),y=Math.round(scene.pc.y+body.y-p.bottom+h),cut=(v,n)=>Math.max(0,Math.min(n,v)),x0=cut(x,w),x1=cut(x+body.w,w),y0=cut(y,h),y1=cut(y+body.h,h),at=(a,b)=>sum[b*(w+1)+a];
 return (at(x1,y1)-at(x0,y1)-at(x1,y0)+at(x0,y0))/(body.w*body.h);}
const moving=['spritesE','spritesO','spritesPoder','spritesXP','spritesT','spritesTE','spritesTP','spritesEV'];
function order(scene,e){const t=now(),step=e.last===null?0:Math.max(0,Math.min(100,t-e.last))/fade.ms*(1-fade.alpha),pc=scene.pc;e.last=t;
 for(const p of e.pieces){const covered=pc&&pc.y<p.line?overlap(art(pc),p):0;p.covering=covered>0&&coverage(scene,e,p)>=(p.covering?fade.leave:fade.enter);
  const target=p.covering?fade.alpha:1;p.alpha=target<p.alpha?Math.max(target,p.alpha-step):Math.min(target,p.alpha+step);
  // Lyra still partly behind keeps the piece above her until the fade ends.
  p.over=covered>0||moving.some(k=>(scene[k]||[]).some(s=>s.y<p.line&&Number.isFinite(s.x)&&Math.abs(s.x-p.mid)<p.mid-p.left+24&&p.bottom-s.y<p.h+40&&overlap(art(s),p)>0));}}
function stand(scene,e,p){const c=scene.ctx;c.save();try{c.globalAlpha=p.alpha;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';piece(c,scene,e,p,p.mid-(scene.cameraX||0),p.bottom-(scene.cameraY||0));}finally{c.restore();}}
const visible=(scene,p)=>p.right>(scene.cameraX||0)-Z&&p.left<(scene.cameraX||0)+scene.w+Z&&p.bottom>(scene.cameraY||0)&&p.top<(scene.cameraY||0)+scene.h;

function current(scene){if(scene?._bmMode!=='adventure')return null;const source=root.BMAdventureAntechamberRuntime?.source(scene)??root.BMAdventureBossRuntime?.source(scene)??(config.enabled?root.BMAdventurePhases?.decorationSource(scene):null);return source?entry(source):null;}
/* Below the actors: the layer, the flames and every piece with nobody behind it. */
function draw(scene){const e=current(scene),map=scene.map;if(!e||!root.document||!ready(scene,e)||map.LINES!==e.source.matrix.length||map.COLUMNS!==e.source.matrix[0].length)return;
 const c=scene.ctx,x=scene.cameraX||0,y=scene.cameraY||0;
 if(e.plan)try{const hidden=e.flats.map(f=>changed(map,e,f)?'1':'0').join('');if(!e.layer||e.hidden!==hidden){e.hidden=hidden;build(scene,e,hidden);}
  // Whole-pixel source window: only the visible part of the layer is composed.
  const sx=Math.max(0,Math.floor(x)),sy=Math.max(0,Math.floor(y)+NORTH),w=Math.min(e.layer.width-sx,scene.w+1),h=Math.min(e.layer.height-sy,scene.h+1);
  if(w>0&&h>0)c.drawImage(e.layer,sx,sy,w,h,sx-x,sy-NORTH-y,w,h);
  for(const l of e.lights)if(visible(scene,{left:l.o.x*Z,right:(l.o.x+1)*Z,top:(l.o.y-1)*Z,bottom:(l.o.y+1)*Z})&&!changed(map,e,l))ornament(c,scene,e,l,l.o.x*Z-x,l.o.y*Z-y,frameAt(l.o.x,l.o.y));
 }catch(error){warn(error);e.plan=null;}
 e.source.effects?.(scene);
 order(scene,e);for(const p of e.pieces)if(!p.over&&visible(scene,p))stand(scene,e,p);
 if(config.debug)overlay(scene,e);}
/* Above the actors that are behind. Whoever is in front of the same piece is painted again inside its outline. */
function front(scene){const e=current(scene);if(!e?.pieces.length||e.last===null||!ready(scene,e))return;const c=scene.ctx;
 for(const p of e.pieces){if(!p.over||!visible(scene,p))continue;stand(scene,e,p);
  const near=[scene.pc,...(scene.spritesE||[]),...(scene.spritesPoder||[]),...(scene.spritesXP||[]),...(scene.spritesT||[]),...(scene.spritesTE||[]),...(scene.spritesTP||[])].filter(s=>s?.desenhar&&s.y>=p.line&&Math.abs(s.x-p.mid)<p.mid-p.left+24&&overlap(art(s),p)>0).sort((a,b)=>a.y-b.y);
  if(!near.length)continue;c.save();try{c.beginPath();c.rect(Math.floor(p.left-(scene.cameraX||0)),Math.floor(p.top-(scene.cameraY||0)),p.right-p.left,Math.ceil(p.h));c.clip();for(const s of near)s.desenhar(c);}finally{c.restore();}}}

const LEGEND=[['#39d0ff','Superfícies arquitetônicas'],['#f0c75e','Composições por região'],['#ff3048','Bases sólidas'],['#3b7bff','Áreas de oclusão'],['#b05cff','Áreas funcionais protegidas'],['#e5b8ff','Entorno de portais e chegada'],['#4dffa6','Escadarias de cenário e corpo visível de Lyra']];
function overlay(scene,e){const c=scene.ctx,p=e.plan;if(!p)return;const kinds=e.theme.compositions.kinds,w=p.width,hidden=new Set(p.hidden),bases=new Set(p.items.flatMap(P.footprint).map(q=>q.y*w+q.x));c.save();c.translate(-(scene.cameraX||0),-(scene.cameraY||0));c.lineWidth=1;c.font='bold 11px monospace';
 const fill=(i,style,alpha)=>{c.globalAlpha=alpha;c.fillStyle=style;c.fillRect(i%w*Z,(i/w|0)*Z,Z,Z);};
 for(let i=0;i<p.region.length;i++){const r=p.region[i];if(r>=0&&!p.blocked[i])fill(i,kinds[p.regions[r].kind].color,.2);if(p.blocked[i])fill(i,p.blocked[i]===2?LEGEND[4][0]:LEGEND[5][0],p.blocked[i]===2?.4:.28);if(hidden.has(i))fill(i,LEGEND[3][0],.5);if(bases.has(i))fill(i,LEGEND[2][0],.75);}
 c.globalAlpha=.9;c.strokeStyle=LEGEND[0][0];for(const f of root.BMAdventureArchitectureRuntime?.surfaces(scene)||[])if(['wallFace','lowWall','pillar'].includes(f.kind))c.strokeRect(f.x*Z+.5,f.y*Z+.5,f.w*Z-1,f.h*Z-1);
 c.strokeStyle=LEGEND[6][0];for(const f of p.flights)c.strokeRect(f.x*Z+1,f.y*Z+1,f.w*Z-2,f.h*Z-2);if(scene.pc)c.strokeRect(scene.pc.x+body.x,scene.pc.y+body.y,body.w,body.h);
 for(const r of p.regions)if(r.hall&&r.volumes){c.strokeStyle=kinds[r.kind].color;c.setLineDash([5,3]);c.strokeRect(r.hall.x*Z+2,r.hall.y*Z+2,r.hall.w*Z-4,r.hall.h*Z-4);c.setLineDash([]);}
 c.globalAlpha=1;for(const r of p.regions){const at=r.cells[r.cells.length>>1],text=kinds[r.kind].label,x=at%w*Z-20,y=(at/w|0)*Z+18;c.fillStyle='#000c';c.fillRect(x-3,y-11,c.measureText(text).width+6,15);c.fillStyle='#fff';c.fillText(text,x,y);}
 c.restore();c.save();c.font='bold 11px monospace';const top=scene.h-LEGEND.length*15-8;c.fillStyle='#000c';c.fillRect(6,top-6,320,LEGEND.length*15+8);LEGEND.forEach(([color,text],i)=>{c.fillStyle=color;c.fillRect(12,top+i*15,11,11);c.fillStyle='#fff';c.fillText(text,29,top+i*15+10);});c.restore();}
function status(scene){const e=current(scene);if(!e)return null;const count=list=>list.reduce((n,k)=>(n[k]=(n[k]||0)+1,n),{});
 return {mapId:e.source.mapId,density:config.density,planMs:e.planMs,layerMs:e.layerMs,regions:e.plan?.regions.map(r=>r.kind)??[],floors:e.plan?.regions.flatMap(r=>r.floor?[r.floor.type]:[])??[],walls:count(e.plan?.walls.map(o=>o.element)??[]),volumes:e.pieces.map(p=>({x:p.x,y:p.y,element:p.element.id,alpha:p.alpha,over:!!p.over})),flights:e.plan?.flights.map(({x,y,w,stone,carpet,kinds})=>({x,y,w,stone,carpet:carpet?.style??null,kinds}))??[],moves:e.source.volumes?.moves??[],stats:e.source.volumes?.stats??null,hidden:[...e.hidden].filter(v=>v==='1').length};}
return Object.freeze({fade,body,configuration,config,draw,front,status,current});});
