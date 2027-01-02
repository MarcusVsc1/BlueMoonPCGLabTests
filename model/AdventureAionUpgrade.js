/* BM_AION_UPGRADE_V1 — Aion raises the equipment Lyra wears by one level, always the same item: prices, refusals and the transaction.
 * Open during the same meeting as the shop, whose stock it never touches. Only what the catalog defines from +0 to +3 can be raised. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./AdventureEquipment'):root.BMAdventureEquipment,common?require('./AdventureAionShop'):root.BMAdventureAionShop);if(common)module.exports=api;else root.BMAdventureAionUpgrade=api;})(globalThis,function(root,E,Shop){'use strict';
// By rarity: from +0, from +1, from +2.
const PRICES=Object.freeze({common:Object.freeze([10,20,30]),uncommon:Object.freeze([20,40,60]),rare:Object.freeze([30,60,90])});
const worn=(s,slot)=>E.snapshot(s).find(i=>i.slot===slot)??null;
const listed=item=>!!PRICES[item.rarity]&&E.get(item.id,item.level)===item; // lava boots and other functional items have no levels
/* The next level of what is worn in the slot, or null. */
function offer(s,slot){const now=worn(s,slot),item=now&&listed(now)?E.get(now.id,now.level+1):null;return item&&{upgrade:true,item,price:PRICES[item.rarity][now.level]};}
/* For AdventureEquipment: still exactly the next level of the item worn now. */
const allows=(s,o)=>!!Shop.stock(s)&&offer(s,o.item.slot)?.item===o.item;
/* Why the slot cannot be raised now, or null. */
function refusal(s,slot){if(!Shop.stock(s))return 'closed';const now=worn(s,slot);if(!now)return 'empty';if(!listed(now))return 'unfit';const next=offer(s,slot);if(!next)return 'max';return root.BMAdventureMoney.balance(s)<next.price?'gold':null;}
/* All or nothing, at the price of now: the gold comes back if the change fails. */
function upgrade(s,o){const slot=o.item.slot;if(refusal(s,slot)||!allows(s,o))return false;const {price}=offer(s,slot);if(!root.BMAdventureMoney.debit(s,price))return false;
 let done=false;try{done=E.replace(s,o);}finally{if(!done)root.BMAdventureMoney.credit(s,price);}return done;}
return Object.freeze({PRICES,worn,offer,allows,refusal,upgrade});});
