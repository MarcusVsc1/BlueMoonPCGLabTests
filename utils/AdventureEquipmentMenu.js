/* Renderização dos equipamentos e da comparação. Sem listeners ou loop próprio. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('../model/AdventureEquipment'),require('./UIMenuRenderer'),require('./UIHUDRenderer'));else root.BMAdventureEquipmentMenu=factory(root.BMAdventureEquipment,root.BMUIMenuRenderer,root.BMUIHUDRenderer);})(globalThis,function(model,ui,hud){
 'use strict';
 const color={gold:'#dfc28b',text:'#e8e3dd',muted:'#d1c7b8',green:'#95cba7',red:'#ed9393'};
 const txt=(c,s,x,y,size=15,col=color.text,align='left',bold=false)=>{c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(String(s),x,y);};
 function rect(c,x,y,w,h,bg='#202231',edge='#393747'){c.fillStyle=bg;c.fillRect(x,y,w,h);c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}
 const treasure={sword:'treasureSword',body:'treasureBody',boots:'treasureBoots',bracelet:'treasureBracelet'};
 // Category sprite (24px) at 2x with nearest neighbour; an empty slot shows only a dim box.
 function icon(c,scene,slot,x,y,size,empty=false){hud.slot(c,scene.assets,{x,y,w:size,h:size},'consumable',{bg:'#201d25',alpha:empty?.35:1});if(empty){txt(c,'—',x+size/2,y+size/2,18,color.muted,'center');return;}const im=scene.assets?.img(treasure[slot]);if(!im||im.complete===false)return;c.save();c.imageSmoothingEnabled=false;c.drawImage(im,x+(size-48)/2,y+(size-48)/2,48,48);c.restore();}
 const number=v=>String(v).replace('.',',').replace('-','−');
 const signed=(k,v)=>`${v<0?'':'+'}${number(v)}${model.percent.includes(k)?'%':''}`,bonus=(k,v)=>`${model.stats[k]} ${signed(k,v)}`,tone=(v,good=color.text)=>v<0?color.red:good;
 const title=i=>i.level?`${i.name} +${i.level}`:i.name;
 function rows(c,scene,menu){const list=model.snapshot(scene);txt(c,'EQUIPAMENTOS ATUAIS',379,150,15,color.gold,'left',true);model.slots.forEach((slot,i)=>{const item=list.find(e=>e.slot===slot),y=174+i*74,sel=i===menu.row;ui.row(c,{x:379,y,w:411,h:68},sel);icon(c,scene,slot,386,y+8,52,!item);txt(c,model.labels[slot]+(item?.rarity?' • '+model.rarities[item.rarity]:''),446,y+12,12,color.muted);if(!item){txt(c,'Slot vazio',446,y+30,16,color.muted);return;}txt(c,title(item),446,y+30,16,color.text,'left',true);let x=446;Object.entries(item.bonuses).forEach(([k,v],j)=>{if(j){txt(c,'•',x,y+50,11,color.muted);x+=12;}const s=bonus(k,v);txt(c,s,x,y+50,11,tone(v,color.green));x+=c.measureText(s).width+8;});});const item=list.find(e=>e.slot===model.slots[menu.row]);if(item){txt(c,title(item),379,490,15,color.gold,'left',true);txt(c,item.description,379,515,12,color.muted);txt(c,'Substituições acontecem ao encontrar equipamentos.',379,545,12,color.muted);}}
 function open(scene,offer){return model.begin(scene,offer)?{offer,choice:0}:null;}
 function action(scene,menu,name){if(!menu||!model.active(scene))return 'close';if(name==='back'||name==='start')return 'close';if(['left','right','up','down'].includes(name)){menu.choice=1-menu.choice;return 'cursor';}if(name==='confirm'){if(menu.choice===1)model.replace(scene,menu.offer);return 'close';}return null;}
 // controls: the hint of the buttons and, for the services of Aion, their own words over the live scene.
 function draw(scene,menu,controls={}){const cmp=menu&&model.compare(scene,menu.offer);if(!cmp)return false;const c=scene.ctx,w=scene.w,h=scene.h;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;c.fillStyle=controls.live?'rgba(4,8,16,.55)':'#090b12';c.fillRect(0,0,w,h);const sc=Math.min(w/860,h/640);c.translate((w-860*sc)/2,(h-640*sc)/2);c.scale(sc,sc);ui.panel(c,scene.assets,{x:75,y:52,w:710,h:536},controls.theme??'equipment');txt(c,controls.title??'EQUIPAMENTO ENCONTRADO',430,83,23,color.gold,'center',true);txt(c,controls.subtitle??model.labels[cmp.candidate.slot],430,113,15,color.muted,'center');[cmp.current,cmp.candidate].forEach((it,i)=>{const x=95+i*345;ui.row(c,{x,y:136,w:325,h:166},false);txt(c,i?controls.offered??'NOVO EQUIPAMENTO':'EQUIPAMENTO ATUAL',x+162,156,12,i?color.gold:color.muted,'center',true);if(!it){icon(c,scene,cmp.candidate.slot,x+12,180,60,true);txt(c,'Slot vazio',x+82,192,17,color.muted,'left',true);return;}icon(c,scene,it.slot,x+12,180,60);txt(c,title(it),x+82,192,it.name.length>22?14:17,color.gold,'left',true);if(it.rarity)txt(c,model.rarities[it.rarity]+' • +'+it.level,x+82,214,12,color.muted);Object.entries(it.bonuses).forEach(([k,v],j)=>txt(c,bonus(k,v),x+82,240+j*22,13,tone(v)));if(it.traits?.lavaImmune===true)txt(c,'Imunidade à lava',x+82,285,13,color.green);});txt(c,controls.impact??'IMPACTO DA SUBSTITUIÇÃO',105,326,13,color.gold,'left',true);const gap=Math.min(27,88/Math.max(1,cmp.changes.length-1));cmp.changes.forEach((d,i)=>{const y=348+i*gap;txt(c,d.label,110,y,15);txt(c,`${number(d.before)}${d.percent?'%':''} → ${number(d.after)}${d.percent?'%':''}`,566,y,14,color.muted,'right');const sign=d.delta>0?'+':d.delta<0?'−':'';txt(c,sign+number(Math.abs(d.delta))+(d.percent?' p.p.':''),746,y,15,d.delta>0?color.green:d.delta<0?color.red:color.muted,'right',true);});txt(c,cmp.current?controls.replaced??'O equipamento anterior será descartado ao substituir.':'Este slot está vazio.',430,452,13,color.muted,'center');(controls.options??(cmp.current?['Manter atual','Substituir']:['Não equipar','Equipar'])).forEach((s,i)=>{const x=95+i*345;ui.row(c,{x,y:478,w:325,h:48},menu.choice===i);txt(c,(menu.choice===i?'›  ':'')+s,x+162,502,17,menu.choice===i?color.gold:color.text,'center',true);});txt(c,controls.hint||'← →: selecionar • Enter / X: confirmar • Esc / O: manter',430,552,13,color.muted,'center');}finally{c.restore();}return true;}
 function drawOffer(scene,c,position,slot){
  const x=position.x-scene.cameraX,y=position.y-scene.cameraY;
  bmDesenharTesouro(c,scene.assets,treasure[slot],x,y,position.still);
 }
 function drawOffers(scene,mazeFog){if(!model.active(scene))return;const c=scene.ctx;c.save();try{
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
   const rewards=globalThis.BMAdventureFunctionalRewardRuntime;
   const maze=!!rewards?.replaces(scene,'maze');
   for(const o of model.available(scene)){
    const underFog=maze&&rewards.bound(scene,'boots',o.item.id);
    if(underFog!==!!mazeFog||underFog&&!globalThis.BMAdventureMazeRuntime.rewardVisible(scene,o,mazeFog))continue;
   const chest=globalThis.BMAdventureChest;
   const at=chest?chest.view(scene,o):o;
   if(!at)continue;
   const draw=()=>drawOffer(scene,c,at,o.item.slot);
   if(rewards)rewards.drawReward(scene,o.item.id,c,draw);else draw();
  }
 }finally{c.restore();}}
 return Object.freeze({icon,bonus,signed,tone,number,rows,open,action,draw,drawOffer,drawOffers});
});
