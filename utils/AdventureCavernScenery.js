/* BM_CAVERN_ART_V1 — what the painter is told about one map of a published phase: the ground at the moment Lyra arrives, its regions, the floors that its
 * puzzles bring, the bases of its arena and the cells where no piece may stand. And the ground at any later moment, read from the cells of the Grid. Pure. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../model/AdventureCavernResult'):root.BMAdventureCavernResult,common?require('../model/AdventureNaturalTerrain'):root.BMAdventureNaturalTerrain);if(common)module.exports=api;else root.BMAdventureCavernScenery=api;})(globalThis,function(Result,T){'use strict';
const WALLS=new Set([6,11,12]),HOLES=new Set([8,9]);
/* was: the ground of the plan; tipo: the cell of the Grid now; fading: a wall that is going away. A closed barrier (13) stands on its floor. */
const shown=(was,tipo,fading)=>WALLS.has(tipo)&&!fading?T.ROCK:HOLES.has(tipo)?T.ABYSS:was===T.ROCK?T.FLOOR:was;
const inside=r=>Array.from({length:r.w*r.h},(_,i)=>({x:r.x+i%r.w,y:r.y+(i/r.w|0)})),geometry=(d,k,status='planned')=>d[k]?.status===status?d[k]:null;
/* Cells that the puzzles mount over the matrix of the plan, as native types. */
function mounted(d,lever,mapId){const out=[],put=(cells,tipo)=>{for(const c of cells)out.push({x:c.x,y:c.y,tipo});},box=geometry(d,'puzzleGeometry','committed'),shots=geometry(d,'projectileGeometry'),pits=geometry(d,'abyssGeometry'),l=lever?.local;
 if(box)put(box.boardPlan.walls,11);if(shots)for(const t of shots.native.tiles)put([t],t.tipo);if(pits)put(inside(pits.rect).filter(c=>pits.matrix[c.y][c.x]===6),8);if(l?.plan&&l.mapId===mapId)put(l.plan.groups[l.plan.initialState].cells,8);return out;}
/* Floors of their own: [{cells: [{x, y, tile}]}]. */
function boards(d){const out=[],box=geometry(d,'puzzleGeometry','committed'),shots=geometry(d,'projectileGeometry'),spikes=geometry(d,'spikeGeometry');
 if(box)out.push({cells:box.boardPlan.cells.map(c=>({x:c.x,y:c.y,tile:'board_rune'}))});
 if(shots){const cells=shots.native.tiles.filter(t=>t.tipo===2).map(t=>({x:t.x,y:t.y,tile:'board_strip'}));if(cells.length)out.push({cells});}
 // The same tiles that AdventureSpikeRuntime draws: they tell the groups apart.
 if(spikes){const {rect,layout}=spikes,group=new Map(layout.spikes.map(p=>[p.x+','+p.y,p.group])),one=layout.groups.length===1;out.push({cells:inside(rect).map(c=>{const g=group.get(c.x+','+c.y);return {...c,tile:'board_spike'+(one?(c.x-rect.x+c.y-rect.y)%2:g===undefined?2:g%2)};})});}
 return out;}
/* phase: the published phase (record, puzzleIndex, arena, lever, environment, keyDoor). null when the map is not of the caverns. */
function of(phase,mapId){const m=phase.record(mapId),made=m.descriptor.cavern&&Result.picture(m);if(!made)return null;const d=m.descriptor,terrain=made.map.terrain.map(r=>r.slice()),keep=new Set();
 for(const c of mounted(d,phase.lever,mapId))terrain[c.y][c.x]=shown(terrain[c.y][c.x],c.tipo,false);
 const near=(c,n)=>{for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++)keep.add((c.x+x)+','+(c.y+y));},things=Result.things({puzzles:{registry:{entries:phase.puzzleIndex.byMap(mapId)}},environment:phase.environment,keyDoor:phase.keyDoor,lever:phase.lever,arena:phase.arena},m);
 for(const t of things)for(const c of t.cells)near(c,['puzzle','arena','inimigo'].includes(t.kind)?0:1);for(const c of made.map.anchors??[])near(c,1);
 const arena=phase.arena?.mapId===mapId?phase.arena:null,pits=geometry(d,'abyssGeometry');
 const lever=phase.lever?.local;
 return {map:{...made.map,terrain},ground:made.map.terrain,regions:made.regions,gates:new Set((arena?.gates??[]).map(c=>c.x+','+c.y)),walls:geometry(d,'puzzleGeometry','committed')?.boardPlan.walls??[],holes:lever?.plan&&lever.mapId===mapId?lever.plan.groups.flatMap(g=>g.cells):[],options:{keep,boards:boards(d),...(arena?{gates:arena.gates.map(({x,y})=>({x,y})),battle:arena.cells.filter(c=>made.map.terrain[c.y][c.x]===T.FLOOR).map(({x,y})=>({x,y}))}:{}),...(pits?.surfaceWidth?{brink:{path:inside(pits.rect).filter(c=>pits.matrix[c.y][c.x]!==6),inset:(32-pits.surfaceWidth)/2}}:{})}};}
/* The ground now: cells[x][y] of the Grid; fades: cells that are dissolving. */
const now=(scenery,cells,fades)=>scenery.ground.map((row,y)=>row.map((was,x)=>{const c=cells[x][y];if(scenery.doors&&!scenery.doors.has(x+','+y))return was;return shown(was,c.tipo,fades?.has(c)===true);}));
/* What a puzzle can turn that ground into: the walls of its board gone, or the holes of a lever changed over. */
function next(scenery,ground){const out=[],turn=(cells,to)=>{const m=ground.map(r=>r.slice());for(const c of cells)m[c.y][c.x]=to(c);out.push(m);},open=c=>shown(scenery.ground[c.y][c.x],0);
 if(scenery.walls.some(c=>ground[c.y][c.x]===T.ROCK))turn(scenery.walls,open);if(scenery.holes.length)turn(scenery.holes,c=>ground[c.y][c.x]===T.ABYSS?open(c):T.ABYSS);if(scenery.doors?.size){const d=[...scenery.doors].map(k=>{const [x,y]=k.split(',').map(Number);return {x,y};});if(d.some(c=>ground[c.y][c.x]!==T.ROCK))turn(d,()=>T.ROCK);}return out;}
return Object.freeze({of,now,next,shown,boards,mounted});});
