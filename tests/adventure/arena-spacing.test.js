'use strict';
// Arena members keep the Adventure spacing rule (bmSeparateEnemies) during real combat frames.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
function start(seed,search){
    const c=loader(seed,12,false,search);let pkg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;return M.prepareLocal(p,k,...r);}};
    vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);
    return {c,pkg};
}
// Seals the arena and lets the fight run with Lyra held at a few spots; returns the closest pair seen.
function fight(seed,search,{inside=false,frames=480,before=false}={}){
    const {c,pkg}=start(seed,search);
    if(!pkg.arena)return null;
    c.ruled=c.BMAdventureEnemyNavigation.eligible;
    // before: the rule as it was, with the arena veto also applying to its members.
    if(before){const A=c.BMAdventureEnemyNavigation;c.BMAdventureEnemyNavigation={...A,eligible:(s,e)=>!s.map?._bmCombatArenaActive&&A.eligible(s,e)};}
    Object.assign(c,{assert,pkg,inside,frames});
    return vm.runInContext(`(()=>{
        const C=CollisionSystem,M=BMAdventureMode,a=pkg.arena,{rect:r}=a;
        const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        const hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>BMAdventureMapContracts.hostile(e)&&!s.toRemove.includes(e));
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
        const route=[];for(let n=a.mapId;n!==from;n=prev.get(n))route.unshift(n);
        for(const target of route){
            for(const e of hostiles())e.vidas=0;
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));
            put((x+.5)*32,(s.map.cells[x].findIndex((_,j)=>far(x,j))+.5)*32);M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);
            assert(M.stepPhase(s),'portal '+target);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        const d=a.door,into={x:Math.max(r.x+1,Math.min(r.x+r.w-2,d.x)),y:Math.max(r.y+1,Math.min(r.y+r.h-2,d.y))};
        let insider=null;
        if(inside){ // one conventional enemy of this map already standing in the room
            insider=s.spritesE.find(e=>e.props?.tipo==='npc');
            insider.x=(r.x+r.w/2)*32;insider.y=(r.y+r.h/2)*32;C.sync(insider,s.map);insider.provocou=true;
        }
        put((into.x+.5)*32,(into.y+.5)*32);s.pc.vidas=s.pc.maxVidas;CombatArena.update(s,0);CombatArena.update(s,1);
        const arena=s.map._bmCombatArenas[0];assert.equal(arena.state,'active');
        const members=()=>s.spritesE.filter(e=>arena.members.has(e)&&e.vidas>0);
        const spawned=members();if(insider)assert(arena.members.has(insider),'insider is a member');
        const gap=(p,q)=>Math.hypot(C.box(p).x-C.box(q).x,C.box(p).y-C.box(q).y);
        const radius=e=>Math.max(1,Math.min(8,Math.min(C.box(e).w,C.box(e).h)/2));
        let spawnMin=Infinity;for(let i=0;i<spawned.length;i++)for(let j=i+1;j<spawned.length;j++)spawnMin=Math.min(spawnMin,gap(spawned[i],spawned[j]));
        // Lyra: next to a wall, then in two corners, then the centre.
        const spots=[[r.x+r.w/2,r.y+.5],[r.x+.5,r.y+.5],[r.x+r.w-.5,r.y+r.h-.5],[r.x+r.w/2,r.y+r.h/2]];
        let min=Infinity,stacked=0,unruled=0,samples=0,contract=Infinity;
        for(const [x,y] of spots){
            put(x*32,y*32);
            for(let f=0;f<frames;f++){
                s.pc.imune=9;s.pc.vidas=s.pc.maxVidas;put(x*32,y*32);s.passo(1/60);
                const list=members();
                for(const e of list){assert(CombatArena.fullInside(arena,e),'member left the arena');assert(!C.solid(s.map,Math.floor(C.box(e).x/32),Math.floor(C.box(e).y/32),e),'member inside a wall');}
                if(f<60)continue; // time to converge after Lyra moves
                for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
                    const p=list[i],q=list[j];if((p.atravessa==1)!==(q.atravessa==1))continue;
                    const g=gap(p,q);
                    // Kinds the Adventure rule never separates (shield bearer, necromancer), arena or not.
                    if(![p,q].every(e=>ruled(s,e))){if(g<4)unruled++;continue;}
                    samples++;min=Math.min(min,g);contract=Math.min(contract,radius(p)+radius(q));if(g<4)stacked++;
                }
            }
        }
        return {size:r.w+'x'+r.h,enemies:spawned.map(e=>e._bmAdventureEnemyKind||e.props.modelo).join(),spawnMin:Math.round(spawnMin),min:+min.toFixed(1),stacked,unruled,samples,contract};
    })()`,c,{timeout:300000});
}
module.exports={start,fight};
if(require.main===module){
    const tactical='&bmAdventureDifficulty=3&bmAdventureBudget=tactical',scaled='&bmAdventureBudget=scaled',natural='bmAdventurePlanning=sync',directed=natural+'&bmAdventureArena=1';
    for(const [label,seed,search,options] of [
        // 15K.4A.2.1: the normal partida uses six species; `scaled` keeps the four-species rosters below.
        // Known limit, not covered: two morcegos + escudeiro + necromante (D3, seeds 27 and 33) reach 3.8 px in 0.4% of samples.
        ['seed 59 natural, escudeiro + necromante',59,natural],['seed 35 natural, necromante',35,natural],
        ['seed 5 scaled',5,natural+scaled],['seed 5 abyss',5,natural+scaled+'&bmAdventureAbyss=1'],
        ['two caveiras',9,directed+scaled],['6x6',12,directed+scaled],['two diabinhos 8x7',23,directed+scaled],['insider',3,directed+scaled,{inside:true}],
        ['four, tactical',14,directed+tactical],['four, three diabinhos',9,directed+tactical],['necromante, tactical',19,directed+tactical],
    ]){
        const was=fight(seed,search,{...options,before:true}),now=fight(seed,search,options);
        console.log(label,'seed',seed,now.size,now.enemies,'spawn',now.spawnMin,'min',was.min,'->',now.min,'stacked',was.stacked,'->',now.stacked,'of',now.samples,'rule',now.contract,'unruled',was.unruled,'->',now.unruled);
        assert(now.spawnMin>=64,label+': spawn spacing');
        assert.equal(now.stacked,0,label+': stacked enemies');
    }
    console.log('arena spacing: ok');
}
