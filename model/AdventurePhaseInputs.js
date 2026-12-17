/* Declarative inputs for Adventure puzzle planning; independent of the live scene. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./AdventureMapGenerator'),require('./AdventureSpatialContract'),require('./AdventureEnemyBudget'));
 else root.BMAdventurePhaseInputs=factory(root.BMAdventureMapGenerator,root.BMAdventureSpatialContract,root.BMAdventureEnemyBudget);
})(globalThis,function(G,Spatial,Budget){'use strict';
 // Keep distinct projections. Passage certificates need portal destinations and
 // legacy passage sources intentionally alias the same points array.
 function maps({nodes,seed,spatialLayout,eligible,descriptorFor,entryId=null,projection='corner'}){
  if(projection!=='corner'&&projection!=='passage')throw Error('Projecao de fase invalida');
  const out=[];
  for(const n of nodes){
   if(n.id===entryId||n.role==='entry'||!eligible(n))continue;
   const d=descriptorFor(n.id),passage=projection==='passage';
   const start=passage?{x:Math.floor(d.start.x/32),y:Math.floor(d.start.y/32)}:Spatial.tile(d.start);
   const portals=passage?d.portals.map(p=>({...p})):d.portals.map(({x,y})=>({x,y}));
   const points=passage?portals.map(({x,y})=>({x,y})):portals;
   const sources=d.spatial?Spatial.sources(d):passage?{entries:points,portals:points,exits:[]}:{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};
   if(!passage&&!sources.entries.length)sources.entries.push(start);
   out.push({id:n.id,descriptorId:d.id,seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...points],protectedAnchors:spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources,...(passage?{portals}:{})});
  }
  return out;
 }
 // Only data is captured here; callers reconstruct the lookup locally. Budget
 // computation remains lazy and uses the existing deterministic implementation.
 function placementConfig({seed,budgetMode,difficulty,retryPlacement}){return {seed,budgetMode,difficulty,retryPlacement};}
 function optionsFor(config){const {seed,budgetMode,difficulty,retryPlacement}=config;return map=>({seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement,encounter:budgetMode==='fixed'?null:Budget.plan({seed,id:map.descriptorId,role:map.role,size:map.size,difficulty,profile:budgetMode==='tactical'?'tactical':budgetMode==='expanded'?'expanded':'classic'})});}
 function actorBody(pc){return {w:pc.w,h:pc.h,standardSpd:pc.standardSpd||135,collisionBox:{...pc.collisionBox},hurtBox:{...pc.hurtBox}};}
 return Object.freeze({maps,placementConfig,optionsFor,actorBody});
});
