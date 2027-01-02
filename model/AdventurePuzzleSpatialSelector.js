/* Provider-agnostic seeded Pareto selector. All objectives are minimized. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleSpatialSelector=api;})(globalThis,function(){
'use strict';
const compare=(a,b)=>a<b?-1:a>b?1:0;
const dominates=(a,b)=>a.length===b.length&&a.every((v,i)=>v<=b[i])&&a.some((v,i)=>v<b[i]);
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function front(items){const bands=new Map();for(const item of items){let f=bands.get(item.band);if(!f)bands.set(item.band,f=[]);let eq=null,dom=false;for(const p of f){if(dominates(p.vector,item.vector)){dom=true;break;}if(p.vector.every((v,i)=>v===item.vector[i]))eq=p;}if(dom)continue;if(eq){eq.items.push(item);continue;}f=f.filter(p=>!dominates(item.vector,p.vector));f.push({vector:item.vector,items:[item]});bands.set(item.band,f);}return bands;}
const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
 const copy=x=>JSON.parse(JSON.stringify(x));
 function floorCenter(matrix){
  let x=0,y=0,count=0;
  for(let row=0;row<matrix.length;row++)for(let col=0;col<matrix[row].length;col++)if(matrix[row][col]===0){x+=col+.5;y+=row+.5;count++;}
  return count?{x:x/count,y:y/count}:null;
 }
 function centralCandidates(items){
  const nearest=items.reduce((best,p)=>Math.min(best,p.centerDistance),Infinity);
  // A small central band leaves room for seeded variation and alternate layouts.
  // Rejected candidates leave the pool, so the band can move outwards on failure.
  return items.filter(p=>p.centerDistance<=nearest+2);
 }
// raw.admits, when present, refuses a place before it is ranked (AdventurePuzzleSharing).
// A planner is scoped to one immutable phase snapshot. Enumerate once; rerun selection
// with a different seed/validator without retaining mutable runtime data.
function protectedCells(map,Spatial){if(map.protectedAnchors==null)return [];const m=map.matrix,a=map.protectedAnchors;if(Spatial.clearanceViolations(m,a).length)throw Error('Reserva espacial invalida na matriz-base');const h=m.length,w=m[0].length,seen=new Set(),out=[];for(const p of a)for(let y=Math.max(1,p.y-1);y<=Math.min(h-2,p.y+1);y++)for(let x=Math.max(1,p.x-1);x<=Math.min(w-2,p.x+1);x++){const k=y*w+x;if(!seen.has(k)){seen.add(k);out.push({x,y});}}return out.sort((a,b)=>a.y-b.y||a.x-b.x);}
function rimConflicts(cells,q){if(!cells.length)return [];const r=q.rect,doors=q.doors??[q.door];if(!r||![r.x,r.y,r.w,r.h].every(Number.isInteger)||r.w<1||r.h<1||!Array.isArray(doors)||!doors.length||doors.some(d=>!d||!Number.isInteger(d.x)||!Number.isInteger(d.y)))throw Error('Contrato de perimetro invalido');const L=r.x-1,R=r.x+r.w,T=r.y-1,B=r.y+r.h;return cells.filter(p=>p.x>=L&&p.x<=R&&p.y>=T&&p.y<=B&&(p.x===L||p.x===R||p.y===T||p.y===B)&&!doors.some(d=>d.x===p.x&&d.y===p.y)).map(p=>({...p,value:6}));}
function create({maps,provider,policy}){if(!Array.isArray(maps)||!provider||typeof provider.analyze!=='function'||typeof provider.prepare!=='function'||!policy||typeof policy.band!=='function'||typeof policy.objectives!=='function'||!Array.isArray(policy.tiers)||!policy.tiers.length||policy.tiers.some(t=>typeof t!=='function')||!Number.isInteger(policy.maxChecks)||policy.maxChecks<1)throw Error('Contrato espacial invalido');
 const ids=new Set(),records=new Map(),items=[],stats=[],reserves=new Map();let objectiveCount=null;
 for(const raw of maps.slice().sort((a,b)=>compare(String(a.id),String(b.id)))){const id=String(raw.id);if(ids.has(id))throw Error('Mapa duplicado: '+id);ids.add(id);if(policy.eligible&&!policy.eligible(raw))continue;
  const map=deepFreeze(copy(raw));records.set(id,map);if(policy.arrivalRim===true&&map.protectedAnchors!=null){const Spatial=typeof module==='object'&&module.exports?require('./AdventureSpatialContract'):globalThis.BMAdventureSpatialContract;reserves.set(id,protectedCells(map,Spatial));}let accepted=0;
  const center=policy.preferCenter?floorCenter(map.matrix):null;
  const diagnostics=provider.analyze(map.matrix,map.anchors,{...policy,seed:map.seed,id:map.descriptorId??id,onCandidate:q=>{if(raw.admits&&!raw.admits(q))return;const tier=policy.tiers.findIndex(t=>t(q));if(tier<0)return;const vector=policy.objectives(q);if(!Array.isArray(vector)||!vector.length||vector.some(v=>!Number.isFinite(v))||objectiveCount!==null&&objectiveCount!==vector.length)throw Error('Vetor de objetivos invalido');objectiveCount=vector.length;const band=String(policy.band(q));const candidate=deepFreeze(copy(q)),r=q.rect;const centerDistance=center?Math.abs(r.x+r.w/2-center.x)+Math.abs(r.y+r.h/2-center.y):0;items.push({id,candidate,tier,band,centerDistance,vector:Object.freeze(vector.slice()),key:id+':'+JSON.stringify(candidate)});accepted++;}});stats.push({id,accepted,diagnostics});}
 const tiers=policy.tiers.length,cap=policy.maxChecks;
 function select({seed='0',validate=()=>({ok:true}),maxChecks=cap}={}){if(!Number.isInteger(maxChecks)||maxChecks<1||maxChecks>cap||typeof validate!=='function')throw Error('Limite de validacao invalido');const rejected=new Set(),attempts=[];let checked=0,recovery=false,state=hash(seed);const random=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};const choose=(a,label,key)=>{const ordered=a.slice().sort((x,y)=>compare(key(x),key(y)));return ordered[Math.floor(random()*ordered.length)];};
  while(checked<maxChecks){
   // Keep the old seeded selection sequence through its original horizon.
   // Only unused expensive checks may be spent on additional safe candidates.
   if(!recovery&&attempts.length>=maxChecks){recovery=true;for(const item of items)if(!rejected.has(item.key)&&rimConflicts(reserves.get(item.id)??[],item.candidate).length)rejected.add(item.key);}
   let tier=-1,pool=[];for(let i=0;i<tiers;i++){pool=items.filter(p=>p.tier<=i&&!rejected.has(p.key));if(pool.length){tier=i;break;}}if(tier<0)return {ok:false,reason:items.length?'content-incompatible':'no-geometric-candidate',attempts};
    if(policy.preferCenter){
     const bands=[...new Set(pool.map(p=>p.band))];
     pool=bands.flatMap(band=>centralCandidates(pool.filter(p=>p.band===band)));
    }
    const groups=front(pool),b=choose([...groups.keys()],`band:${attempts.length}`,x=>x),f=choose(groups.get(b),`vector:${attempts.length}`,x=>JSON.stringify(x.vector)),p=choose(f.items,`candidate:${attempts.length}`,x=>x.key),map=records.get(p.id);
   const blocked=rimConflicts(reserves.get(p.id)??[],p.candidate);
   if(blocked.length){attempts.push({mapId:p.id,tier,band:p.band,rect:p.candidate.rect??null,ok:false,reason:'arrival-clearance',prefiltered:true,blocked,doors:(p.candidate.doors??[p.candidate.door]).map(({x,y})=>({x,y}))});rejected.add(p.key);continue;}
   checked++;const prepared=provider.prepare(map.matrix,p.candidate,{...policy,anchors:map.anchors});
   const validation=validate({map,candidate:p.candidate,prepared});if(!validation||typeof validation.ok!=='boolean')throw Error('Validador espacial deve retornar ok booleano');attempts.push({mapId:p.id,tier,band:p.band,rect:p.candidate.rect??null,ok:validation.ok,reason:validation.reason??null,...(recovery?{recovery:true}:{}),...(validation.components?{enemyComponents:validation.components}: {})});
   if(validation.ok)return {ok:true,mapId:p.id,tier,band:p.band,candidate:p.candidate,prepared,validation,attempts,frontVectors:[...groups.values()].reduce((s,g)=>s+g.length,0)};rejected.add(p.key);
  }return {ok:false,reason:'validation-budget-exhausted',attempts};
 }
 return Object.freeze({select,diagnostics:deepFreeze(stats),candidateCount:items.length,tierCounts:Object.freeze(Array.from({length:tiers},(_,i)=>items.filter(p=>p.tier<=i).length))});
}
return Object.freeze({create,front,dominates});});
