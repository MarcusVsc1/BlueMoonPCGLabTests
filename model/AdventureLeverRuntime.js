/* Native switch adapter. Certified Grid terrain remains the sole physical authority. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(()=>common?require('./AdventureLeverTerrain'):root.BMAdventureLeverTerrain);if(common)module.exports=api;else root.BMAdventureLeverRuntime=api;})(globalThis,function(getTerrain){'use strict';
const mounted=new WeakMap();const active=s=>s?._bmMode==='adventure'&&s._bmAdventure?.phaseIndex===0&&s.stageIndex===s._bmAdventure.stageIndex;
function actors(s){return [...new Set([s.pc,...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesPoder||[]),...(s.spritesXP||[])])].filter(a=>a&&!s.toRemove?.includes(a));}
function reachable(map,pc,lever){const z=map.SIZE||32,x=Math.floor(pc.x/z),y=Math.floor(pc.y/z),floor=(x,y)=>map.cells[x]?.[y]?.tipo===0,key=(x,y)=>x+','+y;if(!floor(x,y))return false;const q=[[x,y]],seen=new Set([key(x,y)]);for(let i=0;i<q.length;i++){const [x,y]=q[i];if(x===lever.x&&y===lever.y)return true;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy,k=key(a,b);if(floor(a,b)&&!seen.has(k)){seen.add(k);q.push([a,b]);}}}return false;}
function mount(s,result,pit){if(!active(s)||result?.status!=='planned'||result.local.mapId!==s._bmAdventure.mapIndex)return false;const map=s.map,plan=result.local.plan,prior=mounted.get(map);if(prior){if(prior.run!==s._bmAdventure||prior.plan!==plan)throw Error('Lever runtime: stale map or plan');return false;}
 if(!pit||typeof pit.enableMap!=='function'||typeof pit.isFalling!=='function')throw Error('Lever runtime: native pit adapter missing');
  const sprite=s.gamer.criarAlavanca(plan.lever.x,plan.lever.y,()=>false,[]);if(!sprite||sprite.props?.subtipo!=='alavanca')throw Error('Lever runtime: native switch missing');
  const pixel=result.local.leverPixel;
  if(pixel)Object.assign(sprite,{x:pixel.x,y:pixel.y});
     const id='local-lever:'+plan.mapId;
  const deferred=globalThis.BMAdventureFunctionalRewardRuntime?.deferred(s,'lever',id);
  if(!getTerrain().install(map,plan,[...actors(s),sprite],m=>pit.enableMap(m),deferred))throw Error('Lever runtime: initial footprint occupied');
    sprite._bmAdventureLever=true;
    if(globalThis.BMAdventureFunctionalRewardRuntime?.replaces(s,'spikes'))sprite._bmAdventureSpikeReward=true;
    sprite.toggled=false;
    mounted.set(map,{run:s._bmAdventure,plan,sprite,pit,id,attempts:new WeakSet()});
     if(!deferred){
     release(s);
     globalThis.BMAdventureRewardRuntime?.release(s,id,true);
  }return true;}
 function preview(s){const v=active(s)&&mounted.get(s.map);return v?.run===s._bmAdventure?v.sprite:null;}
 function release(s,position){
  const v=active(s)&&mounted.get(s.map);if(!v||v.run!==s._bmAdventure)return false;
  if(position&&(v.sprite.x!==position.x||v.sprite.y!==position.y))return false;
  if(!s.estagio.sprites.includes(v.sprite)){
   globalThis.BMAdventureFunctionalRewardRuntime?.decorate(s,v.id,v.sprite);
   s.estagio.sprites.push(v.sprite);s.incluirInimigos();
  }
  return true;
 }
function status(s){const v=active(s)&&mounted.get(s.map);return v&&v.run===s._bmAdventure?{...getTerrain().status(s.map),mapId:v.plan.mapId,lever:{...v.plan.lever}}:null;}
  function tryToggle(s,sprite,sword){const v=active(s)&&mounted.get(s.map),rewards=globalThis.BMAdventureFunctionalRewardRuntime;if(!v||v.run!==s._bmAdventure||rewards?.deferred(s,'lever',v.id)||sprite!==v.sprite||!sword||typeof sword!=='object'||sword.props?.modelo!=='espada'||v.attempts.has(sword))return false;v.attempts.add(sword);if(!(s.pc?.vidas>0)||v.pit.isFalling(s.pc)||!reachable(s.map,s.pc,v.plan.lever))return false;
  if(!getTerrain().toggle(s.map,actors(s)))return false;
    if(rewards?.bound(s,'lever',v.id))globalThis.BMAdventureRewardRuntime?.acquireOffer(s,v.id);
  sprite.toggled=getTerrain().status(s.map).state===1;s.assets.play('switchOn');return true;}
 return Object.freeze({mount,status,tryToggle,reachable,preview,release,clearMap:map=>mounted.delete(map)});});
