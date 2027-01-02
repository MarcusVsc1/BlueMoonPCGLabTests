/* BM_ANTECHAMBER_V1 — the preparation room in play: its fixed decoration, handed to the common decorator, and the gate that opens
 * when the phase is ready. The composition comes from AdventurePreparation and the art from the theme, so another phase only needs
 * an `antechamber` entry in its theme. Reads no seed, no density and no RNG. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventurePreparation'):root.BMAdventurePreparation,common?require('../model/AdventureDecorationCatalog'):root.BMAdventureDecorationCatalog);if(common)module.exports=api;else root.BMAdventureAntechamberRuntime=api;})(globalThis,function(root,R,C){'use strict';
const Campaign=()=>root.BMAdventureCampaign;
const Z=32,SCALE=Z/48,WALL=6,{gate}=R.layout,{shown:SHOWN,opening:OPENING}=R.timing,ROOM=R.descriptor().id;
const light=new URLSearchParams(root.location?.search||'').get('bmAdventureAntechamberLight')!=='0';
const inside=s=>s?._bmMode==='adventure'&&s._bmAdventure?.preparationFlow===true&&s._bmAdventure.roomId===ROOM;
// A phase without its own theme yet borrows the first one.
const themeOf=s=>C.room(Campaign()?.themeOf(s._bmAdventure))??C.room(C.FIRST);
if(root.assetsMng)for(const theme of [...Object.values(C.themes),...Object.values(C.rooms)])for(const g of [theme.antechamber?.gate,...Object.values(theme.sheets)])if(g&&!root.assetsMng.img(g.asset))root.assetsMng.loadImage(g.asset,g.src);

/* ---- fixed rooms ---- composition and drawing of any room given as a matrix and a layout of roles. gateOf(scene) gives
 * {phase,t,error} of its gate; closed: cells that read as wall once the room shuts them. */
const canvas=(w,h)=>{const o=root.document.createElement('canvas');o.width=w;o.height=h;return o;};
const usable=i=>i&&i.complete!==false&&i.naturalWidth>0;
const halos=new Map(); // one per colour
function fixture({matrix,layout,index,gateOf,shut=null,role='antechamber'}){
const {gate,stairs,carpet,tall,pieces,ornaments,light:own}=layout,columns=matrix[0].length,lines=matrix.length;
const occupancy=extra=>{const w=new Uint8Array(columns*lines);for(let x=0,i=0;x<columns;x++)for(let y=0;y<lines;y++,i++)w[i]=matrix[y][x]===WALL||extra?.some(c=>c.x===x&&c.y===y)?1:0;return w;};
const walls=occupancy(),masonry=Object.freeze({walls,tall,endless:true}),sealed=shut&&Object.freeze({walls:occupancy(shut),tall,endless:true});
const area=({x,y,w,h})=>Array.from({length:w*h},(_,i)=>(y+(i/w|0))*columns+x+i%w);
const sources=new Map();
function source(s){const theme=themeOf(s);let o=sources.get(theme);if(o)return o;
 const {stone}=theme.antechamber,roles={...theme.antechamber.roles,...theme.antechamber[role]},style=own?.carpet??theme.antechamber.carpet,place=({role,...p})=>Object.freeze({...p,element:roles[role]??role}),items=pieces.map(place),floor=[...Array(columns*lines).keys()].filter(i=>!walls[i]);
 const plan=Object.freeze({theme:theme.id,width:columns,height:lines,regions:[{kind:'entrance',id:0,cells:floor,hall:null,volumes:items.length,floor:style?{type:'runner',style,cells:area(carpet)}:null}],region:matrix.flat().map(v=>v===WALL?-1:0),blocked:new Uint8Array(columns*lines),items,hidden:[],
  walls:ornaments.filter(o=>roles[o.role]!==null).map(place),flights:stairs&&stone?[{...stairs,stone,carpet:{style,x:carpet.x,w:carpet.w},runner:null,kinds:['entrance'],cells:area(stairs)}]:[]});
 sources.set(theme,o=Object.freeze({published:plan,mapId:index,matrix,theme,plan,volumes:Object.freeze({items}),effects}));return o;}

/* ---- drawing ---- between the cached floor and everything that stands on it. */
let frame=null;
const size=G=>G.scale??SCALE,TOP=G=>(gate.y+1)*Z-(G.h-G.from)*size(G);
/* Jambs and lintel: the pale stones of the wall closure laid around the opening. */
function surround(s,G){const mat=root.BMAdventureArchitectureRuntime?.themes[themeOf(s).id],img=mat&&s.assets.img(mat.sheet);if(!usable(img))return null;if(frame?.img===img)return frame;
 const h=Math.ceil((G.h-G.from)*SCALE)+16,n=gate.w*2+2,o=canvas(n*16,h),c=o.getContext('2d'),stone=(x,y)=>c.drawImage(img,mat.top[0]+24,mat.top[1]+48,24,24,x,y,16,16);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(let y=h-16;y>0;y-=16){stone(0,y);stone((n-1)*16,y);}for(let i=0;i<n;i++)stone(i*16,0);
 return frame={img,canvas:o,x:gate.x*Z-16,y:(gate.y+1)*Z-h};}
function drawGate(s,c,x,y){const G=themeOf(s).antechamber.gate,img=s.assets.img(G.asset),g=gateOf(s),w=G.w*size(G),h=(G.h-G.from)*size(G),left=gate.x*Z+(gate.w*Z-w)/2-x,top=TOP(G)-y,last=G.stages.length-1;
 const f=surround(s,G);if(f)c.drawImage(f.canvas,f.x-x,f.y-y);
 if(!usable(img)){if(g.phase!=='closed'){c.fillStyle='#000';c.fillRect(left,top,w,h);}return;}
 const stage=(i,a)=>{const [first,row]=G.stages[i],col=first+(role==='antechamber'&&themeOf(s).antechamber.camp||0);c.globalAlpha=a;c.drawImage(img,col*G.w,row*G.h+G.from,G.w,G.h-G.from,left,top,w,h);};
 // Few stages: each one holds and then melts into the next.
 const p=g.phase==='open'?last:g.phase==='opening'?g.t/OPENING*last:0,i=Math.min(last,Math.floor(p)),q=Math.max(0,(p-i-.5)/.5);
 stage(i,1);if(i<last&&q>0)stage(i+1,q*q*(3-2*q));c.globalAlpha=1;
 c.fillStyle='rgba(8,10,18,.45)';c.fillRect(left,top,w,3);} // shadow of the lintel
function glow(s,c,x,y){const l=own??themeOf(s).antechamber.glow,now=(root.performance?.now?.()??0)/1000;if(!l)return;
 let halo=halos.get(String(l.color));if(!halo){halos.set(String(l.color),halo=canvas(192,192));const h=halo.getContext('2d'),r=h.createRadialGradient(96,96,4,96,96,96),rgb=l.color.join();r.addColorStop(0,`rgba(${rgb},.42)`);r.addColorStop(.35,`rgba(${rgb},.16)`);r.addColorStop(1,`rgba(${rgb},0)`);h.fillStyle=r;h.fillRect(0,0,192,192);}
 c.globalCompositeOperation='lighter';ornaments.forEach((o,i)=>{if(o.role!==l.role)return;c.globalAlpha=.8+.12*Math.sin(now*5.1+i*2)+.08*Math.sin(now*11.7+i);c.drawImage(halo,(o.x+.5)*Z-96-x,(o.y+1)*Z-(o.half*Z/2-Z)*.6-Z*.6-96-y);});
 c.globalCompositeOperation='source-over';c.globalAlpha=1;}
function effects(s){const c=s.ctx,x=s.cameraX||0,y=s.cameraY||0;c.save();try{c.beginPath();c.rect(-x,-2*Z-y,columns*Z,(lines+2)*Z);c.clip();drawGate(s,c,x,y);
  if(light){const {ambient}=own??themeOf(s).antechamber;if(ambient){c.globalCompositeOperation='multiply';c.fillStyle=ambient;c.fillRect(-x,-2*Z-y,columns*Z,(lines+2)*Z);c.globalCompositeOperation='source-over';}glow(s,c,x,y);}
  const {error,again}=gateOf(s);if(error||again){c.font='bold 12px Arial';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#18121d';c.fillStyle='#ffdf87';const text=again?'Preparando a fase novamente'+'.'.repeat(1+Math.floor((root.performance?.now?.()??0)/400)%3):'A fase não pôde ser preparada. Toque no portão para tentar de novo.',at=[(gate.x+gate.w/2)*Z-x,(gate.y+2)*Z-y];c.strokeText(text,...at);c.fillText(text,...at);}
 }finally{c.restore();}}
return Object.freeze({masonry,sealed,source});}

const antechamber=fixture({matrix:R.matrix(),layout:R.layout,index:R.INDEX,gateOf:s=>state(s)});
const room=s=>inside(s)?antechamber.masonry:null,source=s=>inside(s)?antechamber.source(s):null;

/* ---- gate ---- closed -> opening -> open, once per map of the room: a restart brings a new map and a closed gate. */
const gates=new WeakMap();
function state(s){let g=gates.get(s.map);if(!g)gates.set(s.map,g={phase:'closed',shown:0,t:0,error:null,again:false,near:false});return g;}
const isOpen=s=>state(s).phase==='open';
/* One step of simulated time. `pending`: the planning is still running. `prepare`: leaves the phase published, or throws.
 * It is told when the player asks again after a failure, and says false when that goes on in the background.
 * Paused, covered and hidden frames never get here, so `shown` counts only what the player saw. */
function step(s,dt,pending,prepare){const g=state(s);dt=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
 if(g.phase==='open')return;
 if(g.phase==='opening'){g.t+=dt;if(g.t>=OPENING-1e-9){g.phase='open';for(const {x,y} of gate.cells)s.map.cells[x][y].tipo=0;}return;}
 g.shown+=dt;if(pending||g.shown<SHOWN-1e-9)return;
 // A failed preparation keeps the gate shut; touching it tries again.
 const near=s.pc.y<(gate.y+1.5)*Z&&s.pc.x>=gate.x*Z&&s.pc.x<(gate.x+gate.w)*Z,again=!!g.error&&near&&!g.near;g.near=near;if(g.error&&!again)return;
 try{g.again=prepare(again)===false;g.error=null;if(g.again)return;}catch(error){g.again=false;g.error=String(error?.message||error);root.console?.error?.('[Blue Moon] Fase não preparada:',error);return;}
 g.phase='opening';g.t=0;const {sound}=themeOf(s).antechamber.gate;
 try{if(sound)s.assets.play(sound);}catch(error){root.console?.warn?.('[Blue Moon] som do portão',error);}}

const status=s=>{if(!inside(s))return null;const {phase,shown,t,error,again}=state(s);return {phase,shown,t,error,again};};
return Object.freeze({fixture,OPENING,room,source,step,isOpen,status});});
