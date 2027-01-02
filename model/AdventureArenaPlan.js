/* 15E.4F.1: optional combat arena on a corner of a free map. Pure planning; directed only (cfg.arena).
 * Appended after everything else, so nothing already planned changes. */
(function(root,factory){const common=typeof module==='object'&&module.exports;
const api=factory(n=>common?require('./'+n):root['BM'+n]);if(common)module.exports=api;else root.BMAdventureArenaPlan=api;})(globalThis,function(get){
'use strict';
// Share of the host map's conventional encounter budget, on top of it (user decision, 2026-12-25).
const config=Object.freeze({editCap:10,budgetRatio:.75,minEnemies:2,maxEnemies:4,sides:Object.freeze([6,7,8]),maxArea:64});
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x85ebca6b);return (h^(h>>>13))>>>0;};
const dimensions=config.sides.flatMap(w=>config.sides.map(h=>({w,h}))).filter(d=>d.w*d.h<=config.maxArea);
// A corner: two perpendicular sides of the rim are already wall.
function corner(m,{x,y,w,h}){
    const wall=(a,b)=>m[b][a]===6;
    const row=b=>Array.from({length:w},(_,i)=>wall(x+i,b)).every(Boolean),col=a=>Array.from({length:h},(_,i)=>wall(a,y+i)).every(Boolean);
    return (row(y-1)||row(y+h))&&(col(x-1)||col(x+w));
}
function region(map,seed){
    const R=get('AdventureRectangularRegion'),m=map.matrix;
    const anchors=[...map.descriptor.portals,...(map.descriptor.spatial?.anchors??[]),
        ...(map.placement?.enemies??[]),...(map.placement?.rewards??[]),...(map.encounter?.enemies??[]),...(map.encounter?.rewards??[])]
        .map(p=>({x:p.x,y:p.y}));
    let best=null;
    try{R.analyze(m,anchors,{dimensions,margin:1,editCap:config.editCap,onCandidate:q=>{
        if(!corner(m,q.rect))return;
        const rank=[-q.rect.w*q.rect.h,q.edits,hash(`${seed}:${q.rect.x},${q.rect.y},${q.rect.w},${q.rect.h},${q.door.x},${q.door.y}`)];
        if(!best||rank.some((v,i)=>v<best.rank[i]&&rank.slice(0,i).every((u,j)=>u===best.rank[j])))best={q,rank};
    }});}catch(e){return null;}
    if(!best)return null;
    const {rect,door}=best.q,walled=R.simulate(m,best.q),changes=[];
    walled.forEach((row,y)=>row.forEach((tipo,x)=>{if(tipo!==m[y][x])changes.push({x,y,tipo});}));
    return {rect:{...rect},door:{x:door.x,y:door.y},changes};
}
// Same species costs and per-map limits as the conventional encounter; species may repeat.
function roster(target,{difficulty,phase},tactical,seed,present=[]){
    const C=get('AdventureEnemyCatalog'),ids=C.ids(tactical?'expanded':'classic',phase),choices=[];
    (function visit(i,spent,list){
        if(i===ids.length){if(list.length>=config.minEnemies)choices.push({spent,list});return;}
        // A slime is a family of its own: its limit is of the whole map, arena included.
        const {cost,maxPerMap:most}=C.entries[ids[i]],maxPerMap=ids[i]==='slime'?most-present.filter(e=>e.kind==='slime').length:most;
        for(let n=0;n<=maxPerMap&&list.length+n<=config.maxEnemies&&spent+n*cost<=target;n++)visit(i+1,spent+n*cost,[...list,...Array(n).fill(ids[i])]);
    })(0,0,[]);
    if(!choices.length)return null;
    const max=Math.max(...choices.map(c=>c.spent)),pool=choices.filter(c=>c.spent>=max-1),draw=hash(seed);
    // Same tactical preference as an optional compact map, over the same candidates.
    const pick=tactical?get('AdventureEncounterTactics').choose(pool.map(c=>({...c,roster:c.list})),{size:'compact',role:'optional'},draw).p:pool[draw%pool.length];
    return {spent:pick.spent,enemies:pick.list.map(kind=>({...C.stats(kind,difficulty,phase)}))};
}
const seedOf=pkg=>`${pkg.seed}:${pkg.phaseId}:arena`;
// Maps that no obstacle or puzzle took, in the order of the draw.
function candidates(pkg){
    const seed=seedOf(pkg),used=get('AdventurePhaseTopology').obstacleMaps(pkg);
    for(const e of pkg.puzzles.registry.entries)used.add(e.mapId);
    if(pkg.extraPuzzle?.entry)used.add(pkg.extraPuzzle.entry.mapId);
    used.add(pkg.graph.entry);
    return pkg.maps.filter(m=>!used.has(m.mapId)&&m.placement?.budget)
        .sort((a,b)=>hash(`${seed}:${a.mapId}`)-hash(`${seed}:${b.mapId}`));
}
// Who fights there, and for how much.
function lineup(pkg,map,cfg){
    const reference=map.placement.budget.target,target=Math.ceil(reference*config.budgetRatio);
    const fight=roster(target,cfg,cfg.budgetMode==='tactical',`${seedOf(pkg)}:${map.mapId}:roster`,map.encounter?.enemies??map.placement.enemies);
    return fight&&{budget:{reference,target,spent:fight.spent},enemies:fight.enemies};
}
function place(pkg,cfg){
    for(const map of candidates(pkg)){
        const spot=region(map,seedOf(pkg));if(!spot)continue;
        const fight=lineup(pkg,map,cfg);
        if(fight)return Object.freeze({mapId:map.mapId,...spot,...fight});
    }
    return null;
}
// Directed diagnosis only (cfg.arena): forced after everything else, outside the equipment budget.
function append(pkg,cfg){
    if(!cfg.arena)return pkg;
    const arena=place(pkg,cfg);
    return arena?Object.freeze({...pkg,arena:Object.freeze({...arena,directed:true})}):pkg;
}
// core: the plan before the optional corner puzzle and the ambient lava. finish(mapId) appends
// both, keeping them off that map.
function compose(core,cfg,finish){
    const natural=finish(null);
    if(cfg.arena)return append(natural,cfg);
    const arena=place(core,cfg);
    if(!arena||!get('AdventureRewardSelection').arenaWins(natural,arena.mapId))return natural;
    const reserved=finish(arena.mapId);
    // The arena yields when it would take the place of the ambient lava.
    if(natural.environment?.status==='planned'&&reserved.environment?.status!=='planned')return natural;
    return Object.freeze({...reserved,arena});
}
return Object.freeze({config,candidates,lineup,place,append,compose});
});
