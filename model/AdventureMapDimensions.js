/* Independent, seeded dimension policy. Categories preserve combat budget. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapDimensions=api;})(globalThis,function(){
'use strict';
const formats=Object.freeze(['horizontal','square','vertical']);
const sizes=Object.freeze({compact:Object.freeze([[20,14],[17,17],[14,20]].map(Object.freeze)),large:Object.freeze([[30,22],[26,26],[22,30]].map(Object.freeze))});
function hash(s){let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n^=n>>>16;n=Math.imul(n,0x85ebca6b);n^=n>>>13;n=Math.imul(n,0xc2b2ae35);return (n^(n>>>16))>>>0;}
function choose({seed,phase=0,mapId,size}){const category=size==='entry'?'compact':size;if(seed==null||!Number.isSafeInteger(phase)||phase<0||!Number.isSafeInteger(mapId)||mapId<0||!Object.hasOwn(sizes,category))throw Error('Contrato de dimensoes invalido');const index=hash(`${seed}:adventure:dimensions:v1:${phase}:${mapId}:${category}`)%3,[columns,lines]=sizes[category][index];return Object.freeze({columns,lines,category,format:formats[index]});}
return Object.freeze({formats,sizes,choose});});
