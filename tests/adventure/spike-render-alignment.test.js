'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
function test(source) {
  const match = source.match(/function desenharEspinho\(\) \{[\s\S]*?\n\}/);
  assert(match, 'Renderer nativo ausente');
  const calls = []; let depth = 0, translated;
  const ctx = {save(){depth++;}, restore(){depth--;}, translate(x,y){translated=[x,y];}, drawImage(...args){calls.push(args);}};
  const camera = {cameraX:0,cameraY:0}, image = {};
  const context = vm.createContext({ctx,cena1:camera});
  vm.runInContext(match[0], context);
  let cases = 0;
  for (const [x,y] of [[16,16],[80,144],[336,272]]) for (const [cx,cy] of [[0,0],[11,9],[120,83]]) for (const toggled of [false,true]) for (const group of [undefined,0,1,2]) {
    Object.assign(camera,{cameraX:cx,cameraY:cy});
    const spike = {x,y,w:32,h:32,spriteSize:48,imgX:0,imgY:1,toggled,imagem:'object',scene:{assets:{img(n){assert.equal(n,'object');return image;}}}};
    if(group!==undefined) spike._bmAdventureSpikeGroup=group;
    const before = JSON.stringify(spike); calls.length=0;
    context.desenharEspinho.call(spike);
    assert.deepEqual(translated,[x,y]); assert.equal(depth,0); assert.equal(calls.length,1);
    const offset=group===undefined?16:12;
    assert.deepEqual(calls[0],[image,0,48*(4+3*Number(toggled)),48,48,-offset-cx,-offset-cy,24,24]);
    if(group!==undefined){assert.equal(x+calls[0][5]+12,x-cx);assert.equal(y+calls[0][6]+12,y-cy);}
    assert.equal(JSON.stringify(spike),before); cases++;
  }
  return {cases,centeredAdventure:true,traditionalUnchanged:true,framesUnchanged:true,cameraCorrect:true,geometryUnchanged:true};
}
if(require.main===module) console.log(JSON.stringify(test(fs.readFileSync(path.join(process.argv[2]||path.resolve(__dirname,'../..'),'utils/DrawingUtils.js'),'utf8')),null,2));
module.exports={test};
