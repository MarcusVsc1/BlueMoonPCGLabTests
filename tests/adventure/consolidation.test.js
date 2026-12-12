'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const Combat=require('../../model/AdventureCombat'),Mana=require('../../model/AdventureMana'),A=require('../../model/AdventureAttributePreview');
const rootDefault=path.resolve(__dirname,'../..');
const makeScene=()=>({_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},pc:{vidas:7,maxVidas:7,mana:50,maxMana:50}});
function unit(root=rootDefault){
 const read=n=>fs.readFileSync(path.join(root,n),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
 const src=read('index.html'),sceneSrc=read('Scene.js'),go=read('GameOver.js');
 const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,'Trecho de teste ausente: '+a);return s.slice(i,j);};
 // Parse the actual inline JavaScript, including the patched input handler.
 const inline=src.match(/<script>\s*([\s\S]*?)<\/script>/);assert(inline);new vm.Script(inline[1]);
 // Execute the actual casting branch, including insufficient mana, not a duplicate.
 const castCode=slice(src,"if (input.comandos['fireball'].valor == 1 && this.spCD <= 0 && this.globalCD <= 0","\n\n                }\n            }\n        }");
 let shots=0;const c=vm.createContext({BMAdventureCombat:Combat,BMAdventureMana:Mana,input:{comandos:{fireball:{valor:1}}},Sprite:function(o){Object.assign(this,o);},desenhaTiro(){},moverTiro(){},alinharOrigemFireball(){},assetsMng:{play(){}}});
 const s=makeScene();s.adicionar=()=>shots++;s.pc.scene=s;
 const cast=(m)=>{Object.assign(s.pc,{mana:m,spCD:0,globalCD:0,charStop:0});c.player=s.pc;vm.runInContext('(function(){'+castCode+'}).call(player)',c);return [s.pc.mana,s.pc.spCD,s.pc.globalCD,s.pc.charStop];};
 assert.deepEqual(cast(4),[4,0,0,0]);assert.equal(shots,0);assert.deepEqual(cast(5),[0,2,.2,.3]);assert.equal(shots,1);
 // Exercise the real isolation predicate in the actual casting branch.
 const isolation=require('../../model/AdventurePuzzleCombatIsolation');
 const map={SIZE:32};s.map=map;s.pc.x=112;s.pc.y=144;
 isolation.register(map,{rect:{x:3,y:3,w:5,h:5},door:{x:2,y:4},outside:{x:1,y:4}});
 c.BMAdventurePuzzleCombatIsolation=isolation;
 assert(isolation.inside(s));assert.deepEqual(cast(5),[5,0,0,0]);assert.equal(shots,1);
 s.pc.x=48;assert(!isolation.inside(s));assert.deepEqual(cast(5),[0,2,.2,.3]);assert.equal(shots,2);
 isolation.complete(map);delete c.BMAdventurePuzzleCombatIsolation;delete s.map;
 s._bmMode='traditional';assert.deepEqual(cast(0),[0,0,.2,.3]);assert.deepEqual(cast(1),[0,2,.2,.3]);assert.equal(shots,3);
 // Execute actual pickup dispatch in Scene.checaColisao.
 const recovery=slice(sceneSrc,'if (BMAdventureMana.active(this)) {\n                // A mana já é real.','\n            var idx = this.estagio.sprites.indexOf(this.spritesPoder[i]);');
 const recover=(scene,kind)=>{scene.spritesPoder=[{props:{modelo:kind}}];c.scene=scene;vm.runInContext('(function(){var i=0;'+recovery+'}).call(scene)',c);};
 const q=makeScene();q.pc.mana=40;recover(q,'manaHeart');assert.equal(q.pc.mana,45);recover(q,'manaHeart');assert.equal(q.pc.mana,50);recover(q,'manaHeart');assert.equal(q.pc.mana,50);q.pc.mana=40;recover(q,'mana');assert.equal(q.pc.mana,50);q.pc.vidas=3;recover(q,'heart');assert.equal(q.pc.vidas,4);recover(q,'hp');assert.equal(q.pc.vidas,7);
 q._bmMode='traditional';q.pc.mana=2;recover(q,'manaHeart');assert.equal(q.pc.mana,3);recover(q,'mana');assert.equal(q.pc.mana,5);
 // Verify both item-switch conditions refer to Adventure, without modifying pause gating.
 assert(src.includes('(scene.stageIndex===0||scene.stageIndex===3||BMAdventureMode.active(scene))&&!scene.paused'));
 assert(read('utils/InventoryHUD.js').includes("(typeof BMAdventureMode!=='undefined'&&BMAdventureMode.active(scene))) && !scene.paused"));
 // Execute the actual Game Over action dispatcher and restart with isolated dependencies.
 let routed=null,played=0;const gs=vm.createContext({BMAdventureMode:{restart(s){routed='restart';s.stageIndex=4;s.pc.vidas=7;},returnToSelection(s){routed='leave';s.stageIndex=1;}},neutralize(){},stopAudio(){},playAudio(){played++;},openTitle(){routed+=':title';},playCursor(){},playDecision(){},copySeed(){throw Error('Adventure has no seed');},console,menu:null,resumeBlocked:false,entryFade:null});
 vm.runInContext(slice(go,'function restart(scene,retry)','    addEventListener(\'keydown\''),gs);
 const theme={src:'assets/gameover.ogg',loop:false,volume:0,pause(){},removeAttribute(k){this[k]='';}};
 function route(choice,action='confirm'){gs.scene=makeScene();gs.scene.pc.vidas=0;gs.scene.stageIndex=2;gs.menu={adventure:true,armed:true,elapsed:2,choice,stats:{},theme,volume:.7,previousTheme:{src:'assets/theme.ogg',loop:true,wasPlaying:true}};vm.runInContext(`action(scene,${JSON.stringify(action)});restart(scene,menu.exit.retry)`,gs);assert.equal(gs.menu,null);}
 route(0);assert.equal(routed,'restart');assert.equal(played,1);assert.equal(theme.src,'assets/theme.ogg');assert.equal(gs.scene.pc.vidas,7);route(1);assert.equal(routed,'leave:title');assert.equal(gs.scene.stageIndex,1);
 assert.deepEqual(A.snapshot(makeScene()).attributes.map(a=>a.value),[105,29,23,15,50,110,120,5]);
 return {emptyManaNoStun:true,castCost:true,traditionalCast:true,pickups:true,inventoryGates:true,gameOverDispatch:true,initialStats:true,inlineParsed:true,puzzleMagicGate:true};
}
function test(root=rootDefault){
 const result=unit(root),{createLoader}=require('../core/game-loader');const c=createLoader(root)(2026,12,true,"bmAdventureRoom=empty&bmAdventurePoints=demo");
 const native=vm.runInContext(`(()=>{
  const pad={index:0,id:'Test Standard Controller',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[pad];
  const seen=[],old=ctx.fillText;ctx.fillText=(s,...a)=>seen.push(String(s));
  const tick=(n=1)=>{for(let i=0;i<n;i++)BMGameOver.tick(cena1,.1);};
  const press=i=>{pad.buttons[i]={pressed:true,value:1};tick();pad.buttons[i]={pressed:false,value:0};tick();};
  const pickup=kind=>{const o=gerenciador.criarPoder(kind,Math.floor(cena1.pc.x/32),Math.floor(cena1.pc.y/32));o.x=cena1.pc.x;o.y=cena1.pc.y;cena1.estagio.sprites.push(o);cena1.adicionar(o);cena1.checaColisao(1/60);cena1.removeSprites();};
  try{
   BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'adventure');tick(25);
   const initial=BMAdventureHUD.snapshot(cena1).maxHp;BMAdventureAttributePreview.allocate(cena1,'hp');const allocated=BMAdventureHUD.snapshot(cena1).maxHp;
   const body=BMAdventureEquipment.available(cena1).find(o=>o.item.slot==='body');BMAdventureEquipment.replace(cena1,body);const equipped=BMAdventureHUD.snapshot(cena1).maxHp;
   cena1.pc.mana=40;pickup('manaHeart');const partial=cena1.pc.mana;pickup('mana');const full=cena1.pc.mana;
   cena1.pc.mana=4;cena1.pc.spCD=cena1.pc.globalCD=cena1.pc.charStop=0;input.comandos.fireball.valor=1;cena1.pc.comportar();input.comandos.fireball.valor=0;const rejected=[cena1.pc.mana,cena1.pc.globalCD,cena1.pc.charStop];
   const inv=cena1.inventory;inv.add({props:{stackId:'test-1'}});inv.add({props:{stackId:'test-2'}});const oldSelected=inv.consumables.selected;bmUpdateGamepadActions(cena1,input,0);input.comandos.itemProximo.valor=1;bmUpdateGamepadActions(cena1,input,0);input.comandos.itemProximo.valor=0;bmUpdateGamepadActions(cena1,input,0);const switched=inv.consumables.selected!==oldSelected;
   cena1.pc.vidas=0;seen.length=0;tick(50);const deathMenu=seen.some(s=>s.includes('Reiniciar sala experimental'));press(0);tick(20);const retry={stage:cena1.stageIndex,mode:cena1._bmMode,health:cena1.pc.vidas,mana:cena1.pc.mana,points:BMAdventureAttributePreview.snapshot(cena1)?.points,gear:BMAdventureEquipment.snapshot(cena1)[1]?.id};
   cena1.pc.vidas=0;tick(50);press(13);press(0);tick(20);const leave={stage:cena1.stageIndex,title:BMGameOver.titleActive(),mode:cena1._bmMode};
   return {initial,allocated,equipped,partial,full,rejected,switched,deathMenu,retry,leave,viewport:[cena1.w,cena1.h]};
  }finally{ctx.fillText=old;}
 })()`,c,{timeout:120000});
 assert.deepEqual(JSON.parse(JSON.stringify(native)),{initial:105,allocated:110,equipped:107,partial:50,full:50,rejected:[4,0,0],switched:true,deathMenu:true,retry:{stage:4,mode:'adventure',health:105,mana:50,points:3,gear:'body-start'},leave:{stage:1,title:true,mode:'selection'},viewport:[860,640]});
 return {...result,native:true};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));module.exports={unit,test};
