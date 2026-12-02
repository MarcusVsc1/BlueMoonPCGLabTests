/* Blue Moon 2B — deterministic, bounded procedural layouts, no dungeon integration. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicVisual'),require('./MimicSolver'),require('./MimicReplay'),require('./MimicObjectives'));else root.BMMimicGenerator=factory(root.BMMimicVisual,root.BMMimicSolver,root.BMMimicReplay,root.BMMimicObjectives);})(globalThis,function(V,S,R,O){
'use strict';
const styles=Object.freeze(['sparse','partition','prim']), kinds=Object.freeze(['individual','simultaneous','sequential']);
function random(seed){let a=seed>>>0;return n=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return Math.floor(((t^(t>>>14))>>>0)/4294967296*n);};}
const key=p=>p.join(','), equal=(a,b)=>key(a)===key(b), center=p=>({x:(p[0]+.5)*32,y:(p[1]+.5)*32});
function route(start,end,pass){const q=[start],seen=new Map([[key(start),null]]);for(let i=0;i<q.length;i++){const p=q[i];if(equal(p,end)){const path=[];let k=key(p);while(k!==null){path.push(k.split(',').map(Number));k=seen.get(k);}return path.reverse();}for(const [dx,dy] of S.dirs){const n=[p[0]+dx,p[1]+dy],k=key(n);if(!seen.has(k)&&pass(n)){seen.set(k,key(p));q.push(n);}}}return null;}
function makeCells(f){const r=f.room,blocked=new Set([...f.walls,f.gate].map(key));return Array.from({length:18},(_,x)=>Array.from({length:12},(_,y)=>({tipo:(((x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)||(x>=1&&x<r.x&&y===f.entrance[1])||(x>=r.x+r.w&&x<=16&&y===f.gate[1]))&&!blocked.has(key([x,y])))?0:6})));}
function candidate(w,h,style,mode,kind,rand,count,C){const room={x:4,y:1,w,h},world=p=>[p[0]+room.x,p[1]+room.y],all=Array.from({length:w*h},(_,i)=>[i%w,Math.floor(i/w)]),floor=new Set();let ey=rand(h),gy=rand(h);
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
 const entrance=[0,ey],gate=[w-1,gy];const pass=p=>floor.has(key(p))&&!equal(p,gate);const pool=all.filter(pass);if(!pass(entrance)||!pass([w-2,gy])||pool.length<6)return null;
 // Connected pre-completion floor; prevents isolated triggers and ensures reset/exit reachability in the tile model.
 const visited=new Set([key(entrance)]),q=[entrance];for(let i=0;i<q.length;i++)for(const [dx,dy] of S.dirs){const p=[q[i][0]+dx,q[i][1]+dy],k=key(p);if(pass(p)&&!visited.has(k)){visited.add(k);q.push(p);}}if(visited.size!==pool.length)return null;
 // Prim is constructed, not selected from a fixed template. Other geometries may be rejected above.
 for(let i=pool.length-1;i>0;i--){const j=rand(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
 const trigger=pool.pop(),spawn=pool.pop();if(Math.abs(trigger[0]-spawn[0])+Math.abs(trigger[1]-spawn[1])<2)return null;
 let targets,player=null;
 if(kind==='simultaneous'){
  // Explore physically aligned paired positions before selecting targets. The solver must still find its own witness.
  const cells=Array.from({length:w+2},(_,x)=>Array.from({length:h+2},(_,y)=>({tipo:pass([x-1,y-1])?0:6}))),scene={map:{SIZE:32,COLUMNS:w+2,LINES:h+2,cells}},body=p=>({scene,x:(p[0]+1.5)*32,y:(p[1]+1.5)*32,w:12,h:12,collisionBox:{w:12,h:12},props:{tipo:'npc'},vx:0,vy:0,standardSpd:135});
  const tile=b=>[Math.floor(b.x/32)-1,Math.floor(b.y/32)-1],aligned=b=>Math.abs(b.x-(Math.floor(b.x/32)+.5)*32)<=6&&Math.abs(b.y-(Math.floor(b.y/32)+.5)*32)<=6;
  const options=[];for(let trial=0;trial<4;trial++){const l=body(trigger),m=body(spawn);scene.pc=l;l.props.tipo='pc';let safe=true,last=-1;
   for(let step=0;step<18&&safe;step++){const lt=tile(l),mt=tile(m),choices=[0,1,2,3].filter(i=>{const [dx,dy]=S.dirs[i],[mx,my]=V.transform(mode,dx,dy),a=[lt[0]+dx,lt[1]+dy],b=[mt[0]+mx,mt[1]+my];return pass(a)&&pass(b)&&!equal(a,b)&&!(equal(a,mt)&&equal(b,lt));});const d=choices.length?(choices.includes(last)&&rand(100)<45?last:choices[rand(choices.length)]):rand(4);last=d;const [dx,dy]=S.dirs[d],[mx,my]=V.transform(mode,dx,dy);for(let frame=0;frame<14;frame++){l.vx=dx*135;l.vy=dy*135;m.vx=mx*135;m.vy=my*135;C.move(l,1/60);C.move(m,1/60);if(C.overlaps(C.box(l),C.box(m),false)){safe=false;break;}}if(step>=2&&safe&&aligned(l)&&aligned(m)){const a=tile(l),b=tile(m);if(new Set([trigger,spawn,a,b].map(key)).size===4&&pass(a)&&pass(b))options.push([a,b]);}}
  }
  if(!options.length)return {refused:'alignment'};
  const score=([a,b])=>{const dx=Math.abs(a[0]-trigger[0]),dy=Math.abs(a[1]-trigger[1]),mx=Math.abs(b[0]-spawn[0]),my=Math.abs(b[1]-spawn[1]);return dx+dy+mx+my+4*Number(dx>0&&dy>0)+4*Number(mx>0&&my>0);};
  options.sort((a,b)=>score(b)-score(a));const pair=options[rand(Math.min(3,options.length))];player=pair[0];targets=[pair[1]];
 }else{targets=Array.from({length:kind==='sequential'?count:1},()=>pool.pop());if(targets.some(p=>!p))return null;}
 return {name:'Gerado / '+style+' / '+kind+' / '+mode,room,mode,style,trigger:world(trigger),spawn:world(spawn),walls:all.filter(p=>!floor.has(key(p))).map(world),objective:{kind,mimic:targets.map(world),...(player?{player:world(player)}:{})},gate:world(gate),entrance:world(entrance),entry:center([2,ey+room.y])};
}
// Verify the actual laboratory map, including approaching the trigger from the corridor and escaping after completion.
function verifyLab(f,physical,{collision:C,hz=60,speed=135,box={w:12,h:12}}={}){const cells=makeCells(f),scene={map:{SIZE:32,COLUMNS:18,LINES:12,cells}},pc=scene.pc={scene,...f.entry,w:box.w,h:box.h,collisionBox:{...box},hurtBox:{...box},standardSpd:speed,props:{tipo:'pc'},vidas:7,imune:0,vx:0,vy:0};let frames=0,contacts=0,completed=0;
 const game=O.create({...f,scene,collision:C,onContact:()=>contacts++,onComplete:()=>{completed++;cells[f.gate[0]][f.gate[1]].tipo=0;}});
 const tick=(dx,dy,dt=1/hz)=>{pc.vx=dx*speed;pc.vy=dy*speed;const intent=game.capture();C.move(pc,dt);frames++;game.update(intent,dt);};
 const pass=p=>cells[p[0]]?.[p[1]]?.tipo===0, tile=()=>[Math.floor(pc.x/32),Math.floor(pc.y/32)];
 function go(p,stopAtSpawn=false){const goal=center(p);for(const axis of ['x','y']){let limit=100;while(Math.abs(goal[axis]-pc[axis])>1e-6&&limit--){const delta=goal[axis]-pc[axis];tick(axis==='x'?Math.sign(delta):0,axis==='y'?Math.sign(delta):0,Math.min(1/hz,Math.abs(delta)/speed));if(stopAtSpawn&&game.status().active)return equal(tile(),f.trigger);if(contacts)return false;}if(limit<0)return false;}return true;}
 const path=route(tile(),f.trigger,pass);if(!path)return {passed:false,reason:'approach-route'};for(const p of path.slice(1)){if(!go(p,true))return {passed:false,reason:'approach-motion'};if(game.status().active)break;}
 if(!game.status().active||pc.x!==center(f.trigger).x||pc.y!==center(f.trigger).y)return {passed:false,reason:'activation'};const approachFrames=frames;
 for(const input of physical.witness.inputs){for(let i=0;i<input.frames&&!game.status().done;i++){tick(input.dx,input.dy);if(!game.status().active&&!game.status().done||contacts)return {passed:false,reason:'lab-motion-or-contact'};}if(game.status().done)break;}
 if(!game.status().done||completed!==1||contacts)return {passed:false,reason:'lab-completion'};const solveFrames=frames-approachFrames;
 // Align inside the current tile before following the post-completion route.
 const exit=[f.room.x+f.room.w+1,f.gate[1]],exitPath=route(tile(),exit,pass);if(!exitPath||!go(exitPath[0]))return {passed:false,reason:'exit-alignment'};for(const p of exitPath.slice(1))if(!go(p))return {passed:false,reason:'exit-motion'};
 return {passed:equal(tile(),exit)&&!game.status().active&&contacts===0,approachFrames,solveFrames,exitFrames:frames-approachFrames-solveFrames,frames,contacts,completed,entryPath:path,exitPath};}
function generate({seed=1,w=10,h=10,style='sparse',mode='direct',kind='individual',sequenceCount=3,maxAttempts=80,minMoves=3,collision:C}={}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||!styles.includes(style)||!V.names.includes(mode)||!kinds.includes(kind)||!Number.isInteger(sequenceCount)||sequenceCount<2||sequenceCount>3||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>300||!Number.isInteger(minMoves)||minMoves<1||!C)throw Error('Parâmetros de geração inválidos');
 const rand=random(seed),failures={};const reject=r=>failures[r]=(failures[r]||0)+1;
 for(let attempt=1;attempt<=maxAttempts;attempt++){
  const f=candidate(w,h,style,mode,kind,rand,sequenceCount,C);if(!f||f.refused){reject(f?.refused||'geometry');continue;}
  const logical=S.solve(f);if(!logical.exhaustive||!logical.solvable||!logical.recovery.allRecoverable){reject('logical');continue;}if(logical.minMoves<minMoves){reject('minimum');continue;}
  const physical=R.verify(f,logical.witness,{collision:C});if(!physical.passed){reject('physical');continue;}
  const lab=verifyLab(f,physical,{collision:C});if(!lab.passed){reject('laboratory');continue;}
  const wallActions=logical.actions.filter(a=>equal(a.from.player,a.to.player)!==equal(a.from.mimic,a.to.mimic)).length;
  return {accepted:true,seed,w,h,style,mode,kind,attempts:attempt,failures,layout:f,logical,physical,lab,metrics:{minMoves:logical.minMoves,wallActions,turns:logical.witness.length-1,wallCount:f.walls.length}};
 }
 return {accepted:false,seed,w,h,style,mode,kind,attempts:maxAttempts,failures,reason:'Nenhum layout certificado dentro do orçamento; sem fallback não certificado.'};
}
return Object.freeze({generate,makeCells,verifyLab,styles,kinds,route});});
