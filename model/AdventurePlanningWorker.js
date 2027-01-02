/* Classic same-origin Worker; no scene, canvas, DOM, or gameplay RNG. */
'use strict';
 importScripts('AdventurePlanningProtocol.js?bmPlanningProtocol=12&bmFunctionalSites=2&bmFunctionalPlanning=1&bmLeverRewardFamilies=1&bmHoleRewards=1&bmFunctionalDependencies=1&bmRewardSpatial=2&bmFunctionalSelection=3&bmRewardPresentation=1&bmMimicPassage=1&bmBarriers=1&bmProjectiles=1&bmExtraCorner=1&bmLavaSolvedSite=1&bmRareLava=1&bmAmbientLava=1&bmArena=1&bmArenaNatural=1&bmAdvAbyss=1&bmAbyssPassage=1&bmAbyssNatural=1&bmAbyssBand=1&bmAbyssSurface=1&bmLevels=1&bmDraw=1&bmVolumes=1&bmRecovery=1&bm15M3=1&bm15M31=1&bm15N1=1&bm15N2=1','AdventurePlanningWorkerEndpoint.js?bmPlanningWorker=1&bmVolumes=1','AdventurePlanningWorkerDependencies.js?bmPlanningWorker=13&bmFunctionalSites=2&bmFunctionalPlanning=1&bmLeverRewardFamilies=1&bmHoleRewards=1&bmFunctionalDependencies=1&bmRewardSpatial=2&bmFunctionalSelection=3&bmRewardPresentation=1&bmMimicPassage=1&bmBarriers=1&bmProjectiles=1&bmExtraCorner=1&bmLavaSolvedSite=1&bmRareLava=1&bmAmbientLava=1&bmPitFall=1&bmArena=1&bmArenaIsolation=1&bmArenaNatural=1&bmAdvAbyss=1&bmXpBalance=1&bmAbyssBand=1&bmAbyssSurface=1&bmLevels=1&bmDraw=1&bmArch=1&bmVolumes=3&bmAntechamber=1&bmElites=2&bmRecovery=1&bm15M3=1&bm15M31=1&bm15N=1&bm15N1=1&bm15N2=1');
// Use the exact native script order recorded by the installer. No dynamic code from messages.
for(const path of BMAdventurePlanningWorkerDependencies)importScripts('../'+path);
// Fail before handshake if a required native agent was omitted from the manifest.
if(typeof SpikeAgent!=='function'||typeof SpikeAgent.prototype.celulasEmCruz!=='function')throw Error('Native SpikeAgent.celulasEmCruz missing');
// Native Sokoban's scoped seeded RNG adapter refers to the traditional global random.
// It is private to this Worker. Any unseeded Math.random draw during planning fails.
const random=new SeedGenerator('worker-local','sfc32');
const native=globalThis.BMAdventurePuzzleNative,planner=globalThis.BMAdventurePhasePuzzles;
if(typeof native?.dependencies!=='function'||typeof planner?.planPhase!=='function')throw Error('Native phase planning dependencies missing');
const deps=native.dependencies();
const endpoint=BMAdventurePlanningWorkerEndpoint.create({send:m=>postMessage(m),planPhase:cfg=>{const saved=Math.random;try{Math.random=()=>{throw Error('Unseeded RNG in Worker planner');};return planner.planPhase(cfg,deps);}finally{Math.random=saved;}}});
onmessage=e=>{try{endpoint.receive(e.data).catch(err=>{setTimeout(()=>{throw err;},0);});}catch(err){throw err;}};
