'use strict';
// 15K.1B: o Refúgio Astral no fluxo real do Aventura — geometria, colisão nativa, ações bloqueadas, Aion, portais, recursos, tempo, música e continuidade.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),R=require('../../model/AdventureRefuge'),DT=1/60;
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);};
const plain=v=>JSON.parse(JSON.stringify(v));
// bmAionMemory=terceiro: uma visita sem diálogo automático; os diálogos têm teste próprio (aion-dialogues).
const boot=(extra='')=>{const c=load(3,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=ruinas&bmAionMemory=terceiro${extra}`),s=c.cena1,t=s.gamer.tema,music=[],sounds=[];
 t.play=function(){this.paused=false;this.ended=false;music.push(this.src);return Promise.resolve();};t.pause=function(){this.paused=true;};t.removeAttribute=function(){this.src='';};
 const play=s.assets.play;s.assets.play=function(k,...a){sounds.push(k);return play?.call(this,k,...a);};c.BMAdventureMode.start(s);
 const b={c,s,t,music,sounds,M:c.BMAdventureMode,V:c.BMAdventureRefugeRuntime,B:c.BMAdventureBossRuntime,P:c.BMAdventurePhases,Res:c.BMAdventurePhaseResults,G:vm.runInContext('BMGameOver',c),input:vm.runInContext('input',c),CS:vm.runInContext('CollisionSystem',c),run:()=>s._bmAdventure,
  key:(k,v)=>{b.input.comandos[k].valor=v;},step:(n=1,dt=DT)=>{for(let i=0;i<n;i++)s.passo(dt);},put:(x,y)=>{Object.assign(s.pc,{x,y,vx:0,vy:0});b.CS.sync(s.pc,s.map);},
  fade:()=>{for(let i=0;i<100&&b.M.transitionActive(s);i++)b.M.tickTransition(s,DT);assert(!b.M.transitionActive(s));},free:()=>{for(let i=0;i<200&&b.V.status(s).stage!=='free';i++)b.step();assert.equal(b.V.status(s).stage,'free');},
  keep:()=>plain([c.BMAdventureProgression.snapshot(s),c.BMAdventureMoney.balance(s),c.BMAdventureEquipment.snapshot(s).map(i=>i.id),c.BMAdventureSkills.snapshot(s),s.pc.vidas,s.pc.maxVidas,s.pc.mana,b.run().seed,items(s)]),
  gate:()=>{if(b.V.active(s)){assert(c.BMTestCrossRefuge(s));return b.fade();}b.M.stepPhase(s);const p=b.M.phaseStatus(s).portals[0];b.put(p.x,p.y);assert(b.M.stepPhase(s));b.fade();}};return b;};
const items=s=>{const out=[];let n=s.inventory.consumables.head;for(let i=0;n&&i<s.inventory.consumables.size;i++,n=n.next)out.push([n.item.props?.consumableId,n.quantity]);return out;};
// Entrada dirigida (?bmBoss=interlude), pela antessala real.
const direct=(extra='')=>{const b=boot('&bmBoss=interlude'+extra);b.c.BMTestOpenGate(b.s);b.gate();assert.equal(b.run().mapIndex,-4);return b;};
// Entrada natural: Talos cai pela própria sequência e Lyra atravessa o portão da arena.
const natural=()=>{const b=boot('&bmBoss=arena'),{s,B}=b;b.c.BMTestOpenGate(s);b.gate();s.pc.y=340;const talk=i=>{if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);};
 for(let i=0;i<2400&&B.status(s).stage!=='combat';i++)talk(i);assert(B.tools.kill(s));for(let i=0;i<2400&&B.status(s).gate!=='open';i++)talk(i);
 const p=b.M.phaseStatus(s).portals[0];b.put(p.x,p.y);s.passo(DT);assert(b.Res.active());return b;};

section('geometria',()=>{for(const n of [1,2]){const r=R.rooms[n],l=r.layout,m=r.matrix;assert.equal(l.portals.length,n);assert.equal(m.length,R.ROWS);assert.equal(m[0].length,R.COLS);
 const free=(x,y)=>[-6,5.9].every(a=>[-6,5.9].every(b=>m[Math.floor((y+b)/16)]?.[Math.floor((x+a)/16)]===0)),seen=new Set([r.start.x+','+r.start.y]),todo=[[r.start.x,r.start.y]];
 while(todo.length){const [x,y]=todo.pop();for(const [a,b] of [[2,0],[-2,0],[0,2],[0,-2]]){const k=(x+a)+','+(y+b);if(!seen.has(k)&&free(x+a,y+b)){seen.add(k);todo.push([x+a,y+b]);}}}
 const at=[...seen].map(k=>{const [x,y]=k.split(',').map(Number);return {x,y};});for(const p of l.portals){assert(at.some(q=>R.crossing(p,q)),'portal alcançável');assert(at.every(q=>!R.crossing(p,q)||q.y<p.y),'só dentro do arco');}
 assert(at.some(q=>R.near(l,q)&&q.y>l.aion.y),'pela frente');for(const d of [-1,1])assert(at.some(q=>R.near(l,q)&&Math.sign(q.x-l.aion.x)===d&&Math.abs(q.y-l.aion.y)<8),'pelo lado');
 assert(!R.near(l,r.start),'a chegada fica fora do alcance');assert(!R.near(l,{x:l.aion.x,y:l.aion.y-30}),'nunca por trás');
 // Os dois lados do arco são sólidos; o vazio também é para o noclip.
 for(const k of l.solid)assert.equal(m[Math.floor(k/R.COLS)][k%R.COLS],R.VOID);for(let x=0;x<R.COLS;x++)assert(m[0][x]===13&&m[R.ROWS-1][x]===13);}
 for(let t=0;t<90;t+=.41){const a=R.seal(t);assert(a.alpha>=.47&&a.alpha<=.63);assert(R.levitation(t)>=0&&R.levitation(t)<=3);}assert(R.seal(1).angle>=Math.PI*2/45&&R.seal(1).angle<=Math.PI*2/30,'30 a 45 s por volta');
 const xs=R.puffs(R.rooms[2].layout).slice(4,9).map(p=>p[0]-R.COLS/2);assert(xs.length===5);});

section('fora do jogo procedural',()=>{const src=['model/AdventureRefuge.js','utils/AdventureRefugeArt.js','utils/AdventureRefugeRuntime.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('');
 assert(!/\.seed|random|forPhase|phaseIndex|Solver|generation/i.test(src),'sem seed, tema, fase ou gerador');assert(!/interlude-lab/.test(fs.readFileSync(path.join(root,'index.html'),'utf8')));
 for(const f of Object.values(require('../../utils/AdventureRefugeArt').files))assert(fs.existsSync(path.join(root,'assets',f)),f);
 const b=direct(),{s,M,P}=b,st=M.phaseStatus(s);assert.equal(st.graph,null);assert.equal(P.graphDiscovery(s),null,'sem grafo');assert.equal(s.map.SIZE,16);assert.equal(b.run().phaseIndex,0);assert.equal(vm.runInContext('DungeonMapSystem',b.c).toggle(s),false,'sem mapa');
 b.gate();assert.equal(s.map.SIZE,32,'a resolução fica no Refúgio');});

section('chegada',()=>{const b=direct(),{s,V}=b;assert.deepEqual([s.pc.x,s.pc.y,s.pc.direcao],[432,504,3]);assert.equal(V.status(s).lyra,0);assert.deepEqual(plain(V.status(s).portals),['cavernas'],'só o que existe depois da F1');assert.deepEqual([s.cameraX,s.cameraY],[2,0]);
 b.key('cima',1);b.step(20);assert.equal(s.pc.y,504,'parada enquanto surge');b.free();assert(V.status(s).clock<=1.05);assert.equal(V.status(s).lyra,1);b.step(5);assert(s.pc.y<504,'a direção já pressionada vale');b.key('cima',0);
 b.put(100,504);b.step();b.put(700,300);b.step();assert.deepEqual([s.cameraX,s.cameraY],[2,0],'câmera fixa');});

// Colisão nativa, com os comandos do jogo, em 30, 60 e 144 FPS.
section('colisão',()=>{for(const [n,fps] of [[1,30],[2,60],[2,144],[1,144],[2,30]]){const b=direct(n===2?'&bmRefugePortals=2':''),{s,M,V}=b,l=R.rooms[n].layout,dt=1/fps;b.free();const pc=s.pc,on=()=>{for(const [a,z] of [[-5.9,-5.9],[5.9,-5.9],[-5.9,5.9],[5.9,5.9]])assert(R.walkable(l,Math.floor((pc.x+a)/16),Math.floor((pc.y+z)/16)),`fora do piso ${pc.x},${pc.y}`);};
  const walk=(dx,dy,time)=>{for(const [k,v] of [['esquerda',dx<0],['direita',dx>0],['cima',dy<0],['baixo',dy>0]])b.key(k,v?1:0);const from=[pc.x,pc.y];for(let t=0;t<time&&!M.transitionActive(s);t+=dt){s.passo(dt);on();}for(const k of ['esquerda','direita','cima','baixo'])b.key(k,0);return [pc.x-from[0],pc.y-from[1]];};
  const speed=b.c.BMAdventureCombat.speed(s,pc.standardSpd);let d=walk(1,0,.5);assert(Math.abs(d[0]/.5-speed)<speed*.08,'velocidade do jogo '+d[0]);
  // Contra cada borda e ao longo de cada quina: nunca sai do piso e nunca prende.
  for(const [dx,dy] of [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]){b.put(432,470);walk(dx,dy,3);const at=[pc.x,pc.y];walk(-dx||0,-dy||0,.4);assert(Math.hypot(pc.x-at[0],pc.y-at[1])>10,`preso em ${at}`);}
  for(const [x,y,dx,dy,side] of [[210,470,1,1,0],[654,470,-1,1,0],[210,410,1,-1,1],[654,410,-1,-1,1]]){b.put(x,y);const g=walk(dx,dy,.6);assert(Math.abs(g[0])>30&&(side||Math.abs(g[1])>20),`desliza na quina ${g}`);}
  // Pontes: de ponta a ponta, encostada em cada lado e na diagonal.
  for(const q of l.bridges){const x0=q.x0*16+6.01,x1=(q.x1+1)*16-6.01;for(const x of [x0,(x0+x1)/2,x1]){b.put(x,372);const g=walk(0,-1,.85);assert(pc.y<270,'atravessa a ponte '+g);}b.put((x0+x1)/2,365);walk(1,-1,.5);walk(-1,-1,.5);assert(pc.y<285);}
  assert.equal(pc.vidas,pc.maxVidas);assert.equal(V.status(s).stage,'free');
  // Base de Aion.
  b.put(432,470);walk(0,-1,1);assert.equal(Math.round(pc.y),438,'para na base de Aion');}});

section('ações ofensivas',()=>{const b=direct('&bmAdventureUltimate=demo'),{s,c,V}=b,U=c.BMAdventureUltimate;b.free();const before=b.keep(),ult=plain(U.snapshot(s)),n=b.sounds.length;
 for(const [x,y] of [[432,504],[300,450],[432,450]])for(const k of ['espada','fireball','ultimate','resetSokoban']){b.put(x,y);for(let i=0;i<4;i++){b.key(k,1);b.step(15);assert.equal(s.spritesT.length,0,k);assert(!(s.pc.swCD>0)&&!(s.pc.spCD>0)&&!(s.pc.globalCD>0)&&!(s.pc.charStop>0),'sem recarga nem animação: '+k);b.key(k,0);b.step(3);}}
 assert.equal(b.sounds.length,n,'nenhum som');assert.deepEqual(b.keep(),before);assert.deepEqual(plain(U.snapshot(s)),ult);
 // Com a barra cheia e Ultimate adquirida, o comando também não vale nada.
 const Run=c.BMAdventureUltimateRuntime;assert.equal(Run.activate(s),false);
 // Fora do Refúgio tudo volta: na antessala seguinte a espada ataca.
 b.gate();assert.equal(V.active(s),false);b.step(5);b.key('espada',1);b.step(2);assert.equal(s.spritesT.length,1);b.key('espada',0);});

section('ultimate carregada',()=>{const b=direct('&bmAdventureUltimate=demo'),{s,c,B}=b,U=c.BMAdventureUltimate,Run=c.BMAdventureUltimateRuntime;b.free();
 const charge=()=>{for(let i=0;i<40;i++)U.awardPuzzle(s,'t:'+Math.random());};U.offer(s);const id=U.snapshot(s).offered?.[0]?.id??U.offer(s)[0].id;assert(U.acquire(s,id));charge();const full=plain(U.snapshot(s));assert.equal(full.ready,true);
 for(let i=0;i<5;i++){b.key('ultimate',1);b.step(10);b.key('ultimate',0);b.step(3);}assert.equal(Run.activate(s),false);assert.deepEqual(plain(U.snapshot(s)),full,'nem gasta nem ativa');
 b.gate();assert.equal(U.snapshot(s).energy,full.energy,'a carga guardada passa, como já passava');b.step(5);b.key('ultimate',1);b.step(2);b.key('ultimate',0);assert.equal(U.snapshot(s).active,true,'fora daqui volta a valer');
 // Uma Ultimate ainda ativa não entra no Refúgio.
 const d=boot('&bmBoss=interlude&bmAdventureUltimate=demo'),q=d.s,W=d.c.BMAdventureUltimate;d.c.BMTestOpenGate(q);W.offer(q);W.acquire(q,W.offer(q)?.[0].id);for(let i=0;i<40;i++)W.awardPuzzle(q,'t:'+i);assert(d.c.BMAdventureUltimateRuntime.activate(q));d.gate();assert.equal(W.snapshot(q).active,false);});

section('botão de ação',()=>{const b=direct(),{s,V,B}=b,talks=()=>V.status(s).talks,press=(n=3)=>{b.key('espada',1);b.step(n);b.key('espada',0);b.step(2);};
 b.key('espada',1);b.put(432,450);b.step(90);assert.equal(talks(),0,'comando herdado da entrada');b.key('espada',0);b.step(2);
 b.put(300,450);press();assert.equal(talks(),0,'longe');b.put(432,400);press();assert.equal(talks(),0,'atrás');b.put(470,430);press();assert.equal(talks(),0,'ao lado, olhando para cima');s.pc.direcao=1;
 b.key('espada',1);b.step(1);assert.equal(talks(),1,'ao lado, voltada para ele, sem alinhar');assert(!B.talking(s)&&B.locked(s)&&B.modal(s));assert.equal(V.status(s).talk.phase,'menu');
 // Quem abriu o menu não confirma nada, por mais que segure.
 const hold={held:new Set(['confirm']),any:true,focused:true},none={held:new Set(),any:false,focused:true},page=()=>B.modal(s)&&V.status(s).talk.phase!=='idle';for(let i=0;i<240;i++){B.feed(s,DT,hold);s.passo(DT);}assert.equal(V.status(s).talk.phase,'menu','segurar não confirma');
 for(let i=0;i<60;i++){B.feed(s,DT,none);s.passo(DT);}const start=b.music.length;const back={held:new Set(['back']),any:true,focused:true};for(let i=0;i<5&&page();i++){B.feed(s,DT,i?back:none);s.passo(DT);}assert(!page(),'cancelar fecha');
 // O botão que fechou não reabre enquanto não sobe.
 for(let i=0;i<60;i++){B.feed(s,DT,hold);s.passo(DT);}assert.equal(B.status(s).stage,'settle');assert.equal(talks(),1);B.feed(s,DT,none);b.key('espada',0);b.step(3);assert.equal(B.status(s).stage,'free');assert(!B.locked(s));press();assert.equal(talks(),2);assert.equal(b.music.length,start,'a música não recomeça');});

section('portais',()=>{for(const i of [0,1]){const b=direct('&bmRefugePortals=2'),{s,c,M,V,B}=b,p=R.rooms[2].layout.portals[i];b.free();assert.deepEqual(plain(V.status(s).portals),['fortaleza','cavernas']);
  b.put(p.x,p.y+60);b.step(60);const far=V.status(s).glow[i];b.put(p.x,p.y+7);b.step(120);assert(V.status(s).glow[i]>far&&V.status(s).glow[1-i]<.05,'só o brilho');assert(!M.transitionActive(s),'aproximar-se não atravessa');
  b.key('espada',1);b.step(5);b.key('espada',0);assert(!M.transitionActive(s),'o botão não abre portal');b.put(p.x+40,p.y+7);b.key('cima',1);b.step(30);assert(!M.transitionActive(s),'a estrutura é sólida');b.key('cima',0);
  b.put(p.x,p.y+20);b.key('baixo',1);b.step(20);b.key('baixo',0);assert(s.pc.y>p.y+40,'dá para voltar');b.put(p.x,p.y+20);b.key('cima',1);let n=0;while(!V.status(s).ask&&n++<60)b.step();
  // 15M.3: dentro do arco ele pergunta; sem resposta ninguém passa, e recusar não gasta nem muda o destino.
  const theme=['fortaleza','cavernas'][i],say=(...k)=>{b.B.feed(s,DT,{held:new Set(k),any:k.length>0,focused:true});b.step();},offer=plain(b.run().journey);assert.deepEqual(plain(V.status(s).ask),{theme,choice:0});assert(B.locked(s)&&B.modal(s));b.key('cima',0);
  say('confirm');for(let k=0;k<40;k++)say('confirm');assert(V.status(s).ask&&!M.transitionActive(s),'o que já estava apertado não responde');say();say('right');assert.equal(V.status(s).ask.choice,1);say();say('confirm');say();assert.equal(V.status(s).ask,null);assert(!M.transitionActive(s));assert.deepEqual(plain(b.run().journey),offer,'recusar não muda nada');
  for(let k=0;k<60;k++)say();assert.equal(V.status(s).ask,null,'só volta a perguntar depois de sair do arco');assert(!M.transitionActive(s));assert(!B.locked(s));b.put(p.x,p.y+60);say();b.put(p.x,p.y+20);b.key('cima',1);n=0;while(!V.status(s).ask&&n++<60)b.step();say();say('back');say();assert.equal(V.status(s).ask,null,'voltar também recusa');b.key('cima',0);
  b.put(p.x,p.y+60);say();b.put(p.x,p.y+20);b.key('cima',1);n=0;while(!V.status(s).ask&&n++<60)b.step();say();say('confirm');say();n=0;while(!M.transitionActive(s)&&n++<10)say();assert(M.transitionActive(s),'atravessa depois do sim');assert.deepEqual(plain(b.run().journey.offers),[{phase:1,shown:['fortaleza','cavernas'],taken:theme}]);assert.equal(c.BMAdventureCampaign.themeOf(b.run(),1),theme);assert(s.pc.y<p.y-R.DEPTH&&s.pc.y>p.y-16);assert(b.t.volume>0&&b.t.src.endsWith('magical.ogg'));
  const run=b.run();for(let k=0;k<5;k++)assert.equal(M.stepPhase(s),false,'uma transição');b.fade();b.key('cima',0);assert.equal(b.run(),run);assert.deepEqual([run.phaseIndex,run.roomId],[1,'phase-preparation']);assert.equal(s.pc.direcao,3);}});

section('consumíveis',()=>{const b=direct(),{s,c,V}=b,I=c.BMAdventureConsumables;b.free();for(const id of ['hp-potion','hp-potion','mana-potion'])s.inventory.add(I.createPickup(id,0,0));s.pc.vidas=20;s.pc.mana=5;b.step(1);
 for(let i=0;i<600;i++)s.passo(DT);assert.deepEqual([s.pc.vidas,s.pc.mana],[20,5],'nada se recupera sozinho');assert.equal(V.status(s).item,0);
 assert(I.useSelected(s));assert(s.pc.vidas>20);assert.deepEqual(items(s).map(([,n])=>n).sort(),[1,1]);b.step(1);assert(V.status(s).item>0,'indicação temporária');b.step(200);assert.equal(V.status(s).item,0);
 s.inventoryHUD.select(1);b.step(1);assert(V.status(s).item>0);assert(I.useSelected(s));assert(s.pc.mana>5);const state=b.keep();assert.equal(state.at(-1).length,1);b.gate();assert.deepEqual(b.keep(),state,'descontados uma vez');});

// 15K.1B.1: as peças da HUD convencional, no mesmo tamanho, na mesma fonte e no mesmo lugar.
section('HUD',()=>{const b=boot('&bmBoss=interlude&bmAdventureUltimate=demo'),{s,c}=b,x=s.ctx,old={},seen=[],H=c.BMAdventureHUD;
 for(const k of ['fillText','drawImage','fillRect'])old[k]=x[k];x.measureText=t=>({width:String(t).length*9});
 const record=fn=>{seen.length=0;x.fillText=(t,...a)=>seen.push([String(t),x.font,...a.slice(0,2)]);x.fillRect=(...a)=>seen.push(['rect',...a]);x.drawImage=()=>{};try{fn();}finally{Object.assign(x,old);}return plain(seen);};
 b.c.BMTestOpenGate(s);const shift=c.BMAdventureViewport.SHIFT,state=H.snapshot(s),ref=record(()=>H.vitals(x,s.assets,H.layout,state,c.BMAdventureMana.snapshot(s))),band=record(()=>H.draw(s));assert.equal(state.ultimate,true);assert.equal(ref.length>12,true);
 for(const r of ref){const q=[...r];q[r[0]==='rect'?1:2]+=shift;assert(band.some(e=>JSON.stringify(e)===JSON.stringify(q)),'igual à faixa: '+r);}
 b.gate();b.free();const here=record(()=>s.desenharHUD());for(const r of ref)assert(here.some(e=>JSON.stringify(e)===JSON.stringify(r)),'igual no Refúgio: '+r);
 const gold=l=>l.find(e=>e[1]==='bold 15px Arial'&&/^\d+$/.test(e[0]));assert.equal(gold(here)[3],gold(band)[3]);assert(!here.some(e=>/%|Bloqueada/.test(e[0])),'sem Ultimate');assert(!here.some(e=>e[0]==='rect'&&e[3]>=s.w),'sem faixa');});

section('fluxo natural',()=>{const b=natural(),{s,c,M,V,B,t,music}=b,S=c.BMAdventurePhaseStats;s.pc.vidas=61;s.pc.mana=17;c.BMAdventureStatusSystem.apply(s,s.pc,'burn',{intensity:9,source:{owner:'enemy',id:'x'}});
 const state=b.keep(),run=b.run(),stats=plain(S.snapshot(s));assert.equal(stats.kills,1);assert.equal(music.at(-1),'assets/victory.ogg');b.key('espada',1);b.Res.latch('confirm');for(let i=0;i<200&&run.mapIndex===-3;i++)b.G.tick(s,DT);assert.equal(run.mapIndex,-4);
 assert.equal(music.at(-1),'assets/magical.ogg');assert.equal(t.loop,true);for(let i=0;i<40&&M.transitionActive(s);i++)b.G.tick(s,DT);b.key('espada',1);b.step(120);assert.equal(s.spritesT.length,0);assert.equal(V.status(s).talks,0);b.key('espada',0);
 assert.deepEqual(b.keep(),state,'sem cura, dano, recompensa ou perda');b.step(600);assert.deepEqual(b.keep(),state);assert.deepEqual(plain(S.snapshot(s)),stats,'o tempo não entra na fase');assert.equal(music.filter(m=>/magical/.test(m)).length,1);
 // Pausa e foco usam o caminho do jogo: o Refúgio para e a música não recomeça.
 const clock=V.status(s).clock;s.paused=true;const pos=[s.pc.x,s.pc.y];b.key('cima',1);for(let i=0;i<10;i++)b.B.status(s);s.paused=false;b.key('cima',0);assert.deepEqual([s.pc.x,s.pc.y],pos);assert.equal(V.status(s).clock,clock);
 b.gate();assert.deepEqual([run.phaseIndex,run.roomId,b.run()===run],[1,'phase-preparation',true]);assert.deepEqual(b.keep(),state,'na antessala seguinte');assert.equal(S.snapshot(s),null);assert.deepEqual(plain(S.snapshot(s,0)),stats);
 b.step(90);assert.equal(t.volume===0||t.paused||!t.src.includes('magical'),true,'magical termina');assert.equal(B.status(s),null);assert.equal(s.spritesE.length+s.spritesTE.length,0);
 // Reinício e título: Partida nova, na antessala, sem resto do Refúgio.
 M.restart(s);assert.notEqual(b.run(),run);assert.equal(b.run().mapIndex,-1);assert.equal(V.active(s),false);});

section('reinício dentro do Refúgio',()=>{const b=direct(),{s,M,V,t}=b;b.free();M.restart(s);assert.equal(V.active(s),false);assert.equal(b.run().mapIndex,-1);assert(!/magical/.test(t.src)||t.paused);assert.equal(s.map.SIZE,32);b.step(3);b.key('espada',1);b.step(2);assert.equal(s.spritesT.length,1,'ataque normal de volta');});

// Entradas e saídas seguidas não acumulam nada no jogo.
section('repetição',()=>{const b=direct(),{s,M,V,music}=b,n=()=>[s.spritesT.length,s.spritesE.length,s.spritesTE.length,s.toRemove.length,s.estagio.sprites.length];const first=n(),images=Object.keys(s.assets.images).length;for(let i=0;i<4;i++){M.restart(s);b.c.BMTestOpenGate(s);b.gate();b.free();assert.deepEqual(n(),first);}assert.equal(Object.keys(s.assets.images).length,images);assert.equal(music.filter(m=>/magical/.test(m)).length,5,'uma por visita');});
console.log('refuge: ok');
