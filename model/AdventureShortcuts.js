/* BM_SHORTCUTS_V1 — addresses for evaluation, straight to what would take long to reach. Every one is a bm* parameter, so the partida that uses it is
 * directed: nothing of it reaches the real memory of Aion. Without them, nothing here happens.
 * bmAdventurePhase=2: the partida begins in the antechamber of that phase. bmAdventureDestination=<theme>: with this theme.
 * bmAdventureLevel=1..20: and Lyra has this level, with her points to spend.
 * bmAdventureMap=1..n: the gate of the antechamber leads to this map of the phase instead of the first one. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(root,common?require('./AdventureCampaign'):root.BMAdventureCampaign);if(common)module.exports=api;else root.BMAdventureShortcuts=api;})(globalThis,function(root,Campaign){'use strict';
const number=(q,k,from,to)=>{const v=Number(q.get(k)??NaN);return Number.isInteger(v)&&v>=from&&v<=to?v:null;},query=()=>new URLSearchParams(root.location?.search??'');
/* The partida was just created, and nothing was planned yet. */
function begin(run,q=query()){const n=number(q,'bmAdventurePhase',2,Campaign.PLAYABLE);if(n)Campaign.direct(run,n-1,q.get('bmAdventureDestination'));}
/* Lyra exists, with her progression started. */
function ready(s,q=query()){const level=number(q,'bmAdventureLevel',2,20),P=root.BMAdventureProgression;if(!level)return;let xp=0;for(let i=s._bmAdventure.level??1;i<level;i++)xp+=P.required(i);P.awardMilestone(s,'debug:level',xp);}
const map=(count,q=query())=>{const n=number(q,'bmAdventureMap',1,count);return n?n-1:null;};
return Object.freeze({begin,ready,map});});
