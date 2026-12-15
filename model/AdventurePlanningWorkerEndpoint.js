/* Serial message endpoint; dependencies are injected by the classic Worker bootstrap. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventurePlanningProtocol'):root.BMAdventurePlanningProtocol);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePlanningWorkerEndpoint=api;})(globalThis,function(P){'use strict';
function create({send,planPhase,subtle}={}){if(typeof send!=='function'||typeof planPhase!=='function')throw Error('Invalid Worker endpoint dependencies');let connection=null,tail=Promise.resolve(),queued=0,lastRevision=0,lastRun=null,active=null;
 function receive(raw){const m=P.copy(raw);if(m.type==='init'){if(connection||queued)throw Error('Duplicate Worker initialization');P.checkHandshake(m,'init');connection=m.connectionId;send(P.handshake('ready',connection));return Promise.resolve();}if(!connection)throw Error('Worker not initialized');
  if(m.type==='cancel'){P.checkCancel(m);if(active&&P.same(m,active.request))active.cancelled=true;return Promise.resolve();}
  if(m.type!=='plan'||queued>=2)throw Error('Invalid or overflowing Worker queue');P.identity(m);if(m.runId===lastRun&&m.revision<=lastRevision)throw Error('Obsolete Worker request');lastRun=m.runId;lastRevision=m.revision;queued++;
  const execute=async()=>{const task={request:m,cancelled:false};active=task;let stage='validate';try{const cfg=await P.verifyPlan(m,subtle);if(task.cancelled){send(P.cancelled(m));return;}stage='search';send(P.progress(m,'search',1,0,null));const pkg=await planPhase(structuredClone(cfg));if(task.cancelled){send(P.cancelled(m,'search'));return;}stage='assemble';send(P.progress(m,'assemble',2,1,1));const complete=await P.complete(m,pkg,subtle);if(task.cancelled){send(P.cancelled(m,'assemble'));return;}send(complete);}catch(e){send(P.error(m,stage,'planning-failed',String(e?.stack||e).slice(0,2048)||'Unknown error',false));}finally{active=null;queued--;}};
  const done=tail.then(execute);tail=done.catch(()=>{});return done;
 }
 return Object.freeze({receive});
}
return Object.freeze({create});});
