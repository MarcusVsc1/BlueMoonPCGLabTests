'use strict';
// Only loaded into a disposable test process. Never writes source files.
const fs=require('node:fs'),path=require('node:path');
const cases={speed:['model/AdventureCombat.js','{speed:52}','{speed:5}'],hp:['model/AdventureCombat.js','e.maxVidas=p.hp','e.maxVidas=p.hp+(p.cost?1:0)'],clock:['Scene.js','projectile.mover(projectileDt)','projectile.mover(dt)']};
const id=process.env.BM_TEST_MUTATION;
if(!Object.hasOwn(cases,id))throw Error('Mutação desconhecida');
const [file,from,to]=cases[id],target=path.resolve(process.cwd(),file),read=fs.readFileSync;
let seen=0;
fs.readFileSync=function(f,...args){const s=read.call(this,f,...args);if(typeof f!=='string'||path.resolve(f)!==target||typeof s!=='string')return s;if(s.split(from).length!==2)throw Error('MUTATION_ANCHOR_INVALID '+id);seen++;console.log('MUTATION_APPLIED '+id);return s.replace(from,to);};
process.on('exit',()=>{if(!seen){console.error('MUTATION_NOT_APPLIED '+id);process.exitCode=3;}});
