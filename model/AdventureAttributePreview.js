/* Blue Moon — dados demonstrativos do menu de personagem. Sem efeitos no combate. */
(function(root,factory){
    const api=factory(typeof module==='object'&&module.exports?require('./AdventureEquipment'):root.BMAdventureEquipment);
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BMAdventureAttributePreview=api;
})(globalThis,function(equipment){
    'use strict';
    const definitions=Object.freeze([
        {id:'hp',label:'Vida máxima',base:100,step:5,description:'Quantidade máxima de vida da Lyra.'},
        {id:'physicalAttack',label:'Ataque físico',base:24,step:1,description:'Dano dos ataques físicos, como a espada.'},
        {id:'magicAttack',label:'Ataque mágico',base:18,step:1,description:'Dano dos ataques mágicos.'},
        {id:'physicalDefense',label:'Defesa',base:12,step:1,description:'Redução do dano recebido.'},
        {id:'maxMana',label:'Mana máxima',base:50,description:'Quantidade máxima de mana da Lyra.'},
        {id:'movementSpeed',label:'Velocidade',base:105,percent:true,description:'Velocidade relativa de deslocamento.'},
        {id:'attackSpeed',label:'Destreza',base:110,percent:true,description:'Velocidade relativa dos ataques.'},
        {id:'cooldownReduction',label:'Redução de recarga',base:5,percent:true,description:'Redução do tempo de recarga de habilidades.'}
    ].map(Object.freeze));
    const POINTS=3, allocatable=Object.freeze(definitions.filter(d=>d.step).map(d=>d.id));
    const sessions=new WeakMap();
    function active(scene){return scene?._bmMode==='adventure'&&!!scene._bmAdventure&&scene.stageIndex===scene._bmAdventure.stageIndex;}
    function state(scene){
        if(!active(scene))return null;
        const run=scene._bmAdventure;
        if(!sessions.has(run))sessions.set(run,{points:POINTS,spent:Object.fromEntries(allocatable.map(id=>[id,0]))});
        return sessions.get(run);
    }
    // Recalcular a partir dos quatro slots atuais: nunca acumular bônus de itens descartados.
    // Atributos percentuais são expressos em pontos percentuais nesta prévia.
    function compose(d,s,items){
        const spent=s.spent[d.id]||0;
        const invested=spent*(d.step||0);
        const equipmentBonus=items.reduce((sum,item)=>sum+(item.bonuses[d.id]||0),0);
        return {...d,spent,invested,equipmentBonus,value:d.base+invested+equipmentBonus};
    }
    function value(scene,id){
        const s=state(scene),d=definitions.find(a=>a.id===id);
        return s&&d?compose(d,s,equipment.snapshot(scene)).value:null;
    }
    function snapshot(scene){
        const s=state(scene);if(!s)return null;
        const items=equipment.snapshot(scene);
        return {points:s.points,total:POINTS,attributes:definitions.map(d=>compose(d,s,items))};
    }
    function allocate(scene,id){const s=state(scene);if(!s||s.points<=0||!allocatable.includes(id))return false;s.spent[id]++;s.points--;return true;}
    function reset(scene){const s=state(scene);if(!s||s.points===POINTS)return false;s.points=POINTS;for(const id of allocatable)s.spent[id]=0;return true;}
    return Object.freeze({active,snapshot,value,allocate,reset,allocatable,definitions,POINTS});
});
