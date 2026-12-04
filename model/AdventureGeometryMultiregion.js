/* Bounded regional geometry, independent of content placement and the scene. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureGeometry'):root.BMAdventureGeometry,typeof module==='object'&&module.exports?require('./AdventureThemeProfiles'):root.BMAdventureThemeProfiles);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureGeometryMultiregion=api;})(globalThis,function(G,Themes){
'use strict';
const MIN=6, MAX=12, ids=Object.freeze(['multiregion']);
const area=([x,y,a,b])=>(a-x-1)*(b-y-1);
const contains=([x,y,a,b],[px,py])=>px>x&&px<a&&py>y&&py<b;
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=r(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
function quality(m){const w=m[0].length,h=m.length,dp=Array(w).fill(0);let largestOpenSquare=0,floorTiles=0,open5=0;for(let y=0;y<h;y++){let prev=0;for(let x=0;x<w;x++){const old=dp[x];dp[x]=m[y][x]===0?1+Math.min(old,x?dp[x-1]:0,prev):0;prev=old;if(dp[x])floorTiles++;if(dp[x]>=5)open5++;largestOpenSquare=Math.max(largestOpenSquare,dp[x]);}}return Object.freeze({largestOpenSquare,floorTiles,open5Windows:open5});}
function compose(id,w,h,random,reserved,profile=null){
 if(id!=='multiregion'||!Number.isInteger(w)||!Number.isInteger(h)||w<14||h<12||typeof random!=='function'||!Array.isArray(reserved)||!reserved.every(([x,y])=>Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<w-1&&y<h-1))throw Error('Multirregião inválida');
 const leaves=[],r=random('partition');
 function split(rect){const [x,y,a,b]=rect,span=[a-x+1,b-y+1];if(Math.max(...span)<=MAX){leaves.push(rect);return;}const candidates=[];
 for(let axis=0;axis<2;axis++){const lo=rect[axis],hi=rect[axis+2];for(let seam=lo+MIN-1;seam<=hi-MIN+1;seam++){if(reserved.some(p=>contains(rect,p)&&Math.abs(p[axis]-seam)<=1))continue;const p=rect.slice(),q=rect.slice();p[axis+2]=seam;q[axis]=seam;const sizes=[p,q].map(t=>Math.max(t[2]-t[0]+1,t[3]-t[1]+1));candidates.push({p,q,score:Math.max(...sizes)+Math.abs(area(p)-area(q))*.018+(span[axis]===Math.max(...span)?0:2)+r(100)/100});}}
 if(!candidates.length){leaves.push(rect);return;}candidates.sort((a,b)=>a.score-b.score);const {p,q}=candidates[0];split(p);split(q);}
 split([0,0,w-1,h-1]);
 // Shared boundaries form the region adjacency graph. Kruskal connects all leaves;
 // a bounded subset of non-tree edges introduces optional loops.
 const edges=[];for(let i=0;i<leaves.length;i++)for(let j=i+1;j<leaves.length;j++){const a=leaves[i],b=leaves[j];for(let axis=0;axis<2;axis++){const cross=1-axis;let low=i,high=j;if(a[axis]===b[axis+2]){low=j;high=i;}else if(a[axis+2]!==b[axis])continue;const seam=leaves[low][axis+2],lo=Math.max(a[cross],b[cross])+1,hi=Math.min(a[cross+2],b[cross+2])-1;if(hi-lo+1<2)continue;edges.push({low,high,axis,seam,lo,hi});}}
 shuffle(edges,random('edges'));const parent=leaves.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));const chosen=[],extra=[];for(const e of edges){const a=find(e.low),b=find(e.high);if(a===b)extra.push(e);else{parent[a]=b;chosen.push(e);}}
 if(chosen.length!==leaves.length-1)throw Error('Grafo regional desconectado');
 const loops=random('loops');for(const e of extra)if(loops(100)<(profile?.loopChance??30)&&chosen.length<leaves.length-1+Math.max(1,Math.floor(leaves.length/4)))chosen.push(e);
 const local=leaves.map(rect=>reserved.filter(p=>contains(rect,p)).map(p=>[p[0]-rect[0],p[1]-rect[1]]));const m=Array.from({length:h},()=>Array(w).fill(6)),gateways=[];
 for(let i=0;i<chosen.length;i++){const e=chosen[i],width=e.hi-e.lo+1>=3?3:2,at=e.lo+random(`gate:${i}`)(e.hi-e.lo-width+2);for(const [region,side] of [[e.low,-1],[e.high,1]]){const rect=leaves[region];for(let k=0;k<width;k++){const pos=e.axis===0?[e.seam+side,at+k]:[at+k,e.seam+side];local[region].push([pos[0]-rect[0],pos[1]-rect[1]]);}}gateways.push(Object.freeze({regions:Object.freeze([e.low,e.high]),axis:e.axis===0?'x':'y',seam:e.seam,start:at,width}));}
 const order=profile?Themes.regionalOrder(profile,leaves.length,random('theme-order')):shuffle([...G.ids],random('order')),regions=[];let repairs=0;
 for(let i=0;i<leaves.length;i++){const rect=leaves[i],[x,y,a,b]=rect,rw=a-x+1,rh=b-y+1,algorithm=order[i%order.length];const sub=G.providers[algorithm](rw,rh,random(`region:${i}:${algorithm}`));local[i].push([Math.floor(rw/2),Math.floor(rh/2)]);const count=G.repair(sub,local[i]);repairs+=count;if(G.components(sub).length!==1)throw Error('Região desconectada');for(let yy=1;yy<rh-1;yy++)for(let xx=1;xx<rw-1;xx++)m[y+yy][x+xx]=sub[yy][xx];regions.push(Object.freeze({algorithm,bounds:Object.freeze(rect),repairs:count,floorTiles:sub.flat().filter(v=>v===0).length}));}
 for(const g of gateways)for(let k=0;k<g.width;k++){if(g.axis==='x')m[g.start+k][g.seam]=0;else m[g.seam][g.start+k]=0;}
 if(G.components(m).length!==1)throw Error('Mapa multirregional desconectado');
 return {matrix:m,walls:G.rectangles(m),repairs,regions:Object.freeze(regions),gateways:Object.freeze(gateways),quality:quality(m)};
}
return Object.freeze({ids,compose,quality});});
