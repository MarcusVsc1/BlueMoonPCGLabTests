'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// This suite uses normal generation and native transition/credit APIs. Combat deaths
// and puzzle credit here are controlled fixtures; physical puzzle replays are in their own suites.
function scenario(){
 const s=cena1,M=BMAdventureMode,P=BMAdventurePhases,X=BMAdventureProgression,K=BMAdventureSkills,U=BMAdventureUltimate,R=BMAdventureUltimateRuntime,C=BMAdventureMapContracts;
 let checks=0,transitions=0;const ck=(v,m)=>{if(!v)throw Error(m);checks++;},eq=(a,b,m)=>ck(JSON.stringify(a)===JSON.stringify(b),m);
 const hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(C.hostile);
 M.start(s);const run=s._bmAdventure,pc=s.pc,inventory=s.inventory,lobby=s.map;ck(M.phaseStatus(s).preparation,'antessala');
 ck(K.acquire(s,K.catalog[0].id),'habilidade');const offer=U.offer(s);ck(offer?.length===3,'oferta ultimate');
 // Select the ability to match the boundary condition, not its random offer order.
 const activeCase=Number(run.seed)%2===0,desired=activeCase?(Number(run.seed)%4===0?'arcane-convergence':'temporal-rupture'):'eruption',chosen=offer.find(d=>d.id===desired);
 ck(chosen&&(activeCase?chosen.duration>0:chosen.duration===0),'ultimate compativel com o cenario');ck(U.acquire(s,chosen.id),'aquisicao ultimate');
 pc.vidas=Math.max(1,pc.vidas-4);pc.mana=Math.max(0,pc.mana-3);BMTestEnterDungeon(s);transitions++;
 const g=M.phaseStatus(s).graph,entry=s.map,descriptor=P.current(s),entryStage=s.estagio,enemy=hostiles()[0];ck(enemy,'inimigo inicial');
 const before=X.snapshot(s);enemy.vidas=0;const xp=X.rewardFor(enemy);ck(xp>0&&X.awardEnemy(s,enemy,{owner:'player'}),'credito inimigo');U.awardEnemy(s,enemy,{owner:'player'});ck(X.snapshot(s).totalXp===before.totalXp+xp,'xp inimigo');ck(X.awardEnemy(s,enemy,{owner:'player'})===null&&U.awardEnemy(s,enemy,{owner:'player'})===0,'credito duplicado');
 const id='lifecycle-contract-fixture';const credit=[X.snapshot(s).totalXp,U.snapshot(s).energy];ck(P.registerPuzzle(s,id),'registro contrato');ck(P.completePuzzle(s,id),'conclusao contrato');ck(P.claimPuzzleReward(s,id),'credito contrato');ck(!P.claimPuzzleReward(s,id),'credito contrato duplicado');ck(P.puzzleStatus(s,id).claimed,'contrato registrado');ck(X.snapshot(s).totalXp===credit[0]&&U.snapshot(s).energy===credit[1],'puzzle sem credito');
 const target=g.spine[1];ck(P.registerPortalRequirement(s,target,'lifecycle-gate',false),'registro gate');ck(M.phaseStatus(s).portals.find(p=>p.target===target).pendingRequirements.includes('lifecycle-gate'),'gate pendente');ck(P.setPortalRequirement(s,target,'lifecycle-gate',true),'gate satisfeito');
 const stable=()=>({hp:pc.vidas,mana:pc.mana,xp:X.snapshot(s),skills:K.snapshot(s),ultimate:U.snapshot(s)}),saved=stable(),maps=new Map([[0,{map:s.map,stage:s.estagio,d:P.current(s)}]]),visited=new Set([0]);
 function go(j){
  const from=run.mapIndex;for(const e of hostiles())e.vidas=0;
  const d=P.current(s),m=P.matrix(d),ports=M.phaseStatus(s).portals;let off=null;for(let y=1;y<m.length-1&&!off;y++)for(let x=1;x<m[y].length-1;x++)if(m[y][x]===0&&ports.every(p=>Math.hypot(p.x-(x+.5)*32,p.y-(y+.5)*32)>32)){off={x:(x+.5)*32,y:(y+.5)*32};break;}
  ck(off,'tile de afastamento');Object.assign(pc,off);CollisionSystem.sync(pc,s.map);M.stepPhase(s);
  const p=M.phaseStatus(s).portals.find(v=>v.target===j);ck(p?.open,'portal '+from+' -> '+j);pc.x=p.x;pc.y=p.y;CollisionSystem.sync(pc,s.map);ck(M.stepPhase(s),'transicao');for(let k=0;k<100&&M.transitionActive(s);k++)M.tickTransition(s,1/60);ck(!M.transitionActive(s),'fade');transitions++;
  ck(s._bmAdventure===run&&s.pc===pc&&s.inventory===inventory,'identidade');
  if(j!==g.count){const back=M.phaseStatus(s).portals.find(v=>v.target===from);ck(back&&pc.x===back.x&&pc.y===back.y,'reciprocidade');ck(!M.phaseStatus(s).portals.some(v=>v.target<0),'retorno antessala');ck(P.graphDiscovery(s).current===j,'descoberta atual');if(maps.has(j)){const a=maps.get(j);ck(a.map===s.map&&a.stage===s.estagio&&a.d===P.current(s),'persistencia');}else maps.set(j,{map:s.map,stage:s.estagio,d:P.current(s)});}
 }
 function dfs(i){for(const p of M.phaseStatus(s).portals.filter(p=>p.kind!=='phase'))if(!visited.has(p.target)){go(p.target);visited.add(p.target);eq(stable(),saved,'recursos ida');dfs(p.target);go(i);eq(stable(),saved,'recursos volta');}}
 dfs(0);ck(visited.size===g.count&&P.graphDiscovery(s).visited===g.count,'visitas completas');ck(s.map===entry&&s.estagio===entryStage&&P.current(s)===descriptor&&s.map!==lobby,'revisita inicial');ck(P.puzzleStatus(s,id).claimed&&!P.claimPuzzleReward(s,id),'contrato revisitado');ck(X.awardEnemy(s,enemy,{owner:'player'})===null,'xp inimigo revisitado');ck(C.mapState(run,0,0,false)!==undefined,'contrato anterior');
 for(const j of g.spine.slice(1)){go(j);eq(stable(),saved,'recursos caminho principal');}
 // Inactive stored charge persists at phase boundary; active ability is stopped and emptied.
 if(activeCase){for(let i=0;i<100&&!U.snapshot(s).ready;i++)U.awardPuzzle(s,'lifecycle-charge:'+i);ck(U.snapshot(s).ready&&R.activate(s),'ativacao ultimate');ck(U.snapshot(s).remaining===chosen.duration&&U.snapshot(s).active,'ultimate ativo: '+chosen.id);}else{ck(U.snapshot(s).energy>0&&!U.snapshot(s).active,'carga inativa positiva');}
 let preExit=stable();go(g.count);BMTestCrossBoss(s,()=>{preExit=stable();});const end=M.phaseStatus(s),post=stable();ck(end.preparation&&end.phaseIndex===2&&end.portals.length===1&&end.portals[0].kind==='enter'&&P.graphDiscovery(s)===null,'segunda antessala');ck(!hostiles().length&&!s.spritesPoder?.length&&!s.spritesSpike?.length&&!s.sokobans?.length,'conteudo segunda antessala');ck(!C.mapState(run,0,0,false),'contratos da fase anterior nao limpos');
 eq(post.xp,preExit.xp,'xp entre fases');eq(post.skills,preExit.skills,'habilidades entre fases');ck(post.hp===preExit.hp&&post.mana===preExit.mana,'hp/mana entre fases');ck(post.ultimate.acquired===preExit.ultimate.acquired&&post.ultimate.remaining===0&&post.ultimate.energy===(activeCase?0:preExit.ultimate.energy),'politica ultimate entre fases');
 M.restart(s);ck(s._bmAdventure!==run&&s._bmAdventure.seed===run.seed&&M.phaseStatus(s).preparation,'reinicio');ck(X.snapshot(s).totalXp===0&&U.snapshot(s).energy===0,'estado anterior no reinicio');
 return {seed:run.seed,maps:g.count,visited:visited.size,transitions,checks,activeCase,ultimateId:chosen.id,remainingBefore:preExit.ultimate.remaining,remainingAfter:post.ultimate.remaining,xp:saved.xp.totalXp,skill:saved.skills.length,energyBefore:preExit.ultimate.energy,energyAfter:post.ultimate.energy,contractsCleared:true,resourcesPreserved:true,irreversible:true,restart:true};
}
function native(root,complete,cases=[]){const load=require(path.join(root,'tests/core/game-loader')).createLoader(root,{preparation:'current',oldLavaWeight:true});for(const seed of complete?[1,2,3,4,23,42,44,75]:[1,42]){const theme=['fortaleza','ruinas','cavernas','santuario'][(seed-1)%4],c=load(seed,12,true,`bmAdventureTheme=${theme}&bmAdventureBudget=tactical&bmAdventureUltimate=demo`);try{const row=JSON.parse(JSON.stringify(vm.runInContext('('+scenario.toString()+')()',c,{timeout:180000})));cases.push({...row,theme});}catch(e){throw Error('seed '+seed+' / '+theme+': '+e.stack);}}return cases;}
if(require.main===module){const root=path.resolve(process.argv[2]||path.join(__dirname,'../..')),out=process.argv[3],report={status:'running',cases:[],errors:[]};try{native(root,process.argv.includes('--complete'),report.cases);report.status='completed';}catch(e){report.status='failed';report.errors.push(e.stack||String(e));process.exitCode=1;}finally{if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));}}
module.exports={native};
