/* Magic charge: the button of the fireball as a small state machine. Rules only: no scene, no drawing, no sound and no clock of its own.
 * Whoever uses it says each step what the hand and the scene are doing, and receives what happened. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMagicCharge=api;})(globalThis,function(){'use strict';
const EPS=1e-9;
// Seconds since the button went down, both of them totals, before any reduction of recharge.
const TIMES=Object.freeze([.8,2.2]);
// By level of Concentração: total bonus of magic attack and stages that can be reached.
const LEVELS=Object.freeze([{attack:0,stages:0},{attack:3,stages:0},{attack:6,stages:1},{attack:9,stages:2}].map(Object.freeze));
// By stage: direct damage, whether the direct impact explodes, and px of the box against enemies.
const SHOTS=Object.freeze([{power:1,blast:false,size:12},{power:1.5,blast:false,size:14},{power:2,blast:true,size:16}].map(Object.freeze));
const valid=times=>Array.isArray(times)&&times.length===2&&times.every(Number.isFinite)&&times[0]>0&&times[1]>times[0];
const stageAt=(time,times,stages)=>time===null?0:stages>1&&time+EPS>=times[1]?2:stages>0&&time+EPS>=times[0]?1:0;
/* time: seconds of charge, null when there is none. armed: the button was seen up since the last charge, shot or cancelling.
 * times: those of this charge, fixed when it starts. pending: stage of a released charge that still waits for a native lock to end. */
const create=()=>({time:null,stage:0,times:TIMES,armed:true,pending:null,reason:null});
const charging=st=>st.time!==null;
/* Interrupts without any cost. The same press can no longer become a shot: the button must go up first. */
function cancel(st,reason){const had=st.time!==null||st.pending!==null;Object.assign(st,{time:null,stage:0,pending:null,armed:false});if(!had)return [];st.reason=reason;return [{type:'cancel',reason}];}
/* held: the button; stages: how far this level goes (0 never charges); free: a cast could leave right now (cooldown and locks);
 * times: stages of a charge that would start now; mana: there is enough for one shot; tap: no charge here, a press throws the common shot at once. Events: start, stage (1 or 2, once each), fire (with the stage), empty (no mana, once per press). */
function step(st,{held,dt,stages,times=TIMES,free,mana=true,tap=false}){
 if(st.pending!==null){if(!held)st.armed=true;if(!free)return [];const stage=st.pending;st.pending=null;st.stage=0;return [{type:'fire',stage}];}
 if(st.time===null){
  if(!held){st.armed=true;return [];}
  if(!st.armed||!stages||!free)return [];
  st.armed=false;if(!mana)return [{type:'empty'}];
  if(tap)return [{type:'fire',stage:0}];
  st.time=0;st.stage=0;st.times=times;st.reason=null;return [{type:'start'}];}
 if(held){st.time+=dt;const now=stageAt(st.time,st.times,stages),out=[];while(st.stage<now)out.push({type:'stage',stage:++st.stage});return out;}
 const stage=st.stage;st.time=null;st.armed=true;
 if(!free){st.pending=stage;return [];}
 st.stage=0;return [{type:'fire',stage}];}
return Object.freeze({TIMES,LEVELS,SHOTS,valid,stageAt,create,charging,cancel,step});});
