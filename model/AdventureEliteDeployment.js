/* Phase-local variant deployment. No new enemies, terrain edits, shared RNG or stat balancing. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureElitePlan'):root.BMAdventureElitePlan,common?require('./AdventureCampaign'):root.BMAdventureCampaign);if(common)module.exports=api;else root.BMAdventureEliteDeployment=api;})(globalThis,function(Policy,Campaign){
'use strict';
const config=Object.freeze({commonChance:0.25,maxCommonPerMap:1});
function hash(key){let h=2166136261;for(const c of String(key)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function plan(graph,{seed='0',phase=1,roster=()=>[],canDeploy=()=>true}={}){
 const policy=Policy.plan(graph,{seed,phase}),variants=Policy.available(phase),byKind=new Map(variants.map(v=>[v.kind,v])),base=`${seed}:phase:${phase}:variant-deployment-v1`;
 const rows=new Map(),refusals=[],pairs=[];
 if(!graph||policy.reason==='no-valid-graph')return Object.freeze({phase,reason:policy.reason,selected:null,deployments:Object.freeze([]),refusals:Object.freeze([])});
 const candidates=new Set(policy.candidates);
 for(const n of [...graph.nodes].sort((a,b)=>a.id-b.id)){
  if(n.id===graph.entry||n.role==='boss'||n.type==='boss')continue;
  const entries=(roster(n.id)||[]).filter(e=>Number.isInteger(e.slot)&&!e.variantId).slice().sort((a,b)=>a.slot-b.slot);
  rows.set(n.id,entries);
  if(!candidates.has(n.id))continue;
  for(const v of variants.filter(v=>v.classification==='elite')){
   if(!canDeploy(n.id,v)){refusals.push({mapId:n.id,variantId:v.id,reason:'variant-cost-exceeds-budget'});continue;}
   const eligible=entries.filter(e=>e.kind===v.kind);
   if(!eligible.length){refusals.push({mapId:n.id,variantId:v.id,reason:'species-not-placed'});continue;}
   const slot=eligible[hash(`${base}:${n.id}:${v.id}:slot`)%eligible.length].slot;
   pairs.push({mapId:n.id,variantId:v.id,kind:v.kind,classification:'elite',slot,optional:true,encounterId:`phase:${phase}:map:${n.id}:elite:${v.id}`});
  }
 }
 // Keep the original plan if it is realizable; otherwise select from feasible pairs.
 const preferred=policy.selected&&pairs.find(p=>p.mapId===policy.selected.mapId&&p.variantId===policy.selected.variantId);
 const selected=preferred??(pairs.length?pairs[hash(base+':fallback')%pairs.length]:null),deployments=selected?[selected]:[];
 // A phase may have more than one, each on a map of its own.
 while(deployments.length<Campaign.growthOf(phase-1).eliteMaps){const rest=pairs.filter(p=>deployments.every(d=>d.mapId!==p.mapId));if(!rest.length)break;deployments.push(rest[hash(`${base}:elite:${deployments.length+1}`)%rest.length]);}
 const elites=new Set(deployments.map(d=>d.mapId));
 for(const [mapId,entries] of rows){
  if(elites.has(mapId))continue;
  const possible=entries.filter(e=>byKind.get(e.kind)?.classification==='common'&&canDeploy(mapId,byKind.get(e.kind))&&hash(`${base}:${mapId}:${e.slot}:common`)/4294967296<config.commonChance);
  if(!possible.length)continue;
  const e=possible[hash(`${base}:${mapId}:common-slot`)%possible.length],v=byKind.get(e.kind);
  deployments.push({mapId,variantId:v.id,kind:v.kind,classification:'common',slot:e.slot,optional:false,encounterId:`phase:${phase}:map:${mapId}:common:${v.id}:${e.slot}`});
 }
 return Object.freeze({phase,reason:selected?'selected':policy.reason==='planned'?'no-compatible-roster':policy.reason,selected:selected?Object.freeze(selected):null,deployments:Object.freeze(deployments.map(Object.freeze)),refusals:Object.freeze(refusals.map(Object.freeze))});
}
function decorate(entries,deployment,mapId){const d=deployment?.deployments.find(v=>v.mapId===mapId);if(!d)return entries;return entries.map(e=>e.slot===d.slot&&e.kind===d.kind?{...e,variantId:d.variantId,variantClassification:d.classification,variantEncounterId:d.encounterId}:e);}
// Stable ultimate reward identity; existing progression, loot and death transaction remain authoritative.
function markReward(e,p){if(p?.variantEncounterId&&e?._bmAdventureVariant===p.variantId&&e._bmAdventureVariantClassification===p.variantClassification)e._bmAdventureUltimateRewardId=p.variantEncounterId;}
return Object.freeze({config,plan,decorate,markReward});
});
