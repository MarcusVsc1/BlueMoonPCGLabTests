/* Policies declare geometry requirements separately from selection. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleSpatialPolicy=api;})(globalThis,function(){
'use strict';
const dimensions=Object.freeze(Array.from({length:6},(_,i)=>i+5).flatMap(w=>Array.from({length:6},(_,i)=>i+5).filter(h=>w*h<=70).map(h=>Object.freeze({w,h}))));
const sokobanReference=Object.freeze({id:'sokoban',shape:'rectangle-single-entry',dimensions,margin:2,editCap:5,limits:Object.freeze([2,5]),maxChecks:32,
 eligible:map=>map.role!=='entry'&&map.role!=='exit'&&map.role!=='boss',
 band:q=>{const area=q.rect.w*q.rect.h;return area<36?'25-35':area<50?'36-49':'50-70';},
 objectives:q=>[q.editPercent,q.combatLoss,q.detour,q.pathExposure,1-q.naturalFloor],
 tiers:Object.freeze([q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.2,q=>q.detour===0&&q.editPercent<=2&&q.combatLoss<=.3,q=>q.detour===0&&q.editPercent<=5&&q.combatLoss<=.3])});
const sokoban=Object.freeze({...sokobanReference,margin:0});
return Object.freeze({sokoban,sokobanReference});});
