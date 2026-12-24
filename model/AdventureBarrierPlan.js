/* Alternating barriers on a reserved Adventure region. Generation, solver and combat cells stay native. */
(function(root){
    'use strict';
    const freeze=v=>{
        if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}
        return v;
    };
    const pools=Object.freeze({2:['diabinho','caveira'],3:['diabinho','caveira'],4:['caveira','ogro']});
    // Native internal enemies are taken from the map's own roster: same budget and XP, only relocated.
    function relocate(placement,layout,rect,level,seed){
        const native=root.BarrierPuzzleCombat.plan(layout,level,seed);
        if(native.specs.length!==native.wanted)return null;
        const chosen=new Map();
        for(const {cell:[x,y]} of native.specs){
            const index=placement.enemies.findIndex((e,i)=>!chosen.has(i)&&pools[level].includes(e.kind));
            if(index<0)return null;
            chosen.set(index,{x:rect.x+x,y:rect.y+y});
        }
        return {...placement,enemies:placement.enemies.map((e,i)=>chosen.has(i)?{...e,...chosen.get(i)}:e)};
    }
    function create({graph,maps,seed,level,passage=false,optionsFor,maxChecks=8}){
        const kind=passage?'barriers-passage':'barriers',maze=root.BMAdventureMazePhasePlan.policy;
        const R=passage?root.BMAdventurePassageRegion:root.BMAdventureRectangularRegion;
        const topologies=new Map();
        let records=maps,provider=R,policy={...maze,id:kind};
        if(passage){
            const eligible=new Set(root.BMAdventurePuzzleTopology.analyze(graph).maps.map(p=>p.id));
            records=maps.filter(m=>eligible.has(m.id)&&m.id!==graph.exit&&maze.eligible(m)&&m.portals.length>=2);
            const byId=new Map(records.map(m=>[m.descriptorId,m]));
            const topologyOf=(map,sides)=>{
                const key=map.id+':'+sides.map(p=>p.side).join('');
                if(!topologies.has(key))topologies.set(key,root.BMAdventureMazePassagePlan.cut(graph,map,sides,
                    root.BMAdventurePuzzleTopology,root.BMAdventurePuzzleDependencies));
                return topologies.get(key);
            };
            provider={prepare:R.prepare,analyze:(m,a,o)=>R.analyze(m,a,{...o,mazeDistance:false,
                acceptPartition:sides=>!!topologyOf(byId.get(o.id),sides)})};
            policy={...policy,arrivalRim:false,eligible:()=>true,
                objectives:q=>[q.editPercent,q.combatLoss,1-q.naturalFloor],
                tiers:maze.limits.flatMap(cap=>[.2,.3].map(loss=>q=>q.editPercent<=cap&&q.combatLoss<=loss))};
        }
        const selector=root.BMAdventurePuzzleSpatialSelector.create({maps:records,provider,policy});
        const validate=root.BMAdventurePuzzleContentValidator.create({optionsFor:m=>[optionsFor(m)],requireConnected:!passage});
        const chosen=selector.select({seed:`${seed}:${kind}:n${level}`,maxChecks,validate:({map,candidate,prepared})=>{
            if(!passage){const first=validate({map,prepared});if(!first.ok)return first;}
            const topology=passage?root.BMAdventureMazePassagePlan.cut(graph,map,candidate.sides,
                root.BMAdventurePuzzleTopology,root.BMAdventurePuzzleDependencies):null;
            if(passage&&!topology)return {ok:false,reason:'invalid-portal-partition'};
            const r=candidate.rect,doors=passage?candidate.doors:[candidate.door];
            const local=p=>[p.x-r.x,p.y-r.y];
            const native=root.BarrierPuzzleDifficulty.generate({w:r.w,h:r.h,level,mode:passage?'path':'corner',
                entry:local(doors[0].inside),...(passage?{exit:local(doors[1].inside),persistentPath:true}:{interiorGoal:true}),
                seed:`${seed}:${map.descriptorId}:${candidate.tie}:${kind}:n${level}`});
            if(!native.accepted)return {ok:false,reason:'native-refused'};
            const {layout}=native,matrix=prepared.matrix.map(row=>row.slice()),internalEdits=[];
            for(const [x,y] of layout.walls){
                const p={x:r.x+x,y:r.y+y};matrix[p.y][p.x]=6;internalEdits.push({...p,from:0,to:6});
            }
            if(root.BMAdventurePassageRegion.components(matrix).sizes.length!==1)return {ok:false,reason:'final-disconnected'};
            const floor=p=>matrix[p.y][p.x]===0;
            const final={...prepared,matrix,all:prepared.all.filter(floor),excludedCells:prepared.excludedCells.filter(floor)};
            const verified=validate({map,prepared:final});
            if(!verified.ok)return verified;
            let placement=null;
            if(level>1){
                const options=optionsFor(map);
                const base=root.BMAdventureContentPlacement.plan(matrix,{...options,
                    fields:root.BMAdventureInfluence.structural(matrix,options.sources),excludedCells:final.excludedCells});
                placement=relocate(base,layout,r,level,`${seed}:${map.descriptorId}:barrier-combat`);
                if(!placement)return {ok:false,reason:'no-budget-enemy-for-puzzle'};
            }
            return {...verified,native,matrix,internalEdits,excludedCells:final.excludedCells,topology,placement};
        }});
        if(!chosen.ok)return freeze({status:'refused',kind,level,reason:chosen.reason});
        const v=chosen.validation,rect=chosen.candidate.rect,{layout}=v.native,goal=layout.terminals[1];
        return freeze({status:'planned',kind,level,mapId:Number(chosen.mapId),rect,
            ...(passage?{doors:chosen.candidate.doors,topology:v.topology}
                :{candidate:chosen.candidate,goal:{x:rect.x+goal[0],y:rect.y+goal[1]}}),
            layout,difficulty:v.native.difficulty,matrix:v.matrix,edits:chosen.prepared.edits,
            internalEdits:v.internalEdits,excludedCells:v.excludedCells,content:v.results,
            ...(v.placement?{placement:v.placement}:{})});
    }
    root.BMAdventureBarrierPlan=Object.freeze({create});
})(globalThis);
