/* Pure, deterministic encounter selection. Costs are experimental relative units, not measured DPS. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(common?require('./AdventureEnemyCatalog'):root.BMAdventureEnemyCatalog,common?require('./AdventureEncounterTactics'):root.BMAdventureEncounterTactics,common?require('./AdventureCampaign'):root.BMAdventureCampaign);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureEnemyBudget=api;})(globalThis,function(C,T,Campaign){
'use strict';
// Keep the original public four-species catalogue and default plan unchanged.
const catalog=Object.freeze(Object.fromEntries(C.ids().map(kind=>[kind,C.base(kind)])));
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n^=n>>>16;n=Math.imul(n,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return (n^(n>>>16))>>>0;}
const stats=C.stats;
function plan({seed='0',id='',difficulty=1,phase=0,size='compact',role='main',profile='classic'}={}){
 if(!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Dificuldade inválida');
 const ids=C.ids(profile==='tactical'?'expanded':profile,phase),budget=11+4*(difficulty-1)+(size==='large'?2:0)+(role==='exit'?1:0)-(role==='optional'?1:0)+Campaign.growthOf(phase).encounter,cap=size==='large'?6:5;
 const choices=[];function visit(i,spent,roster){if(i===ids.length){if(roster.length>=2&&new Set(roster).size>=2)choices.push({spent,roster});return;}const kind=ids[i],{cost,maxPerMap}=C.entries[kind];for(let n=0;n<=maxPerMap&&roster.length+n<=cap&&spent+n*cost<=budget;n++)visit(i+1,spent+n*cost,[...roster,...Array(n).fill(kind)]);}
 visit(0,0,[]);const max=Math.max(...choices.map(v=>v.spent)),pool=choices.filter(v=>v.spent>=max-1);const tactical=profile==='tactical'?T.choose(pool,{size,role},hash(`${seed}:${id}:enemy-budget:tactical`)):null;const selected=tactical?tactical.p:pool[hash(`${seed}:${id}:enemy-budget${profile==='classic'?'':':expanded'}`)%pool.length];const roster=selected.roster.map((kind,i)=>({...stats(kind,difficulty,phase),slot:i})).sort((a,b)=>b.cost-a.cost||a.slot-b.slot).map(Object.freeze);
 return Object.freeze({difficulty,size,role,budget,cap,planned:selected.spent,unallocated:budget-selected.spent,roster:Object.freeze(roster),...(tactical?{tactics:tactical.tactics}:{})});
}
/* The encounter of a map of a phase, the one way to ask for it: whoever plans, moves or certifies enemies gets the same roster. mode: budgetMode of the
 * partida; 'fixed' has none. The phase has no default here: without it, every map would silently get the enemies of the first one. */
function encounter({phase,mode,...map}){if(mode==='fixed')return null;if(!Number.isInteger(phase)||phase<0)throw Error('Encontro sem fase');return plan({...map,phase,profile:mode==='tactical'||mode==='expanded'?mode:'classic'});}
function valid(p){if(!p||!Object.hasOwn(C.entries,p.kind)||!Number.isInteger(p.difficulty)||p.difficulty<1||p.difficulty>5)return false;const b=stats(p.kind,p.difficulty,p.phase);return ['cost','hp','defense','damage','xp'].every(k=>p[k]===b[k]);}
return Object.freeze({catalog,stats,plan,encounter,valid});});
