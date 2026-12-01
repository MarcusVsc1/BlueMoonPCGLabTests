/* Reusable map-local runtime. No generation or laboratory dependencies. */
(function(root){'use strict';
const State=typeof module==='object'&&module.exports?require('./BarrierPuzzleState'):root.BarrierPuzzleState;
const maps=new WeakMap(),contacts=new WeakSet(),installed=new WeakSet();
const COLORS=['#d65b52','#5696df','#62b978'],SYMBOLS=['△','◇','○'];
// Native-only obelisk atlas. Logical group IDs and all collision rules are unchanged.
let atlas=null;
function obeliskAtlas(){if(!atlas&&typeof root.Image==='function'){atlas=new root.Image();atlas.src='assets/barrier-obelisks.png?v=4b3';}return atlas&&atlas.complete&&atlas.naturalWidth>0?atlas:null;}
function drawObelisks(r,ctx,camX,camY){const img=obeliskAtlas();if(!img)return false;const s=r.state,z=r.z;
 const tile=(b,col,row)=>ctx.drawImage(img,col*32,row*32,32,32,Math.round((r.x+b[0])*z-camX),Math.round((r.y+b[1])*z-camY),z,z);
 ctx.save();try{ctx.imageSmoothingEnabled=false;
 for(let i=0;i<s.barriers.length;i++){const b=s.barriers[i],frame=Math.max(0,Math.min(7,Math.round(r.visual[i]*7)));if(frame===0&&State.permanentlyOpen(s,b))tile(b,b[2],5);else tile(b,frame,b[2]);}
 for(let i=0;i<s.switches.length;i++){const sw=s.switches[i];tile(sw,sw[2]-1,s.completed?4:(r.switchFlash?.[i]>0?6:3));}
 }finally{ctx.restore();}return true;
}
function regions(map){return maps.get(map)||[];}
function local(r,x,y){return [x-r.x,y-r.y];}
function contains(r,x,y){return x>=r.x&&y>=r.y&&x<r.x+r.state.w&&y<r.y+r.state.h;}
function mountRegion(scene,layout,origin,C,{onComplete=()=>{},onFeedback=()=>{},map=scene.map}={}){
 const state=State.create(layout),z=C.size(map),n=C.bounds(map);if(!Number.isInteger(origin.x)||!Number.isInteger(origin.y)||origin.x<0||origin.y<0||origin.x+state.w>n.w||origin.y+state.h>n.h)throw Error('Barrier region outside map');
 const r={scene,map,pc:scene.pc,x:origin.x,y:origin.y,z,state,onComplete,onFeedback,visual:state.barriers.map(b=>Number(!!(state.mask&(1<<b[2])))),entry:null};
 if(regions(map).some(a=>r.x<a.x+a.state.w&&r.x+r.state.w>a.x&&r.y<a.y+a.state.h&&r.y+r.state.h>a.y))throw Error('Overlapping barrier region');
 maps.set(map,[...regions(map),r]);return r;
}
function unmount(r){maps.set(r.map,regions(r.map).filter(v=>v!==r));}
function box(r,b,size=r.z){return {x:(r.x+b[0]+.5)*r.z,y:(r.y+b[1]+.5)*r.z,w:size,h:size};}
function occupied(r,C,b){return [r.scene.pc,...(r.scene.spritesE||[])].filter(a=>a&&a.vidas!==0&&!r.scene.toRemove?.includes(a)).some(a=>C.overlaps(C.box(a),box(r,b),false));}
function feedback(r,event){r.onFeedback(event,r);}
// Native combat can relocate enemies on closing gates, but never Lyra.
// The historical labs retain their occupancy contract for regression.
function change(r,C,next,commit){const combat=r.native&&root.BarrierPuzzleCombat;
 if(!combat)return commit(b=>occupied(r,C,b));
 const moves=combat.prepare(r,C,State.closing(r.state,next));if(moves===null)return false;
 if(!commit(()=>false))return false;combat.apply(C,r.map,moves);return true;}
function toggle(r,id,C){const sw=r.state.switches[id];const ok=!!sw&&change(r,C,r.state.mask^sw[2],blocked=>State.toggle(r.state,id,blocked));if(ok&&r.native){(r.switchFlash??=[])[id]=.12;}feedback(r,ok?'toggle':'blocked');return ok;}
function reset(r,C){if(r.state.primaryCompleted)return false;const ok=change(r,C,r.state.initialMask,blocked=>State.reset(r.state,blocked));if(ok){r.entry=null;feedback(r,'reset');}else feedback(r,'blocked');return ok;}
function complete(r){if(!State.complete(r.state))return false;feedback(r,'complete');r.onComplete(r);return true;}
function collectReward(r){if(!State.collectReward(r.state))return false;feedback(r,'reward');return true;}
function update(r,dt){if(!Number.isFinite(dt)||dt<=0)return;if(r.switchFlash)for(let i=0;i<r.switchFlash.length;i++)if(r.switchFlash[i]>0)r.switchFlash[i]=Math.max(0,r.switchFlash[i]-dt);for(let i=0;i<r.visual.length;i++){const target=Number(!State.permanentlyOpen(r.state,r.state.barriers[i])&&!!(r.state.mask&(1<<r.state.barriers[i][2])));const v=r.visual[i];r.visual[i]=v<target?Math.min(target,v+dt*6):Math.max(target,v-dt*6);}}
function hitSword(C,s){const scene=s.scene;if(!scene||scene.paused||scene.theEnd>0||scene.pc?.vidas<=0||s.pc!==scene.pc||s.props?.modelo!=='espada'||s._collisionExpired||scene.toRemove?.includes(s)||contacts.has(s)||!s._swordBlade?.length)return false;
 const z=C.size(scene.map),px=Math.floor(scene.pc.x/z),py=Math.floor(scene.pc.y/z);let target=null;
 for(const r of regions(scene.map)){if(r.scene!==scene||r.pc!==scene.pc||r.state.completed||!contains(r,px,py))continue;
  for(let i=0;i<r.state.switches.length;i++){const sw=r.state.switches[i],b=box(r,sw,20),dist=Math.hypot(b.x-scene.pc.x,b.y-scene.pc.y);
   // No remote/diagonal-through-wall interaction. The actual blade must contact the pedestal.
   if(Math.abs(px-r.x-sw[0])+Math.abs(py-r.y-sw[1])>1||!s._swordBlade.some(v=>C.overlaps(v,b,false)))continue;
   if(!target||dist<target.dist)target={r,i,dist};}}
 if(!target)return false;contacts.add(s);return toggle(target.r,target.i,C);
}
function installCollision(C){if(installed.has(C))return;const nativeSolid=C.solid,nativeSword=C.sword;
 C.solid=function(map,x,y,s){for(const r of regions(map))if(contains(r,x,y)){const [lx,ly]=local(r,x,y);if(State.blocked(r.state,lx,ly))return true;}return nativeSolid.call(this,map,x,y,s);};
 C.sword=function(s,dt,...args){const result=nativeSword.call(this,s,dt,...args);hitSword(this,s);return result;};installed.add(C);
}
function draw(r,ctx,camX,camY){if(r.native&&drawObelisks(r,ctx,camX,camY))return;const z=r.z,s=r.state,symbols=r.native?['○','◇','△']:SYMBOLS,xy=b=>[(r.x+b[0])*z-camX,(r.y+b[1])*z-camY];ctx.save();try{
 if(!r.native)for(const k of s.fixed){const [x,y]=xy(k.split(',').map(Number));ctx.fillStyle='#424853';ctx.fillRect(x,y,z,z);ctx.fillStyle='#636a76';ctx.fillRect(x+1,y+1,z-2,4);ctx.strokeStyle='#242933';ctx.strokeRect(x+.5,y+.5,z-1,z-1);}
 for(let i=0;i<s.barriers.length;i++){const b=s.barriers[i],[x,y]=xy(b),c=COLORS[b[2]],v=r.visual[i];ctx.fillStyle='#222730';ctx.fillRect(x+2,y+2,z-4,z-4);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.strokeRect(x+3,y+3,z-6,z-6);ctx.fillStyle=c;ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.primaryCompleted&&State.permanentlyOpen(s,b)?'✓':symbols[b[2]],x+z/2,y+z/2);if(v>0){const h=(z-8)*v;ctx.fillStyle=c;ctx.fillRect(x+3,y+z-4-h,z-6,h);ctx.fillStyle='#20252e';ctx.fillRect(x+5,y+z-4-h,z-10,3);if(h>12){ctx.fillStyle='#fff';ctx.fillText(symbols[b[2]],x+z/2,y+z-4-h/2);}}}
 for(const sw of s.switches){const [x,y]=xy(sw),bits=COLORS.map((_,i)=>i).filter(i=>sw[2]&(1<<i));ctx.fillStyle=s.completed?'#555b62':'#242a34';ctx.fillRect(x+5,y+5,z-10,z-10);ctx.strokeStyle='#a6a8a8';ctx.strokeRect(x+5.5,y+5.5,z-11,z-11);const width=(z-12)/bits.length;for(let j=0;j<bits.length;j++){const g=bits[j];ctx.fillStyle=s.completed?'#999':COLORS[g];ctx.fillRect(x+6+j*width,y+7,width-1,z-14);ctx.fillStyle='#171b20';ctx.font=`bold ${bits.length===1?14:10}px Arial`;ctx.textAlign='center';ctx.fillText(symbols[g],x+6+(j+.5)*width,y+z/2);}}
 }finally{ctx.restore();}}
const api={mountRegion,unmount,regions,installCollision,hitSword,toggle,reset,complete,collectReward,update,draw,box,COLORS,SYMBOLS};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleRuntime=api;
})(typeof globalThis==='object'?globalThis:this);
