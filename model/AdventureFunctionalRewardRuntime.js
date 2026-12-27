/* Material reward adapter. Native puzzles own presentation and terrain. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureFunctionalRewardRuntime=api;})(globalThis,function(root){'use strict';
  const records=new WeakMap(),decorated=new WeakSet();
 const kinds=new Set(['key','boots','lever']),families=new Set(['sokoban','mirrors','mimic','maze','spikes','barriers','projectiles','abyss']);
 const mountedFamilies=new Set(['maze','spikes','barriers','projectiles','abyss']);
 const usesMount=r=>mountedFamilies.has(r?.spec.family);
function active(s){return s?._bmMode==='adventure'&&s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;}
function eligible(family,kind){return families.has(family)&&kinds.has(kind)&&!(['maze','abyss'].includes(family)&&kind==='lever');}
function current(s){const r=active(s)&&records.get(s.map);return r&&r.run===s._bmAdventure&&r.phase===s._bmAdventure.phaseIndex&&r.mapId===s._bmAdventure.mapIndex?r:null;}
// Only an explicit diagnostic request is accepted here. No relocation or generation changes.
 function bindingFor(pkg,mapId,kind=new URLSearchParams(root.location?.search||'').get('bmAdventureFunctionalReward')){
  const D=root.BMAdventureFunctionalDependencies;
  if(D?.directed(pkg))return D.bindings(pkg).find(b=>b.sourceMap===mapId)??null;
 const certifiedKeys=(pkg.keyDoor?.doors??[pkg.keyDoor?.door]).filter(d=>d?.rewardSource),lavaSeed=pkg.environment?.plan?.seed??'';
 if(certifiedKeys.length)kind='key';else if(lavaSeed.endsWith(':lava:reward-optional'))kind='boots';else if(['reward-lever','reward-lever-sokoban','reward-lever-mirrors','reward-lever-mimic','reward-lever-barriers'].some(m=>lavaSeed.endsWith(':lava:'+m)))kind='lever';
 const localReward=pkg.lever?.status==='planned'&&pkg.lever.rewardSource;
 if(localReward)kind='lever';
 if(!kinds.has(kind))return false;
  if(mapId===pkg.graph.entry||mapId===pkg.graph.exit)return false;
 const entries=pkg.puzzleIndex.byMap(mapId);if(entries.length!==1)return false;const e=entries[0];if(!eligible(e.family,kind))return false;
 let target=null,adapter=null;
 if(kind==='key'&&pkg.keyDoor?.status==='planned'){
  const d=(pkg.keyDoor.doors??[pkg.keyDoor.door]).filter(d=>d?.keyMap===mapId&&(!d.rewardSource||d.rewardSource===e.id));if(d.length===1){target={id:d[0].id,mapId:d[0].targetMap};adapter='key';}
 }else if(kind==='boots'&&pkg.environment?.status==='planned'){
  const b=pkg.environment.plan.boots;if(b?.mapId===mapId){target={id:b.id,mapId};adapter='boots';}
 }else if(kind==='lever'){
  // Existing certified local lever OR existing puzzle-linked lava switch.
  const l=pkg.lever?.status==='planned'&&pkg.lever.local;
  if(l?.mapId===mapId&&(!localReward||localReward===e.id)){target={id:'local-lever:'+mapId,mapId};adapter='lever';}
  else if(pkg.environment?.status==='planned'){
   const m=pkg.environment.plan.mechanisms.find(m=>m.mapId===mapId&&m.kind==='puzzle'&&m.family===e.family&&['unlock','on-unlock'].includes(m.activation)&&m.cell&&(!["reward-lever-sokoban","reward-lever-mirrors","reward-lever-mimic","reward-lever-barriers"].some(mode=>lavaSeed.endsWith(':lava:'+mode))||(m.puzzleId===e.id&&m.puzzleMapId===mapId)));
   if(m){target={id:'lava-device:'+mapId,mapId};adapter='lava-device';}
  }
 }
  if(!target||target.mapId===pkg.graph.entry)return false;
  return {sourceId:e.id,family:e.family,kind,targetId:target.id,targetMap:target.mapId,sourceMap:mapId,adapter};
 }
 function prepare(s,pkg,kind){
  if(!active(s)||!pkg||pkg.phaseId!==s._bmAdventure.phaseIndex)return false;
  let binding;try{binding=bindingFor(pkg,s._bmAdventure.mapIndex,kind);}catch(_){return false;}
  if(!binding)return false;
  const {adapter,sourceMap,...spec}=binding,old=current(s);
  if(old)return old.adapter===adapter&&Object.keys(spec).every(k=>old.spec[k]===spec[k]);
    const entry=pkg.puzzleIndex.byId(spec.sourceId);
    const planned=root.BMAdventurePuzzleRewardSpatial.planPosition(pkg.record(sourceMap),entry,{mechanism:spec.kind==='lever'});
    if(!planned)throw Error('Recompensa funcional sem âncora certificada: '+spec.targetId);
    records.set(s.map,{run:s._bmAdventure,phase:s._bmAdventure.phaseIndex,mapId:sourceMap,spec:Object.freeze(spec),adapter,plan:entry.plan,planned,puzzleId:'functional:'+spec.sourceId,ready:false,completed:false,released:false});return true;
}
 function bound(s,kind,id){const r=current(s);return !!(r&&r.spec.kind===kind&&r.spec.targetId===id);}
 function deferred(s,kind,id){return bound(s,kind,id)&&!current(s).released;}
 function replaces(s,family){return current(s)?.spec.family===family;}
 function host(s,kind,id){return bound(s,kind,id)?current(s).spec.family:null;}
 function mark(s,family,item,plan,level=plan?.level){
   root.BMAdventurePuzzleRewardSpatial?.attach(s,item,family,plan);
   root.BMAdventureRewardRuntime?.tagPuzzle(s,family,item,level);
 }
   function position(s,r){
     const site=root.BMAdventurePuzzleRewardSpatial.resolve(s,r.spec.family,r.plan);
     return site?.x===r.planned.x&&site.y===r.planned.y?site:null;
   }
   function anchor(s,family){const r=current(s);return r?.spec.family===family?r.planned:null;}
   function preview(s,family){
     const r=current(s);
     if(r?.spec.family!==family||r.released)return null;
     const site=position(s,r);
     if(!site)return null;
     if(r.adapter==='key')return root.BMAdventureKeyDoorRuntime.previewKey(s,r.spec.targetId,site);
     if(r.adapter==='lever')return root.BMAdventureLeverRuntime.preview(s);
     if(r.adapter==='lava-device')return s.gamer.criarDispositivoAntiLava(site.x,site.y,()=>false,null);
     return {...site,desenhar:ctx=>root.BMAdventureEquipmentMenu.drawOffer(s,ctx,site,'boots')};
   }
   function presentation(s,family,draw){
     const r=current(s);
     if(r?.spec.family===family)r.presentation=draw;
   }
   function drawReward(s,id,ctx,draw){
     const r=current(s);
     return r?.spec.targetId===id&&r.presentation?r.presentation(ctx,draw):draw();
   }
   function decorate(s,id,sprite){
     const r=current(s);
     if(r?.spec.targetId!==id||!r.presentation||decorated.has(sprite))return;
     const draw=sprite.desenhar;
     sprite.desenhar=function(ctx=s.ctx,...args){return drawReward(s,id,ctx,()=>draw.call(this,ctx,...args));};
     decorated.add(sprite);
   }
  const canRelease=s=>s.pc?.vidas>0&&!s.paused&&!root.BMAdventurePhases.transitioning(s);
   function deliver(s,r){
    const site=position(s,r);
    if(!site)return false;
    if(r.adapter==='lever')return root.BMAdventureLeverRuntime?.release(s,site)===true;
    if(r.adapter==='lava-device')return root.BMAdventureLavaRuntime?.releaseDevice(s,site)===true;
   if(r.adapter==='key')return root.BMAdventureKeyDoorRuntime?.releaseKey(s,r.spec.targetId,site)===true;
   if(r.adapter==='boots')return root.BMAdventureLavaRuntime?.releaseBoots(s,r.spec.targetId,site)===true;
   return false;
  }
  function mount(s){
    const r=current(s);
    if(!usesMount(r)||r.released)return false;
    // The native adapters have installed their map state before this hook.
    if(!deliver(s,r))throw Error('Recompensa indisponível na montagem: '+r.spec.targetId);
    r.released=true;
    root.BMAdventureRewardRuntime?.release(s,r.spec.targetId);
    return true;
  }
 function flush(s){
   const r=current(s);
    if(!r?.ready||!canRelease(s))return false;
   if(r.released)return true;
   const P=root.BMAdventurePhases,id=r.puzzleId;
   P.registerPuzzle(s,id,{});
   P.registerFunctionalReward(s,id,r.spec);
   const status=P.functionalRewardStatus(s,id);
   if(!status||status.sourceId!==r.spec.sourceId||status.targetId!==r.spec.targetId)return false;
   P.completePuzzle(s,id);
  const released=P.claimFunctionalReward(s,id,()=>{if(!deliver(s,r))return false;r.released=true;return true;})===true;
   if(released)root.BMAdventureRewardRuntime?.release(s,r.spec.targetId);
  return released;
}
  function noteCompletion(s,family){
    const r=current(s);
    if(r?.spec.family!==family||usesMount(r))return false;
    if(!r.completed){r.completed=true;root.BMAdventureRewardRuntime?.completeTarget(s,r.spec.targetId);}
    return true;
  }
  function complete(s,family){
    if(!noteCompletion(s,family))return false;
    current(s).ready=true;
    return flush(s);
  }
 function status(s){const r=current(s);return r?Object.freeze({...r.spec,adapter:r.adapter,released:r.released}):null;}
     return Object.freeze({eligible,bindingFor,prepare,bound,deferred,mount,replaces,host,mark,anchor,preview,presentation,drawReward,decorate,noteCompletion,complete,flush,status,clearMap:map=>records.delete(map)});});
