/* Finishes a carved map in place: takes the noise off the outlines, leaves no floor narrower than two cells nor corners that only touch, and
 * raises pillars. The skeleton (core 2) is never closed. owner: area of each open cell, -1 rock, -2 hollow. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalStructure'),q('AdventureNaturalCarving'),q('AdventureNaturalCertificate'));if(common)module.exports=api;else root.BMAdventureNaturalFinish=api;})(globalThis,function(S,Plan,Carving,C){'use strict';
const {VOID}=Carving,{Refusal,dist,square}=Plan;
function tools({owner,core,friend}){const h=owner.length,w=owner[0].length,open=(x,y)=>(owner[y]?.[x]??-1)>=0,ring=(x,y)=>S.RING.map(([a,b])=>owner[y+b]?.[x+a]??-1);
 const most=l=>{const c=new Map();for(const o of l)if(o>=0)c.set(o,(c.get(o)??0)+1);return [...c].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??-1;},mates=l=>{const u=[...new Set(l.filter(o=>o>=0))];return u.every((a,i)=>u.slice(i+1).every(b=>friend(a,b)));};
 const fill=(x,y)=>{const l=ring(x,y);if(!S.inside(owner,x,y)||owner[y][x]===VOID||!mates(l))return false;owner[y][x]=most(l);return true;},close=(x,y)=>{owner[y][x]=ring(x,y).filter(o=>o===VOID).length>=3?VOID:-1;};
 /* To a fixed point, in a bounded number of passes. */
 const settle=()=>{for(let k=0;k<32;k++){let moved=0;for(const q of S.thin(w,h,open))if(core[q.y][q.x]!==2){close(q.x,q.y);moved++;}
   for(const [a,b,c,d] of C.pinches(w,h,open)){if(!open(a.x,a.y)||!open(b.x,b.y)||open(c.x,c.y)||open(d.x,d.y))continue;moved++;if(k<6&&(fill(c.x,c.y)||fill(d.x,d.y)))continue;const q=[a,b].find(q=>core[q.y][q.x]!==2);if(q)close(q.x,q.y);else for(const q of [c,d]){owner[q.y][q.x]=most(ring(q.x,q.y));core[q.y][q.x]=2;}}
   if(!moved)return;}throw new Refusal('bordas-instaveis');};
 return {w,h,open,fill,close,settle};}
/* Cellular pass, then the grains and slivers of rock that are noise and not walls. */
function smooth(body,passes){const {owner,core}=body,{w,h,open,fill,close,settle}=tools(body);for(let k=0;k<passes;k++){const was=owner.map(o=>o.slice());for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const solid=S.RING.filter(([a,b])=>(was[y+b]?.[x+a]??-1)<0).length;if(was[y][x]>=0&&solid>=5&&core[y][x]!==2)close(x,y);else if(was[y][x]===-1&&solid<=2)fill(x,y);}}
 for(let k=0;k<2;k++)for(const q of S.thin(w,h,(x,y)=>x<0||y<0||x>=w||y>=h||!open(x,y)))if(owner[q.y][q.x]===-1)fill(q.x,q.y);
 for(const c of S.components(w,h,(x,y)=>owner[y][x]===-1))if(c.length<4)for(const q of c)fill(q.x,q.y);settle();}
/* Free-standing rock with two free cells all around it. A share of the places receives one; past `limit`, an open square always does. */
function pillars(body,anchors,share,limit,r){const {owner,core}=body,{w,h,open,settle}=tools(body),spare=c=>anchors.every(a=>square(a,c)>=3);
 const wide=()=>{const run=S.grid(w,h,0);let best=null;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(open(x,y)){run[y][x]=1+Math.min(run[y-1]?.[x]??0,run[y][x-1]??0,run[y-1]?.[x-1]??0);if(run[y][x]>limit&&(!best||run[y][x]>best.n))best={n:run[y][x],x:x-run[y][x]/2+.5,y:y-run[y][x]/2+.5};}return best;};
 const raise=(q,size)=>{const free=S.clearance(w,h,open),ok=c=>free(c.x,c.y)>=3&&spare(c),list=[q];while(list.length<size){const next=list.flatMap(c=>S.DIR.map(([a,b])=>({x:c.x+a,y:c.y+b}))).filter(c=>ok(c)&&!list.some(o=>o.x===c.x&&o.y===c.y));if(!next.length)break;list.push(next.map(c=>({c,s:S.RING.filter(([a,b])=>list.some(o=>o.x===c.x+a&&o.y===c.y+b)).length+r()*1.6})).sort((a,b)=>b.s-a.s)[0].c);}if(list.length<Math.min(4,size))return false;for(const c of list){owner[c.y][c.x]=-1;core[c.y][c.x]=0;}return true;};
 const seats=()=>{const free=S.clearance(w,h,open),l=[];for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(free(x,y)>=3&&spare({x,y}))l.push({x,y,n:free(x,y)});return l;},seen=[];
 for(let k=0;share&&k<40;k++){const l=seats().filter(c=>!seen.some(q=>square(q,c)<6)).map(c=>({...c,s:c.n+r()*1.5})).sort((a,b)=>b.s-a.s);if(!l.length)break;seen.push(l[0]);if(r()<share)raise(l[0],4+Math.floor(r()*8));}
 for(let k=0;k<60;k++){const s=wide();if(!s)break;const l=seats().map(c=>({...c,s:dist(s,c)+r()})).filter(c=>c.s<s.n/2+1).sort((a,b)=>a.s-b.s);if(!l.some(c=>raise(c,4+Math.floor(r()*4))||raise(c,1)))throw new Refusal('vao-sem-pilar');}settle();}
/* What the body of two cells cannot reach from the entrance is given back to the rock. */
function prune(body,from){const {w,h,open,close,settle}=tools(body),reach=S.sweep(w,h,open,C.BODY,(x,y)=>x===from.x&&y===from.y);let n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(open(x,y)&&!reach(x,y)){close(x,y);n++;}settle();return n;}
return Object.freeze({smooth,pillars,prune});});
