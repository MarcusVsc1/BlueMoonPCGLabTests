/* Shared corner and passage maze lifecycle; terrain is committed by AdventurePhases, darkness is native. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMazeRuntime=api;})(globalThis,function(root){'use strict';
const records=new WeakMap();
function enabled(){return new URLSearchParams(root.location?.search||'').get('bmAdventurePuzzle')==='maze';}
function passageEnabled(){return new URLSearchParams(root.location?.search||'').get('bmAdventurePuzzle')==='maze-passage';}
function record(s){const r=s?._bmAdventure&&s.map?records.get(s.map):null;return r?.scene===s&&r.stage===s.estagio&&r.stageIndex===s.stageIndex?r:null;}
function mount(s,p,I=root.BMAdventurePuzzleCombatIsolation){if(!s?._bmAdventure||!s.map||!s.estagio||p?.status!=='planned'||p.mapId!==s._bmAdventure.mapIndex)throw Error('Plano de labirinto incompatível');const prior=records.get(s.map);if(prior){if(prior.scene!==s||prior.stage!==s.estagio||prior.plan!==p)throw Error('Registro de labirinto divergente');return prior;}
 const map=s.map,stage=s.estagio,rect=p.rect,passage=p.kind==='maze-passage',doors=passage?p.doors:[p.candidate.door];
 if(!Array.isArray(doors)||doors.length!==(passage?2:1)||doors.some(d=>!d||map.cells[d.x]?.[d.y]?.tipo!==0||map.cells[d.outside?.x]?.[d.outside?.y]?.tipo!==0))throw Error('Portas do labirinto invalidas');
 for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++)if(map.cells[x]?.[y]?.tipo!==p.matrix[y][x])throw Error('Matriz do labirinto divergente');
  const rewards=root.BMAdventureFunctionalRewardRuntime;
  const items=passage||rewards?.replaces(s,'maze')?[]:(root.BMAdventureRewardRuntime?.createPuzzleItems(s,'maze',p.goal.x,p.goal.y,p.level)??[s.gamer.criarPoder('heart',p.goal.x,p.goal.y)]);
  const item=items[0]??null;
  const room={cells:[{x:rect.x,y:rect.y}],roomWidth:rect.w,roomHeight:rect.h},r={scene:s,map,stage,stageIndex:s.stageIndex,plan:p,room,item,items,completed:false};
  I.register(map,passage?{rect,doors,kind:'maze'}:{rect,door:doors[0],outside:doors[0].outside,kind:'maze'});
  records.set(map,r);
  if(item){for(const reward of items)rewards?.mark(s,'maze',reward,p);stage.sprites.push(...items);s.incluirInimigos();}
  return r;
}
 function draw(s,D){const r=record(s);if(!r)return false;D.draw(r.room,s);return true;}
 function rewardVisible(s,position,D){const r=record(s);return !r||D.reveals(r.room,s,position);}
 function pickupVisible(s,item,D){
  const r=record(s);
  if(!r||r.plan.kind==='maze-passage')return true;
  const key=item._bmAdventureKeyDoorKey;
  const reward=r.items.includes(item)||(key&&root.BMAdventureFunctionalRewardRuntime?.replaces(s,'maze')&&
   root.BMAdventureFunctionalRewardRuntime.bound(s,'key',key));
  return !reward||D.reveals(r.room,s,item);
 }
 function collect(s,item){const r=record(s);if(!r||!r.item||r.completed||!(r.items??[r.item]).includes(item))return false;r.completed=true;return true;}
function status(s){const r=record(s);return r?r.plan.kind==='maze-passage'?{kind:'maze-passage',rect:{...r.plan.rect},doors:r.plan.doors.map(d=>({...d})),dark:true,reward:false}:{completed:r.completed,goal:{...r.plan.goal},rect:{...r.plan.rect},dark:true}:null;}
   return Object.freeze({enabled,passageEnabled,mount,record,draw,rewardVisible,pickupVisible,collect,status});});
