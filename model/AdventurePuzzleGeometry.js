/* Seeded space allocation before geometry composition. No puzzle solver or runtime dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePuzzleGeometry=api;})(globalThis,function(){'use strict';
const DIR=[[1,0],[-1,0],[0,1],[0,-1]], key=p=>`${p.x},${p.y}`;
const inRect=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const same=(a,b)=>a.x===b.x&&a.y===b.y;
function hash(value){let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function cells(r){const out=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)out.push({x,y});return out;}
function pad(r,n,w,h){const x=Math.max(1,r.x-n),y=Math.max(1,r.y-n),right=Math.min(w-1,r.x+r.w+n),bottom=Math.min(h-1,r.y+r.h+n);return {x,y,w:right-x,h:bottom-y};}
const refuse=(reason,diagnostics={})=>freeze({status:'refused',reason,diagnostics});
// Anchors are the real arrival and portals. Legacy fixed spawn anchors may be
// within the inner board but not the structural rim; the puzzle demo has no fixed spawns.
function plan(template,{seed=0,id='puzzle',sizes,margin=2,border=1,legacyAnchors=[{x:1,y:1},{x:6,y:3},{x:11,y:8}]}={}){
 const w=template.columns,h=template.lines;
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<3||h<3||!Number.isSafeInteger(margin)||margin<1||border!==1||!Array.isArray(sizes)||!sizes.length||sizes.some(s=>!Number.isSafeInteger(s.w)||!Number.isSafeInteger(s.h)||s.w<3||s.h<3))throw Error('Contrato de geometria de puzzle invalido');
 const raw=[{x:Math.floor(template.start.x/32),y:Math.floor(template.start.y/32)},...(template.portals||[]).map(({x,y})=>({x,y})),...(template.exit?[{x:template.exit.x,y:template.exit.y}]:[])];
 const anchors=[...new Map(raw.map(p=>[key(p),p])).values()], interior=p=>Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&p.x>0&&p.y>0&&p.x<w-1&&p.y<h-1;
 if(!anchors.every(interior)||!legacyAnchors.every(interior))throw Error('Ancora fora da geometria');
 const diagnostics={sizes:0,candidates:0,anchor:0,legacyRim:0,space:0,access:0,valid:0};
 // Size choice has its own seed stream. Prefer intermediate/large boards,
 // but retain all legal alternatives without forcing a single repeated format.
 const sizeRank=s=>hash(JSON.stringify([String(seed),template.id,id,'size',s.w,s.h]));
 const tier=s=>{const area=(s.w-2)*(s.h-2);return area>=36&&area<=56?0:area>56?1:2;};
 const ordered=[...sizes].sort((a,b)=>tier(a)-tier(b)||sizeRank(a)-sizeRank(b)||a.w-b.w||a.h-b.h);
 for(const size of ordered){diagnostics.sizes++;const valid=[];
  // Leave at least one floor ring on every side, including on compact maps.
  for(let y=2;y+size.h<=h-2;y++)for(let x=2;x+size.w<=w-2;x++){
   diagnostics.candidates++;const rect={x,y,w:size.w,h:size.h},zone=pad(rect,margin,w,h),inner={x:x+1,y:y+1,w:size.w-2,h:size.h-2};
   if(anchors.some(p=>inRect(zone,p))){diagnostics.anchor++;continue;}
   if(legacyAnchors.some(p=>inRect(rect,p)&&!inRect(inner,p))){diagnostics.legacyRim++;continue;}
   // Leave usable exterior area. Do not create an otherwise empty combat map.
   if((w-2)*(h-2)-zone.w*zone.h<Math.max(24,Math.ceil((w-2)*(h-2)*.22))){diagnostics.space++;continue;}
   const entries=[];
   for(const door of cells(rect))for(const [dx,dy] of DIR){const outside={x:door.x+dx,y:door.y+dy},inside={x:door.x-dx,y:door.y-dy},approach={x:outside.x+dx,y:outside.y+dy};
    if(inRect(rect,outside)||!inRect(inner,inside)||!interior(outside)||!interior(approach)||!inRect(zone,approach))continue;
    entries.push({inside:door,outside,approach});}
   if(!entries.length){diagnostics.access++;continue;}
   const salt=JSON.stringify([String(seed),template.id,id,rect]);
   entries.sort((a,b)=>hash(salt+key(a.inside))-hash(salt+key(b.inside))||a.inside.y-b.inside.y||a.inside.x-b.inside.x);
   const access=entries[0],structuralWalls=cells(rect).filter(p=>!inRect(inner,p)&&!same(p,access.inside));
   const clearance=Math.min(...anchors.map(a=>Math.max(rect.x-a.x,0,a.x-(rect.x+rect.w-1))+Math.max(rect.y-a.y,0,a.y-(rect.y+rect.h-1))));
   valid.push({rect,zone,access,structuralWalls,rank:hash(salt),clearance,legacyInterior:legacyAnchors.filter(p=>inRect(inner,p)).length});diagnostics.valid++;
  }
  if(valid.length){valid.sort((a,b)=>a.legacyInterior-b.legacyInterior||b.clearance-a.clearance||a.rank-b.rank||a.rect.y-b.rect.y||a.rect.x-b.rect.x);const {rect,zone,access,structuralWalls}=valid[0];const reservation={id,rect,border,cells:cells(rect),access};return freeze({status:'planned',id,margin,rect,zone,anchors,legacyAnchors:legacyAnchors.map(p=>({...p})),reservation,requiredFloor:cells(zone),structuralWalls,excludedCells:cells(zone),diagnostics});}
 }
 return refuse('no-precomposition-region',diagnostics);
}
// Keep the existing first/last anchor semantics of Quality.refine; extend the
// native provider's protected list, rather than painting a rectangular hole afterwards.
function protect(reserved,p){if(p?.status!=='planned')return reserved;const seen=new Set(reserved.map(a=>a.join(','))),extra=[];for(const q of p.requiredFloor)if(!seen.has(key(q))){extra.push([q.x,q.y]);seen.add(key(q));}return [...reserved.slice(0,-1),...extra,reserved.at(-1)];}
function flood(m,from,blocked=new Set()){if(m[from.y]?.[from.x]!==0||blocked.has(key(from)))return new Set();const seen=new Set([key(from)]),q=[from];for(let i=0;i<q.length;i++)for(const [dx,dy] of DIR){const p={x:q[i].x+dx,y:q[i].y+dy};if(m[p.y]?.[p.x]===0&&!blocked.has(key(p))&&!seen.has(key(p))){seen.add(key(p));q.push(p);}}return seen;}
// Commit the structural rim only after the native provider has produced the
// required floor. No repair/carving of missing floor is allowed at this stage.
function finish(m,p){if(p?.status!=='planned')return {ok:false,reason:p?.reason??'no-plan'};
 if(p.requiredFloor.some(q=>m[q.y]?.[q.x]!==0))return {ok:false,reason:'provider-did-not-preserve-floor'};
 const copy=m.map(r=>r.slice());for(const q of p.structuralWalls)copy[q.y][q.x]=6;
 if([...p.anchors,...p.legacyAnchors].some(q=>copy[q.y]?.[q.x]!==0))return {ok:false,reason:'anchor-overlap'};
 const footprint=new Set(p.reservation.cells.map(key)),outer=flood(copy,p.anchors[0],footprint),total=copy.flat().filter(v=>v===0).length,excluded=p.reservation.cells.filter(q=>copy[q.y][q.x]===0).length;
 if(outer.size!==total-excluded||flood(copy,p.anchors[0]).size!==total)return {ok:false,reason:'disconnected-exterior'};
 if(!outer.has(key(p.reservation.access.outside))||!outer.has(key(p.reservation.access.approach)))return {ok:false,reason:'entry-disconnected'};
 return {ok:true,matrix:copy,exteriorFloor:outer.size,excludedCells:p.excludedCells.filter(q=>copy[q.y][q.x]===0)};
}
return Object.freeze({plan,protect,finish,refuse,inRect,freeze});});
