/* Conditional combat isolation. The active region is not an extra terrain ring. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleCombatIsolation=api;})(globalThis,function(root){'use strict';
const regions=new WeakMap(),entered=new WeakMap();
function register(map,{rect,door,outside,doors,kind='sokoban'}){
 const multiple=doors!==undefined,access=multiple?doors:[{...door,outside}];
 if(!map||!rect||![rect.x,rect.y,rect.w,rect.h].every(Number.isInteger)||rect.w<1||rect.h<1||!Array.isArray(access)||access.length!==(multiple?2:1)||access.some(d=>![d?.x,d?.y,d?.outside?.x,d?.outside?.y].every(Number.isInteger))||new Set(access.map(d=>`${d.x},${d.y}`)).size!==access.length)throw Error('Regiao de isolamento invalida');
  if(!['sokoban','mimic','maze','barriers','projectiles'].includes(kind)||multiple&&kind==='sokoban')throw Error('Tipo de isolamento invalido');
 const first=access[0];put(map,[...list(map).filter(r=>r.kind!==kind),Object.freeze({kind,rect:Object.freeze({...rect}),door:Object.freeze(multiple?{x:first.x,y:first.y}:{...door}),outside:Object.freeze({...first.outside}),...(multiple?{doors:Object.freeze(access.map(d=>Object.freeze({x:d.x,y:d.y,outside:Object.freeze({...d.outside})})))}:{})})]);
}
// One region for each isolating puzzle of the map, never two of the same kind. One alone is its own domain; more than one are read through a
// frozen set, which keeps its identity until a puzzle comes or is solved.
const list=map=>{const r=regions.get(map);return r?r.regions??[r]:[];};
function put(map,all){if(!all.length)regions.delete(map);else regions.set(map,all.length===1?all[0]:Object.freeze({regions:Object.freeze(all)}));}
// Solving one puzzle opens only its own region.
function complete(map,kind){if(map)put(map,kind===undefined?[]:list(map).filter(r=>r.kind!==kind));}
// Same immutable region identity for collision and derived movement views.
const regionForMap=map=>regions.get(map)??null;
const domain=s=>s?._bmAdventure&&s.map?regionForMap(s.map):null;
// The region where Lyra is; outside of all of them, the only one of the map, if it is the only one.
const region=s=>{const r=domain(s);if(!r?.regions)return r;const z=s.map.SIZE||32,x=Math.floor(s.pc?.x/z),y=Math.floor(s.pc?.y/z);return r.regions.find(q=>containsCell(q,x,y))??null;};
const inRect=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
// The doorway belongs to the same combat domain as the active board.
// Use the identical tile predicate for incoming/outgoing damage and enemy occupancy.
function inside(s){const p=s?.pc,z=s?.map?.SIZE||32;return !!(p&&blockedCell(s,Math.floor(p.x/z),Math.floor(p.y/z)));}
function containsCell(r,x,y){if(r?.regions)return r.regions.some(q=>containsCell(q,x,y));return !!(r&&(inRect(r.rect,x,y)||(r.doors||[r.door]).some(d=>x===d.x&&y===d.y)));}
function blockedCell(s,x,y){return containsCell(domain(s),x,y);}
function blocksMovement(sprite,map,x,y){return sprite?.props?.tipo==='npc'&&!sprite.props.bmMimic&&sprite.scene?.map===map&&blockedCell(sprite.scene,x,y);}
function blocksMagic(s){return inside(s)&&region(s).kind==='sokoban';}
function tagShot(s,shot){if(inside(s)&&region(s).kind!=='sokoban'&&shot?.props?.tipo==='tiro')shot._bmPuzzleOnly=true;return shot;}
function tagSword(s,shot){if(inside(s)&&shot?.props?.modelo==='espada')shot._bmPuzzleOnly=true;return shot;}
function canHit(s,shot){return !inside(s)&&!shot?._bmPuzzleOnly;}
function cancelEnemy(s,e){root.BMAdventurePursuitVariants?.disengage(s,e);root.BMAdventureOgreImpact?.cancel?.(e);root.BMAdventureShieldCounter?.cancel?.(e);if(root.BMAdventureSlime?.is(e))root.BMAdventureSlime.settle(e);e.vx=e.vy=0;}
function update(s){if(!s||!s._bmAdventure)return false;const r=region(s),now=inside(s),old=entered.get(s);if(!now){entered.delete(s);return false;}if(old===r)return true;entered.set(s,r);for(const shot of s.spritesT||[]){if(shot.props?.modelo==='espada')tagSword(s,shot);else if(!s.toRemove.includes(shot))s.toRemove.push(shot);}for(const e of s.spritesE||[])cancelEnemy(s,e);root.BMAdventureUltimateRuntime?.isolate(s);return true;}
// Only while Lyra is inside: clear the doorway by a short collision-limited retreat.
// No movement ban on the exterior, no teleport, no HP/cooldown reset.
function retreat(s,e,dt,C){const r=region(s);if(!r||!inside(s)||!(e.vidas>0)||!(dt>0)||!(e.vm>0)||e.atingido>0||e.charStop>0)return false;const z=s.map.SIZE||32,access=r.doors||[r.door],distance=d=>Math.hypot(e.x-(d.x+.5)*z,e.y-(d.y+.5)*z),nearest=access.reduce((a,b)=>distance(b)<distance(a)?b:a),cx=(nearest.x+.5)*z,cy=(nearest.y+.5)*z,d=distance(nearest);if(d>=1.5*z)return false;const step=Math.min(e.vm,64)*dt;const choices=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>({dx,dy,gain:Math.hypot(e.x+dx*step-cx,e.y+dy*step-cy)-d})).filter(q=>q.gain>1e-8).sort((a,b)=>b.gain-a.gain);for(const q of choices){const axis=q.dx?'x':'y',v=C.axis(e,s.map,(q.dx||q.dy)*step,axis);if(Math.abs(v)>1e-8){C.sync(e,s.map);return true;}}return false;}
return Object.freeze({register,complete,region,regionForMap,containsCell,inside,blockedCell,blocksMovement,blocksMagic,tagShot,tagSword,canHit,update,cancelEnemy,retreat});});
