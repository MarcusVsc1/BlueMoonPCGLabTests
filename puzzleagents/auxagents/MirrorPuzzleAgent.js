'use strict';
/* MirrorAgentModule: independent component; explicit dependencies. */
(function(root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory;
    else root.MirrorAgentModule = factory(root.MirrorRoomPlanner, root.MirrorPuzzleRuntime, root.MirrorCombatPlanner, AuxAgent);
})(globalThis, function({planRoom},runtime,{planCombat},BaseAgent) {
// Natural lottery and explicit diagnostic override share the same mounting logic.
const D=[[0,1],[-1,0],[1,0],[0,-1]],key=p=>`${p.x},${p.y}`;
const donors=new Set(['SwitchAgent','FireballTrapAgent','IceRoomAgent','SpikeAgent','MirrorPuzzleAgent']);
const fail=reason=>({ok:false,reason});
function inspect(manager,room,map,scene,stage){
 const t=room.tag||{},item=t.collectible,w=room.roomWidth,h=room.roomHeight,b=room.cells?.[0];
 if(t.tipo!=='colecionável'||!donors.has(t.auxiliar)||!['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)||item?.props?.tipo!=='objeto'||item?.props?.subtipo!=='colecionavel'||item.onGet||room.bmPathSlot||room.bmAbyssPlan||room.restricoes?.length)return fail('protected-role');
 if(!b||![w,h,b.x,b.y].every(Number.isInteger)||Math.min(w,h)<5||Math.max(w,h)>10||room.cells.length!==w*h||new Set(room.cells.map(key)).size!==w*h||map.SIZE!==32)return fail('rectangle');
 const own=new Set(room.cells.map(key)),tile=(x,y)=>map.cells[x]?.[y],inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+w&&y<b.y+h;
 for(let x=b.x;x<b.x+w;x++)for(let y=b.y;y<b.y+h;y++)if(!own.has(`${x},${y}`)||tile(x,y)?.tipo!==0||tile(x,y)?.bmAbyssTerrain)return fail('non-plain');
 const edges=manager.mapGraph.getCorridorsFromRoom(room),terminals=room.terminalCells||[];
 // Exclusively a dead-end AuxAgent in this integration trial, never a transit challenge.
 if(manager.mapGraph.getNeighbors(room).length!==1||edges.length!==1||terminals.length!==1)return fail('not-dead-end');
 const e=edges[0],p=e.fromRoom===room.roomId?e.cells?.[0]:e.toRoom===room.roomId?e.cells?.at(-1):null,c=terminals[0];
 if(!p||!own.has(key(c))||inside(p.x,p.y))return fail('portal');
 const direction=D.findIndex(([dx,dy])=>p.x===c.x+dx&&p.y===c.y+dy);if(direction<0)return fail('portal');
 const occupied=[...new Set([...(stage.sprites||[]),...['spritesE','spritesO','spritesPoder','spritesTP','spritesEV','spritesSpike'].flatMap(k=>scene[k]||[])])];
 const at=(o,x,y)=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&Math.floor(o.x/32)===x&&Math.floor(o.y/32)===y;
 const portalType=tile(p.x,p.y)?.tipo;let door=null;
 if(portalType===10){
  // A native locked door at the declared corridor endpoint is not a second entry.
  const doors=occupied.filter(o=>at(o,p.x,p.y)&&o.props?.tipo==='objeto'&&o.props?.subtipo==='porta'&&e.restricoes?.some(r=>r.tipo==='KeyAndDoorAgent'&&r.id===o.doorId));
  if(doors.length!==1)return fail('portal');door=doors[0];
 }else if(portalType!==4)return fail('portal');
 // Side walls remain mandatory. A bend in OUR corridor may occupy a diagonal
 // corner; emitters/receivers are cardinal and never use a corner tile.
 const corridor=new Set(e.cells.map(key)),cornerBends=[];
 for(let x=b.x-1;x<=b.x+w;x++)for(let y=b.y-1;y<=b.y+h;y++)if(!inside(x,y)&&!(x===p.x&&y===p.y)){
  const corner=(x===b.x-1||x===b.x+w)&&(y===b.y-1||y===b.y+h),v=tile(x,y)?.tipo;
  if(corner&&v===4&&corridor.has(`${x},${y}`)){cornerBends.push({x,y});continue;}
  if(v!==6&&!(corner&&v===9))return fail('open-or-modified-boundary');
 }
 // Only the identified native door is exempted, not arbitrary objects on the portal.
 if(occupied.includes(item)||occupied.some(o=>o!==item&&o!==door&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&Math.floor(o.x/32)>=b.x-1&&Math.floor(o.x/32)<=b.x+w&&Math.floor(o.y/32)>=b.y-1&&Math.floor(o.y/32)<=b.y+h))return fail('occupied');
 const reward={x:b.x+Math.floor(w/2),y:b.y+Math.floor(h/2)};
 // Native SpikeAgent, SwitchAgent and FireballTrapAgent use exact pixel centre.
 const rewardPixel={x:(b.x+w/2)*map.SIZE,y:(b.y+h/2)*map.SIZE};
 return {ok:true,descriptor:{id:room.roomId,role:'aux',hub:false,occupied:false,geometryVerified:true,x:b.x,y:b.y,width:w,height:h,entries:[{x:c.x,y:c.y,direction}],reward,rewardPixel},item,geometry:{portalType,doorId:door?.doorId??null,cornerBends}};
}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
class MirrorPuzzleAgent extends BaseAgent {
 constructor({map,stage,scene,C,SpriteClass,seed,roomId=null,maxAttempts=350,maxRooms=1,createEnemy=null,natural=false}={}){super();this.defaultTag="MirrorPuzzleAgent";this.open=true;Object.assign(this,{map,stage,scene,C,SpriteClass,seed,roomId,maxAttempts,maxRooms,createEnemy,natural});this.attempts=[];this.mounted=null;this.rooms=[];this.combat=new Map();this.generation=[];this.fallbacks=[];}
 get lateReplacementEligible(){return false;}
 gerarTagAuxiliar(graph,room){
  const t=room.tag||{};
  if(!this.open||t.auxiliar!=null||t.tipo!=='colecionável'||!['KeyAndDoorAgent','LavaRoomAgent'].includes(t.subTipo)||!t.collectible||t.collectible.onGet||room.restricoes?.length||graph.getNeighbors(room).length!==1||room.terminalCells?.length!==1)return false;
  if(graph.getNeighbors(room).some(r=>r.tag?.auxiliar==='MirrorPuzzleAgent'))return false;
  t.auxiliar='MirrorPuzzleAgent';return true;
 }
 beginPopulation(manager,ordered){
  this.manager=manager;this.open=false;runtime.installDungeon(Scene,CollisionSystem,Sprite);
  if(this.natural){this.tickets=ordered.filter(r=>r.tag?.auxiliar===this.defaultTag).map(r=>r.roomId);this.weightAfterDraw=manager.auxAgents.get(this.defaultTag).chance;}
 }
 gerarAgenteAuxiliar(room,item,level,manager){return this.populate(manager,room,level);}
 replacementPolicy(room,level,manager){return {excluded:new Set([...manager.auxAgents].filter(([,v])=>v.agent.lateReplacementEligible===false).map(([k])=>k)),level:Math.max(1,Math.min(4,Math.ceil(Number(level)||1))),resetTagInPlace:true};}
 onReplacement(room,level,replacement){this.fallbacks.push({roomId:room.roomId,level,replacement,reason:this.attempts.at(-1)?.reason});}
 populate(manager,room,level){
  if(this.rooms.length>=this.maxRooms||this.roomId!==null&&room.roomId!==this.roomId)return false;
  if(this.natural&&room.tag?.auxiliar!=='MirrorPuzzleAgent')return false;
  const started=Date.now();level=Math.max(1,Math.min(4,Math.ceil(Number(level)||1)));const info=inspect(manager,room,this.map,this.scene,this.stage);if(!info.ok){this.attempts.push({roomId:room.roomId,level,width:room.roomWidth,height:room.roomHeight,reason:info.reason});return false;}
  // Keep the historical seed salt: changing it would change every existing layout.
  const seed=hash(`${this.seed}:${room.roomId}:${level}:mirror4b`);
  const p=planRoom(info.descriptor,{seed,level,maxAttempts:this.maxAttempts});
  if(this.natural)this.generation.push({roomId:room.roomId,level,width:room.roomWidth,height:room.roomHeight,ms:Date.now()-started,geometry:info.geometry,status:p.status,attempt:p.attempt,reason:p.reason,rejections:p.rejections,search:p.search});
  if(p.status!=='planned'){this.attempts.push({roomId:room.roomId,level,reason:p.reason||p.status,attempt:p.attempt});return false;}
  const specs=this.createEnemy?planCombat(info.descriptor,p.worldLayout,level,seed):[];
  if(specs===null){this.attempts.push({roomId:room.roomId,level,reason:'combat-no-safe-spawn'});return false;}
  const enemies=specs.map(v=>{const e=this.createEnemy(v.type,v.x,v.y);if(!e||e.props?.tipo!=='npc'||e.x!==(v.x+.5)*32||e.y!==(v.y+.5)*32)throw Error('Fábrica nativa de inimigos incompatível');e.drop=null;e.props={...e.props,bmMirrorEnemy:true};return e;});
  const original=room.tag.auxiliar;if(!runtime.mountDungeon(this.scene,this.map,this.stage,p.worldLayout,info.item,room.roomId,this.C,this.SpriteClass)){this.attempts.push({roomId:room.roomId,reason:'mount-refused'});return false;}
  room.tag.auxiliar='MirrorPuzzleAgent';room.bmMirror={level,seed,worldLayout:p.worldLayout,score:p.difficulty.score,combat:specs};
  for(const e of enemies)this.scene.adicionar(e);this.combat.set(room.roomId,enemies);
  const mounted={roomId:room.roomId,original,level,seed,score:p.difficulty.score,attempt:p.attempt,geometry:info.geometry,entry:info.descriptor.entries[0],reward:info.descriptor.reward,rewardPixel:info.descriptor.rewardPixel,mirrors:p.worldLayout.mirrors.length,receivers:p.worldLayout.receivers.length,enemies:specs};this.rooms.push(mounted);this.mounted=this.rooms[0];return true;
 }
 report(){return {stage:'native',mode:this.natural?'natural':'opt-in-rooms',generation:this.generation.slice(),fallbacks:this.fallbacks.slice(),maxRooms:this.maxRooms,mounted:this.mounted,rooms:this.rooms.slice(),attempts:this.attempts.slice(),runtime:runtime.dungeonStatus(this.map),runtimes:runtime.dungeonStatuses(this.map).map(r=>({...r,enemiesAlive:(this.combat.get(r.roomId)||[]).filter(e=>e.vidas>0&&this.scene.spritesE.includes(e)&&!this.scene.toRemove.includes(e)).length}))};}
}
return {MirrorPuzzleAgent,inspect,hash};
});

// Browser registration uses the native weighted lottery; no dependency on diagnostics.
if(typeof module!=='object'||!module.exports)(function(root){'use strict';
const api=root.MirrorAgentModule;
const {MirrorPuzzleAgent}=api;
root.MirrorPuzzleAgent=MirrorPuzzleAgent;
const q=new URLSearchParams(root.location.search),enabled=q.get('bmMirrorDungeon')==='1'&&!q.has('bmMagicLab')&&!q.has('bmProjectileLab'),rawId=q.get('bmMirrorRoom'),rawMax=q.get('bmMirrorMax');
const natural=!enabled&&q.get('bmMirrorNatural')!=='0'&&!q.has('bmMagicLab')&&!q.has('bmProjectileLab');
let current=null;
api.current=()=>current;
api.mode=()=>natural?"natural":enabled?"diagnostic":"disabled";
const settings=Object.freeze({chance:1,factor:0.5});
api.settings=settings;
function make(naturalMode){const stage=gerenciador.estagios[0];return new MirrorPuzzleAgent({map:stage.mapa,stage,scene:cena1,C:CollisionSystem,SpriteClass:Sprite,seed:seedValueURL,roomId:naturalMode||rawId===null?null:Number(rawId),maxRooms:naturalMode?Number.MAX_SAFE_INTEGER:rawId!==null?1:Number(rawMax||1),natural:naturalMode,createEnemy:(type,x,y)=>gerenciador.criarInimigo(type,x,y)});}
MirrorPuzzleAgent.register=api.register=function(manager){current=null;if(natural){current=make(true);manager.auxAgents.set(current.defaultTag,{agent:current,...settings});}else if(enabled){if(rawId!==null&&!/^\d+$/.test(rawId))throw Error('bmMirrorRoom deve ser ID inteiro');if(rawMax!==null&&!/^[1-3]$/.test(rawMax))throw Error('bmMirrorMax deve ser 1, 2 ou 3');manager.auxiliaryOverrides.push({beginPopulation(){root.MirrorPuzzleRuntime.installDungeon(Scene,CollisionSystem,Sprite);current=make(false);},populate:(room,level)=>current.populate(manager,room,level)});}};
})(globalThis);
