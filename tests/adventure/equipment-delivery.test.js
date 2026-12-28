'use strict';
// 15E.4B: planned F1 equipment delivered by each corner puzzle, on natural seeds.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current',oldLavaWeight:true});
function game(seed){
    // The seeds below were picked with the four-species roster; delivery does not depend on it.
    const c=loader(seed,12,false,'bmAdventurePlanning=sync&bmAdventureBudget=scaled'),run=code=>vm.runInContext(code,c);
    run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    const s=c.s,A=c.BMAdventureMode,E=c.BMAdventureEquipment,Menu=c.BMAdventureEquipmentMenu,R=c.BMAdventureRewardRuntime;
    const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;};
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const go=target=>{
        calm();const p=A.phaseStatus(s).portals.find(p=>p.target===target);
        assert(p?.open,'portal to '+target);
        put(-99,-99);A.stepPhase(s);put(p.x,p.y);assert(A.stepPhase(s),'travel');
        for(let i=0;i<200&&A.transitionActive(s);i++)A.tickTransition(s,1/60);calm();
    };
    const reach=target=>{
        const seen=new Set(),count=run('BMAdventurePhases.status(s).total');
        const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);
            for(const p of A.phaseStatus(s).portals){calm();const open=A.phaseStatus(s).portals.find(q=>q.target===p.target)?.open;
                if(p.target<0||p.target>=count||seen.has(p.target)||!open)continue;go(p.target);if(walk())return true;go(here);}
            return false;};
        assert(walk(),'route to map '+(target+1));
    };
    const leaveAndReturn=()=>{const here=s._bmAdventure.mapIndex,away=A.phaseStatus(s).portals.find(p=>p.target>=0).target;put(-99,-99);go(away);go(here);};
    const rewards=()=>s.spritesPoder.filter(e=>e.props.equipmentRewardId&&!s.toRemove.includes(e));
    const stored=()=>s.estagio.sprites.filter(e=>e.props?.equipmentRewardId);
    const rows=source=>R.snapshot(s,{phase:0}).opportunities.filter(o=>o.source===source);
    const open=item=>{const chest=item._bmChest;put(item.x,item.y+40);s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===chest.body,mover(){}});c.BMAdventureChest.update(s,0);s.spritesT.pop();put(-99,-99);for(let i=0;i<60;i++)c.BMAdventureChest.update(s,1/60);};
    let count=0;const P=c.BarrierPuzzleRuntime,complete=c.BMAdventureRewardRuntime.complete;
    c.BMAdventureRewardRuntime={...R,complete:(scene,item)=>{if(item.props?.equipmentRewardId&&!count)count=1;else if(item.props?.equipmentRewardId)count++;return complete(scene,item);}};
    return {completions:()=>count,c,s,run,put,go,reach,calm,leaveAndReturn,rewards,stored,rows,open,E,Menu,R,plan:()=>R.equipmentPlan(s)};
}
// How each family makes its reward reachable.
const solve={
    arena(g){
        const {s,c}=g,status=()=>c.BMAdventureArenaRuntime.status(s),{rect:r,door:d}=status(),CA=vm.runInContext('CombatArena',c);
        s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;
        const x=Math.max(r.x+1,Math.min(r.x+r.w-2,d.x)),y=Math.max(r.y+1,Math.min(r.y+r.h-2,d.y));
        g.put((x+.5)*32,(y+.5)*32);CA.update(s,0);assert.equal(status().state,'closing');CA.update(s,1);
        for(let i=0;i<20&&status().state==='active';i++){for(const e of s.spritesE)if(e._bmCombatArena){e.vidas=0;s.bmResolveEnemyDeath(e);}s.removeSprites();CA.afterCombat(s);}
        assert.equal(status().state,'cleared');g.put((x+.5)*32,(y+.5)*32);s.pc.imune=9;s.passo(1/60);
    },
    chest(g,item){assert.equal(item._bmChest?.color,'red','red chest');assert(item._bmChestLocked);
        g.put(item.x,item.y);assert.equal(g.E.nearby(g.s),null,'locked until the chest is opened');g.open(item);},
    sokoban(g){
        const s=g.s,C=g.run('CollisionSystem'),puzzle=s.sokobans.find(p=>p._bmAdventureSokoban);
        const plan=g.c.BMAdventureSokoban.snapshot(s).plan,tile=i=>({x:plan.rect.x+i%plan.rect.w,y:plan.rect.y+Math.floor(i/plan.rect.w)});
        for(const move of plan.solution){
            const from=tile(move.from),to=tile(move.to),stand=tile(move.stand),b=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y);
            g.put((stand.x+.5)*32,(stand.y+.5)*32);assert(C.pushBox(b,s.pc,to.y>from.y?0:to.x<from.x?1:to.x>from.x?2:3));C.tickRuneSlide(b,1);
        }
        for(let i=0;i<600&&!g.rewards().length;i++){g.put(s.pc.x,s.pc.y);s.passo(1/60);}
    },
    mirrors(g){
        const s=g.s,record=g.c.BMAdventureMirrorRuntime.mount(s,{status:'planned',mapId:s._bmAdventure.mapIndex});
        record.receivers.forEach(r=>{r.active=true;});g.c.MirrorPuzzleRuntime.completeIfReady(s,record,g.run('CollisionSystem'));
        for(let i=0;i<600&&!g.rewards().length;i++){g.put(s.pc.x,s.pc.y);s.passo(1/60);}
    },
    mimic(g){
        const record=g.c.BMAdventureMimicRuntime.record(g.s);
        record.completed=true;record.options.onComplete(record);
    },
    maze(g,item){assert(!item._bmChest,'no chest in the maze');}
};
function deliver(g,seed,offer,how,accept=true){
    const where=`seed ${seed} ${offer.family} map ${offer.map+1}`;
    g.reach(offer.map);
    const deferred=['sokoban','mirrors','mimic'].includes(how);
    if(deferred){assert.equal(g.rewards().length,0,where+': nothing before solving');solve[how](g);}
    const [item,...extra]=g.rewards();assert(item&&!extra.length,where+': one equipment reward');
    assert.equal(item.props.equipmentId,offer.itemId,where+': planned item');
    const hazard=['spikes','projectiles'].includes(offer.family),barriers=offer.family==='barriers';
    if(barriers)assert.equal(g.c.BMAdventureBarrierRuntime.status(g.s).completed,false,where+': closed before the chest');
    if(!deferred)solve[how](g,item);
    // 15E.4B.2: the chest alone solves barriers; permanent hazards have no solved state.
    if(barriers){const b=g.c.BMAdventureBarrierRuntime.status(g.s);assert(b.completed&&b.mask===0&&g.rows(offer.source)[0].sourceCompleted,where+': down before any contact');}
    if(hazard)assert.equal(g.rows(offer.source)[0].sourceCompleted,false,where+': opening only');
    if(!['chest'].includes(how))assert(!item._bmChest,where+': no chest');
    // Exclusivity: a single ledger row for the source, and it is the equipment.
    const [row,...more]=g.rows(offer.source);assert(row&&!more.length,where);
    assert.deepEqual([row.category,row.type,row.quantity,row.available,row.acquired],['equipment',offer.itemId,1,1,0],where);
    // Unclaimed rewards survive a revisit.
    g.leaveAndReturn();assert.equal(g.rewards().length,1,where+': still there after revisit');
    const reward=g.rewards()[0];assert.equal(reward.props.equipmentId,offer.itemId);
    assert.equal(g.rows(offer.source)[0].sourceCompleted,barriers||['sokoban','mirrors','mimic'].includes(how),where+': not before reaching it');
    g.put(reward.x,reward.y);g.s.checaColisao(1/60);assert.equal(g.rewards().length,1,'contact alone never consumes it');
    // 15E.4B.1: reaching the reward resolves the puzzle, whatever the choice about equipping.
    const done=()=>assert.equal(g.rows(offer.source)[0].sourceCompleted,true,where+': completed without equipping');
    const completions=g.completions();done();
    const barrier=offer.family==='barriers'?g.c.BMAdventureBarrierRuntime.status(g.s):null;
    if(barrier)assert(barrier.completed&&barrier.mask===0,where+': barriers down for good');
    const found=g.E.nearby(g.s);assert(found&&found.item===g.E.get(offer.itemId),where+': comparison offered, +0');
    const before=g.E.snapshot(g.s),current=before.find(i=>i.slot===offer.slot)??null;
    const menu=g.Menu.open(g.s,found);assert(menu);assert.equal(g.E.compare(g.s,found).current,current);
    assert.equal(g.Menu.action(g.s,menu,'confirm'),'close');// default choice keeps the current one
    assert(g.E.snapshot(g.s).length===before.length&&before.every((v,i)=>g.E.snapshot(g.s)[i]===v),where+': declined');assert.equal(g.rewards().length,1);
    assert.equal(g.E.nearby(g.s),null,'not reopened while standing on it');
    if(!accept)return {item:reward,offer:found};
    g.put(-99,-99);assert.equal(g.E.nearby(g.s),null);g.put(reward.x,reward.y);
    const again=g.Menu.open(g.s,g.E.nearby(g.s));g.Menu.action(g.s,again,'right');g.Menu.action(g.s,again,'confirm');g.s.removeSprites();// the next frame
    const equipped=g.E.snapshot(g.s).filter(i=>i.slot===offer.slot);
    assert.deepEqual([...equipped].map(i=>i.id),[offer.itemId],where+': replaces the slot');
    assert.equal(g.rewards().length,0);assert.equal(g.stored().length,0);assert.equal(g.rows(offer.source)[0].acquired,1,where);
    assert.equal(g.completions(),completions,where+': no second completion');
    g.leaveAndReturn();assert.equal(g.rewards().length+g.stored().length,0,where+': never regenerated');done();
    if(offer.family==='barriers')assert.equal(g.c.BMAdventureBarrierRuntime.status(g.s).mask,0,where+': still down after revisit');
}
// 15F.4: the natural abyss changed the draw; seeds replaced by ones with the same characteristics.
// 15H.4A: the X left the natural draw; seed 15 replaced by 33 (spikes equipment in place of a heart).
// 15H.4C: the N1 maze criteria changed the maze draw; seed 8 replaced by 11.
// 15H.5: the level draw changed seeds 33 and 36; replaced by 8 (spikes) and a projectiles seed with the same offer.
// 15I.2B: walls reserve their depth before planning; seed 8 replaced by 41 (spikes equipment, no key door before it).
const cases=[[14,'spikes','chest'],[41,'spikes','chest'],[22,'barriers','chest'],[23,'projectiles','chest'],
    [63,'sokoban','sokoban'],[17,'mirrors','mirrors'],[25,'mimic','mimic'],[11,'maze','maze']];
for(const [seed,family,how] of cases){
    const g=game(seed),offer=g.plan().offers.find(o=>o.family===family);assert(offer,`seed ${seed} no longer plans ${family}`);
    const skills=g.R.snapshot(g.s,{category:'skill'}).opportunities.length;assert(skills>=1,'skill minimum');
    deliver(g,seed,offer,how);
    console.log(`ok seed ${seed} ${family} map ${offer.map+1} ${offer.itemId}`);
}
// Two planned sources; identical items stay independent (second item forced to the first id).
{
    // Since 15E.4F.2.1 the second source of this seed is the natural arena.
    const g=game(39),[first,second]=g.plan().offers.slice().sort((a,b)=>(a.family==='arena')-(b.family==='arena'));
    assert(first&&second&&second.family==='arena','seed 39 plans a puzzle and an arena');
    deliver(g,39,first,'chest');
    g.reach(second.map);solve.arena(g);const item=g.rewards()[0];assert.equal(item.props.equipmentId,second.itemId);
    item.props.equipmentId=first.itemId;solve.chest(g,item);
    g.put(item.x,item.y);const found=g.E.nearby(g.s);assert(found,'an already equipped item is still offered');
    assert.equal(g.E.compare(g.s,found).changes.every(c=>c.delta===0),true);
    assert(g.E.replace(g.s,found));g.s.removeSprites();assert.equal(g.rewards().length,0);
    assert.equal(g.E.snapshot(g.s).filter(i=>i.id===first.itemId).length,1,'no duplicate in the slot');
    // A new game on the same seed starts clean.
    g.run('BMAdventureMode.restart(s);BMTestEnterDungeon(s);');
    assert.deepEqual([...g.E.snapshot(g.s)].map(i=>i.id),['sword-iron']);
    assert.equal(g.plan().offers.find(o=>o.source===first.source).itemId,first.itemId);
}
// Equipping on the first offer also completes the challenge, exactly once.
{
    const g=game(22),offer=g.plan().offers.find(o=>o.family==='barriers');g.reach(offer.map);const item=g.rewards()[0];solve.chest(g,item);
    g.put(item.x,item.y);assert.equal(g.rows(offer.source)[0].sourceCompleted,true,'opening the chest completes');
    const found=g.E.nearby(g.s);assert(g.E.replace(g.s,found));g.s.removeSprites();
    assert(g.c.BMAdventureBarrierRuntime.status(g.s).completed);
    assert.deepEqual([g.rows(offer.source)[0].sourceCompleted,g.rows(offer.source)[0].acquired],[true,1]);
}
// Barriers with any other chest content; spikes and shooters keep working after opening and revisiting.
// 15H.5: the level draw changed seeds 52 and 15; replaced by 29 (barriers, potion chest) and 19 (spikes).
for(const [seed,family] of [[44,'barriers'],[13,'barriers'],[29,'barriers'],[184,'barriers'],[19,'spikes'],[3,'projectiles']]){
    const g=game(seed),r=g.R.snapshot(g.s,{phase:0}).opportunities.find(o=>o.family===family);assert(r,`seed ${seed} has ${family}`);
    const Runtime=g.c[{barriers:'BMAdventureBarrierRuntime',spikes:'BMAdventureSpikeRuntime',projectiles:'BMAdventureProjectileRuntime'}[family]];
    g.reach(r.map);const item=Runtime.reward(g.s).items[0]??g.s.spritesO.find(o=>o._bmAdventureKeyDoorKey);assert.equal(item._bmChest?.color,'red');assert.equal(g.rows(r.source)[0].sourceCompleted,false);g.open(item);
    assert.equal(g.rows(r.source)[0].sourceCompleted,family==='barriers',`seed ${seed}: record after opening`);
    const check=()=>{
        if(family==='barriers'){const b=Runtime.status(g.s);assert(b.completed&&b.mask===0,`seed ${seed}: down`);return;}
        assert.equal(Runtime.status(g.s).completed,false,`seed ${seed}: hazard record untouched`);
        const tile=()=>JSON.stringify(family==='spikes'?g.s.spritesSpike.map(e=>e.toggled):g.s.spritesTE.length+g.s.spritesE.length);
        const seen=new Set(),a=Runtime.status(g.s).rect;for(let i=0;i<600;i++){g.put((a.x+.5)*32,(a.y+.5)*32);g.s.passo(1/60);seen.add(family==='spikes'?tile():g.s.spritesTE.length);}
        assert(seen.size>1,`seed ${seed}: ${family} still active`);
    };
    check();g.leaveAndReturn();check();
    console.log(`ok seed ${seed} ${family} chest ${g.rows(r.source).map(o=>o.type)}`);
}
// Barriers with a drain lever at the goal: pulling it solves the puzzle, once and for good.
{
    const g=game(7),r=g.R.snapshot(g.s,{phase:0}).opportunities.find(o=>o.family==='barriers');assert.equal(r.type,'lava-drain');
    g.reach(r.map);const B=g.c.BMAdventureBarrierRuntime,lever=g.s.spritesO.find(o=>o.props.subtipo==='alavanca');
    assert.equal(B.status(g.s).completed,false);
    g.put(lever.x,lever.y+40);lever.swCD=-1;g.s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===lever,mover(){}});g.s.checaColisao(1/60);g.s.spritesT.pop();
    const check=()=>{const b=B.status(g.s);assert(b.completed&&b.mask===0,'lever solves the barriers');assert(g.rows(r.source).every(o=>o.sourceCompleted),'recorded');};
    check();g.leaveAndReturn();check();
    console.log('ok seed 7 barriers drain lever');
}
console.log('equipment delivery: ok');
