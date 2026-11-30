'use strict';
const crypto=require('node:crypto');
const plain=value=>JSON.parse(JSON.stringify(value));
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
const digest=value=>crypto.createHash('sha256').update(JSON.stringify(canonical(plain(value)))).digest('hex');
const deterministicGeneration=rows=>rows.map(({ms,...rest})=>rest);
function projectRow(row){const {seed,rooms,stateHash,abyssRooms,roomInfo,distribution,tickets,mounted,fallbacks,attempts,generation}=row;return plain({seed,rooms,stateHash,abyssRooms,roomInfo,distribution,tickets,mounted,fallbacks,attempts,generation:deterministicGeneration(generation)});}
const historicalFields=['roomInfo','distribution','tickets','mounted','fallbacks','attempts','generation'];
function historicalHashes(row){return Object.fromEntries(historicalFields.map(k=>[k,digest(k==='generation'?deterministicGeneration(row[k]):row[k])]));}
module.exports={plain,digest,projectRow,historicalHashes};
