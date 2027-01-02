/* Pure Adventure phase base planning. The runtime owns live maps and transitions. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./AdventureMapGenerator'),require('./AdventureMapGraph'),require('./AdventureThemeProfiles'),require('./AdventureInfluence'),require('./AdventureContentPlacement'),require('./AdventureEnemyBudget'),require('./AdventureGeometryIdentities'),require('./AdventureSpatialContract'),require('./AdventurePreparation'),require('./AdventureSpawnPoint'),require('./AdventureGraphSpatialLayout'),require('./AdventureMapDimensions'),require('./AdventureArchitecture'),require('./AdventureCampaign'));
    else root.BMAdventurePhasePlanner=factory(root.BMAdventureMapGenerator,root.BMAdventureMapGraph,root.BMAdventureThemeProfiles,root.BMAdventureInfluence,root.BMAdventureContentPlacement,root.BMAdventureEnemyBudget,root.BMAdventureGeometryIdentities,root.BMAdventureSpatialContract,root.BMAdventurePreparation,root.BMAdventureSpawnPoint,root.BMAdventureGraphSpatialLayout,root.BMAdventureMapDimensions,root.BMAdventureArchitecture,root.BMAdventureCampaign);
})(globalThis,function(G,Graph,Themes,I,Placement,Budget,Identities,Spatial,Preparation,SpawnPoint,Layout,Dimensions,Architecture,Campaign){
    'use strict';
    const SIZE=32;
    const catalog=Object.freeze([
        Object.freeze({id:'experimental-room',columns:18,lines:12,start:Object.freeze({x:288,y:192}),exit:Object.freeze({x:15,y:9}),walls:Object.freeze([])}),
        Object.freeze({id:'experimental-crossing',columns:30,lines:22,start:Object.freeze({x:112,y:240}),exit:Object.freeze({x:27,y:18}),walls:Object.freeze([[9,5,9,11],[15,2,15,6],[15,10,15,13]].map(Object.freeze))}),
        Object.freeze({id:'experimental-court',columns:20,lines:14,start:Object.freeze({x:112,y:208}),exit:Object.freeze({x:17,y:11}),walls:Object.freeze([[7,4,9,4],[7,9,9,9],[13,4,15,4],[13,9,15,9]].map(Object.freeze))}),
        Object.freeze({id:'experimental-next-phase',columns:18,lines:12,start:Object.freeze({x:112,y:192}),exit:null,walls:Object.freeze([])})
    ]);

    // Pure phase state: no Scene, live Grid, player or visited-map cache.
    const phaseCaches=new WeakMap();
    function caches(t){let c=phaseCaches.get(t);if(!c){c={influence:new WeakMap(),placement:new WeakMap()};phaseCaches.set(t,c);}return c;}
    function createBase(cfg){
        if(cfg.seed==null)throw Error('Seed explicita obrigatoria');
        const phase=cfg.phase??0,seed=String(cfg.seed),explicit=cfg.explicit||null,graphMode=cfg.graphMode,linear=graphMode==='linear',profile=Themes.get(cfg.requested)||Themes.get(Themes.first);
        const t={phase,descriptors:new Map(),seed,algorithm:explicit||'multiregion-refined',profile,difficulty:Themes.difficulty(cfg.difficulty),themed:!linear&&!explicit,budgetMode:cfg.budgetMode||'tactical',graph:linear?null:Graph.generate(seed,graphMode==='legacy'?'legacy':'diverse',Campaign.rule(phase).maps)};
        if(t.themed&&t.graph&&cfg.identityMode!=='legacy')t.identityPlan=Identities.phase(profile.identities,`${seed}:${profile.id}`,phase,t.graph.nodes.filter(n=>n.id!==0).map(n=>n.id));
        if(t.identityPlan&&useProceduralEntry(cfg))t.identityPlan=Object.freeze({...t.identityPlan,assignment:Object.freeze({...t.identityPlan.assignment,0:t.identityPlan.dominant})});
        if(t.graph&&useProceduralEntry(cfg)&&graphMode!=='legacy')t.spatialLayout=Layout.build(t.graph,{seed:t.seed,phase});
        return t;
    }
    // Another trial over the same phase: the graph and the bare maps are those of `t`, each map is generated once, and nothing a trial adds is seen outside.
    function branch(t){t.natural??=new Map();return {phase:t.phase,descriptors:new Map(),seed:t.seed,algorithm:t.algorithm,profile:t.profile,difficulty:t.difficulty,themed:t.themed,budgetMode:t.budgetMode,graph:t.graph,...(t.identityPlan?{identityPlan:t.identityPlan}:{}),...(t.spatialLayout?{spatialLayout:t.spatialLayout}:{}),natural:t.natural};}
    // 0: a map of the phase being planned; 1: what comes after it. The phase itself is t.phase.
    const phaseOf=(t,i)=>i<(t.graph?.count??3)?0:1;
    function isPreparation(t,i,cfg){return Preparation.isRoom(cfg,i,t.graph?.count??3);}
    function useSpatialContract(cfg){return cfg.placementMode!=='fixed'&&cfg.identityMode!=='legacy'&&cfg.legacySpawnAnchors!==true&&cfg.legacySpatialAnchors!==true;}
    function useProceduralPortals(cfg){return useSpatialContract(cfg)&&cfg.legacyPortals!==true;}
    function useProceduralEntry(cfg){return cfg.preparationFlow===true&&useProceduralPortals(cfg);}
    function naturalDescriptor(t,i,cfg){if(!t.descriptors.has(i)){let d=t.natural?.get(i);if(d){t.descriptors.set(i,d);return d;}
        if(isPreparation(t,i,cfg)){d=Spatial.attach(Preparation.descriptor(i===Preparation.INDEX?t.graph.entry:null),{spawn:true});t.descriptors.set(i,d);return d;}
        if(!t.graph){d=catalog[i];if(i===1||i===2)d=G.generate(d,t.seed,t.algorithm,null,{legacySpawns:true});}
        else if(i===t.graph.count){d=catalog[3];if(useSpatialContract(cfg))d=Spatial.attach(d,{spawn:true});}
        else{const node=t.graph.nodes[i];if(!node)throw Error('Mapa fora do grafo');const proceduralEntry=i===t.graph.entry&&useProceduralEntry(cfg),catalogBase=i===0&&!proceduralEntry?catalog[0]:node.size==='large'?catalog[1]:catalog[2],dimension=t.spatialLayout&&t.algorithm==='multiregion-refined'?Dimensions.choose({seed:t.seed,phase:t.phase,mapId:i,size:node.size}):null,base=dimension?{...catalogBase,columns:dimension.columns,lines:dimension.lines}:catalogBase,origin=proceduralEntry?SpawnPoint.choose({seed:t.seed,phase:t.phase,columns:base.columns,lines:base.lines}):Spatial.tile(base.start);for(let portalAttempt=0;;portalAttempt++){const ps=Graph.portals(t.graph,i,base.columns,base.lines,useProceduralPortals(cfg)?{seed:t.seed,avoid:proceduralEntry?[origin]:i===0?[origin,...G.legacySpawnAnchors.map(([x,y])=>({x,y}))]:[],attempt:portalAttempt%16,preferAway:!!dimension&&proceduralEntry&&portalAttempt<16,requiredSides:t.spatialLayout?Object.fromEntries(t.spatialLayout.edges.filter(e=>e.a===i||e.b===i).map(e=>{const target=e.a===i?e.b:e.a;return [target,Layout.direction(t.spatialLayout,i,target)];})):undefined}:undefined);const forward=ps.find(p=>p.phase)||ps.find(p=>p.target>i)||ps[0];d={...base,id:i===0&&!proceduralEntry?base.id:`phase-${t.phase+1}-map-${i+1}`,...(proceduralEntry?{start:Spatial.pixel(origin)}:{}),portals:ps,exit:forward?{x:forward.x,y:forward.y}:null};if(useSpatialContract(cfg))d=Spatial.attach(d,{spawn:i===0});if(i!==0||proceduralEntry){const identity=t.identityPlan?Identities.select(t.identityPlan,i,d.allowedIdentities):null;if(t.identityPlan&&!identity)throw Error('Modelo sem identidade compatível');d=G.generate(d,t.seed,t.algorithm,t.themed?{...t.profile,identity,...(identity?{geometryStream:`${t.seed}:phase:${t.phase}:${t.profile.id}`,directionalRepair:!!t.spatialLayout&&t.algorithm==='multiregion-refined'}:{})}:null,{legacySpawns:cfg.placementMode==='fixed'||cfg.identityMode==='legacy'||cfg.legacySpawnAnchors===true});
            // BM_ARCHITECTURE_V1: wall depth is reserved here, before any functional content exists.
            if(dimension)d=Architecture.reserve(d,G.matrix(d));}
        // A new anchor arrangement can enlarge a free square. Preserve the existing
        // default refined-geometry bound without changing the sides, identity or seed.
        if(!t.spatialLayout||t.algorithm!=='multiregion-refined'||d.generation?.quality?.largestOpenSquare<=8){if(portalAttempt)d=Object.freeze({...d,portalPlacementAttempt:portalAttempt});break;}
        if(portalAttempt>=(dimension&&proceduralEntry?31:15))throw Error('Limite de geometria apos portais direcionais: seed='+t.seed+' mapa='+i);}}
        t.descriptors.set(i,d);t.natural?.set(i,d);}return t.descriptors.get(i);}
    function influencePlanning(t,d,i){const planningInfluenceCache=caches(t).influence;let cache=planningInfluenceCache.get(d);if(!cache){const m=G.matrix(d),all=t.graph?(d.portals||[]):[...(i>0&&phaseOf(t,i-1)===phaseOf(t,i)?[{x:1,y:1,phase:false}]:[]),...(d.exit?[{...d.exit,phase:phaseOf(t,i+1)!==phaseOf(t,i)}]:[])];const points=ps=>ps.map(({x,y})=>({x,y}));const entries=points(all.filter(p=>!p.phase));if(i===0||phaseOf(t,i)!==phaseOf(t,i-1)||!entries.length)entries.push({x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)});const portals=points(all),exits=points(all.filter(p=>p.phase));const sources=d.spatial?Spatial.sources(d):Object.freeze(Object.fromEntries(Object.entries({entries,portals,exits}).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));const fields=I.structural(m,sources);cache={m,sources,fields,summary:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,I.summary(v)]))};planningInfluenceCache.set(d,cache);}return cache;}
    function placement(t,d,i,cfg){const placementCache=caches(t).placement;if(!t.graph||!d.generated||cfg.placementMode==='fixed')return null;
        if(d.spikeGeometry?.status==='planned')return d.spikeGeometry.placement;if(d.barrierGeometry?.placement)return d.barrierGeometry.placement;if(d.projectileGeometry?.placement)return d.projectileGeometry.placement;if(d.mirrorGeometry?.status==='planned')return d.mirrorGeometry.placement;if(d.puzzleGeometry?.status==='committed')return d.puzzleGeometry.placement;let plan=placementCache.get(d);if(!plan){const c=influencePlanning(t,d,i);const node=t.graph.nodes[i],encounter=Budget.encounter({seed:t.seed,id:d.id,role:node.role,size:node.size==='entry'&&useProceduralEntry(cfg)?'compact':node.size,difficulty:t.difficulty,phase:t.phase,mode:t.budgetMode});const safe=cfg.preparationFlow===true&&i===t.graph.entry;plan=(safe?Placement.planSafeArrival:Placement.plan)(c.m,{...(safe?{startPoint:d.start}:{}),seed:t.seed,id:d.id,role:node.role,encounter,fields:c.fields,sources:c.sources,retryPlacement:useProceduralPortals(cfg),start:{x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)},...(d.mimicGeometry?.status==='planned'?{excludedCells:d.mimicGeometry.excludedCells}:d.mazeGeometry?.status==='planned'?{excludedCells:d.mazeGeometry.excludedCells}:d.barrierGeometry?.status==='planned'?{excludedCells:d.barrierGeometry.excludedCells}:d.projectileGeometry?.status==='planned'?{excludedCells:d.projectileGeometry.excludedCells}:d.abyssGeometry?.status==='planned'?{excludedCells:d.abyssGeometry.excludedCells}:{})});placementCache.set(d,plan);}return plan;}

    function planBase(cfg){
        if(cfg.seed==null)throw Error('Seed explicita obrigatoria');
        const t=createBase(cfg);if(!t.graph)throw Error('Pacote de base exige grafo procedural');
        const maps=t.graph.nodes.map(n=>{const descriptor=naturalDescriptor(t,n.id,cfg);return Object.freeze({mapId:n.id,descriptor,matrix:G.matrix(descriptor),placement:placement(t,descriptor,n.id,cfg)});});
        return Object.freeze({phaseId:t.phase,seed:t.seed,graph:t.graph,identityPlan:t.identityPlan??null,spatialLayout:t.spatialLayout??null,maps:Object.freeze(maps)});
    }
    return Object.freeze({catalog,createBase,branch,naturalDescriptor,influencePlanning,placement,planBase,useSpatialContract,useProceduralPortals,useProceduralEntry});
});
