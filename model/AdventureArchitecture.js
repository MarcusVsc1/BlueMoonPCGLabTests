/* BM_ARCHITECTURE_V1 — architectural surfaces of an Adventure map and the wall depth they need. Pure and seedless: the
 * matrix decides everything. Geometry only: which materials a surface wears belongs to the phase (AdventureArchitectureRuntime). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureGeometry'):root.BMAdventureGeometry,common?require('./AdventureGeometryQuality'):root.BMAdventureGeometryQuality,common?require('./AdventureSpatialContract'):root.BMAdventureSpatialContract);if(common)module.exports=api;else root.BMAdventureArchitecture=api;})(globalThis,function(Geometry,Quality,Spatial){'use strict';
// FULL: wall cells a complete wall needs. NORTH: rows drawn above the map, outside the logical matrix. EXTRA_ROWS: ceiling per map.
const FULL=3,NORTH=2,EXTRA_ROWS=6,WALLS=new Set([6,11,12,13]),solid=v=>WALLS.has(v);
// Cell under a free-standing piece: collides like every type above 5, but it is floor for the architecture, never a wall.
const BASE=14;
const grid=(w,h,v)=>Array.from({length:h},()=>Array(w).fill(v));

/* South-facing fronts: contiguous wall cells of one row with open ground below. depth = wall cells up to the next open
 * cell; it is unlimited when the wall reaches the northern limit, because the structure goes on outside the map.
 * partition(x,y) marks thin inner walls: they form fronts of their own. */
function fronts(m,partition=()=>false){const h=m.length,w=m[0].length,out=[];
 for(let y=0;y<h-1;y++)for(let x=0;x<w;x++){if(!solid(m[y][x])||solid(m[y+1][x]))continue;const f={y,x0:x,x1:x,depth:Infinity,partition:partition(x,y)};
  for(;x<w&&solid(m[y][x])&&!solid(m[y+1][x])&&partition(x,y)===f.partition;x++){f.x1=x;let t=1;while(y-t>=0&&solid(m[y-t][x]))t++;if(y-t>=0)f.depth=Math.min(f.depth,t);}
  f.length=f.x1-f.x0+1;out.push(f);x--;}
 return out;}
const attached=(m,f)=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>solid(m[f.y+b]?.[f.x0+a]));
const isolated=(m,f)=>f.length===1&&!attached(m,f);

/* Intermediate layer at half-cell resolution: kind[row][column] with NORTH*2 extra rows on top. Heights in half cells:
 * one cell of depth gives a low wall (1), two a lowered wall (3), three the full two-cell wall (4). In the `mazes` rectangles one-cell-thick walls are partitions: always low, whatever
 * their length, so that they join as one line; thicker walls around them follow the common rule. A fixed composition may
 * give its fronts another height, `tall`: {x,w,half} by columns, and be `endless`: solid outside the map, without an outer edge. */
function classify(m,mazes=[],{tall=[],endless=false}={}){const h=m.length,w=m[0].length,H=(h+NORTH)*2,W=w*2,kind=grid(W,H,'floor'),wall=(x,y)=>solid(m[y]?.[x]??6);
 const thin=(x,y)=>![[0,0],[-1,0],[0,-1],[-1,-1]].some(([a,b])=>wall(x+a,y+b)&&wall(x+a+1,y+b)&&wall(x+a,y+b+1)&&wall(x+a+1,y+b+1));
 const list=fronts(m,(x,y)=>mazes.some(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)&&thin(x,y));
 for(let y=-NORTH;y<h;y++)for(let x=0;x<w;x++)if(solid(m[Math.max(0,y)][x]))for(let j=0;j<2;j++)for(let i=0;i<2;i++)kind[(y+NORTH)*2+j][x*2+i]='wallTop';
 for(const f of list){f.kind=f.depth===1||f.partition?isolated(m,f)?'pillar':'lowWall':'wallFace';f.half=tall.find(t=>f.x0>=t.x&&f.x1<t.x+t.w)?.half??(f.partition?1:f.depth>=FULL?4:f.depth===2?3:1);
  const base=(f.y+NORTH)*2+1;for(let k=0;k<f.half;k++)for(let i=f.x0*2;i<=f.x1*2+1;i++)kind[base-k][i]=f.kind;}
 const mass=(i,j)=>{const k=kind[j]?.[i];return k==='wallTop'||k==='void'||k===undefined&&endless;},rim=endless?0:1;
 for(let j=rim;j<H-rim;j++)for(let i=rim;i<W-rim;i++)if(mass(i,j)&&mass(i-1,j)&&mass(i+1,j)&&[-1,0,1].every(a=>mass(i+a,j-1)&&mass(i+a,j+1)))kind[j][i]='void';
 return {w,h,kind,fronts:list,endless};}

/* The surfaces as rectangles in map cells (halves allowed; y may be negative above the map): what a decorator needs.
 * Vertical surfaces come whole, one per front; the others as horizontal strips. */
function surfaces(layer){const out=layer.fronts.map(f=>({kind:f.kind,x:f.x0,y:f.y+1-f.half/2,w:f.length,h:f.half/2,depth:f.depth}));
 layer.kind.forEach((row,j)=>{for(let i=0;i<row.length;){const kind=row[i];let n=1;while(row[i+n]===kind)n++;if(kind==='floor'||kind==='wallTop'||kind==='void')out.push({kind,x:i/2,y:j/2-NORTH,w:n/2,h:.5});i+=n;}});return out;}

/* Vertical expansion. Every horizontal run of open cells is rigid and only moves down; walls absorb the difference and
 * open cells stretch where a wall beside them grew. The order of the runs in touching columns is kept, so no passage is
 * opened, closed or narrowed. Fronts are served from the longest; one that would pass maxRows stays as it is. */
function expand(m,maxRows=EXTRA_ROWS){
 const h=m.length,w=m[0].length,run=grid(w,h,-1),row=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!solid(m[y][x])){if(x&&run[y][x-1]>=0)run[y][x]=run[y][x-1];else{run[y][x]=row.length;row.push(y);}}
 const need=new Map(),put=(a,b,d)=>{const k=a+','+b;need.set(k,Math.max(need.get(k)??0,d));},pairs=[],above=grid(w,h,-1);
 for(let x=0;x<w;x++)for(let y=0,last=-1;y<h;y++){const n=run[y][x];if(n<0)continue;above[y][x]=last;if(last>=0){put(last,n,y-row[last]);if(y-row[last]===1)pairs.push([last,n]);}last=n;}
 for(let x=0;x+1<w;x++){const seen=[];for(let y=0;y<h;y++)for(const n of [run[y][x],run[y][x+1]])if(n>=0&&seen.at(-1)!==n){if(seen.length)put(seen.at(-1),n,1);seen.push(n);}}
 const bottom=row.map((y,n)=>{for(let x=0;x<w;x++)if(run[y][x]===n){let k=1;while(y+k<h&&run[y+k][x]<0)k++;if(y+k===h)return h-y;}return 0;});
 const solve=extra=>{const e=[...need].map(([k,d])=>[...k.split(',').map(Number),d]).concat(extra),Y=row.slice();
  // Runs resting on the southern limit stay there, or a portal beside it would lose its place.
  let lines=h;for(let i=0;;i++){let moved=false;for(const [a,b,d] of e)if(Y[b]<Y[a]+d){Y[b]=Y[a]+d;moved=true;}lines=Math.max(lines,...Y.map((y,n)=>y+bottom[n]));
   for(let n=0;n<row.length;n++)if(row[n]===h-2&&Y[n]<lines-2){Y[n]=lines-2;moved=true;}if(!moved)break;if(i>2*row.length)throw Error('Expansao arquitetonica sem solucao');}
  // shortcut: greedy shifts of tight groups, not the smallest possible stretch; use a min-cost flow if maps grow much larger.
  const out=row.map(()=>[]),inn=row.map(()=>[]);for(const [a,b,d] of e){out[a].push([b,d]);inn[b].push([a,d]);}
  const side=row.map(()=>[]);for(const [a,b] of pairs){side[a].push([b,1]);side[b].push([a,-1]);}
  const cost=(set,s)=>{let c=0;for(const n of set)for(const [o,k] of side[n])if(!set.has(o)){const gap=(Y[o]-Y[n])*k;c+=Math.abs(gap-s*k)-Math.abs(gap);}return c;};
  for(let pass=0;pass<12;pass++){let moved=false;for(let n=0;n<row.length;n++)for(const s of [1,-1]){const set=new Set([n]),todo=[n];let ok=true;
    while(todo.length&&ok){const c=todo.pop();if(Y[c]+s<row[c]||bottom[c]&&Y[c]+s+bottom[c]>lines||row[c]===1&&s>0||row[c]===h-2&&s<0){ok=false;break;}
     for(const [o,d] of s>0?out[c]:[])if(Y[o]<Y[c]+s+d&&!set.has(o)){set.add(o);todo.push(o);}
     for(const [o,d] of s<0?inn[c]:[])if(Y[c]+s<Y[o]+d&&!set.has(o)){set.add(o);todo.push(o);}}
    if(ok&&cost(set,s)<0){for(const c of set)Y[c]+=s;moved=true;}}if(!moved)break;}
  return {Y,lines};};
 let best=solve([]),extra=[],accepted=0;
 for(const f of fronts(m).filter(f=>f.depth<FULL&&!isolated(m,f)).sort((a,b)=>b.length-a.length||a.y-b.y||a.x0-b.x0)){
  const add=[];for(let x=f.x0;x<=f.x1;x++)if(above[f.y+1][x]>=0)add.push([above[f.y+1][x],run[f.y+1][x],FULL+1]);
  const next=solve(extra.concat(add));if(next.lines-h<=maxRows){accepted++;extra=extra.concat(add);best=next;}}
 const {Y,lines}=best,out=grid(w,lines,6);
 for(let x=0;x<w;x++)for(let y=0;y<h;y++){const n=run[y][x];if(n<0)continue;if(y&&run[y-1][x]>=0)for(let k=Y[run[y-1][x]]+1;k<Y[n];k++)out[k][x]=0;out[Y[n]][x]=m[y][x];}
 return {matrix:out,lines,accepted,map:p=>({x:p.x,y:Y[run[p.y][p.x]]})};}

/* Generation step: takes a natural descriptor (floor and walls only) before anything functional is planned on it. */
function reserve(d,matrix){
 const r=expand(matrix);if(!r.accepted)return d;
 const portals=Object.freeze(d.portals.map(p=>Object.freeze({...p,...r.map(p)}))),exit=d.exit?Object.freeze(r.map(d.exit)):null,walls=Geometry.rectangles(r.matrix),spawn=d.spatial.spawn;
 const next=Spatial.attach({...d,lines:r.lines,portals,exit,start:spawn?Spatial.pixel(r.map(spawn)):d.start,walls},{spawn:!!spawn}),tiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);
 return Object.freeze({...next,architecture:Object.freeze({baseLines:d.lines,fronts:r.accepted}),generation:Object.freeze({...d.generation,wallTiles:tiles,floorRatio:1-tiles/((d.columns-2)*(r.lines-2)),quality:Quality.analyze(r.matrix,next.spatial.geometryAnchors[0],exit?[exit.x,exit.y]:null)})});}
return Object.freeze({FULL,NORTH,EXTRA_ROWS,BASE,solid,fronts,classify,surfaces,expand,reserve});});
