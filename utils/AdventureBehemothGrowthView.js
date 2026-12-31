/* BM_BEHEMOTH_V1 — what grows and what shines: crystals of the Cristalino, plants of the Ancestral, light of the Sagrado (15L.3B.2). A part of
 * AdventureBehemothThemeView, which gives it `kit` and calls the same few points: event, step(dt, alive), floor(c), items(), over(c), glow().
 * It reads the state of AdventureBehemothThemes and changes nothing there. */
(function(root){'use strict';
const A=root.BMAdventureBehemothArena,P=root.BMAdventureBehemothArt,B=root.BMAdventureBehemothBattle,H=A.hall,TAU=Math.PI*2,K=2/3,noise=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
function common(k){const store=new Map(),{image,cam,scene,clamp}=k;
 /* A cut of the scenery at the size of the world. tint: painted over its light; flat: only its shape in one colour. */
 const pic=(id,{tint,flat,scale=1}={})=>{const key=[id,tint,flat,scale].join();let o=store.get(key);if(o)return o;const [x,y,w,h]=root.BMAdventureBehemothAtlas[id];o=P.canvas(Math.round(w*K*scale),Math.round(h*K*scale));const c=o.getContext('2d');c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';const put=()=>c.drawImage(image('cenario'),x,y,w,h,0,0,o.width,o.height);put();if(tint||flat){c.globalCompositeOperation=flat?'source-in':'multiply';c.fillStyle=flat??tint;c.fillRect(0,0,o.width,o.height);if(tint){c.globalCompositeOperation='destination-in';put();}}store.set(key,o);return o;};
 // One frame of tematicos.png in another colour.
 const dyed=(row,i,color)=>{const key='fx'+row+i+color;let o=store.get(key);if(o)return o;o=P.canvas(96,96);const c=o.getContext('2d'),put=()=>c.drawImage(image('tematicos'),i*96,k.ROW[row]*96,96,96,0,0,96,96);put();c.globalCompositeOperation='multiply';c.fillStyle=color;c.fillRect(0,0,96,96);c.globalCompositeOperation='destination-in';put();store.set(key,o);return o;};
 const stand=(c,o,x,feet,{a=1,grow=1,wide=1,dx=0}={})=>{if(!(a>0&&grow>0))return;const {X,Y}=cam(),h=Math.max(1,Math.round(o.height*grow)),w=Math.round(o.width*wide);c.globalAlpha=Math.min(1,a);c.drawImage(o,0,0,o.width,Math.max(1,Math.round(o.height*Math.min(1,grow))),Math.round(x-X-w/2+dx),Math.round(feet-Y-h),w,h);c.globalAlpha=1;};
 const light=(c,x,y,r,color,a,flat=1)=>{if(!(a>0))return;const {X,Y}=cam();c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,a);c.translate(x-X,y-Y);c.scale(1,flat);const g=c.createRadialGradient(0,0,1,0,0,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();};
 // Tall things are clear only where they really cover Lyra.
 const veil=(x,feet,w,h)=>{const p=scene.pc;return p.y<feet-4&&p.y>feet-h&&Math.abs(p.x-x)<w/2+6?.45:1;};
 const mote=(x,y,z,color,o={})=>k.api.bit({x,y,z,vx:k.rnd(-8,8),vy:0,vz:k.rnd(24,60),g:0,life:k.rnd(.6,1.1),size:k.rnd(2,3.5),spin:0,color,...o});
 return {pic,dyed,stand,light,veil,mote};}
const VIEWS={
/* ---- Cristalino ---- */
cavernas(k){const {s,c0,T,cam,oval,api,rnd,many,clamp,clock}=k,u=common(k),{pic,stand,light}=u,VIO='#c77dff',born=new Map();let bursts=[];
 const spark=(d,n,size)=>bursts.push({x:d.x,y:d.y,t:0,size,time:.32}),shatter=(d,n,up=190)=>api.burst(n,d.x,d.y,{img:'caco_cristal',w:12,z:26,size:5,up});
 const crack=()=>pic('fissura',{flat:'#e2b8ff'}),point=(c,q,z,scale)=>{const {X,Y}=cam(),o=pic('cristal_grande',{scale});c.save();c.translate(Math.round(q.x-X),Math.round(q.y-Y-z));c.rotate(Math.atan2(q.vy,q.vx)+TAU/4);c.drawImage(o,-o.width/2,-o.height/2);c.globalCompositeOperation='lighter';c.globalAlpha=.45;c.drawImage(o,-o.width/2,-o.height/2);c.restore();};
 return {event(type,d){
   if(type==='cristal'){shatter(d,7,220);api.dust(3,d.x,d.y,{w:10,s:30});api.quake(.12,2);}
   if(type==='grande'){shatter(d,10,260);api.dust(5,d.x,d.y,{w:16,s:38});api.quake(.16,2.6);}
   if(type==='broto-fim')api.dust(2,d.x,d.y,{w:8,s:24});
   if(type==='cristal-fim'){if(d.by==='especial')for(let i=0;i<many(d.big?16:8);i++)u.mote(d.x+rnd(-14,14),d.y,rnd(0,d.big?60:26),i%2?VIO:'#f0dcff');else{shatter(d,12);spark(d,1,58);}}
   if(type==='fragmentos'){spark(d,1,120);api.quake(.16,3);}
   if(type==='refracao'){spark(d,1,96);api.burst(8,d.x,d.y,{colors:[VIO,'#fff'],z:34,speed:140,size:3});}
   if(type==='ricochete')api.burst(5,d.x,d.y,{colors:[VIO,'#fff'],w:3,z:10,speed:130,size:3});
   if(type==='ricochete-fim'){spark(d,1,54);shatter(d,6,150);}
   if(type==='duro')api.burst(4,d.x,d.y,{colors:[VIO,'#fff'],w:8,z:30,speed:120,size:3});
   if(type==='ressonancia'){api.quake(1,4);const q=c0.seen();for(let i=0;i<many(20);i++)u.mote(q.x+rnd(-34,34),q.y+18,rnd(20,70),VIO);}
   if(type==='salva'){api.quake(.15,2.4);spark({x:c0.x,y:c0.y-20},1,110);}},
  step(dt,alive){for(const q of bursts)q.t+=dt;bursts=bursts.filter(q=>q.t<q.time);for(const id of born.keys())if(![...s.crystals,...s.big].some(q=>q.id===id))born.delete(id);for(const q of s.crystals)born.set(q.id,(born.get(q.id)??0)+dt);
   if(!alive)return;if(c0.state==='ressonancia'&&Math.random()<dt*18){const q=api.shell();u.mote(q.x,q.y,q.z,VIO);}for(const o of s.orbs)if(Math.random()<dt*30)u.mote(o.x,o.y,26,VIO,{life:.35});},
  floor(c){const {X,Y}=cam();
   for(const q of [...s.buds.map(b=>({...b,q:clamp(b.t/b.time),r:17})),...s.big.filter(b=>!b.solid).map(b=>({...b,q:clamp(b.t/1.1),r:24}))]){oval(c,q.x-X,q.y-Y,q.r*(.5+.5*q.q),q.r*.72*(.5+.5*q.q),`rgba(20,8,36,${(.25+.35*q.q).toFixed(3)})`);light(c,q.x,q.y,q.r*(1+.35*q.q),'rgba(190,110,255,1)',(.25+.7*q.q)*(q.q>.7?.8+.2*Math.sin(clock()*40):1),.8);
    const o=crack(),n=q.r*(1.1+.7*q.q);c.save();c.translate(Math.round(q.x-X),Math.round(q.y-Y));c.rotate((q.look%5)*.8+.5);c.globalAlpha=.45+.55*q.q;c.drawImage(o,-n*.45,-n/2,n*.9,n);c.restore();c.globalAlpha=1;}
   for(const q of s.big)if(q.solid)light(c,q.x,q.y,44,'rgba(170,90,255,1)',.28+.5*q.glow,.6);},
  items(){const {X,Y}=cam(),l=[];
   for(const q of s.crystals){const t=clamp((born.get(q.id)??1)/.16),feet=q.y+q.h/2;l.push({line:feet-2,go(c){oval(c,q.x-X,feet-3-Y,15,7,'rgba(10,6,22,.45)');stand(c,pic('cristal_vivo',{tint:'#ecc9ff'}),q.x,feet,{grow:.35+.65*t,a:u.veil(q.x,feet,28,34)});light(c,q.x,feet-12,24,'rgba(190,110,255,1)',.22+.1*Math.sin(clock()*4+q.look));}});}
   for(const q of s.big){const t=clamp(q.t/1.1),feet=q.y+q.h/2,on=s.aim?.to.includes(q.id);l.push({line:feet-2,go(c){const grow=q.solid?1:.3*t,dx=on?Math.round(Math.sin(clock()*75)*1.6):0,o=pic('cristal_grande',{scale:1.2}),a=u.veil(q.x,feet,34,70);oval(c,q.x-X,feet-4-Y,20,9,'rgba(10,6,22,.5)');stand(c,o,q.x,feet,{grow,a,dx});const hot=Math.max(q.glow,on?.55+.35*Math.sin(clock()*20):0);if(hot>0){c.save();c.globalCompositeOperation='lighter';stand(c,o,q.x,feet,{grow,a:hot*a,dx});c.restore();light(c,q.x,feet-34,54,'rgba(210,140,255,1)',.75*hot);}}});}
   for(const q of s.bits)l.push({line:q.y,go(c){oval(c,q.x-X,q.y-Y,7,3.5,'rgba(16,6,30,.45)');light(c,q.x,q.y-8,13,'rgba(200,120,255,1)',.5);point(c,q,8,.42);}});
   return l;},
  over(c){const {X,Y}=cam();
   for(const o of s.orbs){const x=Math.round(o.x-X),y=Math.round(o.y-Y-26);light(c,o.x,o.y-26,14,'rgba(190,110,255,1)',.8);c.fillStyle='#f3e2ff';c.beginPath();c.arc(x,y,4,0,TAU);c.fill();}
   for(const b of s.bolts){oval(c,b.x-X,b.y-Y,10,5,'rgba(16,6,30,.5)');light(c,b.x,b.y-10,26,'rgba(200,120,255,1)',.75);point(c,b,10,.72);}
   for(const b of bursts){const q=b.t/b.time,n=b.size*(.6+.5*q);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-q*q;c.drawImage(u.dyed('centelha',Math.min(3,Math.floor(q*4)),VIO),Math.round(b.x-X-n),Math.round(b.y-Y-16-n),n*2,n*2);c.restore();}},
  glow:()=>c0.state==='ressonancia'?(s.aim?.7:.45)+.25*Math.sin(clock()*(s.aim?24:6)):s.buds.length?.35:0};},
/* ---- Ancestral ---- */
ruinas(k){const {s,c0,T,cam,oval,api,rnd,many,clamp,clock,scene,image,f}=k,u=common(k),{pic,stand,light}=u,GREEN='#7dff9a';let motes=[],lunge=new Map(),drip=0,wall=null,drawn='';
 /* The two sheets of the Ancestral, cells of S pixels drawn one to one, always at whole coordinates. Rows from 0. The tips of the thorns stay
  * 3 px inside the edge of the cell: with OUT the tip lies on the line that hurts, whatever the size of the cell. */
 const SIDE={n:0,l:1,s:2,o:3},ROWS={corner:4,bite:5,hold:6,fill:7,end:8,start:9,curve:10},OUT=3,W=H.w,L=H.h,Z=A.Z,scale=what=>Number(f.room.look?.[what]??(what==='muralha'?32:48)),textures=new Map();
 const cut=(c,sheet,S,col,row,x,y,sx=0,sy=0,w=S-sx,h=S-sy)=>{if(w>0&&h>0)c.drawImage(image(sheet+'-'+S),col*S+sx,row*S+sy,w,h,Math.round(x)+sx,Math.round(y)+sy,w,h);};
 const roots=(S,burnt)=>{const key=S+(burnt?'q':'');let o=textures.get(key);if(o)return o;o=P.canvas(W,L);const c=o.getContext('2d');c.imageSmoothingEnabled=false;for(let y=0,j=0;y<L;y+=S,j++)for(let x=0,i=0;x<W;x+=S,i++)cut(c,'ancestral',S,(i+j*2)%4,ROWS.fill,x,y);if(burnt){c.globalCompositeOperation='multiply';c.fillStyle='#4a3a32';c.fillRect(0,0,W,L);}textures.set(key,o);return o;};
 // Where the cell of a front begins, across the wall, when it is d deep.
 const front=(side,d,S)=>side==='n'||side==='o'?d-S+OUT:(side==='s'?L:W)-d-OUT,flat=side=>side==='n'||side==='s',whole=(side,i)=>!!s.segs.find(q=>q.side===side&&q.i===i&&q.burnt===undefined);
 const strip=(g,d)=>{const q=c0.theme.strip(g,d);return {x:q.x-q.w/2-H.x,y:q.y-q.h/2-H.y,w:q.w,h:q.h};},covered=(x,y,d,but)=>{const i=Math.floor(x/Z),j=Math.floor(y/Z);return but!=='n'&&y<d&&whole('n',i)||but!=='s'&&y>=L-d&&whole('s',i)||but!=='o'&&x<d&&whole('o',j)||but!=='l'&&x>=W-d&&whole('l',j);};
 /* What still stands, drawn again only when the depth gains a pixel or something burns: roots in all that is taken, the thorns over them, whole
  * cells that never change their phase, and the corners last. Only what the rules hold as solid is painted. */
 function hedge(){const S=scale('muralha'),d=Math.floor(c0.theme.depth()),key=S+':'+d+':'+s.segs.map(q=>q.burnt===undefined?1:0).join('');if(key===drawn)return wall;drawn=key;wall??=P.canvas(W,L);const c=wall.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,W,L);if(d<1)return wall;
  const body=Math.max(0,d-Math.round(S*.45)),tex=roots(S),last={n:W/Z-1,s:W/Z-1,o:L/Z-1,l:L/Z-1},k=Math.floor((d-1)/Z);
  for(const g of s.segs)if(body&&g.burnt===undefined){const q=strip(g,body);c.drawImage(tex,q.x,q.y,q.w,q.h,q.x,q.y,q.w,q.h);}
  // Sides of an opening, broken and black in the whole depth of it.
  c.fillStyle='#17100c';for(const g of s.segs)if(g.burnt===undefined)for(const e of [-1,1]){const n=g.i+e;if(n<0||n>last[g.side]||whole(g.side,n))continue;const at=(e<0?g.i:g.i+1)*Z;for(let v=0;v<body;v+=2){const deep=g.side==='n'||g.side==='o'?v:(flat(g.side)?L:W)-v-2,w=1+Math.floor(noise(at+v*3+SIDE[g.side])*4),x=flat(g.side)?at+(e>0?-w:0):deep,y=flat(g.side)?deep:at+(e>0?-w:0);if(!covered(x+(flat(g.side)?(e>0?w+1:-2):0),y+(flat(g.side)?0:e>0?w+1:-2),d,g.side))c.fillRect(x,y,flat(g.side)?w:2,flat(g.side)?2:w);}}
  for(const side of ['n','l','s','o']){const h=flat(side),long=h?W:L,row=SIDE[side],across=front(side,d,S),[a,b]=h?['o','l']:['n','s'],at=side==='n'||side==='o'?0:1,near=q=>whole(q,at?last[q]-k:k),lo=near(a)?d-OUT:0,hi=near(b)?long-d+OUT:long,clockwise=side==='n'||side==='l';
   const put=(col,r,x,from,to)=>{from=Math.max(from,x);to=Math.min(to,x+S);if(to>from)h?cut(c,'ancestral',S,col,r,x,across,from-x,0,to-from,S):cut(c,'ancestral',S,col,r,across,x,0,from-x,S,to-from);};
   for(let i=0;i<=last[side];i++){if(!whole(side,i))continue;let j=i;while(j<last[side]&&whole(side,j+1))j++;const from=Math.max(i*Z,lo),to=Math.min((j+1)*Z,hi),open=[i>0&&from===i*Z,j<last[side]&&to===(j+1)*Z];i=j;if(to<=from)continue;
    const end=open[0]||open[1]?Math.min(S,Math.floor((to-from)/(open[0]&&open[1]?2:1))):0,x0=from+(open[0]?end:0),x1=to-(open[1]?end:0);
    for(let t=Math.floor(x0/S);t*S<x1;t++)put(t%4,row,t*S,x0,x1);
    if(open[0])put(row,clockwise?ROWS.start:ROWS.end,from,from,from+end);if(open[1])put(row,clockwise?ROWS.end:ROWS.start,to-S,to-end,to);}}
  for(const [col,h,v,right,low] of [[0,'n','o',0,0],[1,'n','l',1,0],[2,'s','l',1,1],[3,'s','o',0,1]])if(whole(h,right?last[h]-k:k)&&whole(v,low?last[v]-k:k)){// A thin wall turns with the corner of its thorns; a thick one, all roots behind, with the inner curve.
   const thick=d>=S,e=q=>front(q,d,S)+(thick?q==='n'||q==='o'?-2:2:0);cut(c,'ancestral',S,thick?[0,1,3,2][col]:col,thick?ROWS.curve:ROWS.corner,e(v),e(h));}
  return wall;}
 /* One piece on fire: eight frames of .1 s that already bring the vines left, then .4 s for the ashes. The way is open since the first of them.
  * under: what lies on the floor, below the pieces that still stand: burnt roots leaving, and the soot. */
 function blaze(c,g,d,under){const S=scale('muralha'),D=Math.floor(Math.min(d,g.at)),{X,Y}=cam(),x=H.x-X,y=H.y-Y,t=g.burnt,h=flat(g.side),mid=g.i*Z+Z/2,q=strip(g,Math.max(0,D-Math.round(S*.45)));
  if(under){c.globalAlpha=.2*clamp(t*2)*clamp((2.6-t)/.8);for(let i=0,n=Math.max(2,Math.ceil(Z*D/420));i<n&&c.globalAlpha>0;i++){const r=strip(g,D),v=g.i*13+i*7+SIDE[g.side]*3;oval(c,x+r.x+r.w*(h?noise(v):(i+noise(v+1))/n),y+r.y+r.h*(h?(i+noise(v+1))/n:noise(v)),11+9*noise(v+2),8+6*noise(v+3),'#15100c');}
  if(t<.45&&q.w*q.h>0){c.globalAlpha=1-t/.45;c.drawImage(roots(S,true),q.x,q.y,q.w,q.h,Math.round(x+q.x),Math.round(y+q.y),q.w,q.h);}c.globalAlpha=1;return;}
  const deep=front(g.side,D,S),edge=g.side==='n'||g.side==='o'?D-2:(h?L:W)-D+2;if(t<1.2&&!covered(h?mid:edge,h?edge:mid,d,g.side)){c.globalAlpha=t<.8?1:1-(t-.8)/.4;cut(c,'queima',S,Math.min(7,Math.floor(t*10+1e-6)),SIDE[g.side]*4+Math.floor(g.i*Z/S)%4,x+(h?mid-S/2:deep),y+(h?deep:mid-S/2));}c.globalAlpha=1;}
 const ash=(x,y,n=8)=>{for(let i=0;i<many(n);i++)api.bit({x:x+rnd(-14,14),y:y+rnd(-8,8),z:rnd(2,20),vx:rnd(-16,16),vy:0,vz:rnd(20,80),g:30,life:rnd(.6,1.2),size:rnd(2,3.5),color:['#2a2420','#ff8a2e','#5a4a3a'][i%3]});};
 const leaves=(x,y,n)=>api.burst(n,x,y,{colors:['#4f8a34','#7dbb4a','#6b4a2a'],w:12,z:14,speed:110,up:150,size:4});
 return {event(type,d){
   if(type==='raizes'){api.quake(.14,2.4);leaves(d.x,d.y,10);api.dust(4,d.x,d.y,{w:16,s:32});}
   if(type==='raizes-fim')leaves(d.x,d.y,d.by==='tempo'?4:10);
   if(type==='planta')leaves(d.x,d.y,6);if(type==='broto-fim')leaves(d.x,d.y,4);
   if(type==='planta-fim'){leaves(d.x,d.y,14);if(d.by==='erupcao')ash(d.x,d.y);}
   if(type==='dominio')api.quake(1.1,4);if(type==='dominio-cheio')api.quake(.3,2.5);if(type==='dominio-fim')for(let i=0;i<8;i++)leaves(rnd(H.x,H.x+H.w),i%2?H.y+8:H.y+H.h-8,3);
   if(type==='queima'){ash(d.x,d.y,14);api.quake(.12,2);}
   if(type==='cura'){for(let i=0;i<12;i++)motes.push({x:d.x+rnd(-8,8),y:d.y-22+rnd(-8,8),t:-i*.045,time:.75,side:rnd(-26,26)});lunge.set(d.x+','+d.y,0);}if(type==='bote-fim')lunge.set(d.x+','+d.y,0);},
  step(dt,alive){if(!alive)motes=[];for(const q of motes)q.t+=dt;const done=motes.filter(q=>q.t>=q.time);if(done.length){const q=c0.seen();for(const m of done)u.mote(q.x+rnd(-24,24),q.y+16,rnd(20,60),GREEN);motes=motes.filter(m=>m.t<m.time);}for(const [id,t] of lunge)if(t>.35)lunge.delete(id);else lunge.set(id,t+dt);
   if(!alive)return;if(s.wall&&(drip-=dt)<=0){drip=.06;const d=c0.theme.depth(),l=s.segs.filter(q=>q.burnt===undefined);if(l.length&&s.wall.t<T().dominio.cresce){const q=c0.theme.strip(l[Math.floor(rnd(0,l.length))],d);api.dust(1,q.x+rnd(-12,12),q.y+rnd(-q.h/2,q.h/2),{s:20,w:4,color:'#6b5a3a'});}}},
  floor(c){const {X,Y}=cam(),r=s.root;
   if(r&&r.phase!=='seca'){const q=r.phase==='aviso'?clamp(r.t/T().raizes.aviso):1,R=T().raizes.raio;oval(c,r.x-X,r.y-Y,R*(.6+.4*q),R*(.6+.4*q)*.85,`rgba(34,22,12,${(.3+.3*q).toFixed(3)})`);light(c,r.x,r.y,R*1.2,'rgba(80,220,110,1)',.15+.4*q*(r.phase==='aviso'?1:.4),.85);const o=pic('fissura',{flat:'#1c120a'}),n=R*(1+.9*q);c.save();c.translate(Math.round(r.x-X),Math.round(r.y-Y));c.rotate(r.look%6);c.globalAlpha=.7;c.drawImage(o,-n*.45,-n/2,n*.9,n);c.restore();c.globalAlpha=1;
    if(r.phase==='aviso')for(let i=0;i<7;i++){const on=clamp(q*8-i);if(!on)continue;const a=i*2.4+r.look,x=r.x+Math.cos(a)*R*(.35+.6*noise(i+r.look)),y=r.y+Math.sin(a)*R*.75*(.35+.6*noise(i+r.look)),h=4+9*on*(.6+q);c.fillStyle='#4a2f18';c.fillRect(Math.round(x-X)-1,Math.round(y-Y-h),3,Math.round(h));c.fillStyle='#7dbb4a';c.fillRect(Math.round(x-X)-3,Math.round(y-Y-h),3,2);c.fillRect(Math.round(x-X)+1,Math.round(y-Y-h)+2,3,2);}}
   for(const p of s.plants)if(!p.born){const q=clamp(p.t/T().vegetacao.aviso);oval(c,p.x-X,p.y-Y,15*(.5+.5*q),10*(.5+.5*q),`rgba(34,22,12,${(.6*q).toFixed(3)})`);light(c,p.x,p.y,20,'rgba(80,220,110,1)',.45*q,.8);stand(c,pic('caco_musgo'),p.x,p.y+12,{a:q,wide:.5+.5*q});}
   if(!s.wall)return;const d=c0.theme.depth();c.save();c.imageSmoothingEnabled=false;c.beginPath();c.rect(H.x-X,H.y-Y,W,L);c.clip();const fire=s.segs.filter(g=>g.burnt<2.6);for(const g of fire)blaze(c,g,d,true);c.drawImage(hedge(),Math.round(H.x-X),Math.round(H.y-Y));for(const g of fire)blaze(c,g,d);c.restore();
   if(d<4)for(const g of s.segs)if(g.burnt===undefined){const q=c0.theme.strip(g,d);light(c,q.x,q.y,20,'rgba(80,220,110,1)',.5);}},
  items(){const {X,Y}=cam(),l=[],r=s.root,p=scene.pc;
   if(r?.phase==='presa'||r?.phase==='seca'){const a=r.phase==='seca'?clamp(1-r.t/.5):1,t=r.phase==='presa'?clamp(r.t/.12):1,o=pic('raiz'),half=(front,line)=>l.push({line,go(c){const n=Math.round(o.height*(front?.27:.5)*t);c.globalAlpha=a;for(const m of front?[-1,1]:[0]){c.save();c.translate(Math.round(r.x-X+m*9),Math.round(r.y-Y+(front?9:3)));if(m>0)c.scale(-1,1);c.drawImage(o,0,o.height-n,o.width,n,-o.width/2,-n,o.width,n);c.restore();}c.globalAlpha=1;}});half(false,r.y-6);half(true,Math.max(r.y,p.y)+3);}
   const size=scale('planta'),show=(c,col,row,x,feet,grow=1,S=size)=>{const n=Math.round(S*grow);cut(c,'ancestral',S,col,row,x-X-S/2,feet-Y-n,0,0,S,n);};
   for(const q of s.plants){if(!q.born)continue;const grow=clamp((q.t-T().vegetacao.aviso)/.25+.3),line=q.y+9,feet=q.y+12;
    if(q.kind==='rasteira'){l.push({line:q.y-14,go(c){oval(c,q.x-X,q.y-Y+3,18,9,'rgba(14,24,8,.4)');c.imageSmoothingEnabled=false;show(c,0,ROWS.hold,q.x,feet,grow);}});
     // Around her feet: it buds, rises and closes in .24 s, and stays with her. The smaller cell: it takes the feet, and she stays in sight.
     if(q.hold>0)l.push({line:Math.max(q.y,p.y)+3,go(c){const t=T().rasteira.prende-q.hold;c.imageSmoothingEnabled=false;show(c,t<.08?1:t<.16?2:3,ROWS.hold,p.x,p.y+15,1,32);}});continue;}
    // The mouth opens during the warning and shuts in the very step of the wound.
    const hit=lunge.get(q.x+','+q.y),col=hit!==undefined?3:q.bite===null?0:q.bite<T().carnivora.preparo*.5?1:2,dx=p.x-q.x,dy=p.y-q.y,n=Math.hypot(dx,dy)||1,out=hit!==undefined?Math.sin(clamp(hit/.35)*Math.PI)*9:0;
    l.push({line,go(c){const a=u.veil(q.x,feet,size-12,size*.7);oval(c,q.x-X,q.y+5-Y,15,7,'rgba(10,14,6,.45)');c.imageSmoothingEnabled=false;c.globalAlpha=a;show(c,col,ROWS.bite,q.x+Math.round(out*dx/n),feet+Math.round(out*dy/n),grow);c.globalAlpha=1;}});}
   return l;},
  over(c){const {X,Y}=cam(),to=c0.seen();for(const m of motes){if(m.t<0)continue;const q=m.t/m.time,e=q*q*(3-2*q),x=m.x+(to.x-m.x)*e+m.side*Math.sin(q*Math.PI),y=m.y+(to.y-24-m.y)*e-18*Math.sin(q*Math.PI);light(c,x,y,9,'rgba(90,255,140,1)',.8);c.fillStyle='#dcffe6';c.fillRect(Math.round(x-X)-1,Math.round(y-Y)-1,3,3);}},
  glow:()=>s.wall?.45+.2*Math.sin(clock()*4):s.root?.phase==='aviso'||c0.state==='raizes'?.4:0};},
/* ---- Sagrado ---- */
santuario(k){const {s,c0,T,cam,oval,cell,api,rnd,many,clamp,clock,image}=k,u=common(k),{light}=u,GOLD='#ffd24a',masks=[];let beams=[],trail=0,fall=0,dusk=0,shown=null,ghost=null;
 const beam=(x,y,n,time=.6)=>beams.push({x,y,n,time,t:0});
 /* The design of the floor at a quarter of its size: light, shadow, and the line between them. Taken from the very rule that hurts: the light. */
 const mask=i=>masks[i]??=(()=>{const N=4,W=H.w/N,L=H.h/N,lit=(x,y)=>x>=0&&y>=0&&x<W&&y<L&&c0.theme.PLACES[i](H.x+(x+.5)*N,H.y+(y+.5)*N),make=(style,test)=>{const o=P.canvas(W,L),c=o.getContext('2d');c.fillStyle=style;for(let y=0;y<L;y++)for(let x=0;x<W;x++)if(test(x,y))c.fillRect(x,y,1,1);return o;};return {light:make('#ffe9ae',lit),dark:make('#05060f',(x,y)=>!lit(x,y)),hit:make('#fff6d8',lit),line:make('#ffe08a',(x,y)=>lit(x,y)&&(!lit(x+1,y)||!lit(x-1,y)||!lit(x,y+1)||!lit(x,y-1)))};})();
 const lay=(c,o,a,add=false)=>{if(!(a>0))return;const {X,Y}=cam();c.save();c.imageSmoothingEnabled=false;c.globalAlpha=Math.min(1,a);if(add)c.globalCompositeOperation='lighter';c.drawImage(o,H.x-X,H.y-Y,H.w,H.h);c.restore();};
 const golden=()=>ghost??=(()=>{const src=api.sheet.big,o=P.canvas(src.width,src.height),c=o.getContext('2d');c.drawImage(src,0,0);c.globalCompositeOperation='source-atop';c.globalAlpha=.62;c.fillStyle='#ffc93a';c.fillRect(0,0,o.width,o.height);return o;})();
 return {event(type,d){
   if(type==='pilar'){beam(d.x,d.y,150,.62);api.quake(.12,2.2);api.burst(8,d.x,d.y,{colors:[GOLD,'#fff'],w:14,z:6,up:220,size:3});}
   if(type==='julgamento'){api.quake(.35,4.5);}
   if(type==='travessia'||type==='travessia-sinal'){beam(d.x,d.y+20,230,.75);api.quake(.2,3);for(let i=0;i<many(18);i++)u.mote(d.x+rnd(-40,40),d.y+16,rnd(0,70),i%2?GOLD:'#fff');}
   if(type==='eco'){api.dust(5,d.x,d.y+18,{w:30,s:40,color:'#ffe08a'});}
   if(type==='eco-fim')for(let i=0;i<many(22);i++)u.mote(d.x+rnd(-40,40),d.y+18,rnd(0,70),i%2?GOLD:'#fff');},
  step(dt,alive){for(const q of beams)q.t+=dt;beams=beams.filter(q=>q.t<q.time);const v=s.verdict;dusk=v&&alive?Math.min(1,dusk+dt/.5):Math.max(0,dusk-dt/.8);if(v)shown=v.i;
   if(!alive)return;for(const p of s.pillars)if(p.t<T().pilares.aviso&&Math.random()<dt*26){const a=rnd(0,TAU),r=p.r*Math.sqrt(Math.random());u.mote(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.9,0,GOLD,{vz:rnd(50,110),life:.7});}
   for(const e of s.echoes)if(Math.random()<dt*(e.runs?60:16))u.mote(e.x+rnd(-34,34),e.y+rnd(-10,20),rnd(0,50),GOLD);
   // Falling motes: only in the light.
   if(v&&v.phase!=='pausa'&&(fall-=dt)<=0){fall=.02;for(let i=0;i<many(2);i++){const x=rnd(H.x,H.x+H.w),y=rnd(H.y,H.y+H.h);if(c0.theme.PLACES[v.i](x,y))api.bit({x,y,z:rnd(50,90),vz:-rnd(50,80),g:0,life:rnd(.7,1),size:2.5,color:'#fff2c4'});}}},
  floor(c){const {X,Y}=cam();
   if(dusk>0){const v=s.verdict,m=mask(v?.i??shown??0),K=T().julgamento;if(!v||v.phase==='pausa'){c.fillStyle=`rgba(5,6,15,${(.4*dusk).toFixed(3)})`;c.fillRect(H.x-X,H.y-Y,H.w,H.h);}
    else{const total=c0.theme.warn(v.i),q=v.phase==='aviso'?clamp(v.t/total):1,near=v.phase==='aviso'?clamp((v.t-total+.7)/.7):1,swap=v.i===5&&v.phase==='aviso'&&v.t<.75; // the board turns over: the old light and the new one alternate, and then only the new one stays
     const now=swap&&Math.floor(v.t/.125)%2===0?mask(4):m;const struck=v.phase==='golpe'?1-clamp(v.t/K.golpe):0;lay(c,now.dark,dusk*(.42+.16*q)*(1-struck));lay(c,now.light,dusk*(.2+.12*q+.04*Math.sin(clock()*5))*(1-.8*struck),true);lay(c,now.line,dusk*(.45+.5*near));lay(c,m.hit,.85*struck,true);}}
   for(const p of s.pillars){const w=T().pilares.aviso,q=clamp(p.t/w),out=clamp((w+.7-p.t)/.4),n=p.r*2.9*(1.12-.12*q);oval(c,p.x-X,p.y-Y,p.r,p.r,`rgba(70,44,6,${(.28*q*out).toFixed(3)})`);light(c,p.x,p.y,p.r,'rgba(255,205,80,1)',(.2+.65*q)*out);c.save();c.translate(Math.round(p.x-X),Math.round(p.y-Y));c.rotate(p.t*.8);cell(c,'luz',11,0,0,n,(.45+.55*q)*out);c.restore();}
   // The way of the echo: faint while it waits.
   for(const e of s.echoes){if(e.runs)continue;const v=B.DIRS[e.dir],b=c0.body,q=clamp(e.t/T().eco.espera),w=v.x?e.room:b.w,h=v.x?b.h:e.room,x=v.x<0?e.x-e.room:v.x?e.x:e.x-b.w/2,y=v.y<0?e.y-e.room:v.y?e.y:e.y-b.h/2;c.fillStyle=`rgba(255,205,80,${(.08+.14*q).toFixed(3)})`;c.fillRect(Math.round(x-X),Math.round(y-Y),w,h);c.strokeStyle=`rgba(255,226,140,${(.25+.45*q).toFixed(3)})`;c.lineWidth=1.5;c.strokeRect(Math.round(x-X)+.5,Math.round(y-Y)+.5,w,h);}},
  items(){const {X,Y}=cam(),l=[],size=k.f.size;
   for(const q of beams)l.push({line:q.y+4,go(c){const t=q.t/q.time,i=t<.12?3:t<.24?4:t<.7?5+Math.floor(clock()*20)%3:t<.85?8:9,a=1.5-1.5*Math.max(0,t-.45)/.55;c.save();c.globalCompositeOperation='lighter';cell(c,'luz',i,q.x-X,q.y-Y-q.n*.36,q.n,a);// The beam goes on to the top of the picture: its own first line, stretched.
    const up=Math.round(q.y-Y-q.n*.36-q.n/2)+1;if(up>0&&a>0){c.globalAlpha=Math.min(1,a);c.drawImage(image('tematicos'),i*96,k.ROW.luz*96+2,96,1,Math.round(q.x-X-q.n/2),0,Math.round(q.n),up);}c.restore();}});
   for(const e of s.echoes)l.push({line:e.y,go(c){const q=clamp(e.t/.4),col=e.runs?[0,1,2,1][Math.floor(e.t/.09)%4]:1,o=golden(),x=Math.round(e.x-X-size/2),y=Math.round(e.y-Y+c0.body.h/2+3-size);oval(c,e.x-X,e.y-Y+c0.body.h*.28,c0.body.w*.5,c0.body.h*.42,'rgba(255,200,60,.22)');c.globalAlpha=q*(e.runs?.72:.42+.1*Math.sin(clock()*8));c.drawImage(o,col*size,e.dir*size,size,size,x,y,size,size);if(e.runs){const v=B.DIRS[e.dir];for(let i=1;i<3;i++){c.globalAlpha=.2/i;c.drawImage(o,col*size,e.dir*size,size,size,x-v.x*22*i,y-v.y*22*i,size,size);}}c.globalAlpha=1;}});
   return l;},
  over(){},
  glow:()=>s.verdict?.55+.25*Math.sin(clock()*5):c0.state==='travessia'?.8:s.mode&&c0.state==='preparo'?.45+.25*Math.sin(clock()*14):0};}};
root.BMAdventureBehemothGrowthView=Object.freeze({create:(variant,kit)=>VIEWS[variant]?.(kit)??null});})(globalThis);
