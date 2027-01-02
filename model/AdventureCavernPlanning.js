/* The caverns in the planner of the Adventure. It comes before the modules of the planner (page, Worker or tests) and stands between them, by the names they
 * already use: the phase, its graph, its budgets, its puzzles, its rewards and its certificates stay the ones of the game.
 * The planner knows floor and wall. What walks stays floor (dry, shallow, crossing) and what does not stays wall (deep, abyss, rock), so its proofs of
 * connection and of passage are true. What each cell may hold is another question, answered here: to every search for a place a filter is added, never
 * a second search. Puzzles and whatever the phase needs stand on dry ground; enemies, loose rewards and their chests may also stand on shallow water.
 * Only a phase planned with this theme, or a finished package that carries caverns, feels any of it. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else{root.BMAdventureCavernPlanning=api;/* A page of the laboratory brings its own adapter. */if(!root.BMCavernasPlan)api.install();}})(globalThis,function(root){'use strict';
const THEME='cavernas',get=n=>root['BM'+n],NEAR=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y,isMap=(id,mapId)=>id.endsWith('-map-'+(mapId+1)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* current: the caverns the searches are about, by descriptor: those of the phase being planned, or those that a finished package carries. */
let planning=false,current=null,graph=null,spikes=false,placed=[],cache=null;
function within(maps,f){const old=current;current=maps;try{return f();}finally{current=old;}}
const carried=v=>Array.isArray(v?.maps)&&v.maps.some(m=>m?.descriptor?.cavern)?new Map(v.maps.filter(m=>m.descriptor?.cavern).map(m=>[m.descriptor.id,m.descriptor.cavern])):null;
/* The ground with the two ends of each crossing told as crossing too: a wall, a fire or an enemy there would close it as well. */
const held=new WeakMap();function hold(c){let m=held.get(c);if(!m){const T=get('AdventureNaturalTerrain'),t=c.map.terrain;m=t.map((row,y)=>row.map((v,x)=>T.walkable(v)&&NEAR.some(([a,b])=>t[y+b]?.[x+a]===T.CROSSING)?T.CROSSING:v));held.set(c,m);}return m;}
/* Cells that no lava, key, lever or content may take. */
function kept(c,{shallow=true}={}){const T=get('AdventureNaturalTerrain'),out=[];hold(c).forEach((row,y)=>row.forEach((v,x)=>{if(v===T.CROSSING||shallow&&v===T.SHALLOW)out.push({x,y});}));return out;}
function cavernOf({id,mapId,matrix}){const T=get('AdventureNaturalTerrain');for(const [k,c] of current)if(id!==undefined?k===id:mapId!==undefined?isMap(k,mapId):same(T.matrix(c.map.terrain),matrix))return c;throw Error('Terreno de caverna não encontrado: '+(id??mapId??'matriz'));}

/* One map of the phase: the template is what the planner made (size, portals, entrance), so a refusal takes its own way of trying other portals. */
function cavern(d,seed){const I=get('AdventureNaturalIdentities'),N=get('AdventureNaturalEnvironment'),A=get('AdventureAmbientRegions'),C=get('AdventureCavernAmbiences'),X=get('AdventureNaturalRefine'),name=`${seed}:${d.id}`,area=d.columns*d.lines,identity=I.choose(name,I.weights,area);
 const base=get('AdventureNaturalGeometry').generate(d,{seed:name,identity,params:N.emptied(identity,{})});if(!base.ok)return {refused:'geometria'};
 // The reason to change the bare ground comes from the graph alone: no puzzle was drawn yet.
 const node=graph.nodes.find(n=>isMap(d.id,n.id)),free=!['exit','entry'].includes(node.role)&&node.id!==graph.entry,road=free&&node.role==='main'&&d.portals.length>=2,sides=q=>!!get('AdventureMazePassagePlan').cut(graph,{id:node.id,portals:d.portals},q,get('AdventurePuzzleTopology'),get('AdventurePuzzleDependencies'));
 // shortcut: only maps of up to 500 cells; the large ones already have where to put every family, look again if their sizes change.
 let refined=null,mode=null;if(free&&area<=500)for(mode of road?['passagem','canto']:['canto'])if((refined=X.refine(base,{mode,seed:name,accept:sides})))break;
 const ground=refined?.base??base,intent=A.intend(C,{main:'auto'},{seed:name,geometry:identity}),lean=A.lean(C,intent),wants=[];
 // What the environment has to keep, from the most to the least; the last one is nothing, always told.
 if(road&&area>500||refined&&mode==='passagem'&&!refined.small)wants.push({id:'passagem-ampla',any:[[{...X.need('passagem'),partition:sides}]]});if(refined&&mode==='canto')wants.push({id:'canto-amplo',any:[[X.need('canto')]]});wants.push('flexivel');
 let map=null,told=null;for(const reserve of wants){map=N.generate(ground,{},{reserve,lean});told=map.environment.reservation??null;if(map.ok||!told?.status)break;}
 // No place for a puzzle in the bare geometry: the map is still a map, only without the promise.
 if(!map.ok&&told?.status)map=N.generate(ground,{},{lean});
 return map.ok?{map,identity,intent}:{refused:'ambiente'};}
function generate(original,d,seed,...rest){if(!planning)return original(d,seed,...rest);const k=JSON.stringify([String(seed),d.id,d.columns,d.lines,d.start,d.portals,d.exit]);let q=cache.get(k);if(!q){q=within(null,()=>described(d,seed));cache.set(k,q);}
 if(q.cavern)current.set(d.id,q.cavern);else current.delete(d.id);return q;}
function described(d,seed){const c=cavern(d,seed),head={...d,generated:true,generationSeed:String(seed)};
 if(c.refused)return Object.freeze({...head,walls:Object.freeze([]),generation:Object.freeze({algorithm:THEME,refused:c.refused,quality:Object.freeze({largestOpenSquare:Infinity})})});
 const m=get('AdventureNaturalTerrain').matrix(c.map.terrain),walls=get('AdventureGeometry').rectangles(m),tiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0),r=d.spatial.reference;
 return Object.freeze({...head,walls,cavern:Object.freeze(c),generation:Object.freeze({algorithm:THEME,wallTiles:tiles,repairs:0,quality:get('AdventureGeometryQuality').analyze(m,[r.x,r.y],d.exit?[d.exit.x,d.exit.y]:null),floorRatio:1-tiles/((d.columns-2)*(d.lines-2))})});}
const chance=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);n=Math.imul(n^n>>>16,0x85ebca6b);return ((n^n>>>13)>>>0)/4294967296;};

/* The searches of the game with the filter of the ground. area: what has to be dry. */
function search(original,m,anchors,opts,area=r=>r){if(!current||!opts?.onCandidate)return original(m,anchors,opts);const dry=get('AdventureNaturalReservation').ground(hold(cavernOf({id:opts.id,matrix:m})),false);return original(m,anchors,{...opts,onCandidate(q){if(dry(area(q.rect)))opts.onCandidate(q);}});}
const reserved=raw=>current?{...raw,reservedCells:[...(raw.reservedCells??[]),...kept(cavernOf({mapId:raw.mapId??+raw.seed.slice(raw.seed.lastIndexOf(':')+1)})).filter(p=>raw.matrix[p.y]?.[p.x]===0)]}:raw;
/* Enemies and rewards: never on a crossing or at its ends, and with preference for where there is space. */
function content(original,m,opts){if(!current||!opts?.id||!current.has(opts.id))return original(m,opts);const c=current.get(opts.id),taken=new Set((opts.sources?[...opts.sources.entries,...opts.sources.portals,...opts.sources.exits,...(opts.start?[opts.start]:[])]:[]).map(p=>key(p.x,p.y))),more=kept(c,{shallow:false}).filter(p=>m[p.y][p.x]===0&&!taken.has(key(p.x,p.y)));
 const next={...opts,excludedCells:[...(opts.excludedCells??[]),...more],puzzlePlacement:{room:room(c,m,opts),inner:opts.puzzlePlacement??null}},out=original(m,next);if(planning)placed.push({id:opts.id,m,next,original,out});return out;}
/* What the placement of the game does not see: corners, little floor around, necks, shores and ends of bridges. A preference between the cells it already
 * accepts, by species, that stops counting where there is space enough: nobody is called to the middle. A chest never stands where the floor would part. */
const CARE=Object.freeze({morcego:1,caveira:1,diabinho:1,ogro:1.2,escudeiro:1.2,necromante:1,slime:1.2}),SPACE=30;
function room(c,m,{id,seed}){const S=get('AdventureNaturalShapes'),T=get('AdventureNaturalTerrain'),h=m.length,w=m[0].length,t=hold(c),walk=(x,y)=>m[y]?.[x]===0,clear=S.clearance(w,h,walk),neck=new Set(S.thin(w,h,walk,3).map(p=>key(p.x,p.y))),bridge=[],shore=new Set();
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){if(t[y][x]===T.CROSSING)bridge.push({x,y});if(walk(x,y)&&S.RING.some(([a,b])=>T.impassable(c.map.terrain[y+b][x+a])))shore.add(key(x,y));}
 const near=S.distances(w,h,walk,bridge),space=new Map(),around=p=>{const k=key(p.x,p.y);if(!space.has(k)){const d=new Map([[k,0]]),q=[p];for(const v of q){const n=d.get(key(v.x,v.y));if(n<6&&d.size<SPACE)for(const [a,b] of NEAR)if(walk(v.x+a,v.y+b)&&!d.has(key(v.x+a,v.y+b))){d.set(key(v.x+a,v.y+b),n+1);q.push({x:v.x+a,y:v.y+b});}}space.set(k,Math.min(SPACE,d.size));}return space.get(k);};
 const cuts=new Map(),parts=p=>{const k=key(p.x,p.y);if(!cuts.has(k)){const q=NEAR.map(([a,b])=>({x:p.x+a,y:p.y+b})).filter(v=>walk(v.x,v.y)),d=S.distances(w,h,(x,y)=>walk(x,y)&&!(x===p.x&&y===p.y),q.slice(0,1));cuts.set(k,q.some(v=>d(v.x,v.y)<0));}return cuts.get(k);};
 const guards=new Map(),guarded=kind=>{let v=guards.get(kind);if(v===undefined)guards.set(kind,v=chance(`${seed}:${id}:${kind}:guarda`)<.2);return v;};
 return {parts,cost:(kind,p)=>{const k=key(p.x,p.y),b=near(p.x,p.y),guard=guarded(kind);return (CARE[kind]??1)*((clear(p.x,p.y)<2?1.1:0)+(guard?0:neck.has(k)?.5:0)+1.5*(1-around(p)/SPACE)+(shore.has(k)?.4:0)+(b>=0&&b<=2?.4:0));}};}
/* A key lies on `matrix` and the ways are read on `permanentMatrix`: only the first is told to be dry. */
function keyed(pkg){const used=new Set(pkg.puzzles?.registry?.entries.map(e=>e.mapId));return {...pkg,maps:pkg.maps.map(m=>{const c=m.descriptor.cavern;if(!c||used.has(m.mapId))return m;const matrix=m.matrix.map(r=>r.slice()),door=new Set(m.descriptor.portals.map(p=>key(p.x,p.y)));for(const p of kept(c))if(!door.has(key(p.x,p.y)))matrix[p.y][p.x]=6;return {...m,matrix};})};}

/* The arena of the game in a natural chamber. The order of the maps, one arena at most, the budget, the enemies, the draw against the phase without arena and
 * the lava that comes first are the ones of AdventureArenaPlan; only the place changes. The protocol of the Worker asks `place` again and compares. */
function chamber(own,pkg,map,cfg){const A=get('AdventureNaturalArena'),fight=own.lineup(pkg,map,cfg),spot=fight&&A.region(map,hold(map.descriptor.cavern),{...A.LIMITS,enemies:fight.enemies.length});return spot?{mapId:map.mapId,...spot,natural:true,...fight}:null;}
/* The chamber and what is left behind it: nobody of the map may stand there, or the arena would stop being optional. */
const taken=(map,q)=>{const m=map.matrix,shut=new Set([...q.cells,...q.gates].map(p=>key(p.x,p.y))),d=get('AdventureNaturalShapes').distances(m[0].length,m.length,(x,y)=>m[y]?.[x]===0&&!shut.has(key(x,y)),[map.descriptor.portals[0]]);return m.flatMap((l,y)=>l.flatMap((v,x)=>v===0&&d(x,y)<0?[{x,y}]:[]));};
const crowded=(map,q)=>{const s=new Set(taken(map,q).map(p=>key(p.x,p.y)));return [...map.placement.enemies,...(map.encounter?.enemies??[])].some(e=>s.has(key(e.x,e.y)));};
/* The enemies of the map as if the chamber had been known before them: the same placement of the game, the same roster, with the chamber out of the choice. */
function resettle(map,q){const old=placed.find(p=>p.id===map.descriptor.id&&same(p.m,map.matrix)&&same(p.out.enemies,map.placement.enemies));if(!old)return null;const now=old.original(old.m,{...old.next,excludedCells:[...old.next.excludedCells,...taken(map,q).filter(p=>!old.next.excludedCells.some(e=>e.x===p.x&&e.y===p.y))]}),who=l=>l.map(e=>[e.slot,e.kind]);
 if(!same(who(now.enemies),who(map.placement.enemies))||now.rewards.length!==map.placement.rewards.length)return null;const at=new Map(now.enemies.map(e=>[e.slot,e])),move=e=>({...e,x:at.get(e.slot).x,y:at.get(e.slot).y});
 const v=map.variantBudget&&{...map.variantBudget,enemies:map.variantBudget.enemies.map(move)};
 return {...map,placement:now,variantBudget:v,encounter:map.encounter&&{...map.encounter,enemies:map.encounter.enemies.map(move),rewards:now.rewards,budget:(v??now).budget}};}
const natural=own=>({
 place(pkg,cfg){for(const map of own.candidates(pkg)){const q=chamber(own,pkg,map,cfg);if(q&&!crowded(map,q))return Object.freeze(q);}return null;},
 compose(core,cfg,finish){const first=finish(null);if(cfg.arena)return this.append(first,cfg);let pkg=core,moved=null;
  for(const map of own.candidates(core)){const q=chamber(own,core,map,cfg);if(!q)continue;if(!crowded(map,q))break;moved=resettle(map,q);if(moved){pkg={...core,maps:core.maps.map(m=>m===map?moved:m)};break;}}
  const arena=this.place(pkg,cfg);if(!arena||!get('AdventureRewardSelection').arenaWins(first,arena.mapId))return first;
  const last=finish(arena.mapId);if(first.environment?.status==='planned'&&last.environment?.status!=='planned')return first;
  return Object.freeze({...last,...(moved?{maps:Object.freeze(last.maps.map(m=>m.mapId===moved.mapId?Object.freeze(moved):m))}:{}),arena});},
 append(pkg,cfg){if(!cfg.arena)return pkg;const arena=this.place(pkg,cfg);return arena?Object.freeze({...pkg,arena:Object.freeze({...arena,directed:true})}):pkg;}});

const aware=(view=v=>v)=>api=>({...api,...Object.fromEntries(Object.entries(api).filter(([,v])=>typeof v==='function').map(([k,v])=>[k,(...a)=>{const maps=carried(a[0]);return maps?within(maps,()=>v(view(a[0]),...a.slice(1))):v(...a);}]))});
const wraps={
 AdventureMapGenerator:a=>({...a,generate:(...q)=>generate(a.generate,...q)}),
 // The walls of the caverns are drawn without the depth that the art of the fortress asks for.
 AdventureArchitecture:a=>({...a,reserve:(d,m)=>d.cavern||d.generation?.refused?d:a.reserve(d,m)}),
 AdventureRectangularRegion:a=>({...a,analyze:(m,k,o)=>search(a.analyze,m,k,o)}),
 AdventurePassageRegion:a=>({...a,analyze:(m,k,o)=>search(a.analyze,m,k,o)}),
 AdventurePuzzlePlacement:a=>({...a,compile(m,contract,I){if(!contract?.room)return a.compile(m,contract,I);const own=a.compile(m,contract.inner,I),q=contract.room;return {allows:(kind,p)=>own.allows(kind,p)&&(kind!=='recovery'||!q.parts(p)),bonus:(kind,p)=>own.bonus(kind,p)-(kind==='recovery'?0:q.cost(kind,p))};}}),
 AdventureMapGraph:a=>({...a,generate:(...q)=>{const g=a.generate(...q);if(planning)graph=g;return g;}}),
 // The spikes read places with a search of their own, and put no wall around them: only the ground they lie on counts.
 AdventurePuzzleSpatialSelector:a=>({...a,create:o=>a.create(!spikes?o:{...o,provider:{...o.provider,analyze:(m,k,q)=>search(o.provider.analyze,m,k,q,({x,y,w,h})=>({x:x+1,y:y+1,w:w-2,h:h-2}))}})}),
 AdventureSpikePhasePlan:a=>({...a,create(...q){if(!current)return a.create(...q);spikes=true;try{return a.create(...q);}finally{spikes=false;}}}),
 AdventureTerrainRegion:a=>({...a,prepare:raw=>a.prepare(reserved(raw))}),
 AdventureLocalObstaclePlan:a=>({...a,...Object.fromEntries(['create','certify'].filter(k=>a[k]).map(k=>[k,(raw,...q)=>a[k](reserved(raw),...q)]))}),
 AdventureContentPlacement:a=>({...a,plan:(m,o)=>content(a.plan,m,o),planSafeArrival:(m,o)=>content(a.planSafeArrival,m,o)}),
 ...Object.fromEntries(['KeyDoorPlan','KeyDoorComposition'].map(n=>['Adventure'+n,aware(keyed)])),
 ...Object.fromEntries(['ObstaclePackage','ObstacleJointPlan','FunctionalSelection','LeverPhasePlan','LavaPhasePlan'].map(n=>['Adventure'+n,aware()])),
 AdventureArenaPlan(a){const mine=natural(a);return {...a,...Object.fromEntries(['place','compose','append'].map(k=>[k,(...q)=>{const maps=carried(q[0]);return maps?within(maps,()=>mine[k](...q)):a[k](...q);}]))};},
 // Every attempt answers to the certificate of the finished caverns too; refused, the phase goes on to the next derived seed.
 AdventurePlanningRecovery:a=>({...a,plan:(cfg,once)=>a.plan(cfg,!planning?once:c=>{const pkg=once(c),{errors}=get('AdventureCavernResult').read(pkg);if(errors.length)throw a.refusal('Certificado das Cavernas: '+errors[0].id);return pkg;})}),
 AdventurePhasePuzzles:a=>({...a,planPhase:(cfg,...q)=>planned(cfg,()=>a.planPhase(cfg,...q))})};
function planned(cfg,f){if(cfg?.theme!==THEME||planning)return f();planning=true;cache=new Map();try{return within(new Map(),f);}finally{planning=false;graph=cache=null;placed=[];}}
/* Whatever takes one of these names is kept with its filter around. */
function install(){for(const [n,wrap] of Object.entries(wraps)){if(root['BM'+n])throw Error('O planejador já estava carregado: '+n);let own;Object.defineProperty(root,'BM'+n,{configurable:true,enumerable:true,get:()=>own,set(v){own=Object.freeze(wrap(v));}});}}
return Object.freeze({THEME,install,hold});});
