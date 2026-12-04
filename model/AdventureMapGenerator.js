/* Pure, seeded exploration geometry. No combat RNG or scene dependencies. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureGeometry'):root.BMAdventureGeometry,typeof module==='object'&&module.exports?require('./AdventureGeometryComposition'):root.BMAdventureGeometryComposition,typeof module==='object'&&module.exports?require('./AdventureGeometryMultiregion'):root.BMAdventureGeometryMultiregion,typeof module==='object'&&module.exports?require('./AdventureGeometryQuality'):root.BMAdventureGeometryQuality);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMapGenerator=api;})(globalThis,function(Geometry,Composition,Multi,Quality){
'use strict';
function hash(value){let n=2166136261;for(const c of String(value)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
function random(seed){let n=hash(seed);return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function matrix(d){return Array.from({length:d.lines},(_,y)=>Array.from({length:d.columns},(_,x)=>x===0||y===0||x===d.columns-1||y===d.lines-1||d.walls.some(([a,b,c,e])=>x>=a&&x<=c&&y>=b&&y<=e)?6:0));}
function connected(m){const q=[[1,1]],seen=new Set(['1,1']);for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=a+','+b;if(m[b]?.[a]===0&&!seen.has(k)){seen.add(k);q.push([a,b]);}}}return seen.size===m.flat().filter(v=>v===0).length;}
function obstacles(template,seed){const r=random(`${seed}:${template.id}`),w=template.columns,h=template.lines,walls=[];
// Preserve the native experimental enemy spawns and every entrance/exit.
const reserved=[[1,1],[Math.floor(template.start.x/32),Math.floor(template.start.y/32)],[6,3],[11,8],...(template.portals||[]).filter(p=>!template.exit||p.x!==template.exit.x||p.y!==template.exit.y).map(p=>[p.x,p.y]),...(template.exit?[[template.exit.x,template.exit.y]]:[])];
const target=Math.floor((w-2)*(h-2)*.14);let area=0,attempts=0;
while(area<target&&attempts++<240){const rw=2+r(4),rh=2+r(3),x=3+r(w-rw-5),y=3+r(h-rh-5),rect=[x,y,x+rw-1,y+rh-1];
if(reserved.some(([a,b])=>a>=rect[0]-2&&a<=rect[2]+2&&b>=rect[1]-2&&b<=rect[3]+2))continue;
if(walls.some(([a,b,c,d])=>rect[0]<=c+2&&rect[2]>=a-2&&rect[1]<=d+2&&rect[3]>=b-2))continue;
if(area+rw*rh>target+6)continue;
const candidate={...template,walls:[...walls,rect]};if(!connected(matrix(candidate)))continue;walls.push(Object.freeze(rect));area+=rw*rh;
}
return Object.freeze({...template,walls:Object.freeze(walls),generated:true,generationSeed:String(seed),generation:Object.freeze({attempts:Math.min(attempts,240),wallTiles:area,targetWallTiles:target,quality:Quality.analyze(matrix({...template,walls}),[1,1],template.exit?[template.exit.x,template.exit.y]:null)})});}
function generate(template,seed,algorithm='obstacles',profile=null){
if(algorithm==='auto')algorithm=Geometry.ids[hash(`${seed}:${template.id}:algorithm`)%Geometry.ids.length];
if(algorithm==='hybrid-auto')algorithm=Composition.ids[hash(`${seed}:${template.id}:composition`)%Composition.ids.length];
if(algorithm==='obstacles')return obstacles(template,seed);
const reserved=[[1,1],[Math.floor(template.start.x/32),Math.floor(template.start.y/32)],[6,3],[11,8],...(template.portals||[]).filter(p=>!template.exit||p.x!==template.exit.x||p.y!==template.exit.y).map(p=>[p.x,p.y]),...(template.exit?[[template.exit.x,template.exit.y]]:[])];
const refined=algorithm==='multiregion-refined',multi=refined||Multi.ids.includes(algorithm),hybrid=Composition.ids.includes(algorithm);
const streams=label=>random(`${seed}:${template.id}:${refined?'multiregion':algorithm}:${label}`);
let g=multi?Multi.compose(refined?'multiregion':algorithm,template.columns,template.lines,streams,reserved,profile):hybrid?Composition.compose(algorithm,template.columns,template.lines,label=>random(`${seed}:${template.id}:${algorithm}:${label}`),reserved):Geometry.generate(algorithm,template.columns,template.lines,random(`${seed}:${template.id}:${algorithm}`),reserved);
if(refined){g=Quality.refine(g,label=>random(`${seed}:${template.id}:refinement:${label}`),reserved);g.walls=Geometry.rectangles(g.matrix);}
if(!connected(g.matrix))throw Error('Mapa desconectado');
const wallTiles=g.walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);
return Object.freeze({...template,walls:g.walls,generated:true,generationSeed:String(seed),generation:Object.freeze({algorithm,wallTiles,repairs:g.repairs,...(multi&&profile?{theme:profile.id}:{}),...(hybrid?{regions:g.regions,partition:g.partition}:{}),...(multi?{regions:g.regions,gateways:g.gateways}:{}),quality:Quality.analyze(g.matrix,reserved[0],template.exit?[template.exit.x,template.exit.y]:null),...(refined?{refinement:g.refinement}:{}),floorRatio:1-wallTiles/((template.columns-2)*(template.lines-2))})});}
return Object.freeze({generate,matrix,connected,hash,algorithms:Object.freeze(['obstacles',...Geometry.ids]),compositions:Composition.ids,multiregional:Object.freeze([...Multi.ids,'multiregion-refined'])});});
