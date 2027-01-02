/* BM_SLIME_V1 — the slime of the Adventure: it only moves in hops, splits once when it dies and, in its variant, spits goo at each aggressive hop.
 * A progenitor is one family: nothing is given when it falls, each half gives its share of the experience and of the charge of the Ultimate, and the
 * last one to fall concludes the family (one kill, one draw of loot). AdventureCombat keeps the only transaction of HP and rewards and asks here
 * what the body is worth. Hops are simulated on the floor; the height is only a picture. No shared RNG: who wanders has a stream of its own. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSlime=api;})(globalThis,function(root){
'use strict';
const KIND='slime',VARIANT='slime-gosma',TILE=32,EPS=1e-9,STEP=1/60;
const config=Object.freeze({
 // Of the size of the other species (30 px drawn, 12 px on the floor). hurt: what can be hit, the useful width of the body.
 size:Object.freeze({common:Object.freeze({whole:1.15,half:.85}),shooter:Object.freeze({whole:1.25,half:.9})}),
 body:Object.freeze({floor:12,hurt:16}),
 half:Object.freeze({hp:25,defense:0,damage:0,xp:0}),
 hop:Object.freeze({whole:Object.freeze({rest:.6,windup:.2,air:.4,recover:.1,height:12}),half:Object.freeze({rest:.35,windup:.15,air:.3,recover:.08,height:9})}),
 roam:Object.freeze({rest:Object.freeze([1.5,3]),radius:96,still:.25,tries:8,portal:80,margin:4}),
 split:Object.freeze({duration:.4,rest:Object.freeze([.2,.4]),immunity:.3,reach:Object.freeze([24,18,12])}),
 shot:Object.freeze({damage:20,speed:180,whole:Object.freeze({range:128,size:12}),half:Object.freeze({range:96,size:9})})
});
const states=new WeakMap(),stages=new WeakMap(),shots=new WeakMap();
const Catalog=()=>root.BMAdventureEnemyCatalog,Nav=()=>root.BMAdventureEnemyNavigation,Solid=()=>CollisionSystem,Isolation=()=>root.BMAdventurePuzzleCombatIsolation;
const active=s=>s?._bmMode==='adventure'&&s._bmAdventure?.combatEnabled===true&&s.stageIndex===s._bmAdventure.stageIndex&&!!s.estagio;
const is=e=>e?.props?.modelo===KIND&&e.props.tipo==='npc';
const shooter=e=>e?._bmAdventureVariant===VARIANT,isHalf=e=>!!e?._bmFamily,part=e=>isHalf(e)?'half':'whole';
function hash(text){let h=2166136261;for(const c of String(text)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296;}

/* ---- body ---- the floor box, the vulnerable one and the picture follow the same scale, with the feet always on the lower edge of the box. */
function shape(e){const k=config.size[shooter(e)?'shooter':'common'][part(e)],{floor,hurt}=config.body;
 Object.assign(e,{w:floor*k,h:floor*k,collisionBox:{w:floor*k,h:floor*k},hurtBox:{w:hurt*k,h:floor*k},renderSize:30*k,renderOffset:{x:-15*k,y:-24*k},lifebar:isHalf(e)?18:23});return e;}
/* Called by the factory of the game: a slime of the common look, still without attributes. */
function body(x,y,target){const behavior=()=>{};behavior._bmAdventurePursuitTarget=target;
 return shape(new Sprite({x:x*TILE+TILE/2,y:y*TILE+TILE/2,w:12,h:12,vm:160,imgX:1,imgY:0,frame:1,vidas:1,maxVidas:1,imagem:'monster',comportar:behavior,props:{tipo:'npc',modelo:KIND}}));}
function mark(e,p){if(p?.kind!==KIND||!is(e))return false;e._bmSlime=Object.freeze({difficulty:p.difficulty??1,phase:p.phase??0,key:`${p.slot??'arena'}:${p.x},${p.y}`});
 if(p.variantId===VARIANT&&['elite','common'].includes(p.variantClassification)){e._bmAdventureVariant=VARIANT;e._bmAdventureVariantClassification=p.variantClassification;if(p.variantClassification==='elite')e._bmAdventureUltimateKind='elite';shape(e);}return true;}
const origin=e=>e._bmSlime??{difficulty:1,phase:e.scene?._bmAdventure?.phaseIndex??0,key:'solto'};
/* Directed diagnosis (bmAdventureElite=slime), with the rules of the other species: the elite map of the phase, when it has a slime. */
function deployment(plan,elitePlan,mapId,mode){if(!plan||!elitePlan?.selected||mapId!==elitePlan.selected.mapId||mode!==KIND&&!(mode==='on'&&elitePlan.selected.variantId===VARIANT))return null;
 const p=plan.enemies.find(e=>e.kind===KIND);return Object.freeze({variantId:VARIANT,kind:KIND,classification:'elite',slot:p?.slot??null,reason:p?'selected':'no-slime-in-roster'});}
function decorate(entries,d){return d?.slot!=null?entries.map(p=>p.slot===d.slot?{...p,variantId:d.variantId,variantClassification:d.classification}:p):entries;}

/* ---- hops ---- rest, windup, air, land (the landing and the recovery are one time). Leftover time goes on to the next moment, so the frame rate
 * changes nothing. A hop is one cell at most, along one axis; it is fixed when the windup begins and in the air nothing corrects it. */
const SIDES=[[0,-1],[-1,0],[1,0],[0,1]];
function state(s,e,pace=1){let t=states.get(e);if(!t||t.map!==s.map||t.run!==s._bmAdventure){t={map:s.map,run:s._bmAdventure,phase:'rest',left:0,hostile:false,attack:false,ux:0,uy:0,distance:0,base:0,hops:0,draws:0,landed:9,home:{x:e.x,y:e.y}};repose(e,t,wait(s,e,t),pace);states.set(e,t);}return t;}
const draw=(s,e,t)=>hash(`${s._bmAdventure.seed}:${s._bmAdventure.phaseIndex??0}:${s._bmAdventure.mapIndex??0}:${origin(e).key}:${e._bmFamily?e._bmFamilyShare.index:''}:slime:${t.draws++}`);
function wait(s,e,t){if(t.hostile)return config.hop[part(e)].rest;const [a,b]=config.roam.rest,w=a+(b-a)*draw(s,e,t);return doorway(s,e)?Math.min(w,.3):w;}
/* In the first visit the hops are as long as ever, but rarer: before each one it waits the time of its whole cycle once more (pace .5). */
function repose(e,t,base,pace){const H=config.hop[part(e)];t.base=base;t.left=base+(base+H.windup+H.air+H.recover)*(1/pace-1);}
// The door of the puzzle that Lyra is solving, when the slime is in the way of whoever leaves.
function doorway(s,e){const I=Isolation();if(!I?.inside(s))return null;const r=I.region(s);return (r.doors||[r.door]).map(d=>({x:(d.x+.5)*TILE,y:(d.y+.5)*TILE})).find(d=>Math.hypot(e.x-d.x,e.y-d.y)<1.5*TILE)??null;}
function face(e,x,y){if(Math.abs(x)>EPS||Math.abs(y)>EPS)e.direcao=Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0);}
/* Towards Lyra, by the navigation of the game; with no floor to gain it hops in place, looking at her. Nobody pushes it, so it does not land on another enemy. */
function aim(s,e,t){const d=Nav().hop(s,e,TILE,t.ux||t.uy?{x:t.ux,y:t.uy}:null,(x,y)=>s.spritesE.some(o=>{const to=landing(o),n=Math.hypot(to.x-x,to.y-y);return o!==e&&o.vidas>0&&n<TILE/2&&n<Math.hypot(to.x-e.x,to.y-e.y)-EPS;}));
 t.ux=d.x;t.uy=d.y;t.distance=d.distance;t.attack=true;t.to={x:e.x+d.x*d.distance,y:e.y+d.y*d.distance};}
// Where another one is going to be: two slimes may leave at the same time for the same spot.
const landing=o=>{const t=states.get(o);return t?.attack&&['windup','air'].includes(t.phase)?t.to:o;};
/* Somewhere near its home, never into the reach of Lyra (she is the one who gets closer), nor to a portal, a closed arena, a trap or another enemy. */
function roam(s,e,t){const R=config.roam,door=doorway(s,e),from={x:e.x,y:e.y};t.attack=false;
 if(door){let best=null;for(const [ux,uy] of SIDES){const n=Nav().reach(s,e,ux,uy,TILE),far=Math.hypot(e.x+ux*n-door.x,e.y+uy*n-door.y);if(n>=8&&(!best||far>best.far+EPS))best={ux,uy,distance:n,far};}if(!best)return false;Object.assign(t,{ux:best.ux,uy:best.uy,distance:best.distance});return true;}
 if(Isolation()?.inside(s)||draw(s,e,t)<R.still)return false;
 const portals=root.BMAdventurePhases?.status(s)?.portals??[],arenas=(s.map._bmCombatArenas??[]).filter(a=>a.state==='ready'),near=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const allowed=q=>{const cell=`${Math.floor(q.x/TILE)},${Math.floor(q.y/TILE)}`,home=near(q,t.home);
  return (home<=R.radius||home<near(from,t.home))&&near(q,s.pc)>=Catalog().aggro.activation*TILE+R.margin&&portals.every(p=>near(q,p)>=R.portal||near(q,p)>near(from,p))&&
   arenas.every(a=>!a.cells.has(cell)&&!a.gates.some(g=>g.x+','+g.y===cell))&&(s.spritesSpike??[]).every(p=>near(p,q)>=TILE)&&s.spritesE.every(o=>o===e||near(o,q)>=TILE*.75);};
 for(let i=0;i<R.tries;i++){const [ux,uy]=SIDES[Math.floor(draw(s,e,t)*SIDES.length)],n=TILE;
  if(Nav().reach(s,e,ux,uy,n)<n-EPS||!allowed({x:e.x+ux*n,y:e.y+uy*n}))continue;Object.assign(t,{ux,uy,distance:n});return true;}
 return false;}
function next(s,e,t,pace){const H=config.hop[part(e)];
 if(t.phase==='rest'){if(t.hostile)aim(s,e,t);else if(!roam(s,e,t)){repose(e,t,wait(s,e,t),pace);return;}face(e,t.ux,t.uy);t.phase='windup';t.left=H.windup;}
 else if(t.phase==='windup'){t.phase='air';t.left=H.air;t.hops++;if(t.attack&&shooter(e))shoot(s,e,t);root.BMAdventureSlimeView?.hop(s,e);}
 else if(t.phase==='air'){land(e,t);root.BMAdventureSlimeView?.land(s,e);}
 else{t.phase='rest';repose(e,t,wait(s,e,t),pace);}}
function land(e,t){t.phase='land';t.left=config.hop[part(e)].recover;t.landed=0;e.vx=e.vy=0;}
/* What stops it (a stun, the combat that goes away, an arena that closes): on the floor at once, and a hop not begun is lost with its shot. */
function settle(e){const t=states.get(e);e.vx=e.vy=0;if(!t)return;if(t.phase==='air')land(e,t);else if(t.phase==='windup'){t.phase='rest';t.left=config.hop[part(e)].rest;}}
/* acts: what the aggro of the game says now. pace: of the first visit, see repose; what is left of that wait goes with it. */
function step(s,e,dt,combatDt,acts,pace=1){
 const stunned=e.charStop>0||e.atingido>0;if(e.imune>0&&e.atingido<=0)e.imune-=combatDt;if(e.atingido>0)e.atingido-=combatDt;if(e.charStop>0)e.charStop-=dt;
 const t=state(s,e,pace);if(!(dt>0)||!Number.isFinite(dt))return;t.landed+=dt;
 if(stunned){settle(e);return;}
 if(pace===1&&t.phase==='rest'&&t.base>0)t.left=Math.min(t.left,t.base);
 if(acts!==t.hostile&&t.phase!=='air'){t.hostile=acts;if(!acts){t.home={x:e.x,y:e.y};Nav().forget(e);}if(t.phase==='windup'&&!acts)t.phase='rest';if(t.phase==='rest'){const left=t.left;repose(e,t,acts?config.hop[part(e)].rest:wait(s,e,t),pace);if(acts)t.left=Math.min(left,t.left);}}
 let left=dt;
 while(left>EPS){const take=Math.min(left,t.left,t.phase==='air'?STEP:Infinity);
  if(t.phase==='air'){const v=t.distance/config.hop[part(e)].air;e.vx=t.ux*v;e.vy=t.uy*v;Solid().withPlayerApproach(e,()=>Solid().move(e,take));}
  t.left-=take;left-=take;if(t.left<=EPS)next(s,e,t,pace);}
 if(t.phase!=='air')e.vx=e.vy=0;}
const airborne=e=>states.get(e)?.phase==='air';
/* For the picture: the moment, how far into it, and the height of a parabola that is zero at both ends. */
function look(e){const t=states.get(e);if(!t)return {phase:'rest',q:0,z:0,landed:9,hops:0};const H=config.hop[part(e)],total={windup:H.windup,air:H.air,land:H.recover}[t.phase],q=total?Math.max(0,Math.min(1,1-t.left/total)):0;
 return {phase:t.phase,q,z:t.phase==='air'?4*q*(1-q)*H.height*(.5+.5*t.distance/TILE):0,landed:t.landed,hops:t.hops};}

/* ---- goo ---- the nature of this shot: physical, straight, over water and chasms, stopped by whatever is solid and by the place of a puzzle. */
function shoot(s,e,t){const S=config.shot,c=S[part(e)],o=origin(e),shot=new Sprite({x:e.x+t.ux*e.w/2,y:e.y+t.uy*e.h/2,w:c.size*.75,h:c.size*.75,vm:S.speed,a:Math.atan2(t.uy,t.ux),ortogonal:1,imagem:'monster',props:{tipo:'tiroE',modelo:'goo'},mover:fly,desenhar(ctx){root.BMAdventureSlimeView?.shot(ctx,this);}});
 shot._bmAdventureDamage=Catalog().grow({...config.half,damage:S.damage},o.difficulty,o.phase).damage;shot._bmGooSize=c.size;
 const cause=root.BMAdventureDeathCause?.enemy(e);if(cause)shot._bmDamageSource={...cause,detail:'Gosma'};
 shots.set(shot,{left:c.range});s.adicionar(shot);return shot;}
function fly(dt){const r=shots.get(this);if(!(dt>0))return;
 // The last stretch is checked against Lyra before it goes: it only disappears on the following step.
 if(!(r.left>EPS)||Isolation()?.blockedCell(this.scene,Math.floor(this.x/TILE),Math.floor(this.y/TILE)))return burst(this);
 const x=this.x,y=this.y;Sprite.prototype.mover.call(this,Math.min(dt,r.left/this.vm));r.left-=Math.hypot(this.x-x,this.y-y);}
/* It ends with the fade of every shot of the game; the view turns it into a splash. */
function burst(shot){if(!shot._stationaryFade)CollisionSystem.stopProjectile(shot,'goo');}

/* ---- family ---- */
function records(s,create=false){if(!active(s))return null;let r=stages.get(s.estagio);if(!r||r.run!==s._bmAdventure){if(!create)return null;r={run:s._bmAdventure,splits:[]};stages.set(s.estagio,r);}return r;}
const shares=total=>[Math.ceil(total/2),Math.floor(total/2)];
/* The fatal blow on a progenitor opens the split instead of a defeat. What the family is worth is settled here, once. */
function intercept(s,e,source){if(!active(s)||!is(e)||isHalf(e)||e._bmSplitPending||e.vidas!==0||e.props.summoned)return false;
 const family={xp:shares(root.BMAdventureProgression.rewardFor(e)),charge:shares(root.BMAdventureUltimate.worth(e)),alive:2,blow:source?.shot??null};
 e._bmSplitPending=true;records(s,true).splits.push({enemy:e,family,x:e.x,y:e.y,age:0,at:places(s,e)});root.BMAdventureSlimeView?.split(s,e);return true;}
const share=e=>e?._bmFamilyShare??null;
/* Inside the transaction of the damage: an area may take both halves before either is resolved, so the last one is known here. */
function fallen(e){const mine=share(e);if(mine&&!mine.fallen){mine.fallen=true;mine.last=--e._bmFamily.alive===0;}}
const concludes=e=>!share(e)||share(e).last;
// The blow that opened the family never reaches the halves, however long it lasts.
const spared=(e,source)=>!!source?.shot&&e?._bmFamily?.blow===source.shot;
const pending=s=>records(s)?.splits.length??0;
/* Where the halves are born: a straight, free way from the spot of the death, apart from each other and from whoever is around. The last resort are the two
 * sides of the place the progenitor already occupied, which always fit: no half is ever lost for lack of space. */
function places(s,e){const k=config.size[shooter(e)?'shooter':'common'],r=config.body.floor*k.half/2,slack=e.w/2-r,z=s.map.SIZE||TILE,probe={scene:s,atravessa:0,props:{tipo:'npc'}};
 const free=(x,y)=>{for(let i=Math.floor((x-r+EPS)/z);i<=Math.floor((x+r-EPS)/z);i++)for(let j=Math.floor((y-r+EPS)/z);j<=Math.floor((y+r-EPS)/z);j++)if([8,9].includes(Number(s.map.cells[i]?.[j]?.tipo))||Isolation()?.blockedCell(s,i,j)||CollisionSystem.solid(s.map,i,j,probe))return false;return true;};
 const way=(ux,uy,n)=>{for(let d=2;d<n;d+=2)if(!free(e.x+ux*d,e.y+uy*d))return false;return free(e.x+ux*n,e.y+uy*n);};
 const others=s.spritesE.filter(o=>o!==e&&o.vidas>0&&!s.toRemove?.includes(o)),crowd=p=>(Math.hypot(p.x-s.pc.x,p.y-s.pc.y)<24?2:0)+others.filter(o=>Math.hypot(p.x-o.x,p.y-o.y)<16).length,all=[];
 for(const n of config.split.reach)for(let i=0;i<16;i++){const a=i*Math.PI/8,ux=Math.cos(a),uy=Math.sin(a);if(way(ux,uy,n)){const p={x:e.x+ux*n,y:e.y+uy*n};all.push({...p,crowd:crowd(p)});}}
 let best=[{x:e.x-slack,y:e.y},{x:e.x+slack,y:e.y}],score=-Infinity;
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],apart=Math.hypot(a.x-b.x,a.y-b.y);if(apart<2*r+2)continue;const v=apart-100*(a.crowd+b.crowd);if(v>score+EPS){score=v;best=[a,b];}}
 return best.map(({x,y})=>({x,y}));}
function birth(s,c){const e=c.enemy,o=origin(e),g=Catalog().grow(config.half,o.difficulty,o.phase),up=e._bmAdventureVariantBalance?root.BMAdventureVariantBalance.config:{hp:1,defense:1};
 // Lyra or someone else may have come to the spot meanwhile.
 if(c.at.some(p=>[s.pc,...s.spritesE].some(a=>a!==e&&a?.vidas>0&&Math.hypot(a.x-p.x,a.y-p.y)<16)))c.at=places(s,{...e,x:c.x,y:c.y});
 e._bmSplitPending=false;
 return c.at.map((p,index)=>{const h=s.gamer.criarInimigo(KIND,0,0),hp=Math.round(g.hp*up.hp);
  h._bmFamily=c.family;h._bmFamilyShare={index,xp:c.family.xp[index],charge:c.family.charge[index],fallen:false,last:false};
  for(const key of ['_bmSlime','_bmAdventureEnemyKind','_bmAdventureBudgetCost','_bmAdventureContactDamage','_bmAdventureVariant','_bmAdventureVariantClassification','_bmAdventureVariantReward','_bmAdventureUltimateKind','_bmDebugSpawn'])if(e[key]!==undefined)h[key]=e[key];
  if(e.drop!=null)h.drop=e.drop; // only the last half to fall lets it go
  Object.assign(shape(h),p,{scene:s,vidas:hp,maxVidas:hp,_bmAdventureDefense:Math.round(g.defense*up.defense),imune:config.split.immunity,direcao:index?2:1,provocou:true,_bmDamageProvoked:true});CollisionSystem.sync(h,s.map);
  const t=state(s,h);t.hostile=true;t.left=config.split.rest[index];s.estagio.sprites.push(h);return h;});}
function tick(s,dt){const r=records(s);if(!r?.splits.length||!root.BMAdventureSkeleton.clock(s,dt))return;
 for(const c of [...r.splits]){if(typeof CombatArena!=='undefined'&&CombatArena.holds(s,c))continue;c.age+=dt;if(c.age+EPS<config.split.duration)continue;r.splits.splice(r.splits.indexOf(c),1);birth(s,c);s.incluirInimigos();}}
const splits=s=>records(s)?.splits??[];
const snapshot=s=>({splits:splits(s).map(c=>({x:c.x,y:c.y,age:c.age,at:c.at})),slimes:(s.spritesE??[]).filter(is).map(e=>({x:e.x,y:e.y,hp:e.vidas,maxHp:e.maxVidas,defense:e._bmAdventureDefense,damage:e._bmAdventureContactDamage,part:part(e),shooter:shooter(e),share:share(e)&&{...share(e)},...look(e)}))});
return Object.freeze({KIND,VARIANT,config,is,shooter,isHalf,body,mark,deployment,decorate,step,settle,airborne,look,burst,intercept,share,fallen,concludes,spared,pending,splits,tick,snapshot});
});
