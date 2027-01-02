'use strict';
// 15N.1: o mínimo de puzzles como condição da fase, o mapa compartilhado e o segundo puzzle. node puzzle-sharing.test.js [trecho do nome]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..'),at=p=>require(path.join(root,p));
const c=vm.createContext({console,URLSearchParams,structuredClone,performance,postMessage(){},onmessage:null,crypto:globalThis.crypto,TextEncoder,location:{search:''}}),run=f=>vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),c,{filename:f});
c.importScripts=(...urls)=>{for(const u of urls)run(path.posix.normalize('model/'+u.split('?')[0]));};run('model/AdventurePlanningWorker.js');
const config=(seed,theme,difficulty)=>({seed:`${seed}:fase:2:${theme}`,phase:1,theme,requested:theme,difficulty,budgetMode:'tactical',graphMode:'procedural',explicit:null,preparationFlow:true,placementMode:null,identityMode:null,legacyPortals:false,legacySpawnAnchors:false,legacySpatialAnchors:false,sokoban:false,mirrorLevel:null,mimicLevel:null,maze:false,passage:false,spike:null,natural:true,naturalFamilies:true,naturalLevel:0,empty:false,body:{w:12,h:12,standardSpd:135,collisionBox:{w:12,h:12},hurtBox:{w:12,h:12}},skeletonMode:null,variantBudgetMode:null,puzzleBudget:difficulty>=3?3:2,jointMode:'functional',...(theme==='fortaleza'?{volumes:'medium'}:{})});
vm.runInContext(`globalThis.make=()=>{const P=BMAdventurePlanningProtocol,cfg=P.configuration(JSON.parse(input)),p=BMAdventurePhasePuzzles.planPhase(cfg,BMAdventurePuzzleNative.dependencies()),copy=P.copy(p);P.validatePackage(copy,cfg,1);globalThis.last=copy;globalThis.cfg=cfg;return JSON.stringify(p);};
 // O que o protocolo diz de um pacote adulterado.
 globalThis.forge=edit=>{const q=structuredClone(last);edit(q);try{BMAdventurePlanningProtocol.validatePackage(q,cfg,1);return null;}catch(e){return e.message;}};`,c);
const plan=(seed,theme='cavernas',d=1+seed%5)=>{c.input=JSON.stringify(config(seed,theme,d));return vm.runInContext('make()',c,{timeout:90000});},js=t=>vm.runInContext(t,c);
const entries=p=>[...p.puzzles.registry.entries,...[p.extraPuzzle,...p.morePuzzles].flatMap(x=>x?.entry?[x.entry]:[])],on=(p,id)=>entries(p).filter(e=>e.mapId===id),used=p=>p.morePuzzles.filter(x=>x.step);
const S=at('model/AdventurePuzzleSharing'),C=at('model/AdventureCampaign');
// O que vale em toda F2: o mínimo, um ou dois por mapa, e os lugares exclusivos.
function rules(p,d){const all=entries(p),min=C.puzzleMinimum(1,d),maps=[...new Set(all.map(e=>e.mapId))];assert(all.length>=min,`mínimo ${all.length} de ${min}`);
 assert(!all.some(e=>e.mapId===p.graph.entry||e.mapId===p.graph.exit||e.mapId===p.arena?.mapId),'primeiro mapa, saída e arena livres');
 for(const id of maps){const l=on(p,id);assert(l.length<=2);assert(l.filter(e=>/passage/.test(e.family)).length<=1);assert.equal(new Set(l.map(e=>S.fieldOf(e.family))).size,l.length);
  if(l.length===2){assert(used(p).some(x=>x.step==='second'&&x.entry.mapId===id));const [a,b]=l.map(e=>e.plan.rect),gap=Math.max(a.x-b.x-b.w,b.x-a.x-a.w,a.y-b.y-b.h,b.y-a.y-a.h);assert(gap>=S.GAP,'afastados '+gap);}}
 for(const x of used(p)){const m=p.maps.find(m=>m.mapId===x.entry.mapId),r=x.entry.plan.rect;for(const q of [...m.variantBudget?.enemies??m.placement.enemies,...m.placement.rewards])assert(q.x<r.x-1||q.x>r.x+r.w||q.y<r.y-1||q.y>r.y+r.h,'conteúdo fora do puzzle');}
 return p;}
const kinds=(p,id)=>{const o=[],e=p.environment?.plan;for(const d of p.keyDoor?.status==='planned'?p.keyDoor.doors??[p.keyDoor.door]:[]){if(d.keyMap===id)o.push('chave');if(d.mountMap===id)o.push('porta');if(d.targetMap===id)o.push('destino');}if(e?.terrains?.some(t=>t.mapId===id))o.push('lava');if(e?.boots?.mapId===id)o.push('botas');return o;};
const sections={
 // seed, tema, passo, família, o que já havia no mapa
 'compartilhado: porta, destino, lava e botas'(){for(const [seed,theme,family,held] of [[28,'cavernas','mimic','porta'],[13,'cavernas','sokoban','destino'],[33,'cavernas','projectiles','lava']]){const p=rules(JSON.parse(plan(seed,theme)),1+seed%5),[x]=used(p);
   assert.equal(x.step,'shared');assert.equal(x.entry.family,family);assert(kinds(p,x.entry.mapId).includes(held),held);assert.equal(on(p,x.entry.mapId).length,1);}},
 'espinhos num mapa compartilhado'(){const p=rules(JSON.parse(plan(27)),3),x=used(p).find(x=>x.entry.family==='spikes');assert(x);assert(p.maps.find(m=>m.mapId===x.entry.mapId).descriptor.spikeGeometry.placement===null);},
 'dois cantos no mesmo mapa'(){const p=rules(JSON.parse(plan(59)),5),[x]=used(p);assert.equal(x.step,'second');assert.deepEqual(on(p,x.entry.mapId).map(e=>e.family).sort(),['mirrors','sokoban']);
  // Uma recompensa para cada um, no mesmo registro e sem repetir.
  const ids=entries(p).map(e=>e.id);assert.equal(new Set(ids).size,ids.length);
  const tests={'puzzle minimum|more puzzles':'q=>{q.morePuzzles=q.morePuzzles.filter(x=>!x.step)}','more puzzles|shared puzzle':"q=>{const x=q.morePuzzles.at(-1);x.step='shared'}",'.':'q=>{const e=q.morePuzzles.at(-1).entry;e.mapId=q.arena?.mapId??q.graph.entry}','shared puzzle certificate':"q=>{const m=q.maps.find(m=>m.mapId===q.morePuzzles.at(-1).entry.mapId);m.placement={...m.placement,enemies:m.placement.enemies.map((e,i)=>i?e:{...e,x:e.x+1})}}"};
  for(const [why,edit] of Object.entries(tests)){const said=js(`forge(${edit})`);assert(said&&(/^\.+$/.test(why)||new RegExp(why).test(said)),edit+' -> '+said);}},
 'passagem e canto; nunca duas passagens'(){const p=rules(JSON.parse(plan(49)),5),[x]=used(p),l=on(p,x.entry.mapId);assert(l.some(e=>e.family==='maze-passage')&&l.some(e=>!/passage/.test(e.family)));
  assert.equal(js(`BMAdventurePuzzleSharing.certify({...last,morePuzzles:last.morePuzzles.filter(x=>!x.step)},last.maps.find(m=>m.mapId===${x.entry.mapId}),{...last.morePuzzles.at(-1).entry,family:'abyss-passage'},'second')`),'host');},
 'chave com segundo puzzle, e repetição igual'(){const text=plan(8),p=rules(JSON.parse(text),4),[a,b]=used(p);assert.deepEqual([a.step,b.step],['shared','second']);assert(kinds(p,b.entry.mapId).includes('chave'));assert.equal(plan(8),text,'determinístico');},
 'redistribuição dos elementos'(){const p=rules(JSON.parse(plan(67)),3);assert.equal(p.joint.skip,1);assert(!p.recovery);assert(js('forge(q=>{q.joint.skip=2})'));assert(js('forge(q=>{delete q.joint.skip})'));assert(js('forge(q=>{q.joint.skip=3})'));},
 'recuperação com outra seed derivada'(){const p=rules(JSON.parse(plan(23)),4);assert.equal(p.recovery.attempt,1);assert.match(p.recovery.causes[0],/Mínimo de puzzles não atendido: 3 de 5/);},
 'sem como cumprir: recusa explícita'(){js('globalThis.K=BMAdventureCampaign;globalThis.BMAdventureCampaign={...K,puzzleMinimum:()=>12};globalThis.RR=BMAdventurePlanningRecovery;globalThis.BMAdventurePlanningRecovery={...RR,plan:(cfg,once)=>RR.plan(cfg,a=>{if(globalThis.said)throw said;try{return once(a)}catch(e){globalThis.said=e;throw e}})};');
  try{assert.throws(()=>plan(73),e=>/^Fase recusada em todas as tentativas \(4\): Mínimo de puzzles não atendido: \d+ de 12 em 7 mapas \(.*shared.*second.*\), seed 73:fase:2:cavernas/.test(e.message));assert(js('BMAdventurePlanningRecovery.exhausted(said.message)===false&&said.planRefusal'));}finally{js('globalThis.BMAdventureCampaign=K;globalThis.BMAdventurePlanningRecovery=RR;');}},
 'lugares: sem espaço, em conflito, e a alavanca'(){const T=at('model/AdventurePhaseTopology'),W=20,H=14,grid=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>x&&y&&x<W-1&&y<H-1?0:6));
  const map=(id,extra={})=>({mapId:id,matrix:grid,permanentMatrix:grid,placement:{enemies:[{kind:'ogro',slot:0,x:4,y:4}],rewards:[]},descriptor:{portals:[{target:0,x:10,y:12}],spatial:{anchors:[]},...extra}});
  const pkg={graph:{entry:0,exit:4},arena:{mapId:3},puzzles:{registry:{entries:[{mapId:2,family:'sokoban',plan:{rect:{x:13,y:1,w:6,h:6}}}]}},morePuzzles:[],maps:[map(0),map(1),map(2,{puzzleGeometry:{}}),map(3),map(4)],keyDoor:{status:'planned',door:{keyMap:1,keyCell:{x:16,y:10},mountMap:0,doorCell:{x:9,y:1},targetMap:4}}};
  assert(T.obstacleMaps(pkg).has(1)&&T.obstacleMaps(pkg).has(4));assert.deepEqual(S.hosts(pkg,'shared').map(m=>m.mapId),[1]);assert.deepEqual(S.hosts(pkg,'second').map(m=>m.mapId),[2]);
  const q=(x,y,w,h,o)=>({rect:{x,y,w,h},door:{outside:o}}),one=S.survey(pkg,pkg.maps[1]),two=S.survey(pkg,pkg.maps[2]);
  assert.equal(one(q(2,2,5,5,{x:8,y:4})).size,1,'o inimigo do lugar sai dele');assert.equal(one(q(14,8,4,4,{x:12,y:9})),null,'sobre a chave');assert.equal(one(q(2,2,16,9,{x:10,y:12})),null,'sem espaço');
  assert.equal(two(q(9,2,3,3,{x:7,y:3})),null,'junto do outro puzzle');assert(two(q(2,7,4,4,{x:7,y:9})),'longe dele');
  // Espinhos: um campo sem porta, que nenhum caminho pode precisar cruzar.
  const narrow=grid.map((r,y)=>r.map((v,x)=>y===7&&(x<6||x>10)?6:v)),field=(x,y)=>({rect:{x,y,w:5,h:5}}),tight=S.survey({...pkg,maps:[{...pkg.maps[1],matrix:narrow,permanentMatrix:narrow}]},{...pkg.maps[1],matrix:narrow,permanentMatrix:narrow});assert(one(field(2,5)));assert.equal(tight(field(6,5)),null,'fecharia a única passagem');assert.equal(one(field(13,7)),null,'sobre a chave');
  assert(S.fits(pkg.maps[1],'barriers',1)&&!S.fits(pkg.maps[1],'barriers',2)&&!S.fits(pkg.maps[2],'sokoban',1));
  // A alavanca fecha um vão por posição: o lugar tem de servir nas duas.
  const wall=grid.map((r,y)=>r.map((v,x)=>y===7&&x!==4&&x!==15?6:v)),m={...map(1),matrix:wall,permanentMatrix:wall},L={...pkg,maps:[m],lever:{status:'planned',local:{mapId:1,plan:{lever:{x:10,y:10},groups:[{target:0,radius:1,cells:[{x:4,y:7}]},{target:9,radius:1,cells:[{x:15,y:7}]}]}}}},v=S.survey(L,m);
  assert.equal(v(q(13,2,5,4,{x:11,y:3})),null,'cortaria o caminho do vão que resta');assert(v(q(8,2,4,3,{x:6,y:3})),'não corta nenhum');assert.equal(v(q(9,9,3,2,{x:7,y:9})),null,'sobre a alavanca');},
 'isolamento: duas regiões, cada uma com a sua porta'(){const I=at('model/AdventurePuzzleCombatIsolation'),map={SIZE:32},s={_bmAdventure:{},map,pc:{x:0,y:0,vidas:9},spritesE:[],spritesT:[],toRemove:[]},go=(x,y)=>{s.pc.x=x*32+16;s.pc.y=y*32+16;};
  I.register(map,{rect:{x:2,y:2,w:4,h:4},door:{x:6,y:3},outside:{x:7,y:3}});const alone=I.regionForMap(map);I.register(map,{rect:{x:12,y:2,w:4,h:4},door:{x:11,y:3},outside:{x:10,y:3},kind:'mimic'});
  go(3,3);assert(I.inside(s)&&I.region(s)===alone&&I.blocksMagic(s));go(13,3);assert(I.inside(s)&&I.region(s).kind==='mimic'&&!I.blocksMagic(s));go(8,3);assert(!I.inside(s)&&I.region(s)===null&&!I.blocksMagic(s));assert(I.blockedCell(s,6,3)&&I.blockedCell(s,11,3)&&!I.blockedCell(s,8,3));
  assert.equal(I.regionForMap(map),I.regionForMap(map));I.complete(map,'sokoban');go(3,3);assert(!I.inside(s));go(13,3);assert(I.inside(s));I.complete(map,'mimic');assert.equal(I.regionForMap(map),null);},
};
const only=process.argv[2];let n=0;for(const [name,f] of Object.entries(sections))if(!only||name.includes(only)){f();n++;console.log('ok',name);}assert(n,'nenhum trecho');
