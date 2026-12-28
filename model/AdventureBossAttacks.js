/* BM_BOSS_V1 — geometry of the boss attacks. One shape is used to draw the danger, to deal the damage and to test the escape, so
 * the three can never disagree. Pure: px, seconds and radians. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossAttacks=api;})(globalThis,function(){'use strict';
const TILE=32,TAU=Math.PI*2,rad=d=>d*Math.PI/180;
const turn=(a,b)=>{const d=(a-b)%TAU;return Math.abs(d>Math.PI?d-TAU:d<-Math.PI?d+TAU:d);};
// Distance from the centre of a box to its edge along an angle.
const edge=(box,a)=>Math.min(box.w/2/Math.max(1e-9,Math.abs(Math.cos(a))),box.h/2/Math.max(1e-9,Math.abs(Math.sin(a))));
// Half of what a box covers across a direction: the lane swept by a charge.
const across=(box,a)=>box.w/2*Math.abs(Math.sin(a))+box.h/2*Math.abs(Math.cos(a));
const cone=(body,angle,attack)=>({kind:'cone',x:body.x,y:body.y,angle,half:rad(attack.angle)/2,box:{w:body.w,h:body.h},range:attack.range*TILE});
const circle=(p,radius)=>({kind:'circle',x:p.x,y:p.y,r:radius*TILE});
const lane=(body,angle,length)=>({kind:'lane',x:body.x,y:body.y,angle,length,half:across(body,angle),head:edge(body,angle)});
function contains(s,x,y){const dx=x-s.x,dy=y-s.y;
 if(s.kind==='circle')return dx*dx+dy*dy<=s.r*s.r;
 const a=Math.atan2(dy,dx);
 if(s.kind==='cone')return turn(a,s.angle)<=s.half+1e-9&&Math.hypot(dx,dy)<=edge(s.box,a)+s.range;
 const along=dx*Math.cos(s.angle)+dy*Math.sin(s.angle),side=-dx*Math.sin(s.angle)+dy*Math.cos(s.angle);return along>=0&&along<=s.length+s.head&&Math.abs(side)<=s.half;}
/* Lyra is hit when her box touches the shape: sampled every 2 px, finer than a pixel of the screen art. */
function hits(s,box){for(let y=box.y-box.h/2;y<=box.y+box.h/2+1e-9;y+=2)for(let x=box.x-box.w/2;x<=box.x+box.w/2+1e-9;x+=2)if(contains(s,x,y))return true;return false;}
// Outline of the shape as a polygon, for the marking. Same functions as `contains`.
function outline(s,steps=48){const out=[];
 if(s.kind==='circle'){for(let i=0;i<steps;i++)out.push([s.x+Math.cos(i/steps*TAU)*s.r,s.y+Math.sin(i/steps*TAU)*s.r]);return out;}
 if(s.kind==='cone'){out.push([s.x,s.y]);for(let i=0;i<=steps;i++){const a=s.angle-s.half+i/steps*s.half*2,r=edge(s.box,a)+s.range;out.push([s.x+Math.cos(a)*r,s.y+Math.sin(a)*r]);}return out;}
 const c=Math.cos(s.angle),n=Math.sin(s.angle),l=s.length+s.head;return [[0,-s.half],[l,-s.half],[l,s.half],[0,s.half]].map(([a,b])=>[s.x+a*c-b*n,s.y+a*n+b*c]);}
const volley=(angle,attack)=>attack.angles.map(d=>angle+rad(d));
const wave=(attack,i)=>Array.from({length:attack.count},(_,k)=>k*TAU/attack.count+rad(attack.offset)*i);
/* Bombardment: the first area is under Lyra and every pair of centres keeps `gap` tiles, more than two radii plus Lyra. From the
 * centre of any area every direction leads out, and the ring just outside it touches no other area: there is always an escape.
 * Two areas close her likely ways out, the others spread over the hall. */
function bombard(player,hall,attack,random){
 const gap=attack.gap*TILE,r=attack.radius*TILE,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),inside=p=>({x:clamp(p.x,hall.x+r*.5,hall.x+hall.w-r*.5),y:clamp(p.y,hall.y+r*.5,hall.y+hall.h-r*.5)}),out=[{x:player.x,y:player.y}],turned=random()*TAU;
 const candidates=[];for(let ring=0;ring<4;ring++)for(let i=0;i<12;i++)candidates.push(inside({x:player.x+Math.cos(turned+i*TAU/12)*gap*(1+ring*.75),y:player.y+Math.sin(turned+i*TAU/12)*gap*(1+ring*.75)}));
 const near=candidates.slice(0,12).sort(()=>random()-.5),far=candidates.slice(12).sort(()=>random()-.5);
 for(const list of [near,far,near])for(const p of list){if(out.length>=(list===near&&out.length<3?3:attack.count))break;if(out.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>=gap-1e-9))out.push(p);}
 return out.map(p=>circle(p,attack.radius));}
return Object.freeze({TILE,cone,circle,lane,contains,hits,outline,volley,wave,bombard,edge,across,turn,rad});});
