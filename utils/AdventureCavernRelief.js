/* BM_CAVERN_ART_V1 — relief. From cells of rock to natural outlines, in pixels of 32 a cell. Pure and deterministic: no canvas, theme or
 * partida here, and no cell changes. A wall is a plateau whose outline is rounded first and then let down by its height, so crest and foot always run
 * parallel and the foot lands on the line of the collision. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureCavernRelief=api;})(globalThis,function(){'use strict';
const Z=32,NORTH=2;
/* Height of a front by the cells of rock behind it: a wall of one cell still shows its top, of TOP_LEAST pixels or more. */
// HOLD: how far rock may go into a cell that has to be read whole.
const HEIGHT=[0,18,44,64],HOLD=2,TOP_LEAST=10,height=n=>HEIGHT[Math.min(3,n)];
const hash=(a,b,c=0)=>{let n=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1274126177);n=Math.imul(n^n>>>15,0x85ebca6b);n=Math.imul(n^n>>>13,0xc2b2ae35);return ((n^n>>>16)>>>0)/4294967296;};
/* Smooth noise, 0 to 1, that closes on itself every 256 pixels; cells: independent values in that span. */
function noise(cells,salt){const o=new Float32Array(65536),k=cells/256,e=t=>t*t*(3-2*t);for(let y=0;y<256;y++){const Y=y*k,j=Math.floor(Y),b=e(Y-j);for(let x=0;x<256;x++){const X=x*k,i=Math.floor(X),a=e(X-i),p=(u,v)=>hash(u%cells,v%cells,salt);o[y<<8|x]=(p(i,j)*(1-a)+p(i+1,j)*a)*(1-b)+(p(i,j+1)*(1-a)+p(i+1,j+1)*a)*b;}}return o;}
const wave=(n,x,y)=>n[(y&255)<<8|x&255];
/* Columns of rock: runs of cells from top to bottom and, for each run that ends over ground, its crest and its foot, pixel by pixel. Neighbours on the same
 * front, or one cell up or down, are one front: both lines go straight from the middle of a cell to the middle of the next. */
function columns(w,h,rock,whole=()=>false){const at=(x,y)=>x<0||y<0||x>=w||y>=h||rock(x,y),cols=[];
 for(let x=-2;x<w+2;x++){const runs=[];for(let y=-1;y<=h;y++)if(at(x,y)){const t=y;while(y<h&&at(x,y+1))y++;const end=y>=h;runs.push({t:t<0?-NORTH-3:t,b:end?h+2:y,tall:end?0:height(t<0?3:y-t+1)});}cols.push(runs);}
 cols.forEach((runs,c)=>runs.forEach(r=>{for(const [side,d] of [['left',-1],['right',1]])r[side]=r.tall?cols[c+d]?.find(q=>q.tall&&Math.abs(q.b-r.b)<2&&q.t<=r.b&&r.t<=q.b)??null:null;}));
 // A height that only one cell has, beside lower ones, would be a tooth.
 const fronts=cols.flat().filter(r=>r.tall),low=fronts.map(r=>Math.max(...[r.left,r.right].filter(Boolean).map(q=>Math.min(q.tall,r.tall)),r.left||r.right?0:r.tall));fronts.forEach((r,i)=>r.tall=low[i]);
 for(const r of fronts){const own=(r.b+1)*Z,c=cols.findIndex(l=>l.includes(r))-2,ends=[[r.left,-1],[r.right,1]].map(([q,d])=>q?[q.b===r.b?own:Math.min(own,(q.b+1)*Z)+(whole(q.b>r.b?c:c+d,Math.min(q.b,r.b)+1)?HOLD:10),(q.tall+r.tall)/2]:[own,r.tall]);r.foot=new Float32Array(Z+1);r.crest=new Float32Array(Z+1);
  for(let i=0;i<=Z;i++){const e=ends[i<Z/2?0:1],k=Math.abs(i-Z/2)/(Z/2);r.foot[i]=own+(e[0]-own)*k;r.crest[i]=Math.max(r.t*Z+TOP_LEAST,r.foot[i]-(r.tall+(e[1]-r.tall)*k));}}
 return cols;}
/* Directed outline, solid on the right hand, of a set given as vertical spans on columns `step` pixels wide, the first two outside the map: [top, bottom at the left, ..., bottom at the right]. */
function outline(spans,step=Z){const out=new Map(),edge=(a,b,c,d)=>{if(a===c&&b===d)return;const k=a+','+b;(out.get(k)??out.set(k,[]).get(k)).push([a,b,c,d]);};
 spans.forEach((col,i)=>{const X=(i-2)*step;for(const [t,...d] of col){edge(X,t,X+step,t);const k=step/(d.length-1);for(let n=d.length-1;n;n--)edge(X+n*k,d[n],X+(n-1)*k,d[n-1]);}
  const next=spans[i+1]??[],ys=[...col.flatMap(s=>[s[0],s.at(-1)]),...next.flatMap(s=>[s[0],s[1]])].sort((a,b)=>a-b);
  for(let n=0;n+1<ys.length;n++){const a=ys[n],b=ys[n+1];if(a===b)continue;const c=(a+b)/2,here=col.some(s=>s[0]<c&&c<s.at(-1)),there=next.some(s=>s[0]<c&&c<s[1]);if(here&&!there)edge(X+step,a,X+step,b);else if(there&&!here)edge(X+step,b,X+step,a);}});
 const loops=[];for(const list of out.values())while(list.length){const first=list.pop(),p=[[first[0],first[1]]];let e=first;for(;;){const o=out.get(e[2]+','+e[3]);if(!o?.length)break;
   // Where two corners touch, each goes round its own solid.
   let n=0;if(o.length>1){const turn=q=>{const a=e[2]-e[0],b=e[3]-e[1],c=q[2]-q[0],d=q[3]-q[1];return Math.atan2(a*d-b*c,a*c+b*d);};o.forEach((q,i)=>{if(turn(q)>turn(o[n]))n=i;});}
   e=o.splice(n,1)[0];p.push([e[0],e[1]]);}loops.push(p);}
 return loops.map(p=>p.filter((v,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length];return (v[0]-a[0])*(b[1]-v[1])!==(v[1]-a[1])*(b[0]-v[0]);})).filter(p=>p.length>2);}
/* Rounds an outline: no corner takes more than half of an edge, and a flight of steps becomes a slope. Gives dense points [x, y, nx, ny] with the normal
 * out of the solid, and marks every `gap` pixels or so that depend only on what is near. convex and hollow: how far from the corner the curve starts. */
function rounded(p,{convex=26,hollow=12,gap=7}={}){const n=p.length,at=i=>p[(i+n)%n],pts=[],marks=[],len=i=>Math.hypot(at(i+1)[0]-at(i)[0],at(i+1)[1]-at(i)[1]),side=i=>{const a=at(i-1),b=at(i),c=at(i+1);return Math.sign((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));};
 const cut=i=>Math.min(len(i-1)/2,len(i)/2,side(i)>0?convex:hollow);
 const lay=(list)=>{let s=0;for(let i=1;i<list.length;i++)s+=Math.hypot(list[i][0]-list[i-1][0],list[i][1]-list[i-1][1]);const k=Math.round(s/gap);if(!k)return;let done=0,want=s/k/2;for(let i=1;i<list.length;i++){const [a,b]=list[i-1],[c,d]=list[i],l=Math.hypot(c-a,d-b);while(want<=done+l+1e-6&&l){const t=(want-done)/l;marks.push([a+(c-a)*t,b+(d-b)*t,(d-b)/l,-(c-a)/l]);want+=s/k;}done+=l;}};
 const walk=list=>{for(let i=1;i<list.length;i++){const [a,b]=list[i-1],[c,d]=list[i],l=Math.hypot(c-a,d-b),k=Math.max(1,Math.round(l/2));for(let j=0;j<k;j++)pts.push([a+(c-a)*j/k,b+(d-b)*j/k,(d-b)/l,-(c-a)/l]);}lay(list);};
 for(let i=0;i<n;i++){const b=at(i),a=at(i-1),c=at(i+1),l1=len(i-1),l2=len(i),r=cut(i),s=side(i),P=[b[0]-(b[0]-a[0])*r/l1,b[1]-(b[1]-a[1])*r/l1],Q=[b[0]+(c[0]-b[0])*r/l2,b[1]+(c[1]-b[1])*r/l2],
   steps=(l1<=Z+1&&side(i-1)===-s?1:0)+(l2<=Z+1&&side(i+1)===-s?1:0),k=[.84,.5,.25][steps],M=[(P[0]+Q[0])/2,(P[1]+Q[1])/2],C=[M[0]+(b[0]-M[0])*k,M[1]+(b[1]-M[1])*k],arc=[];
  for(let t=0;t<=8;t++){const u=t/8,v=1-u;arc.push([v*v*P[0]+2*u*v*C[0]+u*u*Q[0],v*v*P[1]+2*u*v*C[1]+u*u*Q[1]]);}walk(arc);
  // The straight part, cut at the lines of the cells.
  const e=cut(i+1),E=[c[0]-(c[0]-b[0])*e/l2,c[1]-(c[1]-b[1])*e/l2],ax=Math.abs(E[0]-Q[0])>=Math.abs(E[1]-Q[1])?0:1,d=Math.sign(E[ax]-Q[ax]);let from=Q;if(d){const first=d>0?Math.floor(Q[ax]/Z)+1:Math.ceil(Q[ax]/Z)-1;for(let g=first*Z;(E[ax]-g)*d>10;g+=d*Z)if((g-from[ax])*d>10){const t=(g-Q[ax])/(E[ax]-Q[ax]),to=[Q[0]+(E[0]-Q[0])*t,Q[1]+(E[1]-Q[1])*t];walk([from,to]);from=to;}}
  if(Math.hypot(E[0]-from[0],E[1]-from[1])>.01)walk([from,E]);}
 return {pts,marks};}
/* Small irregularities along the normal, the same for the same place. */
const rough=(list,n1,n2,a1,a2)=>{for(const p of list){const x=Math.round(p[0]),y=Math.round(p[1]),d=(wave(n1,x,y)-.5)*2*a1+(wave(n2,x,y)-.5)*2*a2;p[0]+=p[2]*d;p[1]+=p[3]*d;}return list;};
/* Fills closed lines on a mask of W x H whose first row is y0. */
function fill(loops,W,H,y0){const o=new Uint8Array(W*H),rows=Array.from({length:H},()=>[]);for(const p of loops)for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],[lo,hi]=a[1]<b[1]?[a,b]:[b,a];if(hi[1]===lo[1])continue;let first=Math.max(0,Math.ceil(lo[1]-y0-.5));if(first+y0+.5<lo[1])first++; // the same comparison at both ends: no row counts a vertex twice
  for(let y=first;y<H&&y+y0+.5<hi[1];y++)rows[y].push(lo[0]+(hi[0]-lo[0])*(y+y0+.5-lo[1])/(hi[1]-lo[1]));}
 rows.forEach((r,y)=>{r.sort((a,b)=>a-b);for(let i=0;i+1<r.length;i+=2)o.fill(1,y*W+Math.max(0,Math.min(W,Math.ceil(r[i]-.5))),y*W+Math.max(0,Math.min(W,Math.ceil(r[i+1]-.5))));});return o;}
/* Steps, in thirds of a pixel, from each pixel of value `on` to the nearest one without it; no more than `most`. v: the part to work out; it is right
 * `most` pixels inside its border. */
const whole=(W,H)=>({x0:0,y0:0,x1:W,y1:H});
function depth(mask,W,H,most,v=whole(W,H),on=1){const M=most*3,d=new Uint16Array(W*H),{x0,y0,x1,y1}=v;for(let y=y0;y<y1;y++)for(let i=y*W+x0,e=y*W+x1;i<e;i++)d[i]=mask[i]===on?M:0;
 for(let y=y0;y<y1;y++)for(let x=x0,i=y*W+x0;x<x1;x++,i++){let n=d[i];if(!n)continue;if(x>x0&&d[i-1]+3<n)n=d[i-1]+3;if(y>y0){if(d[i-W]+3<n)n=d[i-W]+3;if(x>x0&&d[i-W-1]+4<n)n=d[i-W-1]+4;if(x+1<x1&&d[i-W+1]+4<n)n=d[i-W+1]+4;}d[i]=n;}
 for(let y=y1-1;y>=y0;y--)for(let x=x1-1,i=y*W+x1-1;x>=x0;x--,i--){let n=d[i];if(!n)continue;if(x+1<x1&&d[i+1]+3<n)n=d[i+1]+3;if(y+1<y1){if(d[i+W]+3<n)n=d[i+W]+3;if(x+1<x1&&d[i+W+1]+4<n)n=d[i+W+1]+4;if(x>x0&&d[i+W-1]+4<n)n=d[i+W-1]+4;}d[i]=n;}
 return d;}
/* Share of marked pixels (1) in the square of side 2r+1 around each one, 0 to 255; outside the picture counts as what is nearest. */
function spread(mask,W,H,r,v=whole(W,H)){const a=new Uint16Array(W*H),o=new Uint8Array(W*H),n=2*r+1,{x0,y0,x1,y1}=v,X=x=>x<0?0:x>=W?W-1:x,Y=y=>y<0?0:y>=H?H-1:y;
 for(let y=Y(y0-r),e=Y(y1+r);y<=e;y++){const q=y*W;let s=0;for(let i=-r;i<=r;i++)s+=mask[q+X(x0+i)];for(let x=x0;x<x1;x++){a[q+x]=s;s+=mask[q+X(x+r+1)]-mask[q+X(x-r)];}}
 for(let x=x0;x<x1;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[Y(y0+i)*W+x];for(let y=y0;y<y1;y++){o[y*W+x]=s*255/(n*n);s+=a[Y(y+r+1)*W+x]-a[Y(y-r)*W+x];}}return o;}
/* The walls of a map. TOP and FACE per pixel; drop: pixels below the crest, rise: height of that front; lean: how much the face looks to the right.
 * marks: where the stones of the rim go. The picture starts NORTH cells above the map. */
const TOP=1,FACE=2;
function walls(w,h,rock,grain,whole=null){const W=w*Z,H=(h+NORTH)*Z,y0=-NORTH*Z,cols=columns(w,h,rock,whole??undefined),
  // How far a point is inside such a cell, from the rock beside it.
  into=(x,y)=>{const X=Math.floor(x/Z),Y=Math.floor(y/Z);if(!whole?.(X,Y)||rock(X,Y))return 0;let best=Z;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if((a||b)&&(X+a<0||Y+b<0||X+a>=w||Y+b>=h||rock(X+a,Y+b)))best=Math.min(best,Math.hypot(a<0?x-X*Z:a?X*Z+Z-x:0,b<0?y-Y*Z:b?Y*Z+Z-y:0));return best;},
  hold=list=>{if(whole)for(const p of list){const d=into(p[0],p[1])-HOLD;if(d>0){p[0]-=p[2]*d;p[1]-=p[3]*d;}}return list;},bottom=r=>r.tall?[0,8,16,24,32].map(i=>Math.round(r.crest[i])):[(r.b+1)*Z,(r.b+1)*Z];
 const loops=outline(cols.map(runs=>runs.map(r=>[r.t*Z,...bottom(r)]))).map(p=>rounded(p)),shape=loops.map(l=>hold(rough(l.pts,grain.mid,grain.fine,2.4,1.1))),marks=loops.flatMap(l=>hold(rough(l.marks,grain.mid,grain.fine,2.4,1.1))),
  kind=fill(shape,W,H,y0),drop=new Uint8Array(W*H),rise=new Uint8Array(W*H),lean=new Int8Array(W*H),crest=new Int16Array(W);
 // The height under a crest, from the front it belongs to. Beside a side wall the outline runs down past the crest: the foot goes with it only a little.
 const below=(px,y)=>{const c=Math.floor(px/Z),i=px-c*Z;let best=0,miss=34;for(const [d,k] of [[0,i],[i<Z/2?-1:1,i<Z/2?Z:0]])for(const r of cols[c+d+2]??[]){if(!r.tall||y>=r.foot[k]+4)continue;const past=y-r.crest[k],e=(past>0?past/3:-past)+(d?6:0);if(e<miss){miss=e;best=r.foot[k]+Math.min(past,10)-y;}}return Math.max(0,best);};
 // Crests first, to know how each one leans; then the faces come down from them.
 const ends=[];for(let x=0;x<W;x++){const list=[];for(let y=0;y<H;y++)if(kind[y*W+x]&&(y+1>=H||!kind[(y+1)*W+x])){const v=below(x,y+1+y0);if(v)list.push([y,v]);}ends.push(list);}
 const near=(x,y)=>{let b=null,m=7;for(const q of ends[x]??[])if(Math.abs(q[0]-y)<m){m=Math.abs(q[0]-y);b=q[0];}return b;};
 for(let x=0;x<W;x++)for(const [y,v] of ends[x]){let a=y,b=y,l=0,r=0;for(let n=1;n<7;n++){const q=near(x-n,a);if(q===null)break;a=q;l=n;}for(let n=1;n<7;n++){const q=near(x+n,b);if(q===null)break;b=q;r=n;}
  // Past the corner of a mass the face turns away.
  const s=(b-a)/Math.max(1,l+r)+(l<6&&r===6?(6-l)*.34:0)-(r<6&&l===6?(6-r)*.34:0),k=Math.round(-100*s/Math.hypot(1,s));let foot=Math.round(v+(wave(grain.fine,x,y*3)-.5)*3);if(whole){const most=HOLD+wave(grain.fine,x,y*3)*2;while(foot>1&&into(x+.5,y+y0+foot)>most)foot--;}
  for(let n=1;n<=foot&&y+n<H;n++){const i=(y+n)*W+x;if(kind[i]===TOP)continue;kind[i]=FACE;drop[i]=n;rise[i]=foot;lean[i]=k;}}
 // A thread one pixel wide is no rock.
 for(let y=0;y<H;y++)for(let x=1,i=y*W+1;x<W-1;x++,i++)if(kind[i]===FACE&&!kind[i-1]&&!kind[i+1])kind[i]=0;
 // Nor is a slit between two solids that touch ground.
 for(let y=-y0;y<H;y++)for(let x=0,p=-9;x<W;x++){const i=y*W+x;if(!kind[i])continue;if(x-p>1&&x-p<6){const s=kind[y*W+p]===FACE?y*W+p:i;for(let q=p+1;q<x;q++)if(rock(q/Z|0,(y+y0)/Z|0)){const j=y*W+q;kind[j]=kind[s];drop[j]=drop[s];rise[j]=rise[s];lean[j]=lean[s];}}p=x;}
 return {W,H,y0,kind,drop,rise,lean,marks,shape,cols};}
/* Tiling noises of one map. */
const grains=new Map(),grain=seed=>{let g=grains.get(seed);if(!g){g={wide:noise(4,hash(seed,1)*1e9),mid:noise(12,hash(seed,2)*1e9),fine:noise(40,hash(seed,3)*1e9),dust:noise(96,hash(seed,4)*1e9)};if(grains.size>7)grains.delete(grains.keys().next().value);grains.set(seed,g);}return g;};
return Object.freeze({Z,NORTH,TOP,FACE,hash,noise,wave,columns,outline,rounded,rough,fill,depth,spread,walls,grain,height});});
