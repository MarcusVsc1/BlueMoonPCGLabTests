/* BM_DECORATION_V2 — from a consolidated map to whole architectural compositions, refined into pieces. Pure: reads the
 * published matrix and descriptor, never the live scene, so neither visiting order nor combat changes it.
 *  compose(): regions -> composition of each hall -> free-standing slots -> pieces. The only stage that may add solid bases.
 *  plan():    compose() (or the one certified with the phase) + flat surfaces + wall ornaments + scenery stairs. Cosmetic only. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureDecorationSolver'):root.BMAdventureDecorationSolver,common?require('./AdventureDecorationCatalog'):root.BMAdventureDecorationCatalog,common?require('./AdventureArchitecture'):root.BMAdventureArchitecture,common?require('./AdventureEnemyCatalog'):root.BMAdventureEnemyCatalog);if(common)module.exports=api;else root.BMAdventureDecorationPlan=api;})(globalThis,function(S,C,A,E){'use strict';
const CARD=[[0,-1],[1,0],[0,1],[-1,0]],AROUND=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>[x,y])).filter(([x,y])=>x||y);
const FLOOR=0,WALL=6,Z=32,PORTAL_RADIUS=2,MIN_REGION=14;
// Minimum spaces, measured on generated halls (most are 5 to 9 cells across): hall side, free nave, free cells between bases;
// court: rows a throne needs, its own and those ahead.
const space=Object.freeze({hall:4,area:28,nave:3,gap:2,portal:5,maxMove:7,court:5});
// Visual body of an actor standing on a cell centre: 30x30 art, feet 8px below the centre at most.
const FEET=8;

/* Cells no volume may touch: 2 = functional area, 1 = around portals and arrivals, where only flat carpets may lead. */
function protection(source){
 const {matrix}=source,h=matrix.length,w=matrix[0].length,out=new Uint8Array(w*h);let level=2;
 const mark=(x,y,r=0)=>{for(let b=y-r;b<=y+r;b++)for(let a=x-r;a<=x+r;a++)if(a>=0&&b>=0&&a<w&&b<h)out[b*w+a]=Math.max(out[b*w+a],level);};
 const rect=(r,m)=>{for(let y=r.y-m;y<r.y+r.h+m;y++)for(let x=r.x-m;x<r.x+r.w+m;x++)mark(x,y);};
 const point=(p,r)=>{if(Number.isFinite(p?.x)&&Number.isFinite(p?.y))mark(p.x,p.y,r);};
 const pixel=(p,r)=>{if(p)mark(Math.floor(p.x/Z),Math.floor(p.y/Z),r);};
 const d=source.descriptor;
 // Anything that is not plain floor or plain wall (lava, abyss, ice, gates) keeps a margin of one cell.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(matrix[y][x]!==FLOOR&&matrix[y][x]!==WALL)mark(x,y,1);
 level=1;for(const p of d.portals||[])point(p,PORTAL_RADIUS);point(d.exit,PORTAL_RADIUS);pixel(d.start,PORTAL_RADIUS);pixel(source.placement?.arrival,PORTAL_RADIUS);level=2;
 for(const p of d.portals||[])point(p,0);
 for(const [k,g] of Object.entries(d))if(/Geometry$/.test(k)&&g?.rect&&g.status!=='refused'){rect(g.rect,2);if(g.reservation?.rect)rect(g.reservation.rect,1);
  for(const door of [g.door,g.candidate?.door,...(g.doors||[]),...(g.candidate?.doors||[])])if(door)for(const p of [door,door.inside,door.outside,door.approach])point(p,1);
  for(const p of g.excludedCells||[])point(p,0);for(const p of g.edits||[])point(p,1);}
 for(const p of source.placement?.rewards||[])point(p,1);
 const i=source.mapId;
 if(source.arena?.mapId===i){rect(source.arena.rect,2);point(source.arena.door,2);for(const p of source.arena.changes||[])point(p,1);}
 const lava=source.environment?.plan;for(const t of lava?.terrains||[])if(t.mapId===i)for(const p of t.cells)point(p,1);
 for(const m of [...(lava?.mechanisms||[]),lava?.boots])if(m?.mapId===i)for(const p of [m,m.cell,m.position])point(p,1);
 const lever=source.lever?.local?.plan;if(lever?.mapId===i){point(lever.lever,1);for(const g of lever.groups||[])for(const p of g.cells||[])point(p,1);}
 for(const door of source.keyDoor?.doors??[source.keyDoor?.door])if(door){if(door.keyMap===i)point(door.keyCell,1);if(door.mountMap===i)point(door.doorCell,PORTAL_RADIUS);}
 return out;
}

/* Watershed of the floor into regions, their wall fronts and the largest rectangular hall inside each. */
function analyse(matrix,blocked){
 const h=matrix.length,w=matrix[0].length,N=w*h,id=(x,y)=>y*w+x,floor=(x,y)=>matrix[y]?.[x]===FLOOR,all=[...Array(N).keys()];
 const clearance=new Int16Array(N).fill(-1),wide=[];for(const c of all)if(!floor(c%w,c/w|0)){clearance[c]=0;wide.push(c);}
 for(let i=0;i<wide.length;i++){const x=wide[i]%w,y=wide[i]/w|0;for(const [a,b] of AROUND){const p=x+a,q=y+b;if(p<0||q<0||p>=w||q>=h||clearance[id(p,q)]>=0)continue;clearance[id(p,q)]=clearance[wide[i]]+1;wide.push(id(p,q));}}
 // Flood from the widest places down; basins separated by a narrower neck stay apart.
 const label=new Int16Array(N).fill(-1),parent=[],peak=[],find=a=>{while(parent[a]!==a)a=parent[a];return a;};
 const cells=all.filter(c=>floor(c%w,c/w|0)).sort((a,b)=>clearance[b]-clearance[a]||a-b);
 for(const c of cells){const x=c%w,y=c/w|0,around=[...new Set(CARD.map(([a,b])=>floor(x+a,y+b)?label[id(x+a,y+b)]:-1).filter(l=>l>=0).map(find))].sort((a,b)=>peak[b]-peak[a]||a-b);
  if(!around.length){label[c]=parent.length;parent.push(parent.length);peak.push(clearance[c]);continue;}
  label[c]=around[0];for(const o of around.slice(1))if(peak[o]-clearance[c]<1)parent[o]=around[0];}
 for(const c of cells)label[c]=find(label[c]);
 for(;;){const size=new Map();for(const c of cells)size.set(label[c],(size.get(label[c])||0)+1);const small=[...size].filter(([,n])=>n<MIN_REGION).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);let merged=false;
  for(const [l] of small){const touch=new Map();for(const c of cells)if(label[c]===l)for(const [a,b] of CARD){const x=c%w+a,y=(c/w|0)+b;if(floor(x,y)&&label[id(x,y)]!==l)touch.set(label[id(x,y)],(touch.get(label[id(x,y)])||0)+1);}
   const to=[...touch].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];if(!to)continue;for(const c of cells)if(label[c]===l)label[c]=to[0];merged=true;break;}
  if(!merged)break;}
 const ids=[...new Set(cells.map(c=>label[c]))].sort((a,b)=>a-b),region=new Int16Array(N).fill(-1);for(const c of cells)region[c]=ids.indexOf(label[c]);
 const regions=ids.map((_,i)=>({id:i,cells:[],fronts:[],clearance:0,blocked:0,neighbours:new Set(),hall:null}));
 for(const c of cells){const r=regions[region[c]];r.cells.push(c);r.clearance=Math.max(r.clearance,clearance[c]);r.blocked+=blocked[c]>1;for(const [a,b] of CARD){const x=c%w+a,y=(c/w|0)+b;if(floor(x,y)&&region[id(x,y)]!==region[c])r.neighbours.add(region[id(x,y)]);}}
 // Halls: any floor shape contains the largest rectangle; protected cells only remove slots later.
 for(const r of regions){const up=new Int16Array(w);for(let y=0;y<h;y++){for(let x=0;x<w;x++)up[x]=region[id(x,y)]===r.id?up[x]+1:0;
   for(let x=0;x<w;x++)for(let k=x,low=h;k<w&&up[k];k++){low=Math.min(low,up[k]);const W=k-x+1,area=W*low;if(W>=space.hall&&low>=space.hall&&area>=space.area&&area>(r.hall?.area??0))r.hall={x,y:y-low+1,w:W,h:low,area};}}}
 // Faces come from the 15I.2B classification; each front belongs to the region it looks at, split where that changes.
 const fronts=A.classify(matrix).fronts;
 for(const f of fronts){if(f.half<3)continue;let run=null;
  for(let x=f.x0;x<=f.x1;x++){const r=region[id(x,f.y+1)];if(r<0){run=null;continue;}if(!run||run.region!==r)regions[r].fronts.push(run={region:r,y:f.y,x0:x,x1:x,half:f.half});run.x1=x;}}
 return {w,h,N,id,floor,clearance,region,regions,fronts};
}

/* Circulation: k-wide windows of free floor. Every cell stays reachable, and the traffic that crossed a hall through a
 * passage two or three cells wide still crosses it with the same width. */
function circulation(a,portals){
 const {w,h,floor}=a,at=p=>portals.some(q=>q.x>=p%w&&q.x<p%w+3&&q.y>=(p/w|0)&&q.y<(p/w|0)+3);
 const windows=(k,bases)=>{const ok=new Uint8Array(w*h);for(let y=0;y+k<=h;y++)for(let x=0;x+k<=w;x++){let v=1;for(let j=0;j<k&&v;j++)for(let i=0;i<k&&v;i++)if(!floor(x+i,y+j)||bases.has((y+j)*w+x+i))v=0;ok[y*w+x]=v;}
  const label=new Int16Array(w*h).fill(-1);let n=0;for(let c=0;c<w*h;c++){if(!ok[c]||label[c]>=0)continue;const q=[c];label[c]=n;for(let i=0;i<q.length;i++)for(const [p,r] of CARD){const x=q[i]%w+p,y=(q[i]/w|0)+r,o=y*w+x;if(x>=0&&y>=0&&x<w&&y<h&&ok[o]&&label[o]<0){label[o]=n;q.push(o);}}n++;}
  return label;};
 const none=new Set(),before=[1,2,3].map(k=>windows(k,none));
 return (bases,halls)=>{for(const k of [1,2,3]){const old=before[k-1],now=windows(k,bases),joined=new Map();
   for(let c=0;c<w*h;c++){if(old[c]<0||k===1&&bases.has(c))continue;const x=c%w,y=c/w|0,outside=halls.every(o=>x+k<=o.x||y+k<=o.y||x>=o.x+o.w||y>=o.y+o.h);
    if(k>1&&!outside&&!(k===3&&at(c)))continue;if(now[c]<0)return false;if((joined.get(old[c])??now[c])!==now[c])return false;joined.set(old[c],now[c]);}}
  return true;};
}

// Cells whose occupant would be covered, wholly or in part, by art of the given height standing on (x,y).
const height=e=>e.layers.reduce((n,l)=>Math.max(n,l.rect[3]*(l.scale??1)+(l.cap?.h||0)-(l.dy||0)),0)*Z/48;
function shadow(x,y,h){const out=[];for(let k=1;h>k*Z+Z/2-FEET;k++)out.push({x,y:y-k});return out;}

const spread=(length,min,max)=>{const out=[];for(let s=min;s<=max;s++)for(let n=2;(n-1)*s<length;n++){const rest=length-1-(n-1)*s;if(rest%2===0&&rest/2<=2)out.push({n,s,e:rest/2,at:Array.from({length:n},(_,i)=>rest/2+i*s)});}
 return out.sort((a,b)=>b.n-a.n||Math.abs(a.e-1)-Math.abs(b.e-1)||a.s-b.s);};

/* Layouts of a hall: symmetric slots around an axis plus the flat surface that belongs to them, best first. Pure geometry. */
function layouts(a,r,blocked,portals){
 const out={ceremonial:[],quad:[],gallery:[],entrance:[]},H=r.hall;if(!H)return out;
 const inside=(x,y)=>x>=H.x&&y>=H.y&&x<H.x+H.w&&y<H.y+H.h;
 // A slot keeps clear of everything protected, also with the tallest piece on it.
 const usable=p=>inside(p.x,p.y)&&!blocked[a.id(p.x,p.y)]&&shadow(p.x,p.y,90).every(q=>!a.floor(q.x,q.y)||!blocked[a.id(q.x,q.y)]);
 // u runs along the axis, v across it.
 const make=(axis,u,v,extra)=>({x:H.x+(axis==='v'?v:u),y:H.y+(axis==='v'?u:v),...extra});
 const strip=(axis,centre,width)=>{const cells=[];for(let v=centre;v<centre+width;v++){const p=make(axis,0,v),q=axis==='v'?[0,1]:[1,0];let from=0,to=(axis==='v'?H.h:H.w)-1;
   const free=n=>{const x=p.x+q[0]*n,y=p.y+q[1]*n;return a.floor(x,y)&&blocked[a.id(x,y)]<2;};
   while(free(from-1))from--;while(free(to+1))to++;cells.push({from,to,p,q});}
  const from=Math.max(...cells.map(c=>c.from)),to=Math.min(...cells.map(c=>c.to)),list=[];for(let n=from;n<=to;n++)if(cells.every(({p,q})=>{const x=p.x+q[0]*n,y=p.y+q[1]*n;return a.floor(x,y)&&blocked[a.id(x,y)]<2;}))for(const {p,q} of cells)list.push(a.id(p.x+q[0]*n,p.y+q[1]*n));
  return list;};
 const wide=n=>n>=7?3:n%2?1:2;
 for(const axis of ['v','h']){const U=axis==='v'?H.h:H.w,V=axis==='v'?H.w:H.h,head=axis==='v'?1.3:1;
  const side=[1,0,2].filter(o=>V-2-2*o>=space.nave).sort((p,q)=>(V>=9?[2,1,0]:[1,0,2]).indexOf(p)-(V>=9?[2,1,0]:[1,0,2]).indexOf(q));
  for(const o of side)for(const row of spread(U,space.gap+1,5)){const pairs=row.at.map((u,i)=>[make(axis,u,o,{row:0,i}),make(axis,u,V-1-o,{row:1,i})]).filter(p=>p.every(usable));if(pairs.length<2)continue;
   const nave=V-2-2*o,width=wide(nave),centre=(V-width)/2;
   const runner=strip(axis,centre,width),leads=runner.length>U*width?1.2:0; // a nave should lead somewhere
   const build=(list,floor)=>({axis,hall:H,slots:list.flat(),runner,nave,floor,score:head*(list.length+(o?.6:0)+Math.min(nave,5)*.2+(floor==='runner'?leads:0))});
   // A colonnade: at least two pairs, the farthest from the entrance being its head.
   if(U>=6&&pairs.length>=2)out.ceremonial.push(build(pairs.map((p,i)=>p.map(q=>({...q,role:pairs.length>2&&i===0?'accent':'row'}))),'runner'));
   if(row.n===2&&pairs.length===2&&row.s>=space.gap+1)out.quad.push({...build(pairs.map(p=>p.map(q=>({...q,role:'row'}))),'quad'),score:head*(1+(o?.6:0)+row.s*.3)});
   if(pairs.length>=3&&o===0)out.gallery.push(build(pairs.map((p,i)=>p.map(q=>({...q,role:i%2?'accent':'row'}))),'runner'));}
  // One line of pieces along a side wall: the gallery of halls that cannot take two.
  if(U>=7)for(const o of axis==='h'?[0]:[0,V-1])for(const row of spread(U,space.gap+1,4)){const list=row.at.map((u,i)=>make(axis,u,o,{row:0,i,role:i%2?'accent':'row'})).filter(usable);
   if(list.length<3||list.length<row.n-1)continue;const free=V-1,width=free>=6?2:1,from=(o===0?1:0)+Math.floor((free-width)/2);out.gallery.push({axis,hall:H,slots:list,runner:strip(axis,from,width),nave:free,floor:'runner',single:true,score:list.length*.6});}}
 // A pair beside each passage that leaves the hall, and beside each portal it contains.
 const doors=[];for(const p of portals)if(a.region[a.id(p.x,p.y)]===r.id)for(const axis of ['v','h'])doors.push({axis,pair:axis==='v'?[{x:p.x-3,y:p.y},{x:p.x+3,y:p.y}]:[{x:p.x,y:p.y-3},{x:p.x,y:p.y+3}],mouth:[p],portal:true});
 for(const [axis,line,out1] of [['v',H.y,-1],['v',H.y+H.h-1,1],['h',H.x,-1],['h',H.x+H.w-1,1]]){const n=axis==='v'?H.w:H.h,o=axis==='v'?H.x:H.y,open=k=>axis==='v'?a.floor(o+k,line+out1):a.floor(line+out1,o+k);
  for(let k=0;k<n;k++){if(!open(k))continue;let e=k;while(e+1<n&&open(e+1))e++;if(e-k>=1&&k>0&&e<n-1){const cell=v=>axis==='v'?{x:o+v,y:line}:{x:line,y:o+v};doors.push({axis,pair:[cell(k-1),cell(e+1)],mouth:Array.from({length:e-k+1},(_,i)=>cell(k+i)),depth:-out1});}k=e;}}
 for(const d of doors){if(!d.pair.every(usable))continue;const slots=d.pair.map((p,row)=>({...p,row,i:0,role:'accent'}));const list=[];
  if(!d.portal)for(const m of d.mouth)for(let n=0;n<3;n++){const x=m.x+(d.axis==='v'?0:d.depth*n),y=m.y+(d.axis==='v'?d.depth*n:0);if(a.floor(x,y)&&blocked[a.id(x,y)]<2)list.push(a.id(x,y));}
  out.entrance.push({axis:d.axis,hall:H,slots,runner:list,floor:'threshold',nave:d.mouth.length,score:(d.portal?1.4:1)+(d.axis==='v'?.4:0)});}
 for(const list of Object.values(out))list.sort((p,q)=>q.score-p.score);
 return out;
}
/* Furnished places, planned from the wall they lean on and not from the hall: a throne on the axis of a wall face, bookcases
 * side by side below one. Best first, each with its simpler versions. */
function furnished(a,r,blocked){
 const out={throne:[],library:[]},open=(x,y)=>a.floor(x,y)&&a.region[a.id(x,y)]===r.id,usable=(x,y)=>open(x,y)&&!blocked[a.id(x,y)],row=(y,x0,x1,f)=>{for(let x=x0;x<=x1;x++)if(!f(x,y))return false;return true;};
 for(const f of r.fronts){const top=f.y+1;
  // Throne: two cells wide, in the middle of its wall or of the hall below it, with a deep free nave ahead.
  const axes=new Set([(f.x0+f.x1-1)/2,...(r.hall?[r.hall.x+r.hall.w/2-1]:[])].filter(c=>Number.isInteger(c)&&c-1>=f.x0&&c+2<=f.x1));
  for(const c of axes)for(let k=5;k>=2;k--){let depth=0;while(depth<12&&row(top+depth,c-k,c+1+k,(x,y)=>open(x,y)&&blocked[a.id(x,y)]<2))depth++;if(depth<space.court)continue;
   const y=top+(depth>space.court?1:0),free=(x,v)=>usable(x,v)&&(!a.floor(x,v-1)||!blocked[a.id(x,v-1)])&&(!a.floor(x,v-2)||!blocked[a.id(x,v-2)]);if(!free(c,y)||!free(c+1,y))break;
   const hall={x:c-k,y:top,w:2*k+2,h:depth,area:(2*k+2)*depth},runner=[];for(let v=y;open(c,v)&&open(c+1,v)&&blocked[a.id(c,v)]<2&&blocked[a.id(c+1,v)]<2;v++)runner.push(a.id(c,v),a.id(c+1,v));
   const side=k>2?3:2,pair=(v,i,role,group)=>{const l={x:c-side,y:v,row:0,i,role,group},q={...l,x:c+1+side,row:1};return free(l.x,v)&&free(q.x,v)?[l,q]:null;}; // the lights belong to the throne: one free cell between them is enough
   const seat={x:c,y,w:2,row:2,i:0,role:'seat',group:0},lights=pair(y,0,'light',0),columns=[1,2].map(i=>y+i*(space.gap+1)<top+depth?pair(y+i*(space.gap+1),i,'row'):null).filter(Boolean);
   const build=(slots,reduced)=>({axis:'v',hall,slots:[seat,...slots],runner,nave:side*2,floor:'runner',reduced,score:hall.area+(f.x0+f.x1===2*c+1?8:0)+slots.length*6});
   const lists=[lights&&columns.length?[...lights,...columns.flat()]:null,lights&&columns.length>1?[...lights,...columns[0]]:null,columns.length?columns.flat():null,lights,[]].filter(Boolean).map((s,i,all)=>build(s,s.length<4));
   out.throne.push({...lists[0],simpler:lists.slice(1)});break;}
  // Bookcases: every stretch of this wall with room to walk in front of it.
  for(let x0=f.x0;x0<=f.x1;x0++){const fit=x=>x<=f.x1&&usable(x,top)&&[1,2,3].every(n=>open(x,top+n));if(!fit(x0))continue;let x1=x0;while(fit(x1+1))x1++;const n=x1-x0+1;if(n<3){x0=x1;continue;} // a lone bookcase is not a library
   const group=(x,w,g)=>Array.from({length:w},(_,i)=>({x:x+i,y:top,row:10+g,i,role:'shelf',group:g}));
   const make=(spans,light)=>{const l=spans[0][0],e=spans.at(-1),end=e[0]+e[1]-1,slots=spans.flatMap(([x,w],g)=>group(x,w,g)),count=slots.length;if(light)slots.push({x:light,y:top,row:20,i:0,role:'light'});
    // A rug to read on, one step away from the books, only where it fits whole.
    const wide=end-l+1,size=wide>5?wide%2?5:4:wide,left=l+Math.floor((end-l+1-size)/2),rug=[2,3].flatMap(v=>Array.from({length:size},(_,i)=>[left+i,top+v]));
    return {axis:'h',hall:{x:l,y:top,w:end-l+1,h:4,area:(end-l+1)*4},slots,runner:[],rug:rug.every(([x,y])=>open(x,y)&&blocked[a.id(x,y)]<2)?rug.map(([x,y])=>a.id(x,y)):[],nave:3,floor:'rug',single:true,reduced:count<4,score:count+(light?.5:0)+(spans.length>1?1:0)};};
   // Against a corner when there is one, else in the middle of the stretch.
   const place=w=>!a.floor(x0-1,top)?x0:!a.floor(x1+1,top)?x1-w+1:x0+((n-w)>>1),list=[];
   if(n>=9){const w=Math.min(4,(n-3)>>1),s=x0+((n-2*w-3)>>1);list.push(make([[s,w],[s+w+3,w]]));}
   for(const w of [6,5,4,3])if(w<=n){const x=place(w),light=x+w+space.gap<=x1?x+w+space.gap:x-space.gap-1>=x0?x-space.gap-1:0;if(light&&w>3)list.push(make([[x,w]],light));list.push(make([[x,w]]));}
   if(list.length)out.library.push({...list[0],simpler:list.slice(1)});x0=x1;}}
 for(const list of Object.values(out))list.sort((p,q)=>q.score-p.score);
 return out;
}
// Smaller versions of a layout, still symmetric: without its middle pairs, then only its first pair.
function reductions(l){if(l.simpler)return l.simpler;const ids=[...new Set(l.slots.map(s=>s.i))].sort((p,q)=>p-q);if(ids.length<3||l.single)return [];return [[ids[0],ids.at(-1)],ids.slice(0,2)].map(keep=>({...l,slots:l.slots.filter(s=>keep.includes(s.i)).map(s=>({...s,role:'row'})),reduced:true}));}

const compiled=new Map();
function prepare(theme){
 if(!compiled.has(theme)){const list=e=>[{id:'empty',mirror:'empty'},...e.map(v=>({id:v.id,parents:v.parents,mirror:v.mirror||v.id,sockets:v.sockets,part:v.part,initiative:v.initiative}))],by=e=>new Map(e.map(v=>[v.id,v])),{compositions,volumes,walls,flights}=theme;
  const line={next:'prev',prev:'next',m:'m'};
  compiled.set(theme,{
   regions:S.compile({taxonomy:compositions.taxonomy,tiles:Object.keys(compositions.kinds).map(id=>({id})),directions:{near:'near'},rules:compositions.rules,empty:'sober'}),
   volumes:S.compile({taxonomy:volumes.taxonomy,tiles:list(volumes.elements),directions:line,rules:volumes.rules,mirrorDirection:'m'}),
   walls:S.compile({taxonomy:walls.taxonomy,tiles:list(walls.elements),directions:line,rules:walls.rules,mirrorDirection:'m'}),
   flights:S.compile({taxonomy:flights.taxonomy,tiles:flights.tiles.map(id=>({id})),directions:line,empty:'level'}),
   volume:by(volumes.elements),wall:by(walls.elements)});}
 return compiled.get(theme);
}
const choose=(weights,rng)=>{const list=Object.entries(weights),total=list.reduce((n,[,v])=>n+v,0);let v=rng()*total;for(const [k,n] of list)if((v-=n)<0)return k;return list.at(-1)[0];};

/* Pieces of a layout: a small HSWFC over its slots. Pairs across the axis mirror each other; the same role along a row
 * is linked, so one order of columns and one family of statues spread by propagation. */
function furnish(K,l,seed){const {slots}=l,links=slots.map(()=>[]),find=(row,i)=>slots.findIndex(s=>s.row===row&&s.i===i);
 slots.forEach((s,c)=>{const twin=l.single?-1:find(1-s.row,s.i);if(twin>=0)links[c].push([2,twin]);const next=slots.findIndex(t=>t.row===s.row&&t.role===s.role&&t.i===Math.min(...slots.filter(q=>q.row===s.row&&q.role===s.role&&q.i>s.i).map(q=>q.i)));if(next>=0){links[c].push([0,next]);links[next].push([1,c]);}});
 const sides=l.axis==='v'&&!l.single,beside=(s,d)=>slots.some(t=>t.row===s.row&&t.role===s.role&&t.i===s.i+d),domains=slots.map(s=>[...K.volume.values()].filter(e=>(!e.side||sides&&(e.side==='left')===(s.row===0))&&(!e.sockets?.next||beside(s,1))&&(!e.sockets?.prev||beside(s,-1))).map(e=>e.id));
 const solved=S.solve(K.volumes,{count:slots.length,links},{domains,painted:slots.map(s=>s.role),seed});
 return solved.failed.length||S.violations(K.volumes,{links},solved.tiles).length?null:slots.flatMap(({x,y},c)=>{const e=K.volume.get(solved.tiles[c]);return e?.part?[]:[{x,y,element:solved.tiles[c],...(e?.cells>1?{w:e.cells}:{})}];});
}
// Solid cells of a piece or of its slot.
const footprint=p=>Array.from({length:p.w||1},(_,i)=>({x:p.x+i,y:p.y}));

/* Enemies planned on a base or behind a piece move to the nearest free cell that keeps the planner's own rules:
 * no nearer to the arrival than its aggro nor to a portal than the planner allows, apart from the others, open ground for the large ones. */
function relocate(a,source,blocked,bases,hidden,moves){
 const enemies=source.placement?.enemies||[];if(!enemies.length)return [];
 const key=p=>p.y*a.w+p.x,now=enemies.map((e,i)=>moves.find(m=>m.index===i)?.to??{x:e.x,y:e.y}),strict=e=>['escudeiro','necromante'].includes(e.kind);
 const crowded=(e,p)=>strict(e)&&AROUND.some(([x,y])=>!a.floor(p.x+x,p.y+y)||bases.has(key({x:p.x+x,y:p.y+y}))),bad=(e,p)=>bases.has(key(p))||hidden.has(key(p));
 const d=source.descriptor,arrival=source.placement.arrival??d.start,anchors=[...(d.portals||[]).map(p=>({x:p.x,y:p.y,keep:space.portal})),...(arrival?[{x:arrival.x/Z-.5,y:arrival.y/Z-.5,keep:E.aggro.activation}]:[])],far=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const out=moves.filter(m=>!bad(enemies[m.index],m.to)&&!crowded(enemies[m.index],m.to));
 for(const [i,e] of enemies.entries()){if(!bad(e,now[i])&&!(crowded(e,now[i])&&!crowded0(a,e,now[i])))continue;
  const others=[...now.filter((_,j)=>j!==i),...(source.placement.rewards||[])];let best=null;
  for(let y=Math.max(1,e.y-space.maxMove);y<=Math.min(a.h-2,e.y+space.maxMove);y++)for(let x=Math.max(1,e.x-space.maxMove);x<=Math.min(a.w-2,e.x+space.maxMove);x++){const p={x,y},v=far(p,e);
   if(v>space.maxMove||best&&best.v<=v||!a.floor(x,y)||blocked[key(p)]||bad(e,p)||crowded(e,p)||others.some(q=>Math.abs(q.x-x)+Math.abs(q.y-y)<3))continue;
   if(anchors.some(q=>far(p,q)<Math.min(far(e,q),q.keep)))continue;best={...p,v};}
  if(!best)return null;now[i]={x:best.x,y:best.y};out.push({index:i,from:{x:e.x,y:e.y},to:now[i]});}
 return out.sort((p,q)=>p.index-q.index);
}
const crowded0=(a,e,p)=>AROUND.some(([x,y])=>!a.floor(p.x+x,p.y+y));

// The published matrix may already carry the bases: the plan always reads the floor below them.
const ground=source=>source.matrix.map(r=>r.map(v=>v===A.BASE?FLOOR:v));
function survey(source){const matrix=ground(source),blocked=protection({...source,matrix});return {blocked,...analyse(matrix,blocked)};}

/* source: {seed,phaseId,themeId,mapId,matrix,descriptor,placement,arena,environment,lever,keyDoor}. volumes=false plans the same
 * regions and flat surfaces without any solid piece. without: compositions this phase already has elsewhere. */
function compose(source,{density='medium',volumes=true,without=[]}={},a=survey(source)){
 const theme=C.get(source.themeId??C.FIRST),level=C.density[density];if(!theme||!level)throw Error('Decoração: configuração inválida');
 const K=prepare(theme),{blocked}=a,kinds=theme.compositions.kinds,seed=['decoration',theme.id,source.seed,source.phaseId,source.mapId].join(':'),portals=source.descriptor.portals||[];
 const flows=circulation(a,portals),apart=(list,bases)=>list.flatMap((s,k)=>footprint(s).map(p=>({...p,k:s.group===undefined?k:'g'+s.group}))).every((p,i,all)=>[...bases].every(c=>Math.max(Math.abs(c%a.w-p.x),Math.abs((c/a.w|0)-p.y))>space.gap)&&all.slice(0,i).every(q=>q.k===p.k||Math.max(Math.abs(q.x-p.x),Math.abs(q.y-p.y))>space.gap));
 const halls=[],fits=(l,bases)=>apart(l.slots,bases)&&flows(new Set([...bases,...l.slots.flatMap(footprint).map(p=>a.id(p.x,p.y))]),[...halls,l.hall]),none=new Set();
 // Whole compositions first: each hall may only become what its real dimensions, accesses and protected areas allow.
 const options=a.regions.map(r=>{const all={...layouts(a,r,blocked,portals),...(volumes?furnished(a,r,blocked):{})},ok={};for(const [k,list] of Object.entries(all)){if(without.includes(k))continue;const good=[];for(const l of list.slice(0,12).flatMap(l=>l.simpler?[l,...l.simpler]:[l]))if(fits(l,none)){good.push(l);if(good.length===3)break;}if(good.length)ok[k]=good;}return ok;});
 const solved=S.solve(K.regions,{count:a.regions.length,links:a.regions.map(r=>[...r.neighbours].sort((x,y)=>x-y).map(j=>[0,j]))},{seed:seed+':regions',
  domains:a.regions.map((r,i)=>r.clearance<=1||!r.hall&&r.clearance<=2?['corridor']:['sober',...Object.keys(options[i])]),
  weigh:(i,n)=>n==='plain'?level.plain:1,limits:Object.entries(theme.compositions.limits).map(([node,max])=>({node,max,cells:a.regions.map(r=>r.id)}))});
 const bases=new Set(),hidden=new Set(),items=[],stats={chosen:0,simplified:0,replaced:0,discarded:0};let moves=[];
 const regions=a.regions.map((r,i)=>{const kind=solved.tiles[i],rng=S.random(`${seed}:region:${i}`);if(!options[i][kind])return {kind,volumes:0,floor:null};stats.chosen++;
  // Same kind reduced, then another composition of the same hall, then a sober one.
  const order=[kind,...Object.keys(options[i]).filter(k=>k!==kind&&k==='entrance')],tries=order.flatMap(k=>[...options[i][k],...options[i][k].flatMap(reductions)].map(l=>[k,l]));
  for(const [k,l] of volumes?tries:tries.slice(0,1)){let placed=[];
   if(volumes){if(!fits(l,bases))continue;placed=furnish(K,l,`${seed}:volumes:${i}`);if(!placed)continue;
    const b=new Set(bases),s=new Set(hidden);for(const o of placed)for(const p of footprint(o)){b.add(a.id(p.x,p.y));for(const q of shadow(p.x,p.y,height(K.volume.get(o.element))))if(a.floor(q.x,q.y))s.add(a.id(q.x,q.y));}
    const moved=relocate(a,source,blocked,b,s,moves);if(!moved)continue;moves=moved;for(const c of b)bases.add(c);for(const c of s)hidden.add(c);halls.push(l.hall);items.push(...placed.map(p=>({...p,region:i})));}
   if(k!==kind)stats.replaced++;else if(l.reduced)stats.simplified++;
   return {kind:k,volumes:placed.length,floor:surface(theme,a,blocked,k,l,rng)};}
  stats.discarded++;return {kind:'sober',volumes:0,floor:null};});
 return {theme:theme.id,density,mapId:source.mapId,regions,items,hidden:[...hidden].sort((x,y)=>x-y),moves,stats};
}

/* The flat surface of a composition: runner, large rug, cross or slabs, always centred on its axis. */
function surface(theme,a,blocked,kind,l,rng){
 const type=choose(theme.compositions.kinds[kind].floor,rng);if(type==='bare')return null;const H=l.hall,ok=c=>blocked[c]<2&&a.floor(c%a.w,c/a.w|0),style=t=>choose(theme.compositions.kinds[kind].carpet??theme.carpetFor[t],rng);
 const done=(t,cells)=>{cells=[...new Set(cells)].filter(ok).sort((x,y)=>x-y);return cells.length>=4?{type:t,style:style(t),cells}:null;};
 if(type==='runner'||type==='threshold')return done(type,l.runner);if(l.rug)return done('rug',l.rug);
 const xs=l.slots.map(s=>s.x),ys=l.slots.map(s=>s.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),area=(p,q,r,s)=>{const out=[];for(let y=q;y<=s;y++)for(let x=p;x<=r;x++)out.push(a.id(x,y));return out;};
 const cx=(x0+x1)/2,cy=(y0+y1)/2,rug=area(x0+1,y0,x1-1,y1);
 if(type==='relief'){ // A pair of facing slabs, or one, in the exact centre of the four columns.
  const evenY=Number.isInteger(cy-.5),wide=x1-x0-1>=4&&Number.isInteger(cx-.5)&&evenY,single=Number.isInteger(cx-.5)&&evenY,at=wide?[[cx-1.5,0],[cx+.5,1]]:single?[[cx-.5,0]]:null;
  if(at&&at.every(([x])=>area(x,cy-.5,x+1,cy+.5).every(ok)))return {type,slabs:at.map(([x,i])=>({x,y:cy-.5,i})),cells:at.flatMap(([x])=>area(x,cy-.5,x+1,cy+.5)).sort((x,y)=>x-y)};return done('rug',rug);}
 if(type==='cross'){const px=Number.isInteger(cx)?[cx,cx]:[cx-.5,cx+.5],py=Number.isInteger(cy)?[cy,cy]:[cy-.5,cy+.5];return done('cross',[...area(px[0],H.y,px[1],H.y+H.h-1),...area(H.x,py[0],H.x+H.w-1,py[1])]);}
 return done('rug',rug);
}

/* Wall ornaments. A facade is every front of one region on the same row, passages up to five cells wide included, so what
 * flanks a door is symmetric too. One HSWFC line per facade, mirrored around its middle, quieter in the plain regions. */
function dress(source,a,composed,density,trace){
 const theme=C.get(composed.theme),K=prepare(theme),level=C.density[density],seed=['decoration',theme.id,source.seed,source.phaseId,source.mapId,'walls'].join(':'),portals=source.descriptor.portals||[],slots=[],groups=[],limits=[];
 const standing=new Set(composed.items.flatMap(footprint).map(p=>a.id(p.x,p.y))),maze=source.descriptor.mazeGeometry?.rect;
 for(const r of a.regions){const facades=[];for(const f of [...r.fronts].sort((p,q)=>p.y-q.y||p.x0-q.x0)){const last=facades.at(-1)?.at(-1);if(last&&last.y===f.y&&f.x0-last.x1<=6)facades.at(-1).push(f);else facades.push([f]);}
 for(const facade of facades){const group=[];for(const f of facade)for(let x=f.x0;x<=f.x1;x++){group.push(slots.length);
   // Nothing hangs over a functional area, behind a piece that covers the wall, or on the stairs themselves.
   const below=a.id(x,f.y+1),free=blockedBelow(a,x,f)&&!standing.has(below)&&!portals.some(p=>Math.abs(p.x-x)<=1&&p.y-f.y>=0&&p.y-f.y<=2)&&!(maze&&x>=maze.x-1&&x<=maze.x+maze.w&&f.y>=maze.y-1&&f.y<=maze.y+maze.h);
   slots.push({x,y:f.y,half:f.half,run:f.x1-f.x0+1,region:r.id,free,group,middle:facade[0].x0+facade.at(-1).x1});}groups.push(group);
  const kind=theme.compositions.kinds[composed.regions[r.id].kind],usable=group.filter(c=>slots[c].free);if(usable.length)limits.push({cells:group,node:'ornament',max:Math.max(usable.length>=3||S.random(`${seed}:facade:${group[0]}`)()<kind.share*level.walls*1.5?1:0,Math.round(usable.length*kind.share*level.walls))});}}
 const count=slots.length;if(!count)return {objects:[],metrics:null,valid:true};
 const palettes=a.regions.map(r=>{const rng=S.random(`${seed}:${r.id}`),out={};for(const e of theme.walls.elements)if(e.palette)(out[e.palette[0]]??={})[e.palette[1]]=e.palette[2];for(const k of Object.keys(out))out[k]=choose(out[k],rng);return out;});
 const twinOf=(s,c)=>s.group.find(q=>slots[q].x===s.middle-s.x)??-1,paired=new Map(groups.map(g=>[g,g.filter(c=>twinOf(slots[c],c)>=0).length*2>=g.length]));
 const links=slots.map((s,c)=>{const g=s.group,i=c-g[0],out=[];if(slots[g[i+1]]?.x===s.x+1)out.push([0,c+1]);if(slots[g[i-1]]?.x===s.x-1)out.push([1,c-1]);const twin=twinOf(s,c);if(twin>=0&&twin!==c)out.push([2,twin]);return out;});
 // In a mostly symmetric facade, a cell with nothing opposite stays plain.
 const domains=slots.map((s,c)=>['empty',...(s.free&&(!paired.get(s.group)||twinOf(s,c)>=0)?theme.walls.elements.filter(e=>s.half>=e.min&&s.run>=(e.run||1)&&(!e.palette||palettes[s.region][e.palette[0]]===e.palette[1])).map(e=>e.id):[])]);
 const solved=S.solve(K.walls,{count,links},{domains,groups,limits,seed,trace,spacing:theme.walls.spacing,distance:(p,q)=>{const dy=Math.abs(slots[p].y-slots[q].y);return dy>2?99:Math.max(dy,Math.abs(slots[p].x-slots[q].x));}, // steps of one wall read together
  weigh:(c,n)=>theme.compositions.kinds[composed.regions[slots[c].region].kind].weights[n]??(n==='empty'?1/level.walls:1)});
 const valid=!S.violations(K.walls,{links},solved.tiles,{optional:['m']}).length;
 return {valid,metrics:solved.metrics,objects:valid?slots.flatMap((s,c)=>solved.tiles[c]==='empty'?[]:[{element:solved.tiles[c],x:s.x,y:s.y,half:s.half,region:s.region}]):[]};
}
const blockedBelow=(a,x,f)=>a.blocked[a.id(x,f.y+1)]<2;

/* Scenery stairs. A site is a passage between walls beside a whole wall face, seen from the south: the steps fill it from
 * side to side and climb as much as the face does. Passages between the same two places are one decision. */
function sites(source,a,composed){
 const F=C.get(composed.theme).flights,{id,floor,blocked}=a,taken=new Set(composed.hidden),out=[],portals=source.descriptor.portals||[];for(const p of composed.items.flatMap(footprint))taken.add(id(p.x,p.y));
 const clear=(x,y)=>floor(x,y)&&!blocked[id(x,y)]&&!taken.has(id(x,y)),starts=new Map();
 // From each side of a face to the wall across it, which may end there too or go on to the south.
 for(const f of a.fronts)if(f.half>=3)for(const d of [1,-1]){let x=d>0?f.x1+1:f.x0-1,w=0;while(w<=F.width[1]&&floor(x+d*w,f.y))w++;if(w<F.width[0]||w>F.width[1])continue;const x0=d>0?x:x-w+1;
  if([x0-1,x0+w].every(x=>!floor(x,f.y)&&!floor(x,f.y-1)))starts.set(id(x0,f.y),{x:x0,y:f.y-1,w,h:2});}
 for(const [,f] of [...starts].sort((p,q)=>p[0]-q[0])){const w=f.w;
  // The steps and a landing of one row at each end.
  let ok=true;for(let y=f.y-1;y<=f.y+f.h&&ok;y++)for(let x=f.x;x<f.x+w&&ok;x++)ok=clear(x,y);if(!ok)continue;
  const key=[f.y,...[f.y-1,f.y+f.h].map(y=>a.region[id(f.x+(w>>1),y)])].join(),group=out.find(g=>g.key===key);if(group)group.flights.push(f);else out.push({key,flights:[f],kinds:[f.y-1,f.y+f.h].map(y=>composed.regions[a.region[id(f.x+(w>>1),y)]].kind)});}
 // Flat ground may not lead round the steps within sight of them.
 return out.filter(g=>{const steps=new Set(g.flights.flatMap(f=>area(a,f.x,f.y,f.w,f.h))),f=g.flights[0],from=id(f.x,f.y+f.h),far=new Map([[from,0]]),q=[from],goals=new Set(g.flights.flatMap(f=>area(a,f.x,f.y-1,f.w,1)));for(const o of g.flights)for(const c of area(a,o.x,o.y+o.h,o.w,1))if(!far.has(c)){far.set(c,0);q.push(c);}
  for(let i=0;i<q.length;i++){const d=far.get(q[i]);if(goals.has(q[i]))return false;if(d===F.detour)continue;for(const [x,y] of CARD){const p=q[i]%a.w+x,v=(q[i]/a.w|0)+y,c=id(p,v);if(floor(p,v)&&!steps.has(c)&&!far.has(c)){far.set(c,d+1);q.push(c);}}}
  return true;});
}
const area=(a,x,y,w,h)=>{const out=[];for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)out.push(a.id(i,j));return out;};

/* How a carpet can take the steps: {style,x,w,region?,cells} per style, or none. The carpet of a composition that already
 * crosses or reaches the passage goes on with its own width and colour; a new one starts and ends on open floor. */
function carpets(theme,a,floors,at,taken,f){
 const {id}=a,F=theme.flights,rowOf=y=>{const list=[];for(let x=f.x;x<f.x+f.w;x++)if(at[id(x,y)]>=0)list.push(x);return list;},upper=f.y-1,lower=f.y+f.h;
 const read=y=>{const xs=rowOf(y);if(!xs.length)return null;const region=at[id(xs[0],y)],o=floors[region],whole=xs.at(-1)-xs[0]+1===xs.length&&xs.every(x=>at[id(x,y)]===region)&&[xs[0]-1,xs.at(-1)+1].every(x=>!a.floor(x,y)||at[id(x,y)]<0);return {region,style:o.style,x:xs[0],w:xs.length,whole:whole&&!!o.style};};
 const steps=[f.y,f.y+1].map(read),same=(p,q)=>p.whole&&q.whole&&p.x===q.x&&p.w===q.w&&p.style===q.style;
 if(steps.some(Boolean)){if(!steps.every(Boolean)||!same(...steps))return null;return {forced:true,options:{[steps[0].style]:{...steps[0],cells:[]}}};}
 // A strip may be met anywhere; a rug only on its axis.
 const fits=(r,x,y,dir,w)=>{const on=(p,q)=>a.floor(p,q)&&at[id(p,q)]===r;let l=x,e=x+w-1;while(on(l-1,y))l--;while(on(e+1,y))e++;return l+e===2*x+w-1||!on(x,y+2*dir);};
 // Outwards from a landing: some rows of open floor, or up to a carpet lying across, which it then meets in a T, an L or a cross.
 const reach=(from,dir,x,w)=>{const cells=[];for(let n=0;;n++){const y=from+dir*n,row=area(a,x,y,w,1),met=at[row[0]];
   if(n&&met>=0&&row.every(c=>at[c]===met)&&floors[met].style)return fits(met,x,y,dir,w)?{cells,region:met}:null;
   if(!row.every(c=>a.floor(c%a.w,c/a.w|0)&&a.blocked[c]<2&&!taken.has(c)&&at[c]<0)||[x-1,x+w].some(v=>at[id(v,y)]>=0))return null;
   const next=area(a,x-1,y+dir,w+2,1).map(c=>at[c]),ahead=next.slice(1,-1);
   if(!next.every(r=>r<0)&&!(ahead[0]>=0&&ahead.every(r=>r===ahead[0])))return null;
   cells.push(...row);if(n+1>=F.runner[1]&&next.every(r=>r<0)){const far=area(a,x,y+2*dir,w,1);if(!far.every(c=>at[c]>=0))return {cells};}}};
 // Shorter ends are fine when a wall or a piece stops the carpet, never less than two rows; next to another carpet it would look lost.
 const lay=(from,dir,x,w)=>{const full=reach(from,dir,x,w);if(full)return full;const cells=[];for(let n=0;n<F.runner[1];n++){const y=from+dir*n;if(!area(a,x,y,w,1).every(c=>a.floor(c%a.w,c/a.w|0)&&a.blocked[c]<2&&!taken.has(c)))break;if(area(a,x-1,y-1,w+2,3).some(c=>at[c]>=0))return null;cells.push(...area(a,x,y,w,1));}return cells.length>=F.runner[0]*w?{cells}:null;};
 const ends=[read(upper),read(lower)],met=ends.filter(Boolean);if(met.some(e=>!e.whole)||met.length===2&&!same(...met))return {options:{}};
 const w=f.w<3?0:f.w%2?Math.min(3,f.w-2):2,x=met.length?met[0].x:f.x+(f.w-w)/2,width=met.length?met[0].w:w;if(!width)return {options:{}};
 const parts=ends.map((e,i)=>e?{cells:[],region:e.region}:lay(i?lower:upper,i?1:-1,x,width));if(parts.some(p=>!p))return {options:{}};
 // One carpet has one colour: that of the one it meets, or of the places it joins.
 const regions=[...new Set(parts.map(p=>p.region).filter(r=>r!==undefined))];if(regions.length>1)return {options:{}};
 const beside=[upper,lower].map(y=>floors[a.region[id(x,y)]]?.style).filter(Boolean),styles=regions.length?[floors[regions[0]].style]:beside.length?[beside[0]]:Object.keys(F.carpets),cells=[...parts.flatMap(p=>p.cells),...area(a,x,f.y,width,f.h)];
 return {options:Object.fromEntries(styles.map(style=>[style,{style,x,w:width,region:regions[0],cells}])),joins:met.length>0};
}

/* Which passages become stairs and how: one more HSWFC, a cell per site. Returns the flights and the carpets they extend. */
function flights(source,a,composed,density){
 const theme=C.get(composed.theme),K=prepare(theme),F=theme.flights,level=C.density[density],seed=['decoration',theme.id,source.seed,source.phaseId,source.mapId,'flights'].join(':');
 const floors=composed.regions.map(r=>r.floor),at=new Int16Array(a.N).fill(-1),taken=new Set(composed.items.flatMap(footprint).map(p=>a.id(p.x,p.y)));floors.forEach((o,i)=>{for(const c of o?.cells??[])at[c]=i;});
 const list=sites(source,a,composed).map(g=>({...g,laid:g.flights.map(f=>carpets(theme,a,floors,at,taken,f))})).filter(g=>g.laid.every(Boolean));if(!list.length)return {flights:[],floors,metrics:null};
 const kinds=theme.compositions.kinds,monumental=k=>k!=='sober'&&k!=='corridor',gap=(p,q)=>Math.max(q.x-p.x-p.w,p.x-q.x-q.w,q.y-p.y-p.h,p.y-q.y-q.h);
 // A carpet of its own belongs to an access of importance; one that arrives at the passage always goes on.
 const domains=list.map(g=>{const lead=g.laid.some(l=>l.forced||l.joins);
  // Of several parallel flights only the one a carpet already leads to, or else the middle one, is dressed.
  g.dressed=g.laid.map((l,i)=>lead?!!(l.forced||l.joins):i===g.laid.length>>1);const styles=Object.keys(F.carpets).filter(s=>g.laid.every((l,i)=>!g.dressed[i]||l.options[s]));
  return ['level',...(g.laid.some(l=>l.forced)||lead&&styles.length?[]:['plain']),...(lead||g.kinds.some(monumental)?styles:[])];});
 const solved=S.solve(K.flights,{count:list.length,links:list.map(()=>[])},{domains,seed,spacing:[{node:'flight',radius:F.spacing-1}],distance:(p,q)=>Math.min(...list[p].flights.flatMap(f=>list[q].flights.map(o=>gap(f,o)))),
  limits:[{node:'flight',max:level.flightMax,cells:list.map((_,i)=>i)}],weigh:(i,n)=>n==='flight'?level.flights*Math.max(...list[i].kinds.map(k=>kinds[k].flight)):1});
 const stone=choose(Object.fromEntries(Object.entries(F.stone).map(([k,v])=>[k,v.weight])),S.random(seed+':stone')),out=[];
 list.forEach((g,i)=>{const tile=solved.tiles[i];if(tile==='level')return;g.flights.forEach((f,j)=>{const l=g.dressed[j]?g.laid[j].options[tile]:null,carpet=l?{style:l.style,x:l.x,w:l.w}:null;let runner=null;
   if(l?.cells.length){if(l.region===undefined)runner={type:'runner',style:l.style,cells:[...l.cells].sort((x,y)=>x-y)};else floors[l.region]={...floors[l.region],cells:[...new Set([...floors[l.region].cells,...l.cells])].sort((x,y)=>x-y)};}
   out.push(Object.freeze({...f,stone,carpet,runner,kinds:g.kinds,cells:area(a,f.x,f.y,f.w,f.h)}));});});
 return {flights:out,floors,sites:list.length,metrics:solved.metrics};
}

function plan(source,{density='medium',trace=null,stairs=true}={}){
 const a=survey(source),composed=source.volumes??compose(source,{density,volumes:false},a),walls=dress(source,a,composed,density,trace),steps=stairs?flights(source,a,composed,density):null;
 return Object.freeze({theme:composed.theme,density,mapId:source.mapId,width:a.w,height:a.h,valid:walls.valid,regions:Object.freeze(a.regions.map((r,i)=>Object.freeze({...composed.regions[i],floor:steps?steps.floors[i]:composed.regions[i].floor,id:i,cells:r.cells,hall:r.hall}))),
  region:a.region,blocked:a.blocked,items:composed.items,hidden:composed.hidden,walls:Object.freeze(walls.objects.map(Object.freeze)),flights:Object.freeze(steps?.flights??[]),sites:steps?.sites??0,metrics:walls.metrics});
}
return Object.freeze({plan,compose,furnished,footprint,flights,sites,protection,analyse,survey,layouts,circulation,prepare,shadow,height,space});});
