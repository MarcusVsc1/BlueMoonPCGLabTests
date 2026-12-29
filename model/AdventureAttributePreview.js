/* Blue Moon — Estado de distribuição e composição dos atributos da Aventura. */
(function(root,factory){
    const api=factory(typeof module==='object'&&module.exports?require('./AdventureEquipment'):root.BMAdventureEquipment,typeof module==='object'&&module.exports?require('./AdventureSkills'):root.BMAdventureSkills,typeof module==='object'&&module.exports?require('./AdventureAttributeMath'):root.BMAdventureAttributeMath,typeof module==='object'&&module.exports?require('./AdventureStatusSystem'):root.BMAdventureStatusSystem);
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BMAdventureAttributePreview=api;
})(globalThis,function(equipment,skills,math,status){
    'use strict';
    const definitions=math.definitions;
    const POINTS=3, config=Object.freeze({pointsPerLevel:3}), allocatable=Object.freeze(definitions.filter(d=>d.step).map(d=>d.id));
    const sessions=new WeakMap();
    function active(scene){return scene?._bmMode==='adventure'&&!!scene._bmAdventure&&scene.stageIndex===scene._bmAdventure.stageIndex;}
    function state(scene){
        if(!active(scene))return null;
        const run=scene._bmAdventure;
        if(!sessions.has(run))sessions.set(run,{demo:run.attributePointsDemo===true||(typeof location!=='undefined'&&new URLSearchParams(location.search).get('bmAdventurePoints')==='demo'),spent:Object.fromEntries(allocatable.map(id=>[id,0]))});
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
        const sum=(sources,field,id)=>sources.reduce((total,x)=>total+(x[field]?.[id]??0),0);
        return {points:available(scene,s),total:total(scene,s),level:lv,attributes:definitions.map(d=>math.compose(d,{
            level:lv,spent:(s.spent[d.id]||0)+(extra[d.id]??0),equipmentBonus:sum(items,'bonuses',d.id),skillBonus:skillBonuses[d.id]??0,statusBonus:statusBonuses[d.id]??0,
            percentBonus:sum(items,'percentBonuses',d.id)+sum(acquired.map(x=>x.current),'percentBonuses',d.id)
        }))};
    }
    function snapshot(scene){return project(scene);}
    // Ganho de um ponto, com a composição real do jogo. Somente leitura.
    function gain(scene,id){if(!allocatable.includes(id)||!state(scene))return null;const at=extra=>project(scene,undefined,extra).attributes.find(d=>d.id===id).value,before=at({}),after=at({[id]:1});return {before,after,delta:after-before};}
    function value(scene,id){return snapshot(scene)?.attributes.find(d=>d.id===id)?.value??null;}
    // healFrom: max HP before a progression gain (level up or HP point). Only those two pass it.
    function syncHealth(scene,healFrom){if(!active(scene)||!scene._bmAdventure.combatEnabled||!scene.pc)return null;const max=value(scene,'hp');if(healFrom!==undefined&&scene.pc.vidas>0)scene.pc.vidas+=Math.max(0,max-healFrom);scene.pc.maxVidas=max;scene.pc.vidas=Math.max(0,Math.min(max,scene.pc.vidas));return {current:scene.pc.vidas,max};}
    function allocate(scene,id){const s=state(scene);if(!s||!canAllocate(scene)||available(scene,s)<=0||!allocatable.includes(id))return false;const hpBefore=value(scene,'hp');s.spent[id]++;syncHealth(scene,hpBefore);return true;}
    function reset(scene){const s=state(scene);if(!s||!canReset(scene)||available(scene,s)===total(scene,s))return false;for(const id of allocatable)s.spent[id]=0;syncHealth(scene);return true;}
    return Object.freeze({active,snapshot,project,gain,value,level,syncHealth,allocate,reset,canAllocate,canReset,demo,config,allocatable,definitions,POINTS});
});
