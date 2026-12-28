'use strict';
// 15I.2 laboratory: the expansion must keep the topology of real generated geometry, and the drawing must stay on wall cells.
const assert=require('node:assert/strict'),L=require('../../architecture-lab.js'),G=require('../../model/AdventureMapGenerator');
const span=(m,x,y,a,b)=>{let n=1;for(const s of [1,-1])for(let k=1;m[y+b*k*s]?.[x+a*k*s]!==undefined&&!L.solid(m[y+b*k*s][x+a*k*s]);k++)n++;return n;};
let maps=0;
for(const algorithm of ['bsp','cellular','random-walk'])for(let seed=0;seed<12;seed++){
 const d=G.generate({id:'lab',columns:20,lines:20,start:{x:48,y:48},exit:{x:9,y:18},walls:[]},seed,algorithm),m=G.matrix(d);
 for(const [accept,maxRows] of Object.values(L.limits)){const r=L.expand(m,{accept,maxRows});maps++;
  assert.deepEqual(L.expand(m,{accept,maxRows}).matrix,r.matrix,'deterministic');
  assert(G.connected(r.matrix),'connected');assert(r.lines-m.length<=maxRows,'row ceiling');
  for(let y=1;y<m.length-1;y++)for(let x=1;x<m[0].length-1;x++)if(m[y][x]===0){const p=r.map(x,y);assert.equal(r.matrix[p.y][p.x],0);
   assert.equal(span(r.matrix,p.x,p.y,1,0),span(m,x,y,1,0),'same width');assert(span(r.matrix,p.x,p.y,0,1)>=span(m,x,y,0,1),'never shorter');}
  assert.equal(r.map(9,18).y,r.lines-2,'a southern portal stays on the southern limit');
  if(maxRows===Infinity)assert(L.fronts(r.matrix).every(f=>f.depth>=L.FULL),'full reserve leaves no thin front');
  const k=L.classify(r.matrix);for(let y=0;y<r.lines;y++)for(let x=0;x<m[0].length;x++)for(const j of [0,1])for(const i of [0,1])
   assert.equal(k.kind[(y+L.EXT)*2+j][x*2+i]!=='floor',L.solid(r.matrix[y][x]),'drawn wall equals logical wall');}
}
// A rigid rectangle keeps its rows; the wall that would need to break it is refused instead.
const m=['#######','#.....#','#.###.#','#.....#','#######'].map(r=>[...r].map(c=>c==='#'?6:0)),r=L.expand(m,{rigid:[{x:1,y:1,w:5,h:3}]});
assert.deepEqual(r.matrix,m);assert.equal(r.refused[0].reason,'área rígida');
console.log(`architecture-lab: ${maps} expansions ok`);
