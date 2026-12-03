/* Habilidades da Aventura: catálogo imutável e níveis pertencentes à run. */
(function(root,factory){
    const common=typeof module==='object'&&module.exports;
    const api=factory(common?()=>require('./AdventureMana'):()=>root.BMAdventureMana);
    if(common)module.exports=api;else root.BMAdventureSkills=api;
})(globalThis,function(getMana){
    'use strict';
    const MAX_LEVEL=3;
    // Os números são valores totais por nível, não incrementos cumulativos.
    // Efeitos comportamentais são descritores consumidos pelo sistema de combate.
    const define=(id,name,glyph,color,description,levels)=>Object.freeze({id,name,glyph,color,description,
        levels:Object.freeze(levels.map(l=>Object.freeze({...l,bonuses:Object.freeze(l.bonuses||{})})))});
    const linear=(key,values)=>values.map(v=>({bonuses:{[key]:v}}));
    const effect=(key,values,format)=>values.map(v=>({effect:Object.freeze({kind:key,value:v}),detail:format(v)}));
    const catalog=Object.freeze([
        define('flame-blade','Lâmina flamejante','F','#e39c64','Golpes de espada causam queimadura por até 3 segundos, sem acumular.',effect('burnDamage',[10,20,30],v=>`Queimadura: +${v}% do dano em 3s.`)),
        define('piercing','Projétil perfurante','P','#9d8ae3','A bola de fogo atravessa inimigos antes do último impacto.',effect('pierce',[1,2,3],v=>`Atravessa ${v}; até ${v+1} alvos.`)),
        define('vitality','Vitalidade','V','#dc7885','Aumenta a capacidade de vida.',linear('hp',[5,10,15])),
        define('quick-steps','Passos ligeiros','A','#83c6ae','Aumenta a velocidade de deslocamento.',linear('movementSpeed',[5,10,15])),
        define('arcane-reserve','Reserva arcana','M','#78aaf0','Aumenta a capacidade de mana.',linear('maxMana',[5,10,15])),
        define('iron-guard','Guarda de ferro','G','#c0bdca','Aumenta a defesa.',linear('physicalDefense',[2,4,6])),
        define('focus','Concentração','C','#c7a1ea','Aumenta o ataque mágico.',linear('magicAttack',[3,6,9])),
        define('blade-mastery','Maestria da espada','E','#e0c28b','Aumenta o ataque físico.',linear('physicalAttack',[3,6,9]))
    ]);
    const byId=new Map(catalog.map(d=>[d.id,d]));
    const sessions=new WeakMap(),previewed=new WeakSet();
    const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
    function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,new Map());return sessions.get(run);}
    function snapshot(scene){const s=state(scene);return s?Array.from(s,([id,level])=>{const d=byId.get(id);return {...d,level,maxLevel:MAX_LEVEL,current:d.levels[level-1]};}):[];}
    function bonuses(scene){const total={};for(const skill of snapshot(scene))for(const [id,v] of Object.entries(skill.current.bonuses))total[id]=(total[id]||0)+v;return total;}
    function acquire(scene,id){const s=state(scene);if(!s||!byId.has(id))return false;const level=s.get(id)||0;if(level>=MAX_LEVEL)return false;s.set(id,level+1);getMana().syncCapacity(scene);return true;}
    // Perfil explícito de QA, aplicado uma única vez por cena/página. Reinício limpa a run.
    function initialize(scene,profile=typeof location!=='undefined'?new URLSearchParams(location.search).get('bmAdventureSkills'):null){
        if(!active(scene)||!['demo','many'].includes(profile)||previewed.has(scene))return false;
        previewed.add(scene);
        const demo=[['flame-blade',2],['piercing',1],['vitality',3],['quick-steps',1]];
        const entries=profile==='many'?[...demo,['arcane-reserve',2],['iron-guard',1],['focus',2],['blade-mastery',1]]:demo;
        for(const [id,level] of entries)for(let i=0;i<level;i++)acquire(scene,id);
        return true;
    }
    return Object.freeze({MAX_LEVEL,catalog,active,snapshot,bonuses,acquire,initialize});
});
