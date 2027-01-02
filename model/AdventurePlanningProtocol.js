/* Data-only protocol for Adventure phase planning. No Worker or scene ownership. */
(function(root,factory){const api=factory(()=>typeof module==='object'&&module.exports?require('./AdventurePhaseTopology'):root.BMAdventurePhaseTopology,()=>typeof module==='object'&&module.exports?require('./AdventureLavaPhasePlan'):root.BMAdventureLavaPhasePlan,()=>typeof module==='object'&&module.exports?require('./AdventureKeyDoorPlan'):root.BMAdventureKeyDoorPlan,()=>typeof module==='object'&&module.exports?require('./AdventureKeyDoorComposition'):root.BMAdventureKeyDoorComposition,()=>typeof module==='object'&&module.exports?require('./AdventureLeverPhasePlan'):root.BMAdventureLeverPhasePlan,()=>typeof module==='object'&&module.exports?require('./AdventureObstaclePackage'):root.BMAdventureObstaclePackage);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePlanningProtocol=api;})(globalThis,function(getTopology,getLava,getKeyDoor,getPair,getLever,getJoint){'use strict';
  const VERSION=1,CODEC='bm-typed-json-v1',BUILD='projectiles-v1',POLICIES=Object.freeze({geometry:'C2A-4b1a601b',placement:'B3B',reservation:'B4',puzzles:BUILD,native:'C2B-9243a5f6'}),FAMILIES=Object.freeze(['sokoban','mirrors','mimic','mimic-passage','maze','maze-passage','spikes','barriers','barriers-passage','projectiles','projectiles-passage','natural']);
const LIMITS=Object.freeze({depth:128,nodes:1000000,chars:12000000,maps:16,dimension:128,seed:256});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), fail=m=>{throw Error('Planning protocol: '+m);}, require=(v,m)=>{if(!v)fail(m);}, int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max, string=(v,max=256)=>typeof v==='string'&&v.length>0&&v.length<=max, hex=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
function plain(v){if(!v||typeof v!=='object'||Array.isArray(v))return false;const p=Object.getPrototypeOf(v);return p===null||(Object.getPrototypeOf(p)===null&&Object.prototype.toString.call(v)==='[object Object]');}
function fields(v){require(Array.isArray(v)||plain(v),'non-plain data');require(!Object.getOwnPropertySymbols(v).length,'symbol key');const keys=Object.keys(v);for(const k of Object.getOwnPropertyNames(v)){if(Array.isArray(v)&&k==='length')continue;const d=Object.getOwnPropertyDescriptor(v,k);require(d.enumerable&&own(d,'value'),'non-data property');}return keys;}
// Exact signature of C.2B: order, alias, holes, undefined, -0 and nonfinite numbers.
function encode(value){const seen=new Map();let count=0,chars=0;function walk(v,depth){require(depth<=LIMITS.depth&&++count<=LIMITS.nodes,'data limit');if(v===null)return ['null'];const t=typeof v;if(t==='undefined')return ['undefined'];if(t==='number')return ['number',Object.is(v,-0)?'-0':String(v)];if(t==='string'||t==='boolean'||t==='bigint'){const s=String(v);chars+=s.length;require(chars<=LIMITS.chars,'text limit');return [t,s];}require(t==='object','non-data value');if(seen.has(v))return ['ref',seen.get(v)];const id=seen.size;seen.set(v,id);const a=Array.isArray(v);if(a)require(v.length<=LIMITS.nodes,'array limit');const keys=fields(v);return [a?'array':'object',id,a?v.length:null,keys.map(k=>{chars+=k.length;require(chars<=LIMITS.chars,'key limit');return [k,walk(v[k],depth+1)];})];}const result=JSON.stringify(walk(value,0));require(result.length<=LIMITS.chars,'encoded limit');return result;}
async function digest(value,subtle=globalThis.crypto?.subtle){require(subtle&&typeof subtle.digest==='function','SHA-256 unavailable');const bytes=new TextEncoder().encode(encode(value));const hash=await subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');}
function freeze(v,seen=new Set()){if(v===null||typeof v!=='object'||seen.has(v))return v;seen.add(v);for(const k of fields(v))freeze(v[k],seen);return Object.freeze(v);}
function copy(v){encode(v);require(typeof globalThis.structuredClone==='function','structuredClone unavailable');return freeze(globalThis.structuredClone(v));}
function exact(o,keys){require(plain(o),'record expected');const actual=fields(o);require(actual.length===keys.length&&keys.every(k=>own(o,k)),'unexpected/missing field');}
function handshake(type,connectionId){require(type==='init'||type==='ready','handshake type');require(string(connectionId),'connection id');return freeze({v:VERSION,type,connectionId,build:BUILD,codec:CODEC,policies:{...POLICIES},families:[...FAMILIES]});}
function checkHandshake(m,type){exact(m,['v','type','connectionId','build','codec','policies','families']);require(string(m.connectionId),'connection id');require(m.v===VERSION&&m.type===type&&m.build===BUILD&&m.codec===CODEC,'incompatible build/protocol');exact(m.policies,Object.keys(POLICIES));require(Object.keys(POLICIES).every(k=>m.policies[k]===POLICIES[k]),'incompatible policies');require(Array.isArray(m.families)&&m.families.length===FAMILIES.length&&FAMILIES.every((k,i)=>m.families[i]===k),'incompatible families');return true;}
// Effective inputs only. Preserve the native body record order (part of C.2B's key).
// V1 is the procedural phase planner, not the legacy linear planner. phase and theme come together, and only after the first phase.
const configKeys=['seed','requested','difficulty','budgetMode','graphMode','explicit','preparationFlow','placementMode','identityMode','legacyPortals','legacySpawnAnchors','legacySpatialAnchors','sokoban','mirrorLevel','mimicLevel','maze','passage','spike','natural','naturalFamilies','naturalLevel','empty','body','skeletonMode','variantBudgetMode'];
function configuration(raw){require(plain(raw),'config');encode(raw);require(Object.keys(raw).every(k=>(configKeys.includes(k)||k==='puzzleBudget'||k==='lavaMode'||k==='keyDoorMode'||k==='leverMode'||k==='jointMode'||k==='arena'||k==='abyss'||k==='abyssBand'||k==='abyssWidth'||k==='volumes'||k==='phase'||k==='theme'||k==='round')),'unknown config field');const c={};for(const k of configKeys)c[k]=raw[k];if(raw.arena===true)c.arena=true;if(raw.abyss===true||raw.abyss==='passage')c.abyss=raw.abyss;if(raw.abyssBand!==undefined){require(c.abyss&&int(raw.abyssBand,1,2),'abyss geometric level');c.abyssBand=raw.abyssBand;}if(raw.abyssWidth!==undefined){require(c.abyss&&[32,28,24,20].includes(raw.abyssWidth),'abyss width');c.abyssWidth=raw.abyssWidth;}if(raw.volumes!==undefined){require(['low','medium','high'].includes(raw.volumes)&&raw.jointMode==='functional','volume density');c.volumes=raw.volumes;}if(raw.phase!==undefined||raw.theme!==undefined){require(int(raw.phase,1,8)&&string(raw.theme,40),'phase and theme');c.phase=raw.phase;c.theme=raw.theme;}if(raw.round!==undefined){require(int(raw.round,1,Number.MAX_SAFE_INTEGER>>>8),'recovery round');c.round=raw.round;}require(string(c.seed,LIMITS.seed),'resolved textual seed');require(['fortaleza','ruinas','cavernas','santuario'].includes(c.requested),'resolved theme');require(int(c.difficulty,1,5),'difficulty');require(['scaled','fixed','expanded','tactical'].includes(c.budgetMode),'budget mode');require(['procedural','legacy'].includes(c.graphMode),'graph mode');require(typeof c.preparationFlow==='boolean','preparation flag');for(const k of ['explicit','placementMode','identityMode','skeletonMode','variantBudgetMode']){c[k]=c[k]??null;require(c[k]===null||string(c[k],80),k);}
for(const k of ['legacyPortals','legacySpawnAnchors','legacySpatialAnchors','sokoban','maze','passage','natural','naturalFamilies','empty']){require(c[k]===undefined||typeof c[k]==='boolean',k);c[k]=c[k]===true;}
for(const k of ['mirrorLevel','mimicLevel']){c[k]=c[k]??null;require(c[k]===null||int(c[k],1,4),k);}
require(!c.naturalFamilies||c.natural,'multifamily requires natural');c.naturalLevel=c.naturalLevel??1;require(int(c.naturalLevel,0,4),'natural level');c.spike=c.spike??null;if(c.spike!==null){exact(c.spike,['level','model']);require(int(c.spike.level,1,4)&&string(c.spike.model,80),'spike config');c.spike={level:c.spike.level,model:c.spike.model};}
require([c.sokoban,c.mirrorLevel!==null,c.mimicLevel!==null,c.maze,c.passage,c.spike!==null,c.natural].filter(Boolean).length<=1,'conflicting puzzle modes');require(plain(c.body),'actor body');exact(c.body,['w','h','standardSpd','collisionBox','hurtBox']);for(const k of ['w','h','standardSpd'])require(Number.isFinite(c.body[k])&&c.body[k]>0,'actor '+k);for(const k of ['collisionBox','hurtBox']){require(plain(c.body[k]),k);require(Object.values(c.body[k]).every(Number.isFinite),k+' values');}if(own(raw,'puzzleBudget')){require(int(raw.puzzleBudget,2,3)&&c.natural&&c.naturalFamilies&&!c.empty&&c.placementMode!=='fixed'&&c.graphMode==='procedural','distributed configuration');c.puzzleBudget=raw.puzzleBudget;}require(c.naturalLevel>0||c.puzzleBudget,'level draw needs slots');if(own(raw,'lavaMode')){require(c.puzzleBudget&&['spatial','optional','focus','drain','drain-puzzle','drain-unlock','reward-optional','reward-lever','reward-lever-sokoban','reward-lever-mirrors','reward-lever-mimic','reward-lever-barriers'].includes(raw.lavaMode),'directed lava configuration');c.lavaMode=raw.lavaMode;}if(own(raw,'keyDoorMode')){require(c.puzzleBudget&&['mandatory','optional','serial','independent','cycle','reward-mandatory','reward-optional'].includes(raw.keyDoorMode),'directed key door configuration');c.keyDoorMode=raw.keyDoorMode;}if(own(raw,'leverMode')){require(c.puzzleBudget&&["local","reward-local-sokoban","reward-local-mirrors","reward-local-mimic","reward-local-spikes","reward-local-barriers"].includes(raw.leverMode)&&!c.lavaMode&&!c.keyDoorMode,'directed lever configuration');c.leverMode=raw.leverMode;}if(own(raw,'jointMode')){require(c.puzzleBudget&&['policy','functional'].includes(raw.jointMode)&&!c.lavaMode&&!c.keyDoorMode&&!c.leverMode,'joint configuration');c.jointMode=raw.jointMode;}require(!(c.lavaMode&&c.keyDoorMode&&(c.lavaMode.startsWith('reward-')!==c.keyDoorMode.startsWith('reward-'))),'functional combinations require both explicitly directed reward modes');return copy(c);}
async function contentKey(phaseId,cfg,subtle){const config=configuration(cfg);require(phaseId===(config.phase??0),'phase of the request');return digest({v:VERSION,build:BUILD,codec:CODEC,policies:POLICIES,phaseId,config},subtle);}
const ids=['runId','requestId','phaseId','revision','contentKey'];
function identity(o){require(plain(o),'identity');require(string(o.runId)&&string(o.requestId)&&int(o.phaseId,0,8)&&int(o.revision,1,Number.MAX_SAFE_INTEGER)&&hex(o.contentKey),'invalid identity');return Object.fromEntries(ids.map(k=>[k,o[k]]));}
const same=(a,b)=>!!a&&!!b&&ids.every(k=>a[k]===b[k]);
const taskTypes=['plan','progress','complete','error','cancel','cancelled'];
function envelope(type,id,payload){require(taskTypes.includes(type),'task type');return {v:VERSION,type,...identity(id),payload};}
const stages=['geometry','placement','lottery','search','certificate','assemble'];
function task(m,type){exact(m,['v','type',...ids,'payload']);require(m.v===VERSION&&m.type===type&&taskTypes.includes(type),'message type/version');identity(m);require(plain(m.payload),'payload');return m.payload;}
async function plan(id,cfg,subtle){const config=configuration(cfg),key=await contentKey(id.phaseId,config,subtle);return freeze(envelope('plan',{...id,contentKey:key},{config}));}
async function verifyPlan(m,subtle){const p=task(m,'plan');exact(p,['config']);const cfg=configuration(p.config),id=identity(m);require(await contentKey(id.phaseId,cfg,subtle)===id.contentKey,'input digest');return cfg;}
function checkMatrix(m,w,h){require(Array.isArray(m)&&m.length===h&&m.every(row=>Array.isArray(row)&&row.length===w&&row.every(v=>v===0||v===6)&&Object.keys(row).length===w),'matrix dimensions/terrain');require(Object.keys(m).length===h,'sparse matrix');}
function point(p,w,h){return plain(p)&&int(p.x,0,w-1)&&int(p.y,0,h-1);}
function manifest(pkg){return pkg.maps.map(m=>({mapId:m.mapId,descriptorId:m.descriptor.id,columns:m.descriptor.columns,lines:m.descriptor.lines}));}
// Cheap receiver invariants, not a second solver. Native certification/replay stays in planner.
 // 15H.4B/C: a published plan must still meet the level it claims. (`require` here is the assertion, hence module.require.)
 const levelled=['sokoban','maze','maze-passage'],own2=(file,name)=>typeof module==='object'&&module.exports?module.require('./'+file):globalThis[name];
 function requireLevel(family,p,level){const A=family==='sokoban'?own2('AdventureSokobanPlan','BMAdventureSokobanPlan'):own2('AdventureMazePhasePlan','BMAdventureMazePhasePlan');require(p.level===level&&A.meets(family==='sokoban'?p.boardPlan.analysis:A.measure(p.rect,p.matrix,p.route),level),'puzzle level');}
 // 15H.5: naturalLevel 0 = each vacancy draws its level; only a drawn N2 may publish as N1, keeping the refused N2 attempts.
 function slotLevel(cfg,slot,record){
  const drawn=cfg.naturalLevel||own2('AdventurePuzzleFamilySelector','BMAdventurePuzzleFamilySelector').level(cfg.seed,cfg.phase??0,slot);
  if(!own(record,'fallback'))return drawn;
  const f=record.fallback;exact(f,['from','attempts']);require(!cfg.naturalLevel&&drawn===2&&f.from===2&&Array.isArray(f.attempts)&&f.attempts.length>0&&f.attempts.every(a=>Array.isArray(a.variants)&&a.variants.length>0&&a.variants.every(v=>v.status==='refused')),'level fallback');
  return 1;
 }
 const retryField=record=>own(record,'fallback')?['fallback']:[];
 // A natural abyss level is its geometric band with the approved walkable width; a directed one keeps its parameters.
 function requireAbyss(cfg,p,level){require(p.geometry?.requestedLevel===(cfg.abyss?cfg.abyssBand:level),'registry abyss geometry');require(p.surfaceWidth===(cfg.abyss?cfg.abyssWidth:{1:32,2:24}[level]),'registry abyss surface');}
 const registryFields=Object.freeze({sokoban:'puzzleGeometry',mirrors:'mirrorGeometry',mimic:'mimicGeometry','mimic-passage':'mimicGeometry',maze:'mazeGeometry','maze-passage':'mazeGeometry',spikes:'spikeGeometry',barriers:'barrierGeometry','barriers-passage':'barrierGeometry',projectiles:'projectileGeometry','projectiles-passage':'projectileGeometry',abyss:'abyssGeometry','abyss-passage':'abyssGeometry'});
 const registryTicket=family=>family==='mimic-passage'?'mimic':family==='barriers-passage'?'barriers':family==='projectiles-passage'?'projectiles':family==='abyss-passage'?'abyss':family;
function validateRegistry(pkg,cfg,byId){
 exact(pkg.puzzles,['registry']);const r=pkg.puzzles.registry;exact(r,['budget','entries','slots']);require(r.budget===cfg.puzzleBudget&&Array.isArray(r.entries)&&Array.isArray(r.slots)&&r.entries.length<=r.budget&&r.slots.length===Math.min(r.budget,r.entries.length+1),'registry counts');
 const ids=new Set(),maps=new Set(),families=new Set();
 for(let i=0;i<r.slots.length;i++){const s=r.slots[i],e=r.entries[i];require(s.slot===i+1,'slot order');exact(s,[...(e?['slot','status','id','attempts']:['slot','status','reason','attempts']),...retryField(s)]);const level=slotLevel(cfg,s.slot,s);require(s.status===(e?'planned':'refused'),'slot status');require(Array.isArray(s.attempts)&&s.attempts.length<=9,'slot attempts');const seen=new Set(),accepted=[];
  for(const a of s.attempts){exact(a,['family','variants']);require(own(registryFields,a.family)&&a.family===registryTicket(a.family)&&!families.has(a.family)&&!seen.has(a.family)&&Array.isArray(a.variants)&&a.variants.length>0,'attempt family');seen.add(a.family);const models=new Set();for(const v of a.variants){exact(v,['model','status','reason']);require(string(v.model,80)&&!models.has(v.model)&&['planned','refused'].includes(v.status),'attempt variant');models.add(v.model);require(v.status==='planned'?v.reason===null:string(v.reason,128),'attempt reason');if(v.status==='planned')accepted.push({family:a.family,model:v.model});}require(a.family==='spikes'||[...models].every(model=>model==='native'||['mimic','barriers','projectiles','abyss'].includes(a.family)&&model==='passage'),'attempt model');}
 if(!e){const natural=!cfg.abyss&&level<=2;require(s.reason==='all-families-refused'&&seen.size===(natural?9:8)-[...families].filter(f=>natural||f!=='abyss').length&&!accepted.length,'distributed refusal');continue;}
  exact(e,['id','slot','family','model','level','mapId','plan']);const ticket=registryTicket(e.family);require(own(registryFields,e.family)&&!families.has(ticket)&&!maps.has(e.mapId)&&!ids.has(e.id)&&e.slot===s.slot&&e.level===(ticket==='abyss'&&cfg.abyss?cfg.abyssBand||cfg.naturalLevel||1:level)&&e.id==='phase:'+pkg.phaseId+':map:'+e.mapId+':'+e.family&&s.id===e.id,'registry identity');
 const m=byId.get(e.mapId),p=e.plan;require(m&&e.mapId!==pkg.graph.entry&&plain(p)&&p.mapId===e.mapId&&p.status===(e.family==='sokoban'?'committed':'planned')&&m.descriptor[registryFields[e.family]]===p,'registry certificate link');
  require(e.model===(ticket==='spikes'?p.model:['mimic-passage','barriers-passage','projectiles-passage','abyss-passage'].includes(e.family)?'passage':'native'),'registry model');if(ticket==='abyss')require((cfg.abyss?e.family===(cfg.abyss==='passage'?'abyss-passage':'abyss'):e.level<=2)&&p.kind===e.family,'registry abyss');if(ticket==='abyss')requireAbyss(cfg,p,e.level);if(['mirrors','mimic','spikes','barriers','projectiles','abyss'].includes(ticket))require(p.level===e.level,'registry level');if(e.family==='maze'||e.family==='maze-passage')require(p.kind===(e.family==='maze'?'maze-corner':'maze-passage'),'registry maze kind');if(levelled.includes(e.family))requireLevel(e.family,p,e.level);if(ticket==='mimic'||ticket==='barriers'||ticket==='projectiles')require(p.kind===e.family,'registry kind');
 require(Array.isArray(p.matrix)&&p.matrix.length===m.matrix.length&&p.matrix.every((row,y)=>Array.isArray(row)&&row.length===m.matrix[y].length&&row.every((v,x)=>v===m.matrix[y][x])),'registry terrain mismatch');
  const last=s.attempts.at(-1);require(accepted.length===1&&accepted[0].family===ticket&&accepted[0].model===e.model&&last.family===ticket&&last.variants.at(-1).status==='planned','registry attempt winner');ids.add(e.id);maps.add(e.mapId);families.add(ticket);
 }
 for(const m of pkg.maps)for(const field of new Set(Object.values(registryFields)))if(m.descriptor[field]!=null)require(r.entries.some(e=>e.mapId===m.mapId&&registryFields[e.family]===field&&e.plan===m.descriptor[field]),'orphan registry geometry');getTopology().validateRegistry(pkg.graph,pkg.maps,r.entries);return true;
}
// Private read indexes; arrays are frozen; plans remain the original certified objects.
function puzzleIndex(pkg){const entries=pkg.puzzles.registry?[...pkg.puzzles.registry.entries,...getTopology().corners(pkg)]:Object.entries(pkg.puzzles).filter(([k,p])=>k!=='natural'&&p&&['planned','committed'].includes(p.status)).map(([k,p],i)=>{const family=k==='maze'&&p.kind==='maze-passage'?'maze-passage':k;return Object.freeze({id:'phase:'+pkg.phaseId+':map:'+p.mapId+':'+family,slot:i+1,family,model:family==='spikes'?p.model:'native',level:p.level??pkg.puzzles.natural?.level??null,mapId:p.mapId,plan:p});});const all=Object.freeze(entries.slice());return Object.freeze({all,byId:id=>all.find(e=>e.id===id)??null,byMap:id=>Object.freeze(all.filter(e=>e.mapId===id)),byFamily:id=>Object.freeze(all.filter(e=>e.family===id))});}
 function validatePuzzleRewards(pkg,byId){
  const rewards=typeof module==='object'&&module.exports?module.require('./AdventurePuzzleRewardSpatial'):globalThis.BMAdventurePuzzleRewardSpatial;
  for(const entry of puzzleIndex(pkg).all)if(rewards.supports(entry.family)){
   require(byId.has(entry.mapId)&&rewards.planSite(byId.get(entry.mapId),entry),'puzzle reward has no reachable interior site: '+entry.id);
  }
 }
 // No fixed content may replace the initial combat encounter.
 function validateCombatEntry(pkg,byId){
 const entry=pkg.graph.entry,m=byId.get(entry),env=pkg.environment?.plan,kd=pkg.keyDoor,doors=kd?.status==='planned'?(kd.doors??[kd.door]):[];
 require(m&&Object.values(registryFields).every(f=>m.descriptor[f]==null),'combat entry puzzle geometry');
 require(puzzleIndex(pkg).byMap(entry).length===0,'combat entry puzzle');
 require((m.placement?.rewards??[]).length===0&&(m.encounter?.rewards??[]).length===0,'combat entry fixed reward');
 require(!env||(!env.terrains.some(t=>t.mapId===entry)&&env.boots?.mapId!==entry&&!env.mechanisms.some(t=>t.mapId===entry)&&!(pkg.environment.testOffers??[]).some(t=>t.mapId===entry)),'combat entry lava or offer');
 require(doors.every(d=>d&&d.keyMap!==entry&&d.mountMap!==entry&&d.targetMap!==entry),'combat entry key or locked portal');
  require(pkg.lever?.local?.mapId!==entry,'combat entry lever');
 }
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
function checkRecord(pkg,m,nodeIds,edges){const g=pkg.graph;exact(m,['mapId','descriptor','matrix','permanentMatrix','placement','variantBudget','encounter']);const d=m.descriptor;require(plain(d)&&string(d.id)&&int(d.columns,3,LIMITS.dimension)&&int(d.lines,3,LIMITS.dimension),'descriptor');const w=d.columns,h=d.lines;checkMatrix(m.matrix,w,h);checkMatrix(m.permanentMatrix,w,h);require(Array.isArray(d.portals),'portals');for(const p of d.portals){require(point(p,w,h)&&typeof p.phase==='boolean'&&int(p.target,0,g.count),'portal');require(m.permanentMatrix[p.y][p.x]===0,'blocked portal');if(!p.phase)require(nodeIds.has(p.target)&&p.target!==m.mapId&&edges.has(edgeKey(m.mapId,p.target)),'portal target');else require(m.mapId===g.exit&&p.target===g.count,'phase portal');}
if(pkg.spatialLayout&&d.spatial){require(Array.isArray(d.spatial.anchors),'anchors');for(const p of d.spatial.anchors){require(point(p,w,h)&&p.x>0&&p.x<w-1&&p.y>0&&p.y<h-1,'anchor');for(let y=Math.max(1,p.y-1);y<=Math.min(h-2,p.y+1);y++)for(let x=Math.max(1,p.x-1);x<=Math.min(w-2,p.x+1);x++)require(m.permanentMatrix[y][x]===0,'protected clearance');}}
const board=d.puzzleGeometry?.boardPlan,expected=board?m.matrix.map(r=>r.slice()):m.matrix;if(board){require(Array.isArray(board.walls),'board walls');for(const p of board.walls){require(point(p,w,h),'board wall');expected[p.y][p.x]=6;}}require(expected.every((row,y)=>row.every((v,x)=>v===m.permanentMatrix[y][x])),'permanent matrix');for(const k of ['placement','encounter'])if(m[k]!==null){require(plain(m[k])&&Array.isArray(m[k].enemies)&&Array.isArray(m[k].rewards),'encounter data');for(const p of [...m[k].enemies,...m[k].rewards])require(point(p,w,h)&&m.permanentMatrix[p.y][p.x]===0,'content bounds/terrain');}}
// The whole phase, and then who waits in each of its maps and where.
function validatePackage(pkg,cfg,phaseId){
 require(phaseId===(cfg.phase??0),'phase of the package');require(own(pkg,'recovery')||!cfg.round,'recovery round');const result=checkPackage(pkg,cfg,phaseId),E=own2('AdventureEnemyCertificate','BMAdventureEnemyCertificate'),wrong=E.read(pkg,cfg);require(!wrong.length,'enemy certificate: '+E.tell(wrong));return result;
}
// The extra corner puzzle: the original package must validate on its own, then the replaced map.
function checkPackage(pkg,cfg,phaseId){
 // A recovered phase is checked whole, as the plan of its derived seed.
 if(own(pkg,'recovery')){const R=typeof module==='object'&&module.exports?module.require('./AdventurePlanningRecovery'):globalThis.BMAdventurePlanningRecovery,{recovery,...plan}=pkg;require(R.valid(recovery,cfg),'recovery record');return checkPackage(plan,{...cfg,seed:R.seedFor(cfg.seed,recovery.attempt)},phaseId);}
 if(cfg.volumes){const {volumes,...bare}=pkg,{volumes:density,...core}=cfg;checkPackage(bare,core,phaseId);
  const V=typeof module==='object'&&module.exports?module.require('./AdventureVolumePlan'):globalThis.BMAdventureVolumePlan;
  require(encode(V.append(bare,cfg).volumes)===encode(volumes??null),'volume replay');return true;}
 if(cfg.jointMode!=='functional')return validateNative(pkg,cfg,phaseId);
 if(phaseId)pkg=validateMore(pkg,cfg,phaseId);
 const A=typeof module==='object'&&module.exports?module.require('./AdventureArenaPlan'):globalThis.BMAdventureArenaPlan;
 const {arena,...unarmed}=pkg;pkg=unarmed;
 // The directed arena is appended last; the natural one is placed before the corner puzzle and ambient lava.
 if(cfg.arena)require(encode(A.append(unarmed,cfg).arena??null)===encode(arena??null),'arena replay');
 const reserved=arena&&!cfg.arena?arena.mapId:null;
 // The joint plan may have chosen that same lava as an obstacle of its own: then it is not the ambient one.
 let core=pkg;if(pkg.environment?.plan?.seed?.endsWith(':lava:spatial')&&!pkg.joint?.selected?.includes('lava:spatial')){const {environment,...rest}=pkg;core=rest;}
 validatePlanned(core,cfg,phaseId);
 require(encode(getLava().appendAmbient(core,reserved).environment??null)===encode(pkg.environment??null),'ambient lava replay');
 if(reserved!==null){
  const {extraPuzzle:x,...early}=core;require(x?.entry?.mapId!==reserved,'arena map taken');
  if(x?.status==='planned')early.maps=early.maps.map(m=>m.mapId===x.entry.mapId?x.replaced:m);
  require(encode(A.place(early,cfg))===encode(arena),'arena replay');
 }
 return true;
}
// The corners beyond the first, from the last to the first: each must stand on the plan that came before it. Gives back the plan without them.
function validateMore(pkg,cfg,phaseId){
 const goal=own2('AdventureCampaign','BMAdventureCampaign').puzzleGoal(phaseId,cfg.difficulty,pkg.graph?.count),more=pkg.morePuzzles;
 require(Array.isArray(more)&&Array.isArray(pkg.maps)&&plain(pkg.puzzles?.registry),'more puzzles');const first=pkg.puzzles.registry.entries.length+(pkg.extraPuzzle?.status==='planned'?1:0),full=first+more.length;
 const C=own2('AdventureCampaign','BMAdventureCampaign'),steps=['',...own2('AdventurePuzzleSharing','BMAdventurePuzzleSharing').steps],minimum=C.puzzleMinimum(phaseId,cfg.difficulty),order=more.map(x=>steps.indexOf(x?.step??'')),refused=more.at(-1)?.status==='refused';
 require(more.every((x,i)=>plain(x)&&(x.status==='planned'||x.status==='refused'&&i===more.length-1&&!order[i])),'more puzzles status');
 // The steps come in their order, and the sharing stops as soon as the minimum is there.
 require(order.every((n,i)=>n>=0&&(!i||n>=order[i-1]))&&(order.at(-1)?full===minimum:refused?full<=goal:full===Math.max(first,goal)),'more puzzles goal');
 require(full-(refused?1:0)>=minimum,'puzzle minimum');
 for(let n=more.length-1;n>=0;n--){const x=more[n],{morePuzzles,...rest}=pkg,before={...rest,morePuzzles:more.slice(0,n)},key='extra:'+(n+2);
  if(x.status==='refused'){refusedCorner(cfg,key,x);pkg=before;continue;}
  before.maps=pkg.maps.map(m=>m.mapId===x.entry?.mapId?x.replaced:m);require(x.entry?.mapId!==pkg.arena?.mapId,'arena map taken');
  plannedCorner(pkg,before,cfg,key,x);pkg=before;
 }
 const {morePuzzles,...core}=pkg;return core;
}
const refusedCorner=(cfg,key,x)=>{exact(x,['status','reason','attempts',...retryField(x)]);slotLevel(cfg,key,x);require(string(x.reason,128),'extra puzzle refusal');};
function validatePlanned(pkg,cfg,phaseId){
 if(cfg.jointMode!=='functional')return validateNative(pkg,cfg,phaseId);
 encode(pkg);const {extraPuzzle:x,...native}=pkg;require(plain(x)&&['planned','refused'].includes(x.status),'extra puzzle status');
 if(x.status==='refused'){refusedCorner(cfg,'extra',x);return validateNative(native,cfg,phaseId);}
 require(Array.isArray(pkg.maps),'extra puzzle map');const base={...native,maps:pkg.maps.map(m=>m.mapId===x.entry?.mapId?x.replaced:m)};validateNative(base,cfg,phaseId);
 return plannedCorner(pkg,base,cfg,'extra',x);
}
// One corner puzzle x of pkg, over the plan `base` that it was added to.
function plannedCorner(pkg,base,cfg,key,x){
 exact(x,['status','entry','replaced','attempts',...retryField(x),...(x.step?['step']:[])]);const e=x.entry,old=x.replaced;exact(e,['id','slot','family','model','level','mapId','plan']);
 require(plain(old)&&old.mapId===e.mapId&&Array.isArray(pkg.maps),'extra puzzle map');
 const m=pkg.maps.find(m=>m.mapId===e.mapId),entries=[...base.puzzles.registry.entries,...getTopology().corners(base)],taken=getTopology().obstacleMaps(base);
 if(x.step)require(own2('AdventurePuzzleSharing','BMAdventurePuzzleSharing').certify(base,m,e,x.step)===null,'shared puzzle certificate');
 else require(m&&e.mapId!==pkg.graph.entry&&!taken.has(e.mapId)&&entries.every(o=>o.mapId!==e.mapId&&(key!=='extra'||registryTicket(o.family)!==e.family)),'extra puzzle site');
 require(['sokoban','mirrors','mimic','maze','spikes','barriers','projectiles','abyss'].includes(e.family)&&e.slot===base.puzzles.registry.budget+getTopology().corners(base).length+1&&e.level===slotLevel(cfg,key,x)&&e.id==='phase:'+pkg.phaseId+':map:'+e.mapId+':'+e.family,'extra puzzle identity');
 const p=e.plan,field=registryFields[e.family];require(plain(p)&&p.mapId===e.mapId&&p.status===(e.family==='sokoban'?'committed':'planned')&&m.descriptor[field]===p&&old.descriptor[field]==null,'extra puzzle certificate link');
 require(e.model===(e.family==='spikes'?p.model:'native')&&(e.family!=='maze'||p.kind==='maze-corner')&&(e.family!=='abyss'||!cfg.abyss&&p.kind==='abyss'),'extra puzzle model');if(e.family==='abyss')requireAbyss(cfg,p,e.level);require(p.level===e.level,'extra puzzle level');if(levelled.includes(e.family))requireLevel(e.family,p,e.level);
 require(Array.isArray(p.matrix)&&p.matrix.length===m.matrix.length&&p.matrix.every((row,y)=>Array.isArray(row)&&row.every((v,i)=>v===m.matrix[y][i])),'extra puzzle terrain');
 const g=pkg.graph;checkRecord(pkg,m,new Set(g.nodes.map(n=>n.id)),new Set(g.edges.map(v=>edgeKey(v.a,v.b))));
 require(m.descriptor.id===old.descriptor.id&&encode(m.descriptor.portals)===encode(old.descriptor.portals),'extra puzzle portals');
 getTopology().validateRegistry(g,pkg.maps,[...entries,e]);validatePuzzleRewards(pkg,new Map(pkg.maps.map(r=>[r.mapId,r])));
 return true;
}
function validateNative(pkg,cfg,phaseId){encode(pkg);exact(pkg,['phaseId','seed','graph','identityPlan','spatialLayout','puzzles','elitePlan','variantDeployment','maps',...(cfg.jointMode?['joint',...['environment','keyDoor','lever'].filter(k=>own(pkg,k))]:[...(cfg.lavaMode?['environment']:[]),...(cfg.keyDoorMode?['keyDoor']:[]),...(cfg.leverMode?['lever']:[])])]);require(pkg.phaseId===phaseId&&pkg.seed===cfg.seed,'package identity');const g=pkg.graph;require(plain(g)&&int(g.count,1,LIMITS.maps)&&Array.isArray(g.nodes)&&g.nodes.length===g.count&&Array.isArray(pkg.maps)&&pkg.maps.length===g.count,'graph/map count');const nodeIds=new Set(g.nodes.map(n=>n.id));require(nodeIds.size===g.count&&g.nodes.every(n=>plain(n)&&int(n.id,0,g.count-1))&&nodeIds.has(g.entry)&&nodeIds.has(g.exit),'graph ids');require(Array.isArray(g.edges),'graph edges');const edges=new Set();for(const e of g.edges){require(plain(e),'graph edge record');exact(e,['a','b','kind']);require(nodeIds.has(e.a)&&nodeIds.has(e.b)&&e.a!==e.b,'graph edge endpoints');require(['main','branch','loop'].includes(e.kind),'graph edge kind');const k=edgeKey(e.a,e.b);require(!edges.has(k),'duplicate graph edge');edges.add(k);}const byId=new Map();for(const m of pkg.maps){require(nodeIds.has(m.mapId)&&!byId.has(m.mapId),'map id');byId.set(m.mapId,m);checkRecord(pkg,m,nodeIds,edges);}
 require(new Set(pkg.maps.map(m=>m.descriptor.id)).size===g.count,'descriptor ids');for(const m of pkg.maps){const ports=m.descriptor.portals;require(new Set(ports.map(p=>p.target)).size===ports.length,'duplicate portal target');require(ports.filter(p=>p.phase).length===(m.mapId===g.exit?1:0),'phase exit count');}for(const {a,b} of g.edges)require(byId.get(a).descriptor.portals.some(p=>!p.phase&&p.target===b)&&byId.get(b).descriptor.portals.some(p=>!p.phase&&p.target===a),'graph edge missing portal');for(const m of pkg.maps)for(const p of m.descriptor.portals)if(!p.phase){require(byId.get(p.target)?.descriptor.portals.some(q=>!q.phase&&q.target===m.mapId),'nonreciprocal portal');}
 validatePuzzleRewards(pkg,byId);
 validateCombatEntry(pkg,byId);
 if(cfg.jointMode){const limit=pkg.joint?.ledger?.localLimit;require(int(limit,0,cfg.puzzleBudget),'joint local budget');validateRegistry(pkg,{...cfg,puzzleBudget:limit},byId);return getJoint().validate(pkg,cfg);}
 if(cfg.puzzleBudget){
   const result=validateRegistry(pkg,cfg,byId);
   if(cfg.lavaMode)getLava().validate(pkg,cfg.lavaMode,pkg.environment);
   if(cfg.keyDoorMode)(getKeyDoor().modes.includes(cfg.keyDoorMode)?getKeyDoor():getPair()).validate(pkg,cfg.keyDoorMode,pkg.keyDoor);
   if(cfg.leverMode)getLever().validate(pkg,pkg.lever,cfg.leverMode);
   const dependency=(typeof module==='object'&&module.exports?module.require('./AdventureFunctionalDependencies'):globalThis.BMAdventureFunctionalDependencies).analyze(pkg);
   require(dependency.valid,'functional dependency certificate: '+dependency.issues?.join(','));
   const offers=typeof module==='object'&&module.exports?module.require('./AdventureSkillOfferPolicy'):globalThis.BMAdventureSkillOfferPolicy;
   require(offers.canMeetMinimum(phaseId,pkg.puzzles.registry.entries,dependency.bindings),'skill-offer-minimum');
   return result;
 }
 exact(pkg.puzzles,['sokoban','mirrors','mimic','maze','spikes','natural']);for(const [key,p] of Object.entries(pkg.puzzles)){if(p===null)continue;require(plain(p)&&['planned','committed','refused'].includes(p.status),'puzzle status');if(p.status==='refused'){require(string(p.reason,128),'refusal reason');continue;}if(key==='natural'){
 require(cfg.natural&&p.status==='planned','natural configuration');
 const keys={sokoban:'sokoban',mirrors:'mirrors',mimic:'mimic',maze:'maze','maze-passage':'maze',spikes:'spikes'};
 require(own(keys,p.family)&&(cfg.naturalFamilies||p.family==='spikes'),'natural family');
 const selected=keys[p.family];require(p.plan?.status===(p.family==='sokoban'?'committed':'planned')&&p.plan===pkg.puzzles[selected],'natural plan link');
 if(cfg.naturalFamilies){require(p.level===cfg.naturalLevel&&string(p.model,80),'natural level/model');require(p.family==='spikes'?p.model===p.plan.model:p.model==='native','natural model');if(['mirrors','mimic','spikes'].includes(p.family))require(p.plan.level===p.level,'natural native level');if(selected==='maze')require((p.plan.kind==='maze-passage')===(p.family==='maze-passage'),'natural maze kind');require(Object.keys(keys).filter(k=>k!=='maze-passage'&&pkg.puzzles[k]!==null).length===1,'one natural puzzle');}
 continue;}const m=byId.get(p.mapId),field=({sokoban:'puzzleGeometry',mirrors:'mirrorGeometry',mimic:'mimicGeometry',maze:'mazeGeometry',spikes:'spikeGeometry'})[key];require(m&&m.descriptor[field]===p,'puzzle descriptor link');if(levelled.includes(key))requireLevel(key,p,cfg.naturalLevel);require(Array.isArray(p.matrix)&&p.matrix.length===m.matrix.length,'puzzle matrix');require(p.matrix.every((row,y)=>Array.isArray(row)&&row.length===m.matrix[y].length&&row.every((v,x)=>v===m.matrix[y][x])),'puzzle terrain mismatch');}if(cfg.naturalFamilies){
 const p=pkg.puzzles.natural,keys={sokoban:'puzzleGeometry',mirrors:'mirrorGeometry',mimic:'mimicGeometry',maze:'mazeGeometry',spikes:'spikeGeometry'};
 require(cfg.natural,'multifamily requires natural');
 const excluded=cfg.empty||cfg.placementMode==='fixed';require(excluded?p===null:p!==null,'natural selection eligibility');
 if(p){require(p.level===cfg.naturalLevel&&['planned','refused'].includes(p.status)&&Array.isArray(p.attempts)&&p.attempts.length>0&&p.attempts.length<=6,'natural attempts');const seen=new Set(),accepted=[];
 for(const a of p.attempts){exact(a,['family','variants']);require(FAMILIES.includes(a.family)&&a.family!=='natural'&&!seen.has(a.family)&&Array.isArray(a.variants)&&a.variants.length>0,'natural attempt family');seen.add(a.family);const models=new Set();for(const v of a.variants){exact(v,['model','status','reason']);require(string(v.model,80)&&!models.has(v.model)&&['planned','refused'].includes(v.status),'natural attempt variant');models.add(v.model);require(v.status==='planned'?v.reason===null:string(v.reason,128),'natural attempt reason');if(v.status==='planned')accepted.push({family:a.family,model:v.model});}require(a.family==='spikes'||(a.variants.length===1&&a.variants[0].model==='native'),'natural attempt model');}
 if(p.status==='refused'){require(p.reason==='all-families-refused'&&seen.size===6&&accepted.length===0,'natural refusal');require(Object.keys(keys).every(k=>pkg.puzzles[k]===null),'refusal must not commit');}
 else{const last=p.attempts.at(-1);require(accepted.length===1&&accepted[0].family===p.family&&accepted[0].model===p.model&&last.family===p.family&&last.variants.at(-1).status==='planned','natural attempt winner');}}
 else require(Object.keys(keys).every(k=>pkg.puzzles[k]===null),'excluded natural puzzle');
 for(const m of pkg.maps)for(const [k,field] of Object.entries(keys)){const plan=pkg.puzzles[k];if(m.descriptor[field]!==undefined&&m.descriptor[field]!==null)require(plan&&m.descriptor[field]===plan&&plan.mapId===m.mapId,'orphan natural geometry');}
 }return true;}
async function complete(request,pkg,subtle){const cfg=await verifyPlan(request,subtle);const snapshot=copy(pkg);validatePackage(snapshot,cfg,request.phaseId);const planDigest=await digest(snapshot,subtle);return freeze(envelope('complete',request,{inputDigest:request.contentKey,planDigest,manifest:manifest(snapshot),package:snapshot}));}
async function verifyComplete(m,request,subtle){const p=task(m,'complete');require(same(m,request),'stale identity');exact(p,['inputDigest','planDigest','manifest','package']);const id=identity(request),expected=p.planDigest;require(p.inputDigest===id.contentKey&&hex(expected),'digest fields');const snapshot=copy(p.package),expectedManifest=encode(p.manifest);const cfg=await verifyPlan(request,subtle);validatePackage(snapshot,cfg,id.phaseId);require(expectedManifest===encode(manifest(snapshot)),'manifest mismatch');require(await digest(snapshot,subtle)===expected,'package digest mismatch');return snapshot;}
function progress(id,stage,sequence,completedUnits,totalUnits=null){const m=envelope('progress',id,{stage,sequence,completedUnits,totalUnits});checkProgress(m);return freeze(m);}
function checkProgress(m){const p=task(m,'progress');exact(p,['stage','sequence','completedUnits','totalUnits']);require(stages.includes(p.stage)&&int(p.sequence,1,Number.MAX_SAFE_INTEGER)&&int(p.completedUnits,0,Number.MAX_SAFE_INTEGER)&&(p.totalUnits===null||int(p.totalUnits,p.completedUnits,Number.MAX_SAFE_INTEGER)),'progress');return p;}
function error(id,stage,code,message,retriable=false){const m=envelope('error',id,{stage,code,message,retriable});checkError(m);return freeze(m);}
function checkError(m){const p=task(m,'error');exact(p,['stage','code','message','retriable']);require((stages.includes(p.stage)||['init','transport','validate'].includes(p.stage))&&string(p.code,80)&&string(p.message,2048)&&typeof p.retriable==='boolean','error');return p;}
function cancel(id,reason){require(string(reason,256),'cancel reason');return freeze(envelope('cancel',id,{reason}));}
function cancelled(id,lastCompletedStage=null){require(lastCompletedStage===null||stages.includes(lastCompletedStage),'cancel stage');return freeze(envelope('cancelled',id,{lastCompletedStage}));}
function checkCancel(m){const p=task(m,m.type);if(m.type==='cancel'){exact(p,['reason']);require(string(p.reason,256),'cancel reason');}else if(m.type==='cancelled'){exact(p,['lastCompletedStage']);require(p.lastCompletedStage===null||stages.includes(p.lastCompletedStage),'cancel stage');}else fail('cancel type');return p;}
return Object.freeze({VERSION,CODEC,BUILD,POLICIES,FAMILIES,LIMITS,encode,digest,copy,configuration,contentKey,handshake,checkHandshake,identity,same,plan,verifyPlan,complete,verifyComplete,validatePackage,puzzleIndex,manifest,progress,checkProgress,error,checkError,cancel,cancelled,checkCancel});});
