/* Blue Moon — menu compartilhado de personagem da Aventura. Usa a pausa nativa. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('../model/AdventureAttributePreview'),require('./AdventureEquipmentMenu'));
    else root.BMAdventureCharacterMenu=factory(root.BMAdventureAttributePreview,root.BMAdventureEquipmentMenu);
})(globalThis,function(preview,equipment){
    'use strict';
    const tabs=Object.freeze(['Atributos','Equipamentos','Habilidades']);
    const assets=Object.freeze({lyra:'lyraAdventureFull',sword:'lyraAdventureSword'});
    const colors={bg:'#11131e',panel:'#1b1d2b',edge:'#655b4e',gold:'#dfc28b',text:'#e8e3dd',muted:'#a8a2b5',green:'#95cba7'};
    const resetIndex=preview.allocatable.length;
    function open(scene){
        const state=preview.snapshot(scene);
        if(!state)return null;
        // Referência visual exclusiva desta abertura; a distribuição continua na run.
        return {tab:0,row:0,initialValues:Object.freeze(Object.fromEntries(state.attributes.map(d=>[d.id,d.value])))};
    }
    // The pause owner is responsible for inputs, sound, focus and the simulation clock.
    function action(scene,menu,name){
        if(!menu||!preview.active(scene))return 'close';
        if(name==='back'||name==='start')return 'close';
        if(['left','right','previous','next'].includes(name)){
            menu.tab=(menu.tab+(['left','previous'].includes(name)?-1:1)+tabs.length)%tabs.length;menu.row=0;return 'cursor';
        }
        if(menu.tab===1){if(name==='up'||name==='down'){menu.row=(menu.row+(name==='up'?-1:1)+4)%4;return 'cursor';}return null;}
        if(menu.tab!==0)return null;
        if(name==='up'||name==='down'){menu.row=(menu.row+(name==='up'?-1:1)+resetIndex+1)%(resetIndex+1);return 'cursor';}
        if(name==='confirm'){
            const changed=menu.row===resetIndex?preview.reset(scene):preview.allocate(scene,preview.allocatable[menu.row]);
            return changed?'decision':null;
        }
        return null;
    }
    function txt(c,value,x,y,size=16,color=colors.text,align='left',bold=false){c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(value),x,y);}
    function rect(c,x,y,w,h,fill=colors.panel,edge=colors.edge){c.fillStyle=fill;c.fillRect(x,y,w,h);if(edge){c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
    function fit(c,image,x,y,w,h){if(!image||image.complete===false)return;const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;if(!(iw>0&&ih>0))return;const scale=Math.min(w/iw,h/ih);const dw=iw*scale,dh=ih*scale;c.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);}
    function attributeRows(c,scene,menu){
        const state=preview.snapshot(scene);
        txt(c,'Pontos disponíveis',379,148,17,colors.gold,'left',true);txt(c,state.points,790,148,24,colors.gold,'right',true);
        txt(c,'ATRIBUTO',389,184,12,colors.muted,'left',true);txt(c,'TOTAL',726,184,12,colors.muted,'right',true);
        state.attributes.forEach((d,i)=>{
            const y=199+i*37, selected=!!d.step&&menu.row===i;
            rect(c,379,y,411,34,selected?'#353045':'#202231',selected?'#d3af73':'#393747');
            txt(c,d.label,389,y+19,15,colors.text,'left',selected);
            txt(c,d.value+(d.percent?'%':''),726,y+19,17,d.value>menu.initialValues[d.id]?colors.green:colors.text,'right',true);
            if(d.step){rect(c,746,y+6,32,26,state.points?'#554634':'#2c2c35',state.points?'#ae8f61':'#45434b');txt(c,'+',762,y+19,19,state.points?colors.gold:colors.muted,'center',true);}
            else txt(c,'—',762,y+19,15,colors.muted,'center');
        });
        const selected=menu.row===resetIndex;
        rect(c,379,499,411,34,selected?'#353045':'#202231',selected?'#d3af73':'#393747');
        txt(c,'Repor pontos de teste',389,516,15,state.points<state.total?colors.gold:colors.muted,'left',selected);
        const current=state.attributes[menu.row];
        txt(c,selected?'Restaura apenas a distribuição demonstrativa.':current?.description||'',379,550,12,colors.muted);
    }
    function emptyTab(c,menu){
        txt(c,tabs[menu.tab],379,151,21,colors.gold,'left',true);
        if(menu.tab===1){
            ['Espada','Tronco','Botas','Bracelete'].forEach((label,i)=>{const y=185+i*72;rect(c,379,y,411,60,'#202231','#393747');txt(c,label,397,y+20,17,colors.text,'left',true);txt(c,'Ainda não implementado',397,y+43,13,colors.muted);});
            txt(c,'A seleção de equipamentos será adicionada na Etapa 4.',379,506,13,colors.muted);
        }else{
            rect(c,379,185,411,115,'#202231','#393747');txt(c,'Nenhuma habilidade demonstrativa',584,230,16,colors.muted,'center');txt(c,'Aba reservada para a Etapa 5.',584,258,13,colors.muted,'center');
        }
    }
    function draw(scene,menu,controls={}){
        if(!menu||!preview.active(scene))return false;
        const c=scene.ctx, w=scene.w,h=scene.h;
        c.save();try{
            c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;
            c.fillStyle='#090b12';c.fillRect(0,0,w,h);
            const scale=Math.min(w/860,h/640);c.translate((w-860*scale)/2,(h-640*scale)/2);c.scale(scale,scale);
            rect(c,24,22,812,596,colors.bg,colors.edge);
            txt(c,'LYRA',46,49,24,colors.gold,'left',true);
            txt(c,'Nível '+(controls.level??1),812,49,17,colors.gold,'right',true);
            tabs.forEach((label,i)=>{const x=46+i*256;rect(c,x,76,250,40,i===menu.tab?'#393145':'#1f2230',i===menu.tab?'#d3af73':'#514c53');txt(c,label,x+125,96,17,i===menu.tab?colors.gold:colors.muted,'center',i===menu.tab);});
            rect(c,46,130,312,435,'#191b27','#4f4953');
            // Transparent artwork fitted without stretching; separate reusable assets.
            fit(c,scene.assets.img(assets.lyra),52,143,246,405);
            fit(c,scene.assets.img(assets.sword),292,173,59,365);
            if(menu.tab===0)attributeRows(c,scene,menu);else if(menu.tab===1)equipment.rows(c,scene,menu);else emptyTab(c,menu);
            txt(c,'Prévia visual — dados fictícios',46,584,12,colors.muted);
            txt(c,controls.tabs||'← → / T Y / L1 R1: abas',812,581,12,colors.muted,'right');
            txt(c,menu.tab===1?(controls.equipmentActions||'↑ ↓: consultar • Esc / O: voltar'):(controls.actions||'↑ ↓: selecionar • Enter / X: aplicar • Esc / O: voltar'),812,600,12,colors.muted,'right');
        }finally{c.restore();}
        return true;
    }
    return Object.freeze({open,action,draw,tabs,assets});
});
