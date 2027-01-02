'use strict';
// 15N.2: os inimigos de cada mapa são os da fase, e cada um está onde pode ser enfrentado. node enemy-certificate.test.js [trecho do nome]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..'),at=p=>require(path.join(root,p));
// after: o que fazer depois de carregar cada módulo.
const context=(after=()=>{})=>{const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}}),run=f=>{vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});after(c,f);};
c.importScripts=(...urls)=>{for(const u of urls)run(path.posix.normalize('model/'+u.split('?')[0]));};run('model/AdventurePlanningWorker.js');return c;},c=context();
const config=(seed,difficulty,theme='cavernas')=>({seed:`${seed}:fase:2:${theme}`,phase:1,theme,requested:theme,difficulty,budgetMode:'tactical',graphMode:'procedural',explicit:null,preparationFlow:true,placementMode:null,identityMode:null,legacyPortals:false,legacySpawnAnchors:false,legacySpatialAnchors:false,sokoban:false,mirrorLevel:null,mimicLevel:null,maze:false,passage:false,spike:null,natural:true,naturalFamilies:true,naturalLevel:0,empty:false,body:{w:12,h:12,standardSpd:135,collisionBox:{w:12,h:12},hurtBox:{w:12,h:12}},skeletonMode:null,variantBudgetMode:null,puzzleBudget:difficulty>=3?3:2,jointMode:'functional',...(theme==='fortaleza'?{volumes:'medium'}:{})});
const js=t=>vm.runInContext(t,c),MAKE=`globalThis.make=()=>{const P=BMAdventurePlanningProtocol;globalThis.cfg=P.configuration(JSON.parse(input));globalThis.last=P.copy(BMAdventurePhasePuzzles.planPhase(cfg,BMAdventurePuzzleNative.dependencies()));P.validatePackage(last,cfg,1);return JSON.stringify(last);};
 globalThis.forge=edit=>{const q=structuredClone(last);edit(q);try{BMAdventurePlanningProtocol.validatePackage(q,cfg,1);return null;}catch(e){return e.message;}};`;js(MAKE);
const plans=new Map(),plan=(seed,d)=>{c.input=JSON.stringify(config(seed,d));const text=js('make()');plans.set(seed,text);return JSON.parse(text);};
const B=at('model/AdventureEnemyBudget'),I=at('model/AdventurePhaseInputs'),Cat=at('model/AdventureEnemyCatalog'),E=at('model/AdventureEnemyCertificate');
const grid=(w,h,walls=[])=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>!x||!y||x===w-1||y===h-1||walls.some(([a,b])=>a===x&&b===y)?6:0));
// Um mapa só, montado à mão: portal à esquerda; a parede da coluna 10 existe quando pedida.
const column=[1,2,3,4,5,6,7,8,9,10].map(y=>[10,y]);
const scene=(list,{walls=[],rooms=[],extra={},placement={}}={})=>{const g=grid(20,12,walls),m={mapId:1,descriptor:{portals:[{target:0,x:1,y:5}],start:{x:48,y:176}},matrix:g,permanentMatrix:g,placement:{enemies:list.map((e,slot)=>({slot,...e})),rewards:[],...placement},encounter:null};
 return [{graph:{entry:0,exit:2,nodes:[0,1,2].map(id=>({id})),edges:[{a:0,b:1},{a:1,b:2}]},maps:[m],puzzles:{registry:{entries:rooms}},...extra},m];};
const said=(...a)=>E.places(...scene(...a)).map(e=>e.id),ogro=(x,y)=>({kind:'ogro',x,y});
const sections={
 'encontro: a fase é obrigatória e decide espécies e atributos'(){
  const map={seed:'s',id:'phase-2-map-3',role:'main',size:'large',difficulty:5,mode:'tactical'};assert.throws(()=>B.encounter(map),/sem fase/);assert.equal(B.encounter({...map,mode:'fixed'}),null);
  const ask=phase=>I.optionsFor(I.placementConfig({seed:'s',phase,budgetMode:'tactical',difficulty:5}))({descriptorId:'phase-2-map-3',role:'main',size:'large'}).encounter;assert.throws(()=>ask(undefined),/sem fase/);
  assert.deepEqual(ask(1),B.encounter({...map,phase:1}));assert.equal(ask(1).budget,ask(0).budget+2);assert(ask(0).roster.every(e=>!e.phase)&&ask(1).roster.every(e=>e.phase===1));
  const kinds=phase=>new Set(Array.from({length:120},(_,i)=>B.encounter({...map,phase,id:'m'+i}).roster.map(e=>e.kind)).flat());assert(!kinds(0).has('slime')&&kinds(1).has('slime'));
  for(const k of ['ogro','slime','escudeiro']){const a=Cat.stats(k,5,0),b=Cat.stats(k,5,1);assert.equal(b.damage,Math.round(a.damage*1.35));assert.equal(b.hp,k==='escudeiro'?1:Math.round(a.hp*1.35));}
  const o=Cat.stats('ogro',5,1);assert.deepEqual([o.hp,o.defense,o.damage,o.xp],[217,26,50,86]);},
 // Sokoban, espelhos, espinhos, barreiras N2, segundo puzzle e mapas comuns; slimes em ambos.
 'todo mapa da F2 tem os inimigos da F2'(){const families=new Set();
  for(const [seed,d] of [[59,5],[79,5]]){const p=plan(seed,d);for(const e of p.puzzles.registry.entries)families.add(e.family+e.level);assert(p.morePuzzles.some(x=>x.step==='second'));let slimes=0;
   for(const m of p.maps){const n=p.graph.nodes.find(n=>n.id===m.mapId),want=B.encounter({seed:p.seed,id:m.descriptor.id,role:n.role,size:n.size==='entry'?'compact':n.size,difficulty:d,phase:1,mode:'tactical'});
    assert.equal(m.placement.budget.target,want.budget,`seed ${seed} mapa ${m.mapId}`);for(const e of m.encounter.enemies){const s=Cat.stats(e.kind,d,1);assert.deepEqual([e.phase,e.hp,e.defense,e.damage,e.xp],[1,s.hp,s.defense,s.damage,s.xp]);slimes+=e.kind==='slime';}}
   assert(slimes>0);for(const d of p.variantDeployment.deployments)assert(p.maps.find(m=>m.mapId===d.mapId).encounter.enemies.some(e=>e.slot===d.slot&&e.variantId===d.variantId));}
  for(const f of ['sokoban2','spikes1','barriers2','barriers-passage2'])assert(families.has(f),f);},
 'barreiras: 0, 1, 2 e 2 inimigos internos'(){plan(59,5);const p=JSON.parse(plans.get(59)),b=p.puzzles.registry.entries.find(e=>e.family==='barriers'),r=b.plan.rect,m=p.maps.find(m=>m.mapId===b.mapId),inside=m.encounter.enemies.filter(e=>e.x>=r.x&&e.x<r.x+r.w&&e.y>=r.y&&e.y<r.y+r.h);assert.equal(b.level,2);assert.equal(inside.length,1);
  for(const level of [1,2,3,4]){const room={family:'barriers',level,mapId:1,plan:{rect:{x:8,y:3,w:8,h:6},layout:{walls:[],barriers:[],switches:[],terminals:[]}}},all=[ogro(10,4),ogro(13,6)],n=[0,1,2,2][level-1];
   assert.deepEqual(said(all.slice(0,n),{rooms:[room]}),[]);if(n)assert.deepEqual(said(all.slice(0,n-1),{rooms:[room]}),['puzzle-enemies']);else assert(said(all.slice(0,1),{rooms:[room]}).includes('puzzle'));}},
 'pacote adulterado: recusado antes de qualquer cena'(){plan(59,5);
  const map='const m=q.maps.find(m=>m.encounter.enemies.length>2&&!m.descriptor.puzzleGeometry),e=m.encounter.enemies,p=m.placement.enemies,both=f=>{f(e);f(p);};',tests={
   'dois na mesma célula':`${map}both(l=>{l[1].x=l[0].x;l[1].y=l[0].y;})`,'sobre um portal':`${map}both(l=>{l[0].x=m.descriptor.portals[0].x;l[0].y=m.descriptor.portals[0].y;})`,
   'espécie inexistente':`${map}both(l=>{l[0].kind='dragao';})`,'orçamento 999':`${map}m.encounter.budget.target=999;m.placement.budget.target=999`,'orçamento só do encontro':`${map}m.encounter.budget.target=999`,
   'atributos da F1':`${map}both(l=>{const a=BMAdventureEnemyCatalog.stats(l[0].kind,5,0);Object.assign(l[0],a);delete l[0].phase;})`,'XP':`${map}both(l=>{l[0].xp+=1;})`,'outra dificuldade':`${map}both(l=>{l[0].difficulty=1;})`,
   'inimigo a menos':`${map}both(l=>{l.pop();})`,'slot repetido':`${map}both(l=>{l[1].slot=l[0].slot;})`,'variante sem plano':"const m=q.maps.find(m=>!q.variantDeployment.deployments.some(d=>d.mapId===m.mapId)&&m.encounter.enemies.length);m.encounter.enemies[0].variantId=m.encounter.enemies[0].kind+'-x'",
   'variante trocada':"const d=q.variantDeployment.deployments[0],e=q.maps.find(m=>m.mapId===d.mapId).encounter.enemies.find(e=>e.slot===d.slot);e.variantClassification='common'",'variante retirada':"const d=q.variantDeployment.deployments[0],e=q.maps.find(m=>m.mapId===d.mapId).encounter.enemies.find(e=>e.slot===d.slot);delete e.variantId;delete e.variantClassification;delete e.variantEncounterId",
   'fase do pacote':'q.phaseId=0'};
  for(const [name,edit] of Object.entries(tests))assert(js(`forge(q=>{${edit}})`),name);
  for(const [name,why] of [['dois na mesma célula','enemy '],['sobre um portal','arrival '],['espécie inexistente','roster '],['orçamento 999','budget '],['atributos da F1','roster ']])assert.match(js(`forge(q=>{${tests[name]}})`),new RegExp('enemy certificate: .*'+why),name);
  assert(js('(()=>{try{BMAdventurePlanningProtocol.validatePackage(last,{...cfg,difficulty:4},1)}catch(e){return e.message}})()'),'dificuldade da configuração');assert.equal(js('forge(q=>{})'),null);},
 'lugar: parede, corpo, vizinhos, chegada, puzzle, arena e interativos'(){
  assert.deepEqual(said([ogro(6,5),ogro(12,5)]),[]);assert.deepEqual(said([ogro(0,5)]),['wall']);assert.deepEqual(said([ogro(30,5)]),['outside-map']);assert.deepEqual(said([ogro(6,5),ogro(6,5)]),['enemy','enemy']);assert.deepEqual(said([ogro(6,5),ogro(7,5)]),['enemy','enemy']);assert.deepEqual(said([ogro(2,5)]),['arrival']);
  // Só quem pede espaço em volta precisa dele.
  assert.deepEqual(said([{kind:'escudeiro',x:12,y:1}]),['body']);assert.deepEqual(said([{kind:'morcego',x:12,y:1}]),[]);assert.deepEqual(said([{kind:'slime',x:12,y:1}]),[]);
  const maze={family:'maze',level:1,mapId:1,plan:{rect:{x:12,y:3,w:4,h:4}}};assert.deepEqual(said([ogro(13,4)],{rooms:[maze]}),['puzzle']);assert.deepEqual(said([ogro(11,4)],{rooms:[maze]}),['puzzle']);assert.deepEqual(said([ogro(9,4)],{rooms:[maze]}),[]);
  const spikes={family:'spikes',level:1,mapId:1,plan:{rect:{x:12,y:3,w:4,h:4},placementContract:{enemyExcludedCells:[{x:13,y:4}]}}};assert.deepEqual(said([ogro(13,4)],{rooms:[spikes]}),['puzzle']);assert.deepEqual(said([ogro(14,5)],{rooms:[spikes]}),[]);
  assert.deepEqual(said([ogro(13,4)],{extra:{arena:{mapId:1,rect:{x:12,y:3,w:4,h:4}}}}),['arena']);assert.deepEqual(said([ogro(13,4)],{extra:{arena:{mapId:1,natural:true,cells:[{x:13,y:4}],gates:[]}}}),['arena']);
  assert.deepEqual(said([ogro(13,4)],{placement:{rewards:[{x:13,y:4,kind:'heart'}]}}),['interactive']);assert.deepEqual(said([ogro(13,4)],{extra:{keyDoor:{status:'planned',door:{keyMap:1,keyCell:{x:13,y:4},mountMap:0,doorCell:{x:2,y:2},edge:'1:2'}}}}),['interactive']);},
 'acesso: isolado é defeito, atrás de um obstáculo justo não'(){
  const lava=(boots,cells=column.slice(4,6).map(([x,y])=>({x,y})))=>({environment:{status:'planned',plan:{terrains:[{id:'t',mapId:1,cells}],boots}}}),walls=column.filter(([,y])=>y!==5&&y!==6);
  assert.deepEqual(said([ogro(15,5)],{walls:column}),['unreachable']);assert.deepEqual(said([ogro(15,5)],{walls}),[]);assert.deepEqual(said([ogro(10,5)],{walls,extra:lava({mapId:0,x:3,y:3})}),['terrain']);
  assert.deepEqual(said([ogro(15,5)],{walls,extra:lava({mapId:0,x:3,y:3})}),[],'botas num mapa que vem antes');assert.deepEqual(said([ogro(15,5)],{walls,extra:lava({mapId:1,x:3,y:3})}),[],'botas deste lado');
  assert.deepEqual(said([ogro(15,5)],{walls,extra:lava({mapId:1,x:17,y:8})}),['unreachable'],'botas do outro lado da própria lava');assert.deepEqual(said([ogro(15,5)],{walls,extra:lava({mapId:2,x:3,y:3})}),['unreachable'],'botas só depois deste mapa');assert.deepEqual(said([ogro(15,5)],{walls,extra:lava(null)}),['unreachable']);
  // A alavanca fecha um vão por posição: basta que uma delas dê passagem.
  const lever={lever:{status:'planned',local:{mapId:1,plan:{lever:{x:5,y:9},groups:[{cells:[{x:10,y:5}]},{cells:[{x:10,y:2}]}]}}}},two=column.filter(([,y])=>y!==5&&y!==2);assert.deepEqual(said([ogro(15,5)],{walls:two,extra:lever}),[]);assert.deepEqual(said([ogro(10,5)],{walls:two,extra:lever}),['terrain']);},
 'reparo: mesma espécie, na célula válida mais próxima, ou recusa'(){
  const maze={family:'maze',level:1,mapId:1,plan:{rect:{x:12,y:3,w:4,h:4}}},[p,m]=scene([ogro(13,4),{kind:'morcego',x:6,y:8}],{rooms:[maze]});m.encounter={enemies:m.placement.enemies.map((e,i)=>i?e:{...e,variantId:'ogro-impacto'}),rewards:[],budget:null};
  const done=E.settle(p,m);assert.deepEqual(E.places(p,done),[]);assert.deepEqual(done.encounter.enemies.map(e=>[e.slot,e.kind,e.variantId]),[[0,'ogro','ogro-impacto'],[1,'morcego',undefined]]);assert.deepEqual(done.encounter.enemies.map(e=>[e.x,e.y]),done.placement.enemies.map(e=>[e.x,e.y]));assert.deepEqual([done.placement.enemies[1].x,done.placement.enemies[1].y],[6,8],'os outros ficam');assert.deepEqual(E.settle(p,m),done);
  const [q,n]=scene([ogro(6,5)]);assert.equal(E.settle(q,n),n,'nada a mudar');const [r,o]=scene([ogro(13,4)],{rooms:[{...maze,plan:{rect:{x:2,y:2,w:16,h:8}}}]});assert.equal(E.settle(r,o),null,'sem lugar');},
 // Um defeito de colocação durante o planejamento: o inimigo estragado volta a um lugar válido, no mesmo mapa e com o mesmo papel, e o pacote passa inteiro.
 'defeito no planejamento: reparado antes do pacote'(){
  const spoil=(c,f)=>{if(f.endsWith('/AdventureContentPlacement.js'))vm.runInContext(`{const own=BMAdventureContentPlacement;globalThis.BMAdventureContentPlacement={...own,plan(m,o){const p=own.plan(m,o);if(globalThis.mode!=='spoil'||!p.enemies.length||o.role!=='optional')return p;const q=o.sources.portals[0];globalThis.spoiled++;return Object.freeze({...p,enemies:Object.freeze(p.enemies.map((e,i)=>i?e:Object.freeze({...e,x:q.x,y:q.y})))});}};}`,c);};
  const d=context(spoil);d.input=JSON.stringify(config(17,3,'fortaleza'));vm.runInContext(MAKE+"globalThis.mode='spoil';globalThis.spoiled=0;",d);const p=JSON.parse(vm.runInContext('make()',d));assert(vm.runInContext('spoiled',d)>0);
  for(const m of p.maps)for(const e of m.encounter.enemies){assert(!m.descriptor.portals.some(q=>q.x===e.x&&q.y===e.y));assert(m.placement.budget.roster.some(r=>r.slot===e.slot&&r.kind===e.kind));}},
};
const only=process.argv[2];let n=0;for(const [name,f] of Object.entries(sections))if(!only||name.includes(only)){f();n++;console.log('ok',name);}assert(n,'nenhum trecho');
