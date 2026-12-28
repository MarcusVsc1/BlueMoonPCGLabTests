'use strict';
// 15E.2B: exclusive combat drops, monetary values per phase and real deaths in a normal partida.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const C=require('../../model/AdventureCombat'),M=require('../../model/AdventureMoney');
const {createLoader}=require('../core/game-loader');

const common={props:{tipo:'npc'}},variant={props:{tipo:'npc'},_bmAdventureVariantClassification:'common',_bmAdventureVariantReward:{classification:'common',heartChance:.28}};
const elite={props:{tipo:'npc'},_bmAdventureVariantClassification:'elite',_bmAdventureVariantReward:{classification:'elite',heartChance:.28}};
const count=enemy=>{const n={};for(let i=0;i<10000;i++){const k=C.lootKind((i+.5)/10000,enemy)??'none';n[k]=(n[k]??0)+1;}return n;};
assert.deepEqual(count(common),{heart:1800,money:4000,none:4200});
assert.deepEqual(count(variant),{heart:2800,money:4000,none:3200});
assert.deepEqual(count(elite),{money:10000});
// 15K.4A.2: one extra roll, 20% / 20% / 60%, exact at the limits.
{const n={};for(let i=0;i<10000;i++){const k=C.elitePotion((i+.5)/10000)??'none';n[k]=(n[k]??0)+1;}assert.deepEqual(n,{'hp-potion':2000,'mana-potion':2000,none:6000});}
assert.deepEqual([0,.1999,.2,.3999,.4,.9999].map(C.elitePotion),['hp-potion','hp-potion','mana-potion','mana-potion',null,null]);
for(const u of [-.1,1,NaN])assert.throws(()=>C.elitePotion(u),RangeError);
assert.deepEqual([M.rollValue('elite',1,0),M.rollValue('elite',1,1-2**-32)],[15,30]);
for(const [phase,c,e] of [[1,[1,3],[15,30]],[3,[2,5],[23,47]],[6,[3,9],[46,92]],[9,[6,18],[89,179]]])
    for(const [rank,[min,max]] of [['common',c],['elite',e]]){
        assert.deepEqual(M.valueRange(rank,phase),[min,max],`F${phase} ${rank}`);
        const seen=new Set();for(let i=0;i<1000;i++)seen.add(M.rollValue(rank,phase,(i+.5)/1000));
        assert.deepEqual([...seen],Array.from({length:max-min+1},(_,i)=>min+i),'uniform over the whole range');
    }

// Real partida, no money demo.
const loader=createLoader(path.resolve(__dirname,'../..'),{preparation:'current'});
const c=loader(9,12,false,'bmAdventurePlanning=sync&bmAdventureDifficulty=3&bmAdventureBudget=tactical');
const run=code=>vm.runInContext(code,c);
run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
const s=c.s,Money=c.BMAdventureMoney,Combat=c.BMAdventureCombat;
assert(!run('location.search').includes('bmAdventureMoney'));
assert(s.spritesE.length>2);
const template=s.spritesE[0];
const victim=extra=>Object.assign(Object.create(template),{vidas:0,x:s.pc.x,y:s.pc.y,props:{...template.props},_bmAdventureVariantReward:null,_bmAdventureVariantClassification:undefined,drop:null,...extra});
const flush=()=>{for(const event of [...s.estagio.eventos])for(let i=0;i<60;i++)event();};
const pickups=()=>s.estagio.sprites.filter(e=>e._bmAdventureLoot);
// Kill until every outcome of each rank happened; coins and potions must match the roll.
for(const [rank,extra,wanted] of [['common',{},['heart','money','none']],['elite',{_bmAdventureVariantClassification:'elite'},['money','hp-potion','mana-potion']]]){
    const missing=new Set(wanted),isElite=rank==='elite';
    for(let i=0;i<500&&missing.size;i++){
        const e=victim(extra),coins=Money.coins(s).length,items=pickups().length,money=Money.balance(s);
        assert(s.bmResolveEnemyDeath(e));assert.equal(s.bmResolveEnemyDeath(e),false,'one resolution');
        const kind=s.estagio.eventos.length;flush();
        const fresh=Money.coins(s).slice(coins),added=pickups().slice(items);
        if(isElite){assert(fresh.length,'elite always pays');assert(added.length<=1,'one potion at most');if(added.length)assert(['hp-potion','mana-potion'].includes(added[0].props.consumableId));}
        else assert(!(fresh.length&&added.length),'exclusive');assert.equal(Money.balance(s),money,'no direct credit');
        if(fresh.length){
            const value=fresh.reduce((n,k)=>n+k.value,0),[min,max]=Money.valueRange(rank,1);
            assert(value>=min&&value<=max,`${rank} value ${value}`);assert.equal(fresh.length,[...Money.decompose(value)].length);
            if(!added.length)missing.delete('money');
        }
        if(added.length){
            assert.equal(added.length,1);const got=added[0].props.consumableId??added[0].props.modelo;
            assert(wanted.includes(got),got);assert.notEqual(got,'manaHeart');missing.delete(got);
        }else if(!fresh.length){assert.equal(kind,0);missing.delete('none');}
    }
    assert.equal(missing.size,0,rank+' outcomes '+[...missing]);
}
// Summons never drop.
{const before=[Money.coins(s).length,pickups().length];
 for(let i=0;i<30;i++)s.bmResolveEnemyDeath(victim({props:{...template.props,summoned:true},_bmAdventureVariantClassification:'elite'}));
 flush();assert.deepEqual([Money.coins(s).length,pickups().length],before);}
// A skeleton that will rise again rolls nothing until the definitive death, then exactly once.
{const e=victim({_bmSkeletonPending:true,_bmAdventureVariantClassification:'elite'}),before=s.estagio.eventos.length;
 s.bmResolveEnemyDeath(e);assert.equal(s.estagio.eventos.length,before,'temporary fall');
 s.toRemove.length=0;e._bmSkeletonPending=false;s.bmResolveEnemyDeath(e);assert.equal(s.estagio.eventos.length,before+1);
 s.toRemove.length=0;assert.equal(Combat.queueLoot(s,e),null,'no second reward');flush();}
// Coins are credited only when collected.
const total=Money.coins(s).reduce((n,k)=>n+k.value,0),start=Money.balance(s);
assert(total>0);
for(let i=0;i<600&&Money.coins(s).length;i++){const k=Money.coins(s)[0];s.pc.x=k.x;s.pc.y=k.y;Money.update(s,1/60);}
assert.equal(Money.balance(s),start+total);
// Traditional keeps its own drop path.
run('BMAdventureMode.returnToSelection(s)');
assert.equal(Combat.queueLoot(s,{vidas:0,x:0,y:0,props:{tipo:'npc'}}),null);
console.log('combat economy: ok');
