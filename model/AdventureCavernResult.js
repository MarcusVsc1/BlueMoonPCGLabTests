/* What a planned phase of caverns became, read from the package alone. Nothing here comes from the filters of AdventureCavernPlanning: the ground is put
 * together again from the matrices, the connections and the passages are flooded once more, and every thing that was placed is asked what it stands on. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureAmbientRegions'),q('AdventureCavernAmbiences'),q('AdventureAmbientRegionsCertificate'));if(common)module.exports=api;else root.BMAdventureCavernResult=api;})(globalThis,function(S,T,A,C,K){'use strict';
const NEAR=[[1,0],[-1,0],[0,1],[0,-1]];
const cells=r=>{const l=[];for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)l.push({x,y});return l;},outer=r=>({x:r.x-1,y:r.y-1,w:r.w+2,h:r.h+2}),has=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
function flood(w,h,ok,from){const d=S.distances(w,h,ok,[from]);return (x,y)=>d(x,y)>=0;}
const entries=pkg=>[...(pkg.puzzles.registry?.entries??[]),...[pkg.extraPuzzle,...(pkg.morePuzzles??[])].flatMap(x=>x?.entry?[x.entry]:[])];
/* What was planned on one map, as things on cells: {kind, cells, dry} — dry: may only stand on dry ground. */
function things(pkg,m){const id=m.mapId,out=[],put=(kind,list,more={})=>{if(list.length)out.push({kind,cells:list.map(({x,y})=>({x,y})),dry:true,...more});},env=pkg.environment?.plan,door=pkg.keyDoor?.door,seen=pkg.encounter;
 for(const e of entries(pkg))if(e.mapId===id)put('puzzle',cells(e.family==='spikes'?e.plan.rect:outer(e.plan.rect)),{family:e.family,level:e.level,rect:e.plan.rect,doors:e.plan.candidate?.doors??(e.plan.candidate?.door?[e.plan.candidate.door]:[]),dry:false,extra:e===pkg.extraPuzzle?.entry});
 for(const t of env?.terrains??[])if(t.mapId===id){put('lava',t.cells);if(t.target)put('tesouro-da-lava',[t.target.cell]);}
 if(env?.boots?.mapId===id)put('botas',[env.boots.cell??env.boots]);for(const q of env?.mechanisms??[])if(q.mapId===id)put('mecanismo',[q.cell??q]);
 for(const d of [door,...(pkg.keyDoor?.doors??[])].filter(Boolean)){if(d.keyMap===id)put('chave',[d.keyCell]);if(d.mountMap===id)put('porta-trancada',[d.doorCell],{dry:false});}
 const l=pkg.lever?.local;if(l?.mapId===id&&l.plan){put('alavanca',[l.plan.lever]);for(const g of l.plan.groups)put('buracos',g.cells);}
 if(pkg.arena?.mapId===id){const a=pkg.arena;put('arena',a.cells?[...a.cells,...a.gates]:cells(outer(a.rect)),{rect:a.rect,doors:a.gates??[a.door],dry:!a.cells,plan:a});}
 const live=m.encounter??m.placement;for(const e of live?.enemies??[])put('inimigo',[e],{name:e.kind,dry:false});for(const e of live?.rewards??[])put('recompensa',[e],{name:e.kind,dry:false});return out;}
/* The ground after the puzzle: rock where it put a wall, dry floor where it opened one. Anything else is an error. */
function compose(m,errors){const c=m.descriptor.cavern,w=c.map.terrain[0].length,h=c.map.terrain.length,terrain=c.map.terrain.map(r=>r.slice()),changed=[],say=(id,x,y)=>errors.push({map:m.mapId,id,x,y});
 if(m.matrix.length!==h||m.matrix[0].length!==w){errors.push({map:m.mapId,id:'dimensoes'});return null;}
 m.matrix.forEach((row,y)=>row.forEach((v,x)=>{const was=c.map.terrain[y][x],floor=T.walkable(was);if((v===0)===floor)return;if(was===T.CROSSING)return say('travessia-alterada',x,y);if(!floor&&was!==T.ROCK)return say('abriu-intransponivel',x,y);terrain[y][x]=floor?T.ROCK:T.FLOOR;changed.push({x,y,from:was,to:terrain[y][x]});}));
 if(!changed.length)return {map:c.map,changed};
 // New floor belongs to the area it opens from; the reading of the map before the puzzle stays valid for the rest.
 const copy=k=>c.map[k].map(r=>r.slice()),owner=copy('owner'),roomAt=copy('roomAt'),regionAt=copy('regionAt'),fresh=changed.filter(q=>q.to===T.FLOOR);for(const q of changed)if(q.to===T.ROCK)owner[q.y][q.x]=roomAt[q.y][q.x]=regionAt[q.y][q.x]=-1;
 for(let left=fresh,n=-1;left.length&&n!==left.length;){n=left.length;left=left.filter(q=>{const p=NEAR.map(([a,b])=>({x:q.x+a,y:q.y+b})).find(p=>owner[p.y]?.[p.x]>=0);if(!p)return true;for(const g of [owner,roomAt,regionAt])g[q.y][q.x]=g[p.y][p.x];return false;});}
 const reach=S.distances(w,h,(x,y)=>T.walkable(terrain[y]?.[x]),[c.map.entry]);let farthest=0;terrain.forEach((row,y)=>row.forEach((v,x)=>{farthest=Math.max(farthest,reach(x,y));}));
 return {map:{...c.map,terrain,owner,roomAt,regionAt,metrics:{...c.map.metrics,farthest}},changed};}
/* A natural arena, read again from its cells: one piece of floor, closed by its accesses and by nothing else, whatever is outside still joined, nothing dug. */
function closed(a,{w,h,walk,say,was,anchors,list,floor}){const k=(x,y)=>y*w+x,own=new Set(a.cells.map(p=>k(p.x,p.y))),shut=new Set(a.gates.map(p=>k(p.x,p.y))),d=S.distances(w,h,(x,y)=>own.has(k(x,y)),[a.cells[0]]);if(a.changes.length)say('arena-altera-o-mapa');
 for(const p of [...a.cells,...a.gates])if(!walk(p.x,p.y))say('arena-sem-piso',p);for(const p of a.cells){if(d(p.x,p.y)<0)say('arena-separada',p);if(shut.has(k(p.x,p.y)))say('arena-sobre-barreira',p);for(const [x,y] of NEAR)if(walk(p.x+x,p.y+y)&&!own.has(k(p.x+x,p.y+y))&&!shut.has(k(p.x+x,p.y+y)))say('arena-aberta',p);}
 for(const g of a.gates){if(!NEAR.some(([x,y])=>own.has(k(g.x+x,g.y+y))))say('barreira-solta',g);if(NEAR.some(([x,y])=>was[g.y+y]?.[g.x+x]===T.CROSSING))say('barreira-na-travessia',g);}
 for(const p of a.spawnCells)if(!own.has(k(p.x,p.y)))say('nascimento-fora',p);if(!own.has(k(a.reward.x,a.reward.y))||floor[a.reward.y][a.reward.x]!==T.FLOOR)say('premio-da-arena',a.reward);
 const off=flood(w,h,(x,y)=>walk(x,y)&&!own.has(k(x,y))&&!shut.has(k(x,y)),anchors[0]);for(const p of anchors)if(!off(p.x,p.y))say('arena-na-rota',p);for(const t of list)if(t.kind!=='arena')for(const p of t.cells)if(own.has(k(p.x,p.y))||shut.has(k(p.x,p.y)))say('conteudo-na-arena',p,{kind:t.kind});}
function check(pkg,m,made,list,errors){const c=m.descriptor.cavern,{terrain}=made.map,h=terrain.length,w=terrain[0].length,walk=(x,y)=>T.walkable(terrain[y]?.[x]),say=(id,p={},more={})=>errors.push({map:m.mapId,id,...(p.x===undefined?{}:{x:p.x,y:p.y}),...more}),was=c.map.terrain,anchors=c.map.anchors;
 const reach=flood(w,h,walk,anchors[0]);terrain.forEach((row,y)=>row.forEach((v,x)=>{if(T.walkable(v)&&!reach(x,y))say('piso-isolado',{x,y});}));
 for(const a of anchors){if(!reach(a.x,a.y))say('entrada-isolada',a);for(let y=a.y-1;y<=a.y+1;y++)for(let x=a.x-1;x<=a.x+1;x++)if(x>0&&y>0&&x<w-1&&y<h-1&&!walk(x,y))say('entrada-fechada',{x,y});}
 for(const p of m.descriptor.portals)if(!anchors.some(a=>a.x===p.x&&a.y===p.y))say('portal-fora',p);
 const inside=made.changed.filter(q=>!list.some(t=>t.kind==='puzzle'&&has(outer(t.rect),q)));for(const q of inside)say('edicao-fora-do-puzzle',q);
 for(const t of list){for(const p of t.cells){const v=was[p.y]?.[p.x];
   if(t.kind!=='puzzle'&&t.kind!=='arena'&&!T.walkable(terrain[p.y]?.[p.x]))say('sem-piso',p,{kind:t.kind});
   if(v===T.CROSSING&&t.kind!=='porta-trancada')say('sobre-travessia',p,{kind:t.kind,family:t.family});
   if(T.impassable(v))say('sobre-intransponivel',p,{kind:t.kind,family:t.family});
   if(v===T.SHALLOW&&!(['porta-trancada','inimigo','recompensa'].includes(t.kind)||t.kind==='arena'&&!t.dry))say('sobre-agua-rasa',p,{kind:t.kind,family:t.family});}
  if(t.plan?.cells)closed(t.plan,{w,h,walk,say,was,anchors,list,floor:terrain});
  // A passage is the only way between its two sides, with every crossing and every shallow open.
  if(t.kind==='puzzle'&&(t.family.endsWith('-passage'))){const r=outer(t.rect),off=(x,y)=>walk(x,y)&&!has(r,{x,y}),sides=anchors.map(a=>flood(w,h,off,a));const groups=new Set(anchors.map((a,i)=>sides.findIndex(s=>s(a.x,a.y))));if(groups.size!==2)say('desvio-da-passagem',t.rect,{family:t.family});}
  if(t.kind==='puzzle'&&!t.family.endsWith('-passage')&&t.family!=='spikes'){const r=outer(t.rect),off=(x,y)=>walk(x,y)&&!has(r,{x,y}),s=flood(w,h,off,anchors[0]);if(!anchors.every(a=>s(a.x,a.y)))say('canto-separa',t.rect,{family:t.family});}}
 // Lava and holes: whoever has neither boots nor lever is judged by the certificates of the game; here, only that the ends of every crossing stay as they were.
 const shut=new Set(list.filter(t=>['lava','buracos','arena'].includes(t.kind)).flatMap(t=>t.cells.map(p=>p.y*w+p.x)));
 was.forEach((row,y)=>row.forEach((v,x)=>{if(v===T.CROSSING)for(const [a,b] of NEAR){const X=x+a,Y=y+b;if(T.walkable(was[Y]?.[X])&&(!walk(X,Y)||shut.has(Y*w+X)))say('cabeceira-fechada',{x:X,y:Y});}}));}
/* One map as it is shown: the ground after the puzzle and the identity of each region. Identities are a function of the map: a revisit reads the same ones. */
const pictures=new WeakMap(),draft=m=>{const errors=[],made=compose(m,errors);return made&&!errors.length?{map:made.map,regions:A.assign(made.map,C,{},{intent:m.descriptor.cavern.intent})}:null;};
function picture(m){if(!pictures.has(m))pictures.set(m,draft(m));return pictures.get(m);}
/* The whole phase: ground, definitive identities, things, errors. */
function read(pkg){const errors=[],maps=pkg.maps.map(m=>{const c=m.descriptor.cavern;if(!c){errors.push({map:m.mapId,id:'sem-caverna'});return null;}
  const made=compose(m,errors);if(!made)return null;const list=things(pkg,m);check(pkg,m,made,list,errors);const regions=A.assign(made.map,C,{},{intent:c.intent});
  if(!regions.ok)errors.push({map:m.mapId,id:'identidades'});else{const k=K.certify(made.map,regions,C);if(k.errors.length)errors.push({map:m.mapId,id:'regioes',detail:JSON.stringify(k.errors).slice(0,200)});}
  return {mapId:m.mapId,cavern:c,map:made.map,changed:made.changed,things:list,regions};});return {ok:!errors.length,errors,maps};}
return Object.freeze({picture,read,things,outer});});
