/* BM_AION_SHOP_V1 — what Aion sells in the Refuge: prices, the stock of each meeting and the purchase. The stock belongs to the partida
 * and to the phase that ended there: drawn once, on arrival, from its own stream, and never again. Nothing here touches his memory. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./AdventureEquipment'):root.BMAdventureEquipment,common?require('./AdventureBossCatalog'):root.BMAdventureBossCatalog);if(common)module.exports=api;else root.BMAdventureAionShop=api;})(globalThis,function(root,E,C){'use strict';
const PRICES=Object.freeze({'hp-potion':10,'mana-potion':10,common:35,uncommon:60,/* not for sale after F1 */rare:100}),POTIONS=3,RARITIES=Object.freeze(['common','common','uncommon']);
/* An empty slot weighs a little more; the slots of a stock never repeat. First reference, not a rule of balance. */
const WEIGHT=Object.freeze({empty:1.5,occupied:1});
const runs=new WeakMap(); // partida -> Map(phase -> offers)
/* worn: what Lyra has on when she arrives. Neither the initial sword nor the very item she wears is offered, as in the other rewards. */
function draw(key,worn){const next=C.stream(`${key}:aion-shop-v1`),left=[...E.slots],drawn=[],weight=k=>worn.some(i=>i.slot===k)?WEIGHT.occupied:WEIGHT.empty;
 for(const _ of RARITIES){let pick=next()*left.reduce((n,k)=>n+weight(k),0),i=left.findIndex(k=>(pick-=weight(k))<0);if(i<0)i=left.length-1;drawn.push(...left.splice(i,1));}
 // Which of the drawn slots gets the uncommon does not depend on the order of the draw.
 const [uncommon]=drawn.splice(Math.floor(next()*drawn.length),1),slots=[...drawn,uncommon];
 return RARITIES.map((rarity,i)=>{const pool=Object.keys(E.catalog).map(id=>E.get(id)).filter(o=>o.slot===slots[i]&&o.rarity===rarity&&o.id!=='sword-iron'&&!worn.some(w=>w.id===o.id));return pool[Math.floor(next()*pool.length)];});}
/* The meeting begins: called once per arrival, only where Aion is. */
function open(s){const run=s._bmAdventure;if(!runs.has(run))runs.set(run,new Map());const all=runs.get(run);if(all.has(run.phaseIndex))return;
 const test=diagnose(s);
 const potions=['hp-potion','mana-potion'].map(id=>({kind:'consumable',id,price:PRICES[id],left:POTIONS})),gear=draw(`${run.seed}:${run.phaseIndex}`,E.snapshot(s)).map(item=>({kind:'equipment',shop:true,item,price:PRICES[item.rarity],left:1}));
 if(test?.sold)for(const o of [...potions,...gear])o.left=0;
 all.set(run.phaseIndex,Object.freeze([...potions,...gear]));}
const stock=s=>root.BMAdventureRefugeRuntime?.aion(s)?runs.get(s._bmAdventure)?.get(s._bmAdventure.phaseIndex)??null:null;
const given=new WeakSet(); // diagnostics
/* For AdventureEquipment: an offer of this meeting that is still for sale. */
const sells=(s,offer)=>given.has(offer)||offer.left>0&&!!stock(s)?.includes(offer);
function stacked(s,id){for(const n of s.inventory.consumables.nodes())if(n.item.props?.consumableId===id)return n.quantity;return 0;}
/* Why the offer cannot be bought now, or null. */
function refusal(s,offer){if(!stock(s)?.includes(offer))return 'closed';if(offer.left<1)return 'sold';if(root.BMAdventureMoney.balance(s)<offer.price)return 'gold';
 return offer.kind==='consumable'&&stacked(s,offer.id)>=root.BMAdventureConsumables.stackLimit?'full':null;}
function deliver(s,offer){if(offer.kind==='equipment')return E.replace(s,offer);
 if(!s.inventory.add(root.BMAdventureConsumables.createPickup(offer.id,0,0)).added)return false;s.inventoryHUD.inventoryChanged();return true;}
/* All or nothing: the gold comes back if the delivery fails. */
function buy(s,offer){if(refusal(s,offer)||!root.BMAdventureMoney.debit(s,offer.price))return false;
 let done=false;try{done=deliver(s,offer);}finally{if(done)offer.left--;else root.BMAdventureMoney.credit(s,offer.price);}return done;}
/* Diagnostics: ?bmAionShop=30,sold,full,body-leather.1 — balance, sold out, 99 of each potion and equipment already worn. */
function diagnose(s){const list=/[?&]bmAionShop=([^&]*)/.exec(root.location?.search||'')?.[1];if(!list)return null;const parts=list.replaceAll('%2C',',').split(','),M=root.BMAdventureMoney;
 for(const p of parts){if(/^\d{1,6}$/.test(p)){M.debit(s,M.balance(s));M.credit(s,Number(p));continue;}
  if(p==='full'){for(const id of ['hp-potion','mana-potion'])while(s.inventory.add(root.BMAdventureConsumables.createPickup(id,0,0)).added);s.inventoryHUD.inventoryChanged();continue;}
  const m=/^([a-z-]+)(?:\.([0-3]))?$/.exec(p),item=m&&E.get(m[1],Number(m[2]??0));if(item){const o={shop:true,item};given.add(o);E.replace(s,o);given.delete(o);}}
 return {sold:parts.includes('sold')};}
return Object.freeze({PRICES,WEIGHT,draw,open,stock,sells,refusal,buy});});
