'use strict';
// 15I.4 — antessala fixa e comum a todas as fases; o portão abre uma vez, só com a fase realmente pronta.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const R=require('../../model/AdventurePreparation'),A=require('../../model/AdventureArchitecture'),C=require('../../model/AdventureDecorationCatalog'),D=require('../../model/AdventureDecorationPlan');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),plain=o=>JSON.parse(JSON.stringify(o)),{gate,pieces,ornaments,carpet,stairs}=R.layout,m=R.matrix(),W=m[0].length;

{ // Composição: ímpar, simétrica, inteira na área de jogo e com caminho central largo.
 const d=R.descriptor(0),mirror=({x,w=1,...o})=>JSON.stringify({...o,w,x:W-x-w}),same=list=>{const all=list.map(o=>JSON.stringify({...o,w:o.w??1,x:o.x}).length&&JSON.stringify({...(({x,w,...r})=>r)(o),w:o.w??1,x:o.x}));for(const o of list)assert(all.includes(mirror(o)),JSON.stringify(o));};
 assert.equal(W%2,1);assert(W*32<=860&&(m.length+A.NORTH)*32<=488);for(const row of m)assert.deepEqual(row,[...row].reverse());same(pieces);same(ornaments);same([carpet,stairs,{x:gate.x,w:gate.w}]);
 assert.equal(d.start.x,W*16);assert(d.start.x===(carpet.x+carpet.w/2)*32&&Math.floor(d.start.y/32)<carpet.y+carpet.h);assert.equal(R.layout.facing,3);
 for(let y=gate.y+1;y<=Math.floor(d.start.y/32);y++)for(let x=gate.x;x<gate.x+gate.w;x++)assert.equal(m[y][x],0,'caminho do início ao portão');
 // Nenhum portal, prêmio ou coluna junto de Lyra, e nada a encobre no início.
 for(const p of pieces){assert.equal(m[p.y][p.x],A.BASE);assert(Math.hypot(p.x*32+16-d.start.x,p.y*32+16-d.start.y)>96);}
 // Fora do mapa é maciço: sem segunda moldura na borda; a face do portão comporta a arte e a verga.
 const layer=A.classify(m,[],{tall:R.layout.tall,endless:true});assert(layer.kind.at(-1).every(k=>k==='void')&&layer.kind.every(r=>r[0]==='void'));
 const face=layer.fronts.find(f=>f.y===gate.y&&f.x0<=gate.x);assert.equal(face.half,8);assert.notDeepEqual(A.classify(m).kind,layer.kind);
}
{ // Por fase mudam só os recursos: cada tema dá um elemento por função e o seu portão.
 const theme=C.get(C.FIRST),{roles,gate:g}=theme.antechamber,K=D.prepare(theme);for(const p of pieces)assert(K.volume.get(roles[p.role]));for(const o of ornaments)assert(K.wall.get(roles[o.role]).min<=o.half);
 assert(theme.flights.carpets[theme.antechamber.carpet]&&theme.flights.stone[theme.antechamber.stone]);assert.deepEqual(g.stages.map(s=>s[1]),[0,1,2,3]);
}
const boot=(seed=3,query='',mode='sync')=>{const c=load(seed,12,false,`bmAdventurePlanning=${mode}&bmAdventureIntro=0&bmAdventureTheme=fortaleza${query}`),s=c.cena1,sounds=[],play=s.assets.play;s.assets.play=function(k,...a){sounds.push(k);return play?.call(this,k,...a);};s.pc.direcao=0;c.BMAdventureMode.start(s);
 return {c,s,sounds,M:c.BMAdventureMode,P:c.BMAdventurePhases,G:c.BMAdventureAntechamberRuntime,V:vm.runInContext('CollisionSystem',c),phase:()=>c.BMAdventureAntechamberRuntime.status(s)?.phase,step(n,dt=1/60){for(let i=0;i<n;i++)s.passo(dt);}};};
const walk=(b,vx,vy,n)=>{for(let i=0;i<n;i++){b.s.pc.vx=vx;b.s.pc.vy=vy;b.V.move(b.s.pc,1/60);}};

{ // Orientação e posição antes do primeiro quadro; planta igual em qualquer semente, identidade ou densidade.
 const a=boot(3),b=boot(42,'&bmAdventureDecorationDensity=high'),off=boot(3,'&bmAdventureDecoration=0'),view=x=>plain([x.P.matrix(x.P.current(x.s)),x.G.source(x.s).plan]);
 assert.deepEqual([a.s.pc.x,a.s.pc.y,a.s.pc.direcao],[R.descriptor().start.x,R.descriptor().start.y,3]);assert.deepEqual(view(a),view(b));assert.deepEqual(view(a),view(off));
 a.step(3);off.step(3);assert.equal(a.s.pc.direcao,3,'parada continua de costas');assert(off.c.BMAdventureDecorationRuntime.current(off.s)?.plan,'vestida mesmo com a decoração procedural desligada');
 for(const x of [a,off])assert(!x.s.spritesE.length&&!x.P.placement(x.s)&&!x.s.estagio.sprites.length,'zona segura');
 // Passear antes da abertura e olhar a sala não consome aleatoriedade da fase.
 const n=vm.runInContext('Math',a.c),old=n.random;let used=0;n.random=()=>{used++;return .5;};a.G.source(a.s);a.G.step(a.s,1/60,true,()=>{});n.random=old;assert.equal(used,0);
}
for(const fps of [30,60,144]){ // Espera, abertura e liberação medidas em tempo, não em quadros.
 const b=boot(),{s}=b,pass=()=>gate.cells.every(({x,y})=>s.map.cells[x][y].tipo===0);let t=0,start=null,open=null;
 while(open===null&&t<4){assert(!pass(),'fechado até o fim da animação');b.step(1,1/fps);t+=1/fps;if(start===null&&b.phase()==='opening'){start=t;assert(b.P.planningStatus(s).state&&b.c.BMAdventurePhases.status(s));}if(b.phase()==='open')open=t;}
 assert(Math.abs(start-R.timing.shown)<=1.5/fps,`${fps}: espera ${start}`);assert(Math.abs(open-start-R.timing.opening)<=1.5/fps,`${fps}: abertura ${open-start}`);assert(pass());b.step(60);assert.equal(b.phase(),'open');assert.equal(b.sounds.filter(k=>k==='door').length,1,'som único');
}
{ // Encostada no portão: não atravessa, não dispara nada; aberto, a travessia leva ao primeiro mapa.
 const b=boot(),{s,M}=b,x=(gate.x+.5)*32+32;Object.assign(s.pc,{x,y:(gate.y+1.6)*32});walk(b,0,-135,60);const stop=s.pc.y;assert(stop>=(gate.y+1)*32,'barrada pelo portão');
 let guard=0;while(b.phase()!=='open'&&guard++<200){s.pc.vx=0;s.pc.vy=-135;b.V.move(s.pc,1/60);b.step(1);assert(!M.transitionActive(s),'nenhuma transição antes da abertura completa');}
 assert.equal(b.phase(),'open');assert(!M.transitionActive(s),'encostar não é entrar');
 // Ombreiras e laterais seguem sólidas.
 Object.assign(s.pc,{x:gate.x*32+16,y:(gate.y+.7)*32});const old=s.pc.x;walk(b,-135,0,30);assert(s.pc.x>=gate.x*32&&s.pc.x<=old);
 Object.assign(s.pc,{x,y:(gate.y+1.6)*32});for(let i=0;i<60&&!M.transitionActive(s);i++){walk(b,0,-135,1);M.stepPhase(s);}assert(M.transitionActive(s),'atravessar entra');
 for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);assert.equal(M.phaseStatus(s).index,1);assert.equal(b.G.status(s),null);assert.equal(b.G.source(s),null,'a sala não acompanha a fase');assert.equal(s._bmAdventure.phaseIndex,0);
 // Reiniciar devolve a sala com portão fechado, som novo e Lyra de costas.
 const first=s.map;s.pc.direcao=1;M.restart(s);assert(s.map!==first);assert.deepEqual([b.phase(),s.pc.direcao,s.pc.x,s.pc.y],['closed',3,R.descriptor().start.x,R.descriptor().start.y]);assert.equal(M.phaseStatus(s).portals[0].open,false);
 b.step(120);assert.equal(b.phase(),'open');assert.equal(b.sounds.filter(k=>k==='door').length,2,'um som por entrada');
 M.returnToSelection(s);assert.equal(b.G.status(s),null,'nada resta fora do modo');
}
{ // Bases das colunas e estátuas são sólidas; o resto do piso, não.
 const b=boot(),{s}=b;for(const p of pieces){Object.assign(s.pc,{x:p.x*32+16,y:(p.y+1.6)*32});walk(b,0,-135,40);assert(s.pc.y>=(p.y+1)*32-.01,p.role);Object.assign(s.pc,{x:(p.x+1.6)*32,y:p.y*32+16});walk(b,0,135,10);assert(s.pc.y>p.y*32+16+20,'passa ao lado');}
}
{ // Máquina de estados isolada: planejamento lento, tempo já decorrido, pausa, falha e nova tentativa.
 const G=boot().G,scene=()=>{const cells=R.matrix()[0].map((_,x)=>m.map(r=>({tipo:r[x]}))),played=[];return {played,_bmMode:'adventure',_bmAdventure:{preparationFlow:true,roomId:'phase-preparation',phaseIndex:0,mapIndex:-1},map:{cells},pc:{x:400,y:336},assets:{play:k=>played.push(k)}};},run=(s,n,pending,prepare=()=>{})=>{for(let i=0;i<n;i++)G.step(s,1/60,pending,prepare);};
 let s=scene(),calls=0;run(s,600,true,()=>calls++);assert.equal(G.status(s).phase,'closed');assert.equal(calls,0,'nada é preparado enquanto o planejamento corre');run(s,1,false,()=>calls++);assert.equal(G.status(s).phase,'opening','sem espera extra');assert.equal(calls,1);
 run(s,200,false,()=>calls++);assert.equal(calls,1);assert.deepEqual(s.played,['door']);
 s=scene();for(let i=0;i<500;i++)G.step(s,0,false,()=>{});assert.equal(G.status(s).phase,'closed','tempo parado não conta');G.step(s,NaN,false,()=>{});G.step(s,60,false,()=>{});assert(G.status(s).shown<=.1,'salto de relógio limitado');
 // Uma falha mantém o portão fechado e tocá-lo tenta de novo, sem repetir a cada quadro.
 const error=console.error;console.error=()=>{};s=scene();let tries=0;const fail=()=>{tries++;throw Error('sem plano');};try{run(s,300,false,fail);assert.deepEqual([tries,G.status(s).phase,G.status(s).error],[1,'closed','sem plano']);assert.equal(s.played.length,0);s.pc.y=(gate.y+1.3)*32;run(s,100,false,fail);assert.equal(tries,2);s.pc.y=336;run(s,5,false,fail);s.pc.y=(gate.y+1.3)*32;run(s,1,false);}finally{console.error=error;}
 assert.deepEqual([G.status(s).phase,G.status(s).error],['opening',null]);
 // Sem som disponível o portão funciona; uma fase sem tema próprio usa a mesma sala.
 s=scene();s.assets.play=()=>{throw Error('sem áudio');};const warn=console.warn;console.warn=()=>{};try{run(s,120,false);}finally{console.warn=warn;}assert.equal(G.status(s).phase,'open');s=scene();s._bmAdventure.phaseIndex=1;assert(G.source(s)?.plan.items.length);
}
{ // O Tradicional não conhece a sala.
 const G=boot().G,s={_bmMode:'dungeon',stageIndex:3};assert.deepEqual([G.room(s),G.source(s),G.status(s)],[null,null,null]);
}
console.log('OK antechamber');
