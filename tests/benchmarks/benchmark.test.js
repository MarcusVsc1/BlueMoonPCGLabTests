'use strict';
const assert=require('node:assert/strict');
const {compareHistorical,aggregate}=require('./dungeons');
const {historicalHashes}=require('../core/results');
function test(){const example={seed:1,rooms:12,status:'ok',actualRooms:12,roomInfo:[],distribution:{ignore:12},tickets:[],mounted:[],fallbacks:[],attempts:[],generation:[{ms:9,status:'planned',roomId:2}],ms:1};const changedTime={...example,generation:[{ms:99,status:'planned',roomId:2}]};assert.deepEqual(historicalHashes(example),historicalHashes(changedTime));assert.notEqual(historicalHashes(example).generation,historicalHashes({...example,generation:[{ms:9,status:'rejected',roomId:2}]}).generation);assert.equal(compareHistorical([example],true).differences.length,1);assert.equal(compareHistorical([{...example,seed:10001}],true).outsideReference,1);assert.equal(compareHistorical([example],false).enabled,false);assert.equal(aggregate([example]).actualRooms,12);return {timingIgnored:true,semanticDifferenceDetected:true,outsideReferenceTracked:true,optOut:true,aggregation:true};}
if(require.main===module)console.log(JSON.stringify(test(),null,2));module.exports={test};
