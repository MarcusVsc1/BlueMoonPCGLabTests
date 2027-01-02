/* Functional dependencies on the certified phase component graph.
 * No RNG, scene mutation, reward delivery, or natural selection. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(n=>c?require('./'+n):root['BM'+n]);if(c)module.exports=api;else root.BMAdventureFunctionalDependencies=api;})(globalThis,function(get){'use strict';
const ck=(v,m)=>{if(!v)throw Error('Functional dependencies: '+m);},eligible=(e,k)=>e&&['sokoban','mirrors','mimic','maze','spikes','barriers','projectiles','abyss'].includes(e.family)&&!(k==='lever'&&['maze','projectiles','abyss'].includes(e.family)),edge=(a,b)=>a<b?a+':'+b:b+':'+a;
const directed=p=>!!(p.keyDoor?.status==='planned'&&(p.keyDoor.doors??[p.keyDoor.door]).some(d=>d?.rewardSource)||p.environment?.status==='planned'&&/:lava:reward-(?:optional|lever(?:-sokoban|-mirrors|-mimic|-barriers)?)$/.test(p.environment.plan?.seed??'')||p.lever?.status==='planned'&&p.lever.rewardSource);
function bindings(pkg){
 const out=[],sources=new Set(),targets=new Set(),maps=new Set();
 const add=(mapId,kind,id,targetMap,source,adapter)=>{
  const list=pkg.puzzleIndex?.byMap(mapId)??pkg.puzzles?.registry?.entries.filter(e=>e.mapId===mapId)??[];
  // A map may hold a second puzzle (AdventurePuzzleSharing); the source is always one of the core.
  const core=pkg.puzzles?.registry?.entries,e=(list.length>1?list.filter(e=>core?.includes(e)):list).find((_,i,l)=>l.length===1)??null;
  ck(eligible(e,kind)&&(!source||e.id===source)&&e.mapId===mapId&&mapId!==pkg.graph.entry&&mapId!==pkg.graph.exit&&targetMap!==pkg.graph.entry,'invalid source '+String(source));
  ck(typeof id==='string'&&id.length&&!sources.has(e.id)&&!maps.has(mapId)&&!targets.has(kind+':'+id),'duplicate binding');
  sources.add(e.id);maps.add(mapId);targets.add(kind+':'+id);
  out.push({sourceId:e.id,family:e.family,kind,targetId:id,targetMap,sourceMap:mapId,adapter});
 };
 if(pkg.keyDoor?.status==='planned')for(const d of pkg.keyDoor.doors??[pkg.keyDoor.door])if(d?.rewardSource)add(d.keyMap,'key',d.id,d.targetMap,d.rewardSource,'key');
 const env=pkg.environment?.status==='planned'?pkg.environment.plan:null,mode=env?.seed?.split(':lava:').at(-1);
 if(mode==='reward-optional'){ck(env.boots,'missing boots');add(env.boots.mapId,'boots',env.boots.id,env.boots.mapId,null,'boots');}
 if(/^reward-lever(?:-sokoban|-mirrors|-mimic|-barriers)?$/.test(mode??'')){
  const m=env.mechanisms?.[0];ck(env.mechanisms?.length===1&&m.kind==='puzzle'&&m.activation==='unlock'&&m.cell&&m.puzzleId&&m.puzzleMapId===m.mapId,'invalid drain source');
  add(m.mapId,'lever','lava-device:'+m.mapId,m.mapId,m.puzzleId,'lava-device');ck(out.at(-1).family===m.family&&m.family===(mode==='reward-lever'?'spikes':mode.slice(13)),'drain family');
 }
 if(pkg.lever?.status==='planned'&&pkg.lever.rewardSource){const m=pkg.lever.local?.mapId;add(m,'lever','local-lever:'+m,m,pkg.lever.rewardSource,'lever');}
 return out.sort((a,b)=>a.sourceMap-b.sourceMap||a.sourceId.localeCompare(b.sourceId,'en'));
}
// The native contract supplies normalized graph, obstacles and gates. The extra
// bits mean "functional reward claimed", not merely "entered puzzle map".
function certify(graph,plan,links,{maxStates=100000}={}){
 const C=get('AdventureObstacleContract'),p=C.prepare(graph,plan);
 ck(Number.isSafeInteger(maxStates)&&maxStates>0&&maxStates<=1000000,'state budget');
 ck(Array.isArray(links)&&links.length<=16,'source budget');
 const l=[...links].sort((a,b)=>a.id.localeCompare(b.id,'en')),guard=new Map(),ids=new Set();
 for(let i=0;i<l.length;i++){const s=l[i];ck(typeof s.id==='string'&&!ids.has(s.id)&&p.nodes.includes(s.at)&&Array.isArray(s.actions)&&s.actions.length>0,'source declaration');ids.add(s.id);for(const a of s.actions){ck(p.actions.has(a)&&!guard.has(a),'invalid/duplicate guarded action '+a);guard.set(a,i);}}
 function explore(disabled=-1){
  const states=[],byKey=new Map(),reverse=[],goals=[],performed=new Set(),claims=new Set(),reached=new Set();let transitions=0,limit=false;
  function put(n,v,b,from,event){const k=n+'|'+v.join(',')+'|'+b;let i=byKey.get(k);if(i===undefined){if(states.length>=maxStates){limit=true;return;}i=states.length;byKey.set(k,i);states.push({n,v,b,from,event});reverse.push([]);}if(from!==null){reverse[i].push(from);transitions++;}}
  put(graph.entry,p.obstacles.map(()=>0),0,null,null);
  for(let i=0;i<states.length&&!limit;i++){const {n,v,b}=states[i];reached.add(n);if(n===graph.exit)goals.push(i);
   for(let j=0;j<l.length;j++)if(j!==disabled&&n===l[j].at&&!(b&(1<<j))){claims.add(l[j].id);put(n,v,b|(1<<j),i,'claim:'+l[j].id);}
   const action=(j,name,value)=>{const token=p.obstacles[j].id+':'+name,g=guard.get(token);if(g!==undefined&&!(b&(1<<g)))return;performed.add(token);const w=v.slice();w[j]=value;put(n,w,b,i,token);};
   for(let j=0;j<p.obstacles.length;j++){const o=p.obstacles[j],x=v[j];if(o.family==='key-door'){if(n===o.at&&x===0)action(j,'collect',1);const e=p.edges.get(o.edge);if(x===1&&(n===e.a||n===e.b))action(j,'open',2);}else if(o.family==='lava'){if(n===o.at&&!(x&1))action(j,'collect',x|1);if(n===o.drainAt&&!(x&2))action(j,'drain',x|2);}else if(n===o.at)action(j,'toggle',1-x);}
   for(const [to,k] of p.adj.get(n)){const g=p.gates.get(k),x=g?v[g.i]:0;const open=!g||(g.kind==='door'?x===2:g.kind==='lava'?x!==0:g.kind==='lever-on'?x===1:x===0);if(open)put(to,v,b,i,'move:'+to);}
  }
  const good=new Set(goals),q=[...goals];for(let i=0;i<q.length;i++)for(const x of reverse[q[i]])if(!good.has(x)){good.add(x);q.push(x);}
  const witness=i=>{if(i===undefined||i<0)return null;const a=[];for(let j=i;states[j].from!==null;j=states[j].from)a.push(states[j].event);return a.reverse();};
  return {complete:!limit,states:states.length,transitions,reachable:[...reached].sort((a,b)=>a-b),claims:[...claims].sort(),actions:[...performed].sort(),exitReachable:goals.length>0,trappedStates:limit?null:states.length-good.size,exitWitness:witness(goals[0]),trapWitness:limit?null:witness(states.findIndex((_,i)=>!good.has(i)))};
 }
 const safe=explore(),issues=[];
 if(!safe.complete)issues.push('state-budget-exhausted');else {if(!safe.exitReachable)issues.push('exit-unreachable');if(safe.trappedStates)issues.push('reachable-softlock');for(const n of p.requiredNodes)if(!safe.reachable.includes(n))issues.push('required-node:'+n);for(const s of l)if(!safe.claims.includes(s.id))issues.push('source-unreachable:'+s.id);for(const a of p.actions.keys())if(!safe.actions.includes(a))issues.push('action-unreachable:'+a);}
 const omissions=l.map((s,i)=>{const run=explore(i),bypass=s.actions.filter(a=>run.actions.includes(a));if(!run.complete||bypass.length)issues.push('omission-proof:'+s.id);return {source:s.id,complete:run.complete,bypass,exitReachable:run.exitReachable,reachable:run.reachable,states:run.states};});
 return {valid:!issues.length,issues,safe,omissions};
}
function analyze(pkg){
 if(!directed(pkg))return {valid:true,active:false,bindings:[]};
 const specs=bindings(pkg),T=get('AdventurePhaseTopology'),top=T.validateRegistry(pkg.graph,pkg.maps,pkg.puzzles.registry.entries);
 const local=pkg.lever?.status==='planned'?pkg.lever:null;
 // Local native proof projects isolated portal islands. Its geometry is replayed
 // by the receiver before this dependency proof. Do not model a closed island
 // as an accessible map hub.
 const native=local?.joint??null,g=native?.graph??top.projected;
 const graph={entry:g.entry,exit:g.exit,nodes:g.nodes.map(n=>({id:n.id})),edges:g.edges.map(e=>({a:e.a,b:e.b}))};
 const obstacles=(native?.plan?.obstacles??[]).map(o=>({...o})),links=[];
 for(const d of pkg.keyDoor?.status==='planned'?(pkg.keyDoor.doors??[pkg.keyDoor.door]):[]){ck(d&&typeof d.edge==='string','missing native door');if(!obstacles.some(o=>o.id===d.id))obstacles.push({id:d.id,family:'key-door',at:d.keyMap,edge:d.edge});}
 const env=pkg.environment?.status==='planned'?pkg.environment.plan:null;
 // Environmental geometry proves every portal and source dry. The optional
 // wet target is a virtual leaf, NOT a blocked portal between maps.
 if(env?.boots&&env.terrains.some(t=>t.mode==='optional')){
  const wet=env.terrains.filter(t=>t.mode==='optional'),edges=[];
  for(const t of wet){const node=Math.max(...graph.nodes.map(n=>n.id))+1;graph.nodes.push({id:node});graph.edges.push({a:t.mapId,b:node});edges.push(edge(t.mapId,node));}
  const drain=env.mechanisms?.[0];obstacles.push({id:'functional_lava',family:'lava',at:env.boots.mapId,edges,policy:'hard',...(drain?{drainAt:drain.mapId}:{})});
 }
 for(const s of specs){const a=s.adapter==='key'?s.targetId+':collect':s.adapter==='boots'?'functional_lava:collect':s.adapter==='lava-device'?'functional_lava:drain':'lever_'+s.sourceMap+':toggle';links.push({id:s.sourceId,at:s.sourceMap,actions:[a]});}
 const proof=certify(graph,{obstacles,requiredNodes:graph.nodes.map(n=>n.id)},links);
 return {active:true,bindings:specs,...proof};
}
return Object.freeze({directed,bindings,certify,analyze});});
