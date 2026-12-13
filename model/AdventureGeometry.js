/* Independent geometry providers. 0=floor, 6=wall; row-major matrices. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureGeometry=api;})(globalThis,function(){
'use strict';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]], ids=Object.freeze(['bsp','cellular','random-walk']);
const grid=(w,h,v=6)=>Array.from({length:h},()=>Array(w).fill(v));
const inside=(m,x,y)=>x>0&&y>0&&x<m[0].length-1&&y<m.length-1;
function carve(m,x,y,r=0){for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)if(inside(m,x+dx,y+dy))m[y+dy][x+dx]=0;}
function corridor(m,a,b,r=0){let [x,y]=a;carve(m,x,y,r);while(x!==b[0]){x+=Math.sign(b[0]-x);carve(m,x,y,r);}while(y!==b[1]){y+=Math.sign(b[1]-y);carve(m,x,y,r);}}
function bsp(w,h,r){const m=grid(w,h);function split(x,y,a,b){const width=a-x+1,height=b-y+1;let vertical=width>=height;if(width>=12&&height>=12)vertical=r(2)===0;else if(width<12)vertical=false;else if(height<12)vertical=true;
if((vertical?width:height)>=12){const span=vertical?width:height,cut=6+r(span-11);const p=vertical?split(x,y,x+cut-1,b):split(x,y,a,y+cut-1),q=vertical?split(x+cut,y,a,b):split(x,y+cut,a,b);corridor(m,p,q,1);return r(2)?p:q;}
const x1=x+1+r(Math.min(2,width-4)),y1=y+1+r(Math.min(2,height-4)),x2=a-1,y2=b-1;for(let j=y1;j<=y2;j++)for(let i=x1;i<=x2;i++)m[j][i]=0;return [Math.floor((x1+x2)/2),Math.floor((y1+y2)/2)];}split(1,1,w-2,h-2);return m;}
function cellular(w,h,r){let m=grid(w,h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)m[y][x]=r(100)<43?6:0;for(let k=0;k<4;k++){const n=grid(w,h);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let walls=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)walls+=m[y+dy][x+dx]===6;n[y][x]=walls>=5?6:0;}m=n;}return m;}
function walk(w,h,r){const m=grid(w,h),target=Math.floor((w-2)*(h-2)*.60);let x=1+r(w-2),y=1+r(h-2),d=r(4),floor=0;for(let i=0;i<w*h*20&&floor<target;i++){const radius=i%7===0?1:0;for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)if(inside(m,x+dx,y+dy)&&m[y+dy][x+dx]===6){m[y+dy][x+dx]=0;floor++;}if(r(100)<35)d=r(4);const [dx,dy]=dirs[d];if(inside(m,x+dx,y+dy)){x+=dx;y+=dy;}else d=r(4);}return m;}
function components(m){const seen=new Set(),out=[];for(let y=1;y<m.length-1;y++)for(let x=1;x<m[0].length-1;x++){const key=y*m[0].length+x;if(m[y][x]!==0||seen.has(key))continue;const q=[[x,y]];seen.add(key);for(let i=0;i<q.length;i++){const [a,b]=q[i];for(const [dx,dy] of dirs){const xx=a+dx,yy=b+dy,k=yy*m[0].length+xx;if(inside(m,xx,yy)&&m[yy][xx]===0&&!seen.has(k)){seen.add(k);q.push([xx,yy]);}}}out.push(q);}return out;}
function legacyRepair(m,reserved){for(const [x,y] of reserved)carve(m,x,y,1);let repairs=0;while(true){const parts=components(m);if(parts.length<=1)return repairs;parts.sort((a,b)=>b.length-a.length);let best=Infinity,p,q;for(const a of parts[0])for(const b of parts[1]){const d=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);if(d<best){best=d;p=a;q=b;}}corridor(m,p,q,1);repairs++;}}
// Only the modern regional pipeline supplies a dedicated RNG. Legacy calls
// remain byte-for-byte equivalent. Random ties do not consume provider RNG.
function repair(m,reserved,r){
 if(typeof r!=='function')return legacyRepair(m,reserved);
 for(const [x,y] of reserved)carve(m,x,y,1);
 let repairs=0;
 while(true){
  const parts=components(m);if(parts.length<=1)return repairs;
  // Equal-size components get a uniform independent ordering.
  for(let i=parts.length-1;i>0;i--){const j=r(i+1);[parts[i],parts[j]]=[parts[j],parts[i]];}
  parts.sort((a,b)=>b.length-a.length);
  let best=Infinity,p,q,ties=0;
  for(const a of parts[0])for(const b of parts[1]){
   const d=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
   if(d<best){best=d;p=a;q=b;ties=1;}
   else if(d===best&&r(++ties)===0){p=a;q=b;}
  }
  // Reversing endpoints reverses the order of the two legs, with the same
  // radius and Manhattan length. Straight corridors need no random draw.
  if(p[0]!==q[0]&&p[1]!==q[1]&&r(2))corridor(m,q,p,1);else corridor(m,p,q,1);
  repairs++;
 }
}
function rectangles(m){const out=[];for(let y=1;y<m.length-1;y++){let x=1;while(x<m[0].length-1){if(m[y][x]!==6){x++;continue;}const start=x;while(x<m[0].length-1&&m[y][x]===6)x++;out.push(Object.freeze([start,y,x-1,y]));}}return Object.freeze(out);}
const providers=Object.freeze({'bsp':bsp,'cellular':cellular,'random-walk':walk});
function generate(id,w,h,r,reserved){if(!providers[id]||!Number.isInteger(w)||!Number.isInteger(h)||w<14||h<12)throw Error('Geometria inválida');const m=providers[id](w,h,r),repairs=repair(m,reserved);return {matrix:m,walls:rectangles(m),repairs};}
return Object.freeze({ids,providers,generate,components,repair,rectangles});});
