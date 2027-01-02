/* Natural outlines on a grid: smooth noise, winding paths of changing width, and the morphology that keeps them walkable. Pure and seeded;
 * nothing here knows rooms, themes or identities. Points are cell centres. Every loop is bounded by the size of the grid. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureNaturalShapes=api;})(globalThis,function(){'use strict';
const DIR=[[1,0],[-1,0],[0,1],[0,-1]],RING=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
function hash(value){let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
const mix=n=>{n=Math.imul(n^n>>>15,0x85ebca6b);n=Math.imul(n^n>>>13,0xc2b2ae35);return (n^n>>>16)>>>0;};
/* Real numbers in [0,1). */
function random(seed){let n=hash(seed);return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const between=(r,[a,b])=>a+(b-a)*r();
/* Value noise in [-1,1]; scale: cells between two independent values. The same call with y=0 serves a path. */
function noise(seed,scale){const base=hash(seed),v=(x,y)=>mix(base^Math.imul(x,374761393)^Math.imul(y,668265263))/2147483648-1,s=t=>t*t*(3-2*t);
 // Neighbouring points fall between the same four values.
 let A=NaN,B=NaN,i=0,j=0,k=0,l=0;
 return (x,y=0)=>{x/=scale;y/=scale;const a=Math.floor(x),b=Math.floor(y);if(a!==A||b!==B){A=a;B=b;i=v(a,b);j=v(a+1,b);k=v(a,b+1);l=v(a+1,b+1);}const u=s(x-a),w=s(y-b),p=i+(j-i)*u,q=k+(l-k)*u;return p+(q-p)*w;};}
/* A curve through the points, sampled twice per cell. Between two points it leaves the straight line by up to `sway` of their distance. */
function path(points,sway,r){const p=[points[0]];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=Math.hypot(b.x-a.x,b.y-a.y),k=(r()*2-1)*sway,t=.35+r()*.3;if(d>3)p.push({x:a.x+(b.x-a.x)*t-(b.y-a.y)*k,y:a.y+(b.y-a.y)*t+(b.x-a.x)*k});p.push(b);}
 const out=[],at=i=>p[Math.max(0,Math.min(p.length-1,i))];
 for(let i=0;i+1<p.length;i++){const [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)],n=Math.max(1,Math.ceil(Math.hypot(c.x-b.x,c.y-b.y)*2)),f=(k,t)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);for(let j=0;j<n;j++)out.push({x:f('x',j/n),y:f('y',j/n)});}
 out.push(points.at(-1));return out;}
const grid=(w,h,v)=>Array.from({length:h},()=>Array(w).fill(v)),inside=(m,x,y)=>x>0&&y>0&&x<m[0].length-1&&y<m.length-1;
/* Steps to the nearest cell where test fails, king's moves; the outside of the grid fails. 1: touches it. */
function clearance(w,h,test){const d=new Int16Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=test(x,y)?999:0;const g=(x,y)=>x<0||y<0||x>=w||y>=h?0:d[y*w+x];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[y*w+x])d[y*w+x]=Math.min(d[y*w+x],1+Math.min(g(x-1,y),g(x-1,y-1),g(x,y-1),g(x+1,y-1)));
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--)if(d[y*w+x])d[y*w+x]=Math.min(d[y*w+x],1+Math.min(g(x+1,y),g(x+1,y+1),g(x,y+1),g(x-1,y+1)));
 return (x,y)=>g(x,y);}
/* The answer of a test for every cell, asked once. */
function asked(w,h,test){const v=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(test(x,y))v[y*w+x]=1;return v;}
/* Groups of cells joined by the sides. */
function components(w,h,test){const left=asked(w,h,test),out=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!left[y*w+x])continue;const q=[{x,y}];left[y*w+x]=0;for(let i=0;i<q.length;i++){const {x:a,y:b}=q[i],v=b*w+a;if(a+1<w&&left[v+1]){left[v+1]=0;q.push({x:a+1,y:b});}if(a>0&&left[v-1]){left[v-1]=0;q.push({x:a-1,y:b});}if(b+1<h&&left[v+w]){left[v+w]=0;q.push({x:a,y:b+1});}if(b>0&&left[v-w]){left[v-w]=0;q.push({x:a,y:b-1});}}out.push(q);}return out;}
/* Cells that no k x k square of the set covers (morphological opening). */
function thin(w,h,test,k=2){const is=asked(w,h,test),keep=new Uint8Array(w*h),out=[];for(let y=0;y+k<=h;y++)for(let x=0;x+k<=w;x++){let ok=true;for(let j=0;ok&&j<k;j++)for(let i=0;ok&&i<k;i++)ok=is[(y+j)*w+x+i]===1;if(ok)for(let j=0;j<k;j++)for(let i=0;i<k;i++)keep[(y+j)*w+x+i]=1;}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(is[y*w+x]&&!keep[y*w+x])out.push({x,y});return out;}
/* Where a square body of k cells gets from `from` (test on a cell) without leaving the set: the cells it covers. */
function sweep(w,h,test,k,from){const is=asked(w,h,test),fits=new Uint8Array(w*h),cover=new Uint8Array(w*h),q=[];
 for(let y=0;y+k<=h;y++)for(let x=0;x+k<=w;x++){let ok=true,start=false;for(let j=0;ok&&j<k;j++)for(let i=0;ok&&i<k;i++){ok=is[(y+j)*w+x+i]===1;start||=ok&&from(x+i,y+j);}if(ok){fits[y*w+x]=1;if(start){fits[y*w+x]=2;q.push(y*w+x);}}}
 for(let n=0;n<q.length;n++){const v=q[n],x=v%w,y=(v-x)/w;for(let j=0;j<k;j++)for(let i=0;i<k;i++)cover[(y+j)*w+x+i]=1;for(const [a,b] of DIR){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h&&fits[Y*w+X]===1){fits[Y*w+X]=2;q.push(Y*w+X);}}}
 return (x,y)=>cover[y*w+x]===1;}
/* Walking distance from the sources; -1: out of reach. */
function distances(w,h,test,sources){const d=new Int32Array(w*h).fill(-1),q=[];for(const p of sources)if(test(p.x,p.y)&&d[p.y*w+p.x]<0){d[p.y*w+p.x]=0;q.push(p.y*w+p.x);}
 for(let i=0;i<q.length;i++){const v=q[i],x=v%w,y=(v-x)/w;for(const [a,b] of DIR){const X=x+a,Y=y+b;if(X>=0&&Y>=0&&X<w&&Y<h&&d[Y*w+X]<0&&test(X,Y)){d[Y*w+X]=d[v]+1;q.push(Y*w+X);}}}return (x,y)=>d[y*w+x];}
return Object.freeze({DIR,RING,hash,random,between,noise,path,grid,inside,clearance,components,thin,sweep,distances});});
