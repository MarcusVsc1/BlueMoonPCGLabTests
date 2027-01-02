/* BM_BEHEMOTH_V1 — draws the fight of Behemoth: arena, obstacles, body, dust and warnings. It only looks at AdventureBehemothFight and at its
 * course; what warns and what hurts come from the same numbers. He is never clear; high obstacles are, only where they really cover Lyra.
 * What only one variant shows is AdventureBehemothThemeView. */
(function(root){'use strict';
const A=root.BMAdventureBehemothArena,C=root.BMAdventureBehemothCatalog,B=root.BMAdventureBehemothBattle,P=root.BMAdventureBehemothArt,Z=A.Z,TAU=Math.PI*2,VEIL=.4,RED='226,58,44',SKY=560,LIMIT=320,clamp=v=>Math.max(0,Math.min(1,v)),pick=l=>l[Math.floor(Math.random()*l.length)],rnd=(a,b)=>a+Math.random()*(b-a);
function create(scene,f,{b,image}){const c0=f.course,K=f.K,size=f.size,k=size/96,variant=b.boss.variant,V=C.variants[variant],M=C.themes[f.room.theme],art=P.create(image),TINT=new Map(),opt=()=>f.room.look??{};
 let floors=null,bare=null,sheet=null,frame=null,raised=null,mist=null,rim=null,guard=0,clock=0,beat=0,bits=[],shake=0,amp=0,long=1,flash=0,leak=0,puff=0,roar=9,ring=null,shut=0,dead=0,twitch=0,alarm=0,blaze=0,jet=0,drip=0,raise=0;const fade=new Map(),rubble=[];
 const cam=()=>({X:scene.cameraX,Y:scene.cameraY}),many=n=>Math.round(n*(opt().particles??1)),quake=(s,a)=>{const v=a*(opt().shake??1);if(v>0&&(shake<=0||v>=amp)){shake=long=s;amp=v;}};
 function ready(){if(!image('cenario')?.naturalWidth||!image('efeitos')?.naturalWidth||!image('behemoth-'+variant)?.naturalWidth)return false;if(!floors){floors=[art.still(f.room.theme,false),art.still(f.room.theme,true)];sheet=art.sheet(variant,size);frame=P.canvas(size,size);raised=P.canvas(size,size);mist=P.canvas(80,80);rim=P.canvas(80,80);}return true;}
 /* The northern gate of the Fortaleza, only in the encounter of the game (f.way: how far the way out is open): it rises for him, falls behind him
  * and rises again with the reward. */
 function gate(c,X,Y){const g=(root.BMAdventureDecorationCatalog.room(f.room.theme)??root.BMAdventureDecorationCatalog.room('fortaleza')).antechamber.gate,img=scene.assets.img(g.asset);if(!img?.naturalWidth)return;const [u,v]=g.stages[Math.round(Math.max(f.way,raise)*(g.stages.length-1))],w=g.w*(g.scale??2/3),h=(g.h-g.from)*(g.scale??2/3);c.drawImage(img,u*g.w,v*g.h+g.from,g.w,g.h-g.from,A.CX-w/2-X,A.hall.y-h-Y,w,h);}
 /* ---- pieces in the air ---- z: height over the floor. */
 const bit=o=>{bits.push({t:0,z:0,vx:0,vy:0,vz:0,g:0,life:1,size:3,spin:0,a:Math.random()*TAU,...o});if(bits.length>LIMIT)bits.shift();};
 const burst=(n,x,y,o)=>{for(let i=0;i<many(n);i++){const a=Math.random()*TAU,v=rnd(20,o.speed??120);bit({x:x+rnd(-1,1)*(o.w??8),y:y+rnd(-1,1)*(o.h??5),z:rnd(0,o.z??30),vx:Math.cos(a)*v+(o.vx??0),vy:Math.sin(a)*v*.5+(o.vy??0),vz:rnd(60,o.up??190),g:520,life:rnd(.6,1.1),size:rnd(2,o.size??5),spin:rnd(-9,9),color:pick(o.colors??V.caco),img:o.img});}};
 const dust=(n,x,y,{w=20,s=34,color=M.po,v=26}={})=>{for(let i=0;i<Math.max(n?1:0,many(n));i++)bit({kind:'po',x:x+rnd(-1,1)*w,y:y+rnd(-1,1)*w*.3,vx:rnd(-v,v),vy:rnd(-v,v)*.4,vz:rnd(4,16),life:rnd(.45,.85),size:rnd(s*.7,s*1.2),color});};
 const steam=(x,y,z,vx,vy=0)=>bit({kind:'vapor',x,y,z,vx:vx+rnd(-6,6),vy,vz:rnd(8,22),life:rnd(.6,1),size:rnd(6,11)*k/1.33,color:V.vapor});
 /* A point of the 96 px cell in the world. z is its height over his feet. */
 const spot=([u,v])=>{const q=c0.seen();return {x:q.x+(u-48)*k,y:q.y+c0.body.h/2,z:(95-v)*k+lift()+rear((u-48)/48)};};
 const breath=n=>{const m=spot(P.MOUTH[c0.dir]),d=B.DIRS[c0.dir];for(let i=0;i<many(n);i++)steam(m.x,m.y,m.z,d.x*rnd(20,60),d.y*12);};
 const shell=()=>{const q=P.SHELL[c0.dir];return spot([q.x+Math.random()*q.w,q.y+Math.random()*q.h]);};
 const chips=(n,up=120)=>{for(let i=0;i<many(n);i++){const q=shell();bit({x:q.x,y:q.y,z:q.z,vx:rnd(-46,46),vy:rnd(-6,14),vz:rnd(10,up),g:460,life:rnd(.7,1.2),size:rnd(2,4.5),spin:rnd(-8,8),color:pick(V.caco)});}};
 const lift=()=>{if(c0.state==='salto'||c0.state==='derrota')return c0.alt*SKY;return B.DIRS[c0.dir].x?0:Math.round(heave()*9*k/1.33);};
 /* The front paws go up and come down at once: 0 to 1. Sideways he rises on the hind ones, by whole columns; from the front or the back, all of him. */
 const heave=()=>{if(c0.state!=='preparo'||c0.kind!=='pisao')return 0;const p=K.pisao,q=clamp(c0.t/(p.preparo*.7));return Math.sin(q*Math.PI/2)*(1-clamp((c0.t-p.preparo)/p.descida)**2);},rear=u=>{const d=B.DIRS[c0.dir].x;return d?Math.round(heave()*15*k/1.33*clamp((u*d+.55)/1.3)):0;};
 // What is left on the floor, for the whole fight: loose chips under everybody.
 const debris=o=>{const r=A.cells(o);for(let i=0;i<o.w;i++)rubble.push({o:o.id,look:o.look*5+i*3,x:r.x+Z*(i+.5),y:r.y+Z/2});};
 const EVENTS={
  passo(d){const far=d.far?.7:1;if(d.run){dust(3,c0.x,c0.y+14,{s:38});quake(.1,1.6);}else{if(!d.far)dust(2,c0.x+rnd(-1,1)*c0.body.w*.35,c0.y+c0.body.h*.4,{w:6,s:24});quake(.13,1.2*far);if(c0.carapace==='instavel')chips(1,40);}},
  destruido({o,by}){const r=A.cells(o),x=r.x+r.w/2,y=r.y+r.h-4;burst(9*o.w,x,y,{w:r.w*.4,z:48,speed:150,size:7,img:M.caco,up:210});dust(6*o.w,x,y,{w:r.w*.5,s:46});debris(o);if(by!=='salto')quake(.16,2.2);},
  preparo({kind,fury,last}){alarm=0;if(last)breath(12);if(kind==='pisao')breath(4);if(kind==='salto')dust(4,c0.x,c0.y+c0.body.h/2);if(kind==='investida')breath(fury?6:3);},
  investida(){dust(8,c0.x,c0.y+c0.body.h/2,{w:34,s:44});quake(.2,2);},
  parede(d){quake(.45,d.fury?7:6);burst(12,d.x,d.y,{w:16,z:60,img:M.caco,size:6});dust(12,d.x,d.y,{w:36,s:56});chips(c0.carapace==='instavel'?16:9,190);},
  irritado({n}){if(n<3){breath(8);chips(3+n*3);}},
  rugido(){roar=0;breath(12);quake(1.1,3.5);},furia({kind}){breath(8);if(kind==='permanente')quake(.4,4);},
  pisao(d){ring={x:d.area.x,y:d.area.y,t:0,wave:true};quake(K.pisao.tremor,9);dust(18,d.area.x,d.area.y,{w:54,s:56,v:70});burst(16,d.area.x,d.area.y,{img:M.caco,z:4,w:26,speed:170,up:230});for(let i=0;i<many(16);i++)dust(1,rnd(A.hall.x+20,A.hall.x+A.hall.w-20),rnd(A.hall.y+20,A.hall.y+A.hall.h-10),{s:22,w:3});},
  salto(){dust(14,c0.x,c0.y+c0.body.h/2,{w:44,s:50});quake(.25,3.5);},
  pouso(d){ring={x:d.x,y:d.y,t:0,near:true};quake(.5,8);dust(18,d.x,d.y,{w:K.salto.raio*.8,s:58});burst(14,d.x,d.y,{w:40,z:4,img:M.caco,speed:200});chips(8,170);},
  exausto(){breath(14);},ruptura(){flash=1;blaze=1;chips(46,300);const m=shell();burst(18,m.x,c0.y+c0.body.h/2,{colors:[V.brilho],z:70,w:30,speed:190,up:260,size:4});ring={x:c0.x,y:c0.y+c0.body.h/2,t:0,color:V.brilho,near:true};quake(.8,8);},
  estado({state}){if(state==='rugido'||state==='colera'){roar=0;breath(12);quake(1,3.8);}if(state==='ruptura')quake(1,2.4);},
  // Skipped arrival: what he would have broken is already on the floor.
  porta(){shut=clock;},
  comeco(){shut||=clock;for(const o of c0.obstacles)if(o.intro&&!rubble.some(r=>r.o===o.id))debris(o);},
  /* A blow that does not reach him: sparks of his own colour, no loss of life shown. */
  cerco(){roar=0;breath(12);},
  bloqueio(d){guard=1;const q=c0.seen(),x=d.x??q.x,y=d.y??q.y-20,z=Math.max(4,q.y+c0.body.h/2-y);for(let i=0;i<many(9);i++){const a=Math.atan2(y-q.y,x-q.x)+rnd(-1,1),v=rnd(90,210);bit({x,y:q.y+c0.body.h/2,z,vx:Math.cos(a)*v,vy:0,vz:-Math.sin(a)*v*.6+rnd(10,90),g:420,life:rnd(.3,.55),size:rnd(2,3.5),spin:9,color:pick([V.brilho,'#fff3c4','#fff'])});}for(let i=0;i<many(3);i++)steam(x,q.y+c0.body.h/2,z,rnd(-20,20));},
  ferido(){flash=Math.max(flash,.55);},derrota(){dead=roar=shake=blaze=0;quake(1.2,5);chips(26,200);dust(14,c0.x,c0.y+18,{w:50,s:54});}};
 const alive=()=>c0.state!=='derrota'&&scene.pc.vidas>0;
 const angry=()=>c0.fury||c0.irritation>=2||['rugido','colera'].includes(c0.state),spent=()=>c0.state==='exausto'||c0.state==='derrota';
 /* dt: real. slow: the time of Behemoth, under the Ruptura. */
 function step(dt,slow=dt){clock+=dt;raise=clamp(raise+(c0.state==='entrada'&&c0.y<A.hall.y+70?dt:-dt)/.5);guard=Math.max(0,guard-dt*3.2);theme?.step(dt,slow,alive());flash=Math.max(0,flash-dt*6);blaze=Math.max(0,blaze-dt/.9);roar+=slow;shake-=dt;if(ring){ring.t+=dt;if(ring.t>.75)ring=null;}if(c0.state==='derrota')dead+=dt;
  for(const q of bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.kind){q.vx*=1-dt*2.4;q.vy*=1-dt*2.4;}else{q.vz-=q.g*dt;q.a+=q.spin*dt;if(q.z<=0){q.z=0;q.vz*=-.3;q.vx*=.5;q.vy*=.5;q.spin*=.4;}}}bits=bits.filter(q=>q.t<q.life);
  const p=scene.pc;for(const o of c0.obstacles){if(!o.live)continue;const q=drawn(o),to=q.img.height>Z*1.2&&p.y<q.line&&art.hides(q.id,p.x-9-q.x,p.y-22-q.y,18,28)>.18?VEIL:1,v=fade.get(o.id)??1;fade.set(o.id,v<to?Math.min(to,v+dt*5):Math.max(to,v-dt*5));}
  // The fight is over for one of them: what is in the air finishes by itself, and nothing below may give out more.
  if(!alive()){twitch=jet=0;return;}
  const st=c0.state,rate=spent()?1.5:c0.fury||c0.irritation>1?1.7:c0.irritation?1.25:.8;beat+=slow*rate;
  if(!['espera','entrada','salto','derrota'].includes(st)&&(puff-=slow*rate)<=0){puff=spent()?1.5:1.6;if(spent())jet=.55;breath(spent()?3:c0.fury?4:c0.irritation>1?3:2);}
  // Out of breath: two long jets from the nostrils, one breath after the other. The last charge of a fury already leaks steam.
  if(jet>0||c0.closing()&&['preparo','investida'].includes(st)){jet=Math.max(0,jet-slow);if((drip-=slow)<=0){drip=.05;const m=spot(P.MOUTH[c0.dir]),d=B.DIRS[c0.dir];for(const s of [-1,1])bit({kind:'vapor',x:m.x+(d.x?0:s*(c0.dir===3?46:6)*k/1.33),y:m.y,z:m.z+(d.x?s*2:0),vx:d.x*70+(d.x?0:s*34)+rnd(-6,6),vy:d.y*10,vz:rnd(-14,6),life:rnd(.55,.85),size:rnd(8,13)*k/1.33,color:V.vapor,a0:.6});}}
  if(st==='preparo'&&c0.kind==='investida'&&(alarm-=slow)<=0){alarm=.13;const d=B.DIRS[c0.dir];dust(1,c0.x-d.x*22+rnd(-14,14),c0.y+14,{s:28});bit({x:c0.x+d.x*20,y:c0.y+c0.body.h/2,vx:-d.x*rnd(60,130)+rnd(-20,20),vy:-d.y*40,vz:rnd(40,110),g:460,life:.6,size:3,spin:6,color:M.po});}
  if(st==='investida'&&(alarm-=slow)<=0){alarm=.045;const d=B.DIRS[c0.dir];dust(1,c0.x-d.x*c0.body.w*.4,c0.y+c0.body.h*.35,{w:16,s:40});}
  if(c0.carapace==='instavel'&&st!=='salto'&&(leak-=slow)<=0){leak=rnd(.3,.9)*(c0.fury?.5:1);chips(pick([1,1,2]),70);if(Math.random()<.35)twitch=.16;}twitch=Math.max(0,twitch-dt);if(st==='ruptura'&&Math.random()<dt*14)chips(1,130);}
 const kinds=[1,2].map(w=>M.pecas.filter(q=>q[1]===w));
 function drawn(o){const l=kinds[o.w-1].length?kinds[o.w-1]:kinds[0],id=l[o.look%l.length][0],img=art.piece(id),r=A.cells(o);return {id,img,x:r.x+Math.round((r.w-img.width)/2),y:r.y+Z-img.height,line:r.y+Z/2};}
 /* ---- floor ---- */
 function puffs(c,which){const {X,Y}=cam(),fx=image('efeitos');for(const q of bits){const x=q.x-X,y=q.y-Y-q.z,p=q.t/q.life;if(which!==(q.kind==='po'?'low':'high'))continue;
   if(q.kind==='po'){c.globalAlpha=.5*(1-p*p);c.drawImage(tinted(fx,q.color),Math.min(6,Math.floor(p*7))*96,0,96,96,Math.round(x-q.size*.75),Math.round(y-q.size*1.05),Math.round(q.size*1.5),Math.round(q.size*1.5));}
   else if(q.kind==='vapor'){const s=q.size*(.6+p*1.1);c.globalAlpha=(q.a0??.42)*(1-p);c.fillStyle=q.color;for(const [u,v,w] of [[0,0,1],[-.45,.2,.7],[.4,-.25,.65]]){c.beginPath();c.arc(x+u*s,y+v*s,s*.5*w,0,TAU);c.fill();}}
   else{c.globalAlpha=Math.min(1,(1-p)*3);if(q.img){const [sx,sy]=root.BMAdventureBehemothAtlas[q.img],n=(Math.floor(q.a*7)&1)*24,s=Math.round(q.size*2.6);c.drawImage(image('cenario'),sx+n,sy+12,24,24,Math.round(x-s/2),Math.round(y-s/2),s,s);}else{const s=q.size;c.save();c.translate(Math.round(x),Math.round(y));c.rotate(Math.round(q.a*2)/2);c.fillStyle='rgba(8,8,14,.7)';c.fillRect(-s/2-1,-s/2-1,s+2,s+2);c.fillStyle=q.color;c.fillRect(-s/2,-s/2,s,s);c.restore();}}}c.globalAlpha=1;}
 function tinted(img,color){let o=TINT.get(color);if(!o){o=P.canvas(img.width,img.height);const c=o.getContext('2d');c.drawImage(img,0,0);c.globalCompositeOperation='multiply';c.fillStyle=color;c.fillRect(0,0,o.width,o.height);c.globalCompositeOperation='destination-in';c.drawImage(img,0,0);TINT.set(color,o);}return o;}
 const oval=(c,x,y,w,h,style)=>{c.fillStyle=style;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();};
 const zone=(c,q,path)=>{path();c.fillStyle=`rgba(${RED},${(.12+.2*q).toFixed(3)})`;c.fill();c.strokeStyle=`rgba(${RED},${(.4+.4*q).toFixed(3)})`;c.lineWidth=1.5;c.stroke();};
 function ground(c){if(!ready()){c.fillStyle='#05060a';c.fillRect(0,0,scene.w,scene.h);return;}const {X,Y}=cam(),h=A.hall;const cave=root.BMAdventureCavernRuntime;if(cave?.holds(scene)){cave.begin(scene.map,c,scene);c.drawImage(bare??=art.still(f.room.theme,false,true),-X,-Y);if(f.way!==null)gate(c,X,Y);return;}c.fillStyle='#05060a';c.fillRect(0,0,scene.w,scene.h);const e=clamp(f.closed?(clock-shut)/.35:0);c.drawImage(floors[e>=1?1:0],-X,-Y);if(e>0&&e<1){const n=Math.round(64*e);c.drawImage(floors[1],12*Z,17*Z-n,96,n,12*Z-X,17*Z-n-Y,96,n);}if(f.way!==null)gate(c,X,Y);
  c.save();try{for(const r of rubble){const o=art.rubble(f.room.theme,r.look);c.drawImage(o,Math.round(r.x-X-o.width/2),Math.round(r.y-Y-o.height/2));}
   c.beginPath();c.rect(h.x-X,h.y-Y,h.w,h.h);c.clip();theme?.floor(c);const s=c0.state;
   // What is about to hurt, over the exact region.
   if(s==='preparo'||s==='travessia'&&c0.lane){const q=s==='travessia'?clamp((c0.t-K.tema.travessia.some)/K.tema.travessia.aviso):clamp(c0.t/(c0.kind==='investida'?c0.fury?K.furia.preparo:K.investida.preparo:c0.spec(c0.kind).preparo+(c0.spec(c0.kind).descida??0)));
    if(c0.lane){const d=B.DIRS[c0.dir],w=d.x?c0.lane.room+c0.body.w/2:c0.body.w,t=d.x?c0.body.h:c0.lane.room+c0.body.h/2,x=c0.x-X+(d.x<0?-w:d.x?0:-w/2),y=c0.y-Y+(d.y<0?-t:d.y?0:-t/2);zone(c,q*.8,()=>{c.beginPath();c.rect(x,y,w,t);});}
    else if(c0.kind==='pisao'){const a=c0.paws();zone(c,q,()=>{c.beginPath();c.rect(a.x-a.w/2-X,a.y-a.h/2-Y,a.w,a.h);});}}
   if(s==='salto'&&c0.target){
    // Only his shadow: it grows until it covers all that the fall will hit, and gets a firm heart once the place is settled.
    const t=c0.target,near=clamp(c0.t/K.salto.ar),sure=clamp((c0.t-(K.salto.ar-K.salto.fixo))/K.salto.fixo),x=t.x-X,y=t.y-Y,r=K.salto.raio*(.32+.68*Math.min(1,near/.9)),a=.42+.2*near+.24*sure,g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(3,4,10,${a.toFixed(3)})`);g.addColorStop(.72,`rgba(3,4,10,${(a*.86).toFixed(3)})`);g.addColorStop(1,'rgba(3,4,10,0)');c.save();c.translate(x,y);c.scale(1.12,1.04);oval(c,0,0,r,r,g);c.restore();}
   if(ring)for(const late of ring.wave?[0,.12,.24]:[0]){const q=clamp((ring.t-late)/(.75-late));if(!q)continue;const r=(ring.near?90:660)*(1-(1-q)*(1-q)),draw=(w,style,a)=>{c.globalAlpha=a;c.strokeStyle=style;c.lineWidth=w;c.beginPath();c.ellipse(ring.x-X,ring.y-Y,r,r*.62,0,0,TAU);c.stroke();},w=(ring.near?6:12)*(1-q)+2;if(ring.wave)draw(w+5,'#1a1410',.4*(1-q));draw(w,ring.color??'#fff0d6',(late?.38:.6)*(1-q));c.globalAlpha=1;}
   puffs(c,'low');}finally{c.restore();}}
 /* ---- Behemoth ---- */
 function pose(){const s=c0.state,t=c0.t,col=s==='preparo'&&c0.kind==='investida'?[0,1,2,1][Math.floor(t/.13)%4]:c0.moving||s==='investida'?c0.frame:s==='preparo'&&c0.kind==='pisao'&&t<K.pisao.preparo?0:1;
  // Breathing and weight: the shell sinks by whole pixels, the paws stay.
  let sink=Math.sin(beat*TAU/1.9)>.25?1:0,dx=0;if(spent())sink=3+Math.round(2.4+2.4*Math.sin(beat*TAU/2.25));if(s==='preparo'&&c0.kind==='salto')sink=Math.round(6*clamp(t/K.salto.preparo));if(s==='recuperar')sink=Math.max(sink,Math.round((c0.kind==='pisao'?7:5)*(1-clamp(t/.5))));if(s==='atordoado'){sink=2;dx=t<.4?Math.round(Math.sin(t*50)*2):0;}if(s==='derrota')sink=3+Math.round(6*clamp(t/1.4));
  if(s==='preparo'&&c0.kind==='investida')dx=-B.DIRS[c0.dir].x*Math.round(4*clamp(t/.4))+Math.round(Math.sin(t*44));if(['rugido','colera','ruptura'].includes(s)||s==='entrada'&&c0.roared||twitch>0)dx+=Math.round(Math.sin(clock*62)*1.4);
  return {col,row:c0.dir,sink,dx};}
 /* Lyra behind him: only her outline, and only over his pixels. As with Balthor; no pixel is read. */
 function silhouette(c,at){const p=scene.pc,{X,Y}=cam(),x=p.x-X,y=p.y-Y;if(!(p.vidas>0)||!p.desenhar||Math.abs(x-at.x-size/2)>size/2+20||y<at.y-10||y-30>at.y+size)return;const L=Math.round(x)-40,U=Math.round(y)-52,m=mist.getContext('2d'),r=rim.getContext('2d');
  m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.globalAlpha=1;m.clearRect(0,0,80,80);m.save();m.translate(-L,-U);p.desenhar(m);m.restore();m.globalCompositeOperation='source-in';m.fillStyle='#e6f4ff';m.fillRect(0,0,80,80);
  const around=n=>{for(const [u,v] of [[n,0],[-n,0],[0,n],[0,-n]])r.drawImage(mist,u,v);};r.globalAlpha=1;r.globalCompositeOperation='source-over';r.clearRect(0,0,80,80);around(2);r.globalCompositeOperation='source-in';r.fillStyle='#0c1834';r.fillRect(0,0,80,80);r.globalCompositeOperation='source-over';around(1);r.globalCompositeOperation='destination-out';r.drawImage(mist,0,0);r.globalCompositeOperation='source-over';r.globalAlpha=.3;r.drawImage(mist,0,0);r.globalAlpha=1;r.globalCompositeOperation='destination-in';r.drawImage(frame,at.x-L,at.y-U);c.globalAlpha=.85;c.drawImage(rim,L,U);c.globalAlpha=1;}
 function body(c){const {X,Y}=cam(),s=c0.state;if(s==='espera'||s==='travessia'&&!c0.theme.s.out)return;const v=pose(),up=lift(),q0=c0.seen(),x=Math.round(q0.x-X-size/2)+v.dx,feet=Math.round(q0.y-Y+c0.body.h/2+3),y=feet-size-Math.round(up);
  const into=s==='entrada'?clamp((c0.y-A.door.y)/40):1,gone=s==='derrota'?clamp((dead-1.7)/1.3):0;if(into<=0||gone>=1)return;
  if(s!=='salto')oval(c,c0.x-X,c0.y-Y+c0.body.h*.28,c0.body.w*.56,c0.body.h*.5,`rgba(6,8,16,${(.34*(1-gone)*into).toFixed(3)})`);if(y+size<-40)return;
  const o=frame.getContext('2d'),sx=v.col*size,sy=v.row*size,cut=Math.round(size*.64),low=v.sink,part=(img,a)=>{if(!(a>0))return;o.globalAlpha=a;o.drawImage(img,sx,sy+cut,size,size-cut,0,cut,size,size-cut);o.drawImage(img,sx,sy,size,cut,0,v.sink,size,cut);};
  o.globalCompositeOperation='source-over';o.globalAlpha=1;o.clearRect(0,0,size,size);part(sheet.big,1);
  const torn=opt().carapace==='instavel'||c0.carapace==='instavel'?1:s==='ruptura'?clamp(c0.t/(c0.breaking()*.45)):0;if(torn>0&&opt().carapace!=='intacta'){const glow=c0.fury||s==='ruptura'?.9:.78;part(sheet.crack,torn);part(sheet.light,torn*Math.min(1,glow+(alive()?.18*Math.sin(clock*5):-.3)));const hot=Math.max(blaze,alive()?theme?.glow()??0:0);if(hot>0){o.globalCompositeOperation='lighter';part(sheet.light,Math.min(1,hot));if(hot>.5&&theme)for(let i=1;i<4;i++){v.sink+=1;part(sheet.light,(hot-.4)*(.5+.5*Math.sin(clock*7-i*1.4)));}v.sink=low;o.globalCompositeOperation='source-over';}}
  // Nothing got through: the cracks of the shell glow for a moment. Never the white flash of a wound.
  if(guard>0){o.globalCompositeOperation='lighter';for(let i=0;i<3;i++){v.sink=low+i;part(sheet.light,guard);}v.sink=low;o.globalCompositeOperation='source-over';}
  if(angry()&&!spent()){o.globalAlpha=1;for(const [u,w] of P.EYES[v.row]){const ex=Math.round(u*k),ey=Math.round(w*k)+v.sink;const n=Math.max(2,Math.round(2*k));o.fillStyle='#ff2a1e';o.fillRect(ex-n,ey-1,n*2-1,n);o.fillStyle='#ffd0a0';o.fillRect(ex-1,ey-1,2,2);}}
  o.globalAlpha=1;o.globalCompositeOperation='source-atop';if(flash>0){o.fillStyle=`rgba(255,255,255,${(.6*flash).toFixed(3)})`;o.fillRect(0,0,size,size);}const night=Math.max((1-into)*.9,gone?.3+gone*.5:0);if(night>0){o.fillStyle=`rgba(5,6,10,${night.toFixed(3)})`;o.fillRect(0,0,size,size);}o.globalCompositeOperation='source-over';
  if(heave()>0&&B.DIRS[c0.dir].x){const w=raised.getContext('2d');w.clearRect(0,0,size,size);w.drawImage(frame,0,0);o.clearRect(0,0,size,size);for(let u=0;u<size;u+=4)o.drawImage(raised,u,0,4,size,u,-rear((u+2-size/2)/(size/2)),4,size);}
  c.save();c.globalAlpha=(1-gone)*Math.min(1,into*2);c.drawImage(frame,x,y);c.restore();if(s!=='salto'&&!gone&&scene.pc.y<c0.y)silhouette(c,{x,y});
  if(angry()&&!spent()&&s!=='salto'){c.save();c.globalCompositeOperation='lighter';for(const [u,w] of P.EYES[v.row]){const ey=y+w*k+v.sink-rear((u-48)/48),q=c.createRadialGradient(x+u*k,ey,0,x+u*k,ey,9*k/1.33);q.addColorStop(0,`rgba(255,60,30,${(.55+.2*Math.sin(clock*9)).toFixed(3)})`);q.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=q;c.fillRect(x+u*k-14,ey-14,28,28);}c.restore();}
  // Dazed: three pale motes turn over his head.
  if(s==='exausto'){const m=P.MOUTH[v.row],hx=x+m[0]*k-B.DIRS[c0.dir].x*12,hy=y+(m[1]-(B.DIRS[c0.dir].x?26:c0.dir?6:30))*k+v.sink;for(let i=0;i<3;i++){const a=clock*3.4+i*TAU/3,px=Math.round(hx+Math.cos(a)*20*k/1.33),py=Math.round(hy+Math.sin(a)*6*k/1.33);for(const [n,style] of [[4,'rgba(20,18,30,.75)'],[3,'#fff3c4']]){c.fillStyle=style;c.fillRect(px-n,py-(n>>1),n*2+1,(n>>1)*2+1);c.fillRect(px-(n>>1),py-n,(n>>1)*2+1,n*2+1);}}}
  if(blaze>0){const m=spot([48,56]),q=1-blaze,n=Math.round(size*(1+q*1.1));c.save();c.globalAlpha=.85*blaze;c.globalCompositeOperation='lighter';c.drawImage(tinted(image('efeitos'),V.brilho),(7+Math.min(3,Math.floor(q*4)))*96,0,96,96,Math.round(m.x-X-n/2),Math.round(m.y-Y-m.z-n/2),n,n);c.restore();}
  if(!gone)root.BMAdventureFlames?.boss(c,{scene,e:b.e,boss:{sprite:{asset:'boss:behemoth:img:behemoth-'+variant,size,base:c0.body.h/2+3,cell:48}}},up);
  if(roar<.7){const m=spot(P.MOUTH[c0.dir]),q=roar/.7,n=Math.round(size*(.7+q));c.save();c.globalAlpha=.7*(1-q);c.globalCompositeOperation='lighter';c.drawImage(image('efeitos'),(7+Math.min(3,Math.floor(q*4)))*96,0,96,96,Math.round(m.x-X-n/2),Math.round(m.y-Y-m.z-n/2),n,n);c.restore();}}
 /* Behind Lyra or before her, by the line of the feet. The body, when he falls on the arena, comes over everything. */
 function layer(c,line,front){if(!ready())return;const {X,Y}=cam(),air=c0.state==='salto',list=c0.obstacles.filter(o=>o.live).map(o=>({line:drawn(o).line,go(){const q=drawn(o);c.globalAlpha=fade.get(o.id)??1;c.drawImage(q.img,q.x-X,q.y-Y);c.globalAlpha=1;}}));
  if(theme)for(const q of theme.items())list.push({line:q.line,go:()=>q.go(c)});
  list.push({line:air?1e4:c0.y,go:()=>body(c)});for(const o of list.filter(o=>o.line>line===front).sort((a,b)=>a.line-b.line))o.go();if(front){puffs(c,'high');theme?.over(c);}}
 const api={event(type,d){EVENTS[type]?.(d);theme?.event(type,d);},step,ground,layer,quake,dust,burst,chips,steam,bit,shell,course:c0,get theme(){return theme;},get sheet(){return sheet;},offset(){if(!(shake>0))return null;const q=amp*(.35+.65*shake/long);return {x:Math.round(Math.sin(clock*83)*q),y:Math.round(Math.cos(clock*71)*q*.7)};},get bits(){return bits.length;},get rubble(){return rubble;},veil:id=>fade.get(id)??1};
 const theme=root.BMAdventureBehemothThemeView?.create({scene,f,image,V,api,variant})??null;
 return api;}
root.BMAdventureBehemothView=Object.freeze({create});})(globalThis);
