/* BM_BEHEMOTH_V1 — draws what only one variant does: ice and snow, magma, cannons and smoke (15L.3B.1). Crystals, plants and light are AdventureBehemothGrowthView. It reads the state of
 * AdventureBehemothThemes, so what is seen and what hurts share the same numbers. Called by AdventureBehemothView at fixed points:
 * event(type, data), step(dt, slow, alive), floor(c) under everybody, items() between them by the line of the feet, over(c) above all,
 * shell(paint, blaze) on his carapace. No new circles, bars or HUD: shadows, cracks, light, smoke. */
(function(root){'use strict';
const A=root.BMAdventureBehemothArena,P=root.BMAdventureBehemothArt,H=A.hall,TAU=Math.PI*2,FX=96,ROW=Object.freeze({gelo:0,fumaca:1,geiser:2,explosao:3,queda:4,rocha:5,luz:6,centelha:7}),K=2/3,clamp=v=>Math.max(0,Math.min(1,v)),rnd=(a,b)=>a+Math.random()*(b-a);
function create({scene,f,image,V,api,variant}){const c0=f.course,s=c0.theme?.s,T=()=>f.K.tema;if(!s)return null;
 let flakes=null,clock=0,clouds=[],bursts=[],snow=[],drip=0,sheet=null,gust=0,heat=0,cold=0,frozen=null;const store=new Map(),marks=new Map();
 const cam=()=>({X:scene.cameraX,Y:scene.cameraY}),fx=()=>image('tematicos'),many=n=>Math.round(n*(f.room.look?.particles??1));
 const cell=(c,row,i,x,y,n,a=1)=>{if(!(a>0))return;c.globalAlpha=Math.min(1,a);c.drawImage(fx(),i*FX,ROW[row]*FX,FX,FX,Math.round(x-n/2),Math.round(y-n/2),Math.round(n),Math.round(n));c.globalAlpha=1;};
 const oval=(c,x,y,w,h,style)=>{c.fillStyle=style;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();};
 /* A tile of the library over a whole surface, already at the size of the world. */
 const plain=(id,w,h)=>{const o=P.canvas(w,h),c=o.getContext('2d'),[sx,sy,sw,sh]=root.BMAdventureBehemothAtlas[id];c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32)c.drawImage(image('cenario'),sx,sy,sw,sh,x,y,32,32);return o;};
 /* ---- flashes and smoke ---- a burst plays once a row of the sheet. Clouds: born small, grow, thin out; never touched by any rule. */
 const flash=(row,x,y,size,time,from,to,z=0,line=y)=>bursts.push({row,x,y,size,time,from,to,z,line,t:0});
 const cloud=(x,y,o={})=>{clouds.push({x,y,t:0,life:o.life??T().fumaca.duracao,from:o.from??T().fumaca.de,to:o.to??T().fumaca.ate,a:o.a??T().fumaca.opacidade,vx:(o.vx??0)+rnd(-5,5),vy:(o.vy??0)-rnd(3,8),look:Math.floor(Math.random()*5),flip:Math.random()<.5,turn:rnd(-.5,.5),tone:rnd(.85,1)});if(clouds.length>90)clouds.shift();};
 const EVENTS={
  estilhacos(){flash('gelo',s.aim?.x??c0.x,s.aim?.y??c0.y,110,.35,2,6);api.quake(.15,2);},'estilhaco-fim'(d){flash('gelo',d.x,d.y-10,34,.25,3,6);},
  nevasca(){gust=1;api.quake(1.1,3);for(let i=0;i<many(70);i++)flake0(true);},
  congela(){api.quake(.5,3);},
  impacto(d){flash('queda',d.x,d.y-14,104,.45,1,6);api.dust(3,d.x,d.y,{w:14,s:34,color:'#6d5a52'});api.burst(5,d.x,d.y,{colors:['#ff8a2e','#5a3a2e','#ffb347'],w:8,z:4,up:170,size:5});api.quake(.12,2.2);marks.set({x:d.x,y:d.y,r:d.r},0);},
  geiser(d){api.burst(8,d.x,d.y,{colors:['#ff7a1e','#ffc04a','#c43a12'],w:10,z:10,up:250,size:4});api.quake(.12,2);},
  poca(d){flash('queda',d.x,d.y-8,70,.35,1,5);},erupcao(){heat=1;api.quake(.9,7);},'erupcao-fim'(){api.quake(.35,3);for(let i=0;i<6;i++)api.steam(c0.x+rnd(-30,30),c0.y,60,rnd(-20,20));},
  tiro(d){const x=d.x+Math.cos(d.angle)*34,y=d.y+Math.sin(d.angle)*24;flash('explosao',x,y,58,.2,0,4,42,c0.y+1);cloud(x,y-38,{vx:Math.cos(d.angle)*22,vy:Math.sin(d.angle)*14});cloud(x-6,y-44,{to:T().fumaca.ate*.8,a:.5});api.quake(.1,2);},
  explosao(d){flash('explosao',d.x,d.y-8,T().bala.explosao*2.3,.42,1,11);cloud(d.x,d.y-10,{to:T().fumaca.ate*.62});api.dust(2,d.x,d.y,{w:12,s:30});api.quake(.12,2.4);},
  cerco(){api.quake(.5,4);}};
 /* Snow: thrown up from his back, then falling everywhere. Only a picture. */
 function flake0(up){const q=c0.seen();snow.push(up?{x:q.x+rnd(-26,26),y:q.y,z:rnd(50,80),vx:rnd(-26,26),vz:rnd(260,520),t:0,life:rnd(.8,1.3),n:rnd(2,4.5)}:{x:rnd(H.x,H.x+H.w),y:rnd(H.y,H.y+H.h),z:rnd(180,420),vx:rnd(10,46),vz:-rnd(90,150),t:0,life:9,n:rnd(1.5,3.5)});if(snow.length>220)snow.shift();}
 function step(dt,slow,alive){clock+=dt;grown?.step(dt,alive);heat=Math.max(0,heat-dt/1.2);
  for(const q of clouds){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-dt*.8;}clouds=clouds.filter(q=>q.t<q.life);
  for(const q of bursts)q.t+=dt;bursts=bursts.filter(q=>q.t<q.time);for(const [q,t] of marks)if(t+dt>2.5)marks.delete(q);else marks.set(q,t+dt);
  for(const q of snow){q.t+=dt;q.x+=q.vx*dt;q.z+=q.vz*dt;}snow=snow.filter(q=>q.t<q.life&&q.z>0);
  // The fight is over: nothing new, and what still hangs in the air clears soon.
  if(!alive){cold=0;for(const q of clouds)q.t+=dt*2;return;}
  drip-=slow;const st=c0.state;
  if(variant==='neve'){const t=c0.t/c0.breaking();if(st==='ruptura'&&t>.45&&drip<=0){drip=.02;for(let i=0;i<many(3);i++)flake0(true);}const falling=s.left>0||s.flakes.length>0||st==='ruptura'&&t>.6;if(falling&&(cold-=dt)<=0){cold=.045;for(let i=0;i<many(2);i++)flake0(false);}}
  if(variant==='vulcao'){const live=st==='erupcao';if((live||c0.sealed())&&drip<=0){drip=.05;const q=api.shell();api.bit({x:q.x,y:q.y,z:q.z,vx:rnd(-40,40),vy:rnd(-6,12),vz:rnd(live?120:30,live?330:120),g:460,life:rnd(.6,1.1),size:rnd(2,4.5),spin:4,color:['#ffcf5a','#ff7a1e','#e0401a'][Math.floor(rnd(0,3))]});if(live&&Math.random()<.3)api.dust(1,q.x,q.y-4,{s:44,color:'#4a3b3a'});}
   if(st==='preparo'&&c0.goal&&drip<=0)drip=.05;}
  // The cracked carapace smokes: thin when he walks, a trail when he charges. Shorter and lighter than the smoke of the cannons.
  if(variant==='fortaleza'&&c0.carapace==='instavel'&&!['salto','entrada'].includes(st)&&drip<=0){const run=st==='investida';drip=run?.07:c0.fury?.28:.42;const q=api.shell();cloud(q.x,q.y-q.z,{life:run?1.5:1.2,from:10,to:run?46:32,a:run?.34:.26,vy:-10});}}
 const grown=root.BMAdventureBehemothGrowthView?.create(variant,{scene,f,image,V,api,s,c0,T,ROW,cam,cell,oval,flash,cloud,clamp,rnd,many,clock:()=>clock})??null;
 /* ---- floor ---- */
 function ice(c){const {X,Y}=cam();frozen??=(()=>{const o=plain('gelo_piso',H.w,H.h),d=o.getContext('2d');d.globalAlpha=.4;d.drawImage(plain('gelo_piso2',H.w,H.h),0,0);d.globalAlpha=.16;d.strokeStyle='#fff';for(let i=0;i<46;i++){const x=(i*173.3)%H.w,y=(i*97.7)%H.h,n=16+(i*31)%40;d.lineWidth=1+i%3;d.beginPath();d.moveTo(x,y);d.lineTo(x+n,y-n*.55);d.stroke();}d.globalAlpha=1;return o;})();
  const all=s.ice>0||s.melt>0;
  if(!all||s.ice<1)s.trails.forEach((p,i)=>trail(c,p,near(p,s.trails[i-1]),near(p,s.trails[i+1])));c.globalAlpha=1;
  if(all){c.save();if(s.ice>0&&s.ice<1){c.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,r=s.ice*860*(1+.05*Math.sin(i*2.7)+.03*Math.sin(i*5.1));c.lineTo(s.from.x-X+Math.cos(a)*r,s.from.y-Y+Math.sin(a)*r);}c.clip();}c.globalAlpha=s.ice>0?.88:.88*clamp(s.melt);c.drawImage(frozen,H.x-X,H.y-Y);
   // A slow light runs over the ice.
   const w=((clock*70)%(H.w+500))-250;c.globalAlpha=.09*(s.ice>0?1:s.melt);c.fillStyle='#fff';c.beginPath();for(const [u,v] of [[0,0],[46,0],[-114,H.h],[-160,H.h]])c.lineTo(H.x+w+u-X,H.y+v-Y);c.fill();c.restore();}}
 /* The trail is cut in strips of 4 px, each with its own edge, up to 4 px inside or outside of where the floor is slippery; its two ends are broken. */
 const jag=n=>{const v=Math.sin(n*91.7)*43758.5453;return v-Math.floor(v);},near=(p,q)=>!!q&&q.flat===p.flat&&Math.hypot(p.x-q.x,p.y-q.y)<=Math.max(p.d,q.d)+2;
 function trail(c,p,before,after){const {X,Y}=cam(),a=.86*clamp((T().rastro.duracao-p.t)/1.2)*clamp(p.t/.12+.3);if(!(a>0))return;const half=(p.flat?p.h:p.w)/2,mid=p.flat?p.x:p.y,cross=p.flat?p.y:p.x,n=p.d/2+1,free=!before||!after,from=Math.floor((mid-n-(free?6:0))/4),to=Math.floor((mid+n+(free?6:0))/4),top=p.flat?H.y:H.x,end=p.flat?H.y+H.h:H.x+H.w,lo=p.flat?H.x:H.y,hi=p.flat?H.x+H.w:H.y+H.h;
  for(let i=from;i<=to;i++){const at=i*4;if(at<lo||at+4>hi)continue;const past=free?Math.max(0,Math.abs(at+2-mid)-n+6):0,cut=past*past*.16+(past?jag(i*3)*7:0),u=Math.max(top,cross-half+cut-3+Math.round(jag(i)*7)),v=Math.min(end,cross+half-cut+3-Math.round(jag(i+.5)*7)),L=Math.round(v-u);if(L<4)continue;c.globalAlpha=a;const box=p.flat?[at-H.x,Math.round(u)-H.y,4,L]:[Math.round(u)-H.x,at-H.y,L,4];c.drawImage(frozen,...box,Math.round(box[0]+H.x-X),Math.round(box[1]+H.y-Y),box[2],box[3]);c.fillStyle='rgba(240,252,255,.7)';for(const e of [box[p.flat?1:0],box[p.flat?1:0]+L-2])p.flat?c.fillRect(Math.round(at-X),Math.round(e+H.y-Y),4,2):c.fillRect(Math.round(e+H.x-X),Math.round(at-Y),2,4);}}
 /* Magma: an irregular blob cut from the tiles; the same place, first burning, then with a crust, then only a stain. */
 const blob=(p,id)=>{const key=id+p.look+':'+Math.round(p.r);let o=store.get(key);if(o)return o;if(store.size>60)store.clear();const n=Math.ceil(p.r*2+8),m=n/2;o=P.canvas(n,n);const c=o.getContext('2d'),path=q=>{c.beginPath();for(let i=0;i<=26;i++){const a=i/26*TAU,r=(p.r+q)*(1+.05*Math.sin(a*3+p.look)+.04*Math.sin(a*5+p.look*2));c.lineTo(m+Math.cos(a)*r,m+Math.sin(a)*r);}};
  path(2);c.fillStyle=id==='marca'?'rgba(20,12,12,.55)':'#2a1210';c.fill();if(id!=='marca'){c.save();path(-2);c.clip();c.drawImage(plain(id,n+32,n+32),-(p.look%32),-(p.look%29));c.restore();path(-2);c.lineWidth=2;c.strokeStyle=id==='lava_quente'?'#ffb03a':'#d8501c';c.stroke();}store.set(key,o);return o;};
 function pools(c){const {X,Y}=cam(),K=T().pocas;for(const p of s.pools){const n=blob(p,'marca').width,x=Math.round(p.x-X-n/2),y=Math.round(p.y-Y-n/2),hot=clamp((K.quente+.5-p.t)/.9),on=p.t<K.duracao;c.globalAlpha=on?1:clamp(1-(p.t-K.duracao)/1.5);c.drawImage(blob(p,'marca'),x,y);if(!on)continue;c.globalAlpha=1;c.drawImage(blob(p,'lava_fria'),x,y);if(hot>0){c.globalAlpha=hot;c.drawImage(blob(p,'lava_quente'),x,y);}
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(.14+.08*Math.sin(clock*6+p.look))*(.45+.55*hot);oval(c,p.x-X,p.y-Y,p.r*1.05,p.r*1.05,'#ff7a1e');c.restore();}c.globalAlpha=1;}
 function floor(c){const {X,Y}=cam();if(variant==='neve')return ice(c);if(grown)return grown.floor(c);if(variant!=='vulcao')return;pools(c);
  for(const [q,t] of marks){c.globalAlpha=.4*clamp((2.5-t)/1.2);oval(c,q.x-X,q.y-Y,q.r*.8,q.r*.6,'#140c0c');}c.globalAlpha=1;
  // Where a geyser is coming the floor opens, and the light grows out of the crack. The scorched ground is the place that will hurt.
  const [sx,sy,sw,sh]=root.BMAdventureBehemothAtlas.fissura;for(const g of s.geysers){const w=T().geiser,q=clamp(g.t/w.aviso),x=g.x-X,y=g.y-Y,out=clamp((w.aviso+w.jorro+.35-g.t)/.35);oval(c,x,y,g.r*(.5+.5*q),g.r*(.5+.5*q),`rgba(30,8,4,${(.5*q*out).toFixed(3)})`);c.save();c.globalCompositeOperation='lighter';const l=c.createRadialGradient(x,y,1,x,y,g.r);l.addColorStop(0,`rgba(255,170,50,${(.95*q*out).toFixed(3)})`);l.addColorStop(.6,`rgba(255,80,20,${(.55*q*out).toFixed(3)})`);l.addColorStop(1,'rgba(255,40,0,0)');c.fillStyle=l;c.fillRect(x-g.r,y-g.r,g.r*2,g.r*2);c.restore();
   c.globalAlpha=out*clamp(q*3);c.save();c.translate(Math.round(x),Math.round(y));c.rotate((g.look%4)*TAU/4+.4);const n=g.r*2*(.55+.45*q);c.drawImage(crack(),0,0,sw,sh,-n*.32,-n/2,n*.64,n);c.restore();c.globalAlpha=1;}
  for(const q of s.rocks)shadow(c,q,clamp(q.t/q.time));for(const q of s.magma)shadow(c,q,clamp(q.t/T().pocas.queda));}
 const crack=()=>sheet??=(()=>{const [x,y,w,h]=root.BMAdventureBehemothAtlas.fissura,o=P.canvas(w,h),c=o.getContext('2d');c.drawImage(image('cenario'),x,y,w,h,0,0,w,h);c.globalCompositeOperation='source-in';c.fillStyle='#ffd25a';c.fillRect(0,0,w,h);return o;})();
 function shadow(c,q,t){const {X,Y}=cam();oval(c,q.x-X,q.y-Y,q.r*(.3+.7*t),q.r*(.3+.7*t)*.86,`rgba(4,3,8,${(.34+.4*t).toFixed(3)})`);}
 /* ---- between them ---- */
 const arc=(q,t,peak)=>({x:q.from.x+(q.x-q.from.x)*t,y:q.from.y+(q.y-q.from.y)*t,z:70*(1-t)+peak*4*t*(1-t)});
 function items(){const {X,Y}=cam(),l=grown?.items()??[];
  for(const g of s.geysers??[]){const w=T().geiser,t=g.t-w.aviso;if(t<0)continue;l.push({line:g.y+6,go(c){const q=t/w.jorro,i=q<.14?0:q<.24?1:q<.34?2:q<.88?3+Math.floor(clock*14)%3:q<1.1?6:7,n=132;cell(c,'geiser',i,g.x-X,g.y-Y-n*.34,n,clamp((w.jorro+.35-t)/.3));}});}
  for(const b of s.balls??[])l.push({line:b.y,go(c){const z=ball(b);oval(c,b.x-X,b.y-Y,7,4,'rgba(6,8,14,.5)');c.fillStyle='#0d0e13';c.beginPath();c.arc(Math.round(b.x-X),Math.round(b.y-Y-z),7,0,TAU);c.fill();}});
  for(const q of s.shards??[])l.push({line:q.y,go(c){oval(c,q.x-X,q.y-Y,8,4,'rgba(6,14,30,.4)');c.save();c.translate(Math.round(q.x-X),Math.round(q.y-Y-10));c.rotate(Math.atan2(q.vy,q.vx)+TAU/4);cell(c,'gelo',1,0,0,58);c.restore();}});
  // The shards gather on the floor before they fly, already pointing to where they go.
  if(s.burst){const q=clamp(s.burst.t/T().estilhacos.espera);l.push({line:s.burst.y+30,go(c){for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const x=s.burst.x+u*(22+18*q)-X,y=s.burst.y+v*(16+14*q)-Y;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.6*q;oval(c,x,y,16*q,10*q,'#8fe9ff');c.restore();c.save();c.translate(x,y-10);c.rotate(Math.atan2(v,u)+TAU/4);cell(c,'gelo',1,Math.sin(clock*70)*q,0,30+32*q,.4+.6*q);c.restore();}}});}
  for(const b of bursts)l.push({line:b.line,go(c){const q=b.t/b.time;cell(c,b.row,Math.min(b.to,b.from+Math.floor(q*(b.to-b.from+1))),b.x-X,b.y-Y-b.z,b.size,1.4-q);}});
  return l;}
 const ball=b=>14+34*clamp(1-b.t/.28);
 /* ---- above all ---- smoke on its own layer, so that any pile of it stays under one ceiling; then what must be read through it. */
 let veil=null;
 function over(c){const {X,Y}=cam();grown?.over(c);
  if(clouds.length){veil??=P.canvas(scene.w,scene.h);const v=veil.getContext('2d'),top=T().fumaca?.teto??1;v.clearRect(0,0,veil.width,veil.height);for(const q of clouds){const t=q.t/q.life,n=(q.from+(q.to-q.from)*(1-(1-t)*(1-t)))*1.25;v.save();v.translate(Math.round(q.x-X),Math.round(q.y-Y));v.rotate(q.turn);if(q.flip)v.scale(-1,1);cell(v,'fumaca',q.look,0,-n*.08,n,q.a/top*(1-t*t)*clamp(q.t/.08+.35));v.restore();}c.globalAlpha=top;c.drawImage(veil,0,0);c.globalAlpha=1;}
  for(const b of s.balls??[]){const x=Math.round(b.x-X),y=Math.round(b.y-Y-ball(b)),k=T().bala.raio;c.save();c.globalAlpha=.9;c.strokeStyle='#ffd9a0';c.lineWidth=1.5;c.beginPath();c.arc(x,y,k-.5,0,TAU);c.stroke();c.fillStyle='#17181f';c.fill();c.globalCompositeOperation='lighter';c.globalAlpha=.55;oval(c,x-2,y-3,2.5,2,'#cfd6e6');const l=c.createRadialGradient(x,y,2,x,y,16);l.addColorStop(0,'rgba(255,150,60,.55)');l.addColorStop(1,'rgba(255,120,40,0)');c.globalAlpha=1;c.fillStyle=l;c.fillRect(x-16,y-16,32,32);c.restore();}
  for(const q of s.rocks??[]){const t=clamp(q.t/q.time),a=arc(q,t,q.kind==='bomba'?210:300),n=62;c.save();c.translate(Math.round(a.x-X),Math.round(a.y-Y-a.z));c.globalCompositeOperation='lighter';cell(c,'rocha',9,0,-6,56,.8);c.globalCompositeOperation='source-over';c.rotate(q.spin+clock*5);cell(c,'rocha',8,0,0,n);c.globalCompositeOperation='lighter';cell(c,'rocha',8,0,0,n,.45);c.restore();}
  for(const q of s.magma??[]){const t=clamp(q.t/T().pocas.queda),a=arc(q,t,70);c.save();c.globalCompositeOperation='lighter';cell(c,'rocha',10,a.x-X,a.y-Y-a.z,44);c.restore();oval(c,a.x-X,a.y-Y-a.z,8,7,'#ffb03a');}
  // Big flakes: the shadow is where they touch.
  for(const q of s.flakes??[]){const y=c0.theme.flakeY(q);oval(c,q.x-X,q.y0===undefined?0:y-Y,q.size*.36,q.size*.18,'rgba(8,20,44,.42)');c.save();c.translate(Math.round(q.x-X),Math.round(y-Y-15));c.rotate(q.t*.9*q.turn);const n=Math.round(q.size*1.16);c.drawImage(rimmed(),-n/2,-n/2,n,n);c.globalCompositeOperation='lighter';cell(c,'gelo',0,0,0,q.size*1.12,.9);c.restore();}
  c.fillStyle='#f4fbff';for(const q of snow){const n=Math.round(q.n);c.globalAlpha=.85*clamp((q.life-q.t)*4)*clamp(q.z/20);c.fillRect(Math.round(q.x-X),Math.round(q.y-Y-q.z),n,n);}c.globalAlpha=1;}
 /* A big flake with a thin dark blue edge, so that it stands out from the ice. */
 const rimmed=()=>flakes??=(()=>{const o=P.canvas(96,96),c=o.getContext('2d'),q=P.canvas(96,96),d=q.getContext('2d');d.drawImage(fx(),0,0,96,96,0,0,96,96);d.globalCompositeOperation='source-in';d.fillStyle='#123a7a';d.fillRect(0,0,96,96);c.globalAlpha=.8;for(const [u,v] of [[2,0],[-2,0],[0,2],[0,-2],[1.5,1.5],[-1.5,1.5],[1.5,-1.5],[-1.5,-1.5]])c.drawImage(q,u,v);c.globalAlpha=1;c.drawImage(fx(),0,0,96,96,0,0,96,96);return o;})();
 /* Light in the cracks: how much, over what every variant already has. */
 const glow=()=>grown?grown.glow():variant==='vulcao'?c0.state==='erupcao'?.75+.25*Math.sin(clock*9):c0.sealed()||c0.goal?.5+.2*Math.sin(clock*9):heat*.6:variant==='fortaleza'?s.queue||c0.state==='preparo'&&c0.kind==='artilharia'?.55+.35*Math.sin(clock*22):0:variant==='neve'&&(s.left>0||c0.state==='ruptura')?.3+.12*Math.sin(clock*5):0;
 return {event(t,d){EVENTS[t]?.(d);grown?.event(t,d);},step,floor,items,over,glow,get smoke(){return clouds.length;},get snow(){return snow.length;}};}
root.BMAdventureBehemothThemeView=Object.freeze({create});})(globalThis);
