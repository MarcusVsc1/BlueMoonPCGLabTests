/* Navigation fields for Adventure. Independent implementation inspired by PCGLab3D
 * (ufjf-gamelab/pcglab3d, scripts/utils/utils_heatmap.gd): cardinal BFS, linear decay,
 * additive same-type influence and signed combinations. No engine or RNG dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureInfluence=api;})(globalThis,function(){
'use strict';
const DIR=[[1,0],[-1,0],[0,1],[0,-1]];
const freeze=m=>Object.freeze(m.map(Object.freeze));
function validate(m){if(!Array.isArray(m)||!m.length||!Array.isArray(m[0])||!m[0].length||m.some(r=>!Array.isArray(r)||r.length!==m[0].length))throw Error('Matriz retangular obrigatória');}
const floor=(m,x,y)=>m[y]?.[x]===0;
const blank=m=>m.map(r=>r.map(()=>null));
function source(m,p){if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||!floor(m,p.x,p.y))throw Error('Fonte de influência fora do piso');return p;}
function distance(m,points=[]){validate(m);const d=blank(m),q=[];for(const p of points){const {x,y}=source(m,p);if(d[y][x]===null){d[y][x]=0;q.push([x,y]);}}for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of DIR){const a=x+dx,b=y+dy;if(floor(m,a,b)&&d[b][a]===null){d[b][a]=d[y][x]+1;q.push([a,b]);}}}return freeze(d);}
// BM_ADVENTURE_HEAT_V1: independent bounded BFS per source, in original source order.
// Full distance fields still use distance(); cells at or beyond radius add zero.
function heat(m,points=[],radius=5){
 validate(m);if(!Number.isFinite(radius)||radius<=0)throw Error('Raio positivo obrigatório');
 const out=m.map(r=>r.map(v=>v===0?0:null)),w=m[0].length,h=m.length;
 let seen,queue;
 for(const p of points){
  source(m,p);const strength=p.strength??1;if(!Number.isFinite(strength)||strength<0)throw Error('Intensidade inválida');
  if(strength===0)continue;
  // Scratch is local to this invocation, reused across sources, never cached by map.
  if(!seen){seen=new Uint8Array(w*h);queue=[];}
  const start=p.y*w+p.x;queue.length=0;queue.push(start);seen[start]=1;
  let head=0,depth=0,end=1;
  while(head<queue.length){
   const i=queue[head++],y=Math.floor(i/w),x=i-y*w;
   out[y][x]+=strength*Math.max(0,1-depth/radius);
   if(depth+1<radius){
    // Same cardinal order as distance(). Each source visits each cell once.
    if(x+1<w&&!seen[i+1]&&m[y][x+1]===0){seen[i+1]=1;queue.push(i+1);}
    if(x>0&&!seen[i-1]&&m[y][x-1]===0){seen[i-1]=1;queue.push(i-1);}
    if(y+1<h&&!seen[i+w]&&m[y+1][x]===0){seen[i+w]=1;queue.push(i+w);}
    if(y>0&&!seen[i-w]&&m[y-1][x]===0){seen[i-w]=1;queue.push(i-w);}
   }
   if(head===end){depth++;end=queue.length;}
  }
  for(const i of queue)seen[i]=0;
 }
 return freeze(out);
}
function combine(m,terms){validate(m);const bad=()=>{throw Error('Campo/peso incompatível');},out=m.map(r=>r.map(v=>v===0?0:null)),w=m[0].length;
 for(const {field,weight} of terms){if(!Number.isFinite(weight)||!Array.isArray(field)||field.length!==m.length)bad();
  for(let y=0;y<m.length;y++){const r=field[y],o=out[y];if(!Array.isArray(r)||r.length!==w)bad();for(let x=0;x<w;x++){const v=r[x];if(o[x]===null){if(v!==null)bad();}else{if(!Number.isFinite(v))bad();o[x]+=v*weight;}}}}
 return freeze(out);}
function clearance(m){validate(m);const boundary=[];for(let y=0;y<m.length;y++)for(let x=0;x<m[0].length;x++)if(floor(m,x,y)&&DIR.some(([dx,dy])=>!floor(m,x+dx,y+dy)))boundary.push({x,y});const d=distance(m,boundary);return freeze(d.map(r=>r.map(v=>v===null?null:v+1)));}
function normalized(m,d){let max=0;for(const r of d)for(const v of r)if(v!==null)max=Math.max(max,v);return freeze(m.map((r,y)=>r.map((v,x)=>v===0?(d[y][x]===null||max===0?0:d[y][x]/max):null)));}
function structural(m,{entries=[],portals=[],exits=[]}={}){validate(m);const entryDistance=distance(m,entries),portalDistance=distance(m,portals),exitDistance=distance(m,exits);return Object.freeze({entryDistance,portalDistance,exitDistance,entry:heat(m,entries),portal:heat(m,portals),exit:heat(m,exits),isolation:normalized(m,entryDistance),clearance:clearance(m),degree:freeze(m.map((r,y)=>r.map((v,x)=>v===0?DIR.filter(([dx,dy])=>floor(m,x+dx,y+dy)).length:null)))});}
function content(m,{enemies=[],treasures=[]}={}){const enemy=heat(m,enemies),treasure=heat(m,treasures);return Object.freeze({enemy,treasure,enemyDistance:distance(m,enemies),treasureDistance:distance(m,treasures),combined:combine(m,[{field:treasure,weight:1},{field:enemy,weight:-1}])});}
function summary(field){let min=Infinity,max=-Infinity,count=0,sum=0;for(const r of field)for(const v of r)if(v!==null){min=Math.min(min,v);max=Math.max(max,v);count++;sum+=v;}return {min:count?min:null,max:count?max:null,mean:count?sum/count:null,count};}
return Object.freeze({distance,heat,combine,clearance,structural,content,summary});
});
