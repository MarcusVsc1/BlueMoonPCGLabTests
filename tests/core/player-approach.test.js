'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..');
const C=vm.runInNewContext(fs.readFileSync(path.join(root,'utils/CollisionSystem.js'),'utf8')+'\nCollisionSystem',{BMAbyss:{isFalling:s=>!!s?.falling,isPit:()=>false,allowsPit:()=>false,afterAxis:(_s,_m,_a,d)=>d}});
let checks=0;const ck=(v,m)=>{assert(v,m);checks++;};const near=(a,b)=>Math.abs(a-b)<1e-6;
function fixture(mode='adventure',x=120,y=120){const map={SIZE:32,COLUMNS:16,LINES:16,cells:Array.from({length:16},()=>Array.from({length:16},()=>({tipo:0})))};const scene={map,_bmMode:mode,toRemove:[],pc:null};const pc={scene,x,y,w:99,h:99,collisionBox:{w:12,h:10,offsetX:2,offsetY:-3},hurtBox:{w:21,h:27,offsetX:-3,offsetY:1},props:{tipo:'pc'},vidas:10,vx:0,vy:0};scene.pc=pc;const e={scene,x:70,y,w:88,h:88,collisionBox:{w:18,h:14,offsetX:-4,offsetY:1},hurtBox:{w:40,h:40},props:{tipo:'npc'},vidas:5,vx:0,vy:0};return {scene,pc,e,map};}
function go(e,dx,dy,dt=1){e.vx=dx/dt;e.vy=dy/dt;C.withPlayerApproach(e,()=>C.move(e,dt));}
function overlap(a,b){a=C.box(a);b=C.box(b);return {x:(a.w+b.w)/2-Math.abs(a.x-b.x),y:(a.h+b.h)/2-Math.abs(a.y-b.y)};}
function safe(e,pc){const o=overlap(e,pc);return Math.min(o.x,o.y)<1e-6;}
for(const mode of ['traditional','adventure']){
 let {e,pc,map,scene}=fixture(mode);go(e,100,0);ck(near(e.x,111),'offset frontal');ck(C.intersects(e,pc),'contato nativo');ck(safe(e,pc),'sem penetracao');const x=e.x;pc.imune=2;for(let i=0;i<120;i++)go(e,10,0,1/60);ck(near(e.x,x),'imunidade nao permite aproximacao');pc.x+=32;go(e,100,0);ck(near(e.x,x+32)&&C.intersects(e,pc),'retomada');
 ({e,pc}=fixture(mode));e.x=200;go(e,-100,0);ck(near(e.x,141)&&C.intersects(e,pc),'aproximacao direita');
 ({e,pc}=fixture(mode));e.x=126;e.y=60;go(e,0,100);ck(near(e.y,104)&&C.intersects(e,pc),'aproximacao norte');
 ({e,pc}=fixture(mode));e.x=126;e.y=200;go(e,0,-100);ck(near(e.y,128)&&C.intersects(e,pc),'aproximacao sul');
 for(const sx of [-1,1])for(const sy of [-1,1]){({e,pc}=fixture(mode));e.x=126+sx*48;e.y=116+sy*48;for(let i=0;i<40;i++){const a=C.box(e),b=C.box(pc);go(e,Math.max(-5,Math.min(5,b.x-a.x)),Math.max(-5,Math.min(5,b.y-a.y)),1/60);ck(safe(e,pc),'diagonal sem sobreposicao');}ck(C.intersects(e,pc),'diagonal contato');}
 ({e,pc}=fixture(mode));e.x=120;const old=e.x;go(e,20,0);ck(near(e.x,old),'sobreposicao preexistente nao aprofunda');go(e,-30,0);ck(near(e.x,old-30),'saida livre');
 ({e,pc,map}=fixture(mode));map.cells[3][3].tipo=6;go(e,100,0);ck(e.x<100&&!C.intersects(e,pc),'parede tem prioridade');
 ({e,pc}=fixture(mode));const others=[e,...Array.from({length:3},()=>({...e,collisionBox:{...e.collisionBox},props:{...e.props}}))];for(const n of others)go(n,100,0);for(const n of others)ck(safe(n,pc)&&C.intersects(n,pc),'multiplos inimigos');
 ({e,pc}=fixture(mode));e.props.summoned=true;go(e,100,0);ck(safe(e,pc)&&C.intersects(e,pc),'invocado');
 for(const exempt of ['boss','hit','stop','friendly','unscoped']){({e,pc,scene}=fixture(mode));if(exempt==='boss')scene.boss=e;if(exempt==='hit')e.atingido=.2;if(exempt==='stop')e.charStop=.2;if(exempt==='friendly')e.props.hostile=false;if(exempt==='unscoped'){e.vx=100;C.move(e,1);}else go(e,100,0);ck(near(e.x,170),'excecao '+exempt);}
 ({e,pc}=fixture(mode));try{C.withPlayerApproach(e,()=>{throw Error('teste');});}catch{}ck(!C.playerApproachActors.has(e),'limpeza da guarda apos erro');
 ({e,pc}=fixture(mode));e.x=111;C.withPlayerApproach(e,()=>{C.axis(e,e.scene.map,5,'x');C.axis(e,e.scene.map,4,'y');});ck(safe(e,pc)&&near(e.x,111)&&near(e.y,124),'correcao lateral de crowd');
}
const sceneSource=fs.readFileSync(path.join(root,'Scene.js'),'utf8').replace(/\r\n/g,'\n');ck(sceneSource.includes('CollisionSystem.withPlayerApproach(enemy,()=>bmNavigation?bmNavigation.move'),'gancho compartilhado');ck(sceneSource.includes('CollisionSystem.withPlayerApproach(e,()=>{\n            CollisionSystem.axis(e,map,p.dx*f'),'gancho crowd');
// Exercise native Scene.mover with a minimal scene and real engine collision, without unrelated subsystems.
const start=sceneSource.indexOf('Scene.prototype.mover = function (dt) {'),end=sceneSource.indexOf('//adiciona o comportamento dos sprites',start);ck(start>=0&&end>start,'mover nativo localizado');
const calls={};const ctx={Scene:function(){},CollisionSystem:C,CombatArena:{canContact:()=>true,active:()=>null},BMAdventureMode:{active:()=>true},BMAdventureTemporal:{delta:(_s,_e,_k,d)=>d},BMAdventureEnemyNavigation:{eligible:()=>true,beginFrame(){},forget(){},move(_s,e,dt){calls.nav=(calls.nav||0)+1;e.mover(dt);}},BMAbyss:{movePlayer(){}},BMGameOver:{fatal(){}}};vm.runInNewContext(sceneSource.slice(start,end),ctx);
for(const mode of ['traditional','adventure']){const {scene,e,pc}=fixture(mode);Object.assign(scene,{spritesE:[e],spritesSpike:[],spritesT:[],spritesPoder:[],spritesTP:[],spritesTE:[],spritesO:[],spritesXP:[],spritesEV:[],bmEnemyAggroExempt:()=>false,bmEnemyShouldAct:()=>true,bmSeparateEnemies(){}});e.mover=dt=>{e.vx=100;e.vy=0;C.move(e,dt);};ctx.Scene.prototype.mover.call(scene,1);ck(safe(e,pc)&&C.intersects(e,pc),'Scene real '+mode);}
ck(calls.nav===1,'rota de aventura');
const crowdStart=sceneSource.indexOf('Scene.prototype.bmSeparateEnemies = function(dt, moved) {');ck(crowdStart>=0&&crowdStart<start,'crowd nativo localizado');vm.runInNewContext(sceneSource.slice(crowdStart,start),ctx);
for(const mode of ['traditional','adventure']){const {scene,e,pc}=fixture(mode);e.x=111;e.vm=100;e.moving=true;const other={...e,x:106,props:{...e.props},collisionBox:{...e.collisionBox}};Object.assign(scene,{stageIndex:mode==='adventure'?4:0,paused:false,theEnd:0,spritesE:[e,other]});const x=e.x;ctx.Scene.prototype.bmSeparateEnemies.call(scene,.05,new Set([e,other]));ck(near(e.x,x)&&safe(e,pc)&&C.intersects(e,pc),'crowd nativo nao empurra sobre Lyra '+mode);ck(other.x<106,'crowd nativo separa outro NPC '+mode);}

if(process.argv.includes('--complete')){for(let i=0;i<1000;i++){const {e,pc}=fixture(i%2?'adventure':'traditional');const a=i*2.3999632297;e.x=126+Math.cos(a)*60;e.y=116+Math.sin(a)*60;e.collisionBox.w=8+i%19;e.collisionBox.h=8+i%13;for(let j=0;j<80;j++){const x=C.box(e),y=C.box(pc);go(e,Math.max(-3,Math.min(3,y.x-x.x)),Math.max(-3,Math.min(3,y.y-x.y)),1/60);ck(safe(e,pc),'sweep randomized');}ck(C.intersects(e,pc),'contact randomized');}}
console.log(JSON.stringify({checks,modes:2,offsets:true,nativeContact:true,immunity:true,diagonal:true,walls:true,crowd:true,summons:true,exemptions:true,sceneHook:true,complete:process.argv.includes('--complete')}));
