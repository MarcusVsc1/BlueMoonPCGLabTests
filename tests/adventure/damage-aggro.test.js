'use strict';
// 15D.1: damage dealt by Lyra provokes the enemy that took it, with the real fireball and AI.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const loadGame=require('../core/game-loader').createLoader(root,{preparation:'current'});
const context=loadGame(2026,12,false,'bmAdventureDifficulty=3');
context.assert=assert;
const report=vm.runInContext(`(()=>{
    const s=cena1,C=CollisionSystem;BMAdventureMode.start(s);BMTestEnterDungeon(s);
    const z=32,release=s.bmEnemyAggroRules.release*z;
    // Open floor strip for the line of fire.
    s.map.cells.forEach((col,x)=>col.forEach((c,y)=>{c.tipo=x===0||y===0||x===s.map.cells.length-1||y===col.length-1?6:0;}));
    const width=Math.min(20,s.map.cells.length),row=5,out={};
    // Real roster of the generated map: its pursuit targets the live Lyra.
    const roster=s.spritesE.slice();assert(roster.length,'no real enemy');
    assert(width>=13,'room too short');
    const reset=()=>{s.spritesE=[];s.estagio.sprites=[];s.spritesT=[];s.spritesTE=[];s.spriteCounter=0;s.toRemove=[];};
    const add=(kind,x,y)=>{s.gamer.pc=s.pc;const e=s.gamer.criarInimigo(kind,x,y);assert(e,'no factory for '+kind);e.vidas=e.maxVidas=500;s.estagio.sprites.push(e);s.incluirInimigos();return e;};
    const place=(x,y)=>{s.pc.x=(x+.5)*z;s.pc.y=(y+.5)*z;s.pc.vx=s.pc.vy=0;s.pc.imune=99;C.sync(s.pc,s.map);};
    const frame=()=>{s.pc.imune=99;s.pc.vidas=s.pc.maxVidas;s.passo(1/60);};
    const shoot=facing=>{s.pc.spCD=s.pc.globalCD=s.pc.charStop=s.pc.atingido=0;s.pc.direcao=facing;s.pc.mana=s.pc.maxMana;
        input.comandos.fireball.valor=1;s.pc.comportar();input.comandos.fireball.valor=0;assert(s.spritesT.some(t=>t.props.modelo==='fireball'),'no fireball');};
    const distance=e=>Math.hypot(e.x-s.pc.x,e.y-s.pc.y);
    const RIGHT=2;

    // Spontaneous aggro is unchanged: inside 8 tiles yes, outside no; and it really walks.
    reset();place(2,row);let near=add('diabinho',9,row),far=add('diabinho',11,row);
    assert(s.bmEnemyShouldAct(near)&&!s.bmEnemyShouldAct(far));
    const x0=near.x;for(let i=0;i<60;i++)frame();assert(x0-near.x>5,'spontaneous pursuit does not move');

    for(const kind of ['diabinho','ogro','caveira','ignisFatuus','morcego','escudeiro','necromante']){
        reset();place(1,row);
        let e;try{e=add(kind,width-2,row);}catch(error){out[kind]='sem fábrica';continue;}
        const neighbor=add('diabinho',width-2,row+3);
        const start={x:e.x,y:e.y},far0=distance(e);
        for(let i=0;i<30;i++)frame();
        const passive=!e.provocou;
        shoot(RIGHT);for(let i=0;i<200&&e.vidas===500;i++)frame();
        if(e.vidas===500){out[kind]={passive,damaged:false,provoked:!!e.provocou};continue;}
        const hitAt={x:e.x,y:e.y};
        assert(e.provocou,kind+' not provoked');
        for(let i=0;i<90;i++)frame();
        assert(e.provocou,kind+' gave up');
        if(kind!=='necromante')assert(Math.hypot(e.x-hitAt.x,e.y-hitAt.y)>5,kind+' did not react '+JSON.stringify([hitAt,e.x,e.y,e.vx,e.vy]));
        if(distance(neighbor)>8*z)assert(!neighbor.provocou,'neighbor provoked');
        out[kind]={passive,damaged:true,tiles:Math.round(far0/z),moved:Math.round(Math.hypot(e.x-hitAt.x,e.y-hitAt.y))};
    }

    // A real roster enemy, hit from across the room, walks toward Lyra.
    {reset();place(1,row);const e=roster.find(v=>v.props.modelo!=='escudeiro'&&v._bmAdventureEnemyKind!=='necromante')??roster[0];Object.assign(e,{x:(width-2+.5)*z,y:(row+.5)*z,vidas:500,maxVidas:500,provocou:false});C.sync(e,s.map);
    s.estagio.sprites.push(e);s.incluirInimigos();const d0=distance(e);shoot(RIGHT);for(let i=0;i<200&&e.vidas===500;i++)frame();for(let i=0;i<120;i++)frame();
    assert(e.vidas<500&&e.provocou&&d0-distance(e)>5,'real enemy did not approach '+Math.round(d0-distance(e)));out.roster={approached:Math.round(d0-distance(e)),tiles:Math.round(d0/z)};}

    // A miss does not provoke.
    reset();place(1,row);far=add('diabinho',width-2,row+3);shoot(RIGHT);for(let i=0;i<200;i++)frame();
    assert(far.vidas===500&&!far.provocou,'miss provoked');

    // Common damage flow (not only the fireball): any player-owned damage, burn included; not enemy damage.
    reset();place(1,row);far=add('diabinho',width-2,row);
    BMAdventureCombat.hitEnemy(s,far,{props:{modelo:'espada'}});assert(far.provocou&&far._bmDamageProvoked);

    // Beyond the release range it keeps chasing until it first gets within it, then the native rule returns.
    far.x=s.pc.x+release+200;assert(s.bmEnemyShouldAct(far),'released while out of range');
    far.x=s.pc.x+release-10;assert(s.bmEnemyShouldAct(far));
    far.x=s.pc.x+release+200;assert(!s.bmEnemyShouldAct(far),'native disengage lost');
    // A spontaneously provoked enemy still disengages as before.
    far.provocou=true;assert(!s.bmEnemyShouldAct(far));

    // Traditional: damage sets nothing.
    reset();place(1,row);far=add('diabinho',width-2,row);s._bmMode='traditional';
    BMAdventureCombat.hitEnemy(s,far,{props:{modelo:'fireball'}});
    assert(!far.provocou&&far._bmDamageProvoked===undefined,'traditional changed');s._bmMode='adventure';
    return out;
})()`,context,{timeout:60000});
console.log(JSON.stringify(report,null,1));
