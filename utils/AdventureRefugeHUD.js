/* BM_REFUGE_V1 — the HUD of the Astral Refuge: the pieces of the Adventure HUD, at their own size, in two small corners
 * instead of the band, so that the moon stays clear between them. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root);if(common)module.exports=api;else root.BMAdventureRefugeHUD=api;})(globalThis,function(root){'use strict';
const UP=6; // px up and to the left of the place in the band, to clear the top of the left portal
const VITALS=Object.freeze({x:14,y:13,w:323,h:98}),GOLD=Object.freeze({right:858,y:13,h:36,min:78});
// The slot of the band (56 px, centred at 788,96) and the clip of its neighbours.
const SLOT=Object.freeze({cx:64,cy:44,scale:.875,x:36,y:16,w:56,h:56,clip:Object.freeze({x:1,y:0,w:126,h:76})}),SLOT_AT=Object.freeze({x:724,y:52});
let slot=null;
const values=s=>({...root.BMAdventureHUD.snapshot(s),mana:root.BMAdventureMana.snapshot(s)});
/* v: what to show. item: 0 to 1, how visible the chosen consumable is. */
function draw(s,v=values(s),item=0){const c=s.ctx,H=root.BMAdventureHUD;
 const box=b=>{c.globalAlpha=.78;c.fillStyle='#17151c';c.fillRect(b.x,b.y,b.w,b.h);c.globalAlpha=1;c.strokeStyle='#9e8969';c.lineWidth=1;c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);};
 c.save();try{c.setTransform(1,0,0,1,-UP,-UP);c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;
  box(VITALS);H.vitals(c,s.assets,H.layout,v,v.mana);
  // The box grows with the amount: the text never shrinks.
  c.font='bold 15px Arial';const w=Math.max(GOLD.min,Math.ceil(c.measureText(String(v.gold)).width)+48),b={x:GOLD.right-w,y:GOLD.y,w,h:GOLD.h};box(b);H.purse(c,s.assets,b,v.gold);
  c.setTransform(1,0,0,1,0,0);if(item>0&&s.inventoryHUD)consumable(c,s,item);
 }finally{c.restore();}}
/* The roulette of the game, only while the player changes or uses an item. The canvas is for the fade: it is drawn 1:1. */
function consumable(c,s,alpha){slot??=root.document.createElement('canvas');slot.width=128;slot.height=76;
 s.inventoryHUD.drawAdventure({ctx:slot.getContext('2d'),assets:s.assets},{consumableLayout:()=>SLOT,consumableIcon:root.BMAdventureViewport.consumableIcon});c.globalAlpha=alpha;c.drawImage(slot,SLOT_AT.x,SLOT_AT.y);c.globalAlpha=1;}
return Object.freeze({values,draw});});
