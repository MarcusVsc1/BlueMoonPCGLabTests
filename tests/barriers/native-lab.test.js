'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');const c=require('../core/game-loader').createLoader(root)(2026,12);
for(const name of ['State','Runtime','Fixtures','Lab'])vm.runInContext(fs.readFileSync(path.join(root,'utils','BarrierPuzzle'+name+'.js'),'utf8'),c,{filename:'BarrierPuzzle'+name+'.js'});
const run=code=>vm.runInContext(code,c,{timeout:10000});
const result=run(`(()=>{cena1.stageIndex=1;cena1.theEnd=0;cena1.paused=false;const s=cena1,C=CollisionSystem,R=BarrierPuzzleRuntime;const results=[];for(let i=1;i<=6;i++){BMBarrierLab.select(i);s.gameDefiner();if(s.spritesTP.length)throw Error('portals remained');let r=R.regions(s.map)[0];if(!r||r.state.completed)throw Error('mount');if(s.sceneMessages.length)throw Error('lobby text');if(!C.solid(s.map,11,4,s.pc))throw Error('boundary bypass');const start=R.box(r,r.state.terminals[0]);if(s.pc.x!==start.x||s.pc.y!==start.y)throw Error('start position');
// A real sword sprite and the production sword collision geometry (VM asset fallback).
 const sw=r.state.switches[0],b=R.box(r,sw);let found=false;for(const [dx,dy,d] of [[-14,0,2],[14,0,1],[0,-14,0],[0,14,3]]){s.pc.x=b.x+dx;s.pc.y=b.y+dy;C.sync(s.pc,s.map);const hit=new Sprite({x:s.pc.x,y:s.pc.y,imagem:'object',direcao:d,w:12,h:12,imgX:3,imgY:1,props:{tipo:'tiro',modelo:'espada'},pc:s.pc});hit.scene=s;C.sword(hit,1/60);if(r.state.actions){C.sword(hit,1/60);if(r.state.actions!==1)throw Error('repeat sword');found=true;break;}}if(!found)throw Error('native blade failed '+i);
 // Real collision axis against a closed gate and real map/scene rendering and completion hook.
 const gate=r.state.barriers.find(b=>r.state.mask&(1<<b[2]));if(gate){const g=R.box(r,gate);s.pc.x=g.x-24;s.pc.y=g.y;C.sync(s.pc,s.map);C.axis(s.pc,s.map,32,'x');if(s.pc.x>=g.x-6)throw Error('gate not solid');}
 s.pc.x=start.x;s.pc.y=start.y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);s.desenharMapa();s.desenhar();
 // The marker triggers completion through native Scene.mover, not through a test-only state call.
 const goal=R.box(r,r.state.terminals[1]);s.pc.x=goal.x;s.pc.y=goal.y;C.sync(s.pc,s.map);s.mover(1/60);if(!r.state.completed||r.state.mask!==0)throw Error('completion hook');if(R.reset(r,C))throw Error('completed reset');results.push({case:i,blade:found,complete:r.state.completed});}
 BMBarrierLab.select(3,'right');s.gameDefiner();const r=R.regions(s.map)[0];if(r.startSide!==1)throw Error('reverse start');s.limparCena();if(R.regions(s.map).length)throw Error('region leaked');return results;})()`);assert.equal(result.length,6);console.log(JSON.stringify({passed:true,nativeVM:result},null,2));
