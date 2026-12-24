/* Um equipamento por categoria. Dados de teste, sem efeitos sobre combate. */
(function(root,factory){const commonJS=typeof module==='object'&&module.exports;const api=factory(commonJS?()=>require('./AdventureMana'):()=>root.BMAdventureMana,commonJS?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview);if(commonJS)module.exports=api;else root.BMAdventureEquipment=api;})(globalThis,function(getMana,getAttributes){
 'use strict';
 const slots=Object.freeze(['sword','body','boots','bracelet']);
 const labels=Object.freeze({sword:'Espada',body:'Tronco',boots:'Botas',bracelet:'Bracelete'});
 const stats=Object.freeze({physicalAttack:'Ataque físico',magicAttack:'Ataque mágico',physicalDefense:'Defesa',hp:'Vida máxima',maxMana:'Mana máxima',movementSpeed:'Velocidade',attackSpeed:'Destreza',cooldownReduction:'Redução de recarga'});
 const percent=Object.freeze(['movementSpeed','attackSpeed','cooldownReduction']);
 const item=(id,slot,name,description,bonuses)=>Object.freeze({id,slot,name,description,bonuses:Object.freeze(bonuses)});
 const initial=Object.freeze([
 item('sword-start','sword','Espada inicial','A espada utilizada por Lyra no início da jornada.',{physicalAttack:5,attackSpeed:10}),
 item('body-start','body','Vestimenta inicial','Vestimenta leve para explorar a masmorra.',{physicalDefense:3,hp:5}),
 item('boots-start','boots','Botas iniciais','Botas leves de viagem.',{movementSpeed:5}),
 item('bracelet-start','bracelet','Bracelete inicial','Um bracelete que canaliza magia.',{magicAttack:5})]);
 const offers=Object.freeze([
 {x:112,y:112,item:item('sword-lunar','sword','Lâmina lunar','Uma lâmina poderosa, porém menos ágil.',{physicalAttack:12,attackSpeed:5})},
 {x:464,y:112,item:item('body-guardian','body','Manto guardião','Maior proteção, menor vitalidade.',{physicalDefense:8,hp:2})},
 {x:112,y:272,item:item('boots-wind','boots','Botas do vento','Botas encantadas para movimentos velozes.',{movementSpeed:15})},
 {x:464,y:272,item:item('bracelet-astral','bracelet','Bracelete astral','Canaliza magia e reduz a recarga.',{magicAttack:9,cooldownReduction:5})}
 ].map(Object.freeze));
 const sessions=new WeakMap();
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{equipped:Object.fromEntries(initial.map(i=>[i.slot,i])),taken:new Set(),near:null});return sessions.get(run);}
 function snapshot(scene){const s=state(scene);return s?slots.map(k=>s.equipped[k]):[];}
 // The fixed offers were temporary test resources: only on explicit request.
 const debugOffers=()=>/[?&]bmAdventureEquipment=demo(&|$)/.test(globalThis.location?.search||'');
 function available(scene){const s=state(scene);const local=globalThis.BMAdventureLavaRuntime?.offers(scene);return s?(local??(debugOffers()?offers:[])).filter(o=>!s.taken.has(o.item.id)):[];}
 function nearby(scene){const s=state(scene);if(!s||!scene.pc)return null;const offer=available(scene).find(o=>{const p=globalThis.BMAdventureChest?globalThis.BMAdventureChest.position(scene,o):o;return !!p&&Math.hypot(scene.pc.x-p.x,scene.pc.y-p.y)<=18;});if(!offer){s.near=null;return null;}return s.near===offer.item.id?null:offer;}
 function begin(scene,offer){const s=state(scene);if(!s||!available(scene).includes(offer))return false;s.near=offer.item.id;return true;}
 function compare(scene,offer){const s=state(scene);if(!s||!available(scene).includes(offer))return null;
  const current=s.equipped[offer.item.slot],candidate=offer.item,attributes=getAttributes();
  const before=attributes.snapshot(scene).attributes,after=attributes.project(scene,snapshot(scene).map(i=>i.slot===candidate.slot?candidate:i)).attributes;
  const changes=before.map((d,i)=>({id:d.id,label:d.label,before:d.value,after:after[i].value,delta:Math.round((after[i].value-d.value)*100)/100,percent:!!d.percent}))
   .filter(d=>d.delta!==0||[current,candidate].some(i=>Object.hasOwn(i.bonuses,d.id)||Object.hasOwn(i.percentBonuses||{},d.id)));
  return {current,candidate,changes};}
 function replace(scene,offer){const s=state(scene),comparison=compare(scene,offer);if(!s||!comparison)return false;s.equipped[offer.item.slot]=offer.item;s.taken.add(offer.item.id);getMana().syncCapacity(scene);globalThis.BMAdventureRewardRuntime?.acquireOffer(scene,offer.item.id);return true;}
 return Object.freeze({slots,labels,stats,percent,active,snapshot,available,nearby,begin,compare,replace,offers});
});
