'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {fixture}=require('./enemy-navigation.test');
const root=path.resolve(__dirname,'../..'),eps=1e-6;
function facingCheck(dx,dy,dir){
 const x=Math.abs(dx),y=Math.abs(dy);
 if(x<=eps&&y<=eps)return false;
 assert([0,1,2,3].includes(dir),'invalid direction '+dir);
 if(x>y*1.1)assert.equal(dir,dx<0?1:2,'horizontal displacement');
 else if(y>x*1.1)assert.equal(dir,dy<0?3:0,'vertical displacement');
 else assert((dir===1&&dx<0)||(dir===2&&dx>0)||(dir===3&&dy<0)||(dir===0&&dy>0),'diagonal facing against displacement');
 return true;
}
function installBehavior(f,e){
 f.s._bmMode='adventure';const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const i=html.indexOf('        function persegue(alvo) {'),j=html.indexOf('        function ativarEspinho()',i);assert(i>=0&&j>i);const ctx=vm.createContext({BMAdventureEnemyNavigation:f.A});vm.runInContext(html.slice(i,j),ctx);e.comportar=ctx.persegue(f.s.pc);e.direcao=0;
}
function open(f){for(let y=1;y<=7;y++)f.s.map.cells[5][y].tipo=0;}
function unit(){let checks=0,away=0,upAway=0;const species=[[0,0],[0,1],[1,1],[2,0]],cases=[];
 for(const hz of [30,60,120])for(const [imgX,imgY] of species){for(const [dx,dy,expected] of [[0,-64,3],[-64,0,1],[64,0,2],[0,64,0],[-64,-64,null],[64,64,null]]){const f=fixture('flow'),e=f.enemy(112,112);open(f);Object.assign(e,{imgX,imgY});installBehavior(f,e);Object.assign(f.s.pc,{x:e.x+dx,y:e.y+dy});const x=e.x,y=e.y;f.step([e],1/hz);assert(facingCheck(e.x-x,e.y-y,e.direcao));if(expected!==null)assert.equal(e.direcao,expected);const dir=e.direcao;e.comportar();assert.equal(e.direcao,dir,'behavior after movement overwrote facing');checks++;}
 const f=fixture('flow'),e=f.enemy();Object.assign(e,{imgX,imgY});installBehavior(f,e);let hit=false,seen=new Set();for(let i=0;i<25*hz;i++){const x=e.x,y=e.y,old=e.direcao;f.step([e],1/hz);const dx=e.x-x,dy=e.y-y;if(facingCheck(dx,dy,e.direcao)){seen.add(e.direcao);if(dy>eps&&Math.abs(dy)>Math.abs(dx)*1.1&&f.s.pc.y<e.y){assert.equal(e.direcao,0);away++;}checks++;}else assert.equal(e.direcao,old,'stationary turn');const d=e.direcao;e.comportar();assert.equal(e.direcao,d,'behavior overwrite on detour');if(f.hit(e)){hit=true;break;}}assert(hit&&seen.has(0)&&seen.has(2),'missing detour directions');cases.push({hz,imgX,imgY,directions:[...seen]});}
 // Mirror the detour: an upward segment while the player remains below.
 for(const hz of [30,60,120]){const f=fixture('flow'),e=f.enemy();installBehavior(f,e);f.s.map.cells[5][1].tipo=0;f.s.map.cells[5][7].tipo=6;let hit=false;for(let i=0;i<25*hz;i++){const x=e.x,y=e.y;f.step([e],1/hz);const dx=e.x-x,dy=e.y-y;if(facingCheck(dx,dy,e.direcao)){checks++;if(dy< -eps&&Math.abs(dy)>Math.abs(dx)*1.1&&f.s.pc.y>e.y){assert.equal(e.direcao,3);upAway++;}}const d=e.direcao;e.comportar();assert.equal(e.direcao,d);if(f.hit(e)){hit=true;break;}}assert(hit,'mirrored detour did not finish');}
 // Stun and impossible paths preserve orientation. Legacy and special AI are unchanged.
 const f=fixture('flow'),e=f.enemy();installBehavior(f,e);e.direcao=2;e.atingido=1;f.step([e],1/60);assert.equal(e.direcao,2);e.atingido=0;for(let y=1;y<=7;y++)f.s.map.cells[5][y].tipo=13;for(let i=0;i<300;i++)f.step([e],1/60);const d=e.direcao;for(let i=0;i<60;i++){f.step([e],1/60);assert.equal(e.direcao,d);}
 for(const [mode,traditional,special] of [['legacy',false,false],['flow',true,false],['flow',false,true]]){const q=fixture(mode),a=q.enemy();installBehavior(q,a);if(traditional){q.s._bmMode='traditional';q.s._bmAdventure=null;}if(special)a.props.summoned=true;a.direcao=1;a.comportar();assert.equal(a.direcao,0,'legacy facing altered');}
 assert(away>0&&upAway>0);return {cases,checks,awayFromTargetFrames:away,upwardAwayFrames:upAway,stunPreserved:true,stationaryPreserved:true,legacyAndSpecialPreserved:true};}
function native(){const load=require('../core/game-loader').createLoader(root),results=[];
 for(const hz of [30,60,120]){const c=load(42,12,true,'bmAdventureRoom=empty&bmAdventureEnemyNavigation=flow');const r=vm.runInContext(`(()=>{const s=cena1;BMAdventureMode.start(s);const m=Array.from({length:9},(_,y)=>Array.from({length:11},(_,x)=>x===0||y===0||x===10||y===8||x===5&&y>=1&&y<=6?6:0));s.map=s.estagio.mapa=new Grid({COLUMNS:11,LINES:9,assets:s.assets,m});const e=s.gamer.criarInimigo('morcego',3,3);s.estagio.sprites.push(e);s.incluirInimigos();e.vm=40;Object.assign(s.pc,{x:240,y:112,vx:0,vy:0});const hz=${hz};let hit=false,away=0;const frames=[];for(let i=0;i<25*hz;i++){if(s.bmEnemyShouldAct(e))e.comportar();const x=e.x,y=e.y,old=e.direcao;s.mover(1/hz);const dx=e.x-x,dy=e.y-y,d=e.direcao;e.comportar();frames.push({dx,dy,d,after:e.direcao,old});if(dy>1e-6&&s.pc.y<e.y)away++;if(e.colidiuCom(s.pc)){hit=true;break;}}return {hit,away,frames};})()`,c,{timeout:120000});assert(r.hit&&r.away>0);for(const f of r.frames){if(!facingCheck(f.dx,f.dy,f.d))assert.equal(f.d,f.old);assert.equal(f.after,f.d);}results.push({hz,checks:r.frames.length,awayFromTargetFrames:r.away});}return results;}
if(require.main===module){const r={unit:unit()};if(!process.argv.includes('--unit'))r.native=native();console.log(JSON.stringify(r,null,2));}module.exports={unit,native};
