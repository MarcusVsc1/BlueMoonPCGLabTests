'use strict';
// 15E.4F.1: directed optional arena: planning, sealing, fight, reward and persistence.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
const TACTICAL='&bmAdventureDifficulty=3&bmAdventureBudget=tactical';
function workerPlan(cfg){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){const file=path.join(root,'model',url.split('?')[0]);vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});}};
    c.importScripts('AdventurePlanningWorker.js');c.input=JSON.stringify(cfg);
    return vm.runInContext('JSON.stringify(BMAdventurePhasePuzzles.planPhase(JSON.parse(input),BMAdventurePuzzleNative.dependencies()))',c,{timeout:120000});
}
function start(seed,extra=''){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync'+extra);let pkg,cfg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;cfg=k;return M.prepareLocal(p,k,...r);}};
    const run=code=>vm.runInContext(code,c);run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    return {c,s:c.s,run,get pkg(){return pkg;},get cfg(){return cfg;}};
}
const plain=v=>JSON.parse(JSON.stringify(v));
// 15I.2B: walls reserve their depth before planning; seeds 2 and 20 replaced by 3 and 11 (directed arena placed, none in the natural plan).
for(const [seed,extra] of [[3,''],[11,''],[9,TACTICAL]]){
    const g=start(seed,'&bmAdventureArena=1'+extra),{c,s,run}=g,pkg=g.pkg,arena=pkg.arena,label=`seed ${seed}${extra?' tactical':''}`;
    // Planning: additive, on a free map, within its own budget.
    assert(arena,label+': placed');
    const {arena:_,...rest}=pkg;const plain_=start(seed,extra).pkg;if(!plain_.arena)assert.equal(JSON.stringify(rest),JSON.stringify(plain_),label+': natural plan untouched');
    assert.equal(workerPlan(g.cfg),JSON.stringify(pkg),label+': sync/Worker');
    const used=c.BMAdventurePhaseTopology.obstacleMaps(rest);
    assert(![pkg.graph.entry,pkg.extraPuzzle?.entry?.mapId,...used,...pkg.puzzles.registry.entries.map(e=>e.mapId)].includes(arena.mapId),label+': free map');
    const host=pkg.maps.find(m=>m.mapId===arena.mapId),{rect,door}=arena,inRim=p=>p.x>=rect.x-1&&p.x<=rect.x+rect.w&&p.y>=rect.y-1&&p.y<=rect.y+rect.h;
    for(const p of [...host.descriptor.portals,...host.encounter.enemies,...host.encounter.rewards])assert(!inRim(p),label+': reservation');
    assert.equal(arena.budget.target,Math.ceil(host.placement.budget.target*.75));
    assert.equal(arena.budget.spent,arena.enemies.reduce((n,e)=>n+e.cost,0));assert(arena.budget.spent<=arena.budget.target&&arena.enemies.length>=2&&arena.enemies.length<=4);
    assert.equal(c.BMAdventureArenaPlan.append(pkg,{arena:false}),pkg);
    assert.equal(c.BMAdventureArenaPlan.append({...rest,maps:rest.maps.map(m=>({...m,placement:null}))},g.cfg).arena,undefined,'refused without room');

    const A=c.BMAdventureMode,R=c.BMAdventureRewardRuntime,Chest=c.BMAdventureChest,E=c.BMAdventureEquipment,Arena=c.BMAdventureArenaRuntime;
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;run('CollisionSystem').sync(s.pc,s.map);};
    const go=target=>{const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
        put(-99,-99);A.stepPhase(s);put(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);return s._bmAdventure.mapIndex===target;};
    const count=run('BMAdventurePhases.status(s).total'),seen=new Set();
    const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===arena.mapId)return true;seen.add(here);calm();
        for(const p of A.phaseStatus(s).portals){if(p.target<0||p.target>=count||seen.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}return false;};
    assert(walk(),label+': route');
    const revisit=()=>{const here=s._bmAdventure.mapIndex,away=A.phaseStatus(s).portals.find(p=>p.target>=0&&p.open).target;assert(go(away)&&go(here),label+': revisit');};
    const inside=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>e.props?.tipo==='npc'&&e.vidas>0&&e._bmCombatArena);
    const item=()=>[...new Set([...s.spritesPoder,...s.estagio.sprites])].filter(i=>i.props?.equipmentRewardId&&!s.inventory.hidden(i)&&!s.toRemove.includes(i)&&!i._taken);
    const floorDraws=()=>{const got=[],ctx=s.ctx,img=s.assets.img;s.assets.img=()=>({complete:true,naturalWidth:384,naturalHeight:720});s.ctx={save(){},restore(){},drawImage:(...a)=>got.push(a)};Arena.draw(s);s.ctx=ctx;s.assets.img=img;return got;};
    const checkFloor=()=>{const d=floorDraws();assert.equal(d.length,rect.w*rect.h,label+': floor per cell');
        for(const a of d){assert.deepEqual(a.slice(1,5),[192,672,48,48]);assert.equal(a[7],32);const x=(a[5]+s.cameraX)/32,y=(a[6]+s.cameraY)/32;assert(x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h);}};
    const sealed=()=>s.map.cells[door.x][door.y].tipo===13;
    const enemiesBefore=()=>s.spritesE.filter(e=>e.vidas>0).length;
    assert.equal(Arena.status(s).state,'ready');assert(!sealed()&&!inside().length&&!item().length&&!Chest.status(s).some(k=>k.color==='red'),label+': empty room');
    assert.equal(enemiesBefore(),host.encounter.enemies.length,label+': conventional roster intact');
    checkFloor();revisit();assert.equal(Arena.status(s).state,'ready');checkFloor();

    // Fight. Conventional enemies are removed so only the arena is measured.
    calm();const entry={x:door.x<rect.x?rect.x:door.x>=rect.x+rect.w?rect.x+rect.w-1:door.x,y:door.y<rect.y?rect.y:door.y>=rect.y+rect.h?rect.y+rect.h-1:door.y};
    put((entry.x+.5)*32,(entry.y+.5)*32);for(let i=0;i<90;i++){s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;s.passo(1/60);}
    assert.equal(Arena.status(s).state,'active',label+': active');assert(sealed(),label+': sealed');
    const foes=inside();assert.equal(JSON.stringify(foes.map(e=>e._bmAdventureEnemyKind).sort()),JSON.stringify(arena.enemies.map(e=>e.kind).sort()));
    for(const e of foes){const x=e.x/32,y=e.y/32;assert(x>rect.x&&x<rect.x+rect.w&&y>rect.y&&y<rect.y+rect.h,label+': enemy inside');}
    // The necromancer faces down from the start and nothing turns it.
    const facing=()=>{for(const e of s.spritesE.filter(e=>e._bmAdventureEnemyKind==='necromante'))assert.equal(e.direcao,0,label+': necromancer facing');};
    facing();
    const from=foes.map(e=>`${e.x},${e.y}`);for(let i=0;i<60;i++){s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;s.passo(1/60);}
    assert(foes.some((e,i)=>`${e.x},${e.y}`!==from[i]),label+': enemies act');facing();
    // Cannot leave while sealed.
    put((entry.x+.5)*32,(entry.y+.5)*32);const dx=door.x-entry.x,dy=door.y-entry.y;
    for(let i=0;i<60;i++){s.pc.vx=dx*135;s.pc.vy=dy*135;run('CollisionSystem').move(s.pc,1/60);}
    assert(Math.floor(s.pc.x/32)!==door.x||Math.floor(s.pc.y/32)!==door.y,label+': held inside');
    // A skeleton waiting to reassemble keeps the arena closed.
    const state=s.map._bmCombatArenaActive,ghost={vidas:0,_bmSkeletonPending:true};state.members.add(ghost);
    run('CombatArena').afterCombat(s);assert(state.members.has(ghost));state.members.delete(ghost);
    const Combat=c.BMAdventureCombat,xp=()=>c.BMAdventureProgression.snapshot(s).totalXp??c.BMAdventureProgression.snapshot(s).xp;
    // Charge is locked in F1; the arena enemies carry what the native award reads.
    for(const e of foes)assert(e._bmAdventureEnemyKind&&e._bmAdventureXP>0&&e._bmAdventureBudgetCost>0);
    const xp0=xp(),level=c.BMAdventureProgression.snapshot(s).level;
    for(let n=0;n<40&&Arena.status(s).state==='active';n++){
        for(const e of inside()){e.imune=0;while(e.vidas>0)Combat.hitEnemy(s,e,{x:e.x,y:e.y,props:{tipo:'tiro',modelo:'espada'}});s.bmResolveEnemyDeath(e);}
        s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;s.passo(1/60);
    }
    assert.equal(Arena.status(s).state,'cleared',label+': cleared');assert(!sealed(),label+': reopened');
    assert(xp()!==xp0||c.BMAdventureProgression.snapshot(s).level>level,label+': XP');
    // One red chest with the planned equipment.
    for(let i=0;i<5;i++){put((entry.x+.5)*32,(entry.y+.5)*32);s.passo(1/60);}
    const row=R.snapshot(s,{phase:0}).opportunities.find(r=>r.family==='arena');assert.equal(row.category,'equipment');
    const [reward,...more]=item();assert(reward&&!more.length,label+': one reward');assert.equal(reward.props.equipmentId,row.type);
    assert.equal(Chest.status(s).filter(k=>k.color==='red').length,1);assert(reward._bmChestLocked,'closed chest');checkFloor();
    revisit();assert.equal(item().length,1);assert.equal(Arena.status(s).state,'cleared');assert(!inside().length&&!sealed(),'no respawn');
    const chest=reward._bmChest;put(chest.body.x,chest.body.y+40);s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===chest.body,mover(){}});Chest.update(s,0);s.spritesT.pop();
    put(-99,-99);for(let i=0;i<60;i++)Chest.update(s,1/60);assert(!reward._bmChestLocked,label+': opened');
    revisit();assert.equal(item().length,1,'uncollected stays');
    calm();put(reward.x,reward.y);const offer=E.nearby(s);assert.equal(offer?.item.id,row.type);assert(E.replace(s,offer));s.removeSprites();
    assert.equal(R.snapshot(s,{phase:0}).opportunities.find(r=>r.family==='arena').acquired,1);
    revisit();assert.equal(item().filter(i=>s.spritesPoder.includes(i)).length,0,label+': never duplicated');checkFloor();
    run('BMAdventureMode.start(s);BMTestEnterDungeon(s);');assert.equal(Arena.status(s),null,'new run starts clean');
    console.log(`ok ${label}: map ${arena.mapId+1} ${rect.w}x${rect.h} budget ${host.placement.budget.target}+${arena.budget.spent} ${arena.enemies.map(e=>e.kind).join('+')} -> ${row.type}`);
}
// Conventional, common and elite necromancers; other enemies still turn.
{const {c,s}=start(9,TACTICAL),make=(kind,extra={})=>c.BMAdventureCombat.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,3),x:64,y:64,...extra});
for(const extra of [{},{variantId:'necromante-reanimacao',variantClassification:'common'},{variantId:'necromante-reanimacao',variantClassification:'elite'}]){
    const e=make('necromante',extra);assert.equal(e.direcao,0);for(const d of [1,2,3]){e.direcao=d;assert.equal(e.direcao,0);}}
for(const kind of ['morcego','diabinho','caveira','ogro','escudeiro']){const e=make(kind);e.direcao=3;assert.equal(e.direcao,3,kind);}}
// No arena without the directed flag.
assert(!start(2).pkg.arena?.directed,'directed arenas need the flag');
console.log('arena: ok');
