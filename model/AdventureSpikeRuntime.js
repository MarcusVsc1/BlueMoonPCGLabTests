/* Native sprites + native virtual tick; no terrain changes or separate clock. */
(function(root,f){const a=f(root);if(typeof module==='object'&&module.exports)module.exports=a;else root.BMAdventureSpikeRuntime=a;})(globalThis,function(root){'use strict';
const T=typeof module==='object'&&module.exports?require('./AdventureSpikeTiming'):root.BMAdventureSpikeTiming,P=typeof module==='object'&&module.exports?require('./AdventureSpikePatterns'):root.BMAdventureSpikePatterns,D=typeof module==='object'&&module.exports?require('./AdventureSpikeDamage'):root.BMAdventureSpikeDamage;
const records=new WeakMap(),key=p=>`${p.x},${p.y}`,query=()=>new URLSearchParams(root.location?.search||'');
function config(){const q=query();if(q.get('bmAdventurePuzzle')!=='spikes')return null;const level=Number(q.get('bmAdventureSpikeLevel')||1),model=q.get('bmAdventureSpikeModel')||(level<3?'cross':'full');if(!P.eligible(model,level))throw Error('Modelo/nivel de espinhos invalido');return {level,model};}
function record(s){const r=s?._bmAdventure&&s.map?records.get(s.map):null;return r?.scene===s&&r.stage===s.estagio&&r.stageIndex===s.stageIndex&&r.run===s._bmAdventure?r:null;}
function tick(s,r){return Math.max(0,(s._bmSpikeTick??0)-r.originTick);}
function sync(s){const r=record(s);if(!r)return false;const active=T.activeAt(r.plan.layout.timing,tick(s,r));for(const e of r.spikes)e.toggled=active.includes(e._bmAdventureSpikeGroup);return true;}
function mount(s,p){if(!s?._bmAdventure||!s.map||!s.estagio||p?.status!=='planned'||p.kind!=='spikes'||p.mapId!==s._bmAdventure.mapIndex)throw Error('Plano de espinhos incompatível');const previous=records.get(s.map);if(previous){if(record(s)!==previous||previous.plan!==p)throw Error('Montagem divergente');return previous;}
 const {layout:L,rect:r}=p,map=s.map,stage=s.estagio;const timing=L.timing;if(L.rawDamage!==D.raw(p.level,p.difficulty)||!timing?.cycleTicks||!L.spikes.length||new Set(L.spikes.map(key)).size!==L.spikes.length)throw Error('Layout invalido');
 for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)if(map.cells[x]?.[y]?.tipo!==0||p.matrix[y]?.[x]!==0)throw Error('Piso de espinhos divergente');
 if(L.spikes.some(v=>v.x<r.x||v.x>=r.x+r.w||v.y<r.y||v.y>=r.y+r.h||!L.groups.includes(v.group)))throw Error('Grupo de espinhos invalido');
 const room={cells:[{x:r.x,y:r.y}],roomWidth:r.w,roomHeight:r.h},rec={scene:s,run:s._bmAdventure,map,stage,stageIndex:s.stageIndex,plan:p,originTick:s._bmSpikeTick??0,room,spikes:[],item:null,completed:false};
 for(const v of L.spikes){const e=s.gamer.criarEspinho(v.x,v.y,0,timing.periodTicks??timing.cycleTicks);e._bmSpikeRoom=room;e._bmAdventureSpikeGroup=v.group;e._bmAdventureSpikeDamage=L.rawDamage;e.comportar=function(){if(record(s)===rec)this.toggled=T.activeAt(timing,tick(s,rec)).includes(v.group);};rec.spikes.push(e);}
  const rewards=root.BMAdventureFunctionalRewardRuntime;
  if(!rewards?.replaces(s,'spikes')){
    rec.items=root.BMAdventureRewardRuntime?.createPuzzleItems(s,'spikes',Math.floor(L.rewardPixel.x/32),Math.floor(L.rewardPixel.y/32),p.level)??[s.gamer.criarPoder('heart',Math.floor(L.rewardPixel.x/32),Math.floor(L.rewardPixel.y/32))];
   if(!rec.items.length||rec.items.some(item=>!item))throw Error('Recompensa indisponivel');
   for(const item of rec.items){Object.assign(item,L.rewardPixel);rewards?.mark(s,'spikes',item,p);}
   rec.item=rec.items[0];
 }
  records.set(map,rec);sync(s);stage.sprites.push(...rec.spikes);
  if(rec.items)stage.sprites.push(...rec.items);
  s.incluirInimigos();return rec;
}
 function collect(s,item){const r=record(s);if(!r?.item||r.completed||!(r.items??[r.item]).includes(item))return false;r.completed=true;return true;}
function draw(s){const r=record(s);if(!r||!s.ctx||root.BMAdventureCavernRuntime?.holds(s))return false;const img=s.assets.img('adventureSpikeFloor');if(!img||img.complete===false||img.naturalWidth<48||img.naturalHeight<(r.plan.model==='rings-alternating'?192:144))return false;const c=s.ctx;c.save();try{c.globalAlpha=1;c.imageSmoothingEnabled=false;const L=r.plan.layout;const groups=new Map(L.spikes.map(p=>[key(p),p.group]));const tiles=P.cells(r.plan.rect);for(const p of tiles){const g=groups.get(key(p));const row=L.groups.length===1?((p.x-r.plan.rect.x+p.y-r.plan.rect.y)%2?96:48):g===undefined?144:g%2?96:48;c.drawImage(img,0,row,48,48,p.x*32-s.cameraX,p.y*32-s.cameraY,32,32);}}finally{c.restore();}return true;}
function status(s){const r=record(s);return r?{model:r.plan.model,level:r.plan.level,rect:{...r.plan.rect},rawDamage:r.plan.layout.rawDamage,cycleTick:tick(s,r)%r.plan.layout.timing.cycleTicks,active:T.activeAt(r.plan.layout.timing,tick(s,r)),completed:r.completed,spikes:r.spikes.length}:null;}
function reward(s){const r=record(s);return r?{items:r.items??[],rect:r.plan.rect}:null;}
function damage(s,spike){const r=record(s);return r&&r.spikes.includes(spike)?r.plan.layout.rawDamage:null;}
   return Object.freeze({config,record,mount,sync,collect,draw,status,damage,reward});});
