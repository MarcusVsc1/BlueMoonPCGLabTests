/* Native Adventure encounter catalogue. Data only; no RNG or engine. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureEnemyCatalog=api;})(globalThis,function(){
'use strict';
const rows=[
 ['morcego',3,45,0,12,30,'pursuit',3,1,false],
 ['diabinho',4,65,5,16,40,'pursuit',3,1,false],
 ['caveira',5,80,8,20,50,'pursuit',3,1,false],
 ['ogro',7,115,20,28,65,'pursuit',3,1,false],
 ['escudeiro',4,1,0,16,30,'directional-shield',1,2,true],
 ['necromante',6,65,5,16,45,'summoner',1,2,false]
];
const entries=Object.freeze(Object.fromEntries(rows.map(([kind,cost,hp,defense,damage,xp,behavior,maxPerMap,minClearance,fixedHp])=>[kind,Object.freeze({kind,cost,hp,defense,damage,xp,behavior,maxPerMap,minClearance,fixedHp})])));
const classic=Object.freeze(rows.slice(0,4).map(r=>r[0])),expanded=Object.freeze(rows.map(r=>r[0]));
function ids(profile='classic'){if(profile==='classic')return classic;if(profile==='expanded')return expanded;throw Error('Perfil de encontro inválido');}
function base(kind){const e=entries[kind];if(!e||!Object.hasOwn(entries,kind))throw Error('Espécie inválida');const {cost,hp,defense,damage,xp}=e;return Object.freeze({kind,cost,hp,defense,damage,xp});}
function stats(kind,difficulty){const e=entries[kind];if(!e||!Object.hasOwn(entries,kind)||!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Inimigo ou dificuldade inválida');const n=difficulty-1;return Object.freeze({...base(kind),hp:e.fixedHp?e.hp:Math.round(e.hp*(1+.10*n)),damage:Math.round(e.damage*(1+.08*n)),defense:e.fixedHp?e.defense:e.defense+n,xp:Math.round(e.xp*(1+.05*n)),difficulty});}
// Native aggro (tiles), shared by the live AI and the arrival planner.
const aggro=Object.freeze({activation:8,release:20});
function provokes(distance,tile=32){return distance<aggro.activation*tile;}
return Object.freeze({entries,ids,base,stats,aggro,provokes});
});
