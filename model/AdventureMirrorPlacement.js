/* Optical agent policy only; the native content planner owns all roster decisions. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMirrorPlacement=api;})(globalThis,function(){'use strict';
const weights=Object.freeze([0,0,1.25,2.5,4]);
const inside=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
function contract(m,rect,door,world,level,weight=weights[level]){if(!Number.isInteger(level)||level<1||level>4||!Number.isFinite(weight)||weight<0)throw Error('Nivel de interesse invalido');
 const all=[],blocked=[],objects=[...world.mirrors,...world.emitters,...world.receivers];const [rx,ry]=world.rewardPixel;
 for(let y=rect.y-1;y<=rect.y+rect.h;y++)for(let x=rect.x-1;x<=rect.x+rect.w;x++)if(m[y]?.[x]===0&&(inside(rect,{x,y})||x===door.x&&y===door.y)){const p={x,y};all.push(p);if(level===1||x===door.x&&y===door.y||objects.some(v=>v[0]===x&&v[1]===y)||Math.abs((x+.5)*32-rx)<24&&Math.abs((y+.5)*32-ry)<24)blocked.push(p);}
 const source={x:world.reward[0],y:world.reward[1]};return {enemyExcludedCells:blocked,rewardExcludedCells:all,interests:level===1||weight===0?[]:[{source,region:{...rect},radius:Math.max(rect.w,rect.h),weight}]};}
function count(placement,rect){return placement.enemies.filter(p=>inside(rect,p)).length;}
return Object.freeze({contract,count,weights});});
