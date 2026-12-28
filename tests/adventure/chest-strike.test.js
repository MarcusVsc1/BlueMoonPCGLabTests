'use strict';
// 15H.4A: rewards under hazard are certified for what it really takes to get them (strike, open, slide,
// collect, return), checked here in the running engine with the real sword art and real commands.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'});
const Chest=require('../../model/AdventureChest');

// Minimal reader for the 8-bit RGBA, Adam7-interlaced sword sheet: headless images have no pixels.
function swordMasks(){
    const file=fs.readFileSync(path.join(root,'assets/object.png')),idat=[];let width,height;
    for(let at=8;at<file.length;){const size=file.readUInt32BE(at),type=file.toString('ascii',at+4,at+8),data=file.subarray(at+8,at+8+size);
        if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);assert.deepEqual([data[8],data[9],data[12]],[8,6,1]);}
        if(type==='IDAT')idat.push(data);at+=size+12;}
    const raw=zlib.inflateSync(Buffer.concat(idat)),pixels=Buffer.alloc(width*height*4);let at=0;
    for(const [x0,y0,dx,dy] of [[0,0,8,8],[4,0,8,8],[0,4,4,8],[2,0,4,4],[0,2,2,4],[1,0,2,2],[0,1,1,2]]){
        const w=Math.ceil((width-x0)/dx),h=Math.ceil((height-y0)/dy);let prior=Buffer.alloc(w*4);
        for(let y=0;y<h;y++){const filter=raw[at++],line=Buffer.from(raw.subarray(at,at+w*4));at+=w*4;
            for(let i=0;i<line.length;i++){const a=i>=4?line[i-4]:0,b=prior[i],c=i>=4?prior[i-4]:0,p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
                line[i]+=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][filter];}
            for(let x=0;x<w;x++)line.copy(pixels,((y0+y*dy)*width+x0+x*dx)*4,x*4,x*4+4);prior=line;}
    }
    return [0,1,2,3].map(d=>{const runs=[];for(let y=0;y<48;y++){let start=-1;for(let x=0;x<=48;x++){
        const on=x<48&&pixels[((192+d*48-1+y)*width+432+x)*4+3]>=64;if(on&&start<0)start=x;if(!on&&start>=0){runs.push({x:start,y,w:x-start,h:1});start=-1;}}}return {runs,w:48,h:48};});
}
const MASKS=swordMasks();

// The planning table is the engine's blade box for Lyra, facing by facing.
function bladeTableMatchesArt(){
    const c=load(1,12);c.__masks=MASKS;
    const boxes=vm.runInContext(`(()=>{CollisionSystem.swordFrame=s=>__masks[s.direcao];const pc=new Sprite({x:500,y:500,w:12,h:12});
        return JSON.stringify([0,1,2,3].map(d=>{const s={x:500,y:500,direcao:d,pc};pc.direcao=d;CollisionSystem.swordPose(s);const b=CollisionSystem.box(s,'attackBox');return [b.x-500,b.y-500,b.w,b.h];}));})()`,c);
    JSON.parse(boxes).forEach((box,d)=>box.forEach((v,i)=>assert.ok(Math.abs(v-Chest.BLADE[d][i])<.01,'blade '+d+' '+i+' '+v)));
}

// Walks the portals to `mapId`, clearing enemies, the way a player would arrive.
const travel=`const travel=(s,mapId)=>{const M=BMAdventureMode,C=CollisionSystem;
    const pos=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);};
    const graph=M.phaseStatus(s).graph,from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
    for(let i=0;i<queue.length;i++)for(const e of graph.edges){const n=e.a===queue[i]?e.b:e.b===queue[i]?e.a:null;if(n!==null&&!prev.has(n)){prev.set(n,queue[i]);queue.push(n);}}
    const route=[];for(let n=mapId;n!==from;n=prev.get(n))route.unshift(n);
    const clear=()=>{for(const h of new Set([...s.spritesE,...s.estagio.sprites]))if(BMAdventureMapContracts.hostile(h))h.vidas=0;};
    for(const target of route){clear();
        const ports=M.phaseStatus(s).portals,portal=ports.find(v=>v.target===target);
        const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(v=>Math.hypot(v.x-(i+.5)*32,v.y-(j+.5)*32)>32);
        const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j)));pos((x+.5)*32,(s.map.cells[x].findIndex((_,j)=>far(x,j))+.5)*32);M.stepPhase(s);
        Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);M.stepPhase(s);
        for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        if(s._bmAdventure.mapIndex!==target)throw Error('travel failed');
    }
    clear();};`;

// Drives Lyra along timed points with the four directions and the sword, through Scene.passo.
const drive=`const drive=(s,points,dt,{strikeAt,anchor,zero})=>{
    const keys=['esquerda','direita','cima','baixo','espada'],release=()=>keys.forEach(k=>input.comandos[k].valor=0);
    const at=t=>{let i=0;while(i<points.length-1&&points[i+1].tick<=t)i++;const a=points[i],b=points[i+1]??a,k=b.tick>a.tick?Math.min(1,Math.max(0,(t-a.tick)/(b.tick-a.tick))):0;return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};};
    let struck=strikeAt===undefined,hp=s.pc.vidas,hurt=0,t=0;const end=points.at(-1).tick,dead=3*dt*60;
    for(let frame=0;t<end+120;frame++){
        t=zero();release();
        if(!struck&&t>=strikeAt&&Math.hypot(s.pc.x-at(strikeAt).x,s.pc.y-at(strikeAt).y)<6){
            const facing=[0,1,2,3].find(d=>{const [dx,dy,w,h]=BMAdventureChest.BLADE[d],b=BMAdventureChest.body(anchor);return Math.abs(s.pc.x+dx-b.x)<=(w+b.w)/2&&Math.abs(s.pc.y+dy-b.y)<=(h+b.h)/2;});
            if(facing!==undefined){input.comandos[['baixo','esquerda','direita','cima'][facing]].valor=1;input.comandos.espada.valor=1;struck=true;}
        } else if(s.pc.charStop<=0){
            // At the certified pickup she presses into the chest until the item is hers, as a player would.
            const take=points.find(v=>v.collected),item=anchor&&s.spritesPoder.find(i=>Math.abs(i.x-anchor.x)<=32&&Math.abs(i.y-anchor.y)<=32),press=take&&item&&Math.abs(t-take.tick)<=2*dt*60;
            const goal=press?item:at(t+dt*60),dx=goal.x-s.pc.x,dy=goal.y-s.pc.y,slack=press?1:dead/2;
            if(Math.abs(dx)>slack)input.comandos[dx<0?'esquerda':'direita'].valor=1;
            if(Math.abs(dy)>slack)input.comandos[dy<0?'cima':'baixo'].valor=1;
        }
        s.passo(dt);
        if(s.pc.vidas<hp)hurt++;hp=s.pc.vidas;
        // A skill marker is taken by touching it and confirming one of the offered skills.
        const marker=BMAdventureSkillRewards.nearby(s),offer=marker&&BMAdventureSkillRewards.begin(s,marker);
        if(offer)BMAdventureSkillRewards.claim(s,offer,offer.ids[0]);
    }
    release();return {struck,hurt};};`;

function spikeCase(level,model,seed,fps,speed){
    const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventurePuzzle=spikes&bmAdventureSpikeLevel=${level}&bmAdventureSpikeModel=${model}`);
    c.__masks=MASKS;
    return JSON.parse(vm.runInContext(`(()=>{${travel}${drive}
        const s=cena1,M=BMAdventureMode,C=CollisionSystem;C.swordFrame=w=>__masks[w.direcao];
        M.start(s);BMTestEnterDungeon(s);
        const plan=BMAdventurePhases.activeSpikePlan(s);if(!plan||plan.status!=='planned')return JSON.stringify({status:plan?.status??'none'});
        travel(s,plan.mapId);s.passo(1/60);s.pc.imune=0;s.pc.standardSpd*=${speed};s.checaColisao(1/60);s.removeSprites();
        BMAdventureChest.sync(s);const L=plan.layout,anchor=L.rewardPixel,chest=BMAdventureChest.status(s).find(k=>k.color==='red');
        // Independent check: flood every spot reachable without any spike contact and swing from each.
        const spikes=L.spikes.map(p=>({x:p.x*32+16,y:p.y*32+16,w:32,h:32,toggled:true,_bmAdventureSpikeGroup:p.group,props:{tipo:'espinho'}}));
        const r=plan.rect,body={...BMAdventureChest.body(anchor),props:{tipo:'objeto'}},seen=new Set(),queue=[];let openable=0;
        const clear=(x,y)=>[[-6,-6],[6,-6],[-6,6],[6,6]].every(([a,b])=>s.map.cells[Math.floor((x+a*.99)/32)]?.[Math.floor((y+b*.99)/32)]?.tipo===0)&&!spikes.some(p=>Math.abs(p.x-x)<40&&Math.abs(p.y-y)<40&&C.spikeContact({x,y,w:12,h:12},p));
        const push=(x,y)=>{const k=x+','+y;if(seen.has(k)||x<(r.x-1)*32||y<(r.y-1)*32||x>(r.x+r.w+1)*32||y>(r.y+r.h+1)*32||!clear(x,y))return;seen.add(k);queue.push([x,y]);};
        const w0=plan.certificate.waiting;push(w0.x*32+16,w0.y*32+16);
        for(let i=0;i<queue.length;i++){const [x,y]=queue[i];push(x+2,y);push(x-2,y);push(x,y+2);push(x,y-2);
            if(Math.abs(x-anchor.x)<50&&Math.abs(y-anchor.y)<50)for(let d=0;d<4;d++)if(C.intersects({x,y,direcao:d,pc:{x,y,w:12,h:12,renderOffset:s.pc.renderOffset},imagem:'object',props:{tipo:'tiro',modelo:'espada'}},body)){openable++;break;}}
        // Real run of the certified witness, starting on the certificate's cycle phase.
        const way=plan.certificate.witness,dt=1/${fps};
        Object.assign(s.pc,{x:way[0].x,y:way[0].y,vx:0,vy:0});C.sync(s.pc,s.map);
        const origin=()=>BMAdventureSpikeRuntime.status(s).cycleTick,cycle=L.timing.cycleTicks;
        for(let i=0;i<4000&&(i<1||origin()!==0);i++)s.passo(1/60);
        const start=s._bmSpikeTick,struck=way.find(v=>v.struck),strikeAt=way[way.indexOf(struck)-1].tick;
        const before=BMAdventureSpikeRuntime.reward(s).items.length,boxed=!!chest;
        // Cross: original geometry (arms only, nothing added) with the reward on their intersection.
        const aw=r.w%2?1:2,ah=r.h%2?1:2,cross={size:r.w+'x'+r.h,centre:anchor.x===(r.x+r.w/2)*32&&anchor.y===(r.y+r.h/2)*32&&
            BMAdventureSpikeRuntime.reward(s).items.every(i=>i.x===anchor.x&&i.y===anchor.y),added:L.spikes.length-(aw*r.h+ah*r.w-aw*ah)};
        const run=drive(s,way,dt,{strikeAt:chest?strikeAt:undefined,anchor,zero:()=>s._bmSpikeTick-start});
        // A heart has no chest: it is simply walked into.
        const state=chest?BMAdventureChest.status(s).find(k=>k.id===chest.id):{reward:BMAdventureSpikeRuntime.reward(s).items.some(i=>s.spritesPoder.includes(i))?'available':'collected'};
        const done=BMAdventureSpikeRuntime.status(s).completed;
        // Revisit: nothing comes back.
        const home=s._bmAdventure.mapIndex,other=M.phaseStatus(s).portals[0].target;travel(s,other);travel(s,home);
        for(let i=0;i<10;i++)s.passo(1/60);
        const revisit=BMAdventureChest.status(s).filter(k=>k.color==='red'&&k.state!=='gone').length+BMAdventureSpikeRuntime.reward(s).items.filter(i=>s.spritesPoder.includes(i)).length;
        return JSON.stringify({status:'planned',openable,struck:run.struck,hurt:run.hurt,done,reward:state.reward,items:before,boxed,revisit,cross});
    })()`,c,{timeout:300000}));
}

function projectileCase(level,seed,fps){
    const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}`);
    c.__masks=MASKS;
    return JSON.parse(vm.runInContext(`(()=>{${travel}${drive}
        const s=cena1,M=BMAdventureMode,C=CollisionSystem;C.swordFrame=w=>__masks[w.direcao];
        let pkg;const P=BMAdventurePhaseMaterialization;globalThis.BMAdventurePhaseMaterialization={...P,prepareLocal(p,...r){pkg=p;return P.prepareLocal(p,...r);}};
        M.start(s);BMTestEnterDungeon(s);
        const entry=pkg.puzzles.registry.entries.find(e=>e.family==='projectiles');if(!entry)return JSON.stringify({status:'none'});
        const plan=entry.plan,native=plan.native;travel(s,plan.mapId);s.passo(1/60);s.pc.imune=0;s.checaColisao(1/60);s.removeSprites();
        BMAdventureChest.sync(s);const anchor=plan.rewardPixel,chest=BMAdventureChest.status(s).find(k=>k.color==='red');
        const tr=BMProjectileRoomAdapter.transform(plan.info,plan.info.ports[0].side,native.mirrored),base=plan.info.base;
        const world=(x,y)=>{const q=tr.pixel(x,y);return {x:q.x+base.x*32,y:q.y+base.y*32};};
        const layout=native.canonical,obj=layout.objective.reward,local={x:(obj.x+.5)*32,y:(obj.y+.5)*32},b=BMAdventureChest.body(local);
        const opts=BMProjectileLayoutGenerator.certifierOptions(layout),half=b.w/2-Math.max(0,(opts.spaceMargin??2)-2);
        const solve=spot=>BMProjectileTraversalValidator.validate(layout,{...opts,anchors:[spot,layout.anchors[1]],obstacles:[{l:b.x-half,r:b.x+half,t:b.y-half,b:b.y+half}]});
        let spot,result;for(const side of [-24,24])if(!result){const p={id:'S',x:local.x+side,y:local.y};try{const r=solve(p);if(r.pass){spot=p;result=r;}}catch(e){}}
        const inbound=result.routes.find(r=>r.to==='S'),outbound=result.routes.find(r=>r.from==='S'),period=result.periodMs;
        const points=(route,from)=>route.witness.map(v=>({...world(v.x,v.y),tick:from+(v.tMs-route.witness[0].tMs)*.06}));
        const clock=()=>BMProjectileDungeonRuntime.status(s).clock*1000;
        const align=ms=>{for(let i=0;i<20000&&Math.abs(((clock()-ms)%period+period)%period)>17;i++)s.passo(1/60);};
        const place=p=>{Object.assign(s.pc,{x:p.x,y:p.y,vx:0,vy:0});C.sync(s.pc,s.map);};
        const zeroFrom=()=>{const start=clock();return ()=>(clock()-start)*.06;};
        let hurt=0;
        // Door to the chest side, under fire.
        const there=points(inbound,0);place(there[0]);s.passo(1/60);place(there[0]);align(inbound.witness[0].tMs);
        hurt+=drive(s,there,1/${fps},{zero:zeroFrom()}).hurt;
        // Strike and collect on the far strip, then stand there through a whole firing period.
        const at=world(spot.x,spot.y),stay=[{...at,tick:0},{...at,tick:Math.ceil(period*.06)+60}];
        const run=drive(s,stay,1/${fps},{strikeAt:1,anchor,zero:zeroFrom()});hurt+=run.hurt;
        // Completion, not the sprite: reached equipment stays on the floor for the equip choice.
        const done=BMAdventureProjectileRuntime.status(s).completed,opened=BMAdventureChest.status(s).find(k=>k.id===chest.id).state;
        // Back out while the shooters keep firing.
        const back=points(outbound,0);place(back[0]);align(outbound.witness[0].tMs);
        hurt+=drive(s,back,1/${fps},{zero:zeroFrom()}).hurt;
        return JSON.stringify({status:'planned',struck:run.struck,hurt,done,opened,live:BMProjectileDungeonRuntime.status(s).shots,mode:native.mode});
    })()`,c,{timeout:300000}));
}

bladeTableMatchesArt();
const report=[];
for(const [level,model,seed] of [[1,'cross',7],[1,'cross',3],[1,'cross',6],[1,'stripes',2],[1,'rings',7],[1,'checker',7],
    [2,'cross',7],[2,'stripes',2],[2,'halves',7],[2,'linear-wave',7]])
    for(const [fps,speed] of [[60,1],[30,1],[60,1.25],[30,1.25]]){
        const r=spikeCase(level,model,seed,fps,speed),name=`spikes N${level} ${model} seed ${seed} ${fps}fps x${speed}`;
        report.push([name,r]);
    }
// 15I.2B: walls reserve their depth before planning; N1 seed 3 replaced by 7.
for(const [level,seed] of [[1,7],[2,3],[1,23],[2,6]])for(const fps of [60,30])report.push([`projectiles N${level} seed ${seed} ${fps}fps`,projectileCase(level,seed,fps)]);
if(process.env.BM_REPORT)for(const [name,r] of report)console.log(name,JSON.stringify(r));
for(const [name,r] of report){
    assert.equal(r.status,'planned',name);assert.equal(r.struck,true,name+' strike');assert.equal(r.hurt,0,name+' damage');
    const cross=name.includes(' cross ');if(cross)assert.deepEqual([r.cross.centre,r.cross.added],[true,0],name+' original centred cross');
    // Accepted for the cross only: a spot that reaches its chest without stepping on a spike.
    if(name.startsWith('spikes')){if(!cross)assert.equal(r.openable,0,name+' shortcut');assert.equal(r.done,true,name+' completed');assert.equal(r.revisit,0,name+' revisit');}
    else assert.equal(r.done,true,name+' collected');
}
console.log(`PASS chest strike certificate (${report.length} runtime cases)`);
