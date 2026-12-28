'use strict';
// 15E.4E: rare lava in F1; its ringed treasure is a planned material reward in a red chest.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
function start(seed){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync');let pkg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,...a){pkg=p;return M.prepareLocal(p,...a);}};
    const run=code=>vm.runInContext(code,c);run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    const s=c.s,A=c.BMAdventureMode,E=c.BMAdventureEquipment,R=c.BMAdventureRewardRuntime,Chest=c.BMAdventureChest;
    const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;};
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const go=target=>{calm();const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
        put(-99,-99);A.stepPhase(s);put(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);calm();return s._bmAdventure.mapIndex===target;};
    const reach=target=>{const seen=new Set(),count=run('BMAdventurePhases.status(s).total');
        const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);
            for(const p of A.phaseStatus(s).portals){calm();if(p.target<0||p.target>=count||seen.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}
            return false;};
        assert(walk(),`seed ${seed}: route to map ${target+1}`);};
    const leaveAndReturn=()=>{const here=s._bmAdventure.mapIndex,away=A.phaseStatus(s).portals.find(p=>p.target>=0).target;put(-99,-99);assert(go(away));assert(go(here));};
    return {c,s,pkg,run,put,reach,leaveAndReturn,E,R,Chest,C:run('CollisionSystem')};
}
const rows=g=>g.R.snapshot(g.s,{phase:0}).opportunities;
// 15H.5: the level draw changed seeds 49 and 240; replaced by 29 and 102 (same treasure categories).
// 15I.2B: walls reserve their depth before planning; seed 308 replaced by 77 (another map with optional lava).
for(const [seed,category] of [[21,'equipment'],[29,'consumable'],[102,'money'],[77,'consumable']]){
    const g=start(seed),{s,pkg,put}=g,plan=(pkg.environment??pkg.joint.environment).plan,wet=plan.terrains[0],cell=wet.target.cell;
    const [row,...more]=rows(g).filter(r=>r.family==='lava-treasure');assert(row&&!more.length,`seed ${seed}: one treasure`);
    if(category)assert.equal(row.category,category);assert.notEqual(row.category,'skill');
    assert(!rows(g).some(r=>r.type==='lava-reward'),'no fixed lava item');
    // Shared equipment budget: the boots count, the treasure only gets what the plan left.
    const budget=g.R.equipmentPlan(s);assert.equal(JSON.stringify(budget.functional),'["boots"]');assert(budget.offers.length+1<=budget.target);
    g.reach(wet.mapId);
    assert(!g.E.available(s).some(o=>o.item.id.startsWith('lava-reward')),'no Lâmina lunar');
    const at={x:(cell.x+.5)*32,y:(cell.y+.5)*32};
    const items=()=>[...new Set([...s.spritesPoder,...s.estagio.sprites])].filter(i=>i._bmChest&&Math.hypot(i.x-at.x,i.y-at.y)<40&&!s.toRemove.includes(i));
    const [item,...extra]=items();assert(item&&!extra.length,`seed ${seed}: materialized once`);
    assert.equal(item._bmChest.color,'red');assert(item._bmChestLocked);
    assert.equal(item.props.equipmentId??item.props.consumableId??(item.props.moneyValue?'money':null),row.type,'planned = materialized');
    const lava=()=>wet.cells.filter(p=>s.map.cells[p.x][p.y].tipo===5).length,wetBefore=lava();
    if(!plan.mechanisms.length){assert.equal(wetBefore,wet.cells.length);const p=wet.cells[0];put((p.x+.5)*32,(p.y+.5)*32);s._bmLavaContact=null;const hp=s.pc.vidas;s.updateLavaTerrain(s.map.cells[p.x][p.y],.1);assert(hp>s.pc.vidas,'lava hurts without boots');}
    g.leaveAndReturn();assert.equal(items().length,1,'kept closed on revisit');assert.equal(g.Chest.status(s).filter(c=>c.color==='red').length,1);
    const chest=item._bmChest;put(at.x,at.y+40);s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===chest.body,mover(){}});g.Chest.update(s,0);s.spritesT.pop();
    put(-99,-99);for(let i=0;i<60;i++)g.Chest.update(s,1/60);
    assert(!item._bmChestLocked,'opened');assert.equal(lava(),wetBefore,'opening never drains');
    put(item.x,item.y);
    if(category==='money'){const before=c=>c.BMAdventureMoney.balance(s);const start=before(g.c);for(let i=0;i<200&&before(g.c)===start;i++){put(item.x,item.y);s.passo(1/60);}assert(before(g.c)>=start+20,'coins collected');}
    else if(category==='equipment'){const offer=g.E.nearby(s);assert.equal(offer?.item.id,row.type);assert(g.E.replace(s,offer));s.removeSprites();}
    else if(category){s.checaColisao(1/60);s.removeSprites();}
    if(category){
        assert.equal(rows(g).find(r=>r.family==='lava-treasure').acquired,1,`seed ${seed}: acquired`);
        g.leaveAndReturn();assert.equal(items().filter(i=>s.spritesPoder.includes(i)&&!s.inventory.hidden(i)).length,0,'never duplicated');
    }
    if(plan.mechanisms.length){const device=s.spritesO.find(o=>o.props.subtipo==='alavanca');assert(device,'drain lever');device.event.call(device);assert(lava()<wetBefore||wetBefore===0,'drains');}
    console.log(`ok seed ${seed} ${row.category} ${row.type}${plan.mechanisms.length?' (drain)':''}`);
}
// The weight only touches F1: later phases keep lava as likely as the other families.
{
    const P=start(1).c.BMAdventureObstacleSelectionPolicy,share=phaseId=>{let n=0;for(let i=0;i<4000;i++)n+=P.policy({seed:String(i),budget:2,phaseId}).requestedFamilies.includes('lava');return n/4000;};
    assert(share(0)<.12&&share(1)>.3,`${share(0)} ${share(1)}`);
}
console.log('lava treasure: ok');
