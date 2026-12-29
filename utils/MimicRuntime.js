/* Blue Moon 1C — controller isolated from the dungeon/agent registry. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicVisual'));else root.BMMimicRuntime=factory(root.BMMimicVisual);})(globalThis,function(V){
'use strict';
function create({scene,room,trigger,spawn,mode='direct',collision:C,fadeSeconds=.35,onContact=()=>{},onDeath=()=>{}}){
 const pc=scene.pc,z=scene.map.SIZE||32; if(!V.names.includes(mode)||!pc||!C||!(fadeSeconds>0))throw Error('Configuração inválida');
 const {x,y,w,h}=room; if(![x,y,w,h].every(Number.isInteger)||w<1||h<1)throw Error('Sala inválida');
 const inRoom=(a,b)=>a>=x&&a<x+w&&b>=y&&b<y+h;
 for(const p of [trigger,spawn])if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger)||!inRoom(...p)||C.solid(scene.map,...p,pc))throw Error('Posição inválida');
 if(trigger[0]===spawn[0]&&trigger[1]===spawn[1])throw Error('Acionador e gerador devem ser distintos');
 const center=p=>({x:(p[0]+.5)*z,y:(p[1]+.5)*z}); const start=center(trigger), origin=center(spawn);
 let active=null, fading=null, latched=false, done=false, inside=false;const seen=new WeakSet();
 const member=p=>inRoom(Math.floor(p.x/z),Math.floor(p.y/z));
 const snapPose=()=>Object.assign(Object.create(Object.getPrototypeOf(pc)),pc,{props:{...pc.props},renderOffset:{...pc.renderOffset}});
 function vanish(reason){if(!active)return false;fading={x:active.x,y:active.y,pose:snapPose(),age:0,reason};active=null;return true;}
 function materialize(){fading=null;active={...origin,w:pc.w,h:pc.h,collisionBox:{...pc.collisionBox},hurtBox:{...pc.hurtBox},props:{tipo:'npc',bmMimic:true,summoned:true},scene,atravessa:0,vidas:1,vx:0,vy:0};C.sync(active,scene.map);}
 // Capture intent BEFORE collision overwrites vx/vy; do not replay damage/knockback.
 function capture(){return {vx:Number(pc.vx)||0,vy:Number(pc.vy)||0,blocked:pc.charStop>0&&!globalThis.BMAdventureCombat?.swordMobility?.(pc)||pc.atingido>0&&(globalThis.BMAdventureCombat?.stunned?.(pc)??true)||pc.onTP||pc.vidas<=0};}
 function moveBody(intent,dt){const [vx,vy]=V.transform(mode,intent.blocked?0:intent.vx,intent.blocked?0:intent.vy);const speed=pc.standardSpd||135,n=Math.hypot(vx,vy),scale=n>speed?speed/n:1;const b=C.box(active),ox=b.x-active.x,oy=b.y-active.y;const loX=x*z+b.w/2-ox,hiX=(x+w)*z-b.w/2-ox,loY=y*z+b.h/2-oy,hiY=(y+h)*z-b.h/2-oy;const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));active.vx=(clamp(active.x+vx*scale*dt,loX,hiX)-active.x)/dt;active.vy=(clamp(active.y+vy*scale*dt,loY,hiY)-active.y)/dt;C.move(active,dt);}
 // Call immediately after native player motion, then before rendering. Trigger is edge-latched until leaving its tile.
 function update(intent,dt){if(!(dt>0&&Number.isFinite(dt)))return status();if(fading){fading.age+=dt;if(fading.age>=fadeSeconds)fading=null;}inside=member(pc);if(!inside){vanish('leave');latched=false;return status();}if(done)return status();if(pc.vidas<=0){vanish('player-dead');return status();}const onTile=Math.floor(pc.x/z)===trigger[0]&&Math.floor(pc.y/z)===trigger[1];if(!onTile)latched=false;
 // Snap only when the center is reached within a small tolerance; establish reproducible start.
 const near=Math.abs(pc.x-start.x)<=5&&Math.abs(pc.y-start.y)<=5;
 if(onTile&&active)latched=true;
 if(onTile&&!active&&!latched&&near&&!intent.blocked){latched=true;pc.x=start.x;pc.y=start.y;C.sync(pc,scene.map);materialize();return status();}
 if(active){moveBody(intent,dt);if(C.overlaps(C.box(active),C.box(pc),false)&&!(pc.imune>0)&&pc.vidas>0)onContact(pc,active);}
 return status();}
 function hit(attack){if(!active||!attack||attack._collisionExpired||seen.has(attack)||!['espada','fireball'].includes(attack.props?.modelo))return false;if(!C.intersects(attack,active))return false;seen.add(attack);const target=active;target.vidas=0;vanish('death');onDeath(target,attack);return true;}
 function resetAttempt(){if(done)return false;vanish('reset');latched=member(pc)&&Math.floor(pc.x/z)===trigger[0]&&Math.floor(pc.y/z)===trigger[1];return true;}
 function complete(){if(done)return false;done=true;vanish('complete');return true;}
 function status(){return {mode,inside,done,active:active?{x:active.x,y:active.y,vidas:active.vidas}:null,fading:fading?{x:fading.x,y:fading.y,alpha:Math.max(0,1-fading.age/fadeSeconds),reason:fading.reason}:null,latched};}
 function renderState(){return active?{x:active.x,y:active.y,pose:pc,alpha:1,active:true}:fading?{x:fading.x,y:fading.y,pose:fading.pose,alpha:Math.max(0,1-fading.age/fadeSeconds),active:false}:null;}
 return Object.freeze({capture,update,hit,resetAttempt,complete,status,renderState});
}
return Object.freeze({create});});
