'use strict';
// 15E.4D: anti-lava boots delivered by a Sokoban are certified on the solved board.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current',oldLavaWeight:true});
function start(seed,query=''){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync'+query);let pkg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,...a){pkg=p;return M.prepareLocal(p,...a);}};
    vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);
    return {c,s:c.s,pkg,run:code=>vm.runInContext(code,c)};
}
assert(start(263).pkg,'seed 263 plans');
// 15H.4B: the N1 board changed; seed 28 replaced by 44 (boots again on a permanent wall of the solved board).
// 15H.5: the level draw changed seed 44; replaced by 822 (same kind of board, rare: 6 seeds in 1600).
// 15I.2B: walls reserve their depth before planning; same kind of board now taken from the directed optional lava, where it is common.
const {c,s,pkg,run}=start(2,'&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLava=reward-optional');
const A=c.BMAdventureMode,E=c.BMAdventureEquipment,C=run('CollisionSystem');
const env=pkg.environment??pkg.joint.environment,{boots,terrains}=env.plan,wet=terrains[0];
const record=id=>pkg.maps.find(m=>m.mapId===id);
assert.equal(record(boots.mapId).permanentMatrix[boots.cell.y][boots.cell.x],6,'the plan keeps the permanent wall');
assert.equal(record(boots.mapId).matrix[boots.cell.y][boots.cell.x],0);
const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;};
const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
const go=target=>{calm();const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
    put(-99,-99);A.stepPhase(s);put(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);calm();return s._bmAdventure.mapIndex===target;};
function reach(target){
    const seen=new Set(),count=run('BMAdventurePhases.status(s).total');
    const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);
        for(const p of A.phaseStatus(s).portals){calm();if(p.target<0||p.target>=count||seen.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}
        return false;};
    assert(walk(),'route to map '+(target+1));
}
reach(boots.mapId);
const offer=()=>E.available(s).find(o=>o.item.id==='lava-boots');
assert(!offer(),'nothing before solving');
const puzzle=s.sokobans.find(p=>p._bmAdventureSokoban),plan=c.BMAdventureSokoban.snapshot(s).plan;
const tile=i=>({x:plan.rect.x+i%plan.rect.w,y:plan.rect.y+Math.floor(i/plan.rect.w)});
for(const move of plan.solution){
    const from=tile(move.from),to=tile(move.to),stand=tile(move.stand),box=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y);
    put((stand.x+.5)*32,(stand.y+.5)*32);assert(C.pushBox(box,s.pc,to.y>from.y?0:to.x<from.x?1:to.x>from.x?2:3));C.tickRuneSlide(box,1);
}
for(let i=0;i<600&&!offer();i++){put(s.pc.x,s.pc.y);s.passo(1/60);}
// The offer lands on the centre of the solved board, inside the certified cell.
assert(offer(),'boots materialize');assert.deepEqual([offer().x,offer().y],[(plan.rect.x+plan.rect.w/2)*32,(plan.rect.y+plan.rect.h/2)*32]);
assert.deepEqual([Math.floor(offer().x/32),Math.floor(offer().y/32)],[boots.cell.x,boots.cell.y]);
assert.equal(s.map.cells[boots.cell.x][boots.cell.y].tipo,0);assert(!C.solid(s.map,boots.cell.x,boots.cell.y,s.pc));
const chest=c.BMAdventureChest.status(s).find(v=>v.id==='lava-boots');
if(chest){
    put(chest.x,chest.y+40);
    s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o.props?.subtipo==='bau'&&o.x===chest.x,mover(){}});
    c.BMAdventureChest.update(s,0);s.spritesT.pop();put(-99,-99);for(let i=0;i<60;i++)c.BMAdventureChest.update(s,1/60);
}
const at=c.BMAdventureChest.position(s,offer());put(at.x,at.y);
const found=E.nearby(s);assert.equal(found?.item.id,'lava-boots','collectable');
// Without the boots the lava hurts; with them it can be crossed.
reach(wet.mapId);
const lava=wet.cells.find(p=>s.map.cells[p.x][p.y].tipo===5),cross=()=>{put((lava.x+.5)*32,(lava.y+.5)*32);s._bmLavaContact=null;const hp=s.pc.vidas;s.updateLavaTerrain(s.map.cells[lava.x][lava.y],.1);return hp-s.pc.vidas;};
assert(cross()>0,'lava hurts without the boots');
reach(boots.mapId);put(at.x,at.y);const again=E.nearby(s)??found;assert(E.replace(s,again),'equips');
assert(E.snapshot(s).some(i=>i.id==='lava-boots'));
reach(wet.mapId);assert.equal(cross(),0,'protected on lava');assert(s.pc.lavaImmunity);
console.log('lava sokoban boots: ok');
