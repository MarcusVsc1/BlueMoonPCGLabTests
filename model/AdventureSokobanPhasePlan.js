/* Connect the native board generator to the spatial selector, without scene mutation. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./AdventureRectangularRegion'),require('./AdventurePuzzleSpatialPolicy'),require('./AdventurePuzzleSpatialSelector'),require('./AdventurePuzzleContentValidator'),require('./AdventureSokobanPlan'),require('./AdventureInfluence'),require('./AdventureContentPlacement'));else root.BMAdventureSokobanPhasePlan=Object.freeze({create:opts=>factory(root.BMAdventureRectangularRegion,root.BMAdventurePuzzleSpatialPolicy,root.BMAdventurePuzzleSpatialSelector,root.BMAdventurePuzzleContentValidator,root.BMAdventureSokobanPlan,root.BMAdventureInfluence,root.BMAdventureContentPlacement).create(opts)});})(globalThis,function(R,Policy,S,C,P,I,Placement){
'use strict';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
function reservation(q){const {x,y,w,h}=q.rect,rect={x:x-1,y:y-1,w:w+2,h:h+2},cells=[];for(let yy=rect.y;yy<rect.y+rect.h;yy++)for(let xx=rect.x;xx<rect.x+rect.w;xx++)cells.push({x:xx,y:yy});return {id:'sokoban',rect,border:1,cells,access:{inside:{x:q.door.x,y:q.door.y},outside:q.door.outside,approach:q.door.approach}};}
function create({maps,seed,optionsFor,generateBoard,maxChecks=8,level=1}){if(typeof generateBoard!=='function'||typeof optionsFor!=='function')throw Error('Contrato de integracao Sokoban incompleto');
 const policy=Policy.sokoban,planner=S.create({maps,provider:R,policy}),validate=C.create({optionsFor:map=>[optionsFor(map)]});let boardAttempts=0;const boardFailures=[];
 const chosen=planner.select({seed,maxChecks,validate:({map,candidate,prepared})=>{
  const spatial=validate({map,prepared});if(!spatial.ok)return spatial;
  const r=reservation(candidate),enclosure=P.enclosure(r),generated=generateBoard(prepared.matrix,enclosure,`${seed}:${map.descriptorId}:sokoban:${candidate.tie}`,level);boardAttempts++;
  if(!generated?.plan){boardFailures.push({mapId:map.id,rect:candidate.rect,stats:generated?.stats??null,rejections:generated?.rejections??[]});return {ok:false,reason:'no-certified-board'};}
  const p=generated.plan;if(!P.certify(prepared.matrix,p,{status:'solved',pushes:p.solution}))return {ok:false,reason:'invalid-board-replay'};
  // The descriptor stays open inside the rim until the native installer writes
  // puzzle wall/box tile types. Plan combat against the actual permanent walls.
  const final=prepared.matrix.map(row=>row.slice());for(const q of p.walls)final[q.y][q.x]=6;
  // Reproject the floor-only exclusion after internal walls are inserted.
  // The original open-board mask remains in the committed descriptor for the
  // lifecycle (including walls that become floor on completion).
  const finalPrepared={...prepared,matrix:final,...R.mask(final,candidate,policy.margin,map.anchors)};
  const confirmed=validate({map,prepared:finalPrepared});if(!confirmed.ok)return {...confirmed,reason:'final-board-'+confirmed.reason};
  const opts=optionsFor(map),placement=Placement.plan(final,{...opts,fields:I.structural(final,opts.sources),excludedCells:finalPrepared.excludedCells});
  return {ok:true,components:confirmed.components,results:confirmed.results,placement,board:p,reservation:r,generationStats:generated.stats??null,rejections:generated.rejections??[]};
 }});
 const diagnostics={candidates:planner.candidateCount,tierCounts:planner.tierCounts,attempts:chosen.attempts,boardAttempts,boardFailures};
 if(!chosen.ok)return freeze({status:'refused',reason:chosen.reason,diagnostics});
 const q=chosen.candidate,b=chosen.validation,p=chosen.prepared;
 return freeze({status:'committed',level,mapId:Number(chosen.mapId),tier:chosen.tier,band:chosen.band,rect:q.rect,margin:policy.margin,candidate:q,matrix:p.matrix,edits:p.edits,excludedCells:p.excludedCells,mask:p.all,exteriorFloor:q.exteriorFloor,reservation:b.reservation,boardPlan:b.board,placement:b.placement,content:b.results,generationStats:b.generationStats,rejections:b.rejections,diagnostics});
}
return Object.freeze({create,reservation});});
