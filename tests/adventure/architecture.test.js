'use strict';
// 15I.2B: official architecture of the Adventure: wall reserve, surfaces, themes per phase, partial repaint, Worker.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),A=require('../../model/AdventureArchitecture'),G=require('../../model/AdventureMapGenerator');
const span=(m,x,y,a,b)=>{let n=1;for(const s of [1,-1])for(let k=1;m[y+b*k*s]?.[x+a*k*s]!==undefined&&!A.solid(m[y+b*k*s][x+a*k*s]);k++)n++;return n;};
const parse=rows=>rows.map(r=>[...r].map(c=>c==='#'?6:0));

// Reserve: deterministic, connected, at most six rows, no corridor narrower, southern limit kept.
let maps=0,grown=0;
for(const algorithm of ['bsp','cellular','random-walk'])for(let seed=0;seed<20;seed++){
    const m=G.matrix(G.generate({id:'arch',columns:20,lines:20,start:{x:48,y:48},exit:{x:9,y:18},walls:[]},seed,algorithm)),r=A.expand(m);maps++;grown+=r.lines>m.length;
    assert.deepEqual(A.expand(m).matrix,r.matrix,'deterministic');assert(G.connected(r.matrix),'connected');assert(r.lines-m.length<=6,'at most six rows');
    for(let y=1;y<m.length-1;y++)for(let x=1;x<19;x++)if(m[y][x]===0){const p=r.map({x,y});assert.equal(r.matrix[p.y][p.x],0);
        assert.equal(span(r.matrix,p.x,p.y,1,0),span(m,x,y,1,0),'same width');assert(span(r.matrix,p.x,p.y,0,1)>=span(m,x,y,0,1),'never shorter');}
    assert.equal(r.map({x:9,y:18}).y,r.lines-2,'southern portal stays on the limit');
    // Walls drawn are exactly the logical walls: no walkable cell is ever covered.
    const k=A.classify(r.matrix),kinds=new Set(A.surfaces(k).map(s=>s.kind));
    for(let y=0;y<r.lines;y++)for(let x=0;x<20;x++)for(const j of [0,1])for(const i of [0,1])assert.equal(k.kind[(y+A.NORTH)*2+j][x*2+i]!=='floor',A.solid(r.matrix[y][x]));
    assert([...kinds].every(v=>['wallTop','wallFace','lowWall','pillar','floor','void'].includes(v)));
    assert.equal(A.surfaces(k).reduce((n,s)=>n+s.w*s.h,0),20*(r.lines+A.NORTH),'surfaces tile the whole layer');
}
assert(grown>maps/2,'the reserve is exercised');

// Maze: one-cell partitions stay low and joined, outer walls keep their height; outside a maze the rule is unchanged.
{
    const m=parse(['#########','#########','#########','#...#...#','#.#.#.#.#','#.###.#.#','#.....#.#','#########']);
    const at=(k,x,y)=>k.kind[(y+A.NORTH)*2+1][x*2],free=A.classify(m),maze=A.classify(m,[{x:0,y:2,w:9,h:6}]);
    assert.equal(at(free,4,5),'lowWall');assert.equal(at(free,6,6),'wallTop');
    const deep=parse(['#######','#######','#######','#..#..#','#..#..#','#..#..#','#.....#','#######']),base=x=>x.fronts.find(f=>f.y===5);
    assert.equal(base(A.classify(deep)).kind,'wallFace');assert.equal(base(A.classify(deep,[{x:0,y:2,w:7,h:6}])).kind,'lowWall');
    assert.equal(A.classify(deep,[{x:0,y:2,w:7,h:6}]).fronts.find(f=>f.y===2).kind,'wallFace','outer wall');assert(maze.fronts.length);
}
assert.equal(A.classify(parse(['#####','#...#','#.#.#','#...#','#####'])).fronts.find(f=>f.y===2).kind,'pillar');

// Runtime with a recording canvas: partial repaint equals a full paint; materials come from the phase only.
{
    const canvases=[];const make=()=>{const c={width:0,height:0,ops:[]};const g={canvas:c,globalAlpha:1};
        for(const k of ['save','restore','beginPath','rect','clip','fillRect','drawImage'])g[k]=(...a)=>c.ops.push([k,...a]);c.getContext=()=>g;canvases.push(c);return c;};
    const box={BMAdventureArchitecture:A,BMAdventureCampaign:require('../../model/AdventureCampaign'),document:{createElement:make},console};box.globalThis=box;vm.createContext(box);
    vm.runInContext(fs.readFileSync(path.join(root,'utils/AdventureArchitectureRuntime.js'),'utf8'),box);const R=box.BMAdventureArchitectureRuntime;
    const m=parse(['##########','#........#','#...##...#','#........#','#........#','##########']);
    const map={COLUMNS:10,LINES:6,SIZE:32,cells:m[0].map((_,x)=>m.map(row=>({tipo:row[x]})))},img={complete:true,naturalWidth:768};
    const run={stageIndex:4,phaseIndex:0,mapIndex:0},s={_bmMode:'adventure',stageIndex:4,_bmAdventure:run,map,cameraX:0,cameraY:0,assets:{img:()=>img}},ctx=make().getContext();
    const layer=R.begin(map,ctx,s);assert(layer);assert.equal(R.status(s).paints,10*8,'first paint covers the map');
    R.begin(map,ctx,s);assert.equal(R.status(s).paints,80,'nothing is rebuilt while the walls do not change');
    assert(layer.covers(1,1)&&layer.covers(4,2));map.cells[1][1].tipo=5;assert(!layer.covers(1,1),'lava keeps its painter');map.cells[1][1].tipo=0;map.cells[1][1].bmAbyssTerrain='floor';assert(!layer.covers(1,1),'walkway keeps its art');delete map.cells[1][1].bmAbyssTerrain;
    map.cells[8][3].tipo=13;R.begin(map,ctx,s);const part=R.status(s).paints;assert(part>0&&part<60,'a closed gate repaints its surroundings: '+part);
    assert(R.surfaces(s).some(v=>v.kind==='lowWall'&&v.x===8&&v.y===3.5),'gate joined to the wall');
    map.cells[8][3].tipo=0;R.begin(map,ctx,s);assert(!R.surfaces(s).some(v=>v.kind==='lowWall'&&v.x===8&&v.y===3.5),'gate gone');
    // A dissolving wall fades over the finished picture, which then takes over.
    const fades=new Map([[map.cells[4][2],.4],[map.cells[5][2],.4]]);R.begin(map,ctx,s,fades);assert.equal(R.status(s).dissolving,true);
    map.cells[4][2].tipo=map.cells[5][2].tipo=0;R.begin(map,ctx,s,new Map());assert.equal(R.status(s).dissolving,false);
    assert.equal(R.margin(s),64);
    for(const [k,v] of [['mapIndex',-1],['phaseIndex',1],['stageIndex',0]]){const old=run[k];run[k]=v;assert.equal(R.margin(s),0,k);assert.equal(R.begin(map,ctx,s),null,k);run[k]=old;}
    s._bmMode='dungeon';assert.equal(R.begin(map,ctx,s),null,'Traditional keeps the native terrain');assert.equal(R.margin(s),0);
    assert(R.themes.fortaleza);assert(!/ruinas|santuario|caverna/.test(fs.readFileSync(path.join(root,'utils/AdventureArchitectureRuntime.js'),'utf8')),'no identity decides materials');
}

// Whole phases: reserve inside the plan, sync/Worker equality, protocol, portals and content on open floor.
const loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
function workerPlan(cfg){
    const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}});
    c.importScripts=(...urls)=>{for(const url of urls){const file=path.join(root,'model',url.split('?')[0]);vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});}};
    c.importScripts('AdventurePlanningWorker.js');c.input=JSON.stringify(cfg);
    return vm.runInContext('JSON.stringify(BMAdventurePhasePuzzles.planPhase(JSON.parse(input),BMAdventurePuzzleNative.dependencies()))',c,{timeout:120000});
}
let reserved=0;
for(const [seed,theme] of [[85,'fortaleza'],[33,'ruinas'],[42,'santuario'],[11,'cavernas']]){
    const c=loader(seed,12,false,'bmAdventurePlanning=sync&bmAdventureTheme='+theme);let pkg,cfg;const M=c.BMAdventurePhaseMaterialization;
    c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,k,...r){pkg=p;cfg=k;return M.prepareLocal(p,k,...r);}};
    vm.runInContext('BMAdventureMode.start(cena1);BMTestEnterDungeon(cena1);',c);
    assert.equal(workerPlan(cfg),JSON.stringify(pkg),`${theme} ${seed}: sync/Worker`);assert(c.BMAdventurePlanningProtocol.validatePackage(pkg,cfg,0));
    for(const {matrix,descriptor:d,encounter} of pkg.maps){
        const a=d.architecture;if(a){reserved++;assert(d.lines-a.baseLines>=0&&d.lines-a.baseLines<=6);}
        assert.equal(d.generation.theme,theme,'the geometric theme is untouched');assert.equal(matrix.length,d.lines);
        for(const p of [...d.portals,...(encounter?.enemies??[]),...(encounter?.rewards??[])])assert(!A.solid(matrix[p.y][p.x]),`${theme} ${seed}: content on a wall`);
        assert(d.generation.quality.largestOpenSquare<=8,'no oversized hall');
    }
}
assert(reserved>=12,'reserve present in the official flow: '+reserved);
console.log(`architecture: ${maps} reserves, ${reserved} planned maps ok`);
