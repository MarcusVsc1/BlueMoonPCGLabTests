/* BM_MIRROR_4B_BUNDLE */
(function(root){'use strict';
const modules=Object.create(null),cache=Object.create(null);
modules['./MirrorSolver']=function(module,exports,require){
'use strict';
// 3A: fixed-orientation, centered hostile projectiles; mirrors rotate only clockwise.
const runtime=require('./MagicProjectileLab');
const DIR=[[0,1],[-1,0],[1,0],[0,-1]], Z=32, SPEED=140, MUZZLE=12, RECEIVER_REACH=16;
function normalize(raw){
 const {width=13,height=10,emitters,mirrors,receivers}=raw;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<3||height<3||width>64||height>64)throw Error('Dimensões inválidas (3..64)');
 if(!Array.isArray(emitters)||emitters.length<1||emitters.length>16||!Array.isArray(mirrors)||mirrors.length>10||!Array.isArray(receivers)||receivers.length<1||receivers.length>12)throw Error('Limites: 1..16 emissores, 0..10 espelhos, 1..12 receptores');
 const occupied=new Set(); const boundary=(x,y)=>x===0||x===width-1||y===0||y===height-1;
 function cell(v,n,kind){if(!Array.isArray(v)||v.length<n||!v.slice(0,n).every(Number.isInteger))throw Error('Coordenada inválida: '+kind); const [x,y]=v,k=x+','+y;if(x<0||x>=width||y<0||y>=height||occupied.has(k))throw Error('Posição inválida ou sobreposta: '+kind+' '+k);occupied.add(k);return [x,y];}
 const e=emitters.map(v=>{const [x,y]=cell(v,3,'emissor'),d=v[2],step=DIR[d];if(!boundary(x,y)||!step||boundary(x+step[0],y+step[1])||x+step[0]<0||x+step[0]>=width||y+step[1]<0||y+step[1]>=height)throw Error('Emissor deve apontar para o interior a partir de uma parede não-canto');return [x,y,d];});
 const m=mirrors.map(v=>{const [x,y]=cell(v,3,'espelho');if(boundary(x,y)||!DIR[v[2]])throw Error('Espelho inválido');return [x,y,v[2]];});
 const r=receivers.map(v=>{const [x,y]=cell(v,2,'receptor');if(!boundary(x,y))throw Error('Receptor deve estar na parede');return [x,y];});
 return {width,height,emitters:e,mirrors:m,receivers:r};
}
function compile(raw){const l=normalize(raw),m=new Map(l.mirrors.map(([x,y],i)=>[x+','+y,i])),r=new Map(l.receivers.map(([x,y],i)=>[x+','+y,i]));
 function trace(orientations,emitterIndex){if(orientations.length!==l.mirrors.length||orientations.some(o=>!Number.isInteger(o)||o<0||o>3))throw Error('Orientações inválidas');let [x,y,d]=l.emitters[emitterIndex],distance=-MUZZLE,reflections=0;const path=[],seen=new Set();
  const finish=(reason,receiver=null)=>({reason,receiver,reflections,path});
  while(true){x+=DIR[d][0];y+=DIR[d][1];distance+=Z;const key=x+','+y;if(x<0||x>=l.width||y<0||y>=l.height)return finish(distance-Z/2>SPEED*runtime.LIMIT.age?'limit':'exit');
   if(r.has(key)){if(distance-RECEIVER_REACH>SPEED*runtime.LIMIT.age)return finish('limit');const i=r.get(key);path.push({kind:'receiver',index:i,x,y,d});return finish('receiver',i);}
   if(distance>SPEED*runtime.LIMIT.age)return finish('limit');
   if(m.has(key)){const i=m.get(key),out=runtime.reflected(orientations[i],d);path.push({kind:'mirror',index:i,x,y,incoming:d,outgoing:out});if(out===null)return finish('absorb');const k=i+':'+out;if(seen.has(k))return finish('cycle');if(reflections>=runtime.LIMIT.reflections)return finish('limit');seen.add(k);reflections++;d=out;}
  }
 }
 function evaluate(o){let mask=0;const traces=l.emitters.map((_,i)=>trace(o,i));for(const t of traces)if(t.receiver!==null)mask|=1<<t.receiver;return {mask,traces};}
 return {layout:l,trace,evaluate};
}
function solve(raw,{maxStates=200000}={}){if(!Number.isInteger(maxStates)||maxStates<1||maxStates>1000000)throw Error('maxStates inválido');const c=compile(raw),l=c.layout,full=(1<<l.receivers.length)-1,initial=l.mirrors.map(m=>m[2]),cache=new Map();
 function mask(o){const k=o.join('');if(!cache.has(k))cache.set(k,c.evaluate(o).mask);return cache.get(k);}
 function key(o,m){return o.join('')+':'+m;}
 const startMask=mask(initial),start={o:initial,m:startMask,parent:-1,action:null,depth:0},queue=[start],seen=new Set([key(initial,startMask)]);let truncated=false;
 for(let head=0;head<queue.length;head++){const s=queue[head];if(s.m===full){const steps=[];for(let i=head;i>=0;i=queue[i].parent){const v=queue[i];steps.push({rotate:v.action,orientations:v.o,activeMask:v.m,...c.evaluate(v.o)});}steps.reverse();return {status:'solved',rotations:s.depth,states:queue.length,expanded:head+1,configurations:cache.size,steps};}
  for(let i=0;i<s.o.length;i++){const o=s.o.slice();o[i]=(o[i]+1)%4;const m=s.m|mask(o),k=key(o,m);if(seen.has(k))continue;if(queue.length>=maxStates){truncated=true;continue;}seen.add(k);queue.push({o,m,parent:head,action:i,depth:s.depth+1});}
 }
 return {status:truncated?'limit':'unsolvable',rotations:null,states:queue.length,expanded:queue.length,configurations:cache.size,steps:[]};
}
function verify(raw,result){if(result.status!=='solved'||!Array.isArray(result.steps)||!result.steps.length)return false;const c=compile(raw),l=c.layout;let o=l.mirrors.map(m=>m[2]),active=0;
 for(let i=0;i<result.steps.length;i++){const s=result.steps[i];if(i===0){if(s.rotate!==null)return false;}else{if(!Number.isInteger(s.rotate)||s.rotate<0||s.rotate>=o.length)return false;o=o.slice();o[s.rotate]=(o[s.rotate]+1)%4;}active|=c.evaluate(o).mask;if(JSON.stringify(o)!==JSON.stringify(s.orientations)||active!==s.activeMask)return false;}
 return active===(1<<l.receivers.length)-1&&result.rotations===result.steps.length-1;
}
module.exports={normalize,compile,solve,verify};

};
modules['./MirrorAccess4A']=function(module,exports,require){
'use strict';
// Conservative, static geometric certificate for the 13x10 lab. Native sword fallback, not pixel masks.
const solver=require('./MirrorSolver');
const C=CollisionSystem;
const D=[[0,1],[-1,0],[1,0],[0,-1]],STEP=4, HALF=6;
const pos=([x,y])=>[x*32+16,y*32+16],key=(x,y)=>`${x},${y}`,overlap=(x,y,a,b,h)=>Math.abs(x-a)<h&&Math.abs(y-b)<h;
function analyzeAccess(raw,result,room){const portals=room.portals.map(pos);const l=solver.normalize(raw),ms=l.mirrors.map(pos),W=l.width*32,H=l.height*32;
 const map={SIZE:32,COLUMNS:l.width,LINES:l.height,cells:Array.from({length:l.width},(_,x)=>Array.from({length:l.height},(_,y)=>({tipo:x===0||y===0||x===l.width-1||y===l.height-1?9:-1})))};
 function clear(x,y){if(x-HALF<32||y-HALF<32||x+HALF>W-32||y+HALF>H-32)return false;return !ms.some(([a,b])=>overlap(x,y,a,b,17));}
 const nodes=new Map();for(let x=40;x<=W-40;x+=STEP)for(let y=40;y<=H-40;y+=STEP)if(clear(x,y))nodes.set(key(x,y),[x,y]);
 if(!nodes.size)return {ok:false,reason:'no-walkable-floor'};
 const nearest=(p,filter=()=>true)=>[...nodes.values()].filter(filter).sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0];
 const entry=portals[0];if(!entry||!nodes.has(key(...entry)))return {ok:false,reason:'blocked-entry'};
 function bfs(start){const q=[start],parent=new Map([[key(...start),null]]);for(let i=0;i<q.length;i++){const p=q[i];for(let [dx,dy] of D){const n=[p[0]+dx*STEP,p[1]+dy*STEP],k=key(...n);if(parent.has(k)||!nodes.has(k))continue;
 // Test the full movement using the native tile collision and midpoint obstacle clearance.
 const s={x:p[0],y:p[1],w:12,h:12,atravessa:0};if(Math.abs(C.axis(s,map,(dx||dy)*STEP,dx?'x':'y'))!==STEP||!clear((p[0]+n[0])/2,(p[1]+n[1])/2))continue;parent.set(k,p);q.push(n);}}return {q,parent};}
 const component=bfs(entry);if(component.q.length!==nodes.size)return {ok:false,reason:'disconnected-floor'};
 const poses=ms.map(([x,y],i)=>{const a=[];for(let d=0;d<4;d++)for(let offset of [20,24,28])for(let cross of [0,-4,4]){const [dx,dy]=D[d],p=[x-dx*offset+dy*cross,y-dy*offset+dx*cross];if(!component.parent.has(key(...p)))continue;const pc={x:p[0],y:p[1],w:12,h:12},s={pc,direcao:d,w:12,h:12,scene:{assets:{img:()=>({complete:true,naturalWidth:48,naturalHeight:48})}}};const saved=C.frameMask;C.frameMask=()=>null;try{C.swordPose(s);}finally{C.frameMask=saved;}
 const hit=ms.map(([a,b],j)=>s._swordBlade?.some(r=>C.overlaps(r,{x:a,y:b,w:22,h:22},false))?j:-1).filter(j=>j>=0);if(hit.length===1&&hit[0]===i)a.push({p,d});}return a;});
 if(poses.some(p=>!p.length))return {ok:false,reason:'unreachable-mirror'};
 const portalApproaches=portals;if(portalApproaches.some(p=>!component.parent.has(key(...p))))return {ok:false,reason:'unreachable-portal'};
 const reward=[];for(let y=1;y<l.height-1;y++)for(let x=1;x<l.width-1;x++){const p=room.rewardPixel||pos([x,y]);if(room.reward&&(room.reward[0]!==x||room.reward[1]!==y))continue;if([...ms,...l.receivers.map(pos),...l.emitters.map(pos),...portals].some(([a,b])=>overlap(...p,a,b,24)))continue;if(component.parent.has(key(...p)))reward.push({p,x,y,dist:(p[0]-W/2)**2+(p[1]-H/2)**2});}reward.sort((a,b)=>a.dist-b.dist||a.y-b.y||a.x-b.x);if(!reward.length)return {ok:false,reason:'unreachable-reward'};
 const c=solver.compile(l);function segments(o){const out=[];for(let i=0;i<l.emitters.length;i++){let p=pos(l.emitters[i]),d=l.emitters[i][2],stopped=false;const t=c.trace(o,i);for(const v of t.path){const q=pos([v.x,v.y]);out.push([p,q]);p=q;if(v.kind==='receiver'||v.outgoing===null){stopped=true;break;}d=v.outgoing;}if(!stopped){const [dx,dy]=D[d];out.push([p,[dx===1?W:dx===-1?0:p[0],dy===1?H:dy===-1?0:p[1]]]);}}return out;}
 // Spatial risk envelope: expanded centerline by projectile half width + assumed player half width.
 function exposed(p,segs){return segs.some(([a,b])=>p[0]>=Math.min(a[0],b[0])-12&&p[0]<=Math.max(a[0],b[0])+12&&p[1]>=Math.min(a[1],b[1])-12&&p[1]<=Math.max(a[1],b[1])+12);}
 let current=entry,walkPx=0,exposedPx=0,exposedAttacks=0;const actions=[];for(let i=1;i<result.steps.length;i++){const step=result.steps[i],segs=[...segments(result.steps[i-1].orientations),...segments(step.orientations)],search=bfs(current);let best=null;for(const pose of poses[step.rotate]){const trail=[];let p=pose.p;while(p){trail.push(p);p=search.parent.get(key(...p));}trail.reverse();const risk=trail.slice(1).filter(p=>exposed(p,segs)).length*STEP,standing=exposed(pose.p,segs),distance=(trail.length-1)*STEP,cost=distance+3*risk+Number(standing)*1000;if(!best||cost<best.cost)best={...pose,trail,distance,risk,standing,cost};}if(!best)return {ok:false,reason:'unreachable-action'};walkPx+=best.distance;exposedPx+=best.risk;exposedAttacks+=Number(best.standing);current=best.p;actions.push({mirror:step.rotate,position:best.p,direction:best.d,walkPx:best.distance,exposedPx:best.risk,exposedAttack:best.standing,trail:best.trail});}
 return {ok:true,model:'static 4px grid, 12x12 player, 22px mirror, entry tile centres, reserved mirror-free entrance neighbourhood, native fallback sword',entry,reachableNodes:component.q.length,mirrorPoses:poses.map(a=>a.length),portalApproaches,reward:reward[0].p,walkPx,exposedPx,exposedAttacks,actions};}
module.exports={analyzeAccess};

};
modules['./MirrorGenerator4A']=function(module,exports,require){
'use strict';
// 3C: levels, false chains, access and difficulty; constructive randomized paths, followed by exhaustive optical and BFS certification.
const solver=require('./MirrorSolver'),runtime=require('./MagicProjectileLab'),{analyzeAccess}=require('./MirrorAccess4A');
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
module.exports={PROFILES,generate,packingBound,certify};

};
modules['./MirrorRoomPlanner4A']=function(module,exports,require){
'use strict';
// Pure room adapter. Room inputs use WORLD tile coordinates, x horizontal/y vertical.
// No game mutation or reward/agent registration takes place in this stage.
const {generate}=require('./MirrorGenerator4A'),solver=require('./MirrorSolver');
const DIR=[[0,1],[-1,0],[1,0],[0,-1]];
const int=Number.isInteger, key=([x,y])=>`${x},${y}`;
function planRoom(room,{seed,level,maxAttempts=1000,maxStates=100000}={}){
 if(!room||typeof room!=='object'||!int(seed)||seed<0||seed>0xffffffff||!int(level)||level<1||level>4)throw Error('Sala, seed uint32 e nível 1–4 são obrigatórios');
 const reject=reason=>({status:'ineligible',reason,roomId:room.id??null,seed,level});
 if(room.role!=='aux'||room.hub!==false||room.occupied!==false)return reject('role-or-occupancy');
 const {x,y,width,height,entries,reward,rewardPixel}=room;
 if(![x,y,width,height].every(int)||width<5||height<5||width>10||height>10||x<1||y<1)return reject('room-dimensions');
 // Require explicit confirmation from future game adapter: entirely ordinary floor, rectangular, clear outside boundary except listed openings.
 if(room.geometryVerified!==true)return reject('unverified-room-geometry');
 if(!Array.isArray(entries)||!entries.length)return reject('missing-entries');
 const local=p=>[p.x-x+1,p.y-y+1],world=p=>[p[0]+x-1,p[1]+y-1],inside=([a,b])=>a>=1&&a<=width&&b>=1&&b<=height;
 const portals=[],openings=[];
 for(const e of entries){if(!e||![e.x,e.y,e.direction].every(int)||!DIR[e.direction])return reject('invalid-entry');const p=local(e),d=DIR[e.direction],q=[p[0]+d[0],p[1]+d[1]];if(!inside(p)||inside(q)||portals.some(v=>key(v)===key(p))||openings.some(v=>key(v)===key(q)))return reject('invalid-entry');portals.push(p);openings.push(q);}
 if(!reward||![reward.x,reward.y].every(int)||!inside(local(reward)))return reject('missing-or-invalid-reward');
 const r=local(reward);if(portals.some(p=>key(p)===key(r)))return reject('reward-on-entry');
 // Pixel coordinate relative to the outer boundary, not to the first floor tile.
 const exact=rewardPixel?[rewardPixel.x-(x-1)*32,rewardPixel.y-(y-1)*32]:null;
 if(exact&&(!exact.every(Number.isFinite)||exact[0]!== (width+2)*16||exact[1]!== (height+2)*16||Math.floor(exact[0]/32)!==r[0]||Math.floor(exact[1]/32)!==r[1]))return reject('invalid-reward-center');
 const result=generate(seed,'n'+level,{width:width+2,height:height+2,portals,openings,reward:r,rewardPixel:exact},{maxAttempts,maxStates});
 if(result.status!=='generated')return {...result,roomId:room.id??null,level};
 if(!solver.verify(result.layout,result.result))throw Error('Replay óptico inválido');
 const l=result.layout,translate=v=>[...world(v),...v.slice(2)];
 const worldLayout={origin:{x:x-1,y:y-1},width:l.width,height:l.height,emitters:l.emitters.map(translate),mirrors:l.mirrors.map(translate),receivers:l.receivers.map(translate),reward:[reward.x,reward.y],...(rewardPixel?{rewardPixel:[rewardPixel.x,rewardPixel.y]}:{})};
 const blocked=new Set(openings.map(key));if([...l.emitters,...l.receivers].some(v=>blocked.has(key(v))))throw Error('Objeto ocupa passagem');
 return {...result,roomId:room.id??null,level,worldLayout,entryTiles:entries.map(e=>[e.x,e.y]),status:'planned'};
}
module.exports={planRoom};

};
modules['./MirrorCombat4C2']=function(module,exports,require){
'use strict';
// Deterministic placement on native floor. Combat is complementary, never a guardian/drop.
const pools={2:['diabinho','caveira'],3:['diabinho','caveira','morcego'],4:['diabinho','caveira','morcego','ogro']};
function planCombat(descriptor,world,level,seed){
 if(level===1)return [];
 if(!pools[level])throw Error('Nível de combate inválido');
 const wanted=level===2?1:2,z=32,center=([x,y])=>[(x+.5)*z,(y+.5)*z],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const entry=descriptor.entries.map(e=>center([e.x,e.y])),reward=world.rewardPixel||center(world.reward),objects=[...world.mirrors,...world.emitters,...world.receivers].map(center);
 let state=(seed^0x84f2a531)>>>0;const rand=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^(state>>>15),1|state);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
 const candidates=[];for(let x=descriptor.x;x<descriptor.x+descriptor.width;x++)for(let y=descriptor.y;y<descriptor.y+descriptor.height;y++){
  const p=center([x,y]),fromEntry=Math.min(...entry.map(e=>dist(e,p)));
  if(fromEntry<64||dist(reward,p)<48||objects.some(o=>dist(o,p)<32))continue;
  candidates.push({x,y,p,score:fromEntry+rand()*48});
 }
 candidates.sort((a,b)=>b.score-a.score||a.x-b.x||a.y-b.y);
 const chosen=[];for(const c of candidates){if(chosen.every(v=>dist(center([v.x,v.y]),c.p)>=64)){chosen.push({x:c.x,y:c.y,type:pools[level][Math.floor(rand()*pools[level].length)]});if(chosen.length===wanted)break;}}
 // Do not downgrade the requested combat count or overlap the puzzle on tight rooms.
 return chosen.length===wanted?chosen:null;
}
module.exports={planCombat};

};
modules['./MirrorPuzzleAgent']=function(module,exports,require){
'use strict';
// 4B: explicit diagnostic override; not a ticket in the production lottery.
const {planRoom}=require('./MirrorRoomPlanner4A');
const runtime=require('./MagicProjectileLab');
const {planCombat}=require('./MirrorCombat4C2');
const D=[[0,1],[-1,0],[1,0],[0,-1]],key=p=>`${p.x},${p.y}`;
const donors=new Set(['SwitchAgent','FireballTrapAgent','IceRoomAgent','SpikeAgent','MirrorPuzzleAgent']);
const fail=reason=>({ok:false,reason});
function inspect(manager,room,map,scene,stage){
 const t=room.tag||{},item=t.collectible,w=room.roomWidth,h=room.roomHeight,b=room.cells?.[0];
 if(t.tipo!=='colecionável'||!donors.has(t.auxiliar)||!['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)||item?.props?.tipo!=='objeto'||item?.props?.subtipo!=='colecionavel'||item.onGet||room.bmPathSlot||room.bmAbyssPlan||room.restricoes?.length)return fail('protected-role');
 if(!b||![w,h,b.x,b.y].every(Number.isInteger)||Math.min(w,h)<5||Math.max(w,h)>10||room.cells.length!==w*h||new Set(room.cells.map(key)).size!==w*h||map.SIZE!==32)return fail('rectangle');
 const own=new Set(room.cells.map(key)),tile=(x,y)=>map.cells[x]?.[y],inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+w&&y<b.y+h;
 for(let x=b.x;x<b.x+w;x++)for(let y=b.y;y<b.y+h;y++)if(!own.has(`${x},${y}`)||tile(x,y)?.tipo!==0||tile(x,y)?.bmAbyssTerrain)return fail('non-plain');
 const edges=manager.mapGraph.getCorridorsFromRoom(room),terminals=room.terminalCells||[];
 // Exclusively a dead-end AuxAgent in this integration trial, never a transit challenge.
 if(manager.mapGraph.getNeighbors(room).length!==1||edges.length!==1||terminals.length!==1)return fail('not-dead-end');
 const e=edges[0],p=e.fromRoom===room.roomId?e.cells?.[0]:e.toRoom===room.roomId?e.cells?.at(-1):null,c=terminals[0];
 if(!p||!own.has(key(c))||inside(p.x,p.y))return fail('portal');
 const direction=D.findIndex(([dx,dy])=>p.x===c.x+dx&&p.y===c.y+dy);if(direction<0)return fail('portal');
 const occupied=[...new Set([...(stage.sprites||[]),...['spritesE','spritesO','spritesPoder','spritesTP','spritesEV','spritesSpike'].flatMap(k=>scene[k]||[])])];
 const at=(o,x,y)=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&Math.floor(o.x/32)===x&&Math.floor(o.y/32)===y;
 const portalType=tile(p.x,p.y)?.tipo;let door=null;
 if(portalType===10){
  // A native locked door at the declared corridor endpoint is not a second entry.
  const doors=occupied.filter(o=>at(o,p.x,p.y)&&o.props?.tipo==='objeto'&&o.props?.subtipo==='porta'&&e.restricoes?.some(r=>r.tipo==='KeyAndDoorAgent'&&r.id===o.doorId));
  if(doors.length!==1)return fail('portal');door=doors[0];
 }else if(portalType!==4)return fail('portal');
 // Side walls remain mandatory. A bend in OUR corridor may occupy a diagonal
 // corner; emitters/receivers are cardinal and never use a corner tile.
 const corridor=new Set(e.cells.map(key)),cornerBends=[];
 for(let x=b.x-1;x<=b.x+w;x++)for(let y=b.y-1;y<=b.y+h;y++)if(!inside(x,y)&&!(x===p.x&&y===p.y)){
  const corner=(x===b.x-1||x===b.x+w)&&(y===b.y-1||y===b.y+h),v=tile(x,y)?.tipo;
  if(corner&&v===4&&corridor.has(`${x},${y}`)){cornerBends.push({x,y});continue;}
  if(v!==6&&!(corner&&v===9))return fail('open-or-modified-boundary');
 }
 // Only the identified native door is exempted, not arbitrary objects on the portal.
 if(occupied.includes(item)||occupied.some(o=>o!==item&&o!==door&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&Math.floor(o.x/32)>=b.x-1&&Math.floor(o.x/32)<=b.x+w&&Math.floor(o.y/32)>=b.y-1&&Math.floor(o.y/32)<=b.y+h))return fail('occupied');
 const reward={x:b.x+Math.floor(w/2),y:b.y+Math.floor(h/2)};
 // Native SpikeAgent, SwitchAgent and FireballTrapAgent use exact pixel centre.
 const rewardPixel={x:(b.x+w/2)*map.SIZE,y:(b.y+h/2)*map.SIZE};
 return {ok:true,descriptor:{id:room.roomId,role:'aux',hub:false,occupied:false,geometryVerified:true,x:b.x,y:b.y,width:w,height:h,entries:[{x:c.x,y:c.y,direction}],reward,rewardPixel},item,geometry:{portalType,doorId:door?.doorId??null,cornerBends}};
}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
class MirrorPuzzleAgent {
 constructor({map,stage,scene,C,SpriteClass,seed,roomId=null,maxAttempts=350,maxRooms=1,createEnemy=null,natural=false}){Object.assign(this,{map,stage,scene,C,SpriteClass,seed,roomId,maxAttempts,maxRooms,createEnemy,natural});this.attempts=[];this.mounted=null;this.rooms=[];this.combat=new Map();this.generation=[];this.fallbacks=[];}
 populate(manager,room,level){
  if(this.rooms.length>=this.maxRooms||this.roomId!==null&&room.roomId!==this.roomId)return false;
  if(this.natural&&room.tag?.auxiliar!=='MirrorPuzzleAgent')return false;
  const started=Date.now();level=Math.max(1,Math.min(4,Math.ceil(Number(level)||1)));const info=inspect(manager,room,this.map,this.scene,this.stage);if(!info.ok){this.attempts.push({roomId:room.roomId,level,width:room.roomWidth,height:room.roomHeight,reason:info.reason});return false;}
  const seed=hash(`${this.seed}:${room.roomId}:${level}:mirror4b`);
  const p=planRoom(info.descriptor,{seed,level,maxAttempts:this.maxAttempts});
  if(this.natural)this.generation.push({roomId:room.roomId,level,width:room.roomWidth,height:room.roomHeight,ms:Date.now()-started,geometry:info.geometry,status:p.status,attempt:p.attempt,reason:p.reason,rejections:p.rejections,search:p.search});
  if(p.status!=='planned'){this.attempts.push({roomId:room.roomId,level,reason:p.reason||p.status,attempt:p.attempt});return false;}
  const specs=this.createEnemy?planCombat(info.descriptor,p.worldLayout,level,seed):[];
  if(specs===null){this.attempts.push({roomId:room.roomId,level,reason:'combat-no-safe-spawn'});return false;}
  const enemies=specs.map(v=>{const e=this.createEnemy(v.type,v.x,v.y);if(!e||e.props?.tipo!=='npc'||e.x!==(v.x+.5)*32||e.y!==(v.y+.5)*32)throw Error('Fábrica nativa de inimigos incompatível');e.drop=null;e.props={...e.props,bmMirrorEnemy:true};return e;});
  const original=room.tag.auxiliar;if(!runtime.mountDungeon(this.scene,this.map,this.stage,p.worldLayout,info.item,room.roomId,this.C,this.SpriteClass)){this.attempts.push({roomId:room.roomId,reason:'mount-refused'});return false;}
  room.tag.auxiliar='MirrorPuzzleAgent';room.bmMirror={level,seed,worldLayout:p.worldLayout,score:p.difficulty.score,combat:specs};
  for(const e of enemies)this.scene.adicionar(e);this.combat.set(room.roomId,enemies);
  const mounted={roomId:room.roomId,original,level,seed,score:p.difficulty.score,attempt:p.attempt,geometry:info.geometry,entry:info.descriptor.entries[0],reward:info.descriptor.reward,rewardPixel:info.descriptor.rewardPixel,mirrors:p.worldLayout.mirrors.length,receivers:p.worldLayout.receivers.length,enemies:specs};this.rooms.push(mounted);this.mounted=this.rooms[0];return true;
 }
 report(){return {stage:this.natural?'4D2B':'4C2',mode:this.natural?'natural':'opt-in-rooms',generation:this.generation.slice(),fallbacks:this.fallbacks.slice(),maxRooms:this.maxRooms,mounted:this.mounted,rooms:this.rooms.slice(),attempts:this.attempts.slice(),runtime:runtime.dungeonStatus(this.map),runtimes:runtime.dungeonStatuses(this.map).map(r=>({...r,enemiesAlive:(this.combat.get(r.roomId)||[]).filter(e=>e.vidas>0&&this.scene.spritesE.includes(e)&&!this.scene.toRemove.includes(e)).length}))};}
}
// Ticket stays JSON-serializable because the native manager clones the lottery map.
class MirrorTicket {
 constructor(){this.open=true;}
 gerarTagAuxiliar(graph,room){
  const t=room.tag||{};
  if(!this.open||t.auxiliar!=null||t.tipo!=='colecionável'||!['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)||!t.collectible||t.collectible.onGet||room.restricoes?.length||graph.getNeighbors(room).length!==1||room.terminalCells?.length!==1)return false;
  if(graph.getNeighbors(room).some(r=>r.tag?.auxiliar==='MirrorPuzzleAgent'))return false;
  t.auxiliar='MirrorPuzzleAgent';return true;
 }
 gerarAgenteAuxiliar(){return false;}
}
module.exports={MirrorPuzzleAgent,MirrorTicket,inspect,hash};

};
function require(name){if(name==='./MagicProjectileLab')return root.BMMagicProjectileLab;if(cache[name])return cache[name].exports;if(!modules[name])throw Error('Unknown module '+name);const m={exports:{}};cache[name]=m;modules[name](m,m.exports,require);return m.exports;}
const {MirrorPuzzleAgent,MirrorTicket}=require('./MirrorPuzzleAgent');
const q=new URLSearchParams(root.location.search),enabled=q.get('bmMirrorDungeon')==='1'&&!q.has('bmMagicLab')&&!q.has('bmProjectileLab'),rawId=q.get('bmMirrorRoom'),rawMax=q.get('bmMirrorMax');
const natural=!enabled&&q.get('bmMirrorNatural')!=='0'&&!q.has('bmMagicLab')&&!q.has('bmProjectileLab');
let current=null;
const key='MirrorPuzzleAgent',settings={chance:1,factor:0.5};
function make(naturalMode){const stage=gerenciador.estagios[0];root.BMMagicProjectileLab.installDungeon(Scene,CollisionSystem,Sprite);return new MirrorPuzzleAgent({map:stage.mapa,stage,scene:cena1,C:CollisionSystem,SpriteClass:Sprite,seed:seedValueURL,roomId:naturalMode||rawId===null?null:Number(rawId),maxRooms:naturalMode?Number.MAX_SAFE_INTEGER:rawId!==null?1:Number(rawMax||1),natural:naturalMode,createEnemy:(type,x,y)=>gerenciador.criarInimigo(type,x,y)});}
// Only normal corner agents are eligible for a late replacement: passage allocation already ran.
function fallback(manager,room,level){level=Math.max(1,Math.min(4,Math.ceil(Number(level)||1)));const item=room.tag.collectible,excluded=new Set([...manager.auxAgents.keys()].filter(k=>!['SpikeAgent','SwitchAgent','IceRoomAgent','FireballTrapAgent'].includes(k)));
 room.tag.auxiliar=null;manager.criarTagAuxiliar(room,excluded);
 let replacement=room.tag.auxiliar;
 if(!replacement||manager.auxAgents.get(replacement).agent.gerarAgenteAuxiliar(room,item,level)===false){room.tag.auxiliar='AbyssFallback';manager.bmAbyssFallback(room);replacement='ignore';}
 current.fallbacks.push({roomId:room.roomId,level,replacement,reason:current.attempts.at(-1)?.reason});return true;
}
root.BMMirrorNatural4D={register(manager){current=null;if(natural)manager.auxAgents.set(key,{agent:new MirrorTicket(),...settings});},begin(manager,ordered){if(!natural)return;const entry=manager.auxAgents.get(key);if(!entry)return;entry.agent.open=false;current=make(true);current.tickets=ordered.filter(r=>r.tag?.auxiliar===key).map(r=>r.roomId);current.weightAfterDraw=entry.chance;},populate(manager,room,level){if(!natural||room.tag?.auxiliar!==key)return false;if(!current)throw Error('Mirror natural sem contexto');return current.populate(manager,room,level)||fallback(manager,room,level);},report(){if(!natural||!current)return null;const r={...current.report(),settings,tickets:current.tickets,weightAfterDraw:current.weightAfterDraw};console.info('[Espelhos 4D2B]',r);return r;}};
root.BMMirrorIntegration4B={begin(manager){current=null;if(!enabled)return null;
 if(rawId!==null&&!/^\d+$/.test(rawId))throw Error('bmMirrorRoom deve ser ID inteiro');
 if(rawMax!==null&&!/^[1-3]$/.test(rawMax))throw Error('bmMirrorMax deve ser 1, 2 ou 3');
 const stage=gerenciador.estagios[0];root.BMMagicProjectileLab.installDungeon(Scene,CollisionSystem,Sprite);
 current=new MirrorPuzzleAgent({map:stage.mapa,stage,scene:cena1,C:CollisionSystem,SpriteClass:Sprite,seed:seedValueURL,roomId:rawId===null?null:Number(rawId),maxRooms:rawId!==null?1:Number(rawMax||1),createEnemy:(type,x,y)=>gerenciador.criarInimigo(type,x,y)});return current;
 },report(){if(!current)return null;const r=current.report();console.info('[Espelhos 4B]',r);return r;}};
if(enabled||natural)root.BMMirrorTest4B={report:()=>natural?root.BMMirrorNatural4D.report():current?.report()??null,status:(id)=>root.BMMagicProjectileLab.status(cena1,id),go(id){const e=(id===undefined?current?.mounted:current?.rooms.find(r=>r.roomId===id))?.entry,s=cena1;if(!e||s.stageIndex!==0||s.map!==current.map||s.pc.vidas<=0||s.paused||s.theEnd>0||CombatArena.active(s))return false;s.pc.x=(e.x+.5)*32;s.pc.y=(e.y+.5)*32;s.pc.vx=s.pc.vy=0;CollisionSystem.sync(s.pc,s.map);return true;}};
})(globalThis);
