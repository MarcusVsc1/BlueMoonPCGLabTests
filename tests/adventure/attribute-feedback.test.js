'use strict';
const assert=require('node:assert/strict');
const model=require('../../model/AdventureAttributePreview');
const menu=require('../../utils/AdventureCharacterMenu');
const equipment=require('../../model/AdventureEquipment');
const skills=require('../../model/AdventureSkills');
const GREEN='#95cba7',NORMAL='#e8e3dd';
function unit(){
 let cases=0, checks=0;
 for(const extra of [false,true])for(const id of model.allocatable)for(const invested of [1,2,3]){
  const paint=[];
  const ctx={save(){},restore(){},setTransform(){},translate(){},scale(){},fillRect(){},strokeRect(){},drawImage(){},fillText(s,x,y){paint.push({s:String(s),x,y,color:this.fillStyle});}};
  const scene={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},w:860,h:640,ctx,assets:{img:()=>null},pc:{vidas:7,mana:50,maxMana:50}};
  if(extra){for(const o of equipment.available(scene))assert(equipment.replace(scene,o));for(const k of ['vitality','blade-mastery','focus','iron-guard','arcane-reserve'])assert(skills.acquire(scene,k));}
  const attr=()=>model.snapshot(scene).attributes.find(a=>a.id===id);
  const baseline=attr().value;
  for(let i=0;i<invested;i++)assert(model.allocate(scene,id));
  let m=menu.open(scene);
  const index=model.allocatable.indexOf(id),y=199+model.definitions.findIndex(d=>d.id===id)*37+19;
  function color(expected,value){paint.length=0;assert(menu.draw(scene,m));const cell=paint.find(p=>p.x===726&&p.y===y);assert(cell);assert.equal(cell.s,String(value));assert.equal(cell.color,expected,`${id}: ${value}, ${invested} ponto(s) antes de repor, bonus=${extra}`);checks++;}
  function goto(row){let n=0;while(m.row!==row){assert.equal(menu.action(scene,m,'down'),'cursor');assert(++n<=model.allocatable.length+1);}}
  color(NORMAL,baseline+invested*attr().step);
  goto(model.allocatable.length);assert.equal(menu.action(scene,m,'confirm'),'decision');assert.equal(model.snapshot(scene).points,model.POINTS);color(NORMAL,baseline);
  const reference=m.initialValues;assert.equal(menu.action(scene,m,'confirm'),null);assert.equal(m.initialValues,reference);
  goto(index);assert.equal(menu.action(scene,m,'confirm'),'decision');color(GREEN,baseline+attr().step);
  assert.equal(menu.action(scene,m,'next'),'cursor');assert.equal(menu.action(scene,m,'previous'),'cursor');color(GREEN,baseline+attr().step);
  goto(index);assert.equal(menu.action(scene,m,'confirm'),'decision');color(GREEN,baseline+2*attr().step);
  assert.equal(menu.action(scene,m,'back'),'close');m=menu.open(scene);color(NORMAL,baseline+2*attr().step);
  goto(model.allocatable.length);assert.equal(menu.action(scene,m,'confirm'),'decision');color(NORMAL,baseline);
  goto(index);assert.equal(menu.action(scene,m,'confirm'),'decision');color(GREEN,baseline+attr().step);
  cases++;
 }
 return {cases,colorChecks:checks,attributes:model.allocatable.length,bonusProfiles:2};
}
if(require.main===module)console.log(JSON.stringify(unit(),null,2));module.exports={unit};
