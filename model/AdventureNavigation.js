/* Live terrain navigation for Adventure. Grid remains the sole terrain authority.
 * A snapshot is a derived, immutable view for cardinal ground navigation, not a
 * collision replacement. Occupancy, actor capabilities and hazard costs are separate. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory;
    else root.BMAdventureNavigation=factory({
        tile:(map,x,y)=>CollisionSystem.tile(map,x,y),
        solid:(map,x,y,actor)=>CollisionSystem.solid(map,x,y,actor),
        isolation:map=>root.BMAdventurePuzzleCombatIsolation?.regionForMap(map)??null,
        blocked:(region,x,y)=>root.BMAdventurePuzzleCombatIsolation?.containsCell(region,x,y)??false
    });
})(globalThis,function(adapter){
    'use strict';
    const {tile,solid}=adapter;
    if(typeof tile!=='function'||typeof solid!=='function')throw Error('Adaptador de colisão obrigatório');
    const snapshots=new WeakMap(), hostileViews=new WeakMap();
    // Safe ground routes exclude falls even if the player can physically fall.
    // Ethereal follows the native ignisFatuus atravessa=1; projectile follows
    // the exemptions of magic in CollisionSystem.moveProjectile (holes, open gap), not actor motion.
    const actor=(atravessa,tipo)=>Object.freeze({atravessa,props:Object.freeze({tipo})});
    const profiles=Object.freeze({ground:actor(0,'npc'),'hostile-ground':actor(0,'npc'),lyra:actor(0,'pc'),ethereal:actor(1,'npc'),projectile:actor(0,'tiro')});
    function profileActor(profile){if(!Object.hasOwn(profiles,profile))throw Error('Perfil de navegação inválido: '+profile);return profiles[profile];}
    function dimensions(map){
        if(!map||!Number.isInteger(map.COLUMNS)||map.COLUMNS<=0||!Number.isInteger(map.LINES)||map.LINES<=0||!Array.isArray(map.cells))throw Error('Grid vivo inválido');
        return {columns:map.COLUMNS,lines:map.LINES};
    }
    function walkable(map,x,y,profile='ground'){
        const actor=profileActor(profile);
        if(profile==='hostile-ground')return walkable(map,x,y,'ground')&&!adapter.blocked?.(adapter.isolation?.(map)??null,x,y);
        if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=map?.COLUMNS||y>=map?.LINES)return false;
        const t=tile(map,x,y),kind=Number(t?.tipo);
        // Structural voids and pits are not safe destinations. Lava is still
        // traversable according to collision; its cost is deliberately not modeled here.
        if(!t||t.tipo==null||!Number.isFinite(kind))return false;
        if(profile==='projectile'&&[-1,8,9,15].includes(kind))return true;
        if((profile==='ground'||profile==='lyra')&&(kind<0||kind===8||kind===9))return false;
        return !solid(map,x,y,actor);
    }
    // The ordinary terrain snapshot remains authoritative for terrain. The
    // hostile projection depends on both terrain identity and region identity.
    // Register/complete can invalidate the latter even without a terrain edit.
    function hostileSnapshot(map){
        const base=snapshot(map,'ground'),region=adapter.isolation?.(map)??null,old=hostileViews.get(map);
        if(old?.base===base&&old.region===region)return old.view;
        const matrix=region?Object.freeze(base.matrix.map((row,y)=>Object.freeze(row.map((v,x)=>v===0&&adapter.blocked?.(region,x,y)?6:v)))):base.matrix;
        const view=Object.freeze({columns:base.columns,lines:base.lines,profile:'hostile-ground',revision:(old?.view.revision??-1)+1,matrix});
        hostileViews.set(map,{base,region,view});return view;
    }
    function snapshot(map,profile='ground'){
        profileActor(profile);
        if(profile==='hostile-ground')return hostileSnapshot(map);
        const {columns,lines}=dimensions(map);let byProfile=snapshots.get(map);
        if(!byProfile){byProfile=new Map();snapshots.set(map,byProfile);}
        const previous=byProfile.get(profile);
        // Legacy puzzles can write cells[x][y].tipo directly. Scan on demand so
        // those writes and replacement cells cannot bypass revision tracking.
        // No per-frame observer, setter/proxy or mutation of Grid is installed.
        let changed=!previous||previous.columns!==columns||previous.lines!==lines;
        const matrix=Array.from({length:lines},(_,y)=>Array.from({length:columns},(_,x)=>{
            const value=walkable(map,x,y,profile)?0:6;
            if(previous?.matrix[y]?.[x]!==value)changed=true;
            return value;
        }));
        if(!changed)return previous;
        const view=Object.freeze({columns,lines,profile,revision:(previous?.revision??-1)+1,matrix:Object.freeze(matrix.map(Object.freeze))});
        byProfile.set(profile,view);
        return view;
    }
    return Object.freeze({snapshot,walkable,profiles:Object.freeze(Object.keys(profiles))});
});
