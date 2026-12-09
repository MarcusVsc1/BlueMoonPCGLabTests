'use strict';
// Exercise the actual Scene.mover dispatch with the actual pursuit module and
// sprite clocks. Only the geometry/engine collaborators are controlled fixtures.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function test(root,ctx,source){
 const factory=require(path.join(root,'model/AdventureEnemyNavigation.js'));
 const read=n=>fs.readFileSync(path.join(root,n),'utf8').replace(/\r\n/g,'\n');
 const original=source??read('Scene.js');
 const start=original.indexOf('Scene.prototype.mover = function'),end=original.indexOf('\n};',start);
 assert(start>=0&&end>start,'Scene.mover indisponível');
 const body=original.slice(start,end+3);
 const matrix=Array.from({length:7},(_,y)=>Array.from({length:7},(_,x)=>x===0||x===6||y===0||y===6||x===3&&y<=4?6:0));
 const view={matrix,columns:7,lines:7,revision:0};
 const box=e=>({x:e.x,y:e.y,w:e.w,h:e.h});
 const navigation=factory({active:s=>s._bmMode==='adventure',snapshot:()=>view,box,arena:()=>false},'flow');
 const eq=(a,b,label)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-7,`${label}: ${a} != ${b}`);
 let checks=0,mutations=[];
 Object.assign(ctx,{BMAdventureEnemyNavigation:navigation,CombatArena:{canContact:()=>true},BMAdventureTemporal:{delta:(s,e,kind,dt)=>kind==='enemy'?dt*s.factor:dt},BMAbyss:{movePlayer(){}},BMGameOver:{fatal(){}},clockEq:(a,b,label)=>{eq(a,b,label);checks++;},clockAssert:(condition,label)=>{assert.ok(condition,label);checks++;}});
 // A tiny controlled AABB collision fixture. Navigation uses the real BFS, not a mock.
 ctx.CollisionSystem.move=(e,dt)=>{const clear=(x,y)=>{for(let i=Math.floor((x-e.w/2+1e-7)/32);i<=Math.floor((x+e.w/2-1e-7)/32);i++)for(let j=Math.floor((y-e.h/2+1e-7)/32);j<=Math.floor((y+e.h/2-1e-7)/32);j++)if(view.matrix[j]?.[i]!==0)return false;return true;};const x=e.x+e.vx*dt,y=e.y+e.vy*dt;if(clear(x,e.y))e.x=x;if(clear(e.x,y))e.y=y;};
 const run=vm.runInContext(`(function(hz,factor,kind){
  const dt=1/hz, step=dt*factor,s=new Scene(),nav=BMAdventureEnemyNavigation;
  Object.assign(s,{_bmMode:kind==='traditional'?'traditional':'adventure',_bmAdventure:{},factor,map:{SIZE:32},pc:{x:144,y:80,w:12,h:12,vidas:100},toRemove:[],spritesSpike:[],spritesE:[],spritesT:[],spritesPoder:[],spritesTP:[],spritesTE:[],spritesO:[],spritesXP:[],spritesEV:[],bmSeparateEnemies(){},bmEnemyAggroExempt(){return false;},bmEnemyShouldAct(){return kind!=='wait';},bmIsNecromancer(){return false;}});
  const e=new Sprite({x:80,y:80,w:12,h:12,vm:40,vidas:100,globalCD:100,spCD:100,swCD:100,props:{tipo:'npc'},imagem:'monster',imgX:2,imgY:0});
  e.scene=s;e.provocou=true;e.comportar=function(){this.vx=this.vm*Math.sign(s.pc.x-this.x);this.vy=this.vm*Math.sign(s.pc.y-this.y);};e.comportar._bmAdventurePursuitTarget=s.pc;
  if(kind==='boss'){e.mover=moverBruxa;e.x=160;e.vx=1;e.vm=20;s.bruxa=e;}else{s.spritesE=[e];}
  if(kind==='direct'){s.pc.x=48;}
  let moves=0,waits=0;
  const move=e.mover;e.mover=function(a,b){clockEq(a,step,'delta de movimento '+kind);clockEq(b,dt,'delta de combate '+kind);moves++;return move.call(this,a,b);};
  const wait=s.bmEnemyWait;s.bmEnemyWait=function(enemy,a,b){clockEq(a,step,'delta de espera');clockEq(b,dt,'delta de combate em espera');waits++;return wait.call(this,enemy,a,b);};
  function frame(){if(kind!=='boss')e.comportar();s.mover(dt);}
  // Force the live navigation controller into recovery before exercising stun.
  if(kind==='detour'){
   for(let i=0;i<Math.ceil(hz/factor);i++)frame();
   clockAssert(nav.diagnostics(s).blocks>0&&nav.diagnostics(s).detourSteps>0,'BFS deve estar em desvio');
  }
  if(kind==='traditional') BMAdventureEnemyNavigation=undefined;
  try{
   e.imune=.3;e.atingido=kind==='boss'?0:.2;e.charStop=0;let recovered=0,vulnerable=0;
   const initialDetours=nav.diagnostics(s).detourSteps;
   for(let i=1;i<=hz;i++){
    const old={x:e.x,y:e.y,imune:e.imune,stun:e.atingido,cd:e.globalCD,moves,waits,detours:nav.diagnostics(s).detourSteps};
    frame();
    clockEq(moves-old.moves,kind==='wait'?0:1,'uma chamada mover');clockEq(waits-old.waits,kind==='wait'?1:0,'uma chamada espera');
    const immune=old.imune>0&&old.stun<=0?old.imune-dt:old.imune;
    const stun=old.stun>0?old.stun-dt:old.stun;
    clockEq(e.imune,immune,'invulnerabilidade '+kind);clockEq(e.atingido,stun,'stun '+kind);clockEq(e.globalCD,old.cd-(old.stun>0?0:step),'cooldown '+kind);
    if(old.stun>0||kind==='wait'){clockEq(e.x,old.x,'posição X imobilizada');clockEq(e.y,old.y,'posição Y imobilizada');}
    if(kind==='detour'&&old.stun>0)clockEq(nav.diagnostics(s).detourSteps,old.detours,'sem desvio durante stun');
    if(!recovered&&e.atingido<=1e-9)recovered=i;if(!vulnerable&&e.imune<=1e-9)vulnerable=i;
   }
   clockAssert(recovered>0&&vulnerable>0,'relógios concluídos '+kind);
   if(kind==='detour')clockAssert(nav.diagnostics(s).detourSteps>initialDetours,'desvio retomado depois do stun');
   if(kind==='direct')clockEq(nav.diagnostics(s).scans,0,'perseguição direta sem busca');
   return {recovered,vulnerable};
  } finally{BMAdventureEnemyNavigation=nav;}
 })`,ctx);
 function execute(code){vm.runInContext(code,ctx,{filename:'Scene.js:mover'});let cases=0;for(const hz of [30,60,120,144])for(const factor of [.3,.6,1])for(const kind of ['traditional','direct','detour','wait','boss']){const result=run(hz,factor,kind);if(factor===1)assert.ok(result.vulnerable>0);cases++;}return cases;}
 const cases=execute(body),normalChecks=checks;
 // Verify the oracle rejects an actual bad dispatch, not a missing dependency.
 // These are intentional in-memory mutations, not production edits. If the
 // wiring is refactored, the mutations must be updated rather than skipped.
 for(const [id,anchor,replacement] of [
  ['navigationCombatClock','bmNavigation.move(this, enemy, enemyDt, dt)','bmNavigation.move(this, enemy, enemyDt, enemyDt)'],
  ['traditionalCombatClock','enemy.mover(enemyDt, dt)','enemy.mover(enemyDt, enemyDt)'],
  ['waitCombatClock','this.bmEnemyWait(enemy, BMAdventureTemporal.delta(this, enemy, "enemy", dt), dt)','this.bmEnemyWait(enemy, BMAdventureTemporal.delta(this, enemy, "enemy", dt), BMAdventureTemporal.delta(this, enemy, "enemy", dt))'],
  ['bossCombatClock','this.bruxa.mover(BMAdventureTemporal.delta(this, this.bruxa, "enemy", dt), dt)','this.bruxa.mover(BMAdventureTemporal.delta(this, this.bruxa, "enemy", dt), BMAdventureTemporal.delta(this, this.bruxa, "enemy", dt))']
 ]){
  assert.equal(body.split(anchor).length,2,'Âncora de mutação precisa ser atualizada: '+id);
  vm.runInContext(body.replace(anchor,replacement),ctx,{filename:'Scene.js:mover:mutation'});
  const kind={navigationCombatClock:'detour',traditionalCombatClock:'traditional',waitCombatClock:'wait',bossCombatClock:'boss'}[id];
  assert.throws(()=>run(60,.3,kind),e=>e.code==='ERR_ASSERTION'&&/delta de combate/.test(e.message),'Mutação não detectada por relógio: '+id);
  mutations.push({mutation:id,detected:true});
 }
 vm.runInContext(body,ctx,{filename:'Scene.js:mover'});
 return {cases,checks:normalChecks,mutations};
}
module.exports={test};
