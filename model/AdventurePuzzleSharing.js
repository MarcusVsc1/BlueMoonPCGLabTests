/* A corner puzzle on a map that already holds something: a functional element (key, locked door, lava, boots, drain, lever) or one other puzzle.
 * The ground, the mechanisms and the other puzzle stay exactly as they were certified, and the newcomer has to fit around them. Only an enemy or a
 * reward that stood on its place moves, to the nearest cell that the placement of the game would accept: same roster, same budget, same variants.
 * The planner asks `hosts` and `survey` while it searches; the Protocol asks `certify` again on the finished record. Plain data, no RNG, no scene.
 * Never a host: the first map of the phase, its exit, the map of the arena, and a map whose floor is not one piece (the closed prize of a corner Mimic).
 * Never together: two passages (only corners come here) and two families that keep their plan in the same field (the maze and its passage). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(()=>common?require('./AdventurePhaseTopology'):root.BMAdventurePhaseTopology,()=>common?require('./AdventureNaturalTerrain'):root.BMAdventureNaturalTerrain);if(common)module.exports=api;else root.BMAdventurePuzzleSharing=api;})(globalThis,function(getTopology,getTerrain){'use strict';
const steps=Object.freeze(['shared','second']),GAP=2,NEAR=[[1,0],[-1,0],[0,1],[0,-1]];
const fields=Object.freeze({sokoban:'puzzleGeometry',mirrors:'mirrorGeometry',mimic:'mimicGeometry',maze:'mazeGeometry',spikes:'spikeGeometry',barriers:'barrierGeometry',projectiles:'projectileGeometry',abyss:'abyssGeometry'});
const fieldOf=family=>fields[family.replace(/-passage$/,'')];
const grow=(r,n)=>({x:r.x-n,y:r.y-n,w:r.w+2*n,h:r.h+2*n}),has=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
const border=r=>[...Array.from({length:r.w},(_,i)=>[{x:r.x+i,y:r.y-1},{x:r.x+i,y:r.y+r.h}]),...Array.from({length:r.h},(_,i)=>[{x:r.x-1,y:r.y+i},{x:r.x+r.w,y:r.y+i}])].flat();
const entries=pkg=>[...pkg.puzzles.registry.entries,...getTopology().corners(pkg)];
const on=(pkg,id)=>entries(pkg).filter(e=>e.mapId===id);
/* The pieces of the floor, without the closed cells: owner of each cell (-1: none) and how many there are. */
function pieces(m,closed){const h=m.length,w=m[0].length,own=new Int32Array(w*h).fill(-1);let count=0;
 for(let i=0;i<own.length;i++){if(own[i]>=0||closed[i]||m[(i/w)|0][i%w]!==0)continue;const q=[i];own[i]=count;
  for(let k=0;k<q.length;k++){const x=q[k]%w,y=(q[k]/w)|0;for(const [a,b] of NEAR){const j=(y+b)*w+x+a;if(m[y+b]?.[x+a]===0&&own[j]<0&&!closed[j]){own[j]=count;q.push(j);}}}count++;}
 return {own,count};}
/* What one map holds: the cells no newcomer may touch, and every state of its ground (lava whole, each position of the lever) with the puzzles shut.
 * Gives a function of the place, {rect,door?}: null when it does not fit, or the moves it asks for, a Map from the actor of the placement to its cell. */
function survey(pkg,m){const id=m.mapId,h=m.matrix.length,w=m.matrix[0].length,taken=new Uint8Array(w*h),shut=new Uint8Array(w*h),states=[],hubs=[];
 const mark=(set,r)=>{for(let y=Math.max(0,r.y);y<Math.min(h,r.y+r.h);y++)for(let x=Math.max(0,r.x);x<Math.min(w,r.x+r.w);x++)set[y*w+x]=1;},keep=(p,n=1)=>{if(p)mark(taken,grow({x:p.x,y:p.y,w:1,h:1},n));};
 for(const e of on(pkg,id)){mark(taken,grow(e.plan.rect,1+GAP));mark(shut,e.plan.rect);}
 const env=pkg.environment?.status==='planned'?pkg.environment.plan:null,wet=(env?.terrains??[]).filter(t=>t.mapId===id);
 for(const t of wet){t.cells.forEach(p=>keep(p));keep(t.target?.cell);}
 for(const o of [env?.boots,...(env?.mechanisms??[]),...(pkg.environment?.testOffers??[])])if(o?.mapId===id)keep(o.cell??(Number.isInteger(o.x)?o:null));
 const kd=pkg.keyDoor;for(const d of kd?.status==='planned'?kd.doors??[kd.door]:[]){if(d.keyMap===id)keep(d.keyCell);if(d.mountMap===id)keep(d.doorCell,2);}
 const lever=pkg.lever?.status==='planned'&&pkg.lever.local?.mapId===id?pkg.lever.local.plan:null;
 if(lever){keep(lever.lever);hubs.push(lever.lever);for(const g of lever.groups){g.cells.forEach(p=>keep(p));keep(m.descriptor.portals.find(p=>p.target===g.target),g.radius+1);}}
 const lava=wet.flatMap(t=>t.cells);for(const group of lever?lever.groups.map(g=>g.cells):[[]])for(const cells of lava.length?[[],lava]:[[]]){const closed=shut.slice();for(const p of [...group,...cells])closed[p.y*w+p.x]=1;states.push({closed,before:pieces(m.permanentMatrix,closed)});}
 const ways=[...m.descriptor.portals,...(m.descriptor.spatial?.anchors??[])];
 const actors=[...(m.placement?.enemies??[]),...(m.placement?.rewards??[])],spots=pool(m,taken,states,ways,hubs);
 // Its walls touch nothing, every piece of the ground stays one piece in every state, and its door gives on a way of the map. Spikes are a field
 // without walls or door: nothing may need to cross it, and a way reaches its border.
 const opens=q=>{const r=grow(q.rect,1),d=(q.door??q.doors?.[0])?.outside,solid=d?r:q.rect,from=d?[d]:border(q.rect);
  for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(taken[y*w+x])return false;
  return states.every(({closed,before})=>{const now=closed.slice();mark(now,solid);if(d&&now[d.y*w+d.x])return false;const after=pieces(m.permanentMatrix,now);if(after.count!==before.count)return false;
   const seen=new Set();for(let i=0;i<now.length;i++)if(after.own[i]>=0)seen.add(before.own[i]);const at=p=>after.own[p.y*w+p.x];
   return seen.size===before.count&&from.some(f=>{const mine=at(f);return mine>=0&&ways.some(p=>at(p)===mine)&&hubs.every(p=>at(p)===mine);});});};
 return q=>{if(!opens(q))return null;const r=grow(q.rect,2),moves=new Map(),here=a=>moves.get(a)??a,far=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  for(const a of actors)if(has(r,a.x,a.y)){let best=null;for(const c of spots(a.kind)){const n=far(a,c);if((!best||n<best.n)&&!has(r,c.x,c.y)&&actors.every(o=>o===a||has(r,o.x,o.y)&&!moves.has(o)||far(here(o),c)>=4))best={n,x:c.x,y:c.y};}
   if(!best)return null;moves.set(a,{x:best.x,y:best.y});}
  return moves;};}
/* Where an actor may be moved to, by kind, with the limits of AdventureContentPlacement (four steps from every arrival, a clear 3x3 for the two that need
 * it) and on a way of the map in every state. Open floor all around first. A reward always has it, so that it closes no way; bridges stay free. */
function pool(m,taken,states,ways,hubs){const g=m.permanentMatrix,w=g[0].length,bridge=m.descriptor.cavern?.map.terrain,T=bridge&&getTerrain(),all=[];
 const wide=(x,y)=>[-1,0,1].every(b=>[-1,0,1].every(a=>g[y+b]?.[x+a]===0&&!taken[(y+b)*w+x+a]));
 for(let y=1;y<g.length-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(g[y][x]!==0||taken[i]||ways.some(p=>Math.abs(p.x-x)+Math.abs(p.y-y)<4))continue;
  if(bridge&&[[0,0],...NEAR].some(([a,b])=>bridge[y+b][x+a]===T.CROSSING))continue;
  if(!states.every(({before:{own}})=>own[i]>=0&&ways.some(p=>own[p.y*w+p.x]===own[i])&&hubs.every(p=>own[p.y*w+p.x]===own[i])))continue;all.push({x,y,wide:wide(x,y)});}
 const open=all.filter(c=>c.wide);return kind=>open.length||!['morcego','caveira','diabinho','ogro','slime'].includes(kind)?open:all;}
/* The record with the newcomer on it. */
function compose(pkg,old,ground,plan){const moves=survey(pkg,old)(plan.candidate);if(!moves)return null;const all=[...moves],same=(a,b)=>a.kind===b.kind&&a.slot===b.slot&&a.x===b.x&&a.y===b.y;
 const moved=p=>{const to=all.find(([a])=>same(a,p))?.[1];return to?Object.freeze({...p,...to}):p;},settle=c=>!c||!all.length?c:Object.freeze({...c,...(c.enemies?{enemies:Object.freeze(c.enemies.map(moved))}:{}),...(c.rewards?{rewards:Object.freeze(c.rewards.map(moved))}:{})});
 return Object.freeze({...old,...ground,placement:settle(old.placement),variantBudget:settle(old.variantBudget),encounter:settle(old.encounter)});}
/* step 'shared': the map has a functional element and no puzzle. 'second': it has exactly one puzzle, with or without an element. */
function hosts(pkg,step){const functional=getTopology().obstacleMaps(pkg);
 return pkg.maps.filter(m=>{const n=on(pkg,m.mapId).length;return m.mapId!==pkg.graph.entry&&m.mapId!==pkg.graph.exit&&m.mapId!==pkg.arena?.mapId&&(step==='shared'?n===0&&functional.has(m.mapId):n===1)&&pieces(m.matrix,new Uint8Array(m.matrix.length*m.matrix[0].length)).count===1;});}
// Barriers from N2 on need enemies of the map inside the board, and here the roster stays outside.
const fits=(m,family,level)=>m.descriptor[fieldOf(family)]==null&&!(family==='barriers'&&level>1);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* pkg: the plan before; m: the record after. Returns what is wrong, or null. */
function certify(pkg,m,e,step){const old=hosts(pkg,step).find(r=>r.mapId===m.mapId),r=grow(e.plan.rect,1);if(!steps.includes(step)||!old||getTopology().isPassage(e.family)||!fits(old,e.family,e.level))return 'host';
 const want=compose(pkg,old,{},e.plan);if(!want)return 'place';
 for(const k of ['placement','variantBudget','encounter'])if(!same(m[k],want[k]))return 'content';
 for(const k of ['matrix','permanentMatrix'])if(!m[k].every((row,y)=>row.every((v,x)=>has(r,x,y)||v===old[k][y][x])))return 'ground';
 return same(m.descriptor.portals,old.descriptor.portals)&&Object.values(fields).every(f=>f===fieldOf(e.family)||same(m.descriptor[f]??null,old.descriptor[f]??null))?null:'neighbour';}
return Object.freeze({steps,GAP,fieldOf,hosts,fits,survey,compose,certify});});
