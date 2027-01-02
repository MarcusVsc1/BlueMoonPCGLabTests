'use strict';
// Causa da morte no Aventura: cada fonte real tira o último HP pelo caminho nativo, e a tela de Game Over é lida pelo que ela escreve.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const load=require('../core/game-loader').createLoader(root,{preparation:'current'}),DT=1/60,only=process.argv[2];
const section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);};
const TALOS='Talos, o Guardião Corrompido',DIRECTED='&bmAdventureTheme=fortaleza&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventurePuzzleLevel=';
function boot(seed=3,extra='',enter=true){
 const c=load(seed,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'+extra),s=c.cena1,M=c.BMAdventureMode,run=code=>vm.runInContext(code,c);let pkg;const Z=c.BMAdventurePhaseMaterialization;
 c.BMAdventurePhaseMaterialization={...Z,prepareLocal(p,...a){pkg=p;return Z.prepareLocal(p,...a);}};
 M.start(s);if(enter)c.BMTestEnterDungeon(s);const G=run('BMGameOver'),texts=[];s.ctx.fillText=(t,x,y)=>texts.push([String(t),y]);
 const b={c,s,M,G,C:c.BMAdventureCombat,run,texts,get pkg(){return pkg;},cause:()=>c.BMAdventureDeathCause.snapshot(s),
  calm(){s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;},
  put(x,y){Object.assign(s.pc,{x,y,vx:0,vy:0});run('CollisionSystem').sync(s.pc,s.map);},
  weak(hp=1){s.pc.vidas=hp;s.pc.imune=0;s.pc.atingido=0;},
  enemy(kind='ogro',o={}){const e=b.C.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,1),x:5,y:5,slot:0,...o});Object.assign(e,{x:s.pc.x+(kind==='escudeiro'?34:0),y:s.pc.y});run('CollisionSystem').sync(e,s.map);s.estagio.sprites.push(e);s.incluirInimigos();return e;},
  until(f,n=900,each){for(let i=0;i<n&&!f();i++){each?.(i);s.passo(DT);}assert(f(),'tempo esgotado');},
  // Todo o caminho até a tela: congelamento, fade e Game Over desenhado. Devolve as linhas da causa.
  shown(){for(let i=0;i<400&&s.stageIndex!==2;i++)G.tick(s,DT);assert.equal(s.stageIndex,2,'Game Over');for(let i=0;i<90;i++)G.tick(s,DT);texts.length=0;G.tick(s,DT);const i=texts.findIndex(t=>t[0].startsWith('Causa da morte'));assert(i>=0,'linha da causa');const end=texts.findIndex(t=>t[0].includes('Reiniciar'));return texts.slice(i,end).map(t=>t[0]);},
  dies(...lines){assert.equal(s.pc.vidas,0,'morta');const text=JSON.stringify(b.cause());b.calm();s.spritesTE.length=0;assert.deepEqual(b.shown(),lines);assert.equal(JSON.stringify(b.cause()),text,'a causa não muda até o fim');},
  go(target){b.calm();const p=M.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;b.put(-99,-99);M.stepPhase(s);b.put(p.x,p.y);M.stepPhase(s);for(let i=0;i<300&&M.transitionActive(s);i++)M.tickTransition(s,DT);return s._bmAdventure.mapIndex===target;},
  reach(target){const seen=new Set(),count=run('BMAdventurePhases').status(s).total,walk=()=>{const here=s._bmAdventure.mapIndex;if(here===target)return true;seen.add(here);for(const p of M.phaseStatus(s).portals){if(p.target<0||p.target>=count||seen.has(p.target)||!b.go(p.target))continue;if(walk())return true;b.go(here);}return false;};assert(walk(),'rota');},
  // "Reiniciar" do próprio menu, com o botão de confirmação de um controle.
  retry(){const K=run('BMControls'),native=K.menuPad,old=s._bmAdventure;let on=false;K.menuPad=()=>new Set(on?['confirm']:[]);for(let i=0;i<60;i++)G.tick(s,DT);on=true;G.tick(s,DT);on=false;for(let i=0;i<200&&(s._bmAdventure===old||G.active());i++)G.tick(s,DT);K.menuPad=native;assert(s._bmAdventure!==old&&!G.active(),'reiniciou');}};
 return b;}

section('inimigos',()=>{const b=boot(),{s,c}=b,names={morcego:'Morcego',diabinho:'Diabinho',caveira:'Caveira',ogro:'Ogro',escudeiro:'Escudeiro',necromante:'Necromante',slime:'Slime'};let first=true;
 const fresh=()=>{if(!first){b.M.restart(s);b.c.BMTestEnterDungeon(s);}first=false;b.calm();assert.equal(b.cause(),null,'Partida nova sem causa');};
 for(const [kind,name] of Object.entries(names)){fresh();b.weak();b.enemy(kind);b.until(()=>!(s.pc.vidas>0),300);assert.equal(b.cause().name,name);assert.deepEqual([b.cause().type,b.cause().id,b.cause().elite],['enemy',kind,false]);}
 // As variantes: elite leva o título; como inimigo comum de fases futuras, só o nome.
 for(const v of c.BMAdventureElitePlan.catalog)for(const variantClassification of ['elite','common']){fresh();b.weak();b.enemy(v.kind,{variantId:v.id,variantClassification});b.until(()=>!(s.pc.vidas>0),300,()=>{if(v.kind!=='escudeiro')for(const e of s.spritesE)Object.assign(e,{x:s.pc.x,y:s.pc.y});});
  assert.equal(b.cause().name,names[v.kind]+(variantClassification==='elite'?' Elite':''));assert.equal(b.cause().variant,v.id);}
 // Impacto em área do ogro elite, sem contato.
 fresh();b.weak();const ogre=b.enemy('ogro',{variantId:'ogro-impacto',variantClassification:'elite'});let blow=0;const native=c.BMAdventureCombat;c.BMAdventureCombat=Object.freeze({...native,ogreImpact:(...a)=>{blow++;return native.ogreImpact(...a);}});s.pc.imune=1.05;b.until(()=>!(s.pc.vidas>0),300);c.BMAdventureCombat=native;assert.equal(blow,1,'pelo impacto');assert.equal(b.cause().name,'Ogro Elite');
 // Caveira invocada: a caveira, não quem a invocou, e mesmo com ele já morto.
 fresh();const n=b.enemy('necromante');Object.assign(n,{x:s.pc.x+90});n.globalCD=0;s.pc.imune=9;const skull=c.BMAdventureNecromancer.summon(s,n);assert(skull,'invocou');s.incluirInimigos?.();n.vidas=0;b.C.removeEnemy(s,n);b.weak();b.until(()=>!(s.pc.vidas>0),300,()=>Object.assign(skull,{x:s.pc.x,y:s.pc.y}));assert.deepEqual([b.cause().name,b.cause().summoned],['Caveira',true]);b.dies('Causa da morte: Caveira');});

section('arena',()=>{const b=boot(3,'&bmAdventureArena=1'),{s}=b,{mapId,rect,door}=b.pkg.arena,at={x:Math.max(rect.x,Math.min(rect.x+rect.w-1,door.x)),y:Math.max(rect.y,Math.min(rect.y+rect.h-1,door.y))};b.reach(mapId);b.calm();b.put((at.x+.5)*32,(at.y+.5)*32);
 for(let i=0;i<90;i++){s.pc.vidas=s.pc.maxVidas;s.pc.imune=9;s.passo(DT);}const foe=s.spritesE.find(e=>e._bmCombatArena&&e.vidas>0);assert(foe,'inimigo da arena');
 b.weak();b.until(()=>!(s.pc.vidas>0),300,()=>Object.assign(s.pc,{x:foe.x,y:foe.y}));assert.equal(b.cause().type,'enemy');assert.equal(b.cause().id,foe._bmAdventureEnemyKind);assert(!/Arena/.test(b.cause().name));b.dies('Causa da morte: '+b.G.enemyName(foe));});

section('disparadores',()=>{const b=boot(3,DIRECTED+2),{s}=b,entry=[...b.pkg.puzzles.registry.entries,...(b.pkg.extraPuzzle?.entry?[b.pkg.extraPuzzle.entry]:[])].find(e=>e.family==='projectiles');b.reach(entry.mapId);b.calm();
 const mine=()=>s.spritesTE.find(p=>p.props.bmDamageOrigin==='hostileProjectileLab'&&!p._collisionExpired&&s.map.cells[Math.floor(p.x/32)]?.[Math.floor(p.y/32)]?.tipo===0);s.pc.imune=99;b.until(mine,900);b.weak();b.until(()=>!(s.pc.vidas>0),900,()=>{const p=mine();if(p)Object.assign(s.pc,{x:p.x,y:p.y});});b.dies('Causa da morte: Disparador hostil');
 // Guardião do puzzle: mantém o próprio nome.
 const g=boot(1,DIRECTED+2),passage=[...g.pkg.puzzles.registry.entries,...(g.pkg.extraPuzzle?.entry?[g.pkg.extraPuzzle.entry]:[])].find(e=>e.family==='projectiles-passage');g.reach(passage.mapId);const gate=passage.plan.native.anchors.find(a=>a.id==='A');g.put(gate.x,gate.y);g.s.mover(DT);const guard=g.s.spritesE.find(e=>e._bmReservedKind);
 assert(guard,'guardião');g.weak();g.until(()=>!(g.s.pc.vidas>0),300,()=>Object.assign(g.s.pc,{x:guard.x,y:guard.y}));assert.equal(g.cause().type,'enemy');g.dies('Causa da morte: '+g.G.enemyName(guard));});

section('espinhos e raios',()=>{const b=boot(6,'&bmAdventureTheme=fortaleza'),{s,c}=b;b.reach(4);b.calm();const spike=()=>s.spritesSpike.find(e=>e.toggled);b.weak();b.until(()=>!(s.pc.vidas>0),600,()=>{const e=spike();if(e)Object.assign(s.pc,{x:e.x,y:e.y});});b.dies('Causa da morte: Espinhos');
 // Projétil dos espelhos, na fase refeita depois da primeira morte.
 b.retry();c.BMTestEnterDungeon(s);assert.equal(b.cause(),null);b.reach(1);b.calm();const ray=()=>s.spritesTE.find(p=>p.props.bmDamageOrigin==='mirrorPuzzle'&&!p._collisionExpired);{const w=[...b.pkg.puzzles.registry.entries,b.pkg.extraPuzzle?.entry].find(e=>e?.family==='mirrors').plan.optical.worldLayout.reward;b.put((w[0]+.5)*32,(w[1]+.5)*32);}s.pc.imune=99;b.until(ray,600);b.weak();b.until(()=>!(s.pc.vidas>0),600,()=>{const p=ray();if(p)Object.assign(s.pc,{x:p.x,y:p.y});});b.dies('Causa da morte: Energia mágica');});

// Anda de um piso seco para dentro da queda, com o movimento nativo.
const drop=(b,kind)=>{const {s}=b,P=b.run('PitFallSystem'),m=s.map.cells;for(let x=1;x<m.length-1;x++)for(let y=1;y<m[x].length-1;y++){if(!P.isPit(m[x][y])||(m[x][y].bmAbyssTerrain==='pit')!==(kind==='abyss'))continue;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){if(![0,1,2,3].includes(Number(m[x+dx]?.[y+dy]?.tipo)))continue;b.put((x+dx+.5)*32,(y+dy+.5)*32);b.weak();for(let i=0;i<60&&!P.isFalling(s.pc);i++){Object.assign(s.pc,{vx:-dx*120,vy:-dy*120});P.movePlayer(s.pc,DT,b.G.fatal);}if(P.isFalling(s.pc)){assert.equal(b.cause(),null,'cair ainda não é morrer');b.until(()=>!(s.pc.vidas>0),120);return;}}}assert.fail('sem queda: '+kind);};
section('quedas',()=>{const b=boot(3,'&bmAdventureTheme=fortaleza'),{s}=b;b.reach(3);b.calm();drop(b,'abyss');b.dies('Causa da morte: Abismo');b.retry();b.c.BMTestEnterDungeon(s);b.reach(4);b.calm();drop(b,'hole');b.dies('Causa da morte: Buraco');});

section('mimico',()=>{const b=boot(14,'&bmAdventureTheme=fortaleza'),{s,c}=b;b.reach(1);b.calm();const r=c.BMAdventureMimicRuntime.record(s),[tx,ty]=r.layout.trigger;s.pc.imune=99;b.put((tx+.5)*32,(ty+.5)*32);const mimic=()=>r.game?.status()?.active;b.until(mimic,120);b.weak();b.until(()=>!(s.pc.vidas>0),120,()=>{const m=mimic();if(m)Object.assign(s.pc,{x:m.x,y:m.y});});b.dies('Causa da morte: Mímico');});

section('lava',()=>{const b=boot(2002,'&bmAdventureTheme=cavernas&bmAdventureDifficulty=3&bmAdventureBudget=tactical&bmAdventurePuzzle=distributed&bmAdventurePuzzleBudget=3&bmAdventureLava=reward-optional'),{s}=b,total=b.run('BMAdventurePhases').status(s).total;let at=null;
 for(let i=0;i<total&&!at;i++){b.reach(i);b.calm();s.map.cells.forEach((col,x)=>col.forEach((t,y)=>{if(!at&&Number(t.tipo)===5)at={x,y};}));}assert(at,'lava');b.put((at.x+.5)*32,(at.y+.5)*32);b.weak();s.pc.imune=9;b.until(()=>!(s.pc.vidas>0),30);b.dies('Causa da morte: Lava');});

const arena=attack=>{const b=boot(3,`&bmAdventureTheme=fortaleza&bmBoss=arena&bmBossId=talos${attack?'&bmBossAttack='+attack:''}`,false),{s,c,M}=b,B=c.BMAdventureBossRuntime;c.BMTestOpenGate(s);const p=M.phaseStatus(s).portals[0];b.put(p.x,p.y);M.stepPhase(s);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,DT);s.pc.y=340;
 for(let i=0;i<2400&&B.status(s).stage!=='combat';i++){if(B.talking(s))B.feed(s,DT,{held:new Set(i%2?['back']:[]),any:false,focused:true});s.passo(DT);}b.brain=B.brain(s);assert.equal(B.status(s).stage,'combat');return b;};
const NAMES={smash:'Martelo do Guardião',charge:'Investida Inexorável',arcane:'Decreto de Ruína',volley:'Flechas da Sentinela',bombard:'Julgamento dos Céus',radial:'Círculo da Condenação'};
// Um projétil já longe do corpo de Talos, para que só ele encoste em Lyra.
const away=b=>b.s.spritesTE.find(p=>!p._collisionExpired&&!p._bmBossShot.spent&&Math.hypot(p.x-b.brain.e.x,p.y-b.brain.e.y)>75);
section('chefe',()=>{for(const [id,name] of Object.entries(NAMES)){const b=arena(id),{s,brain}=b,far=['volley','radial','charge'].includes(id)?110:52;assert.equal(brain.boss.attacks[id].name,name);
  // Invulnerável até o golpe: só o ataque escolhido, nunca o contato, pode matar.
  b.until(()=>!(s.pc.vidas>0),900,()=>{const shot=away(b);s.pc.imune=9;if(brain.state==='move'||brain.state==='select')Object.assign(s.pc,{x:brain.e.x,y:brain.e.y+far});if(['volley','radial'].includes(id)?shot:brain.state==='prepare'&&brain.t>=brain.boss.attacks[id].prepare-DT*1.5||brain.state==='execute')b.weak();if(shot&&['volley','radial'].includes(id)){Object.assign(s.pc,{x:shot.x,y:shot.y});}});
  assert.deepEqual([b.cause().type,b.cause().id,b.cause().attack],['boss','talos',id]);b.dies('Causa da morte:',TALOS,name);}});
section('contato',()=>{const b=arena('radial'),{s,brain}=b;b.weak();b.until(()=>!(s.pc.vidas>0),200,()=>Object.assign(s.pc,{x:brain.e.x,y:brain.e.y}));assert.equal(b.cause().attack,'contact');b.dies('Causa da morte:',TALOS,'Contato');});
section('residual',()=>{const b=arena('volley'),{s,c,brain}=b;b.until(()=>away(b),900,()=>{s.pc.imune=9;if(brain.state==='move')Object.assign(s.pc,{x:brain.e.x,y:brain.e.y+110});});const shot=away(b);
 // Talos já prepara outro golpe quando o projétil antigo chega.
 c.BMAdventureBossFighter.begin(brain,'smash');b.weak();b.until(()=>!(s.pc.vidas>0),30,()=>Object.assign(s.pc,{x:shot.x,y:shot.y}));assert.equal(brain.attack,'smash');b.dies('Causa da morte:',TALOS,'Flechas da Sentinela');});

section('precisao',()=>{const b=boot(6,'&bmAdventureTheme=fortaleza'),{s,c,C}=b,S=c.BMAdventurePhaseStats,got=()=>S.snapshot(s).damageReceived;b.reach(4);b.calm();const spike=()=>s.spritesSpike.find(e=>e.toggled);
 // Ogro fere, espinhos matam; bloqueio por invulnerabilidade e HP administrativo nada registram.
 const ogre=b.enemy('ogro');s.pc.vidas=60;s.pc.imune=0;const start=got();b.until(()=>s.pc.vidas<60,60);assert(s.pc.vidas>0);assert.equal(b.cause(),null,'dano não fatal');b.calm();s.pc.vidas=1;s.pc.imune=9;Object.assign(ogre,{x:s.pc.x,y:s.pc.y});s.spritesE.push(ogre);s.checaColisao(DT);assert.deepEqual([s.pc.vidas,b.cause()],[1,null],'invulnerável');b.calm();
 const before=got();b.weak(7);b.until(()=>!(s.pc.vidas>0),600,()=>{const e=spike();if(e)Object.assign(s.pc,{x:e.x,y:e.y});});assert.equal(got()-before,7,'só o HP restante, uma vez');assert(before>start);
 // Morta: nada mais escreve por cima.
 C.contact(s,ogre);C.fall(s);C.mimicContact(s);assert.equal(b.cause().name,'Espinhos');assert.equal(got()-before,7);b.dies('Causa da morte: Espinhos');
 // Outra Partida, outra causa; duas fontes no mesmo quadro: vale a que zerou o HP, na ordem nativa.
 b.retry();c.BMTestEnterDungeon(s);assert.equal(b.cause(),null);b.reach(4);b.calm();s.pc.imune=9;b.until(spike,600);const e=spike();Object.assign(s.pc,{x:e.x,y:e.y});b.enemy('ogro');b.weak();s.checaColisao(DT);assert.equal(s.pc.vidas,0);b.dies('Causa da morte: Ogro');
 // Efeito periódico: guarda a autoria tomada na aplicação, mesmo sem o autor; sem ela, o próprio efeito.
 for(const [author,name] of [[true,'Ogro'],[false,'Queimadura']]){b.retry();c.BMTestEnterDungeon(s);b.calm();const foe=b.enemy('ogro'),cause=author?c.BMAdventureDeathCause.enemy(foe):undefined;c.BMAdventureStatusSystem.apply(s,s.pc,'burn',{intensity:30,source:{owner:'enemy',id:'teste',cause}});foe.vidas=0;C.removeEnemy(s,foe);b.calm();b.weak();b.until(()=>!(s.pc.vidas>0),300);b.dies('Causa da morte: '+name);}
 // HP zerado sem golpe: não se inventa uma causa.
 b.retry();c.BMTestEnterDungeon(s);b.calm();s.pc.vidas=0;s.passo(DT);b.dies('Causa da morte: Desconhecida');});

section('diagnostico',()=>{const b=boot(3,'&bmAdventureHP=1',false),{s}=b;assert.equal(s.pc.vidas,1);assert(s.pc.maxVidas>1);const plain=boot(3,'',false);assert.equal(plain.s.pc.vidas,plain.s.pc.maxVidas);});

section('texto longo',()=>{const b=boot();b.enemy('ogro',{});const foe=b.s.spritesE.at(-1);foe._bmDamageSource={type:'enemy',id:'x',name:'Nome '.repeat(24).trim()};b.weak();b.until(()=>!(b.s.pc.vidas>0),60);b.dies('Causa da morte:','Nome '.repeat(24).trim());const ys=b.texts.filter(t=>t[1]>400&&t[1]<493).map(t=>t[1]);assert(ys.every((y,i)=>!i||y-ys[i-1]>=18));});

section('tradicional',()=>{const c=load(3,6),run=code=>vm.runInContext(code,c),s=c.cena1,G=run('BMGameOver');run('gerenciador.criarNovaDungeon(0)');s.stageIndex=0;for(let i=0;i<5;i++)s.passo(DT);assert(s._bmRun);assert.equal(s._bmMode==='adventure',false);const texts=[];s.ctx.fillText=t=>texts.push(String(t));
 s.spritesE.length=0;const e=s.gamer.criarInimigo('ogro',1,1);Object.assign(e,{x:s.pc.x,y:s.pc.y});s.adicionar(e);s.pc.vidas=1;s.pc.imune=0;s.checaColisao(DT);assert.equal(s._bmRun.cause,'Ogro');assert.equal(c.BMAdventureDeathCause.snapshot(s),null);
 for(let i=0;i<400&&s.stageIndex!==2;i++)G.tick(s,DT);for(let i=0;i<90;i++)G.tick(s,DT);assert(texts.includes('Causa da morte: Ogro'));assert(texts.some(t=>t.startsWith('Tempo: ')));});
console.log('OK death-cause');
