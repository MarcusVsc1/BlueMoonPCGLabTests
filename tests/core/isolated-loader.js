'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
function loadScripts(files,globals={}){const context=vm.createContext({console,addEventListener(){},...globals});for(const name of files)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});return {context,run:code=>vm.runInContext(code,context)};}
function collision(globals={},extra=[]){const env=loadScripts(['utils/PitFallSystem.js','utils/CollisionSystem.js',...extra],globals);return {...env,C:env.run('CollisionSystem')};}
module.exports={loadScripts,collision};
