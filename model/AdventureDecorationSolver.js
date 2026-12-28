/* BM_DECORATION_V1 — Hierarchical Semantic Wave Function Collapse, own implementation.
 * Pure and generic: no game, sprite, time or Math.random. After Alaka & Bidarra (FDG 2023):
 *  - tiles are the leaves of a DAG; abstract nodes "consist of" their children;
 *  - adjacency is declared on any node and compiled down to leaves;
 *  - collapse descends one level of the DAG at a time and propagates after each step;
 *  - cells may start already restricted ("painted") to an abstract node.
 * Choosing "empty" first means "no object starts here": the cell can still be covered by a neighbour's object and
 * is closed only at the end. Otherwise an object of n cells would need n lucky cells and large ones would vanish.
 * Domains are bitsets over leaves only: an abstract node is possible while any of its leaves is. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureDecorationSolver=api;})(globalThis,function(){'use strict';
const popcount=v=>{v-=v>>>1&0x55555555;v=(v&0x33333333)+(v>>>2&0x33333333);return Math.imul(v+(v>>>4)&0x0f0f0f0f,0x01010101)>>>24;};
function random(text){let n=2166136261;for(const c of String(text)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n>>>=0;
 return()=>{n=(n+0x6D2B79F5)>>>0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* taxonomy: {node:{child:weight}}; tiles: [{id,parents:{node:weight},initiative?,sockets?:{dir:[labels]},mirror?}]
 * directions: {dir:opposite}; rules: [{deny:[a,b],dirs?}]; `empty` is the tile that stands for "no decoration". */
function compile({taxonomy,tiles,directions,rules=[],root='root',empty='empty',mirrorDirection=null}){
 const fail=m=>{throw Error('Decoração: '+m);},names=[],index=new Map(),add=id=>{if(!index.has(id)){index.set(id,names.length);names.push(id);}return index.get(id);};
 const T=tiles.length,W=T+31>>>5,tileIndex=new Map();
 tiles.forEach((t,i)=>{if(tileIndex.has(t.id))fail('tile repetido '+t.id);tileIndex.set(t.id,i);add(t.id);});
 if(!tileIndex.has(empty))fail('sem estado vazio');
 for(const id of Object.keys(taxonomy)){if(tileIndex.has(id))fail('tile com filhos '+id);add(id);}
 const children=names.map(()=>[]);
 const link=(p,c,w)=>{if(!index.has(p)||p in taxonomy===false)fail('categoria inexistente '+p);if(!index.has(c))fail('referência inexistente '+c);if(!(w>=0))fail('peso inválido '+p+'>'+c);children[index.get(p)].push({node:index.get(c),weight:w});};
 for(const [p,kids] of Object.entries(taxonomy))for(const [c,w] of Object.entries(kids))link(p,c,w);
 for(const t of tiles)for(const [p,w] of Object.entries(t.parents||{}))link(p,t.id,w);
 // Leaves of every node; a grey mark on the stack is a cycle.
 const mask=names.map(()=>null),busy=new Set();
 function leaves(n){if(mask[n])return mask[n];if(busy.has(n))fail('ciclo na hierarquia em '+names[n]);busy.add(n);const m=new Uint32Array(W);if(n<T)m[n>>>5]|=1<<(n&31);for(const c of children[n]){const k=leaves(c.node);for(let w=0;w<W;w++)m[w]|=k[w];}busy.delete(n);return mask[n]=m;}
 names.forEach((_,n)=>leaves(n));
 const has=(m,t)=>(m[t>>>5]>>>(t&31)&1)===1,node=id=>index.has(id)?index.get(id):fail('nó inexistente '+id);
 const dirs=Object.keys(directions),D=dirs.length,opposite=dirs.map(d=>dirs.indexOf(directions[d]));
 if(opposite.some(o=>o<0))fail('direção sem oposta');
 const open=[''],sockets=tiles.map(t=>dirs.map(d=>t.sockets?.[d]||open));
 const mirrorAt=mirrorDirection===null?-1:dirs.indexOf(mirrorDirection),mirrored=tiles.map(t=>t.mirror?tileIndex.get(t.mirror)??fail('espelho inexistente '+t.mirror):-1);
 const allow=dirs.map((_,d)=>tiles.map((a,i)=>{const m=new Uint32Array(W);for(let j=0;j<T;j++){
  // The mirror link is a long-range pair: symmetric tiles must face their twin, the rest is free.
  const ok=d===mirrorAt?(mirrored[i]<0&&mirrored[j]<0||mirrored[i]===j&&mirrored[j]===i):sockets[i][d].some(s=>sockets[j][opposite[d]].includes(s));
  if(ok)m[j>>>5]|=1<<(j&31);}return m;}));
 // Rules written on categories reach every descendant leaf; parts joined by a socket keep their link.
 for(const r of rules){const [a,b]=r.deny.map(id=>mask[node(id)]);for(const name of r.dirs||dirs.filter((_,d)=>d!==mirrorAt)){const d=dirs.indexOf(name);if(d<0)fail('direção inexistente '+name);
  for(let i=0;i<T;i++)for(let j=0;j<T;j++){if(!(has(a,i)&&has(b,j)))continue;if(sockets[i][d]!==open&&!sockets[i][d].includes('')&&sockets[i][d].some(s=>sockets[j][opposite[d]].includes(s)))continue;
   allow[d][i][j>>>5]&=~(1<<(j&31));allow[opposite[d]][j][i>>>5]&=~(1<<(i&31));}}}
 return Object.freeze({mirrorName:mirrorDirection,names,index,tiles,tileIndex,children,mask,W,T,dirs,opposite,allow,node,root:node(root),empty:tileIndex.get(empty),
  leavesOf:id=>tiles.filter((_,t)=>has(mask[node(id)],t)).map(t=>t.id),isA:(n,c)=>{const a=mask[n],b=mask[c];for(let w=0;w<W;w++)if(a[w]&~b[w])return false;return true;},
  compatible:(d,a,b)=>has(allow[dirs.indexOf(d)][tileIndex.get(a)],tileIndex.get(b))});
}

/* topology: {count, links:[[dir,cell]...] per cell}
 * domains: per cell, array of tile ids; painted: per cell, starting node id (optional)
 * weigh(cell,nodeId): context multiplier; affinity: [{node,near,factor}]
 * spacing: [{node,radius}] with distance(a,b); limits: [{cells,node,max}]; groups: cells solved together, in order. */
function solve(k,{count,links},{domains,painted=[],weigh=()=>1,affinity=[],spacing=[],distance=null,limits=[],groups=null,seed='0',relax=null,maxBacktracks=48,maxSteps=20000,trace=null}){
 const {W,T,children,mask,allow,names}=k,A=new Uint32Array(count*W),size=new Uint16Array(count),level=new Int32Array(count).fill(k.root);
 const m={domains:0,collapses:0,refinements:0,passes:0,eliminations:0,propagations:0,contradictions:0,backtracks:0,restarts:0,fallbacks:0,steps:0};
 const has=(b,t)=>(b[t>>>5]>>>(t&31)&1)===1;
 // Distance and quotas act on anchors only: the other parts of an object follow by propagation.
 const anchors=id=>{const b=mask[k.node(id)].slice();k.tiles.forEach((t,i)=>{if(t.part)b[i>>>5]&=~(1<<(i&31));});return b;};
 const near=affinity.map(a=>({node:k.node(a.node),near:k.node(a.near),factor:a.factor})),space=spacing.map(s=>({mask:anchors(s.node),radius:s.radius}));
 const caps=limits.map(l=>({mask:anchors(l.node),cells:l.cells,inside:new Set(l.cells),max:l.max,used:0}));
  const entropy=new Float64Array(count).fill(NaN);
 let trail=[],queue=[],fixed=[],useOptional=true;const queued=new Uint8Array(count);
 // Leaves that do not start an object: "empty" and the secondary parts of larger ones.
 const passive=new Uint32Array(W);k.tiles.forEach((t,i)=>{if(i===k.empty||t.initiative===0)passive[i>>>5]|=1<<(i&31);});
 const starts=c=>{for(let w=0;w<W;w++)if(A[c*W+w]&~passive[w])return true;return false;};
 const count1=c=>{let n=0;for(let w=0;w<W;w++)n+=popcount(A[c*W+w]);return n;};
 const only=c=>{for(let w=0;w<W;w++)if(A[c*W+w])return w*32+31-Math.clz32(A[c*W+w]);return -1;};
 const intersects=(c,b)=>{for(let w=0;w<W;w++)if(A[c*W+w]&b[w])return true;return false;};
 function touch(c){entropy[c]=NaN;for(const [,j] of links[c])entropy[j]=NaN;}
 // The only way a domain shrinks. Every change is on the trail, so undo is exact.
 function keep(c,b,invert=false){let changed=false;for(let w=0;w<W;w++){const old=A[c*W+w],now=(invert?old&~b[w]:old&b[w])>>>0;if(old!==now){if(!changed)trail.push([0,c,A.slice(c*W,c*W+W),size[c],level[c]]);changed=true;A[c*W+w]=now;m.eliminations+=popcount(old^now);}}
  if(!changed)return true;size[c]=count1(c);touch(c);if(!queued[c]){queued[c]=1;queue.push(c);}if(size[c]===1){level[c]=only(c);fixed.push(c);}return size[c]>0;}
 function settle(c){ // Longer-range consequences of a decided object: minimum distance and quotas.
  const t=only(c);if(t===k.empty)return true;
  for(const s of space)if(has(s.mask,t))for(let j=0;j<count;j++)if(j!==c&&intersects(j,s.mask)&&distance(c,j)<=s.radius&&!keep(j,s.mask,true))return false;
  for(const l of caps)if(l.inside.has(c)&&has(l.mask,t)){trail.push([1,l]);if(++l.used>l.max)return false;if(l.used===l.max)for(const j of l.cells)if(size[j]>1&&intersects(j,l.mask)&&!keep(j,l.mask,true))return false;}
  return true;}
 function propagate(){const next=new Uint32Array(W);
  for(;;){if(fixed.length){if(!settle(fixed.shift()))return clear();continue;}if(!queue.length)return true;
   const c=queue.shift();queued[c]=0;m.propagations++;
   for(const [d,j] of links[c]){if(!size[j]||k.dirs[d]===k.mirrorName&&!useOptional)continue;next.fill(0);const table=allow[d];
    for(let w=0;w<W;w++){let bits=A[c*W+w];while(bits){const t=w*32+31-Math.clz32(bits);bits&=~(1<<(t&31));const row=table[t];for(let v=0;v<W;v++)next[v]|=row[v];}}
    if(!keep(j,next))return clear();}}}
 function clear(){for(const c of queue)queued[c]=0;queue=[];fixed=[];return false;}
 function undo(mark){while(trail.length>mark){const e=trail.pop();if(e[0]===1){e[1].used--;continue;}if(e[0]===2){level[e[1]]=e[2];touch(e[1]);continue;}A.set(e[2],e[1]*W);size[e[1]]=e[3];level[e[1]]=e[4];touch(e[1]);}}
 // Weight of a node in a cell: its context, or nothing when no descendant can start an object there. Only anchors
 // start objects, so each is decided once whatever its size; claimed cells just take the part that fits.
 function value(c,n){if(!intersects(c,mask[n])||n<T&&k.tiles[n].initiative===0)return 0;const v=weigh(c,names[n]);return v>0&&(n<T||children[n].some(e=>e.weight>0&&value(c,e.node)>0))?v:0;}
 // Options one level below the current node.
 function options(c){const out=[];let total=0;
  for(const e of children[level[c]]){if(!intersects(c,mask[e.node]))continue;let w=e.weight>0?e.weight*value(c,e.node):0;
   if(w>0&&useOptional)for(const a of near)if(k.isA(e.node,a.node)&&links[c].some(([,j])=>level[j]!==k.root&&k.isA(level[j],a.near)))w*=a.factor;
   out.push([e.node,w]);total+=w;}
  if(total<=0){for(const o of out)o[1]=1;total=out.length;}
  return {out,total};}
 // Cells whose only weighted option is "empty" wait: they are material for their neighbours' objects.
 function measure(c){const {out,total}=options(c);let h=0,positive=0;for(const [,w] of out)if(w>0){positive++;const p=w/total;h-=p*Math.log(p);}return positive===1&&size[c]>1&&has(A.subarray(c*W,c*W+W),k.empty)&&level[c]===k.root?Infinity:h;}
 function pick(cells){let best=-1,min=Infinity;for(const c of cells){if(size[c]===1)continue;if(Number.isNaN(entropy[c]))entropy[c]=measure(c);let h=entropy[c]===Infinity?1e6:entropy[c];
  // A cell already refined to a category finishes first: waiting would let others use up its quota.
  if(level[c]!==start[c])h-=1e3;
  const v=h+noise[c];if(v<min){min=v;best=c;}}return best;}
 const noise=new Float64Array(count),start=Int32Array.from({length:count},(_,c)=>painted[c]?k.node(painted[c]):k.root);
 function group(cells,attempt){const rng=random(seed+':'+attempt+':'+cells[0]);for(const c of cells)noise[c]=rng()*1e-3;const stack=[];let backtracks=0;
  for(;;){if(++m.steps>maxSteps)return false;const c=pick(cells);if(c<0)return true;
   const {out,total}=options(c);let r=rng()*total,choice=out[out.length-1][0];for(const [n,w] of out){r-=w;if(w>0&&r<0){choice=n;break;}}
   const mark=trail.length,pass=choice===k.empty&&starts(c),cut=pass?passive:mask[choice];stack.push({c,cut,mark});trail.push([2,c,level[c]]);if(!pass)level[c]=choice;touch(c);if(pass)m.passes++;else if(choice<T)m.collapses++;else m.refinements++;
   let ok=keep(c,cut)&&propagate();trace?.({cell:c,node:names[choice],ok,size:Array.from(size),level:Array.from(level,n=>names[n])});
   while(!ok){m.contradictions++;clear();const last=stack.pop();if(!last)return false;undo(last.mark);
    if(++backtracks>maxBacktracks)return false;m.backtracks++;
    // Only this branch is refuted; the exclusion belongs to the previous decision and is undone with it.
    ok=keep(last.c,last.cut,true)&&propagate();}}}
 const everything=[...Array(count).keys()],order=groups||[everything],failed=[];
 for(let c=0;c<count;c++){const b=new Uint32Array(W);for(const id of domains[c]){const t=k.tileIndex.get(id);if(t===undefined)throw Error('Decoração: tile inexistente '+id);b[t>>>5]|=1<<(t&31);}A.set(b,c*W);
  if(painted[c]){level[c]=k.node(painted[c]);for(let w=0;w<W;w++)A[c*W+w]&=mask[level[c]][w];}size[c]=count1(c);if(size[c]>1)m.domains++;else if(size[c]===1){level[c]=only(c);fixed.push(c);}queue.push(c);queued[c]=1;}
 // A cell painted with an impossible category goes back to "empty" instead of failing the map.
 const emptyMask=mask[k.empty];const blank=c=>{A.set(emptyMask,c*W);size[c]=1;level[c]=k.empty;touch(c);if(!queued[c]){queued[c]=1;queue.push(c);}};
 for(let c=0;c<count;c++)if(!size[c]){m.fallbacks++;blank(c);}
 const initial=propagate();if(!initial){m.contradictions++;m.fallbacks++;clear();for(let c=0;c<count;c++)blank(c);clear();failed.push(...order.keys());}
 if(initial)order.forEach((cells,g)=>{cells=[...cells];const mark=trail.length;
  for(let attempt=0;;attempt++){useOptional=attempt===0;if(group(cells,attempt))break;undo(mark);clear();
   if(attempt===0&&relax!==false&&m.steps<=maxSteps){m.restarts++;entropy.fill(NaN);continue;}
   // Safe end: this group stays undecorated. No socket crosses groups, so "empty" always fits.
   m.fallbacks++;failed.push(g);for(const c of cells)blank(c);useOptional=true;if(!propagate()){clear();}break;}
  useOptional=true;entropy.fill(NaN);});
 const result=Array.from({length:count},(_,c)=>size[c]===1?k.tiles[only(c)].id:k.tiles[k.empty].id);
 return {tiles:result,metrics:m,failed};
}
// Independent check of the final state: never trusts the solver's own bookkeeping.
function violations(k,{links},tiles,{optional=[]}={}){const out=[];links.forEach((l,c)=>{const a=k.tileIndex.get(tiles[c]);for(const [d,j] of l)if(!optional.includes(k.dirs[d])&&!((k.allow[d][a][k.tileIndex.get(tiles[j])>>>5]>>>(k.tileIndex.get(tiles[j])&31))&1))out.push({cell:c,neighbour:j,dir:k.dirs[d]});});return out;}
return Object.freeze({compile,solve,violations,random});});
