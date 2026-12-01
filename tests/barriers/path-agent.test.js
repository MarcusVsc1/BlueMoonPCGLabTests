'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),{createLoader}=require('../core/game-loader');
const load=createLoader(path.resolve(__dirname,'../..')),cases=[];
// 60 Hz movement through actual scene update, actual sword contact, no unrelated combat.
const helpers=`
 const C=CollisionSystem,R=BarrierPuzzleRuntime,S=BarrierPuzzleState;
 function setup(){s.stageIndex=0;s.theEnd=0;s.paused=false;s.gameDefiner();s.pc.vidas=5;s.pc.atravessa=0;s.pc.charStop=s.pc.atingido=0;s.spritesE=[];s.spritesTE=[];s.spritesSpike=[];}
 function place(r,p){const b=R.box(r,p);Object.assign(s.pc,{x:b.x,y:b.y,vx:0,vy:0});C.sync(s.pc,s.map);}
 function walk(r,p){const b=R.box(r,p);for(let i=0;i<120;i++){const dx=b.x-s.pc.x,dy=b.y-s.pc.y;if(Math.abs(dx)+Math.abs(dy)<.00001){s.pc.vx=s.pc.vy=0;return;}const step=Math.min(2,Math.hypot(dx,dy));s.pc.vx=60*step*dx/Math.hypot(dx,dy);s.pc.vy=60*step*dy/Math.hypot(dx,dy);s.mover(1/60);}throw Error('movement blocked '+JSON.stringify({p,at:[s.pc.x,s.pc.y],goal:b,mask:r.state.mask}));}
 function strike(r,e){const b=R.box(r,[e.from.x,e.from.y]),old=r.state.actions;for(const dx of [0,-8,8,-10,10])for(const dy of [0,-8,8,-10,10]){s.pc.x=b.x;s.pc.y=b.y;if(C.axis(s.pc,s.map,dx,'x')!==dx||C.axis(s.pc,s.map,dy,'y')!==dy)continue;for(let d=0;d<4;d++){const a=new Sprite({x:s.pc.x,y:s.pc.y,imagem:'object',direcao:d,w:12,h:12,imgX:3,imgY:1,props:{tipo:'tiro',modelo:'espada'},pc:s.pc});a.scene=s;C.swordPose(a);const hits=r.state.switches.map((sw,i)=>({sw,i,b:R.box(r,sw,20)})).filter(t=>Math.abs(e.from.x-t.sw[0])+Math.abs(e.from.y-t.sw[1])<=1&&a._swordBlade.some(v=>C.overlaps(v,t.b,false))).sort((x,y)=>Math.hypot(x.b.x-s.pc.x,x.b.y-s.pc.y)-Math.hypot(y.b.x-s.pc.x,y.b.y-s.pc.y));if(hits[0]?.i!==e.switchId)continue;C.sword(a,1/60);if(r.state.actions!==old){place(r,[e.from.x,e.from.y]);return;}}}throw Error('blade witness');}
 function replay(r,trace){for(const e of trace){if(e.action==='move')walk(r,[e.to.x,e.to.y]);else{strike(r,e);if(r.state.mask!==e.to.mask)throw Error('mask mismatch');}}}
`;
for(const [seed,rooms,opt] of [[1,40,5],[3,30,4],[2,30,4],[8,30,4]]){const c=load(seed,rooms);c.location.search+='&bmBarrierPath=1&bmBarrierNatural=1&bmBarrierReward=red';const r=vm.runInContext(`(()=>{const s=cena1;${helpers}
 gerenciador.criarNovaDungeon(${opt});const graph=gerenciador.dungeonGenerator.graph,stage=gerenciador.estagios[0],map=stage.mapa,a=BarrierPathAgent.current,report=a.report(),rows=[];setup();
 for(const attempt of report.attempts.filter(a=>!a.accepted)){const n=graph.nodes.find(n=>n.roomId===attempt.roomId);if(n.tag.auxiliar!=='CombatRoom'||n.bmBarrier||R.regions(map).some(r=>r.roomId===n.roomId))throw Error('refusal mutated room');}
 for(const row of report.rooms){const room=graph.nodes.find(n=>n.roomId===row.roomId),l=room.bmBarrier.layout;let r=R.regions(map).find(r=>r.roomId===row.roomId);const cert=BarrierPuzzleSolver.solve({...l,explorationReward:undefined});if(!r||!r.path||!r.state.persistentPath||!room.bmBarrier.persistence.certified||!cert.certified||graph.getNeighbors(room).length!==2||room.tag.tipo!=='pathAgent'||room.tag.collectible||room.bmBarrierPathOriginalTag.auxiliar!=='CombatRoom'||r.bonus)throw Error('invalid path mount');
  if(BarrierPuzzleDifficulty.classify(l,cert).directions.some(d=>d.level!==row.level))throw Error('level mismatch');
  for(let i=0;i<2;i++){const t=room.terminalCells[i];if(t.x!==r.x+l.terminals[i][0]||t.y!==r.y+l.terminals[i][1]||map.cells[r.x+r.portals[i][0]][r.y+r.portals[i][1]].tipo!==4)throw Error('portal mismatch');}
  for(const g of l.gates)if(g.cells.length!==2||Math.abs(g.cells[0][0]-g.cells[1][0])+Math.abs(g.cells[0][1]-g.cells[1][1])!==1)throw Error('gate width');
  for(let side=0;side<2;side++){
   if(side){R.unmount(r);r=BarrierPuzzleDungeonRuntime.mountPath(s,stage,room,l,row.portals,null);}
   const st=r.state;place(r,r.portals[side]);walk(r,st.terminals[side]);if(r.entry!==side||st.primaryCompleted)throw Error('entry');
   const trace=cert.directions[side].solution,first=trace.findIndex(e=>e.action==='toggle');replay(r,trace.slice(0,first+1));const mask=st.mask,actions=st.actions;if(!actions||st.primaryCompleted)throw Error('premature');
   // Reset through native input, preserving entrance side. Then exit/reenter same side.
   input.comandos.resetSokoban.valor=true;s.mover(1/60);input.comandos.resetSokoban.valor=false;s.mover(1/60);if(st.mask!==st.initialMask||st.actions||r.entry!==side)throw Error('reset');
   // Change circuit from the entrance region and retrace movement only.
   replay(r,trace.slice(0,first+1));
   const begin=[Math.floor(s.pc.x/32)-r.x,Math.floor(s.pc.y/32)-r.y],queue=[begin],prev=new Map([[begin.join(','),null]]);let end=null;for(let j=0;j<queue.length;j++){const p=queue[j];if(p.join(',')===st.terminals[side].join(',')){end=p;break;}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[p[0]+dx,p[1]+dy],k=n.join(',');if(!prev.has(k)&&!S.blocked(st,...n)){prev.set(k,p);queue.push(n);}}}
   let changedPersistence=!!end;if(end){const route=[];for(let p=end;prev.get(p.join(','));p=prev.get(p.join(',')))route.push(p);for(const p of route.reverse())walk(r,p);}else{input.comandos.resetSokoban.valor=true;s.mover(1/60);input.comandos.resetSokoban.valor=false;s.mover(1/60);}
   const exitMask=st.mask,exitActions=st.actions;walk(r,r.portals[side]);if(r.entry!==null||st.primaryCompleted||st.mask!==exitMask||st.actions!==exitActions)throw Error('same-side exit');walk(r,st.terminals[side]);if(r.entry!==side||st.mask!==exitMask)throw Error('reentry persistence');
   input.comandos.resetSokoban.valor=true;s.mover(1/60);input.comandos.resetSokoban.valor=false;s.mover(1/60);const passes=[];let from=side;
   for(let n=0;n<4;n++){const before=st.mask,d=BarrierPuzzleSolver.traverse(l,from,before),count=st.actions;if(!d.safe)throw Error('unsafe repeat traversal');replay(r,d.solution);const after=st.mask;if(st.primaryCompleted||st.completed||st.actions-count!==d.minToggles||st.barriers.some(b=>S.permanentlyOpen(st,b)))throw Error('persistent completion');walk(r,r.portals[1-from]);if(r.entry!==null||st.mask!==after)throw Error('exit changed mask');walk(r,st.terminals[1-from]);if(r.entry!==1-from||st.mask!==after)throw Error('opposite reentry');passes.push({side:from,before,after,toggles:d.minToggles});from=1-from;}
   // Simulate an exterior detour (corridor route itself is outside this test).
   const carried=st.mask;walk(r,r.portals[from]);place(r,r.portals[1-from]);from=1-from;walk(r,st.terminals[from]);if(r.entry!==from||st.mask!==carried)throw Error('external reentry');const ext=BarrierPuzzleSolver.traverse(l,from,carried);if(!ext.safe)throw Error('external detour unsolvable');replay(r,ext.solution);if(st.completed||R.complete(r))throw Error('path can be disabled');walk(r,r.portals[1-from]);from=1-from;walk(r,st.terminals[from]);
   input.comandos.resetSokoban.valor=true;s.mover(1/60);input.comandos.resetSokoban.valor=false;s.mover(1/60);if(st.mask!==st.initialMask||st.actions||r.entry!==from||st.completed)throw Error('reset after traversals');rows.push({roomId:row.roomId,side,level:row.level,passes,externalDetour:{side:ext.side,mask:carried,toggles:ext.minToggles},persistent:true,changedPersistence});
  }
 }
 return {report,rows};})()`,c,{timeout:120000});cases.push({seed,rooms,...JSON.parse(JSON.stringify(r))});}
assert(cases[0].rows.length===2&&cases[1].rows.length===2&&cases[3].rows.length===2);assert(cases[2].report.attempts.some(a=>!a.accepted));
const c=load(1,12);c.location.search+='&bmBarrierNatural=0&bmBarrierPath=0&bmBarrierCombat=0';assert.equal(vm.runInContext('gerenciador.criarNovaDungeon(1); BarrierPathAgent.current===null&&BarrierPuzzleAgent.current===null&&BarrierPuzzleRuntime.regions(gerenciador.estagios[0].mapa).length===0',c),true);
console.log(JSON.stringify({passed:true,cases,control:true},null,2));
