'use strict';
// Test-only helper. It drives the actual portal/fade; no change to runtime hooks.
// 15I.4: the antechamber gate opens by itself once the phase is ready. Simulated time only.
function openGate(s,limit=300){
 const M=BMAdventureMode,step=s._bmTimingStep;s._bmTimingStep=1/60;
 for(let i=0;i<limit&&M.phaseStatus(s).preparation&&!M.phaseStatus(s).portals[0]?.open;i++)M.stepPhase(s);
 s._bmTimingStep=step;
 // A phase that cannot be prepared keeps the gate shut; its reason is what the caller expects to see.
 const error=globalThis.BMAdventureAntechamberRuntime?.status(s)?.error;if(error)throw Error(error);
}
// 15M.3: a portal of the Refuge lets Lyra through after a yes. What Aion says by himself is heard first. theme: the first portal without it.
function crossRefuge(s,theme=null){
 const M=BMAdventureMode,B=BMAdventureBossRuntime,V=BMAdventureRefugeRuntime,none={held:new Set(),any:false,focused:true},yes={held:new Set(['confirm']),any:true,focused:true},back={held:new Set(['back']),any:true,focused:true};
 const wait=(f,m,each)=>{for(let i=0;i<6000&&!f();i++){each?.(i);B.step(s,1/60);}if(!f())throw Error('Refugio: '+m);};
 wait(()=>V.status(s).stage==='free'&&B.status(s).stage==='free','chegada',i=>{if(B.modal(s))B.feed(s,1/60,[none,back,none,yes][i%4]);});
 const i=theme===null?0:[...V.status(s).portals].indexOf(theme),p=M.phaseStatus(s).portals[i];if(!p||p.open)throw Error('Refugio: portal '+theme);
 M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;CollisionSystem.sync(s.pc,s.map);if(M.stepPhase(s))throw Error('Refugio: passagem sem resposta');
 wait(()=>V.status(s).ask,'pergunta');B.feed(s,1/60,none);B.feed(s,1/60,yes);wait(()=>B.status(s).stage==='free','resposta',()=>B.feed(s,1/60,none));
 return M.stepPhase(s);
}
// 15J: the last stair leads to the rooms of the boss. Crosses them by their own passages and defeat sequence, without playing
// the fight. `atInterlude` runs after the rewards, right before the phase changes. Does nothing outside those rooms.
function crossBoss(s,atInterlude){
 const M=BMAdventureMode,B=BMAdventureBossRuntime,run=s._bmAdventure,ck=(v,m)=>{if(!v)throw Error('Chefe: '+m);};
 if(!B.isRoom(s,run.mapIndex))return;
 for(const role of ['approach','arena','interlude']){
  ck(B.status(s)?.role===role,'esperava '+role);
  if(role==='arena'){
   const wait=(f,m)=>{for(let i=0;i<1800&&!f();i++){if(B.talking(s))B.feed(s,1/60,{held:new Set(i%2?['back']:[]),any:false,focused:true});B.step(s,1/60);s.removeSprites();}ck(f(),m);};
   s.pc.y-=64;CollisionSystem.sync(s.pc,s.map);wait(()=>B.status(s).stage==='combat','combate');ck(!M.phaseStatus(s).portals[0].open,'saida fechada');
   ck(B.tools.kill(s),'derrota');wait(()=>M.phaseStatus(s).portals[0].open,'saida livre');ck(!s.spritesE.length&&!s.spritesTE.length,'residuo hostil');
  }
  if(role==='interlude'){atInterlude?.();ck(BMTestCrossRefuge(s),'portal');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);ck(!M.transitionActive(s),'fade');continue;}
  M.stepPhase(s);const p=M.phaseStatus(s).portals[0];s.pc.x=p.x;s.pc.y=p.y;CollisionSystem.sync(s.pc,s.map);
  ck(M.stepPhase(s),'passagem '+role);
  // The gate of the arena shows the results of the phase first; one confirmation goes on.
  if(role==='arena'){const R=BMAdventurePhaseResults;ck(R.active()&&!M.transitionActive(s),'resultados');R.latch('confirm');
   // 15M.3: after the last phase that exists comes the summary of the partida, and there is nowhere to go from it.
   if(BMAdventureCampaign.last(run)){ck(B.resultsStep(s,1/60,{focused:true})===false&&R.snapshot().title==='FIM DO CONTEÚDO DISPONÍVEL','encerramento');R.latch('confirm');let end=false;for(let i=0;i<90&&!end;i++)end=B.resultsStep(s,1/60,{focused:true});ck(end==='end'&&!R.active(),'sair do encerramento');return 'end';}
   ck(B.resultsStep(s,1/60,{focused:true}),'sair dos resultados');ck(M.stepPhase(s),'interludio');}
 for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);ck(!M.transitionActive(s),'fade');
 }
}
function enterDungeon(s,legacyFixed=false){
 const M=BMAdventureMode,P=BMAdventurePhases,ck=(v,m)=>{if(!v)throw Error('Entrada normal: '+m);};
 if(legacyFixed){ck(new URLSearchParams(location.search).get('bmAdventurePlacement')==='fixed','modo legado indevido');ck(!M.phaseStatus(s).preparation,'fixture fixed');return;}
 const st=M.phaseStatus(s),run=s._bmAdventure,pc=s.pc,inventory=s.inventory,lobby=s.map;
 ck(st.preparation&&run.preparationFlow===true&&run.mapIndex===-1,'partida nao iniciou na antessala');
 ck(st.graph===null&&P.graphDiscovery(s)===null,'grafo revelado antes da entrada');
 openGate(s);const gate=M.phaseStatus(s).portals;
 ck(gate.length===1&&gate[0].kind==='enter'&&gate[0].target===0&&gate[0].open,'portal de entrada');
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
 // Live navigation differs from the generated terrain only at closed reward chests (15C) and decoration bases (15I.3).
 const bases=P.decorationSource?.(s)?.volumes?.items??[];
 const solidChests=globalThis.BMAdventureChest?.status(s).filter(c=>c.state==='closed')??[];
 const expected=P.matrix(d).map((row,y)=>row.map((v,x)=>solidChests.some(c=>Math.floor(c.x/32)===x&&Math.floor(c.y/32)===y)||bases.some(b=>x>=b.x&&x<b.x+(b.w||1)&&b.y===y)?6:v));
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
module.exports={crossBoss,crossRefuge,openGate,enterDungeon,claimPuzzleSkill,pinPreBarrierFamilies,pinPreProjectileFamilies};
