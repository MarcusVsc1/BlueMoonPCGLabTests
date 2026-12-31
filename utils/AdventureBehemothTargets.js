/* BM_BEHEMOTH_V1 — what grows in the room and Lyra may strike (15L.3B.2): crystals, roots and plants of a theme, as targets of the engine.
 * Each one is a native enemy that neither moves nor touches: sword, magic, pierce, blast, burn, Convergência and damage numbers are those of the
 * game. Summoned, so it gives nothing; and it never dies as an enemy (the ward keeps a breath of life), so it is not counted as one either. */
(function(root){'use strict';
const BREATH=.01;
function create(scene,f,note){const held=new Map(),burnt=new WeakSet(),theme=()=>f.course.theme;let forced=false;
 const drop=t=>{t.gone=true;t.e.vidas=0;if(!scene.toRemove.includes(t.e))scene.toRemove.push(t.e);held.delete(t.id);};
 function make(q){const t={id:q.id,gone:false,down:false,rang:new WeakSet()},hard=q.ward==='duro',tall=q.kind==='grande'?26:q.kind==='carnivora'?20:q.kind==='cristal'?14:0,w=q.w+6,h=q.h+6;
  // Taller than its base, as it is seen: the blade finds the crystal, not only its foot.
  const e=t.e=new Sprite({x:q.x,y:q.y,w:q.w,h:q.h,direcao:0,vidas:q.hp??1,maxVidas:q.hp??1,imagem:'behemoth:alvo',collisionBox:{w:q.w,h:q.h},hurtBox:{w,h:h+tall,offsetX:0,offsetY:-tall/2},props:{tipo:'npc',modelo:'behemoth-alvo',summoned:true}});
  Object.assign(e,{scene,imune:0,atingido:0,charStop:0,_bmAdventureDefense:0,_bmAdventureContactDamage:0,desenhar(){},mover(dt,real=dt){this.imune=Math.max(0,this.imune-real);this.atingido=Math.max(0,this.atingido-real);},
   colidiuCom(o){if(o===scene.pc||t.gone||t.down||!CollisionSystem.intersects(this,o))return false;if(!hard||o.props?.modelo!=='espada')return true;if(!t.rang.has(o)){t.rang.add(o);note('duro',{x:q.x,y:q.y});}return false;},
   _bmWard:Object.freeze({immune:()=>hard,block(){note('duro',{x:q.x,y:q.y});},get floor(){return BREATH;},struck(){if(e.vidas<=BREATH*2)t.down=true;}})});
  scene.spritesE.push(e);held.set(q.id,t);}
 /* Fire on the walls of thorns: magic (more, the more charged), the Convergência and a sword that burns. The Erupção comes by the course. */
 function scorch(){const T=theme();if(!T?.burn||!T.busy())return;const flame=root.BMAdventureSkills.trait(scene,'burn');
  for(const o of scene.spritesT){if(burnt.has(o))continue;if(o.props?.modelo==='fireball'){if(T.burn(o.x,o.y,5)){T.burn(o.x,o.y,[5,26,52][o._bmMagic?.stage??0]);burnt.add(o);if(!scene.toRemove.includes(o))scene.toRemove.push(o);}}
   else if(o.props?.modelo==='espada'&&flame)for(const q of o._swordBlade??[])T.burn(q.x,q.y,Math.min(q.w,q.h)/2);}}
 function sync(){const T=theme();if(!T?.things)return;for(const t of [...held.values()])if(t.down){drop(t);T.felled(t.id,'lyra');}
  const l=T.things(),now=new Set(l.map(q=>q.id));for(const t of [...held.values()])if(!now.has(t.id))drop(t);for(const q of l)if(!held.has(q.id))make(q);}
 return {sync,scorch,held,
  /* What stops Lyra, and only her: held by the feet she does not walk, but turns, strikes and casts. Going away from inside is always allowed. */
  stops(box,delta,axis){const T=theme();if(!delta||!T)return delta;if(!forced&&T.holding?.())return 0;const h=axis==='x',d=Math.sign(delta);for(const q of T.solids?.()??[]){if(Math.abs(h?box.y-q.y:box.x-q.x)>=(h?box.h+q.h:box.w+q.w)/2-.01)continue;const way=((h?q.x-box.x:q.y-box.y))*d;if(way<=0)continue;delta=d*Math.min(Math.abs(delta),Math.max(0,way-(h?box.w+q.w:box.h+q.h)/2));}return delta;},
  // Pushed by something: roots do not hold against it.
  free(go){forced=true;try{return go();}finally{forced=false;}},
  open:(x,y,m=13)=>!(theme()?.solids?.()??[]).some(q=>Math.abs(q.x-x)<(q.w+m)/2&&Math.abs(q.y-y)<(q.h+m)/2),
  clear(){for(const t of [...held.values()])drop(t);}};}
root.BMAdventureBehemothTargets=Object.freeze({create});})(globalThis);
