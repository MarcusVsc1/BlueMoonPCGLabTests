/* Pure two-gate composition. No publication, sprite creation, or live state. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(()=>c?require('./AdventureKeyDoorPlan'):root.BMAdventureKeyDoorPlan);if(c)module.exports=api;else root.BMAdventureKeyDoorComposition=api;})(globalThis,function(getK){'use strict';
const modes=Object.freeze(['serial','independent','cycle']),edge=(a,b)=>a<b?`${a}:${b}`:`${b}:${a}`,cell=p=>`${p.x},${p.y}`,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dirs=[[1,0],[-1,0],[0,1],[0,-1]],rank=(s,k)=>{let h=2166136261;for(const c of s+'|'+k)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function floor(m,p){return !!p&&m.matrix[p.y]?.[p.x]===0&&m.permanentMatrix[p.y]?.[p.x]===0;}
function flood(m,start,blocked){const out=new Set(),q=[];if(floor(m,start)&&!blocked.has(cell(start))){out.add(cell(start));q.push(start);}for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){const p={x:q[i].x+dx,y:q[i].y+dy};if(floor(m,p)&&!blocked.has(cell(p))&&!out.has(cell(p))){out.add(cell(p));q.push(p);}}return out;}
function mountGeometry(m,doors,keys){const blocked=new Set(doors.map(d=>cell(d.doorCell)));const anchors=[...m.descriptor.portals,...(m.descriptor.spatial?.anchors??[]),...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])];const points=anchors.filter(p=>floor(m,p)&&!blocked.has(cell(p))).concat(keys.map(d=>d.keyCell));if(!points.length)return false;const reached=flood(m,points[0],blocked);return points.every(p=>reached.has(cell(p)))&&doors.every(d=>dirs.some(([dx,dy])=>reached.has(`${d.doorCell.x+dx},${d.doorCell.y+dy}`)));}
function search(pkg,mode){if(!modes.includes(mode))throw Error('Unknown composition mode');const K=getK().geometry,s=K.setup(pkg,'mandatory'),{T,C,top,g,byId,reserved,environmentReserved,passageMaps}=s,seed=`${pkg.seed}:key-door-pair:${mode}`;
 const counts={edges:0,pairs:0,topology:0,oriented:0,keyMaps:0,spatial:0,certified:0};const eligible=id=>id!==pkg.graph.entry&&id!==pkg.graph.exit&&!reserved.has(id)&&!!byId.get(id)?.descriptor.spatial;
 const physical=new Set(g.edges.map(e=>edge(e.a,e.b))),passage=top.individual.map(p=>p.gate),cache=new Map(),sites=new Map();
 function reach(blocked,conservative=false){const b=[...new Set([...blocked,...(conservative?passage:[])])].sort(),k=b.join('|');if(!cache.has(k))cache.set(k,T.evaluate(g,{blockedEdges:b}));return cache.get(k);}
 function mount(e,before){const from=before.reachable.includes(e.a)?e.a:before.reachable.includes(e.b)?e.b:null;if(from===null||before.reachable.includes(from===e.a?e.b:e.a)||!eligible(from))return null;const to=from===e.a?e.b:e.a,m=byId.get(from),dest=byId.get(to),p=m.descriptor.portals.find(p=>!p.phase&&p.target===to),q=dest?.descriptor.portals.find(p=>!p.phase&&p.target===from);if(to===pkg.graph.entry||environmentReserved.has(to)||!floor(m,p)||!dest||!floor(dest,q)||!K.safeMount(m,p))return null;if([...(m.placement?.enemies??[]),...(m.placement?.rewards??[]),...(m.encounter?.enemies??[]),...(m.encounter?.rewards??[])].some(a=>cell(a)===cell(p)))return null;return {edge:e.key,mountMap:from,targetMap:to,doorCell:{x:p.x,y:p.y}};}
 const edges=pkg.graph.edges.map(e=>({...e,key:edge(e.a,e.b)})).filter(e=>physical.has(e.key)&&!passageMaps.has(e.a)&&!passageMaps.has(e.b)).sort((a,b)=>rank(seed,a.key)-rank(seed,b.key)||a.key.localeCompare(b.key));counts.edges=edges.length;
 function pick(m,exclude){if(!sites.has(m)){sites.set(m,K.sites(byId.get(m)).filter(p=>floor(byId.get(m),p)).sort((a,b)=>rank(seed,`${m}:${cell(a)}`)-rank(seed,`${m}:${cell(b)}`)||a.y-b.y||a.x-b.x));}return sites.get(m).find(p=>!exclude.has(cell(p)));}
 function keyMaps(r,door,filter=()=>true){return r.reachable.filter(id=>eligible(id)&&id!==pkg.graph.entry&&id!==door.mountMap&&id!==door.targetMap&&filter(id)).sort((a,b)=>rank(seed,`${door.edge}:${a}`)-rank(seed,`${door.edge}:${b}`)||a-b);}
 function tryPair(a,b){const ks=[a.key,b.key],both=reach(ks),onlyA=reach([b.key]),onlyB=reach([a.key]);let targetA,targetB,reqs;const before=reach(ks,true),afterA=reach([b.key],true);
  if(mode==='serial'){
   // A alone must block the second key; B alone blocks the final target.
   // Both individual gates must be necessary to the same final target.
   const targets=both.unreachable.filter(id=>byId.has(id)&&!passageMaps.has(id)&&!onlyA.reachable.includes(id)&&!onlyB.reachable.includes(id));targetB=targets.includes(g.exit)?g.exit:targets[0];if(targetB===undefined)return null;
  }else if(mode==='independent'){
   if(!both.exitReachable)return null;targetA=onlyB.unreachable.find(id=>byId.has(id)&&!passageMaps.has(id)&&onlyA.reachable.includes(id));targetB=onlyA.unreachable.find(id=>byId.has(id)&&!passageMaps.has(id)&&onlyB.reachable.includes(id));if(targetA===undefined||targetB===undefined)return null;
  }else{const targets=both.unreachable.filter(id=>byId.has(id)&&!passageMaps.has(id)&&onlyA.reachable.includes(id)&&onlyB.reachable.includes(id));targetB=targets.includes(g.exit)?g.exit:targets[0];if(targetB===undefined)return null;}
  counts.topology++;
  const da=mount(a,before),db=mount(b,mode==='serial'?afterA:before);if(!da||!db||da.mountMap===db.mountMap&&cell(da.doorCell)===cell(db.doorCell))return null;
  // A serial key must be physically inaccessible until A opens, even with all passage puzzles solved.
  const ma=keyMaps(before,da),mb=keyMaps(mode==='serial'?afterA:before,db,id=>mode!=='serial'||!onlyB.reachable.includes(id));counts.oriented++;
  for(const ka of ma)for(const kb of mb){counts.keyMaps++;const pa=pick(ka,new Set()),pb=pick(kb,new Set(ka===kb&&pa?[cell(pa)]:[]));if(!pa||!pb)continue;
   const color=rank(seed,`${a.key}:${b.key}`)%12;const doors=[{...da,id:'door_1',keyMap:ka,keyCell:pa,color},{...db,id:'door_2',keyMap:kb,keyCell:pb,color:(color+1+rank(seed,b.key)%11)%12}];
   if(![...new Set(doors.map(d=>d.mountMap))].every(id=>mountGeometry(byId.get(id),doors.filter(d=>d.mountMap===id),doors.filter(d=>d.keyMap===id))))continue;
   counts.spatial++;
   const requirement=(id,target,withoutActions)=>({id,target,scope:'physical',withoutActions});
   if(mode==='serial')reqs=[requirement('first_key_dependency',kb,['door_1:open']),requirement('first_final',targetB,['door_1:open']),requirement('second_final',targetB,['door_2:open'])];
   else if(mode==='independent')reqs=[requirement('first_branch',targetA,['door_1:open']),requirement('second_branch',targetB,['door_2:open'])];
   else reqs=[requirement('joint_cut',targetB,['door_1:open','door_2:open'])];
   const contract={obstacles:doors.map(d=>({id:d.id,family:'key-door',at:d.keyMap,edge:d.edge})),requiredNodes:g.nodes.map(n=>n.id),requirements:reqs};const cert=C.certify(g,contract);if(!cert.valid)continue;
   counts.certified++;return {status:'planned',reason:null,mode,doors,requirements:reqs,targets:mode==='independent'?[targetA,targetB]:[targetB],proof:{initial:before.reachable,afterFirst:afterA.reachable,physicalInitial:both.reachable,physicalAfterFirst:onlyA.reachable,physicalAfterSecond:onlyB.reachable,collectiveCut:mode==='cycle'}};
  }return null;
 }
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){counts.pairs++;let r=tryPair(edges[i],edges[j]);if(!r&&mode==='serial')r=tryPair(edges[j],edges[i]);if(r)return {result:r,counts};}
 return {result:{status:'refused',reason:'no-compatible-key-door-pair',mode,doors:[],requirements:[],targets:[],proof:null},counts};
}
const create=(pkg,mode)=>search(pkg,mode).result;function validate(pkg,mode,result){if(!same(create(pkg,mode),result))throw Error('Noncanonical key-door composition');return true;}
return Object.freeze({modes,create,validate,diagnose:search});});
