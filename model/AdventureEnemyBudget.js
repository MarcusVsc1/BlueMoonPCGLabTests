/* Pure, deterministic encounter selection. Costs are experimental relative units, not measured DPS. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureEnemyBudget=api;})(globalThis,function(){
'use strict';
const catalog=Object.freeze(Object.fromEntries([
 ['morcego',3,45,0,12,30],['diabinho',4,65,5,16,40],['caveira',5,80,8,20,50],['ogro',7,115,20,28,65]
].map(([kind,cost,hp,defense,damage,xp])=>[kind,Object.freeze({kind,cost,hp,defense,damage,xp})])));
const ids=Object.keys(catalog);
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n^=n>>>16;n=Math.imul(n,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return (n^(n>>>16))>>>0;}
function stats(kind,difficulty){const b=catalog[kind];if(!b||!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Inimigo ou dificuldade inválida');const n=difficulty-1;return Object.freeze({...b,hp:Math.round(b.hp*(1+.10*n)),damage:Math.round(b.damage*(1+.08*n)),defense:b.defense+n,xp:Math.round(b.xp*(1+.05*n)),difficulty});}
function plan({seed='0',id='',difficulty=1,size='compact',role='main'}={}){
 if(!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Dificuldade inválida');
 const budget=11+4*(difficulty-1)+(size==='large'?2:0)+(role==='exit'?1:0)-(role==='optional'?1:0),cap=size==='large'?6:5;
 // Enumerate multisets, then select among maximum-spend compositions (or one point below).
 // Cap repeated species at 3 and retain at least two species where feasible.
 const choices=[];function visit(i,spent,roster){if(i===ids.length){if(roster.length>=2&&new Set(roster).size>=2)choices.push({spent,roster});return;}const kind=ids[i],cost=catalog[kind].cost;for(let n=0;n<=3&&roster.length+n<=cap&&spent+n*cost<=budget;n++)visit(i+1,spent+n*cost,[...roster,...Array(n).fill(kind)]);}
 visit(0,0,[]);const max=Math.max(...choices.map(v=>v.spent)),pool=choices.filter(v=>v.spent>=max-1);const selected=pool[hash(`${seed}:${id}:enemy-budget`)%pool.length];const roster=selected.roster.map((kind,i)=>({...stats(kind,difficulty),slot:i})).sort((a,b)=>b.cost-a.cost||a.slot-b.slot).map(Object.freeze);
 return Object.freeze({difficulty,size,role,budget,cap,planned:selected.spent,unallocated:budget-selected.spent,roster:Object.freeze(roster)});
}
function valid(p){if(!p||!Object.hasOwn(catalog,p.kind)||!Number.isInteger(p.difficulty)||p.difficulty<1||p.difficulty>5)return false;const b=stats(p.kind,p.difficulty);return ['cost','hp','defense','damage','xp'].every(k=>p[k]===b[k]);}
return Object.freeze({catalog,stats,plan,valid});});
