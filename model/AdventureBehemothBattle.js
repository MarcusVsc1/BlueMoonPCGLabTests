/* BM_BEHEMOTH_V1 — the course of the fight of Behemoth, the same for every variant. Rules and movement only: no canvas, sound or engine.
 * entrada -> andar -> preparo -> investida | pisao | salto -> atordoado | recuperar -> andar...
 * The third wall of a conventional charge brings the fury: rugido -> (reposicionar -> preparo -> investida) x3 -> exausto.
 * 50% of life: ruptura (the carapace is unstable for good). 30%: colera, then only sequences of the fury and exhaustion.
 * What only one variant does is a theme of AdventureBehemothThemes, asked at fixed points; without one, nothing here changes.
 * The world comes in `host`: lyra(), hurt(kind), aside(rect, dir), eject(rect), numb(), on(type, data);
 * speaks(), optional: true while Lyra speaks to him, who has just stopped, before he roars; ready(), optional: false while he still waits for the fight. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBehemothArena'):root.BMAdventureBehemothArena,common?require('./AdventureBehemothThemes'):root.BMAdventureBehemothThemes);if(common)module.exports=api;else root.BMAdventureBehemothBattle=api;})(globalThis,function(A,Themes){'use strict';
const DIRS=Object.freeze([{x:0,y:1},{x:-1,y:0},{x:1,y:0},{x:0,y:-1}].map(Object.freeze)),STEP=1/60,EPS=1e-9,WALK=[1,0,1,2]; // columns of the sheet; 1 stands still
/* Just ahead of the solid body: where the front paws come down. Centre and size. */
function paws(x,y,dir,body){const k=body.w/76,d=DIRS[dir],w=(d.x?34:70)*k,h=(d.x?46:26)*k;return {x:x+d.x*(body.w/2+w/2-6*k),y:y+d.y*(body.h/2+h/2-4*k),w,h};}
const touch=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2,near=(c,r,b)=>Math.hypot(Math.max(0,Math.abs(c.x-b.x)-b.w/2),Math.max(0,Math.abs(c.y-b.y)-b.h/2))<=r;
function create({rules:K,body,obstacles=[],random=Math.random,host,variant=null}){
 const c={state:'espera',t:0,since:0,x:A.door.x,y:A.door.y,dir:0,hp:K.hp,stage:1,irritation:0,fury:null,run:0,carapace:'intacta',kind:null,lane:null,alt:0,target:null,frame:1,moving:false,odo:0,obstacles,wait:0,low:K.hp,cool:{pisao:K.pisao.recarga*.5,salto:K.salto.recarga*.5},last:null,intent:null,late:0,axis:null,firm:0,turning:0,hit:false,only:null,charges:0,walls:0,skipped:[],body,goal:null,special:'pendente',theme:null};
 const on=(type,d={})=>{host.on(type,d);c.theme?.event?.(type,d);},spec=kind=>K[kind]??K.tema[kind],rect=(x=c.x,y=c.y)=>A.rect(x,y,body),centre=()=>({x:c.x,y:c.y,...body}),lyra=()=>host.lyra(),live=()=>c.obstacles.filter(o=>o.live);
 const set=(state,more={})=>{c.state=state;c.t=0;c.moving=false;Object.assign(c,more);on('estado',{state});};
 function smash(test,by){let n=0;for(const o of live())if(test(A.cells(o))){o.live=false;n++;on('destruido',{o,by});}c.theme?.trample?.(test,by);return n;}
 // The charge that ends a fury: whoever pays attention can tell.
 const closing=()=>!!c.fury&&c.kind==='investida'&&c.run===K.furia.cargas-1;
 /* Where he is seen. In the air his solid place stays where he left, and he comes down over the shadow. */
 const seen=()=>c.state==='salto'&&c.target&&c.t>=K.salto.ar/2?c.target:c;
 const facing=dir=>{if(c.dir!==dir){c.dir=dir;c.turning=K.andar.giro;}};
 /* Direction of the four that leads to Lyra along one axis, and what is left to be in line with her. */
 function lines(){const p=lyra(),dx=p.x-c.x,dy=p.y-c.y;return [{dir:dx<0?1:2,off:Math.abs(dy),ahead:Math.abs(dx),way:dy<0?3:0},{dir:dy<0?3:0,off:Math.abs(dx),ahead:Math.abs(dy),way:dx<0?1:2}].map((l,i)=>({...l,room:runway(l.dir),level:l.off<=(i?body.w:body.h)/2+4}));}
 const runway=dir=>{const h=A.hall;return dir===0?h.y+h.h-body.h/2-c.y:dir===3?c.y-body.h/2-h.y:dir===1?c.x-body.w/2-h.x:h.x+h.w-body.w/2-c.x;};
 const pause=()=>{const [a,b]=K.andar.pausa;c.wait=a+random()*(b-a);c.intent=null;};
 /* ---- between two actions ---- only here, or while he walks, the stage changes, in order and once: a blow that crosses both limits still breaks the carapace first. */
 function free(){c.goal=null;if(c.stage===1&&c.hp<=K.hp*K.etapas.ruptura){if(!c.theme&&c.hp<=K.hp*K.etapas.colera)skip('ruptura');c.stage=2;c.fury=null;c.irritation=0;return set('ruptura');}
  if(c.stage===2&&low()){c.stage=3;c.irritation=0;return set('colera');}
  if(c.fury==='permanente')return sequence();pause();set('andar');}
 // Once 30% was crossed, a cure does not take it back; while a special is still in the room, it waits.
 const low=()=>Math.min(c.low,c.hp)<=K.hp*K.etapas.colera&&!c.theme?.busy?.();
 // A limit crossed with no room for what should come between: a future compulsory special would need a decision here.
 const skip=what=>{c.skipped.push(what);on('limiar-saltado',{what,hp:c.hp});};
 const sequence=()=>{c.run=0;set('reposicionar',{intent:'investida'});};
 function step(dt){if(!(dt>0))return;const n=Math.max(1,Math.ceil(dt/STEP-1e-6));for(let i=0;i<n;i++)tick(dt/n);}
 function tick(dt){c.low=Math.min(c.low,c.hp);c.t+=dt;c.since+=dt;for(const k of Object.keys(c.cool))c.cool[k]=Math.max(0,c.cool[k]-dt);c.moving=false;if(broken()&&SAFE.includes(c.state)){c.lane=null;c.frame=1;free();}(states[c.state]??c.theme?.states?.[c.state])?.(dt);
  // The fight is over: no rule of the variant runs again; only what is seen going away (15L.3B.3).
  c.state==='derrota'?c.theme?.fade?.(dt):c.theme?.tick(dt);}
 /* A variant with a special: his life stops at 50% until it has begun (or ended, if the special asks), and the carapace breaks as soon as he stands.
  * Two moments are respected first: a charge of the fury ends at its wall, and the exhaustion is Lyra's to the last second, down to 30%:
  * the special that is still to come never finds him almost dead. Only here; no later exhaustion has a floor. */
 const SAFE=['andar','preparo','atordoado','recuperar','rugido','reposicionar','artilharia','raizes'],half=()=>K.hp*K.etapas.ruptura,floor=()=>!c.theme?0:c.special==='pendente'?c.stage===1?c.state==='exausto'?K.hp*K.etapas.colera:half():c.state==='ruptura'?half():0:c.special==='ativo'&&c.theme.holds?half():0,broken=()=>c.stage===1&&floor()>0&&c.hp<=half(),breaking=()=>K.tema?.transicao??K.ruptura;
 /* ---- walking ---- the frames follow the ground covered: a paw comes down when it is seen down. */
 function stride(d,length){const before=Math.floor(c.odo/length);c.odo+=d;const now=Math.floor(c.odo/length);c.frame=WALK[now%4];c.moving=true;if(now!==before&&c.frame!==1)on('passo',{run:c.state==='investida',x:c.x,y:c.y});}
 function go(dir,d){const v=DIRS[dir],x=c.x+v.x*d,y=c.y+v.y*d,r=rect(x,y);if(!A.inHall(r)||live().some(o=>A.cross(r,A.cells(o)))||c.theme?.blocks?.(r)||touch({x,y,...body},lyra().box))return false;c.x=x;c.y=y;return true;}
 function walk(dt,speed){c.firm+=dt;if(c.turning>0){c.turning-=dt;c.frame=1;return 'virando';}
  const [h,v]=lines(),use=c.axis===null||c.firm>=K.andar.firme?(h.off<=v.off?0:1):c.axis;if(use!==c.axis){c.axis=use;c.firm=0;}const l=use?v:h,dir=l.off>6?l.way:l.dir;
  if(dir!==c.dir&&c.firm<K.andar.firme&&c.firm>0&&runway(c.dir)>2&&l.off>14&&go(c.dir,speed*dt)){stride(speed*dt,K.andar.passo);return 'anda';}
  facing(dir);if(c.turning>0)return 'virando';if(go(dir,speed*dt)){stride(speed*dt,K.andar.passo);return 'anda';}c.frame=1;return 'parado';}
 /* Only walking, for a special that suspends every attack. What is in his way is gone around: a moment to the side with more room. */
 function stroll(dt){const d=K.andar.velocidade*dt;if(c.bypass){if((c.bypass.t-=dt)>0&&go(c.bypass.dir,d)){c.dir=c.bypass.dir;return stride(d,K.andar.passo);}c.bypass=null;}
  const w=walk(dt,K.andar.velocidade);c.stuck=w==='parado'&&!touch({...centre(),w:body.w+4,h:body.h+4},lyra().box)?(c.stuck??0)+dt:0;if(c.stuck>.35){c.stuck=0;const dir=(DIRS[c.dir].x?[0,3]:[1,2]).sort((a,b)=>runway(b)-runway(a)).find(q=>go(q,d));if(dir!==undefined)c.bypass={dir,t:1.2};}}
 /* ---- attacks ---- */
 function choose(){const no=k=>!!c.theme?.forbids?.(k);if(c.only&&!no(c.only))return c.only;const list=[['investida',K.peso],...['pisao','salto'].filter(k=>K[k].peso>0&&!c.cool[k]&&c.last!==k&&!no(k)).map(k=>[k,K[k].peso]),...(c.theme?.extra?.()??[]).filter(([k])=>!c.cool[k]&&c.last!==k)],all=list.reduce((s,q)=>s+q[1],0);let r=random()*all;for(const [k,w] of list)if((r-=w)<0)return k;return 'investida';}
 function prepare(kind,dir){c.kind=kind;c.last=kind;c.intent=null;c.hit=false;if(dir!==undefined)c.dir=dir;c.turning=0;c.frame=1;c.lane=kind==='investida'?{dir:c.dir,room:runway(c.dir),x:c.x,y:c.y}:null;if(kind!=='investida')c.cool[kind]=spec(kind).recarga;set('preparo');on('preparo',{kind,dir:c.dir,fury:!!c.fury,last:closing()});}
 // In line, or tired of trying: the direction with the smallest error among those with ground ahead.
 function aim(force){const all=lines().filter(l=>l.room>=K.investida.corrida),ready=all.filter(l=>l.level);const l=(ready.length?ready:force?all:[]).sort((a,b)=>a.off-b.off)[0];if(l){prepare('investida',l.dir);return true;}if(!force)return false;const far=[0,1,2,3].sort((a,b)=>runway(b)-runway(a))[0];prepare('investida',far);return true;}
 function dash(dt){const v=DIRS[c.dir],speed=c.fury?K.furia.velocidade:K.investida.velocidade;let left=speed*dt;
  while(left>EPS){const room=runway(c.dir),d=Math.min(4,left,room);if(d>EPS){left-=d;c.x+=v.x*d;c.y+=v.y*d;const r=rect();smash(q=>A.cross(r,q),'investida');
    if(touch(centre(),lyra().box)){if(!c.hit&&host.hurt('investida'))c.hit=true;host.aside(centre(),c.dir);}stride(d,K.investida.passo);}
   if(runway(c.dir)<=EPS)return true;}return false;}
 function wall(){c.walls++;c.frame=1;c.lane=null;host.eject(centre());const fury=!!c.fury;on('parede',{dir:c.dir,x:c.x+DIRS[c.dir].x*body.w/2,y:c.y+DIRS[c.dir].y*body.h/2,fury});
  if(fury){if(broken())return free();c.run++;if(c.run<K.furia.cargas)return set('reposicionar');on('exausto');return set('exausto');}
  c.irritation++;on('irritado',{n:c.irritation});if(c.irritation>=K.irritacao)return set('rugido');set('atordoado');}
 function shadow(){const p=c.goal??lyra();c.target=A.clamp(p.x,p.y,body);}
 function land(hurt=true){const at=c.target??{x:c.x,y:c.y},ring={x:at.x,y:at.y};c.x=at.x;c.y=at.y;c.alt=0;c.target=null;c.frame=1;const r=rect(),R=K.salto.raio;smash(q=>A.cross(r,q)||hurt&&near(ring,R,{x:q.x+q.w/2,y:q.y+q.h/2,w:q.w,h:q.h}),'salto');if(hurt&&near(ring,R,lyra().box))host.hurt('salto');host.eject(centre());}
 const states={
  andar(dt){if(c.stage===1?c.hp<=half():c.stage===2&&low())return free();c.wait-=dt;if(!c.intent&&c.wait<=0){c.intent=choose();c.late=K.investida.alinhar;if(c.intent!=='investida')return prepare(c.intent);}
   if(c.intent==='investida'&&(aim(false)||(c.late-=dt)<=0&&aim(true)))return;const w=walk(dt,K.andar.velocidade);
   // A pillar in the way: nothing to go around. He charges through it.
   c.stuck=w==='parado'&&!touch({...centre(),w:body.w+4,h:body.h+4},lyra().box)?(c.stuck??0)+dt:0;if(c.stuck>.5&&c.intent!=='investida'&&(!c.only||c.only==='investida')){c.stuck=0;c.intent='investida';c.late=.4;}},
  preparo(){const k=spec(c.kind),time=c.kind==='investida'&&c.fury?K.furia.preparo:k.preparo+(k.descida??0);if(c.t<time-EPS)return;
   if(c.kind==='investida'){c.charges++;c.lane=null;set('investida');on('investida',{dir:c.dir,fury:!!c.fury});}
   else if(c.kind==='pisao'){const area=paws(c.x,c.y,c.dir,body);on('pisao',{area});if(touch(area,lyra().box))host.hurt('pisao');host.numb(k.paralisia);set('recuperar');}
   else if(c.kind!=='salto')c.theme.attack(c.kind);
   else{shadow();c.fixed=false;set('salto');on('salto');}},
  investida(dt){if(dash(dt)&&!c.theme?.passes?.())wall();},
  atordoado(){if(c.t>=K.investida.atordoado-EPS)free();},recuperar(){if(c.t>=K[c.kind].recuperacao-EPS)free();},
  salto(){const k=K.salto;c.alt=Math.min(1,c.t/.35,(k.ar-c.t)/.22);if(c.t<k.ar-k.fixo)shadow();else if(!c.fixed){c.fixed=true;on('fixado',{...c.target});}if(c.t>=k.ar-EPS){land();if(!c.theme?.landed?.())set('recuperar');on('pouso',{x:c.x,y:c.y});}},
  rugido(){if(c.t<K.rugido-EPS)return;c.fury='temporaria';on('furia',{kind:c.fury});sequence();},
  /* Between two charges of the fury: a short, fast walk into line, never longer than its time. */
  reposicionar(dt){const w=walk(dt,K.furia.ritmo);if(c.t>=K.furia.minimo&&aim(false))return;if(c.t>=K.furia.reposicao-EPS||c.t>=K.furia.minimo&&w==='parado')aim(true);},
  exausto(){if(c.theme?.lingers?.()){c.t=0;return;}if(c.t<K.furia.exausto-EPS)return;c.irritation=0;if(c.fury==='temporaria')c.fury=null;on('refeito');free();},
  ruptura(){if(c.carapace==='intacta'&&c.t>=breaking()*.45){c.carapace='instavel';on('ruptura');}if(c.t>=breaking()-EPS){on('especial-da-variante',{stage:2});if(c.special!=='pendente'||!c.theme?.special())free();}},
  colera(){if(c.t<K.colera-EPS||c.theme?.lingers?.())return;c.fury='permanente';on('furia',{kind:c.fury});sequence();},
  derrota(dt){c.alt=Math.max(0,c.alt-dt/.22);}, // dead in the air: he only falls
  /* He comes in through the northern gate and breaks what is in his way: the same obstacles, the same rule. */
  entrada(dt){const k=K.entrada;c.dir=0;if(c.t<k.passos){if(Math.floor((c.t-dt)/.45)!==Math.floor(c.t/.45))on('passo',{far:true,x:c.x,y:c.y});return;}
   if(c.y<A.lair.y){const d=Math.min(k.ritmo*dt,A.lair.y-c.y);c.y+=d;stride(d,K.andar.passo);const r=rect();smash(q=>A.cross(r,q),'entrada');c.arrive=c.t;return;}
   c.frame=1;const q=c.t-c.arrive;if(q>=k.parada&&!c.roared){if(host.speaks?.()){c.arrive=c.t-k.parada;return;}c.roared=true;on('rugido');}if(q>=k.parada+k.rugido&&host.ready?.()!==false)begin();}};
 function begin(){c.x=A.lair.x;c.y=A.lair.y;c.dir=0;for(const o of live())if(o.intro)o.live=false;pause();c.wait=Math.max(c.wait,1.2);set('andar');on('comeco');}
 function wounded(hp){if(c.state==='derrota')return;c.hp=Math.max(0,hp);if(c.hp>0)return;if(c.stage<3)skip(c.stage===1?'ruptura':'colera');if(c.state==='salto'){const q=seen();c.x=q.x;c.y=q.y;c.target=null;}c.fury=null;c.lane=null;c.goal=null;c.theme?.clear();set('derrota');on('derrota');}
 const AIR=['salto'],OWN=['espera','entrada','investida','salto','derrota','cerco','travessia'],LOOSE=['espera','investida','salto','derrota','cerco','travessia'];
 /* He ploughs along a wall: what stands breaks, and Lyra is pushed to the inside of the room, never against the wall. */
 const crush=(by,to)=>{const r=rect();smash(q=>A.cross(r,q),by);if(touch(centre(),lyra().box)){host.hurt('contato');host.aside(centre(),c.dir,to);}};
 for(const k of ['artilharia','raizes'])if(K.tema?.[k])c.cool[k]=K.tema[k].recarga*.5;
 Object.assign(c,{step,spec,stride,stroll,crush,free,floor,breaking,
  // Nothing reaches him now: the breaking of the carapace, or a special that says so.
  sealed:()=>!!c.theme&&c.state!=='derrota'&&(!!c.theme.immune?.()||floor()>0&&c.hp<=floor()),
  // For whoever starts a fight in the middle: as if the special were over, or not yet come.
  past(){c.special='feito';c.theme?.past?.();},renew(){c.special='pendente';c.theme?.clear();c.theme?.renew?.();},
  set,prepare,begin,wounded,sequence,land,smash,rect,runway,seen,closing,
  enter(){set('entrada');},
  /* May the room itself hurt now? Not from the raised paws until Lyra has had her commands back for a while (15L.3B). */
  calm:()=>!(c.kind==='pisao'&&['preparo','recuperar'].includes(c.state)),
  airborne:()=>AIR.includes(c.state),reachable:()=>!['espera','entrada','salto','derrota','travessia'].includes(c.state),solid:()=>!LOOSE.includes(c.state),
  // Touching him hurts, unless what he does already hurts by its own rule.
  contact:()=>!OWN.includes(c.state),paws:()=>paws(c.x,c.y,c.dir,body)});
 if(K.tema&&Themes.themes[variant])c.theme=Themes.themes[variant]({c,T:()=>K.tema,rules:K,on,host,random,set,free});
 return c;}
return Object.freeze({DIRS,create,paws,touch,near});});
