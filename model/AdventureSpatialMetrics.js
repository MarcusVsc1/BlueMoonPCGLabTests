/* Metrics derived from real arrivals and outgoing portals, never from synthetic start/exit. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSpatialMetrics=api;})(globalThis,function(){
'use strict';
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],key=p=>`${p.x},${p.y}`,same=(a,b)=>key(a)===key(b),point=p=>({x:p.x,y:p.y});
function deepFreeze(v){if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const item of Object.values(v))deepFreeze(item);Object.freeze(v);}return v;}
function side(p,w,h){const ds=[p.y,w-1-p.x,h-1-p.y,p.x],min=Math.min(...ds);return ds.filter(x=>x===min).length===1?['north','east','south','west'][ds.indexOf(min)]:null;}
function summary(xs){return {count:xs.length,min:xs.length?Math.min(...xs):null,max:xs.length?Math.max(...xs):null,mean:xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null};}
function measure(d,m){
 if(!d?.spatial)return null;
 const w=d.columns,h=d.lines;if(!Number.isInteger(w)||!Number.isInteger(h)||w<3||h<3||m.length!==h||m.some(row=>row.length!==w))throw Error('Matriz espacial invalida');
 const c=d.spatial,portals=(d.portals||[]).map(p=>({...point(p),target:p.target,phase:!!p.phase,side:side(p,w,h)}));
 const check=p=>{if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<1||p.y<1||p.x>=w-1||p.y>=h-1||m[p.y][p.x]!==0)throw Error('Ancora fora do piso: '+JSON.stringify(p));};
 if(!c.entries.length)throw Error('Sem chegada real');for(const p of [...c.entries,...portals])check(p);
 if(new Set(c.entries.map(key)).size!==c.entries.length||new Set(portals.map(key)).size!==portals.length)throw Error('Ancora duplicada');
 const arrivalKeys=new Set(c.entries.map(key));if(c.spawn&&!arrivalKeys.has(key(c.spawn)))throw Error('Spawn nao consta nas chegadas');
 if(portals.some(p=>p.phase?arrivalKeys.has(key(p)):!arrivalKeys.has(key(p)))||c.entries.some(p=>!(c.spawn&&same(p,c.spawn))&&!portals.some(q=>!q.phase&&same(p,q))))throw Error('Chegadas inconsistentes');
 let floors=0,hEdges=0,vEdges=0,hStraight=0,vStraight=0;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if(m[y][x]===0){floors++;const [e,o,s,n]=dirs.map(([dx,dy])=>m[y+dy]?.[x+dx]===0);hEdges+=+e;vEdges+=+s;hStraight+=+(e&&o&&!s&&!n);vStraight+=+(s&&n&&!e&&!o);}
 const arrivals=[],routes=[];
 for(const a of c.entries){const dist=new Int32Array(w*h).fill(-1),q=[a.y*w+a.x];dist[q[0]]=0;for(let i=0;i<q.length;i++){const k=q[i],x=k%w,y=Math.floor(k/w);for(const [dx,dy] of dirs){const xx=x+dx,yy=y+dy,j=yy*w+xx;if(xx>0&&yy>0&&xx<w-1&&yy<h-1&&m[yy][xx]===0&&dist[j]===-1){dist[j]=dist[k]+1;q.push(j);}}}
  const origin={...point(a),kind:c.spawn&&same(a,c.spawn)?'spawn':'portal',target:portals.find(p=>same(p,a))?.target??null};
  arrivals.push({...origin,reachable:q.length,coverage:q.length/floors,exploration:summary(q.map(k=>dist[k]))});
  for(const p of portals){if(same(a,p))continue;const v=dist[p.y*w+p.x],direct=Math.abs(a.x-p.x)+Math.abs(a.y-p.y);routes.push({from:origin,to:p,distance:v<0?null:v,manhattan:direct,stretch:v<0?null:v/direct});}
 }
 const reachable=routes.filter(r=>r.distance!==null),kind=!portals.length?'isolated':routes.length?'traversal':'exploration';
 return deepFreeze({kind,floorTiles:floors,arrivals,routes,traversal:{pairs:routes.length,unreachable:routes.length-reachable.length,distance:summary(reachable.map(r=>r.distance)),stretch:summary(reachable.map(r=>r.stretch))},exploration:{maxDistance:summary(arrivals.map(a=>a.exploration.max)),meanDistance:summary(arrivals.map(a=>a.exploration.mean)),minCoverage:Math.min(...arrivals.map(a=>a.coverage))},orientation:{horizontalEdges:hEdges,verticalEdges:vEdges,horizontalStraight:hStraight,verticalStraight:vStraight,horizontalDensity:hEdges/((w-3)*(h-2)||1),verticalDensity:vEdges/((w-2)*(h-3)||1)},portals});
}
return Object.freeze({measure,side});});
