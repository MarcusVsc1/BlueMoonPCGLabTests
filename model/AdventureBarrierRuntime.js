/* Mounts a published barrier plan on the native barrier runtime. */
(function(root){
    'use strict';
    const records=new WeakMap();
    const record=s=>s?._bmAdventure&&s.map?records.get(s.map)??null:null;
    function mount(s,p){
        if(!s?._bmAdventure||!s.map||p?.status!=='planned'||p.mapId!==s._bmAdventure.mapIndex)throw Error('Plano de barreiras incompatível');
        if(records.has(s.map))return records.get(s.map);
        const map=s.map,stage=s.estagio,rect=p.rect,passage=p.kind==='barriers-passage';
        for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++)
            if(map.cells[x]?.[y]?.tipo!==p.matrix[y][x])throw Error('Matriz das barreiras divergente');
        const region=root.BarrierPuzzleDungeonRuntime.mountArea(s,map,rect,p.layout,
            passage?p.doors.map(d=>[d.x-rect.x,d.y-rect.y]):null);
        // No combat isolation at any level (15E.4A.3): only walls and closed barriers block enemies.
        root.BarrierPuzzleCombat.install(root.CollisionSystem??CollisionSystem);
        const r={scene:s,map,region,plan:p,items:[]};
        records.set(map,r);
        if(passage)return r;
        const rewards=root.BMAdventureFunctionalRewardRuntime,{x,y}=p.goal;
        if(!rewards?.replaces(s,'barriers'))
            r.items=root.BMAdventureRewardRuntime?.createPuzzleItems(s,'barriers',x,y,p.level)??[s.gamer.criarPoder('heart',x,y)];
        if(r.items.length){
            for(const item of r.items)rewards?.mark(s,'barriers',item,p);
            stage.sprites.push(...r.items);s.incluirInimigos();
        }
        return r;
    }
    // Native rule: taking the primary reward at the goal completes the corner puzzle.
    function collect(s,item){const r=record(s);return !!r&&r.items.includes(item)&&root.BarrierPuzzleRuntime.complete(r.region);}
    // 15E.4B.2: the goal chest (whatever it holds) or the goal drain lever solves the corner puzzle.
    function solve(s,x,y){
        const r=record(s),a=r?.plan.rect;
        if(!r?.plan.goal||x<a.x*32||y<a.y*32||x>=(a.x+a.w)*32||y>=(a.y+a.h)*32||!root.BarrierPuzzleRuntime.complete(r.region))return false;
        for(const item of r.items)root.BMAdventureRewardRuntime?.complete(s,item);
        const functional=root.BMAdventureFunctionalRewardRuntime?.status(s);
        if(functional?.family==='barriers')root.BMAdventureRewardRuntime?.completeTarget(s,functional.targetId);
        root.BMAdventureLavaRuntime?.complete(s,'barriers');
        return true;
    }
    const reward=s=>{const r=record(s);return r?{items:r.items,rect:r.plan.rect}:null;};
    function status(s){
        const r=record(s);
        return r?{kind:r.plan.kind,level:r.plan.level,rect:{...r.plan.rect},completed:r.region.state.primaryCompleted,
            mask:r.region.state.mask,...(r.plan.goal?{goal:{...r.plan.goal}}:{})}:null;
    }
    root.BMAdventureBarrierRuntime=Object.freeze({mount,collect,solve,reward,status});
})(globalThis);
