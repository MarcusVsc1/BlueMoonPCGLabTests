/* Blue Moon 2A — executable witness, using the 1C controller and native collision. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicSolver'),require('./MimicObjectives'));else root.BMMimicReplay=factory(root.BMMimicSolver,root.BMMimicObjectives);})(globalThis,function(S,O){
'use strict';
function verify(layout,witness,{collision:C,hz=60,speed=135,box={w:12,h:12},maxFrames=30000}={}){
 const a=S.normalize(layout);if(!C||!(hz>0&&speed>0)||!Number.isFinite(hz+speed)||!Number.isInteger(maxFrames)||maxFrames<1)throw Error('Parâmetros de replay inválidos');
 if(!Array.isArray(witness)||witness.some(v=>!Array.isArray(v)||v.length!==3||!S.dirs.some(d=>d[0]===v[0]&&d[1]===v[1])||!Number.isInteger(v[2])||v[2]<1))throw Error('Trajeto inválido');
 const {w,h}=a.room,z=32,dt=1/hz,world=i=>[i%w+1,Math.floor(i/w)+1],center=i=>{const [x,y]=world(i);return {x:(x+.5)*z,y:(y+.5)*z};};
 const patterns=['nearest','floor','ceil','per-segment-nearest','per-tile-nearest'];
 const results=[];
 for(const policy of patterns){
  const cells=Array.from({length:w+2},(_,x)=>Array.from({length:h+2},(_,y)=>({tipo:x===0||y===0||x===w+1||y===h+1||a.blocked.has((y-1)*w+x-1)?6:0})));
  const scene={map:{SIZE:z,COLUMNS:w+2,LINES:h+2,cells}};
  const pc=scene.pc={scene,...center(a.t),w:box.w,h:box.h,collisionBox:{...box},hurtBox:{...box},standardSpd:speed,props:{tipo:'pc'},vidas:7,imune:0,vx:0,vy:0};
  let contacts=0,completion=0,frames=0,planned=0,executed=0;const inputs=[];
  const game=O.create({scene,room:{x:1,y:1,w,h},trigger:world(a.t),spawn:world(a.m),mode:a.mode,objective:{kind:a.kind,mimic:a.targets.map(world),...(a.p>=0?{player:world(a.p)}:{})},collision:C,onContact:()=>contacts++,onComplete:()=>completion++});
  function tick(dx,dy){pc.vx=dx*speed;pc.vy=dy*speed;const intent=game.capture();C.move(pc,dt);frames++;game.update(intent,dt);}
  tick(0,0);const initial=game.status();if(!initial.active)throw Error('Falha na materialização inicial');
  outer:for(const [dx,dy,count] of witness){const ideal=count*z/speed*hz;planned+=ideal;let steps=policy==='per-tile-nearest'?Math.round(z/speed*hz)*count:policy==='per-segment-nearest'?Math.round(ideal):Math[policy==='nearest'?'round':policy](planned)-executed;let used=0;
   while(used<steps&&!game.status().done&&contacts===0&&frames<maxFrames){tick(dx,dy);used++;executed++;}if(used)inputs.push({dx,dy,frames:used});if(game.status().done||contacts||frames>=maxFrames)break outer;
  }
  const s=game.status(),r={policy,passed:s.done&&contacts===0&&completion===1,frames,contacts,completion,progress:s.objective.progress,inputs,final:{player:{x:pc.x-z+a.room.x*z,y:pc.y-z+a.room.y*z},mimic:s.active?{x:s.active.x-z+a.room.x*z,y:s.active.y-z+a.room.y*z}:null}};results.push(r);
  if(r.passed)return {passed:true,hz,speed,box:{...box},witness:r,attempts:results};
 }
 return {passed:false,hz,speed,box:{...box},witness:null,attempts:results,reason:'Nenhum replay cardinal de duração testada concluiu sem contato; não prova impossibilidade física.'};
}
function certify(layout,options={}){const logical=S.solve(layout,options);const physical=logical.solvable===true?verify(layout,logical.witness,options):null;return {certified:logical.exhaustive&&logical.solvable===true&&logical.recovery.allRecoverable&&physical?.passed===true,logical,physical};}
return Object.freeze({verify,certify});});
