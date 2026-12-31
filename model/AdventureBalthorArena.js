/* BM_BALTHOR_V1 — the arena of Balthor: only measures, in pixels of the map. No theme, image or canvas here. The hall, the pyramid that
 * opens, the four towers and where Lyra may stand: her walk here is finer than the grid, so it is asked one step at a time (free). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBalthorArena=api;})(globalThis,function(){'use strict';
const Z=32,FLOOR=0,WALL=6,COLUMNS=27,LINES=17,HALF=6; // HALF: half of the 12 px body of Lyra
const hall=Object.freeze({x:3*Z,y:3*Z,w:21*Z,h:12*Z}),entrance=Object.freeze({x:12*Z,y:15*Z,w:3*Z,h:2*Z}),exit=Object.freeze({x:12*Z,y:Z,w:3*Z,h:2*Z}),CX=hall.x+hall.w/2,start=Object.freeze({x:CX,y:entrance.y+16});
const FACE=32,LEDGE=16,SIDE=32,TOP=Object.freeze({w:192,h:80}),STAIR=96,FRONT=392;
const inside=(p,r,m=0)=>p.x>=r.x+m&&p.x<=r.x+r.w-m&&p.y>=r.y+m&&p.y<=r.y+r.h-m,cross=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,round=(x,y,h=HALF)=>({x:x-h,y:y-h,w:h*2,h:h*2});
/* Tiers from the ground up. `sill` is the solid drawing of a tier (surface plus front face): Lyra is never hidden by the pyramid. */
function pyramid(n){const list=[];let back=FRONT-FACE*n-LEDGE*(n-1)-TOP.h;const height=FRONT-back;
 for(let i=0;i<n;i++){const up=n-1-i,w=TOP.w+2*SIDE*up,foot=FRONT-(FACE+LEDGE)*i,edge=foot-FACE,y=back+LEDGE*up;list.push(Object.freeze({i,surface:{x:CX-w/2,y,w,h:edge-y},face:{x:CX-w/2,y:edge,w,h:FACE},sill:{x:CX-w/2,y,w,h:foot-y}}));}
 const top=list[n-1].surface,edge=top.y+top.h,anchor={x:CX,y:top.y+44};
 return Object.freeze({tiers:list,top,stair:{x:CX-STAIR/2,y:edge,w:STAIR,h:FRONT-edge},base:{x:list[0].sill.x,y:back,w:list[0].sill.w,h:height},anchor,front:FRONT});}
/* Solid body of the dragon on the platform. */
const dragonBody=(p,size)=>{const w=Math.round(size*.5);return {x:CX-w/2,y:p.top.y,w,h:p.anchor.y-p.top.y};};
/* Order: north-west, north-east, south-east, south-west; one on each diagonal. Position of the feet. */
const towers=Object.freeze([[-232,196],[232,196],[232,428],[-232,428]].map(([dx,y],i)=>Object.freeze({i,x:CX+dx,y,body:{x:CX+dx-15,y:y-20,w:30,h:20},/* 14 px below the feet: a side blow of who stands a little lower still meets the column */hurt:{x:CX+dx-17,y:y-44,w:34,h:58},touch:{x:CX+dx-18,y:y-23,w:36,h:26},low:{x:CX+dx,y:y-4},core:{x:CX+dx,y:y-44}})));
const SIZE=120,shape=pyramid(3),arena=Object.freeze({pyramid:shape,towers,dragon:Object.freeze({size:SIZE,body:dragonBody(shape,SIZE)})});
/* Visible body of the dragon at 120 px, without the clear corners of the sheet: trunk and wings. Centres, as the boxes of the game. */
const parts=a=>{const k=a.dragon.size/120,p=a.pyramid.anchor;return [{offsetX:0,offsetY:-52*k,w:62*k,h:108*k},{offsetX:0,offsetY:-64*k,w:108*k,h:52*k}].map(r=>({...r,x:p.x+r.offsetX,y:p.y+r.offsetY}));};
const raised=(a,x,y)=>inside({x,y},a.pyramid.stair)||inside({x,y},a.pyramid.top);
/* May the body of Lyra be here? open: the stairs may be walked; gate: the entrance is open; way: the northern gate is open. The two levels only touch at the foot of the stairs. */
function free(a,x,y,{open=false,gate=false,way=false}={}){const box=round(x,y),p=a.pyramid;if(raised(a,x,y)){if(!open)return false;const {stair,top}=p,on=inside({x,y},top)&&y<=stair.y;
  if(!on&&(x-HALF<stair.x+3||x+HALF>stair.x+stair.w-3))return false;if(on&&(x-HALF<top.x+6||x+HALF>top.x+top.w-6||y-HALF<top.y+6))return false;if(on&&y+HALF>stair.y-2&&(x-HALF<stair.x+3||x+HALF>stair.x+stair.w-3))return false;return !cross(box,a.dragon.body);}
 const door=gate&&x-HALF>=entrance.x&&x+HALF<=entrance.x+entrance.w&&y+HALF<=entrance.y+entrance.h&&y>=hall.y;
 const out=way&&x-HALF>=exit.x&&x+HALF<=exit.x+exit.w&&y-HALF>=exit.y&&y<hall.y+hall.h;
 if(!door&&!out&&!(box.x>=hall.x&&box.x+box.w<=hall.x+hall.w&&box.y>=hall.y&&box.y+box.h<=hall.y+hall.h))return false;
 if(a.towers.some(t=>cross(box,t.body)))return false;
 if(open&&x-HALF>=p.stair.x+3&&x+HALF<=p.stair.x+p.stair.w-3&&y>=p.front)return true;
 return !p.tiers.some(t=>cross(box,t.sill));}
/* 0 on the ground, number of tiers on the platform. */
const height=(a,x,y)=>{const {stair,top,tiers}=a.pyramid;return inside({x,y},top)&&y<=stair.y?tiers.length:inside({x,y},stair)?tiers.length*(1-(y-stair.y)/stair.h):0;};
const matrix=()=>Array.from({length:LINES},(_,y)=>Array.from({length:COLUMNS},(_,x)=>inside({x:(x+.5)*Z,y:(y+.5)*Z},hall)||inside({x:(x+.5)*Z,y:(y+.5)*Z},entrance)?FLOOR:WALL));
/* Where the reward of the fight waits: cells, the tile at the foot of the stairs first; the others only when Lyra is on it. Coins fall south of it. */
const reward=Object.freeze({cells:Object.freeze([[13,13],[11,13],[15,13]].map(([x,y])=>Object.freeze({x,y}))),coins:Object.freeze({x:CX,y:456})});
return Object.freeze({Z,COLUMNS,LINES,HALF,CX,hall,entrance,exit,start,arena,reward,free,raised,height,matrix,inside,cross,parts});});
