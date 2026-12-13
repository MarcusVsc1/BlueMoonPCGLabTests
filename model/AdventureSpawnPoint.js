/* Seeded real phase arrival, independent of topology and combat draws. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSpawnPoint=api;})(globalThis,function(){
'use strict';
// A three-tile inset leaves a full local safety neighborhood and peripheral portals.
function choose({seed,phase=0,columns,lines}){
 if(seed==null||!Number.isSafeInteger(phase)||phase<0||!Number.isSafeInteger(columns)||!Number.isSafeInteger(lines)||columns<8||lines<8)throw Error('Contrato de surgimento invalido');
 let n=2166136261;for(const c of `${seed}:phase:${phase}:entry-spawn`){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}
 const r=max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};
 return Object.freeze({x:3+r(columns-6),y:3+r(lines-6)});
}
return Object.freeze({choose});});
