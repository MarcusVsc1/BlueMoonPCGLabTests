/* Blue Moon — Estado de distribuição e composição dos atributos da Aventura. */
(function(root,factory){
    const api=factory(typeof module==='object'&&module.exports?require('./AdventureEquipment'):root.BMAdventureEquipment,typeof module==='object'&&module.exports?require('./AdventureSkills'):root.BMAdventureSkills,typeof module==='object'&&module.exports?require('./AdventureAttributeMath'):root.BMAdventureAttributeMath,typeof module==='object'&&module.exports?require('./AdventureStatusSystem'):root.BMAdventureStatusSystem,typeof module==='object'&&module.exports?()=>require('./AdventureMana'):()=>root.BMAdventureMana);
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BMAdventureAttributePreview=api;
})(globalThis,function(equipment,skills,math,status,getMana){
    'use strict';
    const definitions=math.definitions;
    const POINTS=3, config=Object.freeze({pointsPerLevel:3}), allocatable=Object.freeze(definitions.filter(d=>d.step).map(d=>d.id));
    const sessions=new WeakMap();
    function active(scene){return scene?._bmMode==='adventure'&&!!scene._bmAdventure&&scene.stageIndex===scene._bmAdventure.stageIndex;}
    function state(scene){
        if(!active(scene))return null;
        const run=scene._bmAdventure;
        if(!sessions.has(run))sessions.set(run,{demo:run.attributePointsDemo===true||(typeof location!=='undefined'&&new URLSearchParams(location.search).get('bmAdventurePoints')==='demo'),spent:Object.fromEntries(allocatable.map(id=>[id,0])),filled:{}});
        return sessions.get(run);
    }
    // AdventureProgression controla o nível da run. O perfil visual do HUD não o altera.
    function level(scene){return scene?._bmAdventure?.level??1;}
    // Orçamento derivado do nível: leituras e reinicializações não concedem pontos duas vezes.
    function total(scene,s){return s.demo?POINTS:(level(scene)-1)*config.pointsPerLevel;}
    function available(scene,s){return Math.max(0,total(scene,s)-Object.values(s.spent).reduce((a,b)=>a+b,0));}
    function demo(scene){return state(scene)?.demo===true;}
    // O menu de personagem utiliza a pausa nativa; inimigos vivos não impedem investimentos.
    function canAllocate(scene){return !!state(scene)&&scene.pc?.vidas>0;}
    function canReset(scene){return demo(scene)&&canAllocate(scene);}
    // extra: pontos hipotéticos, só para a prévia; nada é gasto.
    function project(scene,items=equipment.snapshot(scene),extra={}){
        const s=state(scene);if(!s)return null;
        const acquired=skills.snapshot(scene),skillBonuses=skills.bonuses(scene),statusBonuses=status?.modifiers(scene,scene.pc)??{},lv=level(scene);
        const points=id=>(s.spent[id]||0)+(extra[id]??0);
        const sum=(sources,field,id)=>sources.reduce((total,x)=>total+(x[field]?.[id]??0),0);
        return {points:available(scene,s),total:total(scene,s),level:lv,attributes:definitions.map(d=>math.compose(d,{
            level:lv,spent:points(d.id),linkedSpent:d.pointsFrom?points(d.pointsFrom.id):0,equipmentBonus:sum(items,'bonuses',d.id),skillBonus:skillBonuses[d.id]??0,statusBonus:statusBonuses[d.id]??0,
            percentBonus:sum(items,'percentBonuses',d.id)+sum(acquired.map(x=>x.current),'percentBonuses',d.id)
        }))};
    }
    function snapshot(scene){return project(scene);}
    // Ganhos de um ponto, com a composição real do jogo: o do próprio atributo e, em seguida, os vinculados a ele. Somente leitura.
    function gains(scene,id){if(!allocatable.includes(id)||!state(scene))return [];const now=project(scene).attributes,next=project(scene,undefined,{[id]:1}).attributes;
        return definitions.map((d,i)=>({id:d.id,label:d.label,linked:d.pointsFrom?.id===id,before:now[i].value,after:next[i].value,delta:next[i].value-now[i].value})).filter(g=>g.id===id||g.linked).sort((a,b)=>a.linked-b.linked);}
    function gain(scene,id){const g=gains(scene,id)[0];return g?{before:g.before,after:g.after,delta:g.delta}:null;}
    function value(scene,id){return snapshot(scene)?.attributes.find(d=>d.id===id)?.value??null;}
    // healFrom: max HP before a progression gain (level up or HP point). Only those two pass it.
    function syncHealth(scene,healFrom){if(!active(scene)||!scene._bmAdventure.combatEnabled||!scene.pc)return null;const max=value(scene,'hp');if(healFrom!==undefined&&scene.pc.vidas>0)scene.pc.vidas+=Math.max(0,max-healFrom);scene.pc.maxVidas=max;scene.pc.vidas=Math.max(0,Math.min(max,scene.pc.vidas));return {current:scene.pc.vidas,max};}
    // Só age quando os pontos mudaram a capacidade; fill: também preenche a diferença.
    function syncMana(scene,before,fill){if(value(scene,'maxMana')!==before)getMana()?.syncCapacity(scene,fill?before:undefined);}
    function allocate(scene,id){const s=state(scene);if(!s||!canAllocate(scene)||available(scene,s)<=0||!allocatable.includes(id))return false;const hpBefore=value(scene,'hp'),manaBefore=value(scene,'maxMana');s.spent[id]++;syncHealth(scene,hpBefore);
        // Cada ponto preenche a Mana que criou uma única vez na Partida: repor os pontos de teste e investir de novo não a devolve.
        const first=s.spent[id]>(s.filled[id]??0);if(first)s.filled[id]=s.spent[id];syncMana(scene,manaBefore,first);return true;}
    function reset(scene){const s=state(scene);if(!s||!canReset(scene)||available(scene,s)===total(scene,s))return false;const manaBefore=value(scene,'maxMana');for(const id of allocatable)s.spent[id]=0;syncHealth(scene);syncMana(scene,manaBefore,false);return true;}
    return Object.freeze({active,snapshot,project,gain,gains,value,level,syncHealth,allocate,reset,canAllocate,canReset,demo,config,allocatable,definitions,POINTS});
});
