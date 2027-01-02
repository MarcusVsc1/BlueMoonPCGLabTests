/* Private, persistent classic Worker transport. No scene or publication authority. */
(function(root,factory){const api=factory(root,typeof module==='object'&&module.exports?require('./AdventurePlanningReceiver'):root.BMAdventurePlanningReceiver);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePlanningTransport=api;})(globalThis,function(root,R){'use strict';
let serial=0;
 function create({workerUrl='model/AdventurePlanningWorker.js?bmPlanningWorker=13&bmFunctionalSites=2&bmFunctionalPlanning=1&bmLeverRewardFamilies=1&bmHoleRewards=1&bmFunctionalDependencies=1&bmRewardSpatial=2&bmFunctionalSelection=3&bmRewardPresentation=1&bmMimicPassage=1&bmBarriers=1&bmProjectiles=1&bmExtraCorner=1&bmLavaSolvedSite=1&bmRareLava=1&bmAmbientLava=1&bmPitFall=1&bmArena=1&bmArenaIsolation=1&bmArenaNatural=1&bmAdvAbyss=1&bmXpBalance=1&bmAbyssBand=1&bmAbyssSurface=1&bmLevels=1&bmDraw=1&bmArch=1&bmVolumes=3&bmAntechamber=1&bmElites=2&bmRecovery=1&bm15M3=1&bm15M31=1&bm15N=1&bm15N1=1&bm15N2=1',workerFactory=url=>new root.Worker(url),clientId=`planning:${root.crypto?.randomUUID?.()??Date.now()}:${++serial}`,initTimeoutMs=15000,taskTimeoutMs=180000,subtle}={}){
 if(!Number.isFinite(initTimeoutMs)||initTimeoutMs<=0||!Number.isFinite(taskTimeoutMs)||taskTimeoutMs<=0)throw Error('Invalid transport timeout');
 const r=R.create({clientId,subtle});let worker=null,boot=null,job=null,closed=false,hasRun=false,starts=0;
 const snapshot=()=>Object.freeze({...r.snapshot(),workerStarts:starts,closed});
 function detach(){const w=worker;worker=null;if(w){w.onmessage=w.onerror=w.onmessageerror=null;w.terminate();}}
 function settle(slot,ok,value){if(!slot)return;clearTimeout(slot.timer);(ok?slot.resolve:slot.reject)(value);}
 function broken(reason){const error=reason instanceof Error?reason:Error(String(reason));const b=boot,j=job;boot=job=null;detach();r.disconnect(error.message);settle(b,false,error);settle(j,false,error);}
 function invalidate(reason='invalidated'){const j=job;job=null;const cancel=r.invalidate(reason);if(j){ // Synchronous solvers cannot observe cancel until they return. Hard cancellation is deliberate.
   detach();r.disconnect(reason);settle(j,false,Error(reason));
 }return cancel;}
 function beginRun(){if(closed)throw Error('Transport closed');invalidate('new-run');hasRun=true;return r.beginRun().runId;}
 function connect(){if(closed)return Promise.reject(Error('Transport closed'));if(worker&&r.snapshot().connected)return Promise.resolve(snapshot());if(boot)return boot.promise;
  const init=r.init();let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const b={resolve,reject,promise,timer:null};boot=b;
  try{const w=workerFactory(workerUrl);worker=w;starts++;b.timer=setTimeout(()=>{if(boot===b)broken('Worker handshake timeout');},initTimeoutMs);
   w.onerror=e=>{if(worker!==w)return;e.preventDefault?.();broken('Worker error: '+(e.message||'unknown')+(e.filename?' at '+e.filename+':'+e.lineno+':'+e.colno:''));};
   w.onmessageerror=()=>{if(worker===w)broken('Worker message deserialization failed');};
   w.onmessage=async e=>{if(worker!==w)return;try{if(boot){if(!r.acceptReady(e.data)){broken('Worker incompatible handshake');return;}const done=boot;boot=null;settle(done,true,snapshot());return;}
      const j=job;if(!j)return;const res=await r.receive(e.data);if(worker!==w||job!==j)return;const state=r.snapshot();if(state.state==='failed'){broken(state.failure?.message||'Worker request failed');return;}if(state.state==='invalidated'){broken('Worker cancelled request');return;}if(res.accepted&&state.state==='ready'){const pkg=r.peek(j.request);if(!pkg){broken('Worker ready without package');return;}job=null;settle(j,true,Object.freeze({identity:Pidentity(j.request),package:pkg}));}
   }catch(err){if(worker===w)broken(err);}};
   w.postMessage(init);
  }catch(e){broken(e);}return promise;
 }
 function Pidentity(m){const {runId,requestId,phaseId,revision,contentKey}=m;return Object.freeze({runId,requestId,phaseId,revision,contentKey});}
 function plan(cfg){if(closed||!hasRun||!worker||!r.snapshot().connected)return Promise.reject(Error('No ready connection/run'));if(job||['preparing','pending','validating','ready'].includes(r.snapshot().state))return Promise.reject(Error('Serial request busy; invalidate first'));
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const w=worker,j={resolve,reject,request:null,timer:null};job=j;j.timer=setTimeout(()=>{if(job===j)broken('Worker planning timeout');},taskTimeoutMs);
  (async()=>{try{const m=await r.issue(cfg);if(job!==j||worker!==w)return;if(!m)throw Error('Request invalidated');j.request=m;w.postMessage(m);}catch(e){if(job===j){if(r.snapshot().failure?.code==='input'){job=null;settle(j,false,e);}else broken(e);}}})();return promise;
 }
 function close(){if(closed)return;closed=true;broken('Transport closed');}
 return Object.freeze({connect,beginRun,plan,invalidate,close,snapshot,peek:id=>r.peek(id)});
}
return Object.freeze({create});});
