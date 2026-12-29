/* Consulta das habilidades. A pausa e a captura de entrada pertencem ao menu pai. */
(function(root,factory){
    const common=typeof module==='object'&&module.exports;
    const api=factory(common?require('../model/AdventureSkills'):root.BMAdventureSkills,
        common?require('../model/AdventureEquipment'):root.BMAdventureEquipment,
        common?require('./UIMenuRenderer'):root.BMUIMenuRenderer,
        common?require('./UIHUDRenderer'):root.BMUIHUDRenderer,
        common?()=>require('./AdventureUltimateMenu'):()=>root.BMAdventureUltimateMenu,
        common?()=>require('../model/AdventureUltimate'):()=>root.BMAdventureUltimate);
    if(common)module.exports=api;else root.BMAdventureSkillsMenu=api;
})(globalThis,function(model,attributes,ui,hud,getMenu,getUltimate){
    'use strict';
    const VISIBLE=5;
    const colors={gold:'#dfc28b',text:'#e8e3dd',muted:'#d1c7b8',green:'#95cba7'};
    function text(c,s,x,y,size=14,color=colors.text,align='left',bold=false,max=400){c.font=`${bold?'bold ':''}${size}px Arial`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y,max);}
    function rect(c,x,y,w,h,bg,edge){c.fillStyle=bg;c.fillRect(x,y,w,h);if(edge){c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
    function selection(menu,list,visible=VISIBLE){const n=list.length;menu.skillRow=Math.max(0,Math.min(n-1,menu.skillRow||0));menu.skillScroll=Math.max(0,Math.min(Math.max(0,n-visible),menu.skillScroll||0));if(menu.skillRow<menu.skillScroll)menu.skillScroll=menu.skillRow;if(menu.skillRow>=menu.skillScroll+visible)menu.skillScroll=menu.skillRow-visible+1;}
    function action(scene,menu,name){const visible=getUltimate()?.snapshot(scene)?.acquired?3:VISIBLE;const list=model.snapshot(scene);if(!list.length||!['up','down'].includes(name))return null;selection(menu,list,visible);if(list.length===1)return null;menu.skillRow=(menu.skillRow+(name==='up'?-1:1)+list.length)%list.length;selection(menu,list,visible);return 'cursor';}
    function rows(c,scene,menu){const list=model.snapshot(scene);const pinned=!!getMenu()?.pinned(c,scene),visible=pinned?3:VISIBLE;selection(menu,list,visible);
        text(c,'HABILIDADES ADQUIRIDAS',379,pinned?285:150,15,colors.gold,'left',true);text(c,list.length,790,pinned?285:150,14,colors.muted,'right');
        if(!list.length){ui.row(c,{x:379,y:pinned?307:185,w:411,h:115},false);text(c,'Nenhuma habilidade adquirida',584,pinned?352:230,16,colors.muted,'center');text(c,'As habilidades serão obtidas durante a jornada.',584,pinned?380:258,13,colors.muted,'center');return;}
        for(const [i,d] of list.slice(menu.skillScroll,menu.skillScroll+visible).entries()){
            const y=pinned?300+i*48:174+i*52,sel=menu.skillScroll+i===menu.skillRow;
            ui.row(c,{x:379,y,w:411,h:pinned?44:48},sel);
            hud.slot(c,scene.assets,{x:387,y:y+7,w:34,h:34},'consumable',{bg:'#201d25'});text(c,d.glyph,404,y+24,19,d.color,'center',true);
            text(c,d.name,432,y+14,16,colors.text,'left',sel,270);
            for(let j=0;j<d.maxLevel;j++)rect(c,433+j*24,y+30,20,6,j<d.level?'#c3a46f':'#484454');
            text(c,`${d.level}/${d.maxLevel}`,516,y+33,11,colors.muted);if(d.level===d.maxLevel)text(c,'MÁX.',776,y+24,12,colors.gold,'right',true);
        }
        if(list.length>visible)text(c,`${menu.skillScroll+1}–${Math.min(list.length,menu.skillScroll+visible)} de ${list.length}   ↑ ↓`,790,pinned?445:440,11,colors.muted,'right');
        const d=list[menu.skillRow];
        ui.row(c,{x:379,y:452,w:411,h:111},false);text(c,d.name,389,467,16,colors.gold,'left',true,280);text(c,`Nível ${d.level}/${d.maxLevel}`,780,467,12,colors.muted,'right');
        text(c,d.description,389,491,13,colors.text,'left',false,391);
        const lines=Object.entries(d.current.bonuses).map(([k,v])=>`${attributes.stats[k]||k}: ${v>=0?'+':''}${v}${attributes.percent.includes(k)?'%':''}`);
        if(d.current.detail)lines.push(d.current.detail);lines.push(...d.current.details);
        lines.slice(0,3).forEach((line,i)=>text(c,line,389,512+i*18,13,colors.green,'left',false,391));
        if(d.current.effect)text(c,'Efeito de combate demonstrativo.',389,550,11,colors.muted,'left');
    }
    return Object.freeze({VISIBLE,action,rows});
});
