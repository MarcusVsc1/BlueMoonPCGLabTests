'use strict';
// 15K.7.3C — Lâmina flamejante: dano por aplicação, aplicações independentes, renovação no limite, chefes, ciclo de vida e desenho.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),near=(a,b,e=1e-6,m='')=>assert(Math.abs(a-b)<=e,`${m} ${a} != ${b}`);
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);},DT=1/60,RATES=[30,60,144],PCT=[0,30,45,60];
const C=require('../../model/AdventureCombat'),S=require('../../model/AdventureSkills'),F=require('../../model/AdventureCombatEffects'),T=require('../../model/AdventureStatusSystem');
/* Só as regras, sem motor: golpes em instantes marcados e a lista de pulsos [instante, dano]. */
function unit(level,hp=1e6){const e={vidas:hp,maxVidas:hp,x:160,y:120,props:{}},s={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,seed:2026},pc:{vidas:7,maxVidas:7,mana:20,maxMana:50,x:100,y:100},spritesE:[e],toRemove:[]};C.initialize(s,true);for(let i=0;i<level;i++)assert(S.acquire(s,'flame-blade'));return {s,e,stacks:()=>F.burnSnapshot(s,e)?.stacks??[]};}
function timeline(level,hits,end,hz=60){const u=unit(level),{s,e}=u,pulses=[],marks=[];let i=0;for(let n=0;n<=Math.round(end*hz);n++){const t=n/hz;if(n)F.tick(s,1/hz,(target,amount)=>{assert.equal(target,e);pulses.push([+t.toFixed(3),amount]);});while(i<hits.length&&hits[i][0]<=t+1e-9){assert(F.ignite(s,e,hits[i][1]));i++;}marks.push(u.stacks().length);}return {pulses,marks,...u};}
const sum=l=>l.reduce((n,p)=>n+p[1],0);

section('dano',()=>{
 for(const [level,damage,list] of [[1,30,[3,3,3]],[2,30,[5,5,4]],[3,30,[6,6,6]],[3,32,[7,6,6]],[1,1,[]],[1,4,[1]],[2,4,[1,1]]]){
  if(!list.length){const u=unit(level);assert(!F.ignite(u.s,u.e,damage));assert.equal(u.stacks().length,0,'total zero não queima');continue;}
  for(const hz of RATES)assert.deepEqual(timeline(level,[[0,damage]],4,hz).pulses.map(p=>[Math.round(p[0]*10)/10,p[1]]),list.map((v,i)=>[i+1,v]),`${level} ${damage} ${hz}`);}
 for(let level=1;level<=3;level++)for(let d=1;d<=160;d++){const u=unit(level),total=Math.round(d*PCT[level]/100);if(!F.ignite(u.s,u.e,d)){assert.equal(total,0);continue;}let got=0;for(let i=0;i<240;i++)F.tick(u.s,DT,(e,n)=>{got+=n;});assert.equal(got,total,'soma exata');assert.equal(u.stacks().length,0);}
 for(const bad of [0,-3,NaN,Infinity]){const u=unit(3);assert(!F.ignite(u.s,u.e,bad));}const none=unit(0);assert(!F.ignite(none.s,none.e,50));
 // Um salto grande de tempo entrega os mesmos pulsos, nunca mais.
 const u=unit(3);F.ignite(u.s,u.e,30);let got=[];F.tick(u.s,10,(e,n)=>got.push(n));assert.deepEqual(got,[6,6,6]);assert.equal(u.stacks().length,0);
});
section('aplicacoes',()=>{
 // Exemplo do pedido, nível III: A 0,00 · B 0,70 · C 1,40 · D 2,10. Danos distintos identificam cada uma.
 const at=t=>timeline(3,[[0,30],[.7,60],[1.4,90],[2.1,120]].filter(h=>h[0]<=t+1e-9),t);
 let l=at(1.4).stacks();assert.deepEqual(l.map(q=>q.intensity),[18,36,54]);near(l[0].timeLeft,1.6,1e-6);near(l[1].timeLeft,2.3,1e-6);near(l[2].timeLeft,3,1e-6);
 l=at(2.1).stacks();assert.deepEqual(l.map(q=>[q.intensity,q.remaining]),[[36,24],[54,54],[72,72]],'A saiu; B e C seguem');near(l[0].timeLeft,1.6,1e-6);near(l[0].next,.6,1e-6);near(l[1].timeLeft,2.3,1e-6);near(l[1].next,.3,1e-6);near(l[2].timeLeft,3,1e-6);near(l[2].next,.9,1e-6,'contagem herdada de A');
 const run=timeline(3,[[0,30],[.7,60],[1.4,90],[2.1,120]],6);assert.deepEqual(run.pulses,[[1,6],[1.7,12],[2,6],[2.4,18],[2.7,12],[3,24],[3.4,18],[3.7,12],[4,24],[4.4,18],[5,24]]);assert.equal(run.marks.at(-1),0);assert.equal(Math.max(...run.marks),3);
 for(let level=1;level<=3;level++)assert.equal(Math.max(...timeline(level,Array.from({length:12},(_,i)=>[i*.3,40]),4).marks),level,'limite do nível');
 // O pulso vencido no instante da troca é entregue antes dela, e o fim antes do novo golpe.
 assert.deepEqual(timeline(1,[[0,30],[1,60]],1.5).pulses,[[1,3]]);assert.deepEqual(timeline(1,[[0,30],[3,60]],6).pulses,[[1,3],[2,3],[3,3],[4,6],[5,6],[6,6]]);
 // Aplicações não disputam entre alvos; o dano guardado não muda com atributos.
 const u=unit(2),o={vidas:1e6,maxVidas:1e6,x:0,y:0,props:{}};u.s.spritesE.push(o);F.ignite(u.s,u.e,30);F.ignite(u.s,u.e,30);F.ignite(u.s,o,30);assert.deepEqual([F.burnStacks(u.s,u.e),F.burnStacks(u.s,o)],[2,1]);
});
section('ataque-continuo',()=>{
 // A cadência real (0,70 a 0,77 s) é menor que o primeiro pulso: sem a contagem herdada, o nível I nunca queimaria.
 for(const hz of RATES)for(const every of [.708,.733,.767,.5,1,1.5,2,3])for(let level=1;level<=3;level++){const end=60,hits=[];for(let t=0;t<end-1e-9;t+=every)hits.push([t,100]);const {pulses}=timeline(level,hits,end+3.1,hz),total=PCT[level],most=hits.length*total;
  assert(sum(pulses)<=most,'nunca passa da soma das aplicações');const shares=Math.min(level*(end+3)+level,hits.length*3);assert(sum(pulses)>=shares*total/3*.9,`nível ${level} a cada ${every}: ${sum(pulses)} de ${shares*total/3}`);
  // Nunca mais de um pulso por segundo em cada lugar da pilha.
  for(let i=0;i<pulses.length;i++)assert(pulses.filter(p=>p[0]>pulses[i][0]-1+2/hz&&p[0]<=pulses[i][0]).length<=level,'ritmo');}
 const by=RATES.map(hz=>sum(timeline(3,Array.from({length:40},(_,i)=>[i*.75,100]),40,hz).pulses));assert(Math.max(...by)-Math.min(...by)<=20,'taxas de quadros '+by);
});

/* ---- motor real ---- */
const KEYS=['baixo','esquerda','direita','cima'],AXIS=[[0,1],[-1,0],[1,0],[0,-1]],MID={x:7*32,y:12.5*32};
function boot(level=3,before=()=>{}){
 const c=load(3,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'),s=c.cena1,run=code=>vm.runInContext(code,c);before(c);c.BMAdventureMode.start(s);const b={c,s,run,M:c.BMAdventureMode,K:c.BMAdventureCombat,E:c.BMAdventureCombatEffects,S:c.BMAdventureSkills,T:c.BMAdventureStatusSystem,P:c.BMAdventureProgression,V:run('CollisionSystem'),input:run('input'),
  keys(...h){for(const k of [...KEYS,'espada','fireball'])b.input.comandos[k].valor=h.includes(k)?1:0;},sword:()=>s.spritesT.find(t=>t.props?.modelo==='espada'&&!t._collisionExpired),
  put(x,y){Object.assign(s.pc,{x,y,vx:0,vy:0});b.V.sync(s.pc,s.map);},
  foe(kind,x=MID.x,y=MID.y,o={}){const e=b.K.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,1),x:5,y:5,slot:0,...o});Object.assign(e,{x,y,vm:0});b.V.sync(e,s.map);s.estagio.sprites.push(e);s.incluirInimigos();return e;},
  tick:(t,f)=>{for(let i=0;i<Math.round(t/DT);i++)b.K.tickEffects(s,DT,f??(e=>s.bmResolveEnemyDeath(e)));},stacks:e=>b.E.burnStacks(s,e)};
 for(let i=0;i<level;i++)b.S.acquire(s,'flame-blade');c.BMTestEnterDungeon(s);s.spritesE.length=0;for(let x=2;x<12;x++)for(let y=6;y<20;y++)s.map.cells[x][y]={tipo:0};for(const k of ['spritesO','spritesSpike','spritesTP','spritesPoder'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;b.put(MID.x,MID.y);for(let i=0;i<60;i++)s.passo(DT);b.put(MID.x,MID.y);return b;}
const blow={props:{modelo:'espada'}},big=(e,hp=5000)=>Object.assign(e,{vidas:hp,maxVidas:hp});
section('golpe-real',()=>{
 const b=boot(3),{s}=b,p=s.pc,foes=[b.foe('ogro',MID.x+18,MID.y-5),b.foe('diabinho',MID.x+20,MID.y+1)].map(e=>big(e));for(const e of foes){e.comportar=null;e.mover=()=>{};}p.imune=99;
 b.keys('direita');s.passo(DT);b.keys();b.put(MID.x,MID.y);p.direcao=2;const hold=()=>foes.forEach((e,i)=>Object.assign(e,{x:MID.x+18+2*i,y:MID.y-5+6*i})),hits=foes.map(()=>[]);b.keys('espada');let left=foes.map(e=>e.vidas);
 for(let i=0;i<Math.round(.6/DT);i++){hold();s.passo(DT);b.keys();foes.forEach((e,k)=>{if(e.vidas<left[k])hits[k].push(left[k]-e.vidas);left[k]=e.vidas;});}
 foes.forEach((e,k)=>{assert.equal(hits[k].length,1,'um acerto por alvo');assert.equal(b.stacks(e),1,'uma aplicação por alvo');assert.equal(b.E.burnSnapshot(s,e).stacks[0].intensity,Math.round(hits[k][0]*.6));});
 // Magia, projétil perfurante, erupção e a própria queimadura não queimam.
 const q=big(b.foe('caveira',MID.x+60));b.K.hitEnemy(s,q,{props:{modelo:'fireball'}});assert.equal(b.stacks(q),0);b.K.eruptionHit(s,q,b.c.BMAdventureUltimate.catalog.find(u=>u.id==='eruption'));assert.equal(b.stacks(q),0);b.K.hitEnemy(s,q,blow);assert.equal(b.stacks(q),1);b.tick(1);assert.equal(b.stacks(q),1,'queimadura não gera queimadura');
 // Golpe impedido não queima.
 const w=big(b.foe('ogro',MID.x-60));w._bmInvulnerable=true;assert.equal(b.K.hitEnemy(s,w,blow),0);assert.equal(b.stacks(w),0);
});
section('defesa-e-modificadores',()=>{
 const b=boot(3),{s}=b,e=big(b.foe('ogro'));e._bmAdventureDefense=100;const n=b.K.hitEnemy(s,e,blow),total=Math.round(n*.6);let hp=e.vidas;e._bmAdventureDefense=900;b.S.acquire(s,'blade-mastery');b.tick(3);assert.equal(hp-e.vidas,total,'sem segunda Defesa nem novo cálculo');
 // Fragilidade entra no golpe e não de novo em cada pulso; a que chega depois não muda o que já queima.
 b.T.apply(s,e,'fragility',{intensity:50});e._bmAdventureDefense=0;const m=b.K.hitEnemy(s,e,blow);hp=e.vidas;b.tick(3);assert.equal(hp-e.vidas,Math.round(m*.6));
 // Vínculo necrótico: o mesmo cuidado.
 const N=b.c.BMAdventureNecromancer;b.T.clear(s,e);b.c.BMAdventureNecromancer={...N,damageMultiplier:()=>.5};const k=b.K.hitEnemy(s,e,blow);hp=e.vidas;b.tick(3);assert.equal(hp-e.vidas,Math.round(k*.6));b.c.BMAdventureNecromancer=N;
 // Invulnerável: o pulso se perde, não fica guardado, e o tempo segue.
 b.K.hitEnemy(s,e,blow);e._bmInvulnerable=true;hp=e.vidas;b.tick(1.5);assert.equal(e.vidas,hp);const left=b.E.burnSnapshot(s,e).stacks[0];near(left.timeLeft,1.5,1e-6);e._bmInvulnerable=false;b.tick(2);assert.equal(hp-e.vidas,left.remaining);
 // Reflexos é resposta a ataque inimigo, nunca à queimadura que Lyra causa.
 for(let i=0;i<3;i++)b.S.acquire(s,'quick-steps');b.K.hitEnemy(s,e,blow);b.tick(3);assert.equal(b.T.snapshot(s,s.pc).length,0);
});
section('morte-e-recompensa',()=>{
 for(const kind of ['morcego','diabinho','caveira','ogro','necromante'])for(const elite of [false,true]){const b=boot(3),{s}=b,v=b.c.BMAdventureElitePlan.catalog.find(o=>o.kind===kind),e=b.foe(kind,MID.x+60,MID.y,elite&&v?{variantId:v.id,variantClassification:'elite'}:{});
  const xp=()=>b.P.snapshot(s).totalXp,U=()=>b.c.BMAdventureUltimate.snapshot(s).energy,x0=xp(),u0=U();e.vidas=1;e._bmAdventureDefense=0;assert(b.E.ignite(s,e,30));let deaths=0;const done=q=>{deaths++;s.bmResolveEnemyDeath(q);};b.tick(1.1,done);
  assert.equal(e.vidas,0,kind);assert.equal(b.stacks(e),0,'limpa ao morrer');
  if(e._bmSkeletonPending){assert.equal(xp(),x0);b.keys();for(let i=0;i<900&&!(e.vidas>0);i++)s.passo(DT);assert(e.vidas>0,'recompõe');assert.equal(b.stacks(e),0,'volta sem fogo');const hp=e.vidas;b.tick(3);assert.equal(e.vidas,hp);e.vidas=1;assert(b.E.ignite(s,e,30));b.tick(1.1,done);}
  assert(xp()>x0,'XP '+kind);assert(U()>=u0);const x=xp();b.tick(5,done);assert.equal(xp(),x,'uma vez');}
 const b=boot(3),e=b.foe('caveira');e.props.summoned=true;e.vidas=1;const x=b.P.snapshot(b.s).totalXp;b.E.ignite(b.s,e,40);b.tick(1.1);assert.equal(e.vidas,0);assert.equal(b.P.snapshot(b.s).totalXp,x,'invocado sem recompensa');
 // Golpe direto que mata: nada queima depois.
 const d=b.foe('ogro',MID.x+40);d.vidas=1;b.K.hitEnemy(b.s,d,blow);assert.equal(b.stacks(d),0);
 // Escudeiro: o escudo frontal segue barrando o golpe; quem não é atingido não queima.
 const g=b.foe('escudeiro',MID.x+30);assert.equal(g.maxVidas,1);assert.equal(b.stacks(g),0);
});
section('ciclo-de-vida',()=>{
 const b=boot(3),{s}=b,e=big(b.foe('ogro',MID.x+100));b.K.hitEnemy(s,e,blow);const hp=e.vidas;s.paused=true;b.tick(5);assert.equal(e.vidas,hp);s.paused=false;
 // Inimigo fora do mapa ativo: parado, sem dano acumulado; ao voltar, segue de onde estava.
 s.spritesE.splice(s.spritesE.indexOf(e),1);b.tick(10);assert.equal(e.vidas,hp);assert.equal(b.stacks(e),1);s.spritesE.push(e);b.tick(3);assert(e.vidas<hp);assert.equal(b.stacks(e),0);
 // Recomeço: outra partida, nenhum fogo; um inimigo novo nunca herda.
 b.K.hitEnemy(s,e,blow);b.M.restart(s);assert.equal(b.stacks(e),0);assert.equal(b.S.trait(s,'burn'),undefined);
 // Tradicional: nada muda.
 const t=boot(3);t.s._bmMode='traditional';const o={vidas:9,maxVidas:9,x:0,y:0,props:{}};assert.equal(t.K.hitEnemy(t.s,o,blow),1);assert.equal(t.stacks(o),0);
});
const DIRECT={props:{modelo:'espada'}};
function arena(id,query=''){const R=require('../../model/AdventureBossRooms'),c=load(3,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza&bmBoss=arena&bmBossId=${id}&bmAdventureSkills=flame-blade.3${query}`),s=c.cena1;c.BMAdventureMode.start(s);const B=c.BMAdventureBossRuntime,M=c.BMAdventureMode;let n=0;
 const step=(k=1,f)=>{for(let i=0;i<k;i++){f?.();if(B.talking(s))B.feed(s,DT,{held:new Set((n^=1)?['back']:[]),any:false,focused:true});if(M.transitionActive(s))M.tickTransition(s,DT);else s.passo(DT);}},until=(f,max=2000,g)=>{let i=0;while(!f()&&i++<max)step(1,g);assert(f(),'tempo: '+f);};
 until(()=>c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');step(2);const g=s._bmAdventure.mapIndex<-1?R.room(R.byIndex(s._bmAdventure.mapIndex),'talos-fortaleza').gate:c.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*32,y:(g.y+.6)*32});until(()=>s._bmAdventure.mapIndex===-3&&!M.transitionActive(s));s.pc.y=360;until(()=>B.status(s).stage==='combat');const brain=B.brain(s);
 const calm=()=>{s.pc.vidas=100;s.pc.imune=9;brain.wait=99;};step(60,calm);return {c,s,B,brain,e:brain.e,step,until,calm,K:c.BMAdventureCombat,E:c.BMAdventureCombatEffects,F:c.BMAdventureBossFighter,st:()=>B.status(s)};}
section('talos',()=>{
 for(const q of ['','&bmBossHP=0.45']){const b=arena('talos',q),{s,e}=b;if(q)b.until(()=>b.brain.stage===1&&b.brain.state==='move',900,b.calm);e.vidas=e.maxVidas*(q?.4:1);const n=b.K.hitEnemy(s,e,DIRECT);assert.equal(b.E.burnStacks(s,e),1);const hp=e.vidas;b.step(190,b.calm);assert.equal(hp-e.vidas,Math.round(n*.6));}
 // Derrota pela queimadura: uma só, com a recompensa nativa.
 const b=arena('talos'),{s,e}=b,xp=()=>b.c.BMAdventureProgression.snapshot(s).totalXp,x=xp();e.vidas=3;assert(b.E.ignite(s,e,300));b.until(()=>b.st().stage!=='combat',120,b.calm);assert.equal(b.E.burnStacks(s,e),0);b.until(()=>b.st().stage==='rewards',2500,b.calm);const got=xp();assert.equal(got-x,1000);b.step(60,b.calm);assert.equal(xp(),got);
});
section('vesper',()=>{
 // Cortejo: a queimadura acompanha o verdadeiro, não o encerra e não existe nas cópias.
 {const b=arena('vesper'),{s,e,brain}=b;b.K.hitEnemy(s,e,DIRECT);b.step(2,b.calm);b.c.__b=brain;vm.runInContext('BMAdventureBossPhantoms.court(__b,2);__b.court.life=8',b.c);const hp=e.vidas;b.step(80,b.calm);assert(e.vidas<hp,'pulsos no cortejo');assert.equal(brain.echoes.length,2,'pulso não o descobre');for(const p of brain.echoes)assert.equal(b.E.burnStacks(s,p),0);
  const seen=[];b.c.BMAdventureFlames={...b.c.BMAdventureFlames,boss:(c,o)=>seen.push([o.e.x,o.e.y,b.E.burnStacks(s,o.e)])};b.step(1,b.calm);assert.deepEqual(seen,[[e.x,e.y,1]],'um só fogo, onde ele está');
  assert(b.K.hitEnemy(s,e,DIRECT)>0);b.step(1,b.calm);assert.deepEqual([brain.echoes.length,brain.state],[0,'exposed'],'golpe direto ainda o descobre');}
 // Embaralhamento: sem dano e sem pulso guardado; o tempo corre.
 {const b=arena('vesper'),{s,e,brain}=b;b.K.hitEnemy(s,e,DIRECT);b.F.begin(brain,'shuffle');b.step(2,()=>{s.pc.vidas=100;s.pc.imune=9;});assert(e._bmInvulnerable);const hp=e.vidas,t0=b.E.burnSnapshot(s,e).stacks[0].timeLeft;let t=0,left;while(e._bmInvulnerable){left=b.E.burnSnapshot(s,e);b.step(1,()=>{s.pc.vidas=100;s.pc.imune=9;});t+=DT;assert(t<6);if(e._bmInvulnerable)assert.equal(e.vidas,hp,'imune');}if(left)near(t0-left.stacks[0].timeLeft,t,.05);const now=b.E.burnSnapshot(s,e)?.remaining??0;b.step(200,()=>{s.pc.vidas=100;s.pc.imune=9;brain.wait=99;});assert(hp-e.vidas<=now+(left?.remaining??0));}
 // HP zero por queimadura, por golpe e por ambos no mesmo passo: a Grande Farsa começa uma vez, limpa e sem recompensa adiantada.
 for(const how of ['queimadura','golpe','juntos']){const b=arena('vesper'),{s,e,brain}=b,xp=()=>b.c.BMAdventureProgression.snapshot(s).totalXp,x=xp();for(let i=0;i<3;i++)assert(b.E.ignite(s,e,300));let n=0;const L=b.F.lastStand;if(how!=='golpe'){b.step(58,b.calm);e.vidas=1;}else{e.vidas=1;b.K.hitEnemy(s,e,DIRECT);assert.equal(e.vidas,0);s.bmResolveEnemyDeath(e);}
  if(how==='juntos'){const P=s.checaColisao;s.checaColisao=function(dt){const r=P.call(this,dt);if(!(e.vidas>0)&&!n++){assert.equal(b.K.hitEnemy(s,e,DIRECT),0,'já caiu');s.bmResolveEnemyDeath(e);}return r;};}
  b.until(()=>b.st().stage==='terminal',20,b.calm);if(how==='juntos')assert.equal(n,1);assert.deepEqual([e.vidas,b.E.burnStacks(s,e),xp(),b.st().reward??null,brain.state],[0,0,x,null,'finale'],how);
  b.step(200,()=>{s.pc.vidas=100;s.pc.imune=9;});assert.deepEqual([b.st().stage,b.E.burnStacks(s,e),xp()],['terminal',0,x],'nada interrompe a Farsa');b.until(()=>b.st().stage==='rewards',4000,()=>{s.pc.vidas=100;s.pc.imune=9;});assert.equal(xp(),x+1000,how+': recompensa uma vez');}
});
section('desenho',()=>{
 const Art=require('../../utils/AdventureFlameArt'),Shapes=require('../../utils/AdventureFlameShapes');assert.deepEqual(require('./flame-shapes')(Art),{blade:plain(Shapes.blade),bodies:plain(Shapes.bodies)},'contornos em dia com a arte: node tests/adventure/flame-shapes.js');
 for(const f of ['AdventureFlameArt','AdventureFlames'])assert(!/getImageData|toDataURL|setTimeout|setInterval|Math\.random|nextRand/.test(require('node:fs').readFileSync(path.join(root,'utils',f+'.js'),'utf8')),f+': sem leitura de pixels, relógio próprio ou sorteio');
 const log=[],art={begin:()=>log.push('begin'),step(){},set:o=>log.push('set'+o.level+o.style),clear:()=>log.push('clear'),under(){},over(){},loose(){},burning:(x,y,o)=>log.push('fogo'+o.level+o.style),status:()=>({}),warm:()=>false},b=boot(0,c=>{c.BMAdventureFlameArt={...c.BMAdventureFlameArt,create:()=>art};}),{s,c}=b;
 const e=big(b.foe('ogro',MID.x+80)),draw=()=>{log.length=0;s.passo(DT);return log.filter(v=>v.startsWith('fogo')||v==='begin');};
 const swing=()=>{b.keys('espada');const r=draw();b.keys();for(let i=0;i<60;i++)s.passo(DT);return r;};assert.deepEqual(swing(),[],'sem a habilidade, a espada é a original');assert(log.includes('set0A'));
 for(const look of ['C','C','B']){b.S.acquire(s,'flame-blade');b.put(MID.x,MID.y);assert.deepEqual(swing(),['begin']);assert(log.includes('set'+b.S.snapshot(s)[0].level+look));}
 // O fogo segue o número real de aplicações, não o nível.
 for(const n of [1,2,3,3]){b.E.ignite(s,e,30);assert.deepEqual(draw(),[`fogo${n}D`]);}const H=c.BMAdventureStatusHUD;assert.equal(H.drawEnemies(s),0,'o ícone não cobre o rosto de quem já arde');b.T.apply(s,e,'fragility',{intensity:9});assert.equal(H.drawEnemies(s),1,'outros estados continuam');b.tick(3.1);assert.deepEqual(draw(),[]);b.T.clear(s,e);
 // Uma falha no desenho desliga só o fogo.
 const warn=c.console?.warn;if(c.console)c.console.warn=()=>{};b.E.ignite(s,e,30);art.burning=()=>{throw Error('gráfico');};const hp=e.vidas;for(let i=0;i<70;i++)s.passo(DT);assert(e.vidas<hp,'combate segue');assert.equal(c.BMAdventureFlames.on(),false);assert.equal(H.drawEnemies(s),1,'sem fogo, o ícone volta');if(c.console)c.console.warn=warn;
});
section('textos',()=>{const l=S.catalog.find(d=>d.id==='flame-blade');assert.deepEqual(plain(l.levels.map(v=>[v.traits.burn,v.text])),[[{percent:30,limit:1},'Golpes de espada incendeiam o alvo, causando 30% do dano do golpe ao longo de 3 s.'],[{percent:45,limit:2},'Queimadura de 45% do dano do golpe ao longo de 3 s. Acumula até 2 vezes.'],[{percent:60,limit:3},'Queimadura de 60% do dano do golpe ao longo de 3 s. Acumula até 3 vezes.']]);assert(!/Vesper|ilus/i.test(JSON.stringify(l)));});
console.log('flame-blade ok');
