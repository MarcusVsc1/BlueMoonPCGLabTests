/* BM_PHASE_STATS_V1 — what Lyra did in each phase of a partida: active time, definitive kills, HP taken from enemies and HP lost.
 * One record per phase, kept with the run, so a summary of the whole partida only has to add them up. The game reports facts here
 * from the places where they already happen; nothing in the game reads them back except the results screen. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePhaseStats=api;})(globalThis,function(){'use strict';
const MAX_FRAME=.25; // longer gaps are a suspended tab or a stall, not play
const runs=new WeakMap();let real=null;
const records=s=>s?._bmMode==='adventure'&&s._bmAdventure?runs.get(s._bmAdventure)??null:null;
const open=s=>{const r=records(s)?.get(s._bmAdventure.phaseIndex);return r&&!r.frozen?r:null;};
// Lyra leaves the antechamber: the phase starts from zero.
function begin(s){const run=s._bmAdventure;if(!runs.has(run))runs.set(run,new Map());runs.get(run).set(run.phaseIndex,{phaseIndex:run.phaseIndex,seconds:0,kills:0,damageDealt:0,damageReceived:0,frozen:false});}
function freeze(s){const r=open(s);if(r)r.frozen=true;}
function add(s,field,amount){const r=open(s);if(r&&amount>0)r[field]+=amount;}
// The simulated step is capped at 1/30 s; the loop reports the real length of the frame, so a slow machine does not gain time.
function frame(seconds){real=Number.isFinite(seconds)?Math.max(0,Math.min(MAX_FRAME,seconds)):null;}
function tick(s,dt){add(s,'seconds',real??dt);real=null;}
const snapshot=(s,phase=s?._bmAdventure?.phaseIndex)=>{const r=records(s)?.get(phase);return r?{...r}:null;};
// The whole partida: every phase added up.
const total=s=>{const out={seconds:0,kills:0,damageDealt:0,damageReceived:0};for(const r of records(s)?.values()??[])for(const k of Object.keys(out))out[k]+=r[k];return out;};
return Object.freeze({MAX_FRAME,begin,freeze,add,frame,tick,snapshot,total});});
