/* Discovery state belongs to the current phase, not to the HUD. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureGraphProjection'):root.BMAdventureGraphProjection);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureGraphDiscovery=api;})(globalThis,function(Projection){
'use strict';
const key=(a,b)=>JSON.stringify([a,b].sort((x,y)=>String(x).localeCompare(String(y))));
const type=n=>n?.type==='boss'||n?.role==='boss'?'boss':n?.type||'map';
function topology(graph,phase){
 if(phase!==0)return {entry:graph?.count??3,spine:[graph?.count??3],nodes:[{id:graph?.count??3,type:'map'}],edges:[]};
 const g=graph||{entry:0,exit:2,count:3,spine:[0,1,2],nodes:[{id:0},{id:1},{id:2}],edges:[{a:0,b:1},{a:1,b:2}]};
 return {entry:g.entry,spine:[...g.spine,g.count],nodes:[...g.nodes.map(n=>({id:n.id,type:type(n)})),{id:g.count,type:'phase-exit'}],edges:[...g.edges.map(e=>({a:e.a,b:e.b})),{a:g.exit,b:g.count}]};
}
function layout(g,plan){
 if(plan){if(plan.nodes.length!==g.nodes.length||plan.edges.length!==g.edges.length||g.nodes.some(n=>!plan.nodes.some(p=>p.id===n.id))||g.edges.some(e=>!plan.edges.some(p=>key(p.a,p.b)===key(e.a,e.b))))throw Error('Plano espacial incompativel com descoberta');return new Map(plan.nodes.map(n=>[n.id,Object.freeze({x:n.x,y:n.y})]));}
 const pos=new Map(),spine=g.spine,cols=Math.max(2,spine.length),x=i=>cols===2&&spine.length===1?.5:i/(cols-1);
 spine.forEach((id,i)=>pos.set(id,{x:x(i),y:.5}));
 const extras=g.nodes.filter(n=>!pos.has(n.id)).map(n=>n.id),slots=[];
 for(const y of [0,1])for(let i=0;i<cols;i++)slots.push({x:x(i),y});
 // Small phase graphs: exhaustive assignment of up to three branches, scored by edge length and crossings.
 let best=Infinity,winner=null;
 const cross=(a,b,c,d)=>{const f=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return f(a,b,c)*f(a,b,d)<-1e-9&&f(c,d,a)*f(c,d,b)<-1e-9;};
 function score(){let cost=0;const es=g.edges.map(e=>[pos.get(e.a),pos.get(e.b)]).filter(e=>e[0]&&e[1]);for(const [a,b] of es){cost+=Math.hypot((a.x-b.x)*2,a.y-b.y);for(const p of pos.values()){if(p===a||p===b)continue;const dx=b.x-a.x,dy=b.y-a.y,t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy);if(t>0&&t<1&&Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)<.001)cost+=20;}}for(let i=0;i<es.length;i++)for(let j=0;j<i;j++)if(cross(...es[i],...es[j]))cost+=10;return cost;}
 function search(i,used){if(i===extras.length){const v=score();if(v<best){best=v;winner=new Map(pos);}return;}for(let j=0;j<slots.length;j++)if(!used.has(j)){used.add(j);pos.set(extras[i],slots[j]);search(i+1,used);pos.delete(extras[i]);used.delete(j);}}
 if(extras.length<=3)search(0,new Set());else extras.forEach((id,i)=>pos.set(id,{x:(i%cols)/(cols-1),y:Math.floor(i/cols)%2}));
 return winner||pos;
}
function create(g,plan=null){const positions=layout(g,plan),routing=plan?Projection.routes(plan):null;return {g,positions,projection:routing?Object.freeze({width:plan.width,height:plan.height,radius:routing.radius}):null,routes:routing?new Map(routing.edges.map(e=>[key(e.a,e.b),e])):null,visited:new Set([g.entry]),known:new Set([g.entry]),edges:new Map(),current:g.entry,types:new Map(g.nodes.map(n=>[n.id,n.type])),defeated:new Set()};}
function observe(d,from,p){if(!d.visited.has(from))return false;const e=d.g.edges.find(e=>key(e.a,e.b)===key(from,p.target));if(!e)return false;d.known.add(p.target);if(p.destinationType==='boss'||p.kind==='boss')d.types.set(p.target,'boss');const k=key(from,p.target),old=d.edges.get(k);// Each observation belongs to the origin of the actual portal. Traversal is history.
 const observed=new Map(old?.observed);observed.set(from,!!p.open);d.edges.set(k,{a:e.a,b:e.b,open:!!p.open,traversed:!!old?.traversed,observed});return true;}
function enter(d,from,to){if(!observe(d,from,{target:to,open:true}))return false;d.edges.get(key(from,to)).traversed=true;d.visited.add(to);d.current=to;return true;}
function defeated(d,id){if(d.visited.has(id)&&d.types.get(id)==='boss'){d.defeated.add(id);return true;}return false;}
function visible(s,p,v){const x=p.x-s.cameraX,y=p.y-s.cameraY;return Number.isFinite(x)&&Number.isFinite(y)&&x>=v.x&&x<v.x+v.w&&y>=v.y&&y<v.y+v.h;}
// Known portals retain their observed state. A connection between two visited maps
// is also known, but its current availability has not necessarily been observed.
function visibleEdges(d){const out=[...d.edges.values()];for(const e of d.g.edges){if(d.visited.has(e.a)&&d.visited.has(e.b)&&!d.edges.has(key(e.a,e.b)))out.push({a:e.a,b:e.b,open:null,traversed:false,inferred:true});}return out.map(({observed,...e})=>{const r=d.routes?.get(key(e.a,e.b)),edge=r?{...e,...r}:e;
 // The route may order its endpoints differently from the topology.
 // 'open' is retained for legacy callers as the last observed value, not a
 // bidirectional guarantee. New consumers use the two independent values.
 return {...edge,openFromA:observed?.get(edge.a)??null,openFromB:observed?.get(edge.b)??null};});}
function snapshot(d){return {current:d.current,visited:d.visited.size,...(d.projection?{projection:d.projection}:{}),nodes:d.g.nodes.filter(n=>d.known.has(n.id)).map(n=>({id:n.id,type:d.types.get(n.id),...d.positions.get(n.id),visited:d.visited.has(n.id),current:n.id===d.current,defeated:d.defeated.has(n.id)})),edges:visibleEdges(d)};}
return Object.freeze({topology,layout,create,observe,enter,defeated,visible,snapshot});
});
