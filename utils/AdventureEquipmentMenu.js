/* Renderização dos equipamentos e da comparação. Sem listeners ou loop próprio. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('../model/AdventureEquipment'),require('./UIMenuRenderer'),require('./UIHUDRenderer'));else root.BMAdventureEquipmentMenu=factory(root.BMAdventureEquipment,root.BMUIMenuRenderer,root.BMUIHUDRenderer);})(globalThis,function(model,ui,hud){
 'use strict';
 const color={gold:'#dfc28b',text:'#e8e3dd',muted:'#d1c7b8',green:'#95cba7',red:'#ed9393'};
 const txt=(c,s,x,y,size=15,col=color.text,align='left',bold=false)=>{c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(String(s),x,y);};
 function rect(c,x,y,w,h,bg='#202231',edge='#393747'){c.fillStyle=bg;c.fillRect(x,y,w,h);c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}
 const glyph={sword:'E',body:'T',boots:'B',bracelet:'M'};
 function icon(c,scene,slot,x,y,size,alpha=1){hud.slot(c,scene.assets,{x,y,w:size,h:size},'consumable',{bg:'#201d25',alpha});const im=slot==='sword'?scene.assets?.img('lyraAdventureSword'):null;const iw=im?.naturalWidth||im?.width,ih=im?.naturalHeight||im?.height;if(im&&im.complete!==false&&iw>0&&ih>0){const sc=Math.min((size-6)/iw,(size-6)/ih);c.drawImage(im,x+(size-iw*sc)/2,y+(size-ih*sc)/2,iw*sc,ih*sc);}else txt(c,glyph[slot],x+size/2,y+size/2,Math.round(size*.43),color.gold,'center',true);}
 const bonus=(k,v)=>`${model.stats[k]} +${v}${model.percent.includes(k)?'%':''}`;
 function rows(c,scene,menu){const list=model.snapshot(scene);txt(c,'EQUIPAMENTOS ATUAIS',379,150,15,color.gold,'left',true);list.forEach((item,i)=>{const y=174+i*74,sel=i===menu.row;ui.row(c,{x:379,y,w:411,h:68},sel);icon(c,scene,item.slot,389,y+10,46);txt(c,model.labels[item.slot],446,y+12,12,color.muted);txt(c,item.name,446,y+30,16,color.text,'left',true);txt(c,Object.entries(item.bonuses).map(([k,v])=>bonus(k,v)).join('  •  '),446,y+50,11,color.green);});const item=list[menu.row];if(item){txt(c,item.name,379,490,15,color.gold,'left',true);txt(c,item.description,379,515,12,color.muted);txt(c,'Substituições acontecem ao encontrar equipamentos.',379,545,12,color.muted);}}
 function open(scene,offer){return model.begin(scene,offer)?{offer,choice:0}:null;}
 function action(scene,menu,name){if(!menu||!model.active(scene))return 'close';if(name==='back'||name==='start')return 'close';if(['left','right','up','down'].includes(name)){menu.choice=1-menu.choice;return 'cursor';}if(name==='confirm'){if(menu.choice===1)model.replace(scene,menu.offer);return 'close';}return null;}
 function draw(scene,menu,controls={}){const cmp=menu&&model.compare(scene,menu.offer);if(!cmp)return false;const c=scene.ctx,w=scene.w,h=scene.h;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;c.fillStyle='#090b12';c.fillRect(0,0,w,h);const sc=Math.min(w/860,h/640);c.translate((w-860*sc)/2,(h-640*sc)/2);c.scale(sc,sc);ui.panel(c,scene.assets,{x:75,y:52,w:710,h:536},'equipment');txt(c,'EQUIPAMENTO ENCONTRADO',430,83,23,color.gold,'center',true);txt(c,model.labels[cmp.candidate.slot],430,113,15,color.muted,'center');[cmp.current,cmp.candidate].forEach((it,i)=>{const x=95+i*345;ui.row(c,{x,y:136,w:325,h:166},false);txt(c,i?'NOVO EQUIPAMENTO':'EQUIPAMENTO ATUAL',x+162,156,12,i?color.gold:color.muted,'center',true);icon(c,scene,it.slot,x+12,180,60);txt(c,it.name,x+82,192,17,color.gold,'left',true);Object.entries(it.bonuses).forEach(([k,v],j)=>txt(c,bonus(k,v),x+82,223+j*22,13,color.text));if(it.traits?.lavaImmune===true)txt(c,'Imunidade à lava',x+82,285,13,color.green);});txt(c,'IMPACTO DA SUBSTITUIÇÃO',105,326,13,color.gold,'left',true);cmp.changes.forEach((d,i)=>{const y=348+i*27;txt(c,d.label,110,y,15);txt(c,`${d.before}${d.percent?'%':''} → ${d.after}${d.percent?'%':''}`,566,y,14,color.muted,'right');const sign=d.delta>0?'+':d.delta<0?'−':'';txt(c,sign+Math.abs(d.delta)+(d.percent?' p.p.':''),746,y,15,d.delta>0?color.green:d.delta<0?color.red:color.muted,'right',true);});txt(c,'O equipamento anterior será descartado ao substituir.',430,452,13,color.muted,'center');['Manter atual','Substituir'].forEach((s,i)=>{const x=95+i*345;ui.row(c,{x,y:478,w:325,h:48},menu.choice===i);txt(c,(menu.choice===i?'›  ':'')+s,x+162,502,17,menu.choice===i?color.gold:color.text,'center',true);});txt(c,controls.hint||'← →: selecionar • Enter / X: confirmar • Esc / O: manter',430,552,13,color.muted,'center');}finally{c.restore();}return true;}
 const treasure={sword:'treasureSword',body:'treasureBody',boots:'treasureBoots',bracelet:'treasureBracelet'};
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
 return Object.freeze({rows,open,action,draw,drawOffer,drawOffers});
});
