/* Blue Moon — menu compartilhado de personagem da Aventura. Usa a pausa nativa. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('../model/AdventureAttributePreview'),require('./AdventureEquipmentMenu'),require('./AdventureSkillsMenu'),require('./UIMenuRenderer'));
    else root.BMAdventureCharacterMenu=factory(root.BMAdventureAttributePreview,root.BMAdventureEquipmentMenu,root.BMAdventureSkillsMenu,root.BMUIMenuRenderer);
})(globalThis,function(preview,equipment,skills,ui){
    'use strict';
    const tabs=Object.freeze(['Atributos','Equipamentos','Habilidades']);
    const assets=Object.freeze({lyra:'lyraAdventureFull',sword:'lyraAdventureSword'});
    const colors={bg:'#11131e',panel:'#1b1d2b',edge:'#655b4e',gold:'#dfc28b',text:'#e8e3dd',muted:'#d1c7b8',green:'#95cba7'};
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
        if(menu.tab===2)return skills.action(scene,menu,name);
        if(menu.tab!==0)return null;
        if(name==='up'||name==='down'){const count=resetIndex+Number(preview.demo(scene));menu.row=(menu.row+(name==='up'?-1:1)+count)%count;return 'cursor';}
        if(name==='confirm'){
            const resetting=menu.row===resetIndex;
            const changed=resetting?preview.reset(scene):preview.allocate(scene,preview.allocatable[menu.row]);
            // Repor pontos encerra a referência visual anterior, sem fechar o menu.
            // Os próximos investimentos são comparados aos totais após a reposição.
            if(changed&&resetting){
                menu.initialValues=Object.freeze(Object.fromEntries(preview.snapshot(scene).attributes.map(d=>[d.id,d.value])));
            }
            return changed?'decision':null;
        }
        return null;
    }
    function txt(c,value,x,y,size=16,color=colors.text,align='left',bold=false){c.font=`${bold?'bold ':''}${size}px Arial`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(String(value),x,y);}
    function rect(c,x,y,w,h,fill=colors.panel,edge=colors.edge){c.fillStyle=fill;c.fillRect(x,y,w,h);if(edge){c.strokeStyle=edge;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}}
    function fit(c,image,x,y,w,h){if(!image||image.complete===false)return;const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;if(!(iw>0&&ih>0))return;const scale=Math.min(w/iw,h/ih);const dw=iw*scale,dh=ih*scale;c.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);}
    function attributeRows(c,scene,menu){
        const state=preview.snapshot(scene), demo=preview.demo(scene), enabled=preview.canAllocate(scene)&&state.points>0;
        txt(c,'Pontos disponíveis',379,148,17,colors.gold,'left',true);txt(c,state.points,790,148,24,colors.gold,'right',true);
        txt(c,'ATRIBUTO',389,184,12,colors.muted,'left',true);txt(c,'TOTAL',726,184,12,colors.muted,'right',true);
        state.attributes.forEach((d,i)=>{
            const y=199+i*37, selected=!!d.step&&menu.row===i;
            ui.row(c,{x:379,y,w:411,h:34},selected);
            txt(c,d.label,389,y+19,15,colors.text,'left',selected);
            txt(c,d.value+(d.percent?'%':''),726,y+19,17,d.value>menu.initialValues[d.id]?colors.green:colors.text,'right',true);
            if(d.step){rect(c,746,y+6,32,26,enabled?'#554634':'#2c2c35',enabled?'#ae8f61':'#45434b');txt(c,'+',762,y+19,19,enabled?colors.gold:colors.muted,'center',true);}
            else txt(c,'—',762,y+19,15,colors.muted,'center');
        });
        const selected=menu.row===resetIndex;
        if(demo){
            ui.row(c,{x:379,y:499,w:411,h:34},selected);
            txt(c,'Repor pontos de teste',389,516,15,state.points<state.total?colors.gold:colors.muted,'left',selected);
        }else{
            txt(c,'Pontos investidos: '+(state.total-state.points)+' / '+state.total,389,516,15,colors.muted);
            if(!preview.canAllocate(scene))txt(c,'Distribuição disponível fora do combate.',389,534,12,colors.gold);
        }
        const current=state.attributes[menu.row];
        txt(c,selected&&demo?'Restaura apenas a distribuição demonstrativa.':current?.description||'',379,550,12,colors.muted);
    }
    function draw(scene,menu,controls={}){
        if(!menu||!preview.active(scene))return false;
        const c=scene.ctx, w=scene.w,h=scene.h;
        c.save();try{
            c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowBlur=0;c.imageSmoothingEnabled=true;
            c.fillStyle='#090b12';c.fillRect(0,0,w,h);
            const scale=Math.min(w/860,h/640);c.translate((w-860*scale)/2,(h-640*scale)/2);c.scale(scale,scale);
            ui.panel(c,scene.assets,{x:24,y:22,w:812,h:596},'character');
            txt(c,'LYRA',46,49,24,colors.gold,'left',true);
            txt(c,'Nível '+preview.level(scene),812,49,17,colors.gold,'right',true);
            tabs.forEach((label,i)=>{const x=46+i*256;ui.row(c,{x,y:76,w:250,h:40},i===menu.tab);txt(c,label,x+125,96,17,i===menu.tab?colors.gold:colors.muted,'center',i===menu.tab);});
            rect(c,46,130,312,435,'#241f23','#77645d');
            // Transparent artwork fitted without stretching; separate reusable assets.
            fit(c,scene.assets.img(assets.lyra),52,143,246,405);
            fit(c,scene.assets.img(assets.sword),292,173,59,365);
            if(menu.tab===0)attributeRows(c,scene,menu);else if(menu.tab===1)equipment.rows(c,scene,menu);else skills.rows(c,scene,menu);
            if(preview.demo(scene))txt(c,'Pontos de teste',46,584,12,colors.muted);
            txt(c,controls.tabs||'← → / T Y / L1 R1: abas',812,581,12,colors.muted,'right');
            txt(c,menu.tab!==0?(controls.equipmentActions||'↑ ↓: consultar • Esc / O: voltar'):(controls.actions||'↑ ↓: selecionar • Enter / X: aplicar • Esc / O: voltar'),812,600,12,colors.muted,'right');
        }finally{c.restore();}
        return true;
    }
    return Object.freeze({open,action,draw,tabs,assets});
});
