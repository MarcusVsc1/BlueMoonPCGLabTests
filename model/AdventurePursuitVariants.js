/* Adventure pursuit variants: committed diabinho charge and rhythmic bat speed. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePursuitVariants=api;})(globalThis,function(root){
'use strict';
const config=Object.freeze({diabinho:Object.freeze({minRange:20,range:64,windup:.65,duration:.4,speed:160,recovery:0,cooldown:2.4}),morcego:Object.freeze({normal:2.4,warning:.35,burst:.9,multiplier:1.5})});
const variants=Object.freeze({diabinho:'diabinho-investida',morcego:'morcego-aceleracao'}),states=new WeakMap(),EPS=1e-9;
const kind=e=>e?._bmAdventureVariant===variants.diabinho?'diabinho':e?._bmAdventureVariant===variants.morcego?'morcego':null;
const active=(s,e)=>s?._bmMode==='adventure'&&s._bmAdventure?.combatEnabled===true&&s.stageIndex===s._bmAdventure.stageIndex&&e?.scene===s&&e.vidas>0&&!!kind(e)&&!s.toRemove?.includes(e);
function deployment(plan,elitePlan,mapId,mode){if(!plan||!elitePlan?.selected||mapId!==elitePlan.selected.mapId)return null;const k=mode==='on'?Object.keys(variants).find(k=>variants[k]===elitePlan.selected.variantId):mode;if(!Object.hasOwn(variants,k))return null;const p=plan.enemies.find(e=>e.kind===k);return Object.freeze({variantId:variants[k],kind:k,classification:'elite',slot:p?.slot??null,reason:p?'selected':'no-'+k+'-in-roster'});}
function decorate(entries,d){return d?.slot!=null?entries.map(p=>p.slot===d.slot?{...p,variantId:d.variantId,variantClassification:d.classification}:p):entries;}
function mark(e,p){const k=e?._bmAdventureEnemyKind;if(!Object.hasOwn(variants,k)||p?.variantId!==variants[k]||!['elite','common'].includes(p.variantClassification))return false;e._bmAdventureVariant=p.variantId;e._bmAdventureVariantClassification=p.variantClassification;if(p.variantClassification==='elite')e._bmAdventureUltimateKind='elite';return true;}
function state(s,e){let t=states.get(e);if(!t||t.map!==s.map||t.run!==s._bmAdventure){const k=kind(e);t={map:s.map,run:s._bmAdventure,phase:k==='morcego'?'normal':'idle',remaining:k==='morcego'?config.morcego.normal:0,cooldown:0,dx:0,dy:0,dashContact:false};states.set(e,t);}return t;}
const clear=(s,e,line)=>typeof line==='function'&&line(s.map,e.x,e.y,s.pc.x,s.pc.y);
function clocks(e,dt,combatDt){e.imune=Math.max(0,(e.imune||0)-combatDt);e.atingido=Math.max(0,(e.atingido||0)-combatDt);e.charStop=Math.max(0,(e.charStop||0)-dt);}
function stop(e){e.vx=e.vy=0;e.frame=1;}
function finishCharge(t){t.phase='idle';t.remaining=0;t.cooldown=config.diabinho.cooldown;}
function tickCharge(s,e,dt,combatDt=dt,collision=root.CollisionSystem,line=root.BMAdventureEruption?.clearLine){if(!active(s,e)||kind(e)!=='diabinho'||!Number.isFinite(dt)||dt<0)return false;const t=state(s,e),r=config.diabinho;if(s.paused||s.theEnd>0||!(s.pc?.vidas>0))return t.phase!=='idle';t.dashContact=false;
 if(t.phase==='idle'){t.cooldown=Math.max(0,t.cooldown-dt);const dx=s.pc.x-e.x,dy=s.pc.y-e.y,d=Math.hypot(dx,dy);if(dt===0||t.cooldown>EPS||e.charStop>0||e.atingido>0||d<r.minRange||d>r.range||!clear(s,e,line))return false;Object.assign(t,{phase:'windup',remaining:r.windup,dx:dx/d,dy:dy/d});e.direcao=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);}
 // State transitions consume only their own interval; unused time carries into the next state.
 clocks(e,dt,combatDt);let left=dt;while(left>EPS&&t.phase!=='idle'){const step=Math.min(left,t.remaining,t.phase==='dash'?1/60:Infinity);if(t.phase==='windup'){stop(e);t.remaining-=step;if(t.remaining<=EPS){t.phase='dash';t.remaining=r.duration;}}
 else if(t.phase==='dash'){e.vx=t.dx*r.speed;e.vy=t.dy*r.speed;const x=e.x,y=e.y;collision.move(e,step);e.frame=((e.frame||0)+12*step)%3;t.remaining-=step;const dx=e.x-x,dy=e.y-y,blocked=Math.hypot(dx-t.dx*r.speed*step,dy-t.dy*r.speed*step)>1e-5;const touched=typeof collision.intersects==='function'&&collision.intersects(e,s.pc);t.dashContact=!!touched;if(blocked||touched||t.remaining<=EPS){finishCharge(t);}}
 else {finishCharge(t);}
 left-=step;}
 if(t.phase==='idle')t.cooldown=Math.max(0,t.cooldown-left);return true;}
// Preparation is a movement lock, not a safe-contact window. Actual overlap,
// invulnerability and damage remain the responsibility of Scene.checaColisao.
function contact(e){if(kind(e)!=='diabinho')return true;const t=states.get(e);return !t||t.phase==='idle'||t.phase==='windup'||t.phase==='dash';}
// Keep native AI, routing and collision; transient speed is applied to both planned velocity and routing budget.
function moveBat(s,e,dt,combatDt,move){if(!active(s,e)||kind(e)!=='morcego')return move(dt,combatDt);const t=state(s,e),r=config.morcego;if(s.paused||s.theEnd>0||!(s.pc?.vidas>0)||!Number.isFinite(dt)||dt<0)return;if(dt===0)return move(dt,combatDt);let left=dt;const vm=e.vm,vx=e.vx,vy=e.vy;try{while(left>EPS){const step=Math.min(left,t.remaining),factor=t.phase==='burst'?r.multiplier:1;e.vm=vm*factor;e.vx=vx*factor;e.vy=vy*factor;move(step,combatDt*step/dt);left-=step;t.remaining-=step;if(t.remaining<=EPS){if(t.phase==='normal'){t.phase='warning';t.remaining=r.warning;}else if(t.phase==='warning'){t.phase='burst';t.remaining=r.burst;}else{t.phase='normal';t.remaining=r.normal;}}}}finally{e.vm=vm;e.vx=vx;e.vy=vy;}}
// Drop an abandoned charge and reset the bat rhythm if aggro is released.
function disengage(s,e){if(active(s,e)&&states.has(e))states.delete(e);}
function draw(s){const ctx=s.ctx;if(!ctx)return;for(const e of s.spritesE||[]){if(!active(s,e))continue;const t=states.get(e);if(!t||t.map!==s.map)continue;ctx.save();try{ctx.translate(e.x-s.cameraX,e.y-s.cameraY);if(kind(e)==='diabinho'&&t.phase==='windup'){ctx.strokeStyle='#ffbd65';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(t.dx*config.diabinho.speed*config.diabinho.duration,t.dy*config.diabinho.speed*config.diabinho.duration);ctx.stroke();ctx.beginPath();ctx.arc(0,0,12+5*(1-t.remaining/config.diabinho.windup),0,Math.PI*2);ctx.stroke();}else if(kind(e)==='morcego'&&t.phase!=='normal'){ctx.strokeStyle=t.phase==='warning'?'#c9f6ff':'#48d7ef';ctx.lineWidth=t.phase==='burst'?2:1;ctx.beginPath();ctx.arc(0,0,t.phase==='burst'?17:13,0,Math.PI*2);ctx.stroke();}}finally{ctx.restore();}}}
function snapshot(s){return (s.spritesE||[]).filter(e=>active(s,e)).map(e=>{const t=state(s,e);return {kind:kind(e),x:e.x,y:e.y,phase:t.phase,remaining:t.remaining,cooldown:t.cooldown,direction:{x:t.dx,y:t.dy},speedMultiplier:t.phase==='burst'?config.morcego.multiplier:1};});}
return Object.freeze({config,kind,active,deployment,decorate,mark,tickCharge,contact,moveBat,disengage,draw,snapshot});
});
