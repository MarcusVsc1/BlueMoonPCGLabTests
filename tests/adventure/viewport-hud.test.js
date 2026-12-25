'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function test(root=path.resolve(__dirname,'../..'),oldRoot=null){
 let checks=0;const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;},ok=(a,msg)=>{assert(a,msg);checks++;};
 const V=require(path.join(root,'model/AdventureViewport.js'));
 const image={complete:true,naturalWidth:32,naturalHeight:32};
 function recorder(){const calls=[],stack=[];const c={calls,stack,globalAlpha:.75,shadowBlur:4,lineWidth:1};for(const name of ['fillRect','strokeRect','fillText','drawImage','rect','clip','beginPath','setTransform','arc','stroke','fill'])c[name]=(...a)=>calls.push([name,...a]);c.save=()=>{const {calls,stack,...p}=c;stack.push(p);};c.restore=()=>{assert(stack.length);Object.assign(c,stack.pop());};c.measureText=t=>({width:String(t).length*6});return c;}
 const skin={slot(c,a,r){c.calls.push(['slot',r.x,r.y,r.w,r.h]);},frame(){},texture(){return false;}};
 const environment={BMAdventureViewport:V,BMUIHUDRenderer:skin,BMAdventureMana:{snapshot:()=>({current:30,max:50})},BMAdventureAttributePreview:{value:()=>127,syncHealth:()=>({current:122})},BMAdventureStatusHUD:{drawPlayer(){}},BMAdventureProgression:{snapshot:()=>({level:6,xp:27,nextXp:451,gold:0})},BMAdventureUltimate:{snapshot:()=>({unlocked:false})},URLSearchParams};
 const sandbox=vm.createContext(environment);const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  vm.runInContext(read('utils/InventoryHUD.js'),sandbox);vm.runInContext(read('utils/AdventureHUD.js'),sandbox);const View=vm.runInContext('InventoryHUD',sandbox),HUD=sandbox.BMAdventureHUD;
  const {Inventory}=require(path.join(root,'model/Inventory.js'));
  const scene={_bmMode:'adventure',_bmAdventure:{stageIndex:4},stageIndex:4,w:860,h:640,pc:{x:288,y:192,vidas:122},map:{COLUMNS:18,LINES:12,SIZE:32},ctx:recorder(),assets:{img:()=>image},inventory:new Inventory()};
 eq(V.area(scene),{x:0,y:152,w:860,h:488});eq(V.bounds(scene),V.area(scene));eq(V.TOP,152);eq(V.BOTTOM,0);V.camera(scene);eq([scene.cameraX,scene.cameraY],[-142,-204]);eq([scene.pc.x-scene.cameraX,scene.pc.y-scene.cameraY],[430,396]);eq([scene.pc.x,scene.pc.y],[288,192]);
 // In large rooms the camera follows Lyra, with no hidden footer. Check all map edges.
 scene.map={COLUMNS:70,LINES:70,SIZE:32};for(const [x,y,cx,cy] of [[16,16,0,-152],[1000,1000,570,604],[2224,2224,1380,1600]]){scene.pc.x=x;scene.pc.y=y;V.camera(scene);eq([scene.cameraX,scene.cameraY],[cx,cy]);ok(scene.pc.y-scene.cameraY>=152&&scene.pc.y-scene.cameraY<640);}
 scene.ctx=recorder();let n=0;V.world(scene,()=>n++);eq(n,1);eq(scene.ctx.calls.find(a=>a[0]==='rect'),['rect',0,152,860,488]);eq(scene.ctx.stack.length,0);scene.ctx.calls.length=0;V.chrome(scene);eq(scene.ctx.calls.filter(a=>a[0]==='fillRect'),[['fillRect',0,0,860,152],['fillRect',0,151,860,1]]);eq(scene.ctx.stack.length,0);
 const l=V.consumableLayout(scene);eq([l.x,l.y,l.w,l.h,l.cx,l.cy],[760,68,56,56,788,96]);ok(l.clip.x>=scene.w-144);ok(l.y>=52&&l.y+l.h<152);eq(V.hudLayout({margin:20,barX:107},true),{margin:54,barX:141});
 for(const w of [576,860,1280])for(const h of [384,640,720]){const s={w,h},a=V.area(s),k=V.consumableLayout(s);eq(a.y+a.h,h);ok(k.x>=k.clip.x&&k.x+k.w<=k.clip.x+k.clip.w);ok(k.y>=52&&k.y+k.h<=a.y-28);}
 // Empty/preview/live must use exactly the same anchor; demo does not mutate inventory.
 scene.ctx=recorder();ok(HUD.draw(scene));eq(scene.ctx.calls.filter(a=>a[0]==='slot').at(-1),['slot',760,68,56,56]);ok(scene.ctx.calls.some(a=>a[0]==='fillText'&&a[1]==='—'&&a[2]===788&&a[3]===96));ok(HUD.setPreview(scene,'items'));scene.ctx=recorder();HUD.draw(scene);ok(scene.ctx.calls.some(a=>a[0]==='fillText'&&a[1]==='×3'&&a[2]===809&&a[3]===115.25));eq(scene.inventory.consumables.selected,null);
 // Resource panel geometry, centering, graph separation and debug label.
 const b=V.resourcePanel(scene);eq(b,{x:724,y:8,w:128,h:136});ok(b.x>716);eq(b.y+b.h,144);
 scene.ctx=recorder();HUD.draw(scene);const cs=scene.ctx.calls;ok(cs.some(a=>a[0]==='fillRect'&&a.slice(1).join(',')==='724,8,128,136'));ok(cs.some(a=>a[0]==='fillRect'&&a.slice(1).join(',')==='738,49,100,1'));
 const coin=cs.find(a=>a[0]==='drawImage'&&a[4]===16&&a[8]===16),gold=cs.find(a=>a[0]==='fillText'&&a[1]==='0');ok(coin&&gold);eq((gold[2]-6+coin[6]+8+9)/2,788);eq(gold[3],31);eq(coin[7]+8,31);
 scene.pc.atravessa=1;scene.ctx=recorder();HUD.draw(scene);ok(scene.ctx.calls.some(a=>a[0]==='fillText'&&a[1]==='NOCLIP ATIVO'&&a[2]===788&&a[3]===136));delete scene.pc.atravessa;
 for(const p of [{x:12,y:-113,size:22},{x:101,y:-113,size:22},{x:56,y:-66,size:48}]){const q=V.consumableIcon(l,p);ok(q.x-q.size/2>=l.clip.x&&q.x+q.size/2<=l.clip.x+l.clip.w);ok(q.y-q.size/2>=l.clip.y&&q.y+q.size/2<=l.clip.y+l.clip.h);}
  const list=scene.inventory.consumables;
  for(const imgX of [0,2,1])for(let count=0;count<imgX+2;count++)scene.inventory.add({imagem:'item',spriteSize:32,imgX,props:{stackId:imgX}});
  const nodes=[...list.nodes()];
  const inv=scene.inventoryHUD=new View(scene.inventory);inv.feedback(true);scene.ctx=recorder();HUD.draw(scene);eq(scene.ctx.calls.filter(a=>a[0]==='slot').at(-1),['slot',760,68,56,56]);ok(scene.ctx.calls.some(a=>a[0]==='strokeRect'&&a[1]===760.875&&a[2]===68.875&&a[3]===54.25));ok(scene.ctx.calls.some(a=>a[0]==='fillText'&&a[1]==='×2'&&a[2]===809&&a[3]===115.25));eq(scene.ctx.stack.length,0);eq(scene.ctx.globalAlpha,.75);
 for(const d of [1,-1,1]){ok(inv.select(d));for(const dt of [0,.025,.04,.085]){inv.update(dt);scene.ctx=recorder();inv.draw(scene);eq(scene.ctx.calls.find(a=>a[0]==='rect'),['rect',725,52,126,76]);eq(scene.ctx.calls.filter(a=>a[0]==='slot'),[['slot',760,68,56,56]]);eq(scene.ctx.stack.length,0);ok(scene.ctx.calls.filter(a=>a[0]==='drawImage').every(a=>a.slice(-4).every(Number.isFinite)));}}
 eq(scene.inventory.metrics.swaps,3);eq(list.selected,nodes[1]);inv.update(2);eq(inv.frame().length,1);eq(inv.flash,0);scene.ctx=recorder();inv.draw(scene);eq(scene.ctx.calls.filter(a=>a[0]==='drawImage').length,1);
 // Compare traditional rendering against original code when available.
 scene._bmMode='traditional';scene.stageIndex=0;eq(V.bounds(scene),{x:0,y:0,w:860,h:640});scene.ctx=recorder();inv.draw(scene);eq(scene.ctx.calls.filter(a=>a[0]==='slot'),[['slot',24,542,64,64]]);ok(!scene.ctx.calls.some(a=>a[0]==='clip'));eq(HUD.draw(scene),false);
 if(oldRoot){const origV=require(path.join(oldRoot,'model/AdventureViewport.js'));const old=vm.runInNewContext(fs.readFileSync(path.join(oldRoot,'utils/InventoryHUD.js'),'utf8')+'\nInventoryHUD;', {BMAdventureViewport:origV,BMUIHUDRenderer:skin});const before=new old(scene.inventory);before.reveal=1;before.feedback(true);inv.reveal=1;inv.feedback(true);scene.ctx=recorder();before.draw(scene);const original=scene.ctx.calls;scene.ctx=recorder();inv.draw(scene);eq(scene.ctx.calls,original);}
 return {passed:true,checks,scope:'production viewport, HUD and roulette modules; instrumented Canvas with simulated state, no browser'};
}
if(require.main===module)console.log(JSON.stringify(test(process.argv[2]?path.resolve(process.argv[2]):undefined,process.argv[3]?path.resolve(process.argv[3]):null)));module.exports={test};
