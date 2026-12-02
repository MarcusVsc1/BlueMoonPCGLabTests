/* Native AuxAgent; progression item stays owned by native inventory. */
class MimicPuzzleAgent extends AuxAgent {
 constructor({map,stage,scene,seed,maxAttempts=48}={}){super();this.defaultTag='MimicPuzzleAgent';Object.assign(this,{map,stage,scene,seed,maxAttempts});this.open=true;this.rooms=[];this.attempts=[];this.fallbacks=[];this.reservations=new Set();}
 get lateReplacementEligible(){return false;}
 elegivel(graph,room){const t=room.tag||{};return !AuxAgent.isHub(room)&&t.tipo==='colecionável'&&['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)&&t.collectible?.props?.tipo==='objeto'&&t.collectible.props.subtipo==='colecionavel'&&!t.collectible.onGet&&!room.restricoes?.length&&graph.getNeighbors(room).length===1&&room.terminalCells?.length===1;}
 gerarTagAuxiliar(graph,room){if(!this.open||room.tag.auxiliar!=null||!this.elegivel(graph,room))return false;room.tag.auxiliar=this.defaultTag;this.reservations.add(room.roomId);return true;}
 validReservedRoom(graph,room){return this.elegivel(graph,room);}
 beginPopulation(manager,ordered){this.open=false;this.tickets=ordered.filter(r=>r.tag?.auxiliar===this.defaultTag).map(r=>r.roomId);}
 replacementPolicy(room,level,manager){return {...manager.defaultReplacementPolicy(this.defaultTag),level:Math.max(1,Math.min(4,Math.ceil(Number(level)||1)))};}
 onReplacement(room,level,replacement){this.fallbacks.push({roomId:room.roomId,level,replacement});}
 geometry(graph,room,item){
  if(!this.elegivel(graph,room)||room.bmPathSlot||room.bmAbyssPlan||room.bmMirror||room.bmBarrier||room.bmMimic||item!==room.tag.collectible)return null;
  const b=room.cells?.[0],w=room.roomWidth,h=room.roomHeight,z=this.map.SIZE;if(!b||z!==32||![w,h].every(n=>Number.isInteger(n)&&n>=5&&n<=10)||room.cells.length!==w*h)return null;
  const key=p=>`${p.x},${p.y}`,own=new Set(room.cells.map(key)),tile=(x,y)=>this.map.cells[x]?.[y],inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+w&&y<b.y+h;
  for(let x=b.x;x<b.x+w;x++)for(let y=b.y;y<b.y+h;y++)if(!own.has(`${x},${y}`)||tile(x,y)?.tipo!==0||tile(x,y)?.bmAbyssTerrain)return null;
  const edges=graph.getCorridorsFromRoom(room),t=room.terminalCells[0];if(edges.length!==1||!own.has(key(t)))return null;
  const e=edges[0],p=e.fromRoom===room.roomId?e.cells?.[0]:e.toRoom===room.roomId?e.cells?.at(-1):null;if(!p||inside(p.x,p.y)||Math.abs(p.x-t.x)+Math.abs(p.y-t.y)!==1)return null;
  const portalType=tile(p.x,p.y)?.tipo;if(![4,10].includes(portalType))return null;
  const corridor=new Set(e.cells.map(key));for(let x=b.x-1;x<=b.x+w;x++)for(let y=b.y-1;y<=b.y+h;y++)if(!inside(x,y)&&!(x===p.x&&y===p.y)){const corner=(x===b.x-1||x===b.x+w)&&(y===b.y-1||y===b.y+h),v=tile(x,y)?.tipo;if(corner&&(v===9||v===4&&corridor.has(`${x},${y}`)))continue;if(v!==6)return null;}
  const occupied=new Set([...(this.stage.sprites||[]),...['spritesE','spritesO','spritesPoder','spritesTP','spritesEV','spritesSpike'].flatMap(k=>this.scene[k]||[])]);
  if(occupied.has(item)||[...occupied].some(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&inside(Math.floor(o.x/z),Math.floor(o.y/z))))return null;
  if(portalType===10&&![...occupied].some(o=>o.props?.subtipo==='porta'&&Math.floor(o.x/z)===p.x&&Math.floor(o.y/z)===p.y&&e.restricoes?.some(r=>r.tipo==='KeyAndDoorAgent'&&r.id===o.doorId)))return null;
  return {room:{x:b.x,y:b.y,w,h},entry:[t.x,t.y],portal:[p.x,p.y],portalType};
 }
 gerarAgenteAuxiliar(room,item,level,manager){const start=Date.now();level=Math.max(1,Math.min(4,Math.ceil(Number(level)||1)));const g=this.geometry(manager.mapGraph,room,item),record={roomId:room.roomId,level,w:room.roomWidth,h:room.roomHeight};if(!g){this.attempts.push({...record,reason:'geometry',ms:Date.now()-start});return false;}
 const pc=this.scene.pc,body={w:pc.w,h:pc.h,standardSpd:pc.standardSpd||135,collisionBox:{...pc.collisionBox},hurtBox:{...pc.hurtBox}};const result=BMMimicCornerPlanner.plan({...g,level,seed:`${this.seed}:mimic:${room.roomId}:${level}`,collision:CollisionSystem,body,maxAttempts:this.maxAttempts});if(!result.accepted){this.attempts.push({...record,reason:result.reason,attempts:result.attempts,failures:result.failures,ms:Date.now()-start});return false;}
 const f=result.layout;for(const [x,y] of [...f.walls,f.gate])this.map.cells[x][y].tipo=6;BMMimicDungeonRuntime.mount(this.scene,this.stage,room,f,item);room.bmMimic={level,layout:f,portalType:g.portalType,inputs:result.inputs,native:result.native,difficulty:result.difficulty};this.rooms.push({...record,entry:g.entry,portalType:g.portalType,attempts:result.attempts,failures:result.failures,style:f.style,mode:f.mode,kind:f.objective.kind,metrics:result.metrics,ms:Date.now()-start});return true;}
 report(){return {tickets:this.tickets||[],rooms:this.rooms,attempts:this.attempts,fallbacks:this.fallbacks,...(this.budget?{lottery:this.budget.report()}:{} )};}
 static register(manager){MimicPuzzleAgent.current=null;const policy=MimicPuzzlePolicy;if(!policy.config().aux)return;const stage=gerenciador.estagios[0],a=new MimicPuzzleAgent({map:stage.mapa,stage,scene:cena1,seed:seedValueURL});MimicPuzzleAgent.current=a;manager.auxAgents.set(a.defaultTag,{agent:a,chance:policy.settings.chance,factor:policy.settings.factor});}
}
globalThis.MimicPuzzleAgent=MimicPuzzleAgent;
