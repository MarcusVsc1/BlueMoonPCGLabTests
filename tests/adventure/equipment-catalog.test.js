'use strict';
// 15E.3C: catalog values, natural attributes, empty slots and the explicit test offers.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const E=require('../../model/AdventureEquipment'),A=require('../../model/AdventureAttributePreview'),M=require('../../model/AdventureAttributeMath'),UI=require('../../utils/AdventureEquipmentMenu');
// The approved +0 table, independent of the catalog source.
const approved={'sword-iron':['common',{physicalAttack:8}],'sword-sabre':['common',{physicalAttack:6,attackSpeed:8}],'sword-runic':['common',{physicalAttack:5,magicAttack:4}],
 'sword-steel':['uncommon',{physicalAttack:11}],'sword-rapier':['uncommon',{physicalAttack:8,attackSpeed:12}],'sword-enchanted':['uncommon',{physicalAttack:7,magicAttack:6}],
 'body-chainmail':['common',{physicalDefense:2}],'body-leather':['common',{hp:15}],'body-apprentice':['common',{hp:5,maxMana:10}],
 'body-steel':['uncommon',{physicalDefense:3}],'body-explorer':['uncommon',{hp:15,movementSpeed:5}],'body-sorcerer':['uncommon',{hp:10,maxMana:12}],
 'boots-leather':['common',{movementSpeed:8}],'boots-reinforced':['common',{physicalDefense:2,movementSpeed:3}],'boots-combat':['common',{attackSpeed:5,movementSpeed:5}],
 'boots-wind':['uncommon',{movementSpeed:15}],'boots-steel':['uncommon',{physicalDefense:3,movementSpeed:5}],'boots-duelist':['uncommon',{attackSpeed:10,movementSpeed:7}],
 'bracelet-copper':['common',{physicalAttack:5}],'bracelet-arcane':['common',{magicAttack:5}],'bracelet-spirit':['common',{maxMana:10}],
 'bracelet-strength':['uncommon',{physicalAttack:7}],'bracelet-mage':['uncommon',{magicAttack:7}],'bracelet-focus':['uncommon',{maxMana:10,cooldownReduction:5}]};
// 15K.7.1C: os quatro itens de Defesa têm tabela própria; os outros vinte seguem as porcentagens da 15K.6.
const own={'body-chainmail':{physicalDefense:[2,3,4,5]},'body-steel':{physicalDefense:[3,4,5,6]},'boots-reinforced':{physicalDefense:[2,2,3,3],movementSpeed:[3,4,4.5,6]},'boots-steel':{physicalDefense:[3,3,4,5],movementSpeed:[5,6.25,7.5,8.75]}};
let steps=0;// Os vinte raros da 15M.3 têm teste próprio (equipment-rares).
assert.deepEqual(Object.keys(E.catalog).filter(id=>E.get(id).rarity!=='rare').sort(),Object.keys(approved).sort());
assert.deepEqual(Object.keys(E.rarities),['common','uncommon','rare','epic','legendary']);
for(const [id,[rarity,base]] of Object.entries(approved))for(let level=0;level<4;level++){
    const item=E.get(id,level),pct=[100,125,150,175][level];
    assert.equal(item.rarity,rarity,id);assert.equal(item.level,level);assert.deepEqual(Object.keys(item.bonuses),Object.keys(base),id+' adds no attribute');
    for(const [k,v] of Object.entries(base))assert.equal(item.bonuses[k],own[id]?own[id][k][level]:['attackSpeed','movementSpeed','cooldownReduction'].includes(k)?v*pct/100:Math.floor((v*pct+50)/100),`${id}+${level} ${k}`);
    assert(Object.values(item.bonuses).every(v=>Number.isFinite(v)&&v>0),id);
    // Nenhum atributo cai e ao menos um sobe; com um atributo só, é ele que sobe.
    if(level){const gain=Object.keys(base).map(k=>item.bonuses[k]-E.get(id,level-1).bonuses[k]);assert(gain.every(g=>g>=0)&&gain.some(g=>g>0),`${id}+${level} evolui`);if(!own[id])assert(gain.every(g=>g>0),`${id}+${level} intacto`);steps++;}
}
assert.equal(steps,72);assert.equal(Object.keys(E.catalog).length,44);
assert.deepEqual([0,1,2,3].map(l=>E.get('sword-iron',l).bonuses.physicalAttack),[8,10,12,14]);
// 15K.6, os exemplos aprovados.
for(const [id,k,v] of [['sword-steel','physicalAttack',[11,14,17,19]],['bracelet-copper','physicalAttack',[5,6,8,9]],['bracelet-strength','physicalAttack',[7,9,11,12]],['boots-leather','movementSpeed',[8,10,12,14]],['boots-wind','movementSpeed',[15,18.75,22.5,26.25]]])assert.deepEqual(E.catalog[id].map(i=>i.bonuses[k]),v,id);
assert.equal(E.get('sword-iron',4),null);assert.equal(E.get('toString'),null);

const scene=()=>({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,seed:'7',combatEnabled:true},pc:{vidas:105,maxVidas:105,mana:50,maxMana:50}});
const values=s=>Object.fromEntries(A.snapshot(s).attributes.map(d=>[d.id,d.value]));
const natural={hp:105,physicalAttack:21,magicAttack:23,physicalDefense:5,maxMana:50,movementSpeed:100,attackSpeed:100,cooldownReduction:0};
const start={...natural,physicalAttack:29};
assert.deepEqual(Object.fromEntries(M.definitions.map(d=>[d.id,d.base])),natural);
globalThis.location={search:''};
const s=scene();assert.deepEqual(values(s),start);assert.deepEqual(E.snapshot(s).map(i=>i.id),['sword-iron']);assert.equal(E.available(s).length,0,'nothing is distributed');

// Test offers only by explicit parameter.
globalThis.location={search:'?bmAdventureEquipment=sword-rapier,body-sorcerer.3,boots-combat,bracelet-focus,sword-iron.3,nope,boots-wind.9'};
const offers=E.available(s);assert.deepEqual(offers.map(o=>o.item.id+'+'+o.item.level),['sword-rapier+0','body-sorcerer+3','boots-combat+0','bracelet-focus+0','sword-iron+3']);
assert(offers.every(E.isTestOffer));assert.equal(E.available(s)[0],offers[0],'stable identity');
const texts=[],noop=()=>{};s.ctx=new Proxy({fillText:t=>texts.push(String(t)),measureText:t=>({width:String(t).length*6})},{get:(o,k)=>k in o?o[k]:noop});s.assets={img:()=>null};s.w=860;s.h=640;
const empty=E.compare(s,offers[1]);assert.equal(empty.current,null);
assert.deepEqual(empty.changes.map(c=>[c.id,c.before,c.after]),[['hp',105,123],['maxMana',50,71]]);
assert(UI.draw(s,{offer:offers[1],choice:1}));for(const t of ['Slot vazio','Manto do feiticeiro +3','Incomum • +3','Equipar'])assert(texts.some(x=>x.includes(t)),t);
assert.deepEqual(E.compare(s,offers[4]).changes.map(c=>c.delta),[6],'same item, other level');
texts.length=0;UI.rows(s.ctx,s,{row:1});assert(texts.filter(t=>t==='Slot vazio').length===3,'three empty rows');

// Capacity grows without healing; replacing never stacks.
s.pc.vidas=60;s.pc.mana=20;assert(E.replace(s,offers[1]));assert.deepEqual([s.pc.maxVidas,s.pc.vidas,s.pc.maxMana,s.pc.mana],[123,60,71,20]);
for(const o of offers.slice(0,4))if(o!==offers[1])assert(E.replace(s,o));
assert.deepEqual(values(s),{hp:123,physicalAttack:29,magicAttack:23,physicalDefense:5,maxMana:81,movementSpeed:105,attackSpeed:117,cooldownReduction:5});
assert(E.replace(s,offers[4]));assert.deepEqual([values(s).physicalAttack,values(s).attackSpeed],[35,105],'rapier bonuses gone');
assert.equal(E.snapshot(s).length,4);assert.equal(E.available(s).length,0);
// Percentages reach the existing formulas.
assert.equal(M.movement(135,values(s).movementSpeed),141.75);assert.equal(M.attackInterval(.5,values(s).attackSpeed),.5/1.05);assert.equal(M.cooldown(2.5,values(s).cooldownReduction),2.375);
assert.equal(M.movement(135,100),135);assert.equal(M.attackInterval(.5,100),.5);assert.equal(M.cooldown(2.5,0),2.5);
// Same seed, new run: back to the starting set.
assert.deepEqual(values(scene()),start);assert.equal(E.available(scene()).length,5);
// Functional equipment keeps its values.
assert.deepEqual(E.offers.find(o=>o.item.id==='sword-lunar').item.bonuses,{physicalAttack:12,attackSpeed:5});
assert.equal(A.snapshot({...scene(),_bmMode:'traditional'}),null);

// Native run: empty slots, the preparation room offers and a restart.
{
    const root=path.resolve(__dirname,'../..'),{createLoader}=require('../core/game-loader');
    const c=createLoader(root,{preparation:'current'})(7,12,false,'bmAdventurePlanning=sync&bmAdventureEquipment=sword-sabre,body-leather,boots-wind,bracelet-mage');
    const data=vm.runInContext(`(()=>{BMAdventureMode.start(cena1);const C=CollisionSystem,s=cena1,v=()=>BMAdventureCombat.speed(s,135);
        const before=[BMAdventureEquipment.snapshot(s).length,s.pc.vidas,s.pc.maxVidas,v(),BMAdventureCombat.swordInterval(s,.5)];
        const offers=BMAdventureEquipment.available(s),floor=offers.map(o=>s.map.cells[Math.floor(o.x/32)]?.[Math.floor(o.y/32)]?.tipo);
        for(const o of offers)BMAdventureEquipment.replace(s,o);
        const after=[BMAdventureEquipment.snapshot(s).length,s.pc.maxVidas,v(),BMAdventureCombat.swordInterval(s,.5),BMAdventureAttributePreview.value(s,'magicAttack')];
        BMTestEnterDungeon(s);const travelled=BMAdventureEquipment.snapshot(s).length;
        BMAdventureMode.restart(s);return JSON.stringify({before,floor,after,travelled,restart:BMAdventureEquipment.snapshot(s).map(i=>i.id)});})()`,c);
    const n=JSON.parse(data);
    assert.deepEqual(n.before,[1,105,105,135,.5]);assert.deepEqual(n.floor,[0,0,0,0],'offers on floor');
    assert.deepEqual(n.after,[4,120,155.25,.5/1.08,30]);assert.equal(n.travelled,4);assert.deepEqual(n.restart,['sword-iron']);
}
console.log('equipment catalog: ok');
