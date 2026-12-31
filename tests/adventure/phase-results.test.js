'use strict';
// Estatísticas da fase e tela de resultados: contagem nos pontos nativos, tempo ativo, portão da arena, comandos, música e fluxo até a fase seguinte.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),DT=1/60,near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);};
const boot=(extra='')=>{const c=load(3,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=ruinas&bmBossId=talos&bmAionMemory=terceiro${extra}`),s=c.cena1,t=s.gamer.tema,log=[];
 t.play=function(){this.paused=false;this.ended=false;log.push(this.src);return Promise.resolve();};t.pause=function(){this.paused=true;};t.removeAttribute=function(){this.src='';};
 const M=c.BMAdventureMode,S=c.BMAdventurePhaseStats,C=c.BMAdventureCombat;M.start(s);
 const b={c,s,t,log,M,S,C,P:c.BMAdventurePhases,B:c.BMAdventureBossRuntime,R:c.BMAdventurePhaseResults,G:vm.runInContext('BMGameOver',c),input:vm.runInContext('input',c),stats:()=>S.snapshot(s),run:()=>s._bmAdventure,
  tick:(n=1,dt=DT)=>{for(let i=0;i<n;i++)b.G.tick(s,dt);},
  enemy:(kind='ogro',o={})=>{const e=s.gamer.criarInimigo(kind,5,5);Object.assign(e,{vidas:100,maxVidas:100,_bmAdventureDefense:0,_bmAdventureEnemyKind:kind,_bmAdventureXP:1},o);s.estagio.sprites.push(e);s.incluirInimigos();return e;},
  sword:e=>C.hitEnemy(s,e,{props:{modelo:'espada'}})};return b;};
const cleanup=b=>{b.s.spritesE.length=0;b.s.estagio.sprites=b.s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');b.s.spriteCounter=b.s.estagio.sprites.length;};
// Talos derrotado pelo próprio fluxo; Lyra parada no portão aberto, um passo antes de atravessar.
const won=(extra='')=>{const b=boot('&bmBoss=arena'+extra),{s,M,B}=b;const cross=()=>{const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);};
 b.c.BMTestOpenGate(s);cross();assert.equal(b.run().mapIndex,-3);s.pc.y=340;for(let i=0;i<2400&&B.status(s).stage!=='combat';i++){if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);}
 const talos=B.brain(s).e;assert(B.tools.kill(s));for(let i=0;i<2400&&B.status(s).gate!=='open';i++){if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);}
 b.talos=talos;b.atGate=()=>{const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});s.passo(DT);};return b;};

section('formato',()=>{const {time}=require('../../utils/AdventurePhaseResults');assert.deepEqual([0,59.99,61,1122,3599,3600,3725,36000].map(time),['00:00','00:59','01:01','18:42','59:59','01:00:00','01:02:05','10:00:00']);});

section('inimigos',()=>{const b=boot(),{s,c}=b;c.BMTestEnterDungeon(s);cleanup(b);const n=()=>b.stats().kills;assert.equal(n(),0);
 const e=b.enemy();e.vidas=1;b.sword(e);assert.equal(n(),1);s.bmResolveEnemyDeath(e);b.sword(e);assert.equal(n(),1,'uma vez');
 const elite=b.enemy('ogro',{_bmAdventureVariantClassification:'elite'});elite.vidas=1;b.sword(elite);assert.equal(n(),2);
 const summon=b.enemy('caveira');summon.props.summoned=true;summon.vidas=8;const dealt=b.stats().damageDealt;b.sword(summon);assert.equal(summon.vidas,0);assert.equal(n(),2,'invocação não conta');assert.equal(b.stats().damageDealt,dealt+8,'mas o dano nela conta');
 // Caveira que retorna: a queda não conta; a morte definitiva, uma vez.
 const k=b.enemy('caveira',{_bmAdventureVariant:'caveira-retorno',_bmAdventureVariantClassification:'elite'});k.vidas=1;b.sword(k);s.bmResolveEnemyDeath(k);assert.equal(k._bmSkeletonPending,true);assert.equal(n(),2,'queda temporária');
 s.removeSprites();for(let i=0;i<400&&!s.spritesE.includes(k);i++){s.pc.imune=9;c.BMAdventureSkeleton.tick(s,DT,()=>{});}assert(s.spritesE.includes(k),'voltou');k.vidas=1;b.sword(k);assert.equal(n(),3);b.sword(k);assert.equal(n(),3);
 // Remoção sem morte não conta.
 const gone=b.enemy();s.toRemove.push(gone);s.removeSprites();b.C.removeEnemy(s,gone);assert.equal(n(),3);});

section('dano',()=>{const b=boot(),{s,c,C}=b;c.BMTestEnterDungeon(s);cleanup(b);const d=()=>b.stats().damageDealt,r=()=>b.stats().damageReceived;
 const e=b.enemy();e.vidas=8;assert.equal(b.sword(e),8);assert.equal(d(),8,'só o HP restante');
 for(const [modelo,defense] of [['espada',0],['fireball',0],['espada',60]]){const x=b.enemy('ogro',{vidas:1e6,maxVidas:1e6,_bmAdventureDefense:defense}),before=d(),hp=x.vidas;C.hitEnemy(s,x,{props:{modelo}});assert(hp>x.vidas);assert.equal(d()-before,hp-x.vidas,modelo+' defesa '+defense);}
 // Queimadura: cada pulso soma uma vez o que tirou; o ambiente, sem autoria de Lyra, nada.
 const burn=b.enemy('ogro',{vidas:1000,maxVidas:1000}),effect=owner=>{const at=d(),hp=burn.vidas;c.BMAdventureStatusSystem.apply(s,burn,'burn',{intensity:7,source:{owner,id:'t-'+owner}});for(let i=0;i<240;i++)C.tickEffects(s,DT,()=>{});c.BMAdventureStatusSystem.clear(s,burn);assert(burn.vidas<hp,'queimou');return [d()-at,hp-burn.vidas];};
 const mine=effect('player');assert.equal(mine[0],mine[1]);assert.equal(effect('environment')[0],0);
 // Dano recebido: aplicado, limitado ao HP e nunca reduzido pela cura.
 const max=s.pc.maxVidas,lose=f=>{const hp=s.pc.vidas,at=r();f();assert(hp>s.pc.vidas||f.fall);return [r()-at,hp-s.pc.vidas];};s.pc.vidas=max;
 for(const f of [()=>C.contact(s,{_bmAdventureContactDamage:30}),()=>C.projectile(s,{_bmAdventureDamage:18}),()=>C.trap(s),()=>C.mimicContact(s)]){s.pc.vidas=max;const [got,lost]=lose(f);assert.equal(got,lost);}
 const total=r();assert(C.restoreHealth(s,20)>0);assert.equal(r(),total,'cura');s.pc.vidas=5;const last=r();C.contact(s,{_bmAdventureContactDamage:500});assert.equal(r()-last,5);assert.equal(s.pc.vidas,0);
 s.pc.vidas=max;const fall=r(),share=C.fall(s);assert.equal(r()-fall,share,'queda');
 // Troca de equipamento, ajuste e ferramenta de vida não são dano.
 const quiet=r();s.pc.vidas=max+50;C.sync(s);s.pc.vidas=10;assert.equal(r(),quiet);
 // Golpe barrado pela invulnerabilidade, pelo caminho nativo da colisão.
 const foe=b.enemy('ogro');Object.assign(foe,{x:s.pc.x,y:s.pc.y});s.pc.vidas=max;s.pc.imune=5;s.checaColisao(DT);assert.equal(r(),quiet);});

section('tempo',()=>{const b=boot(),{s,c,M,S}=b;for(let i=0;i<30;i++)s.passo(DT);assert.equal(b.stats(),null,'antessala não conta');c.BMTestEnterDungeon(s);cleanup(b);assert.deepEqual({...b.stats()},{phaseIndex:0,seconds:0,kills:0,damageDealt:0,damageReceived:0,frozen:false});
 const safe=n=>{for(let i=0;i<n;i++){s.pc.imune=9;s.passo(DT);}};safe(60);near(b.stats().seconds,1);
 // Mesma duração real, qualquer que seja o FPS, inclusive abaixo do limite de 1/30 s do passo simulado.
 for(const fps of [20,30,60,144,240]){const at=b.stats().seconds;for(let i=0;i<fps*2;i++){S.frame(1/fps);s.pc.imune=9;s.passo(Math.min(1/fps,1/30));}near(b.stats().seconds-at,2,1e-6);}
 const gap=b.stats().seconds;S.frame(600);safe(1);assert(b.stats().seconds-gap<=S.MAX_FRAME,'aba suspensa');
 // Mapas e revisitas somam na mesma ficha; o fade, com a simulação parada, não.
 const g=b.P.status(s).graph,go=target=>{cleanup(b);for(const p of b.P.status(s).portals)b.P.setPortalRequirement(s,p.target,'x',true);const q=b.P.status(s).portals.find(p=>p.target===target);s.pc.x=0;s.pc.y=0;M.stepPhase(s);Object.assign(s.pc,{x:q.x,y:q.y});assert(M.stepPhase(s));for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);cleanup(b);};
 S.add(s,'kills',2);let at=b.stats().seconds;go(g.spine[1]);assert.equal(b.stats().seconds,at);safe(30);go(0);safe(30);near(b.stats().seconds-at,1);assert.equal(b.stats().kills,2);
 // Pausa, menus e perda de foco usam a mesma pausa; o mapa aberto também suspende.
 b.tick(90);at=b.stats().seconds;b.G.tick(s,DT);assert(b.stats().seconds>at,'laço real');s.paused=true;at=b.stats().seconds;safe(30);assert.equal(b.stats().seconds,at);s.paused=false;
 M.restart(s);assert.equal(b.stats(),null);c.BMTestEnterDungeon(s);assert.equal(b.stats().kills+b.stats().seconds,0,'Partida nova');});

section('fluxo',()=>{const b=won(),{s,c,M,S,B,R,t,log}=b,keep=()=>JSON.stringify([c.BMAdventureProgression.snapshot(s),c.BMAdventureMoney.balance(s),c.BMAdventureEquipment.snapshot(s).map(i=>i.id),s.pc.vidas,s.pc.mana]);
 assert.equal(b.stats().kills,1,'Talos, uma vez');s.bmResolveEnemyDeath(b.talos);assert.equal(b.stats().kills,1);
 // Depois da vitória: nada abre sozinho e o tempo segue até o portão.
 const at=b.stats().seconds;for(let i=0;i<120;i++)s.passo(DT);assert.equal(R.active(),false);near(b.stats().seconds-at,2);assert.equal(b.stats().frozen,false);
 S.add(s,'damageDealt',4385.6);s.pc.vidas=40;const state=keep();for(const k of ['espada','cima'])b.input.comandos[k].valor=1;b.atGate();assert(R.active());assert.equal(b.run().mapIndex,-3);assert.equal(b.stats().frozen,true);assert.equal(log.at(-1),'assets/victory.ogg');assert.equal(t.loop,false);
 const v=R.snapshot(),frozen={...b.stats()};assert.deepEqual([v.phase,v.theme,v.boss],['FASE I','Fortaleza','Talos, o Guardião Corrompido, derrotado']);assert.deepEqual([...v.rows].map(r=>r.label),['Tempo de conclusão','Inimigos derrotados','Dano infligido','Dano recebido']);assert.deepEqual([...v.rows].map(r=>r.value),[R.time(frozen.seconds),'1','4.386','0']);
 // Simulação parada, sem menus, itens, novas contagens ou reabertura.
 const pos=[s.pc.x,s.pc.y],clock=B.status(s).time;b.tick(30);S.add(s,'kills',5);assert(R.active());assert(b.G.active()&&b.G.pauseActive());assert.deepEqual([s.pc.x,s.pc.y,B.status(s).time],[...pos,clock]);assert.deepEqual({...b.stats()},frozen);assert.equal(b.input.comandos.espada.valor,0);assert.equal(log.filter(x=>x.includes('victory')).length,1);
 // Apresentação progressiva e completa em 1,5 s; a música que termina não volta.
 let a=R.snapshot().rows.map(r=>r.alpha);assert(a[0]===0&&a[3]===0,'0,5 s');b.tick(24);a=R.snapshot().rows.map(r=>r.alpha);assert(a[0]===1&&a[1]>0&&a[1]<1&&a[3]===0,'0,9 s');b.tick(40);assert(R.snapshot().rows.every(r=>r.alpha===1));t.paused=true;t.ended=true;b.tick(120);assert.equal(log.at(-1),'assets/victory.ogg');assert.equal(log.filter(x=>x.includes('victory')).length,1);t.paused=false;t.ended=false;
 // Um acionamento: fade curto, interlúdio, nada em dobro.
 const volume=t.volume;R.latch('up');b.tick();assert(R.active(),'só a confirmação');R.latch('confirm');b.tick();assert(!R.active()&&M.transitionActive(s));b.tick(6);assert(t.volume<volume&&t.src.includes('victory'));b.tick(7);assert(t.paused&&b.run().mapIndex===-3,'silêncio antes do interlúdio');
 for(let i=0;i<60&&b.run().mapIndex===-3;i++)b.tick();assert.equal(b.run().mapIndex,-4);assert.equal(log.at(-1),'assets/magical.ogg');assert.equal(t.loop,true);for(let i=0;i<60&&M.transitionActive(s);i++)b.tick();assert.equal(keep(),state,'sem cura, sem recompensa repetida');
 // O botão ainda pressionado não ataca nem conversa no Refúgio, que libera Lyra depois da chegada.
 b.input.comandos.espada.valor=1;for(let i=0;i<20;i++)s.passo(DT);assert(B.locked(s),'chegada');for(let i=0;i<50;i++)s.passo(DT);assert(!B.locked(s));assert.equal(s.spritesT.length,0);assert.equal(c.BMAdventureRefugeRuntime.status(s).talks,0);b.input.comandos.espada.valor=0;b.tick(3);
 const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});for(let i=0;i<120&&b.run().phaseIndex===0;i++)b.tick();assert.deepEqual([b.run().phaseIndex,b.run().roomId],[1,'phase-preparation']);assert.equal(b.stats(),null,'fase nova ainda sem ficha');assert.deepEqual({...S.snapshot(s,0)},frozen,'a anterior permanece');});

// 15K.5.1: as chaves são da fase. Saem no portão de saída da arena, antes dos resultados, e só elas.
section('chaves',()=>{const b=boot('&bmBoss=arena&bmAdventureConsumables=keys'),{s,c,M,B,R}=b,bag=()=>[...s.inventory.consumables.nodes()].map(n=>n.item.keyId!=null?'chave-'+n.item.keyId:n.item.props.consumableId+':'+n.quantity),all=bag();assert.equal(all.length,4);assert.deepEqual(all.filter(x=>/chave/.test(x)).sort(),['chave-0','chave-4']);
 const cross=()=>{const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);},play=until=>{for(let i=0;i<2400&&!until();i++){if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);}assert(until());};
 c.BMTestOpenGate(s);cross();assert.equal(b.run().mapIndex,-3);s.pc.y=340;play(()=>B.status(s).stage==='combat');assert.deepEqual(bag(),all,'na arena');assert(B.tools.kill(s));assert.deepEqual(bag(),all,'chefe derrotado');play(()=>B.status(s).gate==='open');assert.deepEqual(bag(),all,'portão aberto');
 c.BMAdventureMoney.credit(s,33);s.pc.mana=17;const keep=()=>JSON.stringify([c.BMAdventureProgression.snapshot(s),c.BMAdventureMoney.balance(s),c.BMAdventureEquipment.snapshot(s).map(i=>i.id),c.BMAdventureSkills.snapshot(s),c.BMAdventureAttributePreview.snapshot(s),s.pc.vidas,s.pc.mana]),was=keep();while(s.inventory.selectedItem().keyId==null)s.inventory.consumables.select(1);
 let changed=0;const native=s.inventoryHUD.inventoryChanged;s.inventoryHUD.inventoryChanged=function(){changed++;return native.call(this);};
 const Pp=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:Pp.x,y:Pp.y});s.passo(DT);assert(R.active());const rest=all.filter(x=>!/chave/.test(x));assert.deepEqual(bag(),rest,'resultados');assert.equal(changed,1);assert(s.inventory.selectedItem().props.consumableId,'a roleta passa a um item válido');assert.equal(keep(),was);
 assert.equal(s.inventory.dropKeys(s),0,'idempotente');assert.equal(changed,1);b.tick(5);R.latch('confirm');for(let i=0;i<200&&b.run().mapIndex!==-4;i++)b.tick();assert.equal(b.run().mapIndex,-4);assert.deepEqual(bag(),rest,'Refúgio');
 for(let i=0;i<60&&M.transitionActive(s);i++)b.tick();for(let i=0;i<70;i++)s.passo(DT);const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});for(let i=0;i<120&&b.run().phaseIndex===0;i++)b.tick();assert.equal(b.run().phaseIndex,1);assert.deepEqual(bag(),rest,'fase seguinte');});

// 15K.7.1: nenhuma etapa entre o chefe e a fase seguinte recupera HP ou Mana; só o ganho de capacidade da progressão e a poção tomada.
section('recuperacao',()=>{const b=boot('&bmBoss=arena&bmAdventureConsumables=keys&bmAionShop=500'),{s,c,M,B,R}=b,A=c.BMAdventureAttributePreview,E=c.BMAdventureEquipment,Shop=c.BMAdventureAionShop,Up=c.BMAdventureAionUpgrade,at=()=>[s.pc.vidas,s.pc.mana],max=()=>[A.value(s,'hp'),A.value(s,'maxMana')];
 const cross=()=>{const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);},play=until=>{for(let i=0;i<2400&&!until();i++){if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.pc.imune=9;s.passo(DT);}assert(until());};
 c.BMTestOpenGate(s);cross();assert.equal(b.run().mapIndex,-3);s.pc.y=340;play(()=>B.status(s).stage==='combat');s.pc.vidas=13;s.pc.mana=4;const [hp0]=max(),level=c.BMAdventureProgression.snapshot(s).level;assert(B.tools.kill(s));play(()=>B.status(s).gate==='open');
 // Progressão: o XP do chefe cura exatamente a capacidade ganha, nenhuma Mana; a recompensa não soma nada.
 const gained=c.BMAdventureProgression.snapshot(s).level-level;assert(gained>=2);assert.equal(max()[0]-hp0,5*gained);assert.deepEqual(at(),[13+5*gained,4]);
 // Pontos: HP cura a própria capacidade; Defesa vale 1 e não cura.
 let now=at();assert(A.allocate(s,'hp'));assert.deepEqual(at(),[now[0]+5,4]);now=at();const d=A.value(s,'physicalDefense');for(let i=0;i<3;i++)assert(A.allocate(s,'physicalDefense'));assert.equal(A.value(s,'physicalDefense'),d+3);assert.deepEqual(at(),now);const same=label=>assert.deepEqual(at(),now,label);
 const gate=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:gate.x,y:gate.y});s.passo(DT);assert(R.active());b.tick(120);same('resultados');R.latch('confirm');for(let i=0;i<200&&b.run().mapIndex!==-4;i++)b.tick();assert.equal(b.run().mapIndex,-4);same('Refúgio');for(let i=0;i<60&&M.transitionActive(s);i++)b.tick();for(let i=0;i<70;i++)b.tick();same('materialização');
 // Conversa automática com Aion e, com ele, compra e aprimoramento.
 const K=vm.runInContext('BMControls',c),pad=new Set(),T=c.BMAdventureAionTalk,tap=k=>{pad.add(k);b.tick(2);pad.delete(k);b.tick(2);};K.menuPad=()=>new Set(pad);Object.assign(s.pc,{x:432,y:455,vx:0,vy:0,direcao:3});vm.runInContext('CollisionSystem',c).sync(s.pc,s.map);b.tick(4);b.input.comandos.espada.valor=1;b.tick();b.input.comandos.espada.valor=0;b.tick(2);assert.equal(T.status(s)?.phase,'menu');
 tap('down');tap('down');tap('confirm');let spoke=0;for(let i=0;i<400&&B.talking(s);i++){spoke++;tap('confirm');}b.tick(3);tap('back');b.tick(3);assert(spoke>0);assert.notEqual(T.status(s)?.phase,'menu');same('conversa');Shop.open(s);const stock=Shop.stock(s);assert(stock);
 const potions=()=>[...s.inventory.consumables.nodes()].filter(n=>n.item.props.consumableId).reduce((t,n)=>t+n.quantity,0),held=potions();for(const o of stock.slice(0,2))assert(Shop.buy(s,o));assert.equal(potions(),held+2,'guardadas');same('compra de poção');
 for(const o of stock.slice(2)){assert(Shop.buy(s,o));same('compra de '+o.item.id);}let ups=0;for(const slot of E.slots)for(let i=0;i<3;i++)if(!Up.refusal(s,slot)){assert(Up.upgrade(s,Up.offer(s,slot)));ups++;same('aprimoramento');}assert(ups>=3);
 // Capacidade máxima sobe com equipamento sem encher; a que cai limita o recurso.
 c.BMAdventureAionShop={...Shop,sells:()=>true};const wear=(id,l)=>assert(E.replace(s,{shop:true,item:E.get(id,l)}));wear('body-sorcerer',0);const small=max();wear('body-sorcerer',3);assert(max()[0]>small[0]&&max()[1]>small[1]);same('equipamento');
 s.pc.vidas=max()[0];s.pc.mana=max()[1];wear('body-chainmail',0);assert.deepEqual(at(),max(),'excedente cortado');c.BMAdventureAionShop=Shop;s.pc.vidas=now[0];s.pc.mana=now[1];
 // Poção tomada no Refúgio: a única recuperação.
 const node=id=>[...s.inventory.consumables.nodes()].find(n=>n.item.props.consumableId===id);assert(c.BMAdventureConsumables.use(s,node('hp-potion')));assert(c.BMAdventureConsumables.use(s,node('mana-potion')));now=[now[0]+Math.ceil(max()[0]*.3),4+Math.ceil(max()[1]*.3)];same('poções');
 const spent=JSON.stringify(A.snapshot(s)),p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});for(let i=0;i<120&&b.run().phaseIndex===0;i++)b.tick();assert.equal(b.run().phaseIndex,1);for(let i=0;i<120;i++)b.tick();same('antessala seguinte');assert.equal(JSON.stringify(A.snapshot(s)),spent,'atributos entre fases');
 M.restart(s);assert.equal(A.value(s,'physicalDefense'),5,'reinício');});

section('chaves-mapas',()=>{const b=boot('&bmAdventureConsumables=keys'),{s,c,M}=b,held=()=>[...s.inventory.consumables.nodes()].filter(n=>n.item.keyId!=null).length;c.BMTestEnterDungeon(s);cleanup(b);assert.equal(held(),2);const g=b.P.status(s).graph;
 const go=target=>{cleanup(b);for(const p of b.P.status(s).portals)b.P.setPortalRequirement(s,p.target,'x',true);const q=b.P.status(s).portals.find(p=>p.target===target);s.pc.x=0;s.pc.y=0;M.stepPhase(s);Object.assign(s.pc,{x:q.x,y:q.y});assert(M.stepPhase(s));for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);cleanup(b);assert.equal(b.run().mapIndex,target);};
 go(g.spine[1]);assert.equal(held(),2);go(0);assert.equal(held(),2,'revisita');});

section('comandos',()=>{const R=require('../../utils/AdventurePhaseResults'),open=()=>R.open({phaseIndex:0,theme:'x',boss:'y',stats:{seconds:1,kills:1,damageDealt:1,damageReceived:1}}),pad=new Set(['confirm']),none=new Set();
 open();for(let i=0;i<200;i++)assert.equal(R.step(DT,{pad}),false,'X já pressionado');assert.equal(R.step(DT,{pad:none}),false);assert.equal(R.step(DT,{pad}),true,'novo acionamento');assert.equal(R.active(),false);assert.equal(R.step(DT,{pad}),false);
 open();R.step(DT,{pad:none});R.step(DT,{pad:none,focused:false});assert.equal(R.step(DT,{pad}),false,'botão que volta com o foco');R.step(DT,{pad:none});assert.equal(R.step(DT,{pad}),true);
 open();R.latch('back');assert.equal(R.step(DT,{}),false);R.latch('confirm');assert.equal(R.step(DT,{}),true,'teclado, no primeiro quadro');R.latch('confirm');open();assert.equal(R.step(DT,{}),false,'nada herdado');
 const t=R.snapshot().time;R.step(1,{focused:false});assert.equal(R.snapshot().time,t,'sem foco a apresentação espera');R.close();});

section('reinicio',()=>{const b=won(),{s,M,R,t}=b;b.atGate();assert(R.active());M.restart(s);assert.equal(R.active(),false);assert(t.paused&&!t.src);assert.equal(b.stats(),null);
 const d=won();d.atGate();d.M.returnToSelection(d.s);assert.equal(d.R.active(),false);assert(d.t.paused&&!d.t.src);d.S.tick(d.s,1);d.S.add(d.s,'kills',1);assert.equal(d.S.snapshot(d.s),null,'fora do Aventura');});

section('diagnostico',()=>{const b=boot('&bmBoss=results'),{s,c,M,R}=b;c.BMTestOpenGate(s);const p=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:p.x,y:p.y});M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);
 assert.equal(b.run().mapIndex,-3);assert.equal(s.spritesE.length,0);for(let i=0;i<30;i++)s.passo(DT);assert.equal(R.active(),false,'espera Lyra andar');const q=M.phaseStatus(s).portals[0];Object.assign(s.pc,{x:q.x,y:q.y});s.passo(DT);assert.deepEqual([...R.snapshot().rows].map(r=>r.value),['18:42','27','4.386','312']);assert(b.stats().seconds<2&&b.stats().kills===0,'registro real intacto');});

section('recursos',()=>{const file=path.join(root,'assets/victory.ogg');assert(fs.existsSync(file));assert(!/LOOPSTART/i.test(fs.readFileSync(file).subarray(0,20000).toString('latin1')));
 const {rooms,INDEX}=require('../../model/AdventureBossRooms');assert.deepEqual(Object.keys(rooms),['approach']);assert.equal(rooms.approach.lines,38);assert.equal('exit' in INDEX,false);});
console.log('OK phase-results');
