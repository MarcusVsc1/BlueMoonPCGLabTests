'use strict';
const assert=require('node:assert/strict'),T=require('../../utils/UIRewardTransition');
let cases=0;
// A proteção é aplicada após o fade completo, não a partir do primeiro frame.
for(const hz of [30,60,120,144]){
 const dt=1/hz,p=T.prelude();let seconds=0,cues=0,r;
 do{r=T.advancePrelude(p,dt);seconds+=dt;cues+=Number(r.cue);if(seconds<.6-1e-7)assert.equal(T.glowAmount(p),0);}while(!r.ready);
 assert.equal(cues,1);assert(seconds>=1-1e-7&&seconds<1+dt+1e-7);assert(!T.advancePrelude(p,dt).cue);
 for(const automatic of [true,false]){
  const t=T.entry(automatic),visible=automatic?.5:.25,ready=visible+.2;let sec=0,prior=0,blackFrames=0;
  const released=T.entry(automatic);let elapsed=0;while(elapsed<ready-1e-7){assert(!T.canInput(released));T.advance(released,dt);elapsed+=dt;}assert(T.canInput(released));
  while(sec<ready-1e-7){assert(!T.canInput(t));T.advance(t,dt,{held:true});sec+=dt;const v=T.view(t);assert(v.menu>=prior);prior=v.menu;if(v.phase==='black')blackFrames++;if(sec<visible-1e-7)assert(v.menu<1);}
  assert.equal(blackFrames,1);assert.equal(T.view(t).menu,1);assert(!T.canInput(t));for(let i=0;i<40;i++)T.advance(t,dt,{held:true});assert(!T.canInput(t));
  T.advance(t,dt,{held:false,focused:false});assert(!T.canInput(t));T.advance(t,dt,{held:false});assert(T.canInput(t));
  T.advance(t,dt,{held:true});assert(T.canInput(t));T.advance(t,dt,{focused:false});assert(!T.canInput(t));T.advance(t,dt,{held:true});assert(!T.canInput(t));T.advance(t,dt,{held:false});assert(T.canInput(t));
  T.close(t);assert(!T.canInput(t));sec=0;blackFrames=0;while(!T.finished(t)){T.advance(t,dt);sec+=dt;if(T.view(t).phase==='black')blackFrames++;}assert.equal(blackFrames,1);assert(sec>=.3-1e-7&&sec<.3+dt+1e-7);assert.equal(T.view(t).progress,1);cases++;
 }
}
const t=T.entry();T.advance(t,.1);const before=t.elapsed;T.advance(t,10,{focused:false});assert.equal(t.elapsed,before);T.close(t);T.advance(t,10,{focused:false});assert.equal(t.elapsed,0);
// Simulação de composição source-over em dois pixels: mundo opaco à esquerda,
// transparente à direita. O menu verde não pode vazar antes da troca.
const mix=(dst,src,a)=>dst.map((v,i)=>Math.round(v*(1-a)+src[i]*a));
const rgb={'#000':[0,0,0],'#00ff00':[0,255,0]};const calls=[],stack=[];
const ctx={pixels:[[17,19,23],[0,255,0]],globalAlpha:.7,fillStyle:'#000',save(){stack.push({globalAlpha:this.globalAlpha,fillStyle:this.fillStyle});},restore(){Object.assign(this,stack.pop());},setTransform(){},drawImage(frame){calls.push('image');this.pixels=this.pixels.map((p,i)=>mix(p,frame[i].slice(0,3),frame[i][3]*this.globalAlpha));},fillRect(){calls.push('fill');this.pixels=this.pixels.map(p=>mix(p,rgb[this.fillStyle],this.globalAlpha));},beginPath(){},ellipse(...args){calls.push(['ellipse',...args]);},stroke(){}};
const scene={ctx,w:2,h:1,pc:{x:288,y:192},cameraX:-142,cameraY:-128,globalCounter:22};const frame=[[255,0,0,1],[255,0,0,0]],menu=[[0,255,0,1],[0,255,0,1]];let draws=0;
const draw=()=>{draws++;ctx.fillStyle='#00ff00';ctx.fillRect(0,0,2,1);return true;};
for(const automatic of [true,false])for(const hz of [30,60,120,144]){
 const e=T.entry(automatic);let sec=0,blackCount=0;
 while(!T.canInput(e)){
  const v=T.view(e);draws=0;T.drawEntry(scene,e,frame,draw);
  if(v.phase==='from'){assert.equal(draws,0);assert.deepEqual(ctx.pixels[1],[0,0,0]);assert.equal(ctx.pixels[0][1],0);}
  else if(v.phase==='black'){assert.equal(draws,0);assert.deepEqual(ctx.pixels,[[0,0,0],[0,0,0]]);blackCount++;}
  else {assert.equal(draws,1);assert.deepEqual(ctx.pixels[0],ctx.pixels[1]);assert.equal(ctx.pixels[0][0],0);}
  T.advance(e,1/hz);sec+=1/hz;assert(sec<2);
 }
 assert.equal(blackCount,1);T.drawEntry(scene,e,frame,draw);assert.deepEqual(ctx.pixels,[[0,255,0],[0,255,0]]);
 T.close(e);while(!T.finished(e)){const v=T.view(e);T.drawClosing(scene,e,menu,frame);if(v.phase==='from')assert.equal(ctx.pixels[0][0],0);else if(v.phase==='black')assert.deepEqual(ctx.pixels,[[0,0,0],[0,0,0]]);else{assert.equal(ctx.pixels[0][1],0);assert.deepEqual(ctx.pixels[1],[0,0,0]);}T.advance(e,1/hz);}
 T.drawClosing(scene,e,menu,frame);assert.deepEqual(ctx.pixels,[[255,0,0],[0,0,0]]);
}
const pre=T.prelude();for(let i=0;i<8;i++)T.advancePrelude(pre,.1);T.glow(scene,pre);assert(calls.some(a=>Array.isArray(a)&&a[0]==='ellipse'&&a[1]===430&&a[2]===326));assert.equal(ctx.globalAlpha,.7);assert.equal(stack.length,0);assert.equal(scene.globalCounter,22);
console.log(JSON.stringify({cases,frameRates:[30,60,120,144],heldRelease:true,focus:true,fade:true,camera:true,opaqueCapture:true,exclusiveLayers:true,blackFrame:true,closing:true}));
