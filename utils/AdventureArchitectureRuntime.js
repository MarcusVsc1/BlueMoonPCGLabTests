/* BM_ARCHITECTURE_V1 — draws the architectural surfaces of the Adventure below everything else. One cached canvas per map,
 * repainted only around the walls that changed. Looks only: cells, collision and draw order stay native. */
(function(root){'use strict';
const A=root.BMAdventureArchitecture,CELL=48,Q=24; // source pixels per cell and per quadrant
/* Materials belong to the phase, never to the geometric identity. top: A4 ring of 96x144; face: 96x96, two cells high;
 * floor: seamless 48x48. A phase without materials keeps the native terrain. */
const themes=Object.freeze({fortaleza:Object.freeze({sheet:'adventureArchitectureFortress',top:Object.freeze([480,0]),face:Object.freeze([480,144]),floor:Object.freeze([24,72])})});
const SHADOW='rgba(10,12,20,.42)';
/* The preparation room is the same for every phase; without a theme of its own a phase borrows the first one there. */
const room=s=>root.BMAdventureAntechamberRuntime?.room(s)??root.BMAdventureBossRuntime?.room(s)??null;
function material(s){const run=s?._bmAdventure;return s?._bmMode==='adventure'&&run&&s.stageIndex===run.stageIndex&&(run.mapIndex>=0||room(s))?themes[root.BMAdventureCampaign.themeOf(run)]??(room(s)?themes.fortaleza:null):null;}
const margin=s=>s.map&&(material(s)||root.BMAdventureCavernRuntime?.holds(s))?A.NORTH*s.map.SIZE:0;
function sheet(s,mat){const img=s.assets?.img(mat.sheet);return img&&img.complete!==false&&(img.naturalWidth??img.width)>0?img:null;}

/* Paints the cells x0..x1, y0..y1 (y from -NORTH) with the corner (x0,y0) at the origin of c. */
function paint(c,layer,img,mat,{x0,y0,x1,y1}){
 const {kind}=layer,at=(i,j)=>kind[j]?.[i],top=(i,j)=>{const k=at(i,j);return k==='wallTop'||k==='void'||k===undefined&&layer.endless;},wall=(i,j)=>{const k=at(i,j);return k!==undefined&&k!=='floor';};
 const ox=x0*2,oy=(y0+A.NORTH)*2,put=([x,y],sx,sy,i,j,h=Q,dy=0)=>c.drawImage(img,x+sx,y+sy,Q,h,(i-ox)*Q,(j-oy)*Q+dy,Q,h),fill=(style,i,j)=>{c.fillStyle=style;c.fillRect((i-ox)*Q,(j-oy)*Q,Q,Q);};
 c.imageSmoothingEnabled=false;
 for(let j=oy;j<(y1+A.NORTH+1)*2;j++)for(let i=ox;i<(x1+1)*2;i++){const k=at(i,j);
  if(k==='void'){fill('#000',i,j);continue;}
  if(k==='floor'){put(mat.floor,i*Q%CELL,j*Q%CELL,i,j);if(!(i&1)&&wall(i-1,j)&&(wall(i-1,j-1)||!(j&1)))fill(SHADOW,i,j);continue;}
  if(k==='wallTop'){const n=top(i,j-1),s=top(i,j+1),e=top(i+1,j),w=top(i-1,j);
   if(n&&s&&e&&w){const [a,b]=[[0,0],[1,0],[0,1],[1,1]].find(([a,b])=>!top(i+a*2-1,j+b*2-1));put(mat.top,CELL+a*Q,b*Q,i,j);} // inner corner
   else put(mat.top,(!w?0:!e?3:1+(i&1))*Q,CELL+(!n?0:!s?3:1+(j&1))*Q,i,j);continue;}
  // Vertical surfaces: the row comes from the distance to the base, never from the ring of the closure.
  let base=0,rise=0;while(at(i,j+base+1)===k)base++;while(at(i,j-rise-1)===k)rise++;
  const size=base+rise+1,col=(!wall(i-1,j)?0:!wall(i+1,j)?3:1+(i&1))*Q;
  if(size===1){put(mat.face,col,0,i,j,Q/2);put(mat.face,col,CELL*2-Q/2,i,j,Q/2,Q/2);} // low wall: trim over baseboard
  else put(mat.face,col,(!rise?0:!base?3:2-rise%2)*Q,i,j);} // any height: trim, courses, baseboard
}

let scratch=null;
/* Paints a cell rectangle of the map canvas. One extra cell all around keeps the 48→32 filter identical to a full paint. */
function render(entry,img,r){
 const {layer,canvas,mat,size}=entry,p={x0:Math.max(0,r.x0-1),y0:Math.max(-A.NORTH,r.y0-1),x1:Math.min(layer.w-1,r.x1+1),y1:Math.min(layer.h-1,r.y1+1)},w=p.x1-p.x0+1,h=p.y1-p.y0+1;
 scratch??=root.document.createElement('canvas');if(scratch.width<w*CELL)scratch.width=w*CELL;if(scratch.height<h*CELL)scratch.height=h*CELL;
 paint(scratch.getContext('2d'),layer,img,mat,p);
 const c=canvas.getContext('2d');c.save();c.beginPath();c.rect(r.x0*size,(r.y0+A.NORTH)*size,(r.x1-r.x0+1)*size,(r.y1-r.y0+1)*size);c.clip();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(scratch,0,0,w*CELL,h*CELL,p.x0*size,(p.y0+A.NORTH)*size,w*size,h*size);c.restore();}

/* Cell rectangles whose look depends on a half cell that changed: one column around it, one face height above and below. */
function dirty(a,b){const boxes=[];
 for(let j=0;j<a.kind.length;j++)for(let i=0;i<a.w*2;i++)if(a.kind[j][i]!==b.kind[j][i]){
  let r={x0:Math.max(0,i-1>>1),x1:Math.min(a.w-1,i+1>>1),y0:Math.max(-A.NORTH,(j-4>>1)-A.NORTH),y1:Math.min(a.h-1,(j+4>>1)-A.NORTH)};
  for(let k=0;k<boxes.length;k++){const o=boxes[k];if(r.x0<=o.x1+1&&o.x0<=r.x1+1&&r.y0<=o.y1+1&&o.y0<=r.y1+1){r={x0:Math.min(r.x0,o.x0),x1:Math.max(r.x1,o.x1),y0:Math.min(r.y0,o.y0),y1:Math.max(r.y1,o.y1)};boxes.splice(k,1);k=-1;}}
  boxes.push(r);}
 return boxes;}

const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
/* Wall occupancy of the map; `open` lists wall cells to be read as already dissolved. */
function occupancy(map,open){const out=new Uint8Array(map.COLUMNS*map.LINES);for(let x=0,i=0;x<map.COLUMNS;x++)for(let y=0;y<map.LINES;y++,i++){const t=map.cells[x][y];if(A.solid(t.tipo)&&!open?.has(t))out[i]=1;}return out;}
const matrixOf=(map,walls)=>Array.from({length:map.LINES},(_,y)=>Array.from({length:map.COLUMNS},(_,x)=>walls[x*map.LINES+y]?6:0));
function build(map,walls,img,mat,maze,from,fixed){
 const layer=A.classify(matrixOf(map,walls),maze?[maze]:[],fixed),canvas=root.document.createElement('canvas'),size=map.SIZE,entry={walls,layer,canvas,mat,maze,size,paints:0};
 canvas.width=map.COLUMNS*size;canvas.height=(map.LINES+A.NORTH)*size;
 if(from)canvas.getContext('2d').drawImage(from.canvas,0,0);
 for(const r of from?dirty(from.layer,layer):[{x0:0,y0:-A.NORTH,x1:map.COLUMNS-1,y1:map.LINES-1}]){render(entry,img,r);entry.paints+=(r.x1-r.x0+1)*(r.y1-r.y0+1);}
 return entry;}

const entries=new WeakMap();
/* Draws the layer and tells Grid which cells are done. null: this scene keeps the native terrain. */
function begin(map,ctx,s,fades){
 if(root.BMAdventureCavernRuntime?.holds(s))return s.map===map?root.BMAdventureCavernRuntime.begin(map,ctx,s,fades):null; // a theme that paints its own ground
 const mat=material(s);if(!mat||s.map!==map)return null;const img=sheet(s,mat);if(!img)return null;
 // The gate is part of its wall: opening it changes the collision, never the masonry around it.
 const fixed=room(s);let e=entries.get(map);const walls=fixed?.walls??occupancy(map),maze=root.BMAdventureMazeRuntime?.record(s)?.plan.rect;
 if(!e||e.now.mat!==mat||e.now.maze!==maze)entries.set(map,e={now:build(map,walls,img,mat,maze,null,fixed??undefined),after:null});
 // A finished dissolution already has its picture; any other change repaints only its surroundings.
 else if(!same(e.now.walls,walls)){e.now=e.after&&same(e.after.walls,walls)?e.after:build(map,walls,img,mat,maze,e.now,fixed??undefined);e.after=null;}
 const x=-s.cameraX,y=-A.NORTH*map.SIZE-s.cameraY;let alpha=1;
 if(fades?.size){const after=occupancy(map,fades);if(!e.after||!same(e.after.walls,after))e.after=build(map,after,img,mat,maze,e.now);
  ctx.drawImage(e.after.canvas,x,y);alpha=Math.min(...fades.values());ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(e.now.canvas,x,y);ctx.restore();}
 else ctx.drawImage(e.now.canvas,x,y);
 const z=map.SIZE;
 return {covers(x,y){const t=map.cells[x][y];return A.solid(t.tipo)||t.tipo===A.BASE||t.tipo===0&&!t.bmAbyssTerrain&&!root.BMAdventureLavaRuntime?.isDrainedCell(map,s,x,y)&&!root.BMAdventureSokobanFloor?.contains(s,x,y);},
  wall(x,y){ctx.drawImage(e.now.canvas,x*z,(y+A.NORTH)*z,z,z,x*z-s.cameraX,y*z-s.cameraY,z,z);}};}
/* Floor art of the scene, for painters that compose their own terrain (abyss rim). */
function floor(s){const mat=material(s),img=mat&&sheet(s,mat);return img?{img,x:mat.floor[0],y:mat.floor[1],size:CELL}:null;}
/* Surfaces of the current map for decorators and diagnostics. */
const surfaces=s=>{const e=material(s)&&s.map?entries.get(s.map):null;return e?A.surfaces(e.now.layer):null;};
root.BMAdventureArchitectureRuntime=Object.freeze({themes,material,margin,begin,floor,surfaces,status:s=>{const e=s?.map&&entries.get(s.map);return e?{canvas:[e.now.canvas.width,e.now.canvas.height],paints:e.now.paints,dissolving:!!e.after}:null;}});
})(globalThis);
