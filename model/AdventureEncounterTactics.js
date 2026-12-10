/* Encounter composition preferences. Pure, deterministic, independent of runtime and geometry mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureEncounterTactics=api;})(globalThis,function(){
'use strict';
// Bonuses express design hypotheses, not measured difficulty. Once per distinct pair.
const pairs=Object.freeze([
 ['morcego','ogro',3,'pressao-e-resistencia'],
 ['morcego','escudeiro',3,'pressao-e-flanqueamento'],
 ['diabinho','escudeiro',2,'perseguicao-e-flanqueamento'],
 ['necromante','ogro',3,'invocacao-e-resistencia'],
 ['necromante','escudeiro',2,'invocacao-e-flanqueamento']
].map(([a,b,bonus,id])=>Object.freeze({a,b,bonus,id})));
function evaluate(roster,{size='compact',role='main'}={}){
 const kinds=new Set(roster);const matched=pairs.filter(p=>kinds.has(p.a)&&kinds.has(p.b));
 // Cap additive bonus so no composition dominates by number of pairs alone.
 const synergy=Math.min(5,matched.reduce((n,p)=>n+p.bonus,0));
 const diversity=Math.min(2,Math.max(0,kinds.size-2));
 // Small maps/optional routes should not systematically concentrate mechanics;
 // large main/exit encounters can combine pressure with a specialist.
 const specialists=Number(kinds.has('escudeiro'))+Number(kinds.has('necromante'));
 const context= size==='compact'&&specialists===2?-2:role==='optional'&&specialists===2?-1:size==='large'&&role!=='optional'&&specialists===1?1:0;
 const weight=Math.max(1,3+synergy+diversity+context);
 return Object.freeze({weight,synergy,diversity,context,pairs:Object.freeze(matched.map(p=>p.id))});
}
function choose(pool,context,draw){if(!pool.length||!Number.isInteger(draw)||draw<0)throw Error('Sorteio tático inválido');const candidates=pool.map(p=>({p,tactics:evaluate(p.roster,context)}));let ticket=draw%candidates.reduce((n,c)=>n+c.tactics.weight,0);for(const c of candidates){if(ticket<c.tactics.weight)return c;ticket-=c.tactics.weight;}throw Error('Sorteio tático sem resultado');}
return Object.freeze({pairs,evaluate,choose});});
