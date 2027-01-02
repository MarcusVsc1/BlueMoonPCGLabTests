/* Adventure-only lifecycle adapter. Uses native sprites, collision, MCTS and solver. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSokoban=api;})(globalThis,function(root){'use strict';
const sessions=new WeakMap(),ID='sokoban',key=p=>`${p.x},${p.y}`;
const enabled=()=>new URLSearchParams(root.location?.search||'').get('bmAdventurePuzzle')==='sokoban';
function record(s){const r=s?._bmAdventure&&s.map?sessions.get(s.map):null;return r?.run===s._bmAdventure?r:null;}
function selected(s){if(!s?._bmAdventure)return false;const p=root.BMAdventurePhases?.puzzlePlan(s);return p?.status==='committed'&&p.mapId===s._bmAdventure.mapIndex;}
function generateBoard(m,enclosure,seed,level){const N=typeof module==='object'&&module.exports?require('./AdventurePuzzleNative'):root.BMAdventurePuzzleNative;return N.generateBoard(m,enclosure,seed,level); }
function install(s,d,m){if(!selected(s)||record(s))return false;const geometry=d.puzzleGeometry;
 if(geometry?.status!=='committed'){sessions.set(s.map,{run:s._bmAdventure,status:'refused',reason:geometry?.reason??'no-precomposition-region',reservation:{reservations:[],refusals:[{id:ID,reason:geometry?.reason??'no-precomposition-region'}],diagnostics:geometry?.diagnostics??null},geometry,generationStats:geometry?.generationStats??null,rejections:geometry?.rejections??[]});return false;}
 const r=geometry.reservation,reserve={reservations:[r],excludedCells:geometry.excludedCells,refusals:[],diagnostics:geometry.diagnostics},P=root.BMAdventureSokobanPlan;
 const result={plan:geometry.boardPlan,rejections:geometry.rejections??[],stats:geometry.generationStats};
 if(!P.certify(m,result.plan,{status:'solved',pushes:result.plan?.solution}))throw Error('Sokoban: solucao diverge da geometria reservada');
 const p=result.plan,tiles=p.cells.map(q=>CollisionSystem.tile(s.map,q.x,q.y));if(tiles.some(t=>!t||t.tipo!==0))throw Error('Sokoban: reserva diverge do Grid');
 const rim=p.rim.map(q=>CollisionSystem.tile(s.map,q.x,q.y));if(rim.some(t=>!t||t.tipo!==6)||CollisionSystem.tile(s.map,p.door.x,p.door.y)?.tipo!==0)throw Error('Sokoban: perimetro diverge do Grid');
 for(const tile of rim)tile.tipo=6;
 const walls=new Set(p.walls.map(key)),boxes=new Set(p.boxes.map(key));for(const q of p.cells)CollisionSystem.tile(s.map,q.x,q.y).tipo=walls.has(key(q))?11:boxes.has(key(q))?7:0;
 const make=(name,q)=>{const sprite=s.gamer[name](q.x,q.y);sprite.scene=s;return sprite;};
  const rewards=root.BMAdventureFunctionalRewardRuntime;
  const items=rewards?.replaces(s,'sokoban')?[]:(root.BMAdventureRewardRuntime?.createPuzzleItems(s,'sokoban',p.start.x,p.start.y,geometry.level)??[s.gamer.criarPoder('heart',p.start.x,p.start.y)]);
  const collectible=items[0]??null;
   if(collectible){
    const {x,y}=root.BMAdventurePuzzleRewardSpatial.planPosition({matrix:m},{family:'sokoban',plan:geometry});
    for(const item of items){Object.assign(item,{scene:s,swCD:.6,x,y});rewards?.mark(s,'sokoban',item,geometry,geometry.level);}
   }
  const puzzle={_bmAdventureSokoban:true,boxes:p.boxes.map(q=>make('criarCaixaSokoban',q)),goals:p.goals.map(q=>make('criarGoalSokoban',q)),room:{cells:p.cells,roomWidth:p.rect.w,roomHeight:p.rect.h},startCell:{x:p.start.y-p.rect.y,y:p.start.x-p.rect.x},countDown:.5,collectible,rewardItems:items,difficulty:p.analysis};
  if(!collectible){
    puzzle.rewardAnchor=rewards.anchor(s,'sokoban');
   puzzle.rewardPreview=scene=>rewards.preview(scene,'sokoban');
  }
 root.BMAdventureSokobanFloor.register(s.map,puzzle);
 root.BMAdventurePuzzleCombatIsolation.register(s.map,p);
 s.sokobans.push(puzzle); // native Scene/CollisionSystem render, push and completion
 sessions.set(s.map,{run:s._bmAdventure,status:'active',puzzle,plan:p,reservation:reserve,rejections:result.rejections,generationStats:result.stats,geometry,resets:0,rejectedPushes:0,map:s.map});return true;}
// Check the exact solver domain; the only external doorway adjoins start.
// A sword push from outside the board is never part of the solver's state space.
function canPush(s,puzzle,box,dir){if(!puzzle?._bmAdventureSokoban)return true;const r=record(s);if(!r||r.puzzle!==puzzle||r.map!==s.map||r.status!=='active')return false;const x=box.posX,y=box.posY,P=root.BMAdventureSokobanPlan;const ok=P.inRect(r.plan.rect,{x:x-dir.x,y:y-dir.y})&&P.inRect(r.plan.rect,{x:x+dir.x,y:y+dir.y});if(!ok)r.rejectedPushes++;return ok;}
// The original completion animation is retained. If leaving after the last logical
// push, finish the normal sequence at black, before the outgoing arrays are cached.
function leave(s){const r=record(s);if(!r||r.map!==s.map||r.status!=='active')return;const p=r.puzzle;if(!s.sokobans.includes(p)){r.status='completed';root.BMAdventurePuzzleCombatIsolation.complete(s.map,'sokoban');return;}const all=p.boxes.every(b=>p.goals.some(g=>b.posX===g.posX&&b.posY===g.posY));if(all||p._bmRuneComplete){for(const b of p.boxes)delete b._bmRuneSlide;comportarSokoban(p,0);comportarSokoban(p,1.5);r.status='completed';root.BMAdventurePuzzleCombatIsolation.complete(s.map,'sokoban');return;}
 // Same native reset logic, without moving Lyra or resetting other entities.
 if(!CollisionSystem.restorePuzzleBoxes(p,s))throw Error('Sokoban: reset incompatível');r.resets++;}
 function completed(s,p){
  const r=record(s);if(r?.puzzle!==p||r.status==='completed')return;
  r.status='completed';root.BMAdventurePuzzleCombatIsolation.complete(r.map,'sokoban');
  if(!p.collectible){root.BMAdventureFunctionalRewardRuntime?.complete(s,'sokoban');return;}
  root.BMAdventureRewardRuntime?.complete(s,p.collectible);
  for(const item of p.rewardItems??[p.collectible])if(!s.estagio.sprites.includes(item))s.estagio.sprites.push(item);
  s.incluirInimigos();
 }
 function snapshot(s){const r=record(s);if(!r){const p=root.BMAdventurePhases?.puzzlePlan(s);return p?.status==='refused'?{status:'refused',reason:p.reason,diagnostics:p.diagnostics}:null;}return {status:r.status,reason:r.reason??null,plan:r.plan??null,reservation:r.reservation,geometry:r.geometry??null,rejections:r.rejections??[],generationStats:r.generationStats??null,resets:r.resets??0,rejectedPushes:r.rejectedPushes??0,boxes:r.puzzle?.boxes.map(b=>({x:b.posX,y:b.posY}))??[],rewardAvailable:!!r.puzzle&&s.map===r.map&&(r.puzzle.rewardItems??[r.puzzle.collectible]).some(item=>s.spritesPoder.includes(item))};}
return Object.freeze({enabled,selected,generateBoard,install,leave,canPush,completed,snapshot});
});
