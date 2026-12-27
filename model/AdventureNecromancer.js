/* Adventure-only summon policy. No reward, dungeon RNG or global scene dependency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureNecromancer=api;})(globalThis,function(){
'use strict';
const config=Object.freeze({maxAlive:2,cooldown:4.2,retry:.5,hp:25,damage:12,speed:36,reanimationDelay:2.3,reanimationCooldown:2,bondReductions:Object.freeze([0,.25,.75])});
const active=s=>s?._bmMode==='adventure'&&s._bmAdventure?.combatEnabled===true&&s.stageIndex===s._bmAdventure.stageIndex;
const isNecromancer=e=>e?._bmAdventureEnemyKind==='necromante'||(e?.props?.tipo==='npc'&&e.imagem==='monster'&&e.imgX===3&&e.imgY===1&&!e.props.summoned);
function canAct(s,e){return !(typeof CombatArena!=='undefined'&&CombatArena.suspended(s,e))&&!globalThis.BMAdventurePuzzleCombatIsolation?.inside(s)&&isNecromancer(e)&&active(s)&&!!s.map&&!!s.pc&&s.pc.vidas>0&&e?.scene===s&&e.vidas>0&&s.spritesE?.includes(e)&&!s.toRemove?.includes(e)&&!s.paused&&!(s.theEnd>0);}
function owned(s,e){return (s.spritesE||[]).filter(v=>v._bmNecromancerOwner===e&&v.vidas>0&&!s.toRemove?.includes(v));}
function position(s,e){const m=s.map,z=m.SIZE||32,x=Math.floor(e.x/z),y=Math.floor(e.y/z),p=s.pc;
 const occupied=[p,...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesTP||[]),...(s.spritesPoder||[])].filter(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y));
 const cells=[];for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){const a=x+dx,b=y+dy,cx=(a+.5)*z,cy=(b+.5)*z;if(m.cells?.[a]?.[b]?.tipo!==0||globalThis.BMAdventurePuzzleCombatIsolation?.blockedCell(s,a,b)||globalThis.CollisionSystem?.solid(m,a,b,e))continue;if(occupied.some(v=>Math.hypot(v.x-cx,v.y-cy)<z*.8))continue;cells.push({x:a,y:b,d:Math.hypot(p.x-cx,p.y-cy)});}
 cells.sort((a,b)=>b.d-a.d||a.y-b.y||a.x-b.x);return cells[0]||null;
}
const S=()=>globalThis.BMAdventureSkeleton||(typeof module==='object'&&module.exports?require('./AdventureSkeleton'):null);
const casts=new WeakMap();
function variant(e){return e?._bmAdventureVariant==='necromante-reanimacao';}
function deployment(plan,elitePlan,mapId,mode){if(!plan||!elitePlan?.selected||mapId!==elitePlan.selected.mapId||!['on','necromante'].includes(mode)||mode==='on'&&elitePlan.selected.variantId!=='necromante-reanimacao')return null;const p=plan.enemies.find(e=>e.kind==='necromante');return Object.freeze({variantId:'necromante-reanimacao',classification:'elite',slot:p?.slot??null,reason:p?'selected':'no-necromancer-in-roster'});}
function decorate(entries,d){return d?.slot!=null?entries.map(p=>p.slot===d.slot?{...p,variantId:d.variantId,variantClassification:d.classification}:p):entries;}
function mark(e,p){if(!isNecromancer(e)||p?.variantId!=='necromante-reanimacao'||!['elite','common'].includes(p.variantClassification))return false;e._bmAdventureVariant=p.variantId;e._bmAdventureVariantClassification=p.variantClassification;if(p.variantClassification==='elite')e._bmAdventureUltimateKind='elite';return true;}
// The variant retains its mechanics even when classified as a common enemy in later phases.
function reduction(s,e){if(!active(s)||!variant(e)||!(e.vidas>0)||!s.spritesE?.includes(e)||s.toRemove?.includes(e))return 0;return config.bondReductions[Math.min(config.maxAlive,owned(s,e).length)];}
function damageMultiplier(s,e){return 1-reduction(s,e);}
function drawBond(e,ctx){const r=reduction(e?.scene,e);if(!r||!ctx?.arc)return;ctx.save();try{ctx.globalAlpha*=r===.75?.85:.45;ctx.strokeStyle='#b68cff';ctx.lineWidth=r===.75?2:1;ctx.beginPath();ctx.arc(0,-3,r===.75?15:13,0,Math.PI*2);ctx.stroke();if(r===.75){ctx.globalAlpha*=.6;ctx.beginPath();ctx.arc(0,-3,18,0,Math.PI*2);ctx.stroke();}}finally{ctx.restore();}}
function state(s,e){let c=casts.get(e);if(!c||c.stage!==s.estagio||c.run!==s._bmAdventure){c={stage:s.estagio,run:s._bmAdventure,remaining:0,corpse:null,cooldown:0};casts.set(e,c);}return c;}
function target(s,e){return S()?.candidates(s,e).sort((a,b)=>Number(b.summoner===e)-Number(a.summoner===e)||b.age-a.age||Math.hypot(a.x-e.x,a.y-e.y)-Math.hypot(b.x-e.x,b.y-e.y))[0]||null;}
function prioritizes(s,e){if(!variant(e)||!S())return false;const c=state(s,e);const corpse=target(s,e);return !!c.corpse||(owned(s,e).length<config.maxAlive&&!!corpse&&(c.cooldown<=1e-9||corpse.summoner===e)&&corpse.lifetime-corpse.age>c.cooldown+config.reanimationDelay);}
function revive(s,e,c){const skeleton=S(),p=skeleton.position(s,c);if(!p)return null;const z=s.map.SIZE||32,v=s.gamer.criarInimigo('caveira',Math.floor(p.x/z),Math.floor(p.y/z));if(!v||!skeleton.consume(s,c,e))return null;
 Object.assign(v,p,{_bmNecromancerOwner:e,_bmAdventureEnemyKind:'caveira',vidas:config.hp,maxVidas:config.hp,vm:config.speed,_bmAdventureContactDamage:config.damage,_bmAdventureDefense:0,_bmAdventureXP:0,drop:null});Object.assign(v.props,{summoned:true,bmNecromancerSummon:true,bmReanimated:true});s.adicionar(v);s.assets?.play?.('darkness');return v;}
function tick(s,dt){const skeleton=S();if(!skeleton?.clock(s,dt))return;for(const e of skeleton.reanimators(s)){if(!canAct(s,e))continue;const c=state(s,e);c.cooldown=Math.max(0,c.cooldown-dt);if(c.corpse){if(!skeleton.candidates(s,e).includes(c.corpse)||owned(s,e).length>=config.maxAlive){skeleton.release(s,c.corpse,e);c.corpse=null;c.remaining=0;continue;}c.remaining=Math.max(0,c.remaining-dt);if(c.remaining<=1e-9){const v=revive(s,e,c.corpse);skeleton.release(s,c.corpse,e);c.corpse=null;c.cooldown=v?config.reanimationCooldown:config.retry;}continue;}if(c.cooldown>1e-9||owned(s,e).length>=config.maxAlive)continue;const corpse=target(s,e);if(corpse&&corpse.lifetime-corpse.age+1e-9>=config.reanimationDelay&&skeleton.reserve(s,corpse,e)){c.corpse=corpse;c.remaining=config.reanimationDelay;}}}
function snapshot(s){return (S()?.reanimators(s)||[]).map(e=>{const c=state(s,e);return {x:e.x,y:e.y,casting:!!c.corpse,remaining:c.remaining,cooldown:c.cooldown,owned:owned(s,e).length,hp:e.vidas,maxHp:e.maxVidas,reduction:reduction(s,e)};});}
function summon(s,e){if(!canAct(s,e)||!(e.globalCD<=0)||prioritizes(s,e))return null;if(owned(s,e).length>=config.maxAlive){e.globalCD=config.retry;return null;}const p=position(s,e);if(!p){e.globalCD=config.retry;return null;}const v=s.gamer.criarInimigo('caveira',p.x,p.y);if(!v){e.globalCD=config.retry;return null;}
 v.props.summoned=true;v.props.bmNecromancerSummon=true;if(variant(e))v.props.bmReanimatableSummon=true;v._bmNecromancerOwner=e;v._bmAdventureEnemyKind='caveira';v.vidas=v.maxVidas=config.hp;v.vm=config.speed;v._bmAdventureContactDamage=config.damage;v._bmAdventureDefense=0;v._bmAdventureXP=0;v.drop=null;
 e.globalCD=config.cooldown;s.adicionar(v);s.assets?.play('darkness');return v;
}
return Object.freeze({config,active,canAct,owned,position,summon,mark,deployment,decorate,tick,snapshot,reduction,damageMultiplier,drawBond});
});
