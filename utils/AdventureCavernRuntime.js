/* BM_CAVERN_RUNTIME_V1 — a phase in the caverns while it is played: the picture under Lyra, the ones she may need next, bodies in shallow water and the sound of
 * the place. Only the theme of the phase turns it on. Looks and sound only: cells, collision and the order of drawing stay native. */
(function(root){'use strict';
const Campaign=root.BMAdventureCampaign,Scenery=root.BMAdventureCavernScenery,Art=root.BMAdventureCavernArt,T=root.BMAdventureNaturalTerrain,THEME='cavernas',Z=32;
const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex,themed=(s,phase)=>active(s)&&Campaign.themeOf(s._bmAdventure,phase)===THEME;
const Phases=()=>root.BMAdventurePhases,Rooms=root.BMAdventureCavernRooms,Boss=()=>root.BMAdventureBossRuntime,ENTRY=root.BMAdventurePreparation.INDEX;

/* ---- places ---- the scenery of a map, or of a room with a fixed design; null where the caverns do not reach. */
const phases=new WeakMap(),known=p=>phases.get(p)??phases.set(p,new Map()).get(p);
function scenery(s,index=s._bmAdventure.mapIndex,phase){if(index===ENTRY)return Rooms.antechamber();if(index<0||Boss()?.isRoom(s,index)){const d=Boss()?.descriptor(s,index)?.room;return d&&d.role!=='interlude'?Rooms.boss(d,Boss().bossOf(s)?.id):null;}const p=Phases().published(s);if(!p||phase!==undefined)return null;const m=known(p);if(!m.has(index))m.set(index,Scenery.of(p,index));return m.get(index);}
const holds=s=>themed(s)&&!!s.map&&!!scenery(s);
/* Where Lyra may go from here. */
function ahead(s){const i=s._bmAdventure.mapIndex,p=Phases().published(s);if(i===ENTRY){if(!p)return [];const first=root.BMAdventureShortcuts?.map(p.mapIds.length)??p.graph.entry;return [first,...p.record(first).descriptor.portals.filter(q=>!q.phase).map(q=>q.target)];}
 if(i<0||!p||Boss()?.isRoom(s,i))return Boss()?.after(s,i)??[];return p.record(i).descriptor.portals.map(q=>q.phase?Boss()?.first(s):q.target).filter(j=>j!==null&&j!==undefined);}

/* ---- drawing ---- */
const PLAIN={[T.FLOOR]:'#5d5650',[T.SHALLOW]:'#4f8a92',[T.DEEP]:'#1d4657',[T.ABYSS]:'#07060a',[T.CROSSING]:'#86683f',[T.ROCK]:'#2a2630'};
// Cells that have their own drawing over the ground: lava, wet or drained.
const drawn=(s,map,x,y)=>map.cells[x][y].tipo===5||!!root.BMAdventureLavaRuntime?.isDrainedCell(map,s,x,y);
function begin(map,ctx,s,fades){const q=scenery(s),ground=Scenery.now(q,map.cells),x=-s.cameraX,y=-Art.NORTH*Z-s.cameraY,after=fades?.size?Scenery.now(q,map.cells,fades):null,left=after?Math.min(...fades.values()):1;
 if(!Art.draw(ctx,q,x,y,ground,after,left))ground.forEach((row,j)=>row.forEach((v,i)=>{ctx.fillStyle=PLAIN[v];ctx.fillRect(i*Z-s.cameraX,j*Z-s.cameraY,Z,Z);}));
 return {covers(i,j){if(map.cells[i][j].tipo===13)Art.pillar(ctx,i*Z-s.cameraX,j*Z-s.cameraY,q.ground[j][i]===T.SHALLOW);return !drawn(s,map,i,j);},wall(){}};}
const ready=(s,to,phase)=>{if(!themed(s,phase))return true;const q=scenery(s,to,phase);return !q||Art.ready(q);};

/* ---- shallow water ---- the picture of 15M.1A around the own drawing of Lyra and of each ground enemy. Bats and little devils fly; who stands on the base of a barrier is above the water. */
const FLIES=new Set(['morcego','diabinho']);let pool=null,wading=false;
const water=(s,q)=>(x,y)=>q.gates.has(Math.floor(x/Z)+','+Math.floor(y/Z))?null:T.of(T.at(q.ground,x,y))?.submersion||null;
function soak(s,q,dt){if(pool?.scenery!==q)pool=q?{scenery:q,field:root.BMAdventureSubmersion.create({surface:water(s,q)})}:null;if(pool&&dt>0)pool.field.step(Math.min(dt,.05),[s.pc,...s.spritesE].filter(p=>p&&!p.morto).map(p=>({id:p,x:p.x,y:p.y+(p.renderSize?p.h/2-.1:5.9),width:.6*(p.renderSize??30),flies:FLIES.has(p._bmAdventureEnemyKind),airborne:!!root.BMAdventureSlime?.airborne(p)})));}
function wade(p,c){if(!pool||wading||!pool.field.level(p))return false;const s=p.scene,pc=p.props?.tipo==='pc',o=p.renderOffset,at=(v,size,camera)=>pc?size/2+Math.round(v-size/2)-camera:v-camera,box={x:at(p.x,s.w,s.cameraX)+o.x,y:at(p.y,s.h,s.cameraY)+o.y,w:p.renderSize??30,h:p.renderSize??30,...(p.renderSize?{body:p.renderSize*.54}:{})};
 wading=true;try{c.save();c.beginPath();c.rect(box.x-40,box.y-60,box.w+80,60);c.clip();p.desenhar(c);c.restore();pool.field.draw(c,p,box,k=>p.desenhar(k));}finally{wading=false;}return true;}
const under=s=>{if(pool&&holds(s))pool.field.ground(s.ctx,s.cameraX,s.cameraY);},over=s=>{if(pool&&holds(s))pool.field.front(s.ctx,s.cameraX,s.cameraY);};

/* ---- each frame of the page ---- also with the partida paused, over or gone: that is when sound and pictures have to stop. */
let place=null,run=null;
function leave(){Art.close();pool=null;place=run=null;}
function frame(s,dt){if(!themed(s)){const offered=active(s)&&s._bmAdventure.journey?.offers.some(o=>o.phase===s._bmAdventure.phaseIndex+1&&(o.taken??THEME)===THEME&&o.shown.includes(THEME));if(offered){if(run!==s._bmAdventure){run=s._bmAdventure;Art.hold([Rooms.antechamber()]);}}else if(run)leave();root.BMAdventureCavernAmbience.step(s,dt,null,true);return;}
 if(run!==s._bmAdventure){if(run)leave();run=s._bmAdventure;}
 const q=s.map?scenery(s):null,p=Phases().published(s),here=[run.phaseIndex,run.mapIndex,!!p].join();
 if(q&&place!==here&&!Phases().transitioning(s)){place=here;Art.hold([q,...new Set(ahead(s).map(i=>scenery(s,i)).filter(o=>o&&o!==q))]);}
 // The sceneries of the phase are worked out one at a time, while Lyra is still in the antechamber.
 if(p&&run.mapIndex===ENTRY){const id=p.mapIds.find(i=>!known(p).has(i));if(id!==undefined)scenery(s,id);}
 const still=s.paused||!(s.pc?.vidas>0)||!!Boss()?.modal(s);soak(s,q,still?0:dt);root.BMAdventureCavernAmbience.step(s,dt,q,still);}
root.BMAdventureCavernRuntime=Object.freeze({THEME,holds,begin,ready,wade,under,over,frame,status:()=>({place,pictures:Art.status(),sound:root.BMAdventureCavernAmbience.status()})});})(globalThis);
