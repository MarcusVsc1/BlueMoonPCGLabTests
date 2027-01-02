'use strict';
// 15E.4A: F1 equipment planning. Pure draw first, then real generated dungeons.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
const game=(seed)=>{const c=loader(seed,12,false,'bmAdventurePlanning=sync');vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',c);return c;};
const plain=v=>JSON.parse(JSON.stringify(v));
const c=game(1),R=c.BMAdventureRewardRuntime,E=c.BMAdventureEquipment;
const sources=['a','b','c','d'].map((id,i)=>({id,mapId:i+1,family:'spikes',replaces:{type:'money',category:'money'}}));
{
    const N=20000;let extra=0,uncommon=0,total=0;const slots={},ids=new Set();
    for(let seed=0;seed<N;seed++){
        const p=R.planEquipment(seed,0,sources);
        assert(p.target===1||p.target===2);extra+=p.target-1;assert.equal(p.offers.length,p.target);assert.equal(p.deficit,0);
        assert.equal(new Set(p.offers.map(o=>o.source)).size,p.offers.length,'one reward per source');
        for(const o of p.offers){const item=E.get(o.itemId);total++;uncommon+=o.rarity==='uncommon';slots[o.slot]=(slots[o.slot]??0)+1;ids.add(o.itemId);
            assert.equal(item.slot,o.slot);assert.equal(item.rarity,o.rarity);assert.equal(o.level,0);assert.deepEqual(plain(o.replaces),{type:'money',category:'money'});}
    }
    assert(Math.abs(extra/N-.2)<.01,'extra '+extra/N);assert(Math.abs(uncommon/total-.25)<.01,'uncommon '+uncommon/total);
    for(const n of Object.values(slots))assert(Math.abs(n/total-.25)<.01,JSON.stringify(slots));
    assert.equal(ids.size,23);assert(!ids.has('sword-iron'),'the initial sword is never offered');
    assert.deepEqual(plain(R.planEquipment(5,0,sources)),plain(R.planEquipment(5,0,[...sources].reverse())),'independent of source order');
    // Functional equipment shares the budget and weighs its slot down.
    let boots=0,offers=0;
    for(let seed=0;seed<N;seed++){const p=R.planEquipment(seed,0,sources,['boots']);assert.equal(p.offers.length,p.target-1);for(const o of p.offers){offers++;boots+=o.slot==='boots';}}
    assert(Math.abs(boots/offers-1/7)<.02,'boots weight '+boots/offers); // 1/2 against three weights of 1
    const two=R.planEquipment(3,0,sources,['boots','sword']);assert.equal(two.offers.length,0);assert.equal(two.deficit,0);
    assert.equal(R.planEquipment(3,0,[],[],0).cause,'no-corner-puzzle');assert.equal(R.planEquipment(3,0,[],[],2).cause,'sources-used-by-skills');
    // 15M.3: a F2 tem a própria política; a F3 ainda não tem nenhuma.
    {const seen={},plans=1200;let total=0;for(let seed=0;seed<plans;seed++){const p=plain(R.planEquipment(seed,1,sources));assert.deepEqual(p,plain(R.planEquipment(seed,1,sources)));assert(p.offers.length>=1&&p.offers.length<=2);total+=p.offers.length;for(const o of p.offers){seen[o.rarity]=(seen[o.rarity]??0)+1;assert.equal(o.level,0);}}
     assert(Math.abs(total/plans-1.4)<.05,'chance adicional '+total/plans);for(const [k,v] of [['common',.45],['uncommon',.45],['rare',.1]])assert(Math.abs(seen[k]/total-v)<.04,k+' '+seen[k]/total);}
    assert.equal(R.planEquipment(3,2,sources),null);
}
// Real dungeons: eligible sources, skill minimum and dependencies untouched, determinism.
let planned=0;
for(const seed of [1,2,3,9,10,31,42,113]){
    const g=game(seed),run=g.BMAdventureRewardRuntime,p=plain(run.equipmentPlan(g.s)),rows=run.snapshot(g.s,{phase:0}).opportunities;
    assert(p,'seed '+seed);assert(rows.some(o=>o.category==='skill'),'skill minimum');
    for(const o of p.offers){
        const row=rows.find(r=>r.source===o.source&&r.map===o.map);
        assert(row,'source '+o.source);assert.equal(row.family,o.family);assert(!/passage/.test(o.family));
        assert.notEqual(row.category,'skill');assert.equal(row.dependency,null,'functional binding kept');
        assert.equal(row.category,'equipment','equipment replaces the material');assert.equal(row.type,o.itemId);planned++;
    }
    assert(p.offers.length+p.functional.length>=p.target||p.cause,'deficit explained');
    const again=game(seed);assert.deepEqual(plain(again.BMAdventureRewardRuntime.equipmentPlan(again.s)),p,'determinism '+seed);
}
assert(planned>0);
// 15E.4A.2: one extra corner puzzle after the obstacles; the original package is untouched.
{
    let added=0;
    for(const seed of [1,3,10,42]){
        const g=game(seed);let cfg,pkg;
        const M=g.BMAdventurePhaseMaterialization;
        g.BMAdventurePhaseMaterialization={...M,prepareLocal(p,c,current){pkg=p;cfg=c;return M.prepareLocal(p,c,current);}};
        vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);',g);
        const x=pkg.extraPuzzle,entries=pkg.puzzles.registry.entries;assert(x,'extra puzzle planned in F1');
        assert.equal(entries.length,pkg.joint.ledger.localSpent,'original budget kept');
        if(x.status!=='planned')continue;added++;
        assert(!x.entry.family.endsWith('passage'));assert(entries.every(e=>e.mapId!==x.entry.mapId));
        assert.equal(g.BMAdventurePlanningProtocol.validatePackage(pkg,cfg,0),true);
        const bad={...pkg,extraPuzzle:{...x,entry:{...x.entry,mapId:entries[0].mapId}}};
        assert.throws(()=>g.BMAdventurePlanningProtocol.validatePackage(bad,cfg,0),'extra puzzle on a used map');
    }
    assert(added>0);
}
console.log('equipment plan: ok, offers',planned);
