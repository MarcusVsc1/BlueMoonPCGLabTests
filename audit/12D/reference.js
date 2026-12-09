'use strict';
// Control: same traditional runner, six dirty tracked source files read from HEAD in memory.
// The old index is the manifest, so the new untracked scripts are never loaded by it.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const read=fs.readFileSync, old=new Map();
for(const name of ['Scene.js','index.html','model/AdventureCombat.js','model/AdventureGeometryMultiregion.js','model/AdventureMapGenerator.js','model/AdventurePhases.js']){
    old.set(path.resolve(root,name),cp.execFileSync('git',['show',`HEAD:${name}`],{cwd:root,encoding:'utf8'}));
}
fs.readFileSync=function(file,...args){
    const text=old.get(typeof file==='string'?path.resolve(file):null);
    return text!==undefined&&args[0]==='utf8'?text:read.call(this,file,...args);
};
try{
    if(process.argv.includes('--barrier')){
        require('../../tests/barriers/path-agent.test');
    }else{
    const result=require('../../tests/integration/dungeons.test').integration(root);
    const digest=require('../../tests/core/results').digest(result);
    fs.writeFileSync(path.join(__dirname,'reference.json'),JSON.stringify({control:'HEAD sources in working-tree test loader',digest,
        reference:require('../../tests/integration/reference-refactor.json').integration,rows:result.rows.length},null,2));
    }
}finally{fs.readFileSync=read;}
