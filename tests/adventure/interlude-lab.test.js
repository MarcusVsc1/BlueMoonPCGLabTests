'use strict';
// 15K.1A laboratory: every layout must be connected, symmetric and closed over the void, and nothing of it may reach the game.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),L=require('../../interlude-lab.js'),root=path.join(__dirname,'../..');
const {CELL,COLS,ROWS}=L;let n=0;
for(const Layout of ['A','B','C'])for(const Portals of ['1','2'])for(const Portal of Object.keys(L.options.Portal.values)){n++;
 const l=L.layout({...L.config(),Layout,Portals,Portal}),m=L.matrix(l),tag=[Layout,Portals,Portal].join();
 // Lyra's body is 12x12: walk it in steps of 4 px, as the collision of the game would allow.
 const free=(x,y)=>[-6,5.9].every(a=>[-6,5.9].every(b=>m[Math.floor((y+b)/CELL)]?.[Math.floor((x+a)/CELL)]===0));
 assert(free(l.start.x,l.start.y),'start '+tag);const seen=new Set([l.start.x+','+l.start.y]),todo=[[l.start.x,l.start.y]];
 while(todo.length){const [x,y]=todo.pop();for(const [a,b] of [[4,0],[-4,0],[0,4],[0,-4]]){const k=(x+a)+','+(y+b);if(!seen.has(k)&&free(x+a,y+b)){seen.add(k);todo.push([x+a,y+b]);}}}
 const reached=[...seen].map(k=>k.split(',').map(Number));
 assert.equal(l.portals.length,Number(Portals));for(const p of l.portals)assert(reached.some(([x,y])=>x>=p.zone.x&&x<=p.zone.x+p.zone.w&&y>=p.zone.y&&y<=p.zone.y+p.zone.h),'portal reachable '+tag);
 assert(reached.some(([x,y])=>Math.hypot(x-l.aion.x,y-l.aion.y)<30),'Aion reachable '+tag);
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){assert.equal(m[y][x]===0,l.grid[y][x]>0&&!l.solid.has(y*COLS+x));assert.equal(l.grid[y][x],l.grid[y][COLS-1-x],'symmetric '+tag);
  if(x<1||y<1||x>COLS-2||y>ROWS-2)assert.equal(m[y][x],L.VOID,'closed limits');}
 // No walkable cell is left unreachable (every free cell belongs to a visited position).
 const cells=new Set(reached.flatMap(([x,y])=>[-6,5.9].flatMap(a=>[-6,5.9].map(b=>Math.floor((y+b)/CELL)*COLS+Math.floor((x+a)/CELL)))));
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(m[y][x]===0)assert(cells.has(y*COLS+x),`isolated cell ${x},${y} ${tag}`);
 for(const kind of ['stone','cloud','hybrid']){const c=L.clouds(l,kind);for(const shape of [c.walk,c.skirt])if(shape)for(let y=-1;y<=ROWS;y++)for(let x=-1;x<=COLS;x++)if(shape(x,y)){const [a,b]=L.quadrant(shape,x,y);assert(a>=0&&a<=72&&b>=0&&b<=120,'inside the A2 block');}
  if(c.walk)for(const b of l.bridges)for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)assert(c.walk(x,y),'cloud under every step');}}
// Autotile: outer corner, edge, inner corner and centre.
const box=(x,y)=>x>=0&&x<6&&y>=0&&y<6,notch=(x,y)=>box(x,y)&&!(x<2&&y<2);
assert.deepEqual(L.quadrant(box,0,0),[0,48]);assert.deepEqual(L.quadrant(box,5,5),[72,120]);assert.deepEqual(L.quadrant(box,2,2),[24,72]);assert.deepEqual(L.quadrant(notch,2,2),[48,0]);
// Ambient: functions of time only.
for(let t=0;t<40;t+=.37){assert(L.levitation(t)>=0&&L.levitation(t)<=3);for(let i=0;i<20;i++){assert.deepEqual(L.mote(i,t),L.mote(i,t));assert(L.mote(i,t).alpha>=-1e-9&&L.mote(i,t).alpha<=.6);const s=L.star(i,t);assert(s.alpha>0&&s.alpha<1&&Math.hypot(s.x-430,s.y-183)>=114,'no star over the moon');}}
// Parameters: unknown values fall back to the recommendation.
assert.equal(L.config('?bmInterludeLayout=Z').Layout,'C');assert.equal(L.config('?bmInterludeHud=0').Hud,'0');
assert(Object.values(L.files).every(f=>fs.existsSync(path.join(root,'assets',f))),'art exists');
assert(!/interlude-lab/.test(fs.readFileSync(path.join(root,'index.html'),'utf8')),'the game does not load the laboratory');
console.log(`interlude-lab: ${n} compositions ok`);
