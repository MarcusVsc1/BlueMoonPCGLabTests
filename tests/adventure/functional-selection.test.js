'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const vm=require('node:vm');
const {createLoader}=require('../core/game-loader');

// None of these URLs selects a puzzle, obstacle, reward, or joint policy.
const cases=[
    {seed:113,theme:'santuario',difficulty:5,kinds:['boots','key','lever'],required:true},
    {seed:55,theme:'santuario',difficulty:5,kinds:['lava-device']},
    {seed:7,theme:'santuario',difficulty:4,kinds:['boots','lever']},
    {seed:10,theme:'fortaleza',difficulty:5,kinds:[],fallback:true}
];
const queryFor=({seed,theme,difficulty},mode)=>
    `seed=${seed}&bmAdventureTheme=${theme}&bmAdventureDifficulty=${difficulty}&bmAdventureBudget=tactical&bmAdventurePlanning=${mode}`;

function inspect(expected) {
    const s=cena1,M=BMAdventureMode,P=BMAdventurePlanningProtocol,A=BMAdventurePhases,material=BMAdventurePhaseMaterialization;
    let pkg,cfg;
    globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(plan,configuration,isCurrent){
        pkg=plan;cfg=configuration;
        return material.prepareLocal(plan,configuration,isCurrent);
    }};
    M.start(s);
    assert.equal(bmAdventureRewards().opportunities.length,0);
    BMTestEnterDungeon(s);
    assert.equal(cfg.jointMode,'functional');
    assert(!cfg.keyDoorMode&&!cfg.lavaMode&&!cfg.leverMode);
    assert(s.spritesE.some(enemy=>BMAdventureMapContracts.hostile(enemy)));
    assert.equal(A.puzzlesAt(s).length,0);
    const rows=bmAdventureRewards().opportunities;
    const proof=BMAdventureFunctionalDependencies.analyze(pkg);
    assert(proof.valid);
    assert.deepEqual([...proof.bindings.map(b=>b.adapter).sort()],expected.kinds);
    const joint=pkg.joint;
    const puzzles=pkg.puzzles.registry.entries.map(({id,family,level,mapId})=>({id,family,level,mapId}));
    if(expected.fallback){
        assert(joint.functionalFallback.attempts.some(a=>a.status==='refused'));
        return {selected:joint.selected,puzzles,refused:joint.functionalFallback.attempts,
            fallbackAttempts:joint.attempts,legacyFallback:true};
    }
    assert.equal(joint.policy.version,'functional-selection-v1');
    assert.equal(joint.ledger.spent,pkg.puzzles.registry.entries.length);
    const native=BMAdventurePhasePuzzles.planBudgetCandidate(cfg,BMAdventurePuzzleNative.dependencies(),cfg.puzzleBudget);
    assert.equal(P.encode(native.puzzles),P.encode(pkg.puzzles),'no additional or replaced puzzles');
    assert.equal(P.encode(native.maps),P.encode(pkg.maps),'no replacement of the certified native maps');
    assert(proof.safe.exitReachable&&proof.safe.trappedStates===0&&joint.proof.dry.exitReachable);
    assert(proof.omissions.every(o=>o.complete&&o.bypass.length===0));
    for(const e of pkg.puzzles.registry.entries){
        const material=rows.filter(row=>row.source===e.id);
        const binding=proof.bindings.find(b=>b.sourceId===e.id);
        if(e.family==='maze-passage')assert.equal(material.length,0);
        if(binding)assert(material.length===1&&material[0].dependency&&material[0].type!=='heart');
    }
    assert(!rows.some(row=>row.category==='consumable'));
    for(const id of joint.proof.required){
        assert(pkg.puzzles.registry.entries.find(e=>e.id===id).level<=2);
        assert(proof.omissions.some(o=>o.source===id&&!o.exitReachable));
        assert(rows.some(r=>r.source===id&&r.required));
    }
    let highDifficulty;
    if(expected.required){
        assert(pkg.keyDoor&&pkg.environment&&pkg.lever);
        assert(joint.proof.required.includes(pkg.keyDoor.door.rewardSource));
        const corrupt=structuredClone(pkg);
        corrupt.keyDoor.door.rewardSource=pkg.lever.rewardSource;
        assert.throws(()=>P.validatePackage(corrupt,cfg,0),/overlay replay mismatch/);
        const repeated=BMAdventurePhasePuzzles.planPhase(cfg,BMAdventurePuzzleNative.dependencies());
        assert.equal(P.encode(repeated),P.encode(pkg));
        // Exercise the progression filter directly: the standard URL requests N1 puzzles.
        const highCfg={...cfg,naturalLevel:3};
        const high=BMAdventurePhasePuzzles.planPhase(highCfg,BMAdventurePuzzleNative.dependencies());
        assert(high.puzzles.registry.entries.some(e=>e.level===3));
        P.validatePackage(high,highCfg,0);
        assert(!(high.joint.proof.required??[]).length,'N3 cannot supply a mandatory functional reward');
        const refused=high.joint.functionalFallback?.attempts??high.joint.attempts;
        assert(refused.some(a=>a.reason==='no-eligible-source:key-door:mandatory'));
        highDifficulty={levels:high.puzzles.registry.entries.map(e=>e.level),required:[],
            rejectedSource:'no-eligible-source:key-door:mandatory'};
    }
    return {selected:joint.selected,puzzles,refused:joint.attempts.filter(a=>a.status==='refused'),
        bindings:proof.bindings,required:joint.proof.required,spatial:joint.proof.spatial,
        stateCount:proof.safe.states,softlockStates:proof.safe.trappedStates,
        omissions:proof.omissions,exitWitness:proof.safe.exitWitness,highDifficulty};
}

function test(root=path.resolve(__dirname,'../..')){
    const load=createLoader(root,{preparation:'current'});
    return cases.map(spec=>{
        const query=queryFor(spec,'sync'), context=load(spec.seed,12,true,query.replace(/^seed=[^&]+&/,''));
        context.assert=assert;
        const result=vm.runInContext(`(${inspect})(${JSON.stringify(spec)})`,context,{timeout:30000});
        return {...spec,query,...result};
    });
}

if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test,cases,queryFor};
