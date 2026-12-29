'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const S=require('../../model/AdventureSkills'),A=require('../../model/AdventureAttributePreview'),E=require('../../model/AdventureEquipment'),M=require('../../model/AdventureMana'),H=require('../../utils/AdventureHUD'),C=require('../../utils/AdventureCharacterMenu');
globalThis.location={search:'?bmAdventureEquipment=demo'}; // fixed offers are debug-only test data
function unit(){
 const seen=[],stack=[],noop=()=>{};const ctx=new Proxy({save(){stack.push(1);},restore(){assert(stack.pop());},fillText(t){seen.push(String(t));}},{get:(o,k)=>k in o?o[k]:noop});
 const scene={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},pc:{vidas:7,mana:50,maxMana:50},ctx,w:860,h:640,assets:{img:()=>null},inventory:{consumables:{selected:null}}};
 assert.equal(S.snapshot(scene).length,0);assert(!S.acquire(scene,'unknown'));assert.equal(A.value(scene,'hp'),105);
  const menu=C.open(scene);C.action(scene,menu,'next');C.action(scene,menu,'next');assert.equal(menu.tab,2);C.draw(scene,menu);assert(seen.includes('Nenhuma habilidade adquirida'));assert.equal(C.action(scene,menu,'confirm'),null);
 for(let i=1;i<=3;i++){assert(S.acquire(scene,'vitality'));assert.equal(S.snapshot(scene).length,1);assert.equal(S.snapshot(scene)[0].level,i);assert.equal(A.value(scene,'hp'),105+10*i);assert.equal(H.snapshot(scene).maxHp,105+10*i);assert.equal(H.snapshot(scene).hp,85);}
 assert(!S.acquire(scene,'vitality'));assert.equal(A.value(scene,'hp'),135);assert(A.allocate(scene,'hp'));assert.equal(A.value(scene,'hp'),140);assert(E.replace(scene,E.available(scene).find(o=>o.item.slot==='body')));assert.equal(A.value(scene,'hp'),142);assert(A.reset(scene));assert.equal(A.value(scene,'hp'),137);
 scene.pc.mana=30;assert(S.acquire(scene,'arcane-reserve'));assert.deepEqual([scene.pc.mana,scene.pc.maxMana],[30,55]);assert.equal(M.snapshot(scene).max,55);assert(S.acquire(scene,'arcane-reserve'));assert.deepEqual([scene.pc.mana,scene.pc.maxMana],[30,60]);assert.equal(M.restore(scene,100),30);
 for(const d of S.catalog)if(!S.snapshot(scene).some(s=>s.id===d.id))assert(S.acquire(scene,d.id));
 assert.equal(S.snapshot(scene).length,8);for(let i=0;i<7;i++)assert.equal(C.action(scene,menu,'down'),'cursor');assert.equal(menu.skillRow,7);assert.equal(menu.skillScroll,3);seen.length=0;C.draw(scene,menu);assert(seen.includes('4–8 de 8   ↑ ↓'));assert(seen.includes(S.snapshot(scene)[7].name));assert.equal(C.action(scene,menu,'confirm'),null);assert.equal(S.snapshot(scene)[7].level,1);
 C.action(scene,menu,'right');C.action(scene,menu,'left');assert.equal(menu.skillRow,7);assert.equal(menu.skillScroll,3);C.action(scene,menu,'down');assert.equal(menu.skillRow,0);assert.equal(menu.skillScroll,0);assert.equal(stack.length,0);
 for(let i=0;i<200;i++){assert.equal(A.value(scene,'hp'),137);assert.equal(A.value(scene,'maxMana'),60);}
 scene._bmAdventure={stageIndex:4,attributePointsDemo:true};assert.equal(S.snapshot(scene).length,0);assert.equal(A.value(scene,'hp'),105);assert(S.initialize(scene,'many'));assert.equal(S.snapshot(scene).length,8);assert(!S.initialize(scene,'many'));scene._bmAdventure={stageIndex:4,attributePointsDemo:true};assert(!S.initialize(scene,'many'));assert.equal(S.snapshot(scene).length,0);
 scene._bmMode='traditional';assert(!S.acquire(scene,'vitality'));assert.deepEqual(S.snapshot(scene),[]);assert.equal(A.snapshot(scene),null);return {catalog:8,levels:3,cap:true,unique:true,scroll:true,readOnly:true,attributeComposition:true,hpHud:true,manaCapacity:true,repeatReads:200,previewOnce:true,runReset:true,traditionalIsolation:true};
}
function test(root=path.resolve(__dirname,'../..')){
 const result=unit();const c=require('../core/game-loader').createLoader(root)(2026,12,true,"bmAdventureRoom=empty");
 const data=vm.runInContext(`(()=>{
 BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'adventure');for(let i=0;i<25;i++)BMGameOver.tick(cena1,.1);
 const empty=BMAdventureSkills.snapshot(cena1).length;BMAdventureSkills.acquire(cena1,'vitality');BMAdventureSkills.acquire(cena1,'vitality');BMAdventureSkills.acquire(cena1,'arcane-reserve');
  const hp=BMAdventureHUD.snapshot(cena1).maxHp,mana=BMAdventureMana.snapshot(cena1);const menu=BMAdventureCharacterMenu.open(cena1);BMAdventureCharacterMenu.action(cena1,menu,'next');BMAdventureCharacterMenu.action(cena1,menu,'next');const seen=[],old=ctx.fillText;ctx.fillText=(t)=>seen.push(String(t));try{BMAdventureCharacterMenu.draw(cena1,menu);BMAdventureCharacterMenu.action(cena1,menu,'down');BMAdventureCharacterMenu.draw(cena1,menu);}finally{ctx.fillText=old;}
 BMAdventureMode.restart(cena1);const reset=BMAdventureSkills.snapshot(cena1).length;BMAdventureMode.returnToSelection(cena1);return {empty,hp,mana,seen,reset,selection:BMAdventureSkills.snapshot(cena1).length};
 })()`,c);assert.equal(data.empty,0);assert.equal(data.hp,125);assert.equal(data.mana.max,55);assert.equal(data.mana.current,50);assert(data.seen.includes('Vitalidade'));assert(data.seen.includes('Reserva arcana'));assert.equal(data.reset,0);assert.equal(data.selection,0);return {...result,native:true};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
