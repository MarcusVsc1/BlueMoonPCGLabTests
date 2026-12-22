const assert = require('node:assert/strict');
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
        ['sokoban',{boardPlan:{rect,start:entry}},entry,{x:240,y:432}],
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

function test(root = path.resolve(__dirname,'../..')) {
    const checks=contract();
    const load=createLoader(root,{preparation:'current'});
    const context=load(2,12,true,'bmAdventureTheme=ruinas&bmAdventurePlanning=sync');
    context.assert=assert;
    const potion=vm.runInContext(`(${potionDelivery.toString()})()`,context,{timeout:180000});
    return {checks,originalAnchors:originalAnchors(),potion};
}
if(require.main===module)console.log(JSON.stringify(test(),null,2));
module.exports={test};
