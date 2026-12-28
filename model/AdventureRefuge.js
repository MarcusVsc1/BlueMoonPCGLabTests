/* BM_REFUGE_V1 — the Astral Refuge, where Lyra rests between two phases: its fixed geometry, collision, areas and ambient motion.
 * Pure data and functions. It never reads the seed, the theme or the phase, and it is not a node of any graph.
 * Its cells are half tiles (16 px): only this room uses them, and the speed and the boxes of the characters stay in pixels. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureRefuge=api;})(globalThis,function(){'use strict';
const CELL=16,COLS=54,ROWS=40,W=COLS*CELL,H=ROWS*CELL,CAMERA=2,VOID=13; // the 860x640 canvas, centred. 13 is solid even for noclip.

/* ---- geometry ---- rectangles in cells with cut corners, symmetric around the middle of the canvas. */
const plate=(x0,y0,x1,y1,cut=0)=>({x0,y0,x1,y1,cut}),mirror=p=>({...p,x0:COLS-1-p.x1,x1:COLS-1-p.x0});
const inside=(p,x,y)=>{if(x<p.x0||x>p.x1||y<p.y0||y>p.y1)return false;return Math.min(x-p.x0,p.x1-x)+Math.min(y-p.y0,p.y1-y)>=p.cut;};
// Linked islands, by number of destinations. portals: [x in px, row].
const plans={
 2:{plates:[plate(12,13,20,17,1),mirror(plate(12,13,20,17,1)),plate(12,22,41,32,3)],bridges:[plate(15,18,17,21),mirror(plate(15,18,17,21))],aion:26,portals:[[264,13],[600,13]]},
 1:{plates:[plate(21,13,32,17,1),plate(12,22,41,32,3)],bridges:[plate(25,18,28,21)],aion:26,portals:[[432,13]]}
};
/* aion: whether Aion is here; without him only his place remains.
 * grid: 0 void, 1 platform, 2 bridge. solid: bases standing on the floor. half: half width in cells of the base of a portal, whose
 * middle stays open. Points in world px; y of a portal is its base line. */
function layout(plan,half=2,aion=true){const grid=Array.from({length:ROWS},()=>Array(COLS).fill(0)),solid=new Set();
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)grid[y][x]=plan.plates.some(q=>inside(q,x,y))?1:plan.bridges.some(q=>inside(q,x,y))?2:0;
 const portals=plan.portals.map(([x,row])=>{const col=x/CELL;for(let k=Math.floor(col-half);k<Math.ceil(col+half);k++)if(Math.abs((k+.5)*CELL-x)>CELL)solid.add(row*COLS+k);return {x,y:(row+1)*CELL};});
 if(aion)for(const x of [26,27])solid.add(plan.aion*COLS+x);
 return {plates:plan.plates,bridges:plan.bridges,grid,solid,portals,aion:{x:W/2,y:(plan.aion+1)*CELL-2},start:{x:W/2,y:31*CELL+8}};}
const walkable=(l,x,y)=>!!l.grid[y]?.[x]&&!l.solid.has(y*COLS+x);
const matrix=l=>l.grid.map((r,y)=>r.map((_,x)=>walkable(l,x,y)?0:VOID));
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
/* The room as the phases mount it: same fields of the other fixed rooms, with its own cell size. */
const room=(n,aion)=>{const l=layout(plans[n],2,aion);return {id:'astral-refuge-'+n+(aion?'':'-alone'),role:'interlude',aion,size:CELL,columns:COLS,lines:ROWS,matrix:matrix(l),start:l.start,layout:l};};
const rooms=freeze({1:room(1,true),2:room(2,true)}),alone=freeze({1:room(1,false),2:room(2,false)});

/* ---- areas ---- measured at the feet of Lyra. */
// Aion: in front and beside, a step away from the base; never from behind.
const TALK=Object.freeze({x:44,up:12,down:44});
const near=(l,p)=>Math.abs(p.x-l.aion.x)<=TALK.x&&p.y>=l.aion.y-6-TALK.up&&p.y<=l.aion.y-6+TALK.down;
/* Lyra looks at Aion: direcao is 0 down, 1 left, 2 right, 3 up. Between two directions, both do: no exact alignment is asked. */
const facing=(l,p)=>{const dx=l.aion.x-p.x,dy=l.aion.y-6-p.y,ahead=[dy,-dx,dx,-dy][p.direcao],aside=p.direcao===1||p.direcao===2?dy:dx;return ahead>0&&ahead>=Math.abs(aside)/2;};
// The passage begins inside the arch, past its base line: standing before a portal never crosses it.
const DEPTH=2;
const crossing=(g,p)=>Math.abs(p.x-g.x)<=CELL*1.5&&p.y<g.y-DEPTH&&p.y>g.y-CELL;
// How close Lyra is to a portal, 0 to 1: only the brightness follows it.
const approach=(g,p)=>Math.max(0,Math.min(1,(110-Math.hypot(p.x-g.x,p.y-g.y-14))/80));

/* ---- autotile ---- one 24 px quadrant of an A2 block per cell. at(i,j): does this cell belong to the shape? */
function quadrant(at,i,j){const n=at(i,j-1),s=at(i,j+1),w=at(i-1,j),e=at(i+1,j);
 if(n&&s&&w&&e){const d=[[-1,-1,0,0],[1,-1,1,0],[-1,1,0,1],[1,1,1,1]].find(([a,b])=>!at(i+a,j+b));if(d)return [48+d[2]*24,d[3]*24];}
 return [(!w?0:!e?3:1+(i&1))*24,48+(!n?0:!s?3:1+(j&1))*24];}
const hash=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return v-Math.floor(v);};
/* Cloud shapes, in cells: unions of ellipses, at least two cells wide everywhere so that every quadrant has a drawing. */
const blob=list=>{const raw=(x,y)=>list.some(([cx,cy,rx,ry])=>((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1);
 return (x,y)=>[[0,0],[-1,0],[0,-1],[-1,-1]].some(([a,b])=>raw(x+a,y+b)&&raw(x+a+1,y+b)&&raw(x+a,y+b+1)&&raw(x+a+1,y+b+1));};
/* Clouds hugging the stone: [cx,cy,rx,ry,light]. even: the symmetric first version, approved in 15K.1A. */
function puffs(l,even=false){const e=[];
 for(const p of l.plates){const w=p.x1-p.x0+1,b=p.y1+1;
  if(b>=32&&even)e.push([p.x0+1,b+4.2,5,2],[p.x0+w*.27,b+6,5.5,1.8],[p.x1,b+4.2,5,2],[p.x1+1-w*.27,b+6,5.5,1.8]);
  else if(b>=32)e.push([p.x0+1.4,b+3.6,6.4,2.5,1.04],[p.x0+w*.3,b+5.7,4.2,1.5,.9],[p.x0+w*.58,b+6.4,6.2,1.7,.84],[p.x1-4.6,b+5.6,4.4,1.8,.93],[p.x1-.4,b+4.5,4.6,1.9,1.04]);
  else e.push([p.x0+.2,b+3.9,3,1.6],[p.x1+.8,b+3.9,3,1.6]);}
 for(const b of l.bridges)e.push([b.x0-.2,b.y0+3.1,2.3,1.4],[b.x1+1.2,b.y0+3.1,2.3,1.4]);
 return e;}
/* Rock under a platform: depth in px below the front face, u from 0 to 1 along the width. */
const rock=(u,w,seed)=>{const body=Math.min(50,w*.34)*(1-Math.abs(2*u-1)**2.6),k=u*w/26,i=Math.floor(k),f=k-i;return Math.max(3,Math.round((body*(.72+.28*hash(seed+i*3.1))+9*(1-Math.abs(2*f-1))*hash(seed+i))/4)*4);};

/* ---- ambient ---- functions of the elapsed seconds: the frame rate cannot change them. */
const levitation=t=>Math.round(1.5-1.5*Math.cos(t*Math.PI*2/3.4));
const seal=t=>({angle:t*Math.PI*2/40,alpha:.55+.07*Math.sin(t*1.1)}); // one turn in 40 s
const star=(i,t)=>{let x=hash(i*7.3)*860,y=hash(i*3.7+2)*270;if(Math.hypot(x-430,y-183)<150){x=x<430?x-190:x+190;}return {x:Math.round(x),y:Math.round(y),alpha:.25+.55*(.5+.5*Math.sin(t*(.5+hash(i)*.7)+i*2.4))};};
const mote=(i,t)=>{const life=9+hash(i*5.1)*8,p=(t/life+hash(i*2.9))%1;return {x:90+hash(i*9.7)*680+Math.sin(t*.35+i)*10,y:300+hash(i*4.3)*300-p*70,alpha:Math.sin(p*Math.PI)*.6};};
const drift=(i,t,span,w)=>((hash(i*6.1)*span+t*(2.5+hash(i*1.7)*3))%span)-w;
return Object.freeze({CELL,COLS,ROWS,W,H,CAMERA,VOID,TALK,DEPTH,plate,mirror,plans,layout,walkable,matrix,rooms,alone,near,facing,crossing,approach,quadrant,hash,blob,puffs,rock,levitation,seal,star,mote,drift});});
