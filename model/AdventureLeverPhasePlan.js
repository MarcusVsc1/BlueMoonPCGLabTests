/* Directed local lever: no changes to native placement or the phase package. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(()=>c?require('./AdventureLocalObstaclePlan'):root.BMAdventureLocalObstaclePlan,()=>c?require('./AdventurePhaseTopology'):root.BMAdventurePhaseTopology,()=>c?require('./AdventureObstacleComposition'):root.BMAdventureObstacleComposition,()=>c?require('./AdventurePuzzleRewardSpatial'):root.BMAdventurePuzzleRewardSpatial);if(c)module.exports=api;else root.BMAdventureLeverPhasePlan=api;})(globalThis,function(getLocal,getTopology,getComposition,getRewardSpatial){'use strict';
const key=p=>`${p.x},${p.y}`,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ck=(v,m)=>{if(!v)throw Error('Lever phase: '+m);};
function reservedCells(m){const matrix=m.permanentMatrix,sites=[...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])],out=new Map();for(const p of sites){ck(Number.isInteger(p.x)&&Number.isInteger(p.y)&&matrix[p.y]?.[p.x]===0,'invalid content position');for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const q={x:p.x+dx,y:p.y+dy};if(matrix[q.y]?.[q.x]===0)out.set(key(q),q);}}return [...out.values()].sort((a,b)=>a.y-b.y||a.x-b.x);}
function input(m,seed){return {...getLocal().fromMap(m,`${seed}:${m.mapId}`),reservedCells:reservedCells(m)};}
 function create(pkg,mode="local",sourceId){if(mode!=="local")return rewardCreate(pkg,mode,sourceId);ck(pkg?.puzzles?.registry&&Array.isArray(pkg.maps)&&typeof pkg.seed==='string','native package required');ck(!pkg.environment&&!pkg.keyDoor,'first model does not compose with environmental or key/door overlays');const entries=pkg.puzzles.registry.entries,used=new Set(entries.map(e=>e.mapId)),top=getTopology().validateRegistry(pkg.graph,pkg.maps,entries),attempts=[];let chosen=null;
 for(const m of [...pkg.maps].sort((a,b)=>a.mapId-b.mapId)){const id=m.mapId;if(id===pkg.graph.entry||id===pkg.graph.exit||used.has(id)){attempts.push({mapId:id,status:'skipped',reason:used.has(id)?'puzzle-reserved':'phase-endpoint'});continue;}if(!m.descriptor.spatial||m.descriptor.portals.some(p=>p.phase)){attempts.push({mapId:id,status:'skipped',reason:'missing-spatial-contract'});continue;}const raw=input(m,pkg.seed),bare=getLocal().create({...raw,reservedCells:[]}),local=getLocal().create(raw);const row={mapId:id,status:local.status,reason:local.reason??null,bareStatus:bare.status,reservedTiles:raw.reservedCells.length};if(local.status==='planned'){const joint=getComposition().compose(top,entries,null,local);if(!joint.valid){row.status='refused';row.reason='joint-certificate-rejected';row.issues=joint.issues;}else if(!chosen){chosen={local,joint};}}attempts.push(row);}
 return {status:chosen?'planned':'refused',reason:chosen?null:'no-certified-lever-map',seed:pkg.seed,local:chosen?.local??null,joint:chosen?.joint??null,attempts};}
function validate(pkg,result,mode="local"){ck(same(create(pkg,mode),result),'certificate/replay mismatch');return true;}
// Directed reward-only extension. The original local and natural modes are unchanged.
const rewardModes=Object.freeze(['reward-local-sokoban','reward-local-mirrors','reward-local-mimic','reward-local-spikes','reward-local-barriers']);
function rewardInput(m,seed,e){
  const raw=getLocal().fromMap(m,`${seed}:${m.mapId}`),rect=e.plan?.rect;
  // The Sokoban lever is released only after the board dissolves. Its interior
  // and margin remain reserved against both hole groups and their islands.
  if(e.family==='sokoban')raw.matrix=m.matrix;
  const mat=raw.matrix;
 if(!Array.isArray(mat)||mat.length<5||mat.length>128||!Array.isArray(mat[0])||mat[0].length<5||mat[0].length>128)return null;
 const h=mat.length,w=mat[0].length;
 if(!rect||![rect.x,rect.y,rect.w,rect.h].every(Number.isInteger)||rect.x<0||rect.y<0||rect.w<1||rect.h<1||rect.x+rect.w>w||rect.y+rect.h>h)return null;
 if(!mat.every((row,y)=>Array.isArray(row)&&row.length===w&&row.every((v,x)=>(v===0||v===6)&&((x>0&&y>0&&x<w-1&&y<h-1)||v===6))))return null;
 const floor=q=>Number.isInteger(q?.x)&&Number.isInteger(q?.y)&&mat[q.y]?.[q.x]===0;
 if(raw.portals.length<3||raw.portals.length>12||![...raw.portals,...raw.anchors].every(floor))return null;
 for(const p of [...raw.portals,...raw.anchors])for(let y=Math.max(1,p.y-1);y<=Math.min(h-2,p.y+1);y++)for(let x=Math.max(1,p.x-1);x<=Math.min(w-2,p.x+1);x++)if(mat[y][x]!==0)return null;
 const content=[...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])];
 if(!content.every(floor))return null;
 const out=new Map(reservedCells(m).map(q=>[key(q),q]));
 // Reserve every permanent floor tile in the puzzle and its one-cell buffer.
 // The local geometry certificate forbids both shells AND either isolated portal
 // island from touching any reserved tile. The margin also protects a Sokoban
 // wall that becomes floor on completion, and the puzzle entrance.
 for(let y=Math.max(0,rect.y-1);y<Math.min(h,rect.y+rect.h+1);y++)for(let x=Math.max(0,rect.x-1);x<Math.min(w,rect.x+rect.w+1);x++)if(mat[y][x]===0)out.set(key({x,y}),{x,y});
 const reservation={...raw,reservedCells:[...out.values()].sort((a,b)=>a.y-b.y||a.x-b.x)};
 if(!reservation.reservedCells.every(floor))return null;
  const position=getRewardSpatial().planPosition(m,e,{mechanism:true});
  if(!position||!floor(position.cell))return null;
  const {x,y,cell:leverSite}=position;
  return {...reservation,leverSite,leverPixel:{x,y}};
}
function rewardOutside(q,r){return q.x<r.x-1||q.x>=r.x+r.w+1||q.y<r.y-1||q.y>=r.y+r.h+1;}
function rewardCreate(pkg,mode,sourceId){
 ck(rewardModes.includes(mode),'reward mode');ck(pkg?.puzzles?.registry&&Array.isArray(pkg.maps)&&typeof pkg.seed==='string','native package required');ck(!pkg.environment&&!pkg.keyDoor,'reward local lever requires isolated obstacle family');
 const entries=pkg.puzzles.registry.entries,top=getTopology().validateRegistry(pkg.graph,pkg.maps,entries),family=mode.slice('reward-local-'.length),attempts=[];let chosen=null;
 for(const m of [...pkg.maps].sort((a,b)=>a.mapId-b.mapId)){
  const id=m.mapId,e=entries.find(e=>e.mapId===id&&e.family===family&&(!sourceId||e.id===sourceId));
  if(!e||id===pkg.graph.entry||id===pkg.graph.exit||entries.filter(v=>v.mapId===id).length!==1){attempts.push({mapId:id,status:'skipped',reason:'no-eligible-reward-source'});continue;}
  if(!m.descriptor?.spatial||!Array.isArray(m.descriptor.spatial.anchors)||!Array.isArray(m.descriptor.portals)||m.descriptor.portals.some(p=>p.phase)){attempts.push({mapId:id,status:'skipped',reason:'missing-spatial-contract'});continue;}
  const raw=rewardInput(m,pkg.seed,e);if(!raw){attempts.push({mapId:id,status:'refused',reason:'incompatible-puzzle-geometry'});continue;}
  const local=getLocal().create(raw),row={mapId:id,status:local.status,reason:local.reason??null,reservedTiles:raw.reservedCells.length};
  if(local.status==='planned'){
    const {lever,groups}=local.plan;
    const holes=groups.flatMap(g=>g.cells);
   // Even a presently solid tile inside the puzzle may become floor later.
   // Keep the entire mutable rectangle outside either geometric enclosure,
   // not merely its current floor cells outside the actual hole set.
   const r=e.plan.rect,clearEnclosures=local.plan.groups.every(g=>{const p=raw.portals.find(q=>q.target===g.target);const dx=Math.max(r.x-p.x,0,p.x-(r.x+r.w-1)),dy=Math.max(r.y-p.y,0,p.y-(r.y+r.h-1));return Math.max(dx,dy)>g.radius;});
     const leverFits=key(lever)===key(raw.leverSite);
    if(!clearEnclosures||!leverFits||!holes.every(q=>rewardOutside(q,e.plan.rect)&&m.matrix[q.y]?.[q.x]===0)){row.status='refused';row.reason='puzzle-footprint-conflict';}
   else{
    // The selected source is a corner puzzle, not a passage split. Only its
    // already-protected map reservation is relaxed in the existing joint proof.
    // The first local solution may initially close the only route from the
    // phase entry. Try the two orientations of that same certified geometry.
    // Re-certify the reversed orientation rather than editing its witness.
    let reason='joint-certificate-rejected';
    for(let orientation=0;orientation<2;orientation++){
     const plan=orientation?{...local.plan,groups:[...local.plan.groups].reverse()}:local.plan;
     const certificate=orientation?getLocal().certify(raw,plan):local.certificate;
     const candidate={...local,plan,certificate,...(raw.leverPixel?{leverPixel:raw.leverPixel}:{})};
     const joint=getComposition().compose(top,entries.filter(v=>v.id!==e.id),null,candidate),impact=joint.leverImpact[0];
     if(!joint.valid){row.issues=joint.issues;continue;}
     if(!impact?.complete||!impact.withoutToggleReachable.includes(id)){reason='reward-source-behind-own-lever';continue;}
     if(!chosen)chosen={local:candidate,joint,rewardSource:e.id};row.orientation=orientation;row.issues=[];reason=null;break;
    }
    if(reason){row.status='refused';row.reason=reason;}

   }
  }
  attempts.push(row);
 }
 return {status:chosen?'planned':'refused',reason:chosen?null:'no-certified-reward-lever-map',seed:pkg.seed,mode,local:chosen?.local??null,joint:chosen?.joint??null,rewardSource:chosen?.rewardSource??null,attempts};
}

return Object.freeze({create,validate,input,reservedCells,rewardModes});});
