'use strict';
// 15B.3: natural publication, native mount and damage, revisit, rewards, budgeted guards and sync/Worker equality.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const loadGame=require('../core/game-loader').createLoader(root,{preparation:'current'});
const {workerPlan}=require('./barrier-phase-plan.test');
const query='bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync';
const directed=level=>`&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}`;

function play(seed,{family,level=1,binding=null}){
    const context=loadGame(seed,12,false,query+(level>1?directed(level):''));
    Object.assign(context,{assert,family,level,binding});
    const out=vm.runInContext(`(()=>{
        const s=cena1,M=BMAdventureMode,C=CollisionSystem,A=BMAdventureProjectileRuntime,N=BMProjectileDungeonRuntime;
        const material=BMAdventurePhaseMaterialization;let pkg,cfg;
        globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(p,c,...r){pkg=p;cfg=c;return material.prepareLocal(p,c,...r);}};
        M.start(s);BMTestEnterDungeon(s);
        const entry=pkg.puzzles.registry.entries.find(e=>e.family===family);
        assert(entry,'family not drawn');
        const p=entry.plan,passage=family==='projectiles-passage';
        assert.equal(entry.level,level);
        assert.equal(pkg.puzzles.registry.entries.filter(e=>e.family.startsWith('projectiles')).length,1);
        if(binding)assert.equal(BMAdventureFunctionalDependencies.bindings(pkg).find(b=>b.sourceId===entry.id)?.kind,binding);

        const pos=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
        const roster=pkg.maps.find(m=>m.mapId===entry.mapId).encounter.enemies.length;
        const hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>BMAdventureMapContracts.hostile(e)&&!s.toRemove.includes(e));
        function go(target){
            for(const e of hostiles())e.vidas=0;
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            pos((x+.5)*32,(s.map.cells[x].findIndex((_,j)=>far(x,j))+.5)*32);M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s),'portal '+target+' '+JSON.stringify(portal));for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        const route=[];for(let n=entry.mapId;n!==from;n=prev.get(n))route.unshift(n);
        route.forEach(go);

        const status=()=>N.allStatus(s)[0];
        assert(status()?.ready,'mounted on the Adventure stage');
        const tiles=()=>p.native.tiles.map(t=>s.map.cells[t.x][t.y].tipo).join('');
        const published=p.native.tiles.map(t=>t.tipo).join('');
        assert.equal(tiles(),published);
        assert.equal(hostiles().length,roster-A.status(s).dormant,'no extra enemy');
        assert.equal(A.status(s).dormant,passage?[0,1,2,2][level-1]:0);

        // Emitters walkable from each port to the certified anchors (timing itself is the native certificate).
        const walk=(x,y)=>[0,2].includes(s.map.cells[x]?.[y]?.tipo)&&!p.native.emitters.some(e=>e.x===x&&e.y===y);
        const tile=a=>[Math.floor(a.x/32),Math.floor(a.y/32)];
        const reach=start=>{const q=[start],seen=new Set([start+'']);for(const [x,y] of q)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[x+dx,y+dy];if(walk(...n)&&!seen.has(n+'')){seen.add(n+'');q.push(n);}}return seen;};
        const doors=passage?p.doors:[p.candidate.door],area=reach([doors[0].x,doors[0].y]);
        for(const a of p.native.anchors)assert(area.has(tile(a)+''),'anchor '+a.id);
        for(const d of doors)assert(area.has([d.x,d.y]+''),'door');

        // Real emission and damage inside the region, with the isolation (when present) active.
        const lane=p.native.emitters[0],dir=[[0,1],[-1,0],[1,0],[0,-1]][lane.direction];
        const spot=[1,2,3].map(k=>[lane.x+dir[0]*k,lane.y+dir[1]*k]).find(c=>walk(...c))??[lane.x+dir[0],lane.y+dir[1]];
        const home=tile(p.native.anchors.find(a=>a.id==='B'));
        pos((spot[0]+.5)*32,(spot[1]+.5)*32);
        s.pc.vidas=s.pc.maxVidas=999;s.pc.imune=0;const before=status().shots;let hurt=false;
        for(let i=0;i<900&&!hurt;i++){
            pos((spot[0]+.5)*32,(spot[1]+.5)*32);const hp=s.pc.vidas;
            s.mover(1/60);s.checaColisao(1/60);s.removeSprites();s.pc.imune=Math.max(0,s.pc.imune-1/60);
            hurt=s.pc.vidas<hp;
        }
        assert(status().shots>before,'shots');assert(hurt,'damage inside the region');
        pos((doors[0].x+.5)*32,(doors[0].y+.5)*32);

        let guards=0;
        if(passage&&level>1){
            const l=p.native.anchors.find(a=>a.id==='A');pos(l.x,l.y);s.mover(1/60);
            assert.equal(A.status(s).dormant,0,'guards entered');
            const g=status().passageGuards;guards=g.guards.length;
            assert.equal(guards,[0,1,2,2][level-1]);assert.equal(hostiles().length,roster,'same roster');
        }
        let collected=false;
        const items=passage?[]:s.estagio.sprites.filter(o=>Math.abs(o.x-p.rewardPixel.x)<1&&Math.abs(o.y-p.rewardPixel.y)<1);
        if(binding==='boots'){
            const released=BMAdventureFunctionalRewardRuntime.status(s);
            assert(released.released&&released.family==='projectiles','boots released');assert.equal(items.length,0,'no second reward');
        }else if(!passage){
            assert(items.length>0,'reward at native position');
            const item=items[0];pos(item.x,item.y);
            if(binding==='key'){assert(s.inventory.collect(s,item),'key');collected=true;}
            else if(!binding){
                if(item.props.skillRewardId){s.checaColisao(1/60);BMTestClaimPuzzleSkill(s,item);}
                else for(let i=0;i<3&&!A.status(s).completed;i++){s.pc.vidas=Math.max(1,s.pc.vidas-1);s.checaColisao(1/60);s.removeSprites();}
                collected=A.status(s).completed;assert(collected,'pickup '+JSON.stringify(item.props));
            }
        }
        const snapshot=()=>JSON.stringify([tiles(),A.status(s),s.estagio.sprites.filter(o=>items.includes(o)).length,hostiles().filter(e=>e.props?.bmProjectileGuard).length]);
        const state=status(),kept=hostiles().filter(e=>e.props?.bmProjectileGuard),after=snapshot();
        pos((doors[0].x+.5)*32,(doors[0].y+.5)*32);
        const back=prev.get(entry.mapId);
        go(back);assert.equal(N.allStatus(s).filter(x=>x.ready).length,0,'inactive away');
        for(const e of kept)e.vidas=e.maxVidas;
        go(entry.mapId);
        assert(status()?.ready);assert.equal(N.allStatus(s).length,1);assert.equal(status().level,state.level);
        assert.equal(snapshot(),after,'revisit');
        const clock=status().clock;pos((doors[0].x+.5)*32,(doors[0].y+.5)*32);s.mover(1/60);assert(status().clock>clock,'still firing after return');
        return {pkg:JSON.stringify(pkg),cfg:JSON.stringify(cfg),map:entry.mapId+1,mode:p.native.mode,guards,collected};
    })()`,context,{timeout:300000});
    assert.equal(workerPlan(JSON.parse(out.cfg)),out.pkg,'sync/Worker');
    return {seed,family,level,binding,map:out.map,mode:out.mode,guards:out.guards,collected:out.collected,syncWorker:true};
}
// 15I.2B: walls reserve their depth before planning; seeds 6, 1 and 148 replaced by 22, 13 and 157 (N1, same bindings).
if(require.main===module)for(const [seed,options] of [
    [22,{family:'projectiles'}],[13,{family:'projectiles-passage'}],
    [112,{family:'projectiles',binding:'key'}],[157,{family:'projectiles',binding:'boots'}],
    [1,{family:'projectiles-passage',level:2}],[23,{family:'projectiles-passage',level:3}]
])console.log(JSON.stringify(play(seed,options)));
module.exports={play};
