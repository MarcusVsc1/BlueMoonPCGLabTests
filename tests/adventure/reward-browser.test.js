'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const {spawn} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');
const functional=require('./functional-selection.test');

const distributed = 'bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3';
const key = 'bmAdventureKeyDoor=reward-mandatory';
const scenarios = [
    [`seed=2002&bmAdventureTheme=cavernas&bmAdventureDifficulty=3&${distributed}&${key}&bmAdventureLava=reward-optional`, ['key','boots']],
    [`seed=2024&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&${distributed}&${key}&bmAdventureLava=reward-lever`, ['key','lever']],
    [`seed=2019&bmAdventureTheme=santuario&bmAdventureDifficulty=4&${distributed}&bmAdventureLever=reward-local-spikes`, ['lever']],
    [`seed=2019&bmAdventureTheme=santuario&bmAdventureDifficulty=4&${distributed}&bmAdventureLever=local`, []]
];

async function wait(read, label, timeout = 30000) {
    const deadline = Date.now()+timeout;
    do {
        const value = await read();
        if (value) return value;
        await delay(35);
    } while (Date.now()<deadline);
    throw Error('Tempo esgotado: '+label);
}

function serve(root) {
    const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
        '.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml',
        '.ogg':'audio/ogg','.mp3':'audio/mpeg','.ttf':'font/ttf'};
    const server = http.createServer((req,res) => {
        const url = new URL(req.url,'http://localhost');
        const file = path.resolve(root,'.'+decodeURIComponent(url.pathname));
        if (!file.startsWith(root+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
            res.writeHead(404).end();
            return;
        }
        res.setHeader('Content-Type',mime[path.extname(file)]??'application/octet-stream');
        fs.createReadStream(file).pipe(res);
    });
    return new Promise(resolve => server.listen(0,'127.0.0.1',() => resolve(server)));
}

async function connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve,reject) => {
        ws.addEventListener('open',resolve,{once:true});
        ws.addEventListener('error',reject,{once:true});
    });
    let serial = 0;
    const pending = new Map(), faults = [];
    ws.onmessage = ({data}) => {
        const message = JSON.parse(data);
        if (message.method==='Runtime.exceptionThrown') faults.push(message.params.exceptionDetails);
        const request = pending.get(message.id);
        if (!request) return;
        pending.delete(message.id);
        if (message.error) request.reject(Error(message.error.message));
        else request.resolve(message.result);
    };
    ws.onclose = () => {for (const request of pending.values()) request.reject(Error('Conexão CDP encerrada'));};
    const send = (method,params={}) => new Promise((resolve,reject) => {
        const id = ++serial;
        pending.set(id,{resolve,reject});
        ws.send(JSON.stringify({id,method,params}));
    });
    await send('Runtime.enable');
    await send('Emulation.setFocusEmulationEnabled',{enabled:true});
    return {
        send,faults,close:()=>ws.close(),
        async evaluate(expression) {
            const result = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});
            if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
            return result.result.value;
        }
    };
}

function observe(hold) {
    const s = cena1, P = BMAdventurePhases;
    const test = globalThis.rewardBrowserTest = {hold,created:0,publications:[],frames:0};
    const W = window.Worker;
    window.Worker = class extends W {
        constructor(...args) {
            super(...args);
            test.created++;
            this.addEventListener('message', event => {
                if (event.data?.type!=='complete') return;
                test.result = event.data.payload.package;
                if (!test.hold) return;
                event.stopImmediatePropagation();
                test.deliver = () => {test.hold=false;this.onmessage(event);};
            });
        }
    };
    const M = BMAdventurePhaseMaterialization;
    globalThis.BMAdventurePhaseMaterialization = {...M,prepare(...args) {
        return test.staged=M.prepare(...args);
    },prepareLocal(pkg,...args) {
        test.localPackage=pkg;
        return M.prepareLocal(pkg,...args);
    }};
    globalThis.BMAdventurePhases = {...P,publishPlanning(scene,staged,cfg,run) {
        const read = () => ({phase:P.planningStatus(scene).state,
            rows:bmAdventureRewards().opportunities.filter(row=>row.planned).length,
            index:scene._bmAdventure.mapIndex});
        const before = read();
        const published = P.publishPlanning(scene,staged,cfg,run);
        const after = read();
        if (published) {
            test.configuration=cfg;
            test.publications.push({before,after});
        }
        return published;
    }};
    function frame() {test.frames++;requestAnimationFrame(frame);}
    requestAnimationFrame(frame);
    return BMGameOver.selectTitleMode(s,'adventure');
}

async function exercise(browser,origin,query,expectedKinds,index) {
    const {evaluate,send} = browser;
    const parameters = query+'&bmAdventurePlanning=worker'+(index===0?'&bmAdventureConsumables=demo':'');
    const url = `${origin}/index.html?${parameters}&bmAdventureIntro=0`;
    browser.faults.length = 0;
    await send('Page.navigate',{url});
    await wait(()=>evaluate(`document.readyState==='complete' && typeof BMGameOver!=='undefined' &&
        typeof assetsMng!=='undefined' && assetsMng.progresso()===100 && BMGameOver.titleActive()`),'título');
    assert(await evaluate(`(${observe})(${index===0})`));
    const read = (code,label,timeout) => wait(()=>evaluate(code),label,timeout);
    await read(`BMAdventureMode.active(cena1)&&!BMGameOver.active()`,'antessala');
    if (index===0) {
        await read('!!rewardBrowserTest.deliver','mensagem do Worker');
        const pending = await evaluate(`({
            open:BMAdventureMode.phaseStatus(cena1).portals[0].open,
            rows:bmAdventureRewards().totals.planned,
            y:cena1.pc.y, frames:rewardBrowserTest.frames
        })`);
        assert(!pending.open && pending.rows===0);
        const press = {code:'KeyW',key:'w',windowsVirtualKeyCode:87};
        await send('Input.dispatchKeyEvent',{type:'keyDown',...press});
        try {
            await read(`cena1.pc.y<${pending.y}-4&&rewardBrowserTest.frames>=${pending.frames}+3`,
                'Lyra responde enquanto a publicação aguarda');
        } finally {
            await send('Input.dispatchKeyEvent',{type:'keyUp',...press});
        }
        await evaluate('rewardBrowserTest.deliver()');
    }

    const ready = `(()=>{const state=BMAdventurePlanningLifecycle.snapshot(cena1);
        if(state.state==='failed')throw Error(state.reason);
        return state.state==='ready'&&state.published;})()`;
    await read(ready,'publicação',90000);
    const checks = await evaluate(`(()=>{
        const t=rewardBrowserTest, P=BMAdventurePlanningProtocol, pkg=t.result;
        const cfg=t.configuration;
        const sync=cfg.lavaMode==='reward-optional'?null:
            BMAdventurePhasePuzzles.planPhase(cfg,BMAdventurePuzzleNative.dependencies());
        const proof=BMAdventureFunctionalDependencies.analyze(pkg);
        const entry=pkg.maps.find(m=>m.mapId===pkg.graph.entry);
        const ids=pkg.puzzles.registry.entries.map(e=>e.mapId);
        const sites=P.puzzleIndex(pkg).all.filter(e=>BMAdventurePuzzleRewardSpatial.supports(e.family)).map(e=>{
            const cell=BMAdventurePuzzleRewardSpatial.planSite(pkg.maps.find(m=>m.mapId===e.mapId),e);
            const r=e.plan.rect;
            if(!cell||cell.x<r.x||cell.x>=r.x+r.w||cell.y<r.y||cell.y>=r.y+r.h)
                throw Error('Recompensa fora da reserva: '+e.id);
            return {family:e.family,map:e.mapId,cell};
        });
        const rejected=[];
        if(cfg.lavaMode==='reward-optional'){
            // Âncoras de piso da 14F.2C para esta seed; ambas ficavam fora da reserva.
            for(const [label,edit,reason] of [
                ['key', p=>{p.keyDoor.door.keyCell={x:12,y:12};}, /noncanonical/],
                ['boots',p=>{p.environment.plan.boots.cell={x:5,y:12};}, /boots/]
            ]){
                const copy=structuredClone(pkg);
                edit(copy);
                try{P.validatePackage(copy,cfg,0);}
                catch(error){
                    if(!reason.test(error.message))throw error;
                    rejected.push(label);
                }
            }
        }
        return {equivalent:sync===null?null:P.encode(sync)===P.encode(pkg),proof,sites,rejected,
            combatEntry:entry.encounter.enemies.length>0&&!ids.includes(pkg.graph.entry),
            publications:t.publications, maps:pkg.graph.count};
    })()`);
    assert(checks.combatEntry && checks.proof.valid);
    if (index!==0) assert(checks.equivalent);
    assert.equal(checks.proof.active,expectedKinds.length>0);
    assert.deepEqual(checks.proof.bindings.map(b=>b.kind).sort(),expectedKinds.slice().sort());
    if (checks.proof.active) {
        assert.equal(checks.proof.safe.trappedStates,0);
        assert(checks.proof.omissions.every(o=>o.complete && !o.bypass.length));
    }
    if (index===0) assert.deepEqual(checks.rejected,['key','boots']);
    const [publication] = checks.publications;
    assert.deepEqual(publication.before,{phase:'pending',rows:0,index:-1});
    assert.equal(publication.after.phase,'published');
    assert.equal(publication.after.index,-1);
    assert(publication.after.rows>0);
    assert.equal(checks.publications.length,1);
    if (index===0) {
        const stale = await evaluate(`(()=>{
            const s=cena1,t=rewardBrowserTest,run=s._bmAdventure,staged=t.staged;
            BMAdventureMode.restart(s);
            return BMAdventurePhases.publishPlanning(s,staged,t.configuration,run)===false&&bmAdventureRewards().totals.planned===0;
        })()`);
        assert(stale,'resultado anterior foi descartado ao reiniciar');
        await read(ready,'republicação',90000);
        assert.equal(await evaluate('rewardBrowserTest.created'),1,'reinício reutiliza o mesmo Worker');
        await evaluate(`(()=>{
            const s=cena1,item=s.spritesPoder.find(p=>p.props.consumableId==='hp-potion');
            const image=assetsMng.img('adventureConsumables');
            if(!item||!image.complete||image.naturalWidth!==64||image.naturalHeight!==32)
                throw Error('Coletável e arte da poção ausentes');
            Object.assign(s.pc,{x:item.x,y:item.y});CollisionSystem.sync(s.pc,s.map);
        })()`);
        await read(`cena1.inventory.consumables.selected?.item.props.consumableId==='hp-potion'`,'poção coletada');
        async function press(code,key,windowsVirtualKeyCode) {
            const event={code,key,windowsVirtualKeyCode};
            await send('Input.dispatchKeyEvent',{type:'keyDown',...event});
            await send('Input.dispatchKeyEvent',{type:'keyUp',...event});
            const frames=await evaluate('rewardBrowserTest.frames');
            await read(`rewardBrowserTest.frames>${frames}+1`,'menu processa teclado');
        }
        const escape=()=>press('Escape','Escape',27);
        const down=()=>press('ArrowDown','ArrowDown',40);
        const enter=()=>press('Enter','Enter',13);
        const excluded=`cena1.inventory.consumables.excluded.has('hp-potion')`;
        await escape();await read('cena1.paused','pausa');
        await down();await enter();await press('KeyT','t',84);
        await enter();await down();await enter();
        assert(await evaluate(`cena1.paused&&!${excluded}`));
        await escape();
        assert(await evaluate(`cena1.paused&&!${excluded}`));
        await escape();
        await read(`!cena1.paused&&${excluded}&&!cena1.inventory.consumables.selected`,'aplicar roleta ao despausar');
    }

    const reachPortal=`(()=>{
        const s=cena1,p=BMAdventureMode.phaseStatus(s).portals[0];
        if(!p.open)throw Error('Portal fechado mesmo após publicação');
        Object.assign(s.pc,{x:p.x,y:p.y});CollisionSystem.sync(s.pc,s.map);
    })()`;
    const entered=`cena1._bmAdventure.mapIndex===0&&!BMAdventureMode.transitionActive(cena1)`;
    await evaluate(reachPortal);
    await read(entered,'troca real da antessala');
    assert(await evaluate(`cena1.spritesE.some(e=>BMAdventureMapContracts.hostile(e))&&
        !cena1.spritesO.some(item=>item._bmAdventureKeyDoor||item._bmAdventureKeyDoorKey)&&
        !cena1.sokobans.length&&!BMAdventureMazeRuntime.record(cena1)&&
        !BMAdventureSpikeRuntime.record(cena1)&&!BMAdventureMimicRuntime.record(cena1)&&
        !BMAdventureLeverRuntime.status(cena1)&&!BMAdventureLavaRuntime.mechanismStatus(cena1)&&
        BMAdventurePhases.puzzlesAt(cena1).length===0`));
    assert.equal(await evaluate('rewardBrowserTest.publications.length'),index===0?2:1,'entrada não republica');
    if (index===0) {
        assert(await evaluate(`cena1.inventory.consumables.excluded.has('hp-potion')&&
            cena1.inventory.consumables.count()===1`),'preferência e estoque atravessam o portal');
        await evaluate(`(()=>{
            const t=rewardBrowserTest,url=new URL(location.href);
            t.plannedWorker=bmAdventureRewards().opportunities.filter(r=>r.planned);
            url.searchParams.set('bmAdventurePlanning','sync');
            history.replaceState(null,'',url);
            BMAdventureMode.restart(cena1);
            if(bmAdventureRewards().totals.planned)throw Error('Histórico herdado no modo síncrono');
        })()`);
        await evaluate(reachPortal);
        await read(entered,'troca com publicação síncrona');
        assert(await evaluate(`(()=>{
            const t=rewardBrowserTest,P=BMAdventurePlanningProtocol;
            return P.encode(t.localPackage)===P.encode(t.result)&&
                P.encode(t.plannedWorker)===P.encode(bmAdventureRewards().opportunities.filter(r=>r.planned));
        })()`),'pacote e histórico são equivalentes pelo caminho síncrono real');
    }
    const lever=query.includes('bmAdventureLever=')?await evaluate(`(${checkLever})(${enterMap},${swordContact})`):null;
    const drain=query.includes('bmAdventureLava=reward-lever')?await evaluate(`(${checkDrain})(${enterMap},${walkSpikes},${swordContact})`):null;
    assert.deepEqual(browser.faults,[]);
    return {query:parameters,maps:checks.maps,sites:checks.sites,
        bindings:checks.proof.bindings,rejected:checks.rejected,equivalent:true,combatEntry:true,publication,
        ...(lever?{lever}:{}),
        ...(drain?{drain}:{}),
        ...(index===0?{staleRejected:true,workerReused:true,pendingInput:true,pauseKeyboard:true}:{})};
}

function enterMap(s,target,onArrival=()=>{}) {
    const M=BMAdventureMode, C=CollisionSystem, size=s.map.SIZE;
    const at=point=>{Object.assign(s.pc,point,{vx:0,vy:0});C.sync(s.pc,s.map);};
    for(const enemy of s.spritesE)if(BMAdventureMapContracts.hostile(enemy))enemy.vidas=0;
    const portals=M.phaseStatus(s).portals;
    const safe=s.map.cells.flatMap((column,x)=>column.flatMap((tile,y)=>{
        const point={x:(x+.5)*size,y:(y+.5)*size};
        return tile.tipo===0&&portals.every(p=>Math.hypot(point.x-p.x,point.y-p.y)>32)?[point]:[];
    }))[0];
    at(safe);
    M.stepPhase(s);
    const p=M.phaseStatus(s).portals.find(p=>p.target===target);
    if(!p?.open)throw Error('Portal fechado: '+JSON.stringify(p));
    at(p);
    if(!M.stepPhase(s))throw Error('Transição não iniciou');
    const before=s.map;
    for(let frame=0;frame<100&&M.transitionActive(s);frame++){
        const swapping=s.map===before;
        M.tickTransition(s,1/60);
        if(swapping&&s.map!==before)onArrival();
    }
    if(M.transitionActive(s)||s._bmAdventure.mapIndex!==target)throw Error('Transição não terminou');
}

function swordContact(s,item,native=false) {
    const C=CollisionSystem, props={tipo:'tiro',modelo:'espada'};
    let sword;
    if(native){
        for(let direcao=0;direcao<4;direcao++){
            const candidate=new Sprite({props,pc:s.pc,direcao,imagem:'object',imgX:3,imgY:1,w:12,h:12});
            candidate.scene=s;
            if(C.intersects(candidate,item)){sword=candidate;break;}
        }
        if(!sword)throw Error('Nenhuma direção da espada nativa alcança a alavanca a partir do ponto certificado');
    }else sword=new Sprite({props,_swordBlade:C.leverRects(item)});
    if(!sword._swordBlade.length)throw Error('Contato de espada sem máscara nativa');
    item.swCD=-1;
    s.spritesT.push(sword);
    try{s.checaColisao(1/60);}
    finally{const index=s.spritesT.indexOf(sword);if(index>=0)s.spritesT.splice(index,1);}
}

function walkSpikes(s,spike) {
    const C=CollisionSystem,R=BMAdventureSpikeRuntime,{certificate,layout}=spike.plan;
    const ticks=layout.timing.cycleTicks, current=(s._bmSpikeTick-spike.originTick)%ticks;
    s.bmAdvanceSpikeClock(((ticks-current)%ticks)/60);
    R.sync(s);
    const witness=certificate.witness, [start]=witness, hp=s.pc.vidas;
    Object.assign(s.pc,{x:start.x,y:start.y,vx:0,vy:0,onTP:false});
    C.sync(s.pc,s.map);
    for(let i=1;i<witness.length;i++){
        const from=witness[i-1],to=witness[i],frames=to.tick-from.tick;
        for(let frame=0;frame<frames;frame++){
            s.bmAdvanceSpikeClock(1/60);R.sync(s);
            Object.assign(s.pc,{vx:(to.x-from.x)*60/frames,vy:(to.y-from.y)*60/frames});
            C.move(s.pc,1/60);s.checaColisao(1/60);s.removeSprites();
            if(s.pc.vidas!==hp)throw Error('Percurso certificado sofreu dano');
        }
        if(to.collected)return;
    }
    throw Error('Percurso certificado não alcançou a recompensa');
}

function checkDrain(go,walk,hit) {
    const s=cena1, L=BMAdventureLavaRuntime, C=CollisionSystem;
    const row=()=>bmAdventureRewards({type:'lava-drain'}).opportunities[0];
    const devices=()=>s.spritesO.filter(item=>C.isLavaDevice(item));
    const graph=rewardBrowserTest.result.graph, target=row().map;
    const queue=[[graph.entry]],seen=new Set([graph.entry]);
    let route;
    for(const path of queue){
        const from=path.at(-1);
        if(from===target){route=path;break;}
        for(const {a,b} of graph.edges){
            const next=a===from?b:b===from?a:null;
            if(next!==null&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}
        }
    }
    if(!route)throw Error('Sem rota de teste para a drenagem');
    for(const map of route.slice(1,-1))go(s,map);
    go(s,target,()=>{
        const spike=BMAdventureSpikeRuntime.record(s);
        if(!spike||spike.item||spike.completed||devices().length!==1||row().state!=='available'||
            !L.mechanismStatus(s).unlocked||L.mechanismStatus(s).drained)
            throw Error('Drenagem deve montar a alavanca antes da travessia, sem drenar');
    });
    const device=devices()[0], {cell,pixel}=L.mechanismStatus(s), spike=BMAdventureSpikeRuntime.record(s);
    const {x,y}=spike.plan.layout.rewardPixel;
    if(device.x!==x||device.y!==y||pixel.x!==x||pixel.y!==y||cell.x!==Math.floor(x/32)||cell.y!==Math.floor(y/32))
        throw Error('Drenagem não está no centro certificado');
    const corrupt=structuredClone(rewardBrowserTest.result);
    corrupt.environment.plan.mechanisms[0].cell=spike.plan.certificate.waiting;
    let rejected=false;
    try{BMAdventurePlanningProtocol.validatePackage(corrupt,rewardBrowserTest.configuration,0);}
    catch(e){if(!/mechanism reward anchor|overlay replay mismatch/.test(e.message))throw e;rejected=true;}
    if(!rejected)throw Error('O receptor aceitou uma âncora de drenagem externa');
    const exterior=spike.plan.certificate.witness[0];
    Object.assign(s.pc,{x:exterior.x,y:exterior.y,onTP:false});
    C.sync(s.pc,s.map);
    const exteriorReach=[0,1,2,3].some(direcao=>{
        const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},pc:s.pc,direcao,imagem:'object',imgX:3,imgY:1,w:12,h:12});
        sword.scene=s;
        return C.intersects(sword,device);
    });
    if(exteriorReach)throw Error('A espada nativa alcança a alavanca do ponto externo certificado');
    for(const e of s.spritesE)if(BMAdventureMapContracts.hostile(e))e.vidas=0;
    walk(s,spike);
    if(L.mechanismStatus(s).drained||row().acquired)throw Error('A travessia não aciona a drenagem');
    hit(s,device,true);
    if(!L.mechanismStatus(s).drained||!device.toggled||row().acquired!==1||row().sourceCompleted)
        throw Error('A espada deve drenar sem concluir os espinhos');
    go(s,route.at(-2));go(s,target);
    if(!L.mechanismStatus(s).drained||devices().length!==1||devices()[0]!==device||row().acquired!==1)
        throw Error('Drenagem ou histórico divergente na revisita');
    return {mapId:target,cell,pixel,availableOnMount:true,exteriorUnreachable:true,packetRejected:true,witnessWithoutDamage:true,drainedBySword:true,revisit:true};
}

function checkNaturalCompletion(go,hit) {
    const s=cena1,C=CollisionSystem,P=BMAdventurePhases,R=MirrorPuzzleRuntime;
    const pkg=rewardBrowserTest.result, {keyDoor:{door},lever}=pkg;
    const toggles=()=>s.spritesO.filter(o=>o._bmAdventureLever);
    const keys=()=>s.spritesO.filter(o=>o._bmAdventureKeyDoorKey===door.id);
    const row=type=>bmAdventureRewards({type}).opportunities[0];
    const at=({x,y})=>{Object.assign(s.pc,{x,y,vx:0,vy:0,onTP:false});C.sync(s.pc,s.map);};
    const check=(value,message)=>{if(!value)throw Error(message);};
    const origin=s.assets.play,sounds=[];
    s.assets.play=function(name,...args){sounds.push(name);return origin.call(this,name,...args);};
    try{
        go(s,lever.local.mapId);
        const {plan}=BMAdventureSokoban.snapshot(s), puzzle=s.sokobans.find(p=>p._bmAdventureSokoban);
        const {x,y,w,h}=plan.rect, anchor={x:(x+w/2)*32,y:(y+h/2)*32};
        check(!puzzle.collectible&&!toggles().length&&row('obstacle-toggle').state==='planned','Alavanca exposta antes do Sokoban');
        const tile=i=>({x:x+i%w,y:y+Math.floor(i/w)});
        for(const move of plan.solution){
            const from=tile(move.from),to=tile(move.to),stand=tile(move.stand);
            const box=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y);
            at({x:(stand.x+.5)*32,y:(stand.y+.5)*32});
            check(C.pushBox(box,s.pc,to.y>from.y?0:to.x<from.x?1:to.x>from.x?2:3),'Reprodução do Sokoban');
            C.tickRuneSlide(box,1);
        }
        comportarSokoban(puzzle,0);comportarSokoban(puzzle,.8);
        check(!toggles().length&&BMRuneComplete.wallFades(s).size>0,'Entrega anterior à dissolução');
        comportarSokoban(puzzle,.4);
        const preview=puzzle._bmRuneComplete.rewardPreview;
        check(preview?.imagem==='switch'&&preview.x===anchor.x&&preview.y===anchor.y&&!toggles().length&&
            plan.cells.every(({x,y})=>s.map.cells[x][y].tipo===0),'Prévia no piso dissolvido não é uma alavanca ativa');
        comportarSokoban(puzzle,.3);
        const [local]=toggles();
        check(toggles().length===1&&local.x===anchor.x&&local.y===anchor.y&&row('obstacle-toggle').sourceCompleted&&
            row('obstacle-toggle').state==='available'&&sounds.filter(n=>n==='runecomplete').length===1,'Entrega nativa no centro aos 1,5 s');
        at(anchor);hit(s,local,true);
        check(local.toggled&&row('obstacle-toggle').acquired===1,'Só o golpe registra aquisição da alavanca');
        go(s,door.mountMap);go(s,door.keyMap);
        const mirror=P.activeMirrorPlan(s), st=BMAdventureMirrorRuntime.mount(s,mirror,C,Sprite,Scene);
        const [mx,my]=mirror.optical.worldLayout.rewardPixel;
        check(st.reward.x===mx&&st.reward.y===my&&!st.reward.sprite&&!keys().length,'Espelhos devem animar sem coração intermediário');
        for(const step of mirror.optical.result.steps){
            if(st.completed)break;
            step.orientations.forEach((o,i)=>st.mirrors[i].orientation=o);
            for(const emitter of st.emitters){
                if(st.completed)break;
                const d=R.DIR[emitter.d],shot=R.fire(s,st,emitter.d,emitter.sp.x+d.x*12,emitter.sp.y+d.y*12,C,Sprite,{quiet:true});
                for(let i=0;i<600&&!shot._bmMirrorEnd&&!shot._bmMagicExit&&!shot._collisionExpired;i++)shot.mover(1/60);
                C.cleanupProjectiles(s,1/60);s.removeSprites();
            }
        }
        check(st.completed&&row('key').sourceCompleted&&sounds.filter(n=>n==='bmMirrorComplete').length===1&&!keys().length,'Conclusão óptica emite som sem entrega precoce');
        s.comportar(1/60);
        check(!keys().length,'O flush funcional não pode pular a animação dos espelhos');
        const draw=s.ctx.drawImage, alphas=[];
        s.ctx.drawImage=function(...args){alphas.push(this.globalAlpha);return draw.apply(this,args);};
        try{st.time=st.completedAt+.48;R.drawCompletion(s,st);}finally{s.ctx.drawImage=draw;}
        check(alphas.length>st.receivers.length&&alphas.every(a=>a>0&&a<1),'Luzes e pulso nativos durante a entrega');
        st.time=st.completedAt+.79;
        check(!R.updateReward(s,st,C)&&!keys().length,'Chave não disponível antes de 0,8 s');
        st.time=st.completedAt+.8;
        check(R.updateReward(s,st,C)&&!R.updateReward(s,st,C)&&keys().length===1&&
            keys()[0].x===mx&&keys()[0].y===my&&row('key').state==='available','Chave entregue uma vez na âncora óptica');
        const key=keys()[0];
        go(s,door.mountMap);go(s,door.keyMap);
        check(keys().length===1&&keys()[0]===key&&s.inventory.collect(s,key),'Revisita e aquisição nativa da chave');
        return {sokoban:{mapId:plan.mapId??lever.local.mapId,anchor,previewAt:1,duration:1.5,sound:'runecomplete'},
            mirrors:{mapId:door.keyMap,anchor:{x:mx,y:my},duration:R.COMPLETION.seconds,sound:'bmMirrorComplete',previewDraws:alphas.length},revisit:true};
    }finally{s.assets.play=origin;}
}

function checkNaturalBoots(go) {
    const s=cena1, E=BMAdventureEquipment, L=BMAdventureLavaRuntime;
    const pkg=rewardBrowserTest.result, {boots,terrains}=pkg.environment.plan;
    const available=()=>E.available(s).find(o=>o.item.id===boots.id);
    const row=()=>bmAdventureRewards({type:'anti-lava-boots'}).opportunities[0];
    go(s,boots.mapId);
    if(available())throw Error('A bota procedural deve aguardar a primeira visita à lava');
    go(s,pkg.graph.entry);go(s,terrains[0].mapId);
    if(E.available(s).some(o=>['lava-boots','lava-wind'].includes(o.item.id)))
        throw Error('Oferta de diagnóstico vazou para a geração natural');
    go(s,pkg.graph.entry);go(s,boots.mapId);
    const offer=available(), {x,y}=boots.cell, size=s.map.SIZE;
    if(!offer||offer.x!==(x+.5)*size||offer.y!==(y+.5)*size||row().acquired||row().sourceCompleted)
        throw Error('Bota ausente da âncora do labirinto ou adquirida antes de equipar');
    if(!E.replace(s,offer)||!L.protectedBy(E.snapshot(s))||row().acquired!==1)
        throw Error('Equipar a bota deve ativar a imunidade e registrar a aquisição');
    go(s,pkg.graph.entry);go(s,boots.mapId);
    if(available()||row().acquired!==1)throw Error('A revisita não deve duplicar a bota');
    return {mapId:boots.mapId,cell:boots.cell,seenLavaFirst:true,equipped:true,revisit:true};
}

function checkLever(enterMap,hit) {
    const s=cena1, M=BMAdventureMode, R=BMAdventureLeverRuntime, C=CollisionSystem;
    const pkg=rewardBrowserTest.result, {lever:plan}=pkg;
    const certified=plan.local.plan, spikeMap=1, reward=plan.mode==='reward-local-spikes';
    const cell=certified.lever, size=s.map.SIZE;
    const pixel=({x,y})=>({x:(x+.5)*size,y:(y+.5)*size});
    const at=point=>{Object.assign(s.pc,point,{vx:0,vy:0});C.sync(s.pc,s.map);};
    const check=(condition,message)=>{if(!condition)throw Error(message);};
    const switches=()=>s.spritesO.filter(item=>item._bmAdventureLever);
    const holes=()=>s.map.cells.flat().filter(tile=>tile.fallPit).length;
    const history=()=>bmAdventureRewards({type:'obstacle-toggle'}).opportunities[0];
    const collide=()=>{s.checaColisao(1/60);s.removeSprites();};
    const draw=desenharAlavanca, painted=[];
    desenharAlavanca=function(...args){if(this._bmAdventureLever)painted.push(this);return draw.apply(this,args);};
    const go=(target,onArrival)=>enterMap(s,target,onArrival);
    function noPuzzleHeart(rect) {
        return ![...s.estagio.sprites,...s.spritesPoder].some(item=>{
            const x=Math.floor(item.x/size), y=Math.floor(item.y/size);
            return item.props?.modelo==='heart'&&x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h;
        });
    }
    try {
        check(plan.local.mapId===(reward?spikeMap:2),'Mapa da alavanca no plano não corresponde ao cenário');
        check((plan.rewardSource??null)===(reward?'phase:0:map:1:spikes':null),'Vínculo indevido no plano');
        go(spikeMap,()=>{
            if(reward)check(switches().length===1&&painted.includes(switches()[0]),
                'Alavanca de recompensa deve ser desenhada na montagem do Mapa 2');
        });
        check(M.phaseStatus(s).index===2,'Numeração do Mapa 2');
        const rec=BMAdventureSpikeRuntime.record(s);
        check(rec&&!rec.completed,'Espinhos ativos na entrada do Mapa 2');
        const {rect,layout,certificate}=rec.plan;
        let delivery=null;
        if(reward){
            const [lever]=switches();
            check(lever&&history().state==='available'&&!rec.item&&noPuzzleHeart(rect)&&holes()===certified.groups[0].cells.length,
                'Alavanca imediatamente disponível, sem coração e com a barreira no estado inicial');
            go(pkg.graph.entry);go(spikeMap);
            check(switches().length===1&&switches()[0]===lever&&!rec.completed&&history().state==='available',
                'Revisita antes de atravessar preserva a alavanca disponível');
            const goal=BMAdventurePuzzleRewardSpatial.resolve(s,'spikes',rec.plan);
            check(goal?.x===layout.rewardPixel.x&&goal.y===layout.rewardPixel.y,'Ponto certificado dos espinhos');
            check(cell.x===goal.cell.x&&cell.y===goal.cell.y,'Plano da alavanca deve usar o ponto de entrega dos espinhos');
            const obsolete=structuredClone(pkg);
            obsolete.lever.local.plan.lever={x:2,y:11};
            let rejected=false;
            try{BMAdventurePlanningProtocol.validatePackage(obsolete,rewardBrowserTest.configuration,0);}
            catch(error){
                if(!error.message.includes('certificate/replay mismatch'))throw error;
                rejected=true;
            }
            check(rejected,'O pacote deve rejeitar a antiga âncora externa');
            for(const enemy of s.spritesE)if(BMAdventureMapContracts.hostile(enemy))enemy.vidas=0;
             const witness=certificate.witness;
             at(witness[0]);
             const outsideReach=[0,1,2,3].some(direcao=>{
                 const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},pc:s.pc,direcao,imagem:'object',imgX:3,imgY:1,w:12,h:12});
                 sword.scene=s;
                 return C.intersects(sword,lever);
             });
             check(!outsideReach&&R.status(s).state===0&&!lever.toggled&&history().state==='available',
                 'A alavanca fora do alcance físico da espada permanece intacta');
            const ticks=layout.timing.cycleTicks, current=(s._bmSpikeTick-rec.originTick)%ticks;
            s.bmAdvanceSpikeClock(((ticks-current)%ticks)/60);
            BMAdventureSpikeRuntime.sync(s);
            at(witness[0]);
            const hp=s.pc.vidas;
            for(let i=1;i<witness.length;i++){
                const from=witness[i-1],to=witness[i],frames=to.tick-from.tick;
                for(let frame=0;frame<frames;frame++){
                    s.bmAdvanceSpikeClock(1/60);
                    BMAdventureSpikeRuntime.sync(s);
                    Object.assign(s.pc,{vx:(to.x-from.x)*60/frames,vy:(to.y-from.y)*60/frames});
                    C.move(s.pc,1/60);
                    collide();
                    check(s.pc.vidas===hp,'Percurso certificado sofreu dano');
                }
                if(to.collected)break;
            }
            check(!rec.completed&&switches().length===1&&switches()[0]===lever&&noPuzzleHeart(rect)&&
                history().state==='available'&&!history().sourceCompleted,
                'A travessia não é evento de conclusão nem libera outra recompensa');
            const x=Math.floor(s.pc.x/size),y=Math.floor(s.pc.y/size);
            check(x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h,'Percurso não alcançou o interior da reserva');
            check(switches()[0].x===goal.x&&switches()[0].y===goal.y,'Alavanca não apareceu no ponto de entrega');
            delivery={goal:goal.cell,rect,leverInsidePuzzle:true,obsoleteAnchorRejected:true,availableOnMount:true};
        }else{
            check(rec.item&&holes()===0&&!R.status(s)&&!switches().length&&history().state==='planned',
                'Modo local: Mapa 2 contém só os espinhos com coração original');
            go(plan.local.mapId,()=>{
                const [item]=switches();
                check(item&&painted.includes(item),'Alavanca convencional ausente na montagem do Mapa 3');
            });
        }

        const first=R.status(s), map=s.map, [item]=switches(), pos=plan.local.leverPixel??pixel(cell), number=M.phaseStatus(s).index;
        check(first?.state===0&&switches().length===1&&item.x===pos.x&&item.y===pos.y&&
            history().state===(reward?'available':'acquired'),
            'Alavanca única na âncora certificada, com a barreira ainda no estado inicial');
        check(holes()===certified.groups[0].cells.length,'Grupo inicial de buracos divergente');
        if(!reward)check(number===3&&!BMAdventureSpikeRuntime.record(s),'Modo local: barreira e alavanca no Mapa 3, sem espinhos');
        s.pc.onTP=false;
        at(pos);painted.length=0;s.desenhar();
        check(painted.length===1&&painted[0]===item,'Alavanca invisível ou duplicada sob Lyra');
         hit(s,item,true);
        check(R.status(s).state===1&&item.toggled&&holes()===certified.groups[1].cells.length,'Golpe não alternou a barreira');
        if(reward)check(history().acquired===1&&!history().sourceCompleted,'Uso registra aquisição sem conclusão de puzzle');
         const blocker=new Sprite({...pixel(certified.groups[0].cells[0]),w:12,h:12,vidas:1});
         s.spritesO.push(blocker);
         try{check(!R.tryToggle(s,item,{props:{modelo:'espada'}})&&R.status(s).state===1,
             'Mesmo do ponto de acionamento, ocupação deve vetar o fechamento da barreira');}
         finally{s.spritesO.pop();}
        go(R.status(s).openTarget);go(plan.local.mapId);
        check(s.map===map&&switches().length===1&&switches()[0]===item&&R.status(s).state===1&&history().acquired===1,
            'A mesma alavanca e o estado alternado devem persistir na revisita');
        return {mode:reward?'reward-local-spikes':'local',mapId:plan.local.mapId,number,
            spikeMapNumber:2,cell,rewardSource:plan.rewardSource??null,delivery,
             initialPits:certified.groups[0].cells.length,visibleAtEqualY:true,occupancyVeto:true,...(reward?{exteriorUnreachable:true}:{}),revisit:true};
    }finally{
        desenharAlavanca=draw;
    }
}

async function startWorkerGame(browser,origin,query){
    const {evaluate,send}=browser;
    browser.faults.length=0;
    await send('Page.navigate',{url:`${origin}/index.html?${query}&bmAdventureIntro=0`});
    await wait(()=>evaluate(`document.readyState==='complete'&&typeof BMGameOver!=='undefined'&&
        typeof assetsMng!=='undefined'&&assetsMng.progresso()===100&&BMGameOver.titleActive()`),'título natural');
    assert(await evaluate(`(${observe})(false)`));
    await wait(()=>evaluate(`(()=>{
        if(!BMAdventureMode.active(cena1)||BMGameOver.active())return false;
        const status=BMAdventurePlanningLifecycle.snapshot(cena1);
        if(status.state==='failed')throw Error(status.reason);
        return status.state==='ready'&&status.published;
    })()`),'Worker: publicação natural',90000);
}

async function exerciseNatural(browser,origin,spec){
    const {evaluate}=browser,query=functional.queryFor(spec,'worker');
    await startWorkerGame(browser,origin,query);
    const result=await evaluate(`(()=>{
        const t=rewardBrowserTest,P=BMAdventurePlanningProtocol;
        const sync=BMAdventurePhasePuzzles.planPhase(t.configuration,BMAdventurePuzzleNative.dependencies());
        const rows=bmAdventureRewards().opportunities;
        const proof=BMAdventureFunctionalDependencies.analyze(t.result);
        return {equivalent:P.encode(sync)===P.encode(t.result),publication:t.publications,
            planned:rows.filter(r=>r.family&&r.dependency).map(r=>r.source),
            bindings:proof.bindings,softlockStates:proof.safe.trappedStates};
    })()`);
    assert(result.equivalent);
    assert.deepEqual(result.bindings.map(b=>b.adapter).sort(),spec.kinds);
    assert.deepEqual(result.planned.sort(),result.bindings.map(b=>b.sourceId).sort());
    assert.equal(result.softlockStates,0);
    assert.equal(result.publication.length,1);
    assert.deepEqual(result.publication[0].before,{phase:'pending',rows:0,index:-1});
    assert(result.publication[0].after.rows>0);
    await evaluate(`(${enterMap})(cena1,0)`);
    assert(await evaluate(`cena1.spritesE.some(e=>BMAdventureMapContracts.hostile(e))&&!BMAdventurePhases.puzzlesAt(cena1).length`));
    const drain=spec.kinds.includes('lava-device')?await evaluate(`(${checkDrain})(${enterMap},${walkSpikes},${swordContact})`):null;
    const boots=spec.kinds.includes('boots')?await evaluate(`(${checkNaturalBoots})(${enterMap})`):null;
    const completion=spec.seed===113?await evaluate(`(${checkNaturalCompletion})(${enterMap},${swordContact})`):null;
    assert.deepEqual(browser.faults,[]);
    return {seed:spec.seed,query,...result,combatEntry:true,...(drain?{drain}:{}),...(boots?{boots}:{}),...(completion?{completion}:{})};
}

// Compute waypoints from the live floor; only the keyboard moves Lyra.
function walkingRoute(target,{optional=false}={}) {
    const s=cena1, size=s.map.SIZE, scale=p=>({x:Math.floor(p.x/size),y:Math.floor(p.y/size)});
    const start=scale(s.pc), end=scale(target), id=p=>`${p.x},${p.y}`;
    const otherPortals=new Set(BMAdventureMode.phaseStatus(s).portals.map(scale).map(id));
    otherPortals.delete(id(end));
    const queue=[start], parents=new Map([[id(start),null]]);
    for(const point of queue){
        if(id(point)===id(end))break;
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            const p={x:point.x+dx,y:point.y+dy}, key=id(p);
            if(parents.has(key)||otherPortals.has(key)||s.map.cells[p.x]?.[p.y]?.tipo!==0)continue;
            parents.set(key,point);queue.push(p);
        }
    }
    if(!parents.has(id(end))){
        if(optional)return null;
        throw Error('Sem percurso no piso vivo: '+JSON.stringify({start,end}));
    }
    const path=[];
    for(let p=end;p;p=parents.get(id(p)))path.unshift(p);
    const waypoints=path.filter((p,i)=>!i||i===path.length-1||path[i-1].x!==path[i+1].x&&path[i-1].y!==path[i+1].y)
        .map(p=>({x:(p.x+.5)*size,y:(p.y+.5)*size}));
    waypoints.push(target);
    return waypoints;
}

function watchSpikeSwitch() {
    const s=cena1, r=BMAdventureSpikeRuntime.record(s), C=CollisionSystem;
    const item=s.spritesO.find(o=>C.isLavaDevice(o)||o._bmAdventureLever);
    const test=rewardBrowserTest.switchTrace={frames:{},strikes:[],x:item.x,y:item.y,swordCount:0};
    const seen=new WeakSet();
    const add=s.adicionar;
    s.adicionar=function(sprite,...args){
        if(sprite.pc===s.pc&&sprite.props?.modelo==='espada'&&!seen.has(sprite)){
            seen.add(sprite);test.swordCount++;
        }
        return add.call(this,sprite,...args);
    };
    const draw=s.desenhar, trace=[];
    s.desenhar=function(...args){
        trace.length=0;
        const result=draw.apply(this,args);
        if(this.map===r.map){
            const state=r.spikes.some(o=>o.toggled)?'active':'inactive';
            const result={itemDraws:trace.filter(o=>o===item).length,firstItem:trace.indexOf(item),
                lastSpike:trace.findLastIndex(o=>o!==item),spikes:r.spikes.length};
            if(!test.frames[state]||result.itemDraws!==1||result.firstItem<=result.lastSpike)test.frames[state]=result;
        }
        return result;
    };
    for(const sprite of [...r.spikes,item]){
        const paint=sprite.desenhar;
        sprite.desenhar=function(...args){trace.push(this);return paint.apply(this,args);};
    }
    const contact=C.leverContact;
    C.leverContact=function(sword,obj){
        const hit=contact.call(this,sword,obj);
        if(obj===item&&sword.pc===s.pc&&test.strikes.length<400){
            test.strikes.push({x:s.pc.x,y:s.pc.y,direction:sword.direcao,hit,cooldown:item.swCD,
                pressed:!!input.comandos.espada.valor});
        }
        return hit;
    };
    const {witness,collectionPixel}=r.plan.certificate;
    const toReward=witness.slice(0,witness.findIndex(p=>p.collected)+1);
    return {rect:r.plan.rect,waiting:witness[0],gain:collectionPixel,
        witness:toReward.filter((p,i)=>!i||p.x!==toReward[i-1].x||p.y!==toReward[i-1].y)};
}

async function exerciseLiveSpikes(browser,origin,query,kind){
    const {evaluate,send}=browser;
    await startWorkerGame(browser,origin,query);
    const event=key=>({code:'Key'+key.toUpperCase(),key,windowsVirtualKeyCode:key.toUpperCase().charCodeAt(0)});
    const key=(type,value)=>send('Input.dispatchKeyEvent',{type,...event(value)});
    const frame=(condition,timeout=3800)=>evaluate(`new Promise((resolve,reject)=>{
        const end=performance.now()+${timeout};
        function tick(){
            if(${condition})resolve(true);
            else if(performance.now()>end)reject(Error('Movimento sem progresso: '+JSON.stringify({map:cena1._bmAdventure.mapIndex,x:cena1.pc.x,y:cena1.pc.y,hp:cena1.pc.vidas,paused:cena1.paused})));
            else requestAnimationFrame(tick);
        }
        tick();
    })`);
    async function walk(target,mapChange){
        for(const [axis,negative,positive] of [['x','a','d'],['y','w','s']]){
            const now=await evaluate(`cena1.pc.${axis}`);
            if(Math.abs(target[axis]-now)<=2)continue;
            const sign=Math.sign(target[axis]-now), control=sign>0?positive:negative;
            await key('keyDown',control);
            try{await frame(`(cena1.pc.${axis}-${target[axis]})*${sign}>=-1.25${mapChange===undefined?'':`||BMAdventureMode.transitionActive(cena1)||cena1._bmAdventure.mapIndex===${mapChange}`}`);}
            finally{await key('keyUp',control);}
            if(mapChange!==undefined&&await evaluate(`BMAdventureMode.transitionActive(cena1)||cena1._bmAdventure.mapIndex===${mapChange}`))return;
        }
    }
    async function go(portal){
        if(await evaluate(`Math.hypot(cena1.pc.x-${portal.x},cena1.pc.y-${portal.y})<=15`)){
            const clear=await evaluate(`(()=>{
                const s=cena1,z=s.map.SIZE;
                const x=Math.floor(${portal.x}/z),y=Math.floor(${portal.y}/z);
                const occupied=BMAdventureMode.phaseStatus(s).portals;
                for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
                    const p={x:(x+dx+.5)*z,y:(y+dy+.5)*z};
                    if(s.map.cells[x+dx]?.[y+dy]?.tipo===0&&occupied.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>15))return p;
                }
                throw Error('Sem piso para liberar a trava do portal');
            })()`);
            await walk(clear);
        }
        const path=await evaluate(`(${walkingRoute})(${JSON.stringify({x:portal.x,y:portal.y})})`);
        for(const point of path){
            await walk(point,portal.target);
            if(await evaluate('BMAdventureMode.transitionActive(cena1)'))break;
        }
        await frame(`cena1._bmAdventure.mapIndex===${portal.target}&&!BMAdventureMode.transitionActive(cena1)`,5000);
    }
    const portal=target=>evaluate(`BMAdventureMode.phaseStatus(cena1).portals.find(p=>p.target===${target})`);
    const target=await evaluate(`bmAdventureRewards({type:${JSON.stringify(kind)}}).opportunities[0].map`);
    const route=await evaluate(`(()=>{
        const graph=rewardBrowserTest.result.graph,queue=[[graph.entry]],seen=new Set([graph.entry]);
        for(const path of queue){
            const map=path.at(-1);if(map===${target})return path;
            for(const {a,b} of graph.edges){
                const next=a===map?b:b===map?a:null;if(next===null||seen.has(next))continue;
                seen.add(next);queue.push([...path,next]);
            }
        }
    })()`);
    for(const map of route){
        // Isolate the switch from encounters on the way. No player position,
        // trap timing, attack, switch, inventory or transition is stubbed.
        await evaluate(`cena1.spritesE.forEach(e=>{if(BMAdventureMapContracts.hostile(e))e.vidas=0;})`);
        await frame(`BMAdventureMode.phaseStatus(cena1).portals.some(p=>p.target===${map}&&p.open)`);
        await go(await portal(map));
    }
    await evaluate(`cena1.spritesE.forEach(e=>{if(BMAdventureMapContracts.hostile(e))e.vidas=0;})`);
    const plan=await evaluate(`(${watchSpikeSwitch})()`);
    const path=await evaluate(`(${walkingRoute})(${JSON.stringify({x:plan.waiting.x,y:plan.waiting.y})})`);
    for(const point of path)await walk(point);
    const row=()=>evaluate(`bmAdventureRewards({type:${JSON.stringify(kind)}}).opportunities[0]`);
    const snapshot=()=>evaluate(`({x:cena1.pc.x,y:cena1.pc.y,dir:cena1.pc.direcao,hp:cena1.pc.vidas})`);
    async function attack(){
        const count=await evaluate('rewardBrowserTest.switchTrace.swordCount');
        await key('keyDown','k');
        try{await frame(`rewardBrowserTest.switchTrace.swordCount>${count}`);}
        finally{await key('keyUp','k');}
        await frame(`!cena1.spritesT.some(t=>t.pc===cena1.pc&&t.props.modelo==='espada')`);
    }
    const exterior=await snapshot();
    const r=plan.rect;
    assert(exterior.x<r.x*32||exterior.x>=(r.x+r.w)*32||exterior.y<r.y*32||exterior.y>=(r.y+r.h)*32);
    await attack();
    assert.equal((await row()).acquired,0,'espada externa não aciona');
    const approach=plan.witness.at(-2);
    const towards=distance=>({x:plan.gain.x+distance*Math.sign(approach.x-plan.gain.x),
        y:plan.gain.y+distance*Math.sign(approach.y-plan.gain.y)});
    for(const point of plan.witness.slice(1,-1))await walk(point);
    // A lâmina alcança a alavanca a partir da célula vizinha; o contato
    // físico é a única restrição e deve acionar sem posição especial.
    await walk(towards(18));
    const adjacent=await snapshot();
    assert.equal((await row()).acquired,0,'caminhar até a alavanca não aciona sozinho');
    await attack();
    const acquired=(await row()).acquired;
    await frame(`Object.keys(rewardBrowserTest.switchTrace.frames).length===2`,6500);
    const trace=await evaluate('rewardBrowserTest.switchTrace');
    const strike=trace.strikes.findLast(entry=>entry.hit);
    assert(strike,'a lâmina real deve tocar a alavanca na célula vizinha');
    if(kind==='lava-drain'){
        assert(Math.floor(strike.x/32)!==Math.floor(plan.gain.x/32)||Math.floor(strike.y/32)!==Math.floor(plan.gain.y/32),
            'o acionamento deve ocorrer fora da antiga célula central');
    }
    assert.equal(acquired,1,JSON.stringify({seed:new URLSearchParams(query).get('seed'),exterior,adjacent,gain:plan.gain,
        swordCount:trace.swordCount,frames:trace.frames,contact:strike,last:trace.strikes.at(-1)}));
    assert.equal(trace.x,plan.gain.x);
    assert.equal(trace.y,plan.gain.y);
    for(const visual of Object.values(trace.frames)){
        assert.equal(visual.itemDraws,1);
        assert(visual.firstItem>visual.lastSpike,JSON.stringify(visual));
    }
    const terrain=()=>evaluate(kind==='lava-drain'?
        `({drained:BMAdventureLavaRuntime.mechanismStatus(cena1).drained,wet:cena1.map.cells.flat().filter(t=>t.tipo===5).length})`:
        `({state:BMAdventureLeverRuntime.status(cena1).state})`);
    const changed=await terrain();
    if(kind==='lava-drain')assert.deepEqual(changed,{drained:true,wet:0});
    else assert.deepEqual(changed,{state:1});
    const back=await evaluate(`BMAdventureMode.phaseStatus(cena1).portals
        .filter(p=>p.open&&p.kind!=='phase').sort((a,b)=>Number(b.target===${route.at(-2)})-Number(a.target===${route.at(-2)}))
        .find(p=>(${walkingRoute})(p,{optional:true}))`);
    assert(back,'nenhum portal de retorno alcançável no piso vivo');
    await go(back);
    await evaluate(`cena1.spritesE.forEach(e=>{if(BMAdventureMapContracts.hostile(e))e.vidas=0;})`);
    await go(await portal(target));
    assert.deepEqual(await terrain(),changed);
    assert.equal((await row()).acquired,1);
    assert.deepEqual(browser.faults,[]);
    return {query,kind,exterior,adjacent,strike,terrain:changed,
        trace:{...trace,strikes:trace.strikes.filter((strike,i,all)=>!i||strike.hit!==all[i-1].hit)},
        revisited:true};
}

async function exerciseMaterialPlanning(browser,origin,query,level,expected) {
    const {send,evaluate}=browser;
    browser.faults.length=0;
    await send('Page.navigate',{url:`${origin}/index.html?${query}&bmAdventurePlanning=worker&bmAdventureIntro=0`});
    await wait(()=>evaluate(`document.readyState==='complete' && typeof BMGameOver!=='undefined' &&
        typeof assetsMng!=='undefined' && assetsMng.progresso()===100 && BMGameOver.titleActive()`),'título');
    assert(await evaluate(`(${observe})(false)`));
    await wait(()=>evaluate(`(()=>{
        const state=BMAdventurePlanningLifecycle.snapshot(cena1);
        if(state.state==='failed')throw Error(state.reason);
        return state.published;
    })()`),'recompensas publicadas pelo Worker',90000);
    const readRows=`bmAdventureRewards().opportunities.filter(row=>row.planned && row.family)`;
    const workerRows=await evaluate(readRows);
    assert.deepEqual(workerRows.map(({family,type,quantity,level})=>[family,type,quantity,level]).sort(),
        expected.map(([family,type])=>[family,type,['heart','skill-choice'].includes(type)?1:level,level]).sort());
    await evaluate(`(()=>{
        const url=new URL(location.href);
        url.searchParams.set('bmAdventurePlanning','sync');
        history.replaceState(null,'',url);
        BMAdventureMode.restart(cena1);
    })()`);
    await wait(()=>evaluate(`BMAdventureMode.phaseStatus(cena1).portals[0]?.open`),'portal síncrono');
    await evaluate(`(()=>{
        const s=cena1,p=BMAdventureMode.phaseStatus(s).portals[0];
        Object.assign(s.pc,{x:p.x,y:p.y});CollisionSystem.sync(s.pc,s.map);
    })()`);
    await wait(()=>evaluate(`cena1._bmAdventure.mapIndex===0&&!BMAdventureMode.transitionActive(cena1)`),'entrada síncrona');
    assert.deepEqual(await evaluate(readRows),workerRows);
    assert(await evaluate(`BMAdventurePlanningProtocol.encode(rewardBrowserTest.localPackage)===
        BMAdventurePlanningProtocol.encode(rewardBrowserTest.result)`));
    assert.deepEqual(browser.faults,[]);
    return {query,rewards:workerRows.length,equivalent:true};
}

async function test(root = path.resolve(__dirname,'../..'), {leverOnly=false,naturalOnly=false,liveSpikes=false,material=false,origin} = {}) {
    const edge = process.env.BM_CHROMIUM || (process.platform==='win32'
        ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' : 'chromium');
    const profile = fs.mkdtempSync(path.join(os.tmpdir(),'bm-reward-browser-'));
    const server = origin?null:await serve(fs.realpathSync(root));
    origin??=`http://127.0.0.1:${server.address().port}`;
    const proc = spawn(edge,['--headless=new','--no-first-run','--autoplay-policy=no-user-gesture-required',
        '--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore'});
    let launchError, browser;
    proc.on('error',err=>{launchError=err;});
    try {
        const port = await wait(() => {
            if (launchError) throw launchError;
            const file=path.join(profile,'DevToolsActivePort');
            return fs.existsSync(file)&&Number(fs.readFileSync(file,'utf8').split(/\r?\n/)[0]);
        },'inicialização do Chromium');
        const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(r=>r.json());
        browser = await connect(tabs.find(tab=>tab.type==='page').webSocketDebuggerUrl);
        const cases = [];
        if(material){
            cases.push(await exerciseMaterialPlanning(browser,origin,
                `seed=2019&bmAdventureTheme=santuario&bmAdventureDifficulty=3&${distributed}&bmAdventurePuzzleLevel=2`,
                2,[['mirrors','skill-choice'],['sokoban','skill-choice'],['spikes','heart']]));
            cases.push(await exerciseMaterialPlanning(browser,origin,
                `seed=2002&bmAdventureTheme=cavernas&bmAdventureDifficulty=3&${distributed}&bmAdventurePuzzleLevel=3`,
                3,[['mimic','skill-choice'],['spikes','hp-potion']]));
        }else if(liveSpikes){
            const spec=functional.cases.find(row=>row.seed===55);
            cases.push(await exerciseLiveSpikes(browser,origin,functional.queryFor(spec,'worker'),'lava-drain'));
            cases.push(await exerciseLiveSpikes(browser,origin,scenarios[2][0]+'&bmAdventurePlanning=worker','obstacle-toggle'));
        }else if(naturalOnly){
            for(const spec of functional.cases.filter(row=>!row.fallback))
                cases.push(await exerciseNatural(browser,origin,spec));
        }else{
            for (const [index,[query,kinds]] of scenarios.entries()){
                if (!leverOnly||query.includes('bmAdventureLever=')||query.includes('bmAdventureLava=reward-lever'))
                    cases.push(await exercise(browser,origin,query,kinds,index));
            }
        }
        return {browser:(await browser.send('Browser.getVersion')).product,cases};
    } finally {
        browser?.close();
        if (proc.pid&&proc.exitCode===null) {
            const exited = new Promise(resolve=>proc.once('exit',resolve));
            proc.kill();
            await exited;
        }
        server?.closeAllConnections();
        server?.close();
        fs.rmSync(profile,{recursive:true,force:true,maxRetries:6});
    }
}

if (require.main===module) test(undefined,{
    leverOnly:process.argv.includes('--lever-runtime'),
    naturalOnly:process.argv.includes('--natural-functional'),
    liveSpikes:process.argv.includes('--live-spike-switches'),
    material:process.argv.includes('--material'),
    origin:process.env.BM_TEST_ORIGIN
}).then(result=>console.log(JSON.stringify(result,null,2))).catch(error=>{
    console.error(error);
    process.exitCode=1;
});
module.exports={test};
