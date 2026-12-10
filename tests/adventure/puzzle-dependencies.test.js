'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const G=require('../../model/AdventureMapGraph'),T=require('../../model/AdventurePuzzleTopology'),D=require('../../model/AdventurePuzzleDependencies');
const graph=(n,links,exit=n-1)=>({entry:0,exit,nodes:Array.from({length:n},(_,id)=>({id})),edges:links.map(([a,b])=>({a,b}))});
const puzzle=(id,map,gates=[],mandatory=true,requires=[])=>({id,map,gates,mandatory,requires});
// Independent explicit exploration of (position, completion bitmask), not a fixed-point algorithm.
function oracle(g,plan,excluded=[]){const queue=[[g.entry,0]],seen=new Set(),completed=new Set(),maps=new Set();const skip=new Set(excluded);let exitReachable=false;
 for(let i=0;i<queue.length;i++){const [at,mask]=queue[i],k=at+':'+mask;if(seen.has(k))continue;seen.add(k);maps.add(at);if(at===g.exit)exitReachable=true;
  const has=id=>!!(mask&(1<<plan.findIndex(p=>p.id===id)));
  for(let j=0;j<plan.length;j++){const p=plan[j];if(mask&(1<<j))completed.add(p.id);else if(p.map===at&&!skip.has(p.id)&&p.requires.every(has))queue.push([at,mask|(1<<j)]);}
  for(const e of g.edges){const n=e.a===at?e.b:e.b===at?e.a:null;if(n===null)continue;const key=[e.a,e.b].sort((a,b)=>a-b).join(':');if(plan.every(p=>!p.gates.includes(key)||has(p.id)))queue.push([n,mask]);}
 }
 return {completed:[...completed].sort(),reachable:[...maps].sort((a,b)=>a-b),exitReachable};
}
function compare(g,plan){const r=D.validate(g,plan),check=(actual,excluded)=>{const expected=oracle(g,plan,excluded);for(const k of Object.keys(expected))assert.deepEqual(actual[k],expected[k]);};check(r.all,[]);check(r.withoutOptional,plan.filter(p=>!p.mandatory).map(p=>p.id));for(const n of r.necessity)assert.equal(n.exitReachableWithout,oracle(g,plan,[n.id]).exitReachable);return r;}
function fixtures(){const g=graph(5,[[0,1],[1,2],[1,3],[3,2],[1,4]],2),a=puzzle('A',1,['1:2','2:3']),b=puzzle('B',4,[],false,['A']);
 const codes=(plan,code)=>{const r=compare(g,plan);assert(!r.valid);assert(r.issues.some(x=>x.code===code),JSON.stringify(r.issues));};
 assert(compare(g,[a,b]).valid);codes([{...a,gates:['1:2']},b],'mandatory-bypass');codes([{...a,map:2}],'puzzle-unreachable');codes([{...a,requires:['B']},b],'puzzle-unreachable');codes([{...a,requires:['B']},{...b,requires:[]}],'mandatory-needs-optional');codes([{...a,mandatory:false}],'optional-blocks-exit');
 assert(compare(g,[puzzle('local',4,[],false)]).valid);assert(compare(g,[puzzle('side',1,['1:4'],false)]).valid);assert(compare(g,[]).valid);
 // Two mandatory puzzles sharing gates (AND), both accessible; and ordered prerequisite.
 assert(compare(g,[a,puzzle('C',3,a.gates,true,['A'])]).valid);
 codes([a,puzzle('C',2,a.gates,true,['A'])],'exit-unreachable');
 assert.throws(()=>D.validate(g,[a,a]),/invalido/);assert.throws(()=>D.validate(g,[{...a,requires:['missing']}]),/inexistente/);assert.throws(()=>D.validate(g,[{...a,gates:['0:4']}]),/invalido/);
 const triple=graph(5,[[0,1],[0,2],[0,3],[1,4],[2,4],[3,4]],4);assert(compare(triple,[puzzle('triple',1,['1:4','2:4','3:4'])]).valid);assert(!compare(triple,[puzzle('triple',1,['1:4','2:4'])]).valid);
}
// Test-only plans derived from real topological cuts; not a gameplay lottery.
function candidates(g){return T.cuts(g).map(c=>({cut:c.edges.map(e=>e.key),origin:c.reachable.find(id=>id!==g.entry)??g.entry}));}
function unit(){fixtures();let graphs=0,cyclic=0,valid=0,bypass=0,selfLock=0,optional=0,dependency=0,double=0;for(let seed=0;seed<512;seed++)for(const mode of ['diverse','legacy']){const g=G.generate(seed,mode),before=JSON.stringify(g);graphs++;cyclic+=g.cycleRank>0;
 for(const c of candidates(g)){const a=puzzle('mandatory',c.origin,c.cut),b=puzzle('reward',g.nodes.find(n=>n.role==='optional').id,[],false,['mandatory']),plan=[a,b];const snapshot=JSON.stringify(plan),r=compare(g,plan);assert(r.valid);valid++;optional++;double+=c.cut.length===2;assert.deepEqual(r,D.validate({...g,nodes:[...g.nodes].reverse(),edges:[...g.edges].reverse()},[b,a]));assert.equal(JSON.stringify(plan),snapshot);
  const lock=compare(g,[{...a,map:g.exit},b]);assert(!lock.valid&&lock.issues.some(x=>x.code==='puzzle-unreachable'));selfLock++;
  const circular=compare(g,[{...a,requires:['reward']},b]);assert(!circular.valid&&circular.issues.some(x=>x.code==='exit-unreachable'));dependency++;
  if(c.cut.length===2){const loose=compare(g,[{...a,gates:c.cut.slice(0,1)},b]);assert(!loose.valid&&loose.issues.some(x=>x.code==='mandatory-bypass'));bypass++;}
 }assert.equal(JSON.stringify(g),before);}
 return {graphs,cyclic,valid,optional,double,selfLock,dependency,bypass,explicitStateOracle:true,fixtures:true};}
function native(root){const load=require('../core/game-loader').createLoader(root),examples=[];for(let seed=1;seed<=24;seed++){const ctx=load(seed,12,true,'bmAdventureRoom=empty&bmAdventureBudget=tactical&bmAdventureVariantBudget=balanced');const g=JSON.parse(JSON.stringify(vm.runInContext('BMAdventureMode.start(cena1);BMAdventurePhases.status(cena1).graph',ctx)));const cuts=candidates(g),c=cuts.find(c=>c.cut.length===2)||cuts[0];assert(c);const plan=[puzzle('mandatory',c.origin,c.cut),puzzle('reward',g.nodes.find(n=>n.role==='optional').id,[],false,['mandatory'])];const r=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const g=BMAdventurePhases.status(cena1).graph,before=JSON.stringify(g),plan=${JSON.stringify(plan)},r=BMAdventurePuzzleDependencies.validate(g,plan),bad=BMAdventurePuzzleDependencies.validate(g,[{...plan[0],map:g.exit},plan[1]]);if(JSON.stringify(BMAdventurePhases.status(cena1).graph)!==before)throw Error('grafo alterado');return {r,bad};})()`,ctx)));assert.deepEqual(r.r,compare(g,plan));assert(r.r.valid&&!r.bad.valid);examples.push({seed,maps:g.nodes.length,cycles:g.cycleRank,gateEdges:c.cut,solutionMap:c.origin,optionalMap:plan[1].map,rounds:r.r.all.rounds,exitWithoutOptional:r.r.withoutOptional.exitReachable,exitWithoutMandatory:r.r.necessity[0].exitReachableWithout});}return {seeds:examples.length,examples};}
if(require.main===module){const r={unit:unit()};if(!process.argv.includes('--unit'))r.native=native(path.resolve(__dirname,'../..'));console.log(JSON.stringify(r,null,2));}module.exports={unit,native};
