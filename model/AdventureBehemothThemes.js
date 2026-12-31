/* BM_BEHEMOTH_V1 — what only one variant does (15L.3B.1 and 15L.3B.2). Rules only: no canvas, sound or engine.
 * The course of the fight is AdventureBehemothBattle; each theme here answers it through the same few hooks, all of them optional:
 *   tick(dt), event(type, data), states, extra() -> [[attack, weight]], attack(kind), forbids(attack), special() -> true if it takes the course,
 *   landed() -> true after a leap of its own, holds: his life stays at 50% until the special is over, immune(), past(): begun after 50%, renew(),
 *   onIce(x, y), onLava(x, y), clear(), hazards() -> count, danger() -> shapes that hurt,
 *   things() -> what Lyra may strike {id, kind, x, y, w, h, hp | ward}, felled(id, by), solids() -> what stops her, blocks(rect) -> what stops his walk,
 *   trample(test, by): what a charge, a fall or the Erupção reaches, holding(): she cannot walk, busy(): 30% waits, lingers(): the exhaustion waits,
 *   passes(): the end of this charge is not a wall yet, fade(dt): after his defeat, instead of tick: what is only seen leaving.
 * A new variant is one more entry of `themes`. Numbers: `tema` of its variant in the Catalog, read at every use (the panel changes them live). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBehemothArena'):root.BMAdventureBehemothArena);if(common)module.exports=api;else root.BMAdventureBehemothThemes=api;})(globalThis,function(A){'use strict';
const EPS=1e-9,TAU=Math.PI*2,H=A.hall,V=Object.freeze([{x:0,y:1},{x:-1,y:0},{x:1,y:0},{x:0,y:-1}].map(Object.freeze)),HALF=Math.SQRT1_2;
/* ---- shared ---- circles against rectangles by corner, and what is between two points. */
const far=(x,y,b)=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(y-b.y)-b.h/2)),mid=q=>({x:q.x+q.w/2,y:q.y+q.h/2,w:q.w,h:q.h});
const inside=(x,y,r)=>x>=H.x+r&&x<=H.x+H.w-r&&y>=H.y+r&&y<=H.y+H.h-r;
// Two rectangles by the centre: the space between them, and whether they share more than m.
const apart=(a,b)=>Math.hypot(Math.max(0,Math.abs(a.x-b.x)-(a.w+b.w)/2),Math.max(0,Math.abs(a.y-b.y)-(a.h+b.h)/2)),overlap=(a,b,m=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2-m&&Math.abs(a.y-b.y)<(a.h+b.h)/2-m,corner=q=>({x:q.x-q.w/2,y:q.y-q.h/2,w:q.w,h:q.h});
function crosses(ax,ay,bx,by,q){let a=0,b=1;for(const [p,d,lo,hi] of [[ax,bx-ax,q.x,q.x+q.w],[ay,by-ay,q.y,q.y+q.h]]){if(Math.abs(d)<EPS){if(p<=lo||p>=hi)return false;continue;}const u=(lo-p)/d,v=(hi-p)/d;a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));if(a>=b-EPS)return false;}return true;}
const tools=(c,random)=>({rnd:(a,b)=>a+random()*(b-a),live:()=>c.obstacles.filter(o=>o.live),wallAt:(x,y,r=0)=>c.obstacles.find(o=>o.live&&far(x,y,mid(A.cells(o)))<=r)});
/* Emitter of a fixed interval: the rest of the step is kept, so that 30, 60 and 144 FPS give the same count. */
const every=(s,key,dt,gap,go)=>{s[key]-=dt;while(s[key]<=EPS){go();s[key]+=typeof gap==='function'?gap():gap;}};
const themes={
/* ---- Glacial ---- ice changes how Lyra moves, and never hurts. */
neve({c,T,on,host,random}){const {rnd,wallAt}=tools(c,random),s={trails:[],shards:[],flakes:[],burst:null,armed:false,ice:0,from:null,left:0,next:0,laid:null,n:0};
 const flakeY=f=>f.y0+f.amp*Math.sin(f.phase+TAU*f.waves*(f.x-H.x)/H.w);
 function flake(){const K=T().flocos,size=rnd(...K.tamanho),amp=rnd(...K.amplitude),m=amp+size/2;s.flakes.push({id:s.n++,x:H.x-size,y0:rnd(H.y+m,H.y+H.h-m),amp,phase:rnd(0,TAU),waves:rnd(...K.ondas),v:rnd(...K.velocidade),size,turn:rnd(-1,1)<0?-1:1,t:0,hit:false});on('floco');}
 return {s,flakeY,
  tick(dt){const K=T(),L=host.lyra();
   // Trails: only while the floor is not all ice.
   for(const p of s.trails)p.t+=dt;if(s.trails[0]?.t>=K.rastro.duracao)s.trails=s.trails.filter(p=>p.t<K.rastro.duracao);
   if(c.state==='investida'&&c.special==='pendente'){const flat=V[c.dir].x,last=s.laid;if(!last||Math.hypot(c.x-last.x,c.y-last.y)>=10){const d=last?Math.hypot(c.x-last.x,c.y-last.y):10,wide=d+12;s.laid={x:c.x,y:c.y};s.trails.push({x:c.x,y:c.y,w:flat?wide:c.body.w,h:flat?c.body.h:wide,d,flat:!!flat,t:0});}}else s.laid=null;
   // The floor freezes from him outwards, during the breaking of the carapace.
   if(c.state==='ruptura'){const time=K.transicao,at=time*.6;s.from??={x:c.x,y:c.y};s.ice=Math.max(0,Math.min(1,(c.t-at)/(time-at-.1)));if(!s.snow&&c.t>=time*.45){s.snow=true;on('nevasca');}if(!s.cold&&s.ice>0){s.cold=true;on('congela');}}
   if(s.left>0){s.left-=dt;if(s.left>EPS)every(s,'next',dt,K.flocos.intervalo,flake);else on('nevasca-fim');}
   for(const f of s.flakes){f.t+=dt;f.x+=f.v*dt;if(!f.hit&&far(f.x,flakeY(f),L.box)<=f.size*.38&&host.hurt('floco'))f.hit=true;}if(s.flakes.length)s.flakes=s.flakes.filter(f=>f.x<H.x+H.w+f.size);
   if(s.burst&&(s.burst.t+=dt)>=K.estilhacos.espera-EPS){for(const [x,y] of [[1,1],[1,-1],[-1,1],[-1,-1]])s.shards.push({x:s.burst.x+x*34,y:s.burst.y+y*26,vx:x*HALF*K.estilhacos.velocidade,vy:y*HALF*K.estilhacos.velocidade,t:0});s.burst=null;on('estilhacos');}
   for(const q of s.shards){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(far(q.x,q.y,L.box)<=7){q.gone=true;host.hurt('estilhaco');}else if(!inside(q.x,q.y,3)||wallAt(q.x,q.y,2))q.gone=true;if(q.gone)on('estilhaco-fim',{x:q.x,y:q.y});}if(s.shards.length)s.shards=s.shards.filter(q=>!q.gone);},
  event(type,d){if(type==='preparo'&&d.kind==='salto')s.armed=random()<T().estilhacos.chance;if(type==='pouso'&&s.armed){s.armed=false;s.burst={x:d.x,y:d.y,t:0};on('estilhacos-formando');}},
  past(){s.ice=1;},renew(){s.ice=0;s.snow=s.cold=false;s.from=null;},
  special(){s.ice=1;s.left=T().flocos.emissao;s.next=.2;c.special='feito';return false;},
  forbids:kind=>kind==='pisao'&&(s.left>0||s.flakes.length>0||s.shards.length>0||!!s.burst),
  onIce:(x,y)=>s.ice>=1||s.ice>0&&Math.hypot(x-s.from.x,y-s.from.y)<s.ice*860||s.trails.some(p=>Math.abs(x-p.x)<=p.w/2&&Math.abs(y-p.y)<=p.h/2),
  hazards:()=>s.flakes.length+s.shards.length,danger:()=>[...s.flakes.map(f=>({x:f.x,y:flakeY(f),r:f.size*.38})),...s.shards.map(q=>({x:q.x,y:q.y,r:7}))],
  fade(dt){s.melt=Math.max(0,(s.melt??0)-dt);},
  clear(){Object.assign(s,{trails:[],shards:[],flakes:[],burst:null,armed:false,left:0,melt:s.ice?1:0,ice:0});}};},
/* ---- Vulcânico ---- the room closes for a while. Every danger is announced on the floor and keeps a way out between itself and the next one. */
vulcao({c,T,on,host,random,set,free}){const {rnd,live}=tools(c,random),s={rocks:[],geysers:[],pools:[],magma:[],cool:4,next:{g:0,r:0},stop:false,done:false};
 const cool=dt=>{for(const q of s.pools)q.t+=dt;if(s.pools.length)s.pools=s.pools.filter(q=>q.t<T().pocas.duracao+1.5);};
 const PASS=34,all=()=>[...s.rocks,...s.geysers,...s.magma,...s.pools.filter(p=>p.t<T().pocas.duracao)];
 const himself=()=>({x:c.x,y:c.y,w:c.body.w,h:c.body.h}),clamp=(p,m)=>({x:Math.max(H.x+m,Math.min(H.x+H.w-m,p.x)),y:Math.max(H.y+m,Math.min(H.y+H.h-m,p.y))});
 /* A place for a circle of danger, with a passage to every other one. What falls may touch a wall and may land beside him: no corner is safe
  * by itself. What stays on the floor (whole) keeps out of walls, whole obstacles and of him. */
 const fits=(x,y,r,gap,whole)=>inside(x,y,whole?r:r*.7)&&(whole?far(x,y,himself())>=r:far(x,y,himself())>0)&&!live().some(o=>far(x,y,mid(A.cells(o)))<(whole?r:1))&&all().every(q=>Math.hypot(q.x-x,q.y-y)>=q.r+r+gap);
 const place=(r,at)=>{const first=at&&clamp(at,r*.7);for(let i=0;i<24;i++){const x=!i&&first?first.x:rnd(H.x+r,H.x+H.w-r),y=!i&&first?first.y:rnd(H.y+r,H.y+H.h-r);if(fits(x,y,r,PASS))return {x,y};}return null;};
 const rock=(at,time,kind)=>{if(at)s.rocks.push({x:at.x,y:at.y,r:T().rochas.raio,t:0,time,kind,from:{x:c.x,y:c.y},spin:rnd(0,TAU)});};
 const geyser=at=>{if(at)s.geysers.push({x:at.x,y:at.y,r:T().geiser.raio,t:0,look:Math.floor(random()*1e6)});};
 function bombs(){const K=T(),L=host.lyra(),r=K.rochas.raio;s.cool=K.bombas.recarga;const first=clamp(L,r*.7);rock(first,K.bombas.voo,'bomba');
  for(let i=0,n=0;i<40&&n<2;i++){const a=rnd(0,TAU),d=rnd(2*r+PASS,2*r+PASS+50),x=first.x+Math.cos(a)*d,y=first.y+Math.sin(a)*d;if(fits(x,y,r,PASS)){rock({x,y},K.bombas.voo,'bomba');n++;}}on('bombas');}
 /* Three gushes in a fan to the inside of the room, on free floor: never under him, on a whole obstacle or against another one. By a corner the
  * fan does not fit: other sets of three are tried, towards the inside, and the fullest one is thrown. */
 function gush(d){const K=T().pocas,n=V[3-d.dir],base=Math.atan2(n.y,n.x),[lo,hi]=K.distancia;let best=[];
  for(let k=0;k<200&&best.length<3;k++){const l=[];for(const lean of [1,-1,0])for(let i=0;i<20;i++){const r=k?K.diametro[0]/2:rnd(...K.diametro)/2,a=base+(k?rnd(-1.55,1.55):lean*.9+rnd(-.2,.2)),dist=k?rnd(lo,hi):lean?rnd(lo,lo+50):rnd(hi-30,hi),x=d.x+Math.cos(a)*dist,y=d.y+Math.sin(a)*dist;
    if(fits(x,y,r,K.passagem,true)&&l.every(q=>Math.hypot(q.x-x,q.y-y)>=q.r+r+K.passagem)){l.push({x,y,r,t:0,from:{x:d.x,y:d.y},look:Math.floor(random()*1e6)});break;}}if(l.length>best.length)best=l;}
  s.magma.push(...best);if(best.length)on('magma');}
 return {s,
  tick(dt){const K=T(),L=host.lyra(),hit=(q,kind)=>far(q.x,q.y,L.box)<=q.r&&host.hurt(kind);s.cool=Math.max(0,s.cool-dt);
   if(c.state==='andar'&&s.cool<=0&&K.bombas.peso>0&&!all().length)bombs();
   for(const q of s.rocks){q.t+=dt;if(q.t>=q.time-EPS){q.gone=true;hit(q,q.kind);on('impacto',{x:q.x,y:q.y,r:q.r});}}if(s.rocks.length)s.rocks=s.rocks.filter(q=>!q.gone);
   for(const q of s.geysers){const was=q.t;q.t+=dt;if(was<K.geiser.aviso&&q.t>=K.geiser.aviso-EPS)on('geiser',{x:q.x,y:q.y});if(q.t>=K.geiser.aviso-EPS&&q.t<K.geiser.aviso+K.geiser.jorro)hit(q,'geiser');}if(s.geysers.length)s.geysers=s.geysers.filter(q=>q.t<K.geiser.aviso+K.geiser.jorro+.35);
   for(const q of s.magma){q.t+=dt;if(q.t>=K.pocas.queda-EPS){q.gone=true;s.pools.push({x:q.x,y:q.y,r:q.r,t:0,look:q.look});on('poca',{x:q.x,y:q.y});}}if(s.magma.length)s.magma=s.magma.filter(q=>!q.gone);
   cool(dt);},fade:cool,
  event(type,d){if(type==='parede'&&c.special==='feito')gush(d);},
  holds:true,special(){c.special='ativo';c.goal={x:H.x+H.w/2,y:H.y+H.h/2};c.prepare('salto');return true;},
  landed(){if(c.special!=='ativo')return false;s.next={g:.5,r:1.2};s.wave=0;set('erupcao');on('erupcao');return true;},
  states:{erupcao(dt){const K=T(),E=K.erupcao,t=c.t,third=Math.min(2,Math.floor(t/(E.duracao/3))),D=E.fases[third],last=E.duracao-K.geiser.aviso; // the last one gushes at the end of it; he waits for it to close
    if(t<last){const L=host.lyra();every(s.next,'g',dt,D.geiser,()=>{for(let i=0;i<D.jorros;i++)geyser(place(K.geiser.raio,!i&&s.wave++%2===0?L:null));});every(s.next,'r',dt,D.rocha,()=>{for(let i=0;i<D.rochas;i++)rock(place(K.rochas.raio,!i&&s.wave%2===0?L:null),K.rochas.queda,'rocha');});}
    else if(t>=E.duracao-EPS&&!s.rocks.length&&!s.geysers.length){c.special='feito';s.cool=3;on('erupcao-fim');free();}}},
  forbids:kind=>kind==='pisao'&&all().length>0,immune:()=>c.state==='erupcao',
  onLava:(x,y)=>s.pools.some(p=>p.t<T().pocas.duracao&&Math.hypot(x-p.x,y-p.y)<=p.r),
  hazards:()=>all().length,danger:()=>[...s.rocks.map(q=>({...q,soon:q.time-q.t})),...s.geysers.map(q=>({...q,soon:T().geiser.aviso-q.t})),...s.pools.filter(p=>p.t<T().pocas.duracao)],
  clear(){Object.assign(s,{rocks:[],geysers:[],magma:[],pools:s.pools.map(p=>({...p,t:Math.max(p.t,T().pocas.duracao)}))});}};},
/* ---- Encouraçado ---- cannons on his back. A whole obstacle takes the ball, falls, and has still protected whoever was behind it. */
fortaleza({c,T,on,host,random,set,free}){const {live}=tools(c,random),s={balls:[],aims:[],shots:0,queue:null,route:null,turn:1,cool:0,n:0};
 const fire=(angle,speed,kind,more={})=>{s.balls.push({id:s.n++,x:c.x,y:c.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,t:0,kind});on('tiro',{x:c.x,y:c.y,angle,kind,...more});};
 function burst(b,wall){const K=T().bala,L=host.lyra(),q=L.box;b.gone=true;
  // Counted before the obstacle falls: it protects from the very ball that breaks it.
  const safe=live().some(o=>crosses(b.x,b.y,q.x,q.y,A.cells(o)));if(!b.hit&&far(b.x,b.y,q)<=K.explosao&&!safe)host.hurt(b.kind);if(wall)c.smash(r=>r.x===wall.c*A.Z&&r.y===wall.r*A.Z,'canhao');on('explosao',{x:b.x,y:b.y,wall:!!wall});}
 function fly(b,dt){b.t+=dt;const d=Math.hypot(b.vx,b.vy)*dt,n=Math.max(1,Math.ceil(d/5)),r=T().bala.raio;for(let i=0;i<n&&!b.gone;i++){const x=b.x+b.vx*dt/n,y=b.y+b.vy*dt/n,wall=live().find(o=>far(x,y,mid(A.cells(o)))<r-2);
   if(wall||!inside(x,y,r))return burst(b,wall);b.x=x;b.y=y;if(far(x,y,host.lyra().box)<=r){b.hit=true;host.hurt(b.kind);return burst(b,null);}}}
 /* Corners of the lap, clockwise from the north-west one, for the centre of his body. */
 const corners=()=>{const w=c.body.w/2+2,h=c.body.h/2+2;return [[H.x+w,H.y+h],[H.x+H.w-w,H.y+h],[H.x+H.w-w,H.y+H.h-h],[H.x+w,H.y+H.h-h]].map(([x,y])=>({x,y}));};
 const toward=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.y-a.y)?b.x<a.x?1:2:b.y<a.y?3:0;
 return {s,
  tick(dt){const K=T();if(c.state==='preparo'&&c.kind==='artilharia'){const L=host.lyra();K.artilharia.mira.forEach((at,i)=>{if(!s.aims[i]&&c.t>=at-EPS)s.aims[i]={x:L.x,y:L.y};});}
   if(s.queue&&(s.queue.t-=dt)<=EPS){const {dir}=s.queue,n=V[3-dir],side={x:n.y,y:n.x};s.queue=null;for(const k of [1,-1])fire(Math.atan2(n.y+k*side.y,n.x+k*side.x),K.artilharia.velocidade,'canhao',{soft:true});}
   for(const b of s.balls)if(!b.gone)fly(b,dt);if(s.balls.length)s.balls=s.balls.filter(b=>!b.gone);},
  event(type,d){if(type==='parede'&&c.special==='feito'){s.queue={t:T().acidente.espera,dir:d.dir};on('acidente',{dir:d.dir});}if(type==='preparo'&&d.kind==='artilharia'){s.aims=[];s.shots=0;}},
  extra:()=>T().artilharia.peso>0&&!s.balls.length?[['artilharia',T().artilharia.peso]]:[],
  attack(kind){if(kind!=='artilharia')return;const L=host.lyra();for(let i=0;i<2;i++)s.aims[i]??={x:L.x,y:L.y};set('artilharia');},
  special(){const K=T().cerco,all=corners(),near=all.map((q,i)=>[Math.abs(q.x-c.x)+Math.abs(q.y-c.y),i]).sort((a,b)=>a[0]-b[0])[0][1];s.turn=K.sentido||(random()<.5?1:-1);c.special='ativo';
   const lap=[1,2,3,4].map(i=>({...all[(near+s.turn*i+4)%4],lap:true}));s.route=[{x:all[near].x,y:c.y},all[near],...lap];s.next=0;s.shots=0;set('cerco');on('cerco',{turn:s.turn});return true;},
  states:{artilharia(){const K=T().artilharia;while(s.shots<2&&c.t>=s.shots*K.entre-EPS){const a=s.aims[s.shots];fire(Math.atan2(a.y-c.y,a.x-c.x),K.velocidade,'canhao');s.shots++;}if(c.t>=K.entre+.4-EPS)free();},
   cerco(dt){const K=T().cerco;let d=K.velocidade*dt;while(d>EPS&&s.route.length){const to=s.route[0],left=Math.abs(to.x-c.x)+Math.abs(to.y-c.y);if(left<=EPS){s.route.shift();continue;}
     const dir=toward(c,to),v=V[dir],go=Math.min(d,left,4),inward=to.lap?V[inner(dir)]:null;if(c.dir!==dir){c.dir=dir;c.frame=1;}c.x+=v.x*go;c.y+=v.y*go;d-=go;c.crush('cerco',inward);c.stride(go,20);
     if(to.lap)every(s,'next',go/K.velocidade,K.intervalo,()=>fire(Math.atan2(inward.y,inward.x),K.bala,'cerco'));}
    if(!s.route.length){c.special='feito';host.eject({x:c.x,y:c.y,...c.body});on('cerco-fim');free();}}},
  forbids:kind=>kind==='pisao'&&(s.balls.length>0||!!s.queue),onto:inner,
  hazards:()=>s.balls.length,danger:()=>s.balls.map(b=>({x:b.x,y:b.y,r:T().bala.raio,vx:b.vx,vy:b.vy})),
  clear(){Object.assign(s,{balls:[],queue:null,route:null,aims:[]});}};
 function inner(dir){return s.turn>0?{2:0,0:1,1:3,3:2}[dir]:{1:0,0:2,2:3,3:1}[dir];}},
/* ---- Cristalino ---- crystals grow after a stomp. Lyra breaks them without danger; under a charge, after the rupture, they burst.
 * The six great ones of the special are another thing: nothing breaks them, and they bend the energy he throws. */
cavernas({c,T,rules,on,host,random,set,free}){const {rnd,live}=tools(c,random),SMALL={w:26,h:20},BIG={w:34,h:26},GAP=20,s={buds:[],crystals:[],big:[],orbs:[],bolts:[],bits:[],aim:null,salvo:0,n:0};
 const himself=()=>({x:c.x,y:c.y,...c.body}),solids=()=>[...s.crystals,...s.big];
 /* Free place for a crystal: a way for Lyra stays between it and everything that stands, so that no set of them ever shuts her in. */
 const fits=(q,gap=GAP)=>q.x-q.w/2>=H.x+gap&&q.x+q.w/2<=H.x+H.w-gap&&q.y-q.h/2>=H.y+gap&&q.y+q.h/2<=H.y+H.h-gap&&[...live().map(o=>mid(A.cells(o))),...solids(),...s.buds].every(o=>apart(q,o)>=gap);
 function form(){const F=T().formacao,L=host.lyra(),turn=rnd(0,TAU),time=rules.pisao.paralisia+F.aviso,n=Math.min(3,F.limite-s.crystals.length-s.buds.length);let made=0; // counted from the end of the stun: there is always time to walk away
  for(let k=0;k<3&&made<n;k++)for(let i=0;i<30;i++){const a=i<8?turn+k*TAU/3+rnd(-.5,.5):rnd(0,TAU),d=!k&&!i?0:!k?rnd(0,30):rnd(...F.distancia),q={x:L.x+Math.cos(a)*d,y:L.y+Math.sin(a)*d,...SMALL};if(fits(q)&&apart(q,himself())>4){s.buds.push({...q,id:'b'+s.n++,t:0,time,look:Math.floor(random()*1e6)});made++;break;}}
  if(made)on('cristais');}
 /* Permanent fury: each of his main charges, at the wall, calls up to two more. Never under Lyra, and with a way around him: he will stand there exhausted. */
 function quake(){const F=T().formacao,L=host.lyra(),n=Math.min(F.furia,F.limite-s.crystals.length-s.buds.length);let made=0;
  for(let i=0;i<60&&made<n;i++){const a=rnd(0,TAU),d=i<30?rnd(...F.distancia):rnd(F.distancia[0],260),q={x:L.x+Math.cos(a)*d,y:L.y+Math.sin(a)*d,...SMALL};if(fits(q)&&apart(q,himself())>=GAP){s.buds.push({...q,id:'b'+s.n++,t:0,time:F.aviso,look:Math.floor(random()*1e6)});made++;}}
  if(made)on('cristais');}
 function felled(id,by){const i=s.crystals.findIndex(q=>q.id===id);if(i<0)return;const [q]=s.crystals.splice(i,1);on('cristal-fim',{x:q.x,y:q.y,by});
  if(by==='investida'&&c.special==='feito'){const F=T().fragmentos;for(let k=0;k<F.quantos;k++){const a=k*TAU/F.quantos,x=Math.cos(a),y=Math.sin(a);s.bits.push({x:q.x+x*12,y:q.y+y*12,vx:x*F.velocidade,vy:y*F.velocidade,t:0});}on('fragmentos',{x:q.x,y:q.y});}}
 /* Six places, one for each part of the room, moved to where it is free. */
 function raise(){const L=host.lyra();for(let k=0;k<T().ressonancia.cristais;k++){const ax=H.x+H.w*(1+2*(k%3))/6,ay=H.y+H.h*(k<3?.24:.76);for(let i=0;i<120;i++){const r=20+i*1.4,q={x:ax+rnd(-r,r),y:ay+rnd(-r,r)*.7,...BIG};if(fits(q)&&apart(q,himself())>=24&&apart(q,L.box)>=26){s.big.push({...q,id:'g'+k,t:0,glow:0,solid:false,look:k});break;}}}}
 const RISE=1.1;
 /* A bolt turns at the walls and at the great crystals; never twice at the same touch. The contact after the last one breaks it. */
 function fly(b,dt){const R=T().ressonancia.raio,d=Math.hypot(b.vx,b.vy)*dt,n=Math.max(1,Math.ceil(d/4));for(let i=0;i<n&&!b.gone;i++){const x=b.x+b.vx*dt/n,y=b.y+b.vy*dt/n;let turned=false;
   if(x<H.x+R&&b.vx<0||x>H.x+H.w-R&&b.vx>0){b.vx*=-1;turned=true;}if(y<H.y+R&&b.vy<0||y>H.y+H.h-R&&b.vy>0){b.vy*=-1;turned=true;}
   if(b.skip){const q=s.big.find(g=>g.id===b.skip);if(!q||far(x,y,q)>R+3)b.skip=null;}
   if(!turned){const q=s.big.find(g=>g.solid&&g.id!==b.skip&&far(x,y,g)<R);if(q){const nx=x-Math.max(q.x-q.w/2,Math.min(q.x+q.w/2,x)),ny=y-Math.max(q.y-q.h/2,Math.min(q.y+q.h/2,y)),l=Math.hypot(nx,ny)||1,k=(b.vx*nx+b.vy*ny)/l;if(k<0){b.vx-=2*k*nx/l;b.vy-=2*k*ny/l;}b.skip=q.id;q.glow=1;turned=true;}}
   if(turned){if(++b.turns>T().ressonancia.ricochetes){b.gone=true;on('ricochete-fim',{x:b.x,y:b.y});}else on('ricochete',{x:b.x,y:b.y});}else{b.x=x;b.y=y;}
   if(!b.gone&&far(b.x,b.y,host.lyra().box)<=R)host.hurt('ricochete');}}
 const over=()=>{for(const q of s.crystals.splice(0))on('cristal-fim',{x:q.x,y:q.y,by:'especial'});s.buds=[];};
 return {s,felled,things:()=>[...s.crystals,...s.big.filter(q=>q.solid).map(q=>({...q,kind:'grande',ward:'duro'}))],
  solids:()=>[...s.crystals,...s.big.filter(q=>q.solid)],
  blocks:r=>[...s.crystals,...s.big].some(q=>A.cross(r,corner(q))),
  trample(test,by){for(const q of [...s.crystals])if(test(corner(q)))felled(q.id,by);},
  tick(dt){const L=host.lyra();
   for(const q of s.buds){q.t+=dt;if(q.t<q.time-EPS)continue;q.gone=true;if(c.solid()&&apart(q,himself())<2){on('broto-fim',{x:q.x,y:q.y});continue;}
    if(apart(q,L.box)<=2)host.hurt('cristal');s.crystals.push({x:q.x,y:q.y,...SMALL,id:'c'+s.n++,kind:'cristal',hp:T().formacao.vida,solid:true,look:q.look});on('cristal',{x:q.x,y:q.y});host.expel?.(q);}
   if(s.buds.length)s.buds=s.buds.filter(q=>!q.gone);
   for(const q of s.bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;if(far(q.x,q.y,L.box)<=6){q.gone=true;host.hurt('fragmento');}else if(!inside(q.x,q.y,3)||live().some(o=>far(q.x,q.y,mid(A.cells(o)))<=2))q.gone=true;}if(s.bits.length)s.bits=s.bits.filter(q=>!q.gone);
   for(const q of s.big){q.t+=dt;q.glow=Math.max(0,q.glow-dt*2.5);if(!q.solid&&q.t>=RISE-EPS){q.solid=true;on('grande',{x:q.x,y:q.y});host.expel?.(q);}}
   // The energy is harmless until a crystal bends it; it goes straight to its own, over everything.
   for(const o of s.orbs){const q=s.big.find(g=>g.id===o.to),dx=q.x-o.x,dy=q.y-o.y,l=Math.hypot(dx,dy),d=T().ressonancia.esfera*dt;o.t+=dt;if(l>d+4){o.x+=dx/l*d;o.y+=dy/l*d;continue;}
    o.gone=true;q.glow=1;const a=Math.atan2(H.y+H.h/2-q.y,H.x+H.w/2-q.x)+rnd(-1.1,1.1),v=T().ressonancia.velocidade;s.bolts.push({x:q.x,y:q.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,turns:0,skip:q.id,t:0,id:s.n++});on('refracao',{x:q.x,y:q.y});}
   if(s.orbs.length)s.orbs=s.orbs.filter(o=>!o.gone);for(const b of s.bolts){b.t+=dt;fly(b,dt);}if(s.bolts.length)s.bolts=s.bolts.filter(b=>!b.gone);},
  event(type){if(type==='pisao'&&random()<T().formacao.chance)form();if(type==='parede'&&c.fury==='permanente')quake();if(type==='estado'&&c.state==='ruptura')s.buds=[];},
  special(){over();s.salvo=0;s.aim=null;raise();c.special='ativo';set('ressonancia');on('ressonancia');return true;},
  states:{ressonancia(dt){const K=T().ressonancia,first=RISE+.5;c.stroll(dt);
   if(!s.aim&&s.salvo<K.salvas&&c.t>=first+s.salvo*K.intervalo-EPS){const l=s.big.map(q=>q.id);for(let i=l.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[l[i],l[j]]=[l[j],l[i]];}s.aim={t:0,to:l.slice(0,K.esferas)};on('salva-aviso');}
   if(s.aim&&(s.aim.t+=dt)>=K.aviso-EPS){for(const to of s.aim.to)s.orbs.push({x:c.x,y:c.y,to,t:0});s.aim=null;s.salvo++;on('salva');}
   if(s.salvo>=K.salvas&&!s.orbs.length&&!s.bolts.length){for(const q of s.big)on('cristal-fim',{x:q.x,y:q.y,by:'especial',big:true});s.big=[];c.special='feito';on('ressonancia-fim');free();}}},
  forbids:kind=>kind==='pisao'&&(s.bits.length>0||s.buds.length>0),
  hazards:()=>s.bits.length+s.bolts.length+s.buds.length,/* For whoever starts in the middle. */
  seed(l){for(const [x,y] of l)s.crystals.push({x,y,...SMALL,id:'c'+s.n++,kind:'cristal',hp:T().formacao.vida,solid:true,look:s.n});},danger:()=>[...s.buds.map(q=>({x:q.x,y:q.y,r:16,soon:q.time-q.t})),...s.bolts.map(b=>({x:b.x,y:b.y,r:T().ressonancia.raio,vx:b.vx,vy:b.vy})),...s.bits.map(q=>({x:q.x,y:q.y,r:6,vx:q.vx,vy:q.vy}))],
  clear(){Object.assign(s,{buds:[],crystals:[],big:[],orbs:[],bolts:[],bits:[],aim:null,salvo:0});}};},
/* ---- Ancestral ---- what grows. Lyra may be held by the feet, but always strikes and casts; everything that holds her can be cut. */
ruinas({c,T,on,host,random,set,free}){const {rnd}=tools(c,random),s={root:null,wall:null,segs:[],plants:[],rest:new Map(),grow:0,ease:0,sting:0,n:0},himself=()=>({x:c.x,y:c.y,...c.body});
 /* ---- walls of thorns ---- the same depth on the four sides, so that what is left is the asked part of the whole area. */
 const most=()=>{const p=H.w+H.h;return (p-Math.sqrt(p*p-4*H.w*H.h*(1-T().dominio.area)))/4;};
 function depth(){const K=T().dominio,t=s.wall?.t??0;return most()*Math.max(0,Math.min(1,t/K.cresce,(K.cresce+K.fica+K.recua-t)/K.recua));}
 const strip=(q,d)=>q.side==='n'?{x:H.x+q.i*A.Z+16,y:H.y+d/2,w:A.Z,h:d}:q.side==='s'?{x:H.x+q.i*A.Z+16,y:H.y+H.h-d/2,w:A.Z,h:d}:q.side==='o'?{x:H.x+d/2,y:H.y+q.i*A.Z+16,w:d,h:A.Z}:{x:H.x+H.w-d/2,y:H.y+q.i*A.Z+16,w:d,h:A.Z};
 const whole=()=>s.segs.filter(q=>q.burnt===undefined),IN={n:[0,1],s:[0,-1],o:[1,0],l:[-1,0]};
 /* x, y, reach: every piece of the wall that the fire touches. */
 function burn(x,y,reach){if(!s.wall)return 0;const d=depth();let n=0;for(const q of whole())if(d>2&&far(x,y,strip(q,d))<=reach){q.burnt=0;q.at=d;n++;}if(n)on('queima',{x,y,n});return n;}
 function thorns(dt){const K=T().dominio,w=s.wall;w.t+=dt;const d=depth(),grows=w.t<K.cresce;for(const q of s.segs)if(q.burnt!==undefined)q.burnt+=dt;
  if(w.t>=K.cresce+K.fica+K.recua-EPS){s.wall=null;s.segs=[];c.special='feito';s.grow=T().vegetacao.intervalo;on('dominio-fim');for(let i=0;i<T().vegetacao.inicio;i++)sprout(['rasteira','carnivora'][i]);return;}
  if(!w.full&&!grows){w.full=true;on('dominio-cheio');}if(!w.back&&w.t>=K.cresce+K.fica){w.back=true;on('dominio-recua');}
  const l=whole().map(q=>({...strip(q,d),side:q.side}));
  // Broken a body of Lyra before the thorns touch it: she is never pressed against a pillar.
  if(grows)c.smash(r=>l.some(q=>apart(q,mid(r))<20),'espinhos');
  if(d<2)return;let L=host.lyra().box;const near=l.filter(q=>apart(q,L)<=1.5);
  // One wound for each time she comes to them; whoever insists is hurt again. The push alone never repeats it.
  if(!near.length){if(l.every(q=>apart(q,L)>5))s.sting=0;}else if((s.sting-=dt)<=0&&host.hurt('espinho'))s.sting=K.insiste;
  // Only what grew into her pushes: brushing the side of a burnt opening is not that (15L.3B.3).
  for(const q of near){L=host.lyra().box;const [x,y]=IN[q.side],over=x?(q.w+L.w)/2-(L.x-q.x)*x:(q.h+L.h)/2-(L.y-q.y)*y;if(over>0&&overlap(q,L,.05))host.shove?.(x*(over+.05),y*(over+.05));}
  L=host.lyra().box;if(l.some(q=>overlap(q,L,1.5)))host.expel?.(null);}
 /* ---- plants ---- only on the remains of broken obstacles. */
 const spots=()=>c.obstacles.filter(o=>!o.live).flatMap(o=>Array.from({length:o.w},(_,i)=>({key:o.id+':'+i,x:(o.c+i+.5)*A.Z,y:(o.r+.5)*A.Z})));
 // first: the kind to try before chance decides, so that the first ones bring both.
 function sprout(first){const K=T().vegetacao,L=host.lyra(),many=k=>s.plants.filter(p=>p.kind===k).length,kinds=[['rasteira',K.rasteiras],['carnivora',K.carnivoras]].filter(([k,n])=>many(k)<n).map(q=>q[0]);if(!kinds.length||s.plants.length>=K.limite)return;
  const l=spots().filter(q=>!(s.rest.get(q.key)>0)&&!s.plants.some(p=>p.key===q.key)&&Math.hypot(q.x-L.x,q.y-L.y)>=60);if(!l.length)return;
  const q=lot(l,room),kind=kinds.includes(first)?first:lot(kinds,k=>1/(1+s.plants.filter(p=>p.kind===k&&Math.hypot(p.x-q.x,p.y-q.y)<220).length));s.plants.push(plant(kind,q));on('broto',{x:q.x,y:q.y});}
 /* Where to grow is a preference, never a rule: far from what already grows, sprouts included, and where little of it stands. Every place keeps
  * some chance, so with few of them left one is still taken. Lyra only counts as the space around her that is never used. */
 const room=q=>{const d=s.plants.map(p=>Math.hypot(p.x-q.x,p.y-q.y));return .001+(Math.min(320,...d)/320)**3/(1+d.filter(v=>v<160).length);};
 const lot=(l,weight)=>{const w=l.map(weight);let r=random()*w.reduce((a,b)=>a+b,0);return l[w.findIndex(v=>(r-=v)<0)]??l.at(-1);};
 const plant=(kind,q)=>({...q,id:'p'+s.n++,kind,w:kind==='rasteira'?36:26,h:kind==='rasteira'?24:20,hp:T()[kind].vida,solid:false,born:false,t:0,rest:.8,bite:null,hold:0,look:Math.floor(random()*1e6)});
 const loose=()=>{s.ease=T().vegetacao.respiro;on('solta');},pull=p=>{s.plants.splice(s.plants.indexOf(p),1);s.rest.set(p.key,T().vegetacao.recarga);};
 function felled(id,by){if(s.root?.id===id)return wither(by);const p=s.plants.find(p=>p.id===id);if(!p)return;pull(p);on('planta-fim',{x:p.x,y:p.y,kind:p.kind,by});if(p.held)loose();}
 function wither(by){const r=s.root;if(!r||r.phase==='seca')return;const held=r.phase==='presa';r.phase='seca';r.t=0;on('raizes-fim',{x:r.x,y:r.y,by});if(held)loose();}
 function garden(dt){const K=T(),L=host.lyra();for(const [k,t] of s.rest)if(t>0)s.rest.set(k,t-dt);if((s.grow-=dt)<=0){s.grow+=K.vegetacao.intervalo;sprout();}
  for(const p of [...s.plants]){p.t+=dt;
   if(!p.born){if(p.t<K.vegetacao.aviso-EPS)continue;if(p.kind==='carnivora'&&(apart(p,L.box)<6||c.solid()&&apart(p,himself())<4)){pull(p);on('broto-fim',{x:p.x,y:p.y});continue;}p.born=true;p.solid=p.kind==='carnivora';on('planta',{x:p.x,y:p.y,kind:p.kind});}
   // One hold at a time, never during a stomp, and after each a moment to walk out of there.
   if(p.kind==='rasteira'){if(p.hold>0){if((p.hold-=dt)<=EPS||far(p.x,p.y,L.box)>24)felled(p.id,'gasta');}else if(far(p.x,p.y,L.box)<=12&&!s.root&&s.ease<=0&&c.calm()&&!holding()){p.hold=K.rasteira.prende;p.held=true;on('presa',{x:p.x,y:p.y});}continue;}
   const M=K.carnivora,close=far(p.x,p.y,L.box)<=M.alcance;p.rest-=dt;if(p.bite===null){if(p.rest<=0&&close&&c.calm()){p.bite=0;on('bote',{x:p.x,y:p.y});}continue;}
   // What feeds him is the life she really lost.
   if((p.bite+=dt)>=M.preparo-EPS){p.bite=null;p.rest=M.recarga;p.shut=0;if(close&&host.hurt('planta')&&(host.lost?.()??1)>0){host.heal?.(M.cura);on('cura',{x:p.x,y:p.y});}else on('bote-fim',{x:p.x,y:p.y});}}}
 const holding=()=>s.root?.phase==='presa'||s.plants.some(p=>p.hold>0);
 return {s,felled,burn,depth,strip,holding,busy:()=>!!s.wall,
  things(){const r=s.root;return [...(r?.phase==='presa'?[{id:r.id,kind:'raiz',x:r.x,y:r.y,w:40,h:30,hp:T().raizes.vida}]:[]),...s.plants.filter(p=>p.born)];},
  solids(){const d=depth();return [...s.plants.filter(p=>p.solid),...(d>0?whole().map(q=>strip(q,d)):[])];},
  blocks:r=>s.plants.some(p=>p.solid&&A.cross(r,corner(p))),
  trample(test,by){if(by==='espinhos')return;for(const p of [...s.plants])if(p.born&&test(corner(p)))felled(p.id,by);if(s.root?.phase==='presa'&&test(corner({x:s.root.x,y:s.root.y,w:40,h:30})))wither(by);
   if(by==='erupcao'&&s.wall){const d=depth();let n=0,at=null;for(const q of whole()){const r=strip(q,d);if(d>2&&test(corner(r))){q.burnt=0;q.at=d;n++;at??=r;}}if(n)on('queima',{x:at.x,y:at.y,n});}},
  tick(dt){const L=host.lyra(),r=s.root,K=T().raizes;s.ease=Math.max(0,s.ease-dt);if(r){r.t+=dt;if(r.phase==='aviso'&&r.t>=K.aviso-EPS){const hit=far(r.x,r.y,L.box)<=K.raio;on('raizes',{x:r.x,y:r.y,hit});if(hit){host.hurt('raiz');r.phase='presa';r.t=0;on('presa',{x:r.x,y:r.y});}else wither('vazio');}else if(r.phase==='presa'&&(r.t>=K.prende-EPS||far(r.x,r.y,L.box)>24))wither('tempo');else if(r.phase==='seca'&&r.t>=.5)s.root=null;}
   if(s.wall)thorns(dt);else if(c.special==='feito')garden(dt);},
  event(type){if(type==='estado'&&c.state==='ruptura'){wither('ruptura');}},
  extra:()=>T().raizes.peso>0&&!s.wall&&!holding()&&!s.root&&s.ease<=0?[['raizes',T().raizes.peso]]:[],
  /* He stands still until they let go: nothing of his reaches her while she cannot leave. */
  attack(kind){if(kind!=='raizes')return;if(holding()||s.ease>0)return free();const L=host.lyra();s.root={id:'r'+s.n++,x:L.x,y:L.y,t:0,phase:'aviso',look:Math.floor(random()*1e6)};set('raizes');on('raizes-aviso',{x:L.x,y:L.y});},
  states:{raizes(){if(!s.root)free();}},
  special(){s.wall={t:0};s.sting=0;s.segs=[...['n','s'].flatMap(side=>Array.from({length:H.w/A.Z},(_,i)=>({side,i}))),...['o','l'].flatMap(side=>Array.from({length:H.h/A.Z},(_,i)=>({side,i})))].map(q=>({...q,id:q.side+q.i}));c.special='ativo';on('dominio');return false;},
  past(){s.grow=.5;},
  forbids:kind=>kind==='pisao'&&(!!s.wall||holding()||s.plants.some(p=>p.bite!==null)),
  hazards:()=>(s.root?1:0)+s.plants.length+(s.wall?whole().length:0),
  danger:()=>[...(s.root&&s.root.phase==='aviso'?[{x:s.root.x,y:s.root.y,r:T().raizes.raio,soon:T().raizes.aviso-s.root.t}]:[]),...s.plants.filter(p=>p.born).map(p=>p.kind==='rasteira'?{x:p.x,y:p.y,r:12}:{x:p.x,y:p.y,r:T().carnivora.alcance,soon:p.bite===null?9:T().carnivora.preparo-p.bite})],
  /* For whoever starts in the middle: a plant already grown on the remains of an obstacle. */
  seed(kind,q){const p=plant(kind,q);Object.assign(p,{born:true,solid:kind==='carnivora',t:9});s.plants.push(p);return p;},
  clear(){Object.assign(s,{root:null,wall:null,segs:[],plants:[],rest:new Map(),grow:0,ease:0,sting:0});}};},
/* ---- Sagrado ---- light. Golden signs with rising motes will hurt, and so does the light of the judgement: its shadow is the shelter (15L.3B.3). */
santuario({c,T,rules,on,host,random,set,free}){const s={cool:4,seq:null,pillars:[],echoes:[],verdict:null,mode:null,turn:0,second:false,exit:null,n:0},mx=H.x+H.w/2,my=H.y+H.h/2;
 /* The five designs of the judgement, and the last one turned over. true: in the light, where it will strike. */
 const PLACES=[(x,y)=>Math.floor((x-H.x)/(H.w/6))%2===0,(x,y)=>Math.floor((y-H.y)/(H.h/4))%2===1,(x,y)=>x<mx===y<my,(x,y)=>Math.floor(Math.hypot((x-mx)*.6,y-my)/70)%2===1||Math.hypot((x-mx)*.6,y-my)>=210,(x,y)=>(Math.floor((x-H.x)/(H.w/8))+Math.floor((y-H.y)/(H.h/4)))%2===0,(x,y)=>!PLACES[4](x,y)];
 // Only the centre of the box of her feet counts: one point, on one side of every line. Nothing that stands in the room gives shelter.
 const safe=(i,x,y)=>!PLACES[i](x,y);
 const warn=i=>i===5?T().julgamento.inversao:T().julgamento.aviso[i],turnOf=()=>T().julgamento.so?[[0],[1],[2],[3],[4,5]][T().julgamento.so-1]:[0,1,2,3,4,5];
 const chosen=()=>{if(c.fury==='permanente')return s.turn++%2?'travessia':'eco';const M=T().modos,all=M.convencional+M.eco+M.travessia;let r=random()*all;return (r-=M.convencional)<0?null:(r-=M.eco)<0?'eco':'travessia';};
 return {s,safe,warn,PLACES,
  tick(dt){const K=T(),L=host.lyra(),P=K.pilares;s.cool=Math.max(0,s.cool-dt);
   if(c.state==='andar'&&s.cool<=0&&P.peso>0&&!s.seq&&c.special!=='ativo'){s.seq={n:0,t:0};s.cool=P.recarga;}
   if(s.seq){s.seq.t+=dt;while(s.seq.n<P.quantos&&s.seq.t>=s.seq.n*P.entre-EPS){s.pillars.push({x:L.x,y:L.y,r:P.raio,t:0,id:s.n++});s.seq.n++;on('pilar-aviso',{x:L.x,y:L.y});}if(s.seq.n>=P.quantos)s.seq=null;}
   for(const p of s.pillars){const was=p.t;p.t+=dt;if(was<P.aviso-EPS&&p.t>=P.aviso-EPS)on('pilar',{x:p.x,y:p.y});if(p.t>=P.aviso-EPS&&p.t<P.aviso+.3&&far(p.x,p.y,L.box)<=p.r)host.hurt('pilar');}if(s.pillars.length)s.pillars=s.pillars.filter(p=>p.t<P.aviso+.7);
   // The echo repeats what was: same way, same speed, whoever is there now.
   for(const e of s.echoes){e.t+=dt;if(e.t<K.eco.espera)continue;if(!e.runs){e.runs=true;on('eco',{x:e.x,y:e.y,dir:e.dir});}const d=Math.min(e.room,e.v*(e.t-K.eco.espera));e.x=e.from.x+V[e.dir].x*d;e.y=e.from.y+V[e.dir].y*d;if(!e.hit&&apart({x:e.x,y:e.y,...c.body},L.box)<=0&&host.hurt('eco'))e.hit=true;if(d>=e.room-EPS){e.gone=true;on('eco-fim',{x:e.x,y:e.y});}}if(s.echoes.length)s.echoes=s.echoes.filter(e=>!e.gone);},
  event(type,d){if(type==='preparo'&&d.kind==='investida'){s.second=false;s.exit=null;s.mode=c.special==='feito'?chosen():null;if(s.mode)on('modo',{mode:s.mode});}
   if(type==='investida'&&s.mode==='eco'&&!s.second)s.echoes.push({from:{x:c.x,y:c.y},x:c.x,y:c.y,dir:c.dir,room:c.runway(c.dir),v:c.fury?rules.furia.velocidade:rules.investida.velocidade,t:0,id:s.n++});
   if(type==='estado'&&c.state==='ruptura'){s.seq=null;s.pillars=[];}},
  lingers:()=>s.echoes.length>0,
  /* The first wall of a crossing is not an impact: he leaves in light and goes on along the other axis, from the end farther from Lyra. */
  passes(){if(s.mode!=='travessia'||s.second)return false;s.second=true;const L=host.lyra(),flat=!!V[c.dir].x,w=c.body.w/2,h=c.body.h/2,at=A.clamp(L.x,L.y,c.body);
   s.exit=flat?L.y<my?{x:at.x,y:H.y+H.h-h,dir:3}:{x:at.x,y:H.y+h,dir:0}:L.x<mx?{x:H.x+H.w-w,y:at.y,dir:1}:{x:H.x+w,y:at.y,dir:2};s.out=false;c.lane=null;set('travessia');on('travessia',{x:c.x,y:c.y});return true;},
  states:{travessia(){const K=T().travessia;if(!s.out&&c.t>=K.some-EPS){s.out=true;Object.assign(c,{x:s.exit.x,y:s.exit.y,dir:s.exit.dir,frame:1});c.lane={dir:c.dir,room:c.runway(c.dir),x:c.x,y:c.y};on('travessia-sinal',{x:c.x,y:c.y,dir:c.dir});}
    if(c.t<K.some+K.aviso-EPS)return;c.lane=null;c.hit=false;const r=c.rect();c.smash(q=>A.cross(r,q),'investida');host.expel?.({x:c.x,y:c.y,...c.body});set('investida');on('investida',{dir:c.dir,fury:!!c.fury,second:true});},
   julgamento(dt){const K=T().julgamento,v=s.verdict;c.stroll(dt);v.t+=dt;if(v.phase==='aviso'&&v.t>=warn(v.i)-EPS){v.phase='golpe';v.t=0;const L=host.lyra().box;on('julgamento',{i:v.i});if(!safe(v.i,L.x,L.y))host.hurt('julgamento');}
    else if(v.phase==='golpe'&&v.t>=K.golpe-EPS){v.phase='pausa';v.t=0;}
    else if(v.phase==='pausa'&&v.t>=(v.left.length?v.left[0]===5?.15:K.pausa:.4)-EPS){if(v.left.length){v.i=v.left.shift();v.phase='aviso';v.t=0;on('julgamento-aviso',{i:v.i});}else{s.verdict=null;c.special='feito';s.cool=3;on('julgamento-fim');free();}}}},
  special(){const l=turnOf();s.verdict={i:l[0],left:l.slice(1),phase:'aviso',t:0};c.special='ativo';set('julgamento');on('julgamento-aviso',{i:l[0],first:true});return true;},
  forbids:kind=>kind==='pisao'&&(!!s.seq||s.pillars.length>0||s.echoes.length>0),
  hazards:()=>s.pillars.length+s.echoes.length+(s.verdict?1:0),
  danger:()=>[...s.pillars.map(p=>({x:p.x,y:p.y,r:p.r,soon:T().pilares.aviso-p.t})),...s.echoes.map(e=>({x:e.x,y:e.y,r:36,soon:T().eco.espera-e.t,vx:e.runs?V[e.dir].x*e.v:0,vy:e.runs?V[e.dir].y*e.v:0}))],
  clear(){Object.assign(s,{seq:null,pillars:[],echoes:[],verdict:null,mode:null,second:false,exit:null});}};}};
return Object.freeze({themes:Object.freeze(themes),far,crosses,apart});});
