/* Laboratory of the caverns — the real planner of the Adventure over natural maps. The game loads nothing of this and none of its files change: this
 * script comes before the planner (page, Worker or Node) and stands between its modules, by the names they already use.
 * The planner knows floor and wall. What walks stays floor (dry, shallow, crossing) and what does not stays wall (deep, abyss, rock), so its proofs of
 * connection and of passage are true. What each cell may hold is another question, answered here: to every search for a place a filter is added, never
 * a second search. Without `configure` everything passes untouched. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMCavernasPlan=api;})(globalThis,function(root){'use strict';
const get=n=>root['BM'+n],NEAR=[[1,0],[-1,0],[0,1],[0,-1]],key=(x,y)=>x+','+y;
/* Families that scenario B lets stand on shallow water. The others stay dry. */
const WET=Object.freeze(['maze','maze-passage','mirrors','mimic','mimic-passage','barriers','projectiles']),SCENARIOS=Object.freeze({A:'Conservador',B:'Seletivo',P:'Principal: puzzles secos, conteúdo livre no raso'});
const DEFAULTS=Object.freeze({cenario:'A',opcional:false,reserva:'flexivel',geometria:'sorteio',ambiente:'auto',identidade:'auto',refino:'nenhum',chance:1,inimigos:'jogo',arena:'retangular',ordem:'atual',boca:'nota'});
/* In scenario P only what is not needed may stand on shallow water: enemies, loose rewards and their chests. */
const loose=c=>c.scenario!=='A';
let options=null,planning=false,graph=null,current=null,family=null,placed=[],roles=new Map(),cache=new Map(),cached=null,log=null;
const note=(kind,more)=>log?.push({kind,...more});
/* Which caverns the searches are about: those of the phase being planned, or those that a finished package carries. */
function within(maps,f){const old=current;current=maps;try{return f();}finally{current=old;}}
const carried=v=>Array.isArray(v?.maps)&&v.maps.some(m=>m?.descriptor?.cavern)?new Map(v.maps.filter(m=>m.descriptor?.cavern).map(m=>[m.descriptor.id,m.descriptor.cavern])):null;
const wetFor=(c,f)=>c.scenario==='B'&&WET.includes(f);
/* The ground with the two ends of each crossing told as crossing too: a wall, a fire or an enemy there would close it as well. */
const held=new WeakMap();function hold(c){let m=held.get(c);if(!m){const T=get('AdventureNaturalTerrain'),t=c.map.terrain;m=t.map((row,y)=>row.map((v,x)=>T.walkable(v)&&NEAR.some(([a,b])=>t[y+b]?.[x+a]===T.CROSSING)?T.CROSSING:v));held.set(c,m);}return m;}
/* Cells that no lava, key, lever or content may take. */
function kept(c,{shallow=true}={}){const T=get('AdventureNaturalTerrain'),out=[];hold(c).forEach((row,y)=>row.forEach((v,x)=>{if(v===T.CROSSING||shallow&&v===T.SHALLOW)out.push({x,y});}));return out;}
function cavernOf({id,mapId,matrix}){if(id===undefined&&mapId!==undefined)id='phase-1-map-'+(mapId+1);if(id!==undefined&&current.has(id))return current.get(id);if(id===undefined&&matrix){const T=get('AdventureNaturalTerrain'),k=JSON.stringify(matrix);for(const c of current.values())if(JSON.stringify(T.matrix(c.map.terrain))===k)return c;}note('sem-terreno',{id:id??null,family});throw Error('Terreno de caverna não encontrado: '+(id??'matriz'));}

/* One map of the phase: the template is what the planner made (size, portals, entrance), so a refusal takes its own way of trying other portals. */
function cavern(d,seed){const I=get('AdventureNaturalIdentities'),G=get('AdventureNaturalGeometry'),N=get('AdventureNaturalEnvironment'),V=get('AdventureNaturalReservation'),A=get('AdventureAmbientRegions'),C=get('AdventureCavernAmbiences'),name=`${seed}:${d.id}`,times={},run=(k,f)=>{const t=performance.now();try{return f();}finally{times[k]=(times[k]??0)+performance.now()-t;}};
 const area=d.columns*d.lines,wanted=options.geometria,identity=wanted!=='sorteio'&&I.fits(wanted,area)?wanted:I.choose(name,I.weights,area),base=run('geometria',()=>G.generate(d,{seed:name,identity,params:options.ambiente==='nenhum'?{}:N.emptied(identity,{})}));
 if(!base.ok)return {refused:'geometria',why:base.refusals,times};
 if(options.ambiente==='nenhum')return {map:base,base,identity,intent:null,reserve:null,scenario:options.cenario,times};
 // Before the environment, which then finds the place already there. The reason to change comes from the graph alone: no puzzle was drawn yet.
 const node=graph?.nodes.find(n=>'phase-1-map-'+(n.id+1)===d.id)??null,free=node&&!['exit','entry'].includes(node.role)&&node.id!==graph.entry,road=free&&node.role==='main'&&d.portals.length>=2,sides=q=>!!get('AdventureMazePassagePlan').cut(graph,{id:node.id,portals:d.portals},q,get('AdventurePuzzleTopology'),get('AdventurePuzzleDependencies'));
 let ground=base,refined=null;if(options.refino!=='nenhum'&&chance(`${name}:refino`)<options.chance){const X=root.BMCavernasRefine,go=mode=>{const q=run('refino-'+mode,()=>X.refine(ground,{mode,seed:name,accept:road?sides:undefined}));if(!refined?.ok)refined=q.told;ground=q.base;};
  if(options.refino!=='necessidade'){if(!['canto','passagem','passagem-larga'].includes(options.refino)||free&&(options.refino==='canto'||road))go(options.refino);}
  // shortcut: only maps of up to 500 cells; the large ones already have where to put every family, look again if their sizes change.
  else if(free&&area<=500){if(road)go('passagem');if(!refined?.ok)go('canto');}}
 const asked={main:options.identidade},intent=A.intend(C,asked,{seed:name,geometry:identity}),lean=A.lean(C,intent),ask={},X=root.BMCavernasRefine,wants=[];
 // What the environment has to keep, from the most to the least; the last one is nothing, always told.
 if(options.reserva==='necessidade'){if(road&&area>500||refined?.ok&&refined.mode==='passagem'&&!refined.small)wants.push({id:'passagem-ampla',any:[[{...X.need('passagem'),partition:sides}]]});if(refined?.ok&&refined.mode==='canto')wants.push({id:'canto-amplo',any:[[X.need('canto')]]});wants.push('flexivel');}else wants.push(options.reserva);
 let map=null,told=null;for(const reserve of wants){map=run('ambiente',()=>N.generate(ground,ask,{reserve,lean}));told=map.environment.reservation??null;if(map.ok)break;note('reserva',{id:d.id,seed:name,status:told?.status??'recusada',asked:reserve.id??reserve});if(!told?.status)break;}
 // No place for a puzzle in the bare geometry: the map is still a map, only without the promise.
 if(!map.ok&&told?.status)map=run('ambiente-sem-reserva',()=>N.generate(ground,ask,{lean}));
 if(!map.ok)return {refused:'ambiente',why:map.environment.refusals,times};
 return {map,base,identity,intent,reserve:told&&{mode:told.mode,status:told.status,how:told.how??null},scenario:options.cenario,...(refined?{refined}:{}),times};}
function generate(original,d,seed,...rest){if(!planning||!options)return original(d,seed,...rest);
 if(cached!==options){cached=options;cache=new Map();}const k=JSON.stringify([String(seed),d.id,d.columns,d.lines,d.start,d.portals,d.exit]);let q=cache.get(k);if(!q){q=within(null,()=>described(d,seed));cache.set(k,q);}
 if(q.cavern)current.set(d.id,q.cavern);else current.delete(d.id);return q;}
function described(d,seed){const c=cavern(d,seed),Q=get('AdventureGeometryQuality'),head={...d,generated:true,generationSeed:String(seed)};
 note('mapa',{id:d.id,times:c.times,refused:c.refused??null,why:c.why??null});
 if(c.refused)return Object.freeze({...head,walls:Object.freeze([]),generation:Object.freeze({algorithm:'cavernas',refused:c.refused,quality:Object.freeze({largestOpenSquare:Infinity})})});
 const m=get('AdventureNaturalTerrain').matrix(c.map.terrain),walls=get('AdventureGeometry').rectangles(m),tiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0),{times,...data}=c,r=d.spatial.reference;
 return Object.freeze({...head,walls,cavern:Object.freeze({...data,optional:optional(c.map)}),generation:Object.freeze({algorithm:'cavernas',wallTiles:tiles,repairs:0,quality:Q.analyze(m,[r.x,r.y],d.exit?[d.exit.x,d.exit.y]:null),floorRatio:1-tiles/((d.columns-2)*(d.lines-2))})});}

/* Rooms that no way between two portals needs: where content that is already optional may prefer to be. */
function optional(map){const S=get('AdventureNaturalShapes'),T=get('AdventureNaturalTerrain'),h=map.terrain.length,w=map.terrain[0].length,walk=(x,y)=>T.walkable(map.terrain[y]?.[x]),from=map.anchors.map(a=>S.distances(w,h,walk,[a])),main=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(walk(x,y))for(let i=0;i<from.length;i++)for(let j=i+1;j<from.length;j++)if(from[i](x,y)+from[j](x,y)<=from[i](map.anchors[j].x,map.anchors[j].y)+2){main.push({x,y});i=from.length;break;}
 const off=S.distances(w,h,walk,main),land=S.distances(w,h,(x,y)=>walk(x,y)&&map.terrain[y][x]!==T.CROSSING,map.anchors),out=[];
 for(const r of map.rooms){const cells=[];map.roomAt.forEach((row,y)=>row.forEach((v,x)=>{if(v===r.id&&walk(x,y)&&map.terrain[y][x]!==T.CROSSING&&off(x,y)>=3)cells.push([x,y]);}));if(cells.length<12)continue;
  const far=Math.max(...cells.map(([x,y])=>off(x,y)));out.push({room:r.id,kind:r.kind==='ilha'?'ilha':cells.every(([x,y])=>land(x,y)<0)?'alem-da-ponte':r.degree===1?'ramo':'afastada',far,cells});}
 return Object.freeze(out.map(q=>Object.freeze({...q,cells:Object.freeze(q.cells.map(Object.freeze))})));}
const chance=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);n=Math.imul(n^n>>>16,0x85ebca6b);return ((n^n>>>13)>>>0)/4294967296;};

/* The searches of the game with the filter of the ground. */
function search(original,m,anchors,opts,corner,area=r=>r){if(!current||!opts?.onCandidate)return original(m,anchors,opts);
 const f=family??'arena',c=cavernOf({id:opts.id,matrix:m}),V=get('AdventureNaturalReservation'),good=V.ground(hold(c),wetFor(c,f)),dry=wetFor(c,f)?V.ground(hold(c),false):good,n={found:0,kept:0,onWater:0},list=[],prefer=options?.opcional&&corner&&(f==='arena'||roles.get(opts.id)==='optional')&&c.optional.length>0&&chance(`${opts.seed??''}:${opts.id??JSON.stringify(anchors)}:${f}:opcional`)<.7;
 const out=original(m,anchors,{...opts,onCandidate(q){const a=area(q.rect);n.found++;if(!good(a))return;n.kept++;if(good!==dry&&!dry(a))n.onWater++;prefer?list.push(q):opts.onCandidate(q);}});
 if(prefer){const set=new Set(c.optional.flatMap(o=>o.cells.map(([x,y])=>key(x,y)))),share=({rect:r})=>{let k=0;for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)k+=set.has(key(x,y));return k/(r.w*r.h);},best=list.filter(q=>share(q)>=.4);for(const q of best.length?best:list)opts.onCandidate(q);}
 note('busca',{id:opts.id??null,family:f,corner,...n});return out;}
const reserved=(raw,c)=>({...raw,reservedCells:[...(raw.reservedCells??[]),...kept(c).filter(p=>raw.matrix[p.y]?.[p.x]===0)]});
/* Enemies and rewards: never on a crossing; on shallow water only in scenario B. */
function content(original,m,opts){if(!current||!opts?.id||!current.has(opts.id))return original(m,opts);const c=current.get(opts.id),taken=new Set((opts.sources?[...opts.sources.entries,...opts.sources.portals,...opts.sources.exits,...(opts.start?[opts.start]:[])]:[]).map(p=>key(p.x,p.y))),more=kept(c,{shallow:!loose(c)}).filter(p=>m[p.y][p.x]===0&&!taken.has(key(p.x,p.y)));let next={...opts,excludedCells:[...(opts.excludedCells??[]),...more]};
 if(options?.opcional&&c.optional.length){const f=opts.fields??get('AdventureInfluence').structural(m,opts.sources),isolation=f.isolation.map(r=>r.slice());for(const o of c.optional)for(const [x,y] of o.cells)if(isolation[y][x]!==null)isolation[y][x]=isolation[y][x]+.15;next={...next,fields:{...f,isolation}};}
 if(c.scenario==='P'||options?.inimigos==='espaco')next={...next,puzzlePlacement:{room:room(c,m,opts),inner:next.puzzlePlacement??null}};
 const out=original(m,next);if(planning&&options.ordem==='antes')placed.push({id:opts.id,m,opts,next,original,out});return out;}
/* What the placement of the game does not see: corners, little floor around, necks, shores and ends of bridges. A preference between the cells it already
 * accepts, by species, that stops counting where there is space enough: nobody is called to the middle. A chest never stands where the floor would part. */
const CARE=Object.freeze({morcego:1,caveira:1,diabinho:1,ogro:1.2,escudeiro:1.2,necromante:1}),SPACE=30;
function room(c,m,{id,seed}){const S=get('AdventureNaturalShapes'),T=get('AdventureNaturalTerrain'),h=m.length,w=m[0].length,t=hold(c),walk=(x,y)=>m[y]?.[x]===0,cells=[],clear=S.clearance(w,h,walk),neck=new Set(S.thin(w,h,walk,3).map(p=>key(p.x,p.y))),bridge=[],shore=new Set();
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){if(t[y][x]===T.CROSSING)bridge.push({x,y});if(!walk(x,y))continue;cells.push({x,y});if(S.RING.some(([a,b])=>T.impassable(c.map.terrain[y+b][x+a])))shore.add(key(x,y));}
 const near=S.distances(w,h,walk,bridge),space=new Map(),around=p=>{const k=key(p.x,p.y);if(!space.has(k)){const d=new Map([[k,0]]),q=[p];for(const v of q){const n=d.get(key(v.x,v.y));if(n<6&&d.size<SPACE)for(const [a,b] of NEAR)if(walk(v.x+a,v.y+b)&&!d.has(key(v.x+a,v.y+b))){d.set(key(v.x+a,v.y+b),n+1);q.push({x:v.x+a,y:v.y+b});}}space.set(k,Math.min(SPACE,d.size));}return space.get(k);};
 let cuts=null;const parts=p=>{if(!cuts)cuts=new Map();const k=key(p.x,p.y);if(!cuts.has(k)){const q=NEAR.map(([a,b])=>({x:p.x+a,y:p.y+b})).filter(v=>walk(v.x,v.y)),d=S.distances(w,h,(x,y)=>walk(x,y)&&!(x===p.x&&y===p.y),q.slice(0,1));cuts.set(k,q.some(v=>d(v.x,v.y)<0));}return cuts.get(k);},wide=options?.inimigos==='espaco';
 return {parts,cost:(kind,p)=>{if(!wide)return 0;const k=key(p.x,p.y),b=near(p.x,p.y),guard=chance(`${seed}:${id}:${kind}:guarda`)<.2;return (CARE[kind]??1)*((clear(p.x,p.y)<2?1.1:0)+(guard?0:neck.has(k)?.5:0)+1.5*(1-around(p)/SPACE)+(shore.has(k)?.4:0)+(b>=0&&b<=2?.4:0));}};}
/* A key lies on `matrix` and the ways are read on `permanentMatrix`: only the first is told to be dry. */
function keyed(pkg){const used=new Set(pkg.puzzles?.registry?.entries.map(e=>e.mapId));return {...pkg,maps:pkg.maps.map(m=>{const c=m.descriptor.cavern;if(!c||used.has(m.mapId))return m;const matrix=m.matrix.map(r=>r.slice()),door=new Set(m.descriptor.portals.map(p=>key(p.x,p.y)));for(const p of kept(c))if(!door.has(key(p.x,p.y)))matrix[p.y][p.x]=6;return {...m,matrix};})};}
/* 15M.1D.1A: the arena of the game in a natural chamber. The order of the maps, one arena at most, the budget, the enemies, the draw against the phase without
 * arena and the lava that comes first are the ones of AdventureArenaPlan; only the place changes. The protocol of the Worker asks `place` again and compares. */
const BOX=Object.freeze(Array.from({length:14},(_,y)=>Object.freeze(Array.from({length:14},(_,x)=>x&&y&&x<13&&y<13?0:6)))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* Who fights: the game answers for a map that is only an open box, so its own roster is the one that comes. */
function fighters(own,pkg,map,cfg){const {enemies:_,rewards:__,...rest}=map.placement,q=within(null,()=>own.place({seed:pkg.seed,phaseId:pkg.phaseId,graph:{entry:-1},puzzles:{registry:{entries:[]}},maps:[{mapId:map.mapId,matrix:BOX,descriptor:{portals:[{x:12,y:12}]},placement:{...rest,enemies:[],rewards:[]}}]},cfg));return q&&{budget:q.budget,enemies:q.enemies};}
function chamber(pkg,map,cfg,own){const A=root.BMCavernasArena,c=map.descriptor.cavern,fight=fighters(own,pkg,map,cfg),id=map.mapId;if(!fight){note('arena',{mapId:id,why:'sem-elenco'});return null;}
 const q=A.region(map,{boca:options.boca,wet:options.arena!=='seca',hold:hold(c),enemies:options.ordem==='atual',limits:{...A.LIMITS,enemies:fight.enemies.length}});if(!q.spot){note('arena',{mapId:id,why:q.why});return null;}
 return {mapId:id,...q.spot,natural:true,...fight};}
/* The chamber and what is left behind it: nobody of the map may stand there, or the arena would stop being optional (15M.1D.2). */
const taken=(map,q)=>{const S=get('AdventureNaturalShapes'),m=map.matrix,shut=new Set([...q.cells,...q.gates].map(p=>key(p.x,p.y))),d=S.distances(m[0].length,m.length,(x,y)=>m[y]?.[x]===0&&!shut.has(key(x,y)),[map.descriptor.portals[0]]);return m.flatMap((l,y)=>l.flatMap((v,x)=>v===0&&d(x,y)<0?[{x,y}]:[]));};
const inside=(map,q)=>{const s=new Set(taken(map,q).map(p=>key(p.x,p.y)));return [...map.placement.enemies,...(map.encounter?.enemies??[])].some(e=>s.has(key(e.x,e.y)));};
function freeMaps(pkg){const used=get('AdventurePhaseTopology').obstacleMaps(pkg),seed=`${pkg.seed}:${pkg.phaseId}:arena`,mix=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);return (h^(h>>>13))>>>0;};for(const e of pkg.puzzles.registry.entries)used.add(e.mapId);if(pkg.extraPuzzle?.entry)used.add(pkg.extraPuzzle.entry.mapId);used.add(pkg.graph.entry);return pkg.maps.filter(m=>!used.has(m.mapId)&&m.placement?.budget).sort((a,b)=>mix(`${seed}:${a.mapId}`)-mix(`${seed}:${b.mapId}`));}
/* The enemies of the map as if the chamber had been known before them: the same placement of the game, the same roster, with the chamber out of the choice. */
function resettle(map,q){const old=placed.find(p=>p.id===map.descriptor.id&&same(p.m,map.matrix)&&same(p.out.enemies,map.placement.enemies));if(!old)return null;const now=old.original(old.m,{...old.next,excludedCells:[...(old.next.excludedCells??[]),...taken(map,q).filter(p=>!old.next.excludedCells?.some(e=>e.x===p.x&&e.y===p.y))]}),who=l=>l.map(e=>[e.slot,e.kind]);
 if(!same(who(now.enemies),who(map.placement.enemies))||now.rewards.length!==map.placement.rewards.length)return null;const at=new Map(now.enemies.map(e=>[e.slot,e])),move=e=>({...e,x:at.get(e.slot).x,y:at.get(e.slot).y});
 return {...map,placement:now,encounter:map.encounter&&{...map.encounter,enemies:map.encounter.enemies.map(move),rewards:now.rewards}};}
function natural(own){return {...own,
 place(pkg,cfg){for(const map of freeMaps(pkg)){if(options.arena==='hibrida'){const q=own.place({...pkg,maps:[map]},cfg);if(q)return q;}const q=chamber(pkg,map,cfg,own);if(q&&inside(map,q)){note('arena',{mapId:map.mapId,why:'inimigos-sem-lugar'});continue;}if(q)return Object.freeze(q);}return null;},
 compose(core,cfg,finish){const first=finish(null),W=get('AdventureRewardSelection');if(cfg.arena)return this.append(first,cfg);let pkg=core,moved=null;
  if(options.ordem==='antes')for(const map of freeMaps(core)){if(options.arena==='hibrida'&&own.place({...core,maps:[map]},cfg))break;const q=chamber(core,map,cfg,own);if(!q)continue;if(!inside(map,q))break;moved=resettle(map,q);if(moved){pkg={...core,maps:core.maps.map(m=>m===map?moved:m)};break;}}
  const arena=this.place(pkg,cfg);if(!arena||!W.arenaWins(first,arena.mapId)){if(arena)note('arena',{mapId:arena.mapId,why:'sorteio'});return first;}
  const last=finish(arena.mapId);if(first.environment?.status==='planned'&&last.environment?.status!=='planned')return first;note('arena',{mapId:arena.mapId,why:null,moved:!!moved});
  return Object.freeze({...last,...(moved?{maps:Object.freeze(last.maps.map(m=>m.mapId===moved.mapId?Object.freeze(moved):m))}:{}),arena});},
 append(pkg,cfg){if(!cfg.arena)return pkg;const arena=this.place(pkg,cfg);return arena?Object.freeze({...pkg,arena:Object.freeze({...arena,directed:true})}):pkg;}};}
let gameArena=null;
/* Diagnosis of the page: what the arena would find on one map of a finished phase. offered: the planner would ask for it. */
function inspect(pkg,cfg,mapId){const map=pkg.maps.find(m=>m.mapId===mapId);return within(carried(pkg),()=>{const bare={...pkg,extraPuzzle:null,arena:null},offered=freeMaps(bare).includes(map)&&pkg.extraPuzzle?.entry?.mapId!==mapId,fight=offered?fighters(gameArena,pkg,map,cfg):null,A=root.BMCavernasArena;return {offered,rect:offered?gameArena.place({...bare,maps:[map]},cfg):null,list:A.read(map,{wet:options.arena!=='seca',hold:hold(map.descriptor.cavern),enemies:options.ordem==='atual',limits:{...A.LIMITS,enemies:fight?.enemies.length??A.LIMITS.enemies}})};});}
const arenas=api=>{const own=gameArena=aware()(api),mine=natural(own),on=v=>options&&options.arena!=='retangular'&&carried(v);return {...own,...Object.fromEntries(['place','compose','append'].map(k=>[k,(...a)=>{const maps=on(a[0]);return maps?within(maps,()=>mine[k](...a)):own[k](...a);}]))};};
const every=(api,f)=>Object.fromEntries(Object.entries(api).map(([k,v])=>[k,typeof v==='function'?f(v):v]));
const aware=(view=v=>v)=>api=>({...api,...every(api,v=>(...a)=>{const maps=carried(a[0]);return maps?within(maps,()=>v(view(a[0]),...a.slice(1))):v(...a);})});
/* Key, boots and lever stay dry in every scenario: a puzzle that stands on shallow water does not give them, and the selection goes to its next source. */
const dryGift=source=>api=>({...api,create(pkg,...a){const id=source(a),e=id&&pkg.puzzles.registry.entries.find(e=>e.id===id),c=e&&pkg.maps.find(m=>m.mapId===e.mapId)?.descriptor.cavern;
 if(c&&wetFor(c,e.family.replace(/^(barriers|projectiles)-passage$/,'$1'))&&!get('AdventureNaturalReservation').ground(c.map.terrain,false)(e.plan.rect)){note('fonte-em-agua-rasa',{id:c.id??null,mapId:e.mapId,family:e.family});return Object.freeze({status:'refused',reason:'fonte-em-agua-rasa',attempts:Object.freeze([])});}return api.create(pkg,...a);}});
const puzzle=(id,only)=>api=>({...api,create(args,...rest){if(!current)return api.create(args,...rest);const old=family;family=only??(args.passage?id+'-passage':id);roles=new Map(args.maps.map(m=>[m.descriptorId,m.role]));try{const out=api.create(args,...rest);note('puzzle',{family,maps:args.maps.map(m=>m.id),status:out.status,reason:out.reason??null,mapId:out.mapId??null});return out;}finally{family=old;}}});
/* Why the certificate of a family refused the places it tried. */
const told=made=>!current?made:Object.freeze({...made,select(q){const out=made.select(q),why={};for(const a of out.attempts)if(!a.ok)why[a.reason]=(why[a.reason]??0)+1;note('provas',{family,ok:out.ok,tried:out.attempts.length,why});return out;}});
const wraps={
 AdventureMapGenerator:a=>({...a,generate:(...q)=>generate(a.generate,...q)}),
 // shortcut: the wall depth that the art of the fortress asks for is left out; turn it on when the art of the caverns says what it needs.
 AdventureArchitecture:a=>({...a,reserve:(d,m)=>d.cavern||d.generation?.refused?d:a.reserve(d,m)}),
 AdventureRectangularRegion:a=>({...a,analyze:(m,k,o)=>search(a.analyze,m,k,o,true)}),
 AdventurePassageRegion:a=>({...a,analyze:(m,k,o)=>search(a.analyze,m,k,o,false)}),
 // The spikes read places with a search of their own, and put no wall around them: only the ground they lie on counts.
 AdventurePuzzlePlacement:a=>({...a,compile(m,contract,I){if(!contract?.room)return a.compile(m,contract,I);const own=a.compile(m,contract.inner,I),q=contract.room;return {allows:(kind,p)=>own.allows(kind,p)&&(kind!=='recovery'||!q.parts(p)),bonus:(kind,p)=>own.bonus(kind,p)-(kind==='recovery'?0:q.cost(kind,p))};}}),
 AdventureMapGraph:a=>({...a,generate:(...q)=>{const g=a.generate(...q);if(planning)graph=g;return g;}}),
 AdventurePuzzleSpatialSelector:a=>({...a,create:o=>told(a.create(family!=='spikes'?o:{...o,provider:{...o.provider,analyze:(m,k,q)=>search(o.provider.analyze,m,k,q,true,({x,y,w,h})=>({x:x+1,y:y+1,w:w-2,h:h-2}))}}))}),
 AdventureTerrainRegion:a=>({...a,prepare:raw=>a.prepare(current?reserved(raw,cavernOf({mapId:raw.mapId??+raw.seed.slice(raw.seed.lastIndexOf(':')+1)})):raw)}),
 AdventureLocalObstaclePlan:a=>({...a,...Object.fromEntries(['create','certify'].filter(k=>a[k]).map(k=>[k,(raw,...q)=>a[k](current?reserved(raw,cavernOf({mapId:raw.mapId})):raw,...q)]))}),
 AdventureContentPlacement:a=>({...a,plan:(m,o)=>content(a.plan,m,o),planSafeArrival:(m,o)=>content(a.planSafeArrival,m,o)}),
 AdventureKeyDoorPlan:a=>dryGift(q=>q[1]?.sourceId)(aware(keyed)(a)),AdventureKeyDoorComposition:aware(keyed),
 ...Object.fromEntries(['ObstaclePackage','ObstacleJointPlan','FunctionalSelection'].map(n=>['Adventure'+n,aware()])),
 AdventureArenaPlan:arenas,
 AdventureLeverPhasePlan:a=>dryGift(q=>q[1])(aware()(a)),AdventureLavaPhasePlan:a=>dryGift(q=>q[3]?.sourceId)(aware()(a)),
 AdventureSokobanPhasePlan:puzzle('sokoban'),AdventureMirrorPhasePlan:puzzle('mirrors'),AdventureMimicPhasePlan:puzzle('mimic'),AdventureMimicPassagePlan:puzzle('mimic','mimic-passage'),AdventureMazePhasePlan:puzzle('maze'),AdventureMazePassagePlan:puzzle('maze','maze-passage'),AdventureSpikePhasePlan:puzzle('spikes'),AdventureBarrierPlan:puzzle('barriers','barriers'),AdventureProjectilePlan:puzzle('projectiles','projectiles'),AdventureAbyssPlan:puzzle('abyss','abyss'),
 AdventurePhasePuzzles:a=>({...a,planPhase:(...q)=>planned(()=>a.planPhase(...q))})};
function planned(f){if(!options||planning)return f();planning=true;log=[];graph=null;placed=[];try{return within(new Map(),f);}finally{planning=false;}}
/* One family on one map, by the same way of the phase: the draw finds every other family and map refused. budget 0: the phase before any puzzle. */
const MODULES=Object.freeze({sokoban:'SokobanPhasePlan',mirrors:'MirrorPhasePlan',mimic:'MimicPhasePlan','mimic-passage':'MimicPassagePlan',maze:'MazePhasePlan','maze-passage':'MazePassagePlan',spikes:'SpikePhasePlan',barriers:'BarrierPlan','barriers-passage':'BarrierPlan',projectiles:'ProjectilePlan','projectiles-passage':'ProjectilePlan',abyss:'AbyssPlan','abyss-passage':'AbyssPlan'});
function direct(cfg,{family:want=null,mapId=null,level=1}={}){const {volumes,jointMode,arena,...base}=cfg,deps={...get('AdventurePuzzleNative').dependencies()},no=reason=>Object.freeze({status:'refused',reason});
 for(const n of new Set(Object.values(MODULES))){const name='BMAdventure'+n,own=deps[name];deps[name]={...own,create(args){const f=Object.keys(MODULES).find(k=>MODULES[k]===n&&(!['BarrierPlan','ProjectilePlan','AbyssPlan'].includes(n)||k.endsWith('-passage')===!!args.passage));if(f!==want)return no('fora-do-pedido');const maps=args.maps.filter(m=>mapId===null||m.id===mapId);return maps.length?own.create({...args,maps}):no('mapa-inelegivel');}};}
 // The minimum of skill sources of a whole phase would refuse every passage that comes alone.
 const name='BMAdventureSkillOfferPolicy',own=root[name];root[name]={...own,minimumFor:()=>Infinity};
 try{return planned(()=>get('AdventurePhasePuzzles').planBudgetCandidate({...base,puzzleBudget:base.puzzleBudget??2,naturalLevel:level},deps,want?1:0));}finally{root[name]=own;}}
/* Before the scripts of the planner: whatever takes one of these names is kept with its filter around. */
const calls={};
function install(){for(const [n,wrap] of Object.entries(wraps)){if(root['BM'+n])throw Error('O planejador já estava carregado: '+n);let own;Object.defineProperty(root,'BM'+n,{configurable:true,enumerable:true,get:()=>own,set(v){own=Object.freeze(wrap(v));calls[n]=true;}});}}
const missing=()=>Object.keys(wraps).filter(n=>!calls[n]);
function configure(o){if(o===null){options=null;return null;}if(options&&JSON.stringify({...DEFAULTS,...o})===JSON.stringify(options))return options;const q={...DEFAULTS,...o};if(Object.keys(q).length!==Object.keys(DEFAULTS).length||!Object.hasOwn(SCENARIOS,q.cenario)||typeof q.opcional!=='boolean'||!(q.chance>=0&&q.chance<=1)||!['jogo','espaco'].includes(q.inimigos)||!['atual','antes'].includes(q.ordem)||!['nota','preferir'].includes(q.boca)||!['retangular','seca','natural','hibrida'].includes(q.arena)||root.BMCavernasRefine&&!Object.hasOwn(root.BMCavernasRefine.MODES,q.refino))throw Error('Configuração de laboratório inválida: '+JSON.stringify(o));options=Object.freeze(q);return options;}
/* What a page of the laboratory shows when its address does not say. The addresses of 15M.1D and 15M.1D.1 left out what was the default then and carry no `v`:
 * they keep showing the same phase. v=2 is the default of 15M.1D.1A, with the order of the enemies untouched. A bare address, or one with v=3, has the
 * configuration approved for 15M.1D.2. */
const OLD=Object.freeze({cenario:'A',refino:'nenhum',chance:'1',reserva:'flexivel',inimigos:'jogo',arena:'retangular',ordem:'atual',boca:'nota'}),BEFORE=Object.freeze({cenario:'P',refino:'necessidade',chance:'1',reserva:'necessidade',inimigos:'espaco',arena:'natural',ordem:'atual',boca:'nota'}),APPROVED=Object.freeze({...BEFORE,ordem:'antes',boca:'preferir'});
const pageDefaults=q=>q.get('v')==='3'||![...q.keys()].length?APPROVED:q.get('v')==='2'?BEFORE:OLD;
/* The natural modules a page, the Worker or Node must load after the planner. */
const scripts=Object.freeze([...['Shapes','Terrain','Identities','Structure','Carving','Regions','Certificate','Finish','Crossings','Geometry','Environments','Bodies','Passages','EnvironmentCertificate','Reservation','Environment'].map(n=>'model/AdventureNatural'+n+'.js'),'model/AdventureCavernAmbiences.js','model/AdventureAmbientRegions.js','model/AdventureAmbientRegionsCertificate.js','labs/cavernas/refine.js','labs/cavernas/chambers.js','labs/cavernas/arena.js']);
return Object.freeze({WET,SCENARIOS,DEFAULTS,OLD,BEFORE,APPROVED,pageDefaults,MODULES,direct,hold,inspect,scripts,install,configure,missing,planned,optional,get options(){return options;},get log(){return log;}});});
