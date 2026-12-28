'use strict';
// 15E.4E.2: every Adventure hole drops Lyra, for 10% of her effective max HP.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
function start(seed,extra=''){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync'+extra);let pkg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,...a){pkg=p;return M.prepareLocal(p,...a);}};
    const run=code=>vm.runInContext(code,c);run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    const s=c.s,A=c.BMAdventureMode;
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const place=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;run('CollisionSystem').sync(s.pc,s.map);};
    const go=target=>{calm();const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
        place(-99,-99);A.stepPhase(s);place(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);calm();return s._bmAdventure.mapIndex===target;};
    const reach=target=>{const seen=new Set(),count=run('BMAdventurePhases.status(s).total');
        const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);
            for(const p of A.phaseStatus(s).portals){if(p.target<0||p.target>=count||seen.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}
            return false;};
        assert(walk(),`seed ${seed}: route`);};
    return {c,s,pkg,run,calm,place,reach,go,Pit:run('PitFallSystem'),Combat:c.BMAdventureCombat};
}
// Walk from a dry neighbour into a hole, through the native movement, until control returns.
function fall(g,label){
    const {s,Pit,place}=g,map=s.map,cells=map.cells,floor=t=>t&&[0,1,2,3].includes(Number(t.tipo));
    for(let x=0;x<cells.length;x++)for(let y=0;y<cells[x].length;y++){
        if(!Pit.isPit(cells[x][y]))continue;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            if(!floor(cells[x+dx]?.[y+dy]))continue;
            place((x+dx+.5)*32,(y+dy+.5)*32);s.pc.vidas=s.pc.maxVidas;s.pc.imune=0;
            for(let i=0;i<60&&!Pit.isFalling(s.pc);i++){s.pc.vx=-dx*120;s.pc.vy=-dy*120;Pit.movePlayer(s.pc,1/60,()=>assert.fail('died'));}
            if(!Pit.isFalling(s.pc))continue; // that neighbour was blocked
            const hp=s.pc.vidas;let hits=0,last=hp;
            for(let i=0;i<120&&Pit.isFalling(s.pc);i++){s.pc.vx=s.pc.vy=0;Pit.movePlayer(s.pc,1/60,()=>assert.fail('died'));if(s.pc.vidas!==last){hits++;last=s.pc.vidas;}}
            const tile=cells[Math.floor(s.pc.x/32)][Math.floor(s.pc.y/32)];
            assert(!Pit.isFalling(s.pc),label+': control back');assert(floor(tile),label+': safe tile');
            assert.equal(hits,1,label+': one hit');assert.equal(hp-s.pc.vidas,Math.max(1,Math.round(s.pc.maxVidas*.1)),label+': 10%');
            // Back on the side she came from, never across the hole.
            assert((s.pc.x/32-.5-x)*dx+(s.pc.y/32-.5-y)*dy>=1,label+': same side');
            for(let i=0;i<60;i++){s.pc.vx=s.pc.vy=0;Pit.movePlayer(s.pc,1/60,()=>{});}
            assert(!Pit.isFalling(s.pc),label+': no second fall');
            // Holding the same direction does not walk straight back in.
            const [ix,iy]=Pit.filterInput(s.pc,-dx,-dy);assert(ix===0&&iy===0,label+': input held');
            return {x,y,dx,dy,max:s.pc.maxVidas};
        }
    }
    assert.fail(label+': no reachable hole');
}
// 15H.5: seed 2 no longer publishes the local lever after the level draw; replaced by 6.
// 15I.2B: walls reserve their depth before planning; shooter seeds chosen again (rooms with holes, same levels).
const cases=[['lever',6,''],['projectiles',21,''],['projectiles-passage',13,'']];
for(const [level,corner,passage] of [[2,3,1],[3,7,23],[4,9,1]])for(const [family,seed] of [['projectiles',corner],['projectiles-passage',passage]])
    cases.push([family,seed,`&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}`]);
for(const [family,seed,extra] of cases){
    const g=start(seed,extra),{pkg,s}=g,entry=[...pkg.puzzles.registry.entries,...(pkg.extraPuzzle?.entry?[pkg.extraPuzzle.entry]:[])].find(e=>e.family===family);
    const map=family==='lever'?pkg.lever.local.mapId:entry.mapId,label=`${family} seed ${seed}${extra?' L'+entry.level:''}`;
    g.reach(map);g.calm();
    const holes=()=>s.map.cells.flat().filter(t=>g.Pit.isPit(t)).length;
    assert(holes()>0,label+': holes are pits');
    if(family!=='lever')assert.equal(holes(),entry.plan.native.tiles.filter(t=>t.tipo===8).length);
    const r=fall(g,label);
    if(family!=='lever'){for(let i=0;i<240;i++){s.pc.vidas=s.pc.maxVidas;s.passo(1/60);}assert(g.c.BMProjectileDungeonRuntime.allStatus(s)[0].shots>0,label+': still firing');}
    const here=s._bmAdventure.mapIndex,away=g.c.BMAdventureMode.phaseStatus(s).portals.find(p=>p.target>=0&&p.open).target,before=holes();
    assert(g.go(away)&&g.go(here),label+': revisit');assert.equal(holes(),before);fall(g,label+' revisit');
    console.log(`ok ${label}: map ${map+1}, hole ${r.x},${r.y}, HP ${r.max}`);
}
// The formula, its independence from defense, and death.
{
    const g=start(6),{s,Combat,c,Pit}=g;
    g.reach(g.pkg.lever.local.mapId);g.calm();
    const max=()=>Combat.sync(s).max,amount=()=>{s.pc.vidas=max();return Combat.fall(s);};
    assert.equal(amount(),Math.round(max()*.1));
    const base=max();c.BMAdventureProgression.grant(s,100000);for(let i=0;i<5;i++)c.BMAdventureAttributePreview.allocate(s,'hp');
    assert(max()>base,'points raise max HP');assert.equal(amount(),Math.round(max()*.1));
    const before=amount();for(let i=0;i<5;i++)c.BMAdventureAttributePreview.allocate(s,'physicalDefense');assert.equal(amount(),before,'no defense');
    // Fatal: low HP dies once, at the end of the animation.
    let deaths=0;
    const hole=fall(g,'formula');s.pc.vidas=1;s.pc.imune=0;Pit.filterInput(s.pc,0,0);
    g.place((hole.x+hole.dx+.5)*32,(hole.y+hole.dy+.5)*32);
    for(let i=0;i<200&&!deaths;i++){if(!Pit.isFalling(s.pc)){s.pc.vx=-hole.dx*120;s.pc.vy=-hole.dy*120;}Pit.movePlayer(s.pc,1/60,()=>deaths++);}
    assert.equal(deaths,1);assert.equal(s.pc.vidas,0,'dead');
    console.log('ok formula, defense and death');
}
console.log('pit fall: ok');
