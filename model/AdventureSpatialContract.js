/* Actual map arrivals and geometry reservations; tile coordinates, immutable. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSpatialContract=api;})(globalThis,function(){
'use strict';
const SIZE=32,key=p=>`${p.x},${p.y}`,same=(a,b)=>!!a&&!!b&&a.x===b.x&&a.y===b.y;
const tile=p=>({x:Math.floor(p.x/SIZE),y:Math.floor(p.y/SIZE)});
const pixel=p=>Object.freeze({x:p.x*SIZE+SIZE/2,y:p.y*SIZE+SIZE/2});
const freezePoint=p=>Object.freeze({x:p.x,y:p.y});
const unique=ps=>Object.freeze([...new Map(ps.map(p=>[key(p),freezePoint(p)])).values()]);
function create(d,{spawn=false}={}){
 const check=p=>{if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<1||p.y<1||p.x>=d.columns-1||p.y>=d.lines-1)throw Error('Ancora espacial fora do interior: '+JSON.stringify(p));return p;};
 const raw=d.portals||[],portals=unique(raw.map(check)),exits=unique(raw.filter(p=>p.phase).map(check)),arrivalPortals=unique(raw.filter(p=>!p.phase).map(check));
 if(portals.length!==raw.length)throw Error('Portais espaciais duplicados');
 const origin=spawn?freezePoint(check(tile(d.start))):null;
 const entries=unique([...(origin?[origin]:[]),...arrivalPortals]);
 if(!entries.length)throw Error('Mapa sem chegada real');
 if(d.exit&&!portals.some(p=>same(p,d.exit)))throw Error('Saida do descritor sem portal');
 const reference=origin||entries.find(p=>!same(p,d.exit))||entries[0];
 const anchors=unique([reference,...entries,...portals].filter(p=>!same(p,d.exit)||same(p,reference)).concat(d.exit?[check(d.exit)]:[]));
 const geometryAnchors=Object.freeze(anchors.map(p=>Object.freeze([p.x,p.y])));
 return Object.freeze({spawn:origin,reference,entries,portals,exits,anchors,geometryAnchors});
}
function attach(d,options){const spatial=create(d,options);return Object.freeze({...d,start:spatial.spawn?d.start:pixel(spatial.reference),spatial});}
function sources(d){if(!d.spatial)throw Error('Contrato espacial ausente');const {entries,portals,exits}=d.spatial;return Object.freeze({entries,portals,exits});}
// Reservations are clipped to the interior, never to an edited puzzle rectangle.
// Pure tile contract: no carving and no assumptions about transient occupancy.
function clearanceViolations(matrix,anchors){
 if(!Array.isArray(matrix)||matrix.length<3||!Array.isArray(matrix[0])||matrix[0].length<3||matrix.some(row=>!Array.isArray(row)||row.length!==matrix[0].length)||!Array.isArray(anchors))throw Error('Matriz/reserva espacial invalida');
 const h=matrix.length,w=matrix[0].length,blocked=new Map();
 for(const p of anchors){if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<1||p.y<1||p.x>=w-1||p.y>=h-1)throw Error('Ancora de reserva fora do interior');
  for(let y=Math.max(1,p.y-1);y<=Math.min(h-2,p.y+1);y++)for(let x=Math.max(1,p.x-1);x<=Math.min(w-2,p.x+1);x++)if(matrix[y][x]!==0){const k=key({x,y});if(!blocked.has(k))blocked.set(k,{x,y,value:matrix[y][x]});}
 }
 return [...blocked.values()].sort((a,b)=>a.y-b.y||a.x-b.x);
}
return Object.freeze({create,attach,sources,pixel,tile,clearanceViolations});});
