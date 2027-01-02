/* Laboratory of the caverns — the arena of a natural chamber inside the partida. Entrance, closing, births, combat, victory and reward are the native
 * CombatArena and its rewards; what is told to it are the cells of the chamber and all of its accesses. An arena with no list of cells goes to the game's own. */
(function(root){'use strict';
const own=root.BMAdventureArenaRuntime,records=new WeakMap(),TILE=own.TILE,record=s=>s?._bmAdventure&&s.map?records.get(s.map)??null:null;
function mount(s,plan){if(!plan?.cells)return own.mount(s,plan);if(!s?._bmAdventure||!s.map||plan.mapId!==s._bmAdventure.mapIndex||records.has(s.map))return false;
 const map=s.map,cells=new Set(plan.cells.map(CombatArena.key)),spots=plan.spawnCells,r={map,plan,items:null,dry:plan.cells.filter(c=>root.BMCavernasPartida.result.maps.find(m=>m.mapId===plan.mapId).map.terrain[c.y][c.x]===root.BMAdventureNaturalTerrain.FLOOR)};
 r.arena={map,cells,gates:plan.gates.map(g=>({...g})),spawnCells:spots,state:'ready',saved:[],members:new Set(),markers:[],
  specs:plan.enemies.map((enemy,i)=>({type:enemy.kind,enemy,direction:i%4,preferred:spots[Math.floor((i+.5)*spots.length/plan.enemies.length)]})),
  adventure:{create(scene,spec,p){const e=BMAdventureCombat.createEnemy(scene,{...spec.enemy,x:p.x,y:p.y});e.provocou=true;e.direcao=spec.direction;return e;},
   cleared(scene){if(r.items)return;const at=[plan.reward,...CombatArena.around(plan.reward)].find(c=>!CombatArena.overlapsTile(scene.pc,c,32))??plan.reward;r.items=BMAdventureRewardRuntime.createPuzzleItems(scene,'arena',at.x,at.y);scene.estagio.sprites.push(...r.items);scene.incluirInimigos();}}};
 map._bmAdventureArena=true;map._bmCombatArenas=[r.arena];records.set(map,r);return true;}
const reward=s=>{const r=record(s);return r?r.items?{items:r.items,rect:r.plan.rect}:null:own.reward(s);};
/* The battle floor of the game on the dry cells alone: shallow water keeps its own look and rock stays rock. As in the game, it is there before, during and after. */
function draw(s){const r=record(s);if(!r)return own.draw(s);if(root.BMCavernasPartida.style)return true; // the proposals of art bring this floor in their own picture
 const img=s.assets.img('adventureSpikeFloor');if(!s.ctx||!img||img.complete===false||img.naturalWidth<TILE.x+TILE.size||img.naturalHeight<TILE.y+TILE.size)return false;
 const c=s.ctx;c.save();try{c.imageSmoothingEnabled=false;for(const {x,y} of r.dry)c.drawImage(img,TILE.x,TILE.y,TILE.size,TILE.size,x*32-s.cameraX,y*32-s.cameraY,32,32);}finally{c.restore();}return true;}
const status=s=>{const r=record(s);return r?{state:r.arena.state,members:r.arena.members.size,rect:{...r.plan.rect},gates:r.plan.gates.map(g=>({...g})),rewarded:!!r.items}:own.status(s);};
root.BMAdventureArenaRuntime=Object.freeze({TILE,mount,reward,draw,status});})(globalThis);
