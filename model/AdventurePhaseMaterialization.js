/* Candidate phase-plan materializer. Builds private indexes only; does not publish to the scene. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventurePlanningProtocol'):root.BMAdventurePlanningProtocol);if(common)module.exports=api;else root.BMAdventurePhaseMaterialization=api;})(globalThis,function(P){'use strict';
const prepared=new WeakSet();
function prepare(result,transport,runId){
 const fail=m=>{throw Error('Phase materialization: '+m);};
 if(typeof runId!=='string'||!runId||!result||!transport)fail('missing verified result or run');
 const {identity,package:pkg}=result, state=transport.snapshot();
 // Only the receiver can certify a result. A similarly shaped object is not sufficient.
 if(state.state!=='ready'||state.runId!==runId||identity?.runId!==runId||identity.phaseId!==0||!P.same(state.identity,identity)||transport.peek(identity)!==pkg)fail('obsolete or unverified result');
 if(!pkg||pkg.phaseId!==0||!Object.isFrozen(pkg)||!Object.isFrozen(pkg.maps)||!Object.isFrozen(pkg.puzzles))fail('immutable phase package required');
 const maps=new Map(),descriptors=new Map();
 for(const record of pkg.maps){if(maps.has(record.mapId)||descriptors.has(record.descriptor.id))fail('duplicate map');maps.set(record.mapId,record);descriptors.set(record.descriptor.id,record);}
 if(maps.size!==pkg.graph.count||!pkg.graph.nodes.every(n=>maps.has(n.id)))fail('incomplete phase');
 const record=id=>{if(!maps.has(id))fail('unknown map '+id);return maps.get(id);};
 // Fresh arrays for Grid, preserving original and permanent matrices separately.
 const cloneMatrix=(id,key)=>record(id)[key].map(row=>row.slice());
 const stillCurrent=()=>{const s=transport.snapshot();return s.state==='ready'&&s.runId===runId&&P.same(s.identity,identity)&&transport.peek(identity)===pkg;};
 const candidate=Object.freeze({identity:Object.freeze(P.identity(identity)),seed:pkg.seed,phaseId:pkg.phaseId,graph:pkg.graph,identityPlan:pkg.identityPlan,spatialLayout:pkg.spatialLayout,puzzles:pkg.puzzles,elitePlan:pkg.elitePlan,variantDeployment:pkg.variantDeployment,mapIds:Object.freeze([...maps.keys()]),record,byDescriptor:id=>descriptors.get(id)??null,matrix:id=>cloneMatrix(id,'matrix'),permanentMatrix:id=>cloneMatrix(id,'permanentMatrix'),stillCurrent});
 prepared.add(candidate);return candidate;
}
return Object.freeze({prepare,isPrepared:value=>prepared.has(value)});});
