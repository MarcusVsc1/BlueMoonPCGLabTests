/* Pure, seeded exploration geometry. No combat RNG or scene dependencies. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureGeometry'):root.BMAdventureGeometry,typeof module==='object'&&module.exports?require('./AdventureGeometryComposition'):root.BMAdventureGeometryComposition,typeof module==='object'&&module.exports?require('./AdventureGeometryMultiregion'):root.BMAdventureGeometryMultiregion,typeof module==='object'&&module.exports?require('./AdventureGeometryQuality'):root.BMAdventureGeometryQuality);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapGenerator=api;})(globalThis,function(Geometry,Composition,Multi,Quality){
'use strict';
function hash(value){let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function random(seed){let n=hash(seed);return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
// BM_ADVENTURE_RASTER_V1: initialize the boundary, then paint inclusive wall spans.
function matrix(d){
 const w=d.columns,h=d.lines;
 // Preserve the legacy behavior outside the numeric descriptor contract.
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||!Array.isArray(d.walls)||d.walls.some(r=>!Array.isArray(r)||r.length<4||![r[0],r[1],r[2],r[3]].every(Number.isFinite)))return Array.from({length:d.lines},(_,y)=>Array.from({length:d.columns},(_,x)=>x===0||y===0||x===d.columns-1||y===d.lines-1||d.walls.some(([a,b,c,e])=>x>=a&&x<=c&&y>=b&&y<=e)?6:0));
 const m=Array.from({length:h},(_,y)=>{const row=Array(w).fill(y===0||y===h-1?6:0);row[0]=row[w-1]=6;return row;});
 for(const [a,b,c,e] of d.walls){
  const x0=Math.max(1,Math.ceil(a)),x1=Math.min(w-2,Math.floor(c));
  const y0=Math.max(1,Math.ceil(b)),y1=Math.min(h-2,Math.floor(e));
  if(x0>x1||y0>y1)continue;
  for(let y=y0;y<=y1;y++)m[y].fill(6,x0,x1+1);
 }
 return m;
}
function connected(m){
 // No floor means no playable component. Start from a real floor, not a reserved anchor.
 let first=null,total=0;for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]===0){total++;if(!first)first=[x,y];}
 if(!first)return false;
 const q=[first],seen=new Set([first.join(',')]);for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+','+b;if(m[b]?.[a]===0&&!seen.has(k)){seen.add(k);q.push([a,b]);}}}return seen.size===total;
}
// BM_PROCEDURAL_SPAWN_ANCHORS_V1: legacy coordinates only for explicit diagnostic/replay paths.
const legacySpawnAnchors=Object.freeze([[6,3],[11,8]].map(Object.freeze));
function reservedAnchors(template,{legacySpawns=false}={}){
 if(template.spatial){if(legacySpawns)throw Error("Contrato procedural com spawns legados");return template.spatial.geometryAnchors.map(p=>p.slice());}
 return [[1,1],[Math.floor(template.start.x/32),Math.floor(template.start.y/32)],...(legacySpawns?legacySpawnAnchors:[]),...(template.portals||[]).filter(p=>!template.exit||p.x!==template.exit.x||p.y!==template.exit.y).map(p=>[p.x,p.y]),...(template.exit?[[template.exit.x,template.exit.y]]:[])];
}
function obstacles(template,seed,options){const r=random(`${seed}:${template.id}`),w=template.columns,h=template.lines,walls=[];
// Preserve actual entrances/exits and diagnostic spawns only when requested.
const reserved=reservedAnchors(template,options);
const target=Math.floor((w-2)*(h-2)*.14);let area=0,attempts=0;
while(area<target&&attempts++<240){const rw=2+r(4),rh=2+r(3),x=3+r(w-rw-5),y=3+r(h-rh-5),rect=[x,y,x+rw-1,y+rh-1];
if(reserved.some(([a,b])=>a>=rect[0]-2&&a<=rect[2]+2&&b>=rect[1]-2&&b<=rect[3]+2))continue;
if(walls.some(([a,b,c,d])=>rect[0]<=c+2&&rect[2]>=a-2&&rect[1]<=d+2&&rect[3]>=b-2))continue;
if(area+rw*rh>target+6)continue;
const candidate={...template,walls:[...walls,rect]};if(!connected(matrix(candidate)))continue;walls.push(Object.freeze(rect));area+=rw*rh;
}
return Object.freeze({...template,walls:Object.freeze(walls),generated:true,generationSeed:String(seed),generation:Object.freeze({attempts:Math.min(attempts,240),wallTiles:area,targetWallTiles:target,quality:Quality.analyze(matrix({...template,walls}),reserved[0],template.exit?[template.exit.x,template.exit.y]:null)})});}
function generate(template,seed,algorithm='obstacles',profile=null,options={}){
if(algorithm==='auto')algorithm=Geometry.ids[hash(`${seed}:${template.id}:algorithm`)%Geometry.ids.length];
if(algorithm==='hybrid-auto')algorithm=Composition.ids[hash(`${seed}:${template.id}:composition`)%Composition.ids.length];
if(algorithm==='obstacles')return obstacles(template,seed,options);
const reserved=reservedAnchors(template,options);
const refined=algorithm==='multiregion-refined',multi=refined||Multi.ids.includes(algorithm),hybrid=Composition.ids.includes(algorithm);
// The phase chooses a deterministic namespace; direct identity comparisons can keep the same stream.
const streamSeed=profile?.identity&&profile?.geometryStream!=null?profile.geometryStream:seed;
const streams=label=>random(`${streamSeed}:${template.id}:${refined?'multiregion':algorithm}:${label}`);
let g=multi?Multi.compose(refined?'multiregion':algorithm,template.columns,template.lines,streams,reserved,profile):hybrid?Composition.compose(algorithm,template.columns,template.lines,label=>random(`${seed}:${template.id}:${algorithm}:${label}`),reserved):Geometry.generate(algorithm,template.columns,template.lines,random(`${seed}:${template.id}:${algorithm}`),reserved);
if(refined){g=Quality.refine(g,label=>random(`${streamSeed}:${template.id}:refinement:${label}`),reserved);g.walls=Geometry.rectangles(g.matrix);}
if(!connected(g.matrix))throw Error('Mapa desconectado');
const wallTiles=g.walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);
return Object.freeze({...template,walls:g.walls,generated:true,generationSeed:String(seed),generation:Object.freeze({algorithm,wallTiles,repairs:g.repairs,...(multi&&profile?{theme:profile.id,...(profile.identity?{identity:profile.identity.id}: {})}:{}),...(hybrid?{regions:g.regions,partition:g.partition}:{}),...(multi?{regions:g.regions,gateways:g.gateways}:{}),quality:Quality.analyze(g.matrix,reserved[0],template.exit?[template.exit.x,template.exit.y]:null),...(refined?{refinement:g.refinement}:{}),...(g.degradation?{degradation:g.degradation}:{}),floorRatio:1-wallTiles/((template.columns-2)*(template.lines-2))})});}
return Object.freeze({generate,matrix,connected,hash,reservedAnchors,legacySpawnAnchors,algorithms:Object.freeze(['obstacles',...Geometry.ids]),compositions:Composition.ids,multiregional:Object.freeze([...Multi.ids,'multiregion-refined'])});});
