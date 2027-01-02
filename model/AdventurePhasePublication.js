/* Atomic publication candidate; live maps, visited set and contracts remain runtime-owned. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventurePlanningProtocol'):root.BMAdventurePlanningProtocol,common?require('./AdventurePhaseMaterialization'):root.BMAdventurePhaseMaterialization,common?require('./AdventurePlanningRecovery'):root.BMAdventurePlanningRecovery,common?require('./AdventurePhasePlanner'):root.BMAdventurePhasePlanner);if(common)module.exports=api;else root.BMAdventurePhasePublication=api;})(globalThis,function(P,M,R,Planner){'use strict';
function stage(t,staged,expected,actual,local=false){
 const fail=m=>{throw Error('Phase publication: '+m);};
 if(!t||(local?!['disabled','fallback'].includes(t.workerState):t.workerState!=='pending')||t.published||t.transition||t.maps.size||t.visited.size)fail('session not pristine');
 if(!M.isPrepared(staged)||(local?staged.identity!==null:staged.identity===null)||!staged.stillCurrent()||staged.phaseId!==t.phase||R.playerSeed(staged)!==t.seed||P.encode(expected)!==P.encode(actual))fail('obsolete inputs');
 // The session was opened with the topology of the player's seed; a recovered phase brings the one of its own.
 const base=staged.recovery?Planner.createBase({...expected,seed:staged.seed}):t;
 if(P.encode(base.graph)!==P.encode(staged.graph)||P.encode(base.identityPlan??null)!==P.encode(staged.identityPlan)||P.encode(base.spatialLayout??null)!==P.encode(staged.spatialLayout))fail('base topology differs');
 if(!!expected.jointMode!==!!staged.joint)fail('joint mode mismatch');
 const descriptors=new Map(t.planning.descriptors);for(const id of staged.mapIds){if(descriptors.has(id))fail('native descriptor already computed');descriptors.set(id,staged.record(id).descriptor);}
 const planning={...t.planning,seed:staged.seed,graph:staged.graph,identityPlan:staged.identityPlan,spatialLayout:staged.spatialLayout,descriptors};
 // Do not mutate an existing session. Caller owns the only authoritative WeakMap.
 return {...t,planning,descriptors,graph:staged.graph,identityPlan:staged.identityPlan,spatialLayout:staged.spatialLayout,published:staged,workerState:local?'local':'published'};
}
return Object.freeze({stage});});
