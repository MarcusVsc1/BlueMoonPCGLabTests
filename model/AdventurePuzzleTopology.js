/* Read-only structural analysis of phase maps; no HUD or runtime dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleTopology=api;})(globalThis,function(){
'use strict';
const key=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`;
function prepare(g){
 if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges))throw Error('Grafo de fase invalido');
 const ids=g.nodes.map(n=>n.id).sort((a,b)=>a-b),set=new Set(ids);
 if(ids.some(id=>!Number.isSafeInteger(id)||id<0)||set.size!==ids.length||!set.has(g.entry)||!set.has(g.exit))throw Error('Nos ou extremos invalidos');
 const adj=new Map(ids.map(id=>[id,[]])),seen=new Set(),edges=[];
 for(const {a,b} of g.edges){const k=key(a,b);if(!set.has(a)||!set.has(b)||a===b||seen.has(k))throw Error('Aresta invalida ou duplicada');seen.add(k);edges.push({a:Math.min(a,b),b:Math.max(a,b),key:k});adj.get(a).push([b,k]);adj.get(b).push([a,k]);}
 edges.sort((a,b)=>a.a-b.a||a.b-b.b);
 const p={ids,set,adj,edges,seen,entry:g.entry,exit:g.exit};
 if(reach(p).length!==ids.length)throw Error('Grafo desconectado');return p;
}
function reach(p,{blockedEdges=[],blockedMaps=[],start=p.entry}={}){
 const blocked=new Set(blockedEdges),maps=new Set(blockedMaps);if(!p.set.has(start))throw Error('Origem invalida');
 for(const k of blocked)if(!p.seen.has(k))throw Error('Aresta bloqueada inexistente');for(const id of maps)if(!p.set.has(id))throw Error('Mapa bloqueado inexistente');
 if(maps.has(start))return [];const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++)for(const [n,k] of p.adj.get(q[i]))if(!seen.has(n)&&!maps.has(n)&&!blocked.has(k)){seen.add(n);q.push(n);}return q.sort((a,b)=>a-b);
}
function partition(p,options){const reachable=reach(p,options),set=new Set(reachable);return {reachable,unreachable:p.ids.filter(id=>!set.has(id)),exitReachable:set.has(p.exit)};}
function evaluate(g,options={}){return partition(prepare(g),options);}
function analyze(g){const p=prepare(g);const edges=p.edges.map(e=>{const r=partition(p,{blockedEdges:[e.key]});return {...e,bridge:r.unreachable.length>0,mandatoryForExit:!r.exitReachable,...r};});
 const maps=p.ids.filter(id=>id!==p.entry).map(id=>{const r=partition(p,{blockedMaps:[id]});return {id,disconnectsOtherMaps:r.unreachable.some(n=>n!==id),mandatoryForExit:!r.exitReachable,independentlyOptional:r.exitReachable&&r.unreachable.length===1,...r};});
 return {entry:p.entry,exit:p.exit,count:p.ids.length,cycleRank:p.edges.length-p.ids.length+1,edges,maps};}
// Enumerate inclusion-minimal cuts of size one or two for a chosen target.
// A bounded search, not a claim to enumerate all cuts of larger graphs.
function cuts(g,target=g.exit,maxSize=2){const p=prepare(g);if(!p.set.has(target)||target===p.entry||![1,2].includes(maxSize))throw Error('Alvo ou limite invalido');const out=[],single=new Set();
 function check(es){const keys=es.map(e=>e.key),r=partition(p,{blockedEdges:keys});if(r.reachable.includes(target))return false;out.push({target,edges:es.map(e=>({...e})),...r});return true;}
 for(const e of p.edges)if(check([e]))single.add(e.key);
 if(maxSize===2)for(let i=0;i<p.edges.length;i++)for(let j=i+1;j<p.edges.length;j++){const a=p.edges[i],b=p.edges[j];if(!single.has(a.key)&&!single.has(b.key))check([a,b]);}
 return out;
}
return Object.freeze({key,evaluate,analyze,cuts});
});
