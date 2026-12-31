/* What a natural map must keep. It recomputes everything from the terrain and compares with what the map says of itself; it repairs nothing.
 * The body is a square of two cells, more than the 12 px of Lyra: where it goes she goes without being caught in a corner. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=(n,g)=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureNaturalRegions'),q('AdventureSpatialContract'),q('AdventureGeometryMultiregion'));if(common)module.exports=api;else root.BMAdventureNaturalCertificate=api;})(globalThis,function(S,T,R,Spatial,Multi){'use strict';
// SQUARE: largest open square the refined maps of the Adventure have today.
const BODY=2,SQUARE=8;
/* Two open cells that touch only by a corner. */
function pinches(w,h,test){const out=[];for(let y=0;y+1<h;y++)for(let x=0;x+1<w;x++){const a=test(x,y),b=test(x+1,y),c=test(x,y+1),d=test(x+1,y+1);if(a&&d&&!b&&!c)out.push([{x,y},{x:x+1,y:y+1},{x:x+1,y},{x,y:y+1}]);else if(b&&c&&!a&&!d)out.push([{x:x+1,y},{x,y:y+1},{x,y},{x:x+1,y:y+1}]);}return out;}
function certify(map){const {terrain,owner,areas,rooms,edges,anchors,entry}=map,h=terrain.length,w=terrain[0].length,walk=(x,y)=>T.walkable(terrain[y]?.[x]),fail=[],check=(id,ok,detail=null)=>{if(!ok)fail.push({id,detail});};
 const cells=[];let codes=true,rim=true,owned=true;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=terrain[y][x];codes&&=!!T.of(v);if((!x||!y||x===w-1||y===h-1)&&v!==T.ROCK)rim=false;if(walk(x,y)){cells.push({x,y});owned&&=!!areas[owner[y][x]]&&(v===T.CROSSING)===(areas[owner[y][x]].kind==='crossing');}else owned&&=owner[y][x]===-1;}
 check('terreno',codes);check('limites',rim);check('areas',owned);
 const all=S.distances(w,h,walk,[entry]),body=S.sweep(w,h,walk,BODY,(x,y)=>x===entry.x&&y===entry.y),lost=cells.filter(q=>all(q.x,q.y)<0),tight=cells.filter(q=>!body(q.x,q.y));
 check('conectividade',!lost.length,lost.length);check('passagem-fisica',!tight.length,tight.length);const pin=pinches(w,h,walk);check('diagonal',!pin.length,pin.length);
 check('pontos',!Spatial.clearanceViolations(T.matrix(terrain),anchors).length);check('vao',Multi.quality(T.matrix(terrain)).largestOpenSquare<=SQUARE);
 // The graph, from the contacts of the areas.
 const touch=R.contacts(owner),key=(a,b)=>Math.min(a,b)+','+Math.max(a,b),pair=new Set(edges.map(e=>key(e.a,e.b))),group=new Map(rooms.map(r=>[r.id,r.id])),find=i=>group.get(i)===i?i:find(group.get(i));for(const e of edges)group.set(find(e.a),find(e.b));
 const cut=areas.filter(a=>a.kind==='link'&&!a.cut&&!pair.has(key(a.a,a.b)));check('ligacao-perdida',!cut.length,cut.map(a=>key(a.a,a.b)));check('ligacao-cortada',areas.every((a,i)=>!a.cut||!!map.environment&&!pair.has(key(a.a,a.b))&&!(touch.has(key(a.a,i))&&touch.has(key(a.b,i)))));
 // A gallery, a fusion or a crossing takes the body; other contacts are only told, with their width.
 const slim=edges.filter(e=>['galeria','fusao','travessia','entroncamento'].includes(e.kind)&&e.width<BODY);check('ligacao-estreita',!slim.length,slim.map(e=>e.id));
 check('grafo-conexo',new Set(rooms.map(r=>find(r.id))).size===1);
 const missing=[...touch.keys()].filter(k=>{const [a,b]=k.split(',').map(Number);return areas[a].kind==='room'&&areas[b].kind==='room'&&!pair.has(k);});check('grafo-omisso',!missing.length,missing);
 const loose=edges.filter(e=>e.via===null&&e.kind!=='entroncamento'?!touch.has(key(e.a,e.b)):!['encontro','travessia','entroncamento'].includes(e.kind)&&!(touch.has(key(e.a,e.via))&&touch.has(key(e.b,e.via))));check('grafo-sem-piso',!loose.length,loose.map(e=>e.id));
 for(const e of edges.filter(e=>e.kind==='travessia')){const ends=new Set();for(const q of cells)if(owner[q.y][q.x]===e.via)for(const [a,b] of S.DIR){const X=q.x+a,Y=q.y+b;if(walk(X,Y)&&owner[Y][X]!==e.via)ends.add(map.roomAt[Y][X]);}check('travessia',ends.has(e.a)&&ends.has(e.b),e.id);}
 const wide=new Set([...touch].filter(([k,n])=>{const [a,b]=k.split(',').map(Number);return n>=R.FUSED&&areas[a].kind==='room'&&areas[b].kind==='room';}).map(([k])=>k)),said=new Set(edges.filter(e=>e.kind==='fusao').map(e=>key(e.a,e.b)));check('fusoes',wide.size===said.size&&[...wide].every(k=>said.has(k)));
 check('salas',rooms.every(r=>r.cells>0&&walk(r.reference.x,r.reference.y)&&map.roomAt[r.reference.y][r.reference.x]===r.id)&&cells.every(q=>rooms.some(r=>r.id===map.roomAt[q.y][q.x])));
 return Object.freeze({ok:!fail.length,body:BODY,failures:Object.freeze(fail)});}
return Object.freeze({BODY,SQUARE,pinches,certify});});
