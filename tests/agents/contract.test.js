'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function contract(root){
 const c=vm.createContext({console});
 for(const f of ['puzzleagents/auxagents/AuxAgent.js','utils/UtilityMethods.js','puzzleagents/PuzzleAgentsManager.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
 const result=vm.runInContext(`(()=>{
  const ensure=(ok,msg)=>{if(!ok)throw Error(msg);};let draws=0,placed=[],events=[];
  globalThis.random={nextRandFloat(){draws++;return 0;}};globalThis.cena1={adicionar(x){placed.push(x);}};
  const graph={getNeighbors:r=>r.neighbors||[]},manager=Object.create(PuzzleAgentsManager.prototype);manager.mapGraph=graph;manager.auxAgents=new Map();manager.mainAgents=new Map();
  const register=(key,agent,chance=1,factor=.5)=>manager.auxAgents.set(key,{agent,chance,factor});
  const room=()=>({tag:{tipo:'colecionável',auxiliar:null,collectible:{}},cells:[{x:2,y:3}],roomWidth:5,roomHeight:6});
  class NewAgent extends AuxAgent{constructor(){super();this.defaultTag='NewAgent';this.state=this;}elegivel(g,r){return r.allowed===true;}gerarAgenteAuxiliar(r,item,level,m){events.push(['mount',level,m===manager]);return true;}}
  const custom=new NewAgent();register('NewAgent',custom);let r=room();manager.criarTagAuxiliar(r);ensure(!r.tag.auxiliar&&draws===0,'eligibility before RNG');
  r.allowed=true;manager.criarTagAuxiliar(r);ensure(r.tag.auxiliar==='NewAgent'&&draws===1&&manager.auxAgents.get('NewAgent').chance===.5,'weighted draw and circular state');ensure(manager.populateAuxiliary(manager.auxAgents.get('NewAgent'),r,2)===true&&events[0][2],'ordinary population');
  r=room();r.allowed=true;r.tag.tipo='hub';manager.criarTagAuxiliar(r);ensure(!r.tag.auxiliar&&draws===1,'hub protected');
  r=room();r.allowed=true;r.neighbors=[{tag:{auxiliar:'NewAgent'}}];manager.criarTagAuxiliar(r);ensure(!r.tag.auxiliar&&draws===1,'adjacent same agent');
  class Refusing extends AuxAgent{constructor(){super();this.defaultTag='Refusing';}gerarAgenteAuxiliar(){return false;}replacementPolicy(){return {excluded:new Set(['Refusing']),resetTagInPlace:true};}onReplacement(r,l,k){events.push(['replacement',l,k]);}}
  class Late extends AuxAgent{constructor(){super();this.defaultTag='Late';}gerarAgenteAuxiliar(r,item){placed.push(item);return undefined;}}
  manager.auxAgents.clear();register('Refusing',new Refusing());register('Late',new Late());r=room();r.tag.auxiliar='Refusing';const reward=r.tag.collectible;ensure(manager.populateAuxiliary(manager.auxAgents.get('Refusing'),r,3),'fallback return');ensure(r.tag.auxiliar==='Late'&&placed.at(-1)===reward&&events.at(-1)[2]==='Late'&&manager.auxAgents.get('Late').chance===.5,'weighted replacement retains reward');
  manager.auxAgents.delete('Late');r=room();r.tag.auxiliar='Refusing';ensure(manager.populateAuxiliary(manager.auxAgents.get('Refusing'),r,4)&&r.tag.auxiliar==='ignore','bare fallback');ensure(placed.at(-1)===r.tag.collectible&&r.tag.collectible.x===144&&r.tag.collectible.y===192,'bare reward center');
  class Legacy extends AuxAgent{constructor(){super();this.defaultTag='Legacy';}gerarAgenteAuxiliar(){return false;}}
  manager.auxAgents.clear();register('Legacy',new Legacy());r=room();r.tag.auxiliar='Legacy';ensure(manager.populateAuxiliary(manager.auxAgents.get('Legacy'),r,1)===false&&r.tag.auxiliar==='Legacy','legacy refusal unchanged');r.auxiliaryReallocated=true;ensure(manager.populateAuxiliary(manager.auxAgents.get('Legacy'),r,1)&&r.tag.auxiliar==='ignore','reallocated refusal recovered');
  class Reserved extends Refusing{validReservedRoom(){return false;}prepareReplacement(r){delete r.plan;return true;}}
  manager.auxAgents.clear();register('Refusing',new Reserved());register('Late',new Late());r=room();r.tag.auxiliar='Refusing';r.plan={};manager.validateReservedAuxiliaries([r,r]);ensure(!r.plan&&r.tag.auxiliar==='Late','invalid reservation cleanup');
  return {eligibility:true,weightedLottery:true,cyclicAgentState:true,nativeDispatch:true,hubProtection:true,neighborProtection:true,weightedReplacement:true,bareReward:true,legacyRefusal:true,reallocatedRecovery:true,reservationCleanup:true};
 })()`,c);
 const Base=require(path.join(root,'puzzleagents/auxagents/AuxAgent.js'));
 const {MirrorPuzzleAgent}=require(path.join(root,'puzzleagents/auxagents/MirrorPuzzleAgent.js'))({planRoom(){}},{},{planCombat(){}},Base);
 const agent=new MirrorPuzzleAgent();assert(agent instanceof Base);assert.equal(agent.defaultTag,'MirrorPuzzleAgent');assert.equal(agent.lateReplacementEligible,false);
 return {...JSON.parse(JSON.stringify(result)),mirrorNativeSubclass:true};
}
if(require.main===module){try{console.log(JSON.stringify(contract(path.resolve(process.argv[2]||path.join(__dirname,'../..'))),null,2));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={contract};
