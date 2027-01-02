/* Native Adventure encounter catalogue. Data only; no RNG or engine. */
(function(root,factory){const common=typeof module==='object'&&module.exports,api=factory(common?require('./AdventureCampaign'):root.BMAdventureCampaign);if(common)module.exports=api;else root.BMAdventureEnemyCatalog=api;})(globalThis,function(Campaign){
'use strict';
const rows=[
 ['morcego',3,45,0,12,40,'pursuit',3,1,false],
 ['diabinho',4,65,5,16,40,'pursuit',3,1,false],
 ['caveira',5,80,8,20,50,'pursuit',3,1,false],
 ['ogro',7,115,20,28,60,'pursuit',3,1,false],
 ['escudeiro',4,1,0,16,40,'directional-shield',1,2,true],
 ['necromante',6,65,5,16,60,'summoner',1,2,false],
 ['slime',6,80,5,18,60,'hops',2,1,false]
];
// First phase (0-based) of each species that is not there from the start: before it, the pools are the ones of always, with no extra draw.
const FROM=Object.freeze({slime:1});
const entries=Object.freeze(Object.fromEntries(rows.map(([kind,cost,hp,defense,damage,xp,behavior,maxPerMap,minClearance,fixedHp])=>[kind,Object.freeze({kind,cost,hp,defense,damage,xp,behavior,maxPerMap,minClearance,fixedHp})])));
const classic=Object.freeze(rows.slice(0,4).map(r=>r[0])),expanded=Object.freeze(rows.map(r=>r[0])),pools=new Map();
function ids(profile='classic',phase=0){if(profile==='classic')return classic;if(profile==='expanded'){if(!pools.has(phase))pools.set(phase,Object.freeze(expanded.filter(k=>phase>=(FROM[k]??0))));return pools.get(phase);}throw Error('Perfil de encontro inválido');}
function base(kind){const e=entries[kind];if(!e||!Object.hasOwn(entries,kind))throw Error('Espécie inválida');const {cost,hp,defense,damage,xp}=e;return Object.freeze({kind,cost,hp,defense,damage,xp});}
// The difficulty gives the numbers of the first phase; the phase makes them grow once. Attacks that hurt by a share of the contact damage follow it.
const grown=(v,by)=>Math.round(Math.round(v)*by);
/* The same growth for any body with attributes of its own, such as the halves of a slime. */
function grow({hp,defense,damage,xp},difficulty,phase=0){const n=difficulty-1,up=Campaign.growthOf(phase).enemy;return {hp:grown(hp*(1+.10*n),up.hp),damage:grown(damage*(1+.08*n),up.contact),defense:grown(defense+n,up.defense),xp:grown(xp*(1+.05*n),up.xp)};}
function stats(kind,difficulty,phase=0){const e=entries[kind];if(!e||!Object.hasOwn(entries,kind)||!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Inimigo ou dificuldade inválida');const g=grow(e,difficulty,phase);return Object.freeze({...base(kind),hp:e.fixedHp?e.hp:g.hp,damage:g.damage,defense:e.fixedHp?e.defense:g.defense,xp:g.xp,difficulty,...(phase?{phase}:{})});}
// Native aggro (tiles), shared by the live AI and the arrival planner.
const aggro=Object.freeze({activation:8,release:20});
function provokes(distance,tile=32){return distance<aggro.activation*tile;}
return Object.freeze({entries,ids,base,grow,stats,aggro,provokes});
});
