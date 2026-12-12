/* Adventure shield variant: telegraphed frontal counter using native collision. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureShieldCounter=api;})(globalThis,function(root){
'use strict';
const config=Object.freeze({windup:.5,strike:.24,recovery:.6,cooldown:1.5,speed:100});
const states=new WeakMap();
const variant=e=>e?._bmAdventureVariant==='escudeiro-contraataque';
const active=(s,e)=>s?._bmMode==='adventure'&&s._bmAdventure?.combatEnabled===true&&s.stageIndex===s._bmAdventure.stageIndex&&e?.scene===s&&e.vidas>0&&e.props?.modelo==='escudeiro'&&variant(e)&&!s.toRemove?.includes(e);
function state(e){let t=states.get(e);if(!t){t={phase:'idle',remaining:0,cooldown:0,direction:0};states.set(e,t);}return t;}
function deployment(plan,elitePlan,mapId,mode){if(!plan||!elitePlan?.selected||mapId!==elitePlan.selected.mapId||!['on','escudeiro'].includes(mode)||mode==='on'&&elitePlan.selected.variantId!=='escudeiro-contraataque')return null;const p=plan.enemies.find(e=>e.kind==='escudeiro');return Object.freeze({variantId:'escudeiro-contraataque',classification:'elite',slot:p?.slot??null,reason:p?'selected':'no-shield-in-roster'});}
function decorate(entries,d){return d?.slot!=null?entries.map(p=>p.slot===d.slot?{...p,variantId:d.variantId,variantClassification:d.classification}:p):entries;}
function mark(e,p){if(e?.props?.modelo!=='escudeiro'||p?.variantId!=='escudeiro-contraataque'||!['elite','common'].includes(p.variantClassification))return false;e._bmAdventureVariant=p.variantId;e._bmAdventureVariantClassification=p.variantClassification;if(p.variantClassification==='elite')e._bmAdventureUltimateKind='elite';return true;}
function blocked(s,e){if(!active(s,e)||s.paused||s.theEnd>0||!(s.pc?.vidas>0))return false;const t=state(e);if(t.phase!=='idle'||t.cooldown>1e-9)return false;Object.assign(t,{phase:'windup',remaining:config.windup,direction:e.direcao});return true;}
function tick(e,dt,combatDt=dt,collision=root.CollisionSystem){const s=e?.scene;if(!active(s,e)||!Number.isFinite(dt)||dt<=0||!Number.isFinite(combatDt)||combatDt<0)return false;const t=state(e);if(s.paused||s.theEnd>0||!(s.pc?.vidas>0))return true;if(t.phase==='idle'){t.cooldown=Math.max(0,t.cooldown-dt);return false;}e.vx=e.vy=0;e.moving=false;e.frame=1;e.direcao=t.direction;e.pendingDirection=null;e.turnRemaining=0;e.blockRemaining=0;e.blockFlash=Math.max(0,e.blockFlash-combatDt);e.imune=Math.max(0,e.imune-combatDt);const phase=t.phase;const step=Math.min(dt,t.remaining);if(phase==='strike'&&step>0){const f=collision?.direction(t.direction);if(f){const x=e.x,y=e.y;e.vx=f.x*config.speed;e.vy=f.y*config.speed;collision.move(e,step);e.moving=Math.hypot(e.x-x,e.y-y)>1e-7;if(e.moving)e.frame=2;}}
 t.remaining=Math.max(0,t.remaining-step);if(t.remaining<=1e-9){if(phase==='windup'){t.phase='strike';t.remaining=config.strike;}else if(phase==='strike'){t.phase='recovery';t.remaining=config.recovery;}else{t.phase='idle';t.cooldown=config.cooldown;e.turnCooldown=0;}}return true;}
function contact(e){const t=states.get(e);return !variant(e)||!t||t.phase==='idle'||(t.phase==='strike'||t.phase==='recovery')&&e.moving;}
function draw(e,ctx,collision){if(!active(e?.scene,e))return;const t=states.get(e);if(!t||t.phase==='idle')return;const f=collision.direction(t.direction);if(!f)return;ctx.save();try{ctx.strokeStyle=t.phase==='recovery'?'#9ca3af':'#ffbd55';ctx.globalAlpha*=t.phase==='recovery'?.45:.85;ctx.lineWidth=t.phase==='strike'?3:1.5;ctx.beginPath();ctx.moveTo(f.x*9,f.y*9);ctx.lineTo(f.x*33,f.y*33);ctx.lineTo(f.x*25-f.y*5,f.y*25+f.x*5);ctx.moveTo(f.x*33,f.y*33);ctx.lineTo(f.x*25+f.y*5,f.y*25-f.x*5);ctx.stroke();}finally{ctx.restore();}}
function rear(e,attacker){const f=[{x:0,y:1},{x:-1,y:0},{x:1,y:0},{x:0,y:-1}][e?.direcao];if(!f||!attacker)return false;const dx=attacker.x-e.x,dy=attacker.y-e.y;return -(dx*f.x+dy*f.y)>Math.abs(dx*f.y-dy*f.x)+1e-6;}
function magicImmune(s,e){return active(s,e);}
function magicBlock(s,e){if(!magicImmune(s,e))return false;e.blockFlash=Math.max(e.blockFlash||0,.2);s.assets?.play?.('sword3');return true;}
function snapshot(s){return (s.spritesE||[]).filter(e=>active(s,e)).map(e=>({x:e.x,y:e.y,...state(e)}));}
function cancel(e){const t=states.get(e);if(t&&t.phase!=='idle')Object.assign(t,{phase:'idle',remaining:0,pending:false,cooldown:Math.max(t.cooldown||0,config.cooldown)});}
return Object.freeze({config,variant,active,mark,deployment,decorate,blocked,tick,contact,draw,rear,magicImmune,magicBlock,snapshot,cancel});
});
