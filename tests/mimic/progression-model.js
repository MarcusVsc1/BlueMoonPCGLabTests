'use strict';
// Abstract room graph: real lever parity, keys unique to doors, boots permanent.
// Other room puzzles are assumed solvable; not an exhaustive physics proof.
function search(model,{ignoreMimics=false,maxStates=500000}={}){
 const rooms=new Map(model.rooms.map(r=>[r.id,r])),edges=new Map(model.rooms.map(r=>[r.id,[]]));
 const bits=new Map(),bit=k=>{if(!bits.has(k))bits.set(k,1n<<BigInt(bits.size));return bits.get(k);};
 const token=t=>`${t.tipo||t.subTipo}:${t.id??''}`;
 const lever=t=>`lever:${t.id}`;
 const complete=id=>`mimic:${id}`;
 let required=0n,initial=0n;
 for(const r of model.rooms){if(r.resource){required|=bit(token(r.resource));if(r.resource.subTipo==='LeverAgent'&&r.resource.toggled)initial|=bit(lever(r.resource));}if(r.mimic)bit(complete(r.id));}
 for(const e of model.edges){if(!rooms.has(e.from)||!rooms.has(e.to))throw Error('edge endpoint');edges.get(e.from).push(e);edges.get(e.to).push(e);for(const t of e.tags||[])if(t.subTipo==='LeverAgent')bit(lever(t));}
 const has=(m,k)=>(m&bit(k))!==0n;
 function restriction(m,t){if(t.tipo==='LeverAgent')return has(m,lever(t));if(['KeyAndDoorAgent','LavaRoomAgent'].includes(t.tipo))return has(m,token(t));throw Error('unknown restriction '+JSON.stringify(t));}
 function open(m,e){if(!ignoreMimics&&(e.gates||[]).some(id=>!has(m,complete(id))))return false;
  if(!(e.restrictions||[]).filter(t=>t.tipo!=='LeverAgent'||!(e.tags||[]).some(a=>a.subTipo==='LeverAgent'&&a.id===t.id)).every(t=>restriction(m,t)))return false;
  return (e.tags||[]).filter(t=>t.subTipo==='LeverAgent').every(t=>{if(![1,2].includes(t.holeNumber))throw Error('invalid lever side');return has(m,lever(t))===(t.holeNumber===1);});}
 const q=[],seen=new Set(),reached=new Set(),resources=new Set(),solved=new Set();let goal=false,exitReached=false,cutoff=false;
 function enqueue(id,m,from){const r=rooms.get(id);if(!r)throw Error('room not found');if(!(r.restrictions||[]).every(t=>restriction(m,t)))return;
  if(r.mimic&&(ignoreMimics||r.mimic.kind==='aux'||r.mimic.ingress===from||has(m,complete(id))))m|=bit(complete(id));
  if(r.resource&&(!r.mimic||ignoreMimics||has(m,complete(id))))m|=bit(token(r.resource));
  const k=`${id}:${m}`;if(seen.has(k))return;if(q.length>=maxStates){cutoff=true;return;}seen.add(k);q.push([id,m]);}
 enqueue(model.start,initial,null);
 for(let i=0;i<q.length;i++){const [id,m]=q[i],r=rooms.get(id);reached.add(id);if(r.resource&&has(m,token(r.resource)))resources.add(token(r.resource));if(r.mimic&&has(m,complete(id)))solved.add(id);if(id===model.exit){exitReached=true;if((m&required)===required)goal=true;}
  if(goal&&reached.size===rooms.size&&solved.size===model.rooms.filter(r=>r.mimic).length)break;
  if(r.resource?.subTipo==='LeverAgent'&&has(m,token(r.resource)))enqueue(id,m^bit(lever(r.resource)),id);
  for(const e of edges.get(id))if(open(m,e))enqueue(e.from===id?e.to:e.from,m,id);
 }
 const missing=model.rooms.filter(r=>!reached.has(r.id)).map(r=>r.id);return {states:seen.size,cutoff,goal,exitReached,reached:[...reached].sort((a,b)=>a-b),resources:[...resources].sort(),solved:[...solved].sort((a,b)=>a-b),missing};
}
function compare(model,options){const baseline=search(model,{...options,ignoreMimics:true}),actual=search(model,options);const lostRooms=baseline.reached.filter(id=>!actual.reached.includes(id)),lostResources=baseline.resources.filter(id=>!actual.resources.includes(id));return {baseline,actual,lostRooms,lostResources,passed:!baseline.cutoff&&!actual.cutoff&&!lostRooms.length&&!lostResources.length&&(!baseline.goal||actual.goal)&&(!baseline.exitReached||actual.exitReached)};}
module.exports={search,compare};
