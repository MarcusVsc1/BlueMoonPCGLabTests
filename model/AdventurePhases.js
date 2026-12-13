/* Phase topology and map lifecycle; the partida identity is never replaced. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=api=>factory(api,require('./AdventureMapGenerator'),require('./AdventureMapGraph'),require('./AdventureViewport'),require('./AdventureGraphDiscovery'),require('./AdventureThemeProfiles'),require('./AdventureInfluence'),require('./AdventureContentPlacement'),require('./AdventureEnemyBudget'),require('./AdventureRuntimeInfluence'),require('../utils/AdventureStairRenderer'),require('./AdventureMapContracts'),require('./AdventureGeometryIdentities'),require('./AdventureElitePlan'),require('./AdventureEliteDeployment'),require('./AdventureSpatialContract'),require('./AdventurePreparation'),require('./AdventureSpawnPoint'),require('./AdventureSpatialMetrics'),require('./AdventureGraphSpatialLayout'),require('./AdventureMapDimensions'));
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
        reward:(s,p)=>{const item=s.gamer.criarPoder(p.kind,p.x,p.y);item._bmAdventurePlacedReward=true;s.estagio.sprites.push(item);s.incluirInimigos();},
        budgetMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureBudget'),
        variantBudgetMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureVariantBudget'),
        skeletonMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureElite'),
        placementMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventurePlacement'),
        tile:(m,x,y)=>CollisionSystem.tile(m,x,y),
        navigation:(m,profile)=>BMAdventureNavigation.snapshot(m,profile),
        walkable:(m,x,y)=>BMAdventureNavigation.walkable(m,x,y,'lyra'),
        awardXp:(s,id,xp)=>BMAdventureProgression.awardMilestone(s,id,xp),
        awardPuzzle:(s,id)=>BMAdventureUltimate.awardPuzzle(s,id),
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
    },root.BMAdventureMapGenerator,root.BMAdventureMapGraph,root.BMAdventureViewport,root.BMAdventureGraphDiscovery,root.BMAdventureThemeProfiles,root.BMAdventureInfluence,root.BMAdventureContentPlacement,root.BMAdventureEnemyBudget,root.BMAdventureRuntimeInfluence,root.BMAdventureStairRenderer,root.BMAdventureMapContracts,root.BMAdventureGeometryIdentities,root.BMAdventureElitePlan,root.BMAdventureEliteDeployment,root.BMAdventureSpatialContract,root.BMAdventurePreparation,root.BMAdventureSpawnPoint,root.BMAdventureSpatialMetrics,root.BMAdventureGraphSpatialLayout,root.BMAdventureMapDimensions);
})(globalThis,function(api,G,Graph,V,D,Themes,I,Placement,Budget,Runtime,Stairs,Contracts,Identities,ElitePlan,EliteDeployment,Spatial,Preparation,SpawnPoint,Metrics,Layout,Dimensions){
    'use strict';
    const SIZE=32;
    const catalog=Object.freeze([
        Object.freeze({id:'experimental-room',columns:18,lines:12,start:Object.freeze({x:288,y:192}),exit:Object.freeze({x:15,y:9}),walls:Object.freeze([])}),
        Object.freeze({id:'experimental-crossing',columns:30,lines:22,start:Object.freeze({x:112,y:240}),exit:Object.freeze({x:27,y:18}),walls:Object.freeze([[9,5,9,11],[15,2,15,6],[15,10,15,13]].map(Object.freeze))}),
        Object.freeze({id:'experimental-court',columns:20,lines:14,start:Object.freeze({x:112,y:208}),exit:Object.freeze({x:17,y:11}),walls:Object.freeze([[7,4,9,4],[7,9,9,9],[13,4,15,4],[13,9,15,9]].map(Object.freeze))}),
        Object.freeze({id:'experimental-next-phase',columns:18,lines:12,start:Object.freeze({x:112,y:192}),exit:null,walls:Object.freeze([])})
    ]);
    const sessions=new WeakMap(), FADE=.3;
    const phaseOf=(s,i)=>i<(state(s).graph?.count??3)?0:1;
    const isPreparation=(s,i=index(s))=>Preparation.isRoom(s._bmAdventure,i,state(s).graph?.count??3);
    const current=s=>s?._bmAdventure?descriptor(s,index(s)):catalog[0];
    const lists=['spritesE','spritesO','spritesPoder','spritesSpike','spritesEV','spritesTP','spritesD','darkRooms','sokobans','extras','paintCorridor'];
    function state(s){const run=s._bmAdventure;let t=sessions.get(run);if(!t){const seed=String(run.seed??api.seed?.()??2026);if(run.seed==null)run.seed=seed;const explicit=api.algorithm?.()||null,graphMode=api.graphMode?.(),linear=graphMode==='linear',requested=api.theme?.(),profile=Themes.get(requested)||Themes.get(Themes.first);t={maps:new Map(),descriptors:new Map(),seed,algorithm:explicit||'multiregion-refined',profile,difficulty:Themes.difficulty(api.difficulty?.()),themed:!linear&&!explicit,budgetMode:api.budgetMode?.()||'scaled',graph:linear?null:Graph.generate(seed,graphMode==='legacy'?'legacy':'diverse'),visited:new Set(run.preparationFlow?[]:[0]),transition:null,latch:false};if(t.themed&&t.graph&&api.identityMode?.()!=='legacy')t.identityPlan=Identities.phase(profile.identities,`${seed}:${profile.id}`,0,t.graph.nodes.filter(n=>n.id!==0).map(n=>n.id));if(t.identityPlan&&useProceduralEntry(s))t.identityPlan=Object.freeze({...t.identityPlan,assignment:Object.freeze({...t.identityPlan.assignment,0:t.identityPlan.dominant})});// Plan the whole spatial embedding once, before the normal phase is explored.
        if(t.graph&&useProceduralEntry(s)&&graphMode!=='legacy')t.spatialLayout=Layout.build(t.graph,{seed:t.seed,phase:0});sessions.set(run,t);}return t;}
    function discovery(s){const t=state(s),phase=phaseOf(s,index(s));if(!t.discovery||t.discoveryPhase!==phase){t.discovery=D.create(D.topology(t.graph,phase),phase===0?t.spatialLayout:null);t.discoveryPhase=phase;}return t.discovery;}
    function graphDiscovery(s){if(!api.active(s)||isPreparation(s))return null;return {phase:phaseOf(s,index(s))+1,theme:phaseProfile(s,index(s))?.name??null,...D.snapshot(discovery(s))};}
    function markBossDefeated(s,id=index(s)){return api.active(s)&&D.defeated(discovery(s),id);}
    function geometryPlan(s){return api.active(s)&&phaseOf(s,index(s))===0?state(s).identityPlan??null:null;}
    // 13C.1: diagnostic only. The next-phase placeholder has no generated graph.
    function elitePlan(s){if(!api.active(s)||!state(s).graph||phaseOf(s,index(s))!==0)return null;const t=state(s);if(!t.elitePlan)t.elitePlan=ElitePlan.plan(t.graph,{seed:t.seed,phase:phaseOf(s,index(s))+1});return t.elitePlan;}
    function skeletonDeployment(s){if(!api.active(s)||state(s).budgetMode!=='tactical')return null;const mode=api.skeletonMode?.();if(!['on','caveira'].includes(mode))return null;return globalThis.BMAdventureSkeleton?.deployment(placement(s),elitePlan(s),index(s),mode)??null;}
    function necromancerDeployment(s){if(!api.active(s)||state(s).budgetMode!=='tactical')return null;return globalThis.BMAdventureNecromancer?.deployment(placement(s),elitePlan(s),index(s),api.skeletonMode?.())??null;}
    function shieldDeployment(s){if(!api.active(s)||state(s).budgetMode!=='tactical')return null;return globalThis.BMAdventureShieldCounter?.deployment(placement(s),elitePlan(s),index(s),api.skeletonMode?.())??null;}
    function ogreDeployment(s){if(!api.active(s)||state(s).budgetMode!=='tactical')return null;return globalThis.BMAdventureOgreImpact?.deployment(placement(s),elitePlan(s),index(s),api.skeletonMode?.())??null;}
    function pursuitDeployment(s){if(!api.active(s)||state(s).budgetMode!=='tactical')return null;return globalThis.BMAdventurePursuitVariants?.deployment(placement(s),elitePlan(s),index(s),api.skeletonMode?.())??null;}
    // 13C.3: natural deployment is only active in the tactical profile. Named variants and 'on' remain diagnostic modes.
    function variantDeployment(s){if(!api.active(s))return null;const t=state(s),mode=api.skeletonMode?.();if(t.budgetMode!=='tactical'||(mode!=null&&mode!=='natural')||!t.graph||phaseOf(s,index(s))!==0||api.placementMode?.()==='fixed')return null;
        if(!t.variantDeployment)t.variantDeployment=EliteDeployment.plan(t.graph,{seed:t.seed,phase:phaseOf(s,index(s))+1,roster:i=>placement(s,i)?.enemies||[],canDeploy:(i,v)=>api.variantBudgetMode?.()!=='balanced'||globalThis.BMAdventureVariantBudget.eligible(placement(s,i),v)});return t.variantDeployment;}
    // Effective roster is separate from the immutable geometric placement and the legacy audit profile.
    const variantBudgetCache=new WeakMap();
    function variantBudget(s,i=index(s)){if(!api.active(s)||api.variantBudgetMode?.()!=='balanced')return null;const deployment=variantDeployment(s),d=deployment?.deployments.find(v=>v.mapId===i);if(!d)return null;const base=placement(s,i);if(!base)return null;if(!variantBudgetCache.has(base))variantBudgetCache.set(base,globalThis.BMAdventureVariantBudget.reconcile(base,EliteDeployment.decorate(base.enemies,deployment,i),d));return variantBudgetCache.get(base);}
    function phaseProfile(s,i){const t=state(s);return phaseOf(s,i)===0&&t.themed?{id:t.profile.id,name:t.profile.name,difficulty:t.difficulty}:null;}
    // A phase snapshot is planned once, before any encounter or map cache is built.
    // Publication guard: validate the same final permanent terrain used by the
    // planner. A broken certificate is a programming error, never a map edit.
    function assertPuzzleClearance(t,d,p){
        if(!t.spatialLayout||!d.spatial)return;
        const m=p.boardPlan?p.matrix.map(row=>row.slice()):p.matrix;
        if(p.boardPlan)for(const q of p.boardPlan.walls)m[q.y][q.x]=6;
        const blocked=Spatial.clearanceViolations(m,d.spatial.anchors);
        if(blocked.length)throw Error('Certificado de reserva espacial divergente: '+d.id+' '+JSON.stringify(blocked));
    }
    function ensureSokobanPlan(s,t){
        const A=globalThis.BMAdventureSokoban;
        if(!A?.enabled()||!t.graph||t.sokobanPlan||phaseOf(s,index(s))!==0)return;
        if(api.placementMode?.()==='fixed'){t.sokobanPlan=Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});return;}
        const Planner=globalThis.BMAdventureSokobanPhasePlan,Policy=globalThis.BMAdventurePuzzleSpatialPolicy.sokoban;
        const maps=[];for(const n of t.graph.nodes){if(!Policy.eligible(n))continue;const d=naturalDescriptor(s,n.id),start=Spatial.tile(d.start),portals=d.portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};if(!sources.entries.length)sources.entries.push(start);maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...portals],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources});}
        const selected=Planner.create({maps,seed:t.seed,generateBoard:A.generateBoard,optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});
        if(selected.status==='committed'){const d=t.descriptors.get(selected.mapId);assertPuzzleClearance(t,d,selected);const walls=globalThis.BMAdventureGeometry.rectangles(selected.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(selected.mapId,Object.freeze({...d,walls,puzzleGeometry:selected,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:globalThis.BMAdventureGeometryQuality.analyze(selected.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),puzzleGeometry:Object.freeze({id:'sokoban',rect:selected.rect,margin:selected.margin,tier:selected.tier,edits:selected.edits.length})})}));}
        t.sokobanPlan=selected;
    }
    // Read-only optical planning. Never commit a descriptor or create a sprite here.
    function mirrorPlan(s,level=1,withInterest=false){
        if(!api.active(s)||!s?._bmAdventure)return null;
        const t=state(s),A=globalThis.BMAdventureMirrorPhasePlan;
        if(!Number.isInteger(level)||level<1||level>4)throw Error('Nivel de Espelhos invalido');
        if(!t.graph||phaseOf(s,index(s))!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase',level});
        if(globalThis.BMAdventureSokoban?.enabled())return Object.freeze({status:'refused',reason:'sokoban-diagnostic-active',level});
        if(api.placementMode?.()==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible',level});
        if(!A)throw Error('Planejador de Espelhos ausente');
        const cacheKey=level+":"+Number(withInterest);t.mirrorPlans??=new Map();if(t.mirrorPlans.has(cacheKey))return t.mirrorPlans.get(cacheKey);
        const maps=[];for(const n of t.graph.nodes){if(!A.policy.eligible(n))continue;const d=naturalDescriptor(s,n.id),start=Spatial.tile(d.start),portals=d.portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};if(!sources.entries.length)sources.entries.push(start);maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...portals],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources});}
        const result=A.create({maps,seed:t.seed,level,withInterest,optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});
        t.mirrorPlans.set(cacheKey,result);return result;
    }
    // Read-only diagnostic; no descriptor commits, no new enemies or sprites.
    function mimicPlan(s,level=1){
        if(!api.active(s)||!s?._bmAdventure)return null;
        const t=state(s),A=globalThis.BMAdventureMimicPhasePlan;
        if(!Number.isInteger(level)||level<1||level>4)throw Error('Nivel de Mimico invalido');
        if(!t.graph||phaseOf(s,index(s))!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase',level});
        if(globalThis.BMAdventureSokoban?.enabled()||globalThis.BMAdventureMirrorRuntime?.level()!=null)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active',level});
        if(api.placementMode?.()==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible',level});
        if(!A)throw Error('Planejador de Mimico ausente');
        const pc=s.pc,body={w:pc.w,h:pc.h,standardSpd:pc.standardSpd||135,collisionBox:{...pc.collisionBox},hurtBox:{...pc.hurtBox}},cacheKey=level+':'+JSON.stringify(body);
        t.mimicPlans??=new Map();if(t.mimicPlans.has(cacheKey))return t.mimicPlans.get(cacheKey);
        const maps=[];for(const n of t.graph.nodes){if(!A.policy.eligible(n))continue;const d=naturalDescriptor(s,n.id),start=Spatial.tile(d.start),portals=d.portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};if(!sources.entries.length)sources.entries.push(start);maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...portals],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources});}
        const result=A.create({maps,seed:t.seed,level,body,collision:CollisionSystem,optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});
        t.mimicPlans.set(cacheKey,result);return result;
    }
    // Corner maze plan; diagnostic calls remain pure when not enabled.
    function mazePlan(s){
        if(!api.active(s)||!s?._bmAdventure)return null;
        const t=state(s),A=globalThis.BMAdventureMazePhasePlan;
        if(!t.graph||phaseOf(s,index(s))!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(globalThis.BMAdventureSokoban?.enabled()||globalThis.BMAdventureMirrorRuntime?.level()!=null||globalThis.BMAdventureMimicRuntime?.level()!=null)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(api.placementMode?.()==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(t.mazeCornerPlan)return t.mazeCornerPlan;
        if(!A||typeof MazeAgent==='undefined')throw Error('Planejador de labirinto ausente');
        const maps=[];for(const n of t.graph.nodes){if(!A.policy.eligible(n))continue;const d=naturalDescriptor(s,n.id),start=Spatial.tile(d.start),portals=d.portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};if(!sources.entries.length)sources.entries.push(start);maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...portals],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources});}
        const agent=new MazeAgent();t.mazeCornerPlan=A.create({maps,seed:t.seed,generateMaze:(h,w,entry,rng)=>agent.generateMaze(h,w,entry,rng),optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});
        return t.mazeCornerPlan;
    }
    // Passage maze diagnostic only: no descriptor or runtime mutation.
    function mazePassagePlan(s){
        if(!api.active(s)||!s?._bmAdventure)return null;
        const t=state(s),A=globalThis.BMAdventureMazePassagePlan;
        if(!t.graph||phaseOf(s,index(s))!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(globalThis.BMAdventureSokoban?.enabled()||globalThis.BMAdventureMirrorRuntime?.level()!=null||globalThis.BMAdventureMimicRuntime?.level()!=null||globalThis.BMAdventureMazeRuntime?.enabled())return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(api.placementMode?.()==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(t.mazePassagePlan)return t.mazePassagePlan;
        const maps=[];for(const n of t.graph.nodes){if(n.role!=='main')continue;const d=naturalDescriptor(s,n.id),start={x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)},portals=d.portals.map(p=>({...p})),points=portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:points,portals:points,exits:[]};maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...points],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources,portals});}
        const agent=new MazeAgent();t.mazePassagePlan=A.create({graph:t.graph,maps,seed:t.seed,generatePassage:(h,w,terminals,rng)=>A.generateNative(agent,h,w,terminals,rng),optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});return t.mazePassagePlan;
    }
    // Spikes: diagnostic planning only, no descriptor or runtime mutation.
    function spikePlan(s,level=1,speed=99,model=level<3?'cross':'full'){
        if(!api.active(s)||!s?._bmAdventure)return null;
        const t=state(s),A=globalThis.BMAdventureSpikePhasePlan;
        if(!t.graph||phaseOf(s,index(s))!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(globalThis.BMAdventureSokoban?.enabled()||globalThis.BMAdventureMirrorRuntime?.level()!=null||globalThis.BMAdventureMimicRuntime?.level()!=null||globalThis.BMAdventureMazeRuntime?.enabled()||globalThis.BMAdventureMazeRuntime?.passageEnabled())return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(api.placementMode?.()==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(!Number.isInteger(level)||level<1||level>4||!Number.isFinite(speed)||speed<=0)throw Error('Parametros de espinhos invalidos');
        const k=level+':'+speed+':'+model; t.spikePlans??=new Map();if(t.spikePlans.has(k))return t.spikePlans.get(k);
        const maps=[];for(const n of t.graph.nodes){if(!['main','optional'].includes(n.role))continue;const d=naturalDescriptor(s,n.id),start=Spatial.tile(d.start),portals=d.portals.map(({x,y})=>({x,y})),sources=d.spatial?Spatial.sources(d):{entries:d.portals.filter(p=>!p.phase).map(({x,y})=>({x,y})),portals,exits:d.portals.filter(p=>p.phase).map(({x,y})=>({x,y}))};if(!sources.entries.length)sources.entries.push(start);maps.push({id:n.id,descriptorId:d.id,seed:t.seed,role:n.role,size:n.size,matrix:G.matrix(d),anchors:d.spatial?.anchors??[start,...portals],protectedAnchors:t.spatialLayout&&d.spatial?d.spatial.anchors:null,start,sources});}
        const agent=new SpikeAgent();const plan=A.create({maps,seed:t.seed,level,speed,model,difficulty:t.difficulty,nativeCross:r=>agent.celulasEmCruz(r),optionsFor:map=>({seed:t.seed,id:map.descriptorId,role:map.role,start:map.start,sources:map.sources,retryPlacement:useProceduralPortals(),encounter:t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:map.descriptorId,role:map.role,size:map.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'})})});t.spikePlans.set(k,plan);return plan;
    }
    // Opt-in phase lottery pilot; diagnostics and the ordinary baseline remain untouched.
    function naturalPuzzleSelection(s){
        if(!api.active?.(s)||!s?._bmAdventure)return null;
        const q=new URLSearchParams(globalThis.location?.search||'');if(q.get('bmAdventurePuzzle')!=='natural')return null;
        const t=state(s);if(!t.graph||phaseOf(s,index(s))!==0||api.placementMode?.()==='fixed'||api.empty?.())return null;
        if(t.naturalPuzzleSelection)return t.naturalPuzzleSelection;
        const level=Number(q.get('bmAdventurePuzzleLevel')||1),P=globalThis.BMAdventureSpikePatterns,S=globalThis.BMAdventurePuzzleFamilySelector;
        const r=S.select({seed:t.seed+':phase:0',level,families:[{id:'spikes',weight:1,variants:l=>Object.keys(P.models).filter(m=>P.eligible(m,l)),plan:(l,m)=>spikePlan(s,l,99,m)}]});
        for(const a of r.attempts){a.variants.forEach(Object.freeze);Object.freeze(a.variants);Object.freeze(a);}Object.freeze(r.attempts);t.naturalPuzzleSelection=Object.freeze(r);return t.naturalPuzzleSelection;
    }
    function ensureSpikePlan(s,t){
        const cfg=globalThis.BMAdventureSpikeRuntime?.config();if(t.activeSpikePlan||!t.graph||phaseOf(s,index(s))!==0)return;
        if(!cfg){const selected=naturalPuzzleSelection(s);if(selected?.status!=='planned')return;const p=selected.plan,d=t.descriptors.get(p.mapId);t.descriptors.set(p.mapId,Object.freeze({...d,spikeGeometry:p}));t.activeSpikePlan=p;return;}
        const p=spikePlan(s,cfg.level,99,cfg.model);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);t.descriptors.set(p.mapId,Object.freeze({...d,spikeGeometry:p}));}t.activeSpikePlan=p;
    }
    function activeSpikePlan(s){if(!api.active(s)||!s?._bmAdventure||phaseOf(s,index(s))!==0)return null;const t=state(s);ensureSpikePlan(s,t);return t.activeSpikePlan??null;}
    function ensureMazePlan(s,t){
        if(!(globalThis.BMAdventureMazeRuntime?.enabled()||globalThis.BMAdventureMazeRuntime?.passageEnabled())||t.activeMazePlan||!t.graph||phaseOf(s,index(s))!==0)return;
        const p=globalThis.BMAdventureMazeRuntime.passageEnabled()?mazePassagePlan(s):mazePlan(s);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=globalThis.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mazeGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:globalThis.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mazeGeometry:Object.freeze({rect:p.rect,edits:p.edits.length,internalEdits:p.internalEdits.length})})}));}t.activeMazePlan=p;
    }
    function activeMazePlan(s){if(!api.active(s)||!s?._bmAdventure||phaseOf(s,index(s))!==0)return null;const t=state(s);ensureMazePlan(s,t);return t.activeMazePlan??null;}
    function ensureMimicPlan(s,t){
        const level=globalThis.BMAdventureMimicRuntime?.level();if(level==null||t.activeMimicPlan||!t.graph||phaseOf(s,index(s))!==0)return;
        const p=mimicPlan(s,level);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=globalThis.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mimicGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:globalThis.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mimicGeometry:Object.freeze({level,rect:p.rect,edits:p.edits.length,internalEdits:p.internalEdits.length})})}));}t.activeMimicPlan=p;
    }
    function activeMimicPlan(s){if(!api.active(s)||!s?._bmAdventure||phaseOf(s,index(s))!==0)return null;const t=state(s);ensureMimicPlan(s,t);return t.activeMimicPlan??null;}
    function ensureMirrorPlan(s,t){
        const level=globalThis.BMAdventureMirrorRuntime?.level();if(level==null||t.activeMirrorPlan||!t.graph||phaseOf(s,index(s))!==0)return;
        const p=mirrorPlan(s,level,true);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=globalThis.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mirrorGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:globalThis.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mirrorGeometry:Object.freeze({level,rect:p.rect,edits:p.edits.length})})}));}t.activeMirrorPlan=p;
    }
    function activeMirrorPlan(s){if(!api.active(s)||!s?._bmAdventure||phaseOf(s,index(s))!==0)return null;const t=state(s);ensureMirrorPlan(s,t);return t.activeMirrorPlan??null;}
    function descriptor(s,i){const t=state(s);if(isPreparation(s,i))return naturalDescriptor(s,i);ensureSokobanPlan(s,t);ensureMirrorPlan(s,t);ensureMimicPlan(s,t);ensureMazePlan(s,t);ensureSpikePlan(s,t);return naturalDescriptor(s,i);}
    function puzzlePlan(s){if(!api.active(s)||!s?._bmAdventure)return null;const t=state(s);if(phaseOf(s,index(s))!==0)return null;ensureSokobanPlan(s,t);return t.sokobanPlan??null;}
    function useSpatialContract(){return api.placementMode?.()!=='fixed'&&api.identityMode?.()!=='legacy'&&api.legacySpawnAnchors?.()!==true&&api.legacySpatialAnchors?.()!==true;}
    function useProceduralPortals(){return useSpatialContract()&&api.legacyPortals?.()!==true;}
    // Normal dungeon entry is a real procedural map. Legacy fixtures keep the old room.
    function useProceduralEntry(s){return s._bmAdventure.preparationFlow===true&&useProceduralPortals();}
    function naturalDescriptor(s,i){const t=state(s);if(!t.descriptors.has(i)){let d;
        if(isPreparation(s,i)){d=Spatial.attach(Preparation.descriptor(i===Preparation.INDEX?t.graph.entry:null),{spawn:true});t.descriptors.set(i,d);return d;}
        if(!t.graph){d=catalog[i];if(i===1||i===2)d=G.generate(d,t.seed,t.algorithm,null,{legacySpawns:true});}
        else if(i===t.graph.count){d=catalog[3];if(useSpatialContract())d=Spatial.attach(d,{spawn:true});}
        else{const node=t.graph.nodes[i];if(!node)throw Error('Mapa fora do grafo');const proceduralEntry=i===t.graph.entry&&useProceduralEntry(s),catalogBase=i===0&&!proceduralEntry?catalog[0]:node.size==='large'?catalog[1]:catalog[2],dimension=t.spatialLayout&&t.algorithm==='multiregion-refined'?Dimensions.choose({seed:t.seed,phase:0,mapId:i,size:node.size}):null,base=dimension?{...catalogBase,columns:dimension.columns,lines:dimension.lines}:catalogBase,origin=proceduralEntry?SpawnPoint.choose({seed:t.seed,phase:0,columns:base.columns,lines:base.lines}):Spatial.tile(base.start);for(let portalAttempt=0;;portalAttempt++){const ps=Graph.portals(t.graph,i,base.columns,base.lines,useProceduralPortals()?{seed:t.seed,avoid:proceduralEntry?[origin]:i===0?[origin,...G.legacySpawnAnchors.map(([x,y])=>({x,y}))]:[],attempt:portalAttempt%16,preferAway:!!dimension&&proceduralEntry&&portalAttempt<16,requiredSides:t.spatialLayout?Object.fromEntries(t.spatialLayout.edges.filter(e=>e.a===i||e.b===i).map(e=>{const target=e.a===i?e.b:e.a;return [target,Layout.direction(t.spatialLayout,i,target)];})):undefined}:undefined);const forward=ps.find(p=>p.phase)||ps.find(p=>p.target>i)||ps[0];d={...base,id:i===0&&!proceduralEntry?base.id:`phase-1-map-${i+1}`,...(proceduralEntry?{start:Spatial.pixel(origin)}:{}),portals:ps,exit:forward?{x:forward.x,y:forward.y}:null};if(useSpatialContract())d=Spatial.attach(d,{spawn:i===0});if(i!==0||proceduralEntry){const identity=t.identityPlan?Identities.select(t.identityPlan,i,d.allowedIdentities):null;if(t.identityPlan&&!identity)throw Error('Modelo sem identidade compatível');d=G.generate(d,t.seed,t.algorithm,t.themed?{...t.profile,identity,...(identity?{geometryStream:`${t.seed}:phase:0:${t.profile.id}`,directionalRepair:!!t.spatialLayout&&t.algorithm==='multiregion-refined'}:{})}:null,{legacySpawns:api.placementMode?.()==='fixed'||api.identityMode?.()==='legacy'||api.legacySpawnAnchors?.()===true});}
        // A new anchor arrangement can enlarge a free square. Preserve the existing
        // default refined-geometry bound without changing the sides, identity or seed.
        if(!t.spatialLayout||t.algorithm!=='multiregion-refined'||d.generation?.quality?.largestOpenSquare<=8){if(portalAttempt)d=Object.freeze({...d,portalPlacementAttempt:portalAttempt});break;}
        if(portalAttempt>=(dimension&&proceduralEntry?31:15))throw Error('Limite de geometria apos portais direcionais: seed='+t.seed+' mapa='+i);}}
        t.descriptors.set(i,d);}return t.descriptors.get(i);}
    const index=s=>s._bmAdventure.mapIndex??0;
    const point=p=>p?{x:p.x*SIZE+SIZE/2,y:p.y*SIZE+SIZE/2}:null;
    // A portal's direction and destination are independent of its current eligibility.
    function rawPortals(s){const i=index(s),d=current(s),out=[],t=state(s);if(isPreparation(s))return d.portals.map(p=>({kind:'enter',target:p.target,...point(p),label:'Entrar na dungeon'}));if(t.graph)return (d.portals||[]).map(p=>{const visited=t.visited.has(p.target),kind=p.phase?'phase':visited?'back':'next',optional=t.graph.nodes[p.target]?.role==='optional';return {kind,target:p.target,...(p.destinationType||t.graph.nodes[p.target]?.type==='boss'||t.graph.nodes[p.target]?.role==='boss'?{destinationType:p.destinationType||'boss'}:{}),...point(p),label:p.phase?'Próxima fase':`Mapa ${p.target+1}${optional?' (opcional)':''}`};});if(i>0&&phaseOf(s,i-1)===phaseOf(s,i))out.push({kind:'back',target:i-1,x:48,y:48,label:'Mapa anterior'});if(d.exit){const end=phaseOf(s,i+1)!==phaseOf(s,i);out.push({kind:end?'phase':'next',target:i+1,...point(d.exit),label:end?'Próxima fase':'Próximo mapa'});}return out;}
    function mapContracts(s,create=true){return Contracts.mapState(s._bmAdventure,phaseOf(s,index(s)),index(s),create);}
    function safePoint(map,p){return !!p&&(!api.walkable||!!map?.cells&&api.walkable(map,Math.floor(p.x/SIZE),Math.floor(p.y/SIZE)));}
    function arrivalPoint(s,from,to,kind,d){if(isPreparation(s,from)||isPreparation(s,to))return d.start;const t=state(s),phaseChange=phaseOf(s,from)!==phaseOf(s,to);return t.graph?(phaseChange?d.start:point(d.portals?.find(p=>p.target===from&&!p.phase))):kind==='back'?point(d.exit):kind==='next'?{x:48,y:48}:d.start;}
    function portals(s){const i=index(s),t=state(s),hostiles=live(s).length+(globalThis.BMAdventureSkeleton?.pending(s)||0),contract=mapContracts(s,false);return rawPortals(s).map(p=>{const cached=t.maps.get(p.target);const destSafe=!cached||safePoint(cached.stage.mapa,arrivalPoint(s,i,p.target,p.kind,descriptor(s,p.target)));return {...p,...Contracts.evaluate(contract,p.target,{phase:p.kind==='phase',visited:t.visited.has(p.target),hostiles,sourceSafe:safePoint(s.map,p),destinationSafe:destSafe})};});}
    function registerPortalRequirement(s,target,id,satisfied=false){if(!api.active(s)||transitioning(s)||!rawPortals(s).some(p=>p.target===target))return false;return Contracts.gate(mapContracts(s),target,id,satisfied);}
    function setPortalRequirement(s,target,id,satisfied){return !!(api.active(s)&&!transitioning(s)&&Contracts.setGate(mapContracts(s,false),target,id,satisfied));}
    function registerPuzzle(s,id,options){return !!(api.active(s)&&!isPreparation(s)&&!transitioning(s)&&Contracts.registerPuzzle(mapContracts(s),id,options));}
    function completePuzzle(s,id){return !!(api.active(s)&&!transitioning(s)&&s.pc?.vidas>0&&Contracts.completePuzzle(mapContracts(s,false),id));}
    function puzzleStatus(s,id){return api.active(s)?Contracts.puzzle(mapContracts(s,false),id):null;}
    function puzzleRewardId(s,id){return Contracts.rewardId(phaseOf(s,index(s)),index(s),id);}
    function claimPuzzleReward(s,id){if(!api.active(s)||transitioning(s)||!(s.pc?.vidas>0))return false;return Contracts.claimPuzzle(mapContracts(s,false),id,p=>{const key=puzzleRewardId(s,id);if(p.xp>0){if(!api.awardXp)throw Error('Crédito XP indisponível');api.awardXp(s,key,p.xp);}if(p.ultimate){if(!api.awardPuzzle)throw Error('Crédito Ultimate indisponível');api.awardPuzzle(s,key);}});}
    function puzzleSkillOffer(s,id){const p=puzzleStatus(s,id);return p?.complete&&p.skill&&!transitioning(s)&&s.pc?.vidas>0?api.skillOffer?.(s,puzzleRewardId(s,id))??null:null;}
    const transitioning=s=>!!(api.active(s)&&state(s).transition);
    function matrix(d){return G.matrix(d);}
    // Internal model; not part of the public discovery snapshot or the HUD yet.
    function spatialLayout(s){if(!api.active(s)||phaseOf(s,index(s))!==0)return null;return state(s).spatialLayout??null;}
    // Canonical multi-arrival diagnostics; historical quality fields are kept for replay.
    const spatialMetricsCache=new WeakMap();
    function spatialMetrics(s,i=index(s)){
        if(!api.active?.(s)||isPreparation(s,i))return null;
        const d=descriptor(s,i);if(!d.generated||!d.spatial)return null;
        if(!spatialMetricsCache.has(d))spatialMetricsCache.set(d,Metrics.measure(d,G.matrix(d)));
        return spatialMetricsCache.get(d);
    }
    const live=s=>[...new Set([...(s.spritesE||[]),...(s.estagio?.sprites||[])])].filter(e=>Contracts.hostile(e)&&!s.toRemove?.includes(e));
    function status(s){if(!api.active(s))return null;const d=current(s);if(!d)return null;const i=index(s),t=state(s),p=portals(s),next=p.find(v=>v.kind!=='back'),phase=phaseOf(s,i);if(isPreparation(s))return {index:0,total:phase===0?t.graph.count:0,id:d.id,phaseIndex:phase+1,profile:phaseProfile(s,i),mapIndex:0,preparation:true,pendingPhase:phase!==0,columns:d.columns,lines:d.lines,remainingEnemies:0,exit:next?{x:next.x,y:next.y}:null,exitOpen:!!next?.open,portals:p,transition:t.transition?.leg??null,seed:t.seed,generated:false,generation:null,graph:null};return {index:i+1,total:s._bmAdventure.preparationFlow?t.graph.count:(t.graph?.count??3)+1,id:d.id,phaseIndex:phase+1,profile:phaseProfile(s,i),mapIndex:phase?1:i+1,columns:d.columns,lines:d.lines,remainingEnemies:live(s).length+(globalThis.BMAdventureSkeleton?.pending(s)||0),exit:next?{x:next.x,y:next.y}:null,exitOpen:!!next?.open,portals:p,transition:t.transition?.leg??null,seed:t.seed,generated:!!d.generated,generation:d.generation??null,graph:t.graph&&phase===0?{...t.graph,current:i,visited:[...t.visited].sort((a,b)=>a-b)}:null};}
    // Initial planning fields are cached by descriptor; never consult live terrain here.
    const planningInfluenceCache=new WeakMap();
    function influencePlanning(s,i=index(s)){const d=descriptor(s,i);let cache=planningInfluenceCache.get(d);if(!cache){const m=matrix(d),t=state(s),all=t.graph?(d.portals||[]):[...(i>0&&phaseOf(s,i-1)===phaseOf(s,i)?[{x:1,y:1,phase:false}]:[]),...(d.exit?[{...d.exit,phase:phaseOf(s,i+1)!==phaseOf(s,i)}]:[])];const points=ps=>ps.map(({x,y})=>({x,y}));const entries=points(all.filter(p=>!p.phase));if(i===0||phaseOf(s,i)!==phaseOf(s,i-1)||!entries.length)entries.push({x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)});const portals=points(all),exits=points(all.filter(p=>p.phase));const sources=d.spatial?Spatial.sources(d):Object.freeze(Object.fromEntries(Object.entries({entries,portals,exits}).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));const fields=I.structural(m,sources);cache={m,sources,fields,summary:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,I.summary(v)]))};planningInfluenceCache.set(d,cache);}return cache;}
    // Plan once per descriptor, independent of traversal order and combat RNG.
    const placementCache=new WeakMap();
    function placement(s,i=index(s)){if(!api.active(s)||isPreparation(s,i))return null;const d=descriptor(s,i),t=state(s);if(!t.graph||!d.generated||api.placementMode?.()==='fixed')return null;
        if(d.spikeGeometry?.status==='planned')return d.spikeGeometry.placement;if(d.mirrorGeometry?.status==='planned')return d.mirrorGeometry.placement;if(d.puzzleGeometry?.status==='committed')return d.puzzleGeometry.placement;let plan=placementCache.get(d);if(!plan){const c=influencePlanning(s,i);const node=t.graph.nodes[i],encounter=t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:d.id,role:node.role,size:node.size==='entry'&&useProceduralEntry(s)?'compact':node.size,difficulty:t.difficulty,profile:t.budgetMode==='tactical'?'tactical':t.budgetMode==='expanded'?'expanded':'classic'});plan=Placement.plan(c.m,{seed:t.seed,id:d.id,role:node.role,encounter,fields:c.fields,sources:c.sources,retryPlacement:useProceduralPortals(),start:{x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)},...(d.mimicGeometry?.status==='planned'?{excludedCells:d.mimicGeometry.excludedCells}:d.mazeGeometry?.status==='planned'?{excludedCells:d.mazeGeometry.excludedCells}:{})});placementCache.set(d,plan);}return plan;}
    function spawnContent(s){if(isPreparation(s))return false;const plan=placement(s);if(!plan)return api.spawn(s);const deployment=skeletonDeployment(s),necro=necromancerDeployment(s);const enemies=deployment?globalThis.BMAdventureSkeleton.decorate(plan.enemies,deployment):plan.enemies;const shield=shieldDeployment(s),decorated=necro?globalThis.BMAdventureNecromancer.decorate(enemies,necro):enemies;const shielded=shield?globalThis.BMAdventureShieldCounter.decorate(decorated,shield):decorated;const ogre=ogreDeployment(s);const ogred=ogre?globalThis.BMAdventureOgreImpact.decorate(shielded,ogre):shielded;const pursuit=pursuitDeployment(s);const forced=pursuit?globalThis.BMAdventurePursuitVariants.decorate(ogred,pursuit):ogred;const natural=variantDeployment(s);const adjusted=variantBudget(s);const spawned=api.spawn(s,adjusted?adjusted.enemies:natural?EliteDeployment.decorate(forced,natural,index(s)):forced);if(spawned!==false)globalThis.BMAdventureCombatTelemetry?.budget(s,adjusted?.budget??plan.budget);if(spawned!==false)for(const p of plan.rewards)api.reward?.(s,p);return spawned;}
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
    function advance(s,createMap){if(!api.active(s)||!api.combat(s)||api.blocked(s)||!(s.pc?.vidas>0)||api.falling(s.pc))return false;
        const t=state(s);if(t.transition)return false;const near=portals(s).find(p=>Math.hypot(s.pc.x-p.x,s.pc.y-p.y)<=15);
        if(!near){t.latch=false;return false;}if(t.latch||!near.open)return false;
        const from=index(s),to=near.target,d=descriptor(s,to),cached=t.maps.get(to);let stage=cached?.stage;
        if(!stage){const map=createMap({COLUMNS:d.columns,LINES:d.lines,assets:s.assets,m:matrix(d)});if(!map||map.COLUMNS!==d.columns||map.LINES!==d.lines)throw Error('Mapa incompatível');stage={mapa:map,sprites:[],eventos:[]};}
        if(!safePoint(stage.mapa,arrivalPoint(s,from,to,near.kind,d)))return false;
        t.transition={from,to,kind:near.kind,stage,cached,leg:'out',elapsed:0};api.suspendUltimate?.(s);s.pc.vx=s.pc.vy=0;return true;
    }
    function swap(s,t,tr){const run=s._bmAdventure,p=s.pc,old=s.estagio,d=descriptor(s,tr.to),phaseChange=phaseOf(s,tr.from)!==phaseOf(s,tr.to);
        // Only the current phase retains visited maps. Projectiles and transient visual effects never travel.
        globalThis.BMAdventureSokoban?.leave(s);
        globalThis.BMAdventureCombatTelemetry?.leave(s);
        if(phaseChange){t.spatialLayout=null;api.endUltimate(s);api.clearStatus(s,p);Contracts.clearPhase(run);t.maps.clear();t.visited.clear();t.descriptors.clear();t.descriptors.set(tr.to,d);}else{api.cancelCast?.(s);if(!isPreparation(s,tr.from))t.maps.set(tr.from,{stage:old,arrays:Object.fromEntries(lists.map(k=>[k,s[k]||[]])),cursor:s.spriteCounter,boss:s.boss,bruxa:s.bruxa});}
        api.clearDamage(s);s.limparCena();s.toRemove=[];s.spritesT=[];s.spritesTE=[];s.spritesXP=[];s.extras=[];s.paintCorridor=[];s.sceneMessages=[];s.dialogo='';s.caution=false;s.boss=null;s.bruxa=null;
        s.gamer.estagios[s.stageIndex]=tr.stage;s.estagio=tr.stage;s.map=tr.stage.mapa;
        Object.assign(run,{phaseIndex:phaseOf(s,tr.to),mapIndex:tr.to,roomId:d.id,width:d.columns*SIZE,height:d.lines*SIZE,start:{...d.start},combatSpawned:!!tr.cached});globalThis.BMAdventureCombatTelemetry?.enter(s,{theme:d.generation?.theme,identity:d.generation?.identity,difficulty:phaseProfile(s,tr.to)?.difficulty});
        if(isPreparation(s,tr.to)){t.discovery=null;}else if(isPreparation(s,tr.from)||phaseChange){t.discovery=null;discovery(s);}else D.enter(discovery(s),tr.from,tr.to);
        const arrival=arrivalPoint(s,tr.from,tr.to,tr.kind,d);
        if(!arrival)throw Error('Portal recíproco ausente');if(!isPreparation(s,tr.to))t.visited.add(tr.to);
        Object.assign(p,{x:arrival.x,y:arrival.y,vx:0,vy:0,onTP:true,lavaImmunity:false,_bmLavaHit:0,desaceleracao:1});p.mc=Math.floor(p.x/SIZE);p.ml=Math.floor(p.y/SIZE);
        if(tr.cached){for(const k of lists)s[k]=tr.cached.arrays[k];s.spriteCounter=tr.cached.cursor;s.boss=tr.cached.boss;s.bruxa=tr.cached.bruxa;t.maps.delete(tr.to);globalThis.BMAdventureSpikeRuntime?.sync(s);}else{if(globalThis.BMAdventureSokoban?.selected(s)&&d.puzzleGeometry?.status==='committed')globalThis.BMAdventureSokoban.install(s,d,matrix(d));if(d.mirrorGeometry?.status==='planned')globalThis.BMAdventureMirrorRuntime.mount(s,d.mirrorGeometry,CollisionSystem,Sprite,Scene);if(d.mimicGeometry?.status==='planned')globalThis.BMAdventureMimicRuntime.mount(s,d.mimicGeometry);if(!api.empty())spawnContent(s);if(d.mazeGeometry?.status==='planned')globalThis.BMAdventureMazeRuntime.mount(s,d.mazeGeometry);if(d.spikeGeometry?.status==='planned')globalThis.BMAdventureSpikeRuntime.mount(s,d.spikeGeometry);}
        camera(s);t.latch=true;
    }
    function render(s,alpha){const c=s.ctx;if(!c)return; s.limpar();V.world(s,()=>{s.desenharMapa();draw(s);s.desenhar();api.drawUltimate?.(s);});s.desenharHUD();api.cancelDamageDraw?.(s);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=alpha;c.fillStyle='#000';c.fillRect(0,0,s.w,s.h);}finally{c.restore();}}
    function tickTransition(s,dt){if(!transitioning(s))return false;const t=state(s),tr=t.transition;api.suspendUltimate?.(s);if(s.paused)return true;const step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
        if(tr.leg==='black'){swap(s,t,tr);tr.leg='in';tr.elapsed=0;render(s,1);return true;}
        tr.elapsed=Math.min(FADE,tr.elapsed+step);const q=tr.elapsed/FADE,alpha=q*q*(3-2*q);render(s,tr.leg==='out'?alpha:1-alpha);
        if(tr.elapsed>=FADE-1e-9){if(tr.leg==='out')tr.leg='black';else t.transition=null;}return true;
    }
    function draw(s){if(!api.active(s)||!s.ctx)return false;const c=s.ctx,t=state(s),v=V.area(s);drawInfluence(s);for(const p of portals(s)){if(!isPreparation(s)&&(!t.transition||t.transition.leg==='out'||(t.transition.leg==='in'&&t.transition.elapsed>0))&&D.visible(s,p,v))D.observe(discovery(s),index(s),p);const x=p.x-s.cameraX,y=p.y-s.cameraY;c.save();try{c.globalAlpha=1;Stairs.draw(s,p,index(s),x,y,Layout.direction(t.spatialLayout,index(s),p.target));c.fillStyle=p.open?'#ffdf87':'#beb5c8';c.font='bold 12px Arial';c.textAlign='center';c.textBaseline='bottom';c.strokeStyle='#18121d';c.lineWidth=3;const label=p.open?p.label:p.blockingReasons.includes('terrain')||p.blockingReasons.includes('destination')?'Passagem bloqueada':p.blockingReasons.includes('requirement')?'Resolva o desafio':'Derrote os inimigos';c.strokeText(label,x,y-16);c.fillText(label,x,y-16);}finally{c.restore();}}return true;}
    const types=new Set(['morcego','diabinho','caveira','ogro','escudeiro','necromante','ignisFatuus',4,5,8]);
    function spawnEnemy(s,type='ogro',count=1,hp=500,defense=0,damage=10){
        if(api.active(s)&&isPreparation(s))throw Error('Antessala segura: entre na dungeon para testar inimigos.');
        if(!api.active(s)||!api.combat(s)||api.blocked(s)||transitioning(s)||!(s.pc?.vidas>0))throw Error('Entre no Modo Aventura e feche os menus.');
        if(!types.has(type)||!Number.isInteger(count)||count<1||count>40||!Number.isFinite(hp)||hp<=0||!Number.isFinite(defense)||defense<0||!Number.isFinite(damage)||damage<0)throw Error('Parâmetros de inimigo inválidos.');
        const z=s.map.SIZE,px=Math.floor(s.pc.x/z),py=Math.floor(s.pc.y/z),info=status(s),cells=[];
        const occupied=new Set([...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesTP||[]),...(s.spritesPoder||[])].filter(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>`${Math.floor(e.x/z)},${Math.floor(e.y/z)}`));
        for(const p of info.portals)occupied.add(`${Math.floor(p.x/z)},${Math.floor(p.y/z)}`);
        for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=px+dx,y=py+dy;if(Math.hypot(dx,dy)<2||Math.hypot(dx,dy)>4||x<1||y<1||x>=s.map.COLUMNS-1||y>=s.map.LINES-1||occupied.has(`${x},${y}`)||globalThis.BMAdventurePuzzleCombatIsolation?.blockedCell(s,x,y)||api.tile(s.map,x,y)?.tipo!==0)continue;cells.push({x,y,d:Math.hypot(dx,dy)});}
        cells.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);const out=[];
        for(const p of cells.slice(0,count)){const e=s.gamer.criarInimigo(type,p.x,p.y);if(!e)throw Error('Fábrica de inimigo indisponível.');e.vidas=e.maxVidas=hp;e._bmAdventureDefense=defense;e._bmAdventureContactDamage=damage;e._bmDebugSpawn=true;s.estagio.sprites.push(e);out.push(e);}s.incluirInimigos();return out;
    }
    return Object.freeze({catalog,current,matrix,spatialMetrics,spatialLayout,status,puzzlePlan,mirrorPlan,activeMirrorPlan,mimicPlan,activeMimicPlan,mazePlan,activeMazePlan,mazePassagePlan,spikePlan,activeSpikePlan,naturalPuzzleSelection,camera,advance,draw,spawnEnemy,transitioning,tickTransition,graphDiscovery,geometryPlan,elitePlan,skeletonDeployment,necromancerDeployment,shieldDeployment,ogreDeployment,pursuitDeployment,variantDeployment,variantBudget,markBossDefeated,influence,setInfluenceLayer,placement,navigation,planningInfluence,registerPortalRequirement,setPortalRequirement,registerPuzzle,completePuzzle,puzzleStatus,claimPuzzleReward,puzzleSkillOffer});
});
