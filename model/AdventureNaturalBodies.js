/* Bodies over a finished natural map: what is drawn is a set of cells, and `settle` makes the floor around it fit for walking again. Rock may
 * become part of a body, so a lake can lie between two galleries. Every shape comes from the random numbers it is given. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureNaturalCertificate'));if(common)module.exports=api;else root.BMAdventureNaturalBodies=api;})(globalThis,function(S,T,C){'use strict';
// PIECE: a smaller stretch of floor left alone is taken by the body. ISLE: the smallest island. UNEVEN: cells from which an island gets an uneven outline. AWAY: cells between a body and an entrance.
const PIECE=14,ISLE=4,UNEVEN=9,AWAY=3.6,dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2),square=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y)),between=S.between;
const walker=t=>(x,y)=>T.walkable(t[y]?.[x]),cells=(t,test)=>{const l=[];for(let y=0;y<t.length;y++)for(let x=0;x<t[0].length;x++)if(test(t[y][x],x,y))l.push({x,y});return l;};
/* Rounded body of about `target` cells around c, as one piece without holes. */
function pool({w,h},c,target,r,ok,round=false){const n=S.noise(r(),3),R=Math.sqrt(target/Math.PI),turn=r()*6.28,squash=round?.9+r()*.2:.7+r()*.6,lobes=[{...c,r:R},...[0,1,2].map(i=>({x:c.x+Math.cos(turn+i*2.1+r())*R*(.5+r()*.7),y:c.y+Math.sin(turn+i*2.1+r())*R*(.5+r()*.7),r:R*(round?.35:.45+r()*.4)}))],list=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(ok(x,y))list.push({x,y,v:Math.min(...lobes.map(l=>Math.sqrt(((l.x-x)/squash)**2+((l.y-y)*squash)**2)/l.r))+n(x,y)*(round?.12:.28)+.12*Math.max(0,3-Math.min(x,y,w-1-x,h-1-y))});list.sort((a,b)=>a.v-b.v||a.y-b.y||a.x-b.x);
 let set=new Set(list.slice(0,Math.round(target)).map(q=>q.y*w+q.x));for(let k=0;k<3;k++)for(const q of S.thin(w,h,(x,y)=>set.has(y*w+x)))set.delete(q.y*w+q.x);const big=S.components(w,h,(x,y)=>set.has(y*w+x)).sort((a,b)=>b.length-a.length)[0]??[];
 set=new Set(big.map(q=>q.y*w+q.x));for(const hole of S.components(w,h,(x,y)=>!set.has(y*w+x)))if(!hole.some(q=>!q.x||!q.y)&&hole.every(q=>ok(q.x,q.y)))big.push(...hole);return big;}
/* Cells along a line whose radius changes; swell: [{x,y,r}] wider places. */
function along({w,h},line,radius,r,ok,{taper=0,swell=[]}={}){const n=S.noise(r(),4),m=S.noise(r(),2),out=[];const at=line.map((q,i)=>({x:q.x,y:q.y,r:radius*(1+.3*n(i*.5))*(taper?Math.min(1,.55+Math.min(i,line.length-1-i)/taper):1)})).concat(swell);
 const seen=new Set();for(const q of at){const k=q.r+.25;for(let y=Math.max(1,Math.ceil(q.y-k));y<=Math.min(h-2,q.y+k);y++)for(let x=Math.max(1,Math.ceil(q.x-k));x<=Math.min(w-2,q.x+k);x++)if(!seen.has(y*w+x)&&dist(q,{x,y})<=q.r+m(x,y)*.25){seen.add(y*w+x);if(ok(x,y))out.push({x,y});}}return out;}
/* A line from side to side of the map. turn 0: left to right, 1: top to bottom, 2: between two sides that meet. through: a point on the way. */
function across({w,h},r,turn,through){const side=k=>{const t=.18+r()*.64;return k===0?{x:0,y:t*(h-1)}:k===1?{x:w-1,y:t*(h-1)}:k===2?{x:t*(w-1),y:0}:{x:t*(w-1),y:h-1};},ends=turn===0?[0,1]:turn===1?[2,3]:[Math.floor(r()*2),2+Math.floor(r()*2)],a=side(ends[0]),b=side(ends[1]);
 return S.path([a,through??{x:(a.x+b.x)/2+(r()*2-1)*w*.12,y:(a.y+b.y)/2+(r()*2-1)*h*.12},b],.22,r);}
/* A short line that starts somewhere on the floor. */
function crack(size,r,from,length){const a=r()*6.28,b=a+(r()*2-1)*.9,k=length/2,mid={x:from.x+Math.cos(a)*k,y:from.y+Math.sin(a)*k};return S.path([from,mid,{x:mid.x+Math.cos(b)*k,y:mid.y+Math.sin(b)*k}],.18,r);}
/* Squares of two cells that a body can move through: the pieces of floor as the body sees them. */
function blocks(w,h,walk){const fits=(x,y)=>walk(x,y)&&walk(x+1,y)&&walk(x,y+1)&&walk(x+1,y+1);return S.components(w,h,fits);}
/* Puts the cells into a copy of the terrain and closes what the body leaves too narrow: strips of one cell, corners that only touch, contacts of
 * one cell and scraps. Null when an entrance would be touched. isles: points of the islands, that may be smaller than other pieces. */
function settle(base,list,kind,anchors,isles=[]){const t=base.map(r=>r.slice()),h=t.length,w=t[0].length,walk=walker(t),hard=q=>anchors.some(a=>square(a,q)<2),drop=q=>{t[q.y][q.x]=kind;};for(const q of list)drop(q);
 for(let k=0;;k++){if(k>60)return null;let n=0;for(const q of S.thin(w,h,walk)){if(hard(q))return null;drop(q);n++;}if(n)continue;
  for(const [a,b] of C.pinches(w,h,walk)){if(!walk(a.x,a.y)||!walk(b.x,b.y))continue;const q=[b,a].find(q=>!hard(q));if(!q)return null;drop(q);n++;}if(n)continue;
  const parts=blocks(w,h,walk),floor=S.components(w,h,walk);if(parts.length>floor.length){const at=new Map();parts.sort((a,b)=>b.length-a.length).forEach((p,i)=>{for(const q of p)for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const v=(q.y+b)*w+q.x+a;if(!at.has(v))at.set(v,i);else if(at.get(v)!==i)at.set(v,-1);}});
   // The smaller side gives way.
   for(const [v,i] of at){const x=v%w,y=(v-x)/w;if(i===-1||S.DIR.some(([a,b])=>{const o=at.get((y+b)*w+x+a);return o!==undefined&&o>=0&&o<i;})){if(hard({x,y}))return null;drop({x,y});n++;}}if(n)continue;}
  for(const p of floor)if(p.length<(isles.some(i=>p.some(q=>q.x===i.x&&q.y===i.y))?ISLE:PIECE)){if(p.some(hard)||p.some(q=>anchors.some(a=>a.x===q.x&&a.y===q.y)))return null;p.forEach(drop);n++;}if(!n)break;}
 // Grains: a hole of a few cells is only rock; a grain of rock inside a body is part of it.
 for(const p of S.components(w,h,(x,y)=>T.impassable(t[y][x])))if(p.length<5)for(const q of p)t[q.y][q.x]=T.ROCK;for(const p of S.components(w,h,(x,y)=>t[y][x]===T.ROCK))if(p.length<3&&p.every(q=>S.DIR.every(([a,b])=>t[q.y+b][q.x+a]===kind||t[q.y+b][q.x+a]===T.ROCK)))p.forEach(drop);return t;}
/* An island with room to spare grows unevenly: a few lobes, a proportion of its own, corners broken. `plain` is the round shape, whose size and centre
 * it keeps, and what stays when the uneven one does not hold together. The numbers come from `seed` only, so nothing drawn later changes. */
function uneven(t,spot,plain,free,kind,seed){const h=t.length,w=t[0].length,r=S.random('ilha:'+seed),at=q=>q.y*w+q.x,room=S.components(w,h,(x,y)=>t[y][x]===kind&&free(x,y)>=3&&dist(spot,{x,y})<=6).find(l=>l.some(q=>q.x===spot.x&&q.y===spot.y))??[],R=Math.sqrt(plain.length/Math.PI),turn=r()*Math.PI,long=1.1+r()*.6,lobes=[{x:0,y:0,r:1},...[0,1,2].map(i=>{const a=i*2.1+r()*1.6,d=R*(.45+r()*.75);return {x:Math.cos(a)*d,y:Math.sin(a)*d,r:.4+r()*.4};})],n=S.noise(r(),1.3);
 const deep=q=>{const a=q.x-spot.x,b=q.y-spot.y,u=(a*Math.cos(turn)+b*Math.sin(turn))/long,v=(b*Math.cos(turn)-a*Math.sin(turn))*long;return Math.min(...lobes.map(l=>Math.sqrt((u-l.x)**2+(v-l.y)**2)/(R*l.r)))+n(q.x,q.y)*.3;};
 const core=plain.filter(q=>dist(q,spot)<1.5),set=new Set([...core,...room.map(q=>({...q,v:deep(q)})).sort((a,b)=>a.v-b.v||a.y-b.y||a.x-b.x).slice(0,Math.round(plain.length*(.95+r()*.35)))].map(at)),has=(x,y)=>set.has(y*w+x),open=()=>{for(;;){const l=S.thin(w,h,has);if(!l.length)return;for(const q of l)set.delete(at(q));}};open();
 // A full rectangle loses a corner or two.
 const xs=[...set].map(v=>v%w),ys=[...set].map(v=>Math.floor(v/w)),[a,b,c,d]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];if(b-a>1&&d-c>1&&set.size===(b-a+1)*(d-c+1)){const corners=[[a,c],[b,d],[b,c],[a,d]],from=Math.floor(r()*4);for(let i=0;i<=(r()<.5?1:0);i++){const [x,y]=corners[(from+i)%4];set.delete(y*w+x);}open();}
 const land=S.components(w,h,has).find(l=>l.some(q=>q.x===spot.x&&q.y===spot.y));return land&&land.length>=plain.length*.75?land.sort((p,q)=>p.y-q.y||p.x-q.x):plain;}
/* Land inside a body, with at least two cells to every bank. */
function islands(t,count,r,kind){const h=t.length,w=t[0].length,out=[];for(let i=0;i<count;i++){const free=S.clearance(w,h,(x,y)=>t[y][x]===kind),spot=cells(t,(v,x,y)=>free(x,y)>=4).map(q=>({...q,s:free(q.x,q.y)+r()*1.4})).sort((a,b)=>b.s-a.s)[0];
  // Where only that fits, an island of two cells by two.
  if(!spot){const c=cells(t,(v,x,y)=>[[0,0],[1,0],[0,1],[1,1]].every(([a,b])=>free(x+a,y+b)>=3))[0];if(!c)break;const land=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>({x:c.x+a,y:c.y+b}));for(const q of land)t[q.y][q.x]=T.FLOOR;out.push({x:c.x,y:c.y,cells:land});continue;}
  const k=Math.max(1.45,Math.min(3,free(spot.x,spot.y)-2.4)*(.7+r()*.3)),seed=r(),n=S.noise(seed,1.6),plain=cells(t,(v,x,y)=>v===kind&&free(x,y)>=3&&dist(spot,{x,y})<=k+(k>1.6?n(x,y)*.5:0));if(plain.length<ISLE)break;const land=plain.length>=UNEVEN?uneven(t,spot,plain,free,kind,seed):plain;for(const q of land)t[q.y][q.x]=T.FLOOR;out.push({x:spot.x,y:spot.y,cells:land});}return out;}
/* Tongues of floor that go into a body without reaching the other bank. */
function tongues(t,count,r,kind){const h=t.length,w=t[0].length,walk=walker(t),out=[];for(let i=0;i<count;i++){const free=S.clearance(w,h,(x,y)=>t[y][x]===kind),banks=cells(t,(v,x,y)=>T.walkable(v)&&S.DIR.some(([a,b])=>t[y+b]?.[x+a]===kind)),tips=cells(t,(v,x,y)=>free(x,y)>=3),list=[];
  for(let k=0;k<30&&tips.length&&banks.length;k++){const a=banks[Math.floor(r()*banks.length)],b=tips[Math.floor(r()*tips.length)],d=dist(a,b);if(d<3.5||d>8||out.some(o=>dist(o,b)<5))continue;const line=S.path([a,b],.25,r);if(line.every(q=>dist(q,a)<2.2||free(Math.round(q.x),Math.round(q.y))>=2))list.push({a,b,line,s:d+r()*3});}
  const c=list.sort((p,q)=>q.s-p.s)[0];if(!c)break;const land=cells(t,(v,x,y)=>v===kind&&(free(x,y)>=2||dist(c.a,{x,y})<2.2)&&c.line.some(q=>dist(q,{x,y})<=1.15));if(land.length<5)break;for(const q of land)t[q.y][q.x]=T.FLOOR;out.push({x:c.b.x,y:c.b.y,from:c.a,cells:land});}return out;}
/* Shallow water where the floor is dry. isles: the islands of the bodies, that stay dry. */
function wet(t,test,anchors,isles=[]){const h=t.length,w=t[0].length,land=new Set(isles.flatMap(i=>i.cells.map(q=>q.y*w+q.x))),dry=(x,y)=>t[y]?.[x]===T.FLOOR&&!land.has(y*w+x)&&anchors.every(a=>dist(a,{x,y})>2.3)&&!S.RING.some(([a,b])=>t[y+b]?.[x+a]===T.ABYSS);for(const q of cells(t,(v,x,y)=>dry(x,y)&&test(x,y)))t[q.y][q.x]=T.SHALLOW;
 for(const p of S.components(w,h,(x,y)=>t[y][x]===T.FLOOR))if(p.length<3)for(const q of p)if(dry(q.x,q.y))t[q.y][q.x]=T.SHALLOW;for(const p of S.components(w,h,(x,y)=>t[y][x]===T.SHALLOW||t[y][x]===T.DEEP))if(p.length<4&&p.every(q=>t[q.y][q.x]===T.SHALLOW))for(const q of p)t[q.y][q.x]=T.FLOOR;}
return Object.freeze({PIECE,ISLE,AWAY,dist,square,walker,cells,pool,along,across,crack,settle,islands,tongues,wet,between});});
