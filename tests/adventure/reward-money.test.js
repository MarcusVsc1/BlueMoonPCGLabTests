'use strict';
// 15E.2C: money from optional treasures and corner puzzles, on natural seeds.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const M=require('../../model/AdventureMoney');
const loader=require('../core/game-loader').createLoader(path.resolve(__dirname,'../..'),{preparation:'current',oldLavaWeight:true});
const QUERY='bmAdventurePlanning=sync&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical';
function game(seed){
    const c=loader(seed,12,false,QUERY),run=code=>vm.runInContext(code,c);
    run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
    const s=c.s,A=c.BMAdventureMode,Money=c.BMAdventureMoney,Chest=c.BMAdventureChest;
    const put=(x,y)=>{s.pc.x=x;s.pc.y=y;};
    const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
    const go=target=>{
        calm();const p=A.phaseStatus(s).portals.find(p=>p.target===target);
        assert(p?.open,'portal to '+target+' '+JSON.stringify(A.phaseStatus(s).portals));
        put(-99,-99);A.stepPhase(s);put(p.x,p.y);assert(A.stepPhase(s),'travel');
        for(let i=0;i<200&&A.transitionActive(s);i++)A.tickTransition(s,1/60);calm();
    };
    // Shortest open route found by walking the published graph.
    const reach=target=>{
        // The exit leads to the next phase, which has no way back.
        const seen=new Set(),count=run('BMAdventurePhases.status(s).total');
        const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);
            for(const p of A.phaseStatus(s).portals){calm();const open=A.phaseStatus(s).portals.find(q=>q.target===p.target)?.open;
                if(p.target<0||p.target>=count||seen.has(p.target)||!open)continue;go(p.target);if(walk())return true;go(here);}
            return false;};
        assert(walk(),'route to map '+(target+1));
    };
    const frames=n=>{for(let i=0;i<n;i++){Chest.update(s,1/60);Money.update(s,1/60);}};
    const moneyItems=()=>s.spritesPoder.filter(e=>e.props.moneyValue);
    const total=()=>Money.coins(s).reduce((n,k)=>n+k.value,0);
    const history=()=>c.BMAdventureRewardRuntime.snapshot(s,{category:'money'}).opportunities;
    const collect=()=>{for(let i=0;i<900&&Money.coins(s).length;i++){const k=Money.coins(s)[0];put(k.x,k.y);Money.update(s,1/60);}};
    // Stand next to a reward, on floor.
    const beside=item=>{const x=Math.floor(item.x/32),y=Math.floor(item.y/32);
        const n=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[x+dx,y+dy]).find(([a,b])=>c.BMAdventureNavigation.walkable(s.map,a,b,'lyra'));
        assert(n,'floor beside reward');put((n[0]+.5)*32,(n[1]+.5)*32);};
    const open=item=>{const chest=item._bmChest;s.spritesT.push({props:{modelo:'espada'},colidiuCom:o=>o===chest.body,mover(){}});Chest.update(s,0);s.spritesT.pop();frames(60);};
    return {c,s,run,put,go,reach,calm,frames,moneyItems,total,history,collect,beside,open,Money,Chest};
}
function checkChest(seed,map,color,min,max,family){
    const g=game(seed);g.reach(map);
    const [item]=g.moneyItems();assert(item,`seed ${seed}: money reward on map ${map+1}`);
    const value=item.props.moneyValue;
    assert(value>=min&&value<=max,value);assert.equal(item._bmChest?.color,color);assert(item._bmChestLocked);
    g.frames(120);assert.equal(g.total(),0,'nothing before the chest is opened');
    g.beside(item);g.open(item);
    assert.equal(g.moneyItems().length,0);assert.equal(g.total(),value,'coins match the planned value');
    assert.equal(g.Money.balance(g.s),0,'no direct credit');
    const rows=()=>g.history().filter(o=>o.map===map&&o.family===family);
    assert.equal(rows()[0].available,1);
    // Leave with the coins on the floor: they persist, nothing is recreated.
    const back=g.s._bmAdventure.mapIndex,away=g.c.BMAdventureMode.phaseStatus(g.s).portals.find(p=>p.target>=0).target;
    g.put(-99,-99);g.go(away);g.go(back);
    assert.equal(g.moneyItems().length,0,'no new reward');assert.equal(g.total()+g.Money.balance(g.s),value);
    g.collect();g.frames(120);
    assert.equal(g.Money.balance(g.s),value);assert.equal(rows()[0].acquired,1);assert.equal(g.total(),0);
    g.go(away);g.go(back);assert.equal(g.total(),0);assert.equal(g.moneyItems().length,0);assert.equal(g.Money.balance(g.s),value,'no duplication');
    return {value,g};
}
const report={};
report.treasure=checkChest(1,3,'gray',15,25,null).value;
{
    const {value,g}=checkChest(10,4,'red',20,30,'barriers');// 15E.4B: seed 10 now plans equipment therereport.barriers=value;
    const row=g.history().find(o=>o.family==='barriers');assert.equal(row.sourceCompleted,true,'taking the coins completes the puzzle '+JSON.stringify(row));
}
report.spikes=checkChest(12,2,'red',20,30,'spikes').value;// 15E.4B: seed 31 now plans equipment there
// 15H.5: seed 2 changed composition with the level draw; replaced by 328 (sokoban money, no other reward on its map).
// Sokoban: no chest; the coins only appear once the board is solved.
{
    const g=game(328);g.reach(2);const s=g.s,C=g.run('CollisionSystem');
    const puzzle=s.sokobans.find(p=>p._bmAdventureSokoban),item=puzzle.collectible,value=item.props.moneyValue;
    assert(value>=20&&value<=30);assert(!item._bmChest);assert.equal(g.moneyItems().length,0);
    g.frames(120);assert.equal(g.total(),0,'unsolved board gives nothing');
    const plan=g.c.BMAdventureSokoban.snapshot(s).plan,tile=i=>({x:plan.rect.x+i%plan.rect.w,y:plan.rect.y+Math.floor(i/plan.rect.w)});
    for(const move of plan.solution){
        const from=tile(move.from),to=tile(move.to),stand=tile(move.stand),b=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y);
        g.put((stand.x+.5)*32,(stand.y+.5)*32);assert(C.pushBox(b,s.pc,to.y>from.y?0:to.x<from.x?1:to.x>from.x?2:3));C.tickRuneSlide(b,1);
    }
    for(let i=0;i<600&&!g.total();i++){s.pc.imune=9;s.passo(1/60);}
    assert.equal(g.total(),value,'coins after solving');assert.equal(g.Money.balance(s),0);
    for(let i=0;i<300;i++){s.pc.imune=9;s.passo(1/60);}
    assert.equal(g.total()+g.Money.balance(s),value,'solving again never duplicates');
    g.collect();assert.equal(g.Money.balance(s),value);report.sokoban=value;
}
// Values by level and phase, 30% weight, native heart split and the excluded sources.
{
    for(const [phase,free,guarded,simple,complex] of [[1,[10,20],[15,25],[20,30],[30,50]],[3,[16,31],[23,39],[31,47],[47,78]]])
        assert.deepEqual(['free','guarded','puzzleSimple','puzzleComplex'].map(r=>M.valueRange(r,phase)),[free,guarded,simple,complex],'F'+phase);
    const g=game(1),R=g.c.BMAdventureRewardRuntime;
    for(const [level,phase,min,max] of [[1,0,20,30],[2,0,20,30],[3,0,30,50],[4,0,30,50],[1,2,31,47]]){
        let money=0;const others={};
        for(let i=0;i<4000;i++){const r=R.selectMaterial(7,phase,{id:'e'+i,family:'spikes',level});
            if(r.type==='money'){money++;assert(r.value>=min&&r.value<=max,r.value);assert.equal(r.quantity,1);}else others[r.type]=(others[r.type]??0)+1;}
        assert(Math.abs(money/4000-.3)<.03,'weight '+money);
        const kinds=Object.values(others);assert.equal(kinds.length,level<3?3:2);assert(Math.max(...kinds)/Math.min(...kinds)<1.2,'relative odds '+JSON.stringify(others));
    }
    assert.equal(R.selectMaterial(7,0,{id:'p',family:'maze-passage',level:1}),null);
    let money=0;for(let i=0;i<4000;i++){const v=R.treasureValue(i,0,2,{x:3,y:4});if(v){money++;assert(v>=15&&v<=25);}}
    assert(Math.abs(money/4000-.3)<.03,'treasure weight '+money);
}
console.log('reward money: ok',JSON.stringify(report));
