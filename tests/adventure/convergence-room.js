'use strict';
// The laboratory of the Convergência arcana without a screen: the hook goes where the page puts it and the rest is the real engine.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
module.exports=root=>{const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),read=f=>fs.readFileSync(path.join(root,f),'utf8'),L='labs/arcane-convergence/';
return function open(query='',{hz=60,prepare=null}={}){const own=fs.readFileSync,hook=read(L+'hook.js');let c;fs.readFileSync=function(f,...a){const r=own.call(this,f,...a);return /[\\/]model[\\/]AdventureUltimate\.js$/.test(String(f))?r+'\n'+hook:r;};
 try{c=load(5,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza&bmAdventureUltimate=demo&'+query);}finally{fs.readFileSync=own;}
 const run=x=>vm.runInContext(x,c);c.history={replaceState:(a,b,url)=>{c.location.search=url.slice(url.indexOf('?'));}};c.location.pathname='/lab';for(const f of ['rules','art','scenarios','sounds','options','engine','lab']){vm.runInContext(read(L+f+'.js'),c,{filename:f});if(f==='scenarios')prepare?.(c);}
 run(`(()=>{let n=7;Math.random=()=>(n=(n*16807)%2147483647)/2147483647;})()`);const s=c.cena1,lab=c.BMConvergenceLab;s.ctx.canvas={width:576,height:384,style:{}};s.assets.play=()=>{};s.assets.progresso=()=>100;const later=c.requestAnimationFrame;c.requestAnimationFrame=f=>f();lab.boot(s,{headless:true});c.requestAnimationFrame=later;
 const k=run('input').comandos,g={c,s,run,lab,k,V:run('CollisionSystem'),get p(){return s.pc;},get game(){return lab.game;},get log(){return lab.game.log;},of:t=>lab.game.log.filter(e=>e.type===t),
  step(n=1){for(let i=0;i<n;i++){c.BMAdventureMagic.frame();s.passo(1/hz);}},go(sec){g.step(Math.round(sec*hz));},press(n,v=1){k[n].valor=v;},ultimate(){for(let i=0;i<9;i++){k.ultimate.valor=0;g.step();k.ultimate.valor=1;g.step();k.ultimate.valor=0;if(g.c.BMAdventureUltimate.snapshot(s)?.active)return;}},at(x,y,o=s.pc){Object.assign(o,{x,y,vx:0,vy:0});g.V.sync(o,s.map);},active:()=>lab.game.active()};
 g.step(2);return g;};};
