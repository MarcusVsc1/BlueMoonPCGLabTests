/* BM_AION_UPGRADE_V1 — the four slots on screen, what the next level gives and the confirmation, which is the comparison of
 * AdventureEquipmentMenu. Same window and same buttons as the shop; the rules are in AdventureAionUpgrade. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureAionUpgrade'):root.BMAdventureAionUpgrade,common?require('../model/AdventureAionShop'):root.BMAdventureAionShop,common?require('../model/AdventureEquipment'):root.BMAdventureEquipment,common?require('./AdventureEquipmentMenu'):root.BMAdventureEquipmentMenu,common?require('./AdventureAionShopMenu'):root.BMAdventureAionShopMenu,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer);if(common)module.exports=api;else root.BMAdventureAionUpgradeMenu=api;})(globalThis,function(root,Up,Shop,E,Gear,Counter,UI){'use strict';
const {color,txt,price,signed}=Counter; // drawn like the shop
const WHY=Object.freeze({empty:'Slot vazio',unfit:'Não pode ser aprimorado',max:'Nível máximo',gold:'Saldo insuficiente'});
const open=s=>Shop.stock(s)?{row:0,confirm:null}:null;
/* 'close' | 'cursor' | 'decision' | null, as in the shop. */
function action(s,m,name){const c=m.confirm,n=E.slots.length;
 if(c){if(name==='back'||name==='start'){m.confirm=null;return 'cursor';}
  if(name!=='confirm'){c.choice=1-c.choice;return 'cursor';}
  m.confirm=null;return c.choice===1&&Up.upgrade(s,c.offer)?'decision':'cursor';}
 if(name==='back'||name==='start')return 'close';
 if(name==='up'||name==='down'){m.row=(m.row+(name==='up'?n-1:1))%n;return 'cursor';}
 const slot=E.slots[m.row];if(name!=='confirm'||Up.refusal(s,slot))return null;
 m.confirm={offer:Up.offer(s,slot),choice:0};return 'decision';}

/* ---- drawing ---- */
const title=i=>Number.isInteger(i.level)?`${i.name} +${i.level}`:i.name;
function details(c,s,slot){const x=450,right=755,now=Up.worn(s,slot),next=Up.offer(s,slot),why=Up.refusal(s,slot),n=Gear.number;Gear.icon(c,s,slot,x,140,60,!now);
 txt(c,now?title(now):E.labels[slot],x+74,158,19,color.gold,'left',true,right-x-74);txt(c,now?(now.rarity?E.rarities[now.rarity]+'  •  ':'')+E.labels[slot]:'Slot vazio',x+74,183,14,color.muted);if(!now)return;
 let y=224;txt(c,'BÔNUS DO EQUIPAMENTO',x,y,12,color.muted,'left',true);if(next)txt(c,`+${now.level} → +${next.item.level}`,right,y,14,color.gold,'right',true);y+=24;
 for(const [k,v] of Object.entries(now.bonuses)){const u=E.percent.includes(k)?'%':'',col=next?.item.bonuses[k]===v?color.muted:color.text;txt(c,E.stats[k],x,y,15,col);txt(c,`+${n(v)}${u}`+(next?`  →  +${n(next.item.bonuses[k])}${u}`:''),right,y,15,col,'right',true);y+=24;}
 if(now.traits?.lavaImmune===true){txt(c,'Imunidade à lava',x,y,15,color.green);y+=24;}
 const cmp=next&&E.compare(s,next);if(cmp){y+=12;txt(c,'ATRIBUTOS DE LYRA',x,y,12,color.muted,'left',true);y+=24;
  for(const d of cmp.changes){const u=d.percent?'%':'';txt(c,d.label,x,y,14,color.muted);txt(c,`${n(d.before)}${u} → ${n(d.after)}${u}`,right-82,y,14,color.muted,'right');txt(c,signed(d),right,y,14,d.delta>0?color.green:d.delta<0?color.red:color.muted,'right',true);y+=24;}}
 if(next){txt(c,'Custo',x,456,15,color.muted);price(c,s,next.price,right,456,18,color.text);}
 if(why)txt(c,why==='unfit'?'Este equipamento não pode ser aprimorado.':why==='max'?'Nível máximo atingido.':WHY[why],(x+right)/2,486,15,why==='gold'?color.red:color.muted,'center',true);}
function draw(s,m,hints,look){const c=s.ctx,q=m.confirm,gold=root.BMAdventureMoney.balance(s);
 if(q)return Gear.draw(s,q,{live:true,theme:look,title:'APRIMORAR EQUIPAMENTO',subtitle:`Custo: ${q.offer.price} G  •  Saldo: ${gold} G  •  Após o aprimoramento: ${gold-q.offer.price} G`,offered:'APÓS O APRIMORAMENTO',impact:'ATRIBUTOS DE LYRA',replaced:`${q.offer.item.name}: +${q.offer.item.level-1} → +${q.offer.item.level}`,options:['Cancelar','Aprimorar'],hint:hints.confirm});
 c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;c.fillStyle='rgba(4,8,16,.55)';c.fillRect(0,0,s.w,s.h);const k=Math.min(s.w/860,s.h/640);c.translate((s.w-860*k)/2,(s.h-640*k)/2);c.scale(k,k);
  UI.panel(c,s.assets,{x:60,y:52,w:740,h:536},look);txt(c,'APRIMORAR EQUIPAMENTO',90,92,23,color.gold,'left',true);txt(c,'Ouro',680,92,15,color.muted,'right');price(c,s,gold,770,92,18,color.text);
  E.slots.forEach((slot,i)=>{const y=122+i*97,on=i===m.row,now=Up.worn(s,slot),next=Up.offer(s,slot),why=Up.refusal(s,slot);UI.row(c,{x:90,y,w:335,h:89},on);Gear.icon(c,s,slot,101,y+17,54,!now);
   txt(c,now?title(now):E.labels[slot],168,y+30,16,on?color.gold:now?color.text:color.muted,'left',true,245);txt(c,next?`+${next.item.level-1} → +${next.item.level}`:WHY[why]??'',168,y+58,14,color.muted);if(next)price(c,s,next.price,411,y+58,16,why==='gold'?color.red:color.text);});
  c.fillStyle='rgba(32,34,49,.85)';c.fillRect(435,122,335,380);c.strokeStyle='#393747';c.lineWidth=1;c.strokeRect(435.5,122.5,334,379);details(c,s,E.slots[m.row]);
  txt(c,hints.upgrade,430,548,14,color.muted,'center',false,680);
 }finally{c.restore();}return true;}
return Object.freeze({open,action,draw});});
