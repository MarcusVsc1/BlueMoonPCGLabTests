'use strict';
const assert = require('node:assert/strict');
const {pinPreBarrierFamilies}=require('../core/adventure-flow');
// These seeds exercise potion/heart delivery: 15E.2C money is switched off in this fixture only.
const pinned=context=>{vm.runInContext('globalThis.BMAdventureMoney={...BMAdventureMoney,economy:{...BMAdventureMoney.economy,materialMoneyChance:0}}',context);return pinPreBarrierFamilies(context);};
const path = require('node:path');
const vm = require('node:vm');
const History = require('../../model/AdventureRewardHistory');
const {createLoader} = require('../core/game-loader');

function contracts() {
    const ledger = History.create();
    const source = {phase:0,map:4,source:'phase:0:map:4:sokoban',category:'key',type:'key',
        family:'sokoban',level:2,required:true,dependency:{kind:'key',targetId:'door_1',targetMap:3}};
    const id = History.id(source);
    const snapshot = () => ledger.snapshot();
    const finish = ledger.prepare([source],true);
    assert.equal(snapshot().opportunities.length,0);
    assert.throws(() => ledger.prepare([source,{...source,quantity:-1}],true),TypeError);
    assert.throws(() => ledger.prepare([{...source,family:'maze-passage'}],true),TypeError);
    assert.throws(() => ledger.prepare([{...source,dependency:{kind:'lever',targetId:'other',targetMap:5}}],true),TypeError);
    assert.equal(snapshot().opportunities.length,0);
    assert(finish());
    assert(finish());
    assert(ledger.prepare([structuredClone(source)],true)());
    assert.throws(() => ledger.prepare([{...source,required:false}],true),/divergente/);
    assert(!ledger.set(id,'acquired',1));
    assert(!ledger.set(id,'available',2));
    assert(ledger.set(id,'complete'));
    assert(!ledger.set(id,'complete'));
    assert.equal(snapshot().opportunities[0].state,'planned');
    assert(ledger.set(id,'available',1));
    assert(!ledger.set(id,'available',1));
    assert(ledger.set(id,'acquired',1));
    assert(!ledger.set(id,'acquired',1));
    const never = {...source,map:6,source:'unvisited'};
    ledger.prepare([never],true)();
    const runtime = ledger.record({phase:0,map:-1,source:'directed',category:'consumable',type:'hp-potion',quantity:2});
    assert(ledger.set(runtime,'available',2));
    assert(ledger.set(runtime,'acquired',1));
    assert(ledger.closePhase(0));
    assert(!ledger.closePhase(0));
    assert(!ledger.set(runtime,'acquired',2));
    assert.throws(() => ledger.prepare([source],true)(),/encerrada/);
    const missed = ledger.snapshot({phase:0,state:'missed'});
    assert.equal(missed.opportunities.length,2);
    assert.deepEqual(missed.totals,{planned:1,available:2,acquired:1,missed:2,offered:1});
    const functional = ledger.snapshot({category:'key',type:'key',functional:true});
    assert.equal(functional.opportunities[0].id,id);
    assert.throws(()=> functional.opportunities[0].dependency.targetId='changed',TypeError);
    assert.throws(()=> functional.opportunities.pop(),TypeError);
    assert.equal(snapshot().opportunities.length,3);
    assert.deepEqual(JSON.parse(JSON.stringify(functional)),structuredClone(functional));
    assert(ledger.finish(1,'defeat'));
    assert(!ledger.finish(1,'restart'));
    assert.equal(snapshot().outcome,'defeat');
    assert.equal(History.create().snapshot().opportunities.length,0);
    return {batch:true,replay:true,invalidTransitions:true,immutable:true,serialization:true,filters:true,phaseAndRun:true};
}

function runtime(kind, families) {
    const s = cena1, M = BMAdventureMode, P = BMAdventurePhases, C = CollisionSystem;
    const checks = [], examples = {};
    function check(value,label){assert.ok(value,label);checks.push(label);}
    const snapshot = filter => bmAdventureRewards(filter);
    const keyEntry = () => snapshot({category:'key'}).opportunities[0];
    const bootsEntry = () => snapshot({type:'anti-lava-boots'}).opportunities[0];
    const potion = kind==='mana-potion' ? kind : null;
    function drawnAboveSpikes(spike,drawReward){
        const order=[], paint=spike.desenhar;
        spike.desenhar=function(...args){order.push('spike');return paint.apply(this,args);};
        try{drawReward(order);}finally{spike.desenhar=paint;}
        assert.deepEqual(order,['spike','reward']);
    }
    function at(x,y){Object.assign(s.pc,{x,y});C.sync(s.pc,s.map);}
    function collide(sprite){at(sprite.x,sprite.y);s.checaColisao(1/60);s.removeSprites();}
    M.start(s);
    if(kind==='limit') {
        const hp = () => snapshot({category:'consumable',type:'hp-potion'});
        const picks = () => s.spritesPoder.filter(p=>p.props.consumableId==='hp-potion');
        check(hp().totals.available===3&&hp().totals.planned===0,'coletáveis dirigidos registram disponibilidade; estoque inicial não é recompensa');
        collide(picks()[0]);
        const blocked=picks()[0], before=JSON.stringify(hp());
        collide(blocked);
        check(JSON.stringify(hp())===before&&s.spritesPoder.includes(blocked),'F: recusa a 99 não registra aquisição');
        check(BMAdventureConsumables.useSelected(s)&&JSON.stringify(hp())===before,'G: uso não apaga nem registra nova aquisição');
        collide(blocked);
        check(hp().totals.acquired===2,'excedente aceito depois de liberar espaço');
        return {checks,examples:{consumables:hp().opportunities}};
    }

    check(snapshot().opportunities.length===0,'nenhuma tentativa intermediária registrada');
    assert.throws(()=>BMAdventureRewardRuntime.prepare(s,{phaseId:0,seed:s._bmAdventure.seed},false),/Plano de recompensas/);
    BMTestEnterDungeon(s);
    const initial=snapshot(), g=M.phaseStatus(s).graph;
    function go(id) {
        for(const e of [...s.spritesE,...s.estagio.sprites])if(BMAdventureMapContracts.hostile(e))e.vidas=0;
        const ports=M.phaseStatus(s).portals, rows=P.matrix(P.current(s));
        const clear=(x,y)=>rows[y][x]===0&&ports.every(p=>Math.hypot(p.x-(x+.5)*32,p.y-(y+.5)*32)>32);
        const y=rows.findIndex((row,y)=>row.some((_,x)=>clear(x,y)));
        const x=rows[y].findIndex((_,x)=>clear(x,y));
        at((x+.5)*32,(y+.5)*32);M.stepPhase(s);
        const p=M.phaseStatus(s).portals.find(port=>port.target===id);
        assert.ok(p?.open,`portal ${id}: ${JSON.stringify(p)}`);
        at(p.x,p.y);
        assert(M.stepPhase(s));
        for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        assert(!M.transitionActive(s));
    }
    function routeTo(target) {
        const start=s._bmAdventure.mapIndex, paths=[[start]], seen=new Set([start]);
        for(const route of paths) {
            const map=route.at(-1);
            if(map===target)return route;
            for(const {a,b} of g.edges) {
                const next=a===map?b:b===map?a:null;
                if(next!==null&&!seen.has(next)){seen.add(next);paths.push([...route,next]);}
            }
        }
        throw Error(`Mapa sem rota: ${target}`);
    }
    if(kind==='puzzle-skills'){
        const R=BMAdventureSkillRewards, menu=BMAdventureSkillChoiceMenu;
        const plan=BMAdventureRewardRuntime, entries=P.puzzleRegistry(s).entries;
        const rewards=()=>snapshot({phase:0,category:'skill'});
        const planned=rewards().opportunities;
        assert.equal(planned.length,families.length);
        assert.deepEqual(planned.map(row=>row.family).sort(),[...families].sort());
        assert(planned.every(row=>row.quantity===1&&!row.available&&!row.acquired&&!row.dependency));
        assert.equal(initial.opportunities.filter(row=>row.family).length,
            entries.filter(entry=>entry.family!=='maze-passage').length);
        if(s._bmAdventure.seed==='2002'){
            assert.equal(entries.filter(e=>plan.selectPuzzleSkills(s._bmAdventure.seed,0,[e]).size).length,3);
            assert.equal(initial.opportunities.find(row=>row.family==='sokoban').type,'hp-potion');
        }
        const claimed=[];
        for(const family of families){
            const row=()=>rewards().opportunities.find(o=>o.family===family);
            const entry=entries.find(e=>e.id===row().source);
            const route=routeTo(entry.mapId);
            for(const map of route.slice(1))go(map);
            let item;
            if(family==='mirrors'){
                const mirrors=MirrorPuzzleRuntime, record=BMAdventureMirrorRuntime.mount(s,entry.plan,C,Sprite,Scene);
                item=record.reward.sprite;
                assert(!s.spritesPoder.includes(item));
                record.receivers.forEach(receiver=>{receiver.active=true;});
                assert(mirrors.completeIfReady(s,record,C));
                assert(!mirrors.updateReward(s,record,C));
                record.time=record.completedAt+mirrors.COMPLETION.seconds;
                assert(mirrors.updateReward(s,record,C));
                s.incluirInimigos();
            }else if(family==='mimic'){
                const record=BMAdventureMimicRuntime.record(s);
                item=record.item;
                assert(!s.spritesPoder.includes(item));
                record.completed=true;
                record.options.onComplete(record);
            }else if(family==='sokoban'){
                const puzzle=s.sokobans.find(p=>p._bmAdventureSokoban);
                item=puzzle.collectible;
                assert(!s.spritesPoder.includes(item));
                BMAdventureSokoban.completed(s,puzzle);
            }else item=BMAdventureSpikeRuntime.record(s).item;
            assert(item.props.skillRewardId);
            assert.equal(row().available,1);
            if(item._bmChestLocked){ // open its chest (15C) before collecting
                at(item.x,item.y);s.spritesT.push({props:{modelo:'espada'},colidiuCom:()=>true,mover(){}});
                BMAdventureChest.update(s,0);s.spritesT.pop();for(let i=0;i<40;i++)BMAdventureChest.update(s,1/60);
            }
            if(family==='spikes')assert.equal(row().sourceCompleted,false);
            assert.equal(R.request(s,item.props.skillRewardId),null);
            s.pc.imune=99;
            collide(item);
            assert(!s.toRemove.includes(item)&&s.spritesPoder.includes(item));
            assert.equal(rewards().totals.acquired,claimed.length);
            assert.equal(R.nearby(s),item);
            const offer=R.begin(s,item);
            let choice=menu.open(s,offer);
            assert.equal(offer.ids.length,3);
            assert.equal(menu.action(s,choice,'confirm'),'decision');
            assert.equal(menu.action(s,choice,'back'),'cursor');
            assert.equal(menu.action(s,choice,'back'),'close');
            assert.equal(R.nearby(s),null);
            assert.equal(rewards().totals.acquired,claimed.length);
            if(family==='mirrors'){
                go(route.at(-2));
                assert.equal(R.options(s,offer).length,0);
                assert(!R.claim(s,offer,offer.ids[0]));
                go(entry.mapId);
                R.nearby(s);
            }else{
                at(item.x+64,item.y);
                R.nearby(s);
            }
            at(item.x,item.y);
            assert.equal(R.nearby(s),item);
            assert.equal(R.begin(s,item),offer);
            choice=menu.open(s,offer);
            const options=R.options(s,offer);
            const upgrade=options.findIndex(option=>option.level>0);
            choice.index=upgrade===-1?0:upgrade;
            const selected=options[choice.index];
            const progress=()=>JSON.stringify([BMAdventureProgression.snapshot(s),BMAdventureUltimate.snapshot(s)]);
            const before=progress();
            assert.equal(menu.action(s,choice,'confirm'),'decision');
            assert.equal(menu.action(s,choice,'confirm'),'claimed');
            assert.equal(progress(),before);
            assert(!R.claim(s,offer,selected.id));
            s.removeSprites();
            assert(!s.spritesPoder.includes(item)&&!s.estagio.sprites.includes(item));
            assert.equal(row().state,'acquired');
            assert(row().sourceCompleted);
            assert.equal(BMAdventureSkills.snapshot(s).find(d=>d.id===selected.id).level,selected.nextLevel);
            claimed.push({family,map:entry.mapId,id:selected.id,level:selected.nextLevel});
        }
        assert.equal(rewards().totals.acquired,families.length);
        assert.equal(BMAdventureSkills.snapshot(s).reduce((count,d)=>count+d.level,0),families.length);
        return claimed;
    }
    if (kind === 'material') {
        const entries = P.puzzleRegistry(s).entries;
        const results = [];
        for (const family of families) {
            const entry = entries.find(e=>e.family===family);
            assert(entry, family);
            const row = () => snapshot().opportunities.find(o=>o.source===entry.id);
            // A garantia de F1 pode converter um dos puzzles em oferta de habilidade.
            if (row()?.type === 'skill-choice') {
                results.push({family,map:entry.mapId,type:'skill-choice',quantity:row().quantity});
                continue;
            }
            const route = routeTo(entry.mapId);
            for (const map of route.slice(1)) go(map);
            const maze = BMAdventureMazeRuntime.record(s);
            if (family === 'maze-passage') {
                assert.equal(row(),undefined);
                assert.equal(maze.plan.kind,'maze-passage');
                assert.deepEqual([...maze.items],[]);
                results.push({family,map:entry.mapId});
                continue;
            }
            const spike = BMAdventureSpikeRuntime.record(s);
            const mounted = maze ?? spike;
            const {type,quantity} = row();
            const stage = s.estagio;
            let items = mounted?.items;
            if (family === 'mirrors') {
                const R = MirrorPuzzleRuntime;
                const st = BMAdventureMirrorRuntime.mount(s,entry.plan,C,Sprite,Scene);
                items = st.reward.items;
                assert(items.every(item=>!stage.sprites.includes(item)));
                st.receivers.forEach(receiver=>{receiver.active=true;});
                assert(R.completeIfReady(s,st,C));
                assert(!R.updateReward(s,st,C));
                st.time = st.completedAt+R.COMPLETION.seconds;
                assert(R.updateReward(s,st,C));
                assert(!R.updateReward(s,st,C));
                s.incluirInimigos();
            } else if (family === 'mimic') {
                const rec = BMAdventureMimicRuntime.record(s);
                items = rec.options.rewardItems;
                assert(items.every(item=>!stage.sprites.includes(item)&&!s.inventory.collect(s,item)));
                rec.completed = true; // Estado com que o mímico chama o callback nativo.
                rec.options.onComplete(rec);
                rec.options.onComplete(rec);
            } else if (family === 'sokoban') {
                const puzzle = s.sokobans.find(p=>p._bmAdventureSokoban);
                items = puzzle.rewardItems;
                assert(items.every(item=>!stage.sprites.includes(item)));
                BMAdventureSokoban.completed(s,puzzle);
            }
            assert.equal(items.length,quantity);
            assert.equal(new Set(items).size,quantity);
            assert.equal(row().available,quantity);
            assert.equal(row().sourceCompleted,!mounted);
            assert(items.every(item=>s.spritesPoder.filter(p=>p===item).length===1 &&
                item.x===items[0].x && item.y===items[0].y &&
                (item.props.consumableId??item.props.modelo)===type));
            if (type === 'heart') {
                assert.equal(quantity,1);
                collide(items[0]);
            } else {
                assert.equal(quantity,entry.level);
                const bag = s.inventory.consumables, limit = BMAdventureConsumables.stackLimit;
                let stack = [...bag.nodes()].find(n=>n.item.props.consumableId===type);
                if (stack?.quantity===limit) bag.consume(stack);
                while ((stack?.quantity??0) < limit-1) stack = bag.add(items[0]);
                s.pc.imune = 99;
                collide(items[0]);
                assert.equal(stack.quantity,limit);
                assert.equal(row().acquired,1,family);
                assert.equal(row().sourceCompleted,true);
                assert.equal(items.filter(item=>s.spritesPoder.includes(item)).length,quantity-1);
                if (family === 'maze') {
                    go(route.at(-2));
                    go(entry.mapId);
                    assert.equal(row().available,quantity);
                    assert.equal(items.filter(item=>s.spritesPoder.includes(item)).length,quantity-1);
                }
                for (let unit=1; unit<quantity; unit++) bag.consume(stack);
                collide(items[0]);
                assert.equal(stack.quantity,limit);
            }
            assert.equal(row().state,'acquired');
            assert.equal(row().acquired,quantity);
            assert(items.every(item=>!s.spritesPoder.includes(item)));
            results.push({family,map:entry.mapId,type,quantity});
        }
        return results;
    }
    if(kind==='local-lever') {
        const R=BMAdventureLeverRuntime;
        const entry=snapshot({type:'obstacle-toggle'}).opportunities[0];
        assert.equal(entry.map,2);
        assert.equal(entry.family,null);
        go(1);
        const spikes=BMAdventureSpikeRuntime.record(s);
        const heart=spikes.item, paintHeart=heart.desenhar;
        drawnAboveSpikes(spikes.spikes.at(-1),order=>{
            heart.desenhar=function(...args){order.push('reward');return paintHeart.apply(this,args);};
            try{s.desenhar();}finally{heart.desenhar=paintHeart;}
        });
        const drawn=[];
        const drawLever=desenharAlavanca;
        desenharAlavanca=function(...args){if(this._bmAdventureLever)drawn.push(this);return drawLever.apply(this,args);};
        go(entry.map);
        const map=s.map, sprite=s.spritesO.find(o=>o._bmAdventureLever);
        assert(sprite&&s.estagio.sprites.includes(sprite));
        check(drawn.includes(sprite),'alavanca convencional é desenhada durante a entrada no mapa');
        for(const dy of [0,-1,1]){
            at(sprite.x,sprite.y+dy);
            drawn.length=0;
            s.desenhar();
            check(drawn.length===1&&drawn[0]===sprite,`alavanca desenhada uma vez com Lyra em y + ${dy}`);
        }

        const initial=R.status(s);
        const pits=()=>map.cells.flat().filter(cell=>cell.fallPit);
        const closed=pits();
        at(sprite.x,sprite.y);
        // Passa pelo despacho de colisão da cena, com contato da lâmina no sprite.
        const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},_swordBlade:C.leverRects(sprite)});
        sprite.swCD=-1;
        s.spritesT.push(sword);
        s.checaColisao(1/60);
        s.spritesT.splice(s.spritesT.indexOf(sword),1);
        const toggled=R.status(s);
        check(sprite.toggled&&toggled.closedTarget===initial.openTarget&&toggled.openTarget===initial.closedTarget&&
            closed.every(cell=>cell.tipo===0&&!cell.fallPit)&&pits().length>0,'espada alterna os dois grupos de barreiras');
        const occupied=map.cells.flatMap((column,x)=>column.flatMap((cell,y)=>
            closed.includes(cell)?[{x,y}]:[]));
        const cell=occupied.find(({x,y})=>{
            at((x+.5)*map.SIZE,(y+.5)*map.SIZE);
            return R.reachable(map,s.pc,toggled.lever);
        });
        assert(cell,'Lyra alcança pelo menos uma célula da barreira aberta');
        assert(!R.tryToggle(s,sprite,{props:{modelo:'espada'}}));
        check(R.status(s).state===toggled.state&&closed.every(tile=>tile.tipo===0),
            'acionamento não fecha a barreira sobre Lyra');

        for(const e of s.spritesE)if(BMAdventureMapContracts.hostile(e))e.vidas=0;
        const exit=M.phaseStatus(s).portals.find(p=>p.open&&p.target!==g.count);
        assert(exit,'rota de saída para testar a revisita');
        go(exit.target);
        go(entry.map);
        at(sprite.x,sprite.y);
        drawn.length=0;
        s.desenhar();
        check(s.map===map&&s.spritesO.filter(o=>o._bmAdventureLever).length===1&&drawn[0]===sprite&&
            drawn.length===1&&sprite.toggled&&R.status(s).state===toggled.state,
            'revisita preserva a alavanca visível, sem duplicar nem reiniciar as barreiras');
        return {checks};
    }
    if(kind==='lever') {
        const lever=()=>snapshot({category:'mechanism',type:'obstacle-toggle'}).opportunities[0];
        assert.equal(lever().state,'planned');
        go(lever().map);
        const local=BMAdventureLeverRuntime.status(s);
        const sprite=s.spritesO.find(o=>o._bmAdventureLever);
        check(local&&sprite&&lever().state==='available','alavanca disponível desde a montagem dos espinhos');
        const spikes=BMAdventureSpikeRuntime.record(s);
        assert.equal(spikes.item,null);
        const goal=spikes.plan.layout.rewardPixel;
        assert.equal(sprite.x,goal.x);
        assert.equal(sprite.y,goal.y);
        collide(spikes.plan.certificate.collectionPixel);
        check(!spikes.completed&&!lever().sourceCompleted&&lever().state==='available'&&
            BMAdventureLeverRuntime.status(s).state===local.state,'chegar ao centro não conclui puzzle nem alterna a barreira');
        assert(BMAdventureLeverRuntime.tryToggle(s,sprite,{props:{modelo:'espada'}}));
        const granted=lever();
        check(granted.acquired===1&&!granted.sourceCompleted&&BMAdventureLeverRuntime.status(s).state!==local.state,
            'primeiro acionamento registra aquisição');
        assert(BMAdventureLeverRuntime.tryToggle(s,sprite,{props:{modelo:'espada'}}));
        check(BMAdventureLeverRuntime.status(s).state===local.state&&JSON.stringify(lever())===JSON.stringify(granted),
             'acionamentos seguintes não duplicam a aquisição no histórico');
        return {checks,examples:{granted}};
    }
    if(kind==='maze-key'||kind==='spikes-key'||kind==='spikes-boots'){
        const isKey=kind!=='spikes-boots', reward=isKey?keyEntry:bootsEntry, first=reward();
        const family=kind==='maze-key'?'maze':'spikes', route=routeTo(first.map);
        assert.equal(first.family,family);
        assert.equal(first.state,'planned');
        for(const map of route.slice(1))go(map);
        const rec=(family==='maze'?BMAdventureMazeRuntime:BMAdventureSpikeRuntime).record(s);
        const locate=()=>isKey?s.spritesO.find(o=>o._bmAdventureKeyDoorKey===first.dependency.targetId):
            BMAdventureLavaRuntime.offers(s).find(o=>o.item.id===first.dependency.targetId);
        const item=locate(), site=BMAdventurePuzzleRewardSpatial.resolve(s,family,rec.plan);
        check(item&&reward().state==='available'&&!reward().sourceCompleted&&!rec.item&&
            item.x===site.x&&item.y===site.y,`${first.type} de ${family} disponível na montagem na âncora do puzzle`);
        // Open its chest (15C) standing on it, so nothing slides before the draw checks.
        at(item.x,item.y);BMAdventureChest.sync(s);s.spritesT.push({props:{modelo:'espada'},colidiuCom:()=>true,mover(){}});
        BMAdventureChest.update(s,0);s.spritesT.pop();for(let i=0;i<40;i++)BMAdventureChest.update(s,1/60);
        if(kind==='spikes-key'){
            at(item.x,item.y);
            const paint=item.desenhar;
            drawnAboveSpikes(rec.spikes.at(-1),order=>{
                item.desenhar=function(...args){order.push('reward');return paint.apply(this,args);};
                try{s.desenhar();}finally{item.desenhar=paint;}
            });
        }else if(!isKey){
            const paintOffer=bmDesenharTesouro;
            drawnAboveSpikes(rec.spikes.at(-1),order=>{
                bmDesenharTesouro=(...args)=>{order.push('reward');return paintOffer(...args);};
                try{s.desenhar();BMAdventureEquipmentMenu.drawOffers(s);}finally{bmDesenharTesouro=paintOffer;}
            });
        }
        go(route.at(-2));go(first.map);
        assert.equal(locate(),item);
        at(item.x,item.y);
        assert(isKey?s.inventory.collect(s,item):BMAdventureEquipment.replace(s,item));
        s.removeSprites();
        go(route.at(-2));go(first.map);
        check(reward().acquired===1&&!reward().sourceCompleted&&(!isKey||!locate()),
            'aquisição nativa e revisitas sem conclusão ou duplicação');
        return {checks};
    }
    if(kind==='boots') {
        const loot=bootsEntry();
        const route=routeTo(loot.map);
        for(const map of route.slice(1))go(map);
        const rec=BMAdventureMimicRuntime.record(s), plan=P.activeMimicPlan(s);
        const offers=()=>BMAdventureLavaRuntime.offers(s);
        assert.equal(rec.item,null);
        assert(!offers().some(o=>o.item.id===loot.dependency.targetId));
        const stageHearts=()=>s.estagio.sprites.filter(p=>p.props?.modelo==='heart');
        const hearts=stageHearts();
        const native=BMMimicDungeonRuntime.getGame(rec);
        at((rec.layout.trigger[0]+.5)*32,(rec.layout.trigger[1]+.5)*32);
        Object.assign(s.pc,{vx:0,vy:0,onTP:false,charStop:0,atingido:0});
        native.update(native.capture(),1/60);
        assert(native.status().active);
        for(const {dx,dy,frames} of plan.inputs)for(let i=0;i<frames&&!rec.completed;i++){
            s.pc.vx=dx*rec.referenceSpeed;s.pc.vy=dy*rec.referenceSpeed;
            const intent=native.capture();C.move(s.pc,1/60);native.update(intent,1/60);
        }
        const offer=offers().find(o=>o.item.id===loot.dependency.targetId);
        check(rec.completed&&offer&&bootsEntry().sourceCompleted&&bootsEntry().state==='available',
            'Mímico disponibiliza as botas diretamente ao concluir');
        assert.deepEqual(stageHearts(),hearts);
        assert.equal(offer.x,(plan.layout.reward[0]+.5)*32);
        assert.equal(offer.y,(plan.layout.reward[1]+.5)*32);
        const originalAlpha=s.ctx.globalAlpha,originalDraw=bmDesenharTesouro,alpha=[];
        bmDesenharTesouro=(c,...args)=>{alpha.push(c.globalAlpha);return originalDraw(c,...args);};
        try{
            s.ctx.globalAlpha=1;
            for(const age of [0,.175,.35]){rec.rewardAge=age;BMAdventureEquipmentMenu.drawOffers(s);}
        }finally{s.ctx.globalAlpha=originalAlpha;bmDesenharTesouro=originalDraw;}
        assert.deepEqual(alpha,[0,.5,1],'a oferta de botas usa o fade nativo do Mímico');
        go(route.at(-2));go(loot.map);
        assert.equal(offers().find(o=>o.item.id===loot.dependency.targetId),offer);
        check(BMAdventureEquipment.replace(s,offer)&&bootsEntry().state==='acquired',
            'equipar as botas após revisita registra uma aquisição');
        return {checks};
    }
    const original=kind==='original';
    const naturalSelected=original?initial.opportunities.find(row=>row.family==='sokoban'):null;
    if(original){
        assert(['hp-potion','mana-potion'].includes(naturalSelected?.type),'Sokoban N1 recebe poção, não coração');
        assert.equal(naturalSelected.quantity,1,'N1 entrega uma poção');
        check(naturalSelected.planned&&initial.totals.available===0,'recompensa natural planejada sem montar antes da visita');
    }
    if(!original&&!potion) {
        check(initial.totals.planned>2&&initial.totals.available===0,'I: múltiplas oportunidades publicadas sem montar recompensa');
        check(bootsEntry().state==='planned'&&bootsEntry().available===0,'D: mapa não visitado continua planejado');
        check(!initial.opportunities.some(x=>x.family==='maze-passage'),'puzzle de passagem não entra no histórico material');
    }
    const selectedType=potion??naturalSelected?.type??null, potionLike=!!selectedType;
    const keyMap=potion?P.puzzlePlan(s).mapId:
        original?P.puzzleRegistry(s).entries.find(e=>e.family==='sokoban').mapId:keyEntry().map;
    const route=routeTo(keyMap), back=route.at(-2);
    for(const map of route.slice(1))go(map);
    if(!original&&!potion)check(!keyEntry().sourceCompleted&&keyEntry().state==='planned','C: Sokoban encontrado e não resolvido');
    go(back);go(keyMap);
    const puzzle=s.sokobans.find(p=>p._bmAdventureSokoban);
    const plan=BMAdventureSokoban.snapshot(s).plan;
    const hearts=list=>list.filter(p=>p.props?.modelo==='heart');
    const stageHearts=hearts(s.estagio.sprites), activeHearts=hearts(s.spritesPoder);
    assert.equal(!!puzzle.collectible,original||!!potion);
    if(potionLike)assert.equal(puzzle.collectible.props.consumableId,selectedType);
    const tile=i=>({x:plan.rect.x+i%plan.rect.w,y:plan.rect.y+Math.floor(i/plan.rect.w)});
    for(const move of plan.solution) {
        const from=tile(move.from),to=tile(move.to),stand=tile(move.stand);
        const b=puzzle.boxes.find(b=>b.posX===from.x&&b.posY===from.y);
        at((stand.x+.5)*32,(stand.y+.5)*32);
        assert(C.pushBox(b,s.pc,to.y>from.y?0:to.x<from.x?1:to.x>from.x?2:3));
        C.tickRuneSlide(b,1);
    }
    const progress=()=>JSON.stringify([BMAdventureProgression.snapshot(s),BMAdventureUltimate.snapshot(s)]);
    const before=progress(), life=s.pc.vidas;
    const reward=potionLike?()=>snapshot({type:selectedType}).opportunities.find(o=>o.family==='sokoban'):keyEntry;
    const sound=[];
    const play=s.assets.play;
    s.assets.play=function(name,...args){sound.push(name);return play.call(this,name,...args);};
    const anchor={x:(plan.rect.x+plan.rect.w/2)*32,y:(plan.rect.y+plan.rect.h/2)*32};
    function drawRunes(){
        const ctx=s.ctx, drawImage=ctx.drawImage, fillRect=ctx.fillRect, gradient=ctx.createRadialGradient;
        const savedAlpha=ctx.globalAlpha, images=[], glows=[];
        let particles=0;
        ctx.globalAlpha=1;
        ctx.drawImage=(image,...args)=>{images.push({src:image?.src??'',alpha:ctx.globalAlpha});return drawImage.call(ctx,image,...args);};
        ctx.fillRect=(x,y,w,h)=>{if(w===h&&(w===2||w===3))particles++;return fillRect.call(ctx,x,y,w,h);};
        ctx.createRadialGradient=(x,y,r,X,Y,R)=>{
            if(r===2&&R===25)glows.push({x,y});
            return gradient.call(ctx,x,y,r,X,Y,R);
        };
        try{BMRuneComplete.draw(s,puzzle);}finally{
            Object.assign(ctx,{drawImage,fillRect,createRadialGradient:gradient,globalAlpha:savedAlpha});
        }
        return {images,glows,particles};
    }
    function stillAnimating(){
        assert(s.sokobans.includes(puzzle));
        assert(!s.estagio.sprites.some(sprite=>sprite._bmAdventureKeyDoorKey));
        assert.deepEqual(hearts(s.estagio.sprites),stageHearts);
        assert.deepEqual(hearts(s.spritesPoder),activeHearts);
        if(potionLike)assert(!s.estagio.sprites.includes(puzzle.collectible)&&!s.spritesPoder.includes(puzzle.collectible));
        assert.equal(reward()?.state,potion?'pending':'planned');
        assert.equal(reward().sourceCompleted,false);
    }
    let previewAsset;
    try{
        comportarSokoban(puzzle,.5);
        assert.equal(puzzle._bmRuneComplete.age,0,'último encaixe inicia o som sem avançar o relógio');
        assert.deepEqual(sound.filter(name=>name==='runecomplete'),['runecomplete']);
        stillAnimating();
        comportarSokoban(puzzle,.8);
        stillAnimating();
        const fades=BMRuneComplete.wallFades(s);
        assert(fades.size>0&&[...fades.values()].every(alpha=>alpha>0&&alpha<1));
        const early=drawRunes();
        assert(early.particles>=8*puzzle.boxes.length,'partículas convergem antes de surgir a recompensa');
        assert.equal(early.glows.length,0);
        assert(!early.images.some(({src})=>/key_\d+\.png|heart2\.png|adventure-consumables\.svg/.test(src)));
        comportarSokoban(puzzle,.2);
        assert(plan.cells.every(({x,y})=>s.map.cells[x][y].tipo===0),'tabuleiro dissolve em 1 s');
        stillAnimating();
        comportarSokoban(puzzle,.2);
        const peak=drawRunes();
        const spriteAsset=potionLike?/adventure-consumables\.svg/:/key_\d+\.png/;
        const preview=peak.images.find(({src})=>spriteAsset.test(src));
        assert(preview&&preview.alpha>0&&preview.alpha<1,'prévia nativa da recompensa surge com fade');
        assert(!peak.images.some(({src})=>/heart2\.png/.test(src)),'prévia não usa coração intermediário');
        previewAsset=preview.src;
        assert.deepEqual(peak.glows,[{x:anchor.x-s.cameraX,y:anchor.y-s.cameraY}]);
        assert.equal(peak.particles,8*puzzle.boxes.length,'partículas continuam durante a prévia');
        comportarSokoban(puzzle,.29);
        stillAnimating();
        comportarSokoban(puzzle,.01);
        assert(!s.sokobans.includes(puzzle),'entrega ocorre aos 1,5 s');
        assert.deepEqual(sound.filter(name=>name==='runecomplete'),['runecomplete']);
    }finally{s.assets.play=play;}
    check(true,'som, dissipação, partículas, brilho e prévia precedem a entrega aos 1,5 s');
    assert.equal(progress(),before);
    assert.equal(s.pc.vidas,life);
    if(potionLike){
        const item=puzzle.collectible;
        assert.deepEqual({x:item.x,y:item.y},anchor);
        assert.deepEqual(hearts(s.estagio.sprites),stageHearts);
        assert.equal(reward().state,'available');
        assert(reward().sourceCompleted);
        go(back);go(keyMap);
        assert.equal(s.spritesPoder.filter(p=>p===item).length,1);
        collide(item);
        assert.equal(reward().state,'acquired');
        assert.equal(s.inventory.consumables.selected.quantity,1);
        const attribute=selectedType==='hp-potion'?'vidas':'mana';
        s.pc[attribute]=1;
        check(BMAdventureConsumables.useSelected(s)&&s.pc[attribute]>1&&!s.inventory.consumables.size&&
            reward().acquired===1,'poção do puzzle persiste na revisita, é adquirida e consumida uma vez');
        go(back);go(keyMap);
        assert(!s.spritesPoder.includes(item));
        return {checks};
    }
    assert.deepEqual(hearts(s.estagio.sprites),stageHearts);
    assert.deepEqual(hearts(s.spritesPoder),activeHearts);
    check(keyEntry().sourceCompleted&&keyEntry().state==='available'&&keyEntry().acquired===0,
        'Sokoban disponibiliza a chave sem gerar coração nem exigir colisão');
    examples.released=keyEntry();
    const offeredKey=s.spritesO.find(sprite=>sprite._bmAdventureKeyDoorKey);
    assert(previewAsset.endsWith(`/${offeredKey.imagem}.png`),'prévia e chave usam a mesma cor');
    const x=Math.floor(offeredKey.x/s.map.SIZE), y=Math.floor(offeredKey.y/s.map.SIZE);
    const {rect}=plan;
    assert(x>=rect.x&&x<rect.x+rect.w&&y>=rect.y&&y<rect.y+rect.h);
    assert.equal(s.map.cells[x][y].tipo,0);
     assert.equal(offeredKey.x,anchor.x);
     assert.equal(offeredKey.y,anchor.y);
    examples.keySite={rect,cell:{x,y},identity:P.current(s).generation.identity};
    // Remontar a lista e repetir a conclusão não deve oferecer outra oportunidade.
    const count=snapshot().opportunities.length;
    comportarSokoban(puzzle,1.5);
    assert.equal(s.estagio.sprites.filter(sprite=>sprite._bmAdventureKeyDoorKey).length,1);
    go(back);go(keyMap);
    check(keyEntry().state==='available'&&snapshot().opportunities.length===count,'E: revisita preserva a oferta sem duplicar');
    const key=s.spritesO.find(sprite=>sprite._bmAdventureKeyDoorKey);
    assert.equal(key,offeredKey);
    assert.deepEqual(hearts(s.spritesPoder),activeHearts);
    assert.equal(key.x,anchor.x);
    assert.equal(key.y,anchor.y);
    assert(s.inventory.collect(s,key));s.removeSprites();
    check(keyEntry().state==='acquired'&&!s.inventory.collect(s,key),'A: aquisição real e única após resolver o puzzle');
    assert.equal(progress(),before);
    if(kind==='key')return {checks,examples};
    if(kind==='drain'){
        const lava=BMAdventureLavaRuntime;
        const row=()=>snapshot({type:'lava-drain'}).opportunities[0];
        const drainMap=row().map;
        const access=routeTo(drainMap);
        for(const map of access.slice(1))go(map);
        const spikes=BMAdventureSpikeRuntime.record(s);
        assert.equal(spikes.item,null);
        const devices=()=>s.spritesO.filter(item=>C.isLavaDevice(item));
        const device=devices()[0];
        check(device&&devices().length===1&&row().state==='available'&&!row().sourceCompleted&&
            lava.mechanismStatus(s).unlocked&&!lava.mechanismStatus(s).drained,
            'alavanca de drenagem disponível desde a montagem sem coração ou drenagem automática');
        assert.equal(device.x,spikes.plan.layout.rewardPixel.x);
        assert.equal(device.y,spikes.plan.layout.rewardPixel.y);
        collide(spikes.plan.layout.rewardPixel);
        assert(!spikes.completed&&!lava.mechanismStatus(s).drained&&row().state==='available');
        const goal=spikes.plan.certificate.collectionPixel;
        at(goal.x,goal.y);
        const sword=new Sprite({props:{tipo:'tiro',modelo:'espada'},_swordBlade:C.leverRects(device)});
        device.swCD=-1;
        s.spritesT.push(sword);
        s.checaColisao(1/60);
        s.spritesT.splice(s.spritesT.indexOf(sword),1);
        const wet=s.map.cells.flat().filter(tile=>tile.tipo===5);
        assert(lava.mechanismStatus(s).drained&&device.toggled&&wet.length===0);
        assert(!device.event());
        go(access.at(-2));go(drainMap);
        check(lava.mechanismStatus(s).drained&&devices().length===1&&devices()[0]===device&&row().acquired===1,
            'drenagem e aquisição persistem na revisita');
        for(const map of routeTo(g.spine[1]).slice(1))go(map);
        const gate=s.spritesO.find(item=>item._bmAdventureKeyDoor===key._bmAdventureKeyDoorKey);
        assert(gate&&BMAdventureKeyDoorRuntime.tryDoor(s,gate,{}));
        go(g.spine[2]);
        check(keyEntry().acquired===1&&row().acquired===1,'chave, porta, lava e alavanca coexistem na mesma partida');
        return {checks};
    }
    go(0);
    const target=keyEntry().dependency.targetMap;
    const mount=g.spine[g.spine.indexOf(target)-1];
    for(const j of g.spine.slice(1)) {
        if(j===target){
            assert.equal(s._bmAdventure.mapIndex,mount);
            const door=s.spritesO.find(sprite=>sprite._bmAdventureKeyDoor===key._bmAdventureKeyDoorKey);
            const before=JSON.stringify(keyEntry());
            assert(BMAdventureKeyDoorRuntime.tryDoor(s,door,{}));
            check(JSON.stringify(keyEntry())===before&&!BMAdventureKeyDoorRuntime.closed(s,target),'H: usar chave não modifica o registro de aquisição');
        }
        go(j);
    }
    go(g.count);
    BMTestCrossBoss(s); // 15J
    const closed=snapshot({phase:0});
    check(s._bmAdventure.phaseIndex===1&&closed.closedPhases.includes(0)&&keyEntry().state==='acquired',
        'J: a fase seguinte mantém as oportunidades encerradas');
    check(bootsEntry().state==='missed'&&bootsEntry().available===0,'fonte não visitada é não aproveitada, sem contar como oferta');
    const left = closed.opportunities.find(row => row.map===keyMap && row.source.startsWith('encounter:'));
    check(left?.state==='missed'&&left.available===1&&left.acquired===0,'coletável deixado no mapa continua sendo contado como oferta');
    examples.acquired=keyEntry();
    examples.missed=bootsEntry();
    examples.missedOffer=left;
    M.restart(s);
    check(s._bmAdventure.seed==='2468'&&snapshot().opportunities.length===0,'K: mesmo seed, novo histórico');
    BMTestEnterDungeon(s);
    check(keyEntry().id===examples.acquired.id&&keyEntry().acquired===0,'IDs determinísticos sem reaproveitar registros');
    return {checks,examples};
}

function test(root = path.resolve(__dirname,'../..'), deliveryOnly=false, sokobanOnly=false, leverOnly=false, mountOnly=false) {
    const load=createLoader(root,{preparation:'current'});
    const directed='bmAdventureTheme=cavernas&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureKeyDoor=reward-mandatory&bmAdventureLava=reward-optional&bmAdventurePlanning=sync';
    const result=deliveryOnly||leverOnly||mountOnly?{}:{contracts:contracts()};
    const lever='bmAdventureTheme=santuario&bmAdventureDifficulty=4&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLever=reward-local-spikes&bmAdventurePlanning=sync';
    const original=directed.replace('&bmAdventureKeyDoor=reward-mandatory&bmAdventureLava=reward-optional','');
    const potion=original.replace('cavernas','ruinas').replace('Difficulty=3','Difficulty=1')
        .replace('bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3','bmAdventurePuzzle=sokoban');
    const levers=[[2019,lever.replace('reward-local-spikes','local'),'local-lever'],[2019,lever,'lever']];
    const drain=[2290,directed.replace('cavernas','fortaleza').replace('reward-optional','reward-lever'),'drain'];
    const mimic=[2002,directed.replace('&bmAdventureKeyDoor=reward-mandatory',''),'boots'];
    const traversal=original.replace('cavernas','ruinas').replace('Difficulty=3','Difficulty=4');
    const atMount=[[7,`${traversal}&bmAdventureKeyDoor=reward-mandatory`,'maze-key'],
        // 15H.4A: the X left the natural draw; seed 2024 now draws sokoban here.
        // 15I.2B: walls reserve their depth before planning; 2028 replaced by 2031 (key on spikes).
        [2031,directed.replace('cavernas','fortaleza').replace('&bmAdventureLava=reward-optional',''),'spikes-key'],
        [7,`${traversal}&bmAdventureLava=reward-optional`,'spikes-boots']];
    const cases=mountOnly?[...levers,drain,mimic,...atMount]:leverOnly
        ? levers
        // 15I.2B: seed 2002 no longer binds the key to the Sokoban; replaced by 2468.
        : [[2468,directed,deliveryOnly?'key':'directed'],[2015,original,'original']];
    if(!mountOnly&&!leverOnly&&!sokobanOnly)cases.push(mimic,...levers);
    if(!mountOnly&&!leverOnly&&!deliveryOnly)cases.push([1,'bmAdventureConsumables=limit','limit'],
        drain,...atMount,
         [3,potion,'mana-potion']);
    for(const [seed,query,kind] of cases) {
        const c=pinned(load(seed,12,true,query));
        c.assert=assert;
        result[kind]={seed,query,...vm.runInContext(`(${runtime.toString()})(${JSON.stringify(kind)})`,c,{timeout:180000})};
    }
    if(deliveryOnly||leverOnly||mountOnly)return result;
    const refusedQuery='bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePlanning=sync';
    const refused=load(59,12,true,refusedQuery);
    refused.assert=assert;
    result.refused={seed:59,query:refusedQuery,...vm.runInContext(`(()=>{
        BMAdventureMode.start(cena1);
        BMTestEnterDungeon(cena1);
        const registry=BMAdventurePhases.puzzleRegistry(cena1);
        const refused=registry.slots.filter(slot=>slot.status==='refused').length;
        const records=bmAdventureRewards().opportunities.filter(row=>row.family);
        assert(refused>0);
        assert.equal(records.length,registry.entries.filter(entry=>!entry.family.endsWith('-passage')).length);
        assert(records.every(row=>registry.entries.some(entry=>entry.id===row.source)));
        return {refused,materialRecords:records.length};
    })()`,refused,{timeout:180000})};
    return result;
}
function testMaterial(root = path.resolve(__dirname,'../..')) {
    const load = createLoader(root,{preparation:'current'});
    const base = 'bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePlanning=sync';
    const distributed = base+'&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3';
    const cases = [
        [2002,distributed+'&bmAdventureTheme=cavernas&bmAdventurePuzzleLevel=2',['mimic','mirrors','spikes']],
        [2024,distributed+'&bmAdventureTheme=fortaleza&bmAdventurePuzzleLevel=3',['maze']],
        [2002,distributed+'&bmAdventureTheme=cavernas&bmAdventurePuzzleLevel=4',['sokoban']],
        [2019,distributed+'&bmAdventureTheme=santuario&bmAdventurePuzzleLevel=2',['spikes']],
        [55,base.replace('Difficulty=3','Difficulty=5')+'&bmAdventureTheme=santuario',['maze-passage']]
    ];
    return cases.map(([seed,query,families])=>{
        const c = pinned(load(seed,12,true,query));
        c.assert = assert;
        const results = vm.runInContext(`(${runtime})('material',${JSON.stringify(families)})`,c,{timeout:30000});
        return {seed,results};
    });
}
function testPuzzleSkills(root = path.resolve(__dirname,'../..')) {
    const load=createLoader(root,{preparation:'current'});
    const cases=[
        [2002,'cavernas',1,['mirrors','mimic']],
        [2019,'santuario',2,['mirrors','sokoban']],
        [7,'ruinas',2,['spikes']]
    ];
    const results=cases.map(([seed,theme,level,families])=>{
        const query=`bmAdventureTheme=${theme}&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=${level}&bmAdventurePlanning=sync`;
        const c=pinned(load(seed,12,true,query));
        c.assert=assert;
        return {seed,level,claimed:vm.runInContext(`(${runtime})('puzzle-skills',${JSON.stringify(families)})`,c,{timeout:30000})};
    });
    assert(results.some(row=>row.claimed.some(claim=>claim.level===2)),'um upgrade deve consumir uma aquisição');
    return results;
}
function testSkillBudget(root = path.resolve(__dirname,'../..')) {
    const prepared = new WeakSet();
    const sandbox = vm.createContext({
        BMAdventureRewardHistory:History,
        BMAdventureSkillOfferPolicy:require('../../model/AdventureSkillOfferPolicy'),
        BMAdventurePhaseMaterialization:{isPrepared:pkg=>prepared.has(pkg)},
        BMAdventureFunctionalRewardRuntime:{bindingFor:(pkg,map)=>pkg.binding?.sourceMap===map?pkg.binding:null},
        BMAdventurePhases:{transitioning:()=>false},
        Sprite:class { constructor(props){Object.assign(this,props);} }
    });
    const source = require('node:fs').readFileSync(path.join(root,'model/AdventureRewardRuntime.js'),'utf8');
    vm.runInContext(source,sandbox,{filename:'model/AdventureRewardRuntime.js'});
    const R = sandbox.BMAdventureRewardRuntime;
    const ledger = History.create();
    const skill = (phase,map) => ledger.record({phase,map,source:`puzzle:${map}`,category:'skill',type:'skill-choice'});
    const empty = ledger.snapshot();
    assert.deepEqual(Array.from(R.skillBudgets,({target,limit})=>[target,limit]),
        [[1,2],[3,4],[5,7],[8,10],[11,14],[14,17]]);
    assert.equal(R.skillPolicy(0,empty).probability,.5);
    assert.equal(R.skillPolicy(1,empty).probability,.6);
    assert.equal(R.skillPolicy(2,empty).probability,.7);
    assert.equal(R.skillPolicy(5,empty).probability,.7);
    assert.equal(R.skillPolicy(6,empty),null);

    const claimed = skill(0,2), deferred = skill(0,3), unvisited = skill(1,4);
    assert(ledger.set(claimed,'available',1) && ledger.set(claimed,'acquired',1));
    const beforeDeferred = ledger.snapshot();
    assert(ledger.set(deferred,'available',1));
    assert(ledger.closePhase(0));
    assert(ledger.closePhase(1));
    const later = skill(3,5);
    assert(ledger.set(later,'available',1) && ledger.set(later,'acquired',1));
    const history = ledger.snapshot();
    assert(Object.isFrozen(history) && Object.isFrozen(history.opportunities[0]));
    assert.equal(history.opportunities.find(row=>row.id===deferred).state,'missed');
    assert.equal(history.opportunities.find(row=>row.id===unvisited).available,0);
    assert.equal(R.skillPolicy(2,beforeDeferred).probability,.7);
    const phase3 = R.skillPolicy(2,history);
    assert(Object.isFrozen(phase3));
    assert.equal(phase3.probability,.6);
    assert.equal(phase3.offered,2);
    assert.equal(phase3.acquired,1);
    assert.equal(phase3.remainingOffers,6);
    assert.equal(R.skillPolicy(1,history).probability,.5);
    const configured = R.skillPolicy(1,history,[{target:3,limit:3},{target:4,limit:5}]);
    assert.equal(configured.probability,.6);
    assert.equal(configured.remainingOffers,4);
    assert.equal(R.skillPolicy(1,history,[{target:1,limit:1},{target:1,limit:1}]).remainingOffers,0);

    const mirror = {id:'phase:0:map:2:mirrors',family:'mirrors',level:1,mapId:2};
    const mimic = {id:'phase:0:map:6:mimic',family:'mimic',level:1,mapId:6};
    const sokoban = {id:'phase:0:map:4:sokoban',family:'sokoban',level:1,mapId:4};
    const passage = {id:'phase:0:map:1:maze-passage',family:'maze-passage',level:1,mapId:1};
    for (const entry of [mirror,mimic,sokoban]) assert(R.selectPuzzleSkills(2002,0,[entry]).has(entry.id));
    assert.equal(R.selectPuzzleSkills(2002,0,[mirror,passage]).size,1);
    const pair = R.selectPuzzleSkills(2002,0,[mirror,mimic]);
    assert.equal(pair.size,1);
    assert.deepEqual([...pair],[...R.selectPuzzleSkills(2002,0,[mimic,mirror])]);
    assert.equal(R.selectPuzzleSkills(2002,0,[mirror,mimic,sokoban]).size,2);
    assert.equal(R.selectPuzzleSkills(2002,0,[mirror],{probability:.7,remainingOffers:0}).size,0);
    assert.equal(R.selectPuzzleSkills(2002,0,[{...mirror,id:'phase:0:map:4:mirrors',level:2}]).size,0);

    // Exercise the same projection used at publication, without a game or a Worker.
    const entries = [mirror,mimic,sokoban,passage];
    const makePackage = (phase, list, binding) => {
        const pkg = {phaseId:phase,seed:'2002',graph:{exit:9},mapIds:list.map(entry=>entry.mapId),
            puzzleIndex:{all:list,byId:id=>list.find(entry=>entry.id===id)},record:()=>({}),binding,
            ...(binding&&{keyDoor:{status:'planned',door:{id:binding.targetId,keyMap:binding.sourceMap,targetMap:8}}})};
        prepared.add(pkg);
        return pkg;
    };
    const run = {seed:'2002',phaseIndex:0,stageIndex:4};
    const scene = {_bmMode:'adventure',stageIndex:4,_bmAdventure:run};
    const binding = {sourceMap:4,sourceId:sokoban.id,targetId:'door',kind:'key',targetMap:8};
    const publish = R.prepare(scene,makePackage(0,entries,binding),true);
    assert.equal(R.snapshot(scene).opportunities.length,0);
    publish();
    const first = R.snapshot(scene).opportunities;
    assert.equal(first.length,3);
    assert.equal(first.filter(row=>row.category==='skill').length,1);
    assert(first.some(row=>row.source===sokoban.id&&row.type==='key'));
    assert(!first.some(row=>row.source===passage.id));
    R.closePhase(scene);

    run.phaseIndex=1;
    // This seed and identity draw between 50% and 60% in F2.
    const compensated = {...mirror,id:'phase:1:map:7:mirrors',mapId:7};
    assert.equal(R.selectPuzzleSkills('2002',1,[compensated],{probability:.5,remainingOffers:4}).size,0);
    assert.equal(R.selectPuzzleSkills('2002',1,[compensated],{probability:.6,remainingOffers:4}).size,1);
    R.prepare(scene,makePackage(1,[compensated]),true)();
    assert.equal(R.snapshot(scene,{phase:1}).opportunities[0].type,'skill-choice');
    run.mapIndex=compensated.mapId;
    Object.assign(scene,{map:{},pc:{vidas:1},spritesPoder:[]});
    const [item] = R.createPuzzleItems(scene,'mirrors',1,1);
    scene.spritesPoder.push(item);
    assert(!R.canChooseSkill(scene,item));
    assert(R.mounted(scene,item) && R.canChooseSkill(scene,item));
    assert(R.acquired(scene,item) && !R.canChooseSkill(scene,item));
    return 'Orçamento, compensação e diversidade: OK';
}
function testSkillMinimum(root = path.resolve(__dirname,'../..')) {
    const prepared = new WeakSet();
    const sandbox = vm.createContext({
        BMAdventureRewardHistory:History,
        BMAdventureSkillOfferPolicy:require('../../model/AdventureSkillOfferPolicy'),
        BMAdventurePhaseMaterialization:{isPrepared:pkg=>prepared.has(pkg)},
        BMAdventureFunctionalRewardRuntime:{bindingFor:(pkg,map)=>pkg.binding?.sourceMap===map?pkg.binding:null},
        BMAdventurePhases:{transitioning:()=>false},
        Sprite:class { constructor(props){Object.assign(this,props);} }
    });
    const source = require('node:fs').readFileSync(path.join(root,'model/AdventureRewardRuntime.js'),'utf8');
    vm.runInContext(source,sandbox,{filename:'model/AdventureRewardRuntime.js'});
    const R = sandbox.BMAdventureRewardRuntime;
    const empty = History.create().snapshot();

    // Mínimo configurável por fase: F1=1, sem mínimo nas demais; base de 50% preservada.
    assert.deepEqual(Array.from(R.skillBudgets,({minimum})=>minimum??0),[1,0,0,0,0,0]);
    const first = R.skillPolicy(0,empty);
    assert(Object.isFrozen(first));
    assert.equal(first.minimum,1);
    assert.equal(first.probability,.5);
    assert.equal(first.remainingOffers,2);
    for (const phase of [1,2,3,4,5]) assert.equal(R.skillPolicy(phase,empty).minimum,0,`F${phase+1} sem mínimo`);
    assert.equal(R.skillPolicy(1,empty).probability,.6);
    assert.equal(R.skillPolicy(2,empty).probability,.7);
    assert.equal(R.skillPolicy(6,empty),null);
    const custom = R.skillPolicy(1,empty,[{target:3,limit:3},{target:4,limit:5,minimum:2}]);
    assert.equal(custom.minimum,2);
    assert.equal(custom.remainingOffers,5);
    assert.equal(custom.probability,.7);
    assert.equal(R.skillPolicy(1,empty,[{target:3,limit:3},{target:4,limit:5}]).minimum,0);

    const failingA = {id:'phase:0:map:4:mirrors',family:'mirrors',level:2,mapId:4};
    const failingB = {id:'phase:0:map:5:sokoban',family:'sokoban',level:1,mapId:5};
    const passage = {id:'phase:0:map:1:maze-passage',family:'maze-passage',level:1,mapId:1};
    const passing = {id:'phase:0:map:2:mirrors',family:'mirrors',level:1,mapId:2};

    // O sorteio natural continua em 50%; a garantia só age depois dele.
    assert.equal(R.selectPuzzleSkills(2002,0,[failingA,passage]).size,0);
    assert.equal(R.selectPuzzleSkills(2002,0,[passing]).size,1);
    const natural = R.selectPuzzleSkills(2002,0,[failingA,failingB,passage],first);
    assert.equal(natural.size,0);
    const guaranteed = R.applySkillMinimum(2002,0,[failingA,failingB,passage],natural,first);
    assert.equal(guaranteed.deficit,0);
    assert.deepEqual([...guaranteed.skills],['phase:0:map:5:sokoban']);
    assert.equal(natural.size,0,'a garantia não altera o conjunto natural');
    assert.deepEqual([...R.applySkillMinimum(2002,0,[passage,failingB,failingA],natural,first).skills],
        ['phase:0:map:5:sokoban'],'seleção determinística independe da ordem');
    assert.equal(R.applySkillMinimum(2002,0,[],new Set(),first).deficit,1);
    const onlyPassage = R.applySkillMinimum(2002,0,[passage],new Set(),first);
    assert.equal(onlyPassage.skills.size,0);
    assert.equal(onlyPassage.deficit,1);

    // Limite preservado; o mínimo configurado prevalece sobre a diversidade natural.
    const naturalOne = R.selectPuzzleSkills(2002,0,[passing,failingA],first);
    assert.deepEqual([...naturalOne],['phase:0:map:2:mirrors']);
    assert.deepEqual([...R.applySkillMinimum(2002,0,[passing,failingA],naturalOne,first).skills],
        ['phase:0:map:2:mirrors']);
    const fullDraw = R.selectPuzzleSkills(2002,0,[failingA,failingB],{...first,probability:1});
    assert.equal(fullDraw.size,1,'diversidade natural reserva a última vaga comum');
    const filled = R.applySkillMinimum(2002,0,[failingA,failingB],fullDraw,{...first,minimum:2});
    assert.deepEqual([...filled.skills].sort(),[failingA.id,failingB.id].sort());
    assert.equal(filled.deficit,0);
    const limited = R.applySkillMinimum(2002,0,[failingA,failingB],new Set(),{...first,minimum:2,remainingOffers:1});
    assert.equal(limited.skills.size,1);
    assert.equal(limited.deficit,1);
    assert.equal(R.applySkillMinimum(2002,1,[failingA,failingB],new Set(),R.skillPolicy(1,empty)).skills.size,0);

    // Publicação: vínculo obrigatório preservado, sem puzzles ou oportunidades extras.
    const makePackage = (list, binding) => {
        const pkg = {phaseId:0,seed:'2002',graph:{exit:9},mapIds:list.map(entry=>entry.mapId),
            puzzleIndex:{all:list,byId:id=>list.find(entry=>entry.id===id)},record:()=>({}),binding,
            ...(binding&&{keyDoor:{status:'planned',door:{id:binding.targetId,keyMap:binding.sourceMap,targetMap:8}},
                joint:{proof:{required:[binding.sourceId]}}})};
        prepared.add(pkg);
        return pkg;
    };
    const binding = {sourceMap:4,sourceId:failingA.id,targetId:'door',kind:'key',targetMap:8};
    const list = [failingA,failingB,passage], ids = list.map(entry=>entry.id);
    const run = {seed:'2002',phaseIndex:0,stageIndex:4};
    const scene = {_bmMode:'adventure',stageIndex:4,_bmAdventure:run};
    R.prepare(scene,makePackage(list,binding),true)();
    const rows = R.snapshot(scene,{phase:0}).opportunities;
    assert.equal(rows.length,2,'apenas o vínculo e a habilidade garantida');
    const keyRow = rows.find(row=>row.source===failingA.id);
    assert.equal(keyRow.type,'key');
    assert(keyRow.required && keyRow.dependency.kind==='key');
    const skillRow = rows.find(row=>row.source===failingB.id);
    assert.equal(skillRow.type,'skill-choice');
    assert.equal(skillRow.quantity,1);
    assert.deepEqual(list.map(entry=>entry.id),ids,'nenhum puzzle criado');
    assert(!rows.some(row=>row.source===passage.id));
    assert.equal(R.snapshot(scene).skillDeficits.length,0);

    // Sem elegível, a projeção não pode publicar uma fase nem alterar o vínculo.
    const run2 = {seed:'2002',phaseIndex:0,stageIndex:4};
    const scene2 = {_bmMode:'adventure',stageIndex:4,_bmAdventure:run2};
    assert.throws(()=>R.prepare(scene2,makePackage([failingA,passage],binding),true),/mínimo de ofertas/);
    assert.equal(R.snapshot(scene2).opportunities.length,0);
    assert.equal(R.snapshot(scene2).skillDeficits.length,0);
    return 'Garantia mínima de ofertas: OK';
}
if(require.main===module){
    const sokobanOnly=process.argv.includes('--sokoban-delivery');
    const leverOnly=process.argv.includes('--lever-runtime');
    const result = process.argv.includes('--skill-minimum') ? testSkillMinimum() :
        process.argv.includes('--skill-budget') ? testSkillBudget() :
        process.argv.includes('--puzzle-skills') ? testPuzzleSkills() :
        process.argv.includes('--material') ? testMaterial() :
        test(undefined,sokobanOnly||process.argv.includes('--direct-delivery'),
            sokobanOnly,leverOnly,process.argv.includes('--mount-rewards'));
    console.log(typeof result==='string'?result:JSON.stringify(result,null,2));
}
module.exports={test};
