/* 4A: native combat, orthogonal to the certified barrier state graph. */
(function(root){'use strict';
const lastClear=new WeakMap(), installed=new WeakSet(), key=(x,y)=>`${x},${y}`;
const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
const pools={2:['diabinho','caveira'],3:['diabinho','caveira'],4:['caveira','ogro']};
function hash(seed){let h=2166136261;for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function plan(layout,level,seed){
 const wanted=level===1?0:level===2?1:2;
 if(!wanted)return {wanted,specs:[]};if(!pools[level])throw Error('Invalid barrier combat level');
 const special=[...layout.terminals,...layout.switches,...(layout.explorationReward?[layout.explorationReward.cell]:[])];
 const forbidden=new Set([...layout.walls,...layout.barriers,...special].map(p=>key(p[0],p[1])));
 const free=new Set();for(let y=0;y<layout.h;y++)for(let x=0;x<layout.w;x++)if(!forbidden.has(key(x,y))&&layout.terminals.every(t=>dist(t,[x,y])>=2))free.add(key(x,y));
 const zones=[],seen=new Set();for(const k of free){if(seen.has(k))continue;const q=[k];seen.add(k);for(let i=0;i<q.length;i++){const [x,y]=q[i].split(',').map(Number);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const v=key(x+dx,y+dy);if(free.has(v)&&!seen.has(v)){seen.add(v);q.push(v);}}}if(q.length>=2)zones.push(q);}
 const candidates=zones.flatMap(zone=>zone.map(k=>({cell:k.split(',').map(Number),zone}))).filter(c=>special.every(t=>dist(t,c.cell)>=2));
 candidates.sort((a,b)=>{const score=c=>Math.min(...layout.terminals.map(t=>dist(t,c.cell)))*100+Math.min(c.zone.length,20)+hash(`${seed}:${c.cell}`)%80/100;return score(b)-score(a)||a.cell[0]-b.cell[0]||a.cell[1]-b.cell[1];});
 const specs=[];for(const c of candidates){if(specs.some(s=>dist(s.cell,c.cell)<3))continue;const pool=pools[level];specs.push({cell:c.cell,zone:c.zone.slice(),type:pool[hash(`${seed}:type:${c.cell}`)%pool.length]});if(specs.length===wanted)break;}
 return {wanted,specs};
}
function enabled(){return root.BarrierPuzzlePolicy?root.BarrierPuzzlePolicy.config().combat:new URLSearchParams(root.location?.search||'').get('bmBarrierCombat')==='1';}
// Preserve native movement/aggro. Remember the approach to a gate only as
// a tie-breaker when an enemy needs to be displaced by an activation.
function install(C){if(installed.has(C))return;const native=C.move;
 C.move=function(e,dt,...args){const map=e.scene?.map;if(map&&e.props?.tipo==='npc'){
  const b=C.box(e);for(const r of root.BarrierPuzzleRuntime.regions(map)){
   if(b.x<r.x*r.z||b.x>=(r.x+r.state.w)*r.z||b.y<r.y*r.z||b.y>=(r.y+r.state.h)*r.z)continue;
   if(!r.state.barriers.some(g=>C.overlaps(b,root.BarrierPuzzleRuntime.box(r,g),false)))lastClear.set(e,{r,x:b.x,y:b.y});break;
  }
 }return native.call(this,e,dt,...args);};installed.add(C);
}
// Pure planning: no sprite or circuit mutation until every displacement fits.
function prepare(r,C,closing){
 if(!closing.length)return [];
 const R=root.BarrierPuzzleRuntime,z=r.z,map=r.map,scene=r.scene,gateBoxes=closing.map(g=>R.box(r,g));
 const touches=b=>gateBoxes.some(g=>C.overlaps(b,g,false));
 const live=(scene.spritesE||[]).filter(e=>e&&e.vidas>0&&!scene.toRemove?.includes(e));
 const pc=scene.pc;if(pc&&pc.vidas!==0&&touches(C.box(pc)))return null;
 const moving=live.filter(e=>touches(C.box(e)));if(!moving.length)return [];
 const fixed=[pc,...live.filter(e=>!moving.includes(e))].filter(Boolean).map(e=>C.box(e));
 const n=C.bounds(map),minX=Math.max(0,r.x-1),minY=Math.max(0,r.y-1),maxX=Math.min(n.w-1,r.x+r.state.w),maxY=Math.min(n.h-1,r.y+r.state.h);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 // A swept AABB along each cardinal segment must fit the *old* floor.
 // Do not use flight privileges to relocate through walls or pits.
 function candidates(e){const b=C.box(e),ox=b.x-e.x,oy=b.y-e.y,ground={...e,atravessa:0};
  const fits=(box)=>{for(let x=Math.floor((box.x-box.w/2+C.eps)/z);x<=Math.floor((box.x+box.w/2-C.eps)/z);x++)for(let y=Math.floor((box.y-box.h/2+C.eps)/z);y<=Math.floor((box.y+box.h/2-C.eps)/z);y++){
   if(x<minX||x>maxX||y<minY||y>maxY||C.solid(map,x,y,ground))return false;
   const tile=C.tile(map,x,y);if(!tile||Number(tile.tipo)===5||Number(tile.tipo)===8||tile.fallPit||tile.bmAbyssTerrain==='pit')return false;
  }return true;};
  const at=(x,y)=>({x,y,w:b.w,h:b.h});
  const swept=(a,c)=>fits({x:(a.x+c.x)/2,y:(a.y+c.y)/2,w:b.w+Math.abs(a.x-c.x),h:b.h+Math.abs(a.y-c.y)});
  const center=(x,y)=>at((x+.5)*z,(y+.5)*z);
  const sx=Math.floor(b.x/z),sy=Math.floor(b.y/z),queue=[],out=[];
  // The current center tile and adjacent tiles also handle partial overlaps.
  for(const [dx,dy] of [[0,0],...dirs]){const x=sx+dx,y=sy+dy,c=center(x,y),u=at(c.x,b.y),v=at(b.x,c.y);if(fits(c)&&((swept(b,u)&&swept(u,c))||(swept(b,v)&&swept(v,c)))){queue.push({x,y,d:Math.abs(c.x-b.x)+Math.abs(c.y-b.y),b:c});}}
  const prev=lastClear.get(e),vx=Number(e.vx)||0,vy=Number(e.vy)||0;
  const preference=c=>prev?.r===r?Math.abs(c.x-prev.x)+Math.abs(c.y-prev.y):(c.x-b.x)*vx+(c.y-b.y)*vy;
  const special=[...r.state.terminals,...r.state.switches,...(r.state.reward?[r.state.reward.cell]:[])].map(g=>R.box(r,g));
  // Dijkstra (small grid) accounts for fractional initial distances.
  const best=new Map(queue.map(q=>[key(q.x,q.y),q.d]));
  while(queue.length){queue.sort((a,b)=>a.d-b.d);const q=queue.shift();if(q.d!==best.get(key(q.x,q.y)))continue;
   if(!touches(q.b)&&!fixed.some(f=>C.overlaps(f,q.b,false)))out.push({e,x:q.b.x-ox,y:q.b.y-oy,b:q.b,d:q.d,pref:preference(q.b),special:special.some(f=>C.overlaps(f,q.b,false))});
   for(const [dx,dy] of dirs){const x=q.x+dx,y=q.y+dy,k=key(x,y),c=center(x,y),d=q.d+z;if(d>=(best.get(k)??Infinity)||!swept(q.b,c))continue;best.set(k,d);queue.push({x,y,d,b:c});}
  }
  return out.sort((a,b)=>a.d-b.d||Number(a.special)-Number(b.special)||a.pref-b.pref||a.y-b.y||a.x-b.x);
 }
 const lists=moving.map(candidates).sort((a,b)=>a.length-b.length);let budget=20000;const chosen=[];
 function assign(i){if(i===lists.length)return true;if(--budget<0)return false;for(const p of lists[i]){if(chosen.some(q=>C.overlaps(q.b,p.b,false)))continue;chosen.push(p);if(assign(i+1))return true;chosen.pop();if(budget<0)return false;}return false;}
 return assign(0)?chosen:null;
}
function apply(C,map,moves){for(const p of moves){Object.assign(p.e,{x:p.x,y:p.y,vx:0,vy:0});C.sync(p.e,map);}}
function spawn(region,layout,level,seed,manager,scene){
 if(region.combat)return region.combat;if(!enabled())return null;
 const p=plan(layout,level,seed);install(CollisionSystem);const enemies=[];
 for(const spec of p.specs){const [x,y]=spec.cell,e=manager.criarInimigo(spec.type,region.x+x,region.y+y);e.props={...e.props,bmBarrierEnemy:true};e.atravessa=0;scene.adicionar(e);enemies.push(e);}
 region.combat={wanted:p.wanted,spawnCount:enemies.length,specs:p.specs};return region.combat;
}
const api={plan,spawn,install,enabled,prepare,apply};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleCombat=api;
})(globalThis);
