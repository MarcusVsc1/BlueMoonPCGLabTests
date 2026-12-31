/* BM_BEHEMOTH_V1 — the arena of Behemoth: measures, breakable obstacles and their arrangement by seed. No image or canvas here.
 * An obstacle is whole tiles of the map: while it stands, those are wall cells, so the game itself blocks Lyra, her magic and him. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBossCatalog'):root.BMAdventureBossCatalog);if(common)module.exports=api;else root.BMAdventureBehemothArena=api;})(globalThis,function(C){'use strict';
const Z=32,FLOOR=0,WALL=6,COLUMNS=27,LINES=17,freeze=Object.freeze;
const hall=freeze({x:Z,y:3*Z,w:25*Z,h:12*Z}),CX=hall.x+hall.w/2,entrance=freeze({x:12*Z,y:15*Z,w:3*Z,h:2*Z}),gate=freeze({x:12*Z,y:Z,w:3*Z,h:2*Z});
const start=freeze({x:CX,y:448}),lair=freeze({x:CX,y:272}),door=freeze({x:CX,y:hall.y-34});
const cross=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h,rect=(x,y,b)=>({x:x-b.w/2,y:y-b.h/2,w:b.w,h:b.h}),cells=o=>({x:o.c*Z,y:o.r*Z,w:o.w*Z,h:Z});
const inHall=(r,e=1e-6)=>r.x>=hall.x-e&&r.x+r.w<=hall.x+hall.w+e&&r.y>=hall.y-e&&r.y+r.h<=hall.y+hall.h+e;
const clamp=(x,y,b)=>({x:Math.max(hall.x+b.w/2,Math.min(hall.x+hall.w-b.w/2,x)),y:Math.max(hall.y+b.h/2,Math.min(hall.y+hall.h-b.h/2,y))});
/* Space around every obstacle: three free columns, or two free rows, to the next one and to the walls. That lets the body of 144 px pass
 * anywhere, and nobody is ever shut in. The middle columns stay free: his way in and the start of Lyra. */
const GAP=freeze({c:3,r:2}),LEFT=freeze({from:4,to:10}),ROWS=freeze({from:5,to:12});
const apart=(a,b)=>Math.max(a.c-b.c-b.w,b.c-a.c-a.w)>=GAP.c||Math.abs(a.r-b.r)-1>=GAP.r,mirror=o=>({...o,c:COLUMNS-o.c-o.w});
const fits=(o,list)=>(o.c>=LEFT.from&&o.c+o.w-1<=LEFT.to||mirror(o).c>=LEFT.from&&mirror(o).c+o.w-1<=LEFT.to)&&o.r>=ROWS.from&&o.r<=ROWS.to&&list.every(q=>apart(o,q));
const TRACKS=freeze([[5,8,11],[5,8,12],[5,9,12],[6,9,12]]),INTRO=freeze([{c:12,r:4},{c:14,r:6}]);
/* Two tracks of up to three on each side; every one of them is moved a little. */
function side(random){const pick=l=>l[Math.floor(random()*l.length)],list=[];for(const [cols,rows] of [[[4,5],pick(TRACKS)],[[8,9,10],pick(TRACKS)]])for(const r of rows){const o={c:pick(cols),r,w:1};list.push(fits(o,list)?o:{...o,c:cols[cols[0]===4?0:cols.length-1]});}return list;}
const shuffle=(l,random)=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[l[i],l[j]]=[l[j],l[i]];}return l;};
const RING=freeze([[5,5],[9,5],[17,5],[21,5],[4,8],[22,8],[5,12],[9,12],[17,12],[21,12]]);
const compositions=freeze({
 perimetral:{name:'Perimetral',base:8,max:10,make:(n,random)=>{const out=[],corners=RING.filter(([,r])=>r!==8),sides=RING.filter(([,r])=>r===8);for(const [c,r] of [...shuffle(corners,random),...sides].slice(0,n)){const o={c:c+(r===8?0:Math.floor(random()*2)-(c>13?1:0)),r,w:1};out.push(fits(o,out)?o:{c,r,w:1});}return out;}},
 distribuida:{name:'Distribuída',base:11,make:(n,random)=>shuffle([...side(random),...side(random).map(mirror)],random).slice(0,n)},
 simetrica:{name:'Simétrica',base:8,make:(n,random)=>shuffle(side(random),random).slice(0,Math.round(n/2)).flatMap(o=>[o,mirror(o)])}});
/* composicao, quantidade, semente: always the same arrangement. pecas: widths that the theme has. */
function arrange({composicao='distribuida',quantidade,semente='a',pecas=[1],intro=true}={}){const K=compositions[composicao]??compositions.distribuida,random=C.stream('behemoth:'+composicao+':'+semente),n=Math.max(0,Math.min(K.max??12,quantidade??K.base));
 let list=[];for(let i=0;i<20;i++){list=K.make(n,random).filter((o,i,l)=>fits(o,l.slice(0,i)));if(list.length>=n)break;}
 // Some of the double ones, where the space around still holds.
 if(pecas.includes(2)){const pairs=composicao==='simetrica';for(let i=0;i<list.length;i+=pairs?2:1){if(random()>.34)continue;const wide={...list[i],w:2},rest=list.filter((q,j)=>j!==i&&(!pairs||j!==i+1));if(fits(wide,rest)&&(!pairs||fits(mirror(wide),[...rest,wide]))){list[i]=wide;if(pairs)list[i+1]=mirror(wide);}}}
 return [...list,...(intro?INTRO.map(o=>({...o,w:1,intro:true})):[])].map((o,id)=>({id,c:o.c,r:o.r,w:o.w,intro:!!o.intro,live:true,look:Math.floor(random()*1e6)}));}
const matrix=(list=[])=>{const m=Array.from({length:LINES},(_,y)=>Array.from({length:COLUMNS},(_,x)=>cross({x:x*Z+1,y:y*Z+1,w:Z-2,h:Z-2},hall)||cross({x:x*Z+1,y:y*Z+1,w:Z-2,h:Z-2},entrance)?FLOOR:WALL));for(const o of list)if(o.live)for(let i=0;i<o.w;i++)m[o.r][o.c+i]=WALL;return m;};
/* Is it a fair arena? With the real bodies: Lyra reaches every free tile and no tile is a dead end; every place where he may stand is
 * reached from his lair; both start free. Returns the problems found. */
function audit(list,body){const bad=[],m=matrix(list),open=(x,y)=>m[y]?.[x]===FLOOR&&y<15,free=[];for(let y=3;y<15;y++)for(let x=1;x<26;x++)if(open(x,y))free.push([x,y]);
 const flood=(from,next)=>{const seen=new Set([from.join()]),queue=[from];while(queue.length)for(const q of next(queue.pop()))if(!seen.has(q.join())){seen.add(q.join());queue.push(q);}return seen;},around=([x,y],d=1)=>[[x+d,y],[x-d,y],[x,y+d],[x,y-d]];
 list.forEach((a,i)=>{if(!inHall(cells(a)))bad.push('fora da sala');list.slice(i+1).forEach(b=>{if(cross(cells(a),cells(b)))bad.push('sobrepostos');});});
 const tile=[Math.floor(start.x/Z),Math.floor(start.y/Z)];if(!open(...tile))bad.push('início de Lyra ocupado');if(flood(tile,q=>around(q).filter(([x,y])=>open(x,y))).size!==free.length)bad.push('região inacessível para Lyra');
 if(free.some(q=>around(q).filter(([x,y])=>open(x,y)).length<2))bad.push('beco sem saída');
 const solid=list.filter(o=>o.live).map(cells),S=8,stand=([x,y])=>{const r=rect(x,y,body);return inHall(r)&&!solid.some(o=>cross(r,o));},spots=[];const origin=[lair.x,lair.y];
 for(let x=lair.x-Math.floor((lair.x-hall.x)/S)*S;x<hall.x+hall.w;x+=S)for(let y=lair.y-Math.floor((lair.y-hall.y)/S)*S;y<hall.y+hall.h;y+=S)if(stand([x,y]))spots.push([x,y]);
 if(!stand(origin))bad.push('início do Behemoth ocupado');else if(flood(origin,q=>around(q,S).filter(stand)).size!==spots.length)bad.push('Behemoth não circula por toda a sala');return bad;}
return freeze({Z,FLOOR,WALL,COLUMNS,LINES,CX,hall,entrance,gate,start,lair,door,GAP,compositions,arrange,matrix,audit,cells,rect,cross,inHall,clamp});});
