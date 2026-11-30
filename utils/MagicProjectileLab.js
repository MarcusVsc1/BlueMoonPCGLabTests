/* Optional manual mirror fixtures. Production uses MirrorPuzzleRuntime directly. */
(function(root){'use strict';
const runtime=typeof module==='object'&&module.exports?require('./MirrorPuzzleRuntime'):root.MirrorPuzzleRuntime;
const {roomBounds,fire,setMirrors,setReceivers,drawMirror,drawReceiver,drawMirrorFades,drawCompletion,updateReward,status,clearFades:clearLabFades,isPlayerFire,COMPLETION,DIR,EPS}=runtime;
const states=new WeakMap();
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
function preparePreviewReward(scene,st,C){
 const pos=rewardPosition(scene,st,C);if(!pos){if(!st.rewardError)console.warn('Espelhos 2B: nenhuma posição livre para a recompensa; conclusão não efetivada.');st.rewardError='no-free-reward-position';return false;}st.rewardError=null;
 if(typeof scene.gamer?.criarPoder!=='function'||!Array.isArray(scene.estagio?.sprites)||!Array.isArray(scene.spritesPoder))throw Error('Espelhos 2B: fábrica/registro nativo de recompensas indisponível');
 // Prepare the original object before publishing completion. Lab uses hp; a future agent can supply its existing collectible.
 const sprite=scene.gamer.criarPoder(COMPLETION.rewardType,pos.tx,pos.ty);if(!sprite||sprite.props?.tipo!=='poder')throw Error('Espelhos 2B: recompensa nativa inválida');
 sprite.x=pos.x;sprite.y=pos.y;sprite.props={...sprite.props,bmMirrorReward:true};
 st.reward={...pos,sprite,stage:scene.estagio,released:false};return true;
}
function releasePreviewReward(scene,st,C){const r=st.reward;
 // Native pickup removes from estagio.sprites. Register there as well so it never splices an unrelated sprite.
 const list=scene.estagio.sprites,index=list.length;if(!list.includes(r.sprite))list.push(r.sprite);
 // Scene.incluirInimigos walks this list using spriteCounter. Consume the newly appended entry exactly once.
 if(Number.isInteger(scene.spriteCounter)&&scene.spriteCounter<index){C.sync(r.sprite,scene.map);r.released=true;return true;}
 if(!scene.spritesPoder.includes(r.sprite))scene.adicionar(r.sprite);if(scene.spriteCounter===index)scene.spriteCounter++;C.sync(r.sprite,scene.map);r.released=true;return true;
}
function reset(scene){const st=states.get(scene);if(!st)return;clearLabFades(scene);for(const list of [scene.spritesTE,scene.toRemove,scene.spritesXP,scene.spritesE,scene.spritesPoder])if(Array.isArray(list))for(let i=list.length-1;i>=0;i--)if(runtime.owns(list[i],st)||list[i]===st.target||st.enemies?.includes(list[i])||list[i]===st.reward?.sprite||list[i].props?.bmMagicImpact)list.splice(i,1);const stage=st.reward?.stage,idx=stage?.sprites.indexOf(st.reward.sprite)??-1;if(idx>=0){stage.sprites.splice(idx,1);if(scene.estagio===stage&&Number.isInteger(scene.spriteCounter)&&scene.spriteCounter>idx)scene.spriteCounter--;}states.delete(scene);runtime.unregisterPreview(scene,st);}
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
function install(SceneClass,C,SpriteClass,enabled=false,combat=false,mode='normal'){runtime.installCollision(C);if(!enabled)return;const proto=SceneClass.prototype;if(proto._bmMagicLab1A)return;const mover=proto.mover,draw=proto.desenhar,clear=proto.limparCena;
 function active(s){return s.stageIndex===1&&s.map&&s.pc&&C.bounds(s.map).w===13&&C.bounds(s.map).h===10&&C.size(s.map)===32;}
 function state(s){let st=states.get(s);if(st&&st.map===s.map&&st.pc===s.pc)return st;reset(s);const z=32;st={map:s.map,pc:s.pc,bounds:roomBounds(s.map,{x:0,y:0},13,10,C),time:0,shots:0,hits:0,exits:0,emitters:[]};
 // Cross mode: four incoming directions, two empty intersections, two extra reflections.
 const manual=!combat?manualLayout(mode):null;st.manualMode=manual?mode:null;const cross=mode==='cross'&&!combat, receiver=(mode==='receiver'||mode==='reward'||!!manual)&&!combat;st.completionEnabled=(mode==='reward'||!!manual)&&!combat;st.rewardLobby=st.completionEnabled;
 const emitters=manual?manual.emitters:receiver?[[0,3,2,.4],[5,0,0,1.0]]:cross?[[0,5,2,.4],[12,5,1,1.8],[6,0,0,.4+32/140],[6,9,3,1.8]]:[[0,3,2,.4],[12,6,1,1.0],[5,0,0,1.6],[7,9,3,2.2]];
 for(const [x,y,d,phase] of emitters){const sp=new SpriteClass({x:(x+.5)*z,y:(y+.5)*z,w:20,h:20,vm:0,direcao:d,imgX:0,imgY:0,imagem:'gargoyle',renderOffset:{x:-15,y:-15},props:{tipo:'bmMirrorEmitter'}});sp.scene=s;st.emitters.push({sp,d,next:phase});}setMirrors(st,manual?manual.mirrors:receiver?[[3,3,3],[3,6,2],[9,6,1],[9,2,3],[5,4,1]]:combat?[[5,4,0]]:cross?[[3,5,1],[9,5,3],[6,2,1],[6,7,3],[3,1,3],[9,8,1]]:mode==='chain'?[[3,3,0],[3,6,2],[9,6,1],[9,2,3]]:mode==='cycle'?[[4,3,3],[8,3,0],[8,6,1],[4,6,2]]:[[3,3,0],[9,6,2],[5,4,3],[7,5,1]]);
 if(receiver)setReceivers(st,manual?manual.receivers:[[12,2],[0,4]]);
 if(mode==='chain')st.emitters=st.emitters.slice(0,1);if(mode==='cycle'){st.emitters=[];st.cycleDemo=true;st.nextCycle=.5;}states.set(s,st);st.prepareReward=preparePreviewReward;st.releaseReward=releasePreviewReward;runtime.registerPreview(s,st);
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
function configure(scene,layout){const st=states.get(scene);if(!st)throw Error('Abra o laboratório 1C');if(!Array.isArray(layout)||layout.some(v=>!Array.isArray(v)||v.length!==3||!v.every(Number.isInteger)||v[0]<1||v[0]>11||v[1]<1||v[1]>8||v[2]<0||v[2]>3)||new Set(layout.map(v=>v.slice(0,2).join(','))).size!==layout.length)throw Error('Layout inválido');for(const p of [...scene.spritesTE,...scene.spritesT])if(runtime.owns(p,st)||isPlayerFire(p)){p._collisionExpired=true;if(!scene.toRemove.includes(p))scene.toRemove.push(p);}clearLabFades(scene);st.cycleDemo=false;setMirrors(st,layout);return status(scene);}

function injectCycle(scene,C,SpriteClass){const st=states.get(scene);if(!st||!st.cycleDemo||st.mirrors.length!==4)throw Error('Abra o laboratório de ciclo');return fire(scene,st,2,st.mirrors[0].x+24,st.mirrors[0].y,C,SpriteClass);}
function bindPreviewReward(st){if(!st.dungeon){st.prepareReward??=preparePreviewReward;st.releaseReward??=releasePreviewReward;}}
const api={...runtime,manualLayout,rewardPosition,injectCycle,configure,install,
 travel(p,dt,C,st,magic,native){bindPreviewReward(st);return runtime.travel(p,dt,C,st,magic,native);},
 completeIfReady(scene,st,C){bindPreviewReward(st);return runtime.completeIfReady(scene,st,C);},
 updateReward(scene,st,C){bindPreviewReward(st);return runtime.updateReward(scene,st,C);}};
if(typeof module==='object'&&module.exports)module.exports=api;else{
 const query=new URLSearchParams(root.location.search);
 // Compatibility for older test/debug clients; the game no longer uses this facade.
 root.BMMagicProjectileLab=api;
 install(Scene,CollisionSystem,Sprite,query.get('bmMagicLab')==='1'&&!query.has('rooms')&&!query.has('bmProjectileLab'),query.get('bmMirrorCombat')==='1',query.get('bmMirrorMode')||'normal');
 if(query.get('bmMirrorMode')==='cycle')api.testCycle=scene=>injectCycle(scene,CollisionSystem,Sprite);
}
})(typeof globalThis==='object'?globalThis:this);
