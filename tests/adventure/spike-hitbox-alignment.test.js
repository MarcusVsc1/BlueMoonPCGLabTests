'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function test(source){
 const C=vm.runInNewContext(source+'\nCollisionSystem'); let cases=0;
 for(const [x,y] of [[16,16],[80,144],[336,272]]) for(const group of [undefined,0,1,2]) for(const toggled of [false,true]){
  const s={x,y,w:32,h:32,toggled};if(group!==undefined)s._bmAdventureSpikeGroup=group;
  const d=group===undefined?-4:0,b=C.hazardRect(s);assert.equal(b.x,x+d);assert.equal(b.y,y+d);assert.equal(b.w,24);assert.equal(b.h,24);cases++;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) for(const distance of [16.99,17,17.01]){
   const pc={x:b.x+dx*distance,y:b.y+dy*distance,w:10,h:10,groundBox:{offsetX:0,offsetY:0,w:10,h:10}};
   assert.equal(C.spikeContact(pc,s),toggled&&distance<17);cases++;
  }
  const custom=C.hazardRect({...s,hazardBox:{offsetX:2,offsetY:-3,w:20,h:22}});assert.equal(custom.x,x+2);assert.equal(custom.y,y-3);assert.equal(custom.w,20);assert.equal(custom.h,22);cases++;
 }
 return {cases,centeredAdventure:true,traditionalUnchanged:true,dimensions:[24,24],customOverridesPreserved:true};
}
if(require.main===module)console.log(JSON.stringify(test(fs.readFileSync(path.join(process.argv[2]||path.resolve(__dirname,'../..'),'utils/CollisionSystem.js'),'utf8')),null,2));
module.exports={test};
