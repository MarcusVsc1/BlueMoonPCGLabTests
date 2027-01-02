/* BM_CAVERN_ART_V1 — the painting of the maps, one request in and one answer out. A Worker runs it, or the page where there is none. Pure.
 * Request: {id, map, regions, options}, the whole picture; with live and view, only what a change of the ground touches, with the pieces where they already were.
 * {id, drop: true}: nobody needs it any more. The water has three moments: the first picture is whole, the other two are the box where there is water. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureCavernPainter'):root.BMAdventureCavernPainter);if(common)module.exports=api;else root.BMAdventureCavernWorkshop=api;})(globalThis,function(Painter){'use strict';
const {Z,NORTH}=Painter,WET=new Set([1,2,4]),SHORE=40,now=()=>globalThis.performance.now();
/* Where the picture can move: shallow and deep water, and the crossings over them. */
function wet(terrain){const W=terrain[0].length*Z,H=(terrain.length+NORTH)*Z,b={x0:W,y0:H,x1:0,y1:0};terrain.forEach((row,y)=>row.forEach((v,x)=>{if(!WET.has(v))return;b.x0=Math.min(b.x0,x*Z-SHORE);b.y0=Math.min(b.y0,(y+NORTH)*Z-SHORE);b.x1=Math.max(b.x1,(x+1)*Z+SHORE);b.y1=Math.max(b.y1,(y+1+NORTH)*Z+SHORE);}));
 return b.x1?{x0:Math.max(0,b.x0),y0:Math.max(0,b.y0),x1:Math.min(W,b.x1),y1:Math.min(H,b.y1)}:null;}
const cut=(f,W,v)=>{const w=v.x1-v.x0,h=v.y1-v.y0;if(w*h*4===f.length)return {w,h,data:f};const data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)data.set(f.subarray(((v.y0+y)*W+v.x0)*4,((v.y0+y)*W+v.x1)*4),y*w*4);return {w,h,data};};
function create(art){const plans=new Map();
 return function answer(q){if(q.drop){plans.delete(q.id);return null;}
  const t=now(),r=Painter.paint(q.map,q.regions,art,{...q.options,live:q.live??q.map.terrain,view:q.view??null,plan:plans.get(q.id)??null});plans.set(q.id,r.plan);
  const box=r.frames.length>1?wet(q.map.terrain):null,part=!!q.view;
  return {id:q.id,key:q.key??null,W:r.W,H:r.H,view:r.view,box,frames:r.frames.map((f,i)=>cut(f,r.W,part||!i?r.view:box)),lights:r.lights,ms:now()-t};};}
return Object.freeze({create,wet});});
