/* Corner maze planning: native Prim, independent RNG, strict final geometry certificate. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMazePhasePlan=api;})(globalThis,function(root){'use strict';
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const dimensions=freeze(Array.from({length:6},(_,i)=>i+5).flatMap(w=>Array.from({length:6},(_,i)=>({w,h:i+5}))).filter(({w,h})=>w*h>=36));
const policy=freeze({id:'maze-corner',dimensions,margin:0,editCap:5,limits:[2,5],maxChecks:32,arrivalRim:true,eligible:m=>!['entry','exit','boss','hub','rest'].includes(m.role),band:q=>{const a=q.rect.w*q.rect.h;return a<50?'36-49':a<71?'50-70':'71-100';},objectives:q=>[q.editPercent,q.combatLoss,q.detour,q.pathExposure,1-q.naturalFloor],tiers:[q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.3,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.3]});
function rng(seed){let n=2166136261;for(const c of String(seed)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return ()=>{n=(n+0x6d2b79f5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const key=p=>`${p.x},${p.y}`,dirs=[[1,0],[-1,0],[0,1],[0,-1]];
// 15H.4C: a decision is a wrong turn off the route with 3+ steps; the 1.5-cell radius already shows shorter dead ends.
// Corridor length alone never makes an N2. Only N1 and N2 have rules; N3/N4 stay as before.
const levels=freeze({1:d=>d.decisions<=1&&d.deepest<=5,2:d=>d.decisions>=2&&d.deepest>=4&&d.length>=12});
const meets=(difficulty,level)=>!levels[level]||levels[level](difficulty);
// World coordinates over a certified perfect maze (a tree), so every walk off the route ends.
function measure(r,matrix,route){const open=p=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h&&matrix[p.y][p.x]===0,on=new Set(route.map(key));let decisions=0,deepest=0;
 for(const p of route)for(const [dx,dy] of dirs){const first={x:p.x+dx,y:p.y+dy};if(!open(first)||on.has(key(first)))continue;let depth=1;const stack=[[first,p,1]];while(stack.length){const [c,from,d]=stack.pop();depth=Math.max(depth,d);for(const [ex,ey] of dirs){const v={x:c.x+ex,y:c.y+ey};if(open(v)&&key(v)!==key(from)&&!on.has(key(v)))stack.push([v,c,d+1]);}}if(depth>=3)decisions++;deepest=Math.max(deepest,depth);}
 return {length:route.length-1,decisions,deepest};}
// N2 asks for a room of 64+ cells first; a phase that cannot certify one still serves an N2 route in the usual sizes.
const wide=freeze(Array.from({length:8},(_,i)=>i+5).flatMap(w=>Array.from({length:8},(_,i)=>({w,h:i+5}))).filter(({w,h})=>w*h>=64));
const passes=(base,level)=>level===2?[{...base,dimensions:wide},base]:[base];
// The legacy native coordinates are row/column (x=row, y=column).
function certify(prepared,candidate,native){const r=candidate.rect,door=candidate.door,fail=reason=>({ok:false,reason});
 if(!native||!Array.isArray(native.matrix)||native.matrix.length!==r.h||native.matrix.some(row=>!Array.isArray(row)||row.length!==r.w||row.some(v=>v!=='passagem'&&v!=='bloqueado'))||!Number.isFinite(native.score))return fail('invalid-native-matrix');
 const local=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<r.h&&p.y>=0&&p.y<r.w,world=p=>({x:r.x+p.y,y:r.y+p.x}),entry=door.inside,goal=local(native.goal)?world(native.goal):null;
 if(!goal||key(goal)===key(entry))return fail('invalid-goal');
 const open=p=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h&&native.matrix[p.y-r.y][p.x-r.x]==='passagem';
 if(!open(entry)||!open(goal))return fail('blocked-terminal');
 const q=[entry],dist=new Map([[key(entry),0]]),prev=new Map();let edges=0;for(let i=0;i<q.length;i++){const p=q[i];for(const [dx,dy] of dirs){const v={x:p.x+dx,y:p.y+dy};if(!open(v))continue;edges++;if(!dist.has(key(v))){dist.set(key(v),dist.get(key(p))+1);prev.set(key(v),p);q.push(v);}}}
 const floor=native.matrix.flat().filter(v=>v==='passagem').length,maximum=Math.max(...dist.values());if(q.length!==floor||edges/2!==floor-1||floor>=r.w*r.h)return fail('not-perfect-maze');
 if(dist.get(key(goal))!==maximum||maximum!==native.metrics?.distance)return fail('goal-not-farthest');
 const route=[];for(let p=goal;p;p=prev.get(key(p)))route.push(p);route.reverse();
 if(!Array.isArray(native.path)||native.path.length!==route.length||native.path.some((p,i)=>!local(p)||key(world(p))!==key(route[i])))return fail('native-path-mismatch');
 const matrix=prepared.matrix.map(row=>row.slice()),internalEdits=[];
 for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++){if(matrix[y]?.[x]!==0)return fail('invalid-prepared-room');if(!open({x,y})){matrix[y][x]=6;internalEdits.push({x,y,from:0,to:6});}}
 const all=prepared.all.filter(p=>matrix[p.y]?.[p.x]===0),excludedCells=prepared.excludedCells.filter(p=>matrix[p.y]?.[p.x]===0);
 return {ok:true,matrix,internalEdits,all,excludedCells,entry:{...entry},goal,route,certificate:{floor,edges:edges/2,cycles:0,distance:maximum,score:native.score,metrics:native.metrics}};
}
function create({maps,seed,optionsFor,generateMaze,maxChecks=8,dependencies,level=1}={}){if(typeof optionsFor!=='function'||typeof generateMaze!=='function')throw Error('Contrato labirinto invalido');const D=dependencies??{R:root.BMAdventureRectangularRegion,S:root.BMAdventurePuzzleSpatialSelector,C:root.BMAdventurePuzzleContentValidator};const validate=D.C.create({optionsFor:map=>[optionsFor(map)]});let nativeAttempts=0,selector,chosen;const failures=[];
 for(const pass of passes(policy,level)){selector=D.S.create({maps,provider:D.R,policy:pass});
 chosen=selector.select({seed:`${seed}:maze-corner`,maxChecks,validate:({map,candidate,prepared})=>{const first=validate({map,prepared});if(!first.ok)return first;const r=candidate.rect,p=candidate.door.inside,nativeSeed=`${seed}:${map.descriptorId}:${candidate.tie}:maze-corner`;nativeAttempts++;const native=generateMaze(r.h,r.w,{x:p.y-r.y,y:p.x-r.x},rng(nativeSeed));const final=certify(prepared,candidate,native);const difficulty=final.ok&&measure(r,final.matrix,final.route);if(!final.ok||!meets(difficulty,level)){const reason=final.reason??'below-level';failures.push({mapId:map.id,rect:r,reason});return {ok:false,reason};}final.certificate.difficulty=difficulty;const last=validate({map,prepared:{...prepared,...final}});return last.ok?{...last,final,nativeSeed}:last;}});
 if(chosen.ok)break;}
 const diagnostics={candidates:selector.candidateCount,tierCounts:selector.tierCounts,attempts:chosen.attempts,nativeAttempts,failures};if(!chosen.ok)return freeze({status:'refused',level,kind:'maze-corner',reason:chosen.reason,diagnostics});const {final,nativeSeed,results}=chosen.validation;return freeze({status:'planned',level,kind:'maze-corner',mapId:Number(chosen.mapId),rect:chosen.candidate.rect,candidate:chosen.candidate,tier:chosen.tier,band:chosen.band,nativeSeed,entry:final.entry,goal:final.goal,route:final.route,certificate:final.certificate,matrix:final.matrix,edits:chosen.prepared.edits,internalEdits:final.internalEdits,excludedCells:final.excludedCells,content:results,diagnostics});}
return Object.freeze({policy,create,certify,rng,measure,meets,passes});});
