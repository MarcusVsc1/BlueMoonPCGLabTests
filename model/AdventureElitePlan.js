/* Phase-local elite policy. Planning only: no spawn, loot, combat or geometry mutations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureElitePlan=api;})(globalThis,function(){
'use strict';
const catalog=Object.freeze([
 {id:'caveira-retorno',kind:'caveira',eliteFrom:1,commonFrom:3,mechanic:'self-reassembly'},
 {id:'morcego-aceleracao',kind:'morcego',eliteFrom:1,commonFrom:3,mechanic:'speed-burst'},
 {id:'diabinho-investida',kind:'diabinho',eliteFrom:1,commonFrom:3,mechanic:'telegraphed-charge'},
 {id:'ogro-impacto',kind:'ogro',eliteFrom:2,commonFrom:4,mechanic:'area-impact'},
 {id:'escudeiro-contraataque',kind:'escudeiro',eliteFrom:2,commonFrom:4,mechanic:'block-counter'},
 {id:'necromante-reanimacao',kind:'necromante',eliteFrom:3,commonFrom:5,mechanic:'corpse-reanimation'},
 {id:'slime-gosma',kind:'slime',eliteFrom:3,commonFrom:5,mechanic:'hop-shot'}
].map(Object.freeze));
const config=Object.freeze({maxEliteMaps:1,corpseLifetime:8,maxReanimationsPerCorpse:1,maxSelfReassemblies:1,reanimatedRewards:false,summonedRewards:false});
const phaseValid=phase=>Number.isInteger(phase)&&phase>=1;
function classification(id,phase){const v=catalog.find(x=>x.id===id);if(!v||!phaseValid(phase))throw new RangeError('Variante/fase inválida');return phase<v.eliteFrom?'unavailable':phase<v.commonFrom?'elite':'common';}
function available(phase){if(!phaseValid(phase))throw new RangeError('Fase inválida');return Object.freeze(catalog.map(v=>Object.freeze({...v,classification:classification(v.id,phase)})));}
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function topology(g){if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||!g.nodes.length)return null;const ids=new Set(g.nodes.map(n=>n.id));if(ids.size!==g.nodes.length||!ids.has(g.entry)||!ids.has(g.exit)||g.entry===g.exit||g.nodes.some(n=>!Number.isInteger(n.id))||g.edges.some(e=>!ids.has(e.a)||!ids.has(e.b)||e.a===e.b))return null;const adjacency=new Map([...ids].map(id=>[id,[]]));for(const {a,b} of g.edges){adjacency.get(a).push(b);adjacency.get(b).push(a);}return adjacency;}
function reachable(adj,entry,removed=null){const seen=new Set();if(entry===removed)return seen;const todo=[entry];seen.add(entry);for(let i=0;i<todo.length;i++)for(const n of adj.get(todo[i])||[])if(n!==removed&&!seen.has(n)){seen.add(n);todo.push(n);}return seen;}
function plan(g,{seed='0',phase=1}={}){const variants=available(phase),elite=variants.filter(v=>v.classification==='elite'),common=variants.filter(v=>v.classification==='common');const adj=topology(g);let candidates=[],refusals=[],selected=null,reason;
 if(!adj||reachable(adj,g.entry).size!==adj.size)reason='no-valid-graph';else{
  for(const n of [...g.nodes].sort((a,b)=>a.id-b.id)){if(n.role!=='optional'||n.id===g.entry||n.id===g.exit||n.type==='boss'||n.role==='boss')continue;const seen=reachable(adj,g.entry,n.id);if(!seen.has(g.exit)){refusals.push({mapId:n.id,reason:'blocks-exit'});continue;}if(seen.size!==adj.size-1){refusals.push({mapId:n.id,reason:'blocks-other-maps'});continue;}candidates.push(n.id);}
  if(!elite.length)reason='no-elite-variants';else if(!candidates.length)reason='no-safe-optional-map';else{const base=`${seed}:elite-policy-v1:phase:${phase}`,mapId=candidates[hash(base+':map')%candidates.length],variant=elite[hash(base+':variant')%elite.length];selected=Object.freeze({mapId,variantId:variant.id,kind:variant.kind,classification:'elite',encounterId:`phase:${phase}:map:${mapId}:elite:${variant.id}`,optional:true});reason='planned';}
 }
 return Object.freeze({schemaVersion:1,phase,mode:'planning-only',reason,selected,candidates:Object.freeze(candidates),refusals:Object.freeze(refusals.map(Object.freeze)),eliteVariants:Object.freeze(elite.map(v=>v.id)),commonVariants:Object.freeze(common.map(v=>v.id))});}
return Object.freeze({catalog,config,classification,available,plan});
});
