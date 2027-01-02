/* BM_FLAMES_V1 — the flaming blade on screen: fire on Lyra's sword while a blow lasts and on whoever has applications of it. It only looks at
 * the fight. Whatever fails here turns the fire off and nothing else: the sword keeps its native drawing and the burn its damage. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureFlames=api;})(globalThis,function(root){'use strict';
const LOOK=[null,'C','C','B'],BURN='D'; // approved looks of AdventureFlameArt, at the moderate strength
let fx=null,off=false,map=null,lit=new WeakSet(),seeds=new WeakMap(),count=0;
const safe=f=>{if(off)return;try{return f(fx??=root.BMAdventureFlameArt.create({}));}catch(e){off=true;console.warn('Fogo da Lâmina flamejante desligado:',e);}};
const seed=e=>{if(!seeds.has(e))seeds.set(e,++count*7);return seeds.get(e);};
const level=s=>root.BMAdventureSkills.snapshot(s).find(d=>d.id==='flame-blade')?.level??0;
// One small job for each frame of the page, since the loading screen: no blow and no map pays for the preparation.
let ready=false;function warm(){if(!ready&&!off)ready=safe(f=>!f.warm())??true;}
/* After the movement and the hits of the step, before its drawing. */
function step(s,dt){safe(f=>{if(map!==s.map){map=s.map;f.clear();}const n=root.BMAdventureMode.active(s)?level(s):0;f.set({level:n,style:LOOK[n]??'A'});
 if(n)for(const w of s.spritesT)if(w.props.modelo==='espada'&&!w._collisionExpired&&CollisionSystem.swordPose(w)&&!lit.has(w)){lit.add(w);f.begin(w);}
 f.step(dt);});}
// The trail, under the sword; the fire, over it; the embers, over everyone.
const under=(c,s)=>safe(f=>f.under(c,s.cameraX,s.cameraY)),over=(c,w)=>safe(f=>f.over(c,w,w.scene.cameraX,w.scene.cameraY)),loose=(c,s)=>safe(f=>f.loose(c,s.cameraX,s.cameraY));
const fire=(c,e,key,x,y,k)=>{const n=root.BMAdventureCombatEffects.burnStacks(e.scene,e);if(n)safe(f=>f.burning(c,root.BMAdventureFlameArt.place(root.BMAdventureFlameArt.body(key),x,y,k),{level:n,style:BURN,seed:seed(e)}));};
// Called inside the native drawing, with the origin at the enemy: over the body, under the life bar.
const enemy=(c,e)=>fire(c,e,`${e.imagem}:${e.imgX}:${e.imgY}:${e.direcao}`,e.renderOffset.x,e.renderOffset.y,(e.renderSize??30)/48);
// Only the fighter himself has applications: his illusions never burn. lift: how high he flies.
const boss=(c,b,lift=0)=>{const s=b.scene,p=b.e,sp=b.boss.sprite;fire(c,p,`${sp.asset}:${p.direcao}`,p.x-s.cameraX-sp.size/2,p.y-s.cameraY+sp.base-sp.size-lift,sp.size/sp.cell);};
return Object.freeze({warm,step,under,over,loose,enemy,boss,on:()=>!off,status:()=>({off,ready,...fx?.status()})});});
