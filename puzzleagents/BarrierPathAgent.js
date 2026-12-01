/* Experimental two-port passage allocation, after the existing maze and hostile agents. */
class BarrierPathAgent {
 constructor(manager,ordered,opts){this.manager=manager;this.ordered=ordered;this.opts=opts;this.stage=gerenciador.estagios[0];this.map=this.stage.mapa;this.scene=cena1;this.plans=new Map();this.attempts=[];this.rooms=[];this.rewardUsed=false;}
 geometry(room){
  const graph=this.manager.mapGraph,tag=room.tag||{};
  if(!PathAgent.inspect(graph,room,this.opts).eligible||graph.getNeighbors(room).length!==2||room.bmPassageMaze||room.bmBarrier||room.bmAbyssPlan||room.bmMirror||tag.auxiliar!=='CombatRoom')return null;
  const b=room.cells[0],w=room.roomWidth,h=room.roomHeight;if(w>10||h>10||this.map.SIZE!==32)return null;
  const inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+w&&y<b.y+h, key=p=>`${p.x},${p.y}`,tile=(x,y)=>this.map.cells[x]?.[y];
  const edges=graph.getCorridorsFromRoom(room),ts=room.terminalCells,ports=ts.map(t=>edges.map(e=>e.fromRoom===room.roomId?e.cells[0]:e.cells.at(-1)).find(p=>Math.abs(p.x-t.x)+Math.abs(p.y-t.y)===1));
  if(ports.some(p=>!p||tile(p.x,p.y)?.tipo!==4))return null;
  const corridor=new Set(edges.flatMap(e=>e.cells.map(key))),portalKeys=new Set(ports.map(key));
  for(let x=b.x-1;x<=b.x+w;x++)for(let y=b.y-1;y<=b.y+h;y++)if(!inside(x,y)&&!portalKeys.has(`${x},${y}`)){
   const corner=(x===b.x-1||x===b.x+w)&&(y===b.y-1||y===b.y+h),v=tile(x,y)?.tipo;if(corner&&(v===9||v===4&&corridor.has(`${x},${y}`)))continue;if(v!==6)return null;
  }
  const occupied=[...(this.stage.sprites||[]),...['spritesE','spritesO','spritesPoder','spritesTP','spritesEV','spritesSpike'].flatMap(k=>this.scene[k]||[])];
  if(occupied.some(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&inside(Math.floor(o.x/32),Math.floor(o.y/32))))return null;
  const local=p=>[p.x-b.x,p.y-b.y];return {w,h,entry:local(ts[0]),exit:local(ts[1]),portals:ports.map(local)};
 }
 prepare(){
  const policy=BarrierPuzzlePolicy,budget=this.manager.bmBarrierBudget,natural=!!budget,hash=policy.hash;
  const candidates=[...new Set(this.ordered)].filter(r=>this.geometry(r));
  // Retain experimental seed ordering for historical tests.
  const legacyHash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const orderHash=natural?hash:legacyHash;
  candidates.sort((a,b)=>orderHash(`${seedValueURL}:barrier-path:${a.roomId}`)-orderHash(`${seedValueURL}:barrier-path:${b.roomId}`));
  this.candidates=candidates.length;
  const donors=natural?[...new Set(this.ordered)].filter(r=>r.tag?.auxiliar==='BarrierPuzzleAgent'):[null];
  let remaining=policy.settings.maxPathCandidates;const tried=new Set();
  for(const donor of donors){
   const ticket=donor?{donorId:donor.roomId,requested:policy.roll(`${seedValueURL}:barrier-mode:${donor.roomId}`)<policy.settings.pathShare,outcome:'corner'}:null;
   if(ticket){budget.tickets.push(ticket);if(!ticket.requested)continue;}
   for(const room of candidates){if(remaining<=0)break;if(tried.has(room)||!this.geometry(room)||natural&&this.manager.mapGraph.getNeighbors(room).some(n=>n!==donor&&['BarrierPuzzleAgent','BarrierPathAgent'].includes(n.tag?.auxiliar)))continue;remaining--;tried.add(room);
   const g=this.geometry(room),level=Math.max(1,Math.min(4,Math.ceil(Number(this.manager.calcularNivel(this.ordered.indexOf(room),this.ordered.length-2))||1))),start=Date.now();
   const r=BarrierPuzzleDifficulty.generate({...g,mode:'path',persistentPath:true,level,seed:`${seedValueURL}:barrier-path:${room.roomId}:${level}`,maxAttempts:600});
   this.attempts.push({roomId:room.roomId,level,w:g.w,h:g.h,accepted:r.accepted,attempts:r.attempts,failures:r.failures,reason:r.reason,ms:Date.now()-start});
   if(!r.accepted)continue;
   // Mount before changing tags, so there is no reserved-but-unpopulated passage.
   const q=new URLSearchParams(globalThis.location.search),aux=BarrierPuzzleAgent.current,slot=budget?.propose(room),type=natural?slot?.type:({red:'heart',blue:'manaHeart'})[q.get('bmBarrierReward')];
   if(donor){const old=donor.tag;donor.tag={...old,auxiliar:null};this.manager.criarTagAuxiliar(donor,new Set(['BarrierPuzzleAgent']));if(!donor.tag.auxiliar){donor.tag=old;continue;}donor.auxiliaryReallocated=true;ticket.outcome='path';ticket.roomId=room.roomId;ticket.replacement=donor.tag.auxiliar;}
   const plan=BarrierPuzzleRewardPlanner.plan(r,{requested:!!type&&!aux?.rewardUsed,type:type||'heart'});
   const layout=plan.included?{...r.layout,explorationReward:plan.reward}:r.layout,b=room.cells[0];
   const bonus=plan.included?gerenciador.criarPoder(type,b.x+plan.reward.cell[0],b.y+plan.reward.cell[1]):null;
   const runtime=BarrierPuzzleDungeonRuntime.mountPath(this.scene,this.stage,room,layout,g.portals,bonus);
   for(const [x,y] of layout.walls)this.map.cells[b.x+x][b.y+y].tipo=6;
   if(bonus){this.rewardUsed=true;if(aux)aux.rewardUsed=true;if(budget)budget.commit(slot,room);}
   room.bmBarrierPathOriginalTag=room.tag;room.tag={tipo:'pathAgent',subTipo:'BarrierPassage',auxiliar:'BarrierPathAgent'};
   room.bmBarrier={level,layout,difficulty:r.difficulty,persistence:r.persistence,attempts:r.attempts};this.plans.set(room,runtime);
   const combat=globalThis.BarrierPuzzleCombat?.spawn(runtime,layout,level,`${seedValueURL}:barrier-combat:${room.roomId}`,gerenciador,this.scene);if(combat)room.bmBarrier.combat=combat;
   this.rooms.push({roomId:room.roomId,level,...(combat?{combat}:{}),w:g.w,h:g.h,origin:{x:b.x,y:b.y},terminals:layout.terminals,portals:g.portals,topology:layout.topology,variant:layout.variant,minToggles:r.difficulty.directions.map(d=>d.minToggles),reward:!!bonus,persistentEntries:r.persistence.entries.length});break;
   }
  }
 }
 populate(room){return this.plans.has(room);}
 report(){return {candidates:this.candidates,attempts:this.attempts,rooms:this.rooms,rewardUsed:this.rewardUsed};}
 static allocate(manager,ordered,opts){this.current=null;const q=new URLSearchParams(globalThis.location.search);if(!BarrierPuzzlePolicy.config().path)return null;const a=new BarrierPathAgent(manager,ordered,opts);this.current=a;a.prepare();return a;}
}
globalThis.BarrierPathAgent=BarrierPathAgent;
