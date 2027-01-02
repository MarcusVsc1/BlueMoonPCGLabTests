/* BM_BEHEMOTH_V1 — paints the still arena, its obstacles and the frames of the six sheets. Tiles are composed in their own 48 px grid and only
 * then brought to 32 px, as the game does; the sheets of Behemoth are enlarged once, by whole pixels, never while he moves. */
(function(root){'use strict';
const T=root.BMAdventureBehemothAtlas,C=root.BMAdventureBehemothCatalog,A=root.BMAdventureBehemothArena,Q=24,K=2/3,Z=32,CELL=96;
const canvas=(w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h;return o;};
/* Shell of each direction in the 96 px cell: only there may it crack. head: what is before it. */
const SHELL=Object.freeze([{x:21,y:44,w:55,h:22,cut:[33,52,30,44]},{x:38,y:42,w:46,h:22,cut:[0,0,38,96]},{x:12,y:42,w:46,h:22,cut:[58,0,38,96]},{x:20,y:43,w:56,h:20,cut:[40,60,16,36]}]);
const EYES=Object.freeze([[[42,75],[53,75]],[[13,64]],[[82,64]],[]]),MOUTH=Object.freeze([[48,84],[4,73],[92,73],[48,40]]);
// Broken lines and lost plates, in parts of the shell.
const CRACKS=Object.freeze([[[.5,0],[.44,.25],[.55,.45],[.48,.72],[.56,1]],[[.44,.25],[.28,.36],[.2,.6],[.08,.66]],[[.55,.45],[.7,.4],[.78,.62],[.94,.6]],[[.2,.6],[.24,.86]],[[.78,.62],[.72,.9]],[[.12,.18],[.22,.3],[.28,.36]],[[.86,.14],[.8,.3],[.7,.4]],[[.48,.72],[.38,.84],[.3,1]],[[.55,.45],[.62,.2],[.6,.02]]]),HOLES=Object.freeze([[.27,.36],[.71,.41],[.47,.7],[.9,.6]]);
function create(image){const img=()=>image('cenario'),pieces=new Map();
 const smooth=c=>{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';return c;};
 /* 'a' or 'a+b' side by side, feet at the bottom, already at the size of the world. */
 function piece(id){let o=pieces.get(id);if(!o){const parts=id.split('+').map(k=>T[k]),h=Math.max(...parts.map(p=>p[3])),w=parts.reduce((s,p)=>s+p[2],0);o=canvas(Math.round(w*K),Math.round(h*K));const c=smooth(o.getContext('2d'));let x=0;for(const [sx,sy,sw,sh] of parts){c.drawImage(img(),sx,sy,sw,sh,x*K,(h-sh)*K,sw*K,sh*K);x+=sw;}pieces.set(id,o);}return o;}
 /* How much of a rectangle, from the corner of the piece, its own pixels cover: 0 to 1. Empty corners hide nobody. */
 const masks=new Map();
 function hides(id,x,y,w,h){let m=masks.get(id);if(!m){const o=piece(id);m={w:o.width,h:o.height,a:o.getContext('2d').getImageData(0,0,o.width,o.height).data};masks.set(id,m);}x=Math.round(x);y=Math.round(y);let n=0;for(let v=Math.max(0,y);v<Math.min(m.h,y+h);v++)for(let u=Math.max(0,x);u<Math.min(m.w,x+w);u++)if(m.a[(v*m.w+u)*4+3]>128)n++;return n/(w*h);}
 /* What is left of an obstacle on one tile: loose chips lying flat, always the same for the same look. */
 const heaps=new Map();
 function rubble(theme,look){const kinds=C.themes[theme].monte,id=theme+(look&=15);let o=heaps.get(id);if(o)return o;o=canvas(44,34);const c=smooth(o.getContext('2d')),r=n=>chance(look+n,n*7+3);
  for(let i=0;i<3;i++){const [x,y,w,h]=T[kinds[(i+look)%kinds.length]],s=[30,24,20][i];c.save();c.translate(22+Math.round((r(i)-.5)*(i?20:4)),17+Math.round((r(i+5)-.5)*(i?12:2)));if((look>>i)&1)c.scale(-1,1);c.drawImage(img(),x,y,w,h,-s/2,-s*.36,s,s*.72);c.restore();}heaps.set(id,o);return o;}
 /* RPG Maker autotile, by quarters. */
 function walls(c,mat,solid){const [sx,sy]=T['mat_'+mat];for(let y=0;y<A.LINES;y++)for(let x=0;x<A.COLUMNS;x++){if(!solid(x,y))continue;const face=!solid(x,y+1)||!solid(x,y+2)&&y<3;
   if(face){const row=solid(x,y+1)?0:2;for(let j=0;j<2;j++)for(let i=0;i<2;i++)c.drawImage(img(),sx+Q+((x*2+i)%2)*Q,sy+144+(row+j)*Q,Q,Q,x*48+i*Q,y*48+j*Q,Q,Q);continue;}
   const top=(a,b)=>a<0||b<0||a>=A.COLUMNS||b>=A.LINES||solid(a,b)&&!(!solid(a,b+1)||!solid(a,b+2)&&b<3);
   for(let qy=0;qy<2;qy++)for(let qx=0;qx<2;qx++){const dx=qx?1:-1,dy=qy?1:-1,h=top(x+dx,y),v=top(x,y+dy),d=top(x+dx,y+dy),[tx,ty]=h&&v?d?[qx?1:2,qy?3:4]:[2+qx,qy]:h?[qx?1:2,qy?5:2]:v?[qx?3:0,qy?3:4]:[qx?3:0,qy?5:2];c.drawImage(img(),sx+tx*Q,sy+ty*Q,Q,Q,x*48+qx*Q,y*48+qy*Q,Q,Q);}}}
 const chance=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
 /* Floor and walls. closed: the entrance is shut. */
 function still(theme,closed,bare=false){const M=C.themes[theme],W=A.COLUMNS,H=A.LINES,o=canvas(W*48,H*48),c=o.getContext('2d'),m=A.matrix(),solid=(x,y)=>x<0||y<0||x>=W||y>=H||(m[y][x]!==A.FLOOR||closed&&y>14)&&!(x>11&&x<15&&y<3&&y>0);
  const h=A.hall,out=canvas(W*Z,H*Z);if(!bare){ // bare: the rock and the floor are already painted (AdventureCavernRuntime)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=M.chao[chance(x,y)<.07?M.chao.length-1:0];c.drawImage(img(),...T[k],x*48,y*48,48,48);}
  const u=v=>v/K;if(M.dim){c.fillStyle=`rgba(10,10,20,${M.dim})`;c.fillRect(0,0,o.width,o.height);}
  // The northern opening: dark inside.
  let g=c.createLinearGradient(0,48,0,144);g.addColorStop(0,'#05060a');g.addColorStop(1,'rgba(5,6,10,.35)');c.fillStyle='#05060a';c.fillRect(12*48,48,144,60);c.fillStyle=g;c.fillRect(12*48,48,144,96);
  walls(c,theme,solid);const shade=(x0,y0,x1,y1,a,x,y,w,hh)=>{const q=c.createLinearGradient(x0,y0,x1,y1);q.addColorStop(0,`rgba(6,8,16,${a})`);q.addColorStop(1,'rgba(6,8,16,0)');c.fillStyle=q;c.fillRect(x,y,w,hh);};
  const L=u(h.x),R=u(h.x+h.w),Y=u(h.y),D=u(h.h);shade(0,Y,0,Y+34,.55,L,Y,R-L,34);shade(L,0,L+22,0,.5,L,Y,22,D);shade(R,0,R-22,0,.35,R-22,Y,22,D);if(!closed)shade(0,17*48,0,15*48,.8,12*48,15*48,144,96);
  smooth(out.getContext('2d')).drawImage(o,0,0,out.width,out.height);}
  const d=out.getContext('2d'),post=piece(M.pecas[0][0]);for(const x of [11*Z,15*Z])d.drawImage(post,x+(Z-post.width)/2,h.y-post.height+6);return out;}
 /* Frames of one variant at one size. bob: how much each frame moves the shell; cracks and their light, cut by the drawing itself. */
 const sheets=new Map();
 function sheet(variant,size){const id=variant+size;let s=sheets.get(id);if(s)return s;const src=image('behemoth-'+variant),V=C.variants[variant],big=canvas(size*3,size*4),b=big.getContext('2d');b.imageSmoothingEnabled=false;
  const probe=canvas(CELL,CELL),p=probe.getContext('2d',{willReadFrequently:true}),tops=[],crack=canvas(CELL*3,CELL*4),light=canvas(CELL*3,CELL*4);
  for(let r=0;r<4;r++)for(let f=0;f<3;f++){p.clearRect(0,0,CELL,CELL);p.drawImage(src,f*CELL,r*CELL,CELL,CELL,0,0,CELL,CELL);const a=p.getImageData(0,0,CELL,CELL).data;let top=0;for(let i=3;i<a.length;i+=4)if(a[i]>128){top=Math.floor(i/4/CELL);break;}tops.push(top);b.drawImage(src,f*CELL,r*CELL,CELL,CELL,f*size,r*size,size,size);}
  const bob=tops.map((t,i)=>t-tops[Math.floor(i/3)*3+1]),plot=(c,color,wide)=>{for(let r=0;r<4;r++)for(let f=0;f<3;f++){const q=SHELL[r];p.clearRect(0,0,CELL,CELL);p.fillStyle=color;const n=bob[r*3+f],dots=wide?[[0,0],[1,0],[-1,0],[0,1],[0,-1]]:[[0,0]];
    for(const line of CRACKS)for(let i=1;i<line.length;i++){const [x0,y0]=line[i-1],[x1,y1]=line[i],m=24;for(let k=0;k<=m;k++)for(const [u,v] of dots)p.fillRect(Math.round(q.x+(x0+(x1-x0)*k/m)*q.w)+u,Math.round(q.y+(y0+(y1-y0)*k/m)*q.h)+n+v,1,1);}
    for(const [u,v] of HOLES){const x=Math.round(q.x+u*q.w),y=Math.round(q.y+v*q.h)+n;if(wide){p.fillRect(x-3,y-1,7,4);p.fillRect(x-2,y-2,4,6);}else p.fillRect(x-1,y,3,1);}
    p.clearRect(...q.cut);for(const [x,y,w,h] of V.ornato?.[r]??[])p.clearRect(x,y+n,w,h);p.globalCompositeOperation='destination-in';p.drawImage(src,f*CELL,r*CELL,CELL,CELL,0,0,CELL,CELL);p.globalCompositeOperation='source-over';c.drawImage(probe,f*CELL,r*CELL);}};
  plot(crack.getContext('2d'),V.fundo,true);plot(light.getContext('2d'),V.brilho,false);
  const grow=o=>{const g=canvas(size*3,size*4),c=g.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(o,0,0,g.width,g.height);return g;};s={big,crack:grow(crack),light:grow(light),bob,size};sheets.set(id,s);return s;}
 return Object.freeze({piece,hides,rubble,still,sheet});}
root.BMAdventureBehemothArt=Object.freeze({create,canvas,SHELL,EYES,MOUTH});})(globalThis);
