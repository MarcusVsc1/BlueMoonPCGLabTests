'use strict';
// 15H.4B/C: N1/N2 of Sokoban and of both Mazes on the real F1 planning. --unit skips the native runs.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const S=require('../../model/AdventureSokobanPlan'),M=require('../../model/AdventureMazePhasePlan');
const root=path.resolve(__dirname,'../..');

function unit(){
    const sokoban=(greedyStatus,nonDecreasing,boxLines,pushes)=>({metrics:{greedyStatus,nonDecreasing,boxLines,pushes}});
    assert(S.meets(sokoban('solved',0,5,8),1)&&!S.meets(sokoban('solved',0,5,8),2));
    assert(S.meets(sokoban('greedy_failed',1,6,7),2)&&!S.meets(sokoban('greedy_failed',1,6,7),1));
    assert(!S.meets(sokoban('solved',0,6,8),1)&&!S.meets(sokoban('greedy_failed',0,3,6),2));
    for(const level of [3,4])assert(S.meets(sokoban('solved',0,2,4),level)&&M.meets({length:3,decisions:0,deepest:0},level),'N3/N4 have no rule yet');
    // Straight 20-step route along row 0; branches hang below it in every second column.
    const rect={x:0,y:0,w:21,h:6},route=Array.from({length:21},(_,x)=>({x,y:0}));
    const maze=branches=>{const m=Array.from({length:6},(_,y)=>Array(21).fill(y?6:0));for(const [x,depth] of branches)for(let y=1;y<=depth;y++)m[y][x]=0;return M.measure(rect,m,route);};
    assert.deepEqual(maze([]),{length:20,decisions:0,deepest:0});
    assert(!M.meets(maze([]),2),'a long corridor is not N2');
    assert.deepEqual(maze([[2,2],[4,1]]),{length:20,decisions:0,deepest:2});
    assert.deepEqual(maze([[2,3],[6,5]]),{length:20,decisions:2,deepest:5});
    assert(M.meets(maze([[2,5]]),1)&&!M.meets(maze([[2,3],[6,5]]),1)&&M.meets(maze([[2,3],[6,5]]),2)&&!M.meets(maze([[2,3],[6,3]]),2));
    return {criteria:true};
}

const {createLoader}=require('../core/game-loader');
const load=createLoader(root,{preparation:'current'});
const planOf=family=>family==='sokoban'?'BMAdventurePhases.puzzlePlan(cena1)':'BMAdventurePhases.activeMazePlan(cena1)';
function open(family,level,seed){
    const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventurePuzzle=${family}&bmAdventurePuzzleLevel=${level}`);
    vm.runInContext('BMAdventureMode.start(cena1);BMTestEnterDungeon(cena1);',c);
    return {c,plan:vm.runInContext(planOf(family),c)};
}
const difficulty=(family,p)=>family==='sokoban'?p.boardPlan.analysis:M.measure(p.rect,p.matrix,p.route);
const meets=(family,p,level)=>(family==='sokoban'?S:M).meets(difficulty(family,p),level);

// Runs inside the game context: walk and push with native collision, collect, leave and return.
function play(family,level){
    const s=cena1,Mode=BMAdventureMode,H=BMAdventurePhases,C=CollisionSystem,ck=(v,m)=>{if(!v)throw Error(m);};
    const p=family==='sokoban'?H.puzzlePlan(s):H.activeMazePlan(s),id=p.mapId,key=q=>q.x+','+q.y;
    const graph=BMAdventureMapGraph.generate(String(s._bmAdventure.seed),'diverse'),queue=[[0]],seen=new Set([0]);let way;
    for(let i=0;i<queue.length;i++){const a=queue[i];if(a.at(-1)===id){way=a;break;}for(const n of BMAdventureMapGraph.neighbors(graph,a.at(-1)))if(!seen.has(n)){seen.add(n);queue.push([...a,n]);}}
    const clear=()=>{for(const e of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(e))e.vidas=0;};
    function go(target){clear();s.pc.x=s.pc.y=160;Mode.stepPhase(s);const portal=Mode.phaseStatus(s).portals.find(q=>q.target===target);ck(portal?.open,'portal '+target);s.pc.x=portal.x;s.pc.y=portal.y;ck(Mode.stepPhase(s),'transition');for(let i=0;i<100&&Mode.transitionActive(s);i++)Mode.tickTransition(s,1/60);}
    for(const target of way.slice(1))go(target);
    clear();s.spritesE=s.spritesE.filter(e=>e.vidas>0);
    const pc=s.pc,at=q=>{Object.assign(pc,{x:(q.x+.5)*32,y:(q.y+.5)*32,vx:0,vy:0,onTP:false,charStop:0,atingido:0,imune:0,desaceleracao:1});C.sync(pc,s.map);};
    function walk(cells){for(const v of cells){const x=(v.x+.5)*32,y=(v.y+.5)*32;for(let i=0;i<32;i++){pc.vx=Math.sign(x-pc.x)*60;pc.vy=Math.sign(y-pc.y)*60;C.move(pc,1/60);}ck(Math.abs(pc.x-x)<1e-5&&Math.abs(pc.y-y)<1e-5,'blocked walk at '+key(v));}pc.vx=pc.vy=0;}
    const rewards=()=>bmAdventureRewards().opportunities.filter(r=>r.source.endsWith(':'+family)&&r.map===id);
    function collect(items){for(const item of items){pc.x=item.x;pc.y=item.y;pc.onTP=false;pc.vidas=Math.max(1,pc.maxVidas-10);C.sync(pc,s.map);s.checaColisao();BMTestClaimPuzzleSkill(s,item);s.removeSprites();}
        for(let i=0;i<180;i++)BMAdventureMoney.update(s,1/60);}
    // Quantity follows the published level for potions; money, skill and equipment stay single.
    function checkRewards(items){const list=rewards();for(const r of list)ck(r.level===level,'reward level '+JSON.stringify(r));
        if(list.length&&list[0].category==='consumable')ck(items.length===level,'potion quantity '+items.length);return items.length;}
    if(family==='sokoban'){
        const A=BMAdventureSokoban,plan=A.snapshot(s).plan,point=i=>({x:plan.rect.x+i%plan.rect.w,y:plan.rect.y+Math.floor(i/plan.rect.w)});
        const puzzle=s.sokobans.find(q=>q._bmAdventureSokoban),initial=JSON.stringify(A.snapshot(s).boxes);
        function push(step){const stand=point(step.stand),from=point(step.from),to=point(step.to),here={x:Math.floor(pc.x/32),y:Math.floor(pc.y/32)};
            const boxes=new Set(puzzle.boxes.map(b=>b.posX+','+b.posY)),prev=new Map([[key(here),null]]),q=[here];
            for(let i=0;i<q.length&&!prev.has(key(stand));i++)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const n={x:q[i].x+dx,y:q[i].y+dy};
                if(prev.has(key(n))||boxes.has(key(n))||n.x<plan.rect.x||n.y<plan.rect.y||n.x>=plan.rect.x+plan.rect.w||n.y>=plan.rect.y+plan.rect.h||C.tile(s.map,n.x,n.y).tipo===11)continue;prev.set(key(n),q[i]);q.push(n);}
            ck(prev.has(key(stand)),'stand unreachable');const cells=[];for(let v=stand;v&&key(v)!==key(here);v=prev.get(key(v)))cells.push(v);walk(cells.reverse());
            const b=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y),dx=to.x-from.x,dy=to.y-from.y;
            ck(b&&C.pushBox(b,pc,dy===1?0:dx===-1?1:dx===1?2:3),'push refused');C.tickRuneSlide(b,1);}
        at(plan.start);push(plan.solution[0]);ck(JSON.stringify(A.snapshot(s).boxes)!==initial,'no movement');
        go(way.at(-2));go(id);ck(JSON.stringify(A.snapshot(s).boxes)===initial&&A.snapshot(s).resets===1,'reset on leaving');
        at(plan.start);for(const step of plan.solution)push(step);comportarSokoban(puzzle,0);comportarSokoban(puzzle,1.5);
        ck(A.snapshot(s).status==='completed'&&A.snapshot(s).rewardAvailable,'not solved');
        const count=checkRewards(puzzle.rewardItems);collect(puzzle.rewardItems);ck(puzzle.rewardItems.every(v=>!s.spritesPoder.includes(v)),'not collected');
        go(way.at(-2));go(id);ck(A.snapshot(s).status==='completed'&&!A.snapshot(s).rewardAvailable&&!s.sokobans.includes(puzzle),'revisit');
        return count;
    }
    const A=BMAdventureMazeRuntime,record=A.record(s);ck(record,'maze not mounted');
    if(family==='maze'){
        const items=s.estagio.sprites.filter(v=>v===record.item||s.spritesPoder.includes(v)&&Math.floor(v.x/32)===p.goal.x&&Math.floor(v.y/32)===p.goal.y);
        ck(record.item&&items.length,'no reward at the goal');const count=checkRewards(items);
        at(p.entry);walk(p.route.slice(1));collect(items);ck(items.every(v=>!s.spritesPoder.includes(v)),'not collected');
        go(way.at(-2));go(id);ck(A.record(s)===record&&!s.spritesPoder.some(v=>items.includes(v)),'revisit');
        return count;
    }
    ck(!record.item&&rewards().length===0,'a passage has no reward');
    const [begin,end]=[p.route[0],p.route.at(-1)].map(q=>p.doors.find(d=>key(d.inside)===key(q)));ck(begin&&end&&begin!==end,'terminals');
    const route=[begin.outside,begin,...p.route,end,end.outside],cross=path=>{at(path[0]);walk(path.slice(1));};
    cross(route);cross(route.slice().reverse());go(way.at(-2));go(id);ck(A.record(s)===record,'revisit');cross(route);cross(route.slice().reverse());
    return 0;
}

function native(){
    const report={};
    for(const family of ['sokoban','maze','maze-passage'])for(const level of [1,2]){
        const examples=[];
        for(let seed=1;seed<=12&&examples.length<2;seed++){
            const {c,plan}=open(family,level,seed);
            if(plan.status==='refused')continue;
            assert.equal(plan.level,level);
            assert(meets(family,plan,level),family+' N'+level+' seed '+seed+' below level');
            assert.equal(JSON.stringify(open(family,level,seed).plan),JSON.stringify(plan),'determinism');
            const rewards=vm.runInContext(`(${play})('${family}',${level})`,c,{timeout:240000});
            examples.push({seed,map:plan.mapId+1,rect:plan.rect.w+'x'+plan.rect.h,rewards});
        }
        assert(examples.length,family+' N'+level+' never published');
        report[family+' N'+level]=examples;
    }
    return report;
}

// Distributed F1 carries a forced level through planning, protocol and Worker; the natural default draws it (15H.5).
function worker(){
    const {workerPlan}=require('./barrier-phase-plan.test.js'),P=require('../../model/AdventurePlanningProtocol');
    const counts={},families=['sokoban','maze','maze-passage'],potions={1:0,2:0};
    function phase(seed,query){
        const c=load(seed,12,false,query),material=c.BMAdventurePhaseMaterialization;let pkg,cfg;
        c.BMAdventurePhaseMaterialization={...material,prepareLocal(p,k,...rest){pkg=p;cfg=k;return material.prepareLocal(p,k,...rest);}};
        vm.runInContext('BMAdventureMode.start(cena1);BMTestEnterDungeon(cena1);',c);
        return {pkg,cfg:JSON.parse(JSON.stringify(cfg)),history:JSON.parse(vm.runInContext('JSON.stringify(bmAdventureRewards().opportunities)',c))};
    }
    for(const level of [1,2])for(let seed=1;seed<=30&&!(seed>5&&families.every(f=>counts[f+' N'+level])&&(level===1||potions[2]));seed++){
        const {pkg,cfg,history}=phase(seed,`bmAdventurePlanning=sync&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}`);
        const entries=pkg.puzzles.registry.entries.filter(e=>families.includes(e.family));
        for(const e of entries){assert.equal(e.level,level);assert.equal(e.plan.level,level);assert(meets(e.family,e.plan,level));counts[e.family+' N'+level]=(counts[e.family+' N'+level]??0)+1;
            const rewards=history.filter(r=>r.source===e.id);if(e.family==='maze-passage')assert.equal(rewards.length,0,'passage reward');
            for(const r of rewards){assert.equal(r.level,level);if(r.category==='consumable'){assert.equal(r.quantity,level,'potion quantity');potions[level]++;}}}
        if(!entries.length||seed>5)continue;
        assert.equal(workerPlan(cfg),JSON.stringify(pkg),'sync/Worker '+level+' '+seed);
        P.validatePackage(P.copy(pkg),P.configuration(cfg),pkg.phaseId);
        const forged=structuredClone(pkg),target=forged.puzzles.registry.entries.find(e=>e.family==='sokoban');
        if(target){target.plan.boardPlan.analysis.metrics.greedyStatus=level===1?'greedy_failed':'solved';assert.throws(()=>P.validatePackage(forged,P.configuration(cfg),pkg.phaseId),/puzzle level/);}
    }
    for(const family of families)for(const level of [1,2])assert(counts[family+' N'+level],'no distributed '+family+' N'+level);
    let natural=0;
    for(let seed=1;seed<=12;seed++){
        const {pkg}=phase(seed,'bmAdventurePlanning=sync');
        for(const e of pkg.puzzles.registry.entries.filter(e=>families.includes(e.family))){assert.equal(e.plan.level,e.level);assert(meets(e.family,e.plan,e.level));natural++;}
    }
    assert(natural,'no natural sample');
    assert(potions[2],'no N2 potion sample');
    return {distributed:counts,potionRewards:potions,naturalSample:natural};
}

if(require.main===module)console.log(JSON.stringify({unit:unit(),...(process.argv.includes('--unit')?{}:{native:native(),worker:worker()})},null,1));
module.exports={unit,native,worker};
