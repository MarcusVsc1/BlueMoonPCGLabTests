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
// Audit sustained one-sided motion in the full laboratory replay.
function audit(layout,physical,C){let pending=null,current=null;const episodes=[];function flush(){if(current&&current.frames>=3&&current.distance>=5)episodes.push(current);current=null;}
 const proxy=Object.create(C);proxy.move=function(s,dt){const x=s.x,y=s.y,vx=s.vx,vy=s.vy;C.move(s,dt);const delta=Math.hypot(s.x-x,s.y-y);if(s.props?.tipo==='pc'){pending={delta,dx:Math.sign(vx),dy:Math.sign(vy)};return;}if(!s.props?.bmMimic||!pending)return;const p=pending;pending=null;const role=p.delta<1e-6&&delta>1e-6?'mimic':delta<1e-6&&p.delta>1e-6?'lyra':null;if(!role){flush();return;}const direction=p.dx+','+p.dy;if(!current||current.role!==role||current.direction!==direction){flush();current={role,direction,frames:0,distance:0};}current.frames++;current.distance+=role==='lyra'?p.delta:delta;};
 const lab=G.verifyLab(layout,physical,{collision:proxy});flush();let alternations=0;for(let i=1;i<episodes.length;i++)if(episodes[i].role!==episodes[i-1].role)alternations++;return {lab,episodes,lyra:episodes.filter(e=>e.role==='lyra').length,mimic:episodes.filter(e=>e.role==='mimic').length,alternations};}
function straightShortcut(f,C){const z=32,commands=[...S.dirs,[1,1],[1,-1],[-1,1],[-1,-1]];for(const [dx,dy] of commands){const cells=G.makeCells(f),scene={map:{SIZE:z,COLUMNS:18,LINES:12,cells}},pc=scene.pc={scene,...center(f.trigger),w:12,h:12,collisionBox:{w:12,h:12},standardSpd:135,props:{tipo:'pc'},vidas:7,imune:0,vx:0,vy:0};const game=O.create({...f,scene,collision:C});game.update(game.capture(),1/60);for(let frame=0;frame<240;frame++){const before=game.status(),x=pc.x,y=pc.y;pc.vx=dx*135;pc.vy=dy*135;const intent=game.capture();C.move(pc,1/60);const after=game.update(intent,1/60);if(after.done)return {found:true,dx,dy,frames:frame+1};if(!after.active||Math.hypot(pc.x-x,pc.y-y)<1e-6&&Math.hypot(after.active.x-before.active.x,after.active.y-before.active.y)<1e-6)break;}}return {found:false,commands:commands.length};}
function generate({seed=1,w=10,h=10,style='sparse',mode='direct',kind='individual',sequenceCount=3,level=1,maxAttempts=160,entranceRow,collision:C}={}){
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||!styles.includes(style)||!V.names.includes(mode)||!kinds.includes(kind)||!Number.isInteger(sequenceCount)||sequenceCount<2||sequenceCount>3||!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>300||!Number.isInteger(level)||!D.profiles[level]||!C||(entranceRow!==undefined&&(!Number.isInteger(entranceRow)||entranceRow<0||entranceRow>=h)))throw Error('Parâmetros de geração inválidos');
 const rand=random(seed),failures={},p=D.profiles[level],reject=r=>failures[r]=(failures[r]||0)+1;
 for(let attempt=1;attempt<=maxAttempts;attempt++){
 const f=candidate(w,h,style,mode,kind,rand,sequenceCount,C,level,entranceRow);if(!f||f.refused){reject(f?.refused||'geometry');continue;}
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
