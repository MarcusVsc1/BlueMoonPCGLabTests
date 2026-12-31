'use strict';
// 15K.7.2 — Vitalidade, Guarda de ferro e Passos ligeiros: catálogo, atordoamento, forma do golpe, terreno, Reflexos, sinergias e menus.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);},DT=1/60,RATES=[30,60,144];
function boot(query='',seed=3){
 const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+query),s=c.cena1,run=code=>vm.runInContext(code,c);c.BMAdventureMode.start(s);const texts=[];s.ctx.fillText=t=>texts.push(String(t));
 const b={c,s,run,texts,M:c.BMAdventureMode,K:c.BMAdventureCombat,S:c.BMAdventureSkills,A:c.BMAdventureAttributePreview,E:c.BMAdventureEquipment,T:c.BMAdventureStatusSystem,V:run('CollisionSystem'),input:run('input'),
  hp:()=>[s.pc.vidas,s.pc.maxVidas],learn(id,n=1){for(let i=0;i<n;i++)assert(b.S.acquire(s,id),id);},
  reflex:()=>b.T.snapshot(s,s.pc).find(e=>e.id==='reflexes')??null,speed:()=>b.K.speed(s,135),
  calm(){s.spritesE.length=0;s.spritesTE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;},
  put(x,y){Object.assign(s.pc,{x,y,vx:0,vy:0});b.V.sync(s.pc,s.map);},
  press(dir){for(const k of ['esquerda','direita','cima','baixo'])b.input.comandos[k].valor=k===dir;},
  enemy(o={}){const e=b.K.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats('morcego',1),x:5,y:5,slot:0,...o});Object.assign(e,{x:s.pc.x,y:s.pc.y});b.V.sync(e,s.map);s.estagio.sprites.push(e);s.incluirInimigos();return e;},
  go(target){b.calm();const p=b.M.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;b.put(-99,-99);b.M.stepPhase(s);b.put(p.x,p.y);b.M.stepPhase(s);for(let i=0;i<300&&b.M.transitionActive(s);i++)b.M.tickTransition(s,DT);b.calm();return s._bmAdventure.mapIndex===target;},
  tour(cb){const seen=new Set(),n=run('BMAdventurePhases').status(s).total,walk=()=>{const here=s._bmAdventure.mapIndex;seen.add(here);b.calm();if(cb(here))return true;for(const p of b.M.phaseStatus(s).portals)if(p.target>=0&&p.target<n&&!seen.has(p.target)&&b.go(p.target)){if(walk())return true;b.go(here);}return false;};return walk();}};
 return b;}
const skill=(b,id)=>b.S.catalog.find(d=>d.id===id);

section('catalogo',()=>{const b=boot();
 assert.deepEqual(plain(['vitality','iron-guard','quick-steps'].map(id=>skill(b,id).levels.map(l=>[l.bonuses,l.traits]))),[
  [[{hp:10},{}],[{hp:20},{stunResistance:50}],[{hp:30},{stunResistance:100}]],
  [[{physicalDefense:2},{}],[{physicalDefense:3},{contactReduction:15}],[{physicalDefense:5},{contactReduction:25,projectileReduction:15}]],
  [[{movementSpeed:5},{}],[{movementSpeed:10},{terrainResistance:50}],[{movementSpeed:15},{terrainResistance:100,reflexes:{speed:40,duration:2}}]]]);
 // Reserva arcana, da 15K.7.4D: arcane-reserve.test.js; Concentração e Perfuração, da 15K.7.4C, só textos (magic-charge.test.js) (Maestria da espada: blade-mastery.test.js; Lâmina flamejante: flame-blade.test.js).
 for(const d of b.S.catalog)if(!['vitality','iron-guard','quick-steps','blade-mastery','flame-blade','focus','piercing','arcane-reserve'].includes(d.id))for(const l of d.levels)assert.deepEqual(plain([l.traits,l.details,l.text??null]),[{},[],null],d.id);
 for(const id of ['focus','piercing'])for(const l of skill(b,id).levels)assert.deepEqual(plain(l.traits),{},id);
 for(const id of ['vitality','iron-guard','quick-steps']){for(const n of [1,2,3]){b.learn(id);assert.equal(b.S.snapshot(b.s).find(x=>x.id===id).level,n);}assert(!b.S.acquire(b.s,id),'teto');}
 assert.deepEqual([b.A.value(b.s,'hp'),b.A.value(b.s,'physicalDefense'),b.A.value(b.s,'movementSpeed'),b.speed()],[135,10,115,135*1.15]);
 b.T.apply(b.s,b.s.pc,'reflexes',{intensity:40,duration:2});b.M.restart(b.s);assert.equal(b.S.snapshot(b.s).length,0);assert.equal(b.speed(),135);assert.equal(b.reflex(),null);
 // Tradicional: nenhuma propriedade, mesmo com o objeto da Aventura ainda por perto.
 b.learn('vitality',3);b.learn('quick-steps',3);b.s._bmMode='traditional';b.s.pc.atingido=.2;assert.deepEqual([b.S.trait(b.s,'stunResistance'),b.K.stunned(b.s.pc),b.K.terrain(b.s,.25),b.speed()],[undefined,true,.25,135]);
 // Parâmetro de diagnóstico: listas, demo e many; o que não existe é ignorado e a memória de Aion fica fora.
 const q=boot('&bmAdventureSkills=vitality.3,iron-guard.2,quick-steps,nada.2,vitality.9');assert.deepEqual(plain(q.S.snapshot(q.s).map(x=>[x.id,x.level])),[['vitality',3],['iron-guard',2],['quick-steps',1]]);assert.deepEqual(q.hp(),[135,135]);assert.equal(q.c.BMAdventureAionRuntime.diagnostics.eligibility().store,'temporary');
 for(const [p,n] of [['demo',4],['many',8],['nada',0]]){const x=boot('&bmAdventureSkills='+p);assert.equal(x.S.snapshot(x.s).length,n,p);}
 // Itens e estado só de diagnóstico, na escala nova da Defesa.
 const f=boot('&bmAdventureStatus=demo&bmAdventureEquipment=demo');assert.equal(f.A.value(f.s,'physicalDefense'),8);assert.deepEqual(plain(f.E.available(f.s).find(o=>o.item.id==='body-guardian').item.bonuses),{physicalDefense:3,hp:2});assert.equal(b.E.get?.('body-guardian')??null,null,'fora do catálogo do jogo');
});
section('vitalidade',()=>{const b=boot('&bmAdventurePoints=demo'),{s}=b;
 for(let i=0;i<3;i++){assert(b.A.allocate(s,'hp'));}s.pc.vidas=40;const seen=[b.hp()];for(let i=0;i<3;i++){b.learn('vitality');seen.push(b.hp());}assert.deepEqual(seen,[[40,120],[50,130],[60,140],[70,150]]);
 // Uma vez só: consultas, menus, nível máximo, equipamento e mapa novo não preenchem.
 assert(!b.S.acquire(s,'vitality'));for(let i=0;i<50;i++){b.S.snapshot(s);b.A.snapshot(s);b.A.gain(s,'hp');b.K.sync(s);b.K.initialize(s);}assert.deepEqual(b.hp(),[70,150]);b.c.BMTestEnterDungeon(s);assert.deepEqual(b.hp(),[70,150]);
 const d=boot('&bmAdventureEquipment=demo');d.s.pc.vidas=40;assert(d.E.replace(d.s,d.E.available(d.s).find(o=>o.item.slot==='body')));assert.deepEqual(d.hp(),[40,107]);d.learn('vitality');assert.deepEqual(d.hp(),[50,117]);
 d.s.pc.vidas=0;d.S.acquire(d.s,'vitality');assert.equal(d.s.pc.vidas,0,'não ressuscita');
 // Escolha cancelada não preenche; a confirmada, uma vez.
 const o=boot(),R=o.c.BMAdventureSkillRewards,U=o.c.BMAdventureSkillChoiceMenu;for(const x of o.S.catalog)if(x.id!=='vitality')o.learn(x.id,3);o.s.pc.vidas=50;const offer=R.request(o.s,'x'),m=U.open(o.s,offer);U.draw(o.s,m);U.action(o.s,m,'confirm');U.action(o.s,m,'back');assert.deepEqual(o.hp(),[50,105]);U.action(o.s,m,'confirm');assert.equal(U.action(o.s,m,'confirm'),'claimed');assert.deepEqual(o.hp(),[60,115]);
});
// Um golpe real de contato, com Lyra andando: quanto tempo fica parada, com o rosto de dor e invulnerável.
function blow(level,hz,extra=()=>{}){const b=boot(),{s}=b,dt=1/hz;if(level)b.learn('vitality',level);extra(b);b.c.BMTestEnterDungeon(s);b.calm();const at=free(b,3);b.put(at.x,at.y);const hp=s.pc.vidas,e=b.enemy();s.pc.imune=0;let guard=0;while(s.pc.vidas===hp&&guard++<200)s.passo(dt);assert(s.pc.vidas<hp,'golpe');
 b.calm();const lost=hp-s.pc.vidas,atingido=s.pc.atingido,r={lost,stuck:0,face:0,safe:0,first:null};b.press('direita');for(let t=0;t<3&&s.pc.imune>0;t+=dt){const x=s.pc.x;s.passo(dt);if(s.pc.atingido>1e-9)r.face+=dt;if(s.pc.imune>0)r.safe+=dt;if(s.pc.x>x+1e-9){r.first??=t;}else if(r.first===null)r.stuck+=dt;if(s.pc.x>at.x+64)b.put(at.x,at.y);}b.press(null);return {...r,atingido,e};}
// Trecho reto e seco de n pisos.
function free(b,n){const m=b.s.map.cells;for(let y=2;y<m[0].length-2;y++)for(let x=2;x<m.length-n-1;x++){let ok=true;for(let k=-1;k<=n&&ok;k++)for(const d of [-1,0,1])ok&&=Number(m[x+k]?.[y+d]?.tipo)===0&&!m[x+k][y+d].bmAbyssTerrain;if(ok&&b.M.phaseStatus(b.s).portals.every(p=>Math.abs(p.y-(y+.5)*32)>48||p.x<(x-1)*32||p.x>(x+n+1)*32))return {x:(x+.5)*32,y:(y+.5)*32};}assert.fail('sem trecho');}
section('atordoamento',()=>{for(const hz of RATES){const e=1.5/hz+1e-6,base=blow(0,hz);
 for(const [level,time] of [[0,.3],[1,.3],[2,.15],[3,0]]){const r=blow(level,hz);near(r.stuck,time,e);assert.equal(r.atingido,.3,'mesmo golpe');near(r.face,base.face,1e-6);near(r.safe,base.safe,1e-6);near(r.safe,2.3,3/hz);assert.equal(r.lost,base.lost);}}
 // Só o atordoamento: queda, golpe de espada e morte seguem iguais.
 const b=boot(),{s}=b;b.learn('vitality',3);s.pc.charStop=.2;const x=s.pc.x;b.press('direita');s.passo(DT);assert.equal(s.pc.x,x,'trava da espada');b.press(null);s.pc.charStop=0;s.pc.atingido=.3;assert(!b.K.stunned(s.pc));s.pc.vidas=0;assert(b.K.stunned(s.pc),'morta');assert(b.K.stunned({atingido:.1}),'outros');
});
section('guarda',()=>{const b=boot(),{s}=b,hit=f=>{s.pc.vidas=s.pc.maxVidas;const n=f();assert.equal(s.pc.maxVidas-s.pc.vidas,n);return n;},body=n=>hit(()=>b.K.contact(s,{_bmAdventureContactDamage:n})),shot=(n,form)=>hit(()=>b.K.projectile(s,{_bmAdventureDamage:n,...(form?{_bmDamageForm:form}:{})}));
 const row=()=>[body(40),shot(40),shot(40,'other'),shot(40,'contact'),shot(32,'other'),shot(9)];
 assert.deepEqual(row(),[35,35,35,35,28,8]);b.learn('iron-guard');assert.deepEqual([...row()],[33,33,33,33,26,7]);b.learn('iron-guard');assert.deepEqual([...row()],[27,32,32,27,26,7]);b.learn('iron-guard');assert.deepEqual([...row()],[23,26,31,23,25,6]);
 for(const [form,by] of [['contact',.75],['projectile',.85],['other',1]]){near(b.K.taken(s,form),by);for(let n=1;n<=60;n++){const got=shot(n,form),exact=n*by*100/130;assert(got===Math.max(1,got)&&Math.abs(got-Math.max(1,exact))<=.5+1e-9,`${form} ${n}: ${got}`);};assert.equal(shot(0,form),0,'zero');}
 assert.equal(hit(()=>b.K.ogreImpact(s,{_bmAdventureContactDamage:28},1)),22);assert.equal(hit(()=>b.K.trap(s)),12);assert.equal(hit(()=>b.K.trap(s,undefined,'lava')),12);assert.equal(hit(()=>b.K.mimicContact(s)),12);s.pc.vidas=s.pc.maxVidas;assert.equal(b.K.fall(s),11,'queda ignora tudo');
});
// Luta real, um ataque por vez, com Lyra vulnerável e imóvel: a forma de cada golpe e o dano que a Guarda III deixa passar.
const FORMS={talos:{contact:'contact',smash:'other',charge:'contact',arcane:'other',volley:'projectile',bombard:'other',radial:'projectile'},vesper:{contact:'contact',fangs:'projectile',cortege:'contact',shuffle:'projectile',swoop:'contact',cage:'other',prophecy:'other',crossing:'contact',farce:'projectile'}};
for(const [id,forms] of Object.entries(FORMS))section('chefe-'+id,()=>{const b=boot(`&bmAdventureTheme=fortaleza&bmBoss=arena&bmBossId=${id}&bmAdventureSkills=vitality.3,iron-guard.3,quick-steps.3`),{s,c}=b,B=c.BMAdventureBossRuntime,seen={},native=c.BMAdventureCombat;
 const step=()=>{if(B.talking(s)){b.n=!b.n;B.feed(s,DT,{held:new Set(b.n?['back']:[]),any:false,focused:true});}if(b.M.transitionActive(s))b.M.tickTransition(s,DT);else s.passo(DT);},until=(f,n=3000,each)=>{for(let i=0;i<n&&!f();i++){each?.();step();}assert(f(),'tempo esgotado '+f);};
 const note=(form,raw,source,fn)=>{const hp=s.pc.vidas;const n=fn();if(n){(seen[source.type==='boss'?source.attack:'contact']??={})[form]=[raw,n];assert.equal(n,Math.min(hp,Math.max(1,Math.round(raw*({contact:.75,projectile:.85}[form]??1)*100/130))));assert.equal(b.reflex()?.timeLeft,2);}return n;};
 c.BMAdventureCombat=Object.freeze({...native,contact:(x,e)=>note('contact',e._bmAdventureContactDamage,{},()=>native.contact(x,e)),projectile:(x,e)=>note(e._bmDamageForm??'projectile',e._bmAdventureDamage,e._bmDamageSource??{},()=>native.projectile(x,e))});
 until(()=>c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');for(let i=0;i<2;i++)step();const g=c.BMAdventurePreparation.layout.gate;b.put((g.x+g.w/2)*32,(g.y+.6)*32);until(()=>s._bmAdventure.mapIndex===-3&&!b.M.transitionActive(s));s.pc.y=id==='talos'?340:380;until(()=>B.status(s).stage==='combat');const brain=B.brain(s);
 const ready=()=>{s.pc.vidas=s.pc.maxVidas;s.pc.imune=0;s.pc.atingido=0;brain.e.vidas=brain.e.maxVidas;};
 c.BMAdventureBossFighter.begin(brain,Object.keys(forms)[1]);for(let i=0;i<120&&!seen.contact;i++){brain.state='recover';brain.t=0;b.put(brain.e.x,brain.e.y);ready();step();}
 for(const attack of Object.keys(forms).filter(k=>k!=='contact'&&k!=='farce'))for(let go=0;go<8&&!seen[attack];go++){s.spritesTE.length=0;Object.assign(brain.e,{x:400,y:200});b.put(attack==='smash'?430:400+(go%3-1)*20,attack==='smash'?215:290);ready();brain.cooldowns={};brain.force=attack;
  c.BMAdventureBossFighter.begin(brain,attack);let i=0;for(;i<420&&!seen[attack];i++){const w=brain.show?.row;if(w)s.pc[w.axis==='x'?'y':'x']=w.places[0];const e=brain.echoes?.[0];if(attack==='cortege'&&e)b.put(e.x,e.y);ready();step();}}
 if(forms.farce){brain.e.vidas=0;native.settleBoss?.(s,brain.e);s.bmResolveEnemyDeath(brain.e);until(()=>seen.farce,1500,()=>{if(!B.talking(s)){s.pc.vidas=s.pc.maxVidas;s.pc.imune=0;s.pc.atingido=0;}});}
 assert.deepEqual(plain(Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,Object.keys(v).join()]).sort())),Object.fromEntries(Object.entries(forms).sort()));
 if(forms.fangs){const F=c.BMAdventureBossFighter;b.T.clear(s,s.pc);s.pc.vidas=s.pc.maxVidas;s.spritesTE.length=0;const n=s.estagio.sprites.length;F.shot(brain,{...brain.boss.attacks.fangs,id:'fangs'},0,{from:{x:300,y:300},damage:9});const p=[...s.estagio.sprites.slice(n),...s.spritesTE].find(q=>q._bmBossShot);assert(p,'disparo da cópia');assert(native.projectile(s,p)>0);assert(b.reflex(),'cópia');}
 // A fase acaba na vitória: Reflexos sai com ela.
 b.T.apply(s,s.pc,'reflexes',{intensity:40,duration:9});if(id==='talos'){B.tools.kill(s);until(()=>b.M.phaseStatus(s).portals[0]?.open);b.T.apply(s,s.pc,'reflexes',{intensity:40,duration:9});const p=b.M.phaseStatus(s).portals[0];b.put(p.x,p.y);until(()=>c.BMAdventurePhaseResults.active());assert.equal(b.reflex(),null,'fim da fase');}
});
// Lava natural da F1 (seed 7, ambiental): mesma caminhada em piso seco e em lava.
const strip=(b,want)=>{const m=b.s.map.cells;for(let y=1;y<m[0].length-1;y++)for(let x=1;x<m.length-3;x++)if([0,1,2].every(k=>Number(m[x+k][y].tipo)===want))return {x:(x+.5)*32,y:(y+.5)*32};return null;};
const walk=(b,at,dt,time=.25)=>{b.put(at.x,at.y);b.s.pc.onTP=false;b.press('direita');let n=Math.round(time/dt);for(let i=0;i<n;i++){b.s.pc.vidas=b.s.pc.maxVidas;b.s.pc.imune=9;b.T.remove(b.s,b.s.pc,'reflexes');b.s.comportar();b.s.mover(dt);}b.press(null);return (b.s.pc.x-at.x)/(n*dt);};
section('terreno',()=>{let where=null;for(const level of [0,1,2,3]){const b=boot('',7),{s}=b;if(level)b.learn('quick-steps',level);b.c.BMTestEnterDungeon(s);assert(b.tour(i=>{if(!strip(b,5))return false;where??=i;return true;}),'lava natural');const pace=135*(1+.05*level),share=[.25,.25,.625,1][level];near(b.K.terrain(s,.25),share);near(b.K.terrain(s,1.3),1.3);near(b.K.terrain(s,1),1);
  for(const hz of RATES){near(walk(b,free(b,2),1/hz),pace,.5);near(walk(b,strip(b,5),1/hz),pace*share,.5);}
  // O dano da lava é o mesmo, a cada 0,8 s, e não atordoa.
  b.put(strip(b,5).x,strip(b,5).y);s._bmLavaContact=null;s.pc.vidas=100;let hits=0,last=100;for(let i=0;i<Math.round(1.7/DT);i++){s.updateLavaTerrain(s.map.cells[s.pc.mc][s.pc.ml],DT);if(s.pc.vidas<last){hits++;assert.equal(last-s.pc.vidas,13);last=s.pc.vidas;}}assert.equal(hits,3);assert.equal(s.pc.atingido,0);assert.equal(b.reflex(),null,'lava não ativa');near(b.speed(),pace);
  if(level===3){// Botas de Lava: sem dano, sem Reflexos; a velocidade não muda.
   const L=b.c.BMAdventureLavaRuntime;b.T.clear(s,s.pc);b.c.BMAdventureLavaRuntime=Object.freeze({...L,protectedBy:()=>true});s.pc.vidas=100;for(let i=0;i<120;i++)s.updateLavaTerrain({tipo:5},DT);assert.equal(s.pc.vidas,100);assert.equal(b.reflex(),null);near(walk(b,strip(b,5),DT),pace,.5);}}
 assert(where!==null);});
section('reflexos',()=>{const b=boot('&bmAdventureEquipment=demo'),{s,K}=b,hit=()=>{s.pc.vidas=s.pc.maxVidas;return K.contact(s,{_bmAdventureContactDamage:10});};
 b.learn('quick-steps',2);hit();assert.equal(b.reflex(),null,'só no nível III');b.learn('quick-steps');assert.equal(b.reflex(),null);near(b.speed(),135*1.15);hit();near(b.speed(),135*1.55);
 for(const hz of RATES){hit();let n=0;while(b.reflex()&&n<999){K.tickEffects(s,1/hz,()=>{});n++;}near(n/hz,2,1.01/hz);near(b.speed(),135*1.15);}
 hit();K.tickEffects(s,1.5,()=>{});near(b.reflex().timeLeft,.5);hit();near(b.reflex().timeLeft,2);near(b.speed(),135*1.55);assert.equal(b.T.snapshot(s,s.pc).length,1,'renova sem acumular');
 // Relógio da simulação: pausa não gasta.
 s.paused=true;K.tickEffects(s,5,()=>{});near(b.reflex().timeLeft,2);s.paused=false;
 // 15K.7.2.1: só ataque de inimigo ou chefe. Comuns, seis elites, invocada, impacto do ogro e chefe, em qualquer forma do golpe.
 const shot=(source,form)=>K.projectile(s,{_bmAdventureDamage:5,...(source?{_bmDamageSource:source}:{}),...(form?{_bmDamageForm:form}:{})}),fresh=()=>{b.T.clear(s,s.pc);s.pc.vidas=80;};
 const X=b.c.BMAdventureEnemyCatalog,foe=(kind,o={})=>K.createEnemy(s,{...X.stats(kind,1),x:5,y:5,slot:0,...o}),foes=[...X.ids('expanded').map(k=>foe(k)),...b.c.BMAdventureElitePlan.catalog.map(v=>foe(v.kind,{variantId:v.id,variantClassification:'elite'}))];assert(foes.length>=12);
 const summoned=foe('caveira');summoned.props.summoned=true;for(const e of [...foes,summoned]){fresh();assert(K.contact(s,e)>0);assert(b.reflex(),e._bmAdventureEnemyKind);fresh();K.ogreImpact(s,e,1.5);assert(b.reflex(),'impacto');}
 const B=b.c.BMAdventureBossCatalog;for(const x of Object.values(B.bosses))for(const [id] of [[null],...Object.entries(x.attacks)])for(const form of ['contact','projectile','other']){fresh();shot(B.damageSource(x,id),form);assert(b.reflex(),x.id+' '+id);}
 // Ambiente, puzzles, efeitos periódicos (mesmo de um inimigo) e disparo sem autor: não ativam; com Reflexos ativo, não renovam nem cancelam.
 const others={lava:()=>K.trap(s,undefined,'lava'),espinhos:()=>K.trap(s),buraco:()=>{s.pc.vidas-=K.fall(s);},abismo:()=>{s.pc.vidas-=K.fall(s,'abyss');},disparador:()=>K.projectile(s,{_bmAdventureDamage:5,props:{tipo:'tiroE',modelo:'fireball',bmDamageOrigin:'hostileProjectileLab'}}),espelhos:()=>K.projectile(s,{_bmAdventureDamage:5,props:{tipo:'tiroE',modelo:'mirrorMagic',bmDamageOrigin:'mirrorPuzzle'}}),mimico:()=>K.mimicContact(s),desconhecida:()=>shot(),
  queimadura:()=>{b.T.apply(s,s.pc,'burn',{intensity:9,source:{owner:'enemy',cause:{type:'enemy',id:'diabinho',name:'Diabinho'}}});K.tickEffects(s,1,()=>{});}};
 for(const [name,f] of Object.entries(others)){fresh();for(let i=0;i<3;i++)f();assert(s.pc.vidas<80,name+' fere');assert.equal(b.reflex(),null,name);fresh();hit();K.tickEffects(s,.5,()=>{});const hp=s.pc.vidas;f();assert(s.pc.vidas<hp);near(b.reflex().timeLeft,name==='queimadura'?.5:1.5);near(b.speed(),135*1.55);}
 // O exemplo do pedido: golpe em 0 s, lava em 0,8 e 1,6 s, fim em 2 s; outro golpe renova.
 fresh();hit();for(const left of [1.2,.4]){K.tickEffects(s,.8,()=>{});others.lava();near(b.reflex().timeLeft,left);}hit();near(b.reflex().timeLeft,2);K.tickEffects(s,1.6,()=>{});others.lava();K.tickEffects(s,.4,()=>{});assert.equal(b.reflex(),null);others.lava();assert.equal(b.reflex(),null);
 // Morte por fonte não elegível também encerra.
 hit();s.pc.vidas=1;others.lava();assert.equal(s.pc.vidas,0);s.pc.vidas=50;assert.equal(b.reflex(),null);
 // Nada disso ativa: dano zero, recálculo do HP máximo, nível, cura, morte.
 b.T.clear(s,s.pc);K.projectile(s,{_bmAdventureDamage:0});b.A.syncHealth(s);b.learn('vitality');K.heal(s);assert(b.E.replace(s,b.E.available(s).find(o=>o.item.slot==='body')));assert.equal(b.reflex(),null);
 s.pc.vidas=1;K.projectile(s,{_bmAdventureDamage:50});assert.equal(s.pc.vidas,0);s.pc.vidas=50;assert.equal(b.reflex(),null,'morte');s.pc.vidas=50;hit();s.pc.vidas=1;K.projectile(s,{_bmAdventureDamage:50});s.pc.vidas=50;assert.equal(b.reflex(),null,'morte encerra');
 // Equipamento soma em pontos percentuais: 15 + 8 + 40.
 const g=boot('&bmAdventureEquipment=boots-wind&bmAdventureSkills=quick-steps.3');const boots=g.E.available(g.s)[0],plus=boots.item.bonuses.movementSpeed;assert(g.E.replace(g.s,boots));g.K.contact(g.s,{_bmAdventureContactDamage:5});near(g.speed(),135*(1.55+plus/100));
 // Invulnerável: o contato nativo não chega a bater. Outro mapa da mesma fase conserva o tempo; a tela de status mostra o ícone.
 const n=boot('&bmAdventureSkills=quick-steps.3');n.c.BMTestEnterDungeon(n.s);n.calm();n.enemy();n.s.pc.imune=5;n.s.passo(DT);assert.equal(n.reflex(),null);n.calm();n.K.contact(n.s,{_bmAdventureContactDamage:5});n.K.tickEffects(n.s,.5,()=>{});const t=n.reflex().timeLeft;assert(n.go(n.M.phaseStatus(n.s).portals.find(p=>p.target>=0&&p.open).target));near(n.reflex().timeLeft,t,.05);
 n.texts.length=0;assert.equal(n.c.BMAdventureStatusHUD.drawPlayer(n.s.ctx,n.s),1);
 n.M.returnToSelection(n.s);assert.equal(n.reflex(),null);n.M.start(n.s);assert.equal(n.reflex(),null);
});
section('sinergias',()=>{for(const hz of RATES){
 // Reflexos conta a partir do golpe, não do fim do atordoamento.
 for(const [v,held] of [[0,.3],[2,.15],[3,0]]){const b=boot(),{s}=b,dt=1/hz;b.learn('quick-steps',3);if(v)b.learn('vitality',v);b.c.BMTestEnterDungeon(s);b.calm();const at=free(b,4);b.put(at.x,at.y);s.pc.imune=0;s.pc.vidas=s.pc.maxVidas;b.enemy();let n=0;while(!b.reflex()&&n++<100)s.passo(dt);b.calm();near(b.reflex().timeLeft,2,1e-6);
  b.press('direita');let stuck=0;while(s.pc.x<=at.x+1e-9&&stuck<60){s.passo(dt);stuck++;}near((stuck-1)*dt,held,1.6*dt);near(b.reflex().timeLeft,2-stuck*dt,1e-6);const x=s.pc.x;s.passo(dt);near((s.pc.x-x)/dt,135*1.55,.5);b.press(null);}}
});
// Acima da maior velocidade possível hoje (Passos III, Reflexos, Botas do vento +3 e Colete de explorador +3: 190%): nunca dentro de parede, objeto ou porta.
section('colisao',()=>{const b=boot('&bmAdventureSkills=quick-steps.3,vitality.3&bmAdventureTheme=fortaleza'),{s,V}=b;b.c.BMTestEnterDungeon(s);let steps=0,r=1;const rnd=()=>(r=(r*48271)%2147483647)/2147483647,P=b.run('PitFallSystem');
 b.tour(()=>{const cells=[];s.map.cells.forEach((col,x)=>col.forEach((t,y)=>{if(Number(t.tipo)===0&&!t.bmAbyssTerrain)cells.push([x,y]);}));
  for(let go=0;go<36;go++){const [cx,cy]=cells[Math.floor(rnd()*cells.length)],dt=1/RATES[go%3];b.put((cx+.5)*32,(cy+.5)*32);const box=()=>{const q=V.box(s.pc),hits=[];for(let x=Math.floor((q.x-q.w/2+.01)/32);x<=Math.floor((q.x+q.w/2-.01)/32);x++)for(let y=Math.floor((q.y-q.h/2+.01)/32);y<=Math.floor((q.y+q.h/2-.01)/32);y++)if(V.solid(s.map,x,y,s.pc))hits.push([x,y]);return hits;};if(box().length)continue;
   for(let k=0;k<8;k++){const a=Math.floor(rnd()*8)*Math.PI/4;for(let i=0;i<.35/dt;i++){b.T.apply(s,s.pc,'reflexes',{intensity:80,duration:2});const v=b.speed();s.pc.vx=Math.cos(a)*v;s.pc.vy=Math.sin(a)*v;const x=s.pc.x,y=s.pc.y;V.move(s.pc,dt);steps++;assert(Math.hypot(s.pc.x-x,s.pc.y-y)<=v*dt+1e-6);assert.deepEqual(box(),[],`mapa ${s._bmAdventure.mapIndex}`);if(P.isFalling(s.pc))return false;}}}
  return false;});assert(steps>5000,'passos '+steps);});
section('interface',()=>{const b=boot('&bmAdventurePoints=demo'),{s,c,texts}=b,Menu=c.BMAdventureCharacterMenu,see=t=>assert(texts.some(x=>x.includes(t)),`${t} em ${texts.join(' | ')}`),show=(m,f)=>{texts.length=0;Menu.draw(s,m);f?.();};
 // Ganho de um ponto: composição real, sem gastar nada.
 const before=plain(b.A.snapshot(s)),menu=Menu.open(s);
 for(const line of ['Vida máxima: 105 → 110 (+5)','29 → 30 (+1)','23 → 24 (+1)','5 → 6 (+1)']){show(menu);see(line);Menu.action(s,menu,'down');}assert.deepEqual(plain(b.A.snapshot(s)),before);
 assert.equal(b.A.gain(s,'maxMana'),null);assert.equal(b.A.gain(s,'nada'),null);
 menu.row=0;Menu.action(s,menu,'confirm');show(menu);see('110 → 115 (+5)');Menu.action(s,menu,'confirm');Menu.action(s,menu,'confirm');show(menu);assert(!texts.some(t=>/\d → \d/.test(t)),'sem pontos');see('Cada ponto: +5');
 b.learn('vitality',3);b.learn('iron-guard',3);const g=plain(b.A.gain(s,'physicalDefense'));assert.deepEqual(g,{before:10,after:11,delta:1});assert.deepEqual(plain(b.A.gain(s,'hp')),{before:150,after:155,delta:5});
 const e=boot('&bmAdventureEquipment=demo&bmAdventurePoints=demo');for(const o of [...e.E.available(e.s)])e.E.replace(e.s,o);assert.deepEqual(plain(e.A.gain(e.s,'physicalAttack')),{before:33,after:34,delta:1});
 // Habilidades: número e propriedade de cada nível, na escolha (atual e próximo) e na lista.
 const want={vitality:['HP','Atordoamento: −50%','Sem atordoamento comum'],'iron-guard':['Defesa','Dano de contato: −15%','Projéteis hostis: −15%'],'quick-steps':['Velocidade','Lentidão de terreno: −50%','Reflexos: +40% por 2s após ataque']};
 for(const [id,marks] of Object.entries(want)){const x=boot(),T=x.texts,U=x.c.BMAdventureSkillChoiceMenu,R=x.c.BMAdventureSkillRewards;for(const d of x.S.catalog)if(d.id!==id)x.learn(d.id,3);for(let n=0;n<3;n++){const m=U.open(x.s,R.request(x.s,id+n));T.length=0;U.draw(x.s,m);const all=T.join('\n'),level=x.S.catalog.find(d=>d.id===id).levels[n];assert(all.includes(marks[n]),`${id} ${n}: ${all}`);assert(T.join(' ').includes(level.text),level.text);U.action(x.s,m,'confirm');assert.equal(U.action(x.s,m,'confirm'),'claimed');}
  const m=x.c.BMAdventureCharacterMenu.open(x.s);for(let i=0;i<2;i++)x.c.BMAdventureCharacterMenu.action(x.s,m,'next');m.skillRow=x.S.snapshot(x.s).findIndex(k=>k.id===id);T.length=0;x.c.BMAdventureCharacterMenu.draw(x.s,m);assert(T.join('\n').includes(marks[2]),id);}
});
console.log('defensive skills: ok');
