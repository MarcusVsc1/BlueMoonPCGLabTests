'use strict';
// 15K.7.3B — Maestria da espada: Ataque por nível, direção fixa, deslocamento durante o golpe, mesma cadência e um acerto por alvo.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(process.env.BM_ROOT||path.resolve(__dirname,'../..'));
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),near=(a,b,e=1e-6,m='')=>assert(Math.abs(a-b)<=e,`${m} ${a} != ${b}`);
const only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);},DT=1/60,RATES=[30,60,144],KEYS=['baixo','esquerda','direita','cima'],AXIS=[[0,1],[-1,0],[1,0],[0,-1]];
const MID={x:7*32,y:12.5*32};
function boot(query='',seed=3,open=true){
 const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+query),s=c.cena1,run=code=>vm.runInContext(code,c);c.BMAdventureMode.start(s);const texts=[];s.ctx.fillText=t=>texts.push(String(t));
 const b={c,s,run,texts,M:c.BMAdventureMode,K:c.BMAdventureCombat,S:c.BMAdventureSkills,A:c.BMAdventureAttributePreview,E:c.BMAdventureEquipment,T:c.BMAdventureStatusSystem,V:run('CollisionSystem'),input:run('input'),
  learn(id,n=1){for(let i=0;i<n;i++)assert(b.S.acquire(s,id),id);return b;},
  calm(){s.spritesE.length=0;s.spritesTE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;},
  put(x,y){Object.assign(s.pc,{x,y,vx:0,vy:0});b.V.sync(s.pc,s.map);},
  keys(...held){for(const k of [...KEYS,'espada','fireball'])b.input.comandos[k].valor=held.includes(k)?1:0;},
  sword:()=>s.spritesT.find(t=>t.props?.modelo==='espada'&&!t._collisionExpired)??null,
  foe(kind,x,y,o={}){const e=b.K.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,1),x:5,y:5,slot:0,...o});Object.assign(e,{x,y,vm:0});b.V.sync(e,s.map);s.estagio.sprites.push(e);s.incluirInimigos();return e;}};
 if(open){c.BMTestEnterDungeon(s);room(b);}
 return b;}
// Dirigido: piso liso de 10 × 14 em volta de MID, sem objetos, no mapa real carregado.
function room(b){const {s}=b;b.calm();for(let x=2;x<12;x++)for(let y=6;y<20;y++)s.map.cells[x][y]={tipo:0};for(const k of ['spritesO','spritesSpike','spritesTP','spritesPoder'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;b.put(MID.x,MID.y);s.pc.imune=0;s.pc.atingido=0;for(let i=0;i<60;i++)s.passo(DT);b.put(MID.x,MID.y);assert(s.pc.swCD<=0&&s.pc.globalCD<=0&&s.pc.spCD<=0,'recargas prontas');}
// Um golpe com as teclas de verdade: `held(t)` são as direções em cada instante.
function swing(b,hz,face,held=()=>[],each=()=>{}){const {s}=b,dt=1/hz,p=s.pc;b.keys(KEYS[face]);s.passo(dt);b.keys();s.passo(dt);for(let i=0;i<999&&(p.swCD>0||p.globalCD>0||p.charStop>0);i++)s.passo(dt);b.put(MID.x,MID.y);p.direcao=face;
 const from={x:p.x,y:p.y},r={steps:[],from};let t=0;b.keys('espada',...held(0));s.passo(dt);assert(b.sword(),'golpe');do{const w=b.sword();r.steps.push({t,x:p.x,y:p.y,dir:p.direcao,sword:w&&{x:w.x,y:w.y,dir:w.direcao}});each(t,w);t+=dt;b.keys(...held(t));s.passo(dt);}while(b.sword());
 r.time=t+dt;r.x=p.x-from.x;r.y=p.y-from.y;r.after=p.direcao;b.keys();return r;}

section('atributos',()=>{const b=boot('&bmAdventureEquipment=demo',3,false),{s}=b,d=b.S.catalog.find(x=>x.id==='blade-mastery'),atk=()=>b.A.value(s,'physicalAttack'),base=atk();
 assert.deepEqual(plain(d.levels.map(l=>[l.bonuses,l.traits,l.text])),[[{physicalAttack:3},{},'+3 de Ataque.'],[{physicalAttack:6},{swordMobility:50},'+6 de Ataque. Permite mover-se com 50% da velocidade durante ataques de espada.'],[{physicalAttack:9},{swordMobility:100},'+9 de Ataque. Permite mover-se livremente durante ataques de espada.']]);
 for(const n of [3,6,9]){b.learn('blade-mastery');for(let i=0;i<9;i++)b.S.snapshot(s);assert.equal(atk(),base+n,'total do nível');}assert(!b.S.acquire(s,'blade-mastery'));
 const sword=b.E.available(s).find(o=>o.item.slot==='weapon'||o.item.bonuses.physicalAttack);if(sword){const old=atk(),had=b.E.compare(s,sword)?.current?.bonuses?.physicalAttack??0;assert(b.E.replace(s,sword));assert.equal(atk(),old+sword.item.bonuses.physicalAttack-had);}
 assert.equal(b.A.value(s,'movementSpeed'),boot('&bmAdventureEquipment=demo',3,false).A.value(boot('&bmAdventureEquipment=demo',3,false).s,'movementSpeed'),'Velocidade não muda');
 b.M.restart(s);assert.equal(b.S.trait(s,'swordMobility'),undefined);assert.equal(b.A.value(s,'physicalAttack'),base);
});
// Distância num golpe: o primeiro passo já anda; a espada vive 0,25 s (ou o passo seguinte); no original só os últimos 0,05 s andam.
section('movimento',()=>{for(const hz of RATES){const e=135*2/hz+1e-6,want=[135*.05,135*.05,135*.5*.25,135*.25];
 for(const level of [0,1,2,3]){const b=boot();if(level)b.learn('blade-mastery',level);
  for(let face=0;face<4;face++)for(let go=0;go<4;go++){const r=swing(b,hz,face,t=>t||go===face?[KEYS[go]]:[]),d=r.x*AXIS[go][0]+r.y*AXIS[go][1],across=Math.abs(r.x*AXIS[go][1])+Math.abs(r.y*AXIS[go][0]);near(d,want[level],e,`${hz} nível ${level}`);near(across,0);
   // Níveis II e III: velocidade constante do primeiro ao último passo do golpe.
   if(level>1){let q=r.from;for(const p of r.steps){near(Math.hypot(p.x-q.x,p.y-q.y)*hz,!p.t&&go!==face?0:level===2?67.5:135,.01);q=p;}}}
  // Diagonal: mesma velocidade.
  if(level>1){const r=swing(b,hz,2,()=>['direita','baixo']);near(Math.hypot(r.x,r.y)/r.time,[0,0,67.5,135][level],.01,'diagonal');near(r.x,r.y,1e-6);}
  // Solta a tecla: volta a 135 logo depois.
  b.keys('direita');for(let i=0;i<Math.ceil(.3*hz);i++)b.s.passo(1/hz);const x=b.s.pc.x;b.s.passo(1/hz);near((b.s.pc.x-x)*hz,135,.01,'depois');}}
});
section('direcao',()=>{for(const hz of RATES)for(const level of [2,3]){const b=boot().learn('blade-mastery',level);
 for(let face=0;face<4;face++){const turn=t=>[KEYS[t<.08?face:t<.16?3-face:(face+1)%4]],r=swing(b,hz,face,turn);
  for(const p of r.steps){assert.equal(p.dir,face,'Lyra');if(p.sword){assert.equal(p.sword.dir,face,'espada');}}
  // A espada segue a mão: o mesmo deslocamento em relação a Lyra em todos os passos.
  const o=r.steps.map(p=>[p.sword.x-p.x,p.sword.y-p.y]);for(const q of o){near(q[0],o[0][0],1e-9);near(q[1],o[0][1],1e-9);}
  b.keys(KEYS[(face+1)%4]);b.s.passo(1/hz);assert.equal(b.s.pc.direcao,(face+1)%4,'depois responde');b.keys();}
 // Andando e atacando com a mesma tecla que vira: vale a direção do primeiro passo. Parada e depois andando: idem.
 const r=swing(b,hz,2,t=>t<.1?[]:['esquerda']);assert(r.x<0);assert(r.steps.every(p=>p.dir===2));}
});
section('cadencia',()=>{for(const hz of RATES){const count=(level,held,q='')=>{const b=boot(q),at=[];if(level)b.learn('blade-mastery',level);let last=null;for(let i=0;i<Math.round(6*hz);i++){b.put(MID.x,MID.y);b.keys('espada',...held);b.s.passo(1/hz);const w=b.sword();if(w&&w!==last)at.push(i);if(w)last=w;}return at;};
  const base=count(0,[]);assert(base.length>=8);for(const level of [1,2,3])for(const held of [[],['esquerda']])assert.deepEqual(count(level,held),base,`${hz} nível ${level}`);}
 // Magia no mesmo aperto: não sai antes do que saía.
 const magic=level=>{const b=boot();if(level)b.learn('blade-mastery',level);b.keys('espada','fireball','direita');for(let i=0;i<200;i++){b.s.passo(DT);if(b.s.spritesT.some(t=>t.props.modelo==='fireball'))return i;}return null;};assert.equal(magic(3),magic(0));assert.equal(magic(2),magic(0));
});
section('combate',()=>{for(const hz of RATES)for(const level of [0,2,3]){const b=boot(),{s,c}=b;if(level)b.learn('blade-mastery',level);const native=c.BMAdventureCombat,hits=[];c.BMAdventureCombat=Object.freeze({...native,hitEnemy:(x,e,w)=>{hits.push([e,w]);return native.hitEnemy(x,e,w);}});
  const tough=(x,y,o)=>{const e=b.foe('ogro',x,y,o);e.vidas=e.maxVidas=9999;e.comportar=null;e.mover=()=>{};return e;},scene=(place,held)=>{b.calm();hits.length=0;let foes;const r=swing(b,hz,2,held,(t)=>{if(!foes){foes=place();}});b.s.passo(1/hz);s.pc.imune=0;return {r,foes,n:foes.map(e=>hits.filter(h=>h[0]===e).length)};};
  s.pc.imune=99;
  // Dois na frente de uma vez, um atrás: um acerto em cada da frente, nenhum atrás.
  assert.deepEqual(scene(()=>[tough(MID.x+18,MID.y-5),tough(MID.x+20,MID.y+1),tough(MID.x-24,MID.y)],()=>[]).n,[1,1,0],`${hz} ${level}`);s.pc.imune=99;
  // Fora do alcance no começo: só o passo durante o golpe leva a lâmina até lá, e o recuo com reentrada não repete.
  const edge=s2=>scene(()=>[tough(MID.x+s2,MID.y)],t=>t<.13?['direita']:['esquerda']).n[0];let far=20;while(far<80&&scene(()=>[tough(MID.x+far,MID.y)],()=>[]).n[0]){s.pc.imune=99;far++;}s.pc.imune=99;
  assert.equal(edge(far+4),level?1:0,`${hz} ${level} entra`);s.pc.imune=99;assert.equal(edge(far+13),level===3?1:0,`${hz} ${level} só livre`);s.pc.imune=99;assert.equal(edge(far-2),1,'uma vez');s.pc.imune=99;
  // Alcance parado: o mesmo de sempre.
  b.reach=far;(section.reach??={})[hz]??=far;assert.equal(far,section.reach[hz],'alcance original');
  // Saiu e voltou durante o mesmo golpe.
  const back=scene(()=>[tough(MID.x+far-1,MID.y)],t=>Math.floor(t/.05)%2?['direita']:['esquerda']);assert(back.n[0]<=1);}
});
section('escudo',()=>{for(const level of [0,3]){const b=boot(),{s}=b;if(level)b.learn('blade-mastery',level);const e=b.foe('escudeiro',MID.x+20,MID.y);e.comportar=null;e.mover=()=>{};const hp=e.vidas;e.direcao=1;s.pc.imune=99;swing(b,60,2,()=>[],()=>{e.direcao=1;});assert.equal(e.vidas,hp,'frente bloqueia');e.direcao=2;swing(b,60,2,()=>[],()=>{e.direcao=2;});assert(e.vidas<hp,'costas');}
});
// Só a trava do próprio golpe: o resto para Lyra como sempre.
section('estados',()=>{for(const hz of RATES){const dt=1/hz,live=(prep,q='')=>{const b=boot(q).learn('blade-mastery',3);b.keys('direita','espada');b.s.passo(dt);assert(b.sword());b.keys('direita');prep(b);const x=b.s.pc.x;b.s.passo(dt);return {b,moved:b.s.pc.x-x};};
  near(live(()=>{}).moved,135*dt,1e-6);
  near(live(b=>{b.s.pc.atingido=.3;}).moved,0,1e-9,'atordoada');near(live(b=>{b.learn('vitality',3);b.s.pc.atingido=.3;}).moved,135*dt,1e-6,'Vitalidade III');
  {const {b}=live(b=>{b.learn('vitality',2);b.s.pc.atingido=.3;});let n=1;const x=b.s.pc.x;while(b.s.pc.x===x&&n<99){b.s.passo(dt);n++;}near((n-1)*dt,.15,1.6*dt,'Vitalidade II');}
  near(live(b=>{b.s.pc.onTP=true;b.s.pc.vx=0;}).moved,0,1e-9,'passagem');
  // Trava da magia e trava sem espada continuam.
  near(live(b=>{b.sword()._collisionExpired=true;}).moved,0,1e-9,'sem golpe');{const b=boot().learn('blade-mastery',3);b.keys('fireball','direita');b.s.passo(dt);assert(b.s.pc.charStop>.2);const x=b.s.pc.x;b.s.passo(dt);assert.equal(b.s.pc.x,x,'magia trava');}
  // Passos, Reflexos, terreno: o multiplicador é do golpe, sobre a velocidade efetiva.
  for(const [level,share] of [[2,.5],[3,1]]){const b=boot().learn('blade-mastery',level).learn('quick-steps',3);b.T.apply(b.s,b.s.pc,'reflexes',{intensity:40,duration:2});b.keys('direita','espada');b.s.passo(dt);b.keys('direita');const x=b.s.pc.x;b.s.passo(dt);near((b.s.pc.x-x)*hz,135*1.55*share,.01);assert.equal(b.K.speed(b.s,135),135*1.55,'atributo intacto');}
  {const free=boot(),b=boot().learn('blade-mastery',3);for(const q of [free,b])for(let x=2;x<12;x++)for(let y=6;y<20;y++)q.s.map.cells[x][y].tipo=5;for(const q of [free,b])q.s.pc.vidas=q.s.pc.maxVidas;b.keys('direita','espada');free.keys('direita');for(const q of [free,b])for(let i=0;i<3;i++)q.s.passo(dt);near(b.s.pc.x,free.s.pc.x,1e-6,'lava');assert.equal(b.T.snapshot(b.s,b.s.pc).length,0);}
  // Parede.
  {const b=boot().learn('blade-mastery',3);for(let y=6;y<20;y++)b.s.map.cells[8][y].tipo=6;assert(b.V.solid(b.s.map,8,12,b.s.pc));{const r=swing(b,hz,2,()=>['direita']);const q=b.V.box(b.s.pc);assert(q.x+q.w/2<=8*32+1e-3,'parede');assert(r.steps.every(p=>p.dir===2));}}}
 // Buraco no meio do golpe: cai e a espada some. Morte, reinício, saída: nada fica para trás.
 {const b=boot().learn('blade-mastery',3),P=b.run('PitFallSystem');P.enableMap(b.s.map);P.markPit(Object.assign(b.s.map.cells[8][12],{tipo:8}));b.put(8*32-20,MID.y);b.s.passo(DT);b.keys('direita','espada');b.s.passo(DT);assert(b.sword());b.keys('direita');let n=0;while(!P.isFalling(b.s.pc)&&n++<15)b.s.passo(DT);assert(n<15,'cai andando no golpe');b.s.passo(DT);assert(!b.sword());assert.equal(b.K.swordMobility(b.s.pc),0);}
 // Morta no meio do golpe: não anda mais.
 {const b=boot().learn('blade-mastery',3);b.keys('direita','espada');b.s.passo(DT);b.keys('direita');b.s.pc.vidas=0;b.s.pc.atingido=.3;const x=b.s.pc.x;b.s.passo(DT);assert.equal(b.s.pc.x,x);}
 {const b=boot().learn('blade-mastery',3);b.keys('direita','espada');b.s.passo(DT);b.keys();b.s.passo(DT);const x=b.s.pc.x;b.s.passo(DT);assert.equal(b.s.pc.x,x,'foco perdido: comandos soltos param Lyra');b.M.restart(b.s);assert.equal(b.K.swordMobility(b.s.pc),0);}
 // Refúgio: a espada não começa; no Tradicional nada muda.
 {const b=boot().learn('blade-mastery',3);b.s._bmMode='traditional';b.keys('direita','espada');b.s.pc.charStop=0;assert.equal(b.K.swordMobility(b.s.pc),0);}
});
section('mimico',()=>{const b=boot().learn('blade-mastery',3),R=b.c.BMMimicRuntime,s=b.s,g=R.create({scene:s,room:{x:2,y:6,w:10,h:14},trigger:[3,8],spawn:[9,16],mode:'direct',collision:b.V});b.keys('direita','espada');s.passo(DT);b.keys('direita');s.comportar();assert.equal(g.capture().blocked,false);assert.equal(g.capture().vx,135);const n=boot().learn('blade-mastery',1),h=n.c.BMMimicRuntime.create({scene:n.s,room:{x:2,y:6,w:10,h:14},trigger:[3,8],spawn:[9,16],mode:'direct',collision:n.V});n.keys('direita','espada');n.s.passo(DT);assert.equal(h.capture().blocked,true);});
section('controle',()=>{const b=boot().learn('blade-mastery',3),{s,input}=b;b.keys('espada');input.movimentos.horizontal.valor=1;s.passo(DT);b.keys();input.movimentos.horizontal.valor=-1;const x=s.pc.x;for(let i=0;i<6;i++)s.passo(DT);near(x-s.pc.x,135*6*DT,1e-6,'eixo do controle');assert.equal(s.pc.direcao,2);input.movimentos.horizontal.valor=0;});
section('interface',()=>{const x=boot('',3,false),T=x.texts,U=x.c.BMAdventureSkillChoiceMenu,R=x.c.BMAdventureSkillRewards;for(const d of x.S.catalog)if(d.id!=='blade-mastery')x.learn(d.id,3);const levels=x.S.catalog.find(d=>d.id==='blade-mastery').levels;
 for(let n=0;n<3;n++){const m=U.open(x.s,R.request(x.s,'e'+n));T.length=0;U.draw(x.s,m);assert(T.join(' ').includes(levels[n].text));for(const l of levels[n].details)assert(T.includes(l));U.action(x.s,m,'confirm');assert.equal(U.action(x.s,m,'confirm'),'claimed');
  const C=x.c.BMAdventureCharacterMenu,p=C.open(x.s);for(let i=0;i<2;i++)C.action(x.s,p,'next');p.skillRow=x.S.snapshot(x.s).findIndex(k=>k.id==='blade-mastery');T.length=0;C.draw(x.s,p);for(const l of levels[n].details)assert(T.includes(l),l);}
});
console.log('blade mastery: ok');
