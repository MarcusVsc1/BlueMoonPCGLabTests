'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const model=require('../../model/AdventureEquipment'),mana=require('../../model/AdventureMana'),menu=require('../../utils/AdventureEquipmentMenu');
function unit(){
 // The four fixed offers exist only on request; the normal flow has none.
 assert.equal((globalThis.location=undefined,model.available({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4}}).length),0);
 globalThis.location={search:'?bmAdventureEquipment=demo'};
 const calls=[],stack=[];const ctx={globalAlpha:.4,save(){stack.push({...this});},restore(){Object.assign(this,stack.pop());},setTransform(){},translate(){},scale(){},fillRect(){},strokeRect(){},fillText(s){calls.push([String(s),this.fillStyle]);},drawImage(){}};
 const scene={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4},pc:{x:288,y:192,vidas:7},w:860,h:640,cameraX:-142,cameraY:-128,ctx,assets:{img:()=>null}};
 mana.initialize(scene.pc);assert.equal(mana.cost(scene),5);assert.deepEqual(mana.snapshot(scene),{max:50,current:50});assert.equal(mana.cost({_bmMode:'traditional'}),1);scene.pc.mana=3;assert.equal(mana.restore(scene,5),5);assert.equal(mana.restore(scene,100),42);assert.equal(mana.restore(scene,-1),0);
 assert.equal(model.snapshot(scene).length,1);assert.equal(model.available(scene).length,4);assert.equal(model.nearby(scene),null);const offer=model.available(scene)[0];scene.pc.x=offer.x;scene.pc.y=offer.y;assert.equal(model.nearby(scene),offer);
 let m=menu.open(scene,offer);assert.equal(m.choice,0);assert.equal(model.nearby(scene),null);const cmp=model.compare(scene,offer);assert.equal(cmp.changes.find(d=>d.id==='physicalAttack').delta,4);assert.equal(cmp.changes.find(d=>d.id==='attackSpeed').delta,5);assert(menu.draw(scene,m));assert(calls.some(([s,c])=>s==='+4'&&c==='#95cba7'));assert(calls.some(([s,c])=>s==='+5 p.p.'&&c==='#95cba7'));assert.equal(ctx.globalAlpha,.4);assert.equal(stack.length,0);
 assert.equal(menu.action(scene,m,'confirm'),'close');assert.equal(model.snapshot(scene)[0].id,'sword-iron');assert.equal(model.available(scene).length,4);assert.equal(model.nearby(scene),null);scene.pc.x=288;assert.equal(model.nearby(scene),null);scene.pc.x=offer.x;assert.equal(model.nearby(scene),offer);m=menu.open(scene,offer);assert.equal(menu.action(scene,m,'right'),'cursor');assert.equal(menu.action(scene,m,'back'),'close');assert.equal(model.snapshot(scene)[0].id,'sword-iron');
 for(const o of [...model.available(scene)]){m=menu.open(scene,o);assert.equal(menu.action(scene,m,'right'),'cursor');assert.equal(menu.action(scene,m,'confirm'),'close');assert.equal(model.snapshot(scene).find(i=>i.slot===o.item.slot),o.item);assert(!model.replace(scene,o));}
 assert.equal(model.available(scene).length,0);assert.equal(model.snapshot(scene).length,4);assert.equal(scene.pc.vidas,7);assert.equal(scene.pc.mana,50);assert.equal(model.available({...scene,_bmAdventure:{stageIndex:4}}).length,4);assert.equal(model.snapshot({...scene,_bmAdventure:{stageIndex:4}})[0].id,'sword-iron');scene._bmMode='traditional';assert.deepEqual(model.snapshot(scene),[]);assert.equal(mana.restore(scene,5),0);assert.equal(model.nearby(scene),null);
 return {slots:4,offers:4,comparison:true,replace:true,keep:true,cancel:true,debounce:true,runReset:true,mana:true,contextRestored:true};
}
function test(root=path.resolve(__dirname,'../..')){
 const result=unit();const {createLoader}=require('../core/game-loader');const c=createLoader(root)(2026,12,true,"bmAdventureRoom=empty&bmAdventureEquipment=demo&bmAdventureIntro=0");
 const n=vm.runInContext(`(()=>{
 const pad={index:0,id:'Test Standard Controller',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[pad];
 const seen=[];const old=ctx.fillText;ctx.fillText=(s,...a)=>seen.push(String(s));
 function tick(n=1){for(let i=0;i<n;i++)BMGameOver.tick(cena1,.1);}
 function press(i){pad.buttons[i]={pressed:true,value:1};tick();pad.buttons[i]={pressed:false,value:0};tick();}
 function cast(){cena1.pc.spCD=0;cena1.pc.globalCD=0;cena1.pc.charStop=0;input.comandos.espada.valor=0;input.comandos.fireball.valor=1;cena1.pc.comportar();input.comandos.fireball.valor=0;}
 try{
 BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'adventure');tick(25);
 const start=[cena1.pc.mana,cena1.pc.maxMana];const fire=[];for(let i=0;i<11;i++){cast();fire.push(cena1.pc.mana);}const shots=cena1.spritesT.filter(s=>s.props.modelo==='fireball').length;
 tick(5);const noRegen=cena1.pc.mana;BMAdventureMode.restart(cena1);tick(5);
 const o=BMAdventureEquipment.available(cena1)[0];cena1.pc.x=o.x;cena1.pc.y=o.y;seen.length=0;tick(2);const offerShown=seen.includes('EQUIPAMENTO ENCONTRADO');const frozen=cena1.globalCounter;tick(5);const froze=cena1.globalCounter===frozen;
 press(0);tick(3);const kept=BMAdventureEquipment.snapshot(cena1)[0].id;const notReopened=!BMGameOver.pauseActive();
 cena1.pc.x=288;cena1.pc.y=192;tick(2);cena1.pc.x=o.x;cena1.pc.y=o.y;tick(2);press(15);press(0);tick(3);const replaced=BMAdventureEquipment.snapshot(cena1)[0].id;const remaining=BMAdventureEquipment.available(cena1).length;
 const finalMana=cena1.pc.mana;const totals=BMAdventureAttributePreview.snapshot(cena1);const hudHp=BMAdventureHUD.snapshot(cena1).maxHp;BMAdventureMode.restart(cena1);const reset=BMAdventureEquipment.snapshot(cena1)[0].id;BMAdventureMode.returnToSelection(cena1);const legacyCost=BMAdventureMana.cost(cena1);return {start,fire,shots,noRegen,offerShown,froze,kept,notReopened,replaced,remaining,finalMana,totals,hudHp,reset,legacyCost,viewport:[cena1.w,cena1.h]};
 }finally{ctx.fillText=old;}
 })()`,c);
 assert.deepEqual(Array.from(n.start),[50,50]);assert.deepEqual(Array.from(n.fire),[45,40,35,30,25,20,15,10,5,0,0]);assert.equal(n.shots,10);assert.equal(n.noRegen,0);assert(n.offerShown);assert(n.froze);assert.equal(n.kept,'sword-iron');assert(n.notReopened);assert.equal(n.replaced,'sword-lunar');assert.equal(n.remaining,3);assert.equal(n.finalMana,50);assert.equal(n.totals.attributes.find(a=>a.id==='physicalAttack').value,33);assert.equal(n.totals.attributes.find(a=>a.id==='attackSpeed').value,105);assert.equal(n.hudHp,105);assert.equal(n.reset,'sword-iron');assert.equal(n.legacyCost,1);assert.deepEqual(Array.from(n.viewport),[860,640]);return {...result,native:true};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
