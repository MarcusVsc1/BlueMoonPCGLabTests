/* Physical passage topology. A traversal edge is not a persistent game lock.
 * Keep the original phase graph, and distinguish individual necessity from
 * alternatives in a cut. Native geometry and topology remain authoritative. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(()=>common?require('./AdventurePuzzleTopology'):root.BMAdventurePuzzleTopology,()=>common?require('./AdventurePassageRegion'):root.BMAdventurePassageRegion);if(common)module.exports=api;else root.BMAdventurePhaseTopology=api;})(globalThis,function(getT,getR){'use strict';
const require=(v,m)=>{if(!v)throw Error('Phase topology: '+m);},key=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,pointKey=p=>`${p.x},${p.y}`,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function project(graph,passages,T=getT()){
 require(T&&typeof T.evaluate==='function','native topology unavailable');T.evaluate(graph);const ids=new Set(graph.nodes.map(n=>n.id)),split=new Map();let next=Math.max(...ids)+1;
 for(const p of [...passages].sort((a,b)=>a.mapId-b.mapId)){
  require(ids.has(p.mapId)&&p.mapId!==graph.entry&&p.mapId!==graph.exit&&!split.has(p.mapId),'passage map');require(Array.isArray(p.portals),'portal partition');const sides=new Map(p.portals.map(q=>[q.target,q.side])),incident=graph.edges.filter(e=>e.a===p.mapId||e.b===p.mapId).map(e=>e.a===p.mapId?e.b:e.a);
  require(sides.size===p.portals.length&&sides.size===incident.length&&incident.every(id=>sides.has(id))&&[...sides.values()].every(s=>s===0||s===1)&&new Set(sides.values()).size===2,'incomplete portal partition');split.set(p.mapId,{mapId:p.mapId,splitMap:next++,sides});
 }
 const endpoint=(a,b)=>split.get(a)?.sides.get(b)===1?split.get(a).splitMap:a,gates=[...split.values()].map(p=>({mapId:p.mapId,splitMap:p.splitMap,gate:key(p.mapId,p.splitMap)}));const g={entry:graph.entry,exit:graph.exit,nodes:[...graph.nodes.map(n=>({id:n.id})),...gates.map(p=>({id:p.splitMap}))],edges:[...graph.edges.map(e=>({a:endpoint(e.a,e.b),b:endpoint(e.b,e.a)})),...gates.map(p=>({a:p.mapId,b:p.splitMap}))]};require(T.evaluate(g).unreachable.length===0,'open projection disconnected');return {graph:g,gates};
}
function distances(g,start,blocked){const adj=new Map(g.nodes.map(n=>[n.id,[]]));for(const e of g.edges)if(key(e.a,e.b)!==blocked){adj.get(e.a).push(e.b);adj.get(e.b).push(e.a);}const d=new Map([[start,0]]),q=[start];for(let i=0;i<q.length;i++)for(const n of adj.get(q[i]))if(!d.has(n)){d.set(n,d.get(q[i])+1);q.push(n);}return d;}
function classify(graph,passages,T=getT()){
 const p=project(graph,passages,T),g=p.graph;require(p.gates.length<=12,'cut enumeration limit');const evaluate=blockedEdges=>T.evaluate(g,{blockedEdges});const individual=p.gates.map(v=>{const r=evaluate([v.gate]),d=distances(g,g.entry,v.gate),sideDistances=[d.get(v.mapId)??null,d.get(v.splitMap)??null],entrySide=(sideDistances[0]??Infinity)<=(sideDistances[1]??Infinity)?0:1,alternateTransitions=distances(g,v.mapId,v.gate).get(v.splitMap)??null;return {...v,mandatoryForExit:!r.exitReachable,alternativeBetweenSides:alternateTransitions!==null,alternateTransitions,sideDistances,entrySide,...r};});
 const allClosed=evaluate(p.gates.map(v=>v.gate)),optionalClosed=evaluate(individual.filter(v=>!v.mandatoryForExit).map(v=>v.gate)),minimalCuts=[];for(let mask=1;mask<(1<<p.gates.length);mask++){const gates=p.gates.filter((_,i)=>mask&(1<<i)).map(v=>v.gate);if(!evaluate(gates).exitReachable&&!minimalCuts.some(c=>c.every(k=>gates.includes(k))))minimalCuts.push(gates);}
 return {projected:g,individual,allClosed,optionalClosed,groupRequired:!optionalClosed.exitReachable,minimalCuts};
}
// An explicit mandatory requirement must be justified by a real cut. No such
// requirements are requested by today's natural generator. Optional passages
// and parallel passages remain legal, including collective cuts.
function enforce(result,{mandatoryMaps=[],requiredCuts=[]}={}){
 for(const id of mandatoryMaps)require(result.individual.some(v=>v.mapId===id&&v.mandatoryForExit),'mandatory passage bypass '+id);
 for(const group of requiredCuts){require(Array.isArray(group)&&group.length>0&&new Set(group).size===group.length,'invalid cut requirement');const gates=group.map(id=>{const p=result.individual.find(v=>v.mapId===id);require(p,'unknown passage '+id);return p.gate;});require(result.minimalCuts.some(c=>c.every(k=>gates.includes(k))),'required cut bypass');}return result;
}
/* others: the corner puzzles added later to the map of the passage (AdventurePuzzleSharing). Only the ground they cover may differ from the one the
 * passage was certified on, and the two sides are read again with them shut. */
function passageInput(graph,m,e,T=getT(),R=getR(),others=[]){
  const near=(r,q,n)=>q.x>=r.x-n&&q.x<r.x+r.w+n&&q.y>=r.y-n&&q.y<r.y+r.h+n,later=q=>others.some(o=>near(o.plan.rect,q,0));
  const fresh=(was,now,own)=>now.every((row,y)=>row.every((v,x)=>v===was[y]?.[x]||!near(own,{x,y},1)&&others.some(o=>near(o.plan.rect,{x,y},1))));
  const p=e.plan,t=p?.topology,mimic=e.family==='mimic-passage',barriers=e.family==='barriers-passage',projectiles=e.family==='projectiles-passage',abyss=e.family==='abyss-passage';
  require(m&&m.mapId===e.mapId&&p?.status==='planned'&&p.kind===e.family&&p.mapId===m.mapId&&m.descriptor[mimic?'mimicGeometry':barriers?'barrierGeometry':projectiles?'projectileGeometry':abyss?'abyssGeometry':'mazeGeometry']===p&&t&&(others.length?fresh(p.matrix,m.matrix,p.rect):same(p.matrix,m.matrix)),'passage certificate link');require(R&&typeof R.components==='function','native region unavailable');require(Array.isArray(p.excludedCells)&&Array.isArray(p.doors)&&p.doors.length===2,'passage geometry');const excluded=new Set();for(const q of p.excludedCells){const k=pointKey(q);require(Number.isInteger(q.x)&&Number.isInteger(q.y)&&m.matrix[q.y]?.[q.x]===0&&!excluded.has(k),'invalid traversal cell');excluded.add(k);}const full=others.length?R.components(m.matrix,later):R.components(m.matrix),outer=R.components(m.matrix,q=>excluded.has(pointKey(q))||later(q));require(full.sizes.length===1&&outer.sizes.length===2&&p.doors.every((d,i)=>outer.at(d.outside.x,d.outside.y)===i),'local passage bypass');
  const portals=m.descriptor.portals.map(q=>{require(!q.phase,'phase portal in passage');return {target:q.target,side:outer.at(q.x,q.y)};});require(same(portals,t.portals),'portal partition claim');const input={mapId:e.mapId,portals},result=classify(graph,[input],T),v=result.individual[0];for(const k of ['splitMap','gate','mandatoryForExit','alternativeBetweenSides','alternateTransitions','sideDistances','entrySide'])require(same(v[k],t[k]),'certificate '+k);require(same(v.reachable,t.reachableWithout)&&same(v.unreachable,t.unreachableWithout)&&v.exitReachable===t.exitReachableWithout&&t.exitReachableWith===true,'certificate reachability');require(same(result.projected,t.graph),'certificate projected graph');
  if(mimic){
   const f=p.layout,ingress=p.doors[t.entrySide],exit=p.doors[1-t.entrySide],point=q=>[q.x,q.y];
   require(t.sideDistances[1-t.entrySide]===null&&portals.filter(q=>q.side===t.entrySide).length===1,'mimic directional ingress');
   require(p.native?.passed===true&&p.native.contacts===0&&p.native.complete===1&&p.difficulty?.passed===true&&p.difficulty.level===p.level&&
    Array.isArray(p.inputs)&&p.inputs.length>0&&same(f?.room,p.rect)&&same(f.entrance,point(ingress.inside))&&same(f.portal,point(ingress))&&
    f.exits?.length===1&&same(f.exits[0].entry,point(exit.inside))&&same(f.exits[0].portal,point(exit)),'mimic native passage certificate');
   require(Array.isArray(f.walls)&&[...f.walls,f.gate].every(([x,y])=>R.within({x,y},p.rect)&&
    (x===exit.inside.x&&y===exit.inside.y?m.matrix[y][x]===0:m.matrix[y][x]===6)),'mimic passage walls');
  }
  if(projectiles){
   const n=p.native,b=p.info?.base;
   require(n?.pass&&n.role==='passage'&&n.certificate?.pass&&b.x===p.rect.x-1&&b.y===p.rect.y-1&&p.info.w===p.rect.w+2&&p.info.h===p.rect.h+2&&
    n.tiles.length===p.info.w*p.info.h,'projectile passage certificate');
  }
  if(abyss){
   const r=p.rect,path=new Set(p.route.map(pointKey));
   require((p.level===1||p.level===2)&&path.size===p.route.length&&same(p.route[0],p.doors[0].inside)&&same(p.route.at(-1),p.doors[1].inside)&&
    p.route.every((q,i)=>R.within(q,r)&&(!i||Math.abs(q.x-p.route[i-1].x)+Math.abs(q.y-p.route[i-1].y)===1)),'abyss passage route');
   for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)require(m.matrix[y][x]===(path.has(pointKey({x,y}))?0:6),'abyss passage pits');
  }
  if(barriers){
   const f=p.layout,local=q=>[q.x-p.rect.x,q.y-p.rect.y];
   require(f?.mode==='path'&&f.persistentPath===true&&!f.explorationReward&&p.rect.w===f.w&&p.rect.h===f.h&&
    same(f.terminals,p.doors.map(d=>local(d.inside)))&&
    f.walls.every(([x,y])=>m.matrix[p.rect.y+y]?.[p.rect.x+x]===6),'barrier passage layout');
  }
  return input;
}
 function isPassage(family){return ['maze-passage','mimic-passage','barriers-passage','projectiles-passage','abyss-passage'].includes(family);}
 function validateRegistry(graph,maps,entries,requirements={},T=getT(),R){const byId=new Map(maps.map(m=>[m.mapId,m]));const inputs=entries.filter(e=>isPassage(e.family)).map(e=>passageInput(graph,byId.get(e.mapId),e,T,R??getR(),entries.filter(o=>o!==e&&o.mapId===e.mapId)));return enforce(classify(graph,inputs,T),requirements);}
 // Maps already holding lava, boots, mechanisms, keys, doors or the lever.
function obstacleMaps(pkg){const env=pkg.environment?.plan,kd=pkg.keyDoor,doors=kd?.status==='planned'?(kd.doors??[kd.door]):[];
 return new Set([...(env?[...env.terrains,...env.mechanisms].map(t=>t.mapId):[]),env?.boots?.mapId,...(pkg.environment?.testOffers??[]).map(t=>t.mapId),...doors.flatMap(d=>[d.keyMap,d.mountMap,d.targetMap]),pkg.lever?.local?.mapId].filter(Number.isInteger));}
// The corner puzzles added after the core, in the order they were planned.
const corners=pkg=>[pkg.extraPuzzle,...(pkg.morePuzzles??[])].flatMap(x=>x?.entry?[x.entry]:[]);
return Object.freeze({project,classify,enforce,passageInput,validateRegistry,isPassage,obstacleMaps,corners});});
