/* Native switch adapter. Certified Grid terrain remains the sole physical authority. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(()=>common?require('./AdventureLeverTerrain'):root.BMAdventureLeverTerrain);if(common)module.exports=api;else root.BMAdventureLeverRuntime=api;})(globalThis,function(getTerrain){'use strict';
const mounted=new WeakMap();const active=s=>s?._bmMode==='adventure'&&s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
function actors(s){return [...new Set([s.pc,...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesPoder||[]),...(s.spritesXP||[])])].filter(a=>a&&!s.toRemove?.includes(a));}
// 15M.3.1: what Lyra could already take does not hold the floor. It is moved after the change; an effect holds nothing.
// The middle of a drop decides: a heart is wider than its cell.
const foot=({x,y})=>({x,y,w:12,h:12});
function loose(s){const P=globalThis.BMMimicDungeonRuntime,M=globalThis.BMAdventureMoney,sync=globalThis.CollisionSystem?.sync,sprites=(s.spritesPoder||[]).filter(a=>!a._bmChestLocked&&!s.toRemove?.includes(a)&&(P?.canCollect(s,a)??true));
 return [...sprites.map(a=>({a,box:foot(a),settle(x,y){a.x=x;a.y=y;sync?.call(globalThis.CollisionSystem,a,s.map);}})),
  ...(globalThis.BMAdventureChest?.offers(s)??[]).filter(o=>!o.solid).map(o=>({box:foot(o),settle:o.settle})),
  ...(M?.loose(s)??[]).map(c=>({box:foot(c),coin:true,settle:(x,y)=>M.settle(c,x,y)}))];}
function blockers(s,free){const out=new Set([...free.map(f=>f.a),...(s.spritesXP||[])]);return [...actors(s).filter(a=>!out.has(a)),...(globalThis.BMAdventureChest?.offers(s)??[]).filter(o=>o.solid)];}
/* Each drop over a new hole goes to the nearest safe cell, counted in steps over the floor as it was just before and as it is now: never through
 * a wall. First what Lyra reaches now; if that side has none, what is nearest to the drop, which the next pull gives back. */
function rehome(s,free){const map=s.map,z=map.SIZE||32,T=getTerrain(),holes=T.holes(map),pit=new Set(holes.map(p=>p.x+','+p.y)),walk=(x,y)=>globalThis.BMAdventureNavigation.walkable(map,x,y,'lyra')&&map.cells[x][y].tipo!==5,at=v=>Math.floor(v/z);
 const taken=new Set([...(s.spritesO||[]),...(s.spritesSpike||[]),...(s.spritesTP||[]),...(s.spritesPoder||[]),...(globalThis.BMAdventureChest?.offers(s)??[])].map(o=>at(o.x)+','+at(o.y))),reach=globalThis.BMAdventureMoney.reachable(s);
 const hard=new Set([...(s.spritesO||[]),...(s.spritesSpike||[]),...(s.spritesTP||[])].map(o=>at(o.x)+','+at(o.y))),safe=(x,y)=>[0,2].includes(map.cells[x]?.[y]?.tipo)&&!hard.has(x+','+y)&&walk(x,y);
 for(const f of free.filter(f=>T.occupied(map,holes,[f.box]))){const sx=at(f.box.x),sy=at(f.box.y),seen=new Set([sx+','+sy]),q=[[sx,sy]];
  for(let i=0;i<q.length;i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=q[i][0]+dx,y=q[i][1]+dy,k=x+','+y;if(!seen.has(k)&&(pit.has(k)||walk(x,y))){seen.add(k);q.push([x,y]);}}
  const spots=q.filter(([x,y])=>safe(x,y)),near=spots.filter(p=>reach.has(p.join())),far=[...reach.values()].filter(c=>safe(c.x,c.y)).map(c=>[c.x,c.y]),empty=p=>f.coin||!taken.has(p.join());
  const [x,y]=near.find(empty)??spots.find(empty)??far.find(empty)??near[0]??spots[0]??far[0]??[at(s.pc.x),at(s.pc.y)];
  // Coins may share a cell, each one where it lay in its own.
  const lay=(v,c)=>f.coin?Math.max(-8,Math.min(8,v-(c+.5)*z)):0;if(!f.coin)taken.add(x+','+y);f.settle((x+.5)*z+lay(f.box.x,sx),(y+.5)*z+lay(f.box.y,sy));}}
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
  const free=loose(s);if(!getTerrain().toggle(s.map,blockers(s,free)))return false;rehome(s,free);
    if(rewards?.bound(s,'lever',v.id))globalThis.BMAdventureRewardRuntime?.acquireOffer(s,v.id);
  sprite.toggled=getTerrain().status(s.map).state===1;s.assets.play('switchOn');return true;}
 return Object.freeze({mount,status,tryToggle,reachable,preview,release,clearMap:map=>mounted.delete(map)});});
