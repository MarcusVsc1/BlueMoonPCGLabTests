/* Scene-independent Adventure puzzle orchestration and phase package. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./AdventurePhasePlanner'),require('./AdventurePhaseInputs'),require('./AdventureMapGenerator'),require('./AdventureSpatialContract'),require('./AdventureElitePlan'),require('./AdventureEliteDeployment'),require('./AdventurePhaseTopology'),()=>require('./AdventureLavaPhasePlan'));
 else root.BMAdventurePhasePuzzles=factory(root.BMAdventurePhasePlanner,root.BMAdventurePhaseInputs,root.BMAdventureMapGenerator,root.BMAdventureSpatialContract,root.BMAdventureElitePlan,root.BMAdventureEliteDeployment,root.BMAdventurePhaseTopology,()=>root.BMAdventureLavaPhasePlan);
})(globalThis,function(Planner,Inputs,G,Spatial,ElitePlan,EliteDeployment,Topology,getLava){'use strict';
    const phaseOf=(t,i)=>i<(t.graph?.count??3)?0:1;
    // What every family asks to put the enemies of a map around its puzzle.
    const encounters=(t,cfg)=>Inputs.optionsFor(Inputs.placementConfig({seed:t.seed,phase:t.phase,budgetMode:t.budgetMode,difficulty:t.difficulty,retryPlacement:Planner.useProceduralPortals(cfg)}));
    function assertPuzzleClearance(t,d,p){
        if(!t.spatialLayout||!d.spatial)return;
        const m=p.boardPlan?p.matrix.map(row=>row.slice()):p.matrix;
        if(p.boardPlan)for(const q of p.boardPlan.walls)m[q.y][q.x]=6;
        const blocked=Spatial.clearanceViolations(m,d.spatial.anchors);
        if(blocked.length)throw Error('Certificado de reserva espacial divergente: '+d.id+' '+JSON.stringify(blocked));
    }
    // Directed runs ask through bmAdventurePuzzleLevel; a family draw hands its own level in puzzleLevel.
    const levelOf=cfg=>cfg.puzzleLevel??(cfg.naturalLevel||1); // naturalLevel 0: drawn per slot
    function ensureSokobanPlan(t,i,cfg,deps){
        if(cfg.naturalFamilies){naturalPuzzleSelection(t,i,cfg,deps);return;}
        if(!cfg.sokoban||!t.graph||t.sokobanPlan||phaseOf(t,i)!==0)return;
        if(cfg.placementMode==='fixed'){t.sokobanPlan=Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});return;}
        const SokobanPlanner=deps.BMAdventureSokobanPhasePlan,Policy=deps.BMAdventurePuzzleSpatialPolicy.sokoban;
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>Policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg)});
        const selected=SokobanPlanner.create({maps,seed:t.seed,level:levelOf(cfg),generateBoard:deps.generateBoard,optionsFor:encounters(t,cfg)});
        if(selected.status==='committed'){const d=t.descriptors.get(selected.mapId);assertPuzzleClearance(t,d,selected);const walls=deps.BMAdventureGeometry.rectangles(selected.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(selected.mapId,Object.freeze({...d,walls,puzzleGeometry:selected,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(selected.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),puzzleGeometry:Object.freeze({id:'sokoban',rect:selected.rect,margin:selected.margin,tier:selected.tier,edits:selected.edits.length})})}));}
        t.sokobanPlan=selected;
    }
    // Read-only optical planning. Never commit a descriptor or create a sprite here.
    function mirrorPlan(t,i,cfg,deps,level=1,withInterest=false){
        
        const A=deps.BMAdventureMirrorPhasePlan;
        if(!Number.isInteger(level)||level<1||level>4)throw Error('Nivel de Espelhos invalido');
        if(!t.graph||phaseOf(t,i)!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase',level});
        if(cfg.sokoban)return Object.freeze({status:'refused',reason:'sokoban-diagnostic-active',level});
        if(cfg.placementMode==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible',level});
        if(!A)throw Error('Planejador de Espelhos ausente');
        const cacheKey=level+":"+Number(withInterest);t.mirrorPlans??=new Map();if(t.mirrorPlans.has(cacheKey))return t.mirrorPlans.get(cacheKey);
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>A.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg)});
        const result=A.create({maps,seed:t.seed,level,withInterest,optionsFor:encounters(t,cfg)});
        t.mirrorPlans.set(cacheKey,result);return result;
    }
    // Read-only diagnostic; no descriptor commits, no new enemies or sprites.
    function mimicPlan(t,i,cfg,deps,level=1){
        
        const A=cfg.mimicPassage?deps.BMAdventureMimicPassagePlan:deps.BMAdventureMimicPhasePlan;
        if(!Number.isInteger(level)||level<1||level>4)throw Error('Nivel de Mimico invalido');
        if(!t.graph||phaseOf(t,i)!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase',level});
        if(cfg.sokoban||cfg.mirrorLevel!=null)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active',level});
        if(cfg.placementMode==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible',level});
        if(!A)throw Error('Planejador de Mimico ausente');
        const body=cfg.body,cacheKey=level+':'+!!cfg.mimicPassage+':'+JSON.stringify(body);
        t.mimicPlans??=new Map();if(t.mimicPlans.has(cacheKey))return t.mimicPlans.get(cacheKey);
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>cfg.mimicPassage?n.role==='main':A.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg),projection:cfg.mimicPassage?'passage':'corner'});
        const result=A.create({graph:t.graph,maps,seed:t.seed,level,body,collision:deps.collision,optionsFor:encounters(t,cfg)});
        t.mimicPlans.set(cacheKey,result);return result;
    }
    // Corner maze plan; diagnostic calls remain pure when not enabled.
    function mazePlan(t,i,cfg,deps){
        
        const A=deps.BMAdventureMazePhasePlan;
        if(!t.graph||phaseOf(t,i)!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(cfg.sokoban||cfg.mirrorLevel!=null||cfg.mimicLevel!=null)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(cfg.placementMode==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(t.mazeCornerPlan)return t.mazeCornerPlan;
        if(!A||!deps.mazeAvailable())throw Error('Planejador de labirinto ausente');
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>A.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg)});
        const agent=deps.makeMazeAgent();t.mazeCornerPlan=A.create({maps,seed:t.seed,level:levelOf(cfg),generateMaze:(h,w,entry,rng)=>agent.generateMaze(h,w,entry,rng),optionsFor:encounters(t,cfg)});
        return t.mazeCornerPlan;
    }
    // Passage maze diagnostic only: no descriptor or runtime mutation.
    function mazePassagePlan(t,i,cfg,deps){
        
        const A=deps.BMAdventureMazePassagePlan;
        if(!t.graph||phaseOf(t,i)!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(cfg.sokoban||cfg.mirrorLevel!=null||cfg.mimicLevel!=null||cfg.maze)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(cfg.placementMode==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(t.mazePassagePlan)return t.mazePassagePlan;
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>n.role==='main',descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg),projection:'passage'});
        const agent=deps.makeMazeAgent();t.mazePassagePlan=A.create({graph:t.graph,maps,seed:t.seed,level:levelOf(cfg),generatePassage:(h,w,terminals,rng)=>A.generateNative(agent,h,w,terminals,rng),optionsFor:encounters(t,cfg)});return t.mazePassagePlan;
    }
    // Spikes: diagnostic planning only, no descriptor or runtime mutation.
    function spikePlan(t,i,cfg,deps,level=1,speed=99,model=level<3?'cross':'full'){
        
        const A=deps.BMAdventureSpikePhasePlan;
        if(!t.graph||phaseOf(t,i)!==0)return Object.freeze({status:'refused',reason:'no-procedural-phase'});
        if(cfg.sokoban||cfg.mirrorLevel!=null||cfg.mimicLevel!=null||cfg.maze||cfg.passage)return Object.freeze({status:'refused',reason:'other-puzzle-diagnostic-active'});
        if(cfg.placementMode==='fixed')return Object.freeze({status:'refused',reason:'fixed-placement-incompatible'});
        if(!Number.isInteger(level)||level<1||level>4||!Number.isFinite(speed)||speed<=0)throw Error('Parametros de espinhos invalidos');
        const k=level+':'+speed+':'+model; t.spikePlans??=new Map();if(t.spikePlans.has(k))return t.spikePlans.get(k);
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>['main','optional'].includes(n.role),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg)});
        const plan=A.create({maps,seed:t.seed,level,speed,model,difficulty:t.difficulty,nativeCross:deps.nativeCross,optionsFor:encounters(t,cfg)});t.spikePlans.set(k,plan);return plan;
    }
    // Multi-family opt-in. Each candidate uses the same directed native path,
    // with its own descriptor map. Only the winning trial is committed.
    const familyPlans=Object.freeze({sokoban:['sokobanPlan',ensureSokobanPlan],mirrors:['activeMirrorPlan',ensureMirrorPlan],mimic:['activeMimicPlan',ensureMimicPlan],maze:['activeMazePlan',ensureMazePlan],'maze-passage':['activeMazePlan',ensureMazePlan],spikes:['activeSpikePlan',ensureSpikePlan],barriers:['activeBarrierPlan',ensureBarrierPlan],projectiles:['activeProjectilePlan',ensureProjectilePlan],abyss:['activeAbyssPlan',ensureAbyssPlan]});
    function multifamilySelection(t,i,cfg,deps){
        const level=cfg.naturalLevel||1, P=deps.BMAdventureSpikePatterns, S=deps.BMAdventurePuzzleFamilySelector;
        let winner=null;
        const families=Object.keys(familyPlans).filter(id=>id!=='barriers'&&id!=='projectiles'&&id!=='abyss').map(id=>({id,weight:1,
            variants:l=>id==='spikes'?P.natural(l):['native'],
            plan:(l,model)=>{
                // Discard diagnostic caches too: a failed candidate cannot leave an
                // active plan, geometry mutation or cached refusal in the live phase.
                const trial={...t,descriptors:new Map(t.descriptors)};
                for(const [key] of Object.values(familyPlans))delete trial[key];
                for(const key of ['mirrorPlans','mimicPlans','mazeCornerPlan','mazePassagePlan','spikePlans','naturalPuzzleSelection','variantDeployment'])delete trial[key];
                const directed={...cfg,natural:false,naturalFamilies:false,puzzleLevel:l,sokoban:id==='sokoban',mirrorLevel:id==='mirrors'?l:null,mimicLevel:id==='mimic'?l:null,maze:id==='maze',passage:id==='maze-passage',spike:id==='spikes'?{level:l,model}:null};
                const [key,ensure]=familyPlans[id];ensure(trial,i,directed,deps);
                const native=trial[key];if(!native||!['planned','committed','refused'].includes(native.status))throw Error('Resultado nativo ausente: '+id);
                if(native.status==='refused')return native;
                if((native.status==='committed')!==(id==='sokoban'))throw Error('Estado nativo incompatível: '+id);
                winner={trial,key,native};
                // The selector's public contract is planned/refused. The Sokoban
                // certificate retains its original committed status in the package.
                return native.status==='committed'?{status:'planned',native}:native;
            }}));
        const result=S.select({seed:t.seed+':phase:'+t.phase,level,families});
        if(result.status==='planned'){
            if(!winner)throw Error('Seleção sem candidato');
            for(const [id,d] of winner.trial.descriptors)t.descriptors.set(id,d);
            t[winner.key]=winner.native;result.plan=winner.native;
        }
        for(const a of result.attempts){a.variants.forEach(Object.freeze);Object.freeze(a.variants);Object.freeze(a);}Object.freeze(result.attempts);
        t.naturalPuzzleSelection=Object.freeze(result);return t.naturalPuzzleSelection;
    }
    // Opt-in phase lottery pilot; diagnostics and the ordinary baseline remain untouched.
    function naturalPuzzleSelection(t,i,cfg,deps){
        
        if(!cfg.natural)return null;
        if(!t.graph||phaseOf(t,i)!==0||cfg.placementMode==='fixed'||cfg.empty)return null;
        if(t.naturalPuzzleSelection)return t.naturalPuzzleSelection;
        if(cfg.naturalFamilies)return multifamilySelection(t,i,cfg,deps);
        const level=cfg.naturalLevel||1,P=deps.BMAdventureSpikePatterns,S=deps.BMAdventurePuzzleFamilySelector;
        const r=S.select({seed:t.seed+':phase:'+t.phase,level,families:[{id:'spikes',weight:1,variants:l=>P.natural(l),plan:(l,m)=>spikePlan(t,i,cfg,deps,l,99,m)}]});
        for(const a of r.attempts){a.variants.forEach(Object.freeze);Object.freeze(a.variants);Object.freeze(a);}Object.freeze(r.attempts);t.naturalPuzzleSelection=Object.freeze(r);return t.naturalPuzzleSelection;
    }
    function ensureSpikePlan(t,i,cfg,deps){
        if(cfg.naturalFamilies){naturalPuzzleSelection(t,i,cfg,deps);return;}
        const spike=cfg.spike;if(t.activeSpikePlan||!t.graph||phaseOf(t,i)!==0)return;
        if(!spike){const selected=naturalPuzzleSelection(t,i,cfg,deps);if(selected?.status!=='planned')return;const p=selected.plan,d=t.descriptors.get(p.mapId);t.descriptors.set(p.mapId,Object.freeze({...d,spikeGeometry:p}));t.activeSpikePlan=p;return;}
        const p=spikePlan(t,i,cfg,deps,spike.level,99,spike.model);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);t.descriptors.set(p.mapId,Object.freeze({...d,spikeGeometry:p}));}t.activeSpikePlan=p;
    }
    function activeSpikePlan(t,i,cfg,deps){if(phaseOf(t,i)!==0)return null;ensureSpikePlan(t,i,cfg,deps);return t.activeSpikePlan??null;}
    function ensureMazePlan(t,i,cfg,deps){
        if(cfg.naturalFamilies){naturalPuzzleSelection(t,i,cfg,deps);return;}
        if(!(cfg.maze||cfg.passage)||t.activeMazePlan||!t.graph||phaseOf(t,i)!==0)return;
        const p=cfg.passage?mazePassagePlan(t,i,cfg,deps):mazePlan(t,i,cfg,deps);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mazeGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mazeGeometry:Object.freeze({rect:p.rect,edits:p.edits.length,internalEdits:p.internalEdits.length})})}));}t.activeMazePlan=p;
    }
    function activeMazePlan(t,i,cfg,deps){if(phaseOf(t,i)!==0)return null;ensureMazePlan(t,i,cfg,deps);return t.activeMazePlan??null;}
    function ensureMimicPlan(t,i,cfg,deps){
        if(cfg.naturalFamilies){naturalPuzzleSelection(t,i,cfg,deps);return;}
        const level=cfg.mimicLevel;if(level==null||t.activeMimicPlan||!t.graph||phaseOf(t,i)!==0)return;
        const p=mimicPlan(t,i,cfg,deps,level);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mimicGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mimicGeometry:Object.freeze({level,rect:p.rect,edits:p.edits.length,internalEdits:p.internalEdits.length})})}));}t.activeMimicPlan=p;
    }
    function activeMimicPlan(t,i,cfg,deps){if(phaseOf(t,i)!==0)return null;ensureMimicPlan(t,i,cfg,deps);return t.activeMimicPlan??null;}
    // Alternating barriers exist only in the published registry (no directed diagnostic mode).
    function ensureBarrierPlan(t,i,cfg,deps){
        const level=cfg.barrierLevel,passage=!!cfg.barrierPassage;if(level==null||t.activeBarrierPlan||!t.graph||phaseOf(t,i)!==0)return;
        const A=deps.BMAdventureBarrierPlan;if(!A)throw Error('Planejador de barreiras ausente');
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>passage?n.role==='main':deps.BMAdventureMazePhasePlan.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg),projection:passage?'passage':'corner'});
        const p=A.create({graph:t.graph,maps,seed:t.seed,level,passage,optionsFor:encounters(t,cfg)});
        if(p.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,barrierGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),barrierGeometry:Object.freeze({level,rect:p.rect,edits:p.edits.length,internalEdits:p.internalEdits.length})})}));}t.activeBarrierPlan=p;
    }
    // Hostile shooters exist only in the published registry (no directed diagnostic mode).
    function ensureProjectilePlan(t,i,cfg,deps){
        const level=cfg.projectileLevel,passage=!!cfg.projectilePassage;if(level==null||t.activeProjectilePlan||!t.graph||phaseOf(t,i)!==0)return;
        const A=deps.BMAdventureProjectilePlan;if(!A)throw Error('Planejador de disparadores ausente');
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>passage?n.role==='main':deps.BMAdventureMazePhasePlan.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg),projection:passage?'passage':'corner'});
        const p=A.create({graph:t.graph,maps,seed:t.seed,level,passage,optionsFor:encounters(t,cfg)});
        if(p.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,projectileGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null)})}));}
        t.activeProjectilePlan=p;
    }
    // 15F.2/15F.3: abyss, directed only (bmAdventureAbyss=1 corner, =passage).
    function ensureAbyssPlan(t,i,cfg,deps){
        const passage=!!cfg.abyssPassage;if(cfg.abyssLevel==null||t.activeAbyssPlan||!t.graph||phaseOf(t,i)!==0)return;
        const A=deps.BMAdventureAbyssPlan;if(!A)throw Error('Planejador de abismo ausente');
        const maps=Inputs.maps({nodes:t.graph.nodes,entryId:t.graph.entry,seed:t.seed,spatialLayout:t.spatialLayout,eligible:n=>passage?n.role==='main':deps.BMAdventureMazePhasePlan.policy.eligible(n),descriptorFor:id=>Planner.naturalDescriptor(t,id,cfg),projection:passage?'passage':'corner'});
        const p=A.create({graph:t.graph,maps,seed:t.seed,level:cfg.abyssLevel,passage,band:cfg.abyssBand??null,width:cfg.abyssWidth??null,optionsFor:encounters(t,cfg)});
        if(p.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,abyssGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null)})}));}
        t.activeAbyssPlan=p;
    }
    function ensureMirrorPlan(t,i,cfg,deps){
        if(cfg.naturalFamilies){naturalPuzzleSelection(t,i,cfg,deps);return;}
        const level=cfg.mirrorLevel;if(level==null||t.activeMirrorPlan||!t.graph||phaseOf(t,i)!==0)return;
        const p=mirrorPlan(t,i,cfg,deps,level,true);if(p?.status==='planned'){const d=t.descriptors.get(p.mapId);assertPuzzleClearance(t,d,p);const walls=deps.BMAdventureGeometry.rectangles(p.matrix),wallTiles=walls.reduce((n,[x,y,a,b])=>n+(a-x+1)*(b-y+1),0);t.descriptors.set(p.mapId,Object.freeze({...d,walls,mirrorGeometry:p,generation:Object.freeze({...d.generation,wallTiles,floorRatio:1-wallTiles/((d.columns-2)*(d.lines-2)),quality:deps.BMAdventureGeometryQuality.analyze(p.matrix,d.spatial?[d.spatial.reference.x,d.spatial.reference.y]:[1,1],d.exit?[d.exit.x,d.exit.y]:null),mirrorGeometry:Object.freeze({level,rect:p.rect,edits:p.edits.length})})}));}t.activeMirrorPlan=p;
    }
    function activeMirrorPlan(t,i,cfg,deps){if(phaseOf(t,i)!==0)return null;ensureMirrorPlan(t,i,cfg,deps);return t.activeMirrorPlan??null;}
    function puzzlePlan(t,i,cfg,deps){if(phaseOf(t,i)!==0)return null;ensureSokobanPlan(t,i,cfg,deps);return t.sokobanPlan??null;}

    function ensureAll(t,i,cfg,deps){ensureSokobanPlan(t,i,cfg,deps);ensureMirrorPlan(t,i,cfg,deps);ensureMimicPlan(t,i,cfg,deps);ensureMazePlan(t,i,cfg,deps);ensureSpikePlan(t,i,cfg,deps);}
    function elitePlan(t,i){if(!t.graph||phaseOf(t,i)!==0)return null;if(!t.elitePlan)t.elitePlan=ElitePlan.plan(t.graph,{seed:t.seed,phase:t.phase+1});return t.elitePlan;}
    function variantDeployment(t,i,cfg,deps,placementFor){const mode=cfg.skeletonMode;if(t.budgetMode==='fixed'||(mode!=null&&mode!=='natural')||!t.graph||phaseOf(t,i)!==0||cfg.placementMode==='fixed')return null;
        if(!t.variantDeployment)t.variantDeployment=EliteDeployment.plan(t.graph,{seed:t.seed,phase:t.phase+1,roster:id=>placementFor(id)?.enemies||[],canDeploy:(id,v)=>cfg.variantBudgetMode!=='balanced'||deps.BMAdventureVariantBudget.eligible(placementFor(id),v)});return t.variantDeployment;}
    const variantBudgetCache=new WeakMap();
    function variantBudget(t,i,cfg,deps,deployment,placementFor){if(cfg.variantBudgetMode!=='balanced')return null;const d=deployment?.deployments.find(v=>v.mapId===i);if(!d)return null;const base=placementFor(i);if(!base)return null;let cache=variantBudgetCache.get(t);if(!cache){cache=new WeakMap();variantBudgetCache.set(t,cache);}if(!cache.has(base))cache.set(base,deps.BMAdventureVariantBudget.reconcile(base,EliteDeployment.decorate(base.enemies,deployment,i),d));return cache.get(base);}
    const forcedModules=Object.freeze(['BMAdventureSkeleton','BMAdventureNecromancer','BMAdventureShieldCounter','BMAdventureOgreImpact','BMAdventurePursuitVariants','BMAdventureSlime']);
    function forcedDeployment(t,i,cfg,deps,kind,placementFor){if(t.budgetMode!=='tactical')return null;const mode=cfg.skeletonMode;if(kind===0&&!['on','caveira'].includes(mode))return null;return deps[forcedModules[kind]]?.deployment(placementFor(i),elitePlan(t,i),i,mode)??null;}
    function encounterRecipe(plan,i,deps,forced,natural,adjusted){if(!plan)return null;let enemies=plan.enemies;for(let k=0;k<forcedModules.length;k++)if(forced[k])enemies=deps[forcedModules[k]].decorate(enemies,forced[k]);return Object.freeze({enemies:adjusted?adjusted.enemies:natural?EliteDeployment.decorate(enemies,natural,i):enemies,rewards:plan.rewards,budget:adjusted?.budget??plan.budget});}
    // This is a data-only phase package. The live runtime still decides when
    // to install sprites, award rewards, open portals and retain visited maps.
    // Distributed planning is a data-only diagnostic until scene publication supports
    // the registry. Candidate planners see the original topology and only free maps.
    const plannerModules=Object.freeze({sokoban:'BMAdventureSokobanPhasePlan',mirrors:'BMAdventureMirrorPhasePlan',mimic:'BMAdventureMimicPhasePlan',maze:'BMAdventureMazePhasePlan','maze-passage':'BMAdventureMazePassagePlan',spikes:'BMAdventureSpikePhasePlan',barriers:'BMAdventureBarrierPlan',projectiles:'BMAdventureProjectilePlan',abyss:'BMAdventureAbyssPlan'});
    const campaign=()=>typeof module==='object'&&module.exports?require('./AdventureCampaign'):globalThis.BMAdventureCampaign;
    const sharing=()=>typeof module==='object'&&module.exports?require('./AdventurePuzzleSharing'):globalThis.BMAdventurePuzzleSharing;
    const functional=()=>typeof module==='object'&&module.exports?require('./AdventureFunctionalSelection'):globalThis.BMAdventureFunctionalSelection;
    const skillOffers=()=>typeof module==='object'&&module.exports?require('./AdventureSkillOfferPolicy'):globalThis.BMAdventureSkillOfferPolicy;
    /* What one attempt shares between its many trials: the bare phase, and each answer of a family planner. The same question comes back at every vacancy,
     * budget and step; with one seed it has one answer, told by the maps and by the parameters. A map that already holds something is not the bare one. */
    const fresh=(cfg,deps)=>deps.phase?Planner.branch(deps.phase):Planner.createBase(cfg);
    const asked=['seed','level','model','passage','band','width','speed','difficulty','withInterest','body'];
    function attemptDeps(cfg,deps){
        const phase=Planner.createBase(cfg),answers=new Map(),own={};
        for(const name of new Set([...Object.values(plannerModules),'BMAdventureMimicPassagePlan'])){const native=deps[name];if(!native)continue;own[name]={...native,create(args){
            if(args.maps.some(m=>m.shared))return native.create(args);
            const key=JSON.stringify([name,asked.map(k=>args[k]??null),args.maps.map(m=>m.id)]);
            if(!answers.has(key))answers.set(key,native.create(args));return answers.get(key);
        }};}
        return {...deps,...own,phase};
    }
    // extra: one more corner slot after the obstacles, outside the budget (see appendCorner).
    function distributePhase(t,i,cfg,deps,reserveSkillSources=0,extra=null){
        const budget=cfg.puzzleBudget,entries=[],slots=[],used=new Set(extra?.maps),familiesUsed=new Set(extra?.families),P=deps.BMAdventureSpikePatterns,S=deps.BMAdventurePuzzleFamilySelector;
        const offers=skillOffers();
        for(let slot=extra?.slot??1;slot<=(extra?.slot??budget);slot++){
            const families=Object.keys(familyPlans).filter(id=>!familiesUsed.has(id));
            if(!families.length||used.size>=t.graph.count){slots.push({slot,status:'refused',reason:'capacity-exhausted',attempts:[]});break;}
            let winner=null;
            // 15H.5: naturalLevel 0 draws this vacancy's own level before its family.
            const drawn=cfg.naturalLevel||S.level(t.seed,t.phase,extra?extra.key:slot);
            const draw=(pool,level)=>S.select({seed:t.seed+':phase:'+t.phase+(extra?':'+extra.key:slot===1?'':':slot:'+slot),level,families:pool.map(id=>({id,weight:1,variants:l=>id==='spikes'?P.natural(l):id==='mimic'||id==='barriers'||id==='projectiles'?['native','passage']:id==='abyss'?(cfg.abyss==='passage'?['passage']:cfg.abyss?['native']:['native','passage']):['native'],plan:(l,model)=>{
                const mimicPassage=id==='mimic'&&model==='passage',barrierPassage=id==='barriers'&&model==='passage',projectilePassage=id==='projectiles'&&model==='passage',abyssPassage=id==='abyss'&&model==='passage';
                // The directed passage keeps the first slot when a later one can still meet the skill minimum.
                const directedPassage=cfg.abyss==='passage'&&abyssPassage&&budget-slot>=reserveSkillSources;
                if(!directedPassage&&(extra||reserveSkillSources>entries.filter(e=>offers.supports(e.family)).length)&&(!offers.supports(id)||mimicPassage||barrierPassage||projectilePassage||abyssPassage))
                    return {status:'refused',reason:extra?'corner-only':'skill-offer-minimum'};
                if(extra?.hosts&&!extra.hosts.some(m=>sharing().fits(m,id,l)))return {status:'refused',reason:'no-compatible-host'};
                const directed={...cfg,natural:false,naturalFamilies:false,naturalLevel:1,puzzleLevel:l,sokoban:id==='sokoban',mirrorLevel:id==='mirrors'?l:null,mimicLevel:id==='mimic'?l:null,mimicPassage,barrierLevel:id==='barriers'?l:null,barrierPassage,projectileLevel:id==='projectiles'?l:null,projectilePassage,abyssLevel:id==='abyss'?l:null,abyssPassage,maze:id==='maze',passage:id==='maze-passage',spike:id==='spikes'?{level:l,model}:null};delete directed.puzzleBudget;
                // Natural abyss: the level is its geometric band and surface width. A directed one keeps its own parameters.
                if(!cfg.abyss)Object.assign(directed,{abyssBand:l,abyssWidth:{1:32,2:24}[l]??null});
                const trial=Planner.branch(t);for(const m of extra?.hosts??[])trial.descriptors.set(m.mapId,m.descriptor);
                const name=mimicPassage?'BMAdventureMimicPassagePlan':plannerModules[id],nativePlanner=deps[name];
                const restricted=slot===1&&!extra?deps:{...deps,[name]:{...nativePlanner,create(args){const maps=args.maps.filter(m=>!used.has(m.id)).flatMap(m=>extra?.host?extra.host(m,id,l):[m]);return maps.length?nativePlanner.create({...args,maps}):Object.freeze({status:'refused',reason:'no-unreserved-candidate-map'});}}};
                const [key,ensure]=familyPlans[id];ensure(trial,i,directed,restricted);const native=trial[key];
                if(!native||!['planned','committed','refused'].includes(native.status))throw Error('Invalid native candidate '+id);
                if(native.status==='refused')return native;
                if((native.status==='committed')!==(id==='sokoban')||used.has(native.mapId)||native.mapId===i||!trial.descriptors.has(native.mapId))throw Error('Invalid native reservation '+id);
                const rejected=extra?.accept(trial,native,id);if(rejected)return {status:'refused',reason:rejected};
                winner={native,descriptor:trial.descriptors.get(native.mapId)};return native.status==='committed'?{status:'planned',native}:native;
            }}))});
            const attempt=level=>{
                // Directed abyss takes the first slot; if no map certifies, that slot is drawn as usual.
                const first=cfg.abyss&&slot===1&&!extra?draw(['abyss'],cfg.abyssBand??(cfg.naturalLevel||1)):null;
                // Natural abyss: one ticket, N1 and N2 only. A directed run keeps it out of the other draws.
                return first?.status==='planned'?first:draw(cfg.abyss||level>2?families.filter(id=>id!=='abyss'):families,level);
            };
            let result=attempt(drawn),retry={};
            // A drawn N2 that no eligible family certifies is drawn once more as N1. A forced level never is.
            if(result.status==='refused'&&!cfg.naturalLevel&&drawn===2){retry={fallback:{from:drawn,attempts:result.attempts}};result=attempt(1);}
            if(result.status==='refused'){slots.push({slot,status:'refused',reason:result.reason,attempts:result.attempts,...retry});break;}
            if(!winner)throw Error('Missing distributed winner');
            const {family:ticket,model,level,attempts}=result,{native,descriptor}=winner,mapId=native.mapId;
            const family=['mimic-passage','barriers-passage','projectiles-passage','abyss-passage'].includes(native.kind)?native.kind:ticket;
            t.descriptors.set(mapId,descriptor);used.add(mapId);familiesUsed.add(ticket);
            entries.push({id:'phase:'+t.phase+':map:'+mapId+':'+family,slot,family,model,level,mapId,plan:native});slots.push({slot,status:'planned',id:entries.at(-1).id,attempts,...retry});
        }
        for(const s of slots){for(const list of [s.attempts,...(s.fallback?[s.fallback.attempts]:[])]){for(const a of list){a.variants.forEach(Object.freeze);Object.freeze(a.variants);Object.freeze(a);}Object.freeze(list);}if(s.fallback)Object.freeze(s.fallback);Object.freeze(s);}return Object.freeze({budget,entries:Object.freeze(entries.map(Object.freeze)),slots:Object.freeze(slots)});
    }
    function terrainOf(descriptor){const matrix=G.matrix(descriptor),board=descriptor.puzzleGeometry?.boardPlan;const permanentMatrix=board?matrix.map(row=>row.slice()):matrix;if(board)for(const q of board.walls)permanentMatrix[q.y][q.x]=6;return {matrix,permanentMatrix};}
    const enemies=()=>typeof module==='object'&&module.exports?require('./AdventureEnemyCertificate'):globalThis.BMAdventureEnemyCertificate;
    const recovery=()=>typeof module==='object'&&module.exports?require('./AdventurePlanningRecovery'):globalThis.BMAdventurePlanningRecovery;
    // puzzles: those of this map. Null when an enemy stands where it may not and there is no cell to move it to.
    function mapRecord(t,id,descriptor,cfg,deps,deployment,placementFor,puzzles){
        const {matrix,permanentMatrix}=terrainOf(descriptor);
        const placement=placementFor(id),adjusted=variantBudget(t,id,cfg,deps,deployment,placementFor),forced=forcedModules.map((_,k)=>forcedDeployment(t,id,cfg,deps,k,placementFor));
        const record=Object.freeze({mapId:id,descriptor,matrix,permanentMatrix,placement,variantBudget:adjusted,encounter:cfg.empty?null:encounterRecipe(placement,id,deps,forced,deployment,adjusted)}),own=placement&&Object.values(descriptor).some(v=>v?.placement===placement);
        // A placement that came with its puzzle is part of that plan: taken as it is or not at all.
        return own?enemies().places({graph:t.graph,puzzles},record).length?null:record:enemies().settle({graph:t.graph,puzzles},record);
    }
    // One corner puzzle on a free map, decided after lava, door and lever so it cannot
    // change them. The replaced record is kept so the original package can be revalidated.
    // times: only the families that the phase already has that many times.
    // step: of AdventurePuzzleSharing, when the map already holds something; then only what the puzzle covers changes.
    function corner(cfg,deps,pkg,key,reserved=null,times=0,step=null){
        const {registry}=pkg.puzzles,i=pkg.graph.entry;
        const maps=Topology.obstacleMaps(pkg);const placed=[...registry.entries,...Topology.corners(pkg)];for(const e of placed)maps.add(e.mapId);maps.add(i);if(reserved!==null)maps.add(reserved);
        const had=placed.filter(e=>e.family!=='maze-passage').map(e=>e.family.replace(/-passage$/,'')),families=Object.keys(familyPlans).filter(id=>had.filter(f=>f===id).length!==times);
        const hosts=step&&sharing().hosts(pkg,step),spots=new Map();
        if(hosts){maps.clear();for(const m of pkg.maps)if(!hosts.includes(m))maps.add(m.mapId);}
        const host=hosts&&((m,family,level)=>{const own=hosts.find(h=>h.mapId===m.id);if(!sharing().fits(own,family,level))return [];if(!spots.has(own))spots.set(own,sharing().survey(pkg,own));return [{...m,shared:true,admits:spots.get(own)}];});
        const rewards=typeof module==='object'&&module.exports?require('./AdventurePuzzleRewardSpatial'):globalThis.BMAdventurePuzzleRewardSpatial;
        let record=null;
        const accept=(trial,native,family)=>{
            const id=native.mapId,descriptor=trial.descriptors.get(id);
            if(hosts){
                const next=sharing().compose(pkg,hosts.find(m=>m.mapId===id),{descriptor,...terrainOf(descriptor)},native);if(!next)return 'shared-place';
                const wrong=sharing().certify(pkg,next,{family,level:native.level,plan:native},step);if(wrong)return 'shared-'+wrong;
                if(rewards.supports(family)&&!rewards.planSite(next,{family,mapId:id,plan:native}))return 'no-reward-site';
                record=next;return null;
            }
            const placementFor=()=>Planner.placement(trial,descriptor,id,cfg);
            // The phase variant deployment is already fixed: the new roster must still honour it.
            const d=pkg.variantDeployment?.deployments.find(v=>v.mapId===id),plan=d&&placementFor();
            if(d&&!(plan?.enemies.some(e=>e.slot===d.slot&&e.kind===d.kind)&&(cfg.variantBudgetMode!=='balanced'||deps.BMAdventureVariantBudget.eligible(plan,d))))return 'enemy-deployment';
            elitePlan(trial,i);
            const next=mapRecord(trial,id,descriptor,cfg,deps,pkg.variantDeployment,placementFor,{registry:{entries:[{family,level:native.level,mapId:id,plan:native}]}});if(!next)return 'enemy-place';
            if(rewards.supports(family)&&!rewards.planSite(next,{family,mapId:id,plan:native}))return 'no-reward-site';
            record=next;return null;
        };
        const added=distributePhase(fresh(cfg,deps),i,cfg,deps,0,{key,slot:registry.budget+Topology.corners(pkg).length+1,maps,families,accept,hosts,host});
        const [entry]=added.entries,[{attempts,reason,fallback}]=added.slots,retry=fallback?{fallback}:{};
        if(!entry)return {maps:pkg.maps,puzzle:Object.freeze({status:'refused',reason,attempts,...retry})};
        return {maps:Object.freeze(pkg.maps.map(m=>m.mapId===entry.mapId?record:m)),
            puzzle:Object.freeze({status:'planned',entry,replaced:pkg.maps.find(m=>m.mapId===entry.mapId),attempts,...retry,...(step?{step}:{})})};
    }
    function appendCorner(cfg,deps,pkg,reserved=null){const {maps,puzzle}=corner(cfg,deps,pkg,'extra',reserved);return Object.freeze({...pkg,maps,extraPuzzle:puzzle});}
    // After the arena and the ambient lava, so that neither loses its map: corners until the phase has what the campaign asks for, or until one does not fit.
    function appendMore(cfg,deps,pkg){
        if(!pkg.phaseId)return pkg;
        const goal=campaign().puzzleGoal(pkg.phaseId,cfg.difficulty,pkg.graph.count),more=[];let now=Object.freeze({...pkg,morePuzzles:Object.freeze([])});
        while(now.puzzles.registry.entries.length+Topology.corners(now).length<goal){
            // A family comes back, in another map, only when none that is still missing fits; the vacancy keeps its level.
            let maps,puzzle;for(let times=0;times<=more.length+1&&!puzzle?.entry;times++)({maps,puzzle}=corner(cfg,deps,now,'extra:'+(more.length+2),pkg.arena?.mapId??null,times));
            more.push(puzzle);
            now=Object.freeze({...now,maps,morePuzzles:Object.freeze(more.slice())});
            if(!puzzle.entry)break;
        }
        return now;
    }
    /* The approved minimum is a condition of the phase, sought from the least change to the largest: a map that has a functional element and no puzzle; the
     * elements in other maps (redraw, over the same geometry); a second puzzle in a map that has one. What is still missing refuses the phase, and the
     * recovery draws the geometry, the elements and the number of maps again, a few times. */
    function fulfil(cfg,deps,pkg,redraw){
        const minimum=campaign().puzzleMinimum(pkg.phaseId,cfg.difficulty),count=p=>p.puzzles.registry.entries.length+Topology.corners(p).length,met=p=>count(p)>=minimum,causes=[];
        if(met(pkg))return pkg;
        const fill=(now,step)=>{
            now=Object.freeze({...now,morePuzzles:Object.freeze(now.morePuzzles.filter(x=>x.entry))});
            while(!met(now)){
                const more=now.morePuzzles;let maps,puzzle,why=null;
                // As in appendMore: a family that the phase still lacks comes first.
                for(let times=0;times<=count(now)&&!puzzle?.entry;times++){({maps,puzzle}=corner(cfg,deps,now,'extra:'+(more.length+2),null,times,step));why??=puzzle.reason;}
                if(!puzzle.entry){causes.push(step+': '+why);break;}
                now=Object.freeze({...now,maps,morePuzzles:Object.freeze([...more,puzzle])});
            }
            return now;
        };
        const [shared,second]=sharing().steps,first=fill(pkg,shared);if(met(first))return first;
        for(let skip=1,other;skip<=functional().maxSkip&&(other=redraw(skip));skip++){if(!met(other))other=fill(other,shared);if(met(other))return other;}
        const last=fill(first,second);if(met(last))return last;
        throw recovery().refusal(`Mínimo de puzzles não atendido: ${count(last)} de ${minimum} em ${last.graph.count} mapas (${[...new Set(causes)].join('; ')}), seed ${last.seed}`);
    }
    function buildPhase(cfg,deps,draftBudget=null){
        let t=fresh(cfg,deps);if(!t.graph)throw Error('Pacote de fase exige grafo procedural');
        const i=t.graph.entry;
        let registry=null;
        if(draftBudget!==null||cfg.puzzleBudget){
            registry=distributePhase(t,i,cfg,deps);
            const offers=skillOffers(), minimum=offers.minimumFor(t.phase);
            if(registry.budget>=minimum&&!offers.canMeetMinimum(t.phase,registry.entries)){
                // Retry native selection within the same slots, before spending one on a passage.
                t=fresh(cfg,deps);
                registry=distributePhase(t,i,cfg,deps,minimum);
            }
        }else ensureAll(t,i,cfg,deps);
        const descriptors=t.graph.nodes.map(n=>Planner.naturalDescriptor(t,n.id,cfg));
        const byId=new Map(t.graph.nodes.map((n,k)=>[n.id,descriptors[k]]));
        const placementFor=id=>Planner.placement(t,byId.get(id),id,cfg);
        const deployment=variantDeployment(t,i,cfg,deps,placementFor);
        const puzzles=registry?Object.freeze({registry}):Object.freeze({sokoban:t.sokobanPlan??null,mirrors:t.activeMirrorPlan??null,mimic:t.activeMimicPlan??null,maze:t.activeMazePlan??null,spikes:t.activeSpikePlan??null,natural:t.naturalPuzzleSelection??null});
        const maps=t.graph.nodes.map(n=>mapRecord(t,n.id,byId.get(n.id),cfg,deps,deployment,placementFor,puzzles)),lost=maps.indexOf(null);
        if(lost>=0)throw recovery().refusal(`Inimigo sem lugar válido no mapa ${t.graph.nodes[lost].id}, seed ${t.seed}`);
        if(registry)Topology.validateRegistry(t.graph,maps,registry.entries);
        const base={phaseId:t.phase,seed:t.seed,graph:t.graph,identityPlan:t.identityPlan??null,spatialLayout:t.spatialLayout??null,puzzles,elitePlan:elitePlan(t,i),variantDeployment:deployment,maps:Object.freeze(maps)};
        const environmental=cfg.lavaMode?{...base,environment:getLava().create(base,cfg.lavaMode)}:base;
        const KD=typeof module==='object'&&module.exports?require('./AdventureKeyDoorPlan'):globalThis.BMAdventureKeyDoorPlan;
        const Pair=typeof module==='object'&&module.exports?require('./AdventureKeyDoorComposition'):globalThis.BMAdventureKeyDoorComposition;
        const keyed=cfg.keyDoorMode?{...environmental,keyDoor:(KD.modes.includes(cfg.keyDoorMode)?KD:Pair).create(environmental,cfg.keyDoorMode)}:environmental;
        const Lever=typeof module==='object'&&module.exports?require('./AdventureLeverPhasePlan'):globalThis.BMAdventureLeverPhasePlan;
        return Object.freeze(cfg.leverMode?{...keyed,lever:Lever.create(keyed,cfg.leverMode)}:keyed);
    }
    // The decoration bases come last and never take part in the functional search.
    function planOnce(cfg,deps){if(cfg.volumes){const {volumes,...core}=cfg;return (typeof module==='object'&&module.exports?require('./AdventureVolumePlan'):globalThis.BMAdventureVolumePlan).append(planOnce(core,deps),cfg);}if(cfg.jointMode){const J=typeof module==='object'&&module.exports?require('./AdventureObstaclePackage'):globalThis.BMAdventureObstaclePackage;const base={...cfg};delete base.jointMode;const drafts=new Map(),draft=n=>{if(!drafts.has(n))drafts.set(n,planBudgetCandidate(base,deps,n));return drafts.get(n);},pkg=J.create(cfg,draft);if(cfg.jointMode!=='functional')return pkg;const L=typeof module==='object'&&module.exports?require('./AdventureLavaPhasePlan'):globalThis.BMAdventureLavaPhasePlan;const A=typeof module==='object'&&module.exports?require('./AdventureArenaPlan'):globalThis.BMAdventureArenaPlan;const complete=pkg=>pkg&&appendMore(base,deps,A.compose(pkg,base,reserved=>L.appendAmbient(appendCorner(base,deps,pkg,reserved),reserved))),done=complete(pkg);return done.phaseId?fulfil(base,deps,done,skip=>complete(J.create(cfg,draft,skip))):done;}return buildPhase(cfg,deps);}
    // Every attempt answers for its enemies, after all that came to the maps.
    const planPhase=(cfg,deps)=>recovery().plan(cfg,attempt=>{const pkg=planOnce(attempt,attemptDeps(attempt,deps)),wrong=enemies().read(pkg,attempt);if(wrong.length)throw recovery().refusal(`Certificado dos inimigos: ${enemies().tell(wrong)}, seed ${pkg.seed}`);return pkg;});
    // Offline candidate only. Zero/one slot are not public protocol configurations.
    function planBudgetCandidate(cfg,deps,budget){
        if(![2,3].includes(cfg.puzzleBudget)||!Number.isInteger(budget)||budget<0||budget>cfg.puzzleBudget||!cfg.natural||!cfg.naturalFamilies||cfg.lavaMode||cfg.keyDoorMode||cfg.leverMode)throw Error("Invalid draft budget configuration");
        return buildPhase({...cfg,puzzleBudget:budget},deps,budget);
    }
    return Object.freeze({planBudgetCandidate,mirrorPlan,mimicPlan,mazePlan,mazePassagePlan,spikePlan,naturalPuzzleSelection,activeSpikePlan,activeMazePlan,activeMimicPlan,activeMirrorPlan,puzzlePlan,ensureAll,elitePlan,variantDeployment,variantBudget,forcedDeployment,encounterRecipe,planPhase});
});
