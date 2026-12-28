'use strict';
// 15I.1 — núcleo HSWFC (hierarquia, propagação, colapso, contradições) e catálogo da decoração.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../../model/AdventureDecorationSolver'),C=require('../../model/AdventureDecorationCatalog'),Plan=require('../../model/AdventureDecorationPlan');
const D={n:'s',e:'w',s:'n',w:'e'},line=n=>Array.from({length:n},(_,i)=>[...(i?[[3,i-1]]:[]),...(i<n-1?[[1,i+1]]:[])]);
const grid=(w,h)=>Array.from({length:w*h},(_,i)=>{const x=i%w,y=i/w|0;return [[0,-1],[1,0],[0,1],[-1,0]].flatMap(([a,b],d)=>x+a>=0&&y+b>=0&&x+a<w&&y+b<h?[[d,(y+b)*w+x+a]]:[]);});
const all=(k,n)=>Array.from({length:n},()=>k.tiles.map(t=>t.id));

{ // Hierarquia: um DAG com dois pais; a regra escrita na categoria alcança as folhas herdadas.
 const k=S.compile({taxonomy:{root:{empty:1,plant:1,stone:1},plant:{ivy:1},stone:{wall:1},wild:{plant:1}},tiles:[{id:'empty'},{id:'ivy',parents:{}},{id:'wall',parents:{}},{id:'mossy',parents:{plant:1,stone:1}}],directions:D,rules:[{deny:['wild','wall'],dirs:['e']}]});
 assert.deepEqual(k.leavesOf('plant').sort(),['ivy','mossy']);assert.deepEqual(k.leavesOf('stone').sort(),['mossy','wall']);
 for(const t of ['ivy','mossy']){assert(!k.compatible('e',t,'wall'),t+': regra herdada');assert(!k.compatible('w','wall',t),'simetria da direção oposta');assert(k.compatible('w',t,'wall'),'regra é direcional');assert(k.compatible('n',t,'wall'));}
 // Célula pintada com categoria abstrata só pode terminar em um descendente dela.
 for(let s=0;s<30;s++){const r=S.solve(k,{count:4,links:line(4)},{domains:all(k,4),painted:[null,'plant',null,'stone'],seed:s});assert(k.leavesOf('plant').includes(r.tiles[1]));assert(k.leavesOf('stone').includes(r.tiles[3]));assert.deepEqual(S.violations(k,{links:line(4)},r.tiles),[]);}
 const base={tiles:[{id:'empty'},{id:'a',parents:{root:1}}],directions:D};
 assert.throws(()=>S.compile({...base,taxonomy:{root:{x:1},x:{y:1},y:{x:1}}}),/ciclo/);
 assert.throws(()=>S.compile({...base,taxonomy:{root:{nada:1}}}),/inexistente/);
 assert.throws(()=>S.compile({...base,taxonomy:{root:{}},rules:[{deny:['a','nada']}]}),/inexistente/);
}

// Cadeia a→b→c→d: fixar a primeira célula decide as distantes só por propagação.
const chain=S.compile({taxonomy:{root:{a:1,b:1,c:1,d:1}},tiles:['a','b','c','d'].map((id,i)=>({id,sockets:{w:[i?'k'+i:'x'],e:['k'+(i+1)]}})),directions:D,empty:'a'});
{
 const r=S.solve(chain,{count:4,links:line(4)},{domains:[['a'],...Array(3).fill(['a','b','c','d'])],seed:1});
 assert.deepEqual(r.tiles,['a','b','c','d']);assert.equal(r.metrics.collapses,0,'nenhuma escolha: tudo veio da propagação');assert(r.metrics.eliminations>=9);
 // Contradição inevitável: termina, devolve vazio e informa o grupo que falhou.
 const bad=S.solve(chain,{count:2,links:line(2)},{domains:[['a'],['c']],seed:1});assert.deepEqual(bad.tiles,['a','a']);assert.equal(bad.failed.length,1);assert(bad.metrics.contradictions>0&&bad.metrics.fallbacks>0);
}
{ // Três cores em grade com cantos fixos: escolhas locais forçam as seguintes e às vezes exigem retrocesso.
 const colours=['r','g','b'],k=S.compile({taxonomy:{root:{empty:0,colour:1},colour:{r:1,g:1,b:1}},tiles:[{id:'empty'},...colours.map(id=>({id}))],directions:D,rules:colours.map(c=>({deny:[c,c]}))});
 let backtracks=0;const links=grid(6,6),domains=Array.from({length:36},(_,i)=>i===0?['r']:i===35?['g']:i===5?['b']:colours);
 for(let s=0;s<60;s++){const a=S.solve(k,{count:36,links},{domains,seed:s}),b=S.solve(k,{count:36,links},{domains,seed:s});assert.deepEqual(a,b,'determinismo');backtracks+=a.metrics.backtracks;
  if(!a.failed.length){assert.deepEqual(S.violations(k,{links},a.tiles),[]);assert.equal(a.tiles[0]+a.tiles[5]+a.tiles[35],'rbg','restrições prévias mantidas');}}
 assert(backtracks>0,'as contradições locais são recuperadas');
 // Sem solução (K4 com três cores): limite por operações, recomeço, fallback vazio.
 const k4=[0,1,2,3].map(i=>[0,1,2,3].filter(j=>j!==i).map(j=>[j>i?1:3,j])),r=S.solve(k,{count:4,links:k4},{domains:Array.from({length:4},()=>['empty',...colours]),painted:Array(4).fill('colour'),seed:3,maxBacktracks:5});
 assert.deepEqual(r.tiles,Array(4).fill('empty'));assert(r.metrics.restarts===1&&r.metrics.fallbacks===1&&r.metrics.steps<200);
 // Um grupo impossível não derruba o vizinho.
 const two=[...k4,...[4,5].map(i=>[[i===4?1:3,i===4?5:4]])],g=S.solve(k,{count:6,links:two},{domains:Array.from({length:6},()=>['empty',...colours]),painted:Array(6).fill('colour'),groups:[[0,1,2,3],[4,5]],seed:4,maxBacktracks:5});
 assert.deepEqual(g.failed,[0]);assert(g.tiles[4]!=='empty'&&g.tiles[5]!=='empty'&&g.tiles[4]!==g.tiles[5]);
 const capped=S.solve(k,{count:36,links},{domains:Array.from({length:36},()=>['empty',...colours]),seed:1,maxSteps:3});assert(capped.metrics.steps<=4,'limite de processamento');
}
{ // Colapso ponderado, objeto composto íntegro, cota e distância mínima.
 const tiles=[{id:'empty'},{id:'dot'},{id:'big#0',part:0,sockets:{e:['j']}},{id:'big#1',part:1,initiative:0,sockets:{w:['j']}}],of=empty=>S.compile({taxonomy:{root:{empty,small:3,large:1},small:{dot:1},large:{'big#0':1,'big#1':1}},tiles,directions:D}),k=of(6),sparse=of(40);
 // Como no planejador: nas bordas só entra o que cabe inteiro.
 const fit=n=>all(k,n).map((d,i)=>d.filter(t=>!(t==='big#0'&&i===n-1||t==='big#1'&&i===0)));
 const n={dot:0,big:0};for(let s=0;s<1500;s++){const r=S.solve(sparse,{count:8,links:line(8)},{domains:fit(8),seed:s});r.tiles.forEach((t,i)=>{if(t==='dot')n.dot++;if(t==='big#0'){n.big++;assert.equal(r.tiles[i+1],'big#1');}if(t==='big#1')assert.equal(r.tiles[i-1],'big#0');});}
 // Pesos 3:1. Regressão: decidir "vazio" cedo demais tornava raro o objeto de duas células.
 assert(n.dot>n.big*2&&n.dot<n.big*5,`peso por objeto, não por célula ${JSON.stringify(n)}`);
 for(let s=0;s<60;s++){const r=S.solve(k,{count:20,links:line(20)},{domains:fit(20),seed:s,spacing:[{node:'large',radius:4}],distance:(a,b)=>Math.abs(a-b),limits:[{cells:[...Array(20).keys()],node:'small',max:2}]}),at=r.tiles.flatMap((t,i)=>t==='big#0'?[i]:[]);
  assert(at.every((v,i)=>!i||v-at[i-1]>4),'distância mínima');assert(r.tiles.filter(t=>t==='dot').length<=2,'cota');assert.equal(r.failed.length,0);}
 // Peso zero em todos os descendentes exclui também a categoria.
 for(let s=0;s<40;s++){const r=S.solve(k,{count:6,links:line(6)},{domains:fit(6),seed:s,weigh:(c,node)=>node==='dot'?0:1});assert(!r.tiles.includes('dot'));}
}

// ---- catálogo ----
const size=file=>{const b=fs.readFileSync(path.resolve(__dirname,'../..',file));return [b.readUInt32BE(16),b.readUInt32BE(20)];};
const inside=(id,sheet,[x,y,w,h])=>assert(sheet&&x>=0&&y>=0&&w>0&&h>0&&x+w<=sheet[0]&&y+h<=sheet[1],`${id}: recorte dentro da folha`);
for(const theme of Object.values(C.themes)){
 const K=Plan.prepare(theme),sheets=Object.fromEntries(Object.entries(theme.sheets).map(([n,s])=>[n,size(s.src)])),{compositions,volumes,walls}=theme;
 for(const [name,group] of [['volumes',volumes],['walls',walls]]){const reach=new Set(K[name].leavesOf('root'));
  for(const e of group.elements){assert(e.label&&reach.has(e.id),e.id+' alcançável');for(const p of Object.keys(e.parents))assert(p in group.taxonomy,e.id+'>'+p);
   if(e.mirror)assert.equal(group.elements.find(q=>q.id===e.mirror)?.mirror,e.id);
   for(const l of e.layers){inside(e.id,sheets[l.sheet],[l.rect[0],l.rect[1],l.rect[2]*(l.frames||1),l.rect[3]]);assert(l.rect[2]<=48*(e.cells||1)||e.shaded,e.id+': largura das suas células');if(l.dye)assert(l.dye in theme.dyes);}
   if(name==='volumes'&&!e.part)assert(Plan.height(e)>=1,e.id);}}
 for(const [id,v] of Object.entries(compositions.kinds)){K.regions.node(id);assert(v.label&&v.color&&v.floor);for(const n of Object.keys(v.weights))K.walls.node(n);}
 for(const n of Object.keys(compositions.limits))K.regions.node(n);for(const s of walls.spacing)K.walls.node(s.node);
 for(const c of Object.values(theme.carpets)){inside(c.label,sheets[c.sheet],[c.x,c.y,96,144]);if(c.dye)assert(c.dye in theme.dyes);}
 for(const list of Object.values(theme.carpetFor))for(const n of Object.keys(list))assert(n in theme.carpets,n);for(const l of theme.reliefs)inside('relevo',sheets[l.sheet],l.rect);
}
{ // Coluna independente: topo elíptico completo, mesma base e mesmas células encobertas que antes do complemento.
 const e=C.get('fortaleza').volumes.elements.find(e=>e.id==='pillar-round'),[{rect:[x,y,w,h],cap}]=e.layers,H=Plan.height(e);
 assert.deepEqual([x,w,y+h],[576,48,336+118],'a base continua no mesmo pixel');assert.equal(H,(h+cap.h)*32/48);
 assert(cap.x-cap.rx>=0&&cap.x+cap.rx<=w&&cap.h<=h,'elipse dentro do recorte');assert.deepEqual(Plan.shadow(6,9,H),Plan.shadow(6,9,118*32/48));
 assert(C.get('fortaleza').volumes.elements.every(o=>Plan.shadow(6,9,Plan.height(o)).length<=Plan.shadow(6,9,90).length),'nenhuma peça passa da altura prevista nas composições');
 for(const id of C.reserve.half)assert(C.reserve.items.some(i=>i[0]===id),id);
}
for(const [id,label,sheet,...rect] of C.reserve.items){assert(label,id);inside(id,size(C.reserve.sheets[sheet]),rect);}
console.log('OK decoration-solver');
