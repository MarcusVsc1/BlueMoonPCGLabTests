/* The plan of a natural map before it has a body: logical rooms, the links between them and, when asked, one hollow that cannot be crossed.
 * Rooms and links come from the multiregional partition of the Adventure; only their sizes and roles are natural. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureGeometryMultiregion'),q('AdventureGeometryIdentities'));if(common)module.exports=api;else root.BMAdventureNaturalStructure=api;})(globalThis,function(S,Multi,Partition){'use strict';
class Refusal extends Error{constructor(reason,map=null){super(reason);this.reason=reason;this.map=map;}}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),square=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
/* bounds: the seams around the room; what is its own lies strictly inside them. gate: the block of two cells where a link crosses a seam. */
function plan(w,h,anchors,p,stream){let g;try{g=Multi.compose('multiregion',w,h,label=>{const r=stream('particao:'+label);return max=>Math.floor(r()*max);},anchors.map(q=>[q.x,q.y]),{identity:{...Partition.get('organica'),loopChance:p.loops}});}catch(e){throw new Refusal('particao');}
 const r=stream('salas'),f=stream('fusao'),k=stream('nos'),rooms=g.regions.map(({bounds:[a,b,c,d]},id)=>{const rw=c-a-1,rh=d-b-1,s=()=>p.room*(1+(r()*2-1)*p.variety);return {id,kind:'camara',bounds:[a,b,c,d],x:clamp((a+c)/2+(r()*2-1)*rw*.14,a+2,c-2),y:clamp((b+d)/2+(r()*2-1)*rh*.14,b+2,d-2),rx:clamp(rw/2*s(),1.6,rw*.62+.5),ry:clamp(rh/2*s(),1.6,rh*.62+.5)};});
 const links=g.gateways.map(q=>({a:q.regions[0],b:q.regions[1],axis:q.axis,seam:q.seam,start:q.start,origin:'particao',fused:f()*100<p.fusion})),degree=rooms.map(q=>links.filter(l=>l.a===q.id||l.b===q.id).length);
 // With branches, the best connected rooms are the trunk and the last ones are small.
 if(p.pockets){const top=Math.max(...degree);for(const q of rooms){const s=degree[q.id]===top?1.45:degree[q.id]===1?.8:1;q.rx=Math.max(1.6,q.rx*s);q.ry=Math.max(1.6,q.ry*s);}}
 if(p.knots)for(const q of rooms)if(k()*100<p.knots&&degree[q.id]>1&&!links.some(l=>l.fused&&(l.a===q.id||l.b===q.id))){q.kind='passagem';q.rx=q.ry=1.45;}
 return {rooms,links};}
const home=(rooms,q)=>rooms.filter(o=>o.bounds).find(({bounds:[a,b,c,d]})=>q.x>=a&&q.x<=c&&q.y>=b&&q.y<=d)??rooms[0];
/* One body somewhere in the map, away from the anchors; it may lean on one side of the map. */
function hollow(w,h,anchors,p,stream){const r=stream('abismo'),n=S.noise(stream('abismo-borda')(),p.grain),lean=r()<.4?Math.floor(r()*4):-1,gap=[4,4,4,4];if(lean>=0)gap[lean]=1;const fit=(x,y)=>x>=gap[0]&&y>=gap[1]&&x<=w-1-gap[2]&&y<=h-1-gap[3]&&anchors.every(a=>square(a,{x,y})>=4),target=Math.round((w-2)*(h-2)*p.hollow/100),R0=Math.sqrt(target/Math.PI);
 const spots=[];for(let i=0;i<32;i++){const q={x:gap[0]+r()*(w-1-gap[0]-gap[2]),y:gap[1]+r()*(h-1-gap[1]-gap[3])};spots.push({...q,s:Math.min(R0*1.4,...anchors.map(a=>dist(a,q)))+(lean>=0?0:Math.min(R0,q.x-gap[0],q.y-gap[1],w-1-gap[2]-q.x,h-1-gap[3]-q.y))+r()*2});}spots.sort((a,b)=>b.s-a.s);const c=spots[Math.floor(r()*4)],turn=r()*6.3;
 const lobes=[{...c,r:R0},...[0,1,2].map(i=>({x:c.x+Math.cos(turn+i*2.1+r())*R0*(.5+r()*.6),y:c.y+Math.sin(turn+i*2.1+r())*R0*(.4+r()*.5),r:R0*(.45+r()*.35)}))],list=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(fit(x,y))list.push({x,y,v:Math.min(...lobes.map(l=>dist(l,{x,y})/l.r))+n(x,y)*.22*p.rough+.14*Math.max(0,3-Math.min(...[x-gap[0],y-gap[1],w-1-gap[2]-x,h-1-gap[3]-y].filter((_,i)=>i!==lean)))});list.sort((a,b)=>a.v-b.v||a.y-b.y||a.x-b.x);
 let set=S.grid(w,h,false);for(const q of list.slice(0,target))set[q.y][q.x]=true;const is=(x,y)=>!!set[y]?.[x];
 for(let k=0;k<3;k++)for(const q of S.thin(w,h,is))set[q.y][q.x]=false;const big=S.components(w,h,is).sort((a,b)=>b.length-a.length)[0];if(!big||big.length<Math.max(9,target*.4))throw new Refusal('abismo-pequeno');
 set=S.grid(w,h,false);for(const q of big)set[q.y][q.x]=true;for(const c of S.components(w,h,(x,y)=>!is(x,y)))if(!c.some(q=>!q.x||!q.y))for(const q of c)set[q.y][q.x]=true;
 const cells=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(set[y][x])cells.push({x,y});return {is,cells};}
/* A room whose middle fell in the hollow moves to its nearest bank; islands take the places farthest from the banks. */
function around(w,h,rooms,pit,p,stream){const near=S.clearance(w,h,(x,y)=>!pit.is(x,y)&&x>1&&y>1&&x<w-2&&y<h-2),deep=S.clearance(w,h,pit.is),r=stream('ilhas');
 for(const q of rooms){if(near(Math.round(q.x),Math.round(q.y))>=2)continue;let best=null;for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++)if(near(x,y)>=2){const [a,b,c,d]=q.bounds,s=dist(q,{x,y})+(x>=a&&x<=c&&y>=b&&y<=d?0:4)+rooms.filter(o=>o!==q&&dist(o,{x,y})<4).length*3;if(!best||s<best.s)best={x,y,s};}if(!best)throw new Refusal('abismo-sem-margem');Object.assign(q,{x:best.x,y:best.y,rx:Math.min(q.rx,2.8),ry:Math.min(q.ry,2.8)});}
 for(let i=0;i<p.islands;i++){const spot=pit.cells.map(q=>({...q,s:deep(q.x,q.y)+r()*.9})).filter(q=>deep(q.x,q.y)>=4&&rooms.every(o=>o.kind!=='ilha'||dist(o,q)>=o.rx+5)).sort((a,b)=>b.s-a.s)[0];if(!spot)break;const k=Math.max(1.45,Math.min(3.2,deep(spot.x,spot.y)-2.2)*(.75+r()*.25));rooms.push({id:rooms.length,kind:'ilha',x:spot.x,y:spot.y,rx:k,ry:k});}}
return Object.freeze({Refusal,plan,home,hollow,around,clamp,dist,square});});
