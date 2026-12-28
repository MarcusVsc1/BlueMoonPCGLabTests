'use strict';
// 15F.3: directed passage abyss. Lyra moves by the real input and frame loop; only travel between maps is staged.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),{start}=require('./abyss-corner.test.js');
const query='bmAdventurePlanning=sync&bmAdventureAbyss=passage';
function workerPlan(cfg){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){const file=path.join(root,'model',url.split('?')[0]);vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});}};
    c.importScripts('AdventurePlanningWorker.js');c.input=JSON.stringify(cfg);
    return vm.runInContext('JSON.stringify(BMAdventurePhasePuzzles.planPhase(JSON.parse(input),BMAdventurePuzzleNative.dependencies()))',c,{timeout:300000});
}
function play(seed,search=query){
    const {c,pkg,cfg}=start(seed,search),entry=pkg.puzzles.registry.entries.find(e=>e.family==='abyss-passage');
    if(!entry)return null;
    // Directed: N1 unless a geometric level is asked. Natural (15H.5): N1 or N2, each with its own surface.
    if(cfg.abyss)assert.equal(entry.level,cfg.abyssBand??1);else{assert([1,2].includes(entry.level));assert.equal(entry.plan.surfaceWidth,{1:32,2:24}[entry.level]);}assert.equal(entry.model,'passage');if(cfg.abyss){assert.equal(entry.slot,1);assert.equal(cfg.abyss,'passage');}
    assert.equal(workerPlan(cfg),JSON.stringify(pkg),`seed ${seed}: sync/Worker`);
    assert(c.BMAdventurePlanningProtocol.validatePackage(pkg,cfg,0));
    // A route with a shortcut or a filled pit must be refused.
    const tampered=JSON.parse(JSON.stringify(pkg)),t=tampered.puzzles.registry.entries.find(e=>e.family==='abyss-passage').plan;
    const map=tampered.maps.find(m=>m.mapId===t.mapId);map.descriptor.abyssGeometry=t;t.route.splice(2,1);
    assert.throws(()=>c.BMAdventurePhaseTopology.validateRegistry(tampered.graph,tampered.maps,tampered.puzzles.registry.entries),/abyss passage|certificate/);
    Object.assign(c,{assert,pkg,entry});
    return vm.runInContext(`(()=>{
        const C=CollisionSystem,M=BMAdventureMode,A=BMAdventureAbyssRuntime,p=entry.plan,id=entry.mapId,[doorA,doorB]=p.doors;
        const cellOf=o=>({x:Math.floor(o.x/32),y:Math.floor(o.y/32)}),same=(a,b)=>a.x===b.x&&a.y===b.y;
        const tile=q=>s.map.cells[q.x]?.[q.y],dirs=[[1,0],[-1,0],[0,1],[0,-1]];
        const place=(x,y)=>{s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        const hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>BMAdventureMapContracts.hostile(e)&&!s.toRemove.includes(e));
        const release=()=>['esquerda','direita','cima','baixo'].forEach(k=>input.comandos[k].valor=0);
        const frame=()=>{s.pc.imune=9;s.passo(1/60);};
        const settle=()=>{for(let i=0;i<200&&M.transitionActive(s);i++){M.tickTransition(s,1/60);}};
        // Staged travel between maps: clear the room, step off any portal, then stand on the wanted one.
        function hop(target){
            release();for(const e of hostiles())e.vidas=0;s.removeSprites();
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            place(x,s.map.cells[x].findIndex((_,j)=>far(x,j)));M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s),'portal '+target);settle();
        }
        function travel(goal){
            const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
            for(const n of queue){if(n===id&&n!==from)continue;for(const e of pkg.graph.edges){const o=e.a===n?e.b:e.b===n?e.a:null;if(o!==null&&!prev.has(o)){prev.set(o,n);queue.push(o);}}}
            if(!prev.has(goal))return false;
            const route=[];for(let n=goal;n!==from;n=prev.get(n))route.unshift(n);route.forEach(hop);return true;
        }
        const sideTargets=i=>p.topology.portals.filter(q=>q.side===i).map(q=>q.target);
        // Enters the abyss map through a portal of side i, without crossing the abyss.
        function enter(i){
            if(s._bmAdventure.mapIndex===id)hop(sideTargets(standing())[0]);
            for(const n of sideTargets(i)){
                const from=s._bmAdventure.mapIndex;
                if(from===n||travel(n)){hop(id);return true;}
            }
            return false;
        }
        // Which side Lyra is on: flood the floor without the abyss zone.
        const zone=new Set(p.excludedCells.map(q=>q.x+','+q.y));
        function floodFrom(start,blocked){const seen=new Map([[start.x+','+start.y,null]]),q=[start];for(const a of q)for(const [dx,dy] of dirs){const b={x:a.x+dx,y:a.y+dy},k=b.x+','+b.y;if(!seen.has(k)&&tile(b)?.tipo===0&&!blocked(b)){seen.set(k,a);q.push(b);}}return seen;}
        const standing=()=>floodFrom(cellOf(s.pc),b=>zone.has(b.x+','+b.y)).has(doorA.outside.x+','+doorA.outside.y)?0:1;
        // Walks cell centres with the direction commands only.
        function steer(q,tol){
            const tx=(q.x+.5)*32,ty=(q.y+.5)*32,map=s.map;
            for(let i=0;i<600;i++){
                const dx=tx-s.pc.x,dy=ty-s.pc.y;
                if(s.map!==map||M.transitionActive(s)){release();return 'left';}
                if(Math.abs(dx)<=tol&&Math.abs(dy)<=tol){release();return 'there';}
                release();if(dx>tol)input.comandos.direita.valor=1;if(dx<-tol)input.comandos.esquerda.valor=1;if(dy>tol)input.comandos.baixo.valor=1;if(dy<-tol)input.comandos.cima.valor=1;
                frame();assert(!BMAbyss.isFalling(s.pc),'fell walking to '+q.x+','+q.y);
            }
            assert.fail('stuck walking to '+q.x+','+q.y);
        }
        const tolerance=()=>Math.max(1.5,BMAdventureCombat.speed(s,s.pc.standardSpd)/60);
        function walkTo(goal){
            const start=cellOf(s.pc),ports=M.phaseStatus(s).portals.map(q=>cellOf(q));
            const seen=floodFrom(start,b=>!same(b,goal)&&ports.some(q=>same(q,b)));
            assert(seen.has(goal.x+','+goal.y),'no floor path to '+goal.x+','+goal.y);
            const cells=[];for(let q=goal;q&&!same(q,start);q=seen.get(q.x+','+q.y))cells.unshift(q);
            for(const q of cells)if(steer(q,tolerance())==='left')return 'left';
            return 'there';
        }
        // Full crossing from side i: door, route, other door.
        function cross(i){
            assert.equal(standing(),i);
            const path=i?p.route.slice().reverse():p.route,out=i?doorA:doorB,hp=s.pc.vidas,map=s.map;
            for(const e of hostiles())e.vidas=0;s.removeSprites();
            walkTo(i?doorB:doorA);for(const q of path)steer(q,tolerance());
            steer(out,tolerance());steer(out.outside,tolerance());
            assert.equal(s.map,map);assert.equal(standing(),1-i,'reached the other side');assert.equal(s.pc.vidas,hp,'no damage');
        }
        const first=enter(0)?0:enter(1)?1:null;
        assert(first!==null,"some side reachable without crossing");
        assert.equal(standing(),first);
        assert.equal(s._bmAdventure.mapIndex,id);

        // Terrain, isolation, enemies, rewards.
        const room=[];for(let x=p.rect.x;x<p.rect.x+p.rect.w;x++)for(let y=p.rect.y;y<p.rect.y+p.rect.h;y++)room.push({x,y});
        for(const q of room){const floor=p.route.some(r=>same(r,q));assert.equal(tile(q).tipo,floor?0:8);assert.equal(PitFallSystem.isPit(tile(q)),!floor);}
        for(const q of M.phaseStatus(s).portals)assert.equal(tile(cellOf(q)).tipo===8,false,'portal over a pit');
        const enemies=hostiles(),record=pkg.maps.find(m=>m.mapId===id);
        assert.equal(enemies.length,record.encounter.enemies.length,'roster unchanged');
        for(const e of enemies)assert(!zone.has(Math.floor(e.x/32)+','+Math.floor(e.y/32))&&tile(cellOf(e)).tipo!==8,'enemy inside the abyss');
        const walker=enemies.find(e=>e.atravessa!==1),pit=room.find(q=>tile(q).tipo===8);
        if(walker){assert(C.solid(s.map,pit.x,pit.y,walker),'pit solid for NPCs');assert(!BMAdventurePuzzleCombatIsolation.blocksMovement(walker,s.map,p.route[0].x,p.route[0].y),'no isolation');}
        assert.equal(A.reward(s),null);assert.equal(A.status(s).reward,false);
        BMAdventureChest.sync(s);assert(!BMAdventureChest.status(s).some(k=>zone.has(Math.floor(k.x/32)+','+Math.floor(k.y/32))),'no chest');
        const loot=()=>s.estagio.sprites.filter(o=>o.props?.tipo!=='npc'&&o!==s.pc&&zone.has(Math.floor(o.x/32)+','+Math.floor(o.y/32)));
        assert.equal(loot().length,0,'no pickup in the abyss');

        // Enemies keep acting while Lyra is on the path.
        walkTo(first?doorB:doorA);
        for(const e of hostiles())e.provocou=true;const before=hostiles().map(e=>[e,e.x,e.y]);for(let i=0;i<240;i++){frame();for(const e of hostiles())assert(tile(cellOf(e))?.tipo!==8,'enemy over a pit');}
        const moved=before.filter(([e,x,y])=>Math.hypot(e.x-x,e.y-y)>1).length;
        assert(moved>0,"outsiders stay active");
        for(const e of hostiles())e.vidas=0;s.removeSprites();

        const progress=()=>JSON.stringify([BMAdventureProgression.snapshot(s),BMAdventureUltimate.snapshot(s)?.charge]);
        const earned=progress();
        // Falls near both ends and in the middle, twice each: back to the very tile Lyra stood on.
        const path=first?p.route.slice().reverse():p.route,done=[];
        let walked=0;
        for(const k of [0,path.length>>1,path.length-1]){
            for(;walked<=k;walked++)steer(path[walked],tolerance());walked=k+1;
            const q=path[k],d=dirs.find(([dx,dy])=>tile({x:q.x+dx,y:q.y+dy}).tipo===8);
            if(!d)continue;
            for(let n=0;n<2;n++){
                s.pc.vidas=s.pc.maxVidas;release();
                const key=d[0]>0?'direita':d[0]<0?'esquerda':d[1]>0?'baixo':'cima';
                for(let i=0;i<120&&!BMAbyss.isFalling(s.pc);i++){input.comandos[key].valor=1;s.passo(1/60);}
                release();assert(BMAbyss.isFalling(s.pc),'fell');
                for(let i=0;i<90&&BMAbyss.isFalling(s.pc);i++)s.passo(1/60);
                assert.equal(s.pc.maxVidas-s.pc.vidas,Math.round(s.pc.maxVidas*.1),'10% of max HP');
                assert(same(cellOf(s.pc),q),'returned to '+q.x+','+q.y+', got '+JSON.stringify(cellOf(s.pc)));
                frame();
            }
            done.push(k);
        }
        assert(done.length>=2,'falls exercised');
        // Finish the crossing from where the falls ended.
        for(;walked<path.length;walked++)steer(path[walked],tolerance());
        const out=first?doorA:doorB;steer(out,tolerance());steer(out.outside,tolerance());assert.equal(standing(),1-first);
        cross(1-first);cross(first);
        assert.equal(progress(),earned,'no XP or charge for crossing');
        // Modified effective speed.
        const plain=BMAdventureCombat.speed(s,s.pc.standardSpd),search=location.search,spd=s.pc.standardSpd;
        location.search=search+'&bmAdventureEquipment=boots-wind';
        const boots=BMAdventureEquipment.available(s).find(o=>o.item.id==='boots-wind');if(boots)assert(BMAdventureEquipment.replace(s,boots));
        location.search=search;
        if(!boots)s.pc.standardSpd=spd*1.3;
        assert(BMAdventureCombat.speed(s,s.pc.standardSpd)>plain,'faster');cross(1-first);cross(first);
        s.pc.standardSpd=spd;
        // Revisit: same terrain, both ways; from the other side when the graph allows.
        const terrain=()=>JSON.stringify(room.map(q=>tile(q).tipo)),kept=terrain();
        const here=standing();hop(sideTargets(here)[0]);hop(id);assert.equal(terrain(),kept,'revisit terrain');cross(standing());
        const opposite=1-standing();hop(sideTargets(standing())[0]);
        assert(enter(opposite)||enter(1-opposite));assert.equal(terrain(),kept);const from=standing();cross(from);cross(1-from);
        assert.equal(loot().length,0);assert.equal(A.reward(s),null);
        return {seed:s._bmAdventure.seed,map:id+1,size:p.rect.w+'x'+p.rect.h,length:p.route.length,firstSide:first,sideDistances:p.topology.sideDistances,falls:done.length*2,moved,speed:boots?'boots-wind':'x1.3'};
    })()`,c,{timeout:300000});
}
if(require.main!==module){module.exports={play};return;}
// The corner parameter is unaffected.
for(const seed of [2,9]){
    const corner=start(seed,'bmAdventurePlanning=sync&bmAdventureAbyss=1');
    assert(!JSON.stringify(corner.pkg).includes('abyss-passage'));assert.equal(corner.cfg.abyss,true);
}
const seeds=process.argv.slice(2).map(Number);
for(const seed of seeds.length?seeds:[1,6,9,23,24]) // 15I.2B: was 2, before the wall reserve
{const out=play(seed);assert(out,`seed ${seed}: passage not planned`);console.log(JSON.stringify(out));}
console.log('abyss passage: ok');
