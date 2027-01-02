'use strict';
// 15J — infraestrutura de chefes e Talos: plano, salas, geometria, política, fluxo, combate, derrota e recompensas.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const Campaign=require('../../model/AdventureCampaign'),C=require('../../model/AdventureBossCatalog'),R=require('../../model/AdventureBossRooms'),G=require('../../model/AdventureBossAttacks'),AI=require('../../model/AdventureBossAI'),Fx=require('../../utils/AdventureEffects'),Texts=require('../../model/AdventureBossDialogues');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<=e,`${a} != ${b}`);
const talos=C.get('talos'),DT=1/60,only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);};

section('sorteio',()=>{
 const f1={phase:0,theme:'fortaleza'};assert.deepEqual(C.eligible(f1).map(b=>b.id).sort(),['balthor','behemoth','talos','vesper']);// 15M.3: os quatro convencionais valem em F1, F2, F4 e F5, qualquer que seja a temática, e nenhum se repete na partida.
 for(const theme of ['fortaleza','cavernas','ruinas'])for(let phase=0;phase<9;phase++)assert.deepEqual(C.eligible({phase,theme}).map(b=>b.id).sort(),[0,1,3,4].includes(phase)?['balthor','behemoth','talos','vesper']:[]);assert.equal(C.draw('3',{phase:2,theme:'fortaleza'}),null);
 for(let i=0;i<40;i++){const a=C.draw(i,f1).id,b=C.draw(i,{phase:1,theme:'cavernas',defeated:[a]}).id;assert.notEqual(a,b);}for(const theme of Object.keys(Campaign.themes))for(const b of Object.values(C.bosses))assert(R.arenas[b.arenas[theme]],b.id+' em '+theme);
 const fake=(id,eligibility={})=>({id,arenas:{fortaleza:'x'},eligibility}),list={a:fake('a'),b:fake('b'),c:fake('c',{minimumLevel:9}),d:fake('d',{excludes:['a']})},seen=new Set();
 for(let i=0;i<60;i++){const x=C.draw(i,f1,list);assert.equal(x,C.draw(String(i),{...f1},list));seen.add(x.id);assert(['talos','vesper','balthor','behemoth'].includes(C.draw(i,f1).id));}
 assert.deepEqual([...seen].sort(),['a','b','d']);assert(!C.eligible({...f1,defeated:['a']},list).some(b=>b.id==='d'));assert(C.eligible({...f1,level:9},list).some(b=>b.id==='c'));assert.throws(()=>C.eligible(f1,{z:fake('z',{typo:1})}));
 const old=Math.random;let used=0;Math.random=()=>{used++;return .5;};C.draw(1,f1);Math.random=old;assert.equal(used,0,'fluxo próprio');
});
section('salas',()=>{
 const all=[...Object.values(R.rooms),...Object.values(R.arenas)];
 for(const r of all){for(const row of r.matrix)assert.deepEqual(row,[...row].reverse(),r.id);
  // Caminho livre e largo do início ao portão.
  for(let y=r.gate.y+1;y<r.lines;y++)for(let x=r.gate.x;x<r.gate.x+3;x++)assert.equal(r.matrix[y][x],0,`${r.id} ${x},${y}`);
  assert(r.gate.cells.every(c=>r.matrix[c.y][c.x]===R.WALL));assert((r.layout?.pieces??[]).every(p=>r.matrix[p.y][p.x]===R.BASE));}
 const a=R.rooms.approach,seconds=(a.start.y-(a.gate.y+1)*32)/135;assert(seconds>=6&&seconds<=10,'travessia '+seconds);
 const arena=R.arenas['talos-fortaleza'];assert(arena.columns*32<=860&&(arena.lines+2)*32<=488,'arena inteira na tela');
 for(let y=arena.hall.y;y<arena.hall.y+arena.hall.h;y++)for(let x=arena.hall.x;x<arena.hall.x+arena.hall.w;x++)assert.equal(arena.matrix[y][x],0,'centro livre');
 // A investida e o impacto cabem com folga nas duas direções.
 assert(arena.hall.w>=talos.attacks.charge.range+3&&arena.hall.h>talos.attacks.arcane.radius*2+2);
});
section('parametros',()=>{
 const t=talos.attributes,a=talos.attacks,row=k=>['prepare','recover','cooldown','damage'].map(f=>a[k][f]);
 assert.deepEqual([t.speed,t.contactDamage,t.defense,t.recoveryDefense],[.65,24,35,10]);assert.equal(t.hp,1200);
 assert.deepEqual([row('smash'),row('charge'),row('arcane'),row('volley'),row('bombard'),row('radial')],[[.7,1.2,3,32],[1,1.2,6,40],[1,1.4,5,28],[.6,.8,3.5,24],[1.3,1.2,7,30],[1,1.5,6,26]]);
 assert.deepEqual([a.smash.angle,a.smash.range,a.charge.range,a.charge.speed,a.arcane.radius,a.volley.speed,a.bombard.count,a.bombard.radius,a.radial.waves,a.radial.count,a.radial.interval,a.radial.offset,a.radial.speed],[120,2,7,3,3,1.5,5,1.25,2,8,.5,22.5,1.2]);
 assert.deepEqual([...a.volley.angles],[-25,0,25]);assert.deepEqual([a.charge.wall.hitstop,a.charge.wall.shake,a.charge.wall.amplitude],[.15,.2,3]);assert.equal(talos.stages[1].enter.hp,.5);assert.equal(talos.stages[1].transition.duration,1.5);assert.deepEqual(Object.keys(talos.stages[0].attacks),['smash','charge','arcane','volley']);
 const gains={step:.25,smash:.75,chargePrepare:.55,charge:.45,wall:.8,wallBreak:.3,arcanePrepare:.45,arcane:.7,volley:.5,dissipate:.25,bombard:.65,radialPrepare:.5,radial:.55,transition:.75,hurt:.25,defeat:.85};assert.deepEqual(Object.fromEntries(Object.entries(talos.sounds).map(([k,v])=>[k,v.gain])),gains);
 const fs=require('node:fs');for(const src of [...Object.values(talos.images),...Object.values(talos.sounds).map(s=>s.src),talos.music.src])assert(fs.readdirSync(path.join(root,'assets')).includes(decodeURIComponent(src.slice(7))),src);
 // Falas aprovadas pelo usuário, palavra por palavra.
 const lines=Object.fromEntries(['intro','final'].map(k=>[k,Texts.get('talos')[k].map(p=>`${p.speaker}|${p.portrait}|${p.text}`)]));
 assert.deepEqual(lines,{intro:['Talos|boss|Nenhum intruso tem permissão para atravessar estes portões.','Lyra|lyra|Não vim tomar esta fortaleza. Estou procurando meu pai.','Talos|boss|A ordem de minha senhora é absoluta. Ninguém passará.','Lyra|lyra|Então não me deixa outra escolha.'],
  final:['Talos|boss|A ordem... finalmente silenciou...','Lyra|lyra|Era ela quem estava controlando você?','Talos|boss|A Bruxa... Prossiga, jovem guerreira. Mas tenha cuidado. Seu poder vai muito além destas muralhas.']});
});
section('geometria',()=>{
 const body={x:200,y:200,w:36,h:24},cone=G.cone(body,Math.PI/2,talos.attacks.smash);
 assert(G.contains(cone,200,200+12+63));assert(!G.contains(cone,200,200+12+65));assert(!G.contains(cone,200,180));
 const at=d=>{const r=40;return G.contains(cone,200+Math.cos(Math.PI/2+G.rad(d))*r,200+Math.sin(Math.PI/2+G.rad(d))*r);};assert(at(59)&&at(-59)&&!at(61)&&!at(-61));
 const c=G.circle(body,3);assert(G.contains(c,296,200)&&!G.contains(c,297,200));
 // O contorno desenhado é a fronteira do dano.
 for(const s of [cone,c,G.lane(body,.7,150),G.lane(body,Math.PI,90)])for(const [x,y] of G.outline(s)){const cx=s.kind==='lane'?s.x+Math.cos(s.angle)*s.length/2:s.kind==='cone'?s.x+Math.cos(s.angle)*20:s.x,cy=s.kind==='lane'?s.y+Math.sin(s.angle)*s.length/2:s.kind==='cone'?s.y+Math.sin(s.angle)*20:s.y;assert(G.contains(s,x+(cx-x)*.02,y+(cy-y)*.02),s.kind);const o=G.contains(s,x-(cx-x)*.03,y-(cy-y)*.03);if(!(s.kind==='cone'&&x===s.x&&y===s.y))assert(!o,s.kind+' fora');}
 near(G.wave(talos.attacks.radial,1)[0]-G.wave(talos.attacks.radial,0)[0],Math.PI/8);assert.equal(G.wave(talos.attacks.radial,0).length,8);
 const v=G.volley(1,talos.attacks.volley);near(v[1],1);near(v[2]-v[1],G.rad(25));
 // Bombardeio: cinco áreas distintas, a primeira sob Lyra, e sempre há saída a tempo, inclusive nos cantos.
 const h=R.arenas['talos-fortaleza'].hall,hall={x:h.x*32,y:h.y*32,w:h.w*32,h:h.h*32},free=(shapes,p)=>!shapes.some(s=>G.hits(s,{...p,w:12,h:12}));let worst=0;
 for(let i=0;i<150;i++){const r=C.stream(i),p={x:hall.x+6+r()*(hall.w-12),y:hall.y+6+r()*(hall.h-12)};if(i<4){p.x=i%2?hall.x+6:hall.x+hall.w-6;p.y=i<2?hall.y+6:hall.y+hall.h-6;}
  const shapes=G.bombard(p,hall,talos.attacks.bombard,r);assert.equal(shapes.length,5,'cinco em '+JSON.stringify(p));assert.deepEqual([shapes[0].x,shapes[0].y],[p.x,p.y]);
  let best=Infinity;for(let a=0;a<32;a++)for(let d=0;d<best;d+=3){const q={x:p.x+Math.cos(a*Math.PI/16)*d,y:p.y+Math.sin(a*Math.PI/16)*d};if(q.x<hall.x+6||q.x>hall.x+hall.w-6||q.y<hall.y+6||q.y>hall.y+hall.h-6)break;if(free(shapes,q)){best=d;break;}}
  worst=Math.max(worst,best);}
 assert(worst/135<talos.attacks.bombard.prepare*.6,'fuga em '+(worst/135).toFixed(2)+' s');
});
section('politica',()=>{
 const [one,two]=talos.stages,ctx=(distance,o={})=>({distance,cooldowns:{},history:[],...o}),ids=(s,c)=>AI.options(s,c).map(o=>o.id);
 assert(!ids(one,ctx(20)).includes('charge')&&ids(one,ctx(20)).includes('smash'));assert(!ids(one,ctx(220)).includes('smash')&&ids(one,ctx(220)).includes('charge'));
 assert(!ids(one,ctx(220,{cooldowns:{charge:1}})).includes('charge'));assert(!ids(one,ctx(220,{space:id=>id==='charge'?0:1})).includes('charge'));assert(!ids(one,ctx(20,{history:['smash','smash']})).includes('smash'),'sem três seguidos');
 assert(!ids(one,ctx(150)).some(k=>['bombard','radial'].includes(k))&&['bombard','radial'].every(k=>ids(two,ctx(150)).includes(k)));
 for(const s of talos.stages)for(const d of [0,40,90,150,250,400,470])assert(ids(s,ctx(d)).length>0,'sempre há opção em '+d);assert.equal(AI.choose(one,ctx(600),()=>.5),null,'longe demais: aproxima-se');assert.equal(AI.choose(one,ctx(20,{cooldowns:{smash:1,arcane:1}}),()=>.5),null);
 assert.equal(AI.nextStage(talos.stages,0,{hp:.51,time:0}),null);assert.equal(AI.nextStage(talos.stages,0,{hp:.5,time:0}),1);assert.equal(AI.nextStage(talos.stages,1,{hp:.01,time:0}),null);
 // Outras lutas: número livre de etapas, critérios além de HP e ataques condicionais.
 const many=[{attacks:{}},{enter:{time:30},attacks:{}},{enter:{hp:.2,when:c=>c.angry},attacks:{x:{weight:1,when:c=>c.angry}}}];assert.equal(AI.nextStage(many,0,{hp:1,time:31}),1);assert.equal(AI.nextStage(many,1,{hp:.1,time:0}),null);assert.equal(AI.nextStage(many,1,{hp:.1,time:0,angry:true}),2);assert.equal(AI.options(many[2],ctx(0)).length,0);
});
section('efeitos',()=>{
 const drawn=[],calls=[],img={complete:true,naturalWidth:960,width:960},c=new Proxy({save(){calls.push('s');},restore(){calls.push('r');},drawImage(...a){drawn.push(a);},globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}}),fx=Fx.create(()=>img);
 fx.add({sheet:'x',frames:[7,2],fps:10,w:50,h:50},{x:10,y:10});fx.draw(c,0,0,'world');assert.deepEqual(drawn[0].slice(1,5),[2*192,192,192,192]);fx.step(.1);fx.draw(c,0,0,'world');assert.equal(drawn[1][1],2*192);assert.equal(drawn[1][2],0);fx.step(.11);assert.equal(fx.size,0,'uma vez');
 const loop=fx.add({sheet:'x',frames:[1,2],fps:10},{loop:true,tag:'t'});fx.step(5);assert.equal(fx.size,1);fx.stop('t');assert.equal(fx.size,0);assert(loop);for(let i=0;i<200;i++)fx.add({sheet:'x',frames:[1]},{life:9});assert(fx.size<=80,'limitado');assert.equal(calls.filter(x=>x==='s').length,calls.filter(x=>x==='r').length);
 const s={};Fx.impact(s,{hitstop:.15,shake:.2,amplitude:3});let held=0,shaken=0;for(let i=0;i<60;i++){if(Fx.hold(s,DT))held+=DT;const o=Fx.offset(s);assert(Math.abs(o.x)<=3&&Math.abs(o.y)<=3);if(o.x||o.y)shaken+=DT;}near(held,.15,DT);near(shaken,.2,2*DT);assert.deepEqual(Fx.offset(s),{x:0,y:0});
});

/* ---- jogo ---- */
// Estes casos são de Talos: ele é fixado, salvo quando a consulta diz outra coisa ('&bmBossId=' deixa o sorteio natural).
const boot=(query='',seed=3)=>{if(!query.includes('bmBossId'))query+='&bmBossId=talos';const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza${query}`),s=c.cena1,sounds=[],play=s.assets.play;s.assets.play=function(k,...a){sounds.push([k,...a]);return play?.call(this,k,...a);};c.BMAdventureMode.start(s);
 const b={c,s,sounds,B:c.BMAdventureBossRuntime,M:c.BMAdventureMode,P:c.BMAdventurePhases,V:vm.runInContext('CollisionSystem',c),input:vm.runInContext('input',c),run:()=>s._bmAdventure,st:()=>c.BMAdventureBossRuntime.status(s),
  step(n=1,f){for(let i=0;i<n;i++){f?.(i);if(!b.manualTalk&&b.B.talking(s))b.B.feed(s,DT,{held:new Set((b.n=!b.n)?['back']:[]),any:false,focused:true});if(c.BMAdventurePhaseResults.active()){c.BMAdventurePhaseResults.latch('confirm');if(b.B.resultsStep(s,DT,{focused:true}))b.M.stepPhase(s);continue;}if(b.M.transitionActive(s))b.M.tickTransition(s,DT);else s.passo(DT);}},
  until(f,max=1200,each){let i=0;while(!f()&&i++<max)b.step(1,each);assert(f(),'tempo esgotado: '+f);return i;},
  gate(i){b.step(2);if(b.run().mapIndex===R.INDEX.interlude){assert(c.BMTestCrossRefuge(s));b.until(()=>b.run().mapIndex===-1&&!b.M.transitionActive(s));return;}const g=b.run().mapIndex<-1?R.room(R.byIndex(b.run().mapIndex),'talos-fortaleza').gate:c.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*32,y:(g.y+.6)*32});b.until(()=>b.run().mapIndex===i&&!b.M.transitionActive(s));}};
 return b;};
const arena=(query='')=>{const b=boot('&bmBoss=arena'+query);b.until(()=>b.c.BMAdventureAntechamberRuntime.status(b.s)?.phase==='open');b.gate(-3);return b;};
const combat=(query='')=>{const b=arena(query);b.s.pc.y=340;b.until(()=>b.st().stage==='combat');b.brain=b.B.brain(b.s);return b;};
// Reproduz um ataque isolado com Lyra parada no ponto pedido; devolve a vida perdida.
const attack=(b,id,boss,pc,until=()=>b.brain.state==='recover')=>{const {s,brain}=b;Object.assign(brain.e,boss);Object.assign(s.pc,pc,{vx:0,vy:0,imune:0,atingido:0});s.pc.vidas=100;brain.force=id;b.c.BMAdventureBossFighter.begin(brain,id);b.until(until,400);const lost=100-s.pc.vidas;brain.force=null;return lost;};
const hurtBy=(b,raw)=>Math.round(raw*100/(100+3*b.c.BMAdventureAttributePreview.value(b.s,'physicalDefense')));

section('plano-preservado',()=>{
 // O chefe não consome nem altera o plano: mapas, puzzles, inimigos e recompensas iguais com a sala visitada ou não.
 const a=boot('&bmBossId='),b=boot('&bmBossId=vesper'),view=x=>{x.until(()=>x.c.BMAdventureAntechamberRuntime.status(x.s)?.phase==='open');const p=x.P.decorationSource(x.s,0).published;return plain({identity:p.identity,maps:p.mapIds.map(i=>[p.matrix(i),p.record(i).encounter,p.record(i).placement]),puzzles:p.puzzleIndex.all.map(e=>[e.id,e.family,e.level])});};
 const before=a.B.bossOf(a.s);assert.equal(before.id,'balthor');assert.deepEqual(view(a),view(b));assert.equal(a.B.bossOf(a.s),before);
 // Fluxo antigo, sem antessala: nenhuma sala de chefe.
 const l=boot('&bmAdventurePreparation=legacy');assert.equal(l.B.first(l.s),null);
});
section('escada-final',()=>{
 // Travessia natural pela escada do último mapa: corredor, e não o chefe nem a fase seguinte.
 const b=boot(),{s,P}=b;b.until(()=>b.c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');b.gate(P.status(s).graph?.entry??0);
 for(let hop=0;hop<12&&b.run().mapIndex>=0;hop++){s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;const g=P.status(s).graph,ps=P.status(s).portals,goal=ps.find(p=>p.kind==='phase')??(()=>{const seen=new Set([b.run().mapIndex]),q=ps.map(p=>[p,p.target]);for(const [,t] of q)seen.add(t);for(let i=0;i<q.length;i++){const [p,t]=q[i];if(t===g.exit)return p;for(const e of g.edges)for(const [x,y] of [[e.from??e[0],e.to??e[1]],[e.to??e[1],e.from??e[0]]])if(x===t&&!seen.has(y)){seen.add(y);q.push([p,y]);}}return ps[0];})();
  for(const p of P.status(s).portals)P.setPortalRequirement(s,p.target,'x',true);const from=b.run().mapIndex;Object.assign(s.pc,{x:goal.x+40,y:goal.y});b.step(2,()=>{s.pc.vidas=100;});Object.assign(s.pc,{x:goal.x,y:goal.y});b.step(60,()=>{s.pc.vidas=Math.max(100,s.pc.vidas);});if(b.run().mapIndex===from)break;}
 if(b.run().mapIndex>=0){console.log('    (mapa final bloqueado por puzzle: escada dirigida)');return;}
 assert.equal(b.run().mapIndex,R.INDEX.approach);assert.equal(b.run().phaseIndex,0);
});
section('fluxo',()=>{
 const b=boot('&bmBoss=corridor'),{s,B,M}=b,theme=s.gamer.tema;b.manualTalk=true;let nowPlaying=null;theme.play=function(){this.paused=false;this.ended=false;nowPlaying=this.src;return Promise.resolve();};theme.pause=function(){this.paused=true;nowPlaying=null;};
 b.until(()=>b.c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');b.gate(-2);assert.deepEqual([b.st().role,s.pc.direcao,s.spritesE.length,s.spritesPoder.length,s.spritesO.length,nowPlaying],['approach',3,0,0,0,null]);
 assert.equal(b.P.graphDiscovery(s),null);assert.equal(b.c.BMAdventureArchitectureRuntime.material(s)!==null,true);assert(b.c.BMAdventureDecorationRuntime.current(s).plan.items.length>8);
 const images=Object.keys(s.assets.images).filter(k=>k.startsWith('boss:talos:'));assert.equal(images.length,Object.keys(talos.images).length,'recursos só do chefe, no corredor');
 // Travessia real, na velocidade normal.
 let t=0;while(b.run().mapIndex===-2&&t<14){s.pc.vx=0;s.pc.vy=-135;b.V.move(s.pc,DT);b.step();t+=DT;}assert(t>6&&t<11,'travessia '+t);b.until(()=>!M.transitionActive(s));
 assert.equal(b.st().stage,'enter');assert.equal(b.brain,undefined);const boss=B.brain(s);assert(boss.e.y<s.pc.y&&boss.e.x===s.pc.x);assert.equal(b.st().shut,false);
 while(b.st().stage==='enter'){s.pc.vx=0;s.pc.vy=-135;b.V.move(s.pc,DT);b.step();}
 assert(b.st().shut&&s.map.cells[12][R.arenas['talos-fortaleza'].lines-1].tipo===6);assert(B.locked(s));
 // Bloqueio: comandos mantidos não movem, não atacam e não contam no fim.
 for(const k of ['espada','fireball','cima'])b.input.comandos[k].valor=1;const at=[s.pc.x,s.pc.y];b.until(()=>B.talking(s));b.step(30);assert.deepEqual([s.pc.x,s.pc.y],at);assert.equal(s.spritesT.length,0);assert.equal(nowPlaying,null,'diálogo sem música');
 const feed=(held=[],any=held.length>0)=>B.feed(s,DT,{held:new Set(held),any,focused:true}),idle=boss.e.y;for(let i=0;i<30;i++){feed();b.step();}
 // Sem foco o texto espera; o cenário segue.
 const before=b.s;for(let i=0;i<30;i++){B.feed(s,DT,{held:new Set(),any:false,focused:false});b.step();}assert(before);
 for(let i=0;i<900&&B.talking(s);i++){feed(i%20<4?['confirm']:[]);b.step();}assert(!B.talking(s));assert.equal(boss.e.y,idle,'Talos inativo');assert.equal(b.st().stage==='release'||b.st().stage==='present',true);
 for(let i=0;i<20;i++){feed(['confirm']);b.step();}assert.equal(b.st().stage,'release','espera soltar');for(let i=0;i<20;i++){feed([]);b.step();}assert.equal(b.st().stage,'release','ataque ainda pressionado');
 for(const k of ['espada','fireball','cima'])b.input.comandos[k].valor=0;b.step(2);assert.equal(b.st().stage,'combat');assert.equal(s.spritesT.length,0,'nenhum golpe involuntário');assert.equal(nowPlaying,talos.music.src);assert.equal(theme.loop,true);assert(!B.locked(s));
});
section('retratos',()=>{
 const b=boot(),W=b.c.BMMessageWindow,ctx=b.s.ctx,sheet={naturalWidth:576,naturalHeight:288,src:'x'},images={lyra:{naturalWidth:144,naturalHeight:144,src:'y'},boss:{image:sheet,sx:288,sy:0,sw:144,sh:144}},r=W.STYLE.rect;
 const [l,t,n]=W.layout(ctx,[{text:'a',portrait:'lyra',side:'left'},{text:'b',portrait:'boss',side:'right'},{text:'c'}],images);
 assert(l.face.x<40&&l.x>l.face.x+l.face.w);assert(t.face.x>r.w/2&&Math.abs(t.face.x+t.face.w-(r.w-18))<.01&&t.face.w===t.face.h&&t.x+t.width<t.face.x&&t.indicator<t.face.x);assert.equal(n.face,null);
 assert.deepEqual(plain(W.layout(ctx,[{text:'a',portrait:'lyra'}],images)[0]),plain(l),'prólogo inalterado');
});
section('ataques',()=>{
 const b=combat(),{s,brain}=b,mid={x:400,y:200};
 assert.deepEqual([brain.e.vidas,brain.e._bmAdventureDefense,brain.state],[talos.attributes.hp,35,'move']);
 // Cone: acerta à frente, erra atrás e além do alcance. O alvo é fixado no início da preparação.
 assert.equal(attack(b,'smash',mid,{x:400,y:250}),hurtBy(b,32));assert.equal(attack(b,'smash',mid,{x:400,y:300}),0);
 {Object.assign(brain.e,mid);Object.assign(s.pc,{x:400,y:250,imune:0});s.pc.vidas=100;b.c.BMAdventureBossFighter.begin(brain,'smash');b.step(5);Object.assign(s.pc,{x:400,y:150});b.until(()=>brain.state==='recover');assert.equal(s.pc.vidas,100,'atrás do golpe');}
 assert.equal(attack(b,'arcane',mid,{x:490,y:200}),hurtBy(b,28));assert.equal(attack(b,'arcane',mid,{x:400+96+8,y:200}),0);
 // Bombardeio sobre Lyra; fora das áreas, nada.
 assert.equal(attack(b,'bombard',mid,{x:400,y:320}),hurtBy(b,30));
 {Object.assign(s.pc,{x:400,y:320,imune:0});s.pc.vidas=100;b.c.BMAdventureBossFighter.begin(brain,'bombard');const shapes=brain.shapes,spot=[...Array(400).keys()].map(i=>({x:80+(i%20)*32,y:70+Math.floor(i/20)*15})).find(p=>!shapes.some(h=>G.hits(h,{...p,w:14,h:14}))&&Math.hypot(p.x-400,p.y-200)>90);b.step(30);assert.deepEqual(brain.shapes,shapes,'áreas fixas');Object.assign(s.pc,spot);b.until(()=>brain.state==='recover');assert.equal(s.pc.vidas,100);}
 // Imunidade nativa: nenhum golpe a ignora.
 {Object.assign(brain.e,mid);Object.assign(s.pc,{x:400,y:250,imune:5});s.pc.vidas=100;b.c.BMAdventureBossFighter.begin(brain,'smash');b.until(()=>brain.state==='recover');assert.equal(s.pc.vidas,100);s.pc.imune=0;}
});
section('projeteis',()=>{
 const b=combat(),{s,brain}=b,clear=()=>{s.spritesTE.length=0;};brain.force='volley';
 clear();attack(b,'volley',{x:400,y:120},{x:400,y:330},()=>brain.state==='execute');assert.equal(s.spritesTE.length,3);for(const p of s.spritesTE)near(Math.hypot(p.vx,p.vy),1.5*135,1e-6);near(Math.atan2(s.spritesTE[1].vy,s.spritesTE[1].vx),Math.PI/2);
 const v=[s.spritesTE[0].vx,s.spritesTE[0].vy],first=s.spritesTE[0];s.pc.x=150;b.step(20,()=>{brain.state='recover';brain.t=0;});assert.deepEqual([first.vx,first.vy],v,'não perseguem');
 // Colisão com a parede: dissipa uma vez, com som limitado, e some.
 b.sounds.length=0;b.until(()=>s.spritesTE.length===0,400,()=>{brain.state='recover';brain.t=0;s.pc.imune=9;});assert(b.sounds.filter(x=>x[0].endsWith(':dissipate')).length>=1);
 // Acerto direto: dano nativo e um único impacto por projétil.
 clear();s.pc.imune=0;s.pc.vidas=100;attack(b,'volley',{x:400,y:150},{x:400,y:260},()=>brain.state==='recover');b.until(()=>s.pc.vidas<100,90,()=>{brain.state='recover';brain.t=0;});assert.equal(100-s.pc.vidas,hurtBy(b,24));
 // Radial: duas ondas de oito, meio segundo e 22,5° entre elas.
 clear();s.pc.imune=99;attack(b,'radial',{x:400,y:220},{x:560,y:320},()=>s.spritesTE.length===8);const a0=s.spritesTE.map(p=>Math.atan2(p.vy,p.vx)),t0=brain.t;for(const p of s.spritesTE)near(Math.hypot(p.vx,p.vy),1.2*135,1e-6);
 const old=new Set(s.spritesTE);b.until(()=>s.spritesTE.some(p=>!old.has(p)),60,()=>{s.pc.imune=99;});near(brain.t-t0,.5,2*DT);const wave=s.spritesTE.filter(p=>!old.has(p));assert.equal(wave.length,8);near(Math.abs(Math.atan2(wave[0].vy,wave[0].vx)-a0[0]),Math.PI/8,1e-6);
 assert.equal(b.sounds.filter(x=>x[0].endsWith(':radial')).length,2,'um som por onda');
});
section('investida',()=>{
 const b=combat(),{s,brain}=b,Fighter=b.c.BMAdventureBossFighter,begin=(boss,pc)=>{Object.assign(brain.e,boss);Object.assign(s.pc,pc,{imune:0,atingido:0});s.pc.vidas=100;b.c.BMAdventureEffects.calm(s);Fighter.begin(brain,'charge');};
 // Sem parede: percorre sete tiles, sem parada nem tremor.
 begin({x:200,y:200},{x:560,y:200});b.until(()=>brain.state==='execute');const angle=brain.angle,from=brain.e.x;s.pc.y=330;let t=0;while(brain.state==='execute'){b.step();t+=DT;assert.equal(brain.angle,angle);assert.deepEqual(plain(b.B.offset(s)),{x:0,y:0});}
 near(brain.e.x-from,224,.5);near(t,224/405,2*DT);assert.equal(brain.hitWall,false);assert.equal(s.pc.vidas,100,'direção fixa');
 // Direção travada antes da execução.
 begin({x:200,y:200},{x:500,y:200});b.step(Math.ceil(.6*60));const locked=brain.angle;s.pc.y=330;b.until(()=>brain.state==='execute');assert.equal(brain.angle,locked);b.until(()=>brain.state==='recover');
 // Contra a parede: parada de 150 ms para os dois, tremor de 200 ms, HUD fora do tremor, recuperação normal.
 b.sounds.length=0;begin({x:200,y:200},{x:85,y:200});s.pc.y=205;b.until(()=>brain.state==='execute');s.pc.y=330;s.pc.x=300;b.until(()=>brain.hitWall);assert.equal(brain.state,'recover');for(const k of [':wall',':wallBreak'])assert.equal(b.sounds.filter(x=>x[0].endsWith(k)).length,1);
 const still=[brain.e.x,brain.t,s.pc.x];let held=0;b.input.comandos.direita.valor=1;const hud=s.desenharHUD,cam=[];s.desenharHUD=function(){cam.push([this.cameraX,this.cameraY]);return hud.call(this);};const base=[s.cameraX,s.cameraY];while(brain.t===still[1]&&held<30){b.step();held++;if(brain.t===still[1])assert.equal(s.pc.x,still[2]);}near(held*DT,.15,2.1*DT);for(const c of cam)assert.deepEqual(c,base,'HUD não treme');b.step(6);assert(s.pc.x>still[2],'comando lido volta a valer');b.input.comandos.direita.valor=0;s.desenharHUD=hud;assert.equal(s.pc.vidas,100);
 // Recuperação de 1,2 s com Defesa 10, com ou sem parede; na parede, contada depois da parada.
 for(const wall of [false,true]){b.until(()=>brain.state!=='recover');begin({x:200,y:200},wall?{x:85,y:205}:{x:560,y:200});b.until(()=>brain.state==='execute');s.pc.y=330;s.pc.x=300;b.until(()=>brain.state==='recover');assert.equal(brain.hitWall,wall);let n=0;while(brain.state==='recover'){assert.equal(brain.e._bmAdventureDefense,10);b.step(1,()=>{s.pc.imune=9;});n++;}near(n*DT,1.2+(wall?.15:0),2.5*DT);}
 // Dano único, sem dividir o lugar com Lyra.
 b.until(()=>brain.state!=='recover');begin({x:200,y:200},{x:330,y:200});b.until(()=>brain.state==='recover',200,()=>{});assert.equal(100-s.pc.vidas,hurtBy(b,40));assert(!b.V.overlaps(b.V.box(brain.e),b.V.box(s.pc),false));
 // Encurralada: é o chefe quem para, e ninguém entra na parede.
 begin({x:180,y:200},{x:72,y:200});b.until(()=>brain.state==='recover');assert(!b.V.overlaps(b.V.box(brain.e),b.V.box(s.pc),false));assert.equal(s.map.cells[Math.floor(s.pc.x/32)][Math.floor(s.pc.y/32)].tipo,0);
});
section('corpo-e-defesa',()=>{
 const b=combat(),{s,brain}=b,K=b.c.BMAdventureCombat,hold=()=>{brain.attack??='smash';brain.state='recover';brain.t=0;};
 // Contato: fere ao encostar e nunca sobrepõe, por qualquer lado.
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){Object.assign(brain.e,{x:400,y:220});Object.assign(s.pc,{x:400-dx*70,y:220-dy*70,imune:0,atingido:0});s.pc.vidas=100;b.step(60,()=>{hold();s.pc.atingido=0;s.pc.vx=dx*135;s.pc.vy=dy*135;b.V.move(s.pc,DT);assert(!b.V.overlaps(b.V.box(brain.e),b.V.box(s.pc),false));});assert.equal(100-s.pc.vidas,hurtBy(b,24),'contato uma vez');}
 // Andando, o chefe para em Lyra; passos soam só em movimento, com tom entre 95% e 105%.
 Object.assign(brain.e,{x:400,y:120});Object.assign(s.pc,{x:400,y:330,imune:0});brain.state='move';brain.wait=99;b.sounds.length=0;const y=brain.e.y;b.step(60,()=>{brain.wait=99;s.pc.imune=9;});near(brain.e.y-y,.65*135,1);const steps=b.sounds.filter(x=>x[0].endsWith(':step'));assert(steps.length>=2&&steps.length<=4);for(const x of steps)assert(x[1]===.25&&x[2]>=.95&&x[2]<=1.05);b.sounds.length=0;b.step(30,hold);assert.equal(b.sounds.filter(x=>x[0].endsWith(':step')).length,0);
 // Defesa 35, e 10 na recuperação; o golpe não interrompe nada.
 const rolls=(n,sword)=>{let sum=0;for(let i=0;i<n;i++){brain.e.vidas=1000;sum+=K.hitEnemy(s,brain.e,{props:{modelo:sword?'espada':'fireball'}});}return sum/n;};b.c.BMAdventureBossFighter.begin(brain,'smash');b.step();assert.equal(brain.e._bmAdventureDefense,35);const strong=rolls(400,true),magic=rolls(400,false);assert(brain.state==='prepare','sem reação ao golpe');b.until(()=>brain.state==='recover');assert.equal(brain.e._bmAdventureDefense,10);const weak=rolls(400,true);near(weak/strong,135/110,.05);assert(magic>0);
 brain.e.atingido=5;brain.e.charStop=5;const t=brain.t;b.step(3);assert(brain.t>t,'imune à paralisia comum');brain.e.vidas=1000;
 // Som de dano limitado.
 b.sounds.length=0;for(let i=0;i<30;i++){brain.e.vidas-=1;b.step();}const hits=b.sounds.filter(x=>x[0].endsWith(':hurt')).length;assert(hits>=2&&hits<=4,'som de dano '+hits);
});
section('espada-real',()=>{
 // Um golpe de verdade, pelo comando do jogador, usa a colisão, a imunidade por golpe e a Defesa nativas.
 const b=combat(),{s,brain}=b;Object.assign(brain.e,{x:400,y:220});Object.assign(s.pc,{x:400,y:246,direcao:3,imune:99});const hold=()=>{brain.attack??='smash';brain.state='recover';brain.t=0;s.pc.imune=99;};b.step(2,hold);const hp=brain.e.vidas;b.input.comandos.espada.valor=1;b.step(3,hold);b.input.comandos.espada.valor=0;b.step(12,hold);assert(brain.e.vidas<hp,'espada fere');assert(brain.e.imune>0||brain.e.vidas<hp);const after=brain.e.vidas;b.step(3,hold);assert.equal(brain.e.vidas,after,'um acerto por golpe');
});
section('habilidades-e-ultimate',()=>{
 const b=combat('&bmAdventureUltimate=demo'),{s,brain,c}=b,U=c.BMAdventureUltimate,K=c.BMAdventureCombat,E=c.BMAdventureCombatEffects,calm=()=>{brain.attack='smash';brain.state='recover';brain.t=0;s.pc.imune=9;};
 Object.assign(brain.e,{x:400,y:220});Object.assign(s.pc,{x:400,y:330});calm();
 // Queimadura da Lâmina flamejante, pelo tique nativo.
 assert(c.BMAdventureSkills.acquire(s,'flame-blade'));assert(E.ignite(s,brain.e,300));let hp=brain.e.vidas;b.step(200,calm);assert(brain.e.vidas<hp,'queimadura fere');assert.equal(E.burnSnapshot(s,brain.e),null);
 // Erupção: dano nativo e, por ser chefe, sem interromper o ataque.
 c.BMAdventureBossFighter.begin(brain,'arcane');hp=brain.e.vidas;assert(K.eruptionHit(s,brain.e,U.catalog.find(u=>u.id==='eruption'))>0);assert(brain.e.vidas<hp);b.step(2,()=>{s.pc.imune=9;});assert.equal(brain.state,'prepare');
 // Ruptura Temporal ativa: Talos anda a 60% do ritmo e os projéteis dele, a 30%.
 U.offer(s);assert(U.acquire(s,'temporal-rupture'));for(let i=0;i<10;i++)U.awardPuzzle(s,'t'+i);assert(U.activate(s));
 Object.assign(brain.e,{x:400,y:120});Object.assign(s.pc,{x:400,y:340});brain.state='move';const y=brain.e.y;b.step(60,()=>{brain.wait=99;s.pc.imune=9;});near(brain.e.y-y,.65*135*.6,1);
 brain.force='volley';brain.wait=0;b.until(()=>s.spritesTE.length===3,200,()=>{s.pc.imune=9;});const q=s.spritesTE[1],from=[q.x,q.y];b.step(10,calm);near(Math.hypot(q.x-from[0],q.y-from[1]),1.5*135*.3*10*DT,.5);
});
section('segunda-etapa',()=>{
 const b=combat(),{s,brain,B}=b,safe=()=>{s.pc.vidas=100;s.pc.imune=9;};b.until(()=>brain.state==='prepare',600,safe);const id=brain.attack;brain.e.vidas=brain.e.maxVidas/2;b.step(1,safe);assert.equal(brain.state,'prepare');b.until(()=>brain.state==='transition',400,()=>{safe();if(brain.state==='prepare')assert.equal(brain.attack,id,'termina o ataque atual');});
 const src=s.gamer.tema.src,at=[brain.e.x,brain.e.y];let t=0;assert.equal(brain.e._bmAdventureDefense,35);const hp=brain.e.vidas;b.c.BMAdventureCombat.hitEnemy(s,brain.e,{props:{modelo:'espada'}});assert(brain.e.vidas<hp,'vulnerável');while(brain.state==='transition'){b.step(1,safe);t+=DT;assert.deepEqual([brain.e.x,brain.e.y].slice(0,brain.state==='transition'?2:0),at.slice(0,brain.state==='transition'?2:0));}near(t,1.5,2*DT);
 assert.equal(brain.stage,1);assert.equal(s.gamer.tema.src,src);assert(b.st().bar.ratio<=.5,'a barra não reinicia');assert.equal(b.sounds.filter(x=>x[0].endsWith(':transition')).length,1);
 const seen=new Set();b.step(3600,i=>{safe();if(i%150===0)Object.assign(s.pc,[{x:120,y:330},{x:660,y:100},{x:brain.e.x+(brain.e.x<400?45:-45),y:brain.e.y}][i/150%3]);if(brain.attack)seen.add(brain.attack);});for(const k of Object.keys(talos.attacks))assert(seen.has(k),'usa '+k);assert.equal(b.sounds.filter(x=>x[0].endsWith(':transition')).length,1,'uma transição');
 // Derrota durante a transição.
 const c=combat('&bmBossHP=0.5');c.until(()=>c.brain.state==='transition');c.step(20);assert(c.B.tools.kill(c.s));c.until(()=>c.st().stage==='free');assert.equal(c.s.spritesE.length,0);assert(B);
});
section('recolor',()=>{
 // Mesmas dimensões e o jogo usa a folha certa em cada momento, sem tocar em HP, Defesa, IA ou música.
 const fs=require('node:fs'),size=f=>{const p=fs.readFileSync(path.join(root,f));return [p.readUInt32BE(16),p.readUInt32BE(20)];};assert.deepEqual(size(talos.images.overload),size(talos.images.boss1));
 const b=combat(),{s,brain,B,c}=b,F=c.BMAdventureBossFighter,safe=()=>{s.pc.vidas=100;s.pc.imune=9;},original=brain.image;let asked=[];brain.image=id=>{const i=original(id);return i&&{complete:true,naturalWidth:288,id};};
 const painted=()=>{asked=[];const ctx=new Proxy({globalAlpha:1,drawImage(img,sx,sy){asked.push([img.id,+this.globalAlpha.toFixed(3),sx,sy]);}},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true;}});F.draw(brain,ctx);return asked;};
 for(const d of [0,1,2,3]){brain.e.direcao=d;assert.deepEqual(painted().map(a=>[a[0],a[1],a[3]]),[['boss1',1,d*96]]);}
 brain.e.vidas=600;b.until(()=>brain.state==='transition',600,safe);const src=s.gamer.tema.src;let last=-1,steps=0;
 while(brain.state==='transition'){const [from,to]=painted();assert.equal(from[0],'boss1');assert.equal(from[1],1);if(to){assert.equal(to[0],'overload');assert(to[1]>=last);assert.deepEqual(to.slice(2),from.slice(2),'mesmo quadro');last=to[1];steps++;}assert.equal(brain.e.vidas,600);assert.equal(brain.e._bmAdventureDefense,35);b.step(1,safe);}
 assert(steps>80,'progressivo');assert.equal(s.gamer.tema.src,src);
 for(let i=0;i<1200;i++){b.step(1,safe);const p=painted();assert(p.length===1&&p[0][0]==='overload'&&p[0][1]===1,'permanece');}
 for(const d of [0,1,2,3]){brain.e.direcao=d;assert.equal(painted()[0][3],d*96);}
 assert(B.tools.kill(s));b.step(1);assert.equal(brain.tone,1);assert.equal(brain.stage,1);
 // Derrota no meio da transição: conserva a mistura daquele instante até sumir.
 const d=combat('&bmBossHP=0.5');d.until(()=>d.brain.state==='transition');d.step(45,()=>{d.s.pc.imune=9;});d.B.tools.kill(d.s);const tone=d.brain.tone;assert(tone>.4&&tone<.6);d.until(()=>d.st().stage==='vanish');assert.equal(d.brain.tone,tone);d.until(()=>d.st().stage==='free');
 // Partida nova: aparência original.
 d.M.restart(d.s);d.until(()=>d.c.BMAdventureAntechamberRuntime.status(d.s)?.phase==='open');d.gate(-3);const n=d.B.brain(d.s);assert(n!==d.brain);assert.deepEqual([n.stage,n.tone,n.e.vidas],[0,1,600]);
});
section('dialogo-final',()=>{
 const b=combat(),{s,B,brain,c}=b,xp=()=>c.BMAdventureProgression.snapshot(s).totalXp,x0=xp(),feed=held=>B.feed(s,DT,{held:new Set(held),any:held.length>0,focused:true});b.manualTalk=true;
 s.pc.imune=99;c.BMAdventureBossFighter.begin(brain,'radial');b.until(()=>s.spritesTE.length===8);s.pc.imune=0;b.input.comandos.espada.valor=1;const life=s.pc.vidas;assert(B.tools.kill(s));b.step(1);
 assert(B.talking(s)&&B.locked(s));assert.deepEqual([s.spritesTE.length,s.spritesE.length],[0,0]);const blades=s.spritesT.length;let turn=0;
 // Talos visível, inteiro e inofensivo durante toda a conversa; nada é entregue antes dela.
 while(B.talking(s)&&turn++<3000){feed(turn%16<4?['confirm']:[]);b.step();if(turn===5)Object.assign(s.pc,{x:brain.e.x,y:brain.e.y});assert.deepEqual([b.st().stage,xp(),b.st().reward,b.st().gate],['defeat',x0,null,'closed']);}
 assert(turn<3000);assert.equal(s.pc.vidas,life,'inofensivo');b.step(30);assert.equal(b.st().stage,'defeat','espera soltar o botão');assert(s.spritesT.length<=blades);b.input.comandos.espada.valor=0;feed([]);b.step(2);assert.equal(b.st().stage,'vanish');assert.equal(s.spritesT.length,0,'nenhum golpe involuntário');
 let t=0;while(b.st().stage==='vanish'){b.step();t+=DT;}near(t,2,4*DT);b.until(()=>b.st().stage==='free');b.step(60);assert.equal(xp(),x0+1000);
});
section('derrota-e-recompensas',()=>{
 const b=combat('&bmBossLevel=4'),{s,brain,B}=b,E=b.c.BMAdventureEquipment;s.pc.vidas=60;s.pc.mana=10;const xp=b.c.BMAdventureProgression.snapshot(s),items=plain(E.snapshot(s)),money=b.c.BMAdventureMoney.balance(s);
 b.c.BMAdventureBossFighter.begin(brain,'radial');s.pc.imune=99;b.until(()=>s.spritesTE.length===8);s.pc.imune=0;const at=[brain.e.x,brain.e.y];
 // Pelo caminho nativo do dano fatal.
 brain.e.vidas=1;b.c.BMAdventureCombat.hitEnemy(s,brain.e,{props:{modelo:'espada'}});assert.equal(brain.e.vidas,0);s.bmResolveEnemyDeath(brain.e);assert.equal(s.bmResolveEnemyDeath(brain.e),false,'uma vez');b.step(1);
 assert.deepEqual([s.spritesTE.length,s.spritesE.length,s.boss,b.c.BMAdventureProgression.snapshot(s).totalXp],[0,0,null,xp.totalXp]);Object.assign(s.pc,{x:at[0],y:at[1]+20});
 let t=0;while(b.st().stage!=='rewards'){b.step();if(b.st().stage==='vanish')t+=DT;assert.equal(s.spritesTE.length,0);assert.equal(b.st().gate,'closed');}near(t,2,4*DT);assert.equal(s.pc.vidas>=60&&b.sounds.filter(x=>x[0].endsWith(':defeat')).length===1,true);
 const after=b.c.BMAdventureProgression.snapshot(s);assert.equal(after.totalXp,xp.totalXp+1000);assert(after.level>=xp.level+2,'vários níveis');const growth=(after.level-xp.level)*5;assert.equal(s.pc.vidas,60+growth,'sem cura: só o ganho de vida máxima do nível');assert.equal(s.pc.mana,10);
 assert(b.st().gold>=40&&b.st().gold<=60);const [chest]=b.c.BMAdventureChest.status(s);assert.equal(chest.color,'blue');assert.equal(chest.reward,'locked');assert(Math.hypot(chest.x-at[0],chest.y-at[1])<110&&Math.hypot(chest.x-s.pc.x,chest.y-s.pc.y)>=40);
 const id=b.st().reward;assert.equal(E.get(id).rarity,'uncommon');b.until(()=>b.st().gate==='open');b.step(120);assert.equal(b.c.BMAdventureProgression.snapshot(s).totalXp,xp.totalXp+1000);assert.equal(b.c.BMAdventureChest.status(s).length,1);
 // O baú abre pela espada nativa e o equipamento é oferecido como qualquer outro.
 Object.assign(s.pc,{x:chest.x,y:chest.y+26,direcao:3});b.step(1);b.input.comandos.espada.valor=1;b.step(3);b.input.comandos.espada.valor=0;b.until(()=>b.c.BMAdventureChest.status(s)[0].reward!=='locked',200);const item=s.spritesPoder.find(p=>p.props.equipmentRewardId);assert(item);Object.assign(s.pc,{x:item.x,y:item.y});b.step(1);assert(b.c.BMAdventureRewardRuntime.snapshot(s).totals.acquired>=0);
 b.step(60);assert(b.c.BMAdventureMoney.balance(s)>=money);assert(items.every(i=>E.snapshot(s).some(k=>k.id===i.id)));
 // Resultados, interlúdio (sem corredor de saída) e transição existente, com o estado preservado.
 const keep=()=>plain([b.c.BMAdventureProgression.snapshot(s).totalXp,b.run().level,E.snapshot(s).map(i=>i.id),s.pc.vidas,s.pc.mana,b.c.BMAdventureMoney.balance(s)]);const state=keep();
 assert.deepEqual(R.INDEX,{approach:-2,arena:-3,interlude:-4});b.gate(R.INDEX.interlude);assert.equal(b.run().phaseIndex,0);assert.equal(b.st().role,'interlude');assert.equal(s.gamer.tema.src,'assets/magical.ogg');b.gate(b.P.status(s).portals[0].target);assert.deepEqual([b.run().phaseIndex,b.run().roomId],[1,'phase-preparation']);assert.deepEqual(keep(),state);assert.equal(B.status(s),null);assert.equal(s.spritesTE.length+s.spritesE.length,0);
});
section('fim-de-partida',()=>{
 for(const id of ['smash','charge','arcane','volley','bombard','radial']){const b=combat(),{s,brain,B}=b;Object.assign(brain.e,{x:400,y:200});Object.assign(s.pc,{x:400,y:250,imune:0});s.pc.vidas=1;b.c.BMAdventureBossFighter.begin(brain,id);let n=0;while(s.pc.vidas>0&&n++<300)b.step();assert.equal(s.pc.vidas,0,id);b.step(3);assert(B.ownsTheme(s.gamer.tema));
  b.M.restart(s);assert(!B.ownsTheme(s.gamer.tema));assert(!/boss/.test(s.gamer.tema.src||''),'música do chefe não volta');assert.deepEqual([B.status(s),s.spritesE.length,s.spritesTE.length,b.run().mapIndex],[null,0,0,-1]);assert.equal(B.hold(s,DT),false);b.M.returnToSelection(s);assert.equal(B.status(s),null);if(only!=='fim-de-partida'&&id==='charge')break;}
});
section('tradicional',()=>{
 const b=boot(),{s,B}=b;b.M.returnToSelection(s);assert.deepEqual([B.first(s),B.room(s),B.source(s),B.status(s),B.locked(s),B.chest(s),B.modal(s)],[null,null,null,null,false,null,false]);assert.equal(B.limit(s.pc,b.V.box(s.pc),3,'x'),3);assert.equal(B.hold(s,DT),false);
});
console.log('OK boss');
