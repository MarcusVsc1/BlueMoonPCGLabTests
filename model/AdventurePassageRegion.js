/* Two-access spatial provider. Exterior must have exactly two components. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePassageRegion=api;})(globalThis,function(){'use strict';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>`${p.x},${p.y}`;
const within=(p,r)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
const outer=(p,r)=>p.x>=r.x-1&&p.x<=r.x+r.w&&p.y>=r.y-1&&p.y<=r.y+r.h;
function components(m,blocked=()=>false){const h=m.length,w=m[0].length,labels=new Int16Array(h*w).fill(-1),sizes=[];const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h?labels[y*w+x]:-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(m[y][x]!==0||at(x,y)>=0||blocked({x,y}))continue;const id=sizes.length,q=[y*w+x];labels[q[0]]=id;for(let i=0;i<q.length;i++){const v=q[i],a=v%w,b=Math.floor(v/w);for(const [dx,dy] of dirs){const xx=a+dx,yy=b+dy;if(m[yy]?.[xx]===0&&at(xx,yy)<0&&!blocked({x:xx,y:yy})){labels[yy*w+xx]=id;q.push(yy*w+xx);}}}sizes.push(q.length);}return {sizes,at};}
function prepare(m,q){const matrix=m.map(r=>r.slice()),r=q.rect,doors=new Set(q.doors.map(key)),edits=[],all=[];for(let y=r.y-1;y<=r.y+r.h;y++)for(let x=r.x-1;x<=r.x+r.w;x++){const p={x,y},v=within(p,r)||doors.has(key(p))?0:6;if(m[y][x]!==v)edits.push({...p,from:m[y][x],to:v});matrix[y][x]=v;if(v===0)all.push(p);}if(edits.length!==q.edits)throw Error('Custo divergente');return {matrix,edits,all,excludedCells:all.slice(),overlap:[]};}
function exteriorScanner(m){
 const h=m.length,w=m[0].length,n=w*h;
 if(!m.every(row=>Array.isArray(row)&&row.length===w))return r=>components(m,p=>outer(p,r));
 const floor=Uint8Array.from(m.flat(),v=>v===0?1:0),nbr=Array.from({length:n},(_,i)=>{
  const x=i%w,y=Math.floor(i/w),a=[];if(x+1<w&&floor[i+1])a.push(i+1);if(x>0&&floor[i-1])a.push(i-1);if(y+1<h&&floor[i+w])a.push(i+w);if(y>0&&floor[i-w])a.push(i-w);return a;
 });
 const labels=new Int16Array(n),q=new Int32Array(n),blocked=new Uint8Array(n);
 return function scan(r){
  labels.fill(-1);blocked.fill(0);for(let y=r.y-1;y<=r.y+r.h;y++)blocked.fill(1,y*w+r.x-1,y*w+r.x+r.w+1);
  const sizes=[];for(let start=0;start<n;start++){
   if(!floor[start]||labels[start]>=0||blocked[start])continue;
   const id=sizes.length;let tail=1;q[0]=start;labels[start]=id;
   for(let k=0;k<tail;k++)for(const j of nbr[q[k]])if(labels[j]<0&&!blocked[j]){labels[j]=id;q[tail++]=j;}
   sizes.push(tail);
  }
  // labels are private scratch, valid until the next scan. Only sizes and
  // copied side numbers escape to the candidate callback.
  return {sizes,at:(x,y)=>x>=0&&y>=0&&x<w&&y<h?labels[y*w+x]:-1};
 };
}
function analyze(m,anchors,opts){const h=m.length,w=m[0].length,area=(w-2)*(h-2),total=m.flat().filter(v=>v===0).length;const counts={rectangles:0,anchor:0,cost:0,components:0,access:0,topology:0,accepted:0};const prefix=Array.from({length:h+1},()=>new Int32Array(w+1));for(let y=0;y<h;y++)for(let x=0;x<w;x++)prefix[y+1][x+1]=(m[y][x]===0?1:0)+prefix[y][x+1]+prefix[y+1][x]-prefix[y][x];const sum=(x,y,a,b)=>prefix[y+b][x+a]-prefix[y][x+a]-prefix[y+b][x]+prefix[y][x];
const scanExterior=exteriorScanner(m);
for(const {w:rw,h:rh} of opts.dimensions)for(let y=1;y+rh<=h-1;y++)for(let x=1;x+rw<=w-1;x++){counts.rectangles++;const r={x,y,w:rw,h:rh};if(anchors.some(p=>outer(p,r))){counts.anchor++;continue;}const inside=sum(x,y,rw,rh),zone=sum(x-1,y-1,rw+2,rh+2),rim=zone-inside,carve=rw*rh-inside;if(zone/total>.3||100*(carve+Math.max(0,rim-2))>opts.editCap*area){counts.cost++;continue;}const comp=scanExterior(r);if(comp.sizes.length!==2||!comp.sizes.every((_,i)=>anchors.some(p=>comp.at(p.x,p.y)===i))){counts.components++;continue;}const doors=[[],[]];for(const [dx,dy] of dirs)for(let t=0;t<(dx?rh:rw);t++){const xx=dx?(dx>0?x+rw:x-1):x+t,yy=dy?(dy>0?y+rh:y-1):y+t,ox=xx+dx,oy=yy+dy,side=comp.at(ox,oy);if(side<0||comp.at(ox+dx,oy+dy)!==side)continue;doors[side].push({x:xx,y:yy,inside:{x:xx-dx,y:yy-dy},outside:{x:ox,y:oy}});}if(doors.some(d=>!d.length)){counts.access++;continue;}const sides=anchors.map(p=>({x:p.x,y:p.y,side:comp.at(p.x,p.y)}));if(opts.acceptPartition&&!opts.acceptPartition(sides)){counts.topology++;continue;}
 for(const a of doors[0])for(const b of doors[1]){const distance=Math.abs(a.inside.x-b.inside.x)+Math.abs(a.inside.y-b.inside.y);if(!distance||opts.mazeDistance!==false&&Math.max(10,Math.ceil(distance*1.5))>30)continue;const edits=carve+rim+2-2*Number(m[a.y][a.x]===0)-2*Number(m[b.y][b.x]===0);const editPercent=100*edits/area;if(editPercent>opts.editCap)continue;const q={rect:r,doors:[a,b],sides,edits,editPercent,combatLoss:zone/total,naturalFloor:inside/(rw*rh),exteriorSizes:comp.sizes,manhattan:distance,tie:`${x},${y},${rw},${rh}:${key(a)}:${key(b)}`};opts.onCandidate(q);counts.accepted++;}}
return counts;}
return Object.freeze({analyze,prepare,components,within,outer});});
