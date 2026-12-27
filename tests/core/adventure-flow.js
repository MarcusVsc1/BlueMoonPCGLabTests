'use strict';
// Test-only helper. It drives the actual portal/fade; no change to runtime hooks.
function enterDungeon(s,legacyFixed=false){
 const M=BMAdventureMode,P=BMAdventurePhases,ck=(v,m)=>{if(!v)throw Error('Entrada normal: '+m);};
 if(legacyFixed){ck(new URLSearchParams(location.search).get('bmAdventurePlacement')==='fixed','modo legado indevido');ck(!M.phaseStatus(s).preparation,'fixture fixed');return;}
 const st=M.phaseStatus(s),run=s._bmAdventure,pc=s.pc,inventory=s.inventory,lobby=s.map;
 ck(st.preparation&&run.preparationFlow===true&&run.mapIndex===-1,'partida nao iniciou na antessala');
 ck(st.graph===null&&P.graphDiscovery(s)===null,'grafo revelado antes da entrada');
 ck(st.portals.length===1&&st.portals[0].kind==='enter'&&st.portals[0].target===0&&st.portals[0].open,'portal de entrada');
 ck(!s.spritesE?.length&&!s.spritesPoder?.length&&!s.spritesSpike?.length&&!s.sokobans?.length,'conteudo na antessala');
 const hp=pc.vidas,mana=pc.mana,xp=JSON.stringify(BMAdventureProgression.snapshot(s)),skills=JSON.stringify(BMAdventureSkills.snapshot(s)),ultimate=JSON.stringify(BMAdventureUltimate.snapshot(s));
 const p=st.portals[0];pc.x=p.x;pc.y=p.y;CollisionSystem.sync(pc,s.map);
 ck(M.stepPhase(s),'portal recusado');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);ck(!M.transitionActive(s),'fade');
 const d=P.current(s),after=M.phaseStatus(s);ck(!after.preparation&&after.index===1&&after.graph?.entry===0,'mapa inicial real');
 ck(s.map!==lobby&&d.generated&&d.spatial.spawn&&pc.x===(P.placement(s)?.arrival??d.start).x&&pc.y===(P.placement(s)?.arrival??d.start).y,'surgimento procedural');
 ck(P.graphDiscovery(s)?.visited===1&&P.graphDiscovery(s)?.current===0,'descoberta');
 ck(!after.portals.some(q=>q.target<0||q.kind==='enter'),'retorno a antessala');
 ck(s._bmAdventure===run&&s.pc===pc&&s.inventory===inventory,'identidade da partida');
 ck(pc.vidas===hp&&pc.mana===mana&&JSON.stringify(BMAdventureProgression.snapshot(s))===xp&&JSON.stringify(BMAdventureSkills.snapshot(s))===skills&&JSON.stringify(BMAdventureUltimate.snapshot(s))===ultimate,'recursos alterados');
 // Live navigation differs from the generated terrain only at closed reward chests (15C).
 const solidChests=globalThis.BMAdventureChest?.status(s).filter(c=>c.state==='closed')??[];
 const expected=P.matrix(d).map((row,y)=>row.map((v,x)=>solidChests.some(c=>Math.floor(c.x/32)===x&&Math.floor(c.y/32)===y)?6:v));
 const live=P.navigation(s).matrix;
 ck(JSON.stringify(expected)===JSON.stringify(live),'matriz inicial');
}
// Self-contained: game-loader serializes this function into the VM.
function claimPuzzleSkill(scene,item){
 if(!item.props.skillRewardId)return;
 // Open its chest (15C) through the component's own sword check and animation.
 const chest=item._bmChest;
 if(chest&&item._bmChestLocked){
  scene.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===chest.body,mover(){}});
  BMAdventureChest.update(scene,0);scene.spritesT.pop();
  for(let i=0;i<60&&item._bmChestLocked;i++)BMAdventureChest.update(scene,1/60);
 }
 const rewards=BMAdventureSkillRewards,offer=rewards.begin(scene,item);
 if(!offer||!rewards.claim(scene,offer,offer.ids[0]))throw Error('Escolha de habilidade recusada');
}
// Directed fixture for seeds recorded before 15B.2: draw from the six earlier puzzle families.
// Those seeds also predate the per-vacancy level draw (15H.5), so every vacancy stays N1.
// Not evidence of the natural distribution (see tests/adventure/barrier-phase-plan.test.js).
function pinPreBarrierFamilies(context){return without(context,['barriers','projectiles','abyss']);}
// Same for seeds recorded between 15B.2 and 15B.3.
function pinPreProjectileFamilies(context){return without(context,['projectiles','abyss']);}
function without(context,ids){
 require('node:vm').runInContext(`{const S=BMAdventurePuzzleFamilySelector,out=${JSON.stringify(ids)};globalThis.BMAdventurePuzzleFamilySelector=Object.freeze({...S,level:()=>1,select:o=>S.select({...o,families:o.families.filter(f=>!out.includes(f.id))})});}`,context);
 return context;
}
module.exports={enterDungeon,claimPuzzleSkill,pinPreBarrierFamilies,pinPreProjectileFamilies};
