/* Recompensas de habilidades por instância, pertencentes à partida. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureSkills'):root.BMAdventureSkills);if(common)module.exports=api;else root.BMAdventureSkillRewards=api;})(globalThis,function(skills){
 'use strict';
 const sessions=new WeakMap();
 const demos=Object.freeze([{id:'demo-skill-1',x:288,y:80},{id:'demo-skill-2',x:288,y:304},{id:'demo-skill-3',x:80,y:192},{id:'demo-skill-4',x:496,y:192}].map(Object.freeze));
 const query=typeof location!=='undefined'?new URLSearchParams(location.search):new URLSearchParams();
 const active=skills.active;
 function state(scene){if(!active(scene))return null;const run=scene._bmAdventure;if(!sessions.has(run))sessions.set(run,{offers:new Map(),claimed:new Set(),puzzles:new Map(),near:null,demo:query.get('bmAdventureChoices')==='demo'});return sessions.get(run);}
 function enableDemo(scene){const s=state(scene);if(!s)return false;s.demo=true;return true;}
 function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
 function drawIds(scene,id,seed){const levels=new Map(skills.snapshot(scene).map(d=>[d.id,d.level]));const eligible=skills.catalog.filter(d=>(levels.get(d.id)||0)<skills.MAX_LEVEL).map(d=>d.id);let n=hash(`${seed}:${id}`);const random=()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
  // A mesma instância fixa as opções no primeiro acesso, inclusive após cancelar.
  for(let i=eligible.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[eligible[i],eligible[j]]=[eligible[j],eligible[i]];}
  const chosen=eligible.slice(0,3);const fresh=eligible.find(k=>!levels.has(k));if(fresh&&!chosen.some(k=>!levels.has(k)))chosen[chosen.length-1]=fresh;return chosen;}
 const canChoosePuzzle=(scene,item)=>globalThis.BMAdventureRewardRuntime?.canChooseSkill(scene,item)===true;
 function request(scene,id,seed=scene?._bmAdventure?.seed??query.get('seed')??2026){
  const s=state(scene);
  if(!s||typeof id!=='string'||!id||s.claimed.has(id))return null;
  if(id.startsWith('puzzle-skill:')&&!canChoosePuzzle(scene,s.puzzles.get(id)))return null;
  if(!s.offers.has(id))s.offers.set(id,Object.freeze({id,run:scene._bmAdventure,ids:Object.freeze(drawIds(scene,id,seed))}));
  return s.offers.get(id);
 }
 function options(scene,offer){
  const s=state(scene);
  if(!s||!offer||offer.run!==scene._bmAdventure||s.offers.get(offer.id)!==offer||s.claimed.has(offer.id))return [];
  const item=s.puzzles.get(offer.id);
  if(item&&!canChoosePuzzle(scene,item))return [];
  const levels=new Map(skills.snapshot(scene).map(d=>[d.id,d.level]));
  return offer.ids.map(id=>{const d=skills.catalog.find(x=>x.id===id),level=levels.get(id)||0;return {...d,level,nextLevel:level+1,current:level?d.levels[level-1]:null,next:d.levels[level],maxLevel:skills.MAX_LEVEL};}).filter(d=>d.next);
 }
 function claim(scene,offer,id){
  const s=state(scene);
  if(!s||!options(scene,offer).some(d=>d.id===id))return false;
  if(!skills.acquire(scene,id))return false;
  s.claimed.add(offer.id);
  const item=s.puzzles.get(offer.id);
  if(item)scene.bmConsumeImmediatePower(item);
  return true;
 }
 function available(scene){const s=state(scene);if(!s?.demo||!skills.catalog.some(d=>(skills.snapshot(scene).find(k=>k.id===d.id)?.level||0)<skills.MAX_LEVEL))return [];return demos.filter(d=>!s.claimed.has(d.id)&&(!s.offers.has(d.id)||options(scene,s.offers.get(d.id)).length));}
 const puzzleContact=(scene,item)=>item?.props?.skillRewardId&&!item._bmChestLocked&&item.colidiuCom(scene.pc)&&canChoosePuzzle(scene,item);
 function nearby(scene){const s=state(scene);if(!s||!scene.pc)return null;
  const hit=available(scene).find(d=>Math.hypot(scene.pc.x-d.x,scene.pc.y-d.y)<=18) ??
   scene.spritesPoder?.find(item=>puzzleContact(scene,item));
  if(!hit){s.near=null;return null;}
  return s.near===(hit.props?.skillRewardId??hit.id)?null:hit;}
 function begin(scene,marker){const s=state(scene);if(!s)return null;
  const id=marker?.props?.skillRewardId??marker?.id;
  if(puzzleContact(scene,marker))s.puzzles.set(id,marker);
  else if(!available(scene).includes(marker))return null;
  s.near=id;return request(scene,id);}
 return Object.freeze({active,enableDemo,request,options,claim,available,nearby,begin});
});
