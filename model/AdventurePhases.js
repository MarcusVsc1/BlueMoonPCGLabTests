/* Phase topology and map lifecycle; the partida identity is never replaced. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=api=>factory(api,require('./AdventureMapGenerator'),require('./AdventureMapGraph'),require('./AdventureViewport'),require('./AdventureGraphDiscovery'),require('./AdventureThemeProfiles'),require('./AdventureInfluence'),require('./AdventureContentPlacement'),require('./AdventureEnemyBudget'),require('./AdventureRuntimeInfluence'),require('../utils/AdventureStairRenderer'),require('./AdventureMapContracts'),require('./AdventureGeometryIdentities'),require('./AdventureElitePlan'),require('./AdventureEliteDeployment'),require('./AdventureSpatialContract'),require('./AdventurePreparation'),require('./AdventureSpawnPoint'),require('./AdventureSpatialMetrics'),require('./AdventureGraphSpatialLayout'),require('./AdventureMapDimensions'),require('./AdventurePhaseInputs'),require('./AdventurePhasePlanner'),require('./AdventurePhasePuzzles'),require('./AdventurePuzzleNative'),require('./AdventureCampaign'));
    else root.BMAdventurePhases=factory({
        active:s=>BMAdventureMode.active(s),
        combat:s=>BMAdventureCombat.active(s),
        endUltimate:s=>BMAdventureUltimateRuntime.endPhase(s,true),
        suspendUltimate:s=>BMAdventureUltimateRuntime.suspend(s),
        cancelCast:s=>BMAdventureUltimateRuntime.leaveMap(s),
        cancelDamageDraw:s=>BMAdventureDamageNumbers.beginFrame(s),
        drawUltimate:s=>BMAdventureUltimateRuntime.draw(s),
        clearStatus:(s,t)=>BMAdventureStatusSystem.clear(s,t),
        clearDamage:s=>BMAdventureDamageNumbers.clearForPhase(s),
        falling:p=>BMAbyss.isFalling(p),
        blocked:s=>BMGameOver.active()||s.paused||s.theEnd>0,
        spawn:(s,positions)=>BMAdventureCombat.spawnExperimentalEnemies(s,positions),
        reward:(s,p)=>{const R=root.BMAdventureRewardRuntime,gear=R?.treasureEquipment(s,p),money=gear?0:R?.treasure(s,p),item=gear??(money?root.BMAdventureMoney.pickup(money,p.x,p.y):s.gamer.criarPoder(p.kind,p.x,p.y));item._bmAdventurePlacedReward=true;if(!gear)R?.tagEncounter(s,item,p);s.estagio.sprites.push(item);s.incluirInimigos();if(gear||money)root.BMAdventureChest?.treasure(s,item);},
        budgetMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureBudget'),
        variantBudgetMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureVariantBudget'),
        skeletonMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureElite'),
        placementMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventurePlacement'),
        tile:(m,x,y)=>CollisionSystem.tile(m,x,y),
        navigation:(m,profile)=>BMAdventureNavigation.snapshot(m,profile),
        walkable:(m,x,y)=>BMAdventureNavigation.walkable(m,x,y,'lyra'),
        skillOffer:(s,id)=>BMAdventureSkillRewards.request(s,id),
        empty:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureRoom')==='empty',
        algorithm:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureGeometry'),
        theme:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureTheme'),
        difficulty:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureDifficulty'),
        influenceLayer:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureInfluence'),
        identityMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureIdentity'),
        legacyPortals:()=>new URLSearchParams(root.location?.search||'').get('bmAdventurePortals')==='legacy',
        graphMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureGraph')||'procedural',
        seed:()=>new URLSearchParams(root.location?.search||'').get('seed')??String(Math.floor(Math.random()*4294967296))
    },root.BMAdventureMapGenerator,root.BMAdventureMapGraph,root.BMAdventureViewport,root.BMAdventureGraphDiscovery,root.BMAdventureThemeProfiles,root.BMAdventureInfluence,root.BMAdventureContentPlacement,root.BMAdventureEnemyBudget,root.BMAdventureRuntimeInfluence,root.BMAdventureStairRenderer,root.BMAdventureMapContracts,root.BMAdventureGeometryIdentities,root.BMAdventureElitePlan,root.BMAdventureEliteDeployment,root.BMAdventureSpatialContract,root.BMAdventurePreparation,root.BMAdventureSpawnPoint,root.BMAdventureSpatialMetrics,root.BMAdventureGraphSpatialLayout,root.BMAdventureMapDimensions,root.BMAdventurePhaseInputs,root.BMAdventurePhasePlanner,root.BMAdventurePhasePuzzles,root.BMAdventurePuzzleNative,root.BMAdventureCampaign);
})(globalThis,function(api,G,Graph,V,D,Themes,I,Placement,Budget,Runtime,Stairs,Contracts,Identities,ElitePlan,EliteDeployment,Spatial,Preparation,SpawnPoint,Metrics,Layout,Dimensions,Inputs,Planner,Puzzles,Native,Campaign){
    'use strict';
    const SIZE=32;
    const catalog=Planner.catalog;
    const sessions=new WeakMap(), FADE=.3;
    // One session for each phase. phaseOf: 0 for what belongs to the phase of the session, 1 for what comes after it.
    const phaseOf=(s,i)=>i<(state(s).graph?.count??3)?0:1,phaseNumber=(s,i=index(s))=>state(s).phase+phaseOf(s,i);
    const isPreparation=(s,i=index(s))=>Preparation.isRoom(s._bmAdventure,i,state(s).graph?.count??3);
    // 15J: rooms of the boss, between the last map and the next phase. Like the antechamber, they are not graph nodes.
    const Boss=()=>globalThis.BMAdventureBossRuntime,isBossRoom=(s,i=index(s))=>!!Boss()?.isRoom(s,i),isFixed=(s,i=index(s))=>isPreparation(s,i)||isBossRoom(s,i);
    const current=s=>s?._bmAdventure?descriptor(s,index(s)):catalog[0];
    const lists=['spritesE','spritesO','spritesPoder','spritesSpike','spritesEV','spritesTP','spritesD','darkRooms','sokobans','extras','paintCorridor'];
    function geometryConfig(s){return {preparationFlow:s._bmAdventure.preparationFlow===true,placementMode:api.placementMode?.(),identityMode:api.identityMode?.(),legacySpawnAnchors:api.legacySpawnAnchors?.(),legacySpatialAnchors:api.legacySpatialAnchors?.(),legacyPortals:api.legacyPortals?.()};}
    // The theme asked in the address is the geometry of the first phase; the theme of another phase was chosen in the Refuge.
    function baseConfig(s,seed){const run=s._bmAdventure,phase=run.phaseIndex??0,theme=Campaign.themeOf(run,phase);return {...geometryConfig(s),seed,...(phase?{phase,theme}:{}),explicit:api.algorithm?.()||null,graphMode:api.graphMode?.(),requested:phase?theme:api.theme?.(),difficulty:api.difficulty?.(),budgetMode:api.budgetMode?.()};}
    function workerRequested(s){return s._bmAdventure?.preparationFlow===true&&s._bmAdventure.mapIndex===Preparation.INDEX&&globalThis.BMAdventurePlanningLifecycle?.mode?.()==='worker';}
    function state(s){const run=s._bmAdventure;let t=sessions.get(run);if(!t){if(run.seed==null)run.seed=String(api.seed?.()??2026);const seed=Campaign.planningSeed(run),planning=Planner.createBase(baseConfig(s,seed));t={...planning,planning,maps:new Map(),visited:new Set(run.preparationFlow?[]:[0]),transition:null,latch:false,workerState:workerRequested(s)?'pending':'disabled'};sessions.set(run,t);}return t;}
    function discovery(s){const t=state(s),phase=phaseOf(s,index(s));if(!t.discovery||t.discoveryPhase!==phase){t.discovery=D.create(D.topology(t.graph,phase),phase===0?t.spatialLayout:null);t.discoveryPhase=phase;}return t.discovery;}
    function graphDiscovery(s){if(!api.active(s)||isFixed(s))return null;return {phase:phaseNumber(s)+1,theme:phaseProfile(s,index(s))?.name??null,...D.snapshot(discovery(s))};}
    function markBossDefeated(s,id=index(s)){return api.active(s)&&D.defeated(discovery(s),id);}
    function geometryPlan(s){return api.active(s)&&phaseOf(s,index(s))===0?state(s).identityPlan??null:null;}
    // 13C.1: diagnostic only. The next-phase placeholder has no generated graph.
    function elitePlan(s){if(!api.active(s))return null;const t=state(s);if(pending(s))return null;if(t.published&&phaseOf(s,index(s))===0)return t.published.elitePlan;return Puzzles.elitePlan(t.planning,index(s));}
    function skeletonDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,0,i=>placement(s,i));}
    function necromancerDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,1,i=>placement(s,i));}
    function shieldDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,2,i=>placement(s,i));}
    function ogreDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,3,i=>placement(s,i));}
    function pursuitDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,4,i=>placement(s,i));}
    function slimeDeployment(s){if(!api.active(s))return null;if(pending(s))return null;return Puzzles.forcedDeployment(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,5,i=>placement(s,i));}
    // 15K.4A.2: natural deployment is active in every budgeted profile. Named variants and 'on' remain diagnostic modes.
    function variantDeployment(s){if(!api.active(s))return null;const t=state(s);if(pending(s))return null;if(t.published&&phaseOf(s,index(s))===0)return t.published.variantDeployment;return Puzzles.variantDeployment(t.planning,index(s),puzzleConfig(s),puzzleDeps,i=>placement(s,i));}
    function variantBudget(s,i=index(s)){if(!api.active(s)||api.variantBudgetMode?.()!=='balanced')return null;const record=certified(s,i);if(record)return record.variantBudget;if(pending(s))return null;return Puzzles.variantBudget(state(s).planning,i,puzzleConfig(s),puzzleDeps,variantDeployment(s),id=>placement(s,id));}
    function phaseProfile(s,i){const t=state(s);return phaseOf(s,i)===0&&t.themed?{id:t.profile.id,name:t.profile.name,difficulty:t.difficulty}:null;}
    // A phase snapshot is planned once, before any encounter or map cache is built.
    // Publication guard: validate the same final permanent terrain used by the
    // planner. A broken certificate is a programming error, never a map edit.
    // Read runtime switches lazily to preserve the original diagnostic precedence.
    // The standalone planner receives the equivalent ordinary data object.
    // Default activation applies only to the modern procedural preparation flow.
    // Explicit diagnostics (including the historical shadow comparison) retain their meaning.
    function puzzleConfig(s){const q=new URLSearchParams(globalThis.location?.search||''),g=geometryConfig(s),mode=q.get('bmAdventurePuzzle');
        const distributed=mode==='distributed',lavaMode=q.get('bmAdventureLava'),keyDoorMode=q.get('bmAdventureKeyDoor'),leverMode=q.get('bmAdventureLever'),jointMode=q.get('bmAdventureJoint');
        if(jointMode!==null&&(!distributed||jointMode!=='policy'||q.getAll('bmAdventureJoint').length!==1||lavaMode!==null||keyDoorMode!==null||leverMode!==null||!s._bmAdventure?.preparationFlow))throw Error('Composicao conjunta exige antessala, modo distribuido e policy sem obstaculos dirigidos');
        if(leverMode!==null&&(!distributed||!["local","reward-local-sokoban","reward-local-mirrors","reward-local-mimic","reward-local-spikes","reward-local-barriers"].includes(leverMode)||lavaMode!==null||keyDoorMode!==null))throw Error('Alavanca dirigida exige modo distribuido sem outros obstaculos de fase');
        if(keyDoorMode!==null&&(!distributed||!['mandatory','optional','serial','independent','cycle','reward-mandatory','reward-optional'].includes(keyDoorMode)))throw Error('Chave e porta exige modo distribuido e modelo valido');
        if(lavaMode!==null&&(!distributed||!['spatial','optional','focus','drain','drain-puzzle','drain-unlock','reward-optional','reward-lever','reward-lever-sokoban','reward-lever-mirrors','reward-lever-mimic','reward-lever-barriers'].includes(lavaMode)))throw Error('Lava dirigida exige bmAdventurePuzzle=distributed e lavaMode valido');
        const abyssBand=q.get('bmAdventureAbyssLevel');
        if(abyssBand!==null&&!['1','2'].includes(abyssBand))throw Error('Nivel geometrico do abismo deve ser 1 ou 2');
        const abyssWidth=q.get('bmAdventureAbyssWidth'),abyssDebug=q.get('bmAdventureAbyssDebug');
        if(abyssWidth!==null&&!['32','28','24','20'].includes(abyssWidth))throw Error('Largura do abismo deve ser 32, 28, 24 ou 20');
        if(abyssDebug!==null&&abyssDebug!=='1')throw Error('Diagnostico do abismo deve ser 1');
        // Experimental surface: asked for by a geometric level or a width. Level defaults: N1 32px, N2 24px.
        const surfaceWidth=abyssWidth!==null?Number(abyssWidth):{1:32,2:24}[abyssBand]??null;
        const budget=distributed?Number(q.get('bmAdventurePuzzleBudget')||2):null;
        if(distributed&&(![2,3].includes(budget)||q.getAll('bmAdventurePuzzleBudget').length>1||q.get('bmAdventurePlanning')==='shadow'||!Planner.useProceduralEntry(g)||['legacy','linear'].includes(api.graphMode?.())||api.algorithm?.()||api.empty?.()))throw Error('Modo multipuzzle exige fase procedural e orcamento 2 ou 3');
        const defaultNatural=mode===null&&q.get('bmAdventurePlanning')!=='shadow'&&Planner.useProceduralEntry(g)&&api.graphMode?.()!=='legacy'&&api.graphMode?.()!=='linear'&&!api.algorithm?.()&&!api.empty?.();
        // Only ordinary preparation uses the shared obstacle policy.
        const naturalJoint=defaultNatural&&s._bmAdventure.preparationFlow===true&&!q.has('bmAdventureJoint')&&!q.has('bmAdventurePuzzleBudget')&&!q.has('bmAdventurePuzzleLevel')&&lavaMode===null&&keyDoorMode===null&&leverMode===null;
        const naturalBudget=naturalJoint?Campaign.puzzleCore(state(s).difficulty):null;
        return {...g,...(distributed?{puzzleBudget:budget}:naturalJoint?{puzzleBudget:naturalBudget}:{}),...(lavaMode?{lavaMode}:{}),...(keyDoorMode?{keyDoorMode}:{}),...(leverMode?{leverMode}:{}),...(jointMode||naturalJoint?{jointMode:jointMode||'functional'}:{}),...(naturalJoint&&q.get('bmAdventureArena')==='1'?{arena:true}:{}),...(naturalJoint&&globalThis.BMAdventureDecorationRuntime?.config.volumes&&BMAdventureDecorationCatalog.get(Campaign.themeOf(s._bmAdventure))?.compositions?{volumes:BMAdventureDecorationRuntime.config.density}:{}),...((naturalJoint||distributed)&&q.get('bmAdventureAbyss')==='1'?{abyss:true}:{}),...((naturalJoint||distributed)&&q.get('bmAdventureAbyss')==='passage'?{abyss:'passage'}:{}),...((naturalJoint||distributed)&&abyssBand!==null&&['1','passage'].includes(q.get('bmAdventureAbyss'))?{abyssBand:Number(abyssBand)}:{}),...((naturalJoint||distributed)&&surfaceWidth!==null&&['1','passage'].includes(q.get('bmAdventureAbyss'))?{abyssWidth:surfaceWidth}:{}),get sokoban(){return globalThis.BMAdventureSokoban?.enabled();},get mirrorLevel(){return globalThis.BMAdventureMirrorRuntime?.level();},get mimicLevel(){return globalThis.BMAdventureMimicRuntime?.level();},get maze(){return globalThis.BMAdventureMazeRuntime?.enabled();},get passage(){return globalThis.BMAdventureMazeRuntime?.passageEnabled();},get spike(){return globalThis.BMAdventureSpikeRuntime?.config();},get natural(){return defaultNatural||distributed||mode==='natural'||mode==='multifamily';},get naturalFamilies(){return defaultNatural||distributed||mode==='multifamily';},get naturalLevel(){return Number(q.get('bmAdventurePuzzleLevel')||(naturalJoint?0:1));},get empty(){return api.empty?.();},get body(){return Inputs.actorBody(s.pc);},get skeletonMode(){return api.skeletonMode?.();},get variantBudgetMode(){return api.variantBudgetMode?.();}};}
    const puzzleDeps=Native.dependencies();
    // E.2B: actual native inputs, resolved once from the same base and puzzle switches.
    function effectiveConfiguration(s,t){const base=baseConfig(s,t.seed),p=puzzleConfig(s);return globalThis.BMAdventurePlanningProtocol.configuration({...base,...p,requested:t.profile.id,difficulty:t.difficulty,budgetMode:t.budgetMode,graphMode:base.graphMode||'procedural',...(t.round?{round:t.round}:{})});}
    // The gate was touched after every attempt of a round was refused: the next round, in the Worker when there is one. The partida is not touched.
    function nextRound(s,t){
        t.refused=Object.freeze([...(t.refused??[]),Object.freeze({seed:t.seed,round:t.round??0,reason:t.workerFailure})]);t.round=(t.round??0)+1;t.workerFailure=null;
        if(!workerRequested(s))return;
        t.workerState='pending';const L=globalThis.BMAdventurePlanningLifecycle;L.stop(s,'new-round');
        if(!L.start(s))planningFallback(s,t.workerFailure??'planning-unavailable');
    }
    // Local fallback is a complete validated phase, not a sequence of legacy ensure calls. again: the player asked for it after a failure.
    // False: the phase is being planned in the Worker.
    function prepareDistributed(s,t,again=false){
        if(t.published||!isPreparation(s)||phaseOf(s,index(s))!==0||!puzzleConfig(s).puzzleBudget)return t;
        if(pending(s))throw Error('Fase ainda em planejamento');
        // The same inputs always end the same way: once every attempt was refused, in the Worker or here, only another round may do it. Any other
        // failure keeps the round: a broken transport or program is not a reason to draw another phase.
        const Recovery=globalThis.BMAdventurePlanningRecovery;
        if(Recovery.exhausted(t.workerFailure)){if(!again)throw Error(t.workerFailure);nextRound(s,t);if(pending(s))return false;}
        const run=s._bmAdventure,cfg=effectiveConfiguration(s,t);
        let pkg;try{pkg=Puzzles.planPhase(cfg,puzzleDeps);}catch(error){if(Recovery.exhausted(error.message))t.workerFailure=error.message;throw error;}
        const current=()=>s._bmAdventure===run&&sessions.get(run)===t;
        const candidate=globalThis.BMAdventurePhaseMaterialization.prepareLocal(pkg,cfg,current);
        const next=globalThis.BMAdventurePhasePublication.stage(t,candidate,cfg,effectiveConfiguration(s,t),true);
        if(!current())throw Error('Partida obsoleta');
        commitPublication(s,run,next);
        return next;
    }
    function planningConfiguration(s){
        if(!api.active(s)||!workerRequested(s))return null;
        const t=state(s),base=baseConfig(s,t.seed);
        if(t.workerState!=='pending'||!t.graph||!Planner.useProceduralEntry(base)||base.graphMode==='legacy'||base.explicit)return null;
        return effectiveConfiguration(s,t);
    }
    function planningFallback(s,reason){if(!api.active(s)||!s._bmAdventure)return false;const t=state(s);if(t.workerState!=='pending')return false;t.workerState='fallback';t.workerFailure=String(reason);return true;}
    function publishPlanning(s,staged,cfg,run){
        if(!api.active(s)||s._bmAdventure!==run||!workerRequested(s)||!(s.pc?.vidas>0)||s.theEnd>0)return false;
        const t=state(s),actual=planningConfiguration(s);if(!actual)return false;
        const next=globalThis.BMAdventurePhasePublication.stage(t,staged,cfg,actual);
        if(s._bmAdventure!==run||sessions.get(run)!==t||!staged.stillCurrent())return false;
        commitPublication(s,run,next);
        return true;
    }
    function commitPublication(s,run,next){
        next.productionJoint=!!next.published.joint&&!new URLSearchParams(globalThis.location?.search||'').has('bmAdventureJoint');
        const record=globalThis.BMAdventureRewardRuntime?.prepare(s,next.published,next.productionJoint);
        sessions.set(run,next);
        record?.();
    }
    function planningStatus(s){if(!api.active(s))return null;const t=state(s);return Object.freeze({state:t.workerState,reason:t.workerFailure??null,identity:t.published?.identity??null,maps:t.published?.mapIds.length??0,...(t.published?.joint?{joint:t.published.joint}: {}),...(t.published?.recovery?{recovery:t.published.recovery}:{}),...(t.round?{round:t.round,refused:t.refused}:{})});}
    const published=s=>api.active(s)&&s._bmAdventure?state(s).published??null:null;
    const certified=(s,i=index(s))=>{const t=state(s);return t.published&&i>=0&&i<t.graph.count?t.published.record(i):null;};
    // Read-only view of the published phase for the cosmetic layer; null in the antechamber and uncertified maps.
    function decorationSource(s,i=index(s)){if(!api.active(s)||!s._bmAdventure||isFixed(s,i))return null;const p=state(s).published,record=certified(s,i);return record?{published:p,seed:p.seed,phaseId:p.phaseId,themeId:Campaign.themeOf(s._bmAdventure),mapId:i,matrix:p.matrix(i),descriptor:record.descriptor,placement:record.placement,arena:p.arena,environment:p.environment,lever:p.lever,keyDoor:p.keyDoor,...(p.volumes?{volumes:p.volumes.maps.find(v=>v.mapId===i)}:{})}:null;}
    const pending=s=>state(s).workerState==='pending';
    function puzzleRegistry(s){if(!api.active(s)||!s._bmAdventure)return null;const t=state(s);return phaseOf(s,index(s))===0?t.published?.puzzles.registry??null:null;}
    function puzzlesAt(s,i=index(s)){if(!api.active(s)||!s._bmAdventure)return [];const t=state(s);return phaseOf(s,i)===0?t.published?.puzzleIndex.byMap(i)??[]:[];}
    function activeCertified(s,key,otherwise){const t=state(s);if(pending(s))return null;if(t.published&&phaseOf(s,index(s))===0){if(t.published.puzzles.registry){if(key==='natural')return null;return puzzlesAt(s).find(e=>e.family===key||key==='maze'&&e.family==='maze-passage')?.plan??null;}return t.published.puzzles[key];}if(phaseOf(s,index(s))===0&&puzzleConfig(s).puzzleBudget)return null;return otherwise();}

    function mirrorPlan(s,level=1,withInterest=false){if(!api.active(s)||!s?._bmAdventure)return null;if(pending(s)||state(s).published)throw Error('Diagnostico alternativo requer rota sincrona');return Puzzles.mirrorPlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,level,withInterest);}
    function mimicPlan(s,level=1){if(!api.active(s)||!s?._bmAdventure)return null;if(pending(s)||state(s).published)throw Error('Diagnostico alternativo requer rota sincrona');return Puzzles.mimicPlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,level);}
    function mazePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;if(pending(s)||state(s).published)throw Error('Diagnostico alternativo requer rota sincrona');return Puzzles.mazePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps);}
    function mazePassagePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;if(pending(s)||state(s).published)throw Error('Diagnostico alternativo requer rota sincrona');return Puzzles.mazePassagePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps);}
    function spikePlan(s,level=1,speed=99,model=level<3?'cross':'full'){if(!api.active(s)||!s?._bmAdventure)return null;if(pending(s)||state(s).published)throw Error('Diagnostico alternativo requer rota sincrona');return Puzzles.spikePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps,level,speed,model);}
    function naturalPuzzleSelection(s){if(!api.active?.(s)||!s?._bmAdventure)return null;return activeCertified(s,'natural',()=>Puzzles.naturalPuzzleSelection(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function activeSpikePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;return activeCertified(s,'spikes',()=>Puzzles.activeSpikePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function activeMazePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;return activeCertified(s,'maze',()=>Puzzles.activeMazePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function activeMimicPlan(s){if(!api.active(s)||!s?._bmAdventure)return null;return activeCertified(s,'mimic',()=>Puzzles.activeMimicPlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function activeMirrorPlan(s){if(!api.active(s)||!s?._bmAdventure)return null;return activeCertified(s,'mirrors',()=>Puzzles.activeMirrorPlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function puzzlePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;return activeCertified(s,'sokoban',()=>Puzzles.puzzlePlan(state(s).planning,index(s),puzzleConfig(s),puzzleDeps));}
    function descriptor(s,i){if(isBossRoom(s,i))return Boss().descriptor(s,i);const t=state(s),record=certified(s,i);if(record)return record.descriptor;if(!isPreparation(s,i)){if(pending(s)||phaseOf(s,i)===0&&puzzleConfig(s).puzzleBudget)throw Error('Fase ainda em planejamento');Puzzles.ensureAll(t.planning,index(s),puzzleConfig(s),puzzleDeps);}return naturalDescriptor(s,i);}
    function useSpatialContract(){return api.placementMode?.()!=='fixed'&&api.identityMode?.()!=='legacy'&&api.legacySpawnAnchors?.()!==true&&api.legacySpatialAnchors?.()!==true;}
    function useProceduralPortals(){return useSpatialContract()&&api.legacyPortals?.()!==true;}
    // Normal dungeon entry is a real procedural map. Legacy fixtures keep the old room.
    function useProceduralEntry(s){return s._bmAdventure.preparationFlow===true&&useProceduralPortals();}
    function naturalDescriptor(s,i){return Planner.naturalDescriptor(state(s).planning,i,geometryConfig(s));}
    const index=s=>s._bmAdventure.mapIndex??0;
    const point=p=>p?{x:p.x*SIZE+SIZE/2,y:p.y*SIZE+SIZE/2}:null;
    // A portal's direction and destination are independent of its current eligibility.
    function rawPortals(s){const i=index(s),d=current(s),out=[],t=state(s);if(isBossRoom(s))return Boss().portals(s,t.graph.count);if(isPreparation(s))return d.portals.map(p=>({kind:'enter',target:p.target,...point(p),label:'Entrar na dungeon'}));if(t.graph)return (d.portals||[]).map(p=>{const visited=t.visited.has(p.target),kind=p.phase?'phase':visited?'back':'next',optional=t.graph.nodes[p.target]?.role==='optional';return {kind,target:p.target,...(p.destinationType||t.graph.nodes[p.target]?.type==='boss'||t.graph.nodes[p.target]?.role==='boss'?{destinationType:p.destinationType||'boss'}:{}),...point(p),label:p.phase?'Próxima fase':`Mapa ${p.target+1}${optional?' (opcional)':''}`};});if(i>0&&phaseOf(s,i-1)===phaseOf(s,i))out.push({kind:'back',target:i-1,x:48,y:48,label:'Mapa anterior'});if(d.exit){const end=phaseOf(s,i+1)!==phaseOf(s,i);out.push({kind:end?'phase':'next',target:i+1,...point(d.exit),label:end?'Próxima fase':'Próximo mapa'});}return out;}
    function mapContracts(s,create=true){return Contracts.mapState(s._bmAdventure,phaseNumber(s),index(s),create);}
    function safePoint(map,p){const z=map?.SIZE??SIZE;return !!p&&(!api.walkable||!!map?.cells&&api.walkable(map,Math.floor(p.x/z),Math.floor(p.y/z)));}
    function arrivalPoint(s,from,to,kind,d){if(isPreparation(s,from)&&!isPreparation(s,to)&&to===state(s).graph?.entry){const safe=(certified(s,to)?.placement??placement(s,to))?.arrival;if(safe)return {x:safe.x,y:safe.y};}if(isFixed(s,from)||isFixed(s,to))return d.start;const t=state(s),phaseChange=phaseOf(s,from)!==phaseOf(s,to);return t.graph?(phaseChange?d.start:point(d.portals?.find(p=>p.target===from&&!p.phase))):kind==='back'?point(d.exit):kind==='next'?{x:48,y:48}:d.start;}
    function portals(s){if(isBossRoom(s))return rawPortals(s);const i=index(s),t=state(s),hostiles=live(s).length+(globalThis.BMAdventureSkeleton?.pending(s)||0)+(globalThis.BMAdventureSlime?.pending(s)||0)+(globalThis.BMAdventureProjectileRuntime?.pending(s)||0),contract=mapContracts(s,false);return rawPortals(s).map(p=>{if(p.kind==='enter'&&(pending(s)||globalThis.BMAdventureAntechamberRuntime?.isOpen(s)===false))return {...p,open:false,blockingReasons:[pending(s)?'planning':'gate'],pendingRequirements:[]};const cached=t.maps.get(p.target);const destSafe=!cached||safePoint(cached.stage.mapa,arrivalPoint(s,i,p.target,p.kind,descriptor(s,p.target)));const gate={...p,...Contracts.evaluate(contract,p.target,{phase:p.kind==='phase',visited:t.visited.has(p.target),hostiles,sourceSafe:safePoint(s.map,p),destinationSafe:destSafe})};if(globalThis.BMAdventureKeyDoorRuntime?.closed(s,p.target))return {...gate,open:false,blockingReasons:[...gate.blockingReasons,'key-door']};return gate;});}
    function registerPortalRequirement(s,target,id,satisfied=false){if(!api.active(s)||transitioning(s)||!rawPortals(s).some(p=>p.target===target))return false;return Contracts.gate(mapContracts(s),target,id,satisfied);}
    function setPortalRequirement(s,target,id,satisfied){return !!(api.active(s)&&!transitioning(s)&&Contracts.setGate(mapContracts(s,false),target,id,satisfied));}
    function registerPuzzle(s,id,options){return !!(api.active(s)&&!isFixed(s)&&!transitioning(s)&&Contracts.registerPuzzle(mapContracts(s),id,options));}
    function completePuzzle(s,id){return !!(api.active(s)&&!transitioning(s)&&s.pc?.vidas>0&&Contracts.completePuzzle(mapContracts(s,false),id));}
    function puzzleStatus(s,id){return api.active(s)?Contracts.puzzle(mapContracts(s,false),id):null;}
    function puzzleRewardId(s,id){return Contracts.rewardId(phaseNumber(s),index(s),id);}
    function claimPuzzleReward(s,id){if(!api.active(s)||transitioning(s)||!(s.pc?.vidas>0))return false;return Contracts.claimPuzzle(mapContracts(s,false),id,()=>{});} // marks the claim only: no XP, no Ultimate
    // Directed functional bindings are accepted only for the certified source in this map.
    function registerFunctionalReward(s,id,spec){
        if(!api.active(s)||isPreparation(s)||transitioning(s)||!(s.pc?.vidas>0))return false;
        const t=state(s),i=index(s),g=t.graph;if(!g||i===g.entry||!g.nodes.some(n=>n.id===spec?.targetMap)||spec.targetMap===g.entry)return false;
        if(!puzzlesAt(s,i).some(e=>e.id===spec.sourceId&&e.family===spec.family))return false;
        return Contracts.registerFunctionalReward(mapContracts(s),id,spec);
    }
    function functionalRewardStatus(s,id){return api.active(s)&&!isPreparation(s)?Contracts.functionalRewardStatus(mapContracts(s,false),id):null;}
    function claimFunctionalReward(s,id,deliver){return !!(api.active(s)&&!isPreparation(s)&&!transitioning(s)&&s.pc?.vidas>0&&Contracts.claimFunctionalReward(mapContracts(s,false),id,deliver));}
    function puzzleSkillOffer(s,id){const p=puzzleStatus(s,id);return p?.complete&&p.skill&&!transitioning(s)&&s.pc?.vidas>0?api.skillOffer?.(s,puzzleRewardId(s,id))??null:null;}
    const transitioning=s=>!!(api.active(s)&&state(s).transition);
    function matrix(d){return d.room?d.room.matrix.map(r=>[...r]):d.role==='preparation'?Preparation.matrix():G.matrix(d);}
    // Internal model; not part of the public discovery snapshot or the HUD yet.
    function spatialLayout(s){if(!api.active(s)||phaseOf(s,index(s))!==0)return null;return state(s).spatialLayout??null;}
    // Canonical multi-arrival diagnostics; historical quality fields are kept for replay.
    const spatialMetricsCache=new WeakMap();
    function spatialMetrics(s,i=index(s)){
        if(!api.active?.(s)||isFixed(s,i))return null;
        const d=descriptor(s,i);if(!d.generated||!d.spatial)return null;
        if(!spatialMetricsCache.has(d))spatialMetricsCache.set(d,Metrics.measure(d,G.matrix(d)));
        return spatialMetricsCache.get(d);
    }
    const live=s=>[...new Set([...(s.spritesE||[]),...(s.estagio?.sprites||[])])].filter(e=>Contracts.hostile(e)&&!s.toRemove?.includes(e));
    function status(s){if(!api.active(s))return null;const d=current(s);if(!d)return null;const i=index(s),t=state(s),p=portals(s),next=p.find(v=>v.kind!=='back'),phase=phaseOf(s,i),number=t.phase+phase+1,seed=String(s._bmAdventure.seed);if(isFixed(s))return {index:0,total:phase===0?t.graph.count:0,id:d.id,phaseIndex:number,profile:phaseProfile(s,i),mapIndex:0,...(isBossRoom(s)?{bossRoom:d.role}:{preparation:true,pendingPhase:phase!==0}),columns:d.columns,lines:d.lines,remainingEnemies:0,exit:next?{x:next.x,y:next.y}:null,exitOpen:!!next?.open,portals:p,transition:t.transition?.leg??null,seed,generated:false,generation:null,graph:null};return {index:i+1,total:s._bmAdventure.preparationFlow?t.graph.count:(t.graph?.count??3)+1,id:d.id,phaseIndex:number,profile:phaseProfile(s,i),mapIndex:phase?1:i+1,columns:d.columns,lines:d.lines,remainingEnemies:live(s).length+(globalThis.BMAdventureSkeleton?.pending(s)||0)+(globalThis.BMAdventureSlime?.pending(s)||0)+(globalThis.BMAdventureProjectileRuntime?.pending(s)||0),exit:next?{x:next.x,y:next.y}:null,exitOpen:!!next?.open,portals:p,transition:t.transition?.leg??null,seed,generated:!!d.generated,generation:d.generation??null,graph:t.graph&&phase===0?{...t.graph,current:i,visited:[...t.visited].sort((a,b)=>a-b)}:null};}
    // Initial planning fields are cached by descriptor; never consult live terrain here.
    function influencePlanning(s,i=index(s)){const d=descriptor(s,i);return Planner.influencePlanning(state(s).planning,d,i);}
    // Plan once per descriptor, independent of traversal order and combat RNG.
    function placement(s,i=index(s)){if(!api.active(s)||isFixed(s,i))return null;const record=certified(s,i);if(record)return record.placement;if(pending(s))return null;const d=descriptor(s,i);return Planner.placement(state(s).planning,d,i,geometryConfig(s));}
    function spawnContent(s){if(isFixed(s))return false;const plan=placement(s);if(!plan)return api.spawn(s);const record=certified(s);const recipe=record?record.encounter:Puzzles.encounterRecipe(plan,index(s),puzzleDeps,[skeletonDeployment(s),necromancerDeployment(s),shieldDeployment(s),ogreDeployment(s),pursuitDeployment(s),slimeDeployment(s)],variantDeployment(s),variantBudget(s));if(!recipe)throw Error('Receita certificada ausente');const spawned=api.spawn(s,recipe.enemies);if(spawned!==false)globalThis.BMAdventureCombatTelemetry?.budget(s,recipe.budget);if(spawned!==false)for(const p of [...recipe.rewards,...(globalThis.BMAdventureRewardRuntime?.addedTreasure(s)??[])])api.reward?.(s,p);return spawned;}
    // Runtime influence uses live terrain; placement uses the initial descriptor.
    function influenceRuntime(s,profile='ground'){
        // CommonJS planning fixtures have no navigation adapter. Browser mode
        // always has one; a missing live Grid is an error, not a stale fallback.
        if(!api.navigation){if(profile!=='ground')throw Error('Perfil exige Grid vivo');return influencePlanning(s);}
        const view=navigation(s,profile);if(!view)throw Error('Mapa vivo indisponível para influência');
        return Runtime.structural(view,influencePlanning(s).sources);
    }
    function planningInfluence(s,options={}){
        if(!api.active(s))return null;
        return influenceResult(s,influencePlanning(s),options.enemies??[],options.treasures??[]);
    }
    function influenceResult(s,cache,enemies,treasures){
        const {m,fields,sources}=cache;
        const dynamic=I.content(m,{enemies,treasures}),layers={...fields,...dynamic};
        return {id:current(s).id,columns:m[0].length,lines:m.length,basis:cache.basis??'planning',profile:cache.profile??'ground',terrainRevision:cache.terrainRevision??null,
            sources:JSON.parse(JSON.stringify({...sources,enemies,treasures})),blockedSources:JSON.parse(JSON.stringify(cache.blockedSources??{entries:[],portals:[],exits:[]})),
            layers,summary:{...Object.fromEntries(Object.entries(cache.summary).map(([k,v])=>[k,{...v}])),...Object.fromEntries(Object.entries(dynamic).map(([k,v])=>[k,I.summary(v)]))}};
    }
    function influence(s,options={}){if(!api.active(s))return null;const cache=influenceRuntime(s,options.profile??'ground'),{m}=cache;
        // Dynamic sources are sampled on request. Future recipe planners can supply candidate positions explicitly.
        const enemies=options.enemies??live(s).filter(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>({x:Math.floor(e.x/SIZE),y:Math.floor(e.y/SIZE)})).filter(p=>m[p.y]?.[p.x]===0),pickupSprites=[...new Set([...(s.spritesPoder||[]),...(s.estagio?.sprites||[])])].filter(e=>(e?._bmAdventurePlacedReward||e?._bmAdventureLoot)&&!s.toRemove?.includes(e)&&Number.isFinite(e.x)&&Number.isFinite(e.y));
        const pickupPoint=e=>({x:Math.floor(e.x/SIZE),y:Math.floor(e.y/SIZE)}),pickups=pickupSprites.filter(e=>Runtime.onFloor(m,pickupPoint(e))),treasures=options.treasures??pickups.map(pickupPoint);
        // Explicit candidates on blocked cells are unavailable during runtime.
        // Keep the strict pure planning API for callers validating placements.
        const available=points=>cache.basis==='runtime'?points.filter(p=>Runtime.onFloor(m,p)):points;
        const result=influenceResult(s,cache,available(enemies),available(treasures));
        if(cache.basis==='runtime'&&options.treasures===undefined)result.pickupSources={planned:pickups.filter(e=>e._bmAdventurePlacedReward&&!e._bmAdventureLoot).map(pickupPoint),loot:pickups.filter(e=>e._bmAdventureLoot).map(pickupPoint)};
        return result;}
    const staticLayers=new Set(['entryDistance','portalDistance','exitDistance','entry','portal','exit','isolation','clearance','degree']);
    function setInfluenceLayer(s,name){if(!api.active(s)||name!==null&&!staticLayers.has(name))return false;state(s).influenceLayer=name;return true;}
    function drawInfluence(s){const t=state(s),name=t.influenceLayer===undefined?api.influenceLayer?.():t.influenceLayer;if(!staticLayers.has(name))return;const cache=influenceRuntime(s),field=cache.fields[name],{min,max}=cache.summary[name],c=s.ctx;if(max===null)return;const v=V.area(s);c.save();try{c.globalAlpha=.42;for(let y=0;y<field.length;y++)for(let x=0;x<field[y].length;x++){const value=field[y][x],sx=x*SIZE-s.cameraX,sy=y*SIZE-s.cameraY;if(value===null||sx+SIZE<=v.x||sy+SIZE<=v.y||sx>=v.x+v.w||sy>=v.y+v.h)continue;const q=max===min?0:(value-min)/(max-min);c.fillStyle=`hsl(${Math.round(220*(1-q))},85%,50%)`;const x0=Math.max(v.x,sx),y0=Math.max(v.y,sy);c.fillRect(x0,y0,Math.min(v.x+v.w,sx+SIZE)-x0,Math.min(v.y+v.h,sy+SIZE)-y0);}}finally{c.restore();}}
    // Runtime terrain is distinct from the immutable generation descriptor.
    function navigation(s,profile='ground'){if(!api.active(s)||!s.map||!api.navigation)return null;return api.navigation(s.map,profile);}
    function camera(s){if(!api.active(s))return false;return V.camera(s);}
    // The planner says 0 and 6. Deep water and abysses of a cavern are the native open gap: it stops feet and lets magic over.
    const native=(phase,id)=>{const m=phase.matrix(id),ground=phase.record(id).descriptor.cavern&&globalThis.BMAdventureCavernResult?.picture(phase.record(id)).map.terrain;return ground?m.map((row,y)=>row.map((v,x)=>v===6?globalThis.BMAdventureNaturalTerrain.of(ground[y][x]).tile:v)):m;};
    function advance(s,createMap){if(!api.active(s)||!api.combat(s)||api.blocked(s)||!(s.pc?.vidas>0)||api.falling(s.pc))return false;
        let t=state(s);if(t.transition)return false;if(isPreparation(s)){globalThis.BMAdventureAntechamberRuntime?.step(s,s._bmTimingStep,pending(s)||!rawPortals(s).length,again=>prepareDistributed(s,state(s),again));t=state(s);}
        const near=portals(s).find(p=>isBossRoom(s)?Boss().atGate(s,p):p.kind==='enter'?Preparation.inEntrance(s.pc):Math.hypot(s.pc.x-p.x,s.pc.y-p.y)<=15);
        if(!near){t.latch=false;return false;}if(t.latch||!near.open)return false;
        if(near.kind==='enter')t=prepareDistributed(s,t);
        // Leaving the arena ends the phase: its results come first, and the same step runs again once they are closed.
        if(isBossRoom(s)&&Boss().results(s))return true;
        // The last stair leads to the corridor of the boss, when the phase has one; its own target stays the next phase.
        const from=index(s),target=isBossRoom(s)?near.target:(near.kind==='phase'?Boss()?.first(s):near.kind==='enter'?Boss()?.direct(s)??globalThis.BMAdventureShortcuts?.map(t.graph.count):null)??near.target;
        // What comes after the graph is the antechamber of the next phase, in a session of its own.
        const ahead=target===t.graph?.count&&s._bmAdventure.preparationFlow===true&&!Campaign.last(s._bmAdventure),to=ahead?Preparation.INDEX:target,d=descriptor(s,to),cached=t.maps.get(to);let stage=cached?.stage;
        if(!stage){const map=createMap({COLUMNS:d.columns,LINES:d.lines,...(d.size?{SIZE:d.size}:{}),assets:s.assets,m:certified(s,to)?native(t.published,to):matrix(d)});if(!map||map.COLUMNS!==d.columns||map.LINES!==d.lines)throw Error('Mapa incompatível');stage={mapa:map,sprites:[],eventos:[]};}
        if(!safePoint(stage.mapa,arrivalPoint(s,from,to,near.kind,d)))return false;
        t.transition={from,to,kind:near.kind,stage,cached,leg:'out',elapsed:0,...(ahead?{phase:s._bmAdventure.phaseIndex+1}:{})};if(isBossRoom(s)||isBossRoom(s,to))Boss().leaving(s,isBossRoom(s)?current(s).room.role:'last');api.suspendUltimate?.(s);s.pc.vx=s.pc.vy=0;return true;
    }
    function swap(s,t,tr){const run=s._bmAdventure,p=s.pc,old=s.estagio,d=descriptor(s,tr.to),phaseChange=!!tr.phase||phaseOf(s,tr.from)!==phaseOf(s,tr.to),bossRoom=isBossRoom(s,tr.to),inPhase=!phaseChange&&!bossRoom&&phaseOf(s,tr.to)===0;
        // Only the current phase retains visited maps. Projectiles and transient visual effects never travel.
        globalThis.BMAdventureSokoban?.leave(s);
        globalThis.BMAdventureCombatTelemetry?.leave(s);
        if(tr.phase&&!Campaign.journey(run).themes[tr.phase])Campaign.choose(run,Campaign.offer(run).shown[0]); // a phase without a Refuge behind it
        if(phaseChange){globalThis.BMAdventurePhaseStats?.freeze(s);s.inventory?.dropKeys?.(s);/* a phase without a boss has no results to do it */globalThis.BMAdventureRewardRuntime?.closePhase(s);t.published=null;t.workerState='phase-ended';t.spatialLayout=null;t.planning.spatialLayout=null;api.endUltimate(s);api.clearStatus(s,p);globalThis.BMAdventureMagic?.cancel?.('phase');Object.assign(p,{spCD:0,swCD:0,globalCD:0,charStop:0,imune:0});Contracts.clearPhase(run);
            // Clear phase-owned obstacle and entitlement state before dropping cached maps.
            const expired=[s.map,...[...t.maps.values()].map(v=>v.stage.mapa)];
            for(const map of expired){globalThis.BMAdventureFunctionalRewardRuntime?.clearMap(map);globalThis.BMAdventureLeverRuntime?.clearMap(map);globalThis.BMAdventureLavaRuntime?.clearMap(map);globalThis.BMAdventureProjectileRuntime?.clearMap(map);}
            globalThis.BMAdventureKeyDoorRuntime?.clearRun(run);globalThis.BMAdventureLavaRuntime?.clearRun(run);t.maps.clear();t.visited.clear();t.descriptors.clear();t.descriptors.set(tr.to,d);}else{api.cancelCast?.(s);if(!isFixed(s,tr.from))t.maps.set(tr.from,{stage:old,arrays:Object.fromEntries(lists.map(k=>[k,s[k]||[]])),cursor:s.spriteCounter,boss:s.boss,bruxa:s.bruxa});}
        api.clearDamage(s);s.limparCena();s.toRemove=[];s.spritesT=[];s.spritesTE=[];s.spritesXP=[];s.extras=[];s.paintCorridor=[];s.sceneMessages=[];s.dialogo='';s.caution=false;s.boss=null;s.bruxa=null;
        s.gamer.estagios[s.stageIndex]=tr.stage;s.estagio=tr.stage;s.map=tr.stage.mapa;
        Object.assign(run,{phaseIndex:tr.phase??phaseNumber(s,tr.to),mapIndex:tr.to,roomId:d.id,width:d.columns*(d.size??SIZE),height:d.lines*(d.size??SIZE),start:{...d.start},combatSpawned:!!tr.cached});if(tr.phase){sessions.delete(run);t=state(s);t.transition=tr;}if(isPreparation(s,tr.from)&&!phaseChange)globalThis.BMAdventurePhaseStats?.begin(s);globalThis.BMAdventureCombatTelemetry?.enter(s,{theme:d.generation?.theme,identity:d.generation?.identity,difficulty:phaseProfile(s,tr.to)?.difficulty});
        if(isFixed(s,tr.to)){t.discovery=null;}else if(isFixed(s,tr.from)||phaseChange){t.discovery=null;discovery(s);}else D.enter(discovery(s),tr.from,tr.to);
        const arrival=arrivalPoint(s,tr.from,tr.to,tr.kind,d);
        if(!arrival)throw Error('Portal recíproco ausente');
        // 15D.2: half enemy movement on a first visit, except the safe first combat map.
        run.firstVisitSlow=!!t.graph&&!tr.cached&&!isFixed(s,tr.to)&&!t.visited.has(tr.to)&&!(isPreparation(s,tr.from)&&tr.to===t.graph.entry);if(!isFixed(s,tr.to))t.visited.add(tr.to);
        Object.assign(p,{x:arrival.x,y:arrival.y,vx:0,vy:0,onTP:true,lavaImmunity:false,_bmLavaHit:0,desaceleracao:1});p.mc=Math.floor(p.x/s.map.SIZE);p.ml=Math.floor(p.y/s.map.SIZE);if(isFixed(s,tr.to))p.direcao=Preparation.layout.facing;
        if(inPhase&&t.published)globalThis.BMAdventureFunctionalRewardRuntime?.prepare(s,t.published);
        if(inPhase&&t.published?.environment)globalThis.BMAdventureLavaRuntime?.mount(s,t.published.environment,{production:t.productionJoint===true});
        if(tr.cached){for(const k of lists)s[k]=tr.cached.arrays[k];s.spriteCounter=tr.cached.cursor;s.boss=tr.cached.boss;s.bruxa=tr.cached.bruxa;t.maps.delete(tr.to);globalThis.BMAdventureSpikeRuntime?.sync(s);}else if(bossRoom)Boss().enter(s,d.room.role);else{if(globalThis.BMAdventureSokoban?.selected(s)&&d.puzzleGeometry?.status==='committed')globalThis.BMAdventureSokoban.install(s,d,matrix(d));if(d.mirrorGeometry?.status==='planned')globalThis.BMAdventureMirrorRuntime.mount(s,d.mirrorGeometry,CollisionSystem,Sprite,Scene);if(d.mimicGeometry?.status==='planned')globalThis.BMAdventureMimicRuntime.mount(s,d.mimicGeometry);if(!api.empty())spawnContent(s);if(d.mazeGeometry?.status==='planned')globalThis.BMAdventureMazeRuntime.mount(s,d.mazeGeometry);if(d.spikeGeometry?.status==='planned')globalThis.BMAdventureSpikeRuntime.mount(s,d.spikeGeometry);if(d.barrierGeometry?.status==='planned')globalThis.BMAdventureBarrierRuntime.mount(s,d.barrierGeometry);if(d.projectileGeometry?.status==='planned')globalThis.BMAdventureProjectileRuntime.mount(s,d.projectileGeometry,CollisionSystem,Sprite,Scene);if(d.abyssGeometry?.status==='planned')globalThis.BMAdventureAbyssRuntime.mount(s,d.abyssGeometry);}
        if(inPhase&&t.published?.keyDoor)globalThis.BMAdventureKeyDoorRuntime.mount(s,t.published.keyDoor);
        if(inPhase&&t.published?.lever)globalThis.BMAdventureLeverRuntime.mount(s,t.published.lever,PitFallSystem);
        if(inPhase&&t.published?.environment)globalThis.BMAdventureLavaRuntime?.mountDevice(s);
        if(!tr.cached&&t.published&&inPhase)globalThis.BMAdventureFunctionalRewardRuntime?.mount(s);
        if(!tr.cached&&inPhase&&t.productionJoint===true)globalThis.BMAdventureRewardRuntime?.mountLavaTreasure(s);
        if(!tr.cached&&inPhase&&t.published?.arena)globalThis.BMAdventureArenaRuntime?.mount(s,t.published.arena);
        if(isPreparation(s,tr.to))globalThis.BMAdventureMusic?.prepare(s);else if(!bossRoom)globalThis.BMAdventureMusic?.phase(s);
        camera(s);t.latch=true;if(tr.phase)globalThis.BMAdventurePlanningLifecycle?.start(s);
    }
    function render(s,alpha){const c=s.ctx;if(!c)return; s.limpar();V.world(s,()=>{s.desenharMapa();draw(s);s.desenhar();api.drawUltimate?.(s);});s.desenharHUD();api.cancelDamageDraw?.(s);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=alpha;c.fillStyle='#000';c.fillRect(0,0,s.w,s.h);}finally{c.restore();}}
    function tickTransition(s,dt){if(!transitioning(s))return false;const t=state(s),tr=t.transition;api.suspendUltimate?.(s);if(s.paused)return true;const step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;Boss()?.musicStep(s,step);
        if(tr.leg==='black'){if(isBossRoom(s,tr.to)&&!Boss().ready(s,tr.to)||globalThis.BMAdventureCavernRuntime?.ready(s,tr.to,tr.phase)===false){render(s,1);return true;}swap(s,t,tr);tr.leg='in';tr.elapsed=0;render(s,1);return true;}
        tr.elapsed=Math.min(FADE,tr.elapsed+step);const q=tr.elapsed/FADE,alpha=q*q*(3-2*q);render(s,tr.leg==='out'?alpha:1-alpha);
        if(tr.elapsed>=FADE-1e-9){if(tr.leg==='out')tr.leg='black';else t.transition=null;}return true;
    }
    function draw(s){if(!api.active(s)||!s.ctx)return false;const c=s.ctx,t=state(s),v=V.area(s);if(isBossRoom(s))return true;drawInfluence(s);if(isPreparation(s)&&globalThis.BMAdventureAntechamberRuntime)return true;for(const p of portals(s)){if(!isPreparation(s)&&(!t.transition||t.transition.leg==='out'||(t.transition.leg==='in'&&t.transition.elapsed>0))&&D.visible(s,p,v))D.observe(discovery(s),index(s),p);const x=p.x-s.cameraX,y=p.y-s.cameraY;c.save();try{c.globalAlpha=1;const keyDoor=globalThis.BMAdventureKeyDoorRuntime?.visual(s,p.target);Stairs.draw(s,keyDoor?{...p,keyDoor}:p,index(s),x,y,Layout.direction(t.spatialLayout,index(s),p.target));c.fillStyle=p.open?'#ffdf87':'#beb5c8';c.font='bold 12px Arial';c.textAlign='center';c.textBaseline='bottom';c.strokeStyle='#18121d';c.lineWidth=3;const label=p.open?p.label:p.blockingReasons.includes('key-door')?(keyDoor?.reverse?'Bloqueada pelo outro lado':'Chave necessária'):p.blockingReasons.includes('planning')?'Preparando dungeon...':p.blockingReasons.includes('terrain')||p.blockingReasons.includes('destination')?'Passagem bloqueada':p.blockingReasons.includes('requirement')?'Resolva o desafio':'Derrote os inimigos';c.strokeText(label,x,y-16);c.fillText(label,x,y-16);}finally{c.restore();}}return true;}
    const types=new Set(['morcego','diabinho','caveira','ogro','escudeiro','necromante','slime','ignisFatuus',4,5,8]);
    function spawnEnemy(s,type='ogro',count=1,hp=500,defense=0,damage=10){
        if(api.active(s)&&isFixed(s))throw Error('Antessala segura: entre na dungeon para testar inimigos.');
        if(!api.active(s)||!api.combat(s)||api.blocked(s)||transitioning(s)||!(s.pc?.vidas>0))throw Error('Entre no Modo Aventura e feche os menus.');
        if(!types.has(type)||!Number.isInteger(count)||count<1||count>40||!Number.isFinite(hp)||hp<=0||!Number.isFinite(defense)||defense<0||!Number.isFinite(damage)||damage<0)throw Error('Parâmetros de inimigo inválidos.');
        const z=s.map.SIZE,px=Math.floor(s.pc.x/z),py=Math.floor(s.pc.y/z),info=status(s),cells=[];
        const occupied=new Set([...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesTP||[]),...(s.spritesPoder||[])].filter(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>`${Math.floor(e.x/z)},${Math.floor(e.y/z)}`));
        for(const p of info.portals)occupied.add(`${Math.floor(p.x/z)},${Math.floor(p.y/z)}`);
        for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=px+dx,y=py+dy;if(Math.hypot(dx,dy)<2||Math.hypot(dx,dy)>4||x<1||y<1||x>=s.map.COLUMNS-1||y>=s.map.LINES-1||occupied.has(`${x},${y}`)||globalThis.BMAdventurePuzzleCombatIsolation?.blockedCell(s,x,y)||api.tile(s.map,x,y)?.tipo!==0)continue;cells.push({x,y,d:Math.hypot(dx,dy)});}
        cells.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);const out=[];
        for(const p of cells.slice(0,count)){const e=s.gamer.criarInimigo(type,p.x,p.y);if(!e)throw Error('Fábrica de inimigo indisponível.');e.vidas=e.maxVidas=hp;e._bmAdventureDefense=defense;e._bmAdventureContactDamage=damage;e._bmDebugSpawn=true;s.estagio.sprites.push(e);out.push(e);}s.incluirInimigos();return out;
    }
    return Object.freeze({published,decorationSource,planningConfiguration,publishPlanning,planningFallback,planningStatus,catalog,current,matrix,spatialMetrics,spatialLayout,status,puzzleRegistry,puzzlesAt,puzzlePlan,mirrorPlan,activeMirrorPlan,mimicPlan,activeMimicPlan,mazePlan,activeMazePlan,mazePassagePlan,spikePlan,activeSpikePlan,naturalPuzzleSelection,camera,advance,draw,spawnEnemy,transitioning,tickTransition,graphDiscovery,geometryPlan,elitePlan,skeletonDeployment,necromancerDeployment,shieldDeployment,ogreDeployment,pursuitDeployment,slimeDeployment,variantDeployment,variantBudget,markBossDefeated,influence,setInfluenceLayer,placement,navigation,planningInfluence,registerPortalRequirement,setPortalRequirement,registerPuzzle,completePuzzle,puzzleStatus,claimPuzzleReward,puzzleSkillOffer,registerFunctionalReward,functionalRewardStatus,claimFunctionalReward});
});
