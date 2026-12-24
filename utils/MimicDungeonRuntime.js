/* Per-map native adapter. Mímico never enters generic NPC/drop/guardian pools. */
(function(root){'use strict';
const O=root.BMMimicObjectives,V=root.BMMimicVisual,C=CollisionSystem,byMap=new WeakMap(),byItem=new WeakMap(),held=new WeakMap(),installed=new WeakSet(),skins=new Map(),expressions=new WeakMap();let layer=null,runes=null;
const records=map=>byMap.get(map)||[], inside=(r,p)=>p&&p.x>=r.layout.room.x*32&&p.x<(r.layout.room.x+r.layout.room.w)*32&&p.y>=r.layout.room.y*32&&p.y<(r.layout.room.y+r.layout.room.h)*32;
// Stage belongs to the mounted record; native dungeon/path callers default to zero.
const isCurrent=(s,r)=>s.map===r.map&&s===r.scene&&s.stageIndex===(r.stageIndex??0);
const current=s=>records(s.map).filter(r=>isCurrent(s,r));
function preload(){if(typeof Image==='undefined')return;if(!runes){runes=new Image();runes.src='assets/mimic-runes-3a1.png';}for(const mode of V.names)if(!skins.has(mode)){const im=new Image();im.src='assets/lyra-mimic-'+mode+'.png';skins.set(mode,im);}}
 function getGame(r){if(r.game)return r.game;const s=r.scene;if(s.map!==r.map||!s.pc)throw Error('Mapa ainda não ativo');r.pc=s.pc;r.game=O.create({...r.layout,scene:s,collision:C,onContact(pc){if(r.options?.onContact)return r.options.onContact(pc);if(pc.imune>0||pc.vidas<=0)return;pc.vidas--;s.assets.play('damage');if(BMGameOver.fatal(s,'Mímico'))return;pc.imune=2;pc.atingido=.3;},onDeath(m,a){s.assets.play(a.props.modelo==='fireball'?'explosion':'sword2');},onComplete(){if(r.path){for(const g of r.layout.exits){r.map.cells[g.entry[0]][g.entry[1]].tipo=0;r.map.cells[g.portal[0]][g.portal[1]].tipo=r.options?.exitFloor??4;}}r.completed=true;r.rewardAge=0;s.assets.play('bmMirrorComplete');r.options?.onComplete?.(r);}});return r.game;}
// 32x32 pixel-art atlas; floor elements exist even before activation.
function marker(ctx,s,p,col,row,n=null){const x=p[0]*32-s.cameraX,y=p[1]*32-s.cameraY;if(!runes?.complete||!runes.naturalWidth)return;ctx.save();try{ctx.imageSmoothingEnabled=false;ctx.drawImage(runes,col*32,row*32,32,32,x,y,32,32);if(n!==null){ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#28242b';ctx.fillRect(x+12,y+10,9,12);ctx.fillStyle=row?'#b7e9c0':'#f1d79a';ctx.fillText(String(n),x+16.5,y+16);}}finally{ctx.restore();}}
function drawFloor(r){const s=r.scene,f=r.layout,ctx=s.ctx,state=inside(r,s.pc)?r.game?.status():null;const done=r.completed,active=!!state?.active;marker(ctx,s,f.trigger,0,done?2:active?1:0);marker(ctx,s,f.spawn,1+V.names.indexOf(f.mode),done?2:active?1:0);for(let i=0;i<f.objective.mimic.length;i++){const lit=i<(state?.objective.progress||0)||state?.objective.mimicOn[i];marker(ctx,s,f.objective.mimic[i],5,done?2:lit?1:0,f.objective.kind==='sequential'?i+1:null);}if(f.objective.player)marker(ctx,s,f.objective.player,6,done?2:state?.objective.playerOn?1:0);}
// Recompute grip on a private actor + sword: never mutate the real attack.
function swordVisual(ctx,pc,a,mode,st){if(a.pc&&a.pc!==pc)return false;const d=V.direction(mode,a.direcao),shadow={...pc,x:st.x,y:st.y,direcao:d,renderOffset:{...pc.renderOffset}},copy={...a,pc:shadow,direcao:d,scene:pc.scene,props:{...a.props},renderOffsetSword:{...a.renderOffsetSword}};if(!C.swordPose(copy))return false;const im=pc.scene.assets.img(copy.imagem);if(!C.imageReady(im))return false;ctx.save();try{ctx.translate(copy.x-pc.scene.cameraX,copy.y-pc.scene.cameraY);ctx.drawImage(im,144*copy.imgX,192*copy.imgY+d*48-1,48,48,-12.5+(copy.renderOffsetSword?.x||0),-12.5+(copy.renderOffsetSword?.y||0),25,25);}finally{ctx.restore();}return true;}
// Real cast event, private cosmetic projectile. Never enters spritesT/TE or toRemove.
function spawnFire(r,a){const st=r.game?.renderState();if(!st?.active||r.completed||!inside(r,r.scene.pc))return false;const s=r.scene,pc=s.pc,d=V.direction(r.layout.mode,a.direcao),dir=C.direction(d),off=pc.renderOffset||{x:-pc.w-3.1,y:-pc.h-12};const p={scene:s,x:st.x,y:st.y,w:a.w,h:a.h,collisionBox:{...a.collisionBox},props:{tipo:'bmMimicVisualProjectile'},atravessa:0,direcao:d,vm:a.vm,vx:dir.x*a.vm,vy:dir.y*a.vm,frame:0,opacity:1,fade:null};C.axis(p,r.map,off.x+15,'x');C.axis(p,r.map,off.y+15,'y');r.shots.push(p);return true;}
function tickFire(r,dt){if(!(dt>0&&Number.isFinite(dt)))return;for(const p of r.shots){if(p.fade!==null){p.fade+=dt;p.opacity=Math.max(0,1-p.fade/(C.projectileFadeSeconds||.35));continue;}if(!inside(r,r.scene.pc)||r.completed||!r.game?.status().active){p.fade=0;continue;}p.frame+=8*dt;C.moveProjectile(p,dt);p._collisionSweep=null;if(p._collisionWall||!inside(r,p)){p.fade=0;p.vx=p.vy=0;}}r.shots=r.shots.filter(p=>p.opacity>0);}
function drawFire(r){const s=r.scene,ctx=s.ctx,im=s.assets.img('flame2');if(!C.imageReady(im))return;for(const p of r.shots){ctx.save();try{ctx.globalAlpha=p.opacity;ctx.drawImage(im,144+(Math.floor(p.frame)%3)*48,192+p.direcao*48+1,48,48,p.x-s.cameraX-16,p.y-s.cameraY-16,32,32);}finally{ctx.restore();}}}
function drawActor(r){const st=r.game?.renderState();if(!st)return;const s=r.scene,ctx=s.ctx,pc=s.pc,mode=r.layout.mode,hero=skins.get(mode);if(!hero?.complete||!hero.naturalWidth)return;const exp=s.assets.img('expressoes');let e=exp;if(exp?.complete&&exp.naturalWidth){let cached=expressions.get(exp);if(!cached){cached=new Map();expressions.set(exp,cached);}if(!cached.has(mode)){try{cached.set(mode,V.recolorExpression(exp,mode));}catch{cached.set(mode,exp);}}e=cached.get(mode);}
 const draw=c=>{const swords=st.active?(s.spritesT||[]).filter(a=>a.props?.modelo==='espada'&&!a._collisionExpired&&!s.toRemove.includes(a)):[];const before=V.direction(mode,st.pose.direcao)!==0;if(before)for(const a of swords)swordVisual(c,pc,a,mode,st);V.draw(c,st.pose,mode,st.x,st.y,{hero,expressoes:e});if(!before)for(const a of swords)swordVisual(c,pc,a,mode,st);};
 if(st.alpha>=1){draw(ctx);return;}if(!layer)layer=document.createElement('canvas');if(layer.width!==s.w||layer.height!==s.h){layer.width=s.w;layer.height=s.h;}const c=layer.getContext('2d');c.clearRect(0,0,layer.width,layer.height);draw(c);ctx.save();ctx.globalAlpha=st.alpha;ctx.drawImage(layer,0,0);ctx.restore();}
function canCollect(scene,item){const r=byItem.get(item);return !r||r.completed&&isCurrent(scene,r)&&inside(r,scene.pc);}
function install(){const p=Scene.prototype;if(installed.has(p))return;const move=p.mover,collision=p.checaColisao,drawMap=p.desenharMapa,draw=p.desenhar,add=p.adicionar,collect=Inventory.prototype.collect;
 p.adicionar=function(a,...args){const result=add.call(this,a,...args);if(a?.props?.tipo==='tiro'&&a.props.modelo==='fireball'&&a.imagem==='flame'){for(const r of current(this))spawnFire(r,a);}return result;};
 Inventory.prototype.collect=function(scene,item,...args){return canCollect(scene,item)&&collect.call(this,scene,item,...args);};
 p.mover=function(dt,...args){const list=current(this);if(!list.length||this.paused||this.theEnd>0)return move.call(this,dt,...args);const pressed=!!input.comandos?.resetSokoban?.valor;if(pressed&&!held.get(this)){const r=list.find(r=>inside(r,this.pc));if(r&&!r.completed)getGame(r).resetAttempt();}held.set(this,pressed);const ticks=list.filter(r=>r.game||inside(r,this.pc)).map(r=>[r,getGame(r).capture()]);const result=move.call(this,dt,...args);if(!isCurrent(this,list[0]))return result;for(const r of list)if(!ticks.some(([a])=>a===r)&&inside(r,this.pc))ticks.push([r,getGame(r).capture()]);if(isCurrent(this,list[0])){for(const [r,intent] of ticks)r.game.update(intent,dt);for(const r of list){tickFire(r,dt);if(r.completed&&Number.isFinite(dt)&&dt>0)r.rewardAge=Math.min(.35,r.rewardAge+dt);}}return result;};
 p.checaColisao=function(...args){for(const r of current(this)){if(!r.game?.status().active||r.options?.deferReward&&!inside(r,this.pc))continue;for(const a of this.spritesT||[]){if(this.toRemove.includes(a)||a._collisionExpired||(a.imune||0)>0)continue;if(r.game.hit(a)&&a.props.modelo==='fireball'){a._collisionExpired=true;this.toRemove.push(a);break;}}}return collision.apply(this,args);};
 p.desenharMapa=function(...args){const result=drawMap.apply(this,args);for(const r of current(this))drawFloor(r);return result;};
 p.desenhar=function(...args){const list=current(this),dark=this.darkRooms;try{if(Array.isArray(dark))this.darkRooms=dark.filter(room=>!list.some(r=>r.room===room&&inside(r,this.pc)));const result=draw.apply(this,args);for(const r of list){drawFire(r);drawActor(r);}return result;}finally{this.darkRooms=dark;}};installed.add(p);}
 function drawReward(r,ctx,draw){
  if(!r.completed||!isCurrent(r.scene,r))return;
  if(!ctx)return draw();
  ctx.save();try{ctx.globalAlpha*=Math.min(1,r.rewardAge/.35);return draw();}finally{ctx.restore();}
 }
 function mount(scene,stage,room,layout,item,options=null){
  install();preload();
  const map=stage.mapa,[x,y]=layout.reward;
  // Deferred Adventure rewards are checked against the live region on release.
  if(!options?.deferReward&&map.cells[x]?.[y]?.tipo!==0)throw Error("Piso de recompensa inválido");
  const r={scene,map,room,layout,item,options,stageIndex:options?.stageIndex??0,game:null,completed:false,rewardAge:0,shots:[]};
  const list=records(map);
  if(list.some(a=>a.room===room))throw Error('Sala mimética já montada');
  list.push(r);byMap.set(map,list);
  if(!item&&options?.deferReward)return r;
  for(const reward of options?.rewardItems??[item]){
   byItem.set(reward,r);
   reward.x=(x+.5)*32;reward.y=(y+.5)*32;
   const original=reward.desenhar;
   reward.desenhar=function(...args){if(!scene.inventory?.hidden?.(reward))return drawReward(r,scene.ctx,()=>original?.apply(this,args));};
   if(!options?.deferReward)scene.adicionar(reward);
  }
  return r;
 }
 function mountPath(scene,stage,room,layout,options){install();preload();const map=stage.mapa;if(records(map).some(a=>a.room===room))throw Error('Sala mimética já montada');const r={scene,map,room,layout,options,stageIndex:options?.stageIndex??0,path:true,item:null,game:null,completed:false,rewardAge:0,shots:[]};const list=records(map);list.push(r);byMap.set(map,list);return r;}
 root.BMMimicDungeonRuntime=Object.freeze({mount,mountPath,install,records,getGame,preload,swordVisual,spawnFire,tickFire,drawFloor,drawFire,drawReward,canCollect});})(globalThis);
