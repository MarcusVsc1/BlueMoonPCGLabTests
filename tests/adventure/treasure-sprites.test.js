'use strict';
// 15E.1: category sprites for equipment and skill rewards; the float is drawing-only.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const files={treasureSword:'espada',treasureBody:'tronco',treasureBoots:'botas',treasureBracelet:'bracelete',treasureGrimoire:'grimorio'};
const loaded=fs.readFileSync(path.join(root,'utils/AssetsInitializer.js'),'utf8');
for(const [name,file] of Object.entries(files)){
    assert(loaded.includes(`loadImage("${name}", "assets/${file}.png")`),name+' not loaded');
    const png=fs.readFileSync(path.join(root,'assets',file+'.png'));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]],[24,24,6],file+' must be 24x24 RGBA');
}
const context=require('../core/game-loader').createLoader(root)(2026,12,true,'bmAdventureRoom=empty');
context.assert=assert;
vm.runInContext(`(()=>{
    const s=cena1;BMAdventureMode.start(s);
    const drawn=[],text=[],assets={img:n=>n},ctx={save(){},restore(){},drawImage:(i,x,y,w,h)=>drawn.push({i,x,y,w,h}),fillText:t=>text.push(t),
        fillRect(){throw Error('placeholder square')},strokeRect(){throw Error('placeholder square')}};
    const scene={assets,cameraX:0,cameraY:0},now=Date.now,at=t=>{Date.now=()=>t;};
    try{
        const names={sword:'treasureSword',body:'treasureBody',boots:'treasureBoots',bracelet:'treasureBracelet'};
        for(const [slot,name] of Object.entries(names))for(const label of ['A','B']){
            const pos={x:100,y:200};drawn.length=0;at(0);BMAdventureEquipmentMenu.drawOffer(scene,ctx,pos,slot,label);
            assert.deepEqual(drawn,[{i:name,x:82,y:182,w:36,h:36}],slot);
            assert.deepEqual(pos,{x:100,y:200});
        }
        // Same curve as the lava boots: 3.8*sin(.005t).
        const peak=Math.PI/2/.005;
        drawn.length=0;at(peak);BMAdventureSkillChoiceMenu.drawMarker(ctx,scene,100,200);
        assert.equal(drawn[0].i,'treasureGrimoire');assert(Math.abs(drawn[0].y-185.8)<1e-9&&drawn[0].x===82,'no float');
        drawn.length=0;BMAdventureSkillChoiceMenu.drawMarker(ctx,scene,100,200,true);assert.equal(drawn[0].y,182,'floats inside chest');
        drawn.length=0;BMAdventureEquipmentMenu.drawOffer(scene,ctx,{x:100,y:200,still:true},'body');assert.equal(drawn[0].y,182);
        assert.equal(bmFloatOffset(),3.8);
        // Category sprite for every Boots item, anti-lava included; no captions.
        assert.deepEqual(text,[],'caption drawn');
        const seen=[],paint=bmDesenharTesouro;
        bmDesenharTesouro=(c,a,name)=>seen.push(name);
        try{BMAdventureEquipmentMenu.drawOffer(scene,ctx,{x:100,y:200},'boots');assert.deepEqual(seen,['treasureBoots']);}finally{bmDesenharTesouro=paint;}
    }finally{Date.now=now;}
})()`,context);
console.log('ok');
