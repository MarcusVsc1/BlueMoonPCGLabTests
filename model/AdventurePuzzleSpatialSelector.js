/* Provider-agnostic seeded Pareto selector. All objectives are minimized. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleSpatialSelector=api;})(globalThis,function(){
'use strict';
const compare=(a,b)=>a<b?-1:a>b?1:0;
const dominates=(a,b)=>a.length===b.length&&a.every((v,i)=>v<=b[i])&&a.some((v,i)=>v<b[i]);
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function front(items){const bands=new Map();for(const item of items){let f=bands.get(item.band);if(!f)bands.set(item.band,f=[]);let eq=null,dom=false;for(const p of f){if(dominates(p.vector,item.vector)){dom=true;break;}if(p.vector.every((v,i)=>v===item.vector[i]))eq=p;}if(dom)continue;if(eq){eq.items.push(item);continue;}f=f.filter(p=>!dominates(item.vector,p.vector));f.push({vector:item.vector,items:[item]});bands.set(item.band,f);}return bands;}
const deepFreeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;};
const copy=x=>JSON.parse(JSON.stringify(x));
// A planner is scoped to one immutable phase snapshot. Enumerate once; rerun selection
// with a different seed/validator without retaining mutable runtime data.
function create({maps,provider,policy}){if(!Array.isArray(maps)||!provider||typeof provider.analyze!=='function'||typeof provider.prepare!=='function'||!policy||typeof policy.band!=='function'||typeof policy.objectives!=='function'||!Array.isArray(policy.tiers)||!policy.tiers.length||policy.tiers.some(t=>typeof t!=='function')||!Number.isInteger(policy.maxChecks)||policy.maxChecks<1)throw Error('Contrato espacial invalido');
 const ids=new Set(),records=new Map(),items=[],stats=[];let objectiveCount=null;
 for(const raw of maps.slice().sort((a,b)=>compare(String(a.id),String(b.id)))){const id=String(raw.id);if(ids.has(id))throw Error('Mapa duplicado: '+id);ids.add(id);if(policy.eligible&&!policy.eligible(raw))continue;
 const map=deepFreeze(copy(raw));records.set(id,map);let accepted=0;
 const diagnostics=provider.analyze(map.matrix,map.anchors,{...policy,seed:map.seed,id:map.descriptorId??id,onCandidate:q=>{const tier=policy.tiers.findIndex(t=>t(q));if(tier<0)return;const vector=policy.objectives(q);if(!Array.isArray(vector)||!vector.length||vector.some(v=>!Number.isFinite(v))||objectiveCount!==null&&objectiveCount!==vector.length)throw Error('Vetor de objetivos invalido');objectiveCount=vector.length;const band=String(policy.band(q));const candidate=deepFreeze(copy(q));items.push({id,candidate,tier,band,vector:Object.freeze(vector.slice()),key:id+':'+JSON.stringify(candidate)});accepted++;}});stats.push({id,accepted,diagnostics});}
 const tiers=policy.tiers.length,cap=policy.maxChecks;
 function select({seed='0',validate=()=>({ok:true}),maxChecks=cap}={}){if(!Number.isInteger(maxChecks)||maxChecks<1||maxChecks>cap||typeof validate!=='function')throw Error('Limite de validacao invalido');const rejected=new Set(),attempts=[];let state=hash(seed);const random=()=>{state=(state+0x6D2B79F5)|0;let t=Math.imul(state^state>>>15,1|state);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};const choose=(a,label,key)=>{const ordered=a.slice().sort((x,y)=>compare(key(x),key(y)));return ordered[Math.floor(random()*ordered.length)];};
  while(attempts.length<maxChecks){let tier=-1,pool=[];for(let i=0;i<tiers;i++){pool=items.filter(p=>p.tier<=i&&!rejected.has(p.key));if(pool.length){tier=i;break;}}if(tier<0)return {ok:false,reason:items.length?'content-incompatible':'no-geometric-candidate',attempts};
   const groups=front(pool),b=choose([...groups.keys()],`band:${attempts.length}`,x=>x),f=choose(groups.get(b),`vector:${attempts.length}`,x=>JSON.stringify(x.vector)),p=choose(f.items,`candidate:${attempts.length}`,x=>x.key),map=records.get(p.id),prepared=provider.prepare(map.matrix,p.candidate,{...policy,anchors:map.anchors});
   const validation=validate({map,candidate:p.candidate,prepared});if(!validation||typeof validation.ok!=='boolean')throw Error('Validador espacial deve retornar ok booleano');attempts.push({mapId:p.id,tier,band:p.band,rect:p.candidate.rect??null,ok:validation.ok,reason:validation.reason??null,...(validation.components?{enemyComponents:validation.components}: {})});
   if(validation.ok)return {ok:true,mapId:p.id,tier,band:p.band,candidate:p.candidate,prepared,validation,attempts,frontVectors:[...groups.values()].reduce((s,g)=>s+g.length,0)};rejected.add(p.key);
  }return {ok:false,reason:'validation-budget-exhausted',attempts};
 }
 return Object.freeze({select,diagnostics:deepFreeze(stats),candidateCount:items.length,tierCounts:Object.freeze(Array.from({length:tiers},(_,i)=>items.filter(p=>p.tier<=i).length))});
}
return Object.freeze({create,front,dominates});});
