/* BM_BOSS_V1 — choice of the next attack and of the current stage. Hybrid: what cannot work is discarded, what fits the moment
 * weighs more, and a seeded draw decides among the rest. Pure and independent of any boss. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossAI=api;})(globalThis,function(){'use strict';
const conditions={hp:(v,c)=>c.hp<=v,time:(v,c)=>c.time>=v,when:(v,c)=>v(c)};
const holds=(rule,c)=>Object.entries(rule||{}).every(([k,v])=>{if(!conditions[k])throw Error('Condição de etapa desconhecida: '+k);return conditions[k](v,c);});
// Stages only move forward, one at a time.
function nextStage(stages,index,context){const n=stages[index+1];return n&&holds(n.enter,context)?index+1:null;}
// 1 inside [near, far], falling to 0 over the next `slack` px.
const fit=(d,{near=0,far=Infinity,slack=60})=>d<near?Math.max(0,1-(near-d)/slack):d>far?Math.max(0,1-(d-far)/slack):1;
/* context: distance (px between the edge of the boss and Lyra), cooldowns, history (latest first), space(id) = usable share 0..1,
 * plus whatever a conditional attack (`when`) wants to read. repeat:false: never twice in a row. Returns the scored options. */
function options(stage,context){return Object.entries(stage.attacks).flatMap(([id,w])=>{
 if((context.cooldowns[id]??0)>0||w.when&&!w.when(context)||w.repeat===false&&context.history[0]===id)return [];
 const repeat=context.history[0]===id?(context.history[1]===id?0:.25):context.history[1]===id?.6:1,score=w.weight*fit(context.distance,w)*repeat*(context.space?.(id)??1);
 return score>.05?[{id,score}]:[];});}
function choose(stage,context,random){const list=options(stage,context);let pick=random()*list.reduce((n,o)=>n+o.score,0);for(const o of list)if((pick-=o.score)<0)return o.id;return list.at(-1)?.id??null;}
return Object.freeze({nextStage,options,choose,fit});});
