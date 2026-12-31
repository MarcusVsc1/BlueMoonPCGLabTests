/* What a magic shot does on its way: which enemies it meets, in the order of the space, and the explosions of the full charge. Rules only.
 * Collision, damage, shields, arena and rewards stay with the engine, received as `world`; nothing here draws or plays a sound. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMagicImpact=api;})(globalThis,function(){'use strict';
// radius: px from the point of impact to the edge of the body. grace: native invulnerability after a hit. bonus: per enemy already crossed, by level of Projétil perfurante.
const RULES=Object.freeze({radius:48,grace:.3,bonus:Object.freeze([0,0,.1,.2]),blast:1});
let serial=0;
/* One cast: everything it throws shares it. blasted: who already took an explosion of this cast. group: activation of an Ultimate that made
 * the cast; its casts never bar each other. */
const cast=({over=1,group=null}={})=>({id:++serial,over,group,blasted:new Set()});
const shots=new WeakMap();
function register(shot,{cast,power=1,blast=false,bonus=0}){shots.set(shot,{cast,power,blast,bonus,crossed:0,done:false});return shot;}
const of=shot=>shots.get(shot)??null;
// Additive bonus; the power of the charge and of the overload multiply it. The explosion never takes the bonus.
const direct=p=>p.cast.over*p.power*(1+p.bonus*p.crossed);
const gap=(x,y,b)=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(y-b.y)-b.h/2));
const nearest=(x,y,b)=>({x:Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,x)),y:Math.max(b.y-b.h/2,Math.min(b.y+b.h/2,y))});

/* ---- invulnerability of the cast ---- a hit leaves the native time on the enemy and remembers whose it is. It is only forgiven to the same
 * cast, or to another of its group, and only while that time has done nothing but run down: any other source raises it and is respected. */
const guards=new Map();
function guard(e,cast){e.imune=RULES.grace;guards.set(e,{cast,last:e.imune});}
function open(e,cast){if(!(e.imune>0))return true;const g=guards.get(e);return !!g&&(g.cast===cast||cast.group!==null&&g.cast.group===cast.group)&&e.imune<=g.last+1e-9;}
function watch(){for(const [e,g] of guards)if(!(e.imune>0)||e.imune>g.last+1e-9||!(e.vidas>0))guards.delete(e);else g.last=e.imune;}
const reset=()=>guards.clear(); // another map

/* world: {enemies(), touches(shot,e), body(e), reachable(e,shot), immune(e), clear(x,y,ex,ey), accept(shot,e) -> {accepted,stop}, hit(e,shot,factor) -> damage,
 * block(e,shot), death(e), stop(shot), emit(event)} */
function resolve(shot,world){const p=of(shot);if(!p||p.done)return;
 const d=Math.hypot(shot.vx,shot.vy)||1,way=shot._collisionSweep,dir=way&&(way.dx||way.dy)?{x:way.dx,y:way.dy}:{x:shot.vx/d,y:shot.vy/d},n=Math.hypot(dir.x,dir.y)||1;
 // Along the trajectory, whatever the order of the list; the entry side of the body, not its middle.
 const enter=e=>{const b=world.body(e);return ((b.x-shot.x)*dir.x+(b.y-shot.y)*dir.y)/n-(Math.abs(dir.x)*b.w+Math.abs(dir.y)*b.h)/n/2;};
 const met=world.enemies().filter(e=>e.vidas>0&&world.reachable(e,shot)&&world.touches(shot,e)).map((e,i)=>({e,i,at:enter(e)})).sort((a,b)=>a.at-b.at||a.i-b.i);
 for(const {e} of met){if(p.done)return;if(!(e.vidas>0))continue;
  // Total magic immunity stops the shot whatever pierce is left, and nothing comes out of it.
  if(world.immune(e,shot)){p.done=true;world.block(e,shot);world.stop(shot);world.emit({type:'block',cast:p.cast,shot,e,x:shot.x,y:shot.y});return;}
  if(!open(e,p.cast))continue;
  const r=world.accept(shot,e);if(!r.accepted)continue;
  const factor=direct(p),damage=world.hit(e,shot,factor),x=shot.x,y=shot.y;
  if(e.vidas>0)guard(e,p.cast);
  if(r.stop){p.done=true;world.stop(shot);}
  if(damage>0)world.emit({type:'direct',cast:p.cast,shot,e,x,y,damage,factor,order:p.crossed+1,stop:r.stop,blast:p.blast});
  if(e.vidas===0)world.death(e);
  if(damage>0){p.crossed++;if(p.blast)explode(shot,p,e,x,y,world);}}}
function explode(shot,p,target,x,y,world){const hits=[];
 for(const e of world.enemies()){if(e===target||!(e.vidas>0)||p.cast.blasted.has(e)||!world.reachable(e,shot)||world.immune(e,shot)||!open(e,p.cast))continue;
  const b=world.body(e),near=nearest(x,y,b);if(gap(x,y,b)>RULES.radius||!world.clear(x,y,near.x,near.y)&&!world.clear(x,y,b.x,b.y))continue;
  p.cast.blasted.add(e);const damage=world.hit(e,shot,p.cast.over*RULES.blast);if(e.vidas>0)guard(e,p.cast);if(damage>0)hits.push({e,damage});}
 world.emit({type:'blast',cast:p.cast,shot,e:target,x,y,radius:RULES.radius,hits});
 for(const h of hits)if(h.e.vidas===0)world.death(h.e);}
return Object.freeze({RULES,cast,register,of,direct,gap,resolve,watch,reset,open});});
