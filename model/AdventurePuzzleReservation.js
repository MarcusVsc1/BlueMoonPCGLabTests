/* Pure reservation of puzzle footprints on existing floor. No scene or map mutations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleReservation=api;})(globalThis,function(){'use strict';
const DIR=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>`${p.x},${p.y}`,cmp=(a,b)=>a.y-b.y||a.x-b.x,dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function plan(m,{seed=0,id='',anchors=[],occupied=[],requests=[],anchorClearance=2}={}){
 if(!Array.isArray(m)||!m.length||!Array.isArray(m[0])||!m[0].length||m.some(r=>!Array.isArray(r)||r.length!==m[0].length))throw Error('Matriz invalida');
 if(!Number.isSafeInteger(anchorClearance)||anchorClearance<1||!Array.isArray(anchors)||!anchors.length||!Array.isArray(occupied)||!Array.isArray(requests))throw Error('Contrato de reserva invalido');
 const h=m.length,w=m[0].length,floor=(x,y)=>m[y]?.[x]===0,valid=p=>p&&Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&floor(p.x,p.y);
 if([...anchors,...occupied].some(p=>!valid(p)))throw Error('Ancora ou ocupacao fora do piso');
 const unique=pts=>[...new Map(pts.map(p=>[key(p),{x:p.x,y:p.y}])).values()].sort(cmp),as=unique(anchors),os=unique(occupied),all=[];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(floor(x,y))all.push({x,y});
 function connected(blocked){if(blocked.has(key(as[0])))return false;const q=[as[0]],seen=new Set([key(as[0])]);for(let i=0;i<q.length;i++)for(const [dx,dy] of DIR){const p={x:q[i].x+dx,y:q[i].y+dy},k=key(p);if(floor(p.x,p.y)&&!blocked.has(k)&&!seen.has(k)){seen.add(k);q.push(p);}}return seen.size===all.length-blocked.size;}
 if(!connected(new Set()))throw Error('Piso desconectado');
 const ids=new Set();for(const r of requests){if(!r||typeof r.id!=='string'||!r.id.trim()||ids.has(r.id)||![undefined,0,1].includes(r.border)||!Array.isArray(r.sizes)||!r.sizes.length||r.sizes.some(s=>!s||!Number.isSafeInteger(s.w)||!Number.isSafeInteger(s.h)||s.w<2+2*(r.border||0)||s.h<2+2*(r.border||0)))throw Error('Pedido de reserva invalido');ids.add(r.id);}
 const accepted=[],refusals=[],diagnostics=[],blocked=new Set(),used=new Set(),existing=new Set(os.map(key));
 // Explicit request order is priority. Size alternatives are tried in stated order.
 for(const r of requests){let winner=null;const counts={terrain:0,anchor:0,occupied:0,overlap:0,access:0,disconnect:0,valid:0};
  for(const size of r.sizes){const candidates=[];for(let y=1;y+size.h<h;y++)for(let x=1;x+size.w<w;x++){
   const cells=[];for(let b=y;b<y+size.h;b++)for(let a=x;a<x+size.w;a++)cells.push({x:a,y:b});
   const border=r.border||0,interior=p=>p.x>=x+border&&p.x<x+size.w-border&&p.y>=y+border&&p.y<y+size.h-border;
   if(cells.some(p=>!floor(p.x,p.y)&&(!border||interior(p)||m[p.y]?.[p.x]!==6))){counts.terrain++;continue;}
   if(cells.some(p=>as.some(a=>dist(a,p)<anchorClearance))){counts.anchor++;continue;}
   if(cells.some(p=>existing.has(key(p)))){counts.occupied++;continue;}
   if(cells.some(p=>used.has(key(p)))){counts.overlap++;continue;}
   const footprint=new Set(cells.map(key)),floorCells=cells.filter(p=>floor(p.x,p.y)),access=[];
   for(const inside of cells)for(const [dx,dy] of DIR){const outside={x:inside.x+dx,y:inside.y+dy},k=key(outside);if(floor(inside.x,inside.y)&&(!border||interior({x:inside.x-dx,y:inside.y-dy}))&&!footprint.has(k)&&floor(outside.x,outside.y)&&!used.has(k)&&!existing.has(k)&&as.every(a=>dist(a,outside)>=anchorClearance))access.push({inside,outside});}
   if(!access.length){counts.access++;continue;}
   if(!connected(new Set([...blocked,...floorCells.map(key)]))){counts.disconnect++;continue;}
   // Prefer an area away from arrivals, breaking ties with a private deterministic stream.
   const isolation=Math.min(...cells.flatMap(p=>as.map(a=>dist(a,p))));
   const rank=hash(JSON.stringify([String(seed),id,r.id,x,y,size.w,size.h]));
   access.sort((a,b)=>hash(JSON.stringify([String(seed),id,r.id,key(a.inside),key(a.outside)]))-hash(JSON.stringify([String(seed),id,r.id,key(b.inside),key(b.outside)]))||cmp(a.inside,b.inside)||cmp(a.outside,b.outside));
   candidates.push({id:r.id,rect:{x,y,w:size.w,h:size.h},cells:floorCells,access:access[0],isolation,rank,...(border?{border}: {})});counts.valid++;
  }if(candidates.length){candidates.sort((a,b)=>b.isolation-a.isolation||a.rank-b.rank||a.rect.y-b.rect.y||a.rect.x-b.rect.x);winner=candidates[0];break;}}
  diagnostics.push({id:r.id,...counts});if(!winner){refusals.push({id:r.id,reason:'no-safe-region'});continue;}
  const {rank,isolation,...reservation}=winner;accepted.push(reservation);for(const p of winner.cells){blocked.add(key(p));used.add(key(p));}if(winner.border)for(let y=winner.rect.y;y<winner.rect.y+winner.rect.h;y++)for(let x=winner.rect.x;x<winner.rect.x+winner.rect.w;x++)used.add(key({x,y}));used.add(key(winner.access.outside));
 }
 const excludedCells=unique(accepted.flatMap(r=>[...r.cells,r.access.outside]));return freeze({reservations:accepted,excludedCells,refusals,diagnostics});
}
return Object.freeze({plan});});
