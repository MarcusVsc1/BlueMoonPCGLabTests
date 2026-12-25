'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=require('../../model/AdventureAttributePreview'),E=require('../../model/AdventureEquipment'),M=require('../../model/AdventureMana'),H=require('../../utils/AdventureHUD'),C=require('../../utils/AdventureCharacterMenu'),UI=require('../../utils/AdventureEquipmentMenu');
globalThis.location={search:'?bmAdventureEquipment=demo'}; // fixed offers are debug-only test data
const makeScene=()=>({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},pc:{vidas:7,mana:50,maxMana:50},w:860,h:640,assets:{img:()=>null},inventory:{consumables:{selected:null}}});
const values=(a,s)=>Object.fromEntries(a.snapshot(s).attributes.map(d=>[d.id,d.value]));
function unit(){
 const s=makeScene(),get=()=>values(A,s);const initial={hp:105,physicalAttack:29,magicAttack:23,physicalDefense:15,maxMana:50,movementSpeed:100,attackSpeed:100,cooldownReduction:0};
 assert.deepEqual(get(),initial);assert.equal(H.snapshot(s).maxHp,105);
 assert(A.allocate(s,'hp'));assert(A.allocate(s,'physicalAttack'));assert(A.allocate(s,'physicalAttack'));
 const before=get();assert.equal(before.hp,110);assert.equal(before.physicalAttack,31);assert.equal(A.snapshot(s).points,0);
 const [sword,body,boots,bracelet]=E.available(s);
 let modal=UI.open(s,sword);UI.action(s,modal,'confirm');assert.deepEqual(get(),before);
 modal=UI.open(s,sword);UI.action(s,modal,'right');UI.action(s,modal,'back');assert.deepEqual(get(),before);
 const swap=o=>{const m=UI.open(s,o);assert(m);UI.action(s,m,'right');assert.equal(UI.action(s,m,'confirm'),'close');assert(!E.replace(s,o));};
 swap(sword);assert.equal(get().physicalAttack,35);assert.equal(get().attackSpeed,105);
 swap(body);assert.equal(get().hp,112);assert.equal(H.snapshot(s).maxHp,112);assert.equal(H.snapshot(s).hp,85);assert.equal(get().physicalDefense,23);
 swap(boots);assert.equal(get().movementSpeed,115);swap(bracelet);assert.equal(get().magicAttack,32);assert.equal(get().cooldownReduction,5);
 const final={hp:112,physicalAttack:35,magicAttack:32,physicalDefense:23,maxMana:50,movementSpeed:115,attackSpeed:105,cooldownReduction:5};
 for(let i=0;i<200;i++){assert.deepEqual(get(),final);assert.equal(H.snapshot(s).maxHp,112);}
 const atk=A.snapshot(s).attributes.find(x=>x.id==='physicalAttack');assert.deepEqual([atk.base,atk.spent,atk.invested,atk.equipmentBonus,atk.value],[21,2,2,12,35]);assert.equal(A.snapshot(s).points,0);
 const texts=[],noop=()=>{};s.ctx=new Proxy({fillText:(t)=>texts.push(String(t))},{get:(o,k)=>k in o?o[k]:noop});assert(C.draw(s,C.open(s)));for(const t of ['112','35','32','23','50','115%','105%','5%'])assert(texts.includes(t),t);
 assert(A.reset(s));assert.equal(get().physicalAttack,33);assert.equal(get().hp,107);assert.equal(H.snapshot(s).maxHp,107);assert.equal(E.available(s).length,0);assert.equal(A.snapshot(s).points,3);
 assert.deepEqual(values(A,{...s,_bmAdventure:{stageIndex:4,attributePointsDemo:true}}),initial);assert.deepEqual([s.pc.vidas,s.pc.mana,s.pc.maxMana],[7,50,50]);
 s._bmMode='traditional';assert.equal(A.snapshot(s),null);assert.equal(E.replace(s,sword),false);assert.equal(M.syncCapacity(s),null);assert.equal(M.cost(s),1);
 // Real modules loaded in browser-style order with test-only catalog modifiers.
 // The installed catalog remains unchanged. Exercise both capacity directions and no free mana.
 const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const source=read('model/AdventureEquipment.js');
 function variant(a,b){
   const ctx=vm.createContext({location:{search:'?bmAdventureEquipment=demo'},URLSearchParams});let code=source;
   const edit=(from,to)=>{assert.equal(code.split(from).length,2);code=code.replace(from,to);};
   edit('{physicalAttack:12,attackSpeed:5})','{physicalAttack:12,attackSpeed:5,maxMana:'+a+'})');
   edit('{magicAttack:9,cooldownReduction:5})','{magicAttack:9,cooldownReduction:5,maxMana:'+b+'})');
   vm.runInContext(read('model/AdventureMana.js'),ctx);vm.runInContext(code,ctx);vm.runInContext(read('model/AdventureSkills.js'),ctx);vm.runInContext(read('model/AdventureAttributeMath.js'),ctx);vm.runInContext(read('model/AdventureAttributePreview.js'),ctx);for(const name of ['UIThemes','UIWindowRenderer','UIHUDRenderer'])vm.runInContext(read('utils/'+name+'.js'),ctx);vm.runInContext(read('model/AdventureViewport.js'),ctx);vm.runInContext(read('utils/AdventureHUD.js'),ctx);return ctx;
 }
 const v=variant(20,-10),q=makeScene();const e=v.BMAdventureEquipment,m=v.BMAdventureMana,a=v.BMAdventureAttributePreview;
 q.pc.mana=40;assert(e.replace(q,e.available(q)[0]));assert.equal(a.value(q,'maxMana'),70);assert.deepEqual([q.pc.mana,q.pc.maxMana],[40,70]);assert.equal(m.restore(q,100),30);assert.equal(q.pc.mana,70);
 assert(e.replace(q,e.available(q).find(o=>o.item.slot==='bracelet')));assert.equal(a.value(q,'maxMana'),60);assert.deepEqual([q.pc.mana,q.pc.maxMana],[60,60]);assert.equal(m.restore(q,100),0);assert.equal(m.snapshot(q).max,60);
 // The HUD consumes the same mana model; inspect drawn label.
 const drawn=[];q.ctx=new Proxy({fillText:t=>drawn.push(String(t))},{get:(o,k)=>k in o?o[k]:noop});assert(v.BMAdventureHUD.draw(q));assert(drawn.includes('60 / 60'));
 return {allSlots:true,pointsPreserved:true,discardedBonuses:true,repeatReads:200,characterMenu:true,hpHUD:true,manaIncreaseDecrease:true,manaHUD:true,noFreeHealing:true,reset:true,traditionalIsolation:true};
}
if(require.main===module)console.log(JSON.stringify(unit(),null,2));module.exports={unit};
