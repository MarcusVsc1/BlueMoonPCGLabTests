/* Mounts a published corner or passage abyss (the passage has no reward): native pit tiles and fall system. No isolation: enemies stay active. */
(function(root){
    'use strict';
    const records=new WeakMap();
    const record=s=>s?._bmAdventure&&s.map?records.get(s.map)??null:null;
    function mount(s,p){
        if(!s?._bmAdventure||!s.map||p?.status!=='planned'||p.mapId!==s._bmAdventure.mapIndex)throw Error('Plano de abismo incompatível');
        if(records.has(s.map))return records.get(s.map);
        const map=s.map,{rect,goal}=p,passage=p.kind==='abyss-passage';
        for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++)
            if(map.cells[x]?.[y]?.tipo!==p.matrix[y][x])throw Error('Matriz do abismo divergente');
        for(let y=rect.y;y<rect.y+rect.h;y++)for(let x=rect.x;x<rect.x+rect.w;x++){
            const tile=map.cells[x][y],pit=p.matrix[y][x]===6;
            tile.bmAbyssTerrain=pit?'pit':'floor';
            if(pit){tile.tipo=8;PitFallSystem.markPit(tile);}
        }
        PitFallSystem.enableMap(map);
        if(p.surfaceWidth){
            const debug=new URLSearchParams(root.location?.search||'').get('bmAdventureAbyssDebug')==='1';
            const surface=root.BMAdventureAbyssSurface.create({rect,matrix:p.matrix,width:p.surfaceWidth,goal:passage?null:goal,debug});
            PitFallSystem.setSurface(map,surface);map.bmAbyssSurface=surface;
        }
        const rewards=root.BMAdventureFunctionalRewardRuntime;
        const items=passage||rewards?.replaces(s,'abyss')?[]:
            (root.BMAdventureRewardRuntime?.createPuzzleItems(s,'abyss',goal.x,goal.y,p.level)??[s.gamer.criarPoder('heart',goal.x,goal.y)]);
        const r={scene:s,plan:p,items,completed:false};
        records.set(map,r);
        if(items.length){
            for(const item of items)rewards?.mark(s,'abyss',item,p);
            s.estagio.sprites.push(...items);s.incluirInimigos();
        }
        return r;
    }
    function collect(s,item){const r=record(s);if(!r||r.completed||!r.items.includes(item))return false;r.completed=true;return true;}
    const reward=s=>{const r=record(s);return r&&r.plan.kind!=='abyss-passage'?{items:r.items,rect:r.plan.rect}:null;};
    const diagnostics=p=>({...(p.geometry?{geometry:{...p.geometry}}:{}),...(p.surfaceWidth?{surfaceWidth:p.surfaceWidth}:{})}); // tests and console only
    const status=s=>{const r=record(s);if(r?.plan.kind==='abyss-passage')return {kind:'abyss-passage',level:r.plan.level,...diagnostics(r.plan),rect:{...r.plan.rect},doors:r.plan.doors.map(d=>({...d})),reward:false};return r?{kind:'abyss',level:r.plan.level,...diagnostics(r.plan),completed:r.completed,goal:{...r.plan.goal},rect:{...r.plan.rect}}:null;};
    root.BMAdventureAbyssRuntime=Object.freeze({mount,collect,reward,status});
})(globalThis);
