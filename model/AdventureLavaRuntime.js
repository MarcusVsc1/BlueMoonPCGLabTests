/* Runtime adapter: no replacement inventory, only native offer records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureLavaRuntime=api;})(globalThis,function(){'use strict';
const runs=new WeakMap(), lavaMaps=new WeakSet(), active=s=>s?._bmMode==='adventure'&&s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;
const freezeItem=(id,slot,name,description,bonuses,traits)=>Object.freeze({id,slot,name,description,bonuses:Object.freeze(bonuses),...(traits?{traits:Object.freeze(traits)}:{})});
function item(id,kind,production=false){if(kind==='boots')return freezeItem(id,'boots','Botas antilava','Imunidade à lava enquanto equipadas.',{movementSpeed:5},{lavaImmune:true});if(kind==='wind')return freezeItem(id,'boots','Botas do vento','Mais velocidade; sem imunidade à lava.',{movementSpeed:15});if(kind==='reward')return freezeItem(id,'sword','Lâmina lunar',production?'Uma lâmina encontrada em uma região de lava.':'Recompensa opcional de teste.',{physicalAttack:12,attackSpeed:5});throw Error('Unknown lava offer');}
 function mount(s,environment,{production=false}={}){if(!active(s)||!environment)return false;const run=s._bmAdventure;if(s.map&&environment.plan?.terrains.some(t=>t.mapId===run.mapIndex))lavaMaps.add(s.map);const old=runs.get(run);if(old){if(old.environment!==environment||old.production!==production)throw Error('Lava plan changed during phase');remember(s,old);recordOffers(s);return true;}const byMap=new Map();const add=(id,mapId,cell,kind)=>{const offer=Object.freeze({x:cell.x*32+16,y:cell.y*32+16,item:item(id,kind,production)});if(!byMap.has(mapId))byMap.set(mapId,[]);byMap.get(mapId).push(offer);};if(environment.status==='planned'){const p=environment.plan;if(p.boots)add(p.boots.id,p.boots.mapId,p.boots.cell,'boots');for(const o of environment.testOffers)if(!production)add(o.id,o.mapId,o.cell,o.kind);for(const t of p.terrains)if(t.target&&!production)add('lava-reward:'+t.mapId,t.mapId,t.target.cell,'reward');}for(const a of byMap.values())Object.freeze(a);runs.set(run,{environment,byMap,production,seen:false,drained:new Set(),unlocked:new Set(),mounted:new WeakMap(),devices:new WeakMap(),drainedCells:new WeakMap()});remember(s,runs.get(run));recordOffers(s);return true;}
 function recordOffers(s){for(const offer of offers(s)??[])globalThis.BMAdventureRewardRuntime?.release(s,offer.item.id);}
function offers(s){if(!active(s)||s._bmAdventure.phaseIndex!==0)return null;const v=runs.get(s._bmAdventure);if(v){const a=(v.byMap.get(s._bmAdventure.mapIndex)??[]).filter(o=>!globalThis.BMAdventureFunctionalRewardRuntime?.deferred(s,'boots',o.item.id));return a;}return ['spatial','optional','focus','drain','drain-puzzle','drain-unlock'].includes(new URLSearchParams(globalThis.location?.search||'').get('bmAdventureLava'))?[]:null;}
 function releaseBoots(s,id,position){
  const v=active(s)&&runs.get(s._bmAdventure),mapId=s._bmAdventure?.mapIndex;
  if(!v||v.environment.plan?.boots?.id!==id||v.environment.plan.boots.mapId!==mapId||!position)return false;
  const offers=v.byMap.get(mapId)??[], index=offers.findIndex(o=>o.item.id===id&&o.item.traits?.lavaImmune===true);
  if(index<0)return false;
  const {x,y}=position;
  v.byMap.set(mapId,Object.freeze(offers.map((offer,i)=>i===index?Object.freeze({...offer,x,y}):offer)));
  return true;
 }
function protectedBy(equipped){return Array.isArray(equipped)&&equipped.some(i=>i.slot==='boots'&&i.traits?.lavaImmune===true);}
function status(s){const e=active(s)&&s._bmAdventure.phaseIndex===0&&runs.get(s._bmAdventure)?.environment;return e?{status:e.status,reason:e.reason,maps:e.plan?.terrains.map(t=>({mapId:t.mapId,mode:t.mode,tiles:t.cells.length}))??[],boots:e.plan?.boots??null}:null;}
function current(s){if(!active(s)||s._bmAdventure.phaseIndex!==0)return null;const v=runs.get(s._bmAdventure),id=s._bmAdventure.mapIndex;return v&&s.map&&v.mounted.get(s.map)===id?{v,id,m:v.environment.plan?.mechanisms.find(m=>m.mapId===id)}:null;}
function remember(s,v){if(!s.map)return;const id=s._bmAdventure.mapIndex,t=v.environment.plan?.terrains.find(t=>t.mapId===id);if(!t)return;v.mounted.set(s.map,id);if(v.drained.has(id)){for(const p of t.cells){const tile=s.map.cells?.[p.x]?.[p.y];if(tile?.tipo===5)tile.tipo=0;}v.drainedCells.set(s.map,new Set(t.cells.map(p=>p.x+","+p.y)));}}
function mechanismStatus(s){const a=current(s);if(!a?.m)return null;const {v,id,m}=a;return {...m,drained:v.drained.has(id),unlocked:m.kind==='independent'||v.unlocked.has(id)};}
function drain(s,a){const {v,id}=a;if(v.drained.has(id))return false;const t=v.environment.plan.terrains.find(t=>t.mapId===id),tiles=t.cells.map(p=>s.map.cells?.[p.x]?.[p.y]);if(!tiles.every(t=>t?.tipo===5))throw Error('Lava drain: live terrain diverged');for(const tile of tiles)tile.tipo=0;v.drained.add(id);v.drainedCells.set(s.map,new Set(t.cells.map(p=>p.x+","+p.y)));const device=v.devices.get(s.map);if(device)device.toggled=true;s.assets?.play?.("water");return true;}
 function complete(s,family){const a=current(s);if(!a?.m||a.m.kind!=='puzzle'||a.m.family!==family||veto(s)||a.v.drained.has(a.id)||a.v.unlocked.has(a.id))return false;if(a.m.activation==='on-complete'){const changed=drain(s,a);if(changed)a.v.unlocked.add(a.id);return changed;}
  a.v.unlocked.add(a.id);
  if(a.v.devices.has(s.map))globalThis.BMAdventureRewardRuntime?.release(s,'lava-device:'+a.id,true);
  return true;}
function veto(s){return !s.pc||!(s.pc.vidas>0)||s.paused||s.theEnd>0;}
function step(s){const a=current(s);if(!a?.m?.cell||globalThis.BMAdventureFunctionalRewardRuntime?.bound(s,'lever','lava-device:'+a.id)||veto(s)||a.v.drained.has(a.id)||(a.m.kind==='puzzle'&&!a.v.unlocked.has(a.id)))return false;const {x,y}=a.m.cell,z=s.map.SIZE||32;if(Math.hypot(s.pc.x-(x+.5)*z,s.pc.y-(y+.5)*z)>12)return false;return drain(s,a);}
// The traditional sprite and sword-contact path are reused; its original
// room-wide event is intentionally NOT reused. Existing touch activation stays valid.
 function mountDevice(s,position=null){
  const a=current(s),rewards=globalThis.BMAdventureFunctionalRewardRuntime;
  if(!a?.m?.cell)return false;
  const {v,id,m}=a,map=s.map,rewardId='lava-device:'+id;
  if(v.devices.has(map)||(!position&&rewards?.deferred(s,'lever',rewardId)))return false;
  const z=map.SIZE||32,{x,y}=position??m.pixel??{x:(m.cell.x+.5)*z,y:(m.cell.y+.5)*z};
  const device=s.gamer.criarDispositivoAntiLava(x,y,function(){
    const now=current(s);if(!now||now.v!==v||now.id!==id||s.map!==map||v.devices.get(map)!==this||veto(s)||v.drained.has(id)||(m.kind==='puzzle'&&!v.unlocked.has(id)))return false;
    if(!drain(s,now))return false;
    if(m.family==='barriers')globalThis.BMAdventureBarrierRuntime?.solve(s,this.x,this.y);
    if(rewards?.bound(s,'lever',rewardId))globalThis.BMAdventureRewardRuntime?.acquireOffer(s,rewardId);
   return true;
 },null);
    if(!device||device.props?.subtipo!=='alavanca')throw Error('Lava drain: native device missing');
    if(m.family==='spikes'&&rewards?.bound(s,'lever',rewardId))device._bmAdventureSpikeReward=true;
    device.toggled=v.drained.has(id);v.devices.set(map,device);rewards?.decorate(s,rewardId,device);s.estagio.sprites.push(device);s.incluirInimigos();
   if(!position&&(m.kind==='independent'||v.unlocked.has(id)))globalThis.BMAdventureRewardRuntime?.release(s,rewardId,true);
  return true;
}
 function releaseDevice(s,position){const a=current(s);if(!position||!a?.m?.cell||a.m.kind!=='puzzle'||!['unlock','on-unlock'].includes(a.m.activation)||veto(s))return false;
   const pixel=a.m.pixel;
   if(pixel&&(pixel.x!==position.x||pixel.y!==position.y))return false;
   if(!a.v.devices.has(s.map)&&!mountDevice(s,position))return false;
  a.v.unlocked.add(a.id);return true;
 }
function isDrainedCell(g,s,x,y){return !!(active(s)&&s._bmAdventure.phaseIndex===0&&s.map===g&&g.cells[x]?.[y]?.tipo===0&&runs.get(s._bmAdventure)?.drainedCells.get(g)?.has(x+','+y));}
function draw(s){const m=mechanismStatus(s);if(!m?.cell||m.drained||m.unlocked||!s.ctx)return false;const c=s.ctx,z=s.map.SIZE||32,x=(m.cell.x+.5)*z-s.cameraX,y=(m.cell.y+.5)*z-s.cameraY;c.save();try{c.setTransform(1,0,0,1,0,0);c.font='bold 11px Arial';c.textAlign='center';c.strokeStyle='#18121d';c.lineWidth=3;c.strokeText('Resolva o puzzle',x,y-18);c.fillStyle='#fff1bf';c.fillText('Resolva o puzzle',x,y-18);}finally{c.restore();}return true;}
function blocksNPC(map,tile,actor){return lavaMaps.has(map)&&Number(tile?.tipo)===5&&actor?.props?.tipo==='npc';}
return Object.freeze({mount,mountDevice,isDrainedCell,offers,protectedBy,status,blocksNPC,mechanismStatus,complete,step,draw,releaseBoots,releaseDevice,clearRun:run=>runs.delete(run),clearMap:map=>lavaMaps.delete(map)});});
