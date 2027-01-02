/* Boundary between offline certified obstacle drafts and phase packages.
 * The receiver replays the selected overlay on the transmitted native base.
 * Refused alternatives are diagnostic, not a proof of optimal selection. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(n=>c?require('./'+n):root['BM'+n]);if(c)module.exports=api;else root.BMAdventureObstaclePackage=api;})(globalThis,function(get){'use strict';
const ck=(v,m)=>{if(!v)throw Error('Joint package: '+m);},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const overlayFields=['environment','keyDoor','lever'],baseFields=['phaseId','seed','graph','identityPlan','spatialLayout','puzzles','elitePlan','variantDeployment','maps'];
 const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>own(o,k));
 function skillMinimum(pkg){
   const D=get('AdventureFunctionalDependencies');
   return get('AdventureSkillOfferPolicy').canMeetMinimum(pkg.phaseId,pkg.puzzles.registry.entries,D.bindings(pkg));
 }
 function input(cfg){ck(['policy','functional'].includes(cfg.jointMode)&&[2,3].includes(cfg.puzzleBudget)&&!cfg.lavaMode&&!cfg.keyDoorMode&&!cfg.leverMode,'mode');return {seed:cfg.seed,budget:cfg.puzzleBudget,phaseId:cfg.phase??0};}
 // skip: another valid distribution of the functional elements over the same base; null when there is none left.
 function create(cfg,baseFor,skip=0){
  const q=input(cfg),bases=new Map(),base=n=>{if(!bases.has(n))bases.set(n,baseFor(n));return bases.get(n);};
  let fallback=null;
  if(cfg.jointMode==='functional'){
   const native=base(q.budget),{overlays,...joint}=get('AdventureFunctionalSelection').select(q,native,skip);
   if(overlays)return Object.freeze({...native,...overlays,joint:Object.freeze(joint)});
   if(skip)return null;
   fallback={policy:joint.policy,attempts:joint.attempts};
  }
   const {policy,draft:d}=get('AdventureObstacleSelectionPolicy').select(q,base,skillMinimum);
  return Object.freeze({...d.base,...d.overlays,joint:Object.freeze({policy,selected:d.selected,
   ledger:d.ledger,proof:d.proof,attempts:d.attempts,...(fallback?{functionalFallback:fallback}:{})})});
 }
function unpack(pkg){const base=Object.fromEntries(baseFields.map(k=>[k,pkg[k]])),overlays=Object.fromEntries(overlayFields.filter(k=>own(pkg,k)).map(k=>[k,pkg[k]])),{policy,selected,ledger,proof,attempts}=pkg.joint;return {policy,draft:{status:'joint-draft',seed:pkg.seed,selected,base,overlays,ledger,proof,attempts}};}
 function validate(pkg,cfg){const q=input(cfg),policy=get('AdventureObstacleSelectionPolicy').policy(q),B=get('AdventureObstacleBudgetPlan'),J=get('AdventureObstacleJointPlan'),m=pkg.joint;
   ck(skillMinimum(pkg),'skill-offer-minimum');
  const {draft:d}=unpack(pkg);
  if(cfg.jointMode==='functional'){
   const F=get('AdventureFunctionalSelection');
   if(m.policy?.version===F.version)return F.validate(q,d.base,pkg);
   ck(F.validateFallback(q,m.functionalFallback),'functional fallback diagnostics');
   // Diagnostics can be replayed only when the fallback retained the original native budget.
   if(m.ledger?.localLimit===q.budget){
    const replay=F.select(q,d.base);
    ck(!replay.selected&&same(replay.attempts,m.functionalFallback.attempts),'functional fallback not justified');
   }
  }
  ck(exact(m,['policy','selected','ledger','proof','attempts',...(cfg.jointMode==='functional'?['functionalFallback']:[])])&&same(m.policy,policy),'policy metadata');ck(Array.isArray(m.attempts)&&m.attempts.length>0&&m.attempts.length<=policy.order.length,'attempt count');
 for(let i=0;i<m.attempts.length;i++){const a=m.attempts[i],ids=policy.order[i],limit=q.budget-ids.reduce((n,k)=>n+B.catalog[k].cost,0),last=i===m.attempts.length-1;ck(a&&same(a.ids,ids)&&a.localLimit===limit,'attempt prefix');ck(last?exact(a,['ids','status','reason','localLimit'])&&a.status==='planned'&&a.reason===null:exact(a,['ids','status','reason','localLimit','detail'])&&a.status==='refused'&&typeof a.reason==='string'&&a.reason.length>0&&a.detail&&typeof a.detail==='object'&&!Array.isArray(a.detail),'attempt status');}
  ck(same(m.selected,m.attempts.at(-1).ids),'selected order');const fields=m.selected.map(k=>({lava:'environment','key-door':'keyDoor',lever:'lever'})[B.catalog[k].family]);ck(exact(pkg,[...baseFields,...fields,'joint']),'overlay fields');const limit=q.budget-m.selected.reduce((n,k)=>n+B.catalog[k].cost,0);B.checkBase(d.base,q.seed,limit);const replay=J.select({seed:q.seed,budget:q.budget,order:[m.selected]},n=>{ck(n===limit,'selected overlay refused');return d.base;});ck(same(replay.selected,m.selected)&&same(replay.ledger,m.ledger)&&same(replay.overlays,d.overlays)&&same(replay.proof,m.proof),'selected certificate mismatch');return true;
}
return Object.freeze({create,validate,unpack});});
