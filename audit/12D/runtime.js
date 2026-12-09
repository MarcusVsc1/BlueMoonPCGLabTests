'use strict';
// Self-contained so the identical probe can execute in the game VM and Chromium.
function probe(browser, perturb) {
    const s=cena1, M=BMAdventureMode, P=BMAdventurePhases, C=BMAdventureCombat;
    if(browser){
        if(!BMGameOver.selectTitleMode(s,'adventure'))throw Error('title selection');
        for(let i=0;i<80&&BMGameOver.active();i++)BMGameOver.tick(s,.05);
    }else M.start(s);
    const phase=M.phaseStatus(s), globals=[], native=random.nextRandFloat, timings={};
    random.nextRandFloat=function(...args){const n=native.apply(this,args);globals.push(n);return n;};
    const player=s.pc;
    if(perturb){
        P.influence(s);P.setInfluenceLayer(s,'degree');P.draw(s);P.setInfluenceLayer(s,null);
        M.spawnEnemy(s,'morcego',1,20,0,10);
        const shot={props:{modelo:'espada'}};C.hitEnemy(s,s.spritesE[0],shot);
        BMAdventureSkills.acquire(s,'piercing');
        input.comandos.fireball.valor=1;player.comportar();input.comandos.fireball.valor=0;
        if(!s.spritesT.some(e=>e.props.modelo==='fireball'))throw Error('fireball did not spawn');
        const mana=player.mana,item=s.gamer.criarPoder('manaHeart',0,0);
        Object.assign(item,{x:player.x,y:player.y});s.estagio.sprites.push(item);s.incluirInimigos();
        s.checaColisao(0);s.removeSprites();if(player.mana<=mana||s.spritesPoder.includes(item))throw Error('pickup did not restore mana');
    }
    for(const e of [...s.spritesE]){e.vidas=0;s.bmResolveEnemyDeath(e);}
    s.removeSprites();
    const portal=phase.portals.find(p=>p.target===1);
    Object.assign(s.pc,{x:portal.x,y:portal.y});
    let t=performance.now();if(!M.stepPhase(s))throw Error('blocked at entry');
    timings.advanceMs=performance.now()-t;
    const callsBeforeSwap=globals.length;
    const fade=[];
    while(M.transitionActive(s)){
        t=performance.now();M.tickTransition(s,1/60);fade.push(performance.now()-t);
        if(fade.length>65)throw Error('fade timeout');
    }
    const spawnDraws=globals.length-callsBeforeSwap, plan=P.placement(s), desc=P.current(s), m=P.matrix(desc);
    if(!m.every((row,y)=>row.every((v,x)=>v===s.map.cells[x][y].tipo)))throw Error('grid transposition');
    const snap=JSON.stringify([phase.graph,desc.walls,plan]);
    const actual=s.spritesE.map(e=>({kind:e._bmAdventureEnemyKind,vm:e.vm,x:e.x,y:e.y}));
    if(!plan.enemies.every((e,i)=>actual[i].x===32*e.x+16&&actual[i].y===32*e.y+16))throw Error('factory offset');
    const seed=phase.seed, phaseId=desc.id;
    const stats=arr=>{const v=arr.slice().sort((a,b)=>a-b);return {n:v.length,median:v[Math.ceil(v.length*.5)-1],p95:v[Math.ceil(v.length*.95)-1],max:v.at(-1)};};
    timings.fadeMs=stats(fade);
    if(browser){
        // CPU submission cost. Render interval includes clear, world, sprites and HUD.
        let drawStart,end;
        const clear=s.limpar,hud=s.desenharHUD;
        s.limpar=function(){drawStart=performance.now();return clear.call(this);};
        s.desenharHUD=function(){hud.call(this);end=performance.now();};
        const draws=[],sim=[],frame=[];
        for(let i=0;i<150;i++){
            drawStart=end=null;t=performance.now();s.passo(1/60);const d=performance.now()-t;
            if(drawStart===null||end===null)throw Error('incomplete scene frame '+i);
            if(i>=30){draws.push(end-drawStart);sim.push(d-(end-drawStart));frame.push(d);}
        }
        timings.frameMs=stats(frame);timings.drawMs=stats(draws);timings.nonDrawMs=stats(sim);
        s.limpar=clear;s.desenharHUD=hud;
    }
    const stuck=[];
    // Player at a reachable floor centre within aggro. Isolate a single pursuer, no
    // enemy-enemy separation/attacks, stationary target. Native AI + Sprite.move.
    const e=s.spritesE[0];
    if(e){
        const original={x:e.x,y:e.y};let tried=0;
        for(let y=1;y<m.length-1&&stuck.length<2;y++)for(let x=1;x<m[y].length-1&&stuck.length<2;x++){
            if(m[y][x])continue;
            const px=x*32+16,py=y*32+16,sep=Math.hypot(px-original.x,py-original.y);
            if(sep<96||sep>=250)continue;
            tried++;Object.assign(e,original,{vx:0,vy:0,provocou:false});Object.assign(player,{x:px,y:py});
            let old,contact=false;
            for(let f=0;f<1200;f++){
                if(s.bmEnemyShouldAct(e))e.comportar();e.mover(1/60);
                if(e.colidiuCom(player)){contact=true;break;}
                if(f===899)old=[e.x,e.y];
            }
            if(!contact && old && Math.hypot(e.x-old[0],e.y-old[1])<2)
                stuck.push({kind:e._bmAdventureEnemyKind,original,target:{x,y},end:[e.x,e.y],distance:Math.hypot(e.x-px,e.y-py),tried});
        }
    }
    const nextNative=random.nextRandFloat();
    random.nextRandFloat=native;
    return {seed,phaseId,runSeed:s._bmAdventure.seed??null,spawnDraws,drawsBeforeSwap:callsBeforeSwap,nextNative,actual,snap,timings,stuck};
}
module.exports={probe};
if(require.main===module){
    const vm=require('node:vm'), path=require('node:path'), fs=require('node:fs'), crypto=require('node:crypto');
    const load=require('../../tests/core/game-loader').createLoader(path.resolve(__dirname,'../..'));
    const runs=[];
    for(const seed of [42,137,2026,4294967295])for(const perturb of [false,true]){
        const c=load(seed,12,true,'bmAdventureDifficulty=5'), r=vm.runInContext(`(${probe})(false,${perturb})`,c);
        r.snap=crypto.createHash('sha256').update(r.snap).digest('hex');runs.push({perturb,...r});
    }
    fs.writeFileSync(path.join(__dirname,'runtime.json'),JSON.stringify(runs,null,2));
    for(let i=0;i<runs.length;i+=2)if(runs[i].snap!==runs[i+1].snap)throw Error('PCG changed with perturbation');
}
