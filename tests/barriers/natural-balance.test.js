'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),{createLoader}=require('../core/game-loader');
const P=require('../../utils/BarrierPuzzlePolicy'),load=createLoader(path.resolve(__dirname,'../..'));
assert(P.config('').natural&&P.config('').aux&&P.config('').path&&P.config('').combat);
assert(!P.config('?bmBarrierNatural=0').aux&&!P.config('?bmBarrierNatural=0').path);
assert(P.config('?bmBarrierNatural=1').aux&&!P.config('?bmBarrierNatural=1').combat);
assert(!P.config('?bmMagicLab=1').natural&&!P.config('?bmProjectileLab=1').path);
const target={roomId:3};
const seed=Array.from({length:100},(_,i)=>i).find(i=>P.roll(`${i}:barrier-reward:3`)<.25),budget=new P.Budget(null,[],seed);
const slot=budget.propose(target);assert(slot);assert.equal(budget.reward,null);budget.commit(slot,target);assert.equal(budget.report().reward.type,slot.type);assert.equal(budget.propose({roomId:4}),null);
const cases=[];
for(const rooms of [12,30,40])for(const seed of [1,3,4,8,12,14,51,137,2026]){
 const c=load(seed,rooms),start=Date.now();const row=vm.runInContext(`(()=>{let manager;const orig=PuzzleAgentsManager.prototype.populatePuzzlesEtapas;PuzzleAgentsManager.prototype.populatePuzzlesEtapas=function*(){manager=this;yield* orig.call(this);};
 const normal=[];const powers=CommonsFactory.prototype.posicionarPoderes;CommonsFactory.prototype.posicionarPoderes=function(room,level,skip){normal.push({roomId:room.roomId,level,skip:skip??null,hub:room.tag?.auxiliar==='Hub'});return powers.call(this,room,level,skip);};
 gerenciador.criarNovaDungeon(${({12:1,30:4,40:5})[rooms]});const graph=gerenciador.dungeonGenerator.graph,stage=gerenciador.estagios[0],regions=BarrierPuzzleRuntime.regions(stage.mapa),aux=BarrierPuzzleAgent.current.report(),pass=BarrierPathAgent.current.report(),policy=manager.bmBarrierBudget.report(),all=[...aux.rooms,...pass.rooms];
 if(graph.nodes.length!==${rooms}||!manager.bmBarrierBudget||!BarrierPuzzleCombat.enabled())throw Error('default mode');
 if(policy.tickets.length!==aux.rooms.length+aux.fallbacks.length+pass.rooms.length)throw Error('ticket accounting '+JSON.stringify({policy,aux,pass}));
 if(policy.tickets.filter(t=>t.outcome==='path').length!==pass.rooms.length||pass.attempts.length>4)throw Error('allocation budget');
 if(all.length!==regions.length||new Set(all.map(r=>r.roomId)).size!==all.length)throw Error('region accounting');
 for(const r of regions){const room=graph.nodes.find(n=>n.roomId===r.roomId),b=room.bmBarrier,degree=graph.getNeighbors(room).length;if(degree!==(r.path?2:1)||room.tag.tipo==='hub'||!b.combat||b.level===1&&b.combat.spawnCount!==0)throw Error('eligibility/combat '+JSON.stringify(b.combat));if(r.path&&(!r.state.persistentPath||!b.persistence.certified))throw Error('persistence');if(!r.path&&!room.tag.collectible)throw Error('primary');}
 for(const t of policy.tickets.filter(t=>t.outcome==='path')){const donor=graph.nodes.find(r=>r.roomId===t.donorId);if(!donor.tag.collectible||donor.tag.auxiliar==='BarrierPuzzleAgent')throw Error('donor');}
 const bonuses=all.filter(r=>r.reward),skips=normal.filter(r=>r.skip!==null);if(bonuses.length!==Number(!!policy.reward)||skips.length||policy.reward&&bonuses[0].roomId!==policy.reward.roomId)throw Error('life budget '+JSON.stringify({policy,skips,bonuses}));if(policy.reward){const r=regions.find(r=>r.roomId===policy.reward.roomId);if(r.bonus?.props?.modelo!==policy.reward.type||!stage.sprites.includes(r.bonus))throw Error('native bonus mismatch');}
 return {policy,aux:aux.rooms,auxRefusals:aux.fallbacks,path:pass.rooms,pathAttempts:pass.attempts,normal};})()`,c,{timeout:120000});cases.push({seed,rooms,ms:Date.now()-start,...JSON.parse(JSON.stringify(row))});process.stderr.write(`OK ${seed}/${rooms} ${cases.at(-1).aux.length}A ${cases.at(-1).path.length}P\n`);
}
assert(cases.some(c=>c.aux.length));assert(cases.some(c=>c.path.length));
const stats=[12,30,40].map(rooms=>{const a=cases.filter(c=>c.rooms===rooms),sum=f=>a.reduce((s,c)=>s+f(c),0);return {rooms,dungeons:a.length,tickets:sum(c=>c.policy.tickets.length),pathRequested:sum(c=>c.policy.tickets.filter(t=>t.requested).length),auxMounted:sum(c=>c.aux.length),pathMounted:sum(c=>c.path.length),auxRefusals:sum(c=>c.auxRefusals.length),rewardAttempts:sum(c=>c.policy.rewardAttempts.length),rewards:sum(c=>Number(!!c.policy.reward)),meanMs:Math.round(sum(c=>c.ms)/a.length),maxMs:Math.max(...a.map(c=>c.ms))};});
console.log(JSON.stringify({passed:true,settings:P.settings,stats,cases},null,2));
