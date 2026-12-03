'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function unit(root=path.resolve(__dirname,'../..')){
 const src=fs.readFileSync(path.join(root,'utils/InventoryHUD.js'),'utf8');
 const sceneSrc=fs.readFileSync(path.join(root,'Scene.js'),'utf8');
 const start=sceneSrc.indexOf('Scene.prototype.desenharDialogo = function () {'),end=sceneSrc.indexOf('Scene.prototype.desenharMensagensPersistentes = function',start);
 assert(start>=0&&end>start);
 let frames=[];const icon={};const env={BMUIHUDRenderer:{slot(...a){frames.push(a);}}};
 const Inventory=vm.runInNewContext(src+'\nInventoryHUD;',env);
 function fake(width){const images=[],texts=[],stack=[];return {images,texts,stack,globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){this.globalAlpha=stack.pop();},measureText(t){assert.equal(t,'Lyra');return {width};},drawImage(...a){images.push(a);},fillText(...a){texts.push(a);},strokeRect(){}};}
 let cases=0;const assets={img:k=>{assert.equal(k,'object');return icon;}};
 for(const h of [384,640,768])for(const stageIndex of [0,1,3,4])for(const n of [0,1,3])for(const width of [34,50,72]){
  const adventure=stageIndex===4,c=fake(width),items=new Map(Array.from({length:n},(_,i)=>['item'+i,{spriteSize:32,imagem:'object',imgX:i}]));
  const inv=new Inventory({permanentItems:items,consumables:{selected:null}});
  const scene={ctx:c,assets,w:860,h,stageIndex,_bmMode:adventure?'adventure':'traditional',_bmAdventure:adventure?{stageIndex:4}:undefined,inventoryHUD:inv,dialogo:'Primeira linha_Segunda linha',mensagemOpacity:1,frameCounter:0};
  frames=[];inv.drawPermanents(scene);assert.equal(c.images.length,n);assert.equal(frames.length,adventure?n:0);
  c.images.forEach((a,i)=>{assert.deepEqual(a,[icon,32*i,0,32,32,38+width+30*i,h-149,24,24]);assert(a[6]+a[8]<h-105);});
  const S=function(){};vm.runInNewContext(sceneSrc.slice(start,end),{Scene:S,ctx:c});S.prototype.desenharDialogo.call(scene);
  assert.deepEqual(c.texts,[['Primeira linha',90,h-75],['Segunda linha',90,h-45]]);assert.equal(c.stack.length,0);
  c.texts.length=0;scene.dialogo='Adquirida Bota Antilava';scene.caution=true;scene.mensagemOpacity=.75;scene.frameCounter=180;scene._bmDialogStepPending=1/60;S.prototype.desenharDialogo.call(scene);
  assert.deepEqual(c.texts,[['Adquirida Bota Antilava',90,h-75]]);assert.equal(c.fillStyle,'rgba(255, 0, 0, 0.75)');assert.equal(scene.mensagemOpacity,stageIndex===0?.73:.75);
  cases++;
 }
 return {cases,classicPermanentCoordinates:true,classicDialogueCoordinates:true,noTextCompression:true,originalSpriteSource:true,fadePreserved:true,traditionalUnframed:true,adventureUnchanged:true};
}
if(require.main===module)console.log(JSON.stringify(unit(),null,2));module.exports={unit};
