/* BM_AION_SHOP_V1 — the shop on screen: two categories, the offer under the cursor and the confirmation, always one per purchase: a
 * small window for a potion, the comparison of AdventureEquipmentMenu for an equipment. No listeners and no rules of purchase: AionTalk gives it the buttons, AdventureAionShop sells. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureAionShop'):root.BMAdventureAionShop,common?require('../model/AdventureEquipment'):root.BMAdventureEquipment,common?require('./AdventureEquipmentMenu'):root.BMAdventureEquipmentMenu,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer,common?require('./UIHUDRenderer'):root.BMUIHUDRenderer);if(common)module.exports=api;else root.BMAdventureAionShopMenu=api;})(globalThis,function(root,Shop,E,Gear,UI,Skin){'use strict';
const TABS=Object.freeze([['consumable','Consumíveis'],['equipment','Equipamentos']]),WHY=Object.freeze({sold:'Esgotado',gold:'Saldo insuficiente',full:'Inventário cheio'});
const color={gold:'#dfc28b',text:'#e8e3dd',muted:'#d1c7b8',green:'#95cba7',red:'#ed9393'};
const list=(s,m)=>(Shop.stock(s)??[]).filter(o=>o.kind===TABS[m.tab][0]);
const open=s=>Shop.stock(s)?{tab:0,row:0,confirm:null}:null;
/* 'close' | 'cursor' | 'decision' | null. An offer that cannot be bought never gets to the confirmation. */
function action(s,m,name){const c=m.confirm,offers=list(s,m);
 if(c){if(name==='back'||name==='start'){m.confirm=null;return 'cursor';}
  if(name!=='confirm'){c.choice=1-c.choice;return 'cursor';}
  m.confirm=null;return c.choice===1&&Shop.buy(s,c.offer)?'decision':'cursor';}
 if(name==='back'||name==='start')return 'close';
 if(name==='left'||name==='right'){m.tab=1-m.tab;m.row=0;return 'cursor';}
 if(name==='up'||name==='down'){m.row=(m.row+(name==='up'?-1:1)+offers.length)%offers.length;return 'cursor';}
 const offer=offers[m.row];if(name!=='confirm'||Shop.refusal(s,offer))return null;
 m.confirm={offer,choice:0};return 'decision';}

/* ---- drawing ---- in the 860x640 of the other menus. */
const txt=(c,v,x,y,size=15,col=color.text,align='left',bold=false,width)=>{c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(String(v),x,y,width);};
function price(c,s,value,right,y,size,col){const coin=s.assets.img('coin');c.save();c.imageSmoothingEnabled=false;if(coin&&coin.complete!==false)c.drawImage(coin,0,0,16,16,right-16,y-8,16,16);c.restore();txt(c,value,right-22,y,size,col,'right',true);}
const potion=o=>root.BMAdventureConsumables.definition({props:{consumableId:o.id}});
const name=o=>o.kind==='equipment'?`${o.item.name} +${o.item.level}`:potion(o).name;
function icon(c,s,o,x,y,size){if(o.kind==='equipment')return Gear.icon(c,s,o.item.slot,x,y,size);Skin.slot(c,s.assets,{x,y,w:size,h:size},'consumable',{bg:'#201d25'});c.imageSmoothingEnabled=false;s.inventoryHUD.drawIcon(c,s.assets,{imagem:'adventureConsumables',spriteSize:32,imgX:potion(o).frame},x+size/2,y+size/2,size-10);c.imageSmoothingEnabled=true;}
const signed=d=>(d.delta>0?'+':d.delta<0?'−':'')+Gear.number(Math.abs(d.delta))+(d.percent?' p.p.':'');
function details(c,s,o,why){const x=450,right=755;icon(c,s,o,x,196,60);txt(c,name(o),x+74,214,19,color.gold,'left',true,right-x-74);
 if(o.kind==='consumable'){txt(c,'Consumível',x+74,239,14,color.muted);txt(c,potion(o).description,x,284,16,color.text,'left',false,right-x);txt(c,'No inventário',x,322,15,color.muted);let n=0;for(const k of s.inventory.consumables.nodes())if(k.item.props?.consumableId===o.id)n=k.quantity;txt(c,`${n} / ${root.BMAdventureConsumables.stackLimit}`,right,322,15,color.text,'right',true);}
 else{const {item}=o;txt(c,`${E.rarities[item.rarity]}  •  ${E.labels[item.slot]}`,x+74,239,14,color.muted);let y=280;
  if(item.description){txt(c,item.description,x,y,14,color.muted,'left',false,right-x);y+=26;}
  for(const [k,v] of Object.entries(item.bonuses)){txt(c,Gear.bonus(k,v),x,y,16,Gear.tone(v));y+=24;}
  y+=10;const cmp=E.compare(s,o);if(cmp){txt(c,'EQUIPADO',x,y,12,color.muted,'left',true);y+=22;txt(c,cmp.current?`${cmp.current.name} +${cmp.current.level}`:'Slot vazio',x,y,15,cmp.current?color.text:color.muted);y+=28;const gap=Math.min(22,(444-y)/Math.max(1,cmp.changes.length-1));
   for(const d of cmp.changes){txt(c,d.label,x,y,14,color.muted);txt(c,signed(d),right,y,15,d.delta>0?color.green:d.delta<0?color.red:color.muted,'right',true);y+=gap;}}}
 txt(c,'Preço',x,462,15,color.muted);price(c,s,o.price,right,462,18,color.text);
 if(WHY[why])txt(c,WHY[why],(x+right)/2,492,15,why==='sold'?color.muted:color.red,'center',true);}
function ask(c,s,{offer:o,choice},hint,look){const gold=root.BMAdventureMoney.balance(s),x=258,right=602;c.fillStyle='rgba(4,8,16,.6)';c.fillRect(0,0,860,640);UI.panel(c,s.assets,{x:225,y:172,w:410,h:296},look);
 txt(c,'CONFIRMAR COMPRA',430,206,19,color.gold,'center',true);icon(c,s,o,x,230,54);txt(c,name(o),x+68,246,18,color.text,'left',true);txt(c,'1 unidade',x+68,270,14,color.muted);
 [['Preço',o.price],['Saldo atual',gold],['Saldo após a compra',gold-o.price]].forEach(([label,v],i)=>{const y=306+i*25;txt(c,label,x,y,15,color.muted);price(c,s,v,right,y,16,color.text);});
 ['Cancelar','Comprar'].forEach((label,i)=>{const on=i===choice,left=x+i*177;UI.row(c,{x:left,y:380,w:167,h:40},on);txt(c,(on?'›  ':'')+label,left+83,401,16,on?color.gold:color.text,'center',true);});
 txt(c,hint,430,440,12,color.muted,'center',false,350);}
// look: the window of the menu of Aion.
function draw(s,m,hints,look){const c=s.ctx,q=m.confirm;
 if(q?.offer.kind==='equipment')return Gear.draw(s,q,{live:true,theme:look,title:'COMPRAR EQUIPAMENTO',subtitle:`${E.labels[q.offer.item.slot]}  •  Preço: ${q.offer.price} G  •  Saldo: ${root.BMAdventureMoney.balance(s)} G`,offered:'EQUIPAMENTO OFERECIDO',replaced:'O equipamento atual será substituído e descartado, sem compensação.',options:['Cancelar','Comprar e equipar'],hint:hints.confirm});
 c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;c.fillStyle='rgba(4,8,16,.55)';c.fillRect(0,0,s.w,s.h);const k=Math.min(s.w/860,s.h/640);c.translate((s.w-860*k)/2,(s.h-640*k)/2);c.scale(k,k);
  UI.panel(c,s.assets,{x:60,y:52,w:740,h:536},look);txt(c,'LOJA DE AION',90,92,23,color.gold,'left',true);txt(c,'Ouro',680,92,15,color.muted,'right');price(c,s,root.BMAdventureMoney.balance(s),770,92,18,color.text);
  TABS.forEach(([,label],i)=>{const x=90+i*345,on=i===m.tab;UI.row(c,{x,y:122,w:335,h:40},on);txt(c,label,x+167,143,17,on?color.gold:color.muted,'center',on);});
  const offers=list(s,m);offers.forEach((o,i)=>{const y=178+i*88,on=i===m.row,why=Shop.refusal(s,o);UI.row(c,{x:90,y,w:335,h:80},on);c.save();if(why==='sold')c.globalAlpha=.5;icon(c,s,o,101,y+13,54);txt(c,name(o),168,y+26,16,on?color.gold:color.text,'left',true,245);c.restore();
   txt(c,why==='sold'?WHY.sold:`Disponível: ${o.left}`,168,y+54,14,color.muted);price(c,s,o.price,411,y+54,16,why==='gold'?color.red:color.text);});
  c.fillStyle='rgba(32,34,49,.85)';c.fillRect(435,178,335,332);c.strokeStyle='#393747';c.lineWidth=1;c.strokeRect(435.5,178.5,334,331);
  const o=offers[m.row];if(o){details(c,s,o,Shop.refusal(s,o));}
  txt(c,hints.browse,430,548,14,color.muted,'center',false,680);if(q)ask(c,s,q,hints.confirm,look);
 }finally{c.restore();}return true;}
return Object.freeze({open,action,draw,color,txt,price,signed});});
