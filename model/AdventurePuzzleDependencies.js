/* Phase-level progression validation. Puzzles are permanent, non-consuming unlocks.
 * Geometry, solver feasibility, rewards and runtime registration belong to later layers. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventurePuzzleTopology'):root.BMAdventurePuzzleTopology);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleDependencies=api;})(globalThis,function(T){
'use strict';
function prepare(g,plan){
 const topology=T.analyze(g),maps=new Set(g.nodes.map(n=>n.id)),edges=new Set(topology.edges.map(e=>e.key));
 if(!Array.isArray(plan))throw Error('Plano de puzzles invalido');
 const ids=new Set(),puzzles=[];const validId=id=>typeof id==='string'&&id.trim().length>0;
 for(const p of plan){if(!p||!validId(p.id)||ids.has(p.id)||!maps.has(p.map)||typeof p.mandatory!=='boolean'||!Array.isArray(p.requires)||!Array.isArray(p.gates)||p.requires.some(x=>!validId(x))||p.gates.some(x=>!edges.has(x))||new Set(p.requires).size!==p.requires.length||new Set(p.gates).size!==p.gates.length)throw Error('Contrato de dependencia invalido: '+p?.id);ids.add(p.id);puzzles.push({id:p.id,map:p.map,mandatory:p.mandatory,requires:[...p.requires].sort(),gates:[...p.gates].sort()});}
 for(const p of puzzles)if(p.requires.some(x=>!ids.has(x)))throw Error('Dependencia inexistente: '+p.id);
 puzzles.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return {g,puzzles};
}
// Every gate requires ALL its owners to have completed their puzzles. Traversal is reciprocal.
function blocked(puzzles,solved){return [...new Set(puzzles.filter(p=>!solved.has(p.id)).flatMap(p=>p.gates))].sort();}
function closure({g,puzzles},excluded=new Set()){
 const solved=new Set(),rounds=[];let reach;
 while(true){reach=T.evaluate(g,{blockedEdges:blocked(puzzles,solved)});const accessible=new Set(reach.reachable);
  const available=puzzles.filter(p=>!excluded.has(p.id)&&!solved.has(p.id)&&accessible.has(p.map)&&p.requires.every(x=>solved.has(x)));
  if(!available.length)break;rounds.push({reachable:reach.reachable,completed:available.map(p=>p.id)});for(const p of available)solved.add(p.id);
 }
 return {completed:[...solved].sort(),reachable:reach.reachable,unreachable:reach.unreachable,exitReachable:reach.exitReachable,blockedEdges:blocked(puzzles,solved),rounds};
}
function validate(g,plan){const prepared=prepare(g,plan),{puzzles}=prepared,all=closure(prepared),mandatory=puzzles.filter(p=>p.mandatory),optional=puzzles.filter(p=>!p.mandatory),withoutOptional=closure(prepared,new Set(optional.map(p=>p.id))),issues=[];
 if(!all.exitReachable)issues.push({code:'exit-unreachable'});
 for(const p of puzzles)if(!all.completed.includes(p.id))issues.push({code:'puzzle-unreachable',id:p.id});
 if(!withoutOptional.exitReachable)issues.push({code:'optional-blocks-exit'});
 for(const p of mandatory)if(!withoutOptional.completed.includes(p.id))issues.push({code:'mandatory-needs-optional',id:p.id});
 const necessity=mandatory.map(p=>{const r=closure(prepared,new Set([p.id]));if(r.exitReachable)issues.push({code:'mandatory-bypass',id:p.id});return {id:p.id,exitReachableWithout:r.exitReachable,reachableWithout:r.reachable};});
 return {valid:issues.length===0,issues,all,withoutOptional,necessity};
}
return Object.freeze({validate});
});
