'use strict';
// 15D.2: safe arrival on the first combat map and half enemy speed on first visits.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const P=require('../../model/AdventureContentPlacement'),C=require('../../model/AdventureEnemyCatalog');

// Contingency on synthetic rooms: move first, shrink only when no arrival fits the roster.
const room=(w,h)=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x&&y&&x<w-1&&y<h-1?0:6));
const safe=(w,h)=>{const start={x:w>>1,y:h>>1},portals=[{x:1,y:1}];
    return P.planSafeArrival(room(w,h),{seed:'t',id:'m',role:'entry',start,startPoint:{x:start.x*32+16,y:start.y*32+16},sources:{entries:[...portals,start],portals,exits:[]}});};
const clear=plan=>plan.enemies.every(e=>!C.provokes(Math.hypot(e.x*32+16-plan.arrival.x,e.y*32+16-plan.arrival.y)));
const roomy=safe(16,10);assert(roomy.arrival.moved&&roomy.enemies.length===2&&clear(roomy),'arrival should move instead of shrinking');
const tight=safe(11,8);assert(tight.enemies.length===1&&tight.arrival.planned===2&&clear(tight),'expected a reduced roster');
assert.throws(()=>safe(8,8),/posicao segura/);

const context=require('../core/game-loader').createLoader(root,{preparation:'current'})(4,12,false,'bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync');
context.assert=assert;
const report=vm.runInContext(`(()=>{
    const s=cena1,z=32,M=BMAdventureMode,P=BMAdventurePhases;M.start(s);BMTestEnterDungeon(s);
    const run=s._bmAdventure,plan=P.placement(s);
    assert(plan.arrival.moved&&plan.enemies.length===plan.arrival.planned,'seed 4 keeps its roster by moving');
    assert(s.spritesE.length===plan.enemies.length&&s.spritesE.every(e=>!BMAdventureEnemyCatalog.provokes(Math.hypot(e.x-s.pc.x,e.y-s.pc.y),z)),'enemy within aggro');
    assert(!run.firstVisitSlow,'first combat map is not slowed');
    const go=target=>{for(const e of s.spritesE)e.vidas=0;s.toRemove.push(...s.spritesE);s.removeSprites();
        const at=[s.pc.x,s.pc.y];s.pc.x=s.pc.y=-999;M.stepPhase(s);[s.pc.x,s.pc.y]=at;const p=P.status(s).portals.find(v=>v.target===target);assert(p,'portal to '+target);s.pc.x=p.x;s.pc.y=p.y;s.pc.onTP=false;CollisionSystem.sync(s.pc,s.map);
        assert(M.stepPhase(s),'portal refused');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);assert(run.mapIndex===target);};
    const leave=target=>{const keep=s.spritesE.slice();go(target);return keep;};
    const next=P.status(s).portals.find(v=>v.kind!=='back').target,first=run.mapIndex;
    go(next);assert(run.firstVisitSlow&&s.spritesE.length,'first visit is slowed');

    // Same enemies, same frame: displacement halves, attributes untouched.
    for(const e of s.spritesE)e.provocou=true;
    const snap=s.spritesE.map(e=>[e,e.x,e.y,e.vm]);
    const walk=()=>{for(const [e,x,y] of snap){e.x=x;e.y=y;CollisionSystem.sync(e,s.map);BMAdventureEnemyNavigation.forget(e);}
        s.comportar();const from=snap.map(([e])=>[e.x,e.y]);s.mover(1/60);return snap.reduce((n,[e],i)=>n+Math.hypot(e.x-from[i][0],e.y-from[i][1]),0);};
    const slow=walk();run.firstVisitSlow=false;const full=walk();run.firstVisitSlow=true;
    assert(full>0&&Math.abs(slow/full-.5)<.05,'ratio '+slow/full);
    assert(snap.every(([e,,,vmax])=>e.vm===vmax),'vm changed');

    // Each gameplay intent ends it; idling and paused menus do not.
    const frame=()=>{s.pc.imune=99;s.pc.vidas=s.pc.maxVidas;s.passo(1/60);};
    const off=()=>{for(const n in input.comandos)input.comandos[n].valor=0;input.movimentos.horizontal.valor=input.movimentos.vertical.valor=0;};
    off();for(let i=0;i<30;i++)frame();assert(run.firstVisitSlow,'idle ended it');
    s.paused=true;input.comandos.baixo.valor=1;frame();assert(run.firstVisitSlow,'menu input ended it');s.paused=false;off();
    for(const name of ['esquerda','direita','cima','baixo','espada','fireball','ultimate']){run.firstVisitSlow=true;s.pc.charStop=.5;input.comandos[name].valor=1;frame();off();assert(!run.firstVisitSlow,name);}
    frame();assert(!run.firstVisitSlow,'stopping restored the slowdown');
    run.firstVisitSlow=true;input.movimentos.horizontal.valor=-1;frame();off();assert(!run.firstVisitSlow,'gamepad axis');

    // Leaving without acting consumes it; revisits are full speed, the first map included.
    go(first);assert(!run.firstVisitSlow,'revisit of the first map');go(next);assert(!run.firstVisitSlow,'revisit');
    const third=P.status(s).portals.find(v=>v.kind!=='back'&&v.target!==first&&v.target<BMAdventurePhases.status(s).total);
    if(third){go(third.target);assert(run.firstVisitSlow);go(next);go(third.target);assert(!run.firstVisitSlow,'early exit kept the slowdown');}
    return {arrival:plan.arrival,enemies:plan.enemies.length,ratio:+(slow/full).toFixed(3),third:!!third};
})()`,context,{timeout:90000});
console.log(JSON.stringify(report));
