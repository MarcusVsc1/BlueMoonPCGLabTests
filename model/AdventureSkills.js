/* Habilidades da Aventura: catálogo imutável e níveis pertencentes à run. */
(function(root,factory){
    const common=typeof module==='object'&&module.exports;
    const api=factory(common?()=>require('./AdventureMana'):()=>root.BMAdventureMana,common?()=>require('./AdventureAttributePreview'):()=>root.BMAdventureAttributePreview);
    if(common)module.exports=api;else root.BMAdventureSkills=api;
})(globalThis,function(getMana,getAttributes){
    'use strict';
    const MAX_LEVEL=3;
    // Os números são valores totais por nível, não incrementos cumulativos.
    // Efeitos comportamentais são descritores consumidos pelo sistema de combate.
    // traits: propriedades mecânicas do nível, lidas por trait(); reduções e resistências em %. text: frase completa; details: linhas curtas.
    const define=(id,name,glyph,color,description,levels)=>Object.freeze({id,name,glyph,color,description,
        levels:Object.freeze(levels.map(l=>Object.freeze({...l,bonuses:Object.freeze(l.bonuses||{}),traits:Object.freeze(l.traits||{}),details:Object.freeze(l.details||[])})))});
    const linear=(key,values)=>values.map(v=>({bonuses:{[key]:v}}));
    const effect=(key,values,format)=>values.map(v=>({effect:Object.freeze({kind:key,value:v}),detail:format(v)}));
    const catalog=Object.freeze([
        define('flame-blade','Lâmina flamejante','F','#e39c64','Golpes de espada incendeiam os inimigos por 3 s.',[
            {traits:{burn:Object.freeze({percent:30,limit:1})},details:['Queimadura: 30% do golpe'],text:'Golpes de espada incendeiam o alvo, causando 30% do dano do golpe ao longo de 3 s.'},
            {traits:{burn:Object.freeze({percent:45,limit:2})},details:['Queimadura: 45% do golpe','Acumula até 2 vezes'],text:'Queimadura de 45% do dano do golpe ao longo de 3 s. Acumula até 2 vezes.'},
            {traits:{burn:Object.freeze({percent:60,limit:3})},details:['Queimadura: 60% do golpe','Acumula até 3 vezes'],text:'Queimadura de 60% do dano do golpe ao longo de 3 s. Acumula até 3 vezes.'}]),
        define('piercing','Projétil perfurante','P','#9d8ae3','A bola de fogo atravessa inimigos antes do último impacto.',effect('pierce',[1,2,3],v=>`Atravessa ${v}; até ${v+1} alvos.`)),
        define('vitality','Vitalidade','V','#dc7885','Aumenta a vida máxima e a resistência ao atordoamento.',[
            {bonuses:{hp:10},text:'Aumenta o HP máximo em 10.'},
            {bonuses:{hp:20},traits:{stunResistance:50},details:['Atordoamento: −50%'],text:'Aumenta o HP máximo em 20 e reduz pela metade o atordoamento ao sofrer dano.'},
            {bonuses:{hp:30},traits:{stunResistance:100},details:['Sem atordoamento comum'],text:'Aumenta o HP máximo em 30 e elimina o atordoamento comum ao sofrer dano.'}]),
        define('quick-steps','Passos ligeiros','A','#83c6ae','Aumenta a velocidade e a resistência a terrenos lentos.',[
            {bonuses:{movementSpeed:5},text:'Aumenta a velocidade em 5%.'},
            {bonuses:{movementSpeed:10},traits:{terrainResistance:50},details:['Lentidão de terreno: −50%'],text:'Aumenta a velocidade em 10% e reduz pela metade a lentidão causada por terrenos.'},
            {bonuses:{movementSpeed:15},traits:{terrainResistance:100,reflexes:Object.freeze({speed:40,duration:2})},details:['Imune à lentidão de terreno','Reflexos: +40% por 2s após ataque'],
                text:'Aumenta a velocidade em 15% e elimina a lentidão causada por terrenos. Ao sofrer um ataque inimigo, concede 40% de velocidade adicional por 2 segundos.'}]),
        define('arcane-reserve','Reserva arcana','M','#78aaf0','Aumenta a capacidade de mana.',linear('maxMana',[5,10,15])),
        define('iron-guard','Guarda de ferro','G','#c0bdca','Aumenta a Defesa e reduz danos específicos.',[
            {bonuses:{physicalDefense:2},text:'Aumenta a Defesa em 2.'},
            {bonuses:{physicalDefense:3},traits:{contactReduction:15},details:['Dano de contato: −15%'],text:'Aumenta a Defesa em 3 e reduz em 15% o dano de contato.'},
            {bonuses:{physicalDefense:5},traits:{contactReduction:25,projectileReduction:15},details:['Dano de contato: −25%','Projéteis hostis: −15%'],text:'Aumenta a Defesa em 5 e reduz em 25% o dano de contato e em 15% o dano de projéteis hostis.'}]),
        define('focus','Concentração','C','#c7a1ea','Aumenta o ataque mágico.',linear('magicAttack',[3,6,9])),
        define('blade-mastery','Maestria da espada','E','#e0c28b','Aumenta o Ataque e a mobilidade nos golpes de espada.',[
            {bonuses:{physicalAttack:3},text:'+3 de Ataque.'},
            {bonuses:{physicalAttack:6},traits:{swordMobility:50},details:['Move-se a 50% ao golpear'],text:'+6 de Ataque. Permite mover-se com 50% da velocidade durante ataques de espada.'},
            {bonuses:{physicalAttack:9},traits:{swordMobility:100},details:['Move-se livremente ao golpear'],text:'+9 de Ataque. Permite mover-se livremente durante ataques de espada.'}])
    ]);
    const byId=new Map(catalog.map(d=>[d.id,d]));
    const sessions=new WeakMap(),previewed=new WeakSet();
    const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
    function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,new Map());return sessions.get(run);}
    function snapshot(scene){const s=state(scene);return s?Array.from(s,([id,level])=>{const d=byId.get(id);return {...d,level,maxLevel:MAX_LEVEL,current:d.levels[level-1]};}):[];}
    function bonuses(scene){const total={};for(const skill of snapshot(scene))for(const [id,v] of Object.entries(skill.current.bonuses))total[id]=(total[id]||0)+v;return total;}
    function acquire(scene,id){const s=state(scene);if(!s||!byId.has(id))return false;const level=s.get(id)||0;if(level>=MAX_LEVEL)return false;
        // Vitalidade preenche só a capacidade ganha, uma vez por nível adquirido.
        const grows=byId.get(id).levels[level].bonuses.hp>0,before=grows?getAttributes().value(scene,'hp'):0;
        s.set(id,level+1);getMana().syncCapacity(scene);if(grows)getAttributes().syncHealth(scene,before);return true;}
    // Propriedade mecânica do nível atual; undefined para quem não a tem.
    function trait(scene,key){for(const s of snapshot(scene))if(Object.hasOwn(s.current.traits,key))return s.current.traits[key];}
    // Diagnóstico: demo, many ou uma lista id.nível (vitality.3,iron-guard.2).
    function profileEntries(profile){
        const demo=[['flame-blade',2],['piercing',1],['vitality',3],['quick-steps',1]];
        if(profile==='demo')return demo;
        if(profile==='many')return [...demo,['arcane-reserve',2],['iron-guard',1],['focus',2],['blade-mastery',1]];
        return String(profile??'').split(',').map(p=>/^([a-z-]+)(?:\.([1-3]))?$/.exec(p)).filter(m=>m&&byId.has(m[1])).map(m=>[m[1],Number(m[2]??1)]);
    }
    // Perfil explícito de QA, aplicado uma única vez por cena/página. Reinício limpa a run.
    function initialize(scene,profile=typeof location!=='undefined'?new URLSearchParams(location.search).get('bmAdventureSkills'):null){
        const entries=profileEntries(profile);if(!active(scene)||!entries.length||previewed.has(scene))return false;
        previewed.add(scene);
        for(const [id,level] of entries)for(let i=0;i<level;i++)acquire(scene,id);
        return true;
    }
    return Object.freeze({MAX_LEVEL,catalog,active,snapshot,bonuses,trait,acquire,initialize});
});
