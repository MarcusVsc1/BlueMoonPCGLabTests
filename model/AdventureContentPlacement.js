/* Seeded placement recipes: no engine, geometry mutation or combat RNG. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureInfluence'):root.BMAdventureInfluence,typeof module==='object'&&module.exports?require('./AdventureEnemyCatalog'):root.BMAdventureEnemyCatalog,typeof module==='object'&&module.exports?require('./AdventureEncounterPlacement'):root.BMAdventureEncounterPlacement);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureContentPlacement=api;})(globalThis,function(I,C,S){
'use strict';
const recipes=Object.freeze({necromante:Object.freeze({isolation:1.3,clearance:1.5,degree:.45,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),escudeiro:Object.freeze({isolation:.55,clearance:1.6,degree:.45,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),recovery:Object.freeze({isolation:4,clearance:.35,degree:-.18,entry:-2,portal:-2}),morcego:Object.freeze({isolation:.7,clearance:.65,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),caveira:Object.freeze({isolation:.85,clearance:.8,degree:.25,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),diabinho:Object.freeze({isolation:.9,clearance:.5,degree:.22,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),ogro:Object.freeze({isolation:.7,clearance:1.15,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5})});
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0)/4294967296;}
const key=p=>`${p.x},${p.y}`, manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const immutable=a=>Object.freeze(a.map(Object.freeze));
function place(m,{seed='0',id='',role='main',fields,sources={entries:[],portals:[],exits:[]},start=null,encounter=null,spatial=false,excludedCells=[],puzzlePlacement=null,placementAttempt=0}={}){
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
  const eligible=staticPools.get(kind).filter(p=>!occupied.some(a=>manhattan(a,p)<3)&&(spacing[p.y][p.x]===null||spacing[p.y][p.x]>=4));
  const preferred=eligible.filter(p=>structural.clearance[p.y][p.x]>=2),pool=preferred.length?preferred:eligible;
  if(!pool.length){refusals.push({kind,reason:'no-safe-cell'});return null;}
  const links=spatial&&kind!=='recovery'?S.partners(m,kind,enemies,encounter):[];
  const candidates=links.length?pool.map(p=>({...p,link:S.preference(links,p)})):pool;
  const near=links.length?candidates.filter(p=>p.link.nearby>0):[];
  const ranked=(near.length?near:candidates).map(p=>({...p,score:score[p.y][p.x],rank:score[p.y][p.x]+(puzzleRules?.bonus(kind,p)??0)+(p.link?.bonus??0)*1.3+.6*hash(`${seed}:${id}:placement:${kind}:${encounter&&kind!=="recovery"?slot+":" : ""}${key(p)}${placementAttempt?`:retry:${placementAttempt}`:''}`)})).reduce((best,p)=>!best||(best.rank-p.rank||p.y-best.y||p.x-best.x)<0?p:best,null);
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
return Object.freeze({recipes,plan});
});
