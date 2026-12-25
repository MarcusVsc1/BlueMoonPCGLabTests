/* Mounts a published tiroE plan on the native projectile dungeon runtime. */
(function(root){
    'use strict';
    const records=new WeakMap();
    const record=s=>s?._bmAdventure&&s.map?records.get(s.map)??null:null;
    const tileOf=e=>({x:Math.floor(e.x/32),y:Math.floor(e.y/32)});
    // Passage guards leave the roster at mount and return at the native entry trigger.
    function reserve(s,cells){
        const out=[];
        for(const c of cells){
            const lists=[s.spritesE,s.estagio.sprites];
            const e=lists.flat().find(e=>e?.props?.tipo==='npc'&&e.vidas>0&&!out.includes(e)&&tileOf(e).x===c.x&&tileOf(e).y===c.y);
            if(!e)continue;
            for(const list of lists)for(let i=list.length-1;i>=0;i--)if(list[i]===e)list.splice(i,1);
            e._bmReservedKind=c.kind;out.push(e);
        }
        return out;
    }
    function mount(s,p,C,SpriteClass,SceneClass){
        if(!s?._bmAdventure||!s.map||p?.status!=='planned'||p.mapId!==s._bmAdventure.mapIndex)throw Error('Plano de disparadores incompatível');
        if(records.has(s.map))return records.get(s.map);
        const R=root.BMProjectileDungeonRuntime,map=s.map,stage=s.estagio,run=s._bmAdventure,passage=p.kind==='projectiles-passage';
        const r={scene:s,map,plan:p,items:[],dormant:[],completed:false,released:false};
        R.install(SceneClass,C);
        // Drops leftovers from another Partida; states of this one survive.
        root.BMHostileProjectileLab.dungeonHooks.reset(s);
        r.state=R.mount(s,map,p.info,p.native,null,C,SpriteClass,{externalReward:true,stageIndex:s.stageIndex,
            expected:(x,y)=>p.matrix[y][x],persist:scene=>!r.released&&scene._bmAdventure===run,
            guard:g=>{
                const i=r.dormant.findIndex(e=>e._bmReservedKind===g.type);if(i<0)return null;
                const [e]=r.dormant.splice(i,1);e.x=g.x*32+16;e.y=g.y*32+16;e.vx=e.vy=0;C.sync(e,map);return e;
            }});
        // 15E.4E.2: the holes of this puzzle fall like every other Adventure pit.
        for(const t of p.native.tiles)if(t.tipo===8)PitFallSystem.markPit(map.cells[t.x][t.y]);
        if(p.native.tiles.some(t=>t.tipo===8))PitFallSystem.enableMap(map);
        records.set(map,r);
        r.dormant=reserve(s,p.reserved??[]);
        // No internal enemies: keep the roster out, while the puzzle's own shots still hurt.
        if(!passage||p.level===1){
            const door=passage?null:p.candidate.door;
            root.BMAdventurePuzzleCombatIsolation.register(map,passage?{rect:p.rect,doors:p.doors,kind:'projectiles'}
                :{rect:p.rect,door,outside:door.outside,kind:'projectiles'});
        }
        if(passage)return r;
        const rewards=root.BMAdventureFunctionalRewardRuntime,{x,y}=p.goal;
        if(!rewards?.replaces(s,'projectiles'))
            r.items=root.BMAdventureRewardRuntime?.createPuzzleItems(s,'projectiles',x,y,p.level)??[s.gamer.criarPoder('heart',x,y)];
        if(r.items.length){
            for(const item of r.items){
                item.x+=p.rewardPixel.x-(x*32+16);item.y+=p.rewardPixel.y-(y*32+16);
                rewards?.mark(s,'projectiles',item,p);
            }
            stage.sprites.push(...r.items);s.incluirInimigos();
        }
        return r;
    }
    function collect(s,item){const r=record(s);if(!r||r.completed||!r.items.includes(item))return false;r.completed=true;return true;}
    const pending=s=>record(s)?.dormant.length??0;
    function clearMap(map){const r=map&&records.get(map);if(r)r.released=true;}
    const reward=s=>{const r=record(s);return r?{items:r.items,rect:r.plan.rect}:null;};
    function status(s){
        const r=record(s);
        return r?{kind:r.plan.kind,level:r.plan.level,mode:r.plan.native.mode,rect:{...r.plan.rect},completed:r.completed,
            dormant:r.dormant.length,...(r.plan.goal?{goal:{...r.plan.goal}}:{})}:null;
    }
    root.BMAdventureProjectileRuntime=Object.freeze({mount,collect,pending,clearMap,reward,status});
})(globalThis);
