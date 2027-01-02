/* Laboratory of the caverns — the planner as the Worker loads it, in Node: same scripts, same order, no `module`, no unseeded numbers. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ROOT=path.join(__dirname,'../..');
function load({lab=true}={}){const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}}),run=f=>vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),c,{filename:f});
 if(lab){run('labs/cavernas/plan.js');c.BMCavernasPlan.install();}
 c.importScripts=(...urls)=>{for(const u of urls)run(path.posix.normalize('model/'+u.split('?')[0]));};run('model/AdventurePlanningWorker.js');
 if(lab)for(const f of c.BMCavernasPlan.scripts)run(f);
 vm.runInContext(`globalThis.plan=(cfg,o,one)=>{globalThis.BMCavernasPlan?.configure(o??null);const r=Math.random;Math.random=()=>{throw Error('Sorteio sem seed no planejamento');};try{return one?BMCavernasPlan.direct(cfg,one):BMAdventurePhasePuzzles.planPhase(cfg,BMAdventurePuzzleNative.dependencies());}finally{Math.random=r;}};`,c);
 c.inside=v=>{c.input=JSON.stringify(v);return vm.runInContext('JSON.parse(input)',c);};c.run=(cfg,o,one)=>c.plan(c.inside(cfg),o?c.inside(o):null,one?c.inside(one):null);return c;}
module.exports={load,ROOT};
