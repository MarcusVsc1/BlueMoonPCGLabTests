/* 15I.2 — experimental laboratory, NOT part of the game: only architecture-lab.html loads this file.
 * Turns a logical matrix into architectural surfaces (wallTop, wallFace, lowWall, pillar, floor, void) and draws them. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMArchitectureLab=api;})(globalThis,function(){'use strict';
const WALLS=new Set([6,11,12,13]),solid=v=>WALLS.has(v),FULL=3,EXT=2;
const grid=(w,h,v)=>Array.from({length:h},()=>Array(w).fill(v));

/* South-facing fronts: contiguous wall cells of one row with open ground below. depth = wall cells up to the next open
 * cell; it is unlimited when the wall reaches the northern limit, because the structure goes on outside the map. */
function fronts(m){const h=m.length,w=m[0].length,out=[];
 for(let y=0;y<h-1;y++)for(let x=0;x<w;x++){if(!solid(m[y][x])||solid(m[y+1][x]))continue;const f={y,x0:x,x1:x,depth:Infinity};
  for(;x<w&&solid(m[y][x])&&!solid(m[y+1][x]);x++){f.x1=x;let t=1;while(y-t>=0&&solid(m[y-t][x]))t++;if(y-t>=0)f.depth=Math.min(f.depth,t);}
  f.length=f.x1-f.x0+1;out.push(f);}
 return out;}
/* Height in half cells. One cell of depth gives a parapet, two a lowered wall, three the full two-cell wall. */
const faceOf=depth=>depth>=FULL?4:depth===2?3:1;
const neighbours=(m,x,y)=>[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>solid(m[y+b]?.[x+a])).length;

/* The intermediate layer, at half-cell resolution (24 source px, the native quadrant). Two rows are added to the north:
 * drawn extent only, no logical cell. Logical occupancy stays in the matrix; `uses` says what each surface can receive. */
function classify(m){const h=m.length,w=m[0].length,H=(h+EXT)*2,W=w*2,kind=grid(W,H,'floor'),list=fronts(m);
 for(let y=-EXT;y<h;y++)for(let x=0;x<w;x++)if(solid(m[Math.max(0,y)][x]))for(let j=0;j<2;j++)for(let i=0;i<2;i++)kind[(y+EXT)*2+j][x*2+i]='wallTop';
 for(const f of list){const single=f.length===1&&f.depth===1&&!neighbours(m,f.x0,f.y);f.kind=single?'pillar':f.depth===1?'lowWall':'wallFace';f.face=faceOf(f.depth);
  const base=(f.y+EXT)*2+1;for(let k=0;k<f.face;k++)for(let i=f.x0*2;i<=f.x1*2+1;i++)kind[base-k][i]=f.kind;}
 return {w,h,ext:EXT,kind,fronts:list,
  uses:{wallFace:['estandarte','tocha','janela','relevo'],lowWall:['ornamento baixo'],wallTop:['ornamento superior'],pillar:[],floor:['tapete','estátua','coluna','mobiliário']}};}

/* Vertical expansion. Every horizontal run of open cells is rigid and only moves down; walls absorb the difference and
 * open cells stretch when a wall beside them grew. The order of the runs in touching columns is kept, so no passage is
 * opened, closed or narrowed. `rigid` rectangles (puzzles, arenas) keep their rows consecutive. */
function expand(m,{rigid=[],accept=()=>true,maxRows=Infinity,maxStretch=Infinity}={}){
 const h=m.length,w=m[0].length,run=grid(w,h,-1),row=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!solid(m[y][x])){if(x&&run[y][x-1]>=0)run[y][x]=run[y][x-1];else{run[y][x]=row.length;row.push(y);}}
 const need=new Map(),put=(a,b,d)=>{const k=a+','+b;need.set(k,Math.max(need.get(k)??-1e9,d));},pairs=[],above=grid(w,h,-1);
 for(let x=0;x<w;x++)for(let y=0,last=-1;y<h;y++){const n=run[y][x];if(n<0)continue;above[y][x]=last;if(last>=0){put(last,n,y-row[last]);if(y-row[last]===1)pairs.push([last,n]);}last=n;}
 for(let x=0;x+1<w;x++){const seen=[];for(let y=0;y<h;y++)for(const n of [run[y][x],run[y][x+1]])if(n>=0&&seen.at(-1)!==n){if(seen.length)put(seen.at(-1),n,1);seen.push(n);}}
 for(const r of rigid)for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++){let up=y-1;while(up>=r.y&&run[up]?.[x]<0)up--;if(up>=r.y&&run[y]?.[x]>=0)put(run[y][x],run[up][x],up-y);}
 const bottom=row.map((y,n)=>{let t=Infinity;for(let x=0;x<w;x++)if(run[y][x]===n){let k=1;while(y+k<h&&run[y+k][x]<0)k++;if(y+k===h)t=Math.min(t,k);}return t===Infinity?0:h-y;});
 const solve=extra=>{const e=[...need].map(([k,d])=>[...k.split(',').map(Number),d]).concat(extra),Y=row.slice();
  // Runs resting on the southern limit stay there, or a portal beside it would lose its place.
  let lines=h;for(let i=0;;i++){let moved=false;for(const [a,b,d] of e)if(Y[b]<Y[a]+d){Y[b]=Y[a]+d;moved=true;}lines=Math.max(lines,...Y.map((y,n)=>y+bottom[n]));
   for(let n=0;n<row.length;n++)if(row[n]===h-2&&Y[n]<lines-2){Y[n]=lines-2;moved=true;}if(!moved)break;if(i>2*row.length)return null;}
  // shortcut: greedy shifts of tight groups, not the optimal layout; use a min-cost flow if this ever leaves the lab.
  const out=row.map(()=>[]),inn=row.map(()=>[]);for(const [a,b,d] of e){out[a].push([b,d]);inn[b].push([a,d]);}
  const side=row.map(()=>[]);for(const [a,b] of pairs){side[a].push([b,1]);side[b].push([a,-1]);}
  const cost=(set,s)=>{let c=0;for(const n of set)for(const [o,k] of side[n])if(!set.has(o)){const gap=(Y[o]-Y[n])*k;c+=Math.abs(gap-s*k)-Math.abs(gap);}return c;};
  for(let pass=0;pass<12;pass++){let moved=false;for(let n=0;n<row.length;n++)for(const s of [1,-1]){const set=new Set([n]),todo=[n];let ok=true;
    while(todo.length&&ok){const c=todo.pop();if(Y[c]+s<row[c]||bottom[c]&&Y[c]+s+bottom[c]>lines||row[c]===1&&s>0||row[c]===h-2&&s<0){ok=false;break;}
     for(const [o,d] of s>0?out[c]:[])if(Y[o]<Y[c]+s+d&&!set.has(o)){set.add(o);todo.push(o);}
     for(const [o,d] of s<0?inn[c]:[])if(Y[c]+s<Y[o]+d&&!set.has(o)){set.add(o);todo.push(o);}}
    if(ok&&cost(set,s)<0){for(const c of set)Y[c]+=s;moved=true;}}if(!moved)break;}
  let stretch=0;for(let y=1;y<h;y++)for(let x=0;x<w;x++)if(run[y][x]>=0&&run[y-1][x]>=0)stretch+=Y[run[y][x]]-Y[run[y-1][x]]-1;
  return {Y,lines,stretch};};
 let best=solve([]),extra=[];const accepted=[],refused=[];
 const wanted=fronts(m).filter(f=>f.depth<FULL).sort((a,b)=>b.length-a.length||a.y-b.y||a.x0-b.x0);
 for(const f of wanted){if(!accept(f,m)){refused.push({...f,reason:'critério'});continue;}
  const add=[];for(let x=f.x0;x<=f.x1;x++){const s=run[f.y+1][x],r=above[f.y+1][x];if(r>=0)add.push([r,s,FULL+1]);}
  const next=solve(extra.concat(add));
  if(!next)refused.push({...f,reason:'área rígida'});
  else if(next.lines-h>maxRows||next.stretch-best.stretch>maxStretch*f.length)refused.push({...f,reason:'custo'});
  else{accepted.push(f);extra=extra.concat(add);best=next;}}
 const {Y,lines,stretch}=best,out=grid(w,lines,6),from=grid(w,lines,null);
 for(let x=0;x<w;x++)for(let y=0,last=-1;y<h;y++){const n=run[y][x];if(n<0)continue;if(last===y-1&&last>=0)for(let k=Y[run[last][x]]+1;k<Y[n];k++){out[k][x]=0;from[k][x]=[x,last];}out[Y[n]][x]=m[y][x];from[Y[n]][x]=[x,y];last=y;}
 return {matrix:out,lines,stretch,accepted,refused,from,map:(x,y)=>run[y]?.[x]>=0?{x,y:Y[run[y][x]]}:null};}

/* What the certified plan already fixed. */
function rigidRects(source){const out=[];for(const [k,g] of Object.entries(source.descriptor))if(/Geometry$/.test(k)&&g?.rect&&g.status!=='refused')out.push(g.rect);if(source.arena?.mapId===source.mapId)out.push(source.arena.rect);return out;}
const long=f=>f.length>=4;
const variants=Object.freeze({
 A:{name:'A · sem expansão',build:s=>({matrix:s.matrix,lines:s.matrix.length,stretch:0,accepted:[],refused:[],map:(x,y)=>({x,y})})},
 B:{name:'B · expansão seletiva',build:s=>expand(s.matrix,{rigid:rigidRects(s)})},
 C:{name:'C · híbrida',build:s=>expand(s.matrix,{rigid:rigidRects(s),accept:long,maxRows:4,maxStretch:2})}
});

/* Art: [sheet, x, y]. Closure is an A4 ring of 24 px quadrants; the face is an A4 wall of 96x96. */
const materials=Object.freeze({
 referencia:{name:'Referência: fechamento claro, alvenaria escura, tijolo cinza',top:['insideA4',480,0],face:['insideA4',480,144],floor:['insideA4',24,72],size:48},
 calcada:{name:'Mesmas paredes, calçamento atual do jogo',top:['insideA4',480,0],face:['insideA4',480,144],floor:['cenario',96,144],size:48},
 fria:{name:'Fechamento claro, tijolo frio sem friso nem rodapé, calçamento atual',top:['insideA4',480,0],face:['insideA4',0,144],floor:['cenario',96,144],size:48},
 lajes:{name:'Mesmas paredes, lajes grandes',top:['insideA4',480,0],face:['insideA4',480,144],floor:['dungeonC',144,192],size:48}
});
const Q=24;
/* sheets: {insideA4,cenario,dungeonC}; draws at source scale (48 px per cell) on a canvas of w*48 by (h+ext)*48. */
function paint(c,layer,sheets,mat=materials.referencia,{shadows=true,floorAt=()=>true}={}){
 const {kind,w,h,ext}=layer,W=w*2,H=(h+ext)*2,at=(i,j)=>kind[j]?.[i],top=(i,j)=>at(i,j)==='wallTop',isWall=(i,j)=>{const k=at(i,j);return k!==undefined&&k!=='floor';};
 const put=([s,x,y],sx,sy,i,j)=>c.drawImage(sheets[s],x+sx,y+sy,Q,Q,i*Q,j*Q,Q,Q);
 c.imageSmoothingEnabled=false;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=kind[j][i];
  if(k==='floor'){if(j<ext*2||!floorAt(i>>1,(j>>1)-ext))continue;put(mat.floor,i*Q%mat.size,j*Q%mat.size,i,j);
   if(shadows&&!(i&1)&&isWall(i-1,j)&&(isWall(i-1,j-1)||!(j&1))){c.fillStyle='rgba(10,12,20,.42)';c.fillRect(i*Q,j*Q,Q,Q);}continue;}
  if(k==='wallTop'){const n=top(i,j-1),s=top(i,j+1),e=top(i+1,j),o=top(i-1,j);
   if(n&&s&&e&&o){const d=[[-1,-1,0,0],[1,-1,1,0],[-1,1,0,1],[1,1,1,1]].find(([a,b])=>!top(i+a,j+b));if(d)put(mat.top,48+d[2]*Q,d[3]*Q,i,j);else{c.fillStyle='#000';c.fillRect(i*Q,j*Q,Q,Q);}continue;}
   put(mat.top,(!o?0:!e?3:1+(i&1))*Q,48+(!n?0:!s?3:1+(j&1))*Q,i,j);continue;}
  // Vertical surfaces: the row comes from the distance to the base, never from the ring algorithm of the closure.
  let base=0,rise=0;while(at(i,j+base+1)===k)base++;while(at(i,j-rise-1)===k)rise++;const size=base+rise+1;
  const col=!isWall(i-1,j)?0:!isWall(i+1,j)?3:1+(i&1);
  if(size===1){const [s,x,y]=mat.face;c.drawImage(sheets[s],x+col*Q,y,Q,12,i*Q,j*Q,Q,12);c.drawImage(sheets[s],x+col*Q,y+84,Q,12,i*Q,j*Q+12,Q,12);}
  else put(mat.face,col*Q,(size===3&&rise===2?3:rise)*Q,i,j);}
}

/* Numbers for the comparison sheet. */
function connected(m){const h=m.length,w=m[0].length,seen=new Set();let parts=0,open=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(solid(m[y][x]))continue;open++;if(seen.has(y*w+x))continue;parts++;const q=[[x,y]];seen.add(y*w+x);while(q.length){const [a,b]=q.pop();for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(b+j)*w+a+i;if(m[b+j]?.[a+i]!==undefined&&!solid(m[b+j][a+i])&&!seen.has(k)){seen.add(k);q.push([a+i,b+j]);}}}}return {parts,open};}
function narrow(m){const c={};for(let y=0;y<m.length;y++)for(let x=0;x<m[0].length;x++)if(!solid(m[y][x])){const span=(a,b)=>{let n=1;for(const s of [1,-1])for(let k=1;m[y+b*k*s]?.[x+a*k*s]!==undefined&&!solid(m[y+b*k*s][x+a*k*s]);k++)n++;return n;};const v=Math.min(span(1,0),span(0,1));c[v]=(c[v]||0)+1;}return c;}
function measure(m){const layer=classify(m),f=layer.fronts,sum=t=>f.filter(t).reduce((n,x)=>n+x.length,0),all=sum(()=>true)||1;
 return {columns:m[0].length,lines:m.length,...connected(m),narrow:narrow(m),full:sum(x=>x.face===4)/all,mid:sum(x=>x.face===3)/all,low:sum(x=>x.kind==='lowWall')/all,pillars:f.filter(x=>x.kind==='pillar').length,frontCells:all,faceCells:f.filter(x=>x.kind==='wallFace').reduce((n,x)=>n+x.length*x.face/2,0)};}

/* Alternative D: reserve the thickness inside the generation, before puzzles, enemies and rewards are planned. */
function reserve(d,root,accept,maxRows){const S=root.BMAdventureSpatialContract,G=root.BMAdventureMapGenerator;if(!d.generated||!d.spatial)return d;
 const r=expand(G.matrix(d),{accept,maxRows});if(!r.accepted.length)return d;
 const at=p=>r.map(p.x,p.y),portals=d.portals.map(p=>Object.freeze({...p,...at(p)})),start=d.spatial.spawn?S.pixel(at(d.spatial.spawn)):d.start,walls=root.BMAdventureGeometry.rectangles(r.matrix),exit=d.exit?at(d.exit):null;
 const next=S.attach({...d,lines:r.lines,portals:Object.freeze(portals),exit,start,walls},{spawn:!!d.spatial.spawn}),tiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0),first=next.spatial.geometryAnchors[0];
 return Object.freeze({...next,architecture:Object.freeze({baseLines:d.lines,accepted:r.accepted.length,stretch:r.stretch}),generation:Object.freeze({...d.generation,wallTiles:tiles,floorRatio:1-tiles/((d.columns-2)*(r.lines-2)),quality:root.BMAdventureGeometryQuality.analyze(r.matrix,first,exit?[exit.x,exit.y]:null)})});}
/* C: long partitions only, up to 4 rows. T: D with a ceiling of 6 rows, isolated blocks left as pillars. D: every front. */
const limits=Object.freeze({C:[long,4],T:[(f,m)=>f.length>=2||neighbours(m,f.x0,f.y)>0,6],D:[()=>true,Infinity]});
function installGeneration(root,mode){if(!limits[mode])return;const G=root.BMAdventureMapGenerator;root.BMAdventureMapGenerator=Object.freeze({...G,generate:(...a)=>reserve(G.generate(...a),root,...limits[mode])});}

/* Playable prototype: only the drawing of the terrain and the northern margin of the camera change. Collision, logical
 * matrix and draw order stay native: everything is painted below the characters, so no wall can hide one. */
function installGame(root,GridClass,mat=materials.referencia){
 const native=GridClass.prototype.desenhar,cache=new WeakMap(),sheets={};for(const [k,f] of [['insideA4','Inside_A4'],['dungeonC','dungeon c']]){sheets[k]=new Image();sheets[k].src='assets/'+f+'.png';}
 const V=root.BMAdventureViewport;root.BMAdventureViewport=Object.freeze({...V,camera(s){const v=V.area(s),m=s.map,top=EXT*m.SIZE;s.cameraX=V.axis(m.COLUMNS*m.SIZE,v.w,s.pc.x,v.x);s.cameraY=V.axis(m.LINES*m.SIZE+top,v.h,s.pc.y+top,v.y)-top;return true;}});
 GridClass.prototype.desenhar=function(ctx,scene){native.call(this,ctx,scene);if(!V.active(scene)||!sheets.insideA4.naturalWidth||!sheets.dungeonC.naturalWidth)return;
  const plain=(x,y)=>{const t=this.cells[x][y];return t.tipo===0&&!t.bmAbyssTerrain&&!root.BMAdventureLavaRuntime?.isDrainedCell(this,scene,x,y);};
  let sign='';for(let x=0;x<this.COLUMNS;x++)for(let y=0;y<this.LINES;y++)sign+=solid(this.cells[x][y].tipo)?'#':plain(x,y)?'.':'o';
  let c=cache.get(this);if(c?.sign!==sign){const m=Array.from({length:this.LINES},(_,y)=>Array.from({length:this.COLUMNS},(_,x)=>this.cells[x][y].tipo)),layer=classify(m),big=document.createElement('canvas'),small=document.createElement('canvas');
   big.width=layer.w*48;big.height=(layer.h+EXT)*48;paint(big.getContext('2d'),layer,{...sheets,cenario:this.assets.img('cenario')},mat,{floorAt:plain});
   small.width=layer.w*this.SIZE;small.height=(layer.h+EXT)*this.SIZE;const g=small.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(big,0,0,small.width,small.height);cache.set(this,c={sign,small});}
  ctx.drawImage(c.small,-scene.cameraX,-EXT*this.SIZE-scene.cameraY);for(let x=0;x<this.COLUMNS;x++)for(let y=0;y<this.LINES;y++)if(this.cells[x][y].tipo===0)root.BMAdventureSokobanFloor?.draw(this,ctx,scene,x,y);};}

return Object.freeze({FULL,EXT,installGame,installGeneration,limits,solid,fronts,classify,expand,rigidRects,variants,materials,paint,measure,long});});
