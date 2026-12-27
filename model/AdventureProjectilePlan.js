/* Hostile shooters (tiroE) on a reserved Adventure region. Geometry and certification stay native. */
(function(root){
    'use strict';
    const freeze=v=>{
        if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}
        return v;
    };
    // The native room includes its own wall ring: it maps to the region rim, so the interior is two tiles smaller.
    const dimensions=freeze(Array.from({length:5},(_,i)=>i+4).flatMap(w=>Array.from({length:5},(_,i)=>({w,h:i+4}))));
    const side=d=>d.x>d.inside.x?'right':d.x<d.inside.x?'left':d.y>d.inside.y?'bottom':'top';
    const opposite={right:'left',left:'right',top:'bottom',bottom:'top'};
    function nativeInfo(rect,doors){
        const base={x:rect.x-1,y:rect.y-1};
        return {pass:true,role:doors.length===1?'corner':'passage',w:rect.w+2,h:rect.h+2,base,
            ports:doors.map(d=>({x:d.x-base.x,y:d.y-base.y,side:side(d)}))};
    }
    // Native passage guards come out of the map roster: same kinds, budget and XP.
    function reserve(placement,types){
        const taken=new Set();
        for(const kind of types){
            const index=placement.enemies.findIndex((e,i)=>!taken.has(i)&&e.kind===kind);
            if(index<0)return null;
            taken.add(index);
        }
        return [...taken].map(i=>({x:placement.enemies[i].x,y:placement.enemies[i].y,kind:placement.enemies[i].kind}));
    }
    // The corner reward comes in a solid chest on the far strip. Lyra needs a spot beside it (canonical
    // room) reachable from the door and back while the shooters keep firing; sword, slide and pickup
    // then happen on that projectile-free strip.
    function chestStrike(native){
        const layout=native.canonical,reward=layout.objective.reward,anchor={x:(reward.x+.5)*32,y:(reward.y+.5)*32};
        // Same resolution and shot margins as the native certificate (its lane restriction is not a runtime
        // rule). The chest only gets the default 2 px clearance: with a wider one the 20 px gap left in a
        // two-tile corridor falls between grid points.
        const options=root.BMProjectileLayoutGenerator.certifierOptions(layout);
        const body=root.BMAdventureChest.body(anchor),spare=Math.max(0,(options.spaceMargin??2)-2),half=body.w/2-spare;
        const obstacles=[{l:body.x-half,r:body.x+half,t:body.y-half,b:body.y+half}];
        for(const side of [-24,24]){
            const spot={id:'S',x:anchor.x+side,y:anchor.y};
            try{
                if(root.BMProjectileTraversalValidator.validate(layout,{...options,anchors:[spot,layout.anchors[1]],obstacles}).pass)return spot;
            }catch(e){/* that side is inside a wall or a hole */}
        }
        return null;
    }
    function create({graph,maps,seed,level,passage=false,optionsFor,maxChecks=8}){
        const kind=passage?'projectiles-passage':'projectiles',maze=root.BMAdventureMazePhasePlan.policy;
        const R=passage?root.BMAdventurePassageRegion:root.BMAdventureRectangularRegion,A=root.BMProjectileRoomAdapter;
        const compatible=(rect,doors)=>(doors.length===1||side(doors[1])===opposite[side(doors[0])])&&
            A.compatibleModes(nativeInfo(rect,doors),{level}).length>0;
        const topologies=new Map();
        let records=maps,policy={...maze,id:kind,dimensions},partition=null;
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
            partition=id=>sides=>!!topologyOf(byId.get(id),sides);
            policy={...policy,arrivalRim:false,eligible:()=>true,
                objectives:q=>[q.editPercent,q.combatLoss,1-q.naturalFloor],
                tiers:maze.limits.flatMap(cap=>[.2,.3].map(loss=>q=>q.editPercent<=cap&&q.combatLoss<=loss))};
        }
        const provider={prepare:R.prepare,analyze:(m,a,o)=>R.analyze(m,a,{...o,mazeDistance:false,
            ...(partition?{acceptPartition:partition(o.id)}:{}),
            onCandidate:q=>{if(compatible(q.rect,q.doors??[q.door]))o.onCandidate(q);}})};
        const selector=root.BMAdventurePuzzleSpatialSelector.create({maps:records,provider,policy});
        const validate=root.BMAdventurePuzzleContentValidator.create({optionsFor:m=>[optionsFor(m)],requireConnected:!passage});
        const chosen=selector.select({seed:`${seed}:${kind}:n${level}`,maxChecks,validate:({map,candidate,prepared})=>{
            const doors=passage?candidate.doors:[candidate.door],rect=candidate.rect;
            const topology=passage?root.BMAdventureMazePassagePlan.cut(graph,map,candidate.sides,
                root.BMAdventurePuzzleTopology,root.BMAdventurePuzzleDependencies):null;
            if(passage&&!topology)return {ok:false,reason:'invalid-portal-partition'};
            const verified=validate({map,prepared});
            if(!verified.ok)return verified;
            const info=nativeInfo(rect,doors);
            const native=A.prepareAny(info,{level,seed:hash(`${seed}:${map.descriptorId}:${candidate.tie}:${kind}:n${level}`)});
            if(!native.pass)return {ok:false,reason:'native-refused'};
            if(!passage&&!chestStrike(native))return {ok:false,reason:'chest-unreachable'};
            let placement=null,reserved=null;
            if(passage&&level>1){
                const guards=root.BMProjectileDungeonRuntime.passageGuardPlan(info,native,'A')?.guards;
                if(!guards||!root.BMProjectileDungeonRuntime.passageGuardPlan(info,native,'B'))return {ok:false,reason:'no-guard-cells'};
                const options=optionsFor(map);
                placement=root.BMAdventureContentPlacement.plan(prepared.matrix,{...options,
                    fields:root.BMAdventureInfluence.structural(prepared.matrix,options.sources),excludedCells:prepared.excludedCells});
                reserved=reserve(placement,guards.map(g=>g.type));
                if(!reserved)return {ok:false,reason:'no-budget-enemy-for-puzzle'};
            }
            return {...verified,info,native,topology,placement,reserved};
        }});
        if(!chosen.ok)return freeze({status:'refused',kind,level,reason:chosen.reason});
        const v=chosen.validation,rect=chosen.candidate.rect;
        // The reward may sit between two tiles: pixel for the pickup, covered tile for tile contracts.
        const reward=v.native.reward;
        return freeze({status:'planned',kind,level,mapId:Number(chosen.mapId),rect,
            ...(passage?{doors:chosen.candidate.doors,topology:v.topology}
                :{candidate:chosen.candidate,rewardPixel:reward,goal:{x:Math.floor(reward.x/32),y:Math.floor(reward.y/32)}}),
            info:v.info,native:v.native,matrix:chosen.prepared.matrix,edits:chosen.prepared.edits,
            excludedCells:chosen.prepared.excludedCells,content:v.results,
            ...(v.placement?{placement:v.placement,reserved:v.reserved}:{})});
    }
    function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
    root.BMAdventureProjectilePlan=Object.freeze({create});
})(globalThis);
