/* Seeded topology of a phase; independent of tile geometry and combat. max: the most maps the phase may have (AdventureCampaign). */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventurePortalPlacement'):root.BMAdventurePortalPlacement);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapGraph=api;})(globalThis,function(Portal){
'use strict';
function random(seed){let n=2166136261;for(const c of String(seed)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function generate(seed,mode='diverse',max=7){const r=random(`${seed}:adventure:phase-1:topology`),base=(max-1)/2,spine=base+r(2),count=spine+base-1+r(2),edges=[],degree=Array(count).fill(0);
 const add=(a,b,kind)=>{if(a>b)[a,b]=[b,a];if(a===b||degree[a]>=3||degree[b]>=3||edges.some(e=>e.a===a&&e.b===b))return false;edges.push({a,b,kind});degree[a]++;degree[b]++;return true;};
 for(let i=1;i<spine;i++)add(i-1,i,'main');
 // The exit remains on the main spine; at least two optional maps hang off it.
 for(let i=spine;i<count;i++){const candidates=Array.from({length:i},(_,j)=>j).filter(j=>j!==spine-1&&degree[j]<3);const parent=candidates[r(candidates.length)];if(!add(parent,i,'branch'))throw Error('Falha ao conectar mapa opcional');}
 // Keep the original draw schedule for node sizes and legacy replay.
 // A separate seed stream chooses optional links; no main-main or exit shortcuts.
 const options=[];for(let a=spine;a<count;a++)for(let b=a+1;b<count;b++)if(degree[a]<3&&degree[b]<3&&!edges.some(e=>e.a===a&&e.b===b))options.push([a,b]);const legacyLoop=options.length&&r(100)<45?options[r(options.length)]:null;
 if(mode==='legacy'){if(legacyLoop)add(...legacyLoop,'loop');}
 else{
  const cross=[];for(let a=0;a<spine-1;a++)for(let b=spine;b<count;b++)if(degree[a]<3&&degree[b]<3&&!edges.some(e=>e.a===a&&e.b===b))cross.push([a,b]);
  const q=random(`${seed}:adventure:phase-1:loop`),all=[...options,...cross];
  if(legacyLoop||(!options.length&&cross.length&&q(100)<45)){
   const pair=cross.length?all[q(all.length)]:legacyLoop;if(pair)add(...pair,'loop');
  }
 }
 const nodes=Array.from({length:count},(_,i)=>Object.freeze({id:i,role:i===0?'entry':i===spine-1?'exit':i<spine?'main':'optional',size:i===0?'entry':r(2)?'large':'compact'}));
 return Object.freeze({entry:0,exit:spine-1,count,spine:Object.freeze(Array.from({length:spine},(_,i)=>i)),nodes:Object.freeze(nodes),edges:Object.freeze(edges.map(Object.freeze)),cycleRank:edges.length-count+1});}
function neighbors(g,id){return g.edges.filter(e=>e.a===id||e.b===id).map(e=>e.a===id?e.b:e.a).sort((a,b)=>a-b);}
// Up to three doors per map, plus the irreversible phase exit on the final spine node.
// No options: historical replay contract (old diagnostics only).
function portals(g,id,w,h,options){if(options){const requests=neighbors(g,id).map(target=>({target,phase:false}));if(id===g.exit)requests.push({target:g.count,phase:true});return Portal.place({seed:options.seed,mapId:id,columns:w,lines:h,requests,avoid:options.avoid,requiredSides:options.requiredSides,attempt:options.attempt,preferAway:options.preferAway});}const targets=neighbors(g,id),slots=[[1,1],[w-3,h-3],[w-3,1],[1,h-3]];if(id===g.entry)slots.unshift(slots.splice(1,1)[0]);const out=targets.map((target,i)=>Object.freeze({target,x:slots[i][0],y:slots[i][1],phase:false}));if(id===g.exit){const [x,y]=slots[targets.length];out.push(Object.freeze({target:g.count,x,y,phase:true}));}return Object.freeze(out);}
return Object.freeze({generate,neighbors,portals});});
