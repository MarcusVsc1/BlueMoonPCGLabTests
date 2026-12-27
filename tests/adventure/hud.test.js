'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const HUD = require('../../utils/AdventureHUD');
const Attributes = require('../../model/AdventureAttributePreview');
const Character = require('../../utils/AdventureCharacterMenu');

function unit(root = path.resolve(__dirname, '../..')) {
    const portrait = {complete:true,naturalWidth:256,naturalHeight:266};
    const heart = {complete:true,naturalWidth:20,naturalHeight:17};
    const calls = [], stack = [];
    const ctx = { globalAlpha:.42, imageSmoothingEnabled:false, fillStyle:'old', shadowBlur:9,
        save(){stack.push({...this});}, restore(){Object.assign(this, stack.pop());},
        setTransform(...args){calls.push(['transform',...args]);},
        fillRect(...args){calls.push(['rect',this.fillStyle,...args]);},
        strokeRect(...args){calls.push(['stroke',this.strokeStyle,...args]);},
        fillText(...args){calls.push(['text',...args]);}, drawImage(...args){calls.push(['image',...args]);},
        beginPath(){},arc(...args){calls.push(['arc',...args]);},fill(){},stroke(){} };
    const scene = { _bmMode:'adventure', stageIndex:4, _bmAdventure:{stageIndex:4,attributePointsDemo:true}, w:860,h:640,ctx,
        assets:{img:key=>({[HUD.PORTRAIT]:portrait,heart})[key]}, pc:{vidas:7,mana:50,maxMana:50}, inventory:{consumables:{selected:null}}, globalCounter:1 };
    const render = () => {calls.length=0; assert.equal(HUD.draw(scene),true);assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,.42);assert.equal(ctx.imageSmoothingEnabled,false);assert.equal(ctx.shadowBlur,9);return calls;};
    const hasText = str=>calls.some(a=>a[0]==='text' && a[1]===str);
    const hpRect = ()=>calls.find(a=>a[0]==='rect'&&a[1]==='#38232b');
    const ultRect = ()=>calls.find(a=>a[0]==='rect'&&a[1]==='#30263e');
    const xpRect = ()=>calls.find(a=>a[0]==='rect'&&a[1]==='#25332e');
    const portraitCall=()=>calls.find(a=>a[0]==='image'&&a[1]===portrait);
    render();assert(hasText('LYRA'));assert(hasText('Nv. 1'));assert(hasText('85 / 105'));assert(hasText('50 / 50'));assert(hasText('XP 35 / 100'));assert(hasText('0'));assert(hasText('—'));assert(!ultRect());
    // Aumentos pelo menu devem alterar o número e o preenchimento, sem curar.
    const fillWidth=()=>calls.find(a=>a[0]==='rect'&&a[1]==='#ae3949')[4];
    const initialFill=fillWidth();
    let character=Character.open(scene);
    assert.equal(Character.action(scene,character,'confirm'),'decision');
    assert.equal(Character.action(scene,character,'confirm'),'decision');
    assert.equal(Character.action(scene,character,'back'),'close');
    render();assert(hasText('85 / 115'));assert.equal(HUD.snapshot(scene).maxHp,115);
    assert.equal(Attributes.value(scene,'hp'),115);assert.equal(fillWidth(),Math.round((HUD.layout.barW-4)*85/115));assert(fillWidth()<initialFill);
    assert(HUD.setPreview(scene,'locked'));render();assert(hasText('85 / 115'));assert(hasText('70%'));assert(hasText('Bloqueada'));
    character=Character.open(scene);assert.equal(character.initialValues.hp,115);
    Character.action(scene,character,'down');assert.equal(Character.action(scene,character,'confirm'),'decision');
    render();assert(hasText('85 / 115'));assert.equal(Attributes.snapshot(scene).points,0);
    character=Character.open(scene);Character.action(scene,character,'up');assert.equal(Character.action(scene,character,'confirm'),'decision');
    render();assert(hasText('85 / 105'));assert.equal(fillWidth(),initialFill);assert.equal(Attributes.snapshot(scene).points,3);
    assert(HUD.setPreview(scene,'base'));render();
    const initialPortrait=portraitCall().slice(2); assert(Math.abs(initialPortrait[2]/initialPortrait[3]-256/266)<1e-9);
    assert(hpRect()[2]===xpRect()[2] && hpRect()[4]===xpRect()[4]);
    for (const [name,label] of [['locked','70%'],['charged','100%'],['active','70%'],['ready','100%']]) {
        assert(HUD.setPreview(scene,name));render();assert(hasText(label));assert(hasText('125'));assert(hasText('×3'));assert(calls.some(a=>a[0]==='image'&&a[1]===heart));
        const [hp,u,xp]=[hpRect(),ultRect(),xpRect()];const mana=calls.find(a=>a[0]==='rect'&&a[1]==='#1b2d47');
        assert(mana&&hp&&u&&xp);assert.equal(hp[2],mana[2]);assert.equal(hp[2],xp[2]);assert.equal(hp[4],mana[4]);assert.equal(hp[4],xp[4]);assert(hp[3]<mana[3]&&mana[3]<xp[3]);
        assert.equal(u[2],HUD.layout.margin);assert.equal(u[3],19);assert.equal(u[5],HUD.layout.portraitH);assert(u[5]>u[4]);
        const fill=calls.find(a=>a[0]==='rect'&&a[1]===(name==='locked'||name==='charged'?'#75658e':'#a17ad9'));assert(fill);assert.equal(fill[3]+fill[5],u[3]+u[5]-2);assert.equal(fill[5],Math.round((u[5]-4)*HUD.profiles[name].energy/100));
        assert.equal(hasText('Bloqueada'),!HUD.profiles[name].acquired);
        assert.deepEqual(portraitCall().slice(2),[initialPortrait[0]+34,...initialPortrait.slice(1)]);assert.equal(hp[2],HUD.layout.barX+34);
    }
    assert.deepEqual(scene.pc,{vidas:7,mana:50,maxMana:50});assert.equal(scene.inventory.consumables.selected,null);assert.deepEqual([scene.w,scene.h],[860,640]);
    let inventoryDraws=0; scene.inventory.consumables.selected={};scene.inventoryHUD={draw(s){assert.equal(s,scene);inventoryDraws++;}};render();assert.equal(inventoryDraws,1);assert(!hasText('×3'));assert(!calls.some(a=>a[0]==='image'&&a[1]===heart));
    assert(Attributes.allocate(scene,'hp'));assert.equal(HUD.snapshot(scene).maxHp,110);
    scene._bmAdventure={stageIndex:4,attributePointsDemo:true};assert.deepEqual(HUD.snapshot(scene),{...HUD.profiles.base,maxHp:105});assert.equal(Attributes.snapshot(scene).points,3);assert(!HUD.setPreview(scene,'unknown'));
    scene._bmMode='traditional';calls.length=0;assert.equal(HUD.draw(scene),false);assert.equal(calls.length,0);assert(!HUD.setPreview(scene,'ready'));
    const png=fs.readFileSync(path.join(root,'assets/lyra_adventure_portrait.png'));assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),266);assert.equal(png[25],6);
    return {profiles:6,alignment:true,portraitRGBA:true,contextRestored:true,inventoryReuse:true,isolated:true,hpMenuSync:true};
}
function test(root) {
    const result=unit(root);
    const {createLoader}=require('../core/game-loader');
    const c=createLoader(root)(2026,12,true,"bmAdventureRoom=empty&bmAdventurePoints=demo");
    const native=vm.runInContext(`(()=>{
        const seen=[];const originalText=ctx.fillText, originalImage=ctx.drawImage;
        ctx.fillText=(text,...args)=>seen.push(['text',String(text)]);
        ctx.drawImage=(image,...args)=>seen.push(['image',image?.src]);
        function capture(){seen.length=0;cena1.desenharHUD();return seen.slice();}
        try {
            BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'traditional');
            for(let i=0;i<14;i++)BMGameOver.tick(cena1,.1);
            const traditional=capture();
            BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'adventure');
            for(let i=0;i<14;i++)BMGameOver.tick(cena1,.1);
            const initial=capture();
            const stateBefore=[cena1.pc.vidas,cena1.pc.mana,cena1.inventory.consumables.size];
            BMAdventureHUD.setPreview(cena1,'locked');const locked=capture();
            BMAdventureHUD.setPreview(cena1,'ready');const ready=capture();
            const stateAfter=[cena1.pc.vidas,cena1.pc.mana,cena1.inventory.consumables.size];
            const character=BMAdventureCharacterMenu.open(cena1);
            BMAdventureCharacterMenu.action(cena1,character,'confirm');
            BMAdventureCharacterMenu.action(cena1,character,'confirm');
            BMAdventureCharacterMenu.action(cena1,character,'back');
            const increased=capture();
            const unchanged=[cena1.pc.vidas,cena1.pc.mana,cena1.inventory.consumables.size];
            const viewport=[cena1.w,cena1.h,canvas.width,canvas.height];
            BMAdventureMode.restart(cena1);const reset=capture();
            BMAdventureMode.returnToSelection(cena1);const returned=capture();
            return {traditional,initial,locked,ready,increased,unchanged,reset,returned,stateBefore,stateAfter,viewport};
        } finally {ctx.fillText=originalText;ctx.drawImage=originalImage;}
    })()`,c);
    const has=(list,type,value)=>list.some(x=>x[0]===type&&x[1]===value);
    for(const list of [native.traditional,native.returned]){assert(has(list,'text','Lyra'));assert(!has(list,'text','LYRA'));assert(!has(list,'image','assets/lyra_adventure_portrait.png'));}
    for(const list of [native.initial,native.locked,native.ready,native.reset]){assert(has(list,'text','LYRA'));assert(has(list,'text','105 / 105'));assert(has(list,'text','50 / 50'));assert(has(list,'text','XP 0 / 100'));assert(has(list,'text','Nv. 1'));assert(has(list,'image','assets/lyra_adventure_portrait.png'));assert(!has(list,'text','Lyra'));}
    assert(has(native.increased,'text','115 / 115'));assert(has(native.increased,'text','50 / 50'));
    assert.deepEqual(Array.from(native.unchanged),Array.from(native.stateBefore,(v,i)=>i===0?v+10:v));
    assert(!has(native.initial,'text','Bloqueada'));assert(has(native.locked,'text','Bloqueada')&&has(native.locked,'text','70%'));assert(has(native.ready,'text','100%'));assert(!has(native.reset,'text','100%'));
    assert.deepEqual(Array.from(native.viewport),[860,640,860,640]);assert.deepEqual(Array.from(native.stateBefore),Array.from(native.stateAfter));
    return {...result,nativeTransitions:true,nativeViewport:true,nativeAsset:true,nativeHpMenuSync:true};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(path.resolve(__dirname,'../..')),null,2));
module.exports={unit,test};
