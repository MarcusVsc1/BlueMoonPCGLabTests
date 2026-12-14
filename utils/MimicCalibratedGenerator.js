/* Blue Moon 2C — calibrated generator, preserving 2B entry points. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicVisual'),require('./MimicSolver'),require('./MimicReplay'),require('./MimicObjectives'),require('./MimicGenerator'),require('./MimicDifficulty'));else root.BMMimicCalibratedGenerator=factory(root.BMMimicVisual,root.BMMimicSolver,root.BMMimicReplay,root.BMMimicObjectives,root.BMMimicGenerator,root.BMMimicDifficulty);})(globalThis,function(V,S,R,O,G,D){
'use strict';
const styles=Object.freeze(['sparse','partition','prim']), kinds=Object.freeze(['individual','simultaneous','sequential']);
function random(seed){let a=seed>>>0;return n=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return Math.floor(((t^(t>>>14))>>>0)/4294967296*n);};}
const key=p=>p.join(','), equal=(a,b)=>key(a)===key(b), center=p=>({x:(p[0]+.5)*32,y:(p[1]+.5)*32});
function candidate(w,h,style,mode,kind,rand,count,C,level,entranceRow){const room={x:4,y:1,w,h},world=p=>[p[0]+room.x,p[1]+room.y],all=Array.from({length:w*h},(_,i)=>[i%w,Math.floor(i/w)]),floor=new Set();let ey=rand(h),gy=rand(h);
 const open=p=>floor.add(key(p));
 if(style==='prim'){
  const nodes=all.filter(([x,y])=>x<w-1&&x%2===0&&y%2===0),ys=nodes.filter(p=>p[0]===0).map(p=>p[1]),mx=Math.max(...nodes.map(p=>p[0]));ey=ys[rand(ys.length)];gy=ys[rand(ys.length)];const start=nodes[rand(nodes.length)],visited=new Set([key(start)]),front=[];open(start);
  const add=p=>{for(const [dx,dy] of S.dirs){const n=[p[0]+dx*2,p[1]+dy*2];if(n[0]>=0&&n[0]<w-1&&n[1]>=0&&n[1]<h&&!visited.has(key(n)))front.push([p,n]);}};add(start);
  while(front.length){const i=rand(front.length),[a,b]=front[i];front[i]=front.at(-1);front.pop();if(visited.has(key(b)))continue;visited.add(key(b));open(b);open([(a[0]+b[0])/2,(a[1]+b[1])/2]);add(b);}
  for(let x=mx;x<w;x++)open([x,gy]);
 }else{
  all.forEach(open);if(style==='sparse'){for(const p of all)if(rand(100)<18)floor.delete(key(p));}
  else {const vertical=rand(2)===0,span=vertical?h:w,axis=1+rand((vertical?w:h)-2),gap=rand(span);for(let i=0;i<span;i++)if(i!==gap)floor.delete(key(vertical?[axis,i]:[i,axis]));for(const p of all)if(rand(100)<7)floor.delete(key(p));}
  open([0,ey]);open([w-1,gy]);open([w-2,gy]);
 }
 if(entranceRow!==undefined){ey=entranceRow;if(style==='prim'&&!floor.has(key([0,ey])))return null;open([0,ey]);}
 const entrance=[0,ey],gate=[w-1,gy];const pass=p=>floor.has(key(p))&&!equal(p,gate);const pool=all.filter(pass);if(!pass(entrance)||!pass([w-2,gy])||pool.length<6)return null;
 // Connected pre-completion floor; prevents isolated triggers and ensures reset/exit reachability in the tile model.
 const visited=new Set([key(entrance)]),q=[entrance];for(let i=0;i<q.length;i++)for(const [dx,dy] of S.dirs){const p=[q[i][0]+dx,q[i][1]+dy],k=key(p);if(pass(p)&&!visited.has(k)){visited.add(k);q.push(p);}}if(visited.size!==pool.length)return null;
 // Prim is constructed, not selected from a fixed template. Other geometries may be rejected above.
 for(let i=pool.length-1;i>0;i--){const j=rand(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 const trigger=pool.pop(),spawn=pool.pop();if(Math.abs(trigger[0]-spawn[0])+Math.abs(trigger[1]-spawn[1])<2)return null;
 let targets,player=null,exploration=null;
 if(kind==='simultaneous' && rand(100)<90){
  const cells=Array.from({length:w+2},(_,x)=>Array.from({length:h+2},(_,y)=>({tipo:pass([x-1,y-1])?0:6}))),scene={map:{SIZE:32,COLUMNS:w+2,LINES:h+2,cells}},body=p=>({scene,x:(p[0]+1.5)*32,y:(p[1]+1.5)*32,w:12,h:12,collisionBox:{w:12,h:12},props:{tipo:'npc'},vx:0,vy:0,standardSpd:135});
  const tile=b=>[Math.floor(b.x/32)-1,Math.floor(b.y/32)-1],aligned=b=>Math.abs(b.x-(Math.floor(b.x/32)+.5)*32)<=7&&Math.abs(b.y-(Math.floor(b.y/32)+.5)*32)<=7;
  const id=(a,b)=>(a[1]*w+a[0])*w*h+b[1]*w+b[0],dist=new Int16Array(w*h*w*h);dist.fill(-1);dist[id(trigger,spawn)]=0;const q=[[trigger,spawn]];
  const advance=(a,dx,dy)=>pass([a[0]+dx,a[1]+dy])?[a[0]+dx,a[1]+dy]:a;
  for(let i=0;i<q.length;i++){const [a,b]=q[i];for(const [dx,dy] of S.dirs){const [mx,my]=V.transform(mode,dx,dy),na=advance(a,dx,dy),nb=advance(b,mx,my),k=id(na,nb);if(dist[k]>=0||equal(na,nb)||equal(na,b)&&equal(nb,a))continue;dist[k]=dist[id(a,b)]+1;q.push([na,nb]);}}
  const options=[];for(let trial=0;trial<10;trial++){const l=body(trigger),m=body(spawn);scene.pc=l;l.props.tipo='pc';let safe=true;const inputs=[],seen=new Set();
   for(let step=0;step<45&&safe;step++){const lt=tile(l),mt=tile(m),choices=[];for(let d=0;d<4;d++){const [dx,dy]=S.dirs[d],[mx,my]=V.transform(mode,dx,dy),na=advance(lt,dx,dy),nb=advance(mt,mx,my);if(equal(na,nb)||equal(na,mt)&&equal(nb,lt)||equal(na,lt)&&equal(nb,mt))continue;const k=id(na,nb),n=dist[k],mixed=equal(na,lt)!==equal(nb,mt);choices.push({d,score:rand(18)+Math.max(0,n)*2+Number(mixed)*5+Number(!seen.has(k))*7});}choices.sort((a,b)=>b.score-a.score);const d=choices.length?choices[rand(100)<80?0:rand(choices.length)].d:rand(4);const [dx,dy]=S.dirs[d],[mx,my]=V.transform(mode,dx,dy);const frames=[7,14,14,21,28][rand(5)];let used=0;
   for(let frame=0;frame<frames;frame++){l.vx=dx*135;l.vy=dy*135;m.vx=mx*135;m.vy=my*135;C.move(l,1/60);C.move(m,1/60);used++;if(C.overlaps(C.box(l),C.box(m),false)){safe=false;break;}if(aligned(l)&&aligned(m)){const a=tile(l),b=tile(m),k=id(a,b),distance=dist[k];if(distance>=D.profiles[level].moves&&new Set([trigger,spawn,a,b].map(key)).size===4&&pass(a)&&pass(b)&&!seen.has(k)){const [tx,ty]=V.transform(mode,a[0]-trigger[0],a[1]-trigger[1]);const delta=Math.abs(b[0]-spawn[0]-tx)+Math.abs(b[1]-spawn[1]-ty);if(delta>0){seen.add(k);options.push({pair:[a,b],inputs:[...inputs,{dx,dy,frames:used}],score:distance*4+delta*3});}}}}
   if(used)inputs.push({dx,dy,frames:used});}
  }
  if(!options.length)return {refused:'alignment'};
  options.sort((a,b)=>b.score-a.score);const opt=options[rand(Math.min(5,options.length))];player=opt.pair[0];targets=[opt.pair[1]];exploration=opt.inputs;
 }else if(kind==='simultaneous'){player=pool.pop();targets=[pool.pop()];if(!player||!targets[0])return null;}else{targets=Array.from({length:kind==='sequential'?count:1},()=>pool.pop());if(targets.some(p=>!p))return null;}
 return {name:'Gerado / '+style+' / '+kind+' / '+mode,room,mode,style,trigger:world(trigger),spawn:world(spawn),walls:all.filter(p=>!floor.has(key(p))).map(world),objective:{kind,mimic:targets.map(world),...(player?{player:world(player)}:{})},gate:world(gate),entrance:world(entrance),entry:center([2,ey+room.y]),exploration};
}
// 4D: construct connected terrain, then choose paired objectives from the
// state graph. A bounded relaxed reachability filter rejects cheap solutions
// before the original, independent difficulty/physical certificates run.
function traceMotion(C,scene){
 const enabled=typeof CollisionSystem!=='undefined'&&C===CollisionSystem;
 const cache=new Map(),limit=2048;
 return function track(actor,dx,dy){
  const vx=dx*135,vy=dy*135;
  const native=()=>{actor.vx=vx;actor.vy=vy;C.move(actor,1/60);};
  if(!enabled)return native;
  // Fixed terrain (0/6), 12x12 bodies, no live combat/abyss/approach state.
  // The player and NPC have different native policies; never share their keys.
  // Exact coordinates only: the beam's rounded deduplication key is NOT used.
  const key=actor.props.tipo+':'+actor.x+','+actor.y+':'+dx+','+dy;
  let frames=cache.get(key);
  if(!frames){if(cache.size>=limit)return native;frames=[];cache.set(key,frames);}
  return function step(f){
   const i=f-1,p=frames[i];
   if(p){actor.x=p[0];actor.y=p[1];actor.vx=p[2];actor.vy=p[3];actor.mc=p[4];actor.ml=p[5];return;}
   // Lazy extension: never simulate frames beyond a contact-rejected prefix.
   native();frames[i]=[actor.x,actor.y,actor.vx,actor.vy,actor.mc,actor.ml];
  };
 };
}
function directedCandidate(w,h,style,mode,rand,C,level,entranceRow){
 const room={x:4,y:1,w,h},n=w*h,all=Array.from({length:n},(_,i)=>i),xy=i=>[i%w,Math.floor(i/w)],world=i=>{const [x,y]=xy(i);return [x+room.x,y+room.y];};
 const ey=entranceRow===undefined?rand(h):entranceRow,entry=ey*w,gy=rand(h),gate=gy*w+w-1,nearGate=gate-1,profile=D.profiles[level];
 const shuffled=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
 const neighbor=(i,d)=>{const [x,y]=xy(i),[dx,dy]=S.dirs[d],a=x+dx,b=y+dy;return a>=0&&a<w&&b>=0&&b<h?b*w+a:-1;};
 // Grow a connected maze from the actual entrance, with no isolated floor.
 // Sparse/partition variants retain their visual density, Prim uses a tree.
 const floor=new Set([entry]),front=[];function add(i){for(let d=0;d<4;d++){const j=neighbor(i,d);if(j>=0&&j!==gate&&!floor.has(j))front.push(j);}}add(entry);
 // 4D.1: alternate connected corridor density only in N4.
 const dense=style==='prim'?.52:style==='partition'?.66:.78;
 const density=level===4&&rand(2)===0?Math.max(.46,dense-.14):dense;
 const target=Math.max(8,Math.floor(n*density));
 while(front.length&&floor.size<target){const k=rand(front.length),i=front[k];front[k]=front.at(-1);front.pop();if(floor.has(i))continue;const connections=S.dirs.reduce((s,_,d)=>s+Number(floor.has(neighbor(i,d))),0);if(style==='prim'&&connections>1)continue;if(style==='partition'&&connections>1&&rand(100)<65)continue;floor.add(i);add(i);}
 // Guarantee access to the old laboratory gate without requiring a particular parity.
 
 if(!floor.has(nearGate)){// shortest bridge to any existing floor, not an entire new corridor
  const q=[nearGate],parents=new Map([[nearGate,-1]]);let end=-1;
  for(let i=0;i<q.length;i++){const a=q[i];if(floor.has(a)){end=a;break;}for(const d of shuffled([0,1,2,3])){const b=neighbor(a,d);if(b>=0&&b!==gate&&!parents.has(b)){parents.set(b,a);q.push(b);}}}if(end<0)return null;for(let a=end;a!==-1;a=parents.get(a))floor.add(a);
 }
 const pool=[...floor].filter(i=>i!==entry&&i!==nearGate);if(pool.length<4)return null;
 const next=all.map(i=>S.dirs.map((_,d)=>{const j=neighbor(i,d);return floor.has(j)?j:i;})),transform=S.dirs.map(([x,y])=>{const [a,b]=V.transform(mode,x,y);return S.dirs.findIndex(d=>d[0]===a&&d[1]===b);});
 const pair=(l,m)=>l*n+m,role=(l,m,a,b)=>l===a?(m===b?-1:2):(m===b?1:0),len=n*n;
 const md=(a,b)=>{const [x,y]=xy(a),[u,v]=xy(b);return Math.abs(x-u)+Math.abs(y-v);};
 // Choose separated starts; the seed determines both placement and ties.
 const starts=shuffled(pool);let best=null;
 // Replay cardinal graph steps with a small beam of physical timings. The tile
 // graph alone cannot predict the offsets left by an actor stopped at a wall.
 const cells=Array.from({length:w+2},(_,x)=>Array.from({length:h+2},(_,y)=>({tipo:x>0&&x<=w&&y>0&&y<=h&&floor.has((y-1)*w+x-1)?0:6}))),scene={map:{SIZE:32,COLUMNS:w+2,LINES:h+2,cells}};
 const pos=i=>{const [x,y]=xy(i);return {x:(x+1.5)*32,y:(y+1.5)*32};},tile=b=>(Math.floor(b.y/32)-1)*w+Math.floor(b.x/32)-1,offset=(b,i)=>{const p=pos(i);return Math.max(Math.abs(b.x-p.x),Math.abs(b.y-p.y));};
 const trackMotion=traceMotion(C,scene);
 function trace(t,m,actions){
  let beam=[{l:pos(t),m:pos(m),inputs:[],score:0,ep:0,last:0}];
  for(const action of actions){const [dx,dy]=action.input,[mx,my]=V.transform(mode,dx,dy),a=action.to.player[1]*w+action.to.player[0],b=action.to.mimic[1]*w+action.to.mimic[0],results=new Map();
   for(const state of beam){const make=(p,type)=>({...p,scene,w:12,h:12,collisionBox:{w:12,h:12},props:{tipo:type},vx:0,vy:0});const l=make(state.l,'pc'),m=make(state.m,'npc');scene.pc=l;const lStep=trackMotion(l,dx,dy),mStep=trackMotion(m,mx,my);let safe=true,episodes=state.ep,last=state.last,run=0;
    for(let f=1;f<=25;f++){const lx=l.x,ly=l.y,mx0=m.x,my0=m.y;lStep(f);mStep(f);if(C.overlaps(C.box(l),C.box(m),false)){safe=false;break;}const la=Math.hypot(l.x-lx,l.y-ly)>1e-6,ma=Math.hypot(m.x-mx0,m.y-my0)>1e-6,r=la===ma?0:la?1:2;if(r&&r!==last){run++;if(run===3){episodes++;last=r;}}else run=0;if(!safe||f<5||tile(l)!==a||tile(m)!==b)continue;
     const score=offset(l,a)+offset(m,b)-episodes*2,key=[l.x,l.y,m.x,m.y].map(v=>Math.round(v/2)).join(',');const prior=results.get(key);if(!prior||score<prior.score)results.set(key,{l:{x:l.x,y:l.y},m:{x:m.x,y:m.y},inputs:[...state.inputs,{dx,dy,frames:f}],score,ep:episodes,last});
    }
   }
   beam=[...results.values()].sort((a,b)=>a.score-b.score).slice(0,8);if(!beam.length)return null;
  }
  const a=actions.at(-1).to.player,b=actions.at(-1).to.mimic;return beam.find(s=>offset(s.l,a[1]*w+a[0])<=8&&offset(s.m,b[1]*w+b[0])<=8)?.inputs||null;
 }

 for(let trial=0;trial<Math.min(3,starts.length);trial++){
  const t=starts[trial],spawns=shuffled(pool).filter(i=>md(i,t)>=2);
  // Alternate N4 starts prefer dissimilar wall interactions, not just separation.
  if(level===4&&trial>0){const score=i=>S.dirs.reduce((v,_,d)=>v+Number((next[t][d]===t)!==(next[i][transform[d]]===i)),0)*3+Math.min(5,md(i,t));spawns.sort((a,b)=>score(b)-score(a));}
  const m=spawns[0];if(m===undefined)continue;
  const start=pair(t,m),dist=new Int16Array(len);dist.fill(-1);dist[start]=0;const parent=new Int32Array(len);parent.fill(-1);const command=new Int8Array(len),q=[start];
  for(let i=0;i<q.length;i++){const s=q[i],l=Math.floor(s/n),m=s%n;for(let d=0;d<4;d++){const a=next[l][d],b=next[m][transform[d]],id=pair(a,b);if(a===b||a===m&&b===l||dist[id]>=0)continue;dist[id]=dist[s]+1;parent[id]=s;command[id]=d;q.push(id);}}
  let options=q.filter(id=>{const a=Math.floor(id/n),b=id%n;return dist[id]>=profile.moves&&dist[id]<=55&&new Set([t,m,a,b]).size===4&&a!==entry&&b!==entry&&a!==nearGate&&b!==nearGate;});
  if(!options.length)continue;
  // All pairs reachable below each threshold in the relaxed contact model.
  // This is a necessary filter, never a replacement for D.certify.
  const filters=[['moves',profile.moves,1],['turns',profile.turns,5],['episodes',profile.episodes,9],['lyra',profile.each,9],['mimic',profile.each,9],['alternations',profile.alternations,3]];if(level===4)filters.unshift(filters.pop());
  for(const [metric,min,H] of filters){
   if(!min||!options.length)continue;const costs=new Int16Array(len*H);costs.fill(32767);const reached=new Uint8Array(len),todo=[start*H];costs[start*H]=0;
   for(let i=0;i<todo.length;i++){const s=todo[i],c=costs[s],h=s%H,p=Math.floor(s/H),l=Math.floor(p/n),m=p%n;reached[p]=1;
    for(let d=0;d<4;d++){const a=next[l][d],b=next[m][transform[d]],r=role(l,m,a,b);if(r<0)continue;let nh=0,inc=0;
     if(metric==='moves')inc=1;else if(metric==='turns'){nh=d+1;inc=Number(h!==0&&h!==nh);}else if(metric==='alternations'){nh=r||h;inc=Number(r!==0&&h!==0&&r!==h);}else{nh=r?1+(r-1)*4+d:0;inc=Number(nh!==0&&nh!==h&&(metric==='episodes'||metric==='lyra'&&r===1||metric==='mimic'&&r===2));}
     const k=pair(a,b)*H+nh;if(c+inc<min&&c+inc<costs[k]){costs[k]=c+inc;todo.push(k);}
    }
   }options=options.filter(id=>!reached[id]);
  }
  // Prefer shortest witnesses that already demonstrate the requested difficulty.
  const ranked=[];for(const id of shuffled(options).slice(0,level===4?128:64)){const actions=[];for(let p=id;parent[p]>=0;p=parent[p]){const prev=parent[p];actions.push({input:S.dirs[command[p]],from:{player:xy(Math.floor(prev/n)),mimic:xy(prev%n)},to:{player:xy(Math.floor(p/n)),mimic:xy(p%n)}});}actions.reverse();const k=D.metrics(actions);if(k.turns<profile.turns||k.episodes<profile.episodes||k.lyra<profile.each||k.mimic<profile.each||k.alternations<profile.alternations)continue;const score=k.moves+2*k.turns+2*k.episodes+3*k.alternations+rand(12);ranked.push({t,m,id,score,actions});}
  ranked.sort((a,b)=>b.score-a.score);for(const o of ranked.slice(0,4)){const exploration=trace(t,m,o.actions);if(exploration){best={...o,exploration};break;}}
  if(best)break;
 }
 if(!best)return {refused:'directed-no-objective'};
 const {t,m,id}=best;return {name:'Gerado / '+style+' / simultaneous / '+mode,room,mode,style,trigger:world(t),spawn:world(m),walls:all.filter(i=>!floor.has(i)&&i!==gate).map(world),objective:{kind:'simultaneous',mimic:[world(id%n)],player:world(Math.floor(id/n))},gate:world(gate),entrance:world(entry),entry:center([2,ey+room.y]),exploration:best.exploration};
}

// Audit sustained one-sided motion in the full laboratory replay.
function audit(layout,physical,C){let pending=null,current=null;const episodes=[];function flush(){if(current&&current.frames>=3&&current.distance>=5)episodes.push(current);current=null;}
 const proxy=Object.create(C);proxy.move=function(s,dt){const x=s.x,y=s.y,vx=s.vx,vy=s.vy;C.move(s,dt);const delta=Math.hypot(s.x-x,s.y-y);if(s.props?.tipo==='pc'){pending={delta,dx:Math.sign(vx),dy:Math.sign(vy)};return;}if(!s.props?.bmMimic||!pending)return;const p=pending;pending=null;const role=p.delta<1e-6&&delta>1e-6?'mimic':delta<1e-6&&p.delta>1e-6?'lyra':null;if(!role){flush();return;}const direction=p.dx+','+p.dy;if(!current||current.role!==role||current.direction!==direction){flush();current={role,direction,frames:0,distance:0};}current.frames++;current.distance+=role==='lyra'?p.delta:delta;};
 const lab=G.verifyLab(layout,physical,{collision:proxy});flush();let alternations=0;for(let i=1;i<episodes.length;i++)if(episodes[i].role!==episodes[i-1].role)alternations++;return {lab,episodes,lyra:episodes.filter(e=>e.role==='lyra').length,mimic:episodes.filter(e=>e.role==='mimic').length,alternations};}
function straightShortcut(f,C){const z=32,commands=[...S.dirs,[1,1],[1,-1],[-1,1],[-1,-1]];for(const [dx,dy] of commands){const cells=G.makeCells(f),scene={map:{SIZE:z,COLUMNS:18,LINES:12,cells}},pc=scene.pc={scene,...center(f.trigger),w:12,h:12,collisionBox:{w:12,h:12},standardSpd:135,props:{tipo:'pc'},vidas:7,imune:0,vx:0,vy:0};const game=O.create({...f,scene,collision:C});game.update(game.capture(),1/60);for(let frame=0;frame<240;frame++){const before=game.status(),x=pc.x,y=pc.y;pc.vx=dx*135;pc.vy=dy*135;const intent=game.capture();C.move(pc,1/60);const after=game.update(intent,1/60);if(after.done)return {found:true,dx,dy,frames:frame+1};if(!after.active||Math.hypot(pc.x-x,pc.y-y)<1e-6&&Math.hypot(after.active.x-before.active.x,after.active.y-before.active.y)<1e-6)break;}}return {found:false,commands:commands.length};}
function generate({seed=1,w=10,h=10,style='sparse',mode='direct',kind='individual',sequenceCount=3,level=1,maxAttempts=160,entranceRow,directed=false,layoutFilter,collision:C}={}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||!styles.includes(style)||!V.names.includes(mode)||!kinds.includes(kind)||!Number.isInteger(sequenceCount)||sequenceCount<2||sequenceCount>3||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>300||!Number.isInteger(level)||!D.profiles[level]||!C||(entranceRow!==undefined&&(!Number.isInteger(entranceRow)||entranceRow<0||entranceRow>=h)))throw Error('Parâmetros de geração inválidos');
 const rand=random(seed),directedRand=random((seed^0x4d494d49)>>>0),failures={},p=D.profiles[level],reject=r=>failures[r]=(failures[r]||0)+1;
 for(let attempt=1;attempt<=maxAttempts;attempt++){
 const f=directed&&level>=3&&kind==='simultaneous'&&attempt%4!==0?directedCandidate(w,h,style,mode,directedRand,C,level,entranceRow):candidate(w,h,style,mode,kind,rand,sequenceCount,C,level,entranceRow);if(!f||f.refused){reject(f?.refused||'geometry');continue;}
 if(level===4&&layoutFilter&&!layoutFilter(f)){reject('exit-geometry');continue;}
 const logical=S.solve(f);if(!logical.exhaustive||!logical.solvable||!logical.recovery.allRecoverable){reject('logical');continue;}
 const difficulty=D.certify(f,level,logical);if(!difficulty.passed){reject('difficulty-'+difficulty.reason);continue;}
 const {exploration,...layout}=f;let physical=R.verify(layout,logical.witness,{collision:C}),observed=null;
 const good=o=>o?.lab.passed&&o.episodes.length>=p.episodes&&o.lyra>=p.each&&o.mimic>=p.each&&o.alternations>=p.alternations;
 if(physical.passed)observed=audit(layout,physical,C);
 if(!good(observed)&&exploration){const trial={passed:true,hz:60,speed:135,box:{w:12,h:12},witness:{policy:'exploratory-physical',inputs:exploration}};const o=audit(layout,trial,C);if(good(o)){let remaining=o.lab.solveFrames;const inputs=[];for(const input of exploration){const frames=Math.min(remaining,input.frames);if(frames>0)inputs.push({...input,frames});remaining-=frames;if(remaining<=0)break;}physical={...trial,witness:{...trial.witness,inputs,passed:true,contacts:0,completion:1,frames:o.lab.solveFrames}};observed=o;}}
 if(!good(observed)){reject(!physical.passed?'physical':!observed?.lab.passed?'laboratory':'physical-manipulation');continue;}
 const shortcut=straightShortcut(f,C);if(shortcut.found){reject('straight-shortcut');continue;}
 const wallActions=logical.actions.filter(a=>equal(a.from.player,a.to.player)!==equal(a.from.mimic,a.to.mimic)).length;
 return {accepted:true,seed,w,h,style,mode,kind,level,attempts:attempt,failures,layout,logical,physical,lab:observed.lab,difficulty,observed,shortcut,metrics:{minMoves:logical.minMoves,wallActions,wallCount:f.walls.length,...difficulty.witness}};
 }
 return {accepted:false,seed,w,h,style,mode,kind,level,attempts:maxAttempts,failures,reason:'Nenhum layout certificado no nível solicitado; sem downgrade.'};
}
return Object.freeze({generate,audit,straightShortcut,styles,kinds,makeCells:G.makeCells,route:G.route,verifyLab:G.verifyLab});});
