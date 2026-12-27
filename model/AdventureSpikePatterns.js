/* Spatial masks and groups for Adventure only. Coordinates are map x/y. */
(function(root,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else root.BMAdventureSpikePatterns=a;})(globalThis,function(){'use strict';
const models=Object.freeze({cross:[1,2],x:[1,2],stripes:[1,2],rings:[1,2,3,4],full:[3,4],checker:[1,2],halves:[2,3,4],quadrants:[3,4],'checker-alternating':[3,4],'linear-wave':[2,3,4],'concentric-wave':[3,4],'rings-alternating':[3,4]});Object.values(models).forEach(Object.freeze);
const key=p=>`${p.x},${p.y}`;const cells=r=>Array.from({length:r.h},(_,y)=>Array.from({length:r.w},(_,x)=>({x:r.x+x,y:r.y+y}))).flat();const eligible=(model,level)=>Object.hasOwn(models,model)&&models[model].includes(level);
const dimensionsEligible=(r,model)=>model!=='quadrants'||(r.w%2===0&&r.h%2===0);
function make(r,level,model,nativeCross){if(!eligible(model,level))throw Error('Modelo incompativel com nivel: '+model);if(!Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<5||r.h<5||r.w>10||r.h>10)throw Error('Dimensao invalida');if(!dimensionsEligible(r,model))throw Error('Quadrantes exigem dimensoes pares');const all=cells(r),depth=p=>Math.min(p.x-r.x,p.y-r.y,r.x+r.w-1-p.x,r.y+r.h-1-p.y),center=(v,n)=>Math.abs(v-(n-1)/2)<=.5,orient=model==='stripes'&&['x','y'].includes(r.stripeAxis)?r.stripeAxis:r.w>=r.h?'x':'y',axis=p=>p[orient]-r[orient],extent=orient==='x'?r.w:r.h;
let raw=all,group=()=>0;
switch(model){case 'cross': {if(typeof nativeCross!=='function')throw Error('SpikeAgent nativo ausente');raw=nativeCross({cells:all,roomWidth:r.w,roomHeight:r.h});const expected=all.filter(p=>center(p.x-r.x,r.w)||center(p.y-r.y,r.h));if([...new Set(raw.map(key))].sort().join(';')!==expected.map(key).sort().join(';'))throw Error('Cruz nativa divergente');break;}
case 'x':raw=all.filter(p=>{const x=(p.x-r.x)/(r.w-1),y=(p.y-r.y)/(r.h-1);return Math.min(Math.abs(x-y),Math.abs(x+y-1))*Math.min(r.w-1,r.h-1)<=.5+1e-9;});break;
case 'stripes':{const lo=Math.floor((extent-1)/2),hi=Math.floor(extent/2);raw=all.filter(p=>Math.min(Math.abs(axis(p)-lo),Math.abs(axis(p)-hi))%2===0);break;}
case 'rings':case 'rings-alternating':raw=all.filter(p=>depth(p)%2===0);if(model==='rings-alternating')group=p=>Math.floor(depth(p)/2)%2;break;
case 'checker':raw=all.filter(p=>((p.x-r.x+p.y-r.y)%2)===(Math.floor(r.w/2)+Math.floor(r.h/2))%2);break;
case 'halves':group=p=>axis(p)<Math.ceil(extent/2)?0:1;break;
case 'quadrants':group=p=>p.y-r.y<Math.ceil(r.h/2)?(p.x-r.x<Math.ceil(r.w/2)?0:1):(p.x-r.x<Math.ceil(r.w/2)?3:2);break;
case 'checker-alternating':group=p=>(p.x-r.x+p.y-r.y)%2;break;
case 'linear-wave':group=axis;break;
case 'concentric-wave':group=depth;break;
case 'full':break;default:throw Error('Modelo desconhecido');}
const spikes=[...new Map(raw.map(p=>[key(p),{x:p.x,y:p.y,group:group(p)}])).values()].sort((a,b)=>a.y-b.y||a.x-b.x);const groups=[...new Set(spikes.map(p=>p.group))].sort((a,b)=>a-b);return {kind:model,spikes,groups,rawCount:raw.length,duplicateCells:raw.length-spikes.length,rewardPixel:{x:(r.x+r.w/2)*32,y:(r.y+r.h/2)*32}};}
// The X leaves open wedges around the reward: Adventure keeps it for directed diagnosis only.
const natural=level=>Object.keys(models).filter(m=>m!=='x'&&eligible(m,level));
return Object.freeze({models,natural,eligible,dimensionsEligible,make,cells});});
