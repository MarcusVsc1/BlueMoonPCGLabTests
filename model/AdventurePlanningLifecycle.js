/* Planning lifecycle of a phase, from its antechamber: default certified publication on supported HTTP, explicit synchronous fallback. */
(function(root,factory){
 const common=typeof module==='object'&&module.exports;
 const api=factory(root,common?require('./AdventurePlanningProtocol'):root.BMAdventurePlanningProtocol,common?require('./AdventurePlanningTransport'):root.BMAdventurePlanningTransport);
 if(common)module.exports=api;else {const lifecycle=api.create();root.BMAdventurePlanningLifecycle=Object.freeze({...api,...lifecycle});root.addEventListener?.('pagehide',e=>{if(!e.persisted)lifecycle.close();});}
})(globalThis,function(root,P,T){'use strict';
// The explicit shadow diagnostic retains its original restricted input subset.
const modes=new Set(['mimic','mirrors','maze','maze-passage','sokoban','spikes','natural']);
const allowed=new Set(['bmAdventurePlanning','bmAdventureTheme','bmAdventureDifficulty','bmAdventureBudget','bmAdventurePuzzle','bmAdventureMimicLevel','bmAdventureMirrorLevel','bmAdventureSpikeLevel','bmAdventureSpikeModel','bmAdventurePuzzleLevel','bmAdventureElite','bmAdventureVariantBudget','bmAdventurePlacement','bmAdventurePreparation','bmAdventureIntro','bmAdventureDecoration','bmAdventureDecorationDensity','bmAdventureDecorationDebug','bmAdventureDecorationVolumes','bmAdventureDecorationStairs','bmAdventureAntechamberLight']);
const getQuery=()=>new URLSearchParams(root.location?.search||'');
function supported(env=root){return ['http:','https:'].includes(env.location?.protocol)&&env.isSecureContext===true&&typeof env.Worker==='function'&&!!env.crypto?.subtle;}
// Explicit worker with a protocol-less environment is retained for controlled VM fixtures.
function resolveMode(q=getQuery(),env=root){const requested=q.get('bmAdventurePlanning');if(requested==='shadow')return 'shadow';if(requested==='worker')return !env.location?.protocol||supported(env)?'worker':'sync';if(requested!==null)return 'sync';return supported(env)?'worker':'sync';}
function capture(scene,q=getQuery(),actorBody=pc=>root.BMAdventurePhaseInputs.actorBody(pc)){
 if(resolveMode(q)==='worker')return root.BMAdventurePhases.planningConfiguration(scene);
 if(resolveMode(q)!=='shadow')return null;
 for(const k of new Set(q.keys()))if((k.startsWith('bmAdventure')&&!allowed.has(k))||q.getAll(k).length>1)return null;
 const run=scene?._bmAdventure;
 if(run?.preparationFlow!==true||run.phaseIndex!==0||run.mapIndex!==-1)return null;
 const theme=q.get('bmAdventureTheme'),difficulty=q.get('bmAdventureDifficulty'),budget=q.get('bmAdventureBudget'),mode=q.get('bmAdventurePuzzle');
 if(!['fortaleza','ruinas','cavernas','santuario'].includes(theme)||!(/^[1-5]$/.test(difficulty||''))||!['scaled','fixed','expanded','tactical'].includes(budget)||mode!==null&&!modes.has(mode))return null;
 if(q.has('bmAdventurePreparation')||q.has('bmAdventurePlacement'))return null;
 const optional=['sokoban','maze','maze-passage'].includes(mode)&&!q.has('bmAdventurePuzzleLevel');
 const levelKey=optional?undefined:({sokoban:'bmAdventurePuzzleLevel',maze:'bmAdventurePuzzleLevel','maze-passage':'bmAdventurePuzzleLevel',mimic:'bmAdventureMimicLevel',mirrors:'bmAdventureMirrorLevel',spikes:'bmAdventureSpikeLevel',natural:'bmAdventurePuzzleLevel'})[mode];
 for(const k of ['bmAdventureMimicLevel','bmAdventureMirrorLevel','bmAdventureSpikeLevel','bmAdventurePuzzleLevel'])if(q.has(k)&&k!==levelKey)return null;
 const level=levelKey?Number(q.get(levelKey)):1;if(levelKey&&!/^[1-4]$/.test(q.get(levelKey)||''))return null;
 if(mode==='spikes'?q.get('bmAdventureSpikeModel')!=='cross':q.has('bmAdventureSpikeModel'))return null;
 const skeletonMode=q.get('bmAdventureElite'),variantBudgetMode=q.get('bmAdventureVariantBudget');
 if(skeletonMode!==null&&skeletonMode!=='caveira'||variantBudgetMode!==null&&variantBudgetMode!=='balanced')return null;
 return P.configuration({seed:String(run.seed),requested:theme,difficulty:Number(difficulty),budgetMode:budget,graphMode:'procedural',preparationFlow:true,placementMode:null,identityMode:null,legacyPortals:false,sokoban:mode==='sokoban',mirrorLevel:mode==='mirrors'?level:null,mimicLevel:mode==='mimic'?level:null,maze:mode==='maze',passage:mode==='maze-passage',spike:mode==='spikes'?{level,model:'cross'}:null,natural:mode==='natural',naturalLevel:level,empty:false,body:actorBody(scene.pc),skeletonMode,variantBudgetMode});
}
function create({transportFactory=()=>T.create(),query=getQuery,configuration=capture,selectMode=resolveMode,publish=(s,staged,cfg,run)=>root.BMAdventurePhases.publishPlanning(s,staged,cfg,run),materialize=(result,t,runId)=>root.BMAdventurePhaseMaterialization.prepare(result,t,runId),fallback=(s,reason)=>root.BMAdventurePhases.planningFallback(s,reason),clock=()=>root.performance.now(),schedule=fn=>root.setInterval(fn,100),unschedule=id=>root.clearInterval(id)}={}){
 let transport=null,active=null,last=Object.freeze({state:'idle'}),timer=null,disposed=false;
 const valid=(s,r)=>!!r&&s?._bmAdventure===r&&s._bmMode==='adventure'&&s.stageIndex===r.stageIndex&&r.preparationFlow===true&&r.mapIndex===-1&&s.pc?.vidas>0&&!(s.theEnd>0);
 const live=a=>active===a&&a.phase===a.run.phaseIndex&&valid(a.scene,a.run);
 function status(a,state,extra={}){a.status=Object.freeze({state,seed:a.cfg.seed,runId:a.runId??null,...extra});last=a.status;}
 function clearTimer(){if(timer!==null){const id=timer;timer=null;try{unschedule(id);}catch(e){root.console?.warn?.('Adventure planning monitor:',e);}}}
 function stop(scene,reason='scene-left'){const a=active;if(!a||scene&&a.scene!==scene)return false;const wasPending=['connecting','planning'].includes(a.status.state);active=null;clearTimer();a.package=null;status(a,'invalidated',{reason});if(a.publishing&&wasPending&&valid(a.scene,a.run)){try{fallback(a.scene,reason);}catch(e){root.console?.warn?.('Adventure planning fallback:',e);}}try{transport?.invalidate(reason);}catch(e){try{transport?.close();}catch(_){}transport=null;}return true;}
 function poll(scene){const a=active;if(a&&(!scene||scene===a.scene)&&!live(a))stop(a.scene,'partida-or-phase-ended');}
 function start(scene){if(disposed)return false;let q;try{q=query();}catch(e){return false;}const selected=selectMode(q);if(!['shadow','worker'].includes(selected)){stop(scene,'planning-disabled');return false;}const publishing=selected==='worker';
  if(active?.scene===scene&&active.run===scene._bmAdventure&&live(active))return true;
  stop(null,'new-run');const run=scene?._bmAdventure;if(!run||!valid(scene,run)){last=Object.freeze({state:'skipped',reason:'not-in-preparation'});return false;}
  let cfg;try{cfg=configuration(scene,q);}catch(e){last=Object.freeze({state:'failed',reason:String(e.message||e)});if(publishing)fallback(scene,last.reason);return false;}if(!cfg){last=Object.freeze({state:'skipped',reason:publishing?'unsupported-worker-config':'unsupported-shadow-config'});if(publishing)fallback(scene,last.reason);return false;}
  const a={scene,run,phase:run.phaseIndex,cfg,publishing,package:null,runId:null,started:clock()};active=a;status(a,'connecting');
  try{timer=schedule(()=>poll());}catch(e){stop(scene,'monitor-unavailable');return false;}
  (async()=>{try{transport??=transportFactory();const t=transport;a.runId=t.beginRun();await t.connect();if(!live(a)){if(active===a)stop(scene,'obsolete-connection');return;}
   status(a,'planning');const result=await t.plan(cfg);if(!live(a)){if(active===a)stop(scene,'obsolete-result');return;}
   if(result.identity.runId!==a.runId||result.identity.phaseId!==(cfg.phase??0)||(result.package.recovery?.seed??result.package.seed)!==cfg.seed||t.peek(result.identity)!==result.package)throw Error('Shadow result identity mismatch');
   // Only the native scene authority can commit the fully verified private candidate.
   const details={identity:result.identity,maps:result.package.maps.length,readyMs:clock()-a.started,workerStarts:t.snapshot().workerStarts,...(publishing?{published:true}:{})};
   if(publishing){const staged=materialize(result,t,a.runId);if(!live(a)||!publish(scene,staged,cfg,run))throw Error('Publication rejected');}
   a.package=result.package;status(a,'ready',details);
  }catch(e){if(!live(a)){if(active===a)stop(scene,'obsolete-error');return;}a.package=null;status(a,'failed',{reason:String(e.message||e)});try{if(publishing)fallback(scene,a.status.reason);}finally{try{transport?.invalidate('planning-failed');}catch(_){try{transport?.close();}catch(_){}transport=null;}} }})();return true;
 }
 function afterStep(scene,started){if(started)stop(scene,'portal-transition');else poll(scene);}
 function snapshot(scene){poll(scene);return active&&(!scene||active.scene===scene)?active.status:last;}
 function close(){if(disposed)return;disposed=true;stop(null,'page-closed');try{transport?.close();}finally{transport=null;}}
 return Object.freeze({start,stop,afterStep,snapshot,close,mode:selectMode});
}
return Object.freeze({create,capture,mode:resolveMode,supported});});
