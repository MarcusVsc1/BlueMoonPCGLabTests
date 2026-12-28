'use strict';
// 15C: reward chests. Unit slide/state checks, then natural seeds with the real sword input.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');

// 70% size on the same base, solid until the fade ends, gone on early exit, depth by base and feet.
function lifecycle(Chest,cells,setOffers,scene){
    const offer={x:144,y:112,item:{id:'life'}},drawn=[];
    const build=()=>{
        setOffers([offer]);
        const s=scene('life',{x:240,y:112,w:32,h:32});
        const ctx={globalAlpha:1,save(){this.kept=this.globalAlpha;},restore(){this.globalAlpha=this.kept;},drawImage(...a){drawn.push({who:'chest',alpha:this.globalAlpha,a});}};
        Object.assign(s,{ctx,cameraX:0,cameraY:0});s.assets.img=()=>({});Chest.sync(s);return s;
    };
    const walk=s=>Chest.limit(s.map,{props:{tipo:'pc'}},{x:100,y:112,w:10,h:10},60,'x');
    const sword=[{props:{modelo:'espada'},colidiuCom:()=>true}];
    const state=s=>Chest.status(s)[0].state,run=(s,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)Chest.update(s,1/60);};
    const s=build();
    Chest.layer(s,false,[]);Chest.layer(s,true,[]);
    const [, , , , ,dx,dy,w,h]=drawn[0].a;
    assert(Math.abs(w-33.6)<1e-9&&h===w,'70% size');assert(Math.abs(dy+27.5*.7-112)<1e-9&&Math.abs(dy+(10+45)/2*.7-112)<1e-9,'art centred on the anchor');assert(Math.abs(dx+23.5*.7-144)<1e-9);
    assert(Math.abs(walk(s)-(144-11.2-105))<1e-9,'body 70% of the tile');
    // Body shares the bottom edge of the art, which is also the depth line.
    const down=Chest.limit(s.map,{props:{tipo:'pc'}},{x:144,y:80,w:10,h:10},60,'y');assert(Math.abs(down-(112+17.5*.7-22.4-85))<1e-9,'body '+down);
    // Depth: an enemy standing north of the base is under the chest, south of it over.
    drawn.length=0;s.pc.y=60;
    const enemy=(y,who)=>({x:144,y,w:16,h:16,desenhar:()=>drawn.push({who})});
    Chest.layer(s,true,[enemy(140,'south'),enemy(100,'north')]);
    assert.deepEqual(drawn.map(d=>d.who),['north','chest','south']);
    s.spritesT=sword;Chest.update(s,0);s.spritesT=[];
    run(s,.2);assert.equal(state(s),'sliding');run(s,.35);assert.equal(state(s),'open');
    run(s,.95);assert.equal(state(s),'open');assert(walk(s)<60,'solid while open');
    run(s,.1);assert.equal(state(s),'fading');
    run(s,.15);drawn.length=0;s.pc.y=112;Chest.layer(s,true,[]);Chest.layer(s,false,[]);
    assert(drawn[0].alpha>0&&drawn[0].alpha<1,'fading alpha');assert(walk(s)<60,'solid while fading');
    run(s,.25);assert.equal(state(s),'gone');assert.equal(walk(s),60,'collision removed');
    drawn.length=0;Chest.layer(s,true,[]);Chest.layer(s,false,[]);assert.equal(drawn.length,0);
    s.spritesT=sword;Chest.update(s,0);assert.equal(state(s),'gone','no reopening');
    assert(Chest.position(s,offer),'uncollected reward stays');
    // Leaving during opening or sliding: gone on return, reward free at the final spot.
    for(const seconds of [.1,.4]){
        const t=build(),home=t.map;t.spritesT=sword;Chest.update(t,0);t.spritesT=[];run(t,seconds);
        t.map={cells};setOffers([]);Chest.update(t,1/60);t.map=home;setOffers([offer]);Chest.update(t,1/60);
        assert.equal(state(t),'gone');assert.equal(Chest.position(t,offer).x,176);
    }
}

function unit(){
    const Chest=require('../../model/AdventureChest');
    const cells=Array.from({length:8},()=>Array.from({length:8},()=>({tipo:0})));
    let offers=[],plays=0;
    globalThis.BMAdventureEquipment={available:()=>offers};
    const scene=(id,pc)=>({_bmMode:'adventure',_bmAdventure:{stageIndex:0},stageIndex:0,map:{cells},pc,
        spritesO:[],spritesT:[],spritesSpike:[],spritesPoder:[],assets:{play:()=>plays++}});
    const run=(pc,tile)=>{
        cells[5][3].tipo=tile??0;offers=[{x:144,y:112,item:{id:'o'}}];
        const s=scene('o',{x:pc[0],y:pc[1]});Chest.sync(s);
        assert.equal(Chest.position(s,offers[0]),null,'locked while closed');
        s.spritesT=[{props:{modelo:'espada'},colidiuCom:()=>true}];
        for(let i=0;i<40;i++)Chest.update(s,1/60);
        return Chest.position(s,offers[0]);
    };
    const free=run([240,112]);assert.equal(free.x,176,'one tile toward Lyra');assert.equal(free.y,112);
    for(const tile of [6,8,9]){const p=run([240,112],tile);assert(p.x+10<160&&p.x>=144,'stops before tile '+tile);}
    cells[5][3].tipo=0;
    assert.equal(run([144,112]).x,144,'no direction keeps the anchor');
    assert.equal(plays,5,'one sound per opening');
    lifecycle(Chest,cells,o=>{offers=o;},scene);
    delete globalThis.BMAdventureEquipment;
}

const query='bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync';
const RED=['barriers','spikes','projectiles','abyss'];
function play(loadGame,seed,{expect,revisit=false}){
    const context=loadGame(seed,12,false,query);
    Object.assign(context,{assert,expect,revisit,RED});
    return vm.runInContext(`(()=>{
        const s=cena1,M=BMAdventureMode,C=CollisionSystem,H=BMAdventureChest;
        const material=BMAdventurePhaseMaterialization;let pkg;
        globalThis.BMAdventurePhaseMaterialization={...material,prepareLocal(p,...r){pkg=p;return material.prepareLocal(p,...r);}};
        const sounds=[],play=s.assets.play.bind(s.assets);s.assets.play=n=>{if(n==='chest')sounds.push(n);else play(n);};
        M.start(s);BMTestEnterDungeon(s);
        const pos=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
        const visit=target=>{
            const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
            for(let i=0;i<queue.length;i++)for(const e of pkg.graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
            const route=[];for(let n=target;n!==from;n=prev.get(n))route.unshift(n);
            for(const t of route){
                for(const h of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(h))h.vidas=0;
                const ports=M.phaseStatus(s).portals,portal=ports.find(v=>v.target===t);
                const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(v=>Math.hypot(v.x-(i+.5)*32,v.y-(j+.5)*32)>32);
                const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));pos((x+.5)*32,(s.map.cells[x].findIndex((_,j)=>far(x,j))+.5)*32);M.stepPhase(s);
                Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);M.stepPhase(s);
                for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
            }
        };
        const tick=()=>{s.pc.imune=9;s.checaColisao(1/60);s.removeSprites();};
        // Real input handler: stand next to the chest and swing in each facing until it opens.
        const swing=chest=>{
            const cx=Math.floor(chest.x/32),cy=Math.floor(chest.y/32);
            for(const d of [32,26,22])for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
                const x=chest.x+dx*d,y=chest.y+dy*d;
                if(![0,2].includes(s.map.cells[Math.floor(x/32)]?.[Math.floor(y/32)]?.tipo)&&solid([Math.floor(x/32),Math.floor(y/32)],'pc'))continue;
                for(const facing of [0,1,2,3]){
                    pos(x,y);s.pc.swCD=s.pc.globalCD=0;s.pc.atingido=s.pc.charStop=0;s.pc.direcao=facing;
                    input.comandos.espada.valor=1;s.pc.comportar();input.comandos.espada.valor=0;
                    tick();
                    const state=H.status(s).find(c=>c.id===chest.id).state;
                    for(const t of s.spritesT)if(t.props.modelo==='espada')s.toRemove.push(t);s.removeSprites();
                    if(state!=='closed')return {x:s.pc.x,y:s.pc.y,cell:[cx,cy]};
                }
            }
            assert.fail('no sword position for '+chest.id);
        };
        const solid=(cell,tipo)=>C.solid(s.map,cell[0],cell[1],{atravessa:0,props:{tipo}});
        const report=[];
        for(const want of expect){
            const entry=want.family&&pkg.puzzles.registry.entries.find(e=>e.family===want.family);
            const mapId=want.map??entry.mapId;
            // Free anti-lava boots only show after the lava has been seen.
            if(want.id==='lava-boots')visit(pkg.environment.plan.terrains[0].mapId);
            visit(mapId);s.pc.vidas=s.pc.maxVidas=999;tick();
            const all=H.status(s);
            const chest=all.find(c=>c.color===want.color&&(!want.id||c.id.startsWith(want.id)));
            assert(chest,'missing '+JSON.stringify(want)+' got '+all.map(c=>c.color+':'+c.id));
            const items=[...s.spritesPoder,...s.spritesO].filter(i=>i._bmChest?.id===chest.id);
            const offer=BMAdventureEquipment.available(s).find(o=>o.item.id===chest.id);
            assert(items.length||offer,'chest without content');
            const cell=[Math.floor(chest.x/32),Math.floor(chest.y/32)];
            assert.equal(chest.state,'closed');assert(solid(cell,'pc')&&solid(cell,'npc'));assert(!solid(cell,'tiro'));
            // Lyra walks at it with native movement: stops at the smaller body, and from there the sword reaches it.
            const body={x:chest.x,y:chest.y+17.5*.7-11.2,w:22.4,h:22.4,props:{tipo:'objeto',subtipo:'bau'}};
            const gapTo=()=>{const b=C.box(s.pc);return Math.max(Math.abs(b.x-body.x)-(b.w+body.w)/2,Math.abs(b.y-body.y)-(b.h+body.h)/2);};
            let walked=0;
            for(const [dx,dy,facing] of [[-1,0,2],[1,0,1],[0,-1,0],[0,1,3]]){
                const start=[chest.x+dx*32,chest.y+dy*32];
                if([-6,6].some(o=>solid([Math.floor((start[0]+(dy?o:0))/32),Math.floor((start[1]+(dx?o:0))/32)],'pc')))continue;
                pos(...start);if(gapTo()<-.02)continue;
                for(let i=0;i<90;i++){s.pc.vx=-dx*60;s.pc.vy=-dy*60;C.move(s.pc,1/60);assert(gapTo()>=-.02,'walked into the closed chest from '+[dx,dy]);}
                if(gapTo()>.6)continue;// something else on the way
                s.pc.vx=s.pc.vy=0;s.pc.swCD=s.pc.globalCD=0;s.pc.atingido=s.pc.charStop=0;s.pc.direcao=facing;
                input.comandos.espada.valor=1;s.pc.comportar();input.comandos.espada.valor=0;
                const blade=s.spritesT.find(t=>t.props.modelo==='espada');
                assert(blade&&blade.colidiuCom(body),'sword misses from '+[dx,dy]);
                s.spritesT=s.spritesT.filter(t=>t!==blade);walked++;
            }
            s.pc.vx=s.pc.vy=0;assert(walked,'no side to walk from');
            // Closed: walking over the anchor collects nothing.
            pos(chest.x,chest.y);tick();
            assert(items.every(i=>[...s.spritesPoder,...s.spritesO].includes(i)));
            if(offer)assert.equal(BMAdventureEquipment.nearby(s),null);
            const before=sounds.length,at=swing(chest);
            assert.equal(sounds.length,before+1);
            const now=()=>H.status(s).find(c=>c.id===chest.id);
            assert.equal(now().state,'opening');assert(solid(at.cell,'pc'));
            let frames=0;while(now().state==='opening'){tick();frames++;}
            assert(frames>=10&&frames<=13,'opening frames '+frames);assert.equal(now().state,'sliding');
            assert(solid(at.cell,'pc'));
            for(const item of items){pos(item.x,item.y);assert(item._bmChestLocked);tick();assert([...s.spritesPoder,...s.spritesO].includes(item),'collected while sliding');}
            if(offer)assert.equal(BMAdventureEquipment.nearby(s),null);
            for(let i=0;i<30&&now().state==='sliding';i++){pos(at.x,at.y);tick();}
            const done=now(),moved=Math.hypot(done.at.x-chest.x,done.at.y-chest.y);
            assert(moved<=32.01,'slid too far');assert.equal(sounds.length,before+1);
            let collected=false;
            if(revisit&&want.revisit){
                const other=pkg.graph.edges.find(e=>e.a===mapId||e.b===mapId),away=other.a===mapId?other.b:other.a;
                // Leaves 1s before the fade: on return the chest is gone and the reward waits, uncollected.
                const spots=JSON.stringify(items.map(i=>[i.x,i.y]));
                pos(at.x,at.y);visit(away);tick();visit(mapId);tick();
                assert.equal(now().state,'gone');assert.equal(now().reward,'available');assert(!solid(at.cell,'pc'));
                assert.equal(JSON.stringify(items.map(i=>[i.x,i.y])),spots,'reward moved');
                assert.equal(sounds.length,before+1);
                assert.equal([...s.spritesPoder,...s.spritesO].filter(i=>i._bmChest?.id===chest.id).length,items.length,'duplicated');
            }
            if(items.length){
                const completed=()=>(BMAdventureBarrierRuntime.status(s)??BMAdventureSpikeRuntime.status(s))?.completed;
                if(entry?.family==='barriers')assert(completed(),'opening solves the barriers');
                if(entry?.family==='spikes'&&!chest.id.startsWith('key:'))assert(!completed(),'opening a hazard is not completion');
                for(const item of [...items]){
                    pos(item.x,item.y);
                    if(item.props.skillRewardId){
                        const marker=BMAdventureSkillRewards.nearby(s);assert.equal(marker,item,'skill not offered');
                        const offered=BMAdventureSkillRewards.begin(s,marker);
                        assert(BMAdventureSkillRewards.claim(s,offered,BMAdventureSkillRewards.options(s,offered)[0].id));
                        s.removeSprites();assert(!s.spritesPoder.includes(item));collected=true;continue;
                    }
                    if(item.props.subtipo==='colecionavel'){
                        item.swCD=-1;s.spritesT.push({x:item.x,y:item.y,w:32,h:32,props:{tipo:'x',modelo:'espada'},colidiuCom:o=>o===item,mover(){}});
                    }
                    tick();s.spritesT=s.spritesT.filter(t=>t.props.tipo!=='x');
                    assert(![...s.spritesPoder,...s.spritesO].includes(item),'not collectable after slide');collected=true;
                }
                if(collected){
                    assert.equal(now().reward,'collected');
                    if(entry?.family==='spikes'&&!chest.id.startsWith('key:'))assert(completed(),'completion event lost');
                }
            }else{
                pos(done.at.x,done.at.y);tick();
                assert.equal(BMAdventureEquipment.nearby(s)?.item.id,chest.id);
            }
            report.push({map:mapId+1,color:want.color,id:chest.id,moved:Math.round(moved),collected});
        }
        // The temporary fixed offers are not part of the normal flow.
        assert(!BMAdventureEquipment.available(s).some(o=>BMAdventureEquipment.offers.includes(o)));
        // Excluded hosts keep their presentation.
        for(const e of pkg.puzzles.registry.entries.filter(e=>!RED.includes(e.family))){
            visit(e.mapId);tick();
            assert(H.status(s).every(c=>c.color==='gray'),'red chest on '+e.family);
            for(const i of [...s.spritesPoder])if(i._bmChest&&!i._bmChest.id.startsWith('money:'))assert.fail('chested item on '+e.family); // room money chests (15E.2C) may share the map
        }
        return report;
    })()`,context,{timeout:120000});
}

if(require.main===module){
    unit();console.log('ok unit: slide, sound');
    const loadGame=require('../core/game-loader').createLoader(root,{preparation:'current',oldLavaWeight:true});
    const cases=[
        // 15I.2B: walls reserve their depth before planning; 18, 1, 6 and 51 replaced by 26, 67, 7 and 38 (same contents).
        [26,{revisit:true,expect:[{family:'barriers',color:'red',revisit:true},{map:4,color:'red'}]}],
        [67,{expect:[{family:'spikes',color:'red'}]}],
        [7,{expect:[{family:'projectiles',color:'red'}]}],
        [112,{expect:[{family:'projectiles',color:'red',id:'key:'}]}],// 15H.5: was 20
        [61,{expect:[{map:4,color:'gray',id:'lava-boots'}]}],// 15H.5: was 49
        [38,{expect:[{map:5,color:'gray',id:'key:'}]}]
    ];
    let failed=0;
    for(const [seed,options] of cases){
        try{console.log('ok seed',seed,JSON.stringify(play(loadGame,seed,options)));}
        catch(e){failed++;console.log('FAIL seed',seed,e.message.slice(0,300));}
    }
    process.exitCode=failed?1:0;
}
