'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const T=require('../../model/AdventureAttributeMath'),A=require('../../model/AdventureAttributePreview'),E=require('../../model/AdventureEquipment'),S=require('../../model/AdventureSkills'),M=require('../../model/AdventureMana'),H=require('../../utils/AdventureHUD');
globalThis.location={search:'?bmAdventureEquipment=demo'}; // fixed offers are debug-only test data
const def=id=>T.definitions.find(d=>d.id===id), close=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);
function unit(){
 const hp=T.compose(def('hp'),{level:5,spent:2,equipmentBonus:5,skillBonus:15,percentBonus:20});assert.deepEqual([hp.growthBonus,hp.invested,hp.subtotal,hp.value],[20,10,155,186]);
 const atk=T.compose(def('physicalAttack'),{level:3,spent:2,equipmentBonus:12,skillBonus:6,percentBonus:10});assert.equal(atk.value,47); // 43 × 1.1 = 47.3
 assert.equal(T.compose(def('maxMana'),{equipmentBonus:-200}).value,1);assert.equal(T.compose(def('hp'),{percentBonus:-100}).value,1);assert.equal(T.compose(def('physicalDefense'),{equipmentBonus:-100}).value,0);
 assert.equal(T.compose(def('cooldownReduction'),{skillBonus:200}).value,75);assert.equal(T.compose(def('cooldownReduction'),{skillBonus:-100}).value,0);assert.equal(T.compose(def('attackSpeed'),{skillBonus:-200}).value,25);
 assert.throws(()=>T.compose(def('hp'),{spent:-1}));assert.throws(()=>T.compose(def('hp'),{level:0}));assert.throws(()=>T.compose(def('hp'),{equipmentBonus:NaN}));assert.throws(()=>T.compose(def('maxMana'),{spent:1}));assert.throws(()=>T.compose(def('cooldownReduction'),{percentBonus:5}));assert.throws(()=>T.damage(-1,0));assert.throws(()=>T.damage(10,0,0));
 close(T.movement(135,120),162);close(T.attackInterval(.5,120),.5/1.2);close(T.cooldown(2,10),1.8);close(T.cooldown(2,100),.5);close(T.mitigation(100),.5);assert.equal(T.damage(100,100),50);assert.equal(T.damage(0,100),0);assert.equal(T.damage(1,10000),1);
 // 15K.7.1C: duas constantes, uma fórmula. Lyra do nível 1 mitiga o mesmo que antes (15 de Defesa em K = 100).
 const K=T.config.playerDefenseConstant;assert.equal(T.config.defenseConstant,100);assert.equal(K,100/3);close(T.mitigation(5,K),T.mitigation(15));close(T.mitigation(5,K),3/23);for(let n=0;n<=5000;n++)assert.equal(T.damage(n,5,K),T.damage(n,15));
 for(const [d,m] of [[8,.1935],[11,.2481],[14,.2958],[19,.3631],[34,.5050]])assert(Math.abs(T.mitigation(d,K)-m)<5e-5,'mitigação '+d);
 // 0,5 exato arredonda para cima, sem perda por ponto flutuante, em toda Defesa que Lyra pode ter.
 let ties=0;for(let d=5;d<=250;d++)for(let n=1;n<=400;n++){const a=200*n,b=100+3*d;if(a%b===0&&a/b%2===1)ties++;assert.equal(T.damage(n,d,K),Math.max(1,Math.floor((a+b)/(2*b))),`${n} contra ${d}`);}assert(ties>50);assert.equal(T.damage(0,40,K),0);assert.equal(T.damage(1,400,K),1);
 for(const [n,d,v] of [[29,0,29],[29,20,24],[35,35,26],[23,20,19],[100,30,77]])assert.equal(T.damage(n,d),v,'inimigos em K = 100');
 let previous=Infinity,checks=0;for(let defense=0;defense<=1000;defense++){const damage=T.damage(100,defense);assert(damage<=previous&&damage>=1);previous=damage;checks++;}
 for(let level=1;level<=100;level++)for(const d of T.definitions){const v=T.compose(d,{level});assert(Number.isFinite(v.value)&&v.value>=d.min);checks++;}
 const scene={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},pc:{vidas:7,mana:30,maxMana:50}};
 assert.equal(A.value(scene,'hp'),105);assert.equal(A.value(scene,'physicalAttack'),29);assert(A.allocate(scene,'hp'));assert(S.acquire(scene,'vitality'));assert.equal(A.value(scene,'hp'),120);
 scene._bmAdventure.level=5;assert.equal(A.value(scene,'hp'),140);assert.equal(H.snapshot(scene).maxHp,140);assert.equal(H.snapshot(scene).hp,85);assert.equal(A.value(scene,'physicalAttack'),33);assert.equal(A.snapshot(scene).level,5);
 const body=E.available(scene).find(x=>x.item.slot==='body'),cmp=E.compare(scene,body).changes.find(x=>x.id==='hp');assert.deepEqual([cmp.before,cmp.after,cmp.delta],[140,142,2]);assert.equal(A.value(scene,'hp'),140);assert(E.replace(scene,body));assert.equal(A.value(scene,'hp'),142);assert(A.reset(scene));assert.equal(A.value(scene,'hp'),137);assert.equal(A.snapshot(scene).points,3);
 // A projection never mutates the equipped set. Percentage multipliers are explicit.
 const items=E.snapshot(scene);const modified=items.map(x=>x.slot==='body'?{...x,percentBonuses:{hp:20}}:x);assert.equal(A.project(scene,modified).attributes.find(x=>x.id==='hp').value,164);assert.equal(A.value(scene,'hp'),137);
 assert(S.acquire(scene,'arcane-reserve'));assert.deepEqual(M.snapshot(scene),{max:55,current:30});assert.equal(M.cost(scene),5);assert.equal(scene.pc.vidas,7);
 scene._bmAdventure={stageIndex:4,attributePointsDemo:true};assert.equal(A.value(scene,'hp'),105);assert.equal(A.snapshot(scene).level,1);assert.equal(A.snapshot(scene).points,3);scene._bmMode='traditional';assert.equal(A.snapshot(scene),null);assert.equal(M.cost(scene),1);
 return {attributes:T.definitions.length,formulaChecks:checks,percentageOrder:true,rateLimits:true,invalidInputs:true,defenseMonotonic:true,projection:true,levelGrowth:true,resetPreservesGrowth:true,manaNoFreeRecovery:true,traditionalIsolation:true};
}
function test(root=path.resolve(__dirname,'../..')){const result=unit();const c=require('../core/game-loader').createLoader(root)(2026,12,true,"bmAdventureRoom=empty&bmAdventurePoints=demo&bmAdventureEquipment=demo");const data=vm.runInContext(`(()=>{
 BMAdventureMode.start(cena1);const before=BMAdventureAttributePreview.value(cena1,'hp');cena1._bmAdventure.level=5;BMAdventureAttributePreview.allocate(cena1,'hp');BMAdventureSkills.acquire(cena1,'vitality');const grown=BMAdventureAttributePreview.value(cena1,'hp'),hud=BMAdventureHUD.snapshot(cena1).maxHp;const body=BMAdventureEquipment.available(cena1).find(x=>x.item.slot==='body');const comparison=BMAdventureEquipment.compare(cena1,body).changes.find(x=>x.id==='hp');BMAdventureEquipment.replace(cena1,body);const swapped=BMAdventureAttributePreview.value(cena1,'hp');BMAdventureAttributePreview.reset(cena1);const reset=BMAdventureAttributePreview.value(cena1,'hp');BMAdventureMode.restart(cena1);const restart=BMAdventureAttributePreview.value(cena1,'hp');BMAdventureMode.returnToSelection(cena1);return {before,grown,hud,delta:comparison.delta,swapped,reset,restart,traditional:BMAdventureAttributePreview.snapshot(cena1)};
 })()`,c);assert.deepEqual(JSON.parse(JSON.stringify(data)),{before:105,grown:140,hud:140,delta:2,swapped:142,reset:137,restart:105,traditional:null});return {...result,native:true};}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
