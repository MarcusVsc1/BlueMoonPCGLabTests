/* Mounts the planned arena on an Adventure map. Sealing, spawning and victory are the native CombatArena. */
(function(root){
'use strict';
const records=new WeakMap(),TILE=Object.freeze({x:192,y:672,size:48});
const record=s=>s?._bmAdventure&&s.map?records.get(s.map)??null:null;
function mount(s,plan){
    if(!s?._bmAdventure||!s.map||plan?.mapId!==s._bmAdventure.mapIndex||records.has(s.map))return false;
    const map=s.map,{rect,door}=plan;
    for(const c of plan.changes)map.cells[c.x][c.y].tipo=c.tipo;
    // A natural chamber tells its own cells, its accesses, where enemies may be born and where the reward goes; a room with one door has them by its shape.
    const tiles=[];if(plan.cells)tiles.push(...plan.cells);else for(let x=rect.x;x<rect.x+rect.w;x++)for(let y=rect.y;y<rect.y+rect.h;y++)tiles.push({x,y});
    const cells=new Set(tiles.map(CombatArena.key));
    const spawnCells=plan.spawnCells??tiles.filter(c=>CombatArena.around(c).every(p=>cells.has(CombatArena.key(p)))&&Math.hypot(c.x-door.x,c.y-door.y)>=2);
    const r={map,plan,items:null};
    const arena={map,cells,gates:(plan.gates??[door]).map(g=>({...g})),spawnCells,state:'ready',saved:[],members:new Set(),markers:[],
        specs:plan.enemies.map((enemy,i)=>({type:enemy.kind,enemy,direction:i%4,preferred:spawnCells[Math.floor((i+.5)*spawnCells.length/plan.enemies.length)]})),
        adventure:{
            create(scene,spec,p){const e=BMAdventureCombat.createEnemy(scene,{...spec.enemy,x:p.x,y:p.y});e.provocou=true;e.direcao=spec.direction;return e;},
            cleared(scene){
                if(r.items)return;
                // Center of the room; the next cell if Lyra is standing on it.
                const center=plan.reward??{x:rect.x+(rect.w>>1),y:rect.y+(rect.h>>1)};
                const at=[center,...CombatArena.around(center)].find(c=>!CombatArena.overlapsTile(scene.pc,c,32))??center;
                r.items=BMAdventureRewardRuntime.createPuzzleItems(scene,'arena',at.x,at.y);
                scene.estagio.sprites.push(...r.items);scene.incluirInimigos();
            }
        }};
    r.arena=arena;
    map._bmAdventureArena=true;map._bmCombatArenas=[arena];
    records.set(map,r);
    return true;
}
const reward=s=>{const r=record(s);return r?.items?{items:r.items,rect:r.plan.rect}:null;};
// Ornamental floor under the whole room: looks only, the tiles stay plain floor.
function draw(s){
    const r=record(s);if(!r||!s.ctx||r.plan.natural)return false; // the floor of a natural chamber is part of its picture
    const img=s.assets.img('adventureSpikeFloor');
    if(!img||img.complete===false||img.naturalWidth<TILE.x+TILE.size||img.naturalHeight<TILE.y+TILE.size)return false;
    const c=s.ctx,{rect}=r.plan;c.save();
    try{
        c.imageSmoothingEnabled=false;
        for(let x=rect.x;x<rect.x+rect.w;x++)for(let y=rect.y;y<rect.y+rect.h;y++)
            c.drawImage(img,TILE.x,TILE.y,TILE.size,TILE.size,x*32-s.cameraX,y*32-s.cameraY,32,32);
    }finally{c.restore();}
    return true;
}
function status(s){const r=record(s);return r?{state:r.arena.state,members:r.arena.members.size,rect:{...r.plan.rect},door:{...r.plan.door},rewarded:!!r.items}:null;}
root.BMAdventureArenaRuntime=Object.freeze({TILE,mount,reward,draw,status});
})(globalThis);
