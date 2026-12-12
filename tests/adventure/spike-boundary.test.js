'use strict';
const assert=require('node:assert/strict');
const {boundaryProfile:p}=require('../../model/AdventureSpikePhasePlan');
let cases=0;
for(const [w,h] of [[5,5],[5,8],[8,5],[10,10]]){
 const r={x:2,y:2,w,h},matrix=()=>Array.from({length:15},()=>Array(15).fill(0));
 for(const model of ['stripes','halves','linear-wave','checker-alternating','concentric-wave','rings','full','cross','x','quadrants','checker','rings-alternating']){
  const directional=['stripes','halves','linear-wave'].includes(model),m=matrix();let a=p(m,r,model);assert.equal(a.kind,'open');assert.equal(a.preferred,!directional);cases++;
  if(w>=h){for(let i=0;i<w;i++){m[r.y-1][r.x+i]=6;m[r.y+h][r.x+i]=6;}}
  else{for(let i=0;i<h;i++){m[r.y+i][r.x-1]=6;m[r.y+i][r.x+w]=6;}}
  a=p(m,r,model);assert.equal(a.kind,'delimited');assert.equal(a.lateral,0);assert(a.axial>0);assert(a.preferred);cases++;
  const before=JSON.stringify(m);p(m,r,model);assert.equal(JSON.stringify(m),before);cases++;
 }
}
console.log(JSON.stringify({cases,geometryUnchanged:true,allModels:true,orientation:true}));
