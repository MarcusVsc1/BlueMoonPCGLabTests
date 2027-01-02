/* Who waits in each map of a finished phase, and where: read from the package alone, with nothing of what placed them.
 * Who: the encounter is asked again for the phase, the difficulty and the map, and species, attributes, budget and variants have to be that one.
 * Where: the cell, the body, the neighbours, the ways in, whatever was put on the map, and whether Lyra can get there on foot, with the sword alone.
 * The planner mends a wrong place where the record is made (`settle`) and refuses what it cannot mend; the Protocol only asks (`read`). No RNG, no scene.
 * A map that changes (lava, lever) is a list of states of its ground; another way of joining places is another state, or another way in. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(n=>common?require('./'+n):root['BM'+n]);if(common)module.exports=api;else root.BMAdventureEnemyCertificate=api;})(globalThis,function(get){'use strict';
const NEAR=[[1,0],[-1,0],[0,1],[0,-1]],RING=[-1,0,1].flatMap(y=>[-1,0,1].map(x=>[x,y])),Z=32;
// Px on the floor: 12 for every species but the slime, whose largest body has 15. Feet on the centre of the cell.
const BODY=Object.freeze({slime:15}),body=kind=>BODY[kind]??12,wide=e=>['escudeiro','necromante'].includes(e.kind);
const far=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),grow=(r,n)=>({x:r.x-n,y:r.y-n,w:r.w+2*n,h:r.h+2*n}),has=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const planned=o=>o?.status==='planned',entries=pkg=>pkg.puzzles?.registry?[...pkg.puzzles.registry.entries,...get('AdventurePhaseTopology').corners(pkg)]:Object.entries(pkg.puzzles??{}).filter(([k,p])=>k!=='natural'&&['planned','committed'].includes(p?.status)).map(([k,p])=>({family:p.kind==='maze-passage'?p.kind:k,level:p.level??1,mapId:p.mapId,plan:p}));
const doors=pkg=>planned(pkg.keyDoor)?pkg.keyDoor.doors??[pkg.keyDoor.door]:[];

/* ---- where ---- */
/* A puzzle and the enemies: most keep them out, walls included. Mirrors and spikes tell which cells they refuse; barriers from N2 on hold some of the map. */
const inner=level=>level===1?0:level===2?1:2;
function room(e){const r=e.plan.rect,ring=grow(r,1),keys=l=>new Set(l.map(p=>p.x+','+p.y)),told=e.plan.placementContract??e.plan.interest?.contract;
 if(['spikes','mirrors'].includes(e.family)&&told){const no=keys(told.enemyExcludedCells);return p=>no.has(p.x+','+p.y);}
 if(/^barriers/.test(e.family)&&inner(e.level)){const l=e.plan.layout,no=keys([...l.walls,...l.barriers,...l.switches,...l.terminals].map(([x,y])=>({x:r.x+x,y:r.y+y})));return p=>has(ring,p)&&(!has(r,p)||no.has(p.x+','+p.y));}
 return p=>has(ring,p);}
/* What one map holds and the states of its ground. */
function ground(pkg,m){const id=m.mapId,g=m.permanentMatrix,w=g[0].length,cell=p=>p.y*w+p.x,env=planned(pkg.environment)?pkg.environment.plan:null,wet=(env?.terrains??[]).filter(t=>t.mapId===id),lever=planned(pkg.lever)&&pkg.lever.local?.mapId===id?pkg.lever.local.plan:null;
 const lava=wet.flatMap(t=>t.cells),holes=(lever?.groups??[]).map(q=>q.cells),things=[...wet.flatMap(t=>t.target?.cell??[]),...[env?.boots,...(env?.mechanisms??[]),...(pkg.environment?.testOffers??[])].filter(o=>o?.mapId===id).map(o=>o.cell??o),...doors(pkg).flatMap(d=>[...(d.keyMap===id?[d.keyCell]:[]),...(d.mountMap===id?[d.doorCell]:[])]),...(lever?[lever.lever]:[]),...(m.placement?.rewards??[])].filter(p=>Number.isInteger(p?.x));
 // Lyra comes by the portals; in the first map, by the point that was settled with its enemies.
 const at=m.placement?.arrival,start=at?{x:Math.floor(at.x/Z),y:Math.floor(at.y/Z)}:m.mapId===pkg.graph.entry?{x:Math.floor(m.descriptor.start.x/Z),y:Math.floor(m.descriptor.start.y/Z)}:null,ways=[...m.descriptor.portals,...(start?[start]:[])];
 const reach=(from,shut)=>{const closed=new Set(shut.map(cell)),seen=new Uint8Array(w*g.length),q=[];for(const p of from)if(g[p.y]?.[p.x]===0&&!closed.has(cell(p))&&!seen[cell(p)]){seen[cell(p)]=1;q.push({x:p.x,y:p.y});}for(const p of q)for(const [a,b] of NEAR){const n={x:p.x+a,y:p.y+b},i=cell(n);if(g[n.y]?.[n.x]===0&&!closed.has(i)&&!seen[i]){seen[i]=1;q.push(n);}}return p=>seen[cell(p)]===1;};
 const states=dry=>(holes.length?holes:[[]]).map(l=>reach(ways,dry?l:[...l,...lava])),now=states(false),after=lava.length?states(true):now;
 // A crossing of the caverns and its two ends.
 const bridge=m.descriptor.cavern?.map.terrain,over=bridge&&get('AdventureNaturalTerrain').CROSSING,a=pkg.arena?.mapId===id?pkg.arena:null,ring=a&&!a.cells?grow(a.rect,1):null;
 return {g,ways,at,things:new Set(things.map(cell)),open:new Set([...lava,...holes.flat()].map(cell)),arena:a?(a.cells?(s=>p=>s.has(cell(p)))(new Set([...a.cells,...a.gates].map(cell))):p=>has(ring,p)):()=>false,bridge:bridge?p=>[[0,0],...NEAR].some(([x,y])=>bridge[p.y+y]?.[p.x+x]===over):()=>false,cell,
  rooms:entries(pkg).filter(e=>e.mapId===id).map(e=>({e,refuses:room(e)})),now:p=>now.some(r=>r(p)),after:p=>after.some(r=>r(p)),unlocked:unlock(pkg,m,env,p=>now.some(r=>r(p)))};}
/* Lava that parts an enemy from Lyra is fair only if what opens it can be had while this map is still unfinished. */
function unlock(pkg,m,env,now){if(!env)return ()=>false;let known=null;
 return ()=>known??=[env.boots,...(env.mechanisms??[])].some(o=>{if(!o)return false;if(o.mapId===m.mapId)return now(o.cell??o);const seen=new Set([pkg.graph.entry]),locked=new Map(doors(pkg).map(d=>[d.edge,d.keyMap]));seen.delete(m.mapId);
  for(let n=-1;n!==seen.size;){n=seen.size;for(const {a,b} of pkg.graph.edges){const key=locked.get(a<b?a+':'+b:b+':'+a);if(key!==undefined&&!seen.has(key))continue;for(const [x,y] of [[a,b],[b,a]])if(seen.has(x)&&y!==m.mapId)seen.add(y);}}return seen.has(o.mapId);});}
/* The first thing wrong with one enemy where it stands, or null. */
function wrong(s,p,others){const {g}=s,inside=s.rooms.some(r=>has(r.e.plan.rect,p));
 if(!Number.isInteger(p.x)||!Number.isInteger(p.y)||g[p.y]?.[p.x]===undefined)return 'outside-map';if(g[p.y][p.x]!==0)return 'wall';
 if(body(p.kind)>Z||wide(p)&&RING.some(([x,y])=>g[p.y+y]?.[p.x+x]!==0))return 'body';
 if(s.open.has(s.cell(p))||s.bridge(p))return 'terrain';if(s.things.has(s.cell(p)))return 'interactive';
 for(const q of others){const d=far(p,q);if(d<1||d<3&&!inside&&!s.rooms.some(r=>has(r.e.plan.rect,q)))return 'enemy';}
 if(s.ways.some(a=>far(a,p)<(inside?1:3)))return 'arrival';if(s.at&&get('AdventureEnemyCatalog').provokes(Math.hypot((p.x+.5)*Z-s.at.x,(p.y+.5)*Z-s.at.y),Z))return 'arrival';
 if(s.rooms.some(r=>r.refuses(p)))return 'puzzle';if(s.arena(p))return 'arena';
 return s.now(p)||s.after(p)&&s.unlocked()?null:'unreachable';}
function places(pkg,m){const list=(m.encounter??m.placement)?.enemies;if(!list)return [];const s=ground(pkg,m),out=list.flatMap(p=>{const id=wrong(s,p,list.filter(q=>q!==p));return id?[{mapId:m.mapId,slot:p.slot??null,kind:p.kind,id}]:[];});
 // The enemies of the board are part of it: as many as its level asks for.
 for(const {e} of s.rooms)if(/^barriers/.test(e.family)){const n=list.filter(p=>has(e.plan.rect,p)).length;if(n!==inner(e.level)&&!m.variantBudget)out.push({mapId:m.mapId,slot:null,kind:null,id:'puzzle-enemies'});}
 return out;}
/* The record with each misplaced enemy on the nearest cell where nothing is wrong: same slot, same variant, same budget. Null: there is no such cell. */
function settle(pkg,m){const bad=places(pkg,m);if(!bad.length)return m;const s=ground(pkg,m),moves=new Map();let list=(m.encounter??m.placement).enemies;
 for(const {slot} of bad){const p=list.find(e=>e.slot===slot);if(slot===null||!p)return null;const others=list.filter(e=>e!==p);let best=null;
  s.g.forEach((row,y)=>row.forEach((v,x)=>{const n=far(p,{x,y});if(v===0&&(!best||n<best.n)&&!wrong(s,{...p,x,y},others))best={n,x,y};}));
  if(!best)return null;moves.set(slot,best);list=list.map(e=>e===p?{...e,x:best.x,y:best.y}:e);}
 const put=o=>o&&Object.freeze({...o,enemies:Object.freeze(o.enemies.map(e=>moves.has(e.slot)?Object.freeze({...e,x:moves.get(e.slot).x,y:moves.get(e.slot).y}):e))});
 return Object.freeze({...m,placement:put(m.placement),variantBudget:put(m.variantBudget),encounter:put(m.encounter)});}

/* ---- who ---- */
function roster(pkg,m,cfg){const out=[],say=(id,slot=null,kind=null)=>out.push({mapId:m.mapId,slot,kind,id}),p=m.placement;if(!p)return m.encounter?[{mapId:m.mapId,slot:null,kind:null,id:'encounter'}]:out;
 const node=pkg.graph.nodes.find(n=>n.id===m.mapId),entry=node.size==='entry'&&get('AdventurePhasePlanner').useProceduralEntry(cfg),want=get('AdventureEnemyBudget').encounter({seed:pkg.seed,id:m.descriptor.id,role:node.role,size:entry?'compact':node.size,difficulty:cfg.difficulty,phase:pkg.phaseId,mode:cfg.budgetMode});
 if(want){const b=p.budget,slots=new Map(want.roster.map(e=>[e.slot,e])),spent=p.enemies.reduce((n,e)=>n+e.cost,0);
  if(!b||b.target!==want.budget||b.planned!==want.planned||b.cap!==want.cap||b.difficulty!==want.difficulty||b.unallocated!==want.unallocated||!same(b.roster,want.roster)||!same(b.tactics??null,want.tactics??null)||b.spent!==spent||b.unplaced!==want.planned-spent||b.remaining!==want.budget-spent)say('budget');
  for(const e of p.enemies){const {x,y,...own}=e,is=slots.get(e.slot);if(!is||Object.keys(own).length!==Object.keys(is).length||Object.keys(is).some(k=>own[k]!==is[k]))say('roster',e.slot,e.kind);slots.delete(e.slot);}
  // Only an enemy that found no cell may be missing, and the placement says which.
  if([...slots.keys()].some(n=>!p.refusals?.some(r=>r.slot===n)))say('missing');}
 else if(p.budget)say('budget');
 if(!m.encounter)return cfg.empty?out:[...out,{mapId:m.mapId,slot:null,kind:null,id:'encounter'}];
 const e=m.encounter,v=m.variantBudget,d=pkg.variantDeployment?.deployments.filter(q=>q.mapId===m.mapId)??[],free=cfg.skeletonMode!=null&&cfg.skeletonMode!=='natural',costs=get('AdventureVariantBudget').config.costs,left=new Map(p.enemies.map(q=>[q.slot??q.kind,q]));
 if(!same(e.budget??null,(v??p).budget??null)||!same(e.rewards,p.rewards)||v&&!same(e.enemies,v.enemies)||!v&&e.enemies.length!==p.enemies.length||v&&cfg.variantBudgetMode!=='balanced')say('encounter');
 for(const q of e.enemies){const {variantId,variantClassification,variantEncounterId,baseCost,...own}=q,is=left.get(q.slot??q.kind);left.delete(q.slot??q.kind);
  if(!is||!same({...own,cost:baseCost??own.cost},is)||baseCost!==undefined&&(!v||own.cost!==costs[variantId]))say('roster',q.slot,q.kind);
  if(variantId===undefined?d.some(o=>o.slot===q.slot):!variantId.startsWith(q.kind+'-')||!Object.hasOwn(costs,variantId)||(free?!['elite','common'].includes(variantClassification):!d.some(o=>o.slot===q.slot&&o.kind===q.kind&&o.variantId===variantId&&o.classification===variantClassification&&o.encounterId===variantEncounterId)))say('variant',q.slot,q.kind);}
 if(d.length>1||d.some(o=>!e.enemies.some(q=>q.slot===o.slot)))say('variant');
 return out;}
/* A map as the scene gets it: the decoration with a body closes its cells, and who stood there steps aside. */
function seen(pkg,m){if(!pkg.volumes)return m;const V=get('AdventureVolumePlan'),v=V.at(pkg,m.mapId);return {...V.relocated(m,v),permanentMatrix:V.overlay(m.permanentMatrix.map(r=>r.slice()),v)};}
/* Everything wrong in a phase. */
function read(pkg,cfg){const C=get('AdventureCampaign'),out=pkg.maps.flatMap(m=>[...roster(pkg,m,cfg),...places(pkg,seen(pkg,m))]),elites=(pkg.variantDeployment?.deployments??[]).filter(d=>d.classification==='elite');
 if(elites.length>C.growthOf(pkg.phaseId).eliteMaps||elites.some(d=>pkg.graph.nodes.find(n=>n.id===d.mapId)?.role!=='optional'))out.push({mapId:null,slot:null,kind:null,id:'variant'});
 return out;}
const tell=l=>l.map(({mapId,kind,id})=>`${id} ${kind??''}@${mapId}`).join(', ').slice(0,300);
return Object.freeze({read,places,settle,tell});});
