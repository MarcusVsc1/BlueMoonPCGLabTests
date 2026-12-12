/* Generic puzzle spawn contract: independent enemy/reward exclusions and bounded interest. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzlePlacement=api;})(globalThis,function(){'use strict';
const key=p=>`${p.x},${p.y}`,inside=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
function compile(m,contract,I){if(!contract)return {allows:()=>true,bonus:()=>0};
 const points=a=>{if(!Array.isArray(a)||a.some(p=>!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||m[p.y]?.[p.x]!==0))throw Error('Restricao de posicionamento invalida');return new Set(a.map(key));};
 const enemy=points(contract.enemyExcludedCells),reward=points(contract.rewardExcludedCells),interests=contract.interests??[];
 const fields=interests.map(({source,region,radius,weight})=>{if(!Number.isFinite(weight)||weight<0||!region||![region.x,region.y,region.w,region.h].every(Number.isInteger)||region.w<1||region.h<1||!inside(region,source))throw Error('Interesse de puzzle invalido');return {region,field:I.heat(m,[source],radius),weight};});
 function allows(kind,p){const blocked=kind==='recovery'?reward:enemy;if(blocked.has(key(p)))return false;if(['escudeiro','necromante'].includes(kind))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(blocked.has(key({x:p.x+dx,y:p.y+dy})))return false;return true;}
 return {allows,bonus:(kind,p)=>kind==='recovery'?0:fields.reduce((n,f)=>n+(inside(f.region,p)?f.weight*f.field[p.y][p.x]:0),0)};
}
return Object.freeze({compile,inside});});
