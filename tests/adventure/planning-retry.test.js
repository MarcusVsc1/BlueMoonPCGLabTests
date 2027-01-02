'use strict';
// 15N.2: depois de recusadas todas as tentativas, tocar no portão planeja a fase com outra sequência, e a partida fica como estava. node planning-retry.test.js [trecho do nome]
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..'),load=require('../core/game-loader').createLoader(root,{preparation:'current'});
const R=require('../../model/AdventurePlanningRecovery'),plain=v=>JSON.parse(JSON.stringify(v)),settle=()=>new Promise(r=>setImmediate(()=>setImmediate(r)));
const F2='bmAdventureIntro=0&bmAdventurePhase=2&bmAdventureDestination=cavernas&bmAdventureLevel=9&bmAdventureDifficulty=4',SEED='73:fase:2:cavernas';
// Cada pedido ao planejador, com a seed; recusa ou falha enquanto `bad` disser.
function watch(c,bad){const seen=[],O=c.BMAdventureObstaclePackage;c.BMAdventureObstaclePackage={...O,create(cfg,...a){seen.push(cfg.seed);const e=bad(seen.length,cfg);if(e)throw e;return O.create(cfg,...a);}};return seen;}
const refusal=()=>R.refusal('recusa de teste');
function boot(mode,before){const c=load(73,12,false,F2+'&bmAdventurePlanning='+mode);c.console={...console,error(){}};before?.(c);vm.runInContext('globalThis.s=cena1;BMAdventureMode.start(s);',c);const {gate}=c.BMAdventurePreparation.layout,s=c.s;
 const step=(n=1)=>{c.n=n;return plain(vm.runInContext(`(()=>{for(let i=0;i<n;i++){s._bmTimingStep=.1;BMAdventurePhases.advance(s,()=>{throw Error('mapa');});}return BMAdventureAntechamberRuntime.status(s);})()`,c));};
 const away=()=>{s.pc.x=(gate.x+gate.w/2)*32;s.pc.y=(gate.y+5)*32;return step(2);},touch=(n=1)=>{away();s.pc.y=(gate.y+1.2)*32;return step(n);};
 return {c,s,step,away,touch,status:()=>plain(c.BMAdventurePhases.planningStatus(s)),hero:()=>plain(vm.runInContext(`(()=>{const flat=(o,skip=[])=>Object.fromEntries(Object.entries(o).filter(([k,v])=>!skip.includes(k)&&['number','string','boolean'].includes(typeof v))),run=s._bmAdventure;return {pc:flat(s.pc,['x','y','vx','vy','direcao','frame','pose']),run:flat(run),more:JSON.stringify(Object.entries(run).filter(([,v])=>v&&typeof v==='object').map(([k,v])=>{try{return [k,JSON.stringify(v)]}catch(e){return [k]}})),bag:JSON.stringify(Object.entries(s.inventory??{}).filter(([,v])=>typeof v!=='function').map(([k,v])=>{try{return [k,JSON.stringify(v)]}catch(e){return [k]}})),phases:JSON.stringify(BMAdventureCampaign.offer?.(run)??null)};})()`,c))};}
const sections={
 'a conta das tentativas: cada rodada continua a anterior'(){
  const seeds=[],no=c=>{seeds.push(c.seed);throw refusal();};for(const round of [undefined,1,2])assert.throws(()=>R.plan({seed:'9',...(round?{round}:{})},no),e=>R.exhausted(e.message));
  assert.deepEqual(seeds,['9',...Array.from({length:11},(_,i)=>'9:retry:'+(i+1))]);assert.equal(new Set(seeds).size,12);
  const cfg={seed:'9',round:2},p=R.plan(cfg,c=>c.seed.endsWith(':9')?{seed:c.seed}:no(c));assert.deepEqual(p.recovery,{seed:'9',attempt:9,causes:['recusa de teste']});assert(R.valid(p.recovery,cfg));
  for(const other of [{seed:'9'},{seed:'9',round:1},{seed:'9',round:3}])assert(!R.valid(p.recovery,other));const first=R.plan({seed:'9',round:1},c=>({seed:c.seed}));assert.deepEqual(first.recovery,{seed:'9',attempt:4,causes:[]},'a rodada sempre diz de onde veio');
  const P=require('../../model/AdventurePlanningProtocol');assert.throws(()=>P.validatePackage({phaseId:0},{round:1},0),/recovery round/);},
 'sem Worker: recusa, novo toque e sucesso'(){
  const g=boot('sync'),seen=watch(g.c,n=>n<=8&&refusal()),shut=g.step(40);assert(R.exhausted(shut.error));assert.equal(shut.phase,'closed');assert.deepEqual(seen,[SEED,...[1,2,3].map(n=>SEED+':retry:'+n)]);
  g.away();g.step(50);assert.equal(seen.length,4,'nada recomeça sozinho');const before=g.hero();
  const again=g.touch(30);assert(R.exhausted(again.error));assert.deepEqual(seen.slice(4),[4,5,6,7].map(n=>SEED+':retry:'+n));assert.equal(seen.length,8,'ficar no portão não repete');
  const open=g.touch();assert.equal(open.phase,'opening');assert.equal(open.error,null);assert.deepEqual([...new Set(seen.slice(8))],[SEED+':retry:8']);const told=g.status();
  assert.deepEqual(told.recovery,{seed:SEED,attempt:8,causes:[]});assert.equal(told.round,2);assert.deepEqual(told.refused.map(r=>[r.seed,r.round,R.exhausted(r.reason)]),[[SEED,0,true],[SEED,1,true]],'o que falhou também fica registrado');assert.deepEqual(g.hero(),before,'a partida não muda');
  // O mesmo caminho dá a mesma fase, e a fase seguinte não herda a rodada.
  const h=boot('sync');watch(h.c,n=>n<=8&&refusal());h.step(40);h.touch();h.touch();const text=x=>x.c.BMAdventurePlanningProtocol.encode(x.c.BMAdventurePhases.published(x.s).graph);assert.equal(text(h),text(g));
  const phases=g.c.BMAdventurePhases;vm.runInContext('s._bmAdventure={...s._bmAdventure,phaseIndex:0,seed:"5"};',g.c);assert.equal(phases.planningStatus(g.s).round,undefined);},
 'erro de programação: aparece, e o toque repete as mesmas entradas'(){
  const g=boot('sync'),seen=watch(g.c,n=>n<=2&&TypeError('defeito')),shut=g.step(40);assert.equal(shut.error,'defeito');assert.deepEqual(seen,[SEED]);assert.equal(g.touch(5).error,'defeito');assert.deepEqual(seen,[SEED,SEED]);assert.equal(g.status().round,undefined);
  assert.equal(g.touch().phase,'opening');assert.deepEqual([...new Set(seen)],[SEED]);assert.equal(g.status().recovery,undefined);},
 async 'com Worker: um pedido por rodada, aviso na tela e uma publicação'(){
  const jobs=[],workers={live:0,closed:0};let run=0,now=null;const fake={beginRun(){now=null;return 'run-'+(++run);},async connect(){workers.live++;},plan(cfg){const id='run-'+run;return new Promise((ok,no)=>jobs.push({cfg,no,ok:pkg=>{const identity={runId:id,requestId:'r'+jobs.length,phaseId:1,revision:jobs.length,contentKey:'a'.repeat(64)};now={identity,pkg};ok({identity,package:pkg});}}));},invalidate(){now=null;workers.closed++;},close(){},snapshot:()=>({state:now?'ready':'pending',runId:now?.identity.runId,identity:now?.identity,workerStarts:1}),peek:id=>now&&id.runId===now.identity.runId?now.pkg:null};
  const g=boot('worker',c=>{const L=c.BMAdventurePlanningLifecycle;c.BMAdventurePlanningLifecycle={...L,...L.create({transportFactory:()=>fake,clock:()=>0,schedule:()=>1,unschedule(){}})};}),here=watch(g.c,()=>null),plan=cfg=>{g.c.input=cfg;return vm.runInContext('BMAdventurePlanningProtocol.copy(BMAdventurePhasePuzzles.planPhase(input,BMAdventurePuzzleNative.dependencies()))',g.c);};
  const exhausted=Error('Fase recusada em todas as tentativas (4): a | b | c | d');await settle();assert.equal(jobs.length,1);assert.equal(jobs[0].cfg.round,undefined);assert.equal(g.step(40).phase,'closed');const before=g.hero();
  jobs[0].no(exhausted);await settle();assert(R.exhausted(g.step(2).error));g.away();g.step(20);await settle();assert.equal(jobs.length,1,'nada recomeça sozinho');
  let st=g.touch();assert.deepEqual([st.phase,st.error,st.again],['closed',null,true],'preparando de novo');for(let i=0;i<5;i++)g.touch(3);await settle();assert.equal(jobs.length,2,'toques repetidos não pedem outra vez');assert.equal(jobs[1].cfg.round,1);assert.equal(g.status().state,'pending');
  jobs[1].no(exhausted);await settle();st=g.step(3);assert(R.exhausted(st.error)&&!st.again);g.touch();await settle();assert.equal(jobs.length,3);assert.equal(jobs[2].cfg.round,2);assert.equal(here.length,0,'nada é planejado na página');
  const pkg=plan(jobs[2].cfg);assert.equal(pkg.seed,SEED+':retry:8');here.length=0;jobs[2].ok(pkg);await settle();assert.equal(g.status().state,'published');const published=g.c.BMAdventurePhases.published(g.s);jobs[1].ok(pkg);jobs[0].ok(pkg);await settle();
  assert.equal(g.c.BMAdventurePhases.published(g.s),published,'uma publicação');assert.equal(g.step().phase,'opening');assert.deepEqual(g.status().recovery,{seed:SEED,attempt:8,causes:[]});assert.deepEqual(g.hero(),before,'a partida não muda');g.touch(3);await settle();assert.equal(jobs.length,3);assert.equal(here.length,0);
  // Sem Worker nem página: o mesmo plano.
  assert.equal(g.c.BMAdventurePlanningProtocol.encode(plan(jobs[2].cfg)),g.c.BMAdventurePlanningProtocol.encode(pkg));
  // Outra partida começa enquanto a resposta não chega: ela não é desta.
  vm.runInContext('BMAdventureMode.returnToSelection(s);BMAdventureMode.start(s);',g.c);await settle();const k=jobs.length;assert.equal(k,4);vm.runInContext('BMAdventureMode.returnToSelection(s);BMAdventureMode.start(s);',g.c);await settle();assert.equal(jobs.length,5);jobs[3].ok(plan(jobs[3].cfg));await settle();assert.equal(g.status().state,'pending','resposta obsoleta');
  // Falha de transporte: a mesma rodada, na página.
  here.length=0;jobs[4].no(Error('Worker error: rede'));await settle();assert.equal(g.status().state,'fallback');assert.equal(g.step(40).error,null);assert.deepEqual([...new Set(here)],[SEED]);assert.deepEqual([g.status().state,g.status().round],['local',undefined]);},
};
(async()=>{const only=process.argv[2];let n=0;for(const [name,f] of Object.entries(sections))if(!only||name.includes(only)){await f();n++;console.log('ok',name);}assert(n,'nenhum trecho');})().catch(e=>{console.error(e);process.exit(1);});
