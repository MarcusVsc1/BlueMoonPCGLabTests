'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const os = require('node:os');
const {spawn} = require('node:child_process');
const {setTimeout: delay} = require('node:timers/promises');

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
    const url = `${origin}/index.html?${parameters}`;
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
    const lever=query.includes('bmAdventureLever=')?await evaluate(`(${checkLever})(${enterMap})`):null;
    const drain=query.includes('bmAdventureLava=reward-lever')?await evaluate(`(${checkDrain})(${enterMap})`):null;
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

function checkDrain(go) {
    const s=cena1, L=BMAdventureLavaRuntime, C=CollisionSystem;
    const row=()=>bmAdventureRewards({type:'lava-drain'}).opportunities[0];
    const devices=()=>s.spritesO.filter(item=>C.isLavaDevice(item));
    go(s,4);
    go(s,5,()=>{
        const spike=BMAdventureSpikeRuntime.record(s);
        if(!spike||spike.item||spike.completed||devices().length!==1||row().state!=='available'||
            !L.mechanismStatus(s).unlocked||L.mechanismStatus(s).drained)
            throw Error('Drenagem deve montar a alavanca antes da travessia, sem drenar');
    });
    const device=devices()[0], cell=L.mechanismStatus(s).cell;
    Object.assign(s.pc,{x:device.x,y:device.y,onTP:false});
    C.sync(s.pc,s.map);
    const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},_swordBlade:C.leverRects(device)});
    device.swCD=-1;
    s.spritesT.push(sword);
    s.checaColisao(1/60);
    s.spritesT.splice(s.spritesT.indexOf(sword),1);
    if(!L.mechanismStatus(s).drained||!device.toggled||row().acquired!==1||row().sourceCompleted)
        throw Error('A espada deve drenar sem concluir os espinhos');
    go(s,4);go(s,5);
    if(!L.mechanismStatus(s).drained||devices().length!==1||devices()[0]!==device||row().acquired!==1)
        throw Error('Drenagem ou histórico divergente na revisita');
    return {mapId:5,cell,availableOnMount:true,drainedBySword:true,revisit:true};
}

function checkLever(enterMap) {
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
        const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},_swordBlade:C.leverRects(item)});
        item.swCD=-1;
        s.spritesT.push(sword);
        collide();
        s.spritesT.splice(s.spritesT.indexOf(sword),1);
        check(R.status(s).state===1&&item.toggled&&holes()===certified.groups[1].cells.length,'Golpe não alternou a barreira');
        if(reward)check(history().acquired===1&&!history().sourceCompleted,'Uso registra aquisição sem conclusão de puzzle');
        const occupied=certified.groups[0].cells.find(tile=>{
            at(pixel(tile));
            return R.reachable(map,s.pc,cell);
        });
        check(occupied&&!R.tryToggle(s,item,{props:{modelo:'espada'}})&&R.status(s).state===1,
            'Ocupação deve vetar o fechamento da barreira');
        go(R.status(s).openTarget);go(plan.local.mapId);
        check(s.map===map&&switches().length===1&&switches()[0]===item&&R.status(s).state===1&&history().acquired===1,
            'A mesma alavanca e o estado alternado devem persistir na revisita');
        return {mode:reward?'reward-local-spikes':'local',mapId:plan.local.mapId,number,
            spikeMapNumber:2,cell,rewardSource:plan.rewardSource??null,delivery,
            initialPits:certified.groups[0].cells.length,visibleAtEqualY:true,occupancyVeto:true,revisit:true};
    }finally{
        desenharAlavanca=draw;
    }
}

async function test(root = path.resolve(__dirname,'../..'), {leverOnly=false, origin} = {}) {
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
        for (const [index,[query,kinds]] of scenarios.entries()){
            if (!leverOnly||query.includes('bmAdventureLever=')||query.includes('bmAdventureLava=reward-lever'))
                cases.push(await exercise(browser,origin,query,kinds,index));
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
    origin:process.env.BM_TEST_ORIGIN
}).then(result=>console.log(JSON.stringify(result,null,2))).catch(error=>{
    console.error(error);
    process.exitCode=1;
});
module.exports={test};
