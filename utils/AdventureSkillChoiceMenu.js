/* Modal de escolha: sem loop próprio, sem listeners e sem alterar o relógio. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../model/AdventureSkillRewards'):root.BMAdventureSkillRewards,common?require('../model/AdventureEquipment'):root.BMAdventureEquipment,common?require('./UIMenuRenderer'):root.BMUIMenuRenderer,common?require('./UIHUDRenderer'):root.BMUIHUDRenderer);if(common)module.exports=api;else root.BMAdventureSkillChoiceMenu=api;})(globalThis,function(rewards,attributes,ui,hud){
 'use strict';
 const gold='#dfc28b',white='#e8e3dd',muted='#d1c7b8',green='#95cba7';
 function text(c,s,x,y,size=15,color=white,align='left',bold=false,max=700){c.font=`${bold?'bold ':''}${size}px Arial`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y,max);}
 function rect(c,x,y,w,h,bg,edge){c.fillStyle=bg;c.fillRect(x,y,w,h);if(edge){c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
 function open(scene,offer){return rewards.options(scene,offer).length?{offer,index:0,confirming:false}:null;}
 function action(scene,menu,name){if(!menu)return 'close';const list=rewards.options(scene,menu.offer);if(!list.length)return 'close';menu.index=Math.min(menu.index,list.length-1);
  if(name==='back'||name==='start'){if(menu.confirming){menu.confirming=false;return 'cursor';}return 'close';}
  if(menu.confirming){if(name==='confirm'){return rewards.claim(scene,menu.offer,list[menu.index].id)?'claimed':'close';}return null;}
  if(['left','right','up','down'].includes(name)){menu.index=(menu.index+(['left','up'].includes(name)?-1:1)+list.length)%list.length;return 'cursor';}
  if(name==='confirm'){menu.confirming=true;return 'decision';}return null;
 }
 function effectLines(level){if(!level)return [];const lines=Object.entries(level.bonuses).map(([k,v])=>`${attributes.stats[k]||k}: ${v>=0?'+':''}${v}${attributes.percent.includes(k)?'%':''}`);if(level.detail)lines.push(level.detail);lines.push(...level.details);return lines;}
 function wrap(c,s,max){c.font='14px Arial';const lines=[''];for(const w of s.split(' ')){const next=(lines.at(-1)+' '+w).trim();if(lines.at(-1)&&c.measureText?.(next)?.width>max)lines.push(w);else lines[lines.length-1]=next;}return lines;}
 function draw(scene,menu,controls={}){if(!menu)return false;const list=rewards.options(scene,menu.offer);if(!list.length)return false;const c=scene.ctx;c.save();try{
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.fillStyle='#090b12';c.fillRect(0,0,scene.w,scene.h);const scale=Math.min(scene.w/860,scene.h/640);c.translate((scene.w-860*scale)/2,(scene.h-640*scale)/2);c.scale(scale,scale);
  ui.panel(c,scene.assets,{x:30,y:30,w:800,h:580},'skillChoice');text(c,'ESCOLHA UMA HABILIDADE',430,65,24,gold,'center',true);text(c,'Apenas uma opção por recompensa.',430,100,15,muted,'center');
  const width=242,gap=12,start=(860-(list.length*width+(list.length-1)*gap))/2;
  list.forEach((d,i)=>{const x=start+i*(width+gap),sel=i===menu.index;ui.row(c,{x,y:130,w:width,h:355},sel);hud.slot(c,scene.assets,{x:x+91,y:151,w:60,h:60},'consumable',{bg:'#201d25'});text(c,d.glyph,x+121,181,28,d.color,'center',true);text(c,d.name,x+121,235,17,white,'center',true,width-16);text(c,d.level?'EVOLUÇÃO':'NOVA HABILIDADE',x+121,263,13,d.level?gold:green,'center',true);text(c,d.level?`Nível ${d.level} → ${d.nextLevel}`:`Nível ${d.nextLevel}`,x+121,287,16,gold,'center',true);
   for(let j=0;j<d.maxLevel;j++)rect(c,x+78+j*30,306,24,7,j<d.nextLevel?'#c3a46f':'#484454');
   if(d.current){text(c,'ATUAL',x+12,337,11,muted,'left',true);effectLines(d.current).slice(0,3).forEach((s,j)=>text(c,s,x+12,352+j*15,12,muted,'left',false,width-24));}
   text(c,d.current?'APÓS EVOLUÇÃO':'EFEITO',x+12,398,11,muted,'left',true);effectLines(d.next).slice(0,3).forEach((s,j)=>text(c,s,x+12,414+j*16,13,green,'left',false,width-24));
   if(sel)text(c,'› SELECIONADA',x+121,469,12,gold,'center',true);
  });
  // O que o próximo nível faz, por extenso; as demais habilidades mantêm a descrição geral.
  const says=wrap(c,list[menu.index]?.next.text??list[menu.index]?.description??'',750);says.forEach((s,i)=>text(c,s,430,507+i*17,14,white,'center',false,750));
  if(menu.confirming){ui.row(c,{x:90,y:530,w:680,h:43},true);text(c,`Confirmar ${list[menu.index].name}?`,430,551,17,gold,'center',true);text(c,controls.confirm||'Enter / X: confirmar • Esc / O: voltar à escolha',430,590,13,muted,'center');}
  else text(c,controls.select||'← →: selecionar • Enter / X: escolher • Esc / O: adiar',430,571,13,muted,'center');
 }finally{c.restore();}return true;}
 function drawMarker(c,scene,x,y,still){c.save();try{bmDesenharTesouro(c,scene.assets,'treasureGrimoire',x,y,still);}finally{c.restore();}}
 function drawMarkers(scene){const list=rewards.available(scene);if(!list.length)return;const c=scene.ctx;c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';for(const o of list)drawMarker(c,scene,o.x-scene.cameraX,o.y-scene.cameraY);}finally{c.restore();}}
 return Object.freeze({open,action,draw,drawMarker,drawMarkers});
});
