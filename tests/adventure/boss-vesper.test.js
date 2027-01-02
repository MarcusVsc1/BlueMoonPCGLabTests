'use strict';
// 15L — Vesper, o Senhor das Farsas: sorteio, voo, ilusões, sete ataques, etapas, Grande Farsa, derrota e integração.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const C=require('../../model/AdventureBossCatalog'),R=require('../../model/AdventureBossRooms'),G=require('../../model/AdventureBossAttacks'),AI=require('../../model/AdventureBossAI'),P=require('../../model/AdventureBossPatterns'),Texts=require('../../model/AdventureBossDialogues');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),near=(a,b,e=1e-6,m='')=>assert(Math.abs(a-b)<=e,`${m} ${a} != ${b}`);
const V=C.get('vesper'),A=V.attacks,DT=1/60,LYRA=135,only=process.argv[2],section=(name,fn)=>{if(only&&!name.includes(only))return;fn();console.log('  ok',name);};
const ARENA=R.arenas['vesper-fortaleza'],hall={x:ARENA.hall.x*32,y:ARENA.hall.y*32,w:ARENA.hall.w*32,h:ARENA.hall.h*32};
const spots=[[.02,.02],[.98,.98],[.02,.98],[.98,.02],[.5,.5],[.5,.98],[.02,.5],[.3,.7],[.75,.3]].map(([x,y])=>({x:hall.x+6+x*(hall.w-12),y:hall.y+6+y*(hall.h-12)}));
/* Há saída? Alcançabilidade no tempo a partir de um ponto, só com passos retos na velocidade-base: um limite inferior do que Lyra consegue.
 * danger(t) devolve as caixas que ferem; box: caixa de Lyra mais a folga. Também mede a reação: ela só começa a andar em `late`. */
function survives(p,from,to,danger,{late=0,box=16,cell=4.5}={}){const dt=cell/LYRA,W=Math.floor((hall.w-12)/cell)+1,H=Math.floor((hall.h-12)/cell)+1,ix=v=>(v-hall.x-6)/cell,iy=v=>(v-hall.y-6)/cell;let set=new Uint8Array(W*H);set[Math.round(iy(p.y))*W+Math.round(ix(p.x))]=1;
 for(let t=from;t<to;t+=dt){const next=Uint8Array.from(set);if(t-from>=late)for(let i=0;i<set.length;i++)if(set[i]){const x=i%W;if(x)next[i-1]=1;if(x<W-1)next[i+1]=1;if(i>=W)next[i-W]=1;if(i<W*(H-1))next[i+W]=1;}
  for(const d of danger(t)){const hw=(d.w+box)/2,hh=(d.h+box)/2;for(let y=Math.max(0,Math.ceil(iy(d.y-hh)));y<=Math.min(H-1,iy(d.y+hh));y++)for(let x=Math.max(0,Math.ceil(ix(d.x-hw)));x<=Math.min(W-1,ix(d.x+hw));x++)next[y*W+x]=0;}
  set=next;if(!set.includes(1))return false;}
 return true;}

section('sorteio',()=>{
 const f1={phase:0,theme:'fortaleza'},n={talos:0,vesper:0,balthor:0,behemoth:0};for(let i=0;i<2000;i++){const b=C.draw(i,f1);assert.equal(C.draw(String(i),{...f1}),b);n[b.id]++;}for(const k in n)assert(n[k]>420&&n[k]<580,JSON.stringify(n));
 // Peso é configuração: três para um muda só a proporção.
 const list={talos:C.get('talos'),vesper:{...V,weight:3}};let v=0;for(let i=0;i<2000;i++)v+=C.draw(i,f1,list).id==='vesper';assert(v>1400&&v<1600,'peso '+v);
 assert.equal(C.draw(1,{phase:2,theme:'fortaleza'}),null);assert.equal(C.fullName(V),'Vesper, o Senhor das Farsas');
 assert.deepEqual(Object.values(A).map(a=>a.name),['Presas do Engano','Cortejo das Sombras','Baralho de Sombras','Rasante Infernal','Cárcere Profano','Falsa Profecia','Travessia dos Condenados','Grande Farsa']);
 assert.deepEqual([V.attributes.hp,V.attributes.defense],[900,20]);assert.deepEqual(plain(V.rewards),plain(C.get('talos').rewards));
 assert.deepEqual([Texts.get('vesper').intro.length,Texts.get('vesper').final.length],[7,3]);assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(Texts.get('vesper'))).digest('hex').slice(0,16),'c1a9d7d47f1eef8d');
});
section('arena',()=>{
 const a=ARENA;assert.deepEqual([a.hall.w,a.hall.h],[17,11]);for(const row of a.matrix)assert.deepEqual(row,[...row].reverse());for(let y=a.hall.y;y<a.hall.y+a.hall.h;y++)for(let x=a.hall.x;x<a.hall.x+a.hall.w;x++)assert.equal(a.matrix[y][x],0,'centro livre');
 // Todas as linhas do piso cabem na tela em qualquer posição da câmera (488 px de mundo visível).
 const total=(a.lines+2)*32,scroll=total-488;assert(scroll>=0&&scroll<=32,'só a alvenaria sai da tela');
 for(const [n,r] of [[3,A.shuffle.radius],[4,A.shuffle.radius],[5,A.shuffle.radius],[6,A.shuffle.radius],[8,A.farce.radius]])for(let i=0;i<40;i++)for(const v of P.polygon(n,P.center(hall),r*32,i))assert(v.y>hall.y+18&&v.y<hall.y+hall.h-12&&v.x>hall.x+18,'formação dentro da arena');
});
section('voo',()=>{
 const box=P.inset(hall,...V.movement.margin),kinds=new Set();
 for(const fps of [30,60,144])for(let s=0;s<12;s++){const f={x:P.center(hall).x,y:P.center(hall).y,heading:null,leg:null},r=C.stream(s),v=.8*LYRA;let turns=0,last=null,area=0;
  for(let i=0;i<fps*40;i++){const x=f.x,y=f.y;P.fly(f,v/fps,box,r);if(f.leg)kinds.add(f.leg.kind);assert(P.inside(P.inset(box,-.01),f.x,f.y),'fora da área');const d=Math.hypot(f.x-x,f.y-y);assert(d<=v/fps+1e-6&&d>v/fps*.5||turns>=0);if(last!==f.leg){turns++;last=f.leg;}area+=d;}
  near(area/40,v,v*.04,'velocidade a '+fps);assert(turns<120,'sem mudança a cada quadro');}
 assert.deepEqual([...kinds].sort(),['circle','ellipse','line']);
});
section('formacoes',()=>{
 for(const n of [3,4,5,6,8]){const v=P.polygon(n,{x:0,y:0},100,.3),d=v.map((p,i)=>Math.hypot(p.x-v[(i+1)%n].x,p.y-v[(i+1)%n].y));for(const x of d)near(x,d[0],1e-9);
  for(const pattern of P.SHUFFLES)for(let s=0;s<30;s++){const pl=P.shuffle(n,12,pattern,C.stream(s));assert.equal(pl.length,13);pl.forEach((now,k)=>{assert.equal(new Set(now).size,n,'um por vértice');if(k)now.forEach((x,e)=>assert.notEqual(x,pl[k-1][e],pattern+': sem permanência'));});
   if(pattern==='clockwise')assert.equal(pl[1][0],(pl[0][0]+1)%n);if(pattern==='counter')assert.equal(pl[1][0],(pl[0][0]+n-1)%n);}}
 const f=P.fan(0,7,100);near(f[6]-f[0],G.rad(100));near(f[3],0);
});
section('fuga-carcere',()=>{
 const a=A.cage;let inner=0;for(let s=0;s<40;s++)for(const p of spots){const c=P.cage(p,a,hall,C.stream(s));assert(c,'há sempre uma abertura válida');if(c.flames.length<a.count)inner++;
  // Entre duas chamas vizinhas não se passa; pela abertura, sim, e com folga.
  assert(2*c.r*Math.sin((2*Math.PI-2*c.half)/a.count/2)<a.flame+12*1.0+2,'sem frestas');assert(2*c.r*Math.sin(c.half)-a.flame>12*3,'abertura');
  const at=t=>{const q=t-a.prepare;return q<0?[]:c.flames.map(v=>({...P.flameAt(c,v,c.r*(1-(1-a.until/a.radius)*Math.min(1,q/a.close))),w:a.flame,h:a.flame}));};assert(survives(p,0,a.prepare+a.close,at,{late:.45}),`cárcere ${s} ${JSON.stringify(p)}`);}
 assert(inner>0,'casos junto às paredes incluídos');
});
section('fuga-profecia',()=>{
 const a=A.prophecy;for(let s=0;s<60;s++)for(const p of spots){const m=P.prophecy(p,a,hall,C.stream(s));assert.equal(m.length,6,'seis marcas');assert.equal(m.filter(x=>x.real).length,3);
  // Mesmo tratando todas como verdadeiras.
  let best=Infinity;for(let i=0;i<32;i++)for(let d=0;d<best;d+=3){const q={x:p.x+Math.cos(i*Math.PI/16)*d,y:p.y+Math.sin(i*Math.PI/16)*d};if(q.x<hall.x+6||q.x>hall.x+hall.w-6||q.y<hall.y+6||q.y>hall.y+hall.h-6)break;if(!m.some(h=>G.hits(h,{...q,w:12,h:12}))){best=d;break;}}assert(best/LYRA<a.prepare*.6,'fuga em '+best/LYRA);}
});
section('fuga-travessia',()=>{
 const a=A.crossing;for(let s=0;s<30;s++)for(const p of spots)for(const axis of ['x','y'])for(const prepare of [a.prepare,a.again]){const c=P.crossing(p,{...a,prepare},hall,C.stream(s),axis);assert.equal(c.openings.length,2);for(const o of c.openings)assert(o.free>=12*3,'passagem '+o.free);
  const size=axis==='x'?a.body.h:a.body.w;for(let i=1;i<c.places.length;i++){const g=c.places[i]-c.places[i-1]-size;assert(g<12||g>36,'nem fresta nem passagem apertada '+g);}
  // Nasce longe de Lyra e dá tempo de chegar à passagem.
  const first=P.rowAt(c,0);assert(first.every(q=>Math.abs(axis==='x'?q.x-p.x:q.y-p.y)>120));
  const at=t=>{const q=(t-prepare)*a.speed*LYRA;return q<0||q>c.travel?[]:P.rowAt(c,q).map(r=>({...r,...a.body}));};assert(survives(p,0,prepare+c.travel/(a.speed*LYRA),at,{late:.4}),`travessia ${s} ${axis}`);}
});
section('fuga-rasante',()=>{
 for(let s=0;s<60;s++)for(const p of spots){const r=C.stream(s),d=P.dive(p,{x:hall.x+r()*hall.w,y:hall.y+r()*hall.h},hall,r);assert(d,'há sempre um rasante');assert(P.inside(hall,d.from.x,d.from.y)&&P.inside(hall,d.to.x,d.to.y));const l=G.lane({...d.from,...A.swoop.sweep},d.angle,d.length);let best=Infinity;for(let i=0;i<32;i++)for(let q=0;q<best;q+=2){const x=p.x+Math.cos(i*Math.PI/16)*q,y=p.y+Math.sin(i*Math.PI/16)*q;if(x<hall.x+6||x>hall.x+hall.w-6||y<hall.y+6||y>hall.y+hall.h-6)break;if(!G.hits(l,{x,y,w:12,h:12})){best=q;break;}}assert(best/LYRA<A.swoop.again*.75,'fuga '+best/LYRA);}
});
section('fuga-farsa',()=>{
 const a=A.farce,v=a.speed*LYRA;let peak=0;for(let s=0;s<14;s++){const f=P.farce(a,hall,C.stream('farsa'+s));assert.equal(f.vertices.length,8);assert(f.swaps>=12&&f.swaps<=16);assert(f.times.end>=8&&f.times.end<=10.5,'duração '+f.times.end);
  const shots=f.shots.map(q=>({t:q.t,x:q.x,y:q.y,c:Math.cos(q.angle)*v,n:Math.sin(q.angle)*v})),at=t=>{const l=[];for(const q of shots)if(t>=q.t){const x=q.x+q.c*(t-q.t),y=q.y+q.n*(t-q.t);if(P.inside(hall,x,y))l.push({x,y,w:10,h:10});}peak=Math.max(peak,l.length);return l;};
  for(const p of s%2?spots.slice(0,4):spots.slice(4,8))assert(survives(p,f.times.waves-.6,f.times.end,at,{late:.3,box:18}),`farsa ${s} ${JSON.stringify(p)}`);}
 console.log('    pico de projéteis',peak);assert(peak<=130);
});
section('politica',()=>{
 const [one,two]=V.stages,ctx=(o={})=>({distance:100,cooldowns:{},history:[],echoes:0,...o}),ids=(s,c)=>AI.options(s,c).map(o=>o.id).sort();
 assert.deepEqual(ids(one,ctx()),['cortege','crossing','fangs','shuffle','swoop']);assert.deepEqual(ids(two,ctx()),['cage','cortege','crossing','fangs','prophecy','shuffle','swoop']);
 for(const s of [one,two]){assert.deepEqual(ids(s,ctx({echoes:2})),['fangs','shuffle'],'no cortejo');for(const id of Object.keys(s.attacks))if(id!=='fangs')assert(!ids(s,ctx({history:[id]})).includes(id),'sem repetir '+id);assert(!('farce' in s.attacks));}
 assert.equal(AI.nextStage(V.stages,0,{hp:.501,time:0}),null);assert.equal(AI.nextStage(V.stages,0,{hp:.5,time:0}),1);
});

/* ---- jogo ---- */
const boot=(query='',seed=3)=>{const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza&bmBossId=vesper${query}`),s=c.cena1,sounds=[],play=s.assets.play;s.assets.play=function(k,...a){sounds.push(k);return play?.call(this,k,...a);};c.BMAdventureMode.start(s);
 const b={c,s,sounds,B:c.BMAdventureBossRuntime,M:c.BMAdventureMode,K:c.BMAdventureCombat,F:c.BMAdventureBossFighter,S:c.BMAdventurePhaseStats,input:vm.runInContext('input',c),run:()=>s._bmAdventure,st:()=>c.BMAdventureBossRuntime.status(s),xp:()=>c.BMAdventureProgression.snapshot(s).totalXp,heard:k=>sounds.filter(x=>x.endsWith(':'+k)).length,
  step(n=1,f,dt=DT){for(let i=0;i<n;i++){f?.(i);if(!b.manualTalk&&b.B.talking(s))b.B.feed(s,dt,{held:new Set((b.n=!b.n)?['back']:[]),any:false,focused:true});if(c.BMAdventurePhaseResults.active()){c.BMAdventurePhaseResults.latch('confirm');if(b.B.resultsStep(s,dt,{focused:true}))b.M.stepPhase(s);continue;}if(b.M.transitionActive(s))b.M.tickTransition(s,dt);else s.passo(dt);}},
  until(f,max=1500,each){let i=0;while(!f()&&i++<max)b.step(1,each);assert(f(),'tempo esgotado: '+f);return i;}};
 return b;};
const combat=(query='',seed=3)=>{const b=boot('&bmBoss=arena'+query,seed),{s}=b;b.until(()=>b.c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');b.step(2);const g=b.c.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*32,y:(g.y+.6)*32});b.until(()=>b.run().mapIndex===-3&&!b.M.transitionActive(s));s.pc.y=380;b.until(()=>b.st().stage==='combat');b.brain=b.B.brain(s);return b;};
const safe=b=>()=>{b.s.pc.vidas=100;b.s.pc.imune=9;};
const begin=(b,id,pc,boss)=>{const {s,brain}=b;if(boss){Object.assign(brain.e,boss);brain.flyer=null;}Object.assign(s.pc,pc,{vx:0,vy:0,imune:0,atingido:0});s.pc.vidas=100;brain.cooldowns={};b.F.begin(brain,id);};
const hurtBy=(b,raw)=>Math.round(raw*100/(100+3*b.c.BMAdventureAttributePreview.value(b.s,'physicalDefense')));
const court=(b,n)=>{const q=safe(b);begin(b,'cortege',{x:400,y:380});b.until(()=>b.brain.echoes.length===n,120,q);b.brain.wait=99;};
const hit=(b,o='espada')=>b.K.hitEnemy(b.s,b.brain.e,{props:{modelo:o}});

section('plano-preservado',()=>{
 const a=boot('&bmBossId=vesper'),t=(()=>{const c=load(3,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza&bmBossId=talos');c.BMAdventureMode.start(c.cena1);return {c,s:c.cena1};})(),view=x=>{for(let i=0;i<600&&x.c.BMAdventureAntechamberRuntime.status(x.s)?.phase!=='open';i++)x.s.passo(DT);const p=x.c.BMAdventurePhases.decorationSource(x.s,0).published;return plain({identity:p.identity,maps:p.mapIds.map(i=>[p.matrix(i),p.record(i).encounter,p.record(i).placement]),puzzles:p.puzzleIndex.all.map(e=>[e.id,e.family,e.level])});};
 assert.equal(a.B.bossOf(a.s).id,'vesper');assert.equal(t.c.BMAdventureBossRuntime.bossOf(t.s).id,'talos');assert.deepEqual(view(a),view(t));assert.equal(a.B.bossOf(a.s).id,'vesper','estável na Partida');
});
section('sem-perseguicao',()=>{
 // Mesma Partida, Lyra em lados opostos: o voo é o mesmo enquanto não há ataque.
 const path=pc=>{const b=combat(),q=safe(b),out=[];b.step(240,()=>{q();b.brain.wait=99;Object.assign(b.s.pc,pc);out.push([+b.brain.e.x.toFixed(6),+b.brain.e.y.toFixed(6)]);});return out;};const a=path({x:150,y:380}),c=path({x:640,y:80});assert.deepEqual(a,c);
 let d=0;for(let i=1;i<a.length;i++)d+=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);near(d/(239*DT),.8*LYRA,LYRA*.04,'velocidade');
});
section('espada-e-magia',()=>{
 // Golpe real pelo comando, com ele voando baixo sobre Lyra; e as duas naturezas de dano.
 const b=combat(),{s,brain}=b,hold=()=>{brain.state='recover';brain.attack='prophecy';brain.t=0;Object.assign(brain.e,{x:400,y:220});s.pc.imune=99;};Object.assign(s.pc,{x:400,y:246,direcao:3});b.step(2,hold);const hp=brain.e.vidas;b.input.comandos.espada.valor=1;b.step(3,hold);b.input.comandos.espada.valor=0;b.step(12,hold);assert(brain.e.vidas<hp,'espada');
 for(const k of ['espada','fireball']){const h=brain.e.vidas;assert(hit(b,k)>0);assert(brain.e.vidas<h);}
 // Sem corpo sólido: Lyra atravessa a posição dele e o contato fere uma vez, dentro da proteção nativa.
 const calm=()=>{brain.state='recover';brain.attack='prophecy';brain.t=0;Object.assign(brain.e,{x:400,y:220});};Object.assign(s.pc,{x:400,y:220,imune:0,atingido:0});s.pc.vidas=100;b.step(60,calm);assert.equal(100-s.pc.vidas,hurtBy(b,22));
});
section('cortejo',()=>{
 for(const [hp,n] of [['',2],['&bmBossHP=0.5',4]]){const b=combat(hp),{s,brain}=b,q=safe(b);if(n===4)b.until(()=>brain.stage===1&&brain.state==='move',400,q);const xp=b.xp(),dealt=b.S.snapshot(s)?.damageDealt??0;court(b,n);
  assert.equal(brain.echoes.length,n);assert.equal(s.spritesE.length,1,'cópias fora do elenco');for(const e of brain.echoes)assert.equal(e.vidas,undefined);
  b.step(70,()=>{q();brain.wait=99;});
  // Golpe em cópia: só distorção; nada de dano, número, carga ou projétil gasto.
  const e=brain.echoes[0],hits=b.c.BMAdventureDamageNumbers?.snapshot?.(s)?.length??0,life=brain.e.vidas,shot={x:e.x,y:e.y,w:12,h:12,props:{tipo:'tiro',modelo:'fireball'},mover(){},desenhar(){},comportar(){},colidiuCom:()=>false,imune:0};s.spritesT.push(shot);b.step(1,()=>{q();brain.wait=99;});assert(e.ripple>0,'distorção');assert.deepEqual([brain.e.vidas,brain.echoes.length,s.spritesT.includes(shot),b.xp()],[life,n,true,xp]);assert.equal(b.c.BMAdventureDamageNumbers?.snapshot?.(s)?.length??0,hits);s.spritesT.length=0;
  // Acerto no verdadeiro: todas somem, um só som, dois segundos sem atacar nem multiplicar.
  b.sounds.length=0;assert(hit(b)>0);b.step(1,q);assert.deepEqual([brain.echoes.length,brain.state],[0,'exposed']);assert.equal(b.heard('vanish'),1);let t=0;while(brain.state==='exposed'){b.step(1,q);t+=DT;}near(t,2,.05);assert(brain.cooldowns.cortege>=2);assert.equal((b.S.snapshot(s)?.damageDealt??0)>=dealt,true);}
 // Sem ser encontrado: dissipação natural em oito segundos.
 const b=combat(),q=safe(b);court(b,2);let t=0;while(b.brain.echoes.length){b.step(1,()=>{q();b.brain.wait=99;});t+=DT;assert(t<9);}near(t,8,.1);assert.equal(b.brain.state,'move');
 // Queimadura antiga não o denuncia; dano em área, sim.
 court(b,2);b.K.tickEffects;b.brain.e.vidas-=1;b.brain.e._bmHitKind='burn';b.step(1,q);assert.equal(b.brain.echoes.length,2);const U=b.c.BMAdventureUltimate.catalog.find(u=>u.id==='eruption');assert(b.K.eruptionHit(b.s,b.brain.e,U)>0);b.step(1,q);assert.equal(b.brain.echoes.length,0);
 // Contato de cópia: metade do dano, com causa própria, só depois da carência.
 court(b,2);const e=()=>b.brain.echoes[0];b.s.pc.imune=0;let hurt=null;for(let i=0;i<200&&hurt===null;i++){b.brain.wait=99;b.s.pc.vidas=100;if(e().grace>0)b.s.pc.imune=0;Object.assign(b.s.pc,{x:e().x,y:e().y});const g=e().grace;b.step(1);if(b.s.pc.vidas<100){hurt=100-b.s.pc.vidas;assert(g<=DT+1e-9,'carência');}}assert.equal(hurt,hurtBy(b,11));
});
section('presas',()=>{
 const b=combat(),{s,brain}=b,q=safe(b);b.sounds.length=0;begin(b,'fangs',{x:600,y:380},{x:300,y:180});s.spritesTE.length=0;const at=[brain.e.x,brain.e.y],seen=[];let t=0;while(brain.state!=='recover'){b.step(1,()=>{q();s.pc.x-=1;});t+=DT;for(const p of s.spritesTE)if(!seen.includes(p)){seen.push(p);p.born=t;near(Math.hypot(p.vx,p.vy),1.45*LYRA,1e-6);near(Math.atan2(p.vy,p.vx),Math.atan2(s.pc.y-brain.e.y,s.pc.x-brain.e.x),.03,'mira do instante');}}
 assert.equal(seen.length,3);near(seen[1].born-seen[0].born,.25,2*DT);assert(Math.hypot(brain.e.x-at[0],brain.e.y-at[1])>30,'em voo');assert(b.heard('fang')<=3);const v=seen[0].vx;b.step(5,q);assert.equal(seen[0].vx,v,'retilíneo');assert.equal(seen[0]._bmDamageSource.detail,'Presas do Engano');
 // Com cortejo: no máximo uma cópia atira junto, com metade do dano.
 court(b,2);b.step(60,()=>{q();brain.wait=99;});s.spritesTE.length=0;brain.cooldowns={};b.F.begin(brain,'fangs');const all=new Set();while(brain.state!=='recover'){b.step(1,q);for(const p of s.spritesTE)all.add(p);}assert.equal(all.size,6);assert.deepEqual([...new Set([...all].map(p=>p._bmAdventureDamage))].sort(),[18,9]);
});
section('presas-aviso',()=>{
 for(const [hp,n,shooters] of [['',2,1],['&bmBossHP=0.5',4,2]]){const b=combat(hp),{s,brain}=b,q=safe(b),charge=()=>b.c.BMAdventureBossPhantoms.charge(brain),hold=()=>{q();brain.wait=99;};if(hp)b.until(()=>brain.stage===1&&brain.state==='move',400,q);
  assert.equal(charge(),null);begin(b,'fangs',{x:600,y:380},{x:300,y:180});s.spritesTE.length=0;const x=brain.e.x,y=brain.e.y;let t=0,last=0,ring=charge();
  // Meio segundo de concentração crescente, em voo, sem linhas e só nele.
  while(!s.spritesTE.length){assert.deepEqual([ring.who.length,ring.who[0]===brain.e,brain.shapes.length,brain.marks.length],[1,true,0,0]);assert(ring.alpha>=last);last=ring.alpha;b.step(1,q);t+=DT;ring=charge();assert(t<1);}near(t,.5,2*DT+1e-6);assert(last>.9);assert(Math.hypot(brain.e.x-x,brain.e.y-y)>.8*LYRA*.5*.6,'em voo');
  // Pulsa enquanto há disparos e some logo após o último.
  while(brain.state==='execute'){assert(charge()?.alpha<.8);b.step(1,q);}t=0;while(charge()){b.step(1,q);t+=DT;}assert(t<.25,'dissipação '+t);assert.equal(brain.state,'recover');b.until(()=>brain.state==='move',60,hold);
  // No cortejo: exatamente quem vai atirar.
  court(b,n);b.step(60,hold);s.spritesTE.length=0;brain.cooldowns={};b.F.begin(brain,'fangs');const who=charge().who;assert.equal(who.length,1+shooters);const others=brain.echoes.filter(p=>!who.includes(p));assert.equal(others.length,n-shooters);b.until(()=>s.spritesTE.length>0,60,q);
  // Cada projétil sai, na própria direção, de quem avisou.
  assert.equal(s.spritesTE.length,who.length);for(const w of who)assert(s.spritesTE.some(p=>{const v=Math.hypot(p.vx,p.vy),x=p.x-w.x,y=p.y-w.y,d=(x*p.vx+y*p.vy)/v;return d>=-1&&d<45&&Math.abs(x*p.vy-y*p.vx)/v<3;}),'disparou quem avisou');
  // Descoberto no meio: o ataque e o aviso acabam juntos.
  brain.e.imune=0;assert(hit(b)>0);b.step(1,q);assert.deepEqual([brain.state,charge()],['exposed',null]);}
 // HP zero, na preparação ou entre disparos; e Lyra caída.
 for(const steps of [12,38]){const b=combat(),{s,brain}=b;begin(b,'fangs',{x:600,y:380},{x:300,y:180});b.step(steps,safe(b));assert(b.c.BMAdventureBossPhantoms.charge(brain));assert(b.B.tools.kill(s));assert.equal(b.c.BMAdventureBossPhantoms.charge(brain),null);b.step(5,safe(b));assert.deepEqual([b.st().stage,s.spritesTE.length,b.c.BMAdventureBossPhantoms.charge(brain)],['terminal',0,null]);}
 const b=combat('&bmBossFinale=0');begin(b,'fangs',{x:600,y:380},{x:300,y:180});b.step(12,safe(b));b.B.tools.kill(b.s);b.step(2,safe(b));assert.deepEqual([b.st().stage,b.c.BMAdventureBossPhantoms.charge(b.brain)],['defeat',null]);
 const c=combat();begin(c,'fangs',{x:600,y:380},{x:300,y:180});c.step(12,safe(c));c.s.pc.vidas=0;assert.equal(c.c.BMAdventureBossPhantoms.charge(c.brain),null);
});
section('baralho',()=>{
 for(const [hp,sizes,swaps,hold,shots,spread,rest] of [['',[3,4],8,.9,5,70,1.2],['&bmBossHP=0.5',[5,6],12,.7,7,100,1]]){const b=combat(hp),{s,brain}=b,q=safe(b);if(hp)b.until(()=>brain.stage===1&&brain.state==='move',400,q);b.sounds.length=0;begin(b,'shuffle',{x:400,y:240},{x:300,y:200});b.until(()=>brain.state==='execute',90,()=>{s.pc.imune=0;});
  const f=brain.show;assert(sizes.includes(f.n));assert.equal(brain.echoes.length,f.n-1);assert.equal(f.places.length,swaps+1);
  // Invulnerável e inofensivo nas trocas: nem golpe, nem área, nem contato, nem outro ataque.
  let t=0;const at=new Set();while(brain.phase==='swap'){assert(brain.immune);assert.equal(hit(b),0);Object.assign(s.pc,{x:brain.e.x,y:brain.e.y,imune:0});assert.equal(s.spritesTE.length,0);b.step();t+=DT;if(brain.show)at.add(brain.show.done);assert.equal(s.pc.vidas,100);}near(t,swaps*.1,.04);assert.equal(at.size,swaps+1);assert(b.heard('wing')<=Math.ceil(swaps*.1/.28)+1,'som limitado');
  const v=f.vertices[f.places.at(-1)[0]];near(Math.hypot(brain.e.x-v.x,brain.e.y-v.y),0,1e-6,'para num vértice');assert(!brain.immune);
  // Preparação: vulnerável, sem cancelar; a direção trava 300 ms antes e só ele atira.
  Object.assign(s.pc,{x:hall.x+60,y:hall.y+300,imune:9});const life=brain.e.vidas;assert(hit(b)>0&&brain.e.vidas<life);b.step(Math.round((hold-.32)*60),q);const locked=brain.angle;near(locked,Math.atan2(s.pc.y-brain.e.y,s.pc.x-brain.e.x),1e-6);b.step(4,q);const fixed=[...brain.angles];s.pc.x+=200;b.until(()=>s.spritesTE.length>0,60,q);assert.equal(s.spritesTE.length,shots);const a=s.spritesTE.map(p=>Math.atan2(p.vy,p.vx));a.forEach((x,i)=>near(Math.cos(x),Math.cos(fixed[i]),1e-9));near(fixed.at(-1)-fixed[0],G.rad(spread),1e-9);
  b.until(()=>brain.state==='recover',60,q);assert.equal(brain.echoes.length,0);let r=0;while(brain.state==='recover'){b.step(1,q);r+=DT;}near(r,rest,.04);}
});
section('rasante',()=>{
 const b=combat(),{s,brain}=b,q=safe(b);begin(b,'swoop',{x:400,y:240},{x:250,y:150});const p=brain.plan,from=plain([p.angle,p.from]);s.pc.x=300;s.pc.y=90;b.until(()=>brain.state==='execute',90,()=>{s.pc.imune=0;});assert.deepEqual(plain([p.angle,p.from]),from,'trajetória fixa');assert(brain.lift>15,'elevado');near(brain.e.x,p.from.x,.5);let t=0;const l=brain.shapes[0];
 while(brain.state==='execute'){b.step(1,()=>{s.pc.imune=0;});t+=DT;assert(P.inside(hall,brain.e.x,brain.e.y),'dentro da arena');assert.deepEqual(plain(b.B.offset(s)),{x:0,y:0},'sem tremor');}near(t,p.length/(3*LYRA),2*DT);assert.equal(s.pc.vidas===100,!G.hits(l,{x:s.pc.x,y:s.pc.y,w:12,h:12}));let r=0;while(brain.state==='recover'){b.step(1,q);r+=DT;}near(r,.9,.04);
 // Na faixa, fere uma vez.
 begin(b,'swoop',{x:400,y:240},{x:250,y:150});b.until(()=>brain.state==='recover',300);assert.equal(100-s.pc.vidas,hurtBy(b,34));
 // Segunda etapa: dois, com nova preparação.
 const c=combat('&bmBossHP=0.5'),qc=safe(c);c.until(()=>c.brain.stage===1&&c.brain.state==='move',400,qc);begin(c,'swoop',{x:400,y:240});const plans=new Set();c.until(()=>{if(c.brain.plan)plans.add(c.brain.plan);return c.brain.state==='recover';},600,qc);assert.equal(plans.size,2);
});
section('carcere-profecia-travessia',()=>{
 const b=combat('&bmBossHP=0.5'),{s,brain}=b,q=safe(b);b.until(()=>brain.stage===1&&brain.state==='move',400,q);
 // Cárcere: parada no centro, Lyra é alcançada; o centro não a acompanha.
 begin(b,'cage',{x:400,y:240},{x:200,y:120});const c=plain(brain.show.ring);b.step(30);assert.equal(s.pc.vidas,100);b.until(()=>brain.state==='recover',300);assert.equal(100-s.pc.vidas,hurtBy(b,20));begin(b,'cage',{x:400,y:240},{x:200,y:120});const ring=brain.show.ring;s.pc.x=600;b.until(()=>brain.state==='recover',300,()=>{s.pc.x=640;});assert.deepEqual([ring.x,ring.y,s.pc.vidas],[400,240,100]);assert(c);
 // Profecia: ferem só as verdadeiras, no lugar exato.
 for(const real of [true,false]){begin(b,'prophecy',{x:420,y:260},{x:200,y:120});const m=brain.show.marks.find(x=>x.real===real);Object.assign(s.pc,{x:m.x,y:m.y});b.until(()=>brain.state==='recover',200,()=>{Object.assign(s.pc,{x:m.x,y:m.y});});assert.equal(100-s.pc.vidas,real?hurtBy(b,28):0,'verdadeira '+real);}
 // Travessia dupla em direções distintas; na abertura, nada; na fila, um dano.
 begin(b,'crossing',{x:400,y:240},{x:200,y:120});const rows=[];const go=()=>{const w=brain.show?.row;if(w){if(rows.at(-1)!==w)rows.push(w);s.pc[w.axis==='x'?'y':'x']=w.openings[0].at;}};b.until(()=>brain.state==='recover',900,go);assert.equal(rows.length,2);assert.notEqual(rows[0].axis,rows[1].axis);assert.equal(s.pc.vidas,100,'aberturas preservadas');
 begin(b,'crossing',{x:400,y:240},{x:200,y:120});b.until(()=>brain.state==='recover',900,()=>{const w=brain.show?.row;if(w&&brain.rows===0)s.pc[w.axis==='x'?'y':'x']=w.places[0];else s.pc.imune=9;});assert.equal(100-s.pc.vidas,hurtBy(b,22));assert.equal(s.spritesE.length,1);
});
section('segunda-etapa',()=>{
 const b=combat(),{s,brain}=b,q=safe(b);brain.e.vidas=451;b.step(5,q);assert.equal(brain.stage,0);brain.e.vidas=450;brain.wait=99;b.until(()=>brain.state==='transition',900,q);const src=s.gamer.tema.src;b.until(()=>brain.state==='move',200,q);assert.deepEqual([brain.stage,brain.e.vidas,b.B.talking(s),s.gamer.tema.src],[1,450,false,src]);assert.deepEqual(plain(b.F.skins(brain)),[['fury',1]]);
 const seen=new Set();let run=0,worst=0;b.step(60*110,i=>{q();if(i%200===0)Object.assign(s.pc,[{x:200,y:330},{x:560,y:100},{x:400,y:240}][i/200%3]);if(brain.attack)seen.add(brain.attack);run=brain.immune?run+DT:0;worst=Math.max(worst,run);assert(!(brain.show?.kind&&brain.court),'uma formação por vez');assert(brain.fx.size<=80&&s.spritesTE.length<60);});for(const k of Object.keys(V.stages[1].attacks))assert(seen.has(k),'usa '+k);assert(worst<2.2,'invulnerável por '+worst);assert(!b.B.talking(s));assert(brain.trails.length<=40);
});
section('farsa',()=>{
 for(const source of ['espada','magia','area','queimadura']){const b=combat(),{s,brain,B}=b,xp=b.xp(),q=safe(b);court(b,2);brain.e._bmAdventureDefense=0;s.spritesTE.length=0;b.F.shot(brain,A.fangs,0);const e=brain.e,src=s.gamer.tema.src;b.step(30,()=>{q();brain.wait=99;});
  // Um ponto de vida ainda é combate comum.
  e.vidas=1;b.step(3,()=>{q();brain.wait=99;e.imune=0;});assert.equal(b.st().stage,'combat');const before=b.S.snapshot(s)?.damageDealt??0;
  if(source==='queimadura'){b.c.BMAdventureSkills.acquire(s,'flame-blade');assert(b.c.BMAdventureCombatEffects.ignite(s,e,300));b.until(()=>b.st().stage==='terminal',90,()=>{q();brain.wait=99;});}
  else{if(source==='area')b.K.eruptionHit(s,e,b.c.BMAdventureUltimate.catalog.find(u=>u.id==='eruption'));else hit(b,source==='espada'?'espada':'fireball');assert(s.bmResolveEnemyDeath(e));assert.equal(s.bmResolveEnemyDeath(e),false,'uma vez');hit(b);b.step(1,q);}
  assert.deepEqual([b.st().stage,e.vidas,brain.immune,brain.echoes.length,s.spritesE.length,b.xp(),b.st().gate,b.st().shut,B.talking(s),b.st().bar.ratio,s.gamer.tema.src],['terminal',0,true,0,0,xp,'closed',true,false,0,src],source);assert.equal(s.spritesTE.length,0,'projéteis anteriores');assert.equal((b.S.snapshot(s)?.damageDealt??before)-before<=1,true,'sem excedente');
  if(source!=='espada')continue;
  const kills=()=>b.S.snapshot(s)?.kills??0,k0=kills(),secs=b.S.snapshot(s)?.seconds;let t=0,peak=0,entities=0;const phases=new Set();while(b.st().stage==='terminal'){b.step(1,q);t+=DT;const f=b.st().fight.finale;if(f)phases.add(f.phase);peak=Math.max(peak,s.spritesTE.length);entities=Math.max(entities,brain.echoes.length+1);if(b.st().stage==='terminal'){assert.equal(hit(b),0);assert.deepEqual([e.vidas,b.xp(),b.st().gate,kills(),b.st().reward],[0,xp,'closed',k0,null]);assert.equal(s.spritesE.length,0);}assert(t<12);}
  assert.deepEqual([...phases],['gather','swap','fire','spiral']);assert.equal(entities,8);assert(t>=8&&t<=10.6,'duração '+t);assert(peak>50&&peak<=130,'pico '+peak);console.log('    duração',t.toFixed(2),'pico',peak);if(secs!==undefined)near(b.S.snapshot(s).seconds-secs,t,.1,'cronômetro');
  assert.deepEqual([b.st().stage,s.spritesTE.length,brain.echoes.length,s.boss],['defeat',0,0,null]);b.until(()=>b.st().stage==='rewards',1500);assert.equal(b.heard('defeat'),1);assert.equal(b.xp(),xp+1000);assert(b.st().gold>=40&&b.st().gold<=60);assert.equal(b.c.BMAdventureEquipment.get(b.st().reward).rarity,'uncommon');b.until(()=>b.st().gate==='open');b.step(120);assert.equal(b.xp(),xp+1000,'uma vez');assert.equal(b.c.BMAdventureChest.status(s).length,1);assert.equal(b.B.fallen(s),'vesper');}
});
section('farsa-sem-hp-positivo',()=>{const b=combat('&bmBossHP=0.01'),q=safe(b);b.step(60*25,q);assert.equal(b.st().stage,'combat','15%, 10% ou 1% não ativam');assert(b.brain.e.vidas>0);});
section('derrota-na-farsa',()=>{
 const b=combat(),{s}=b,xp=b.xp(),e=b.brain.e;assert(b.B.tools.kill(s));s.pc.vidas=1;s.pc.imune=0;let n=0;while(s.pc.vidas>0&&n++<900){const p=s.spritesTE[0];b.step(1,()=>{if(p)Object.assign(s.pc,{x:p.x,y:p.y});s.pc.imune=0;});}
 assert.equal(s.pc.vidas,0);const cause=plain(b.c.BMAdventureDeathCause.snapshot(s));assert.deepEqual([cause.type,cause.id,cause.attack,cause.name,cause.detail],['boss','vesper','farce','Vesper, o Senhor das Farsas','Grande Farsa']);
 b.step(900);assert.equal(b.xp(),xp);assert.equal(b.B.fallen(s),null);assert.deepEqual([b.st()?.stage??'terminal',b.st()?.reward??null,b.st()?.gate??'closed'],['terminal',null,'closed']);assert.equal(b.S.snapshot(s)?.kills??0,0);assert.equal(e.vidas,0);
 b.M.restart(s);assert.deepEqual([b.B.status(s),s.spritesTE.length,b.B.ownsTheme(s.gamer.tema)],[null,0,false]);
 // Os dois caem no mesmo quadro: não há vitória.
 const c=combat(),x=c.xp();c.s.pc.vidas=0;c.brain.e.vidas=0;c.s.bmResolveEnemyDeath(c.brain.e);assert.equal(c.st().stage,'combat');c.step(300);assert.deepEqual([c.xp(),c.B.fallen(c.s)],[x,null]);
});
section('causas',()=>{
 for(const [id,name] of [['fangs','Presas do Engano'],['shuffle','Baralho de Sombras'],['swoop','Rasante Infernal'],['cage','Cárcere Profano'],['prophecy','Falsa Profecia'],['crossing','Travessia dos Condenados']]){const b=combat(),{s,brain}=b;begin(b,id,{x:400,y:240},{x:200,y:120});s.pc.vidas=1;b.until(()=>!(s.pc.vidas>0),500,()=>{brain.calm=9;const w=brain.show;if(w?.kind==='crossing')s.pc[w.row.axis==='x'?'y':'x']=w.row.places[0];if(w?.kind==='prophecy'){const m=w.marks.find(x=>x.real);Object.assign(s.pc,{x:m.x,y:m.y});}});assert.equal(b.c.BMAdventureDeathCause.snapshot(s).detail,name);}
 const source=C.damageSource(V),echo=C.damageSource(V,'cortege');assert.deepEqual([source.detail,echo.detail],['Contato','Cortejo das Sombras']);
});
section('fluxo',()=>{
 // Do diálogo ao Refúgio, com a sequência completa e o encontro com Aion.
 const b=boot('&bmBoss=arena'),{s,B}=b;b.manualTalk=true;b.until(()=>b.c.BMAdventureAntechamberRuntime.status(s)?.phase==='open');b.step(2);const g=b.c.BMAdventurePreparation.layout.gate;Object.assign(s.pc,{x:(g.x+g.w/2)*32,y:(g.y+.6)*32});b.until(()=>b.run().mapIndex===-3&&!b.M.transitionActive(s));s.pc.y=380;b.until(()=>B.talking(s));const src=s.gamer.tema.src;assert.notEqual(src,V.music.src);b.manualTalk=false;b.until(()=>b.st().stage==='combat');assert.equal(s.gamer.tema.src,V.music.src);
 const q=safe(b);b.step(60,q);assert(B.tools.kill(s));b.until(()=>b.st().stage==='defeat',900,q);assert(B.talking(s),'diálogo só depois da Farsa');b.until(()=>b.st().gate==='open',1500);assert(b.heard('defeat')===1);
 const gate=ARENA.gate;Object.assign(s.pc,{x:(gate.x+1.5)*32,y:(gate.y+.6)*32});b.until(()=>b.run().mapIndex===-4&&!b.M.transitionActive(s));assert.equal(b.st().role,'interlude');assert.equal(s.gamer.tema.src,'assets/magical.ogg');b.until(()=>b.c.BMAdventureAionRuntime.partida(s)?.met,900);{const p=b.c.BMAdventureAionRuntime.partida(s);assert.deepEqual([p.boss,p.eligible],['vesper',false],'Aion sabe quem caiu; Partida dirigida não grava no perfil');}
 // Volta ao título: nada dele sobra.
 b.M.returnToSelection(s);assert.deepEqual([B.status(s),B.ownsTheme(s.gamer.tema),s.spritesTE.length],[null,false,0]);
});
console.log('OK boss-vesper');
