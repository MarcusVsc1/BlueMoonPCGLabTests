/* BM_BOSS_V1 — the fixed rooms around a boss: approach corridor and arena. The interlude after them is the Astral
 * Refuge (AdventureRefuge); only its index is here. They are not graph nodes and
 * never read the seed. Negative map indices keep them inside the phase that is ending; the phase only changes when Lyra leaves
 * the interlude. Roles only: the art comes from the `antechamber` entry of the phase theme. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBalthorArena'):root.BMAdventureBalthorArena,common?require('./AdventureBehemothArena'):root.BMAdventureBehemothArena);if(common)module.exports=api;else root.BMAdventureBossRooms=api;})(globalThis,function(Throne,Colossus){'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const SIZE=32,FLOOR=0,WALL=6,BASE=14,COLUMNS=25,CENTER=12,INDEX=Object.freeze({approach:-2,arena:-3,interlude:-4});
/* niches: a row, or [row, role]; light: lighting of this room instead of the theme's; runner: rows of carpet from the gate.
 * half: half width of the hall; top: first floor row; bays: rows where the side walls open, three cells high; niches: rows of
 * the statues set into the side walls, flush with them; pieces: free-standing [column offset, row, role]. */
function compose({id,role,lines,half,top,bays=[],niches=[],pieces=[],ornaments=[],face=7,light=null,runner=null}){
 const m=Array.from({length:lines},()=>Array(COLUMNS).fill(WALL)),items=[],hung=[];
 for(let y=top;y<lines-1;y++)for(let x=CENTER-half;x<=CENTER+half;x++)m[y][x]=FLOOR;
 const both=(dx,put)=>{for(const x of dx?[CENTER-dx,CENTER+dx]:[CENTER])put(x);};
 for(const y of bays)for(let k=1;k<=3;k++)for(let j=0;j<3;j++)both(half+k,x=>{m[y+j][x]=FLOOR;});
 for(const y of bays)both(half+2,x=>hung.push({x,y:y-1,half:4,role:'torch'}));
 for(const n of niches){const [y,r]=Array.isArray(n)?n:[n,'sentinel'];both(half+1,x=>{m[y][x]=BASE;items.push({x,y,role:r});});}
 for(const [dx,y,r] of pieces)both(dx,x=>{m[y][x]=BASE;items.push({x,y,role:r});});
 for(const [dx,r] of ornaments)both(dx,x=>hung.push({x,y:top-1,half:face,role:r}));
 // South doorway: where Lyra arrives. North gate: three cells wide, in the last row of the northern wall.
 const door=[-1,0,1].map(k=>({x:CENTER+k,y:lines-1}));for(const c of door)m[c.y][c.x]=FLOOR;
 const gate={x:CENTER-1,y:top-1,w:3,cells:[-1,0,1].map(k=>({x:CENTER+k,y:top-1}))};
 return {id,role,index:INDEX[role],columns:COLUMNS,lines,matrix:m,start:{x:CENTER*SIZE+SIZE/2,y:(lines-1)*SIZE+SIZE/2},back:{x:CENTER*SIZE+SIZE/2,y:(top+1)*SIZE},door,gate,
  hall:{x:CENTER-half,y:top,w:half*2+1,h:lines-1-top},
  layout:{gate,facing:3,tall:[{x:CENTER-half,w:half*2+1,half:face}],pieces:items,ornaments:hung,stairs:null,light,carpet:{x:CENTER-1,y:top,w:3,h:runner??lines-top-(role==='arena'?1:0)}}};}
const colonnade=(from,to)=>{const out=[];for(let y=from,i=0;y<=to;y+=4,i++)out.push([3,y,i%2?'sentinel':'column']);return out;};
const rooms=freeze({
 // 34 rows from the doorway to the gate: about eight seconds at Lyra's normal speed.
 approach:compose({id:'boss-approach',role:'approach',lines:38,half:4,top:3,bays:[6,14,22,30],pieces:colonnade(5,33),ornaments:[[3,'torch']]}),
});
/* The arena of Balthor: one geometry, dressed by the theme. It paints itself, so it has no layout; the entrance is two rows deep and the
 * reward has its own place. */
function throne(theme){const T=Throne,Z=T.Z,row=y=>[0,1,2].map(k=>({x:T.entrance.x/Z+k,y})),gy=T.hall.y/Z-1,top=T.entrance.y/Z;
 return {id:'boss-arena',role:'arena',index:INDEX.arena,columns:T.COLUMNS,lines:T.LINES,matrix:T.matrix(),start:{...T.start},back:{x:T.CX,y:(gy+2)*Z},door:[...row(top),...row(top+1)],gate:{x:T.exit.x/Z,y:gy,w:3,cells:row(gy)},
  hall:{x:T.hall.x/Z,y:T.hall.y/Z,w:T.hall.w/Z,h:T.hall.h/Z},layout:null,theme,reward:T.reward};}
/* The arena of Behemoth, dressed by the theme of his form. Without its obstacles: each fight arranges its own (AdventureBehemothFight). The
 * reward falls where he did, as with Talos and Vesper: every free tile of this hall can be reached. */
function colossus(theme){const T=Colossus,Z=T.Z,row=y=>[0,1,2].map(k=>({x:T.entrance.x/Z+k,y})),gy=T.hall.y/Z-1,top=T.entrance.y/Z;
 return {id:'boss-arena',role:'arena',index:INDEX.arena,columns:T.COLUMNS,lines:T.LINES,matrix:T.matrix(),start:{x:T.CX,y:T.entrance.y+Z/2},back:{x:T.CX,y:(gy+2)*Z},door:[...row(top),...row(top+1)],gate:{x:T.gate.x/Z,y:gy,w:3,cells:row(gy)},
  hall:{x:T.hall.x/Z,y:T.hall.y/Z,w:T.hall.w/Z,h:T.hall.h/Z},layout:null,theme};}
/* Arenas belong to a boss and a visual theme together, so they may also name ornaments of that theme. Talos: a single clear hall, statues only inside the walls. */
const hall={id:'boss-arena',role:'arena',lines:13,half:10,top:2,niches:[5,8]},flight={id:'boss-arena',role:'arena',lines:14,half:8,top:2};
const arenas=freeze({'talos-fortaleza':compose({...hall,ornaments:[[3,'banner-navy'],[5,'torch'],[7,'window'],[9,'banner-navy']]}),
 // Vesper: 17 x 11 cells, the most that keeps every row of the floor on the screen. Candles and pilasters only inside the walls, a short
 // carpet so that the shadows read on the stone, and violet light from the windows.
 'vesper-fortaleza':compose({...flight,niches:[[4,'candelabrum'],[7,'hooded'],[10,'candelabrum']],ornaments:[[3,'window'],[5,'banner-wine'],[7,'window']],runner:2,light:{role:'window',color:[176,96,255],ambient:'#ddd6f2',carpet:'wine'}}),
 // The same halls in the rock: what stands and hangs there is of AdventureCavernRooms.
 'talos-cavernas':compose({...hall,niches:[[5,'crystal-azul'],[8,'crystal-azul']]}),'vesper-cavernas':compose({...flight,niches:[[4,'crystal-violeta'],[7,'spire'],[10,'crystal-violeta']]}),
 ...Object.fromEntries(['fortaleza','cavernas','ruinas','santuario'].map(theme=>['balthor-'+theme,throne(theme)])),
 ...Object.fromEntries(['fortaleza','cavernas','ruinas','santuario','vulcao','neve'].map(theme=>['behemoth-'+theme,colossus(theme)]))});
const byIndex=i=>Object.keys(INDEX).find(k=>INDEX[k]===i)??null;
const room=(role,arena)=>role==='arena'?arenas[arena]??null:rooms[role]??null;
const isRoom=(run,i)=>run?.preparationFlow===true&&byIndex(i)!==null;
const inGate=(r,p)=>p.y<(r.gate.y+1)*SIZE&&p.x>=r.gate.x*SIZE&&p.x<(r.gate.x+r.gate.w)*SIZE;
const inDoor=(r,p)=>p.y>=(r.lines-1)*SIZE+SIZE*.7&&p.x>=r.door[0].x*SIZE&&p.x<(r.door.at(-1).x+1)*SIZE;
// Wholly inside the hall, clear of the doorway that is about to close.
const inHall=(r,p,h=12)=>p.y+h/2<r.door[0].y*SIZE-2;
return Object.freeze({INDEX,SIZE,BASE,WALL,rooms,arenas,byIndex,room,isRoom,inGate,inDoor,inHall,compose});});
