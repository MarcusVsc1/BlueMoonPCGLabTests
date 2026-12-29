'use strict';
// 15G.2: per-species XP, 200% elite XP and incremental HP recovery from progression only.
const assert=require('node:assert/strict');
const P=require('../../model/AdventureProgression'),B=require('../../model/AdventureEnemyBudget'),C=require('../../model/AdventureCombat'),A=require('../../model/AdventureAttributePreview'),E=require('../../model/AdventureEquipment'),S=require('../../model/AdventureSkills');
globalThis.location={search:'?bmAdventureEquipment=demo'}; // fixed offers are debug-only test data
const make=()=>{const s={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4},pc:{vidas:7,maxVidas:7,mana:50,maxMana:50,x:100,y:100},spritesE:[],toRemove:[]};C.initialize(s);return s;};
const hp=s=>[s.pc.vidas,s.pc.maxVidas];

// XP: base per species, native difficulty rounding, elite applied once.
const base={morcego:40,diabinho:40,caveira:50,ogro:60,escudeiro:40,necromante:60};
for(const [kind,xp] of Object.entries(base))for(let d=1;d<=5;d++){
    const value=B.stats(kind,d).xp,enemy={props:{tipo:'npc'},_bmAdventureXP:value};
    assert.equal(value,Math.round(xp*(1+.05*(d-1))),kind+' D'+d);
    assert.equal(P.rewardFor(enemy),value);
    const elite={...enemy,_bmAdventureVariantClassification:'elite'};
    assert.equal(P.rewardFor(elite),2*value);
    assert.equal(P.rewardFor({...elite,_bmAdventureVariantReward:{classification:'elite',xp:999}}),2*value,'never stacked');
    assert.equal(P.rewardFor({...elite,props:{tipo:'npc',summoned:true}}),0);
}

// Level up: the HP already lost stays the same.
for(const [before,after] of [[105,110],[70,75],[3,8]]){const s=make();s.pc.vidas=before;s.pc.mana=12;P.grant(s,100);assert.deepEqual(hp(s),[after,110]);assert.equal(s.pc.mana,12);}
let s=make();s.pc.vidas=70;P.grant(s,100);for(let i=0;i<3;i++)assert(A.allocate(s,'hp'));assert.deepEqual(hp(s),[90,125]);
s=make();s.pc.vidas=70;s.pc.mana=12;P.grant(s,100+140+202);assert.equal(P.snapshot(s).level,4);assert.deepEqual(hp(s),[85,120]);assert.equal(s.pc.mana,12);
assert(A.allocate(s,'hp'));assert.deepEqual(hp(s),[90,125]);assert(A.allocate(s,'physicalAttack'));assert.deepEqual(hp(s),[90,125]);

// Nothing else heals: recalculation, repeated initialization (new map) and equipment. Vitalidade fills only what it adds.
for(let i=0;i<100;i++){A.snapshot(s);A.project(s);A.syncHealth(s);C.initialize(s);}assert.deepEqual(hp(s),[90,125]);
assert(S.acquire(s,'vitality'));assert.deepEqual(hp(s),[100,135]);
assert(E.replace(s,E.available(s).find(o=>o.item.slot==='body')));assert.equal(s.pc.vidas,100);assert(s.pc.maxVidas>135);
// Modified maximum: a level up adds exactly the effective gain.
let max=s.pc.maxVidas;P.grant(s,P.required(4));assert.equal(s.pc.vidas,100+s.pc.maxVidas-max);assert(s.pc.maxVidas>max);assert.equal(s.pc.mana,12);

// Dead Lyra is not resurrected; a new game starts over; Traditional is untouched.
s=make();P.grant(s,100);s.pc.vidas=0;assert(!A.allocate(s,'hp'));assert.equal(P.grant(s,500),null);assert.equal(s.pc.vidas,0);
s._bmAdventure={stageIndex:4};C.initialize(s);assert.deepEqual(hp(s),[105,105]);assert.equal(P.snapshot(s).totalXp,0);
s._bmMode='traditional';s.pc.vidas=3;assert.equal(P.grant(s,500),null);assert.equal(A.syncHealth(s,1),null);assert.equal(s.pc.vidas,3);
console.log('xp balance: ok');
