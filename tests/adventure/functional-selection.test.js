'use strict';
const assert=require('node:assert/strict');
const {pinPreBarrierFamilies:pinned}=require('../core/adventure-flow');
const path=require('node:path');
const vm=require('node:vm');
const {createLoader}=require('../core/game-loader');

// None of these URLs selects a puzzle, obstacle, reward, or joint policy.
const cases=[
    {seed:113,theme:'santuario',difficulty:5,kinds:['key','lever'],required:true},
    {seed:55,theme:'santuario',difficulty:5,kinds:['lava-device']},
    {seed:7,theme:'santuario',difficulty:4,kinds:['lever']},
    {seed:10,theme:'fortaleza',difficulty:5,kinds:[],fallback:true}
];
const queryFor=({seed,theme,difficulty},mode)=>
    `seed=${seed}&bmAdventureTheme=${theme}&bmAdventureDifficulty=${difficulty}&bmAdventureBudget=tactical&bmAdventurePlanning=${mode}`;

function inspect(expected,skillsOnly) {
    const s=cena1,M=BMAdventureMode,P=BMAdventurePlanningProtocol,A=BMAdventurePhases,material=BMAdventurePhaseMaterialization;
    let pkg,cfg,prepared;
    globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(plan,configuration,isCurrent){
        pkg=plan;cfg=configuration;
        return prepared=material.prepareLocal(plan,configuration,isCurrent);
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
    const R=BMAdventureRewardRuntime;
    const eligible=puzzles.filter(e=>!proof.bindings.some(b=>b.sourceId===e.id));
    const natural=R.selectPuzzleSkills(pkg.seed,pkg.phaseId,eligible);
    assert.deepEqual([...natural],[...R.selectPuzzleSkills(pkg.seed,pkg.phaseId,[...eligible].reverse())]);
    assert.equal(R.selectPuzzleSkills(pkg.seed,pkg.phaseId+1,eligible).size,0);
    assert(natural.size<=2);
    // O plano publicado aplica o mínimo configurado de F1 depois do sorteio natural.
    assert.equal(pkg.phaseId,0);
    const policy=R.skillPolicy(0,{opportunities:[]});
    const {skills,deficit}=R.applySkillMinimum(pkg.seed,0,eligible,natural,policy);
    assert.equal(deficit,eligible.length?0:1);
    if(eligible.length)assert(skills.size>=1);
    for(const entry of pkg.puzzles.registry.entries){
        const matches=rows.filter(row=>row.source===entry.id);
        if(entry.family==='maze-passage'){
            assert.equal(matches.length,0);
            continue;
        }
        assert.equal(matches.length,1);
        const [reward]=matches;
        if(proof.bindings.some(b=>b.sourceId===entry.id)){
            assert(reward.dependency&&reward.category!=='skill'&&reward.type!=='heart');
            continue;
        }
        if(skills.has(entry.id)){
            assert.equal(reward.type,'skill-choice');
            assert.equal(reward.quantity,1);
            continue;
        }
        const selected=R.selectMaterial(pkg.seed,pkg.phaseId,entry);
        assert.equal(reward.type,selected.type);
        assert.equal(reward.quantity,selected.quantity);
    }
    if(skillsOnly){
        const families=['maze','spikes','mirrors','mimic','sokoban'];
        for(const family of families)for(let level=1;level<=4;level++){
            const entry={id:`phase:0:map:2:${family}`,family,level};
            let hits=0;
            for(let seed=1;seed<=128;seed++)hits+=R.selectPuzzleSkills(seed,0,[entry]).size;
            assert(Math.abs(hits-64)<20,`${family} N${level}: ${hits}/128`);
        }
        assert.equal(R.selectPuzzleSkills(pkg.seed,0,[{id:'passage',family:'maze-passage'}]).size,0);
        return {skills:[...skills],rows:rows.filter(row=>row.family).map(row=>row.type)};
    }
    if(expected.seed===10){
        const quantities={1:5,2:6,3:7,4:8};
        const local={_bmMode:s._bmMode,stageIndex:s.stageIndex,gamer:s.gamer,
            _bmAdventure:{...s._bmAdventure,mapIndex:rows.find(r=>r.family==='mirrors').map}};
        assert.throws(()=>R.prepare(local,prepared,true,{1:0}),/quantidade/);
        assert.equal(R.snapshot(local).opportunities.length,0);
        R.prepare(local,prepared,true,quantities)();
        const altered=R.snapshot(local).opportunities.find(r=>r.family==='mirrors');
        assert.equal(altered.quantity,5);
        assert.equal(R.createPuzzleItems(local,'mirrors',1,1).length,5);

        for(const family of ['maze','spikes','mirrors','mimic','sokoban']){
            for(let level=1;level<=4;level++){
                const entry={family,level,id:`phase:0:map:2:${family}`};
                const eligible=level<=2&&family==='spikes'
                    ? ['heart','hp-potion','mana-potion'] : ['hp-potion','mana-potion'];
                const draws=new Map(eligible.map(type=>[type,0]));
                for(let seed=1;seed<=600;seed++){
                    const reward=R.selectMaterial(seed,0,entry,quantities);
                    assert.deepEqual(reward,R.selectMaterial(seed,0,entry,quantities));
                    assert(draws.has(reward.type));
                    assert.equal(reward.quantity,reward.type==='heart'?1:quantities[level]);
                    assert.equal(R.selectMaterial(seed,0,entry).quantity,reward.type==='heart'?1:level);
                    draws.set(reward.type,draws.get(reward.type)+1);
                }
                for(const count of draws.values()) assert(Math.abs(count-600/eligible.length)<50);
            }
        }
        assert.equal(R.selectMaterial(55,0,{family:'maze-passage',level:1}),null);
    }
    if(expected.fallback){
        assert(joint.functionalFallback.attempts.some(a=>a.status==='refused'));
        return {selected:joint.selected,puzzles,refused:joint.functionalFallback.attempts,
            fallbackAttempts:joint.attempts,legacyFallback:true};
    }
    assert.equal(joint.policy.version,'functional-selection-v3');
    assert.equal(joint.ledger.spent,pkg.puzzles.registry.entries.length);
    const native=BMAdventurePhasePuzzles.planBudgetCandidate(cfg,BMAdventurePuzzleNative.dependencies(),cfg.puzzleBudget);
    assert.equal(P.encode(native.puzzles),P.encode(pkg.puzzles),'no additional or replaced puzzles');
    assert.equal(P.encode(native.maps),P.encode(pkg.maps),'no replacement of the certified native maps');
    assert(proof.safe.exitReachable&&proof.safe.trappedStates===0&&joint.proof.dry.exitReachable);
    assert(proof.omissions.every(o=>o.complete&&o.bypass.length===0));
    for(const id of joint.proof.required){
        assert(pkg.puzzles.registry.entries.find(e=>e.id===id).level<=2);
        assert(proof.omissions.some(o=>o.source===id&&!o.exitReachable));
        assert(rows.some(r=>r.source===id&&r.required));
    }
    let highDifficulty;
    if(expected.required){
        assert(pkg.keyDoor&&pkg.lever&&!pkg.environment);
        assert(rows.some(row=>row.family==='maze'&&!row.dependency&&row.type!=='heart'));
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

function test(root=path.resolve(__dirname,'../..'),skillsOnly=false){
    const load=createLoader(root,{preparation:'current'});
    return cases.filter(spec=>!skillsOnly||[55,113].includes(spec.seed)).map(spec=>{
        const query=queryFor(spec,'sync'), context=pinned(load(spec.seed,12,true,query.replace(/^seed=[^&]+&/,'')));
        context.assert=assert;
        const result=vm.runInContext(`(${inspect})(${JSON.stringify(spec)},${skillsOnly})`,context,{timeout:30000});
        return {...spec,query,...result};
    });
}

function testSaturation(root=path.resolve(__dirname,'../..')){
    const native=[
        {id:'mirrors',family:'mirrors',mapId:4,slot:1,level:1},
        {id:'maze',family:'maze',mapId:5,slot:2,level:1},
        {id:'sokoban',family:'sokoban',mapId:1,slot:3,level:1}
    ];
    const request=['key-door:mandatory','lever:local','lava:optional'];
    const door={status:'planned',door:{rewardSource:'mirrors',targetComponent:6,keyMap:4,mountMap:2,targetMap:6}};
    const lever={status:'planned',rewardSource:'sokoban',local:{mapId:1}};
    const lava={status:'planned',rewardSource:'maze'};
    const make=(entries,required,order=request)=>{
        const certificates=[];
        const sandbox=vm.createContext({
            BMAdventureObstacleSelectionPolicy:{policy:input=>({...input,order:[order]})},
            BMAdventureObstacleBudgetPlan:{checkBase:base=>base.puzzles.registry},
            BMAdventureSkillOfferPolicy:require('../../model/AdventureSkillOfferPolicy'),
            BMAdventureKeyDoorPlan:{create:(_base,_mode,{sourceId})=>sourceId==='mirrors'?door:{status:'refused'}},
            BMAdventureLavaPhasePlan:{create:(_base,_mode,_a,_b,{sourceId})=>sourceId==='maze'?lava:{status:'refused'}},
            BMAdventureLeverPhasePlan:{create:(_base,_mode,sourceId)=>sourceId==='sokoban'?lever:{status:'refused'}},
            BMAdventureObstacleJointPlan:{certifyFunctional:(_base,overlays)=>{
                const proof={overlays:Object.keys(overlays)};
                certificates.push(proof);
                return {status:'planned',proof};
            }},
            BMAdventureFunctionalDependencies:{analyze:pkg=>{
                const sources=[pkg.keyDoor?.door.rewardSource,pkg.lever?.rewardSource,pkg.environment?.rewardSource].filter(Boolean);
                return {valid:true,bindings:sources.map(sourceId=>({sourceId})),
                    omissions:sources.map(source=>({source,exitReachable:!required.includes(source)}))};
            }}
        });
        const code=require('node:fs').readFileSync(path.join(root,'model/AdventureFunctionalSelection.js'),'utf8');
        vm.runInContext(code,sandbox,{filename:'model/AdventureFunctionalSelection.js'});
        const base={graph:{entry:0,exit:6},puzzles:{registry:{entries}}};
        const input={seed:'113',phaseId:0,budget:3};
        const F=sandbox.BMAdventureFunctionalSelection;
        const result=F.select(input,base);
        const {overlays,...joint}=result;
        if(overlays)assert(F.validate(input,base,{...overlays,joint}));
        assert.strictEqual(base.puzzles.registry.entries,entries);
        return {result,certificates,validate:pkg=>F.validate(input,base,pkg)};
    };
    const {result,certificates,validate}=make(native,['mirrors','sokoban']);
    assert.deepEqual(Array.from(result.proof.required),['mirrors','sokoban']);
    assert.strictEqual(result.overlays.keyDoor,door);
    assert.strictEqual(result.overlays.lever,lever);
    assert(!result.overlays.environment);
    assert.deepEqual(certificates.slice(0,2).map(proof=>Array.from(proof.overlays)),[
        ['keyDoor','lever','environment'],['keyDoor','lever']
    ]);
    const {overlays,...joint}=result;
    assert.throws(()=>validate({...overlays,environment:lava,joint}),/overlay replay mismatch/);
    const allRequired=make(native,['mirrors','sokoban','maze']).result;
    assert(allRequired.attempts.some(row=>row.reason==='skill-offer-minimum'));
    assert.strictEqual(allRequired.overlays.keyDoor,door);
    assert.strictEqual(allRequired.overlays.lever,lever);
    assert(!allRequired.overlays.environment,'o subconjunto deve ser certificado sem a drenagem saturante');
    const passage={id:'passage',family:'maze-passage',mapId:2,slot:2,level:1};
    const optionalOnly=make([native[1],passage],[],['lava:optional']).result;
    assert.equal(optionalOnly.selected.length,0);
    assert.equal(optionalOnly.ledger.localSpent,2);
    // Sobra outra fonte material, portanto as botas opcionais podem permanecer.
    assert.strictEqual(make([native[0],native[1]],[],['lava:optional']).result.overlays.environment,lava);
    return 'Saturação funcional: OK';
}
function testStructuralMinimum(root=path.resolve(__dirname,'../..')){
    const spec={seed:1076,theme:'santuario',difficulty:1};
    const context=pinned(createLoader(root,{preparation:'current'})(spec.seed,12,false,queryFor(spec,'sync').replace(/^seed=[^&]+&/,'')));
    context.assert=assert;
    return vm.runInContext(`(()=>{
        const s=cena1, material=BMAdventurePhaseMaterialization, P=BMAdventurePlanningProtocol;
        const F=BMAdventurePhasePuzzles, D=BMAdventureFunctionalDependencies;
        let pkg,cfg;
        globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(plan,config,...args){
            pkg=plan;cfg=config;
            return material.prepareLocal(plan,config,...args);
        }};
        BMAdventureMode.start(s);
        BMTestEnterDungeon(s);
        const history=bmAdventureRewards();
        const rows=history.opportunities.filter(row=>row.type==='skill-choice');
        assert.equal(rows.length,1);
        assert.equal(rows[0].family,'spikes');
        assert(!rows[0].dependency);
        assert.equal(history.skillDeficits.length,0);
        assert(pkg.joint.functionalFallback.attempts.some(row=>row.reason==='skill-offer-minimum'&&
            row.choices.some(choice=>choice.source==='phase:0:map:2:sokoban')));
        assert(pkg.joint.attempts.some(row=>row.reason==='skill-offer-minimum'));
        assert(pkg.joint.proof.dry.exitReachable);
        assert(pkg.joint.ledger.spent<=cfg.puzzleBudget);
        assert(pkg.puzzles.registry.entries.length<=cfg.puzzleBudget);
        assert.equal(P.encode(F.planPhase(cfg,BMAdventurePuzzleNative.dependencies())),P.encode(pkg));

        // Even the empty obstacle fallback must refuse if native planners cannot
        // supply a material source, and replay must reject a saturated old draft.
        const deps=BMAdventurePuzzleNative.dependencies(), baseCfg={...cfg};
        delete baseCfg.jointMode;
        const native=F.planBudgetCandidate(baseCfg,deps,cfg.puzzleBudget);
        const lever=BMAdventureLeverPhasePlan.create(native,'reward-local-sokoban','phase:0:map:2:sokoban');
        assert.equal(lever.status,'planned');
        const certificate=D.analyze({...native,lever});
        assert(certificate.valid&&certificate.omissions.some(o=>!o.exitReachable));
        assert.throws(()=>BMAdventureObstaclePackage.validate({...native,lever,joint:{}},cfg),/skill-offer-minimum/);
        const directedCfg={...baseCfg,leverMode:'reward-local-sokoban'};
        assert.throws(()=>material.prepareLocal({...native,lever},directedCfg,()=>true),/skill-offer-minimum/);
        const refused={...deps};
        for(const name of ['Sokoban','Mirror','Mimic','Maze','Spike']){
            const key='BMAdventure'+name+'PhasePlan';
            refused[key]={...deps[key],create:()=>({status:'refused',reason:'no-geometric-candidate'})};
        }
        assert.throws(()=>F.planPhase(cfg,refused),/fallback unavailable \\(skill-offer-minimum\\)/);
        return 'Mínimo estrutural: seed 1076, proposta saturada e fallback sem fontes verificados';
    })()`,context,{timeout:30000});
}
if(require.main===module){
    if(process.argv.includes('--saturation'))console.log(testSaturation());
    else if(process.argv.includes('--skill-minimum-structural'))console.log(testStructuralMinimum());
    else console.log(JSON.stringify(test(undefined,process.argv.includes('--puzzle-skills')),null,2));
}
module.exports={test,cases,queryFor};
