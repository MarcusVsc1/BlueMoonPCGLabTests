'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {createRunner}=require('../core/native-runner'),{projectRow}=require('../core/results');
const pairs=[[14,12],[42,12],[137,12],[51,12],[1,30],[4,30],[137,30],[2026,30],[1,40],[2,40],[2026,40],[5,12],[82,40],[90,12],[33,12],[1,30,true]];
function integration(root){const run=createRunner(root),rows=[];for(const [seed,rooms,control=false] of pairs){const r=run(seed,rooms,control);assert.equal(r.actualRooms,rooms);rows.push({...projectRow(r),control});console.log(`OK ${seed}/${rooms}${control?' controle':''}: ${r.mounted.length}/${r.tickets.length} espelhos; ${r.abyssRooms.length} abismos`);}const r=createRunner(root,{skipMirrorLab:true,skipMirrorDiagnostics:true})(2026,30);assert.equal(r.mounted.length,2);assert.equal(r.stateHash,rows.find(x=>x.seed===2026&&x.rooms===30).stateHash);return {rows,withoutDiagnostics:{seed:r.seed,rooms:r.rooms,stateHash:r.stateHash,mirrors:r.mounted.length}};}
if(require.main===module)console.log(JSON.stringify(integration(path.resolve(__dirname,'../..')),null,2));
module.exports={integration,pairs};
