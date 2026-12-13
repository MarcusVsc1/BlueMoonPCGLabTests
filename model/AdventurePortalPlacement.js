/* Seeded placement of portal requests, independent of topology, theme and combat RNG. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePortalPlacement=api;})(globalThis,function(){
'use strict';
const sides=Object.freeze(['north','east','south','west']);
const separation=6,arrivalClearance=3;
const manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const clear=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))>=arrivalClearance;
function random(seed){let n=2166136261;for(const c of String(seed)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function candidates(w,h,side){const horizontal=side==='north'||side==='south',span=horizontal?w:h,out=[];for(let offset=3;offset<=span-4;offset++)for(let depth=1;depth<=2;depth++){const p=side==='north'?{x:offset,y:depth}:side==='south'?{x:offset,y:h-1-depth}:side==='west'?{x:depth,y:offset}:{x:w-1-depth,y:offset};out.push(p);}return out;}
function sideOf(p,w,h){const d=[p.y,w-1-p.x,h-1-p.y,p.x],min=Math.min(...d);return sides[d.indexOf(min)];}
// The existing two-region providers need at least one legal seam. Do not place
// entrances so that every possible seam is ruled out by their 3x3 clearance.
function partitionPossible(points,w,h){for(const axis of ['x','y']){const span=axis==='x'?w:h;for(let k=7;k<=span-8;k++)if(points.every(p=>Math.abs(p[axis]-k)>1))return true;}return false;}
function place({seed,mapId,columns:w,lines:h,requests,avoid=[],requiredSides=null,attempt=0,preferAway=false}){
 if(seed==null||mapId==null||!Number.isInteger(w)||!Number.isInteger(h)||w<14||h<12||!Array.isArray(requests)||requests.length<1||requests.length>4||new Set(requests.map(p=>p.target)).size!==requests.length||!Array.isArray(avoid)||avoid.some(p=>!Number.isInteger(p.x)||!Number.isInteger(p.y)))throw Error('Contrato de distribuicao de portais invalido');
 // A spatial plan constrains the side, never the tile. The historical policy
 // remains byte-for-byte deterministic when no side contract is supplied.
 if(requiredSides!==null)return directional({seed,mapId,w,h,requests,avoid,requiredSides,attempt,preferAway});
 const r=random(`${seed}:adventure:portal-placement:${mapId}:${w}x${h}`),order=shuffle(sides,r),pools=new Map(order.map(side=>[side,shuffle(candidates(w,h,side).filter(p=>avoid.every(q=>clear(p,q)&&manhattan(p,q)>=4)),r)]));
 const chosen=[],used=new Set();let visited=0;
 function search(){if(chosen.length===requests.length)return partitionPossible(chosen,w,h);for(const side of order){if(used.has(side))continue;used.add(side);for(const p of pools.get(side)){if(++visited>20000)return false;if(chosen.some(q=>!clear(p,q)||manhattan(p,q)<separation))continue;chosen.push(p);if(search())return true;chosen.pop();}used.delete(side);}return false;}
 if(!search())throw Error('Sem distribuicao de portais compativel');
 // Requests are assigned after spatial selection. Permuting the input list does
 // not alter target-to-position mapping, and the phase exit has no special side.
 const ordered=requests.slice().sort((a,b)=>a.target-b.target),locations=shuffle(chosen,r),assigned=new Map(ordered.map((q,i)=>[q.target,Object.freeze({...q,x:locations[i].x,y:locations[i].y})]));
 return Object.freeze(requests.map(q=>assigned.get(q.target)));
}
// Solve side-constrained requests together, rather than selecting each portal greedily.
// Canonical target order and independent RNG keep replay stable when callers reorder requests.
function directional({seed,mapId,w,h,requests,avoid,requiredSides,attempt,preferAway}){
 if(!Number.isSafeInteger(attempt)||attempt<0||attempt>15)throw Error('Tentativa direcional invalida');
 const assignedSides=requests.map(q=>requiredSides[q.target]);
 if(assignedSides.some(side=>!sides.includes(side))||new Set(assignedSides).size!==requests.length||Object.keys(requiredSides).length!==requests.length)throw Error('Contrato direcional incompleto ou lados repetidos');
 const r=random(`${seed}:adventure:directional-portals:v1:${mapId}:${w}x${h}${attempt?`:retry:${attempt}`:''}`);
 const ordered=requests.slice().sort((a,b)=>a.target-b.target).map(q=>({q,side:requiredSides[q.target],pool:shuffle(candidates(w,h,requiredSides[q.target]).filter(p=>avoid.every(a=>clear(p,a)&&manhattan(p,a)>=4)),r)}));
 ordered.sort((a,b)=>a.pool.length-b.pool.length||a.q.target-b.q.target);
 // Aesthetic preference only: preserve the seeded order inside distance bands.
 const distanceBand=p=>avoid.length?Math.min(8,...avoid.map(q=>manhattan(p,q))):8;
 const originalPools=ordered.map(o=>o.pool);
 if(preferAway&&avoid.length)for(const o of ordered)o.pool=o.pool.slice().sort((a,b)=>distanceBand(b)-distanceBand(a));
 const picked=[],assigned=new Map();let visited=0;
 function search(i){if(i===ordered.length)return partitionPossible(picked,w,h);const {q,pool}=ordered[i];for(const p of pool){if(++visited>20000)return false;if(picked.some(a=>!clear(p,a)||manhattan(p,a)<separation))continue;picked.push(p);assigned.set(q.target,Object.freeze({...q,x:p.x,y:p.y}));if(search(i+1))return true;picked.pop();assigned.delete(q.target);}return false;}
 let found=search(0);if(!found&&preferAway){ordered.forEach((o,i)=>{o.pool=originalPools[i];});picked.length=0;assigned.clear();visited=0;found=search(0);}if(!found)throw Error('Sem distribuicao direcional compativel: seed='+seed+' mapa='+mapId+' lados='+assignedSides.join(',')+' tentativas='+visited);
 return Object.freeze(requests.map(q=>assigned.get(q.target)));
}
return Object.freeze({place,candidates,sideOf,partitionPossible,sides,separation,arrivalClearance});});
