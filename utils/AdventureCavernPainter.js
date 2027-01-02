/* BM_CAVERN_ART_V1 — the painter of the caverns. Paints a finished map pixel by pixel, at 32 a cell, from the relief of its walls and the cut-outs
 * of AdventureCavernAtlas. Pure: it works on arrays, so the page, a worker or Node can run it; it reads the map and changes nothing in it. All variation comes from the
 * seed of the map and the place, so a part can be painted again alone and fits the rest. */
(function(root,factory){const node=typeof module==='object'&&module.exports,api=factory(node?require('./AdventureCavernRelief'):root.BMAdventureCavernRelief,node?require('./AdventureCavernProps'):root.BMAdventureCavernProps);if(node)module.exports=api;else root.BMAdventureCavernPainter=api;})(globalThis,function(R,props){'use strict';
const {Z,NORTH,TOP,FACE}=R,FLOOR=0,SHALLOW=1,DEEP=2,ABYSS=3,CROSSING=4,ROCK=6,DIR=[[1,0],[-1,0],[0,1],[0,-1]],clamp=(v,a,b)=>v<a?a:v>b?b:v,ramp=(v,a,b)=>clamp((v-a)/(b-a),0,1),soft=t=>t*t*(3-2*t);
/* What each identity changes. cloth: its stones, and how much they stand out. floor, dust: mean colours of the stones and of the loose earth. load: how much
 * earth there is. wall: colour of the rock. air: light of the region. crack, pebble: how common. The five share one rock. */
const LOOK={
 rochosa:{cloth:'g_pedra',sharp:.95,floor:[143,131,113],dust:[126,110,90],load:.48,wall:[1.06,1.02,.96],air:[.95,.925,.89],crack:.05,pebble:.10},
 cristalina:{cloth:'g_escura',sharp:.74,floor:[114,115,123],dust:[91,91,99],load:.36,wall:[.98,.97,1.05],air:[.92,.92,.97],crack:.05,pebble:.07},
 inundada:{cloth:'g_pedra',sharp:.9,floor:[104,118,115],dust:[88,98,92],load:.40,wall:[.88,.98,.97],air:[.92,.98,.99],crack:.02,pebble:.07},
 mina:{cloth:'g_terra',sharp:1.25,floor:[150,122,92],dust:[126,99,73],load:.60,wall:[1.13,1.0,.86],air:[.95,.90,.83],crack:.03,pebble:.14},
 profunda:{cloth:'g_escura',sharp:.70,floor:[97,92,115],dust:[76,70,91],load:.34,wall:[.87,.84,1.07],air:[.72,.72,.88],crack:.06,pebble:.06}};
const GLOW={azul:[.20,.54,1],violeta:[.60,.28,1],verde:[.14,.92,.44],vermelha:[1,.26,.30],lampada:[1,.74,.40]};
/* Draws a cut-out inside the view; r, g, b: its colour; a: its opacity. */
function stamp(c,s,x,y,r=1,g=1,b=1,a=1){const {o,W,v}=c;x=Math.round(x);y=Math.round(y);for(let j=Math.max(0,v.y0-y);j<s.h&&y+j<v.y1;j++)for(let i=Math.max(0,v.x0-x);i<s.w&&x+i<v.x1;i++){const k=(j*s.w+i)*4,t=s.d[k+3]*a/255;if(t<.02)continue;const q=((y+j)*W+x+i)*4;o[q]+=(s.d[k]*r-o[q])*t;o[q+1]+=(s.d[k+1]*g-o[q+1])*t;o[q+2]+=(s.d[k+2]*b-o[q+2])*t;if(t>.5)c.wet[q>>2]=0;}}
/* Darkens an ellipse: the shade under a thing that stands. */
function shade(c,x,y,rx,ry,a){const {o,W,v}=c;for(let j=Math.max(v.y0,Math.floor(y-ry));j<Math.min(v.y1,y+ry);j++)for(let i=Math.max(v.x0,Math.floor(x-rx));i<Math.min(v.x1,x+rx);i++){const d=((i+.5-x)/rx)**2+((j+.5-y)/ry)**2;if(d>=1)continue;const q=(j*W+i)*4,m=1-a*(1-d*d);o[q]*=m;o[q+1]*=m;o[q+2]*=m;}}
/* Terrain by half cells. Rock takes what its corner would show behind it. */
function halves(t,w,h,under){const g=new Int8Array(w*h*4).fill(-1),at=(x,y)=>x<0||y<0||x>=w||y>=h?-1:under(x,y);for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let j=0;j<2;j++)for(let i=0;i<2;i++){let v=at(x,y);if(v===ROCK){const a=at(x+(i?1:-1),y),b=at(x,y+(j?1:-1)),d=at(x+(i?1:-1),y+(j?1:-1)),l=[a,b,d].filter(q=>q>=0&&q!==ROCK);v=l.length?l[0]:-1;}g[(y*2+j)*w*2+x*2+i]=v;}return g;}
/* The outline of the half cells that pass a test: dense points, marks for stones, and the mask. */
function region(g,w,h,test,grain,{convex=11,hollow=9,a1=2,a2=1,gap=8,grow=0}={}){const spans=[[],[]],W=w*Z,H=(h+NORTH)*Z;let any=false;for(let x=0;x<w*2;x++){const col=[];for(let y=0;y<h*2;y++)if(test(g[y*w*2+x])){const t=y;while(y+1<h*2&&test(g[(y+1)*w*2+x]))y++;col.push([t*16,(y+1)*16,(y+1)*16]);any=true;}spans.push(col);}spans.push([],[]);
 if(!any)return null;const loops=R.outline(spans,16).map(p=>R.rounded(p,{convex,hollow,gap}));if(grow)for(const l of loops)for(const p of l.pts){p[0]+=p[2]*grow;p[1]+=p[3]*grow;}return {mask:R.fill(loops.map(l=>R.rough(l.pts,grain.mid,grain.fine,a1,a2)),W,H,-NORTH*Z),marks:loops.flatMap(l=>R.rough(l.marks,grain.mid,grain.fine,a1,a2))};}
/* The pits of a puzzle, where the fall is judged to the pixel: each pit cell takes `inset` pixels of the path beside it, as AdventureAbyssSurface tells, and the
 * drawn edge stays within three pixels of that. Steps of two pixels. */
function ledge({path,inset},g,w,h,grain){const S=2,n=Z/S,half=n/2,k=inset/S,W=w*n,H=h*n,o=new Uint8Array(W*H),own=new Set(path.map(c=>c.x+','+c.y)),pit=(x,y)=>x>=0&&y>=0&&x<w*2&&y<h*2&&g[y*w*2+x]===ABYSS;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(pit(x/half|0,y/half|0))o[y*W+x]=1;
 if(k)for(const c of path)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){if(!a&&!b||own.has((c.x+a)+','+(c.y+b))||!pit((c.x+a)*2+(a<0?1:0),(c.y+b)*2+(b<0?1:0)))continue;for(let y=b<0?0:b?n-k:0;y<(b<0?k:n);y++)for(let x=a<0?0:a?n-k:0;x<(a<0?k:n);x++)o[(c.y*n+y)*W+c.x*n+x]=1;}
 const spans=[[],[]];for(let x=0;x<W;x++){const col=[];for(let y=0;y<H;y++)if(o[y*W+x]){const t=y;while(y+1<H&&o[(y+1)*W+x])y++;col.push([t*S,(y+1)*S,(y+1)*S]);}spans.push(col);}spans.push([],[]);
 const loops=R.outline(spans,S).map(p=>R.rounded(p,{convex:5,hollow:5,gap:9}));return loops.length?{mask:R.fill(loops.map(l=>R.rough(l.pts,grain.mid,grain.fine,1.2,.6)),w*Z,(h+NORTH)*Z,-NORTH*Z),marks:loops.flatMap(l=>R.rough(l.marks,grain.mid,grain.fine,1.2,.6))}:null;}
/* The fine outline takes the place of the plain one: both come from the same pits. */
const join=(a,b)=>b??a;
/* Values worked out when first asked for. */
const lazy=make=>{const o={};for(const k of Object.keys(make))Object.defineProperty(o,k,{configurable:true,enumerable:true,get(){const value=make[k]();Object.defineProperty(o,k,{value});return value;}});return o;};
/* Everything about the shapes of a map, before any colour. live: terrain as it is now; v: the part that will be painted. */
function measure(map,regions,live,{gates=[],battle=[],boards=[],brink=null}={},v=null){const w=live[0].length,h=live.length,W=w*Z,H=(h+NORTH)*Z,at=(x,y)=>live[y]?.[x]??ROCK,seed=R.hash(w*131+map.entry.x,h*137+map.entry.y,7)*1e9|0,grain=R.grain(seed);
 // What a built crossing goes over; a natural one is ground.
 const over=new Map(),spans=(map.environment?.crossings??[]).filter(b=>b.kind!=='pedra');for(const b of spans){let n=0;for(const q of b.cells)for(const [a,d] of DIR){const v=at(q.x+a,q.y+d);n+=v===DEEP||v===SHALLOW?1:v===ABYSS?-1:0;}for(const q of b.cells){const v=at(q.x,q.y);if(v===DEEP||v===ABYSS||v===CROSSING)over.set(q.x+','+q.y,n>0?DEEP:ABYSS);}}
 const under=(x,y)=>over.get(x+','+y)??(at(x,y)===CROSSING?FLOOR:at(x,y)),g=halves(live,w,h,under),read=new Set([...boards.flatMap(b=>b.cells),...(brink?.path??[])].map(c=>c.x+','+c.y)),rel=R.walls(w,h,(x,y)=>at(x,y)===ROCK,grain,read.size?(x,y)=>read.has(x+','+y):null),rock=new Uint8Array(W*H);for(let i=0;i<rock.length;i++)rock[i]=rel.kind[i]?1:0;const box=n=>v?{x0:Math.max(0,v.x0-n),y0:Math.max(0,v.y0-n),x1:Math.min(W,v.x1+n),y1:Math.min(H,v.y1+n)}:undefined;
 const pit=join(region(g,w,h,v=>v===ABYSS,grain,{gap:9}),brink&&ledge(brink,g,w,h,grain)),water=region(g,w,h,v=>v===SHALLOW||v===DEEP,grain,{convex:15,hollow:13,a1:4,a2:1.5}),deep=region(g,w,h,v=>v===DEEP,grain,{convex:16,hollow:16,a1:4,a2:1.5});
 // Floors laid over the ground, [{cells: [{x, y, tile}], exact}]: the one of an arena, and those of the puzzles, whose cells have to be read whole. Under rock, and
 // in the shallow water of an arena, they go on for half a cell, so that the natural outline closes over them.
 const laid=[...(battle.length?[{cells:battle.map(c=>({...c,tile:'battle'}))}]:[]),...boards.map(b=>({...b,exact:true}))].map(({cells,exact=false})=>{const s=new Map(cells.map(c=>[c.x+','+c.y,c.tile])),k=new Int8Array(w*h*4),near=(X,Y)=>{for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const t=s.get((X+a)+','+(Y+b));if(t)return t;}return null;},tiles=Array.from({length:w*h},(_,i)=>s.get(i%w+','+(i/w|0))??near(i%w,i/w|0));
  for(let y=0;y<h*2;y++)for(let x=0;x<w*2;x++){const X=x>>1,Y=y>>1,v=at(X,Y);k[y*w*2+x]=s.has(X+','+Y)||(v===ROCK||v===SHALLOW&&!exact)&&[[x&1?1:-1,0],[0,y&1?1:-1],[x&1?1:-1,y&1?1:-1]].some(([a,b])=>s.has((X+a)+','+(Y+b)))?1:0;}
  const r=region(k,w,h,v=>v===1,grain,exact?{convex:5,hollow:5,a1:1.5,a2:1,grow:6}:{convex:6,hollow:6,a1:2,a2:1.5});return r&&{mask:r.mask,tiles,exact,depth:null};}).filter(Boolean);
 return {w,h,W,H,at,under,over,spans,seed,grain,rel,rock,pit,water,deep,laid,brink,gates,battle,live,map,regions,within:t=>t.depth??=R.depth(t.mask,W,H,24,box(24)),
  near:lazy({rock:()=>R.depth(rock,W,H,40,box(40),0),mass:()=>R.spread(rock,W,H,32,box(0)),shore:()=>water&&R.depth(water.mask,W,H,26,box(26),0),wade:()=>water&&R.depth(water.mask,W,H,40,box(40)),sea:()=>deep&&R.depth(deep.mask,W,H,60,box(60)),
   shelf:()=>deep&&R.depth(deep.mask,W,H,26,box(26),0),brink:()=>pit&&R.depth(pit.mask,W,H,40,box(40)),edge:()=>pit&&R.depth(pit.mask,W,H,14,box(14),0)})};}
/* Weight of each region at any pixel: cells softened once, read between their centres. */
function mixture(m){const {w,h,regions:l}=m,n=l?.regions.length??1,id=i=>l?.regions[i].identity??'rochosa',own=(x,y)=>l?l.at[clamp(y,0,h-1)][clamp(x,0,w-1)]:0,S=(w+2)*(h+2),f=Array.from({length:n},()=>new Float32Array(S));
 for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)f[own(x+a,y+b)][(y+1)*(w+2)+x+1]+=(2-Math.abs(a))*(2-Math.abs(b))/16;
 return {n,id,GLOW,looks:Array.from({length:n},(_,i)=>LOOK[id(i)]),read(x,y,out){const X=clamp(x/Z+.5,0,w),Y=clamp(y/Z+.5,0,h),i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,o=j*(w+2)+i;for(let k=0;k<n;k++){const q=f[k];out[k]=(q[o]*(1-u)+q[o+1]*u)*(1-v)+(q[o+w+2]*(1-u)+q[o+w+3]*u)*v;}return out;}};}
/* Values of the regions every 8 pixels, read between them: colour of the rock, light of the air, colours of the floor. */
const PARTS=['wall','air','floor','dust'],N=PARTS.length*3;
function fields(m,mix){const s=8,W=Math.ceil(m.W/s)+2,H=Math.ceil(m.H/s)+2,d=new Float32Array(W*H*N),b=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){mix.read(x*s,y*s-NORTH*Z,b);const o=(y*W+x)*N;for(let k=0;k<mix.n;k++)if(b[k])PARTS.forEach((p,q)=>{for(let c=0;c<3;c++)d[o+q*3+c]+=b[k]*mix.looks[k][p][c];});}
 return {s,W,d};}
const between=(f,x,y,c)=>{const X=x/f.s,Y=y/f.s,i=X|0,j=Y|0,u=X-i,v=Y-j,o=(j*f.W+i)*N+c,d=f.d,r=f.W*N;return (d[o]*(1-u)+d[o+N]*u)*(1-v)+(d[o+r]*(1-u)+d[o+r+N]*u)*v;};
/* Mean colour of a cut-out, once. */
const means=new WeakMap(),mean=s=>{let m=means.get(s);if(!m){m=[0,0,0];for(let i=0;i<s.d.length;i+=4)for(let n=0;n<3;n++)m[n]+=s.d[i+n];m=m.map(v=>v/(s.d.length/4));means.set(s,m);}return m;};
/* Ground: a cloth of stones with loose earth between them, by identity; battle floor. The stones of two regions mix at the border; their colours turn slowly. */
function ground(c,m,mix,tint){const {o,W,v}=c,{grain,near}=m,art=c.art,b=[],g=art.grain,wv=R.wave,OWN=.5;
 for(let y=v.y0;y<v.y1;y++){const my=y-NORTH*Z;for(let x=v.x0;x<v.x1;x++){const i=y*W+x;if(m.rel.kind[i]||m.pit?.mask[i])continue;const big=wv(grain.wide,x,y),mid=wv(grain.mid,x+91,y+37),fine=wv(grain.fine,x+13,y+71);
  let k=0;if(mix.n>1){mix.read(x,my,b);let best=-9;for(let r=0;r<mix.n;r++){if(b[r]<.01)continue;const s=b[r]+(wv(grain.mid,x+r*57,y+r*101)-.5)*.40+(wv(grain.fine,x+r*83,y+r*29)-.5)*.34;if(s>best){best=s;k=r;}}}
  const q=mix.looks[k],slab=wv(grain.wide,x+150,y+60)+(mid-.5)*.30+(fine-.5)*.22>.66,f=slab?art.top:art[q.cloth],a=mean(f),s=(y%f.h*f.w+x%f.w)*4,l=(f.d[s]+f.d[s+1]+f.d[s+2])/(a[0]+a[1]+a[2]),d=near.rock[i]/3,grit=1+(g.d[(y%g.h*g.w+x%g.w)*4]-128)/128*1.7+(wv(grain.dust,x,y)-.5)*.14+(fine-.5)*.12;
  // Earth fills the gaps between stones first, then covers them, never all the way; it gathers beside the walls.
  const load=q.load+(big-.5)*1.25+(mid-.5)*.55+(fine-.5)*.18+.26*(1-ramp(d,2,22)),cover=.88*ramp(load-l*.56,-.16,.22),tone=.85+.28*wv(grain.wide,(x>>1)+77,(y>>1)+19);let battle=0,slipped=1,slab32=null,exact=false;
  const on=m.laid.find(t=>t.mask[i]);if(on){exact=on.exact;const td=m.within(on)[i]/3,wear=exact?ramp(td+(fine-.5)*9+(mid-.5)*8,0,2.5):ramp(td+(fine-.5)*11+(mid-.5)*9,1.5,4),dirt=exact?Math.max(ramp(big*.9+fine*.5+(mid-.5)*.5-.78,0,.4)*.34,(1-ramp(d+(fine-.5)*8,1,12))*.55):Math.max(ramp(big*.9+fine*.5+(mid-.5)*.5-.66,0,.4)*.62,(1-ramp(d+(fine-.5)*8,1,15))*.6),slip=exact?.5:R.hash((x>>4)+m.seed,y>>4,61);slipped=slip<.10?.86:slip>.93?1.07:1;slab32=art[on.tiles[clamp(my>>5,0,m.h-1)*m.w+(x>>5)]??on.tiles.find(Boolean)];battle=wear*(1-dirt);}
  for(let n=0;n<3;n++){const sf=between(tint,x,y,6+n),sd=between(tint,x,y,9+n),F0=q.floor[n]*OWN+sf*(1-OWN),D0=q.dust[n]*OWN+sd*(1-OWN);let p=F0*(1+(f.d[s+n]/a[n]-1)*(slab?.62:q.sharp))*(1-cover)+D0*grit*cover;p*=tone;if(battle)p+=(slab32.d[((y%Z)*Z+x%Z)*4+n]*slipped*(exact?(.86+.08*mid)*(F0/128)**.3:(.70+.1*mid)*(F0/128)**.45)-p)*battle;o[i*4+n]=p;}}}}
/* Water: which pixels are wet, and the damp ground around. What lies under it is already painted. */
function shore(c,m,tint){if(!m.water)return;const {o,W,v,wet}=c,{grain,near,rel}=m,wv=R.wave;if(m.deep)lip(c,m,m.deep.marks,tint,.6,1.5,true);
 for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x,z=i*4;if(rel.kind[i]||m.pit?.mask[i])continue;if(m.water.mask[i]){wet[i]=m.deep?.mask[i]?2:1;continue;}
  const d=near.shore[i]/3+(wv(grain.fine,x,y)-.5)*3;if(d>=18)continue;const t=d<6?.60+.03*d:.78+.018*(d-6);o[z]*=Math.min(1,t*.95);o[z+1]*=Math.min(1,t);o[z+2]*=Math.min(1,t*1.03);
  // Damp stones shine; a line of salt tells where the water has been.
  const l=(o[z]+o[z+1]+o[z+2])/3;if(d<12&&l>78){const k=(l-78)*.55*(1-d/12);o[z]+=k*.85;o[z+1]+=k;o[z+2]+=k*1.05;}if(d>10.4&&d<12.2&&wv(grain.mid,x+7,y)>.44){o[z]+=11;o[z+1]+=12;o[z+2]+=10;}}
}
/* The water at rest, over the finished rock: what it lets through, how deep it looks, what the walls throw on it. */
function still(c,m){if(!m.water)return;const {o,W,v,wet,shade:dim,art}=c,{grain,near,rel}=m,wv=R.wave,face=art.face,list=[],fell=new Uint8Array(W*m.H);
 for(let x=v.x0;x<v.x1;x++){let n=99;for(let y=Math.max(0,v.y0-64);y<v.y1;y++){const i=y*W+x;if(rel.kind[i]===FACE||!m.deep?.mask[i])n=0;else n++;fell[i]=Math.min(255,n);}}
 const src=o.slice();for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x,k=wet[i];if(!k)continue;list.push(i);const z=i*4,a=near.wade[i]/3;let r=src[z],g=src[z+1],b=src[z+2];
  if(k===1){const shelf=near.shelf?1-near.shelf[i]/78:0,far=soft(ramp(a,0,22)),t=.16+.18*far+.30*shelf*shelf,pool=wv(grain.wide,x+60,y+12)-.5;r=r*(.78-.16*far-.12*shelf)*(1-t)+(40+10*pool)*t;g=g*(.92-.07*far-.06*shelf)*(1-t)+(104+18*pool)*t;b=b*(.97-.03*far)*(1-t)+(118+18*pool)*t;}
  else {const s=near.sea[i]/3,n=fell[i],reach=30+16*(wv(grain.mid,x,y>>3)-.5),d=soft(ramp(s,0,44)),q=(y%face.h*face.w+x%face.w)*4,wall=(1-ramp(n,2,reach))*.9,edge=(1-ramp(s+(wv(grain.fine,x,y)-.5)*3,1,8))*.55;r=30-20*d;g=72-42*d;b=92-44*d;
   if(edge>wall){r+=(src[z]*.40-r)*edge;g+=(src[z+1]*.62-g)*edge;b+=(src[z+2]*.74-b)*edge;}else{r+=(face.d[q]*.55-r)*wall;g+=(face.d[q+1]*1.15-g)*wall;b+=(face.d[q+2]*1.75-b)*wall;}}
  // The wall right above, upside down and blurred by the water.
  for(let n=1;n<30;n++){const j=i-n*W;if(j<0||!wet[j]&&!rel.kind[j])break;if(!rel.kind[j])continue;if(rel.kind[j]===FACE){const e=(1-n/30)*(k===1?.34:.26),s=(j-Math.min(n+((wv(grain.fine,x,y*2)-.5)*4|0),rel.drop[j]-1)*W)*4;r+=(src[s]*.9-r)*e;g+=(src[s+1]*1.02-g)*e;b+=(src[s+2]*1.15-b)*e;}break;}
  const q=1-dim[i]/255;o[z]=r*q;o[z+1]=g*q;o[z+2]=b*q;}
 c.list=list;}
/* One picture of the water: waves and foam over the water at rest, already lit. */
function waves(out,c,m,f,light){const {W,art}=c,{grain,near}=m,wv=R.wave,rip=art['ripple'+f],swe=art['swell'+f];
 for(const i of c.list){const x=i%W,y=(i-x)/W,z=i*4,a=near.wade[i]/3,k=c.wet[i],px=(x+(wv(grain.mid,x,y)-.5)*16+64)|0,py=(y+(wv(grain.mid,x+128,y+64)-.5)*16+64)|0,s=(py%32*32+px%32)*4,q=i*3;let r=0,g=0,b=0;
  if(k===1){const shelf=near.shelf?1-near.shelf[i]/78:0,patch=ramp(wv(grain.wide,x+f*3,y+40)+.3*wv(grain.mid,x+31,y)-.40,0,.36),l=Math.max(0,(rip.d[s]-128)/127)*34*(.3+.7*patch)*(1-.5*shelf);r=l*.72;g=l;b=l;const e=a+(wv(grain.fine,x+f*5,y+f*3)-.5)*2.6;if(e<1.5){r+=92;g+=84;b+=78;}else if(e<3.6){r-=10;g-=6;b-=4;}else if(e<5&&wv(grain.fine,x+f*9,y+50)>.5){r+=16;g+=18;b+=18;}}
  else {const e=near.sea[i]/3,l=(swe.d[s]-128)/127*(15-7*ramp(e,0,40)),glint=wv(grain.fine,(x>>1)+f*9,y*4+f*21)*.55+wv(grain.mid,x+f*6,y+f*3)*.45>.715?17:0;r=l*.6+glint*.7;g=l+glint;b=l*1.1+glint;if(a<1.6){r+=74;g+=76;b+=74;}else if(a<3.4&&wv(grain.fine,x+f*5,y+9)>.48){r+=16;g+=22;b+=22;}}
  if(c.shade[i]){r*=.5;g*=.5;b*=.5;}out[z]=c.o[z]+r*light[q]/256;out[z+1]=c.o[z+1]+g*light[q+1]/256;out[z+2]=c.o[z+2]+b*light[q+2]/256;}}
/* The chasm: its near side goes down in the stone of the region and is lost in the dark. */
function chasm(c,m,tint){if(!m.pit)return;const {o,W,H,v,art}=c,{grain,near,rel}=m,f=art.face,wv=R.wave,y00=Math.max(0,v.y0-110);
 for(let x=v.x0;x<v.x1;x++){let top=-1,wall=0,k0=1;for(let y=y00;y<v.y1;y++){const i=y*W+x;if(!m.pit.mask[i]||rel.kind[i]===TOP){top=-1;wall=0;continue;}if(rel.kind[i]===FACE){top=y+1;wall=1;const l=rel.lean[i]/100;k0=(1.16+(l<0?-.3*l:-.55*l))*.66;continue;}if(top<0)top=y;if(y<v.y0)continue;
   const z=i*4,n=y-top,reach=62+34*(wv(grain.wide,x*2,top)-.5)*2+14*(wv(grain.mid,x,top)-.5),t=ramp(n,0,reach),s=(y%f.h*f.w+x%f.w)*4,ledge=wv(grain.mid,x+40,(y*1.6|0)+13)>.66?1.3:1,side=wall?k0:.42+.58*ramp(near.brink[i]/3,1,10),k=(1-t)**1.55*.98*(1+(ledge-1)*ramp(n,0,12))*side;
   let r=f.d[s]*k*between(tint,x,y,0),g=f.d[s+1]*k*between(tint,x,y,1),b=f.d[s+2]*k*between(tint,x,y,2);if(!wall&&n<2){r*=.45;g*=.45;b*=.45;}o[z]=Math.max(6,r);o[z+1]=Math.max(5,g);o[z+2]=Math.max(11,b+2);}}
 // The brink itself: the ground breaks off.
 for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x;if(m.pit.mask[i]||rel.kind[i])continue;const d=near.edge[i]/3;if(d>=12)continue;const z=i*4,k=d<1.6?.42:.66+.34*ramp(d+(wv(grain.fine,x,y)-.5)*5,1,10);o[z]*=k;o[z+1]*=k;o[z+2]*=k;}
 lip(c,m,m.pit.marks,tint,.62,.72);}
/* A deep edge that is also the shore has no step under the water. */
const near=(m,i)=>m.near.wade[i]<24;
/* Low stones along an edge: some of them, half sunk. */
function lip(c,m,marks,tint,some,dim,under=false){const sets=c.rim;for(const [x,y,nx,ny] of marks.slice().sort((a,b)=>a[1]-b[1])){const X=Math.round(x),Y=Math.round(y),p=R.hash(X,Y,21);if(p>some)continue;const i=(Y+NORTH*Z)*c.W+X;if(m.rel.kind[i]||under&&(near(m,i)||!m.water.mask[i]))continue;const l=sets[(Math.abs(nx)>Math.abs(ny)?nx>0?'w':'e':ny>0?'n':'s')],s=l[Math.floor(p/some*l.length)],k=dim+.2*R.hash(X,Y,4);const e=under?5:1.5;stamp(c,s,x+nx*e-s.w/2,y+ny*e+NORTH*Z-s.h/2,k*between(tint,clamp(X,0,c.W-1),clamp(Y+NORTH*Z,0,c.H-1),0),k*between(tint,clamp(X,0,c.W-1),clamp(Y+NORTH*Z,0,c.H-1),1),k*between(tint,clamp(X,0,c.W-1),clamp(Y+NORTH*Z,0,c.H-1),2));}}
/* The rock: top, face and the stones of the rim. */
function rock(c,m,mix,tint){const {o,W,H,v,art}=c,{grain,rel,near}=m,{kind,drop,rise,lean}=rel,top=new Uint8Array(W*H);for(let i=0;i<top.length;i++)top[i]=kind[i]===TOP?1:0;const pad=n=>({x0:Math.max(0,v.x0-n),y0:Math.max(0,v.y0-n),x1:Math.min(W,v.x1+n),y1:Math.min(H,v.y1+n)}),inner=R.depth(top,W,H,96,pad(96)),broad=R.spread(top,W,H,32,v),t=art.top,f=art.face,wv=R.wave,b=[],wetId=[],cryId=[];for(let k=0;k<mix.n;k++){wetId[k]=mix.id(k)==='inundada';cryId[k]=mix.id(k)==='cristalina'?m.regions.regions[k].color:null;}
 for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x,k=kind[i];if(!k)continue;c.wet[i]=0;const q=i*4,big=wv(grain.wide,x>>1,y>>1),R1=between(tint,x,y,0),G1=between(tint,x,y,1),B1=between(tint,x,y,2);
  if(k===TOP){const d=inner[i]/3,s=(y%t.h*t.w+x%t.w)*4,mass=soft(ramp(broad[i],125,165)),n=(d<1.4?.25:(.56-.36*soft(ramp(d,10,84)))*(.55+.45*ramp(d,7,13))*mass+.8*(1-mass))*(.82+.36*big);o[q]=(t.d[s]*.72+25)*n*R1;o[q+1]=(t.d[s+1]*.72+22)*n*G1;o[q+2]=(t.d[s+2]*.72+19)*n*B1;}
  else {const s=(y%f.h*f.w+x%f.w)*4,u=drop[i],e=u/rise[i],l=lean[i]/100,foot=rise[i]-u;let n=(1.16+(l<0?-.3*l:-.55*l))*(u<4?.62+.08*u:1)*(1-.34*soft(ramp(e,.55,1)))*(.84+.32*big)*(.93+.14*wv(grain.mid,x,y>>1));
   let r=f.d[s]*n*R1,g=f.d[s+1]*n*G1,bb=f.d[s+2]*n*B1;const below=Math.min(H-1,y+foot+2)*W+x,sea=m.water?.mask[below]&&!kind[below];
   if(sea){const d=foot+(wv(grain.fine,x,y)-.5)*3;if(d<16){const a=1-ramp(d,3,16);r*=1-.46*a;g*=1-.30*a;bb*=1-.20*a;if(d>10.2&&d<12){r+=9;g+=12;bb+=11;}}}
   if(mix.n){mix.read(x,y-NORTH*Z,b);for(let j=0;j<mix.n;j++){if(b[j]<.45)continue;if(cryId[j]){// Mineral in the joints between the stones, in bands.
      const a=Math.abs(wv(grain.mid,x+50,(y*.8|0)+9)-.5),joint=(f.d[s]+f.d[s+1]+f.d[s+2])/145;if(a<.10&&wv(grain.wide,x+20,y+90)>.47&&joint<.85){const p=GLOW[cryId[j].main],h=(1-a/.10)*(1-joint*.8);r+=150*p[0]*h;g+=150*p[1]*h;bb+=150*p[2]*h;}}else if(wetId[j]){const a=wv(grain.fine,x*2,(y>>4)*3)*.6+wv(grain.mid,x*2,0)*.4;if(a>.60){r*=.74;g*=.82;bb*=.86;}}}}
   o[q]=r;o[q+1]=g;o[q+2]=bb;}}
 for(const [x,y,nx,ny] of rel.marks.slice().sort((a,b)=>a[1]-b[1])){const X=Math.round(x),Y=Math.round(y);if(X<v.x0-20||X>v.x1+20||Y+NORTH*Z<v.y0-20||Y+NORTH*Z>v.y1+20)continue;const p=R.hash(X,Y,5),l=c.rim[(Math.abs(nx)>Math.abs(ny)?nx>0?'e':'w':ny>0?'s':'n')+(R.hash(X,Y,9)<.34?'g':'')],s=l[Math.floor(p*l.length)],r=(Math.abs(nx)*s.w+Math.abs(ny)*s.h)/2-1.5,fx=clamp(X,0,W-1),fy=clamp(Y+NORTH*Z,0,H-1);stamp(c,s,x-nx*r-s.w/2,y-ny*r+NORTH*Z-s.h/2,1.14*between(tint,fx,fy,0),1.11*between(tint,fx,fy,1),1.08*between(tint,fx,fy,2));}}
/* Light, once for the whole map: air of the region, shade of the walls, and the sources. 256 is the plain colour. */
function lighting(c,m,air,lights){const {W,H,v}=c,{rel,near,grain}=m,kind=rel.kind,L=new Uint16Array(W*H*3),s=4,gw=Math.ceil(W/s)+2,gh=Math.ceil(H/s)+2,g=new Float32Array(gw*gh*3);
 for(const l of lights){const r=l.r/s,cx=l.x/s,cy=l.y/s;for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(gh,cy+r);y++)for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(gw,cx+r);x++){const d=Math.hypot(x-cx,(y-cy)*1.12)/r;if(d>=1)continue;const k=l.power*(1-d)**1.7,o=(y*gw+x)*3;g[o]+=l.color[0]*k;g[o+1]+=l.color[1]*k;g[o+2]+=l.color[2]*k;}}
 for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x,k=kind[i];let a=1;const rim=Math.min(x,y,W-1-x,H-1-y);
  if(k&&rim<30)a*=.10+.90*soft(rim/30);
  // The shade at the foot of a wall falls on the ground; over a chasm the rock goes on down.
  if(!k){const d=m.pit?.mask[i]?99:near.rock[i]/3;if(d<40){a-=.30*(1-ramp(d,0,7))+.10*(1-ramp(d,3,24));
    // The rock to the left and above throws a shade that is longer the higher it is.
    let n=0;for(const [q,e] of [[4,3],[8,6],[12,9],[17,12]]){const X=x-q,Y=y-e;if(X>=0&&Y>=0&&kind[Y*W+X])n++;}a-=.055*n;}a-=.20*ramp(near.mass[i],30,170);}
  else if(k===FACE)a-=.06*ramp(near.mass[i],150,250);
  const X=x/s,Y=y/s,p=X|0,q=Y|0,u=X-p,w=Y-q,o=(q*gw+p)*3,dither=((x&1)*2+(y&1)*3)%4*2-3;for(let n=0;n<3;n++){const e=(g[o+n]*(1-u)+g[o+3+n]*u)*(1-w)+(g[o+gw*3+n]*(1-u)+g[o+gw*3+3+n]*u)*w;L[i*3+n]=clamp((between(air,x,y,3+n)*a+e*(k===TOP?.45:1))*256+dither,0,620);}}
 return L;}
/* A whole map, or the part of it inside `view` (pixels of the picture). Gives the pictures of the water, of which only `view` counts, the lights, and the plan
 * of what stands and lies on the map. That plan comes from the map as it was made, so nothing moves when a puzzle raises a wall: give it back in `plan`. */
function paint(map,regions,art,{live=map.terrain,keep=new Set(),gates=[],battle=[],boards=[],brink=null,density=1,pieces=true,stage=null,view=null,plan=null,frames=3}={}){const W=live[0].length*Z,H=(live.length+NORTH)*Z,clip=(q,up=0)=>({x0:Math.max(0,q.x0),y0:Math.max(0,q.y0-up),x1:Math.min(W,q.x1),y1:Math.min(H,q.y1)}),
  // The water shows the face above it, so that is painted too.
  v=clip(view??{x0:0,y0:0,x1:W,y1:H},view&&live.some(r=>r.some(q=>q===SHALLOW||q===DEEP||q===CROSSING))?100:0),size=n=>art[n],m={...measure(map,regions,live,{gates,battle,boards,brink},v),size},mix=mixture(m),tint=fields(m,mix),rim={};
 for(const n of Object.keys(art)){const q=/^rim_([nsew])(g?)\d+$/.exec(n);if(q)(rim[q[1]+q[2]]??=[]).push(art[n]);}
 plan??=props.plan(live===map.terrain&&!view?m:{...measure(map,regions,map.terrain,{gates,battle,boards,brink}),size},mix,{keep,density,pieces});
 if(stage&&!plan.staged){plan.staged=true;plan.stand.push(...stage.stand);plan.rails.push(...stage.rails);plan.extra=stage.lights;} // what a fixed room brings of its own
 const c={o:new Uint8ClampedArray(W*H*4),W,H,v,art,rim,wet:new Uint8Array(W*H),shade:new Uint8Array(W*H)},tools={stamp:(...a)=>stamp(c,...a),shade:(...a)=>shade(c,...a),art,tint:(x,y,k)=>between(tint,clamp(x,0,W-1),clamp(y,0,H-1),k),c};
 ground(c,m,mix,tint);props.flat(tools,m,plan);shore(c,m,tint);chasm(c,m,tint);props.bridges(tools,m);rock(c,m,mix,tint);const lights=[...props.standing(tools,m,plan),...(plan.extra??[])];still(c,m);
 const light=lighting(c,m,tint,lights),{o}=c;for(let y=v.y0;y<v.y1;y++)for(let x=v.x0;x<v.x1;x++){const i=y*W+x,z=i*4,l=i*3;o[z]=o[z]*light[l]/256;o[z+1]=o[z+1]*light[l+1]/256;o[z+2]=o[z+2]*light[l+2]/256;o[z+3]=255;}
 const out=[];for(let f=0;f<(m.water?frames:1);f++){const p=o.slice();if(c.list)waves(p,c,m,f,light);out.push(p);}
 return {W,H,north:NORTH,view:clip(view??{x0:0,y0:0,x1:W,y1:H}),frames:out,lights,plan};}
/* The part of the picture that can change when these cells do: [x, y] of the map. */
function touched(cells,W,H){const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]);return {x0:Math.max(0,Math.min(...xs)*Z-112),y0:Math.max(0,(Math.min(...ys)+NORTH)*Z-168),x1:Math.min(W,(Math.max(...xs)+1)*Z+112),y1:Math.min(H,(Math.max(...ys)+1+NORTH)*Z+224)};}
return Object.freeze({LOOK,GLOW,paint,touched,clamp,ramp,soft,NORTH,Z});});
