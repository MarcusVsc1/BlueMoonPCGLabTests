'use strict';
// 15E.2A: balance, denominations, drop/collection and persistence in a real Adventure partida.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const {createLoader}=require('../core/game-loader');
const loader=createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
const game=(query,seed=9)=>{
    const c=loader(seed,12,false,'bmAdventurePlanning=sync'+query);
    const run=code=>vm.runInContext(code,c);
    run('globalThis.s=cena1;BMAdventureMode.start(s);');
    return {c,run,s:c.s,M:c.BMAdventureMoney};
};
const step=(g,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)g.M.update(g.s,1/60);};

// Normal partida: nothing is dropped; balance starts at zero.
let g=game('');const M=g.M;
assert.equal(M.balance(g.s),0);
g.run('BMTestEnterDungeon(s)');step(g,1);assert.equal(M.coins(g.s).length,0,'no demo coins');
const ids=v=>[...M.decompose(v)].map(d=>d.id);
assert.deepEqual(ids(4),['copper','copper','copper','copper']);
assert.deepEqual(ids(17),['gold','silver','copper','copper']);
assert.deepEqual(ids(87),['platinum','gold','gold','gold','silver','copper','copper']);
assert.deepEqual(ids(0),[]);
assert(M.credit(g.s,10)&&M.balance(g.s)===10);
assert(M.debit(g.s,4)&&M.balance(g.s)===6);
assert.equal(M.debit(g.s,7),false);assert.equal(M.balance(g.s),6);
for(const bad of [-1,1.5,NaN]){assert.throws(()=>M.credit(g.s,bad));assert.throws(()=>M.debit(g.s,bad));}

// Demo: seven coins on reachable floor, out of pickup range.
g=game('&bmAdventureMoney=demo');
step(g,.5);assert.equal(g.M.coins(g.s).length,0,'nothing in preparation');
g.run('BMTestEnterDungeon(s)');step(g,1);
const s=g.s,walk=(x,y)=>g.c.BMAdventureNavigation.walkable(s.map,Math.floor(x/32),Math.floor(y/32),'lyra');
let coins=g.M.coins(s);
assert.equal(coins.length,7);assert.equal(g.M.balance(s),0);
assert(coins.every(k=>walk(k.x,k.y)),'safe landing');
// An origin inside a wall still lands on reachable floor.
assert(g.M.drop(s,3,{x:1,y:1}).every(k=>walk(k.x,k.y)));
step(g,1);assert(g.M.coins(s).length>=7);

// Collect one, leave the rest for a revisit.
const home={x:s.pc.x,y:s.pc.y},put=p=>{s.pc.x=p.x;s.pc.y=p.y;};
const before=g.M.coins(s).length;
put(g.M.coins(s)[0]);step(g,.05);assert.equal(g.M.balance(s),0,'attraction takes a moment');
step(g,.3);const got=g.M.balance(s),left=g.M.coins(s);
assert(got>0&&left.length<before);
assert.equal(got+left.reduce((n,k)=>n+k.value,0),90,'each coin credited once');
step(g,.5);assert.equal(g.M.balance(s),got);
put(home);

const travel=find=>{
    g.run('s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=="npc");');
    const A=g.c.BMAdventureMode,portal=A.phaseStatus(s).portals.find(find);
    assert(portal&&portal.open,'open portal '+JSON.stringify(A.phaseStatus(s).portals));
    put({x:-99,y:-99});A.stepPhase(s); // releases the latch
    put(portal);assert(A.stepPhase(s),'travel');
    for(let i=0;i<200&&A.transitionActive(s);i++)A.tickTransition(s,1/60);
};
const from=s._bmAdventure.mapIndex,map=s.map;
travel(p=>p.kind!=='back');
assert.notEqual(s.map,map);assert.equal(g.M.balance(s),got,'balance crosses maps');
assert.equal(g.M.coins(s).length,0);
travel(p=>p.target===from);
assert.equal(s.map,map);
// Lyra may arrive next to a coin; whatever is left plus the balance still adds up.
assert.equal(g.M.balance(s)+g.M.coins(s).reduce((n,k)=>n+k.value,0),90,'coins persist, none reappear');
assert.equal(g.M.coins(s).length,left.length);

// New partida with the same seed, and Traditional.
g.run('BMAdventureMode.restart(s)');
assert.equal(g.M.balance(s),0);assert.equal(g.M.coins(s).length,0);
g.run('BMAdventureMode.returnToSelection(s)');
assert.equal(g.M.credit(s,5),false);assert.deepEqual([...g.M.drop(s,5,{x:64,y:64})],[]);

// Eight 16px frames, each drawn 1:1 and centred, in all four variants.
{
    const png=require('node:fs').readFileSync(path.resolve(__dirname,'../../assets/coin.png'));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[128,16]);
    g=game('');g.run('BMTestEnterDungeon(s)');const t=g.s,drawn=[];
    t.assets={img:()=>({width:128,height:16}),play:()=>{}};
    g.M.drop(t,66,{x:t.pc.x,y:t.pc.y});
    assert.deepEqual([...g.M.coins(t)].map(k=>k.kind),['platinum','gold','silver','copper']);
    t.ctx={save(){},restore(){},drawImage:(...a)=>drawn.push(a)};
    const seen=new Set();step(g,0);
    for(let i=0;i<60;i++){
        drawn.length=0;g.M.draw(t,false);g.M.draw(t,true);
        for(const [,sx,sy,sw,sh,x,y,w,h] of drawn){assert.deepEqual([sy,sw,sh,w,h],[0,16,16,16,16]);assert(sx%16===0&&sx<128&&Number.isInteger(x)&&Number.isInteger(y));seen.add(sx);}
        t.pc.x+=999;step(g,1/60);t.pc.x-=999;
    }
    assert.equal(seen.size,8,'all eight frames');
}
// Tint keeps alpha and black; the main gold tone becomes the tint without washing out.
const px=Uint8ClampedArray.from([0,0,0,255, 187,187,187,200, 250,180,20,255, 9,9,9,0]);
g.M.recolor(px,[172,180,196]);
assert.deepEqual([...px.slice(0,8)],[0,0,0,255,172,180,196,200]);
assert(px[10]>px[8]&&px[11]===255&&px[12]===9);
// A group collected together plays one coin sound; dropping plays none.
g=game('');g.run('BMTestEnterDungeon(s)');
{
    const t=g.s,played=[];
    t.assets={play:k=>played.push(k),audios:{coin:{duration:.235}},img:()=>null};
    const at={x:t.pc.x,y:t.pc.y};
    g.M.drop(t,87,at);assert.deepEqual(played,[],'silent drop');
    step(g,.7);assert.equal(g.M.balance(t),87);assert.deepEqual(played,['coin']);
    g.M.drop(t,1,at);step(g,.7);assert.deepEqual(played,['coin','coin'],'next pickup sounds again');
}
console.log('money: ok');
