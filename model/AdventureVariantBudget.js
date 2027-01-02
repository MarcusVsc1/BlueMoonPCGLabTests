/* Variant-aware encounter cost and deterministic selection over safe, placed slots. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureVariantBudget=api;})(globalThis,function(){
'use strict';
const costs=Object.freeze({'morcego-aceleracao':6,'diabinho-investida':8,'caveira-retorno':11,'ogro-impacto':14,'escudeiro-contraataque':8,'necromante-reanimacao':13,'slime-gosma':12});
const config=Object.freeze({eliteOptionalAllowance:2,costs});
function limit(plan,classification){const t=plan?.budget?.target;if(!Number.isSafeInteger(t)||t<0)return null;return t+(classification==='elite'?config.eliteOptionalAllowance:0);}
function eligible(plan,variant){const max=limit(plan,variant?.classification),cost=costs[variant?.id??variant?.variantId];return max!==null&&Number.isSafeInteger(cost)&&cost<=max;}
function reconcile(plan,decorated,deployment){
 if(!plan||!deployment)return null;
 const max=limit(plan,deployment.classification),cost=costs[deployment.variantId];
 if(!eligible(plan,deployment))throw Error('Variante acima do orçamento: '+deployment.variantId);
 if(!['elite','common'].includes(deployment.classification)||deployment.classification==='elite'&&!deployment.optional)throw Error('Classificação de variante incompatível');
 const entries=decorated.slice().sort((a,b)=>a.slot-b.slot);if(entries.length>12||entries.some(e=>!Number.isInteger(e.slot)||!Number.isSafeInteger(e.cost)||e.cost<=0)||new Set(entries.map(e=>e.slot)).size!==entries.length)throw Error('Elenco inválido');
 const v=entries.filter(e=>e.variantId);if(v.length!==1||v[0].slot!==deployment.slot||v[0].variantId!==deployment.variantId||v[0].kind!==deployment.kind||v[0].variantClassification!==deployment.classification)throw Error('Variante planejada ausente');
 const special=v[0], priced=entries.map(e=>e===special?Object.freeze({...e,baseCost:e.cost,cost}):e), allies=priced.filter(e=>e.slot!==special.slot), elite=priced.find(e=>e.slot===special.slot);
 const instances=plan.budget.spatialTactics?.selected?.pairs||[];
 const score=roster=>{const slots=new Set(roster.map(e=>e.slot));return [roster.reduce((n,e)=>n+e.cost,0),instances.filter(p=>p.instances?.some(i=>i.close&&slots.has(i.aSlot)&&slots.has(i.bSlot))).length,new Set(roster.map(e=>e.kind)).size,roster.length];};
 let best=null,bestScore=null;for(let mask=0;mask<2**allies.length;mask++){const r=[elite,...allies.filter((e,i)=>mask&(1<<i))].sort((a,b)=>a.slot-b.slot),s=score(r);if(s[0]>max)continue;const better=!bestScore||s.some((x,i)=>x>bestScore[i]&&s.slice(0,i).every((y,j)=>y===bestScore[j]));if(better){best=r;bestScore=s;}}
 if(!best)throw Error('Elenco sem solução');const keep=new Set(best.map(e=>e.slot)),removed=entries.filter(e=>!keep.has(e.slot)).map(e=>Object.freeze({slot:e.slot,kind:e.kind,cost:e.cost}));
 const nominal=entries.reduce((n,e)=>n+e.cost,0),pricedBefore=priced.reduce((n,e)=>n+e.cost,0),spent=bestScore[0];
 const diagnostic=Object.freeze({variantId:deployment.variantId,classification:deployment.classification,baseTarget:plan.budget.target,allowance:max-plan.budget.target,target:max,nominalCost:nominal,pricedBefore,spent,removed:Object.freeze(removed),originalCount:entries.length,finalCount:best.length,baseVariantCost:special.cost,variantCost:cost,preservedSpatialPairs:bestScore[1]});
 // Original placement/refusal statistics stay on the original plan; this is a separate effective encounter.
 const budget=Object.freeze({target:max,planned:spent,spent,unallocated:max-spent,unplaced:0,remaining:max-spent,cap:plan.budget.cap,difficulty:plan.budget.difficulty,variantBudget:diagnostic});
 // Keep native spawn ordering (cost order of original placement), not subset search order.
 const bySlot=new Map(best.map(e=>[e.slot,e]));return Object.freeze({enemies:Object.freeze(decorated.filter(e=>keep.has(e.slot)).map(e=>bySlot.get(e.slot))),budget,diagnostic});
}
return Object.freeze({config,eligible,reconcile});
});
