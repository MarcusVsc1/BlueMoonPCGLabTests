'use strict';
/* MirrorGenerator: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorGenerator = factory(root.MirrorSolver, root.MirrorOptics, root.MirrorAccessValidator);
})(globalThis, function(solver,runtime,{analyzeAccess}) {
// 3C: levels, false chains, access and difficulty; constructive randomized paths, followed by exhaustive optical and BFS certification.
const D=[[0,1],[-1,0],[1,0],[0,-1]];
const PROFILES=Object.freeze({n1:{branches:1,turns:[2,3],decoys:[0,0],minHits:2,maxHits:8},n2:{branches:1,turns:[3,4],decoys:[0,1],minHits:4,maxHits:12},n3:{branches:2,turns:[1,3],decoys:[1,2],minHits:5,maxHits:16},n4:{branches:2,turns:[2,3],decoys:[2,3],minHits:7,maxHits:20}});
const key=([x,y])=>`${x},${y}`,add=([x,y],d)=>[x+D[d][0],y+D[d][1]],perp=d=>[0,3].includes(d)?[1,2]:[0,3];
const orientation=(i,o)=>[0,1,2,3].find(k=>runtime.reflected(k,i)===o);
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function candidate(random,p,room){const W=room.width,H=room.height,inside=([x,y])=>x>0&&x<W-1&&y>0&&y<H-1,nearPortal=([x,y])=>room.portals.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))<=1)||(room.rewardPixel?Math.abs(room.rewardPixel[0]-(x*32+16))<24&&Math.abs(room.rewardPixel[1]-(y*32+16))<24:room.reward&&Math.max(Math.abs(room.reward[0]-x),Math.abs(room.reward[1]-y))<=0);const open=new Set(room.openings.map(key));const pick=a=>a[Math.floor(random()*a.length)],int=(a,b)=>a+Math.floor(random()*(b-a+1));
 const side=int(0,3),em=side===0?[int(1,W-2),0,0,.4]:side===3?[int(1,W-2),H-1,3,.4]:side===2?[0,int(1,H-2),2,.4]:[W-1,int(1,H-2),1,.4];
 if(open.has(key(em)))return null;const mirrors=[],receivers=[],used=new Set([key(em)]),pathCells=new Set(),useful=[];
 function ray(from,d){const a=[];let q=add(from,d);while(inside(q)){a.push(q);q=add(q,d);}return {cells:a,end:q};}
 function spaced(q){return !nearPortal(q)&&mirrors.every(m=>Math.max(Math.abs(q[0]-m[0]),Math.abs(q[1]-m[1]))>=2);}
 function addMirror(q){const i=mirrors.length;mirrors.push([...q,int(0,3)]);used.add(key(q));return i;}
 function walk(from,d,turns,steps){const r=ray(from,d);if(!turns){if(r.cells.some(q=>used.has(key(q)))||used.has(key(r.end))||open.has(key(r.end))||r.cells.some(q=>pathCells.has(key(q))))return false;for(const q of r.cells)pathCells.add(key(q));used.add(key(r.end));receivers.push(r.end);useful.push(steps);return true;}
  const opts=r.cells.filter((q,i)=>i>=1&&spaced(q)&&!used.has(key(q))&&!r.cells.slice(0,i+1).some(c=>used.has(key(c))||pathCells.has(key(c))));if(!opts.length)return false;
  const q=pick(opts),out=pick(perp(d)),i=addMirror(q);for(const cell of r.cells.slice(0,r.cells.findIndex(c=>key(c)===key(q))+1))pathCells.add(key(cell));
  return walk(q,out,turns-1,[...steps,{index:i,orientation:orientation(d,out),incoming:d,outgoing:out}]);
 }
 if(p.branches===1){if(!walk(em,em[2],int(...p.turns),[]))return null;}
 else{const r=ray(em,em[2]),opts=r.cells.filter((q,i)=>i>=1&&i<r.cells.length-1&&spaced(q));if(!opts.length)return null;const q=pick(opts),i=addMirror(q);for(const c of r.cells.slice(0,r.cells.findIndex(c=>key(c)===key(q))+1))pathCells.add(key(c));for(const out of perp(em[2]))if(!walk(q,out,int(...p.turns),[{index:i,orientation:orientation(em[2],out),incoming:em[2],outgoing:out}]))return null;}
 const count=int(...p.decoys);if(mirrors.length+count>8||p.branches===2&&mirrors.length<(p===PROFILES.n4?5:4))return null;
 const decoyIndices=[];
 if(count){const options=[];for(const steps of useful)for(const s of steps){const q=mirrors[s.index],other=perp(s.incoming).find(d=>d!==s.outgoing);if(useful.some(u=>u.some(v=>v.index===s.index&&v.outgoing===other)))continue;options.push({q,d:other});}
  if(!options.length)return null;let {q,d}=pick(options);for(let n=0;n<count;n++){const r=ray(q,d),cells=[];for(const cell of r.cells){if(used.has(key(cell))||pathCells.has(key(cell)))break;cells.push(cell);}const opts=cells.filter(cell=>spaced(cell));if(!opts.length)return null;const next=pick(opts);for(const cell of cells.slice(0,cells.findIndex(c=>key(c)===key(next))+1))pathCells.add(key(cell));decoyIndices.push(addMirror(next));q=next;d=pick(perp(d));}
 }
 return {width:W,height:H,emitters:[em],mirrors,receivers,construction:useful,decoyIndices};
}
// Bounded randomized backtracking. Undo only the failed segment, not the whole layout.
function backtrackingCandidate(random,p,room,budget=1800){
 const W=room.width,H=room.height,inside=([x,y])=>x>0&&x<W-1&&y>0&&y<H-1,open=new Set(room.openings.map(key));
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const near=([x,y])=>room.portals.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))<=1)||(room.rewardPixel?Math.abs(room.rewardPixel[0]-(x*32+16))<24&&Math.abs(room.rewardPixel[1]-(y*32+16))<24:room.reward&&key(room.reward)===key([x,y]));
 const mirrors=[],receivers=[],used=new Set(),pathCells=new Set(),useful=[],decoyIndices=[];
 const ray=(from,d)=>{let q=add(from,d),cells=[];while(inside(q)){if(used.has(key(q))||pathCells.has(key(q)))return {cells,end:null};cells.push(q);q=add(q,d);}return {cells,end:used.has(key(q))||open.has(key(q))?null:q};};
 const spaced=q=>!near(q)&&mirrors.every(m=>Math.max(Math.abs(q[0]-m[0]),Math.abs(q[1]-m[1]))>=2);
 const mark=(cells)=>{for(const c of cells)pathCells.add(key(c));};const unmark=cells=>{for(const c of cells)pathCells.delete(key(c));};
 const push=q=>{const i=mirrors.length;mirrors.push([...q,Math.floor(random()*4)]);used.add(key(q));return i;};const pop=q=>{mirrors.pop();used.delete(key(q));};
 const step=(i,d,out)=>({index:i,orientation:orientation(d,out),incoming:d,outgoing:out});
 let em=null,nodes=0,limited=false;
 function tick(){if(++nodes>budget){limited=true;return false;}return true;}
 function decoy(q,d,left){if(!left)return true;if(!tick())return false;const r=ray(q,d);for(const next of shuffle(r.cells.filter(spaced))){const cells=r.cells.slice(0,r.cells.indexOf(next)+1);mark(cells);decoyIndices.push(push(next));for(const out of shuffle(perp(d)))if(decoy(next,out,left-1))return true;decoyIndices.pop();pop(next);unmark(cells);if(limited)return false;}return false;}
 function falseChain(count){const opts=[];for(const steps of useful)for(const s of steps){const other=perp(s.incoming).find(d=>d!==s.outgoing);if(!useful.some(u=>u.some(v=>v.index===s.index&&v.outgoing===other)))opts.push([mirrors[s.index],other]);}for(const [q,d] of shuffle(opts))if(decoy(q,d,count))return true;return false;}
 function walk(from,d,turns,steps,done){if(!tick())return false;const r=ray(from,d);if(!turns){if(!r.end)return false;mark(r.cells);used.add(key(r.end));receivers.push(r.end);useful.push(steps);if(done())return true;useful.pop();receivers.pop();used.delete(key(r.end));unmark(r.cells);return false;}
  for(const q of shuffle(r.cells.filter((v,i)=>i>=1&&spaced(v)))){const cells=r.cells.slice(0,r.cells.indexOf(q)+1);mark(cells);const i=push(q);for(const out of shuffle(perp(d)))if(walk(q,out,turns-1,[...steps,step(i,d,out)],done))return true;pop(q);unmark(cells);if(limited)return false;}return false;}
 const combos=[];for(let a=p.turns[0];a<=p.turns[1];a++)for(let b=p.turns[0];b<=p.turns[1];b++)for(let c=p.decoys[0];c<=p.decoys[1];c++){const n=1+a+b;if(n+c<=8&&n>=(p===PROFILES.n4?5:4))combos.push([a,b,c]);}
 // Prefer 5 useful + 3 decoys for N4: score >=74 at the existing rotation minimum.
 shuffle(combos);if(p===PROFILES.n4)combos.sort((a,b)=>Number(b[2]===3)-Number(a[2]===3));
 const emitters=[];for(let x=1;x<W-1;x++){emitters.push([x,0,0,.4],[x,H-1,3,.4]);}for(let y=1;y<H-1;y++){emitters.push([0,y,2,.4],[W-1,y,1,.4]);}
 for(const e of shuffle(emitters.filter(e=>!open.has(key(e))))){em=e;used.add(key(em));const r=ray(em,em[2]);for(const q of shuffle(r.cells.filter((v,i)=>i>=1&&i<r.cells.length-1&&spaced(v)))){const cells=r.cells.slice(0,r.cells.indexOf(q)+1);mark(cells);const i=push(q),dirs=perp(em[2]);for(const [a,b,c] of combos){if(walk(q,dirs[0],a,[step(i,em[2],dirs[0])],()=>walk(q,dirs[1],b,[step(i,em[2],dirs[1])],()=>falseChain(c))))return {raw:{width:W,height:H,emitters:[em],mirrors,receivers,construction:useful,decoyIndices},nodes,limited};if(limited)break;}pop(q);unmark(cells);if(limited)break;}used.delete(key(em));if(limited)break;}
 return {raw:null,nodes,limited};
}
// Necessary packing bound for Chebyshev spacing >=2: partition into 2x2 blocks.
// Try both offsets on each axis and retain the tightest bound. This never excludes a feasible placement.
function packingBound(room){let best=Infinity;for(let ox=0;ox<2;ox++)for(let oy=0;oy<2;oy++){const blocks=new Set();for(let x=1;x<room.width-1;x++)for(let y=1;y<room.height-1;y++){if(room.portals.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))<=1))continue;if(room.rewardPixel?Math.abs(room.rewardPixel[0]-(x*32+16))<24&&Math.abs(room.rewardPixel[1]-(y*32+16))<24:room.reward&&key(room.reward)===key([x,y]))continue;blocks.add(`${Math.floor((x+ox)/2)},${Math.floor((y+oy)/2)}`);}best=Math.min(best,blocks.size);}return best;}
// Enumerate optical configurations with memoization on visited orientations. Full enumeration is bounded by 4^8.
function certify(raw,profile,room,{maxStates=100000,compressed=false}={}){const p=PROFILES[profile];if(!p)throw Error('Perfil inválido');const c=solver.compile(raw),l=c.layout,n=l.mirrors.length,decoys=new Set(raw.decoyIndices||[]),useful=n-decoys.size;
 if(n>8||decoys.size<p.decoys[0]||decoys.size>p.decoys[1]||l.receivers.length!==p.branches)return {ok:false,reason:'profile-budget'};
 const firstOrientations=l.receivers.map(()=>new Set()),mins=l.receivers.map(()=>Infinity),hits=l.receivers.map(()=>0),required=l.receivers.map(()=>null),productive=new Set(),visited=new Set();let simultaneous=0,configurations=0,maxFalseDepth=0,distinctFalse=new Set(),cycles=0;
 function consume(o,e,weight){configurations+=weight;if(e.mask===(1<<l.receivers.length)-1)simultaneous+=weight;for(const t of e.traces){const ms=t.path.filter(v=>v.kind==='mirror'),ids=new Set(ms.map(m=>m.index));for(const m of ms)visited.add(m.index);if(t.reason==='cycle')cycles+=weight;if(t.receiver===null){const ds=[...ids].filter(i=>decoys.has(i));maxFalseDepth=Math.max(maxFalseDepth,ds.length);if(ds.length)distinctFalse.add(ms.map(m=>m.index+':'+m.outgoing).join(','));continue;}
 mins[t.receiver]=Math.min(mins[t.receiver],t.reflections);hits[t.receiver]+=weight;required[t.receiver]=required[t.receiver]===null?ids:new Set([...required[t.receiver]].filter(i=>ids.has(i)));const first=ms[0];if(first)firstOrientations[t.receiver].add(first.index+':'+o[first.index]);for(const m of ms)productive.add(m.index);}}
 // Exact partition of orientation space. A ray cannot depend on an unvisited mirror.
 // Split on the first unknown mirror encountered; when none is encountered all
 // 4^(unassigned) assignments share the same trace(s). Count with multiplicity.
 if(compressed){const o=Array(n).fill(0);function visit(assigned,depth){const e=c.evaluate(o);let next=-1;for(const t of e.traces){const m=t.path.find(v=>v.kind==='mirror'&&!(assigned&(1<<v.index)));if(m){next=m.index;break;}}if(next<0){consume(o,e,4**(n-depth));return;}for(let v=0;v<4;v++){o[next]=v;visit(assigned|(1<<next),depth+1);}o[next]=0;}visit(0,0);}else for(let k=0;k<4**n;k++){const o=Array.from({length:n},(_,i)=>(k>>(2*i))&3);consume(o,c.evaluate(o),1);}
 if(configurations!==4**n)throw Error('Partição óptica incompleta');
 if(mins.some((m,i)=>m<(raw.construction?.[i]?.length??2)))return {ok:false,reason:'optical-shortcut'};
 const mandatory=new Set(required.flatMap(s=>s?[...s]:[]));if(l.mirrors.some((_,i)=>!decoys.has(i)&&!mandatory.has(i)))return {ok:false,reason:'nonmandatory-useful'};
 if([...decoys].some(i=>!visited.has(i)||productive.has(i))||maxFalseDepth!==decoys.size)return {ok:false,reason:'invalid-decoy-chain'};
 if(cycles)return {ok:false,reason:'optical-cycle'};
 if(p.branches===2&&(simultaneous!==0||firstOrientations[0].size!==1||firstOrientations[1].size!==1||[...firstOrientations[0]][0].split(':')[0]!==[...firstOrientations[1]][0].split(':')[0]||[...firstOrientations[0]][0]===[...firstOrientations[1]][0]))return {ok:false,reason:'not-shared'};
 for(let i=0;i<(raw.construction||[]).length;i++){const o=l.mirrors.map(m=>m[2]);for(const s of raw.construction[i])o[s.index]=s.orientation;const t=c.trace(o,0);if(t.receiver!==i||t.reflections!==raw.construction[i].length)return {ok:false,reason:'construction-blocked'};}
 // Decoys provably never participate in a productive ray. Freeze their orientations in BFS; their rotations cannot improve the minimum.
 const result=solveUseful(raw,[...mandatory],maxStates);if(result.status!=='solved')return {ok:false,reason:result.status};if(result.steps[0].mask!==0)return {ok:false,reason:'initial-active'};if(result.rotations<p.minHits||result.rotations>p.maxHits)return {ok:false,reason:'rotations'};if(!solver.verify(raw,result))throw Error('Replay interno inválido');
 const shared=required.length>1?[...required[0]].filter(i=>required[1].has(i)):[];
 // Structural score, NOT calibrated to people; movements/exposure remain separate diagnostics.
 const score=4*useful+6*decoys.size+6*Math.max(0,maxFalseDepth-1)+12*(p.branches-1)+5*shared.length+result.rotations;
 const band={n1:[0,17],n2:[18,39],n3:[40,69],n4:[70,Infinity]}[profile];if(score<band[0]||score>band[1])return {ok:false,reason:'difficulty-band'};
 const access=analyzeAccess(raw,result,room);if(!access.ok)return {ok:false,reason:access.reason};
 return {ok:true,result,difficulty:{level:Number(profile.slice(1)),score,mandatory:useful,decoys:decoys.size,falseDepth:maxFalseDepth,falseTraces:distinctFalse.size,receivers:p.branches,shared:shared.length,rotations:result.rotations},access,certificate:{configurations,minReflections:mins,successfulConfigurations:hits,simultaneous,firstOrientations:firstOrientations.map(s=>[...s]),productiveMirrors:[...productive].sort((a,b)=>a-b),mandatoryByReceiver:required.map(s=>[...s].sort((a,b)=>a-b)),mandatoryMirrors:[...mandatory].sort((a,b)=>a-b),reachableDecoys:[...decoys],maxFalseDepth,cycles}};
}
function solveUseful(raw,indices,maxStates){const c=solver.compile(raw),l=c.layout,full=(1<<l.receivers.length)-1,initial=l.mirrors.map(m=>m[2]),cache=new Map();function evaluate(o){let k=o.join('');if(!cache.has(k))cache.set(k,c.evaluate(o));return cache.get(k);}const start={o:initial,m:evaluate(initial).mask,parent:-1,action:null,depth:0},queue=[start],seen=new Set([initial.join('')+':'+start.m]);let truncated=false;for(let head=0;head<queue.length;head++){const s=queue[head];if(s.m===full){const steps=[];for(let i=head;i>=0;i=queue[i].parent){const v=queue[i];steps.push({rotate:v.action,orientations:v.o,activeMask:v.m,...evaluate(v.o)});}return {status:'solved',rotations:s.depth,states:queue.length,expanded:head+1,configurations:cache.size,steps:steps.reverse()};}for(const i of indices){const o=s.o.slice();o[i]=(o[i]+1)%4;const m=s.m|evaluate(o).mask,k=o.join('')+':'+m;if(seen.has(k))continue;if(queue.length>=maxStates){truncated=true;continue;}seen.add(k);queue.push({o,m,parent:head,action:i,depth:s.depth+1});}}return {status:truncated?'limit':'unsolvable',rotations:null,steps:[]};}
function generate(seed,profile,room,{maxAttempts=1000,maxStates=100000,strategy='optimized'}={}){if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('Seed deve ser uint32');if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>1000)throw Error('maxAttempts inválido');const p=PROFILES[profile];if(!p)throw Error('Perfil inválido');const random=rng(seed),rejections={},advanced=profile==='n3'||profile==='n4',optimized=advanced&&strategy!=='legacy';let nodes=0,limited=0;
 if(optimized&&packingBound(room)<(profile==='n4'?7:5))return {status:'exhausted',seed,profile,attempt:0,reason:'packing-bound',rejections:{'packing-bound':1},search:{nodes,limited}};
 for(let attempt=1;attempt<=maxAttempts;attempt++){let raw;if(optimized){const r=backtrackingCandidate(random,p,room,profile==='n4'&&(room.width-2)*(room.height-2)<=36?20000:1800);raw=r.raw;nodes+=r.nodes;limited+=Number(r.limited);if(!raw&&!r.limited){rejections['geometry-exhaustive']=(rejections['geometry-exhaustive']||0)+1;return {status:'exhausted',seed,profile,attempt,reason:'geometry-exhaustive',rejections,search:{nodes,limited}};}}else raw=candidate(random,p,room);let checked=raw?certify(raw,profile,room,{maxStates,compressed:optimized}):{ok:false,reason:'geometry'};if(checked.ok){const {construction,decoyIndices,...layout}=raw;return {status:'generated',seed,profile,attempt,rejections,layout,construction,decoyIndices,...checked,...(optimized?{search:{nodes,limited}}:{})};}rejections[checked.reason]=(rejections[checked.reason]||0)+1;}return {status:'exhausted',seed,profile,attempt:maxAttempts,rejections,...(optimized?{search:{nodes,limited}}:{})};}
return {PROFILES,generate,packingBound,certify};
});
