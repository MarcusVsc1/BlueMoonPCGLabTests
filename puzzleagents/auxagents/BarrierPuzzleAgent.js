/* Corner-only AuxAgent using native reservation, refusal and replacement. */
class BarrierPuzzleAgent extends AuxAgent {
 constructor({map,stage,scene,seed,maxAttempts=600,rewardType=null}={}){super();this.defaultTag='BarrierPuzzleAgent';Object.assign(this,{map,stage,scene,seed,maxAttempts,rewardType});this.open=true;this.rooms=[];this.attempts=[];this.fallbacks=[];this.rewardUsed=false;}
 get lateReplacementEligible(){return false;}
 elegivel(graph,room){const t=room.tag||{};return !AuxAgent.isHub(room)&&t.tipo==='colecionável'&&['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)&&t.collectible?.props?.tipo==='objeto'&&t.collectible.props.subtipo==='colecionavel'&&!t.collectible.onGet&&!room.restricoes?.length&&graph.getNeighbors(room).length===1&&room.terminalCells?.length===1;}
 gerarTagAuxiliar(graph,room){if(!this.open||room.tag.auxiliar!=null||!this.elegivel(graph,room))return false;room.tag.auxiliar=this.defaultTag;return true;}
 validReservedRoom(graph,room){return this.elegivel(graph,room);}
 beginPopulation(manager,ordered){this.open=false;this.tickets=ordered.filter(r=>r.tag?.auxiliar===this.defaultTag).map(r=>r.roomId);}
 replacementPolicy(room,level,manager){return {...manager.defaultReplacementPolicy(this.defaultTag),level:Math.max(1,Math.min(4,Math.ceil(Number(level)||1)))};}
 onReplacement(room,level,replacement){this.fallbacks.push({roomId:room.roomId,level,replacement});}
 geometry(graph,room,item){
  if(!this.elegivel(graph,room)||room.bmPathSlot||room.bmAbyssPlan||room.bmMirror||item!==room.tag.collectible)return null;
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
  return {w,h,entry:[t.x-b.x,t.y-b.y],portalType};
 }
 gerarAgenteAuxiliar(room,item,level,manager){
  const start=Date.now();level=Math.max(1,Math.min(4,Math.ceil(Number(level)||1)));const g=this.geometry(manager.mapGraph,room,item),record={roomId:room.roomId,level,w:room.roomWidth,h:room.roomHeight};
  if(!g){this.attempts.push({...record,reason:'geometry',ms:Date.now()-start});return false;}
  const result=BarrierPuzzleDifficulty.generate({...g,level,mode:'corner',interiorGoal:true,seed:`${this.seed}:barriers:${room.roomId}:${level}`,maxAttempts:this.maxAttempts});
  if(!result.accepted){this.attempts.push({...record,reason:result.reason,attempts:result.attempts,failures:result.failures,ms:Date.now()-start});return false;}
  let layout=result.layout,bonus=null;const budget=manager.bmBarrierBudget,slot=budget?.propose(room),type=budget?slot?.type:this.rewardType;const plan=BarrierPuzzleRewardPlanner.plan(result,{requested:!!type&&!this.rewardUsed,type:type||'heart'});
  if(plan.included){layout={...layout,explorationReward:plan.reward};bonus=gerenciador.criarPoder(plan.reward.type,room.cells[0].x+plan.reward.cell[0],room.cells[0].y+plan.reward.cell[1]);}
  // Use native wall tiles for fixed partitions (map and terrain consumers see them).
  const r=BarrierPuzzleDungeonRuntime.mount(this.scene,this.stage,room,layout,item,bonus);
  for(const [x,y] of layout.walls)this.map.cells[r.x+x][r.y+y].tipo=6;
  if(bonus){this.rewardUsed=true;if(budget)budget.commit(slot,room);}
  room.bmBarrier={level,layout,difficulty:result.difficulty,portalType:g.portalType,attempts:result.attempts};
  const combat=globalThis.BarrierPuzzleCombat?.spawn(r,layout,level,`${this.seed}:barrier-combat:${room.roomId}`,gerenciador,this.scene);if(combat)room.bmBarrier.combat=combat;
  this.rooms.push({...record,...(combat?{combat}:{}),origin:{x:r.x,y:r.y},entry:g.entry,portalType:g.portalType,attempts:result.attempts,topology:layout.topology,variant:layout.variant,reward:!!bonus,minToggles:result.difficulty.directions[0].minToggles,ms:Date.now()-start});return true;
 }
 report(){return {tickets:this.tickets||[],rooms:this.rooms,attempts:this.attempts,fallbacks:this.fallbacks,rewardUsed:this.rewardUsed};}
 static register(manager){BarrierPuzzleAgent.current=null;const q=new URLSearchParams(globalThis.location.search);if(!BarrierPuzzlePolicy.config().aux)return;const stage=gerenciador.estagios[0],rewardType=({red:'heart',blue:'manaHeart'})[q.get('bmBarrierReward')]||null;const a=new BarrierPuzzleAgent({map:stage.mapa,stage,scene:cena1,seed:seedValueURL,rewardType});BarrierPuzzleAgent.current=a;manager.auxAgents.set(a.defaultTag,{agent:a,chance:BarrierPuzzlePolicy.settings.chance,factor:BarrierPuzzlePolicy.settings.factor});}
}
globalThis.BarrierPuzzleAgent=BarrierPuzzleAgent;
