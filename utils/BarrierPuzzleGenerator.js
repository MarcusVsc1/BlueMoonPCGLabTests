/* Seeded geometry and certification. No runtime or agent dependencies. */
(function(root){'use strict';
const Solver=typeof module==='object'&&module.exports?require('./BarrierPuzzleSolver'):root.BarrierPuzzleSolver;
const key=p=>p[0]+','+p[1],clone=x=>JSON.parse(JSON.stringify(x));
function rng(seed){let a=2166136261;for(const c of String(seed)){a=Math.imul(a^c.charCodeAt(0),16777619);}return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296;};}
function generate({seed=1,w=10,h=10,topology='sequential',variant='complementary',mode='corner',maxAttempts=300,minToggles=2,entry=null,interiorGoal=false,exit=null}={}){
 if(![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||!['sequential','branched','interdependent'].includes(topology)||!['complementary','independent','crossed'].includes(variant)||!['corner','path'].includes(mode)||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>2000||!Number.isInteger(minToggles)||minToggles<1||minToggles>20)throw Error('Invalid generator options');
 if(entry!==null&&(!Array.isArray(entry)||entry.length!==2||!entry.every(Number.isInteger)||entry[0]<0||entry[1]<0||entry[0]>=w||entry[1]>=h||!(entry[0]===0||entry[0]===w-1||entry[1]===0||entry[1]===h-1)))throw Error('Invalid fixed entry');
 if(exit!==null&&(mode!=='path'||!entry||!Array.isArray(exit)||exit.length!==2||!exit.every(Number.isInteger)||exit[0]<0||exit[1]<0||exit[0]>=w||exit[1]>=h||!(exit[0]===0||exit[0]===w-1||exit[1]===0||exit[1]===h-1)||key(exit)===key(entry)))throw Error('Invalid fixed exit');
 const random=rng(seed),int=n=>Math.floor(random()*n),pick=a=>a[int(a.length)],shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=int(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
 if(topology==='branched'&&variant==='complementary')return {accepted:false,attempts:0,failures:{},reason:'Complementary single-entry branches cannot export a changed state through their own gate in this topology'};
 const failures={},fail=k=>{failures[k]=(failures[k]||0)+1;};
 function segments(n,count,min){const a=Array(count).fill(min);let left=n-(count-1)-min*count;if(left<0)return null;while(left--)a[int(count)]++;let start=0;return a.map(v=>{const s=[start,start+v-1];start+=v+1;return s;});}
 function candidate(){
  let nx,ny;if(topology==='sequential'){const horizontal=pick([true,false]);const n=horizontal?w:h;const count=2+int(Math.min(4,Math.floor((n+1)/2))-1);nx=horizontal?count:1;ny=horizontal?1:count;}else{nx=2;ny=2;if(w>=8&&int(2))nx=3;if(h>=8&&int(2))ny=3;}
  // Transverse dimensions must allow a two-tile opening. Strip width may be one.
  const xs=segments(w,nx,ny>1?2:1),ys=segments(h,ny,nx>1?2:1);if(!xs||!ys)return null;
  const rooms=[],owner=new Map();for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const cells=[];for(let y=ys[j][0];y<=ys[j][1];y++)for(let x=xs[i][0];x<=xs[i][1];x++){cells.push([x,y]);owner.set(key([x,y]),rooms.length);}rooms.push(cells);}
  const edges=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*nx+i;if(i+1<nx){const x=xs[i][1]+1,y=ys[j][0]+int(ys[j][1]-ys[j][0]);edges.push({a,b:a+1,cells:[[x,y],[x,y+1]]});}if(j+1<ny){const y=ys[j][1]+1,x=xs[i][0]+int(xs[i][1]-xs[i][0]);edges.push({a,b:a+nx,cells:[[x,y],[x+1,y]]});}}
  const parent=rooms.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i])),tree=[],rest=[];for(const e of shuffle(edges)){let a=find(e.a),b=find(e.b);if(a!==b){parent[a]=b;tree.push(e);}else rest.push(e);}
  const selected=topology==='interdependent'?tree.concat(shuffle(rest).slice(0,1+int(rest.length))):tree;
  if(topology==='interdependent'&&!rest.length)return null;
  const adj=rooms.map(()=>[]);for(const e of selected){adj[e.a].push(e.b);adj[e.b].push(e.a);}
  const boundary=p=>p[0]===0||p[0]===w-1||p[1]===0||p[1]===h-1;
  const sides=shuffle([0,1,2,3]),side=p=>[p[0]===0,p[0]===w-1,p[1]===0,p[1]===h-1];
  let start,end,a,b;for(const k of sides){const left=shuffle(rooms.flat().filter(p=>side(p)[k]&&(!entry||key(p)===key(entry))));for(const p of left){const aa=owner.get(key(p));let opts=rooms.flat().filter(q=>owner.get(key(q))!==aa&&(mode==='path'?(exit?key(q)===key(exit):side(q)[k^1]):interiorGoal?!boundary(q):boundary(q)));if(topology==='sequential')opts=opts.filter(q=>adj[owner.get(key(q))].length===1&&adj[aa].length===1);if(topology==='branched')opts=opts.filter(q=>{const bb=owner.get(key(q));return adj[aa].length>1||adj[bb].length>1||adj.some(v=>v.length>2);});if(opts.length){start=p;end=pick(opts);a=aa;b=owner.get(key(end));break;}}if(start)break;}if(!start)return null;
  const groups=variant==='complementary'?2:variant==='crossed'?3:2+int(2),full=(1<<groups)-1;if(selected.length<groups)return null;
  let initialMask=variant==='complementary'?pick([1,2]):variant==='independent'?full:1+int(full);
  const barriers=[],gates=[];const labels=shuffle(Array.from({length:groups},(_,i)=>i));for(const [i,e] of selected.entries()){const g=i<groups?labels[i]:int(groups);gates.push({cells:e.cells.map(p=>[...p]),group:g,regions:[e.a,e.b]});for(const p of e.cells)barriers.push([...p,g]);}
  const gateKeys=new Set(barriers.map(key)),walls=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!owner.has(key([x,y]))&&!gateKeys.has(key([x,y])))walls.push([x,y]);
  const switches=[];const masks=variant==='complementary'?[3]:variant==='independent'?Array.from({length:groups},(_,i)=>1<<i):[3,5,6];
  const occupied=new Set([key(start),key(end)]);
  function add(r,bits){const free=rooms[r].filter(p=>!occupied.has(key(p)));if(!free.length)return false;const p=pick(free);occupied.add(key(p));switches.push([...p,bits]);return true;}
  if(topology==='sequential'){
   // Construct a witness along the chain; reverse entrance gets its own control if needed.
   let cur=a,prev=-1,mask=initialMask;while(cur!==b){const next=adj[cur].find(v=>v!==prev);if(next===undefined)return null;const gate=gates.find(g=>g.regions.includes(cur)&&g.regions.includes(next));const bit=1<<gate.group;
    if(variant==='complementary'||variant==='independent'){const toggle=variant==='complementary'?3:bit;if(mask&bit){if(!add(cur,toggle))return null;mask^=toggle;}if(mode==='path'&&!switches.some(s=>owner.get(key(s))===next&&s[2]===toggle))add(next,toggle);}
    else{add(cur,pick(masks.filter(m=>m&bit)));if(mode==='path')add(next,pick(masks.filter(m=>m&bit)));}
    prev=cur;cur=next;
   }
  }else{for(let i=0;i<rooms.length;i++){const count=1+Number(random()<.55);for(let j=0;j<count;j++)add(i,pick(masks));}}
  // Some switches in the sequence may be unnecessary, but only actual solver decides.
  if(!switches.length)return null;
  return {w,h,groups,initialMask,walls,barriers,switches,terminals:[start,end],mode,topology,variant,seed:String(seed),gates,regionCells:rooms,terminalRegions:[a,b]};
 }
 function branchEvidence(l,r){const adj=l.regionCells.map(()=>[]);for(const g of l.gates){const [a,b]=g.regions;adj[a].push(b);adj[b].push(a);}const [a,b]=l.terminalRegions,prev=new Map([[a,-1]]),q=[a];for(let i=0;i<q.length;i++)for(const v of adj[q[i]])if(!prev.has(v)){prev.set(v,q[i]);q.push(v);}const direct=new Set();for(let v=b;v!==-1;v=prev.get(v))direct.add(v);const cellRegion=new Map();l.regionCells.forEach((cells,i)=>cells.forEach(p=>cellRegion.set(key(p),i)));const off=l.switches.map(s=>!direct.has(cellRegion.get(key(s))));if(!r.directions.some(d=>d.solution.some(e=>e.action==='toggle'&&off[e.switchId])))return false;const stripped={...l,switches:l.switches.filter((_,i)=>!off[i])},z=Solver.solve(stripped,{diagnostics:false});return z.directions.some((d,i)=>!d.solvable||d.minToggles>r.directions[i].minToggles);}
 for(let attempt=1;attempt<=maxAttempts;attempt++){let l=candidate();if(!l){fail('geometry');continue;}let r=Solver.solve(l,{diagnostics:false});if(!r.certified){fail(r.bypass?'bypass':'unsafe');continue;}if(r.directions.some(d=>d.minToggles<minToggles)){fail('minimum');continue;}if(topology==='branched'&&!branchEvidence(l,r)){fail('noBranchWitness');continue;}
  r=Solver.solve(l);if(r.groups.some(g=>g.noBarrier||g.noReachableGraphEffect||!g.controlledBy.length||!g.onSomeOptimalRoute)){fail('irrelevantGroup');continue;}
  // Remove exact equivalent switches only when all entry guarantees and topology survive.
  for(let j=l.switches.length-1;j>=0;j--){const s=r.switches[j];if(!s||!s.coveredByAlternativeInEveryUsefulEntry||!s.dispensableAcrossCertifiedEntries)continue;const alt={...l,switches:l.switches.filter((_,i)=>i!==j)},z=Solver.solve(alt);if(z.certified&&z.directions.every((d,i)=>d.minToggles===r.directions[i].minToggles)&&z.groups.every(g=>!g.noReachableGraphEffect&&g.controlledBy.length&&g.onSomeOptimalRoute)&&(topology!=='branched'||branchEvidence(alt,z))){l=alt;r=z;}}
  l.name=`${topology} / ${variant}`;l.description=`Seed ${seed} — ${w}x${h} — ${r.directions.map(d=>d.minToggles).join('/')} acionamentos mínimos`;
  return {accepted:true,attempts:attempt,failures,layout:l,certificate:r};
 }
 return {accepted:false,attempts:maxAttempts,failures,reason:'No certified layout within attempt budget'};
}
const api={generate};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleGenerator=api;
})(typeof globalThis==='object'?globalThis:this);
