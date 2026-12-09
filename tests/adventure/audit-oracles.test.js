'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
function test(){const runs=[];const native="require('./tests/adventure/enemy-budget.test').native(process.cwd())";const projectile="require('./tests/core/projectile-scene-behavior').test(process.cwd())";
 const exec=(code,id)=>{const env={...process.env};delete env.BM_TEST_MUTATION;if(id)env.BM_TEST_MUTATION=id;return spawnSync(process.execPath,[...(id?['--require',path.join(root,'tests/core/mutation-preload.js')]:[]),'-e',code],{cwd:root,env,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});};
 for(const code of [native,projectile]){const p=exec(code);assert.equal(p.status,0,p.error?.message||p.stderr||p.stdout);}
 for(const [id,code,expected] of [['speed',native,'Velocidade nativa do morcego orçado'],['hp',native,'Expected values to be strictly deep-equal'],['clock',projectile,'AssertionError']]){const p=exec(code,id);const out=(p.stdout||'')+'\n'+(p.stderr||'');assert(!p.error&&!p.signal);assert.equal(p.status,1,out);assert(out.includes('MUTATION_APPLIED '+id),out);assert(!/MUTATION_ANCHOR_INVALID|MUTATION_NOT_APPLIED|SyntaxError|ReferenceError|TypeError/.test(out),out);assert(out.includes('AssertionError')&&out.includes(expected),out);runs.push({mutation:id,detected:true});}
 return {originalsPassed:2,mutations:runs};}
if(require.main===module)console.log(JSON.stringify(test(),null,2));module.exports={test};
