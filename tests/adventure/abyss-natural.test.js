'use strict';
// 15F.4: the abyss in the natural F1 draw (no abyss parameter). Play checks come from the directed suites.
const assert=require('node:assert/strict');
const corner=require('./abyss-corner.test.js'),passage=require('./abyss-passage.test.js');
const natural='bmAdventurePlanning=sync',tactical=natural+'&bmAdventureDifficulty=3&bmAdventureBudget=tactical';
// Draw contract: one ticket per slot with both variants, budget kept, certificates accepted.
const orders=new Set();
// 15H.5: seeds chosen again after the level draw; both abyss levels (and surface widths) are exercised.
// 15I.2B: walls reserve their depth before planning; seeds chosen again with the same criterion.
for(const [seed,search] of [[8,natural],[26,natural],[38,natural],[64,natural],[85,natural],[4,natural],[17,natural],[6,tactical],[2,tactical]]){
    const {c,pkg,cfg}=corner.start(seed,search),r=pkg.puzzles.registry;
    assert(!('abyss' in cfg));assert(r.entries.length<=r.budget,`seed ${seed}: budget`);
    const all=[...r.entries,...(pkg.extraPuzzle?.entry?[pkg.extraPuzzle.entry]:[])];
    assert(all.filter(e=>e.family.startsWith('abyss')).length===1,`seed ${seed}: one abyss`);
    for(const s of r.slots){const drawn=s.attempts.filter(a=>a.family.startsWith('abyss'));assert(drawn.length<=1);
        for(const a of drawn){assert.equal(a.family,'abyss');orders.add(a.variants[0].model);}}
    assert(c.BMAdventurePlanningProtocol.validatePackage(pkg,cfg,0),`seed ${seed}: certificate`);
}
assert(orders.has('native')&&orders.has('passage'),'both variants are tried first somewhere');
// Corner: fall, traversal, red chest, reward, revisit, sync/Worker.
const rewards=[];
for(const [seed,search] of [[4,natural],[26,natural],[38,natural],[57,natural]]){
    const out=corner.play(seed,search);assert(out,`seed ${seed}: corner`);assert(out.chest,`seed ${seed}: chest`);
    rewards.push(out.reward);console.log(JSON.stringify(out));
}
// Passage: both directions, falls, revisit, no reward, sync/Worker.
for(const [seed,search] of [[8,natural],[64,natural],[85,natural],[2,tactical]]){
    const out=passage.play(seed,search);assert(out,`seed ${seed}: passage`);console.log(JSON.stringify(out));
}
console.log('abyss natural: ok');
