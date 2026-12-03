/* Regional composition of independent geometry providers. No scene or content dependencies. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureGeometry'):root.BMAdventureGeometry);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureGeometryComposition=api;})(globalThis,function(G){
'use strict';
const recipes=Object.freeze({'bsp-cellular':Object.freeze(['bsp','cellular']),'bsp-walk':Object.freeze(['bsp','random-walk']),'cellular-walk':Object.freeze(['cellular','random-walk'])});
const ids=Object.freeze(Object.keys(recipes));
function compose(id,w,h,random,reserved){
 if(!recipes[id]||!Number.isInteger(w)||!Number.isInteger(h)||w<14||h<12||!Array.isArray(reserved)||typeof random!=='function')throw Error('Composição geométrica inválida');
 // A seam is a shared boundary. Keep it away from every protected 3x3 anchor.
 const choose=random('partition'),cuts=[];
 for(const axis of ['x','y']){const span=axis==='x'?w:h,coord=axis==='x'?0:1;for(let seam=7;seam<=span-8;seam++)if(reserved.every(p=>Math.abs(p[coord]-seam)>1))cuts.push({axis,seam});}
 if(!cuts.length)throw Error('Sem divisão regional compatível com as posições obrigatórias');
 const {axis,seam}=cuts[choose(cuts.length)],cross=axis==='x'?h:w;
 const gate=2+random('gateway')(cross-4),m=Array.from({length:h},()=>Array(w).fill(6));
 const rects=axis==='x'?[[0,0,seam,h-1],[seam,0,w-1,h-1]]:[[0,0,w-1,seam],[0,seam,w-1,h-1]];
 const order=random('order')(2)?[...recipes[id]].reverse():[...recipes[id]];
 const regions=[];let repairs=0;
 for(let i=0;i<2;i++){
  const [x,y,a,b]=rects[i],rw=a-x+1,rh=b-y+1,algorithm=order[i];
  const anchor=axis==='x'?[i===0?rw-2:1,gate]:[gate,i===0?rh-2:1];
  const local=reserved.filter(([px,py])=>px>x&&px<a&&py>y&&py<b).map(([px,py])=>[px-x,py-y]);local.push(anchor);
  const sub=G.providers[algorithm](rw,rh,random(`region:${i}:${algorithm}`));
  const count=G.repair(sub,local);repairs+=count;
  if(G.components(sub).length!==1)throw Error('Região desconectada');
  for(let yy=1;yy<rh-1;yy++)for(let xx=1;xx<rw-1;xx++)m[y+yy][x+xx]=sub[yy][xx];
  regions.push(Object.freeze({algorithm,bounds:Object.freeze([x,y,a,b]),repairs:count,floorTiles:sub.flat().filter(v=>v===0).length}));
 }
 // Both local anchors were widened by repair. Open a three-tile gateway on the shared seam.
 for(let d=-1;d<=1;d++){if(axis==='x')m[gate+d][seam]=0;else m[seam][gate+d]=0;}
 const components=G.components(m);if(components.length!==1)throw Error('Composição desconectada');
 return {matrix:m,walls:G.rectangles(m),repairs,regions:Object.freeze(regions),partition:Object.freeze({axis,seam,gateway:gate,width:3})};
}
return Object.freeze({ids,recipes,compose});});
