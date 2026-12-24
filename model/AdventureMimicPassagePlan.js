/* Adapt the native MimicPathAgent to a reserved passage between portal components. */
(function(root){
    'use strict';
    const key=({x,y})=>`${x},${y}`;
    const point=({x,y})=>[x,y];
    const freeze=v=>{
        if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}
        return v;
    };
    function create({graph,maps,seed,level,body,collision,optionsFor}){
        const R=root.BMAdventurePassageRegion,Agent=root.MimicPathAgent;
        const nodes=new Map(graph.nodes.map(n=>[n.id,n]));
        const adjacent=new Map(graph.nodes.map(n=>[n.id,[]]));
        for(const {a,b} of graph.edges){adjacent.get(a).push(nodes.get(b));adjacent.get(b).push(nodes.get(a));}
        const adapter={getNeighbors:n=>adjacent.get(n.id)};
        const splits=new Map();
        const records=maps.filter(map=>{
            if(map.id===graph.exit)return false;
            const split=Agent.split(adapter,nodes.get(map.id),nodes.get(graph.entry));
            if(!split)return false;
            splits.set(map.descriptorId,split.upstream.id);
            return true;
        });
        const byId=new Map(records.map(m=>[m.descriptorId,m]));
        function partition(map,sides){
            const sideByPoint=new Map(sides.map(p=>[key(p),p.side]));
            const portals=map.portals.map(p=>({target:p.target,side:sideByPoint.get(key(p))}));
            if(portals.some(p=>p.side!==0&&p.side!==1))return null;
            const ingress=portals.find(p=>p.target===splits.get(map.descriptorId));
            return ingress&&portals.every(p=>p===ingress||p.side!==ingress.side)?{portals,entrySide:ingress.side}:null;
        }
        const provider={prepare:R.prepare,analyze:(m,a,o)=>R.analyze(m,a,{...o,mazeDistance:false,
            acceptPartition:sides=>!!partition(byId.get(o.id),sides)})};
        const base=root.BMAdventureMimicPhasePlan.policy;
        const policy={...base,id:'mimic-passage',arrivalRim:false,
            objectives:q=>[q.editPercent,q.combatLoss,1-q.naturalFloor],
            tiers:root.BMAdventureMazePhasePlan.policy.limits.flatMap(cap=>[.2,.3].map(loss=>q=>q.editPercent<=cap&&q.combatLoss<=loss))};
        const selector=root.BMAdventurePuzzleSpatialSelector.create({maps:records,provider,policy});
        const validate=root.BMAdventurePuzzleContentValidator.create({optionsFor:m=>[optionsFor(m)],requireConnected:false});
        const chosen=selector.select({seed:`${seed}:mimic-passage:n${level}`,maxChecks:8,validate:({map,candidate,prepared})=>{
            const partitioned=partition(map,candidate.sides);
            const topology=root.BMAdventureMazePassagePlan.cut(graph,map,candidate.sides,
                root.BMAdventurePuzzleTopology,root.BMAdventurePuzzleDependencies);
            if(!topology||topology.entrySide!==partitioned.entrySide)return {ok:false,reason:'invalid-portal-partition'};
            const entrance=candidate.doors[topology.entrySide],exit=candidate.doors[1-topology.entrySide];
            const result=Agent.plan({room:{...candidate.rect},entry:point(entrance.inside),portal:point(entrance),
                exits:[{entry:point(exit.inside),portal:point(exit)}],seed:`${seed}:${map.descriptorId}:${candidate.tie}:mimic-passage:n${level}`,
                level,body,collision});
            if(!result.accepted)return {ok:false,reason:result.reason};
            const {layout}=result,matrix=prepared.matrix.map(row=>row.slice()),internalEdits=[];
            const exitEntry=point(exit.inside).join(',');
            // The published matrix represents the traversable, completed state.
            for(const [x,y] of [...layout.walls,layout.gate]){
                if(`${x},${y}`===exitEntry||matrix[y][x]===6)continue;
                matrix[y][x]=6;internalEdits.push({x,y,from:0,to:6});
            }
            if(R.components(matrix).sizes.length!==1)return {ok:false,reason:'final-disconnected'};
            const excludedCells=prepared.all.filter(p=>matrix[p.y][p.x]===0);
            const verified=validate({map,prepared:{...prepared,matrix,excludedCells}});
            return verified.ok?{...verified,topology,result,matrix,internalEdits,excludedCells}:verified;
        }});
        const kind='mimic-passage';
        if(!chosen.ok)return freeze({status:'refused',kind,level,reason:chosen.reason});
        const {topology,result,matrix,internalEdits,excludedCells,results}=chosen.validation;
        return freeze({status:'planned',kind,level,mapId:Number(chosen.mapId),rect:chosen.candidate.rect,
            doors:chosen.candidate.doors,topology,body:structuredClone(body),layout:result.layout,inputs:result.inputs,
            native:result.native,difficulty:result.difficulty,matrix,edits:chosen.prepared.edits,internalEdits,excludedCells,content:results});
    }
    root.BMAdventureMimicPassagePlan=Object.freeze({create});
})(globalThis);
