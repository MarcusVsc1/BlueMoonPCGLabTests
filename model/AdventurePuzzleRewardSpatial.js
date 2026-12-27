/* Material delivery uses map tiles and world pixels, never puzzle-local coordinates. */
(function (root, factory) {
    const api=factory();
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BMAdventurePuzzleRewardSpatial=api;
})(globalThis,function () {
    'use strict';
    const tileSize=32, pickups=new WeakMap(), directions=[[1,0],[0,1],[-1,0],[0,-1]];
    const families=new Set(['sokoban','maze','mirrors','mimic','spikes','barriers','projectiles','abyss']);
    const supports=family=>families.has(family);
    const point=p=>Array.isArray(p)?{x:p[0],y:p[1]}:p;
    const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
    const tile=(pixel,size)=>valid(pixel)?{x:Math.floor(pixel.x/size),y:Math.floor(pixel.y/size)}:null;
    const center=(p,size)=>valid(p)?{x:(p.x+.5)*size,y:(p.y+.5)*size}:null;
    const rectCenter=(r,size)=>({x:(r.x+r.w/2)*size,y:(r.y+r.h/2)*size});
    const inside=(r,p)=>valid(p)&&p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
    const key=p=>`${p.x},${p.y}`;

    function region(family,p,size) {
        switch(family){
            case 'sokoban':
                return {rect:p.boardPlan.rect,entry:p.boardPlan.start,preferred:rectCenter(p.boardPlan.rect,size)};
            case 'maze':
                return {rect:p.rect,entry:p.entry,preferred:center(p.goal,size)};
            case 'abyss':
                return {rect:p.rect,entry:p.entry,preferred:center(p.goal,size)};
            case 'barriers':
                return {rect:p.rect,entry:p.candidate.door.inside,preferred:center(p.goal,size)};
            case 'projectiles':
                return {rect:p.rect,entry:p.candidate.door.inside,preferred:point(p.rewardPixel),walk:[0,2]};
            case 'mirrors':
                return {rect:p.rect,entry:p.candidate.door.inside,preferred:point(p.optical.worldLayout.rewardPixel)};
            case 'mimic':
                return {rect:p.rect,entry:point(p.layout.entrance),preferred:center(point(p.layout.reward),size)};
            case 'spikes': {
                const rect=p.rect;
                const route=(p.certificate.witness??p.certificate.route).map(pixel=>tile(pixel,size));
                const entry=route.find(cell=>inside(rect,cell));
                return {rect,entry,preferred:p.layout.rewardPixel,route,hazards:new Set(p.layout.spikes.map(key))};
            }
            default:return null;
        }
    }

    function reachable(area, floor) {
        const walkable=p=>inside(area.rect,p)&&floor(p);
        if(!walkable(area.entry))return [];
        const cells=[area.entry],seen=new Set([key(area.entry)]);
        for(let i=0;i<cells.length;i++){
            for(const [dx,dy] of directions){
                const p={x:cells[i].x+dx,y:cells[i].y+dy},id=key(p);
                if(!seen.has(id)&&walkable(p)){seen.add(id);cells.push(p);}
            }
        }
        return cells;
    }

    function choose(area, floor, size) {
        const {preferred}=area;
        const cell=tile(preferred,size);
        const connected=reachable(area,floor);
        // For timed hazards, preserve the agent's certified route. A fallback
        // must be reachable without entering another hazardous tile.
        const original=!area.hazards||area.route.every(p=>p&&floor(p));
        if(cell&&original&&connected.some(p=>key(p)===key(cell)))return {...preferred};
        const candidates=area.hazards?reachable(area,p=>floor(p)&&!area.hazards.has(key(p))):connected;
        const origin=cell??area.entry;
        const distance=p=>Math.abs(p.x-origin.x)+Math.abs(p.y-origin.y);
        candidates.sort((a,b)=>distance(a)-distance(b)||a.y-b.y||a.x-b.x);
        return candidates.length?center(candidates[0],size):null;
    }

    function planPosition(record,entry,{mechanism=false}={}) {
        if(!supports(entry?.family))return null;
        const area=region(entry.family,entry.plan,tileSize);
        // The native rune completion dissolves the board's internal walls and boxes.
        const matrix=entry.family==='sokoban'?record.matrix:record.permanentMatrix;
        const position=choose(area,({x,y})=>matrix[y]?.[x]===0,tileSize);
        // A substitute switch cannot fall back to an easy safe tile in a timed puzzle.
        if(mechanism&&area.hazards&&(!position||key(position)!==key(area.preferred)))return null;
        return position?{...position,cell:tile(position,tileSize)}:null;
    }
    const planSite=(record,entry)=>planPosition(record,entry)?.cell??null;

    function attach(scene,item,family,plan) {
        if(!item||!plan||!supports(family))return;
        pickups.set(item,{run:scene._bmAdventure,map:scene.map,area:region(family,plan,scene.map.SIZE||tileSize)});
    }

    function delivery(scene,item) {
        const ref=pickups.get(item);
        if(!ref||ref.run!==scene._bmAdventure||ref.map!==scene.map)return null;
        return ref.position??=resolveArea(scene,ref.area);
    }

    function resolveArea(scene,area) {
        const size=scene.map.SIZE||tileSize;
        const position=choose(area,({x,y})=>(area.walk??[0]).includes(scene.map.cells[x]?.[y]?.tipo),size);
        if(!position)return null;
        return Object.freeze({...position,cell:Object.freeze(tile(position,size))});
    }

    function resolve(scene,family,plan) {
        return resolveArea(scene,region(family,plan,scene.map.SIZE||tileSize));
    }

    function place(scene,item) {
        if(!pickups.has(item))return;
        const position=delivery(scene,item);
        if(!position)throw Error('Recompensa de puzzle sem ponto interno acessível');
        item.x=position.x;item.y=position.y;
    }

    return Object.freeze({supports,planSite,planPosition,attach,place,delivery,resolve});
});
