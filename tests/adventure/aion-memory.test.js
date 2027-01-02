'use strict';
// 15K.2: a memória de Aion no jogo real, sobre um armazenamento próprio de cada teste.
// Dirigido: a entrada no Refúgio pela antessala. Simulado: a segunda visita da Partida e a vitória da campanha, que o jogo ainda não tem.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),M=require('../../model/AdventureAionMemory'),Store=require('../../utils/AdventureAionStorage'),DT=1/60,KEY='bmAdventureAionMemory';
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);},plain=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const disk=(o={})=>{const m=new Map(Object.entries(o));return {m,ops:[],getItem(k){this.ops.push('r:'+k);return m.has(k)?m.get(k):null;},setItem(k,v){this.ops.push('w:'+k);m.set(k,String(v));},removeItem:k=>m.delete(k)};};
const E={eligibility:l=>{const c=load(3,12,false,'');E.eligibility=c.BMAdventureAionRuntime.diagnostics.eligibility;return E.eligibility(l);}};
const saved=d=>d.m.has(KEY)?JSON.parse(d.m.get(KEY)):null;
/* Uma sessão do navegador. A URL é a de uma Partida comum; o atalho até o Refúgio só entra depois que a Partida começou. */
function boot(d=disk(),{seed=3,extra='',start=true}={}){const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+extra);c.localStorage=d;const s=c.cena1,run=code=>vm.runInContext(code,c);
 const b={c,s,d,A:c.BMAdventureAionRuntime,V:c.BMAdventureRefugeRuntime,B:c.BMAdventureBossRuntime,P:c.BMAdventureMode,C:c.BMAdventureCombat,G:run('BMGameOver'),input:run('input'),url:c.location.search,
  step:(n=1)=>{for(let i=0;i<n;i++)s.passo(DT);},fade:()=>{for(let i=0;i<100&&b.P.transitionActive(s);i++)b.P.tickTransition(s,DT);},
  cross:()=>{b.P.stepPhase(s);const p=b.P.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y,vx:0,vy:0});run('CollisionSystem').sync(s.pc,s.map);assert(b.P.stepPhase(s),'passagem');b.fade();},
  to(room){c.location.search=b.url+'&bmBoss='+room;c.BMTestOpenGate(s);b.cross();c.location.search=b.url;},
  arrive(){b.to('interlude');assert.equal(s._bmAdventure.mapIndex,-4);},settle(){for(let i=0;i<200&&b.V.status(s).stage!=='free';i++)b.step();},refuge(){b.arrive();b.settle();},
  // Segunda visita em diante: o mesmo Refúgio, com a fase seguinte concluída.
  again(){const r=s._bmAdventure;r.phaseIndex++;s.map=Object.create(s.map);b.V.enter(s);for(let i=0;i<90;i++)b.V.step(s,DT,false);},
  next(){assert(c.BMTestCrossRefuge(s),'passagem');b.fade();assert.equal(s._bmAdventure.roomId,'phase-preparation');assert.equal(s._bmAdventure.phaseIndex,1);},
  over(){for(let i=0;i<400&&s.stageIndex!==2;i++)b.G.tick(s,DT);assert.equal(s.stageIndex,2,'Game Over');},
  die(blow=()=>b.C.trap(s,{}),after){s.pc.vidas=1;blow();assert.equal(s.pc.vidas,0);after?.();b.over();},
  // Depois da morte, pelo próprio menu de Game Over; com a Partida em curso, pelo reinício da pausa.
  restart(){if(!b.G.active())return b.P.restart(s);const K=run('BMControls'),native=K.menuPad,old=s._bmAdventure;let on=false;K.menuPad=()=>new Set(on?['confirm']:[]);for(let i=0;i<100;i++)b.G.tick(s,DT);on=true;b.G.tick(s,DT);on=false;for(let i=0;i<200&&s._bmAdventure===old;i++)b.G.tick(s,DT);K.menuPad=native;for(let i=0;i<90;i++)b.G.tick(s,DT);},
  foe:(kind,o={})=>b.C.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,1),x:5,y:5,slot:0,...o}),talos:a=>b.C.projectile(s,{_bmAdventureDamage:1e5,_bmDamageSource:c.BMAdventureBossCatalog.damageSource(c.BMAdventureBossCatalog.get('talos'),a)}),
  totals:()=>{const t=b.A.totals(s);return [t.partidas,t.visits,t.defeats,t.victories];},context:()=>plain(b.A.context(s)),id:()=>b.A.partida(s).id};if(start)b.P.start(s);return b;}
const pending=b=>b.A.milestones(b.s).filter(m=>m.pending).map(m=>m.id);

section('A primeiro encontro',()=>{const b=boot(),{s,A,d}=b;
 assert.deepEqual(b.totals(),[0,0,0,0]);assert.equal(A.lastOutcome(s),null);assert.deepEqual(plain(A.milestones(s)),[]);assert.equal(A.partida(s).eligible,true);assert.equal(d.m.size,0,'1: consultar não grava');
 b.c.BMTestOpenGate(s);b.die();assert.deepEqual(b.totals(),[0,0,0,0],'2');assert.equal(d.m.size,0);assert.equal(A.partida(s).outcome,'defeat');
 b.restart();b.arrive();assert.equal(A.context(s),null);b.step(20);assert.deepEqual(b.totals(),[0,0,0,0],'Lyra ainda surge');b.settle();
 assert.deepEqual(b.totals(),[1,1,0,0],'3');assert.equal(b.V.status(s).talks,0,'4');const c=b.context();
 assert.deepEqual([c.firstEver,c.firstOfRun,c.knownBefore,c.after,c.firstReturn,c.interlude,c.completedPhase],[true,true,false,null,false,1,1],'5');assert.deepEqual([c.before.partidas,c.known.partidas],[0,1],'5: antes e depois');assert.deepEqual(c.milestones.map(m=>m.id),['first-encounter','phase:1','interlude:1']);assert(c.milestones.every(m=>m.fresh&&m.pending));
 for(let i=0;i<5;i++)assert.equal(A.encounter(s),false,'6');b.V.enter(s);b.settle();assert.deepEqual(b.totals(),[1,1,0,0],'6 e 12: a sala refeita é a mesma visita');
 const before=d.ops.length;s.paused=true;for(let i=0;i<30;i++)b.G.tick(s,DT);s.paused=false;b.step(600);for(let i=0;i<50;i++)A.context(s);assert.deepEqual(b.context(),c,'7 e 13');assert.deepEqual(b.totals(),[1,1,0,0]);assert.equal(d.ops.length,before,'nenhum acesso por quadro ou consulta');
 assert.throws(()=>{'use strict';A.profile(s).visits=9;});assert.throws(()=>{'use strict';A.context(s).before.visits=9;});assert.deepEqual(b.totals(),[1,1,0,0]);
 b.next();assert.equal(A.context(s),null,'o contexto é da visita');});

section('B contagem',()=>{const b=boot(),{s,A}=b;b.refuge();const id=b.id();b.again();assert.deepEqual(b.totals(),[1,2,0,0],'8');let c=b.context();assert.deepEqual([c.firstEver,c.firstOfRun,c.knownBefore,c.interlude,c.completedPhase],[false,false,false,2,2]);
 b.again();b.again();b.again();assert.deepEqual(b.totals(),[1,5,0,0],'9 e 14');assert.equal(b.id(),id,'mesma Partida');assert.deepEqual(plain(A.partida(s).interludes),[0,1,2,3,4]);
 const seed=s._bmAdventure.seed;b.restart();assert.equal(s._bmAdventure.seed,seed);assert.notEqual(b.id(),id);b.refuge();assert.deepEqual(b.totals(),[2,6,0,0],'10');c=b.context();assert.deepEqual([c.firstEver,c.firstOfRun,c.knownBefore],[false,true,true]);
 const o=boot(b.d,{seed:77});o.refuge();assert.deepEqual(o.totals(),[3,7,0,0],'11');});

section('C derrotas',()=>{const b=boot(),{s,A,c}=b,last=()=>plain(A.lastDefeat(s));let n=0;
 const fall=(blow,expected,after)=>{b.refuge();b.next();const id=b.id();b.die(blow,after);n++;const d=last();assert.equal(d.run,id);assert.equal(d.phase,2);assert.deepEqual(Object.fromEntries(Object.keys(expected).map(k=>[k,d[k]])),expected);assert.deepEqual(b.totals(),[n,n,n,0]);b.restart();};
 fall(()=>b.C.contact(s,b.foe('ogro')),{category:'enemy',source:'ogro'});
 // 16: histórico anterior não basta.
 const kept=last();b.c.BMTestOpenGate(s);b.die();assert.deepEqual(last(),kept,'16');assert.deepEqual(b.totals(),[n,n,n,0]);b.restart();
 const v=c.BMAdventureElitePlan.catalog[0];fall(()=>b.C.contact(s,b.foe(v.kind,{variantId:v.id,variantClassification:'elite'})),{category:'elite',source:v.kind,variant:v.id});
 fall(()=>b.C.contact(s,{_bmDamageSource:c.BMAdventureBossCatalog.damageSource(c.BMAdventureBossCatalog.get('talos')),_bmAdventureContactDamage:1e4}),{category:'boss',source:'talos',attack:'contact'});
 fall(()=>b.talos('smash'),{category:'boss',source:'talos',attack:'smash'});
 fall(()=>{s.pc.vidas=Math.max(0,s.pc.vidas-b.C.fall(s,'abyss'));},{category:'environment',source:'abyss'});fall(()=>b.C.trap(s,{}),{category:'trap',source:'spikes'});
 fall(()=>{s.pc.vidas=0;},{category:'unknown',source:null});
 fall(()=>{c.BMAdventureStatusSystem.apply(s,s.pc,'burn',{intensity:30,source:{owner:'enemy',id:'t',cause:c.BMAdventureDeathCause.enemy(b.foe('ogro'))}});for(let i=0;i<300&&s.pc.vidas>0;i++)b.C.tickEffects(s,DT);},{category:'enemy',source:'ogro',effect:'burn'});
 // 24 e 25: Game Over repetido, com a entidade já removida.
 const foe=b.foe('ogro');fall(()=>b.C.contact(s,foe),{category:'enemy',source:'ogro'},()=>{b.C.removeEnemy(s,foe);for(const k of Object.keys(foe))delete foe[k];for(let i=0;i<3;i++)b.over();assert.equal(A.defeat(s),false);});
 const t=plain(A.totals(s));assert.deepEqual(t.defeatsBy,{enemy:3,elite:1,boss:2,environment:1,trap:1,unknown:1});assert.deepEqual(t.bosses,{talos:2});
 assert(!/Talos|Ogro|Pancada|Espinhos/.test(b.d.m.get(KEY)),'só identificadores');});

section('D vitórias',()=>{const b=boot(disk(),{seed:6}),{s,A,B}=b;b.to('arena');s.pc.y=340;const talk=i=>{if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);};
 for(let i=0;i<2400&&B.status(s).stage!=='combat';i++)talk(i);const e=B.brain(s).e;e.vidas=1;for(let i=0;i<50&&e.vidas>0;i++)b.C.hitEnemy(s,e,{props:{modelo:'espada'}});assert.equal(e.vidas,0);s.bmResolveEnemyDeath(e);for(let i=0;i<2400&&B.status(s).gate!=='open';i++)talk(i);
 assert.equal(A.partida(s).outcome,null,'26');const p=b.P.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});b.step();const R=b.c.BMAdventurePhaseResults;assert(R.active());R.latch('confirm');for(let i=0;i<200&&s._bmAdventure.mapIndex===-3;i++)b.G.tick(s,DT);b.fade();b.settle();
 assert.deepEqual(b.totals(),[1,1,0,0],'27');assert.equal(b.context().boss,'talos');assert.equal(A.partida(s).eligible,true);
 b.next();assert.equal(A.victory(s),true,'28');assert.deepEqual(b.totals(),[1,1,0,1]);for(let i=0;i<3;i++)assert.equal(A.victory(s),false,'30');b.die();assert.deepEqual(b.totals(),[1,1,0,1],'um desfecho por Partida');
 b.restart();assert.equal(A.victory(s),false,'29');assert.deepEqual(b.totals(),[1,1,0,1]);
 b.restart();b.refuge();b.next();b.die();const o=plain(A.lastOutcome(s)),q=plain(A.profile(s));assert.equal(o.kind,'defeat');assert.equal(q.lastVictory.phase,2);assert(q.lastVictory.event<o.event,'31');});

section('E abandono',()=>{const b=boot(),{s,A}=b;b.c.BMTestOpenGate(s);b.restart();assert.deepEqual(b.totals(),[0,0,0,0],'32');b.refuge();b.next();b.die();const lost=plain(A.lastOutcome(s));
 // 38: reiniciar pelo próprio Game Over.
 const old=s._bmAdventure;b.restart();assert.notEqual(s._bmAdventure,old);
 assert.deepEqual(b.totals(),[1,1,1,0],'38');b.refuge();b.restart();assert.deepEqual(b.totals(),[2,2,1,0],'33 e 36');assert.deepEqual(plain(A.lastOutcome(s)),lost,'37');
 b.refuge();b.P.returnToSelection(s);assert.equal(A.partida(s),null);assert.deepEqual([saved(b.d).partidas,saved(b.d).defeats],[3,1],'34');b.P.start(s);b.refuge();
 const o=boot(b.d);assert.deepEqual(o.totals(),[4,4,1,0],'35: a página fechou no Refúgio');assert.deepEqual(plain(o.A.lastOutcome(o.s)),lost);});

section('F persistência',()=>{const other={'bm.settings':'{"x":1}',bmAdventureUltimateUnlocked:'1'},d=disk(other),b=boot(d);b.refuge();b.next();b.die();const p=plain(b.A.profile(b.s)),o=boot(d);assert.deepEqual(plain(o.A.profile(o.s)),p,'39 e 40');for(const k in other)assert.equal(d.m.get(k),other[k],'48');assert.deepEqual([...d.m.keys()].filter(k=>!(k in other)),[KEY]);
 const S=(m,o={})=>Store.create({key:KEY,storage:()=>m,...o}),e=(run,index=1)=>({type:'encounter',run,index,phase:index}),good=M.write([e('A'),{type:'defeat',run:'A',phase:2,cause:{type:'boss',id:'talos',attack:'smash'}}].reduce(M.apply,M.empty()));
 // 41: o que falta toma o padrão; o que é inválido cai sozinho, e o texto original é guardado antes da gravação.
 assert.deepEqual(M.read('{"schema":1,"partidas":4,"visits":6}').profile.visits,6);assert.equal(M.read('{"schema":1}').state,'ok');
 const bad={...JSON.parse(good),visits:'muitas',bosses:{talos:-3,__proto__x:1,rei:2},lastDefeat:{run:5}},r=M.read(JSON.stringify(bad));assert.equal(r.state,'repaired');assert.deepEqual([r.profile.partidas,r.profile.visits,r.profile.defeats],[1,1,1]);assert.deepEqual(r.profile.bosses,{rei:2});assert.equal(r.profile.lastDefeat,null);assert.equal(r.profile.lastOutcome.kind,'defeat');
 for(const [text,n] of [[JSON.stringify(bad),2],['{"schema":1,"parti',1],['[]',1],['null',1]]){const m=disk({[KEY]:text}),s=S(m);s.open();assert.equal(m.m.get(KEY),text,'ler não grava');s.commit(e('B'));assert.equal(m.m.get(KEY+'.recovery'),text,'42: original preservado');assert.equal(JSON.parse(m.m.get(KEY)).partidas,n);
  m.m.set(KEY,'outro defeito');s.commit(e('C'));assert.equal(m.m.get(KEY+'.recovery'),text);assert.equal(m.m.get(KEY+'.recovery.2'),'outro defeito');}
 // 43: sem conseguir ler, não grava por cima; quando volta, soma ao que estava lá.
 {const m=disk({[KEY]:good}),get=m.getItem;let down=true;m.getItem=function(k){if(down)throw Error('leitura');return get.call(this,k);};const s=S(m);s.open();s.commit(e('B'));assert.equal(s.profile().partidas,1);assert.equal(m.m.get(KEY),good);assert.equal(s.status().persistent,false);down=false;s.commit(e('B',2));assert.deepEqual([s.profile().partidas,s.profile().visits,s.profile().defeats,s.status().pending],[2,3,1,0]);}
 // 44: cheio, ou gravação aceita e descartada.
 for(const broken of [()=>{throw Object.assign(Error('cheio'),{name:'QuotaExceededError'});},()=>{}]){const m=disk({[KEY]:good}),set=m.setItem;m.setItem=broken;const s=S(m);s.open();s.commit(e('B'));s.commit(e('B',2));assert.equal(s.profile().visits,3,'a sessão continua');assert.equal(m.m.get(KEY),good);m.setItem=set;s.commit(e('B',3));assert.equal(JSON.parse(m.m.get(KEY)).visits,4);assert.equal(s.status().pending,0);}
 // Cópia impossível: o original defeituoso fica onde está.
 {const m=disk({[KEY]:'xx'}),set=m.setItem;m.setItem=function(k,v){if(k!==KEY)throw Error('cheio');set.call(this,k,v);};const s=S(m);s.open();s.commit(e('B'));assert.equal(m.m.get(KEY),'xx');assert.equal(s.profile().partidas,1);}
 // 45: sem armazenamento, o jogo inteiro segue.
 for(const dead of [null,new Proxy({},{get(){throw Error('SecurityError');}})]){const x=boot(dead);x.refuge();assert.deepEqual(x.totals(),[1,1,0,0]);x.next();x.die();x.restart();x.refuge();assert.equal(x.context().firstReturn,true);assert.equal(x.A.diagnostics.status(x.s).state,'unavailable');x.P.returnToSelection(x.s);}
 // 46: esquema futuro fica intacto.
 {const future='{"schema":9,"tudo":"novo"}',m=disk({[KEY]:future}),x=boot(m);x.refuge();assert.deepEqual(x.totals(),[1,1,0,0]);assert.equal(m.m.get(KEY),future);assert.deepEqual([...m.m.keys()],[KEY]);}
 // 47: não há esquema anterior; o caminho das migrações é exercitado com um esquema 2 de teste.
 {const up=M.read(good,{1:p=>({...p,visits:p.visits+10})},2);assert.equal(up.state,'ok');assert.equal(up.profile.visits,11);assert.equal(M.read(good,{},2).state,'damaged');}
 // Duas abas somam; uma falha interna não chega ao jogo.
 {const m=disk(),x=S(m),y=S(m);x.open();y.open();x.commit(e('X'));y.commit(e('Y'));x.commit(e('X',2));assert.deepEqual([x.profile().partidas,x.profile().visits],[2,3]);}
 // Tamanho: mil Partidas com muitos chefes e diálogos.
 {let p=M.empty();for(let i=0;i<1000;i++)for(const v of [e('run-'+i),{type:'defeat',run:'run-'+i,phase:2,cause:{type:'boss',id:'chefe-'+i%200,attack:'a'}},{type:'dialogue',id:'d-'+i},{type:'consume',id:'m-'+i,occurrence:1}])p=M.apply(p,v);assert.equal(p.defeats,1000);assert.equal(Object.keys(p.bosses).length,64);assert(M.write(p).length<16384,'tamanho limitado: '+M.write(p).length);}});

section('G marcos',()=>{const b=boot(),{s,A}=b;b.refuge();b.next();b.die();b.restart();b.refuge();let c=b.context();assert.deepEqual([c.after,c.firstReturn,c.lastDefeat.category],['defeat',true,'trap'],'49');assert(pending(b).includes('return-after-defeat'));
 const ops=b.d.ops.length,text=b.d.m.get(KEY);for(let i=0;i<20;i++){A.milestones(s);A.context(s);A.totals(s);A.lastDefeat(s);}assert.equal(b.d.ops.length,ops);assert(pending(b).includes('return-after-defeat'),'51');
 assert.equal(A.select(s,'aion:retorno-1'),true);assert.equal(b.d.m.get(KEY),text,'selecionar não persiste');assert.equal(A.presented(s,'aion:retorno-1'),0);assert.equal(A.partida(s).selected,'aion:retorno-1');
 assert.equal(A.consume(s,'return-after-defeat'),true,'52');const after=b.d.m.get(KEY);assert.equal(A.consume(s,'return-after-defeat'),false,'53');assert.equal(A.consume(s,'inexistente'),false);assert.equal(b.d.m.get(KEY),after);
 assert.equal(A.present(s,'aion:retorno-1',['first-encounter','reunion']),true);assert.equal(A.presented(s,'aion:retorno-1'),1);assert(!pending(b).some(m=>['first-encounter','reunion','return-after-defeat'].includes(m)));assert.equal(A.present(s,'texto com espaços'),false);
 assert.deepEqual(b.context(),c,'55: a visita não muda');b.next();b.die();b.restart();b.refuge();assert(pending(b).includes('return-after-defeat'),'54');assert(!pending(b).includes('first-encounter'));
 // Retorno só uma vez por desfecho; o acontecimento não contado continua disponível.
 b.restart();b.refuge();c=b.context();assert.deepEqual([c.after,c.firstReturn],['defeat',false]);assert(pending(b).includes('return-after-defeat'));
 b.next();A.victory(s);b.restart();b.refuge();c=b.context();assert.deepEqual([c.after,c.firstReturn,c.known.victories],['victory',true,1],'50');assert(pending(b).includes('return-after-victory')&&pending(b).includes('victories'));A.consume(s,'victories');
 b.next();A.victory(s);b.restart();b.refuge();assert.equal(A.milestones(s).find(m=>m.id==='victories').occurrence,2);assert(pending(b).includes('victories'),'segunda vitória');
 for(let i=0;i<2;i++){b.next();b.die(()=>b.talos('charge'));b.restart();b.refuge();}assert.equal(A.milestones(s).find(m=>m.id==='boss-defeats:talos').occurrence,2);
 b.again();b.again();assert.deepEqual(b.context().milestones.filter(m=>m.fresh).map(m=>m.id),['phase:3','interlude:3']);});

section('H isolamento',()=>{const real=M.write([{type:'encounter',run:'A',index:1,phase:1},{type:'defeat',run:'A',phase:2,cause:null}].reduce(M.apply,M.empty())),touched=d=>d.ops.filter(o=>o.endsWith(':'+KEY));
 // 56: nem lê, nem grava.
 {const d=disk({[KEY]:real}),b=boot(d,{start:false}),R=vm.runInContext('BMRun',b.c);R.rebuild(b.s,{mode:'selection',option:null,seed:3},()=>{});assert.equal(b.A.encounter(b.s),false);assert.equal(b.A.defeat(b.s),false);assert.equal(b.A.victory(b.s),false);assert.equal(b.A.profile(b.s),null);assert.deepEqual(touched(d),[]);}
 // 58, 59 e os demais acessos dirigidos: a Partida tem memória, mas só a da página.
 for(const q of ['bmBoss=arena','bmBoss=interlude','bmBoss=results','bmRefugeDebug=1','bmRefugePortals=2','bmRefugeTalk=1','bmAdventureHP=1','bmAdventureConsumables=demo','bmAdventureUltimate=demo','bmAdventureTheme=fortaleza','bmAlgoNovo=1','bmAdventurePlanning=shadow']){assert.equal(E.eligibility({search:'?seed=3&'+q,pathname:'/index.html'}).store,'temporary',q);}
 for(const q of ['','?seed=3','?seed=3&rooms=12','?seed=9&bmAdventureIntro=0&bmAdventurePlanning=worker'])for(const p of ['/','/index.html','/jogo/index.html'])assert.equal(E.eligibility({search:q,pathname:p}).store,'profile',q);
 // 57
 for(const p of fs.readdirSync(root).filter(f=>/-lab\.html$/.test(f)))for(const q of ['','?bmAdventureIntro=0','?bmAionMemory=1'])assert.equal(E.eligibility({search:q,pathname:'/'+p}).store,'temporary',p);
 {const d=disk({[KEY]:real}),b=boot(d,{extra:'&bmBoss=interlude'});b.refuge();assert.deepEqual(b.totals(),[1,1,0,0],'começa vazia');b.next();b.die();assert.deepEqual(touched(d),[]);assert.equal(d.m.get(KEY),real);assert.equal(d.m.size,1);}
 // Ferramentas do console tiram a Partida da memória real; o encontro já ocorrido fica.
 {const d=disk(),b=boot(d);b.refuge();b.next();b.B.tools.kill(b.s);assert.equal(b.A.partida(b.s).eligible,false);b.die();assert.equal(saved(d).defeats,0);assert.equal(saved(d).partidas,1);}
 {const d=disk(),b=boot(d);b.s.pc.atravessa=1;b.refuge();assert.equal(saved(d),null,'noclip');}
 // 60: perfil próprio, em outra chave.
 {const d=disk({[KEY]:real}),b=boot(d,{extra:'&bmBoss=interlude&bmAionMemory=1'});b.refuge();assert.deepEqual(touched(d),[]);assert.equal(d.m.get(KEY),real);assert.equal(JSON.parse(d.m.get(KEY+'.diagnostic')).partidas,1);const o=boot(d,{extra:'&bmAionMemory=1'});assert.equal(o.totals()[0],1,'continua entre sessões');}
 // 61 e 62: a mesma fase, conheça Aion zero ou centenas de Partidas; o Worker não a recebe.
 {const plan=(d,extra='')=>{const c=load(3,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+extra);c.localStorage=d;const s=c.cena1,Z=c.BMAdventurePhaseMaterialization;let pkg,cfg;c.BMAdventurePhaseMaterialization={...Z,prepareLocal(p,g,...a){pkg=JSON.stringify(p);cfg=JSON.stringify(g);return Z.prepareLocal(p,g,...a);}};
   let rolls=0;c.countRoll=()=>rolls++;vm.runInContext('{const r=Math.random;Math.random=()=>{countRoll();return r();};}',c);c.BMAdventureMode.start(s);c.BMTestEnterDungeon(s);assert(pkg);return {pkg,cfg,rolls,boss:c.BMAdventureBossRuntime.bossOf(s).id,known:c.BMAdventureAionRuntime.totals(s).partidas};};
  let many=M.empty();for(let i=0;i<300;i++)for(const v of [{type:'encounter',run:'r'+i,index:1,phase:1},{type:i%2?'defeat':'victory',run:'r'+i,phase:2,cause:null}])many=M.apply(many,v);
  const a=plan(disk()),z=plan(disk({[KEY]:M.write(many)}));assert.deepEqual([a.known,z.known],[0,300]);assert.equal(z.pkg,a.pkg);assert.equal(z.cfg,a.cfg);assert.equal(z.rolls,a.rolls);assert.equal(z.boss,a.boss);
  assert(!/Aion/.test(['AdventurePlanningWorker','AdventurePlanningWorkerDependencies','AdventurePlanningProtocol','AdventurePlanningTransport'].map(f=>fs.readFileSync(path.join(root,'model',f+'.js'),'utf8')).join('')));}
 assert(!/Math\.random\(/.test(['model/AdventureAionMemory.js','utils/AdventureAionStorage.js','utils/AdventureAionRuntime.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('')));
 // Uma falha interna não chega ao jogo.
 {const b=boot();b.c.BMAdventurePhaseStats;b.c.BMAdventureDeathCause={...b.c.BMAdventureDeathCause,snapshot(){throw Error('teste');}};b.refuge();b.next();b.s.pc.vidas=1;b.C.trap(b.s,{});b.G.tick(b.s,DT);assert(b.s.paused,'a morte segue');}});


section('diagnóstico',()=>{const D=require('../../utils/AdventureAionDiagnostics');for(const name of Object.keys(D.scenarios)){const d=disk(),b=boot(d,{extra:'&bmBoss=interlude&bmAionMemory='+name});b.refuge();const c=b.context(),t=b.totals(),lines=b.c.BMAdventureAionDiagnostics.lines(b.A,b.s).join('\n');assert(/Elegível para a memória real: não/.test(lines));assert.equal(saved(d),null);
  const want={vazio:[1,1,0,0],segundo:[1,2,0,0],reencontro:[2,2,0,0],derrota:[2,2,1,0],vitoria:[2,2,0,1],vitorias:[4,4,0,3],repetidas:[4,4,3,0],ambiente:[2,2,1,0],desconhecida:[2,2,1,0],abandonada:[3,3,1,0],antes:[2,2,1,0],terceiro:[3,3,0,0],lembrado:[3,3,0,0],ineditos:[3,3,0,0],repetidos:[3,3,0,0]}[name];assert.deepEqual(t,want,name);
  assert.equal(c.firstEver,name==='vazio');assert.equal(c.firstReturn,['derrota','vitoria','vitorias','repetidas','ambiente','desconhecida','antes'].includes(name),name);}});

// Seis Partidas no mesmo perfil, com a página recarregada entre elas.
section('certificação',()=>{const d=disk();let b;const open=()=>{b=boot(d);return b;},is=(w,m)=>{assert.deepEqual(b.totals(),w,m);assert.deepEqual((({partidas:p=0,visits:v=0,defeats:x=0,victories:y=0})=>[p,v,x,y])(saved(d)??{}),w,m+' gravada');};
 open();b.c.BMTestEnterDungeon(b.s);b.die();assert.equal(saved(d),null,'A');assert.deepEqual(b.totals(),[0,0,0,0]);
 open();b.refuge();b.again();const B=b.id();b.die(()=>b.talos('smash'));is([1,2,1,0],'B');const lost=plain(b.A.lastDefeat(b.s));assert.equal(lost.run,B);
 open();b.c.BMTestEnterDungeon(b.s);const text=d.m.get(KEY);b.die();is([1,2,1,0],'C');assert.equal(d.m.get(KEY),text);assert.deepEqual(plain(b.A.lastDefeat(b.s)),lost);
 open();b.refuge();assert.equal(b.context().firstReturn,true);b.restart();is([2,3,1,0],'D');assert.equal(b.A.lastOutcome(b.s).run,B);
 open();b.refuge();assert.deepEqual([b.context().after,b.context().firstReturn],['defeat',false]);b.again();b.again();assert(b.A.victory(b.s));is([3,6,1,1],'E');assert.equal(b.A.lastOutcome(b.s).kind,'victory');
 open();b.refuge();is([4,7,1,1],'F');const c=b.context();assert.deepEqual([c.after,c.firstReturn,c.firstEver,c.knownBefore],['victory',true,false,true]);assert.deepEqual(plain(b.A.lastDefeat(b.s)),lost);});
console.log('aion-memory: ok');
