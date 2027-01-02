'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{performance}=require('node:perf_hooks');
function createLoader(root,{skipMirrorLab=false,skipMirrorDiagnostics=false,preparation='legacy',oldLavaWeight=false}={}){
 root=fs.realpathSync(root);const source=n=>fs.readFileSync(path.join(root,n),'utf8'),html=source('index.html');
const noop=()=>{},gradient=()=>({addColorStop:noop}),ctx2d=new Proxy({measureText:t=>({width:String(t).length*6}),createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>k in o?o[k]:noop});
return function loadGame(seed,rooms,control=false,extraQuery=""){
 const loc={search:`?seed=${seed}&rooms=${rooms}`+(control?'&bmMirrorNatural=0':'')+(preparation==='legacy'?'&bmAdventurePreparation=legacy':'')+(extraQuery?'&'+extraQuery:'')};
 const element=()=>({style:{},addEventListener:noop,removeEventListener:noop,getContext:()=>ctx2d,appendChild:noop,setAttribute:noop,focus:noop,width:576,height:384});
 const storage={getItem:()=>null,setItem:noop,removeItem:noop};
 class Audio{constructor(){this.paused=true;this.ended=true;this.duration=1;}load(){}play(){return Promise.resolve();}pause(){}addEventListener(){}}
 class Image{constructor(){this.complete=true;this.naturalWidth=576;this.naturalHeight=384;}addEventListener(k,fn){if(k==='load')fn();}}
 const logs=[];const sandbox={console:{log:noop,debug:noop,info:(...a)=>logs.push(a),warn:noop,error:console.error,time:noop,timeEnd:noop},URLSearchParams,location:loc,performance,structuredClone,Audio,Image,localStorage:storage,navigator:{getGamepads:()=>[]},document:{querySelector:element,createElement:element,addEventListener:noop,removeEventListener:noop,body:element(),documentElement:element(),hidden:false},addEventListener:noop,removeEventListener:noop,requestAnimationFrame:noop,cancelAnimationFrame:noop,setTimeout:noop,clearTimeout:noop};sandbox.window=sandbox;
 const c=vm.createContext(sandbox);for(const m of html.matchAll(/<script\s+src="([^"?]+)[^"]*"\s*><\/script>/g)){const name=m[1];if(skipMirrorLab&&name==='utils/MagicProjectileLab.js'||skipMirrorDiagnostics&&name==='utils/MirrorDiagnostics.js')continue;// oldLavaWeight: tests whose seeds predate 15E.4E (lava at 10% in F1) plan with the previous weights.
let code=source(name);if(oldLavaWeight&&name==='model/AdventureObstacleSelectionPolicy.js'){const next=code.replace('?.1:1','?1:1');if(next===code)throw Error('oldLavaWeight: weight not found');code=next;}
vm.runInContext(code,c,{filename:name});}
 const inline=html.match(/<script>\s*([\s\S]*?)<\/script>/)[1].replace('inicializarComParametroDeSala()','/* disabled automatic startup in headless generation */').replace('BMGameOver.bootTitle(cena1);','/* no title rendering */');
 vm.runInContext(inline,c,{filename:'index.inline.js'});
 const {crossBoss,crossRefuge,openGate,enterDungeon,claimPuzzleSkill}=require('./adventure-flow');
 vm.runInContext(`${openGate} globalThis.BMTestOpenGate = openGate; globalThis.BMTestCrossRefuge = (${crossRefuge}); globalThis.BMTestCrossBoss = (${crossBoss}); globalThis.BMTestEnterDungeon = (${enterDungeon}); globalThis.BMTestClaimPuzzleSkill = (${claimPuzzleSkill});`,
     c,{filename:'tests/core/adventure-flow.js'});
 return c;
};}
module.exports={createLoader};
