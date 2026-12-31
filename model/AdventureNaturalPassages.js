/* Crossings of an environment: which ones a map gets, and what each one does for who walks. The function is read from the floor that can be walked,
 * a gap of one cell included, because Lyra fits through it; the graph of rooms only helps to tell branches apart. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('./'+n):root['BM'+n];const api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),q('AdventureNaturalCrossings'),q('AdventureNaturalEnvironments'));if(common)module.exports=api;else root.BMAdventureNaturalPassages=api;})(globalThis,function(S,T,Bands,E){'use strict';
// SAVING: steps that a crossing has to save, and at least half of the way, to be a shortcut. GAP: cells between two crossings.
// BESIDE: steps on a bank up to which two crossings may serve the same stretch. TWIN: how many steps less a crossing is worth beside its double.
const SAVING=8,GAP=4,BESIDE=10,TWIN=16,dist=(a,b)=>Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2),square=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const functions=Object.freeze({obrigatoria:'Travessia obrigatória',atalho:'Atalho','acesso-opcional':'Acesso opcional','rota-alternativa':'Rota alternativa','ligacao-de-ramos':'Ligação entre ramificações'});
const label=(w,h,test)=>{const at=S.grid(w,h,-1),list=S.components(w,h,test);list.forEach((p,i)=>p.forEach(q=>{at[q.y][q.x]=i;}));return {at,list};};
/* Places for a crossing over the bodies of a terrain, with the pieces of floor they join. */
function places(t,asked){const h=t.length,w=t[0].length,{at,list}=label(w,h,(x,y)=>T.walkable(t[y][x])),grid=t.map((row,y)=>row.map((v,x)=>T.impassable(v)?-2:at[y][x])),max=asked===E.AUTO||asked==='ruina'?12:E.crossings[asked].max,min=asked===E.AUTO||asked==='ruina'?2:E.crossings[asked].min;
 return {pieces:list,at,list:Bands.bands(grid).filter(b=>b.length>=min&&b.length<=max).map(b=>({...b,pa:at[b.ends[0].y][b.ends[0].x],pb:at[b.ends[1].y][b.ends[1].x],under:t[b.cells[0].y][b.cells[0].x]}))};}
const groups=n=>{const p=Array.from({length:n},(_,i)=>i),find=i=>p[i]===i?i:(p[i]=find(p[i]));return {find,join:(a,b)=>{p[find(a)]=find(b);}};};
/* Whether every piece of floor can be joined, without choosing how. */
function joinable(t,asked){const {pieces,list}=places(t,asked),g=groups(pieces.length);for(const b of list)g.join(b.pa,b.pb);return new Set(pieces.map((_,i)=>g.find(i))).size===1;}
/* 0 to 1: how much a crossing repeats one that is already there. Both ends have to be a short walk, on their own bank, from the ends of the other;
 * then it counts less when it goes the other way, when its length is another, and when it links other rooms. */
function repeats(b,o,rooms){const [p,q]=o.walks,direct=[[p(b.ends[0].x,b.ends[0].y),q(b.ends[1].x,b.ends[1].y)],[p(b.ends[1].x,b.ends[1].y),q(b.ends[0].x,b.ends[0].y)]].filter(l=>l.every(v=>v>=0&&v<=BESIDE)).map(([u,v])=>u+v);if(!direct.length)return 0;
 const v=c=>c.ends[0].x===c.ends[1].x,link=c=>c.ends.map(e=>rooms?.[e.y]?.[e.x]??-1),A=link(b),B=link(o),same=[A,B].some(l=>l.every(k=>k<0))||A.some(k=>k>=0&&B.includes(k));return (1-Math.min(...direct)/(4*BESIDE))*(v(b)===v(o)?1:.5)*(Math.abs(b.length-o.length)<=3?1:.7)*(same?1:.7);}
/* First what joins the pieces, then a few that save a long way or give an island a second bank. Null: some piece cannot be reached. */
function choose(t,{asked,most,least,ruin,isle,rooms,r}){const h=t.length,w=t[0].length,{pieces,list,at}=places(t,asked),g=groups(pieces.length),taken=[],free=b=>taken.every(o=>dist(o.mid,b.mid)>=GAP&&!o.cells.some(c=>b.cells.some(d=>square(c,d)<=2))),land=i=>isle.some(q=>at[q.y][q.x]===i),by=r()<.55?-7:3;for(const b of list)b.s=b.length+r()*5+(land(b.pa)||land(b.pb)?by:0);
 for(;;){const l=list.filter(b=>g.find(b.pa)!==g.find(b.pb)&&free(b)).sort((a,b)=>a.s-b.s);if(!l.length)break;taken.push(l[0]);g.join(l[0].pa,l[0].pb);}if(new Set(pieces.map((_,i)=>g.find(i))).size>1)return null;
 // A ruin that was asked for takes its place before the crossings that are only useful.
 let broken=null;const need=taken.length,wreck=()=>{broken=list.filter(b=>b.length>=E.crossings.ruina.min&&free(b)).sort((a,b)=>b.length-a.length||a.s-b.s)[0]??null;return broken;};if(ruin==='sim'){if(!wreck())return null;taken.push(broken);}
 const on=new Set(),dry=(x,y)=>T.walkable(t[y]?.[x]),walk=(x,y)=>dry(x,y)||on.has(y*w+x),whole=[],put=b=>{b.cells.forEach(q=>on.add(q.y*w+q.x));whole.push({...b,walks:b.ends.map(e=>S.distances(w,h,dry,[e]))});};taken.filter(b=>b!==broken).forEach(put);const goal=Math.max(need?0:least,Math.floor(r()*(most+1)));
 for(let k=0;k<goal;k++){let best=null;for(const b of list.filter(free).sort((a,b)=>a.s-b.s).slice(0,48)){const d=S.distances(w,h,walk,[b.ends[0]])(b.ends[1].x,b.ends[1].y),save=d-b.length-1,second=(land(b.pa)!==land(b.pb))&&r()<.5;if(save<SAVING&&!second)continue;const s=save+r()*10+(second?6:0)-TWIN*Math.max(0,...whole.map(o=>repeats(b,o,rooms)));if(s>=SAVING&&(!best||s>best.s))best={b,s};}if(!best)break;taken.push(best.b);put(best.b);}
 if(!broken&&ruin===E.AUTO&&r()<.18&&wreck())taken.push(broken);
 const out=taken.map((b,i)=>b===broken?{...b,kind:'ruina',needed:false}:{...b,kind:E.structure(b.length,asked,r),needed:i<need});if(out.some(b=>!b.kind))return null;
 // Stone may be three cells wide.
 for(const b of out)if(b.kind==='pedra'&&r()<.5){const v=b.ends[0].x===b.ends[1].x,rows=[...new Set(b.cells.map(q=>v?q.x:q.y))].sort((a,b)=>a-b),run=[...new Set(b.cells.map(q=>v?q.y:q.x))].sort((a,b)=>a-b),cell=(k,j)=>v?{x:j,y:k}:{x:k,y:j},is=(k,j,f)=>{const q=cell(k,j);return f(t[q.y]?.[q.x]);};
  for(const [j,o] of [[rows[0]-1,rows[0]-2],[rows[1]+1,rows[1]+2]])if(run.every(k=>is(k,j,T.impassable)&&is(k,o,T.impassable))&&is(run[0]-1,j,T.walkable)&&is(run.at(-1)+1,j,T.walkable)&&out.every(p=>p===b||!p.cells.some(q=>run.some(k=>square(q,cell(k,j))<=2)))){b.cells=[...b.cells,...run.map(k=>cell(k,j))];b.wide=3;break;}}
 return out;}
/* What each crossing does, alone and with the others that work with it: over the same body, or by the same island. map: the finished map;
 * list: [{id,cells,ends,length,ruined,...}]. */
function measure(map,list){const {terrain:t,anchors,entry,exit,rooms,roomAt,edges}=map,h=t.length,w=t[0].length,live=list.filter(c=>!c.ruined),code=q=>q.y*w+q.x,floor=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(T.walkable(t[y][x]))floor.push({x,y});
 const without=set=>{const off=new Set(set.flatMap(c=>c.cells.map(code)));return {off,walk:(x,y)=>T.walkable(t[y]?.[x])&&!off.has(y*w+x)};},route=walk=>exit?S.distances(w,h,walk,[entry])(exit.x,exit.y):-1,full=route((x,y)=>T.walkable(t[y]?.[x]));
 // Branches, as they are without any crossing.
 const spine=new Set(rooms.filter(q=>q.spine).map(q=>q.id)),p=new Map(rooms.map(q=>[q.id,q.id])),find=i=>p.get(i)===i?i:(p.set(i,find(p.get(i))),p.get(i));for(const e of edges)if(e.kind!=='travessia'&&!spine.has(e.a)&&!spine.has(e.b))p.set(find(e.a),find(e.b));
 const read=(set,ends,chain=false)=>{const {off,walk}=without(set),d=S.distances(w,h,walk,[entry]),lost=floor.filter(q=>!off.has(code(q))&&d(q.x,q.y)<0),around=ends?S.distances(w,h,walk,[ends[0]])(ends[1].x,ends[1].y):-1,direct=ends?S.distances(w,h,(x,y)=>T.walkable(t[y]?.[x]),[ends[0]])(ends[1].x,ends[1].y):-1,saves=around<0?null:around-direct,cut=anchors.some(a=>d(a.x,a.y)<0),short=saves!==null&&saves>=SAVING&&around>=2*direct;
  const [a,b]=ends?ends.map(q=>roomAt[q.y][q.x]):[-1,-1],branches=ends&&a!==b&&!spine.has(a)&&!spine.has(b)&&find(a)!==find(b);
  const role=cut?'obrigatoria':chain&&short?'atalho':lost.length?'acesso-opcional':branches?'ligacao-de-ramos':short?'atalho':'rota-alternativa';
  return {function:role,routeWith:full,routeWithout:exit?d(exit.x,exit.y):-1,direct,around,saves,lostCells:lost.length,lostRooms:rooms.filter(q=>lost.some(c=>c.x===q.reference.x&&c.y===q.reference.y)).map(q=>q.id),alternative:ends?around>=0:!lost.length};};
 const single=live.map(c=>({...c,rooms:c.ends.map(q=>roomAt[q.y][q.x]),...read([c],c.ends)})),sets=[],{at}=label(w,h,(x,y)=>T.impassable(t[y][x])||t[y][x]===T.CROSSING),apart=label(w,h,(x,y)=>T.walkable(t[y][x])&&t[y][x]!==T.CROSSING);
 const bodies=new Map();for(const c of live){const k=at[c.cells[0].y][c.cells[0].x];bodies.set(k,[...(bodies.get(k)??[]),c]);}for(const l of bodies.values())if(l.length>1)sets.push({kind:'vao',crossings:l.map(c=>c.id),...read(l,null)});
 for(const q of rooms.filter(q=>q.kind==='ilha')){const i=apart.at[q.reference.y][q.reference.x],l=live.filter(c=>c.ends.some(e=>apart.at[e.y][e.x]===i));if(l.length<2)continue;const out=l.map(c=>c.ends.find(e=>apart.at[e.y][e.x]!==i)).filter(Boolean);sets.push({kind:'ilha',island:q.id,crossings:l.map(c=>c.id),...read(l,out.length>1?[out[0],out[1]]:null,true)});}
 return {crossings:single,sets};}
return Object.freeze({SAVING,GAP,BESIDE,TWIN,functions,repeats,label,places,joinable,choose,measure});});
