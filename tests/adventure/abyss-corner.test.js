'use strict';
// 15F.2: directed corner abyss: publication, native pit mount, fall, speed, outsiders, chest, revisit, sync/Worker.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
const query='bmAdventurePlanning=sync&bmAdventureAbyss=1';
function workerPlan(cfg){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){const file=path.join(root,'model',url.split('?')[0]);vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});}};
    c.importScripts('AdventurePlanningWorker.js');c.input=JSON.stringify(cfg);
    return vm.runInContext('JSON.stringify(BMAdventurePhasePuzzles.planPhase(JSON.parse(input),BMAdventurePuzzleNative.dependencies()))',c,{timeout:120000});
}
function start(seed,search=query){
    const c=loader(seed,12,false,search);let pkg,cfg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;cfg=k;return M.prepareLocal(p,k,...r);}};
    vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);
    return {c,pkg,cfg,entry:[...pkg.puzzles.registry.entries,pkg.extraPuzzle?.entry].find(e=>e?.family==='abyss')};
}
// Walks the portals to the abyss map, then exercises it inside the game context.
function play(seed,search=query){
    const {c,pkg,cfg,entry}=start(seed,search);
    if(!entry)return null;
    // Directed: N1 unless a geometric level is asked. Natural (15H.5): N1 or N2, each with its own surface.
    if(cfg.abyss)assert.equal(entry.level,cfg.abyssBand??1);else{assert([1,2].includes(entry.level));assert.equal(entry.plan.surfaceWidth,{1:32,2:24}[entry.level]);}if(cfg.abyss)assert.equal(entry.slot,1);
    assert.equal(workerPlan(cfg),JSON.stringify(pkg),`seed ${seed}: sync/Worker`);
    assert(c.BMAdventurePlanningProtocol.validatePackage(pkg,cfg,0));
    Object.assign(c,{assert,pkg,entry});
    return vm.runInContext(`(()=>{
        const C=CollisionSystem,M=BMAdventureMode,A=BMAdventureAbyssRuntime,p=entry.plan;
        const pos=(x,y)=>{s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        const hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>BMAdventureMapContracts.hostile(e)&&!s.toRemove.includes(e));
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
        function go(target){
            for(const e of hostiles())e.vidas=0;
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            pos(x,s.map.cells[x].findIndex((_,j)=>far(x,j)));M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s),'portal '+target);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        const route=[];for(let n=entry.mapId;n!==from;n=prev.get(n))route.unshift(n);
        route.forEach(go);

        const tile=q=>s.map.cells[q.x][q.y],cells=[];
        for(let x=p.rect.x;x<p.rect.x+p.rect.w;x++)for(let y=p.rect.y;y<p.rect.y+p.rect.h;y++)cells.push({x,y});
        const onPath=q=>p.route.some(r=>r.x===q.x&&r.y===q.y);
        for(const q of cells){assert.equal(tile(q).tipo,onPath(q)?0:8);assert.equal(PitFallSystem.isPit(tile(q)),!onPath(q));}
        assert(!BMAdventurePuzzleCombatIsolation.inside(Object.assign(s.pc,{x:(p.entry.x+.5)*32,y:(p.entry.y+.5)*32})),'no isolation');
        const enemies=hostiles();
        assert.equal(enemies.length,pkg.maps.find(m=>m.mapId===entry.mapId).encounter.enemies.length,'roster unchanged');
        for(const e of enemies){const q={x:Math.floor(e.x/32),y:Math.floor(e.y/32)};assert(tile(q).tipo!==8,'enemy over a pit');
            assert(!cells.some(c=>c.x===q.x&&c.y===q.y),'enemy spawned inside the abyss room');}
        // Outsiders keep acting and never cross a pit: drive a ground actor straight at one.
        const walker=enemies.find(e=>e.atravessa!==1),edge=p.route.find((q,i)=>i>0&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>tile({x:q.x+dx,y:q.y+dy}).tipo===8));
        const side=[[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy])=>tile({x:edge.x+dx,y:edge.y+dy}).tipo===8);
        assert(C.solid(s.map,edge.x+side[0],edge.y+side[1],walker),'pit solid for NPCs');
        const held=BMAdventurePuzzleCombatIsolation.blocksMovement(walker,s.map,p.entry.x,p.entry.y);assert(!held,'outsider may enter');

        const leaveAndReturn=()=>{pos(p.entry.x,p.entry.y);go(prev.get(entry.mapId));go(entry.mapId);};
        // Chest: present at mount on the dead end, red, opened by the sword from the previous path cell.
        const functional=BMAdventureFunctionalRewardRuntime.status(s),hasItem=A.reward(s).items.length>0;
        BMAdventureChest.sync(s);
        const at=()=>BMAdventureChest.status(s).find(k=>Math.floor(k.x/32)===p.goal.x&&Math.floor(k.y/32)===p.goal.y);
        const chest=at();
        let reward='functional:'+(functional?.kind??'none');
        for(const e of hostiles())e.vidas=0;s.removeSprites();
        s.pc.vidas=s.pc.maxVidas;
        const step=(n=1)=>{for(let i=0;i<n;i++){s.mover(1/60);s.checaColisao(1/60);s.removeSprites();}};
        // Fall and return.
        pos(edge.x,edge.y);step(2);
        const before=s.pc.vidas;s.pc.vx=side[0]*200;s.pc.vy=side[1]*200;
        for(let i=0;i<30&&!BMAbyss.isFalling(s.pc);i++){s.pc.vx=side[0]*200;s.pc.vy=side[1]*200;BMAbyss.movePlayer(s.pc,1/60,()=>assert.fail('died'));}
        assert(BMAbyss.isFalling(s.pc),'fell');
        for(let i=0;i<70;i++)BMAbyss.movePlayer(s.pc,1/60,()=>assert.fail('died'));
        assert.equal(before-s.pc.vidas,Math.round(s.pc.maxVidas*.1),'10% of max HP');
        assert(tile({x:s.pc.mc,y:s.pc.ml}).tipo===0,'back on safe floor');
        // Traversal: walk the whole route up to the cell before the goal at a boosted speed, no fall.
        const walk=(speed)=>{
            pos(p.entry.x,p.entry.y);const hp=s.pc.vidas;
            for(const q of p.route.slice(1,-1)){const tx=(q.x+.5)*32,ty=(q.y+.5)*32;
                for(let i=0;i<600&&Math.hypot(tx-s.pc.x,ty-s.pc.y)>.5;i++){const dx=tx-s.pc.x,dy=ty-s.pc.y,d=Math.hypot(dx,dy),v=Math.min(speed,d*60);
                    s.pc.vx=dx/d*v;s.pc.vy=dy/d*v;BMAbyss.movePlayer(s.pc,1/60,()=>assert.fail('died'));}
                assert(Math.hypot(tx-s.pc.x,ty-s.pc.y)<=1,'reached '+q.x+','+q.y);}
            assert(!BMAbyss.isFalling(s.pc));assert.equal(s.pc.vidas,hp);
        };
        walk(BMAdventureCombat.speed(s,s.pc.standardSpd));
        const plain=BMAdventureCombat.speed(s,s.pc.standardSpd),search=location.search;
        location.search=search+'&bmAdventureEquipment=boots-wind';
        // Lava maps expose their own offers instead of the directed test list.
        const boots=BMAdventureEquipment.available(s).find(o=>o.item.id==='boots-wind');
        if(boots)assert(BMAdventureEquipment.replace(s,boots));
        location.search=search;
        const fast=BMAdventureCombat.speed(s,s.pc.standardSpd),equippedSpeed=!!boots;
        if(boots)assert(fast>plain,'no speed normalisation');walk(fast);walk(fast*1.6);
        if(chest){
            assert.equal(chest.color,'red');assert.equal(chest.state,'closed');assert.equal(chest.reward,'locked');
            const held=A.reward(s).items.slice(),last=p.route.at(-2),dx=p.goal.x-last.x,dy=p.goal.y-last.y;
            // Lyra is stopped by the chest body while still on the path, without falling.
            pos(last.x,last.y);
            for(let i=0;i<90;i++){s.pc.vx=dx*120;s.pc.vy=dy*120;BMAbyss.movePlayer(s.pc,1/60,()=>assert.fail('died'));assert(!BMAbyss.isFalling(s.pc),'fell against the chest');}
            assert(Math.abs(s.pc.x-chest.x)>8||Math.abs(s.pc.y-chest.y)>8,'stopped before the chest');
            assert.equal(at().state,'closed');assert(onPath({x:Math.floor(s.pc.x/32),y:Math.floor(s.pc.y/32)}),'opens from the path');s.pc.direcao=dy>0?0:dx<0?1:dx>0?2:3;
            s.pc.swCD=s.pc.globalCD=0;s.pc.atingido=s.pc.charStop=0;input.comandos.espada.valor=1;s.pc.comportar();input.comandos.espada.valor=0;s.pc.imune=9;s.checaColisao(1/60);s.removeSprites();
            assert.notEqual(at().state,'closed','opened by the sword');
            for(let i=0;i<60&&at().state!=='open';i++){pos(last.x,last.y);BMAdventureChest.update(s,1/60);}
            for(const item of held){const q={x:Math.floor(item.x/32),y:Math.floor(item.y/32)};assert(onPath(q),'reward rests on the path');assert(!item._bmChestLocked);}
            assert(!cells.some(q=>!onPath(q)&&tile(q).tipo!==8),'terrain unchanged');
            reward=held.map(i=>Object.keys(i.props??{}).find(k=>/Id$|moneyValue/.test(k))??i.props?.subtipo).join()||'offer';
            for(let i=0;i<200&&at().state!=='gone';i++){pos(last.x,last.y);BMAdventureChest.update(s,1/60);}
            // Collect from the path (never falling), refuse first when it is equipment, then take it.
            const item=held[0]??s.spritesO.find(o=>o._bmAdventureKeyDoorKey&&o._bmChest)??null;
            const offer=item?null:BMAdventureEquipment.available(s).find(o=>o.item.id===at().id);
            const target=item??BMAdventureChest.position(s,offer);
            assert(target,'something to collect');
            const q={x:Math.floor(target.x/32),y:Math.floor(target.y/32)};assert(onPath(q),'reward on the path '+JSON.stringify(q));
            const approach=()=>{pos(last.x,last.y);for(let i=0;i<60;i++){const ex=target.x-s.pc.x,ey=target.y-s.pc.y,d=Math.hypot(ex,ey);s.pc.vx=d>1?ex/d*100:0;s.pc.vy=d>1?ey/d*100:0;BMAbyss.movePlayer(s.pc,1/60,()=>assert.fail('died'));assert(!BMAbyss.isFalling(s.pc),'fell while collecting');}};
            approach();
            const Menu=BMAdventureEquipmentMenu;
            if(item?.props?.equipmentRewardId||offer){
                if(item){s.checaColisao(1/60);assert(A.status(s).completed,'reached');}
                let found=BMAdventureEquipment.nearby(s);assert(found,'offered');
                assert.equal(Menu.action(s,Menu.open(s,found),'confirm'),'close');// keeps the current one
                leaveAndReturn();assert.equal(BMAdventureEquipment.nearby(s),null);approach();found=BMAdventureEquipment.nearby(s);assert(found,'still offered after refusal and revisit');
                const menu=Menu.open(s,found);Menu.action(s,menu,'right');Menu.action(s,menu,'confirm');s.removeSprites();
                assert(BMAdventureEquipment.snapshot(s).some(i=>i.id===found.item.id),'equipped later');
            }else if(item.props?.skillRewardId){s.checaColisao(1/60);BMTestClaimPuzzleSkill(s,item);}
            else if(item._bmAdventureKeyDoorKey){assert(s.inventory.collect(s,item),'key collected');s.spritesO.splice(s.spritesO.indexOf(item),1);}
            else{for(let i=0;i<240&&!A.status(s).completed;i++){s.checaColisao(1/60);s.removeSprites();}}
            s.removeSprites();
            if(held.length)assert(A.status(s).completed,'puzzle completed by the collection');
            leaveAndReturn();
            s.incluirInimigos();assert.equal(s.spritesPoder.filter(o=>held.includes(o)).length,0,'no duplicate after revisit');
            assert.equal(BMAdventureChest.status(s).filter(k=>Math.floor(k.x/32)===p.goal.x&&Math.floor(k.y/32)===p.goal.y).length,1,'one chest');
        }
        // Revisit keeps pits, chest and reward.
        const snap=()=>JSON.stringify([cells.map(q=>tile(q).tipo),A.status(s),BMAdventureChest.status(s).map(k=>[k.color,k.state,k.reward]),s.estagio.sprites.filter(o=>A.reward(s).items.includes(o)).length]);
        pos(p.entry.x,p.entry.y);const after=snap();
        go(prev.get(entry.mapId));go(entry.mapId);assert.equal(snap(),after,'revisit');
        return {seed:s._bmAdventure.seed,map:entry.mapId+1,route:route.map(n=>n+1).join('>'),size:p.rect.w+'x'+p.rect.h,enemies:pkg.maps.find(m=>m.mapId===entry.mapId).encounter.enemies.map(e=>e.kind).join(),chest:!!chest,hasItem,reward,functional:functional?.kind??null,equippedSpeed};
    })()`,c,{timeout:120000});
}
// Without the parameter nothing is directed (the natural draw is covered by abyss-natural.test.js).
for(const seed of [1,2])assert(!('abyss' in start(seed,'bmAdventurePlanning=sync').cfg),`seed ${seed}: natural config`);
if(require.main!==module){module.exports={start,play};return;}
const seeds=process.argv.slice(2).map(Number);let planned=0;
for(const seed of seeds.length?seeds:[1,2,3,4,5,6]){const out=play(seed);if(out){planned++;console.log(JSON.stringify(out));}else console.log('seed '+seed+': abyss refused, natural draw kept');}
assert(planned>0,'no directed abyss planned');
console.log('abyss corner: ok');

