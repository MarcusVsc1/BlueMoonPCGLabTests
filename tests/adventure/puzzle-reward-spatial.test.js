const assert = require('node:assert/strict');
const {pinPreBarrierFamilies:pinned}=require('../core/adventure-flow');
const path = require('node:path');
const vm = require('node:vm');
const Spatial = require('../../model/AdventurePuzzleRewardSpatial');
const {createLoader} = require('../core/game-loader');

function contract() {
    const rect = {x:8,y:4,w:6,h:5};
    const plan = {rect,entry:{x:8,y:6},goal:{x:12,y:6}};
    const matrix = Array.from({length:14},()=>Array(18).fill(0));
    const entry = {family:'maze',plan};
    const site = () => Spatial.planSite({permanentMatrix:matrix},entry);
    assert.deepEqual(site(),plan.goal);

    // The goal is floor and reachable via exterior combat space, but no longer
    // from the entrance within the reservation.
    for(let y=rect.y;y<rect.y+rect.h;y++)matrix[y][10]=6;
    assert.deepEqual(site(),{x:9,y:6});
    assert.deepEqual(Spatial.planSite({permanentMatrix:matrix},
        {...entry,plan:{...plan,goal:{x:7,y:6}}}),plan.entry);

    const map = {SIZE:32,cells:matrix[0].map((_,x)=>matrix.map(row=>({tipo:row[x]})))};
    const scene = {_bmAdventure:{},map};
    const reward = {x:16,y:16};
    Spatial.attach(scene,reward,entry.family,plan);
    Spatial.place(scene,reward);
    assert.deepEqual(reward,{x:304,y:208});
    assert.equal(Spatial.delivery({...scene,map:{}},reward),null);
    assert.equal(Spatial.delivery({...scene,_bmAdventure:{}},reward),null);
    map.cells[plan.goal.x][plan.goal.y].tipo=0;
    for(let y=rect.y;y<rect.y+rect.h;y++)map.cells[10][y].tipo=0;
    Spatial.place(scene,reward);
    assert.deepEqual(reward,{x:304,y:208},'placement is finalized on the first mount');

    matrix[plan.entry.y][plan.entry.x]=6;
    assert.equal(site(),null);
    assert.equal(Spatial.planSite({permanentMatrix:matrix},{family:'maze-passage',plan}),null);
    return {preferred:true,interiorFallback:true,exteriorRejected:true,blockedEntrance:true,stable:true,passageExcluded:true};
}

function originalAnchors() {
    const rect={x:7,y:11,w:6,h:5},entry={x:7,y:13},goal={x:10,y:13};
    const matrix=Array.from({length:18},()=>Array(16).fill(0));
    const pixel={x:320,y:432};
    const spikeRect={...rect,h:6},spikePixel={x:320,y:448},spikeCell={x:10,y:14};
    const fixtures=[
        ['sokoban',{boardPlan:{rect,start:entry}},goal,pixel],
        ['maze',{rect,entry,goal},goal,{x:336,y:432}],
        ['mirrors',{rect,candidate:{door:{inside:entry}},
            optical:{worldLayout:{rewardPixel:[pixel.x,pixel.y]}}},goal,pixel],
        ['mimic',{rect,layout:{entrance:[entry.x,entry.y],reward:[goal.x,goal.y]}},goal,{x:336,y:432}],
        ['spikes',{rect:spikeRect,layout:{rewardPixel:spikePixel,spikes:[spikeCell]},
            certificate:{witness:[{x:208,y:432},{x:240,y:432},spikePixel]}},spikeCell,spikePixel]
    ];
    const map={SIZE:32,cells:matrix[0].map((_,x)=>matrix.map(row=>({tipo:row[x]})))};
    const scene={_bmAdventure:{},map};
    return fixtures.map(([family,plan,expectedCell,expectedPixel])=>{
        assert.deepEqual(Spatial.planSite({matrix,permanentMatrix:matrix},{family,plan}),expectedCell);
        assert.deepEqual(Spatial.planPosition({matrix,permanentMatrix:matrix},{family,plan}),{...expectedPixel,cell:expectedCell});
        const reward={x:16,y:16};
        Spatial.attach(scene,reward,family,plan);
        Spatial.place(scene,reward);
        assert.deepEqual(reward,expectedPixel);
        return family;
    });
}

function potionDelivery() {
    const scene=cena1;
    BMAdventureMode.start(scene);
    BMTestEnterDungeon(scene);
    const rect={x:8,y:4,w:6,h:5},entry={x:8,y:6},goal={x:12,y:6};
    const oldTiles=[];
    for(let x=rect.x;x<rect.x+rect.w;x++)for(let y=rect.y;y<rect.y+rect.h;y++){
        const tile=scene.map.cells[x][y];
        oldTiles.push([tile,tile.tipo]);
        tile.tipo=0;
    }
    scene.map.cells[goal.x][goal.y].tipo=6;
    try {
        // Directed fixture: no native puzzle in this stage issues potions yet.
        const potion=BMAdventureConsumables.createPickup('hp-potion',1,1);
        BMAdventurePuzzleRewardSpatial.attach(scene,potion,'maze',{rect,entry,goal});
        scene.estagio.sprites.push(potion);
        scene.incluirInimigos();
        assert(scene.spritesPoder.includes(potion));
        const x=Math.floor(potion.x/32),y=Math.floor(potion.y/32);
        assert(x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h);
        assert.equal(scene.map.cells[x][y].tipo,0);
        assert.equal(Math.abs(x-goal.x)+Math.abs(y-goal.y),1);
        assert(scene.inventory.collect(scene,potion));
        return {rect,cell:{x,y},collected:true};
    } finally {
        for(const [tile,type] of oldTiles)tile.tipo=type;
    }
}

function linkedAnchors(expected) {
    const scene=cena1, material=BMAdventurePhaseMaterialization, S=BMAdventurePuzzleRewardSpatial;
    const P=BMAdventurePhasePuzzles, L=BMAdventureLavaPhasePlan, D=BMAdventureKeyDoorPlan, T=BMAdventureLeverPhasePlan;
    let cfg;
    BMAdventurePhaseMaterialization={...material,prepareLocal(pkg,input,current){
        cfg=input;return material.prepareLocal(pkg,input,current);
    }};
    BMAdventureMode.start(scene);BMTestEnterDungeon(scene);
    const native=P.planBudgetCandidate(cfg,BMAdventurePuzzleNative.dependencies(),cfg.puzzleBudget);
    const rows=[];
    for(const [family,kinds] of Object.entries(expected)){
        const entry=native.puzzles.registry.entries.find(e=>e.family===family);
        assert(entry,`Fonte nativa ausente: ${family}`);
        const record=native.maps.find(m=>m.mapId===entry.mapId);
        const {x,y,cell}=S.planPosition(record,entry);
        const rect=entry.plan.rect, inside=cell.x>=rect.x&&cell.y>=rect.y&&cell.x<rect.x+rect.w&&cell.y<rect.y+rect.h;
        assert(inside);
        const selection={sourceId:entry.id};
        for(const kind of kinds){
            if(kind==='key'){
                const result=D.create(native,'reward-mandatory',selection);
                assert.equal(result.door?.rewardSource,entry.id);
                assert.deepEqual(result.door.keyCell,cell);
            }else if(kind==='boots'){
                const result=L.create(native,'reward-optional',undefined,undefined,selection);
                assert.equal(result.plan?.boots?.mapId,entry.mapId);
                assert.deepEqual(result.plan.boots.cell,cell);
            }else if(kind==='lever'){
                const result=T.create(native,'reward-local-'+family,entry.id);
                assert(result.local?.certificate.valid&&result.joint.valid);
                assert.deepEqual(result.local.plan.lever,cell);
                assert.deepEqual(result.local.leverPixel,{x,y});
            }else{
                const mode=family==='spikes'?'reward-lever':'reward-lever-'+family;
                const result=L.create(native,mode,undefined,undefined,selection), mechanism=result.plan?.mechanisms[0];
                assert.equal(mechanism?.puzzleId,entry.id);
                assert.deepEqual(mechanism.cell,cell);
                assert.deepEqual(mechanism.pixel,{x,y});
                assert(L.validate(native,mode,result,undefined,undefined,selection));
            }
            rows.push({family,kind,mapId:entry.mapId,rect,cell,pixel:{x,y}});
        }
    }
    return rows;
}

function anchorMatrix(load) {
    // Test only native geometries already observed to support the links. This
    // exercises planner contracts; these are not natural-distribution results.
    const cases=[
        // 15I.2B: walls reserve their depth before planning; seeds chosen again, the first case now split over 14 and 60.
        [14,'santuario',5,{sokoban:['key','boots','lever','drain']}],
        [60,'santuario',5,{mirrors:['key','boots','drain'],maze:['key','boots']}],
        [30,'cavernas',3,{mirrors:['lever'],mimic:['boots','drain']}],
        [4,'santuario',4,{mimic:['key']}],
        [9,'ruinas',4,{mimic:['lever']}],
        [2019,'santuario',4,{spikes:['key','boots','lever','drain']}]
    ];
    return cases.flatMap(([seed,theme,difficulty,expected])=>{
        const c=pinned(load(seed,12,true,`bmAdventureTheme=${theme}&bmAdventureDifficulty=${difficulty}&bmAdventureBudget=tactical&bmAdventurePlanning=sync`));
        c.assert=assert;
        return vm.runInContext(`(${linkedAnchors})(${JSON.stringify(expected)})`,c,{timeout:30000}).map(row=>({seed,...row}));
    });
}

function test(root = path.resolve(__dirname,'../..')) {
    const checks=contract();
    const load=createLoader(root,{preparation:'current'});
    const context=load(2,12,true,'bmAdventureTheme=ruinas&bmAdventurePlanning=sync');
    context.assert=assert;
    const potion=vm.runInContext(`(${potionDelivery.toString()})()`,context,{timeout:180000});
    return {checks,originalAnchors:originalAnchors(),potion,linkedAnchors:anchorMatrix(load)};
}
if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test};
