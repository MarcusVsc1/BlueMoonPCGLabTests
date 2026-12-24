/* Passage allocation after existing agents, using the shared mimic lottery ticket. */
class MimicPathAgent {
  static plan(input){return BMMimicPathPlanner.plan(input);}
  static split(graph,room,start){return BMMimicPathPlanner.split(graph,room,start);}
  static mount(scene,stage,room,layout,options){
    const map=stage.mapa;
    for(const [x,y] of [...layout.walls,layout.gate])map.cells[x][y].tipo=6;
    for(const {portal:[x,y]} of layout.exits)map.cells[x][y].tipo=13;
    return BMMimicDungeonRuntime.mountPath(scene,stage,room,layout,options);
  }
 constructor(manager,ordered,opts){Object.assign(this,{manager,ordered,opts,stage:gerenciador.estagios[0],scene:cena1,attempts:[],rooms:[],plans:new Map()});this.map=this.stage.mapa;}
 geometry(room){const graph=this.manager.mapGraph;if(!PathAgent.inspect(graph,room,this.opts).potential||room.bmPassageMaze||room.bmBarrier||room.bmAbyssPlan||room.bmMirror||room.bmMimic||room.tag?.auxiliar!=='CombatRoom')return null;
 const split=BMMimicPathPlanner.split(graph,room,this.opts.initialRoom);if(!split)return null;const b=room.cells[0],w=room.roomWidth,h=room.roomHeight,z=this.map.SIZE;if(z!==32||w>10||h>10)return null;
 const key=p=>`${p.x},${p.y}`,tile=(x,y)=>this.map.cells[x]?.[y],inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+w&&y<b.y+h,edges=graph.getCorridorsFromRoom(room),ports=[];
 for(const e of edges){const from=e.fromRoom===room.roomId,other=from?e.toRoom:e.fromRoom,p=from?e.cells[0]:e.cells.at(-1),t=room.terminalCells.find(t=>Math.abs(t.x-p.x)+Math.abs(t.y-p.y)===1);if(!t||tile(p.x,p.y)?.tipo!==4||e.restricoes?.length||e.tags?.length)return null;ports.push({entry:[t.x,t.y],portal:[p.x,p.y],other});}
 const ingress=ports.find(p=>p.other===split.upstream.roomId);if(!ingress||ports.length!==split.downstream.length+1)return null;
 const corridor=new Set(edges.flatMap(e=>e.cells.map(key))),portalKeys=new Set(ports.map(p=>p.portal.join(',')));if(Array.isArray(graph.adjacencyList)&&ports.some(p=>graph.adjacencyList.filter(e=>e.cells.some(c=>key(c)===p.portal.join(','))).length!==1))return null;for(let x=b.x-1;x<=b.x+w;x++)for(let y=b.y-1;y<=b.y+h;y++)if(!inside(x,y)&&!portalKeys.has(`${x},${y}`)){const corner=(x===b.x-1||x===b.x+w)&&(y===b.y-1||y===b.y+h),v=tile(x,y)?.tipo;if(corner&&(v===9||v===4&&corridor.has(`${x},${y}`)))continue;if(v!==6)return null;}
 const occupied=[...(this.stage.sprites||[]),...['spritesE','spritesO','spritesPoder','spritesTP','spritesEV','spritesSpike'].flatMap(k=>this.scene[k]||[])];if(occupied.some(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&(inside(Math.floor(o.x/z),Math.floor(o.y/z))||portalKeys.has(`${Math.floor(o.x/z)},${Math.floor(o.y/z)}`))))return null;
 return {room:{x:b.x,y:b.y,w,h},entry:ingress.entry,portal:ingress.portal,exits:ports.filter(p=>p!==ingress).map(({entry,portal})=>({entry,portal}))};}
 prepare(budget=null){
  this.budget=budget;const candidates=[...new Set(this.ordered)].filter(r=>this.geometry(r));this.candidates=candidates.length;
  if(budget)candidates.sort((a,b)=>MimicPuzzlePolicy.hash(`${seedValueURL}:mimic-path-order:${a.roomId}`)-MimicPuzzlePolicy.hash(`${seedValueURL}:mimic-path-order:${b.roomId}`));
  const pc=this.scene.pc,body={w:pc.w,h:pc.h,standardSpd:pc.standardSpd||135,collisionBox:{...pc.collisionBox},hurtBox:{...pc.hurtBox}};
  let remaining=budget?MimicPuzzlePolicy.settings.maxPathCandidates:6;const tried=new Set();
  for(const donor of budget?budget.donors:[null]){
   const ticket=donor?budget.tickets.find(t=>t.donorId===donor.roomId):null;if(ticket&&!ticket.requested)continue;
   for(const room of candidates){
    if(remaining<=0)break;if(tried.has(room))continue;
    if(budget&&this.manager.mapGraph.getNeighbors(room).some(n=>n!==donor&&['MimicPuzzleAgent','MimicPathAgent'].includes(n.tag?.auxiliar)))continue;
    const g=this.geometry(room);if(!g)continue;remaining--;tried.add(room);
    const level=Math.max(1,Math.min(4,Math.ceil(Number(this.manager.calcularNivel(this.ordered.indexOf(room),this.ordered.length-2))||1))),start=Date.now();
     const r=MimicPathAgent.plan({...g,seed:`${seedValueURL}:mimic-path:${room.roomId}:${level}`,level,collision:CollisionSystem,body});
    const attempt={roomId:room.roomId,level,connections:g.exits.length+1,accepted:r.accepted,attempts:r.attempts,failures:r.failures,reason:r.reason,ms:Date.now()-start,...(ticket?{donorId:ticket.donorId}:{})};this.attempts.push(attempt);if(!r.accepted)continue;
    // A successful path spends its donor's single native ticket. Preserve the donor's resource via ordinary auxiliary replacement, never another late-only family ticket.
    if(donor){this.manager.replaceAuxiliaryTag(donor,budget.aux,{...this.manager.defaultReplacementPolicy('MimicPuzzleAgent'),markReallocated:true});ticket.outcome='path';ticket.roomId=room.roomId;ticket.replacement=donor.tag.auxiliar;}
     const f=r.layout,runtime=MimicPathAgent.mount(this.scene,this.stage,room,f);room.bmMimic={level,layout:f,inputs:r.inputs,native:r.native,difficulty:r.difficulty};room.tag={tipo:'pathAgent',subTipo:'MimicPassage',auxiliar:'MimicPathAgent'};this.plans.set(room,runtime);
    this.rooms.push({roomId:room.roomId,level,connections:g.exits.length+1,entrance:g.portal,exits:g.exits,style:f.style,mode:f.mode,kind:f.objective.kind,metrics:r.metrics,...(ticket?{donorId:ticket.donorId}:{})});break;
   }
  }
 }
 populate(room){return this.plans.has(room);}
 report(){return {candidates:this.candidates,attempts:this.attempts,rooms:this.rooms,...(this.budget?{lottery:this.budget.report()}:{} )};}
 static allocate(manager,ordered,opts){this.current=null;const config=MimicPuzzlePolicy.config();if(!config.path)return null;const a=new MimicPathAgent(manager,ordered,opts);this.current=a;const aux=MimicPuzzleAgent.current,budget=config.natural?new MimicPuzzlePolicy.Budget(seedValueURL,aux,ordered):null;if(budget){manager.bmMimicBudget=budget;if(aux)aux.budget=budget;}a.prepare(budget);return a;}
}
globalThis.MimicPathAgent=MimicPathAgent;
