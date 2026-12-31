/* Laboratory of Balthor (15L.2A, 15L.2B) — A. FUNCTIONAL STRUCTURE: only measures, in pixels of the map. No theme, image or canvas here;
 * changing the finish never changes this file. Every number is a proposal of the laboratory. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMBalthorStructure=api;})(globalThis,function(){'use strict';
const Z=32,FLOOR=0,WALL=6,COLUMNS=27,LINES=17,HALF=6; // HALF: half of the 12 px body of Lyra
const hall=Object.freeze({x:3*Z,y:3*Z,w:21*Z,h:12*Z}),entrance=Object.freeze({x:12*Z,y:15*Z,w:3*Z,h:2*Z}),exit=Object.freeze({x:12*Z,y:Z,w:3*Z,h:2*Z}),CX=hall.x+hall.w/2,start=Object.freeze({x:CX,y:hall.y+hall.h-18});
const FACE=32,LEDGE=16,SIDE=32,TOP=Object.freeze({w:192,h:80}),STAIR=96,FRONT=392; // 15L.2B: 16 px further south, away from the plants of the gate of the Ruínas
const inside=(p,r,m=0)=>p.x>=r.x+m&&p.x<=r.x+r.w-m&&p.y>=r.y+m&&p.y<=r.y+r.h-m,cross=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,round=(x,y,h=HALF)=>({x:x-h,y:y-h,w:h*2,h:h*2});
/* Tiers from the ground up. `sill` is the solid drawing of a tier (surface plus front face): Lyra is never hidden by the pyramid. */
function pyramid(tiers){const n=Number(tiers),list=[];let back=FRONT-FACE*n-LEDGE*(n-1)-TOP.h;const height=FRONT-back;
 for(let i=0;i<n;i++){const up=n-1-i,w=TOP.w+2*SIDE*up,foot=FRONT-(FACE+LEDGE)*i,edge=foot-FACE,y=back+LEDGE*up;list.push(Object.freeze({i,surface:{x:CX-w/2,y,w,h:edge-y},face:{x:CX-w/2,y:edge,w,h:FACE},sill:{x:CX-w/2,y,w,h:foot-y}}));}
 const top=list[n-1].surface,edge=top.y+top.h,anchor={x:CX,y:top.y+44};
 return Object.freeze({tiers:list,top,stair:{x:CX-STAIR/2,y:edge,w:STAIR,h:FRONT-edge},base:{x:list[0].sill.x,y:back,w:list[0].sill.w,h:height},anchor,front:FRONT});}
/* Solid body of the dragon on the platform and the box that a sword may reach. */
const dragonBody=(p,size)=>{const w=Math.round(size*.5);return {x:CX-w/2,y:p.top.y,w,h:p.anchor.y-p.top.y};},dragonHurt=(p,size)=>{const w=Math.round(size*.5);return {x:CX-w/2,y:p.anchor.y-size*.42,w,h:size*.42};};
const layouts=Object.freeze({A:{name:'A — simétrica (nas diagonais)',at:()=>[[232,196],[232,428]]},B:{name:'B — ampla (perto das bordas)',at:()=>[[290,146],[290,448]]},C:{name:'C — compacta (junto da pirâmide)',at:p=>[[p.base.w/2+36,230],[p.base.w/2+36,360]]}});
/* Order: north-west, north-east, south-east, south-west. Position of the feet. */
function towers(layout,p){const [[a,ya],[b,yb]]=layouts[layout].at(p);return [[-a,ya],[a,ya],[b,yb],[-b,yb]].map(([dx,y],i)=>Object.freeze({i,x:CX+dx,y,body:{x:CX+dx-15,y:y-20,w:30,h:20},/* 14 px below the feet: a side blow of who stands a little lower still meets the column */hurt:{x:CX+dx-17,y:y-44,w:34,h:58},touch:{x:CX+dx-18,y:y-23,w:36,h:26},low:{x:CX+dx,y:y-4},core:{x:CX+dx,y:y-44}}));}
function build({layout,tiers,dragon}){const p=pyramid(tiers),t=towers(layout,p);return Object.freeze({pyramid:p,towers:t,dragon:{size:Number(dragon),body:dragonBody(p,dragon),hurt:dragonHurt(p,dragon)}});}
/* Visible body of the dragon at 120 px, without the clear corners of the sheet: trunk and wings. Centres, as the boxes of the game. */
const parts=a=>{const k=a.dragon.size/120,p=a.pyramid.anchor;return [{offsetX:0,offsetY:-52*k,w:62*k,h:108*k},{offsetX:0,offsetY:-64*k,w:108*k,h:52*k}].map(r=>({...r,x:p.x+r.offsetX,y:p.y+r.offsetY}));};
/* Ground that a tower covers from what comes from the dragon: opens with the distance, as a shadow does. The drawing uses these same corners. */
const SHADE=Object.freeze({half:23,near:8,far:100});
function shelter(a,i){const o=a.pyramid.anchor,t=a.towers[i],x=t.x-o.x,y=t.low.y-o.y,d=Math.hypot(x,y),ux=x/d,uy=y/d,at=(l,s)=>({x:o.x+ux*l-uy*s*SHADE.half*l/d,y:o.y+uy*l+ux*s*SHADE.half*l/d});return {d,ux,uy,corners:[at(d+SHADE.near,-1),at(d+SHADE.near,1),at(d+SHADE.far,1),at(d+SHADE.far,-1)]};}
function sheltered(a,x,y){const o=a.pyramid.anchor;return a.towers.findIndex((_,i)=>{const s=shelter(a,i),l=(x-o.x)*s.ux+(y-o.y)*s.uy;return l>=s.d+SHADE.near&&l<=s.d+SHADE.far&&Math.abs((y-o.y)*s.ux-(x-o.x)*s.uy)<=SHADE.half*l/s.d;});}
/* Distance from a segment to a box {x,y,w,h} given by its centre: 0 when they meet. */
function apart(p,q,b){const l=b.x-b.w/2,r=b.x+b.w/2,t=b.y-b.h/2,m=b.y+b.h/2,dx=q.x-p.x,dy=q.y-p.y;let lo=0,hi=1,meet=true;for(const [s,v,a0,z] of [[p.x,dx,l,r],[p.y,dy,t,m]]){if(Math.abs(v)<1e-9){if(s<a0||s>z)meet=false;continue;}const u=(a0-s)/v,w=(z-s)/v;lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));}if(meet&&lo<=hi)return 0;
 const box=e=>Math.hypot(Math.max(l-e.x,0,e.x-r),Math.max(t-e.y,0,e.y-m)),n=dx*dx+dy*dy||1,line=(x,y)=>{const k=Math.max(0,Math.min(1,((x-p.x)*dx+(y-p.y)*dy)/n));return Math.hypot(p.x+dx*k-x,p.y+dy*k-y);};return Math.min(box(p),box(q),line(l,t),line(r,t),line(l,m),line(r,m));}
const raised=(a,x,y)=>inside({x,y},a.pyramid.stair)||inside({x,y},a.pyramid.top);
/* May the body of Lyra be here? open: the stairs may be walked; gate: the entrance is open. The two levels only touch at the foot of the stairs. */
function free(a,x,y,{open=false,gate=false}={}){const box=round(x,y),p=a.pyramid;if(raised(a,x,y)){if(!open)return false;const {stair,top}=p,on=inside({x,y},top)&&y<=stair.y;
  if(!on&&(x-HALF<stair.x+3||x+HALF>stair.x+stair.w-3))return false;if(on&&(x-HALF<top.x+6||x+HALF>top.x+top.w-6||y-HALF<top.y+6))return false;if(on&&y+HALF>stair.y-2&&(x-HALF<stair.x+3||x+HALF>stair.x+stair.w-3))return false;return !cross(box,a.dragon.body);}
 const door=gate&&x-HALF>=entrance.x&&x+HALF<=entrance.x+entrance.w&&y+HALF<=entrance.y+entrance.h&&y>=hall.y;
 if(!door&&!(box.x>=hall.x&&box.x+box.w<=hall.x+hall.w&&box.y>=hall.y&&box.y+box.h<=hall.y+hall.h))return false;
 if(a.towers.some(t=>cross(box,t.body)))return false;
 if(open&&x-HALF>=p.stair.x+3&&x+HALF<=p.stair.x+p.stair.w-3&&y>=p.front)return true;
 return !p.tiers.some(t=>cross(box,t.sill));}
/* Axis by axis, in steps smaller than the body, so that a fast Lyra slides along a wall and never jumps an edge. */
function move(a,from,to,state){let {x,y}=from;const n=Math.max(1,Math.ceil(Math.hypot(to.x-x,to.y-y)/3)),dx=(to.x-x)/n,dy=(to.y-y)/n;for(let i=0;i<n;i++){if(free(a,x+dx,y,state))x+=dx;if(free(a,x,y+dy,state))y+=dy;}return {x,y};}
/* 0 on the ground, number of tiers on the platform. */
const height=(a,x,y)=>{const {stair,top,tiers}=a.pyramid;return inside({x,y},top)&&y<=stair.y?tiers.length:inside({x,y},stair)?tiers.length*(1-(y-stair.y)/stair.h):0;};
const reach=(a,x,y)=>{const h=a.dragon.hurt,dx=Math.max(h.x-x,0,x-h.x-h.w),dy=Math.max(h.y-y,0,y-h.y-h.h);return height(a,x,y)>=a.pyramid.tiers.length-1e-9&&Math.hypot(dx,dy)<=REACH;},REACH=32;
/* First wall in a direction; with `blocked`, the lower tiers also stop what flies near the ground. */
function ray(a,from,angle,blocked=false,far=2000){const ux=Math.cos(angle),uy=Math.sin(angle);let d=far;const b=hall;if(ux>0)d=Math.min(d,(b.x+b.w-from.x)/ux);if(ux<0)d=Math.min(d,(b.x-from.x)/ux);if(uy>0)d=Math.min(d,(b.y+b.h-from.y)/uy);if(uy<0)d=Math.min(d,(b.y-34-from.y)/uy);
 if(blocked){const r=a.pyramid.base;for(let s=0;s<d;s+=4)if(inside({x:from.x+ux*s,y:from.y+uy*s},r)){d=s;break;}}return Math.max(0,d);}
/* Straight flight of a spinning blade: `bounces` walls and then out of the arena. */
function bounce(p,dt,bounces=3){let {x,y,vx,vy,left}=p;x+=vx*dt;y+=vy*dt;const l=hall.x+8,r=hall.x+hall.w-8,t=hall.y+4,b=hall.y+hall.h-8;if(left>0&&(x<l&&vx<0||x>r&&vx>0)){vx=-vx;x=x<l?2*l-x:2*r-x;left--;}if(left>0&&(y<t&&vy<0||y>b&&vy>0)){vy=-vy;y=y<t?2*t-y:2*b-y;left--;}return {...p,x,y,vx,vy,left,hits:bounces-left,out:left<=0&&!inside({x,y},{x:hall.x-90,y:hall.y-90,w:hall.w+180,h:hall.h+180})};}
/* Links of the second phase: from each energised tower to the others not dissipated, each pair once. */
function links(states){const out=[];for(let i=0;i<states.length;i++)for(let j=i+1;j<states.length;j++)if(![states[i],states[j]].includes('dissipada')&&[states[i],states[j]].includes('energizada'))out.push([i,j]);return out;}
const matrix=()=>Array.from({length:LINES},(_,y)=>Array.from({length:COLUMNS},(_,x)=>inside({x:(x+.5)*Z,y:(y+.5)*Z},hall)||inside({x:(x+.5)*Z,y:(y+.5)*Z},entrance)?FLOOR:WALL));
return Object.freeze({Z,COLUMNS,LINES,HALF,FACE,LEDGE,REACH,CX,hall,entrance,exit,start,layouts,build,free,move,raised,height,reach,ray,bounce,links,matrix,inside,cross,parts,SHADE,shelter,sheltered,apart});});
