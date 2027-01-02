/* Candidate phase-plan materializer. Builds private indexes only; does not publish to the scene. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventurePlanningProtocol'):root.BMAdventurePlanningProtocol,()=>common?require('./AdventureLavaPhasePlan'):root.BMAdventureLavaPhasePlan,()=>common?require('./AdventureVolumePlan'):root.BMAdventureVolumePlan);if(common)module.exports=api;else root.BMAdventurePhaseMaterialization=api;})(globalThis,function(P,getLava,getVolumes){'use strict';
const prepared=new WeakSet();
function prepare(result,transport,runId){
 const fail=m=>{throw Error('Phase materialization: '+m);};
 if(typeof runId!=='string'||!runId||!result||!transport)fail('missing verified result or run');
 const {identity,package:pkg}=result, state=transport.snapshot();
 // Only the receiver can certify a result. A similarly shaped object is not sufficient.
 if(state.state!=='ready'||state.runId!==runId||identity?.runId!==runId||!P.same(state.identity,identity)||transport.peek(identity)!==pkg)fail('obsolete or unverified result');
 if(!pkg||pkg.phaseId!==identity.phaseId||!Object.isFrozen(pkg)||!Object.isFrozen(pkg.maps)||!Object.isFrozen(pkg.puzzles))fail('immutable phase package required');
 return build(pkg,Object.freeze(P.identity(identity)),()=>{const s=transport.snapshot();return s.state==='ready'&&s.runId===runId&&P.same(s.identity,identity)&&transport.peek(identity)===pkg;});
}
// Local planning uses the same package validator and immutable index, without impersonating a Worker result.
function prepareLocal(pkg,cfg,stillCurrent){
 if(typeof stillCurrent!=='function'||!cfg.puzzleBudget)throw Error('Phase materialization: local distributed configuration required');
 const phase=cfg.phase??0;P.validatePackage(pkg,cfg,phase);const immutable=P.copy(pkg);P.validatePackage(immutable,cfg,phase);return build(immutable,null,stillCurrent);
}
function build(pkg,identity,stillCurrent){
 const fail=m=>{throw Error('Phase materialization: '+m);};
 const maps=new Map(),descriptors=new Map();
 for(const planned of pkg.maps){const record=pkg.volumes?getVolumes().relocated(planned,getVolumes().at(pkg,planned.mapId)):planned;if(maps.has(record.mapId)||descriptors.has(record.descriptor.id))fail('duplicate map');maps.set(record.mapId,record);descriptors.set(record.descriptor.id,record);}
 if(maps.size!==pkg.graph.count||!pkg.graph.nodes.every(n=>maps.has(n.id)))fail('incomplete phase');
 const record=id=>{if(!maps.has(id))fail('unknown map '+id);return maps.get(id);};
 // Fresh arrays for Grid, preserving original and permanent matrices separately.
 const cloneMatrix=(id,key)=>{const m=record(id)[key].map(row=>row.slice());return pkg.volumes?getVolumes().overlay(m,getVolumes().at(pkg,id)):m;};
 const puzzleIndex=P.puzzleIndex(pkg);
 const candidate=Object.freeze({identity,seed:pkg.seed,phaseId:pkg.phaseId,graph:pkg.graph,identityPlan:pkg.identityPlan,spatialLayout:pkg.spatialLayout,puzzles:pkg.puzzles,puzzleIndex,elitePlan:pkg.elitePlan,variantDeployment:pkg.variantDeployment,mapIds:Object.freeze([...maps.keys()]),record,byDescriptor:id=>descriptors.get(id)??null,...(pkg.arena?{arena:pkg.arena}:{}),...(pkg.environment?{environment:pkg.environment}:{}),...(pkg.keyDoor?{keyDoor:pkg.keyDoor}:{}),...(pkg.lever?{lever:pkg.lever}:{}),...(pkg.joint?{joint:pkg.joint}:{}),...(pkg.volumes?{volumes:pkg.volumes}:{}),...(pkg.recovery?{recovery:pkg.recovery}:{}),matrix:id=>pkg.environment?getLava().overlay(cloneMatrix(id,'matrix'),pkg.environment,id):cloneMatrix(id,'matrix'),permanentMatrix:id=>cloneMatrix(id,'permanentMatrix'),stillCurrent});
 prepared.add(candidate);return candidate;
}
return Object.freeze({prepare,prepareLocal,isPrepared:value=>prepared.has(value)});});
