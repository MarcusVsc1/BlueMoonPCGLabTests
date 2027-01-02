'use strict';
// 15K.3: os diálogos de Aion — catálogo, condições, sorteio e a conversa no jogo real, pelo laço principal, com um armazenamento próprio de cada teste.
// Dirigido: a entrada no Refúgio pela antessala. Simulado: a segunda visita da mesma Partida, que o jogo ainda não tem.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),D=require('../../model/AdventureAionDialogues'),M=require('../../model/AdventureAionMemory'),DT=1/60,KEY='bmAdventureAionMemory';
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);},plain=v=>JSON.parse(JSON.stringify(v)),ids=l=>l.map(d=>d.id);
const disk=(o={})=>{const m=new Map(Object.entries(o));return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,String(v));},removeItem:k=>m.delete(k)};};
const saved=d=>d.m.has(KEY)?JSON.parse(d.m.get(KEY)):null;
const known=(n,...told)=>M.write([...Array.from({length:n},(_,i)=>({type:'encounter',run:'r'+i,index:1,phase:1})),...told.map(id=>({type:'dialogue',id}))].reduce(M.apply,M.empty()));
const START=['D05','D06','D07','D08','D09','D11','D12','D15'],TALKS=D.dialogues.filter(d=>!d.auto).map(d=>d.id);
/* extra: parâmetros da URL inteira; via: só durante a entrada, para o perfil continuar o de uma Partida comum. */
function boot(d=disk(),{extra='',via=''}={}){const c=load(3,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+extra);c.localStorage=d;const s=c.cena1,run=x=>vm.runInContext(x,c),K=run('BMControls'),pad=new Set();K.menuPad=()=>new Set(pad);
 const b={c,s,d,A:c.BMAdventureAionRuntime,T:c.BMAdventureAionTalk,V:c.BMAdventureRefugeRuntime,B:c.BMAdventureBossRuntime,P:c.BMAdventureMode,G:run('BMGameOver'),input:run('input'),music:[],sounds:[],
  tick:(n=1)=>{for(let i=0;i<n;i++)b.G.tick(s,DT);},put:(x,y)=>{Object.assign(s.pc,{x,y,vx:0,vy:0});run('CollisionSystem').sync(s.pc,s.map);},
  fade:()=>{for(let i=0;i<100&&b.P.transitionActive(s);i++)b.P.tickTransition(s,DT);},
  cross:()=>{b.P.stepPhase(s);const p=b.P.phaseStatus(s).portals[0];b.put(p.x,p.y);assert(b.P.stepPhase(s));b.fade();},
  arrive(){const url=c.location.search;c.location.search=url+'&bmBoss=interlude'+via;c.BMTestOpenGate(s);b.cross();assert.equal(s._bmAdventure.mapIndex,-4);c.location.search=url+via;},
  // Até Lyra surgir: com diálogo automático ela já está a caminho de Aion.
  appear(){for(let i=0;i<200&&b.V.status(s).stage!=='free';i++)b.tick();},
  phase:()=>b.T.status(s)?.phase??null,on:()=>b.T.status(s)?.dialogue??null,tap(k,n=2){pad.add(k);b.tick(n);pad.delete(k);b.tick(2);},hold:(k,on=true)=>on?pad.add(k):pad.delete(k),
  // Confirma até a conversa sair da tela.
  read(){b.tick();const talk=()=>b.B.talking(s);assert(talk());for(let i=0;i<400&&talk();i++)b.tap('confirm');assert(!talk());b.tick(3);},skip(){b.tick(20);b.tap('back');for(let i=0;i<30&&b.B.talking(s);i++)b.tick();b.tick(3);},
  walk(){for(let i=0;i<300&&!b.B.talking(s);i++)b.tick();},refuge(){b.arrive();b.appear();if(b.phase()==='approach'){b.walk();b.read();}b.tick(2);},
  act(n=1){b.input.comandos.espada.valor=1;b.tick(n);b.input.comandos.espada.valor=0;b.tick(2);},menu(){b.put(432,455);b.act();assert.equal(b.phase(),'menu');b.tap('down');b.tap('down');assert.equal(b.T.status(s).choice,2,'Conversar');},
  // Uma conversa inteira, a partir do menu: o id contado, ou null na frase de encerramento.
  talk(){assert.equal(b.phase(),'menu');b.tap('confirm');const id=b.on();b.read();assert.equal(b.phase(),'menu');return id;},
  again(){const r=s._bmAdventure;r.phaseIndex++;s.map=Object.create(s.map);b.V.enter(s);for(let i=0;i<90;i++)b.V.step(s,DT,false);},facts:()=>b.T.facts(s),partida:()=>plain(b.A.partida(s))};
 const t=s.gamer.tema;t.play=function(){this.paused=false;b.music.push(this.src);return Promise.resolve();};const play=s.assets.play;s.assets.play=function(k,...a){b.sounds.push(k);return play?.call(this,k,...a);};
 b.P.start(s);b.tick(2);return b;}
// Os fatos de uma visita, sem o jogo.
const facts=(before=0,o={})=>{const base=[...Array.from({length:before},(_,i)=>({type:'encounter',run:'r'+i,index:1,phase:1}))].reduce(M.apply,M.empty()),e={type:'encounter',run:'agora',index:1,phase:1};return {context:M.context(base,M.apply(base,e),e),portals:1,told:[],visit:[],shown:{},pending:[],...o};};

section('A catálogo',()=>{assert.deepEqual(ids(D.dialogues),Array.from({length:15},(_,i)=>'D'+String(i+1).padStart(2,'0')));assert.equal(new Set(ids(D.dialogues)).size,15);
 assert.deepEqual(D.dialogues.map(d=>d.pages.length),[10,7,6,6,6,6,6,6,6,6,7,6,6,5,6]);assert.deepEqual(D.dialogues.filter(d=>d.auto).map(d=>d.id),['D01','D02']);
 for(const p of [...D.dialogues.flatMap(d=>d.pages),...D.farewells.flat()]){assert([['Lyra','lyra'],['Aion','aion']].some(([a,b])=>p.speaker===a&&p.portrait===b));assert(/^[A-ZÉÚ].*[.?!]$/.test(p.text),p.text);assert.equal(p.text,p.text.trim());assert(Object.isFrozen(p));}
 // As falas aprovadas, letra por letra: qualquer mudança nelas precisa passar pelo usuário.
 const digest=require('node:crypto').createHash('sha256').update(D.dialogues.map(d=>d.id+'\n'+d.pages.map(p=>p.speaker+': '+p.text).join('\n')).join('\n\n')).digest('hex').slice(0,16);assert.equal(digest,'89cc30c1dccebce5');
 const seen=(id,path=[])=>{assert(!path.includes(id),'dependência circular');for(const n of D.get(id).needs){assert(D.get(n),n);seen(n,[...path,id]);}};for(const id of ids(D.dialogues))seen(id);
 assert.equal(D.farewells.length,3);assert(!/\bd\.(title|category)|dialogue\.(title|category)/.test(fs.readFileSync(path.join(root,'utils/AdventureAionTalk.js'),'utf8')),'nada disso chega ao jogador');});

section('B elegibilidade',()=>{const auto=f=>D.automatic(f)?.id??null,has=(f,id)=>ids(D.voluntary(f)).includes(id);
 assert.equal(auto(facts(0)),'D01');assert.equal(auto(facts(1)),'D02');for(const n of [2,9])assert.equal(auto(facts(n)),'D02','perfil anterior aos diálogos');assert.equal(auto(facts(5,{shown:{D02:1}})),null);assert.equal(auto(facts(0,{shown:{D01:1}})),null);assert.equal(auto(facts(1,{shown:{D01:1,D02:1}})),null);
 // Marco pendente de uma visita anterior não faz desta a primeira.
 assert.equal(auto(facts(2,{shown:{D02:1},pending:['first-encounter','reunion']})),null);assert.equal(auto(facts(1,{pending:['first-encounter']})),'D02');
 assert.deepEqual(ids(D.voluntary(facts(0))),START);assert(!has(facts(0),'D03'));assert(has(facts(1),'D03')&&!has(facts(1),'D04')&&has(facts(1),'D14'));assert(!has(facts(1,{told:['D01']}),'D03'));assert(has(facts(2),'D03')&&has(facts(2),'D04'));
 for(const id of ['D01','D03'])assert(!has(facts(2,{told:[id]}),'D03'),'já conhece o nome');assert(has(facts(2,{told:['D02']}),'D03'));assert(has(facts(2,{shown:{D01:1,D03:4}}),'D03'),'nome aprendido em outra Partida não vale');
 assert(!has(facts(1,{shown:{D08:3}}),'D10'));assert(has(facts(0,{told:['D08']}),'D10'));assert(!has(facts(0),'D13')&&has(facts(0,{portals:2}),'D13'));assert(!has(facts(0,{visit:['D05']}),'D05'));
 assert.deepEqual(D.voluntary({...facts(0),context:null}),[]);
 // Uma vez por ocorrência: vale enquanto o marco está pendente.
 const list=[{id:'X',needs:[],repeat:'occurrence',milestone:'m',when:()=>true}];assert.equal(D.voluntary(facts(0),list).length,0);assert.equal(D.voluntary(facts(0,{pending:['m'],shown:{X:1}}),list).length,1);});

section('C sorteio',()=>{const stream=require('../../model/AdventureBossCatalog').stream,r=stream('teste'),count={};for(let i=0;i<8000;i++){const id=D.draw(facts(0),r).id;count[id]=(count[id]??0)+1;}assert.deepEqual(Object.keys(count).sort(),START);for(const n of Object.values(count))assert(Math.abs(n-1000)<130,'uniforme '+n);
 const all=Object.fromEntries(TALKS.map(id=>[id,1])),{D12,D15,...old}=all,seen=new Set();for(let i=0;i<200;i++)seen.add(D.draw(facts(1,{shown:old}),r).id);assert.deepEqual([...seen].sort(),['D12','D15'],'inéditos primeiro');
 seen.clear();for(let i=0;i<400;i++)seen.add(D.draw(facts(1,{shown:all}),r).id);assert.deepEqual([...seen].sort(),[...START,'D03','D14'].sort(),'sem inéditos, os repetíveis');assert.equal(D.draw(facts(0,{visit:START}),r),null);
 const w=[{id:'A',weight:3},{id:'B'}].map(d=>({...d,needs:[],repeat:'visits',when:()=>true}));let a=0;for(let i=0;i<4000;i++)a+=D.draw(facts(0),r,w).id==='A';assert(Math.abs(a-3000)<130,'pesos');
 assert.equal(D.draw(facts(0),()=>.9999999).id,'D15');assert(!/Math\.random/.test(['model/AdventureAionDialogues.js','utils/AdventureAionTalk.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('')));});

section('D primeiro encontro',()=>{const b=boot(),{s,A,B,V,d}=b;b.arrive();assert.equal(b.phase(),'idle');b.input.comandos.direita.valor=1;b.appear();assert.equal(b.phase(),'approach');assert.equal(A.totals(s).visits,1,'encontro antes da conversa');assert(B.locked(s)&&B.modal(s));
 // Anda até a frente de Aion na velocidade dela, sem salto; os comandos do jogador não valem.
 const speed=b.c.BMAdventureCombat.speed(s,s.pc.standardSpd);let y=s.pc.y;for(let i=0;i<300&&!B.talking(s);i++){b.tick();assert(Math.abs(s.pc.y-y)<=speed*DT+.01);assert.equal(s.pc.x,432);y=s.pc.y;}b.input.comandos.direita.valor=0;assert(V.status(s).near);assert(s.pc.y>=440&&s.pc.y<=460);assert.equal(s.pc.direcao,3);
 assert.equal(b.on(),'D01');assert.equal(A.presented(s,'D01'),0,'iniciado não é contado');const at=[s.pc.x,s.pc.y];b.input.comandos.cima.valor=1;b.input.comandos.espada.valor=1;b.tick(30);assert.deepEqual([s.pc.x,s.pc.y],at);assert.equal(s.spritesT.length,0);for(const k of ['cima','espada'])b.input.comandos[k].valor=0;
 const music=b.music.length;b.read();assert.equal(A.presented(s,'D01'),1);assert.equal(b.phase(),'idle','o menu não abre sozinho');b.tick(3);assert(!B.locked(s)&&!B.modal(s));assert.equal(b.music.length,music);assert.deepEqual([b.partida().told,b.partida().visit],[['D01'],{told:['D01'],talks:0}]);
 const pending=A.milestones(s).filter(m=>m.pending).map(m=>m.id);assert(!pending.includes('first-encounter'));assert.equal(saved(d).dialogues.D01,1);assert.equal(saved(d).consumed['first-encounter'],1);assert(!/Aion|fortaleza/.test(d.m.get(KEY)),'só identificadores');
 y=s.pc.y;b.input.comandos.baixo.valor=1;b.tick(5);assert(s.pc.y>y,'controle de volta');b.input.comandos.baixo.valor=0;
 // A sala refeita não repete nada; a segunda visita também não.
 s.map=Object.create(s.map);V.enter(s);b.appear();b.tick(5);assert.equal(b.phase(),'idle');b.again();assert.equal(b.phase(),'idle');assert.equal(A.presented(s,'D01'),1);
 // Abandonada sem desfecho: a Partida seguinte é um reencontro.
 b.P.restart(s);b.tick(2);assert.deepEqual(b.partida().told,[],'Lyra não se lembra');b.arrive();b.appear();b.walk();assert.equal(b.on(),'D02');b.read();assert(ids(D.voluntary(b.facts())).includes('D03'),'D03 já no primeiro reencontro');assert.equal(D.knows(b.facts(),'aion-name'),false);assert(!A.milestones(s).find(m=>m.id==='reunion').pending);
 const o=boot(d);o.arrive();o.appear();o.tick(5);assert.equal(o.phase(),'idle','terceira Partida, outra sessão');assert.deepEqual([saved(d).dialogues.D01,saved(d).dialogues.D02],[1,1]);assert(ids(D.voluntary(o.facts())).includes('D03'));});

section('E interrupção',()=>{const b=boot(),{s,A,d}=b;b.arrive();b.appear();b.walk();
 // O automático não se cancela, em nenhum momento, nem segurando: só as confirmações o levam ao fim.
 const text=d.m.get(KEY);for(const k of ['back','start'])for(let i=0;i<4;i++){b.tap(k,i*20+2);b.tick(20);assert(b.B.talking(s)&&b.on()==='D01',k);}b.hold('back');b.tick(200);b.hold('back',false);b.tick(2);assert(b.B.talking(s));assert.equal(d.m.get(KEY),text);b.read();assert.equal(A.presented(s,'D01'),1);assert.equal(b.phase(),'idle');b.tick(3);assert(!b.B.locked(s));
 b.menu();b.tap('confirm');assert(b.on());b.skip();assert.equal(b.phase(),'menu');assert.deepEqual(b.partida().visit,{told:['D01'],talks:0});assert.equal(b.partida().selected,null);
 // Fechar com a última fala já inteira na tela é ter ouvido tudo.
 b.tap('confirm');const id=b.on();for(let i=0;i<400&&!b.B.status(s).read;i++)b.tap('confirm');assert(b.B.talking(s));b.tap('back');b.tick(20);assert.equal(A.presented(s,id),1);
 // A frase de encerramento também se cancela. No total, três conversas concluídas.
 b.talk();b.talk();b.tap('confirm');assert.equal(b.on(),null);assert(b.B.talking(s));b.skip();assert.equal(b.phase(),'menu');assert.equal(b.partida().visit.talks,3);
 // D01 perdido (página fechada) não volta; D02 espera o reencontro em que for ouvido até o fim, e depois nunca mais.
 const e=disk();for(const id of ['D01','D02','D02','D02']){const o=boot(e);o.arrive();o.appear();o.walk();assert.equal(o.on(),id);if(id==='D01'||saved(e).partidas<4)continue;o.read();}
 assert.deepEqual(saved(e).dialogues,{D02:1});const z=boot(e);z.arrive();z.appear();z.tick(9);assert.equal(z.phase(),'idle');
 // Reinício no meio da conversa.
 const q=boot();q.arrive();q.appear();q.walk();q.P.restart(q.s);q.tick(5);assert(!q.B.modal(q.s));assert.equal(saved(q.d).dialogues.D01,undefined);});

section('F menu e limite',()=>{const b=boot(disk({[KEY]:known(4,'D02')})),{s,A,B,T}=b;b.refuge();assert.equal(b.phase(),'idle');assert.deepEqual(plain(T.status(s).options),['Comprar','Aprimorar equipamento','Conversar','Sair']);
 b.put(300,450);b.act();assert.equal(b.phase(),'idle','longe');b.put(432,455);b.input.comandos.espada.valor=1;b.hold('confirm');b.tick(120);assert.equal(b.phase(),'menu','o botão que abriu não confirma');b.hold('confirm',false);b.input.comandos.espada.valor=0;b.tick(2);
 const at=[s.pc.x,s.pc.y],life=[s.pc.vidas,s.pc.mana,b.c.BMAdventureMoney.balance(s),plain(b.c.BMAdventureProgression.snapshot(s))];b.input.comandos.cima.valor=1;b.tick(20);b.input.comandos.cima.valor=0;assert.deepEqual([s.pc.x,s.pc.y],at,'parada no menu');
 b.tap('down');assert.equal(T.status(s).choice,1);for(let i=0;i<3;i++)b.tap('down');assert.equal(T.status(s).choice,0);b.tap('up');assert.equal(T.status(s).choice,3);b.tap('confirm');assert.equal(b.phase(),'idle','Sair');b.tick(3);assert(!B.locked(s));assert.equal(s.spritesT.length,0);
 b.menu();b.tap('back');assert.equal(b.phase(),'idle','cancelar');b.tick(3);assert(b.sounds.includes('bmMenuCursor')&&b.sounds.includes('bmMenuDecision'));
 b.menu();const told=[b.talk()];b.tap('back');b.put(700,470);b.tick(60);b.menu();told.push(b.talk());assert.equal(b.partida().visit.talks,2,'fechar, afastar-se e voltar não reinicia');
 s.paused=true;s.paused=false;told.push(b.talk());assert.equal(new Set(told).size,3);assert(told.every(id=>TALKS.includes(id)));const text=b.d.m.get(KEY);
 for(let i=0;i<4;i++)assert.equal(b.talk(),null,'encerramento');assert.equal(b.d.m.get(KEY),text);assert.deepEqual(b.partida().visit,{told,talks:3});assert.deepEqual([s.pc.vidas,s.pc.mana,b.c.BMAdventureMoney.balance(s),plain(b.c.BMAdventureProgression.snapshot(s))],life);
 for(const id of told)assert.equal(A.presented(s,id),1);
 // Nova visita: limite próprio, e o que já foi ouvido só volta depois dos inéditos.
 b.tap('back');b.again();b.tick(2);assert.deepEqual(b.partida().visit,{told:[],talks:0});assert.deepEqual(b.partida().told,told);b.menu();const more=[b.talk(),b.talk(),b.talk()];assert.equal(b.talk(),null);assert(more.every(id=>!told.includes(id)));});

section('F2 direção',()=>{const b=boot(disk({[KEY]:known(4,'D02')})),{s,V}=b,a={x:432,y:426};b.refuge();
 // Abre só voltada para Aion: 0 baixo, 1 esquerda, 2 direita, 3 cima. O botão não a gira.
 const opens=(x,y)=>[0,1,2,3].filter(d=>{b.put(x,y);s.pc.direcao=d;b.act();const on=b.phase()==='menu';assert.equal(s.pc.direcao,d,'sem giro');assert.equal(V.status(s).talk.phase,on?'menu':'idle');if(on){b.tap('back');b.tick(3);}return on;}),at=V.status(s);assert(at.aion);
 for(const x of [424,432,440])assert.deepEqual(opens(x,455),[3],'à frente '+x);for(const y of [416,422,430]){assert.deepEqual(opens(a.x-32,y),[2],'à esquerda');assert.deepEqual(opens(a.x+32,y),[1],'à direita');}
 assert.deepEqual(opens(a.x-28,446),[2,3],'na diagonal, as duas');assert.deepEqual(opens(a.x,390),[],'atrás');assert.deepEqual(opens(300,450),[],'longe');});

section('G esgotamento e repetição',()=>{const b=boot(disk(),{extra:'&bmBoss=interlude&bmAionMemory=repetidos'}),{s,A}=b;b.refuge();b.A.diagnostics.exhaust(s,ids(D.voluntary(b.facts())).slice(1));b.menu();const id=b.talk();assert(TALKS.includes(id));assert.equal(A.presented(s,id),2,'repetido em outra visita');assert.equal(b.talk(),null,'menos de três');assert.equal(b.partida().visit.talks,1);
 // D08 e depois D10, na mesma Partida; D13 com dois portais.
 const e=boot(disk(),{extra:'&bmBoss=interlude&bmRefugePortals=2&bmAionMemory=lembrado'}),free=()=>ids(D.voluntary(e.facts()));e.refuge();assert(!free().includes('D10')&&free().includes('D13'));assert(e.T.direct(e.s,'D08'));e.read();assert.equal(e.phase(),'idle');assert(free().includes('D10'));assert.equal(e.partida().visit.talks,0,'dirigido não conta');
 for(const d of D.dialogues){e.tick(3);assert(e.T.direct(e.s,d.id),d.id);e.read();}assert.deepEqual(e.partida().told.length,15);assert.equal(saved(e.d),null,'perfil real intacto');
 const n=boot();n.refuge();assert.equal(n.T.direct(n.s,'D05'),false,'nunca sobre o perfil real');});

section('H Refúgio sem Aion',()=>{const b=boot(disk(),{via:'&bmRefugeAion=0'}),{s,V,A,P}=b,R=require('../../model/AdventureRefuge');b.arrive();b.appear();b.tick(60);assert.equal(V.status(s).aion,false);assert.equal(b.phase(),null);assert.equal(A.partida(s).met,false);assert.equal(saved(b.d),null);assert.equal(A.context(s),null);assert.equal(A.encounter(s),false);assert(!b.B.locked(s));
 b.put(432,455);b.act(3);assert.equal(V.status(s).talks,0);assert.equal(s.spritesT.length,0,'nem espada');assert(!b.B.modal(s));b.input.comandos.cima.valor=1;b.tick(60);b.input.comandos.cima.valor=0;assert(s.pc.y<400,'sem colisão no lugar dele');assert(/magical/.test(s.gamer.tema.src));
 assert(b.c.BMTestCrossRefuge(s));b.fade();assert.equal(s._bmAdventure.roomId,'phase-preparation');for(const n of [1,2]){assert.deepEqual(R.alone[n].layout.portals,R.rooms[n].layout.portals);assert.equal(R.rooms[n].layout.solid.size-R.alone[n].layout.solid.size,2);assert.deepEqual([R.rooms[n].aion,R.alone[n].aion],[true,false]);}
 // Presente e ausente na mesma Partida: só o encontro real conta.
 P.restart(s);b.tick(2);b.c.location.search=b.c.location.search.replace('&bmRefugeAion=0','');const o=boot(b.d);o.arrive();o.appear();assert.equal(o.phase(),'approach');});

section('I independência',()=>{const c=[0,1].map(talk=>{const b=boot(disk({[KEY]:known(3,'D02')}));let rolls=0;b.c.countRoll=()=>rolls++;vm.runInContext('{const r=Math.random;Math.random=()=>{countRoll();return r();};}',b.c);b.arrive();b.appear();b.tick(5);const before=rolls;if(talk){b.menu();for(let i=0;i<4;i++)b.talk();b.tap('back');}assert.equal(rolls,before,'nenhum sorteio do jogo');assert(b.c.BMTestCrossRefuge(b.s));b.fade();return JSON.stringify([b.s._bmAdventure.seed,b.B.bossOf(b.s)?.id,b.s._bmAdventure.roomId]);});assert.equal(c[0],c[1]);
 assert(!/Aion/.test(['AdventurePlanningWorker','AdventurePlanningWorkerDependencies','AdventurePlanningProtocol','AdventurePlanningTransport'].map(f=>fs.readFileSync(path.join(root,'model',f+'.js'),'utf8')).join('')));
 // Sem armazenamento, as conversas seguem na sessão.
 const dead=boot(null);dead.refuge();dead.menu();assert(dead.talk());assert.equal(dead.partida().told.length,2);});
console.log('aion-dialogues: ok');
