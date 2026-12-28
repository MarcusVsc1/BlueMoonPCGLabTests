'use strict';
// 15B.2: natural publication, native runtime, budgeted inner enemies and sync/Worker equality.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const {pinPreProjectileFamilies:pin}=require('../core/adventure-flow');
const loadGame=require('../core/game-loader').createLoader(root,{preparation:'current',oldLavaWeight:true});
const query='bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync';

// Same scripts, same order as the real Worker: a missing dependency fails here.
function workerPlan(cfg,after=()=>{},oldLavaWeight=false){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){
        const file=path.join(root,'model',url.split('?')[0]);
        const code=fs.readFileSync(file,'utf8');vm.runInContext(oldLavaWeight?code.replace('?.1:1','?1:1'):code,c,{filename:file}); // match the caller's loader
    }};
    c.importScripts('AdventurePlanningWorker.js');
    after(c);
    c.input=JSON.stringify(cfg);
    return vm.runInContext(`(()=>{const cfg=JSON.parse(input),deps=BMAdventurePuzzleNative.dependencies();
        return JSON.stringify(BMAdventurePhasePuzzles.planPhase(cfg,deps));})()`,c,{timeout:120000});
}

function play(seed,family){
    const context=pin(loadGame(seed,12,false,query));
    context.assert=assert;
    context.family=family;
    const out=vm.runInContext(`(()=>{
        const s=cena1,M=BMAdventureMode,C=CollisionSystem,R=BarrierPuzzleRuntime,P=BMAdventurePlanningProtocol;
        const material=BMAdventurePhaseMaterialization,planner=BMAdventureBarrierPlan;
        let pkg,cfg,inputs;
        globalThis.BMAdventureBarrierPlan={create(o){const r=planner.create(o);if(r.status==='planned')inputs=o;return r;}};
        globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(plan,config,...rest){pkg=plan;cfg=config;return material.prepareLocal(plan,config,...rest);}};
        M.start(s);BMTestEnterDungeon(s);
        const entry=pkg.puzzles.registry.entries.find(e=>e.family===family);
        assert(entry,'family not drawn');
        const p=entry.plan,passage=family==='barriers-passage';
        assert.equal(entry.level,1);
        assert.equal(pkg.puzzles.registry.entries.filter(e=>e.family.startsWith('barriers')).length,1);
        const opportunities=()=>bmAdventureRewards().opportunities.filter(r=>r.source===entry.id);
        assert.equal(opportunities().length,passage?0:1);

        const pos=(x,y)=>{s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        function go(target){
            for(const e of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(e))e.vidas=0;
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            pos(x,s.map.cells[x].findIndex((_,j)=>far(x,j)));M.stepPhase(s);
            assert(portal?.open,'portal '+target);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s));for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        // Walk the phase graph to the puzzle map.
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){
            const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;
            if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}
        }
        const route=[];for(let n=entry.mapId;n!==from;n=prev.get(n))route.unshift(n);
        route.forEach(go);

        const region=()=>R.regions(s.map)[0],r=region();
        assert(r&&r.native&&r.stageIndex===s.stageIndex);
        assert.equal(s.spritesE.filter(e=>{const x=Math.floor(e.x/32)-p.rect.x,y=Math.floor(e.y/32)-p.rect.y;return x>=0&&y>=0&&x<p.rect.w&&y<p.rect.h;}).length,0);
        const items=passage?[]:s.estagio.sprites.filter(o=>Math.floor(o.x/32)===p.goal.x&&Math.floor(o.y/32)===p.goal.y);
        if(!passage)assert(items.length>0,'reward at goal');

        // Closed gates are solid for Lyra, and every certified solution replays on the live region.
        const solved=BarrierPuzzleSolver.solve(p.layout);
        assert(solved.certified);
        const closed=p.layout.barriers.find(b=>r.state.mask&(1<<b[2]));
        if(closed)assert(C.solid(s.map,p.rect.x+closed[0],p.rect.y+closed[1],s.pc));
        const [sx,sy]=p.layout.terminals[0];pos(p.rect.x+sx,p.rect.y+sy);
        // 15E.4A.3: no isolation. Enemies use the board; only walls and closed barriers stop them.
        assert.equal(BMAdventurePuzzleCombatIsolation.region(s),null);
        const npc={x:s.pc.x,y:s.pc.y,w:12,h:12,props:{tipo:'npc'},scene:s,atravessa:0};
        assert(!CollisionSystem.blocksMovement?.(npc,s.map,p.rect.x+sx,p.rect.y+sy));
        assert(!C.solid(s.map,p.rect.x+sx,p.rect.y+sy,npc),'terminal is open to enemies');
        if(closed)assert(C.solid(s.map,p.rect.x+closed[0],p.rect.y+closed[1],npc),'closed gate blocks enemies');
        const openGate=p.layout.barriers.find(b=>!(r.state.mask&(1<<b[2])));
        if(openGate)assert(!C.solid(s.map,p.rect.x+openGate[0],p.rect.y+openGate[1],npc),'open gate is passable');
        assert(!BMAdventurePuzzleCombatIsolation.inside(s),'Lyra fights normally inside');
        // A native enemy chasing from a neighbouring free cell closes in on Lyra inside the board.
        {
            const chase=s.gamer.criarInimigo('caveira',p.rect.x+sx,p.rect.y+sy);
            const spot=[[2,0],[-2,0],[0,2],[0,-2],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[sx+dx,sy+dy])
                .find(([x,y])=>x>=0&&y>=0&&x<p.rect.w&&y<p.rect.h&&[[x,y],[(x+sx)/2|0,(y+sy)/2|0]].every(([u,v])=>!C.solid(s.map,p.rect.x+u,p.rect.y+v,npc)));
            assert(spot,'free cell next to the terminal');
            Object.assign(chase,{x:(p.rect.x+spot[0]+.5)*32,y:(p.rect.y+spot[1]+.5)*32,provocou:true});
            s.adicionar(chase);s.incluirInimigos?.();
            const before=Math.hypot(chase.x-s.pc.x,chase.y-s.pc.y),kept=s.spritesE,lives=s.pc.vidas;
            s.spritesE=[chase];let closest=before;
            for(let i=0;i<120;i++){s.pc.vidas=lives;if(s.bmEnemyShouldAct(chase))chase.comportar();s.mover(1/60);closest=Math.min(closest,Math.hypot(chase.x-s.pc.x,chase.y-s.pc.y));}
            assert(closest<before-8,'enemy approaches inside the board '+[before,closest,chase.x,chase.y,s.pc.x,s.pc.y]);
            s.spritesE=kept.filter(e=>e!==chase);s.estagio.sprites=s.estagio.sprites.filter(e=>e!==chase);
        }
        function swing(){
            const x=s.pc.x,y=s.pc.y,actions=r.state.actions;
            for(const dx of [0,-8,8,-10,10])for(const dy of [0,-8,8,-10,10])for(let d=0;d<4;d++){
                Object.assign(s.pc,{x:x+dx,y:y+dy});
                if(C.solid(s.map,Math.floor(s.pc.x/32),Math.floor(s.pc.y/32),s.pc))continue;
                const sword=new Sprite({x:s.pc.x,y:s.pc.y,imagem:'object',direcao:d,w:12,h:12,imgX:3,imgY:1,props:{tipo:'tiro',modelo:'espada'},pc:s.pc});
                sword.scene=s;BMAdventurePuzzleCombatIsolation.tagSword(s,sword);C.sword(sword,1/60);
                if(r.state.actions>actions)return true;
            }
            return false;
        }
        let swung=false;
        for(const step of solved.directions[0].solution)if(step.action==='toggle'){
            pos(p.rect.x+step.from.x,p.rect.y+step.from.y);
            if(swung)assert(R.toggle(r,step.switchId,C),'toggle');
            else{assert(swing(),'sword activation');swung=true;pos(p.rect.x+step.from.x,p.rect.y+step.from.y);}
        }
        const mask=r.state.mask;
        let completed=false;
        if(!passage){
            pos(p.goal.x,p.goal.y);
            const item=items[0];
            if(item.props.skillRewardId){s.checaColisao(1/60);BMTestClaimPuzzleSkill(s,item);}
            else for(let i=0;i<3&&!r.state.primaryCompleted;i++){s.pc.vidas=Math.max(1,s.pc.vidas-1);s.checaColisao(1/60);s.removeSprites();}
            completed=r.state.primaryCompleted;
            assert(completed,'completion on pickup '+JSON.stringify(item.props));
            assert(p.layout.barriers.every(b=>!C.solid(s.map,p.rect.x+b[0],p.rect.y+b[1],s.pc)));
        }
        const back=prev.get(entry.mapId),after=JSON.stringify([r.state.mask,r.state.primaryCompleted]);
        // Leave from a portal-free cell and come back: same region, same state.
        go(back);go(entry.mapId);
        assert.strictEqual(region(),r);
        assert.equal(JSON.stringify([r.state.mask,r.state.primaryCompleted]),after);
        assert.equal(R.regions(s.map).length,1);

        // N2-N4: inner enemies come out of the same map roster.
        const levels=[];
        for(const level of [2,3,4]){
            const directed=planner.create({...inputs,level,maxChecks:8});
            if(directed.status!=='planned'){levels.push([level,directed.reason]);continue;}
            const map=inputs.maps.find(m=>m.id===directed.mapId),options=inputs.optionsFor(map);
            const base=BMAdventureContentPlacement.plan(directed.matrix,{...options,fields:BMAdventureInfluence.structural(directed.matrix,options.sources),excludedCells:directed.excludedCells});
            const q=directed.rect,inside=e=>e.x>=q.x&&e.x<q.x+q.w&&e.y>=q.y&&e.y<q.y+q.h;
            const roster=a=>JSON.stringify(a.map(e=>[e.kind,e.slot,e.cost,e.xp]));
            assert.equal(roster(directed.placement.enemies),roster(base.enemies));
            assert.equal(directed.placement.enemies.filter(inside).length,level===2?1:2);
            levels.push([level,'planned']);
        }
        return {pkg:JSON.stringify(pkg),cfg:JSON.parse(JSON.stringify(cfg)),mapId:entry.mapId,rect:p.rect,completed,mask,levels};
    })()`,context,{timeout:300000});
    assert.equal(workerPlan(out.cfg,pin,true),out.pkg,'sync/Worker');
    return {seed,family,mapId:out.mapId,map:out.mapId+1,completed:out.completed,levels:JSON.parse(JSON.stringify(out.levels)),syncWorker:true};
}
// Natural functional bindings: the key is taken only from legal floor and completes the puzzle; boots stay offered.
function functional(seed,kind,extra=''){
    const context=pin(loadGame(seed,12,false,query+extra));
    Object.assign(context,{assert,kind});
    const result=vm.runInContext(`(()=>{
        const s=cena1,M=BMAdventureMode,C=CollisionSystem,material=BMAdventurePhaseMaterialization;
        let pkg,cfg;globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(p,c,...r){pkg=p;cfg=c;return material.prepareLocal(p,c,...r);}};
        M.start(s);BMTestEnterDungeon(s);
        const entry=pkg.puzzles.registry.entries.find(e=>e.family==='barriers'),p=entry.plan;
        globalThis.published={pkg:JSON.stringify(pkg),cfg:JSON.stringify(cfg)};
        const binding=BMAdventureFunctionalDependencies.bindings(pkg).find(b=>b.sourceId===entry.id);
        assert.equal(binding?.kind,kind);
        // Mount the real plan on the current scene, moved to its map.
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
        const route=[];for(let n=entry.mapId;n!==from;n=prev.get(n))route.unshift(n);
        const pos=(x,y)=>{s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        for(const target of route){
            for(const e of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(e))e.vidas=0;
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            pos(x,s.map.cells[x].findIndex((_,j)=>far(x,j)));M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s),'portal '+target);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        const r=BarrierPuzzleRuntime.regions(s.map)[0],status=BMAdventureFunctionalRewardRuntime.status(s);
        assert(r&&status.released&&status.family==='barriers');
        const category={key:'key',boots:'equipment',lever:'mechanism'}[kind];
        assert(bmAdventureRewards().opportunities.filter(o=>o.source===entry.id).every(o=>o.category===category));
        if(kind!=='key')return {seed:${seed},mapId:entry.mapId,kind,released:true};
        const key=s.estagio.sprites.find(o=>o._bmAdventureKeyDoorKey);
        assert(key&&Math.floor(key.x/32)===p.goal.x&&Math.floor(key.y/32)===p.goal.y);
        pos(p.goal.x+3,p.goal.y);assert.equal(s.inventory.collect(s,key),false,'remote pickup');
        pos(p.goal.x,p.goal.y);assert(s.inventory.collect(s,key));assert(r.state.primaryCompleted);assert.equal(BMAdventurePuzzleCombatIsolation.region(s),null);
        return {seed:${seed},mapId:entry.mapId,kind,released:true,completed:true};
    })()`,context,{timeout:300000});
    assert.equal(workerPlan(JSON.parse(context.published.cfg),pin,true),context.published.pkg,'sync/Worker');
    return {...JSON.parse(JSON.stringify(result)),syncWorker:true};
}
// 15H.4A: the X left the natural draw; seed 9 now holds a potion in a chest.
// 15I.2B: walls reserve their depth before planning; seeds 27, 8 and 27 (lever) replaced by 7, 45 and 40.
if(require.main===module)console.log(JSON.stringify([play(7,'barriers'),play(45,'barriers-passage'),functional(40,'key'),functional(109,'boots'),
    functional(40,'lever','&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLever=reward-local-barriers'),
    functional(2,'lever','&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLava=reward-lever-barriers')],null,2));
module.exports={play,functional,workerPlan};
