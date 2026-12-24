'use strict';
// 15D.3: the shield bearer walks around wall corners on real first combat maps.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'});
const run=(seed,scripted)=>{const context=load(seed,12,false,'bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync');context.assert=assert;
context.scripted=scripted;
return vm.runInContext(`(()=>{
    const s=cena1,C=CollisionSystem,z=32;BMAdventureMode.start(s);BMTestEnterDungeon(s);
    const N=BMAdventureEnemyNavigation,e=s.spritesE.find(v=>v.props.modelo==='escudeiro');assert(e,'no shield bearer');
    for(const v of s.spritesE)if(v!==e){v.vidas=0;s.toRemove.push(v);}s.removeSprites();
    const m=s.map,home={x:e.x,y:e.y},start={x:s.pc.x,y:s.pc.y};
    const tile=(x,y)=>m.cells[x]?.[y]?.tipo===0;
    const reset=()=>{Object.assign(e,home,{provocou:false,direcao:0,pendingDirection:null,turnCooldown:0,turnRemaining:0,blockRemaining:0,vidas:500,maxVidas:500});C.sync(e,m);N.forget(e);};
    const lyra=p=>{s.pc.x=p.x;s.pc.y=p.y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,m);};
    let overlaps=0;
    let full=false;
    const frame=p=>{s.pc.imune=99;s.pc.vidas=s.pc.maxVidas;if(full)s.passo(1/60);else s.mover(1/60);lyra(p);const b=C.box(e);
        for(const dx of [-b.w/2+.01,b.w/2-.01])for(const dy of [-b.h/2+.01,b.h/2-.01])if(!tile(Math.floor((b.x+dx)/z),Math.floor((b.y+dy)/z)))overlaps++;};
    // Stuck: five simulated seconds without leaving the spot (a turn takes less than one).
    const chase=p=>{let at={x:e.x,y:e.y},still=0;for(let n=0;n<3600;n++){if(Math.hypot(e.x-p.x,e.y-p.y)<=24)return n;frame(p);
        if(Math.hypot(e.x-at.x,e.y-at.y)>2){at={x:e.x,y:e.y};still=0;}else if(++still>300)return null;}return null;};
    const spots=[];for(let x=1;x<m.cells.length-1;x++)for(let y=1;y<m.cells[0].length-1;y++){const d=Math.hypot((x+.5)*z-home.x,(y+.5)*z-home.y)/z;if(tile(x,y)&&d>=3&&d<=7.8)spots.push({x:(x+.5)*z,y:(y+.5)*z});}
    const sweep=elite=>spots.filter(p=>{reset();e._bmAdventureVariant=elite?'escudeiro-contraataque':undefined;e.provocou=true;lyra(p);return chase(p)===null;}).length;

    const native=N.detour;
    globalThis.BMAdventureEnemyNavigation={...N,detour:()=>null};const before=sweep(false);globalThis.BMAdventureEnemyNavigation=N;
    const after=sweep(false),elite=sweep(true);e._bmAdventureVariant=undefined;
    assert(before>0,'bug not reproduced');assert.equal(after,0);assert.equal(elite,0);assert.equal(overlaps,0,'entered a wall');

    // Manual script: walk from the arrival to each spot at Lyra's speed, then stand still.
    const route=to=>{const d=N.field(BMAdventureNavigation.snapshot?BMAdventureNavigation.snapshot(s.map):{matrix:m.cells[0].map((_,y)=>m.cells.map(c=>c[y].tipo===0?0:1)),columns:m.cells.length,lines:m.cells[0].length},Math.floor(to.x/z),Math.floor(to.y/z));
        const w=m.cells.length;let x=Math.floor(start.x/z),y=Math.floor(start.y/z);const out=[];while(d[y*w+x]>0){[x,y]=[[x,y-1],[x+1,y],[x,y+1],[x-1,y]].find(([a,b])=>d[b*w+a]===d[y*w+x]-1);out.push({x:(x+.5)*z,y:(y+.5)*z});}return out;};
    const manual=to=>{full=true;reset();lyra(start);let at={...start};for(const next of route(to))while(Math.hypot(next.x-at.x,next.y-at.y)>.01){const d=Math.hypot(next.x-at.x,next.y-at.y),k=Math.min(1,135/60/d);at={x:at.x+(next.x-at.x)*k,y:at.y+(next.y-at.y)*k};lyra(at);frame(at);}return !e.provocou?null:chase(to);};
    const scripts=[];
    for(const p of scripted?spots:[]){globalThis.BMAdventureEnemyNavigation={...N,detour:()=>null};const old=manual(p),oldAt=[+(e.x/z).toFixed(1),+(e.y/z).toFixed(1)];globalThis.BMAdventureEnemyNavigation=N;
        if(old!==null)continue;const fixed=manual(p);if(fixed===null)continue;const sx=Math.floor(start.x/z),sy=Math.floor(start.y/z);
        scripts.push({from:[sx,sy],right:Math.floor(p.x/z)-sx,down:Math.floor(p.y/z)-sy,stuckAt:oldAt,shieldFrom:[Math.floor(home.x/z),Math.floor(home.y/z)],seconds:+(fixed/60).toFixed(1)});if(scripts.length===2)break;}

    full=false;
    // 15D.2 halves the walk but not the turn timers.
    reset();const far=spots[0];lyra(far);e.provocou=true;e.direcao=3;const measure=slow=>{reset();e.provocou=true;e.pendingDirection=2;e.turnRemaining=1;s._bmAdventure.firstVisitSlow=slow;lyra(far);frame(far);
        const turn=1-e.turnRemaining;e.pendingDirection=null;e.turnRemaining=0;e.direcao=ShieldEnemy.direction((N.detour(s,e)??{dx:far.x-e.x}).dx,(N.detour(s,e)??{dy:far.y-e.y}).dy,0);const x=e.x,y=e.y;s.pc.imune=99;s.mover(1/60);return {turn,walk:Math.hypot(e.x-x,e.y-y)};};
    const fast=measure(false),slow=measure(true);s._bmAdventure.firstVisitSlow=false;
    assert(Math.abs(fast.turn-slow.turn)<1e-9,'turn slowed');assert(fast.walk>0&&Math.abs(slow.walk/fast.walk-.5)<.01,'walk ratio '+slow.walk/fast.walk);

    // Traditional keeps the straight chase.
    s._bmMode='traditional';assert.equal(native(s,e),null);s._bmMode='adventure';
    return {spots:spots.length,stuckBefore:before,stuckAfter:after,stuckElite:elite,scripts};
})()`,context,{timeout:280000});};
for(const [seed,scripted] of [[16,true],[8,false]])console.log(seed,JSON.stringify(run(seed,scripted)));
