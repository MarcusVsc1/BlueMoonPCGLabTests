/* BM_MAGIC_PROJECTILE_2C: manual reference layouts and native combat; BM_MAGIC_PROJECTILE_2B_R3: subtle completion visuals; BM_MAGIC_PROJECTILE_2B_R2: lobby reward floor compatibility; BM_MAGIC_PROJECTILE_2B: completion and native reward; BM_MAGIC_PROJECTILE_2A: wall receivers; BM_MAGIC_PROJECTILE_1C: multi-reflection, bounded cycles and visual-only fades; opt-in lab; R4 cross-reflection lab; sword-only rotation. */
(function(root){'use strict';
const MODEL='mirrorMagic',ORIGIN='mirrorPuzzle',EPS=1e-8,states=new WeakMap(),owned=new WeakMap(),fadeStates=new WeakMap(),dungeonStates=new WeakMap();
const DIR=[{x:0,y:1},{x:-1,y:0},{x:1,y:0},{x:0,y:-1}];
const FRAME={size:48,y:144,count:3,rate:12,draw:24};
const LIMIT={age:15,reflections:64,steps:66},FADE={seconds:.35,absorbPixels:8,exitPixels:32};
const inside=(b,x,y)=>x>=b.l&&x<b.r&&y>=b.t&&y<b.b;
function roomBounds(map,base,w,h,C){const z=C.size(map),n=C.bounds(map);if(![base.x,base.y,w,h].every(Number.isInteger)||base.x<0||base.y<0||w<1||h<1||base.x+w>n.w||base.y+h>n.h)throw Error('Invalid magic room bounds');return Object.freeze({l:base.x*z,t:base.y*z,r:(base.x+w)*z,b:(base.y+h)*z});}
function segment(b,x,y,dx,dy){if(!inside(b,x,y))return {t:0,exit:true};let t=1;for(const [p,d,lo,hi] of [[x,dx,b.l,b.r],[y,dy,b.t,b.b]]){if(d>0)t=Math.min(t,(hi-p)/d);else if(d<0)t=Math.min(t,(lo-p)/d);}t=Math.max(0,t);return {t,exit:t<1||!inside(b,x+dx,y+dy)||(dx<0&&x+dx===b.l)||(dy<0&&y+dy===b.t)};}
const gain=(p,s,z)=>{const d=Math.hypot(p.x-s.x,p.y-s.y)/z,points=[[2,.8],[4,.4],[5,.25],[6,.17],[8,0]];if(!Number.isFinite(d)||d>=8)return 0;if(d<=2)return .8;for(let i=1;i<points.length;i++){const [a,v]=points[i-1],[b,w]=points[i];if(d<=b)return v+(w-v)*(d-a)/(b-a);}return 0;};
function drawFrame(ctx,img,sx,sy,x,y,size){if(!img||!img.complete||!img.naturalWidth)return;ctx.drawImage(img,sx,sy,48,48,Math.round(x-size/2),Math.round(y-size/2),size,size);}
function move(p,dt,C){const st=owned.get(p);if(st?.mirrors?.length||st?.receivers?.length)return travel(p,dt,C,st,true,null);const o=owned.get(p);if(!o||p._collisionExpired||p._bmMagicExit||!Number.isFinite(dt)||dt<=0)return;if(p.scene.map!==o.map||!inside(o.bounds,p.x,p.y)){p._bmMagicExit=true;p._collisionSweep=null;return;}
 const d=DIR[p.direcao],a=C.box(p),dx=d.x*p.vm*dt,dy=d.y*p.vm*dt,q=segment(o.bounds,p.x,p.y,dx,dy);p.vx=d.x*p.vm;p.vy=d.y*p.vm;p.x+=dx*q.t;p.y+=dy*q.t;p.frame+=FRAME.rate*dt*q.t;C.sync(p,o.map);p._collisionSweep={a,dx:dx*q.t,dy:dy*q.t};if(q.exit)p._bmMagicExit=true;
}
function fire(scene,owner,direction,x,y,C,SpriteClass,{speed=140,quiet=false}={}){if(owner.completed||owner.map!==scene.map||!inside(owner.bounds,x,y)||!DIR[direction]||!Number.isFinite(speed)||speed<=0)throw Error('Invalid magic emission');
 const p=new SpriteClass({x,y,w:12,h:12,vm:speed,frame:0,direcao:direction,imagem:'object2',props:{tipo:'tiroE',modelo:MODEL,bmDamageOrigin:ORIGIN},mover(dt){move(this,dt,C);},desenhar(ctx){if(this._collisionExpired)return;drawFrame(ctx,this.scene.assets.img('object2'),Math.floor(this.frame)%3*48,FRAME.y,this.x-this.scene.cameraX,this.y-this.scene.cameraY,FRAME.draw);}});
 const native=p.colidiuCom;if(typeof native!=='function')throw Error('Sprite.colidiuCom missing');p.colidiuCom=function(target,...args){if(this._collisionExpired||this._bmMirrorEnd==='receiver'||this._bmMirrorEnd==='complete'||this.scene.map!==owner.map||!inside(owner.floor||owner.bounds,target.x,target.y))return false;return native.call(this,target,...args);};owned.set(p,owner);scene.adicionar(p);C.sync(p,scene.map);if(!quiet)sound(scene,'bmMirrorFlash',p,C,owner);owner.shots=(owner.shots||0)+1;return p;
}
function playerImpact(scene,p,index){const o=owned.get(p);if(!o||p._collisionExpired||(p._bmMirrorEnd==='receiver'||p._bmMirrorEnd==='complete'))return null;p._collisionExpired=true;p._collisionSweep=null;p.vx=p.vy=0;o.hits=(o.hits||0)+1;
 // The native Scene branch already applied damage; never duplicate it.
 const target=scene.pc;const effect={x:target.x,y:target.y,frame:0,props:{tipo:'boom',bmMagicImpact:true},scene,
 mover(dt){this.frame+=Math.max(0,dt)*12;if(this.frame>=6&&!this.scene.toRemove.includes(this))this.scene.toRemove.push(this);},
 desenhar(ctx=this.scene.ctx){if(this.frame>=6)return;const c=Math.min(5,Math.floor(this.frame)),row=c<3?288:240;ctx.save();try{ctx.globalAlpha*=Math.max(0,1-this.frame/6);drawFrame(ctx,this.scene.assets.img('object2'),(9+c%3)*48,row,target.x-this.scene.cameraX,target.y-this.scene.cameraY-8,48);}finally{ctx.restore();}},colidiuCom(){return false;}};
 scene.adicionar(effect);scene.assets.play('bmMirrorImpact');if(!scene.toRemove.includes(p))scene.toRemove.push(p);if(target.vidas<=0){const i=scene.spritesTE.indexOf(p);if(i>=0)scene.spritesTE.splice(i,1);scene._bmFatalWitchExplosion=effect;}return effect;
}
// Dedicated render-only queue: no dependency on native projectile fade API.
function mirrorFades(scene){let st=fadeStates.get(scene);if(!st||st.map!==scene.map||st.stage!==scene.stageIndex){st={map:scene.map,stage:scene.stageIndex,items:[]};fadeStates.set(scene,st);}return st.items;}
function updateMirrorFades(scene,dt=1/60){const items=mirrorFades(scene),step=Number.isFinite(dt)?Math.max(0,dt):0;for(let i=items.length-1;i>=0;i--){const f=items[i];f.age+=step;if(f.age>=f.duration){items.splice(i,1);continue;}const t=f.age/f.duration;f.visual.x=f.x+f.dx*t;f.visual.y=f.y+f.dy*t;f.visual.frame=f.frame+8*f.age;f.visual.opacity=f.opacity*(1-t*t*(3-2*t));}}
function drawMirrorFades(scene){for(const f of mirrorFades(scene)){const c=scene.ctx;c.save();try{c.globalAlpha=f.visual.opacity;f.visual.desenhar(c);}finally{c.restore();}}}
function queueFade(scene,C,p,reason){
 const d=DIR[p.direcao];if(!d||typeof p.desenhar!=='function')return;
 const magic=p.props?.modelo===MODEL,travel=reason==='exit'?FADE.exitPixels:(reason==='absorb'||reason==='receiver')?FADE.absorbPixels:0;
 const duration=FADE.seconds,frame=p.frame||0,opacity=p.toggled?.5:Math.max(0,Math.min(1,Number.isFinite(p.opacity)?p.opacity:1));
 if(opacity===0)return;
 const visual={scene,x:p.x,y:p.y,frame,opacity,toggled:false,_collisionExpired:false,imagem:p.imagem,imgX:p.imgX,imgY:p.imgY,direcao:p.direcao,w:p.w,h:p.h,renderOffset:p.renderOffset,desenhar:p.desenhar};
 if(magic)visual.desenhar=function(ctx){drawFrame(ctx,scene.assets.img('object2'),Math.floor(frame+(this.frame-frame)*FRAME.rate/8)%3*48,FRAME.y,this.x-scene.cameraX,this.y-scene.cameraY,FRAME.draw);};
 mirrorFades(scene).push({visual,x:p.x,y:p.y,frame,opacity,dx:d.x*travel,dy:d.y*travel,duration,fadeDuration:duration,leadFraction:0,age:0,enemy:magic,_bmMirrorFade:true,reason});
}
function cleanup(scene){const pending=[];for(const p of [...scene.spritesTE,...scene.spritesT]){
 const o=owned.get(p),wrongMap=o&&scene.map!==o.map,reason=wrongMap?'reset':p._bmMirrorEnd||(p._bmMirrorAbsorb?'absorb':o&&p._bmMagicExit?'exit':null);
 if(reason&&!p._collisionExpired){const already=scene.toRemove.includes(p);p._collisionExpired=true;p._collisionSweep=null;p.vx=p.vy=0;if(!already){scene.toRemove.push(p);if(reason!=='reset')pending.push({p,reason});}if(reason==='exit'&&o)o.exits=(o.exits||0)+1;}
 p._bmMirrorSegments=null;p._bmMirrorTarget=null;
 }return pending;
}
function installCleanup(C){if(C._bmMagicCleanup1A)return;const original=C.cleanupProjectiles;C.cleanupProjectiles=function(scene,...args){updateMirrorFades(scene,args[0]);const pending=cleanup(scene);const result=original.call(this,scene,...args);for(const {p,reason} of pending)queueFade(scene,this,p,reason);return result;};Object.defineProperty(C,'_bmMagicCleanup1A',{value:true});}
function clearLabFades(scene){fadeStates.delete(scene);}
function reset(scene){const st=states.get(scene);if(!st)return;clearLabFades(scene);for(const list of [scene.spritesTE,scene.toRemove,scene.spritesXP,scene.spritesE,scene.spritesPoder])if(Array.isArray(list))for(let i=list.length-1;i>=0;i--)if(owned.get(list[i])===st||list[i]===st.target||st.enemies?.includes(list[i])||list[i]===st.reward?.sprite||list[i].props?.bmMagicImpact)list.splice(i,1);const stage=st.reward?.stage,idx=stage?.sprites.indexOf(st.reward.sprite)??-1;if(idx>=0){stage.sprites.splice(idx,1);if(scene.estagio===stage&&Number.isInteger(scene.spriteCounter)&&scene.spriteCounter>idx)scene.spriteCounter--;}states.delete(scene);}
// Manual fixtures only: not difficulty profiles or a procedural enemy selector.
const MANUAL_LAYOUTS=Object.freeze({
 simple:{emitters:[[0,4,2,.4]],mirrors:[[4,4,3],[4,6,1]],receivers:[[12,6]],solution:[[0,2]],label:'Trajetória simples'},
 decoy:{emitters:[[0,3,2,.4]],mirrors:[[3,3,1],[3,6,1],[9,6,0],[9,3,2],[3,1,3],[7,1,0]],receivers:[[12,3]],solution:[[0,2,1,3,3,0]],label:'Desvios falsos'},
 shared:{emitters:[[0,4,2,.4]],mirrors:[[6,4,2],[6,1,2],[6,8,1]],receivers:[[12,1],[12,8]],solution:[[0,3,2],[1,3,2]],label:'Espelho compartilhado'},
 mixed:{emitters:[[0,4,2,.4]],mirrors:[[4,4,3],[4,6,1]],receivers:[[12,6]],solution:[[0,2]],enemy:[8,6],label:'Puzzle e combate'}
});
function manualLayout(mode){return Object.prototype.hasOwnProperty.call(MANUAL_LAYOUTS,mode)?JSON.parse(JSON.stringify(MANUAL_LAYOUTS[mode])):null;}
function spawnLabEnemy(scene,st,C,cell){
 if(typeof scene.gamer?.criarInimigo!=='function')throw Error('Espelhos 2C: fábrica nativa de inimigos indisponível');
 // One random conventional enemy in this test fixture. Production reuses the existing level selector.
 const type=Math.random()<.5?'diabinho':'caveira',e=scene.gamer.criarInimigo(type,...cell);
 if(!e||e.props?.tipo!=='npc'||typeof e.mover!=='function'||typeof e.comportar!=='function')throw Error('Espelhos 2C: inimigo nativo inválido');
 e.props={...e.props,bmMirrorLabEnemy:true,summoned:true};e.drop=null;
 st.enemies=[e];st.enemyType=type;scene.adicionar(e);C.sync(e,scene.map);
}
function install(SceneClass,C,SpriteClass,enabled=false,combat=false,mode='normal'){installCleanup(C);installMirrors(C);if(!enabled)return;const proto=SceneClass.prototype;if(proto._bmMagicLab1A)return;const mover=proto.mover,draw=proto.desenhar,clear=proto.limparCena;
 function active(s){return s.stageIndex===1&&s.map&&s.pc&&C.bounds(s.map).w===13&&C.bounds(s.map).h===10&&C.size(s.map)===32;}
 function state(s){let st=states.get(s);if(st&&st.map===s.map&&st.pc===s.pc)return st;reset(s);const z=32;st={map:s.map,pc:s.pc,bounds:roomBounds(s.map,{x:0,y:0},13,10,C),time:0,shots:0,hits:0,exits:0,emitters:[]};
 // Cross mode: four incoming directions, two empty intersections, two extra reflections.
 const manual=!combat?manualLayout(mode):null;st.manualMode=manual?mode:null;const cross=mode==='cross'&&!combat, receiver=(mode==='receiver'||mode==='reward'||!!manual)&&!combat;st.completionEnabled=(mode==='reward'||!!manual)&&!combat;st.rewardLobby=st.completionEnabled;
 const emitters=manual?manual.emitters:receiver?[[0,3,2,.4],[5,0,0,1.0]]:cross?[[0,5,2,.4],[12,5,1,1.8],[6,0,0,.4+32/140],[6,9,3,1.8]]:[[0,3,2,.4],[12,6,1,1.0],[5,0,0,1.6],[7,9,3,2.2]];
 for(const [x,y,d,phase] of emitters){const sp=new SpriteClass({x:(x+.5)*z,y:(y+.5)*z,w:20,h:20,vm:0,direcao:d,imgX:0,imgY:0,imagem:'gargoyle',renderOffset:{x:-15,y:-15},props:{tipo:'bmMirrorEmitter'}});sp.scene=s;st.emitters.push({sp,d,next:phase});}setMirrors(st,manual?manual.mirrors:receiver?[[3,3,3],[3,6,2],[9,6,1],[9,2,3],[5,4,1]]:combat?[[5,4,0]]:cross?[[3,5,1],[9,5,3],[6,2,1],[6,7,3],[3,1,3],[9,8,1]]:mode==='chain'?[[3,3,0],[3,6,2],[9,6,1],[9,2,3]]:mode==='cycle'?[[4,3,3],[8,3,0],[8,6,1],[4,6,2]]:[[3,3,0],[9,6,2],[5,4,3],[7,5,1]]);
 if(receiver)setReceivers(st,manual?manual.receivers:[[12,2],[0,4]]);
 if(mode==='chain')st.emitters=st.emitters.slice(0,1);if(mode==='cycle'){st.emitters=[];st.cycleDemo=true;st.nextCycle=.5;}states.set(s,st);
 if(manual?.enemy)spawnLabEnemy(s,st,C,manual.enemy);
 if(combat){const target=new SpriteClass({x:176,y:208,w:12,h:12,vm:0,vidas:3,maxVidas:3,imgX:0,imgY:1,imagem:'monster',props:{tipo:'npc',summoned:true,bmMirrorTarget:true},comportar(){this.vx=this.vy=0;}});st.target=target;s.adicionar(target);}
 return st;}
 proto.mover=function(dt,...args){if(!active(this)){reset(this);return mover.call(this,dt,...args);}const st=state(this);if(this.paused||this.theEnd>0||this.pc.vidas<=0||!Number.isFinite(dt)||dt<=0)return mover.call(this,dt,...args);const end=st.time+dt;this.pc.mana=5;
 // Emit before the native mover so newly created projectiles participate in its collision pass. Advance only the residual time on their first move.
 for(const e of (combat||st.completed?[]:st.emitters))while(e.next<=end+EPS){const age=Math.max(0,end-e.next),d=DIR[e.d],p=fire(this,st,e.d,e.sp.x+d.x*12,e.sp.y+d.y*12,C,SpriteClass);const normal=p.mover;p.mover=function(){this.mover=normal;if(age>EPS)return normal.call(this,age);};e.next+=2.8;}
 if(st.cycleDemo)while(st.nextCycle<=end+EPS){const p=injectCycle(this,C,SpriteClass),age=Math.max(0,end-st.nextCycle),normal=p.mover;p.mover=function(){this.mover=normal;if(age>EPS)return normal.call(this,age);};st.nextCycle+=5;}
 st.time=end;const result=mover.call(this,dt,...args);if(states.get(this)===st&&active(this)&&this.map===st.map&&this.pc.vidas>0&&!this.theEnd)updateReward(this,st,C);return result;};
 proto.desenhar=function(...args){if(active(this)){const st=state(this);for(const e of (combat?[]:st.emitters)){this.ctx.save();try{if(st.completed)this.ctx.globalAlpha*=.5;e.sp.desenhar(this.ctx);}finally{this.ctx.restore();}}for(const m of st.mirrors)drawMirror(this,m);for(const r of st.receivers||[])drawReceiver(this,r,st.time);}const result=draw.apply(this,args);if(active(this)){drawMirrorFades(this);const st=states.get(this);if(st)drawCompletion(this,st);}return result;};
 proto.limparCena=function(...args){reset(this);return clear.apply(this,args);};Object.defineProperty(proto,'_bmMagicLab1A',{value:true});
}
function status(s,roomId){const st=s?.stageIndex===0&&roomId!==undefined?dungeonList(s.map).find(r=>r.roomId===roomId):stateFor(s);return st?{manualMode:st.manualMode??null,enemies:(st.enemies||[]).map(e=>({type:st.enemyType,x:e.x,y:e.y,vidas:e.vidas,alive:e.vidas>0&&s.spritesE.includes(e)})),time:st.time,shots:st.shots,hits:st.hits,exits:st.exits,live:s.spritesTE.filter(p=>owned.get(p)===st&&!p._collisionExpired).length,bounds:st.bounds,reflections:st.reflections,rotations:st.rotations,absorptions:st.absorptions,cycles:st.cycles,limits:st.limits,fades:mirrorFades(s).length,mirrors:st.mirrors.map(m=>({...m})),receivers:(st.receivers||[]).map(r=>({...r})),receiverHits:st.receiverHits||0,activated:(st.receivers||[]).filter(r=>r.active).length,allReceiversActive:!!st.receivers?.length&&st.receivers.every(r=>r.active),completed:!!st.completed,rewardError:st.rewardError??null,completedAt:st.completedAt??null,reward:st.reward?{x:st.reward.x,y:st.reward.y,released:st.reward.released,collected:st.dungeon?!!s.inventory?.hidden(st.reward.sprite):st.reward.released&&!s.spritesPoder?.includes(st.reward.sprite)}:null,target:st.target?{x:st.target.x,y:st.target.y,vidas:st.target.vidas}:null}:null;}
// Four one-sided faces in clockwise order. Direction codes are travel directions.
const PORTS=[[1,0],[3,1],[2,3],[0,2]],OPP=[3,2,1,0];
function reflected(orientation,incoming){const ports=PORTS[orientation],from=OPP[incoming];if(!ports)return null;return ports[0]===from?ports[1]:ports[1]===from?ports[0]:null;}
function isPlayerFire(p){return p.props?.tipo==='tiro'&&p.props?.modelo==='fireball';}
function mirrorHit(p,m,d,distance,C){const a=C.box(p),horizontal=d.x!==0,axis=horizontal?'x':'y',cross=horizontal?'y':'x',sign=d[axis],half=(horizontal?a.h:a.w)/2+m.size/2;
 if(Math.abs(a[cross]-m[cross])>=half-EPS)return null;
 const delta=(m[axis]-a[axis])*sign,reach=(horizontal?a.w:a.h)/2+m.size/2;
 if(delta < -reach || delta>distance+EPS)return null;
 return Math.max(0,delta);
}
function finishAbsorb(p,reason='absorb'){p._bmMirrorAbsorb=true;p._bmMirrorEnd=reason;p.vx=p.vy=0;}
function clearLock(p,C){const m=p._bmMirrorLock;if(m&&!C.overlaps(C.box(p),{x:m.x,y:m.y,w:m.size,h:m.size}))p._bmMirrorLock=null;}
// BM_MIRROR_4C1_R1: same distance floor for emission and reflection, only in the owning dungeon room.
function sound(scene,key,pos,C,owner){let v=gain(scene.pc,pos,C.size(scene.map));if(owner?.dungeon&&owner.map===scene.map&&owner.floor&&inside(owner.floor,scene.pc.x,scene.pc.y))v=Math.max(.30,v);if(v>0)scene.assets.play(key,v);}
function travel(p,dt,C,st,magic,native){if(p._collisionExpired||p._stationaryFade||p._bmMagicExit||p._bmMirrorAbsorb||!Number.isFinite(dt)||dt<=0)return;
 const scene=p.scene;const age=p._bmMirrorAge||0,step=Math.min(dt,Math.max(0,LIMIT.age-age));p._bmMirrorAge=age+step;
 if(step<=EPS){p._bmMirrorSegments=null;p._collisionSweep=null;p._bmMirrorTarget=null;st.limits=(st.limits||0)+1;finishAbsorb(p,'limit');return;}let remaining=p.vm*step;const segments=[];p._bmMirrorSegments=segments;p._bmMirrorTarget=null;p._collisionSweep=null;
 if(!Number.isFinite(remaining)||remaining<=0)return;
 if(magic&&(!inside(st.bounds,p.x,p.y)||scene.map!==st.map)){p._bmMagicExit=true;return;}
 // Local first-contact ordering. The native scene still owns all damage and removal.
 for(let iteration=0;remaining>EPS&&iteration<LIMIT.steps;iteration++){
  clearLock(p,C);const d=DIR[p.direcao];if(!d)break;
  p.vx=d.x*p.vm;p.vy=d.y*p.vm;const a=C.box(p);let limit=remaining,exit=false,mirror=null,target=null,receiver=null;
  if(magic){const q=segment(st.bounds,p.x,p.y,d.x*remaining,d.y*remaining);limit=remaining*q.t;exit=q.exit;}
  for(const m of st.mirrors){if(m===p._bmMirrorLock)continue;const hit=mirrorHit(p,m,d,limit,C);if(hit!==null&&hit<=limit+EPS){if(!mirror||hit<limit-EPS){mirror=m;limit=hit;exit=false;}}}
  if(magic)for(const r of st.receivers||[]){const hit=receiverHit(a,r,d,limit);if(hit!==null&&(!receiver||hit<limit-EPS)){receiver=r;limit=hit;mirror=null;exit=false;}}
  const targets=magic?(scene.pc&&scene.pc.imune<=0&&inside(st.floor||st.bounds,scene.pc.x,scene.pc.y)?[scene.pc]:[]):(scene.spritesE||[]).filter(e=>e.vidas>0&&e.imune<=0&&!e._bmWitchHidden&&!scene.toRemove.includes(e)&&p.imune===0&&(typeof CombatArena==='undefined'||CombatArena.canHit(scene,e,p)));
  for(const e of targets){const b=C.box(e,'hurtBox'),t=C.overlaps(a,b,false)?0:C.sweep(a,d.x*limit,d.y*limit,b);if(t!==null){const hit=t*limit;if((!target&&!receiver)||hit<limit-EPS){target=e;limit=hit;mirror=null;receiver=null;exit=false;}}}
  const x=p.x,y=p.y;
  if(magic){p.x+=d.x*limit;p.y+=d.y*limit;C.sync(p,scene.map);}else if(limit>EPS){native.call(C,p,limit/p.vm);}
  const dx=p.x-x,dy=p.y-y,actual=Math.hypot(dx,dy);segments.push({a,dx,dy});remaining-=actual;if(magic)p.frame+=FRAME.rate*actual/p.vm;
  if(p._collisionWall||p._collisionExpired||actual+EPS<limit)break;
  if(receiver){receiver.hits++;st.receiverHits=(st.receiverHits||0)+1;if(!receiver.active){receiver.active=true;receiver.activatedAt=st.time||0;}finishAbsorb(p,'receiver');completeIfReady(scene,st,C);break;}
  if(target){p._bmMirrorTarget=target;break;}
  if(mirror){const before=mirror.orientation,out=reflected(before,p.direcao);p._bmMirrorLock=mirror;
   if(out===null){st.absorptions++;finishAbsorb(p);break;}
   // A repeated position/direction with identical mirror orientations is a closed path.
   // Include the actual offset: off-centre fire must not produce false cycle matches.
   const key=[mirror.id,out,Math.round(p.x*1e6),Math.round(p.y*1e6),st.mirrors.map(m=>m.orientation).join('')].join(':');
   const seen=p._bmMirrorVisited||(p._bmMirrorVisited=new Set());
   if(seen.has(key)){st.cycles=(st.cycles||0)+1;finishAbsorb(p,'cycle');break;}
   if(seen.size>=LIMIT.reflections){st.limits=(st.limits||0)+1;finishAbsorb(p,'limit');break;}
   seen.add(key);st.reflections++;sound(scene,'bmMirrorReflect',mirror,C,st);p.direcao=out;p.vx=DIR[out].x*p.vm;p.vy=DIR[out].y*p.vm;continue;
  }
  if(exit){p._bmMagicExit=true;break;}break;
 }
 p._collisionSweep=segments[segments.length-1]||null;
 if(age+dt>=LIMIT.age-EPS&&!p._bmMirrorTarget&&!p._collisionWall&&!p._bmMagicExit&&!p._bmMirrorEnd){st.limits=(st.limits||0)+1;finishAbsorb(p,'limit');}
}
// Use the native sword blade geometry, not the player's body or a projectile.
// Each sword sprite is one attack; a mirror can rotate once per attack.
const swordContacts=new WeakMap();
function rotateBySword(C,s){
 const scene=s.scene,st=stateFor(scene);
 if(!st||scene.map!==st.map||scene.pc!==st.pc||(st.dungeon?scene.stageIndex!==0||!inside(st.floor,scene.pc.x,scene.pc.y):scene.stageIndex!==1)||scene.paused||scene.theEnd>0||scene.pc.vidas<=0||s.pc!==scene.pc||s.props?.modelo!=='espada'||s._collisionExpired||scene.toRemove.includes(s)||!s._swordBlade?.length)return;
 let hit=swordContacts.get(s);if(!hit){hit=new WeakSet();swordContacts.set(s,hit);}
 for(const m of st.mirrors){if(hit.has(m))continue;const box={x:m.x,y:m.y,w:m.size,h:m.size};if(!s._swordBlade.some(b=>C.overlaps(b,box,false)))continue;
  hit.add(m);m.orientation=(m.orientation+1)%4;st.rotations++;
 }
}
function installMirrors(C){if(C._bmMirrorCollision1B)return;const native=C.moveProjectile,intersects=C.intersects,sword=C.sword;
 if(typeof sword==='function')C.sword=function(s,dt,...args){const result=sword.call(this,s,dt,...args);rotateBySword(this,s);return result;};
 C.moveProjectile=function(p,dt){const st=p.scene?.stageIndex===0?dungeonList(p.scene.map).find(r=>inside(r.bounds,p.x,p.y)):stateFor(p.scene);if(st&&st.map===p.scene.map&&st.mirrors?.length&&isPlayerFire(p)&&(!st.dungeon||inside(st.bounds,p.x,p.y))){travel(p,dt,this,st,false,native);return;}return native.call(this,p,dt);};
 C.intersects=function(a,b){if([a,b].some(p=>p?._bmMirrorEnd==='receiver'||p?._bmMirrorEnd==='complete'))return false;const p=a?._bmMirrorSegments?a:b?._bmMirrorSegments?b:null,other=p===a?b:a;if(!p||!other||p._collisionExpired||other._collisionExpired)return intersects.call(this,a,b);
  if(p._bmMirrorTarget&&(other.props?.tipo==='npc'||other.props?.tipo==='pc'))return other===p._bmMirrorTarget;
  if(intersects.call(this,a,b))return true;
  if(p._bmMirrorAbsorb)return false;
  const box=this.box(other,'hurtBox');return p._bmMirrorSegments.some(s=>this.sweep(s.a,s.dx,s.dy,box)!==null);
 };
 Object.defineProperty(C,'_bmMirrorCollision1B',{value:true});
}
// Transparent silhouette: dark metal back, cyan polished face, small metal feet.
function drawMirror(scene,m){const c=scene.ctx,x=Math.round(m.x-scene.cameraX),y=Math.round(m.y-scene.cameraY);c.save();try{c.translate(x,y);c.rotate(m.orientation*Math.PI/2);c.rotate(Math.PI/4);
 c.fillStyle='#202735';c.fillRect(-14,-4,28,8);c.fillStyle='#414e60';c.fillRect(-13,-3,26,3);
 c.fillStyle='#648fa3';c.fillRect(-13,0,26,4);c.fillStyle='#b7e9f7';c.fillRect(-12,2,24,2);c.fillStyle='#f0fcff';c.fillRect(-10,3,8,1);
 c.fillStyle='#465464';c.fillRect(-15,-4,3,9);c.fillRect(12,-4,3,9);c.fillStyle='#91b4c3';c.fillRect(-15,3,3,2);c.fillRect(12,3,3,2);
 }finally{c.restore();}}
// Receivers occupy boundary tiles and remain independent of the tile collision map.
const RECEIVER={size:20,draw:32,y:336,frames:[288,336,384]};
function setReceivers(st,layout){const b=st.bounds,z=32,w=(b.r-b.l)/z,h=(b.b-b.t)/z;
 if(!Array.isArray(layout)||layout.some(v=>!Array.isArray(v)||v.length!==2||!v.every(Number.isInteger)||v[0]<0||v[0]>=w||v[1]<0||v[1]>=h||!(v[0]===0||v[0]===w-1||v[1]===0||v[1]===h-1))||new Set(layout.map(v=>v.join(','))).size!==layout.length)throw Error('Posição de receptor inválida');
 st.receivers=layout.map(([x,y],i)=>({id:i+1,x:b.l+(x+.5)*z,y:b.t+(y+.5)*z,size:RECEIVER.size,active:false,hits:0,activatedAt:null}));st.receiverHits=0;return st;}
function receiverHit(a,r,d,limit){const horizontal=d.x!==0,axis=horizontal?'x':'y',cross=horizontal?'y':'x',sign=d[axis],along=((horizontal?a.w:a.h)+r.size)/2,across=((horizontal?a.h:a.w)+r.size)/2;
 if(Math.abs(a[cross]-r[cross])>=across-EPS)return null;
 const delta=(r[axis]-a[axis])*sign;if(delta< -along+EPS||delta-along>limit+EPS)return null;return Math.max(0,delta-along);}
function drawReceiver(scene,r,time=0){const c=scene.ctx,x=r.x-scene.cameraX,y=r.y-scene.cameraY;c.save();try{
 // Dormant orb is dim; latched orb pulses through the three supplied blue frames.
 c.globalAlpha*=r.active?1:.48;const frame=r.active?[0,1,2,1][Math.floor(Math.max(0,time)*6)%4]:2;
 drawFrame(c,scene.assets.img('bmMirrorReceiver'),RECEIVER.frames[frame],RECEIVER.y,x,y,RECEIVER.draw);
 }finally{c.restore();}}
// Stage 2B: a room-local completion latch and a delayed native collectible.
const COMPLETION={seconds:.8,rewardType:'hp'};
function rewardPosition(scene,st,C){const z=C.size(scene.map),b=st.bounds,cx=(b.l+b.r)/2,cy=(b.t+b.b)/2,candidates=[];
 // The selection lobby uses -1 for its walkable black interior (not dungeon floor).
 // Only the opt-in reward laboratory is allowed to treat these cells as candidates.
 const lobby=st.rewardLobby===true&&scene.stageIndex===1&&st.map===scene.map&&z===32&&C.bounds(scene.map).w===13&&C.bounds(scene.map).h===10;
 const obstacles=[...(st.mirrors||[]),...(st.receivers||[]),...(st.emitters||[]).map(e=>e.sp),...(scene.spritesTP||[]),...(scene.spritesO||[]),...(scene.spritesPoder||[])];
 for(let ty=Math.floor(b.t/z)+1;ty<Math.ceil(b.b/z)-1;ty++)for(let tx=Math.floor(b.l/z)+1;tx<Math.ceil(b.r/z)-1;tx++){
  const tile=C.tile(scene.map,tx,ty),x=(tx+.5)*z,y=(ty+.5)*z;
  const type=Number(tile?.tipo);
  if(!tile||!Number.isFinite(type)||!(type>=0&&type<6||lobby&&type===-1)||C.solid(scene.map,tx,ty,{atravessa:0}))continue;
  if(obstacles.some(o=>Math.abs(o.x-x)<z*.75&&Math.abs(o.y-y)<z*.75))continue;
  candidates.push({tx,ty,x,y,dist:(x-cx)**2+(y-cy)**2});
 }return candidates.sort((a,b)=>a.dist-b.dist||a.ty-b.ty||a.tx-b.tx)[0]||null;
}
function completeIfReady(scene,st,C){if(!st.completionEnabled||st.completed||!st.receivers?.length||!st.receivers.every(r=>r.active))return false;
 if(st.dungeon){
  st.completed=true;st.completedAt=st.time;for(const p of scene.spritesTE)if(owned.get(p)===st&&!p._collisionExpired&&!p._bmMirrorEnd){finishAbsorb(p,'complete');p._collisionSweep=null;p._bmMirrorSegments=null;p._bmMirrorTarget=null;}
  scene.assets.play('bmMirrorComplete');return true;
 }
 const pos=rewardPosition(scene,st,C);if(!pos){if(!st.rewardError)console.warn('Espelhos 2B: nenhuma posição livre para a recompensa; conclusão não efetivada.');st.rewardError='no-free-reward-position';return false;}st.rewardError=null;
 if(typeof scene.gamer?.criarPoder!=='function'||!Array.isArray(scene.estagio?.sprites)||!Array.isArray(scene.spritesPoder))throw Error('Espelhos 2B: fábrica/registro nativo de recompensas indisponível');
 // Prepare the original object before publishing completion. Lab uses hp; a future agent can supply its existing collectible.
 const sprite=scene.gamer.criarPoder(COMPLETION.rewardType,pos.tx,pos.ty);if(!sprite||sprite.props?.tipo!=='poder')throw Error('Espelhos 2B: recompensa nativa inválida');
 sprite.x=pos.x;sprite.y=pos.y;sprite.props={...sprite.props,bmMirrorReward:true};
 st.reward={...pos,sprite,stage:scene.estagio,released:false};st.completed=true;st.completedAt=st.time||0;
 // In-flight magic stops being dangerous at the last receiver contact, not a frame later.
 for(const p of scene.spritesTE)if(owned.get(p)===st&&!p._collisionExpired&&!p._bmMirrorEnd){finishAbsorb(p,'complete');p._collisionSweep=null;p._bmMirrorSegments=null;p._bmMirrorTarget=null;}
 scene.assets.play('bmMirrorComplete');return true;
}
function updateReward(scene,st,C){const r=st.reward;if(!st.completed||!r||r.released||scene.map!==st.map||scene.pc!==st.pc||scene.estagio!==r.stage||st.time-st.completedAt+EPS<COMPLETION.seconds)return false;
 if(st.dungeon){
  const list=r.stage.sprites;if(!list.includes(r.sprite))list.push(r.sprite);r.released=true;C.sync(r.sprite,scene.map);return true;
 }
 // Native pickup removes from estagio.sprites. Register there as well so it never splices an unrelated sprite.
 const list=scene.estagio.sprites,index=list.length;if(!list.includes(r.sprite))list.push(r.sprite);
 // Scene.incluirInimigos walks this list using spriteCounter. Consume the newly appended entry exactly once.
 if(Number.isInteger(scene.spriteCounter)&&scene.spriteCounter<index){C.sync(r.sprite,scene.map);r.released=true;return true;}
 if(!scene.spritesPoder.includes(r.sprite))scene.adicionar(r.sprite);if(scene.spriteCounter===index)scene.spriteCounter++;C.sync(r.sprite,scene.map);r.released=true;return true;
}
// Visual-only transition: ease movement and opacity, with a restrained arrival pulse.
const clamp01=v=>Math.max(0,Math.min(1,v));
const smooth01=v=>{const t=clamp01(v);return t*t*(3-2*t);};
function drawCompletion(scene,st){if(!st.completed||!st.reward||st.reward.released)return;const t=clamp01((st.time-st.completedAt)/COMPLETION.seconds),r=st.reward,c=scene.ctx;
 const progress=smooth01(t/.88),opacity=.68*smooth01(t/.16)*(1-smooth01((t-.70)/.30));
 const pulse=.32*smooth01((t-.46)/.26)*(1-smooth01((t-.76)/.24));
 const img=scene.assets.img('object2');
 c.save();try{const base=c.globalAlpha;
  if(opacity>EPS){c.globalAlpha=base*opacity;for(const receiver of st.receivers){const x=receiver.x+(r.x-receiver.x)*progress-scene.cameraX,y=receiver.y+(r.y-receiver.y)*progress-scene.cameraY;drawFrame(c,img,Math.floor(st.time*FRAME.rate)%3*48,FRAME.y,x,y,14-4*progress);}}
  if(pulse>EPS){c.globalAlpha=base*pulse;drawFrame(c,img,(9+Math.floor(st.time*12)%3)*48,192,r.x-scene.cameraX,r.y-scene.cameraY,28+6*smooth01((t-.46)/.42));}
 }finally{c.restore();}}
function setMirrors(st,layout){st.mirrors=layout.map(([x,y,o],i)=>({id:i+1,x:(x+.5)*32,y:(y+.5)*32,size:22,orientation:o}));st.reflections=st.rotations=st.absorptions=st.cycles=st.limits=0;return st;}
function configure(scene,layout){const st=states.get(scene);if(!st)throw Error('Abra o laboratório 1C');if(!Array.isArray(layout)||layout.some(v=>!Array.isArray(v)||v.length!==3||!v.every(Number.isInteger)||v[0]<1||v[0]>11||v[1]<1||v[1]>8||v[2]<0||v[2]>3)||new Set(layout.map(v=>v.slice(0,2).join(','))).size!==layout.length)throw Error('Layout inválido');for(const p of [...scene.spritesTE,...scene.spritesT])if(owned.get(p)===st||isPlayerFire(p)){p._collisionExpired=true;if(!scene.toRemove.includes(p))scene.toRemove.push(p);}clearLabFades(scene);st.cycleDemo=false;setMirrors(st,layout);return status(scene);}

function injectCycle(scene,C,SpriteClass){const st=states.get(scene);if(!st||!st.cycleDemo||st.mirrors.length!==4)throw Error('Abra o laboratório de ciclo');return fire(scene,st,2,st.mirrors[0].x+24,st.mirrors[0].y,C,SpriteClass);}
// BM_MIRROR_DUNGEON_4C1: isolated room state, owned by map.
function dungeonList(map){return dungeonStates.get(map)||[];}
function stateFor(scene){if(scene?.stageIndex!==0)return states.get(scene);const list=dungeonList(scene.map);return list.find(r=>inside(r.floor,scene.pc.x,scene.pc.y))||list[0];}
function mountDungeon(scene,map,stage,world,item,roomId,C,SpriteClass){
 if(!map||stage?.mapa!==map||!Array.isArray(stage.sprites)||!item||item.props?.tipo!=='objeto'||item.props?.subtipo!=='colecionavel'||dungeonList(map).some(r=>r.roomId===roomId||r.reward.sprite===item))return false;
 const b=world.origin,z=C.size(map);if(z!==32)return false;
 const bounds=roomBounds(map,b,world.width,world.height,C),floor=roomBounds(map,{x:b.x+1,y:b.y+1},world.width-2,world.height-2,C);
 if(dungeonList(map).some(r=>bounds.l<r.bounds.r&&bounds.r>r.bounds.l&&bounds.t<r.bounds.b&&bounds.b>r.bounds.t))return false;
 const st={dungeon:true,roomId,map,pc:scene.pc,bounds,floor,time:0,shots:0,hits:0,exits:0,emitters:[],completionEnabled:true};
 setMirrors(st,world.mirrors);setReceivers(st,world.receivers.map(([x,y])=>[x-b.x,y-b.y]));
 for(const [x,y,d,phase] of world.emitters){const sp=new SpriteClass({x:(x+.5)*z,y:(y+.5)*z,w:20,h:20,vm:0,direcao:d,imgX:0,imgY:0,imagem:'gargoyle',renderOffset:{x:-15,y:-15},props:{tipo:'bmMirrorEmitter'}});sp.scene=scene;st.emitters.push({sp,d,next:phase??.4});}
 const [tx,ty]=world.reward,[x,y]=world.rewardPixel||[(tx+.5)*z,(ty+.5)*z];
 if(!Number.isFinite(x)||!Number.isFinite(y)||!inside(floor,x,y)||Math.floor(x/z)!==tx||Math.floor(y/z)!==ty)return false;
 if(world.rewardPixel&&(x!==(floor.l+floor.r)/2||y!==(floor.t+floor.b)/2||st.mirrors.some(m=>Math.abs(x-m.x)<24&&Math.abs(y-m.y)<24)))return false;
 item.x=x;item.y=y;st.reward={tx,ty,x,y,sprite:item,stage,released:false};
 dungeonStates.set(map,[...dungeonList(map),st]);return true;
}
function installDungeon(SceneClass,C,SpriteClass){
 installCleanup(C);installMirrors(C);const proto=SceneClass.prototype;if(proto._bmMirrorDungeon4B)return;
 const mover=proto.mover,draw=proto.desenhar;
 proto.mover=function(dt,...args){const list=this.stageIndex===0?dungeonList(this.map).filter(r=>r.pc===this.pc):[];
  if(!list.length||this.paused||this.theEnd>0||this.pc.vidas<=0||!Number.isFinite(dt)||dt<=0)return mover.call(this,dt,...args);
  for(const st of list){const present=inside(st.floor,this.pc.x,this.pc.y);if(present||st.completed){const end=st.time+dt;
   if(!st.completed)for(const e of st.emitters)while(e.next<=end+EPS){const d=DIR[e.d],age=Math.max(0,end-e.next),p=fire(this,st,e.d,e.sp.x+d.x*12,e.sp.y+d.y*12,C,SpriteClass),normal=p.mover;p.mover=function(){this.mover=normal;if(age>EPS)return normal.call(this,age);};e.next+=2.8;}
   st.time=end;}}
  const result=mover.call(this,dt,...args);for(const st of list)if(this.stageIndex===0&&this.map===st.map&&this.pc===st.pc&&this.pc.vidas>0)updateReward(this,st,C);return result;
 };
 proto.desenhar=function(...args){const list=this.stageIndex===0?dungeonList(this.map):[];for(const st of list){for(const e of st.emitters){this.ctx.save();try{if(st.completed)this.ctx.globalAlpha*=.5;e.sp.desenhar(this.ctx);}finally{this.ctx.restore();}}for(const m of st.mirrors)drawMirror(this,m);for(const r of st.receivers)drawReceiver(this,r,st.time);}const result=draw.apply(this,args);if(list.length){drawMirrorFades(this);for(const st of list)drawCompletion(this,st);}return result;};
 Object.defineProperty(proto,'_bmMirrorDungeon4B',{value:true});
}
function dungeonStatus(map,roomId){const st=roomId===undefined?dungeonList(map)[0]:dungeonList(map).find(r=>r.roomId===roomId);return st?{roomId:st.roomId,completed:!!st.completed,activated:st.receivers.filter(r=>r.active).length,total:st.receivers.length,shots:st.shots,rotations:st.rotations,released:st.reward.released}:null;}
function dungeonStatuses(map){return dungeonList(map).map(r=>dungeonStatus(map,r.roomId));}
const api={mountDungeon,installDungeon,dungeonStatus,dungeonStatuses,manualLayout,COMPLETION,rewardPosition,completeIfReady,updateReward,drawCompletion,RECEIVER,setReceivers,receiverHit,drawReceiver,LIMIT,FADE,mirrorFades,drawMirrorFades,drawMirror,injectCycle,reflected,mirrorHit,travel,setMirrors,configure,MODEL,ORIGIN,FRAME,roomBounds,segment,gain,move,fire,cleanup,install,playerImpact,status};if(typeof module==='object'&&module.exports)module.exports=api;else{root.BMMagicProjectileLab=api;const query=new URLSearchParams(root.location.search);install(Scene,CollisionSystem,Sprite,query.get('bmMagicLab')==='1'&&!query.has('rooms')&&!query.has('bmProjectileLab'),query.get('bmMirrorCombat')==='1',query.get('bmMirrorMode')||'normal');if(query.get('bmMirrorMode')==='cycle')root.BMMagicProjectileLab.testCycle=scene=>injectCycle(scene,CollisionSystem,Sprite);}
})(typeof globalThis==='object'?globalThis:this);
