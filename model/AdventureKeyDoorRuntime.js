/* Native key inventory and sword interaction; independent persistent gates per run. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureKeyDoorRuntime=api;})(globalThis,function(){'use strict';
const runs=new WeakMap(),active=s=>s?._bmMode==='adventure'&&s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex&&s._bmAdventure.phaseIndex===0;
const doors=p=>p?.status==='planned'?(Array.isArray(p.doors)?p.doors:[p.door]):[];
function mount(s,plan){
 if(!active(s)||!plan)return false;const run=s._bmAdventure;let v=runs.get(run);
 if(!v){v={plan,mounted:new WeakSet(),entries:new Map(doors(plan).map(d=>[d.id,{d,opened:false,key:null,door:null,attempts:new WeakSet()}]))};runs.set(run,v);}
 if(v.plan!==plan)throw Error('Key/door plan changed');if(v.mounted.has(s.map)||plan.status!=='planned')return false;
 const id=run.mapIndex,add=[];
 // Check all local mounts before changing the grid. Other gates remain independent.
 for(const e of v.entries.values())if(id===e.d.mountMap&&!e.opened&&s.map.cells[e.d.doorCell.x]?.[e.d.doorCell.y]?.tipo!==0)throw Error('Key/door portal not floor');
 for(const e of v.entries.values()){
  const d=e.d;
  if(id===d.keyMap&&!e.key&&!globalThis.BMAdventureFunctionalRewardRuntime?.deferred(s,'key',d.id)){const sprite=s.gamer.criarChave(d.keyCell.x,d.keyCell.y,d.color);sprite._bmAdventureKeyDoorKey=d.id;globalThis.BMAdventureRewardRuntime?.tagTarget(s,d.id,sprite);e.key=sprite;add.push(sprite);}
  if(id===d.mountMap&&!e.opened){const sprite=s.gamer.criarPorta(d.doorCell.x,d.doorCell.y,d.color);sprite._bmAdventureKeyDoor=d.id;/* gate art belongs to the stair renderer; retain the native collision sprite */sprite.desenhar=function(){};e.door=sprite;s.map.cells[d.doorCell.x][d.doorCell.y].tipo=10;add.push(sprite);}
 }
 if(add.length){s.estagio.sprites.push(...add);s.incluirInimigos();}v.mounted.add(s.map);return !!add.length;
}
 function localEntry(s,id){
  const v=active(s)&&runs.get(s._bmAdventure),e=v?.entries.get(id),d=e?.d;
  return d&&d.keyMap===s._bmAdventure.mapIndex&&!e.opened?e:null;
 }
 function keySprite(s,door,position){
  const {cell,x,y}=position??{};
  // 2 is the walkable cold floor of the native shooter waiting strips.
  if(!cell||![0,2].includes(s.map.cells[cell.x]?.[cell.y]?.tipo))return null;
  const sprite=s.gamer.criarChave(cell.x,cell.y,door.color);if(!sprite)return null;
  sprite.x=x;sprite.y=y;return sprite;
 }
 function previewKey(s,id,position){
  const e=localEntry(s,id);
  return e&&!e.key?keySprite(s,e.d,position):null;
 }
 function releaseKey(s,id,position){
  const e=localEntry(s,id);
  if(!e)return false;
  if(e.key)return true;
   const sprite=keySprite(s,e.d,position);if(!sprite)return false;
   sprite._bmAdventureKeyDoorKey=id;
   const rewards=globalThis.BMAdventureFunctionalRewardRuntime;
   if(rewards?.replaces(s,'spikes'))sprite._bmAdventureSpikeReward=true;
   rewards?.decorate(s,id,sprite);
  globalThis.BMAdventureRewardRuntime?.tagTarget(s,id,sprite);
  e.key=sprite;s.estagio.sprites.push(sprite);s.incluirInimigos();return true;
 }
function closed(s,target){if(!active(s))return false;const v=runs.get(s._bmAdventure);if(!v)return false;const id=s._bmAdventure.mapIndex;return [...v.entries.values()].some(({d,opened})=>!opened&&(id===d.mountMap&&target===d.targetMap||id===d.targetMap&&target===d.mountMap));}
function tryDoor(s,door,sword){if(!door?._bmAdventureKeyDoor)return null;const v=active(s)&&runs.get(s._bmAdventure),e=v?.entries.get(door._bmAdventureKeyDoor),d=e?.d;if(!d||e.opened||door!==e.door||s._bmAdventure.mapIndex!==d.mountMap||!sword||typeof sword!=='object')return false;if(e.attempts.has(sword))return false;e.attempts.add(sword);if(!e.key||s.inventory.selectedItem()!==e.key){s.inventoryHUD.feedback(false);return false;}if(s.map.cells[d.doorCell.x][d.doorCell.y].tipo!==10)return false;if(!s.inventory.tryDoor(s,door,sword))return false;s.map.cells[d.doorCell.x][d.doorCell.y].tipo=0;e.opened=true;return true;}
function status(s){const v=active(s)&&runs.get(s._bmAdventure);if(!v)return null;const snapshot=e=>({door:e.d,opened:e.opened,held:!!e.key&&[...s.inventory.consumables.nodes()].some(n=>n.item===e.key)});if(Array.isArray(v.plan.doors))return {status:v.plan.status,reason:v.plan.reason,mode:v.plan.mode,doors:[...v.entries.values()].map(snapshot)};return {status:v.plan.status,reason:v.plan.reason,door:v.plan.door,opened:false,held:false,...(v.entries.size?snapshot(v.entries.values().next().value):{})};}
// Read-only presentation projections, with no change to planning or gate state.
function visual(s,target){const v=active(s)&&runs.get(s._bmAdventure);if(!v)return null;const id=s._bmAdventure.mapIndex;for(const {d,opened} of v.entries.values())if(!opened&&(id===d.mountMap&&target===d.targetMap||id===d.targetMap&&target===d.mountMap))return {color:d.color,reverse:id===d.targetMap};return null;}
function floor(s,map,x,y){const v=active(s)&&runs.get(s._bmAdventure);if(!v||s.map!==map||map.cells[x]?.[y]?.tipo!==10)return false;return [...v.entries.values()].some(({d,opened})=>!opened&&d.mountMap===s._bmAdventure.mapIndex&&d.doorCell.x===x&&d.doorCell.y===y);}
 return Object.freeze({mount,closed,tryDoor,status,visual,floor,previewKey,releaseKey,clearRun:run=>runs.delete(run)});});
