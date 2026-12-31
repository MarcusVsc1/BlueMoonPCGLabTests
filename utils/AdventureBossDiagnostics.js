/* BM_BALTHOR_V1 — shortcuts of the address to look at one moment of the fight with a boss, with the Lyra that arrives there. Without
 * them, nothing here runs. Whoever uses any of them does not reach the real memory of Aion, as with every bm* of the address.
 * bmBossBuild=fisica|magica   Lyra at the end of F1; her pieces come from bmAdventureEquipment, all put on
 * bmBossUltimate=id           already hers (with bmAdventureUltimate=demo and bmAdventureUltimateCharge=full)
 * bmBossMoment=   where the fight begins, after the presentation. Balthor: aberta|limiar|fase2|vitoria. Behemoth: irritado (the next wall
 *   brings the first fury) | limiar (just above the 50% of the special) | furia (permanent, special over) | vitoria (one blow left, exhausted) | derrota (Lyra with 1 of life). bmBossTheme= gives his form */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossDiagnostics=api;})(globalThis,function(root){'use strict';
const query=k=>new URLSearchParams(root.location?.search||'').get(k);
/* Level 4 (nine points), two skills and one common or uncommon piece in each place, without improvements. */
const builds=Object.freeze({fisica:Object.freeze({level:4,points:{physicalAttack:6,hp:3},skills:{'flame-blade':1,'blade-mastery':1},gear:['sword-steel','body-leather','boots-combat','bracelet-copper']}),
 magica:Object.freeze({level:4,points:{magicAttack:6,hp:3},skills:{piercing:1,'arcane-reserve':1},gear:['sword-enchanted','body-apprentice','boots-leather','bracelet-arcane']})});
/* The points in turns, so that a lower or a higher level keeps the same shape. A refused point is a mistake of the build: it never passes in silence. */
const order=points=>Object.entries(points).flatMap(([k,n])=>Array.from({length:n},(_,i)=>[(i+.5)/n,k])).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
function build(s,{level=1,points={},skills={}},offers=root.BMAdventureEquipment.available(s)){const G=root.BMAdventureProgression,P=root.BMAdventureAttributePreview,bag=order(points);
 let xp=0;for(let i=G.snapshot(s).level;i<level;i++)xp+=G.required(i);if(xp>0)G.awardMilestone(s,'debug:boss-build',xp);
 for(let i=0;bag.length&&P.snapshot(s).points>0;i++)if(!P.allocate(s,bag[i%bag.length]))throw Error('Ponto recusado: '+bag[i%bag.length]);
 for(const [id,n] of Object.entries(skills))for(let i=0;i<n;i++)root.BMAdventureSkills.acquire(s,id);
 for(const o of [...offers])root.BMAdventureEquipment.replace(s,o);
 root.BMAdventureCombat.sync(s);s.pc.vidas=s.pc.maxVidas;s.pc.mana=root.BMAdventureMana.snapshot(s).max;}
function enter(s){const chosen=builds[query('bmBossBuild')],U=root.BMAdventureUltimate,id=query('bmBossUltimate');if(chosen)build(s,chosen);if(id&&!U.snapshot(s)?.acquired&&U.offer(s))U.acquire(s,id);}
const moments=Object.freeze({balthor:{
 aberta(s,f){opened(s,f);},limiar(s,f){opened(s,f);f.life(f.course.floor()+17);},
 fase2(s,f){second(f);f.course.cycle();},vitoria(s,f){second(f);opened(s,f);f.life(1);}},
 behemoth:{irritado(s,f){f.course.irritation=2;},limiar(s,f){f.life(f.K.hp*.5+20);},furia(s,f){late(f);f.course.set('colera');},vitoria(s,f){late(f);f.course.set('exausto');f.life(1);},derrota(s){s.pc.vidas=1;}}});
function late(f){const c=f.course;f.life(f.K.hp*.3);c.past();Object.assign(c,{stage:3,carapace:'instavel',fury:'permanente'});for(const o of c.obstacles)if(o.id%2)o.live=false;f.cells();}
function second(f){const c=f.course;c.phase=2;c.yawned=true;f.life(Math.round(c.K.hp*c.K.bocejo.vida));}
function opened(s,f){const c=f.course,a=f.arena.pyramid.anchor;c.reset();for(let i=0;i<4;i++)c.tower(i,'dissipada');c.set('aberta');f.note('vulneravel');f.put(a.x,a.y+18);s.pc.direcao=3;}
function fight(s,b){const go=moments[b.boss.id]?.[query('bmBossMoment')];if(go&&b.fight)go(s,b.fight);}
return Object.freeze({builds,build,order,enter,fight});});
