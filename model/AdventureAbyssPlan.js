/* Corner or passage abyss on a reserved Adventure region. Path generation and validation stay native (BMAbyssPath). */
(function(root){
    'use strict';
    const freeze=v=>{
        if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}
        return v;
    };
    // The native generator needs a non-corner entrance; 5x5 rooms practically never certify.
    const onEdge=(r,p)=>(p.x===r.x||p.x===r.x+r.w-1)!==(p.y===r.y||p.y===r.y+r.h-1);
    // The only walkable cells are the path, so a unique route needs no extra solver.
    function certify(prepared,candidate,result){
        const fail=reason=>({ok:false,reason}),r=candidate.rect,doors=candidate.doors;
        if(!result?.ok||!BMAbyssPath.validate(result)||result.width!==r.w||result.height!==r.h||result.mode!==(doors?'passage':'treasure'))return fail('native-refused');
        const world=p=>({x:r.x+p.x,y:r.y+p.y}),route=result.path.map(world),entry=doors?doors[0].inside:candidate.door.inside;
        const same=(a,b)=>a.x===b.x&&a.y===b.y;
        if(!same(route[0],entry)||doors&&!same(route.at(-1),doors[1].inside))return fail('entry-mismatch');
        const matrix=prepared.matrix.map(row=>row.slice()),internalEdits=[];
        for(let y=0;y<r.h;y++)for(let x=0;x<r.w;x++){
            const p=world({x,y});
            if(matrix[p.y]?.[p.x]!==0)return fail('invalid-prepared-room');
            // Pits are non-walkable for every planner; the runtime turns them into native pit tiles.
            if(result.rows[y][x]==='P'){matrix[p.y][p.x]=6;internalEdits.push({...p,from:0,to:6});}
        }
        const all=prepared.all.filter(p=>matrix[p.y][p.x]===0),excludedCells=prepared.excludedCells.filter(p=>matrix[p.y][p.x]===0);
        return {ok:true,matrix,internalEdits,all,excludedCells,entry:{...entry},goal:route.at(-1),route};
    }
    // Geometric difficulty (15H.2): score = maneuvers + hairpins, whatever the orientation or direction of travel.
    // A staircase (1-step segments zig-zagging) is crossed holding two directions: one maneuver.
    // A hairpin is two turns in the same sense, two steps apart.
    function measure(path){
        const dirs=[],segs=[];
        for(let i=1;i<path.length;i++){
            const d={x:path[i].x-path[i-1].x,y:path[i].y-path[i-1].y},last=dirs.at(-1);
            if(last&&last.x===d.x&&last.y===d.y)segs[segs.length-1]++;else{dirs.push(d);segs.push(1);}
        }
        const sense=dirs.slice(1).map((d,i)=>Math.sign(dirs[i].x*d.y-dirs[i].y*d.x));
        let merged=0,hairpins=0;
        for(let i=1;i<sense.length;i++){
            if(segs[i]===1&&sense[i-1]===-sense[i])merged++;
            if(segs[i]===2&&sense[i-1]===sense[i])hairpins++;
        }
        const turns=sense.length,maneuvers=turns-merged;
        return {cells:path.length,turns,maneuvers,hairpins,score:maneuvers+hairpins};
    }
    // Approved score ranges per geometric level; they overlap on purpose.
    const bands=Object.freeze({1:Object.freeze([3,4]),2:Object.freeze([4,7])}),bandAttempts=24;
    const inBand=(score,band)=>!!bands[band]&&score>=bands[band][0]&&score<=bands[band][1];
    // passage: the map's portals are split in two sides, as the passage maze does.
    // band: requested geometric level (directed only). Without it any native path is accepted, as before.
    // width: walkable width of the surface (15H.2.2); it never takes part in the choice of the path.
    function create({graph,maps,seed,level=1,passage=false,band=null,width=null,optionsFor,maxChecks=8}){
        const kind=passage?'abyss-passage':'abyss';
        // N2 exists only as geometric level 2 (15H.5).
        if(!(level===1||level===2&&band===2))return freeze({status:'refused',kind,level,reason:'level-not-implemented'});
        if(band!==null&&!bands[band])return freeze({status:'refused',kind,level,reason:'geometric-level-not-implemented'});
        const R=passage?root.BMAdventurePassageRegion:root.BMAdventureRectangularRegion,maze=root.BMAdventureMazePhasePlan.policy;
        let records=maps,policy={...maze,id:kind,dimensions:maze.dimensions.filter(d=>d.w>=6&&d.h>=6)},topologyOf=null;
        if(passage){
            const eligible=new Set(root.BMAdventurePuzzleTopology.analyze(graph).maps.map(p=>p.id)),cuts=new Map();
            records=maps.filter(m=>eligible.has(m.id)&&m.id!==graph.exit&&maze.eligible(m)&&m.portals.length>=2);
            topologyOf=(map,sides)=>{
                const key=map.id+':'+sides.map(p=>p.side).join('');
                if(!cuts.has(key))cuts.set(key,root.BMAdventureMazePassagePlan.cut(graph,map,sides,
                    root.BMAdventurePuzzleTopology,root.BMAdventurePuzzleDependencies));
                return cuts.get(key);
            };
            policy={...policy,arrivalRim:false,eligible:()=>true,objectives:q=>[q.editPercent,q.combatLoss,1-q.naturalFloor],
                tiers:maze.limits.flatMap(cap=>[.2,.3].map(loss=>q=>q.editPercent<=cap&&q.combatLoss<=loss))};
        }
        const byId=new Map(records.map(m=>[m.descriptorId,m]));
        const provider={prepare:R.prepare,analyze:(m,a,o)=>R.analyze(m,a,{...o,mazeDistance:false,
            ...(passage?{acceptPartition:sides=>!!topologyOf(byId.get(o.id),sides)}:{}),
            onCandidate:q=>{if((q.doors??[q.door]).every(d=>onEdge(q.rect,d.inside)))o.onCandidate(q);}})};
        const selector=root.BMAdventurePuzzleSpatialSelector.create({maps:records,provider,policy});
        const validate=root.BMAdventurePuzzleContentValidator.create({optionsFor:m=>[optionsFor(m)],requireConnected:!passage});
        const chosen=selector.select({seed:`${seed}:${kind}`,maxChecks,validate:({map,candidate,prepared})=>{
            const topology=passage?topologyOf(map,candidate.sides):null;
            if(passage&&!topology)return {ok:false,reason:'invalid-portal-partition'};
            const first=validate({map,prepared});
            if(!first.ok)return first;
            const r=candidate.rect,local=p=>({x:p.x-r.x,y:p.y-r.y}),nativeSeed=`${seed}:${map.descriptorId}:${candidate.tie}:${kind}`;
            const ends=passage?{mode:'passage',start:local(candidate.doors[0].inside),goal:local(candidate.doors[1].inside)}
                :{mode:'treasure',start:local(candidate.door.inside)};
            let final,geometry;
            // A band only filters which seeded native path is kept; each kept path is certified as usual.
            for(let i=0;i<(band?bandAttempts:2)&&!final?.ok;i++){
                const native=BMAbyssPath.generate({width:r.w,height:r.h,level,...ends,seed:`${nativeSeed}:${i}`,maxExpansions:12000});
                if(band){
                    const m=native.ok?measure(native.path):null;
                    if(!m||!inBand(m.score,band))continue;
                    geometry={...m,requestedLevel:band,attempts:i+1};
                }
                final=certify(prepared,candidate,native);
            }
            if(!final)return {ok:false,reason:'geometry-out-of-band'};
            if(!final.ok)return final;
            const last=validate({map,prepared:{...prepared,...final}});
            return last.ok?{...last,final,nativeSeed,topology,geometry}:last;
        }});
        if(!chosen.ok)return freeze({status:'refused',kind,level,reason:chosen.reason});
        const {final,nativeSeed,topology,geometry,results}=chosen.validation;
        return freeze({status:'planned',kind,level,mapId:Number(chosen.mapId),rect:chosen.candidate.rect,candidate:chosen.candidate,
            ...(passage?{doors:chosen.candidate.doors,topology,route:final.route}
                :{entry:final.entry,goal:final.goal,route:final.route}),
            ...(geometry?{geometry}:{}),
            ...(width?{surfaceWidth:width}:{}),
            nativeSeed,matrix:final.matrix,edits:chosen.prepared.edits,
            internalEdits:final.internalEdits,excludedCells:final.excludedCells,content:results});
    }
    root.BMAdventureAbyssPlan=Object.freeze({create,certify,measure,bands});
})(globalThis);
