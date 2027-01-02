/* Seeded placement recipes: no engine, geometry mutation or combat RNG. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureInfluence'):root.BMAdventureInfluence,typeof module==='object'&&module.exports?require('./AdventureEnemyCatalog'):root.BMAdventureEnemyCatalog,typeof module==='object'&&module.exports?require('./AdventureEncounterPlacement'):root.BMAdventureEncounterPlacement);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureContentPlacement=api;})(globalThis,function(I,C,S){
'use strict';
const recipes=Object.freeze({necromante:Object.freeze({isolation:1.3,clearance:1.5,degree:.45,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),escudeiro:Object.freeze({isolation:.55,clearance:1.6,degree:.45,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),recovery:Object.freeze({isolation:4,clearance:.35,degree:-.18,entry:-2,portal:-2}),morcego:Object.freeze({isolation:.7,clearance:.65,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),caveira:Object.freeze({isolation:.85,clearance:.8,degree:.25,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),diabinho:Object.freeze({isolation:.9,clearance:.5,degree:.22,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),ogro:Object.freeze({isolation:.7,clearance:1.15,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),slime:Object.freeze({isolation:.7,clearance:1.15,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5})});
const fnv=(s,n=2166136261)=>{for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n;},hash=(s,n)=>(fnv(s,n)>>>0)/4294967296;
const key=p=>`${p.x},${p.y}`, manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const immutable=a=>Object.freeze(a.map(Object.freeze));
function place(m,{seed='0',id='',role='main',fields,sources={entries:[],portals:[],exits:[]},start=null,encounter=null,spatial=false,excludedCells=[],puzzlePlacement=null,placementAttempt=0,enemyAllowed=null}={}){
 const structural=fields||I.structural(m,sources),anchors=[...sources.entries,...sources.portals,...sources.exits,...(start?[start]:[])],arrival=I.distance(m,anchors),reserved=new Set(anchors.map(key)),enemies=[],rewards=[],refusals=[],decisions=[];
 if(!Array.isArray(excludedCells)||excludedCells.some(p=>!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||m[p.y]?.[p.x]!==0))throw Error("Exclusao de puzzle invalida");
 const puzzleExclusions=new Set(excludedCells.map(key));
 if(anchors.some(p=>puzzleExclusions.has(key(p))))throw Error("Exclusao de puzzle sobre portal ou chegada");
 const puzzleRules=puzzlePlacement?(typeof module==='object'&&module.exports?require('./AdventurePuzzlePlacement'):globalThis.BMAdventurePuzzlePlacement).compile(m,puzzlePlacement,I):null;
 const floor=[];for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]===0)floor.push({x,y});
 // Terrain, anchors and puzzle constraints do not change during this placement.
 const staticPools=new Map();let enemyHeat=null,treasureHeat=null,enemyCount=-1,treasureCount=-1;
 function pick(kind,slot=0){const occupied=[...enemies,...rewards],spacing=I.distance(m,occupied);
  if(enemyCount!==enemies.length){enemyHeat=I.heat(m,enemies);enemyCount=enemies.length;}
  if(treasureCount!==rewards.length){treasureHeat=I.heat(m,rewards);treasureCount=rewards.length;}
  const dynamic={enemy:enemyHeat,treasure:treasureHeat},layers={...structural,...dynamic},weights=recipes[kind];
  const score=I.combine(m,Object.entries(weights).map(([name,weight])=>({field:layers[name],weight})));
  // Hard exclusion: every possible arrival/portal, even if currently locked. No wall, overlap or adjacent spawn.
  if(!staticPools.has(kind))staticPools.set(kind,floor.filter(p=>(kind!=='necromante'||(structural.clearance[p.y][p.x]>=C.entries.necromante.minClearance&&[-1,0,1].every(dy=>[-1,0,1].every(dx=>m[p.y+dy]?.[p.x+dx]===0))))&&(kind!=='escudeiro'||(structural.clearance[p.y][p.x]>=C.entries.escudeiro.minClearance&&[-1,0,1].every(dy=>[-1,0,1].every(dx=>m[p.y+dy]?.[p.x+dx]===0))))&&(!puzzleRules||puzzleRules.allows(kind,p))&&!reserved.has(key(p))&&!puzzleExclusions.has(key(p))&&(!puzzleExclusions.size||!["escudeiro","necromante"].includes(kind)||[-1,0,1].every(dy=>[-1,0,1].every(dx=>!puzzleExclusions.has(key({x:p.x+dx,y:p.y+dy})))))&&arrival[p.y][p.x]!==null&&arrival[p.y][p.x]>=4&&anchors.every(a=>manhattan(a,p)>=3)));
  const eligible=staticPools.get(kind).filter(p=>(!enemyAllowed||kind==='recovery'||enemyAllowed(p))&&!occupied.some(a=>manhattan(a,p)<3)&&(spacing[p.y][p.x]===null||spacing[p.y][p.x]>=4));
  const preferred=eligible.filter(p=>structural.clearance[p.y][p.x]>=2),pool=preferred.length?preferred:eligible;
  if(!pool.length){refusals.push({kind,reason:'no-safe-cell'});return null;}
  const links=spatial&&kind!=='recovery'?S.partners(m,kind,enemies,encounter):[];
  const candidates=links.length?pool.map(p=>({...p,link:S.preference(links,p)})):pool;
  // The same text for every cell but the cell itself.
  const named=fnv(`${seed}:${id}:placement:${kind}:${encounter&&kind!=="recovery"?slot+":" : ""}`),retry=placementAttempt?`:retry:${placementAttempt}`:'';
  const near=links.length?candidates.filter(p=>p.link.nearby>0):[];
  const ranked=(near.length?near:candidates).map(p=>({...p,score:score[p.y][p.x],rank:score[p.y][p.x]+(puzzleRules?.bonus(kind,p)??0)+(p.link?.bonus??0)*1.3+.6*hash(key(p)+retry,named)})).reduce((best,p)=>!best||(best.rank-p.rank||p.y-best.y||p.x-best.x)<0?p:best,null);
  const {x,y,score:raw}=ranked;decisions.push({kind,x,y,score:raw,candidates:eligible.length,preferred:preferred.length,clearance:structural.clearance[y][x],arrivalDistance:arrival[y][x],spacing:spacing[y][x],...(links.length?{spatial:{preferredCandidates:near.length,nearestPartner:ranked.link.nearest,partnersInBand:ranked.link.nearby}}:{})});return {x,y};
 }
 // Optional branches get one native recovery pickup. No new economy or guardian mechanics.
 const roster=encounter?.roster??[{kind:'diabinho'},{kind:'ogro'}];
 const recovery=()=>{if(role==='optional'){const p=pick('recovery');if(p)rewards.push({...p,kind:hash(`${seed}:${id}:reward-kind`)<.5?'heart':'manaHeart'});}};
 if(!placementAttempt||placementAttempt%2===0)recovery();
 const strict=e=>+['escudeiro','necromante'].includes(e.kind);const order=placementAttempt?[...roster].sort((a,b)=>strict(b)-strict(a)):roster;
 for(const entry of order){const p=pick(entry.kind,entry.slot);if(p)enemies.push({...p,...entry});else if(encounter)Object.assign(refusals.at(-1),{slot:entry.slot,cost:entry.cost});}
 if(placementAttempt%2===1)recovery();
 if(placementAttempt)enemies.sort((a,b)=>roster.findIndex(e=>encounter?e.slot===a.slot:e.kind===a.kind)-roster.findIndex(e=>encounter?e.slot===b.slot:e.kind===b.kind));
 const spent=encounter?enemies.reduce((n,p)=>n+p.cost,0):null;
 return Object.freeze({id,role,...(encounter?{budget:Object.freeze({target:encounter.budget,planned:encounter.planned,spent,unallocated:encounter.unallocated,unplaced:encounter.planned-spent,remaining:encounter.budget-spent,cap:encounter.cap,difficulty:encounter.difficulty,roster:encounter.roster,...(encounter.tactics?{tactics:encounter.tactics}:{})})}:{}),enemies:immutable(enemies),rewards:immutable(rewards),refusals:immutable(refusals),decisions:immutable(decisions)});
}
// Compare against the same 13B.1 layout, without changing geometry, roster, or RNG.
function planOnce(m,opts={}){
 const baseline=place(m,{...opts,spatial:false});
 if(opts.spatialTactics===false||!opts.encounter?.tactics)return baseline;
 const before=S.analyze(m,baseline.enemies,opts.encounter);
 let chosen=baseline,after=before,attempt=null,strategy=before.planned===0?'no-planned-synergy':'already-close';
 if(before.realized<before.planned){const candidate=place(m,{...opts,spatial:true});attempt=S.analyze(m,candidate.enemies,opts.encounter);strategy=S.select(baseline,candidate,before,attempt);if(strategy==='improved'||strategy==='closer'){chosen=candidate;after=attempt;}}
 const diagnostic=Object.freeze({strategy,band:S.config,baseline:before,selected:after,attempt});
 return Object.freeze({...chosen,budget:Object.freeze({...chosen.budget,spatialTactics:diagnostic})});
}
// Bounded recovery only for the new spatial policy. Keep every safety predicate, roster and reward RNG.
function plan(m,opts={}){if(!opts.fields)opts={...opts,fields:I.structural(m,opts.sources)};const original=planOnce(m,opts);if(!opts.retryPlacement||!original.refusals.length)return original;for(let attempt=1;attempt<=8;attempt++){const candidate=planOnce(m,{...opts,placementAttempt:attempt});if(!candidate.refusals.length&&candidate.enemies.length===(opts.encounter?.roster.length??2)&&candidate.rewards.length===(opts.role==='optional'?1:0))return Object.freeze({...candidate,placementRecovery:Object.freeze({attempt,originalRefusals:original.refusals})});}return original;}
// 15D.2: first combat map. No enemy may start within spontaneous aggro of Lyra's arrival; the
// arrival moves before the roster shrinks. `start` is the planned tile, `startPoint` its pixels.
function planSafeArrival(m,{startPoint,...opts}){
 const z=32,{start,sources}=opts,same=(a,b)=>a.x===b.x&&a.y===b.y,floor=(x,y)=>m[y]?.[x]===0;
 const portals=sources.portals,total=opts.encounter?.roster.length??2;
 const safeFrom=px=>p=>!C.provokes(Math.hypot(p.x*z+z/2-px.x,p.y*z+z/2-px.y),z);
 const run=(tile,px)=>{const moved=!same(tile,start),entries=moved?[...sources.entries.filter(p=>!same(p,start)),tile]:sources.entries;
  return plan(m,{...opts,start:tile,sources:{...sources,entries},...(moved?{fields:undefined}:{}),enemyAllowed:safeFrom(px)});};
 let best={plan:run(start,startPoint),point:startPoint};
 if(best.plan.enemies.length<total){
  // Reachable floor only; a moved arrival also needs open surroundings and distance from portals.
  const seen=new Set([key(start)]),queue=[start],cells=[];
  for(let i=0;i<queue.length;i++){const p=queue[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const q={x:p.x+dx,y:p.y+dy};if(floor(q.x,q.y)&&!seen.has(key(q))){seen.add(key(q));queue.push(q);}}}
  for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(floor(x,y))cells.push({x,y});
  const excluded=new Set((opts.excludedCells??[]).map(key));
  const candidates=queue.filter(p=>!same(p,start)&&!excluded.has(key(p))&&portals.every(q=>manhattan(p,q)>=3)&&[-1,0,1].every(dy=>[-1,0,1].every(dx=>floor(p.x+dx,p.y+dy))))
   .map(p=>{const point={x:p.x*z+z/2,y:p.y*z+z/2};return {p,point,room:cells.filter(safeFrom(point)).length};})
   .sort((a,b)=>b.room-a.room||manhattan(a.p,start)-manhattan(b.p,start)||a.p.y-b.p.y||a.p.x-b.p.x);
  for(const c of candidates){const next=run(c.p,c.point);if(next.enemies.length>best.plan.enemies.length)best={plan:next,point:c.point};if(best.plan.enemies.length===total)break;}
 }
 if(!best.plan.enemies.length)throw Error('Primeiro mapa de combate sem posicao segura para nenhum inimigo: '+opts.id);
 return Object.freeze({...best.plan,arrival:Object.freeze({x:best.point.x,y:best.point.y,moved:best.point!==startPoint,planned:total})});
}
return Object.freeze({recipes,plan,planSafeArrival});
});
