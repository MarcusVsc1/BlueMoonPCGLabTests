/* Catálogo e equipamentos da Aventura: um por categoria, slots podem estar vazios. */
(function(root,factory){const commonJS=typeof module==='object'&&module.exports;const api=factory(commonJS?()=>require('./AdventureMana'):()=>root.BMAdventureMana,commonJS?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview);if(commonJS)module.exports=api;else root.BMAdventureEquipment=api;})(globalThis,function(getMana,getAttributes){
 'use strict';
 const slots=Object.freeze(['sword','body','boots','bracelet']);
 const labels=Object.freeze({sword:'Espada',body:'Tronco',boots:'Botas',bracelet:'Bracelete'});
 const stats=Object.freeze({physicalAttack:'Ataque físico',magicAttack:'Ataque mágico',physicalDefense:'Defesa',hp:'Vida máxima',maxMana:'Mana máxima',movementSpeed:'Velocidade',attackSpeed:'Destreza',cooldownReduction:'Redução de recarga'});
 const percent=Object.freeze(['movementSpeed','attackSpeed','cooldownReduction']);
 const item=(id,slot,name,description,bonuses)=>Object.freeze({id,slot,name,description,bonuses:Object.freeze(bonuses)});
 const rarities=Object.freeze({common:'Comum',uncommon:'Incomum',rare:'Raro',epic:'Épico',legendary:'Lendário'});
 // Final values per upgrade level (+0..+3), written out: references 100/125/150/175% of +0 (15K.6), integers rounded half up.
 // The four Defense items follow their own approved table (15K.7.1C). Every step raises at least one bonus and lowers none.
 // A single number is a penalty: the same at every level. The rares (15M.3) come last, so that no older draw changes: twelve plain, eight with a penalty.
 const rows=[
 ['sword-iron','sword','common','Espada de ferro',{physicalAttack:[8,10,12,14]}],
 ['sword-sabre','sword','common','Sabre',{physicalAttack:[6,8,9,11],attackSpeed:[8,10,12,14]}],
 ['sword-runic','sword','common','Espada rúnica',{physicalAttack:[5,6,8,9],magicAttack:[4,5,6,7]}],
 ['sword-steel','sword','uncommon','Espada de aço',{physicalAttack:[11,14,17,19]}],
 ['sword-rapier','sword','uncommon','Florete',{physicalAttack:[8,10,12,14],attackSpeed:[12,15,18,21]}],
 ['sword-enchanted','sword','uncommon','Lâmina encantada',{physicalAttack:[7,9,11,12],magicAttack:[6,8,9,11]}],
 ['body-chainmail','body','common','Cota de malha',{physicalDefense:[2,3,4,5]}],
 ['body-leather','body','common','Gibão de couro',{hp:[15,19,23,26]}],
 ['body-apprentice','body','common','Manto de aprendiz',{hp:[5,6,8,9],maxMana:[10,13,15,18]}],
 ['body-steel','body','uncommon','Armadura de aço',{physicalDefense:[3,4,5,6]}],
 ['body-explorer','body','uncommon','Colete de explorador',{hp:[15,19,23,26],movementSpeed:[5,6.25,7.5,8.75]}],
 ['body-sorcerer','body','uncommon','Manto do feiticeiro',{hp:[10,13,15,18],maxMana:[12,15,18,21]}],
 ['boots-leather','boots','common','Botas de couro',{movementSpeed:[8,10,12,14]}],
 ['boots-reinforced','boots','common','Botas reforçadas',{physicalDefense:[2,2,3,3],movementSpeed:[3,4,4.5,6]}],
 ['boots-combat','boots','common','Botas de combate',{attackSpeed:[5,6.25,7.5,8.75],movementSpeed:[5,6.25,7.5,8.75]}],
 ['boots-wind','boots','uncommon','Botas do vento',{movementSpeed:[15,18.75,22.5,26.25]}],
 ['boots-steel','boots','uncommon','Grevas de aço',{physicalDefense:[3,3,4,5],movementSpeed:[5,6.25,7.5,8.75]}],
 ['boots-duelist','boots','uncommon','Botas do duelista',{attackSpeed:[10,12.5,15,17.5],movementSpeed:[7,8.75,10.5,12.25]}],
 ['bracelet-copper','bracelet','common','Bracelete de cobre',{physicalAttack:[5,6,8,9]}],
 ['bracelet-arcane','bracelet','common','Bracelete arcano',{magicAttack:[5,6,8,9]}],
 ['bracelet-spirit','bracelet','common','Bracelete espiritual',{maxMana:[10,13,15,18]}],
 ['bracelet-strength','bracelet','uncommon','Bracelete de força',{physicalAttack:[7,9,11,12]}],
 ['bracelet-mage','bracelet','uncommon','Bracelete do mago',{magicAttack:[7,9,11,12]}],
 ['bracelet-focus','bracelet','uncommon','Bracelete de concentração',{maxMana:[10,13,15,18],cooldownReduction:[5,6.25,7.5,8.75]}],
 ['sword-mithril','sword','rare','Espada de mitril',{physicalAttack:[14,18,21,25]}],
 ['sword-fencer','sword','rare','Espada do esgrimista',{physicalAttack:[10,13,15,18],attackSpeed:[16,20,24,28]}],
 ['sword-astral','sword','rare','Lâmina astral',{physicalAttack:[8,10,12,14],magicAttack:[10,13,15,18]}],
 ['sword-heavy','sword','rare','Espada pesada',{physicalAttack:[19,24,29,33],movementSpeed:-10}],
 ['sword-executioner','sword','rare','Espada do carrasco',{physicalAttack:[17,21,26,30],attackSpeed:[8,10,12,14],magicAttack:-10}],
 ['body-mithril','body','rare','Armadura de mitril',{physicalDefense:[4,5,6,7],hp:[5,6,8,9]}],
 ['body-wanderer','body','rare','Colete do andarilho',{hp:[20,25,30,35],movementSpeed:[6,7,8,10]}],
 ['body-archmage','body','rare','Manto do arquimago',{maxMana:[15,19,23,26],magicAttack:[5,6,8,9]}],
 ['body-heavy','body','rare','Armadura pesada',{physicalDefense:[6,7,8,10],hp:[15,19,23,26],movementSpeed:-12}],
 ['body-concentration','body','rare','Manto da concentração',{magicAttack:[9,11,14,16],maxMana:[20,25,30,35],cooldownReduction:-15}],
 ['boots-gale','boots','rare','Botas da ventania',{movementSpeed:[17,20,24,28]}],
 ['boots-mithril','boots','rare','Grevas de mitril',{physicalDefense:[4,4,5,6],movementSpeed:[6,7,8,10]}],
 ['boots-assassin','boots','rare','Botas do assassino',{attackSpeed:[13,16.25,19.5,22.75],movementSpeed:[8,10,12,14]}],
 ['boots-lead','boots','rare','Grevas de chumbo',{physicalDefense:[6,7,8,9],hp:[10,13,15,18],movementSpeed:-8}],
 ['boots-frenzy','boots','rare','Botas do frenesi',{attackSpeed:[20,25,30,35],movementSpeed:[8,10,12,14],cooldownReduction:-20}],
 ['bracelet-berserker','bracelet','rare','Bracelete do berserker',{physicalAttack:[7,9,11,12],attackSpeed:[6,7.5,9,10.5]}],
 ['bracelet-sorcery','bracelet','rare','Bracelete da feitiçaria',{magicAttack:[7,9,11,12],cooldownReduction:[6,7.5,9,10.5]}],
 ['bracelet-serenity','bracelet','rare','Bracelete da serenidade',{maxMana:[15,19,23,26],cooldownReduction:[7,8.75,10.5,12.25]}],
 ['bracelet-brute','bracelet','rare','Bracelete da força bruta',{physicalAttack:[12,15,18,21],magicAttack:-8}],
 ['bracelet-overload','bracelet','rare','Bracelete da sobrecarga',{magicAttack:[12,15,18,21],cooldownReduction:[8,10,12,14],physicalAttack:-8}]];
 const descriptions={'boots-wind':'Botas encantadas para movimentos velozes.'};
 const catalog=Object.freeze(Object.fromEntries(rows.map(([id,slot,rarity,name,values])=>[id,Object.freeze([0,1,2,3].map(level=>Object.freeze({id,slot,rarity,level,name,description:descriptions[id]??'',bonuses:Object.freeze(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v[level]??v])))})))])));
 const get=(id,level=0)=>Object.hasOwn(catalog,id)?catalog[id][level]??null:null;
 const initial=get('sword-iron');
 const spot=(x,y,i)=>Object.freeze({x,y,item:i});
 // Debug-only test data, never distributed by the game.
 const offers=Object.freeze([
 spot(112,112,item('sword-lunar','sword','Lâmina lunar','Uma lâmina poderosa, porém menos ágil.',{physicalAttack:12,attackSpeed:5})),
 spot(464,208,item('body-guardian','body','Manto guardião','Maior proteção, menor vitalidade.',{physicalDefense:3,hp:2})),
 spot(112,272,get('boots-wind')),
 spot(464,272,item('bracelet-astral','bracelet','Bracelete astral','Canaliza magia e reduz a recarga.',{magicAttack:9,cooldownReduction:5}))]);
 const spots=[[112,112],[464,208],[112,272],[464,272],[176,240],[288,272]];
 // bmAdventureEquipment=demo, or up to six catalog entries: id or id.level (sword-sabre.2).
 let listed={query:null,list:Object.freeze([])};
 function testOffers(){
  const query=/[?&]bmAdventureEquipment=([^&]*)/.exec(globalThis.location?.search||'')?.[1]??'';
  if(query==='demo')return offers;
  if(query!==listed.query){
   const ids=new Set(),items=[];
   for(const part of query.replaceAll('%2C',',').split(',')){const m=/^([a-z-]+)(?:\.([0-3]))?$/.exec(part),found=m&&get(m[1],Number(m[2]??0));if(found&&!ids.has(found.id)){ids.add(found.id);items.push(found);}}
   listed={query,list:Object.freeze(items.slice(0,spots.length).map((i,n)=>spot(...spots[n],i)))};
  }
  return listed.list;
 }
 const isTestOffer=offer=>offers.includes(offer)||listed.list.includes(offer);
 const sessions=new WeakMap();
 const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{equipped:{sword:initial},taken:new Set(),near:null});return sessions.get(run);}
 function snapshot(scene){const s=state(scene);return s?slots.map(k=>s.equipped[k]).filter(Boolean):[];}
 // Every phase with lava names its offers alike: what was taken in one is still there to be taken in the next.
 const mark=(scene,offer)=>isTestOffer(offer)?offer.item.id:(scene._bmAdventure.phaseIndex??0)+':'+offer.item.id;
 function available(scene){const s=state(scene);const local=globalThis.BMAdventureLavaRuntime?.offers(scene);return s?(local??testOffers()).filter(o=>!s.taken.has(mark(scene,o))):[];}
 // Puzzle rewards are scene items: one offer per item, so identical equipment stays independent.
 const pickupOffers=new WeakMap();
 const takeable=(scene,item)=>!!item?.props?.equipmentRewardId&&!!globalThis.BMAdventureRewardRuntime?.canTakeEquipment(scene,item);
 function pickupOffer(scene){const hit=scene.spritesPoder?.find(item=>takeable(scene,item)&&item.colidiuCom(scene.pc));if(!hit)return null;
  if(!pickupOffers.has(hit))pickupOffers.set(hit,Object.freeze({pickup:hit,item:get(hit.props.equipmentId)}));return pickupOffers.get(hit);}
 const offerKey=offer=>offer.pickup?.props.equipmentRewardId??offer.item.id;
 const valid=(scene,offer)=>offer?.pickup?takeable(scene,offer.pickup):offer?.shop?!!globalThis.BMAdventureAionShop?.sells(scene,offer):offer?.upgrade?!!globalThis.BMAdventureAionUpgrade?.allows(scene,offer):available(scene).includes(offer);
 function nearby(scene){const s=state(scene);if(!s||!scene.pc)return null;const offer=available(scene).find(o=>{const p=globalThis.BMAdventureChest?globalThis.BMAdventureChest.position(scene,o):o;return !!p&&Math.hypot(scene.pc.x-p.x,scene.pc.y-p.y)<=18;})??pickupOffer(scene);if(!offer){s.near=null;return null;}return s.near===offerKey(offer)?null:offer;}
 function begin(scene,offer){const s=state(scene);if(!s||!valid(scene,offer))return false;s.near=offerKey(offer);return true;}
 function compare(scene,offer){const s=state(scene);if(!s||!valid(scene,offer))return null;
  const current=s.equipped[offer.item.slot]??null,candidate=offer.item,attributes=getAttributes();
  const before=attributes.snapshot(scene).attributes,after=attributes.project(scene,[...snapshot(scene).filter(i=>i.slot!==candidate.slot),candidate]).attributes;
  const changes=before.map((d,i)=>({id:d.id,label:d.label,before:d.value,after:after[i].value,delta:Math.round((after[i].value-d.value)*100)/100,percent:!!d.percent}))
   .filter(d=>d.delta!==0||[current,candidate].some(i=>i&&(Object.hasOwn(i.bonuses,d.id)||Object.hasOwn(i.percentBonuses||{},d.id))));
  return {current,candidate,changes};}
 function replace(scene,offer){const s=state(scene),comparison=compare(scene,offer);if(!s||!comparison)return false;s.equipped[offer.item.slot]=offer.item;getMana().syncCapacity(scene);
  if(offer.pickup)scene.bmConsumeImmediatePower(offer.pickup);else if(!offer.shop&&!offer.upgrade){s.taken.add(mark(scene,offer));globalThis.BMAdventureRewardRuntime?.acquireOffer(scene,offer.item.id);}return true;}
 return Object.freeze({slots,labels,stats,percent,active,snapshot,available,nearby,begin,compare,replace,offers,rarities,catalog,get,isTestOffer});
});
