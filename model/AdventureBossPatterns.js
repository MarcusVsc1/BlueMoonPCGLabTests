/* BM_BOSS_V2 — paths and formations of the bosses that fly and deceive: flight, polygons, shuffles, dives, rings, rows and the
 * emissions of a last stand. Pure and seeded: px, seconds and radians. The runtime plays exactly what these plans say, so a test can
 * look for a way out of the same plan. `hall`: free floor {x,y,w,h}; `random`: the stream of the combat. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBossAttacks'):root.BMAdventureBossAttacks);if(common)module.exports=api;else root.BMAdventureBossPatterns=api;})(globalThis,function(G){'use strict';
const TAU=Math.PI*2,TILE=G.TILE,rad=G.rad,LYRA=135,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const inset=(h,dx,dy=dx)=>({x:h.x+dx,y:h.y+dy,w:h.w-dx*2,h:h.h-dy*2}),inside=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
const center=h=>({x:h.x+h.w/2,y:h.y+h.h/2});
function mix(list,random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/* ---- flight ---- planned legs, never a reaction to Lyra: straight lines in eight directions, circles and ellipses, all inside
 * `box`, far enough from the walls to be met with a sword. */
const LINES=[0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,Math.PI*3/4,-Math.PI*3/4];
function leg(p,box,random,heading=null){
 if(!inside(box,p.x,p.y))return line(p,{x:box.x+box.w*(.25+random()*.5),y:box.y+box.h*(.25+random()*.5)});
 for(let i=0;i<40;i++){const easy=i<24&&heading!==null;
  if(random()<.5){const a=LINES[Math.floor(random()*8)],d=100+random()*170,to={x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d};if(easy&&(G.turn(a,heading)>2.2||G.turn(a,heading)<.1)||!inside(box,to.x,to.y))continue;return line(p,to);}
  const round=random()<.5,rx=45+random()*75,ry=round?rx:rx*(.45+random()*.4),a=random()*TAU,sign=random()<.5?1:-1,cx=p.x-Math.cos(a)*rx,cy=p.y-Math.sin(a)*ry;
  if(cx-rx<box.x||cx+rx>box.x+box.w||cy-ry<box.y||cy+ry>box.y+box.h)continue;
  if(easy&&G.turn(Math.atan2(Math.cos(a)*ry*sign,-Math.sin(a)*rx*sign),heading)>1.4)continue;
  return {kind:round?'circle':'ellipse',cx,cy,rx,ry,a,sign,left:TAU*(.55+random()*.45)};}
 return line(p,center(box));}
const line=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y);return {kind:'line',x:a.x,y:a.y,angle:Math.atan2(b.y-a.y,b.x-a.x),length:d,at:0};};
/* Moves f = {x,y,heading,leg} along its plan by `distance` px, starting new legs as needed. */
function fly(f,distance,box,random){let guard=0;while(distance>1e-9&&guard++<400){
  if(!f.leg)f.leg=leg(f,box,random,f.heading??null);const l=f.leg;
  if(l.kind==='line'){const d=Math.min(distance,l.length-l.at);l.at+=d;distance-=d;f.heading=l.angle;f.x=l.x+Math.cos(l.angle)*l.at;f.y=l.y+Math.sin(l.angle)*l.at;if(l.at>=l.length-1e-6)f.leg=null;}
  else{const d=Math.min(2,distance),da=Math.min(l.left,d/Math.hypot(l.rx*Math.sin(l.a),l.ry*Math.cos(l.a)));l.a+=da*l.sign;l.left-=da;distance-=d;f.x=l.cx+Math.cos(l.a)*l.rx;f.y=l.cy+Math.sin(l.a)*l.ry;f.heading=Math.atan2(Math.cos(l.a)*l.ry*l.sign,-Math.sin(l.a)*l.rx*l.sign);if(l.left<=1e-9)f.leg=null;}}
 return f;}

/* ---- formations ---- */
const polygon=(n,c,r,turn=0)=>Array.from({length:n},(_,i)=>({x:c.x+Math.cos(turn+i*TAU/n)*r,y:c.y+Math.sin(turn+i*TAU/n)*r}));
const SHUFFLES=Object.freeze(['clockwise','counter','leap','random']);
/* places[k][e]: vertex of entity e after k swaps; nobody keeps a vertex from one swap to the next. */
function shuffle(n,swaps,pattern,random){const places=[mix(Array.from({length:n},(_,i)=>i),random)];
 const leap=2+Math.floor(random()*Math.max(1,n-3)),turn={clockwise:1,counter:-1,leap:n>3?leap:1}[pattern];
 for(let k=0;k<swaps;k++){const now=places[k];
  if(turn){places.push(now.map(v=>((v+turn)%n+n)%n));continue;}
  // Random: a cycle through every entity in a drawn order moves them all.
  const order=mix(now.map((_,i)=>i),random),next=[];order.forEach((e,i)=>next[e]=now[order[(i+1)%n]]);places.push(next);}
 return places;}
/* Rotation that keeps the whole polygon inside the hall is free: the radius already fits both sides. */
function formation(n,{radius,swaps},hall,random,pattern=SHUFFLES[Math.floor(random()*SHUFFLES.length)]){const c=center(hall);return {n,pattern,center:c,vertices:polygon(n,c,radius*TILE,random()*TAU),places:shuffle(n,swaps,pattern,random)};}
const fan=(angle,count,spread)=>Array.from({length:count},(_,i)=>angle+rad(spread)*(i/(count-1)-.5));

/* A dive: a line through where Lyra stands, in one of eight directions, from edge to edge of the hall. */
function dive(player,from,hall,random){const box=inset(hall,28,22),p={x:clamp(player.x,box.x,box.x+box.w),y:clamp(player.y,box.y,box.y+box.h)};
 const reach=a=>{const c=Math.cos(a),s=Math.sin(a);return Math.min(Math.abs(c)<1e-9?Infinity:((c>0?box.x+box.w:box.x)-p.x)/c,Math.abs(s)<1e-9?Infinity:((s>0?box.y+box.h:box.y)-p.y)/s);};
 // Short crossings of a corner are no dive; among the long ones, the entry nearest to the boss is likelier.
 const list=LINES.map(a=>{const back=reach(a+Math.PI),ahead=reach(a),at={x:p.x-Math.cos(a)*back,y:p.y-Math.sin(a)*back};return {angle:a,length:back+ahead,from:at,to:{x:p.x+Math.cos(a)*ahead,y:p.y+Math.sin(a)*ahead},far:Math.hypot(at.x-from.x,at.y-from.y)};}).filter(o=>o.length>=box.h*.8&&Math.hypot(o.from.x-player.x,o.from.y-player.y)>=70).sort((a,b)=>a.far-b.far);
 return list[Math.floor(random()**1.6*list.length)];}

/* A ring of flames around Lyra with one way out. The way out always leads to free floor: near a wall it opens to the inside.
 * Flames that would start beyond the walls do not exist. */
function cage(player,{radius,count,opening},hall,random){const r=radius*TILE,half=rad(opening)/2,box=inset(hall,14),out=[];
 for(let i=0;i<24;i++){const a=i*TAU/24;if([a-half*.7,a,a+half*.7].every(v=>inside(box,player.x+Math.cos(v)*r*1.25,player.y+Math.sin(v)*r*1.25)))out.push(a);}
 if(!out.length)return null;const way=out[Math.floor(random()*out.length)],flames=[];
 for(let i=0;i<count;i++){const a=way+half+(i+.5)*(TAU-half*2)/count;if(inside(inset(hall,2),player.x+Math.cos(a)*r,player.y+Math.sin(a)*r))flames.push(a);}
 return {x:player.x,y:player.y,r,way,half,flames};}
const flameAt=(c,a,r)=>({x:c.x+Math.cos(a)*r,y:c.y+Math.sin(a)*r});

/* Marks on the floor, some of them lies. Even if all were true there would be a way out (see G.bombard). */
function prophecy(player,{count,real,radius,gap},hall,random){const at=G.bombard(player,hall,{count,radius,gap},random),truth=mix(at.map((_,i)=>i<real),random);return at.map((s,i)=>({...s,real:truth[i],turn:random()*TAU}));}

/* A row that crosses the hall with fixed gaps. It starts on the side away from Lyra, and one gap is always near enough to be
 * reached at her base speed with time to spare. axis 'x': the row moves sideways. */
function crossing(player,{prepare,speed,gaps,body},hall,random,axis=random()<.5?'x':'y'){
 const side=axis==='x'?hall.h:hall.w,start=axis==='x'?hall.y:hall.x,size=axis==='x'?body.h:body.w,at=axis==='x'?player.y:player.x,along=axis==='x'?player.x-hall.x:player.y-hall.y,length=axis==='x'?hall.w:hall.h,margin=(axis==='x'?body.w:body.h)/2+4;
 const n=Math.floor(side/(size+(axis==='x'?8:5))),step=side/n,sign=along>length/2?1:-1,ahead=(sign>0?along:length-along)-margin,time=prepare+ahead/(speed*LYRA),reach=time*LYRA*.6;
 const slot=i=>start+(i+.5)*step,mid=i=>start+(i+1)*step; // a gap is two neighbouring slots
 const near=[],all=[];for(let i=0;i<n-1;i++){all.push(i);if(Math.abs(mid(i)-at)<=reach)near.push(i);}
 const open=[near[Math.floor(random()*near.length)]];for(const i of mix(all,random)){if(open.length>=gaps)break;if(open.every(o=>Math.abs(o-i)>=4))open.push(i);}
 const places=[];for(let i=0;i<n;i++)if(!open.some(o=>i===o||i===o+1))places.push(slot(i));
 return {axis,sign,places,openings:open.map(i=>({at:mid(i),free:step*3-size})),from:sign>0?margin:length-margin,travel:length-margin*2,start:axis==='x'?hall.x:hall.y,reach,time};}
const rowAt=(c,d)=>c.places.map(v=>{const u=c.start+c.from+c.sign*d;return c.axis==='x'?{x:u,y:v}:{x:v,y:u};});

/* The last stand, from the first swap to the last shot: who is where, who fires and when. source: entity, 0 = the true one. */
function farce(a,hall,random){const c=center(hall),r=a.radius*TILE,n=a.count,turn=TAU/n/2,vertices=polygon(n,c,r,turn),pattern=SHUFFLES[Math.floor(random()*SHUFFLES.length)],swaps=a.swaps[0]+Math.floor(random()*(a.swaps[1]-a.swaps[0]+1)),places=shuffle(n,swaps,pattern,random),last=places.at(-1),shots=[],beats=[];
 const ring=(t,p,source,count,phase)=>{for(let i=0;i<count;i++)shots.push({t,x:p.x,y:p.y,angle:phase+i*TAU/count,source});};
 let t=a.gather+swaps*a.interval;const shuffled=t;t+=a.prepare;
 // Waves: every entity opens the same star, turned half a step in the next one.
 const waves=t,base=random()*TAU;for(let w=0;w<a.waves.count;w++){for(let e=0;e<n;e++)ring(t,vertices[last[e]],e,a.waves.shots,base+w*TAU/a.waves.shots/2);beats.push({t,kind:'wave'});t+=a.waves.interval;}
 const middle=t;t+=a.spiral.prepare;const spin=random()<.5?1:-1,first=random()*TAU,emissions=Math.round(a.spiral.duration/a.spiral.interval);
 for(let i=0;i<emissions;i++){ring(t,c,0,a.spiral.arms,first+spin*i*rad(a.spiral.turn));if(i%4===0)beats.push({t,kind:'spiral'});t+=a.spiral.interval;}
 t+=a.collapse.pause;const gone=[];for(const e of mix(Array.from({length:n-1},(_,i)=>i+1),random)){const p=vertices[last[e]];ring(t,p,e,a.collapse.shots,Math.atan2(c.y-p.y,c.x-p.x)+TAU/a.collapse.shots/2);gone.push({t,entity:e});beats.push({t,kind:'collapse'});t+=a.collapse.interval;}
 t+=a.collapse.pause;ring(t,c,0,a.collapse.last,random()*TAU);beats.push({t,kind:'last'});
 return {center:c,vertices,pattern,swaps,places,shots,beats,gone,times:{shuffle:a.gather,shuffled,waves,middle,end:t+a.tail}};}
return Object.freeze({LYRA,SHUFFLES,inset,inside,center,fly,leg,polygon,shuffle,formation,fan,dive,cage,flameAt,prophecy,crossing,rowAt,farce});});
