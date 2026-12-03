'use strict';
const assert=require('node:assert/strict');
const U=require('../../model/AdventureUltimate');
const A=require('./ultimate.test'),B=require('./ultimate-menu.test');
// Simula o processo compartilhado do run-all, inclusive um desbloqueio
// real já realizado antes das suítes. O estado de produção não é resetado.
const run={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,combatEnabled:true},pc:{vidas:1}};
Object.defineProperty(globalThis,'localStorage',{configurable:true,writable:true,value:{getItem:()=>null,setItem:()=>{}}});
assert(U.unlockAfterVictory(run));assert(U.globallyUnlocked());
for(const [first,second] of [[A,B],[B,A]]){
 assert(first.unit());assert(second.unit());assert(U.globallyUnlocked());
}
console.log(JSON.stringify({sharedProcess:true,orders:2,unitExecutions:4,gameUnlockPreserved:true}));
