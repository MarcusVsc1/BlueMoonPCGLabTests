/* Standardized phase preparation room. It is not a graph node. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePreparation=api;})(globalThis,function(){
'use strict';
const INDEX=-1,columns=18,lines=12,start=Object.freeze({x:288,y:192}),exit=Object.freeze({x:9,y:2}),walls=Object.freeze([]);
function enabled(search=''){const q=new URLSearchParams(search);return q.get('bmAdventurePreparation')!=='legacy'&&q.get('bmAdventureGraph')!=='linear'&&q.get('bmAdventurePlacement')!=='fixed'&&q.get('bmAdventureIdentity')!=='legacy';}
function descriptor(target=null){if(target!==null&&(!Number.isInteger(target)||target<0))throw Error('Destino de preparacao invalido');return Object.freeze({id:'phase-preparation',role:'preparation',columns,lines,start,walls,exit:target===null?null:exit,portals:Object.freeze(target===null?[]:[Object.freeze({...exit,target,phase:false})]),generated:false});}
function isRoom(run,index,graphCount){return run?.preparationFlow===true&&(index===INDEX||index===graphCount);}
return Object.freeze({INDEX,enabled,descriptor,isRoom});});
