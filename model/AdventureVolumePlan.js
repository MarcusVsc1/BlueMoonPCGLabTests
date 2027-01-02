/* BM_VOLUMES_V1 — last additive step of the phase plan (cfg.volumes): solid bases of the decoration. Puzzles, lava, arena,
 * rewards and portals are already final and protected; the maps of the package are never edited. The step can be replayed,
 * which is how the receiver certifies it. Published views overlay the bases and the few enemies that had to step aside. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(n=>common?require('./'+n):root['BM'+n]);if(common)module.exports=api;else root.BMAdventureVolumePlan=api;})(globalThis,function(get){'use strict';
function append(pkg,cfg){
 if(!cfg.volumes)return pkg;const D=get('AdventureDecorationPlan'),L=get('AdventureLavaPhasePlan');
 // Compositions with a quota per phase: the maps take their turn in an order of the seed, so that none is favoured.
 const K=get('AdventureDecorationCatalog'),themeId=cfg.theme??K.FIRST,C=K.get(themeId),quota={...C?.compositions.phaseLimits},rng=get('AdventureDecorationSolver').random(`decoration:${pkg.seed}:${pkg.phaseId}:turns`),done=new Map();
 const compose=m=>{const matrix=m.matrix.map(r=>r.slice()),composed=D.compose({seed:pkg.seed,phaseId:pkg.phaseId,themeId,mapId:m.mapId,matrix:pkg.environment?L.overlay(matrix,pkg.environment,m.mapId):matrix,descriptor:m.descriptor,placement:m.placement,arena:pkg.arena,environment:pkg.environment,lever:pkg.lever,keyDoor:pkg.keyDoor},{density:cfg.volumes,without:Object.keys(quota).filter(k=>quota[k]<1)});
  for(const r of composed.regions)if(quota[r.kind])quota[r.kind]--;return composed;};
 for(const [m] of pkg.maps.map(m=>[m,rng()]).sort((p,q)=>p[1]-q[1]))done.set(m,compose(m));
 const maps=pkg.maps.map(m=>done.get(m));
 return Object.freeze({...pkg,volumes:Object.freeze({density:cfg.volumes,maps:Object.freeze(maps)})});
}
const at=(pkg,id)=>pkg.volumes?.maps.find(v=>v.mapId===id)??null;
function overlay(matrix,volumes){for(const p of (volumes?.items??[]).flatMap(get('AdventureDecorationPlan').footprint))matrix[p.y][p.x]=get('AdventureArchitecture').BASE;return matrix;}
// Moved enemies keep identity, order and budget: only the cell changes, in the plan and in its recipe alike.
function relocated(record,volumes){
 if(!volumes?.moves.length)return record;const to=new Map(volumes.moves.map(m=>[m.from.x+','+m.from.y,m.to]));
 const shift=part=>part&&Object.freeze({...part,enemies:Object.freeze(part.enemies.map(e=>{const p=to.get(e.x+','+e.y);return p?Object.freeze({...e,x:p.x,y:p.y}):e;}))});
 return Object.freeze({...record,placement:shift(record.placement),encounter:shift(record.encounter)});
}
return Object.freeze({append,at,overlay,relocated});});
