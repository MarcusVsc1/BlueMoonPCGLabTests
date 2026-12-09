'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {C,fixture,hit,eq,draws,ctx}=require('./projectile-fixtures');
// Execute the real method bodies, with collaborators isolated. No assertion on spelling of loops/aliases.
function test(root=path.resolve(__dirname,'../..')){
 const source=fs.readFileSync(path.join(root,'Scene.js'),'utf8');
 // Real navigation module, with an explicit inactive adapter: this oracle tests projectile clocks only.
 const navigation=require(path.join(root,'model/AdventureEnemyNavigation.js'))({active:()=>false,snapshot:()=>{throw Error('Unexpected navigation in projectile oracle');},box:e=>C.box(e)},'flow');
 const sandbox=vm.createContext({Scene:function(){},CollisionSystem:C,BMAdventureEnemyNavigation:navigation,BMAdventureTemporal:{delta:(s,e,k,dt)=>s.slow&&e.props.tipo==='tiroE'&&e.props.modelo!=='mirrorMagic'?dt*.3:dt},BMWitch:{draw(){}},BMAbyss:{movePlayer(){}},BMGameOver:{fatal(){}},desenharCelulas(){},preencherComPreto(){}});
 // Full Scene has a constructor that creates Inventory; extract entire prototype assignments by boundaries, not implementation text.
 for(const method of ['mover','desenhar']){const start=source.indexOf('Scene.prototype.'+method+' = function');assert(start>=0,'Método ausente: '+method);const end=source.indexOf('\n};',start);assert(end>start);vm.runInContext(source.slice(start,end+3),sandbox,{filename:'Scene.js:'+method});}
 const proto=sandbox.Scene.prototype;
 let checks=0;
 for(const fps of [30,60,120])for(const slow of [false,true])for(const [tipo,modelo] of [['tiro','fireball'],['tiroE','fireball'],['tiroQ','fireball'],['tiroE','mirrorMagic']]){
  const f=fixture(6,{props:{tipo,modelo},opacity:.8});const s=f.scene,shot=f.s;Object.assign(s,{slow,_bmMode:slow?'adventure':'traditional',pc:{vidas:10,direcao:0,y:100},spritesSpike:[],spritesE:[],spritesPoder:[],spritesTP:[],spritesO:[],spritesXP:[],spritesEV:[],sokobans:[],extras:[],paintCorridor:[],darkRooms:[],bmSeparateEnemies(){}});
  const factor=slow&&tipo==='tiroE'&&modelo!=='mirrorMagic'?.3:1,dt=1/fps;
  let moved=0;shot.mover=function(t){moved+=t;this.x+=20*t;this.cooldown-=t;};shot.cooldown=2;
  for(let i=0;i<fps;i++)proto.mover.call(s,dt);
  eq(moved,factor);eq(shot.x,48+20*factor);eq(shot.cooldown,2-factor);checks+=3;
  shot.x=48;shot.y=48;shot.vx=220;shot.vy=0;assert.ok(hit(f),'colisão contra parede inicia fade');const pos=[shot.x,shot.y],before=moved,opacity=shot.opacity;
  draws.length=0;proto.desenhar.call(s);assert.equal(draws.length,1,'projetil renderizado na camada correta');eq(ctx.globalAlpha,1);
  const limit=Math.ceil(.35/(factor*dt))+2;let n=0;while(!s.toRemove.includes(shot)&&n<limit){proto.mover.call(s,dt);C.cleanupProjectiles(s,dt);n++;assert(shot.opacity<=opacity+1e-9);}
  assert(s.toRemove.includes(shot),'fade deve terminar');assert(n>=Math.floor(.35/(factor*dt))-1&&n<=limit);eq(shot.opacity,0);assert.deepEqual([shot.x,shot.y],pos);eq(moved,before);checks+=8;
 }
 return {cases:24,checks};
}
module.exports={test};
