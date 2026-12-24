/* Native dungeon adapter: per-map state, real collectible and no laboratory hooks. */
(function(root){'use strict';
const R=root.BarrierPuzzleRuntime,S=root.BarrierPuzzleState,C=CollisionSystem;
const installed=new WeakSet(),held=new WeakMap(),items=new WeakMap();
const current=s=>R.regions(s.map).filter(r=>r.native&&r.scene===s&&r.pc===s.pc&&s.stageIndex===(r.stageIndex??0));
const cell=(r,p)=>[Math.floor(p.x/r.z)-r.x,Math.floor(p.y/r.z)-r.y];
const inside=(r,p)=>{const [x,y]=cell(r,p);return x>=0&&y>=0&&x<r.state.w&&y<r.state.h;};
const at=(r,p,t)=>{const [x,y]=cell(r,p);return x===t[0]&&y===t[1];};
// Only a real transition from the associated corridor establishes an entrance.
function track(r,before,after){
 if(r.state.primaryCompleted&&!r.state.persistentPath)return;
 const a=cell(r,before),b=cell(r,after),same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
 const was=inside(r,before),now=inside(r,after);
 if(!was&&now){const i=r.state.terminals.findIndex((t,j)=>same(t,b)&&same(r.portals[j],a));r.entry=i<0?null:i;}
 if(!r.state.persistentPath&&now&&r.entry!==null&&same(b,r.state.terminals[1-r.entry]))R.complete(r);
 if(!now)r.entry=null;
}
function attachBonus(r,stage,bonus){if(!bonus)return;r.bonus=bonus;const native=bonus.colidiuCom;bonus.colidiuCom=function(target){return target===r.scene.pc&&at(r,target,r.state.reward.cell)&&native.call(this,target);};stage.sprites.push(bonus);}
function install(){const p=Scene.prototype;if(installed.has(p))return;R.installCollision(C);
 // The native sword contact is checked by Scene.checaColisao. Accept a legal
 // adjacent floor (including an open barrier), not just the goal tile.
 function canCollectPrimary(r,scene){if(scene.map!==r.map||scene.stageIndex!==(r.stageIndex??0))return false;const [x,y]=cell(r,scene.pc),[gx,gy]=r.state.terminals[1];return Math.abs(x-gx)+Math.abs(y-gy)<=1&&!S.blocked(r.state,x,y)&&!C.solid(r.map,r.x+x,r.y+y,scene.pc)&&!C.solid(r.map,r.x+gx,r.y+gy,scene.pc);}
 const collect=Inventory.prototype.collect;Inventory.prototype.collect=function(scene,item,...args){const r=items.get(item);if(r&&!canCollectPrimary(r,scene))return false;
  // Adventure corner: anything taken from the goal obeys the same floor rule; a collected key completes it.
  const guard=current(scene).find(g=>g.guardGoal&&at(g,item,g.state.terminals[1]));if(guard&&!canCollectPrimary(guard,scene))return false;
  const taken=collect.call(this,scene,item,...args);if(taken&&guard&&item._bmAdventureKeyDoorKey)R.complete(guard);return taken;};
 const move=p.mover,draw=p.desenharMapa,collision=p.checaColisao;
 p.mover=function(dt,...args){const list=current(this);if(list.length&&!this.paused&&this.theEnd<=0&&this.pc.vidas>0){const pressed=!!input.comandos?.resetSokoban?.valor;if(pressed&&!held.get(this)){const r=list.find(r=>inside(r,this.pc));if(r&&(!r.state.primaryCompleted||r.state.persistentPath)&&(!r.path||r.entry!==null)){const side=r.path?r.entry:0,b=R.box(r,r.state.terminals[side]); // Reset to safe entry, never close on enemies.
 const old={x:this.pc.x,y:this.pc.y,vx:this.pc.vx,vy:this.pc.vy};Object.assign(this.pc,{x:b.x,y:b.y,vx:0,vy:0});if(!R.reset(r,C))Object.assign(this.pc,old);else if(r.path)r.entry=side;C.sync(this.pc,this.map);}}
 held.set(this,pressed);for(const r of list)R.update(r,dt);}else held.set(this,false);const before={x:this.pc.x,y:this.pc.y},result=move.call(this,dt,...args);if(!this.paused&&this.theEnd<=0&&this.pc.vidas>0)for(const r of list)if(r.path)track(r,before,this.pc);return result;};
 p.checaColisao=function(...args){const list=current(this);const result=collision.apply(this,args);for(const r of list){if(r.bonus&&this.toRemove.includes(r.bonus))R.collectReward(r);}return result;};
 p.desenharMapa=function(...args){const result=draw.apply(this,args);for(const r of current(this)){if(r.x*r.z>this.cameraX+this.w||(r.x+r.state.w)*r.z<this.cameraX||r.y*r.z>this.cameraY+this.h||(r.y+r.state.h)*r.z<this.cameraY)continue;R.draw(r,this.ctx,this.cameraX,this.cameraY);}return result;};installed.add(p);
}
function mount(scene,stage,room,layout,item,bonus){
 const b=room.cells[0],map=stage.mapa;install();const r=R.mountRegion(scene,layout,b,C,{map,onFeedback(event){if(event==='toggle'||event==='reset')scene.assets.play('runereset');else if(event==='complete')scene.assets.play('bmMirrorComplete');}});r.native=true;r.roomId=room.roomId;r.item=item;
 const goal=R.box(r,r.state.terminals[1]);item.x=goal.x;item.y=goal.y;items.set(item,r);item.onGet=()=>R.complete(r);scene.adicionar(item);
 // Native item pickup uses its own sound, healing and removal. Keep it in stage.sprites
 // so native collision removal cannot splice an unrelated sprite at index -1.
 attachBonus(r,stage,bonus);
 return r;
}
function mountPath(scene,stage,room,layout,portals,bonus){
 install();const r=R.mountRegion(scene,{...layout,persistentPath:true},room.cells[0],C,{map:stage.mapa,onFeedback(event){if(event==='toggle'||event==='reset')scene.assets.play('runereset');else if(event==='complete')scene.assets.play('bmMirrorComplete');}});
 r.native=true;r.path=true;r.roomId=room.roomId;r.portals=portals.map(p=>p.slice());attachBonus(r,stage,bonus);return r;
}
// Adventure: the planned reservation already owns the walls and rewards.
function mountArea(scene,map,origin,layout,portals){
 install();const r=R.mountRegion(scene,layout,origin,C,{map,onFeedback(event){if(event==='toggle'||event==='reset')scene.assets.play('runereset');else if(event==='complete')scene.assets.play('bmMirrorComplete');}});
 r.native=true;r.stageIndex=scene.stageIndex;if(portals){r.path=true;r.portals=portals.map(p=>p.slice());}else r.guardGoal=true;return r;
}
root.BarrierPuzzleDungeonRuntime={mount,install,mountPath,mountArea};
})(globalThis);
