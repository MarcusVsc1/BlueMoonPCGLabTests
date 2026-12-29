/* BM_BOSS_V2 — a boss that flies and multiplies himself: planned flight, illusions, his kinds of attack and the last stand. It only adds
 * entries to AdventureBossFighter (a style of movement, kinds and a finale); numbers come from the catalog and every path and
 * formation from AdventureBossPatterns. An illusion is no enemy: no life, reward, statistics or place in the lists of the scene. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./AdventureBossFighter'):root.BMAdventureBossFighter,common?require('../model/AdventureBossPatterns'):root.BMAdventureBossPatterns,common?require('../model/AdventureBossAttacks'):root.BMAdventureBossAttacks);if(common)module.exports=api;else root.BMAdventureBossPhantoms=api;})(globalThis,function(root,F,P,G){'use strict';
const TILE=G.TILE,TAU=Math.PI*2,LYRA=P.LYRA,ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const shares=new URLSearchParams(root.location?.search||''),asked=Number(shares.get('bmBossEcho')); // diagnostics: opacity of the copies, in %
const opacity=b=>asked>=10&&asked<=100?asked/100:b.boss.echo.opacity;
const speedOf=b=>(b.boss.stages[b.stage].speed??b.boss.attributes.speed)*LYRA;
const box=b=>P.inset(b.hall,...b.boss.movement.margin),dirOf=a=>{const c=Math.cos(a),s=Math.sin(a);return Math.abs(c)>Math.abs(s)?(c<0?1:2):(s<0?3:0);};
const player=b=>b.scene.pc,toward=(b,p)=>Math.atan2(player(b).y-p.y,player(b).x-p.x);
const look=(b,p)=>{p.direcao=dirOf(toward(b,p));};
const bodyAt=(b,p)=>({x:p.x,y:p.y,w:b.boss.body.w,h:b.boss.body.h});

/* ---- illusions ---- */
const echo=(b,x,y,o={})=>({x,y,w:b.boss.body.w,h:b.boss.body.h,collisionBox:{...b.boss.body},hurtBox:{...b.boss.hurt},props:{tipo:'npc'},direcao:0,t:0,grace:b.boss.echo.grace,ripple:0,...o});
// Many leave at once with a single sound, and their light stays on the floor when there are projectiles to read.
function dissolve(b,list=b.echoes,clip='poof'){if(!list.length)return;for(const p of list)b.fx.add(b.boss.clips[clip],{x:p.x,y:p.y-16});b.echoes=b.echoes.filter(p=>!list.includes(p));b.play('vanish');}
const blink=(b,p)=>b.fx.add(b.boss.clips.moon,{x:p.x,y:p.y-24});
// Lyra may be standing where someone appears or comes down: no touch hurts until this many seconds later.
const settle=b=>{b.calm=Math.max(b.calm,b.boss.echo.grace);};
const immune=(b,v)=>{b.immune=v;b.e._bmInvulnerable=v;if(!v)b.e.imune=0;};
/* Her blows cross an illusion: a ripple on it and nothing else. The projectile is not spent. */
function ripple(b){for(const p of b.echoes){p.ripple=Math.max(0,p.ripple-b.dt);if(p.t<.15)continue;for(const shot of b.scene.spritesT){if(p.struck?.has(shot))continue;if(CollisionSystem.intersects(p,shot)){(p.struck??=new WeakSet()).add(shot);p.ripple=.28;}}}}

/* ---- flight ---- */
function advance(b,dt,scale=1){const f=b.flyer??={x:b.e.x,y:b.e.y,heading:null,leg:null};if(Math.hypot(f.x-b.e.x,f.y-b.e.y)>.01)Object.assign(f,{x:b.e.x,y:b.e.y,leg:null}); // an attack left him elsewhere
 P.fly(f,speedOf(b)*scale*dt,box(b),b.random);b.e.x=f.x;b.e.y=f.y;b.e.direcao=dirOf(f.heading??Math.PI/2);b.moving=true;}
/* The court: the true one and his copies on related courses. orbit: all on one ellipse; mirror: reflections through the centre of the
 * hall; free: each on its own plan. */
const REFLECT=[[-1,1],[1,-1],[-1,-1]];
function court(b,n){const h=P.center(b.hall),pattern=['orbit','mirror','free'][Math.floor(b.random()*3)],c={pattern,center:h,t:0},e=b.e,room=box(b);let own=0;
 const spot=()=>({x:room.x+b.random()*room.w,y:room.y+b.random()*room.h});
 if(pattern==='orbit'){Object.assign(c,{rx:room.w*.44,ry:room.h*.46,phase:b.random()*TAU,sign:b.random()<.5?1:-1,n:n+1});own=Math.floor(b.random()*(n+1));}
 else{const p=b.flyer??e,[x,y]=[[1,1],...REFLECT][Math.floor(b.random()*4)];let dx=(p.x-h.x)*x,dy=(p.y-h.y)*y;if(Math.abs(dx)<50)dx=dx<0?-50:50;if(Math.abs(dy)<36)dy=dy<0?-36:36;Object.assign(e,pattern==='free'?spot():{x:h.x+dx,y:h.y+dy});}
 c.own=own;b.flyer=null;b.court=c;
 for(let i=0;i<n;i++){const p=echo(b,e.x,e.y,{slot:pattern==='orbit'?(own+1+i)%(n+1):i,flyer:null});if(pattern==='free'||pattern==='mirror'&&i>=3)p.flyer={...spot(),heading:null,leg:null};b.echoes.push(p);}
 court.place(b,0);for(const p of [e,...b.echoes])blink(b,p);settle(b);}
court.place=(b,dt)=>{const c=b.court,e=b.e;if(!c)return;c.t+=dt;
 if(c.pattern==='orbit'){c.phase+=c.sign*speedOf(b)*dt/((c.rx+c.ry)/2);const put=(p,i)=>{const a=c.phase+i*TAU/c.n;p.x=c.center.x+Math.cos(a)*c.rx;p.y=c.center.y+Math.sin(a)*c.ry;p.direcao=dirOf(Math.atan2(Math.cos(a)*c.ry*c.sign,-Math.sin(a)*c.rx*c.sign));};put(e,c.own);for(const p of b.echoes)put(p,p.slot);b.moving=true;}
 else{if(dt>0)advance(b,dt);for(const p of b.echoes){if(p.flyer){if(dt>0)P.fly(p.flyer,speedOf(b)*dt,box(b),b.random);p.x=p.flyer.x;p.y=p.flyer.y;p.direcao=dirOf(p.flyer.heading??Math.PI/2);}
   else{const [x,y]=REFLECT[p.slot];p.x=c.center.x+(e.x-c.center.x)*x;p.y=c.center.y+(e.y-c.center.y)*y;p.direcao=(e.direcao%3?x:y)<0?3-e.direcao:e.direcao;}}}};
function endCourt(b){if(!b.court)return;b.court=null;b.flyer=null;dissolve(b);const id=Object.keys(b.boss.attacks).find(k=>b.boss.attacks[k].type==='cortege');b.cooldowns[id]=Math.max(b.cooldowns[id]??0,b.boss.movement.exposed.time+4);}

F.styles.flight={
 solid:false,
 move(b,dt){if(b.court)court.place(b,dt);else advance(b,dt);},
 // Runs in every state of the fight, before it.
 step(b,dt){b.dt=dt;for(const g of b.trails)g.t+=dt;b.trails=b.trails.filter(g=>g.t<.16);b.calm=Math.max(0,b.calm-dt);b.lift+=((b.rise??0)-b.lift)*Math.min(1,dt*9);
  for(const p of b.echoes){p.t+=dt;p.grace=Math.max(0,p.grace-dt);}ripple(b);
  if(!b.court)return;
  // A direct blow finds him out; a burn from before does not.
  if(b.struck&&b.e._bmHitKind!=='burn'){endCourt(b);b.shapes=[];b.marks=[];b.fx.stop('prepare');F.set(b,'exposed');return;}
  if(b.court.t>=b.court.life){endCourt(b);return;}
  if(b.harmless)return;const a=F.playerBox(b.scene);for(const p of b.echoes)if(p.grace<=0&&CollisionSystem.overlaps(bodyAt(b,p),a,false)){F.strike(b,b.boss.attributes.contactDamage*b.boss.echo.share,'cortege');break;}},
 states:{exposed(b,dt){const {time,speed}=b.boss.movement.exposed;advance(b,dt,speed);if(b.t>=time){F.set(b,'move');b.wait=.3;}}},
 leaveStage(b){endCourt(b);},
 touch:b=>!b.harmless&&!(b.calm>0),
 stop(b){dissolve(b);b.court=null;b.show=null;b.tell=null;b.rise=0;b.trails=[];immune(b,false);b.harmless=true;},
 layer:drawActors,floor:drawGround,debug:drawPlan,
};

/* ---- attacks ---- */
const shotFrom=(b,a,p,angle,o)=>F.shot(b,a,angle,{from:p,...o});
const hold=(b,v)=>{b.harmless=v;if(!v)settle(b);};
Object.assign(F.kinds,{
 // Three shots on the wing, each at where Lyra is; some of the copies join, at half the damage. Who fires is settled before the
 // conjuring, which shows on them alone (see charge).
 barrage:{mobile:true,ownSound:true,prepare(b,a){b.gang=b.echoes.filter(p=>p.grace<=a.prepare).map(p=>[b.random(),p]).sort((x,y)=>x[0]-y[0]).slice(0,a.shooters).map(x=>x[1]);},
  start(b){b.beat=0;},
  run(b,a){while(b.beat<a.shots&&b.t>=b.beat*a.interval-1e-9){F.shot(b,a,toward(b,b.e));for(const p of b.gang)if(b.echoes.includes(p))shotFrom(b,a,p,toward(b,p),{damage:a.damage*b.boss.echo.share});b.play(a.sound);b.beat++;}return b.beat>=a.shots;}},
 cortege:{form:'contact',mobile:true,prepare(b){b.fx.add(b.boss.clips.vortex,{follow:b.e,dy:-10,tag:'prepare'});},start(b,a){court(b,a.echoes);b.court.life=a.duration;},run:()=>true},
 /* Swaps of places on a regular polygon. Untouchable until he stops; then he gathers energy, and only he fires. */
 shuffle:{ownSound:true,prepare(b,a){endCourt(b);immune(b,true);b.harmless=true;b.fx.add(b.boss.clips.vortex,{x:b.e.x,y:b.e.y-10,tag:'prepare'});},
  start(b,a){const n=a.sizes[Math.floor(b.random()*a.sizes.length)];b.show=deal(b,P.formation(n,a,b.hall,b.random),a.interval);b.phase='swap';},
  run(b,a){const f=b.show;
   if(b.phase==='swap'){if(!swap(b,f,b.t))return false;immune(b,false);b.phase='hold';b.from=b.t;b.fired=false;b.play('summon');b.fx.add(b.boss.clips.gather,{follow:b.e,dy:-18});}
   const t=b.t-b.from;for(const p of [b.e,...b.echoes])look(b,p);
   if(!b.fired){if(t<a.hold-a.lock||b.angles===null){b.angle=toward(b,b.e);b.angles=P.fan(b.angle,a.shots,a.spread);b.marks=F.paths(b,a,b.angles);}b.tell=t/a.hold;
    if(t>=a.hold-1e-9){for(const v of b.angles)F.shot(b,a,v);b.play(a.sound);b.fired=true;b.marks=[];b.tell=null;}return false;}
   if(t<a.hold+.25)return false;b.show=null;b.flyer=null;dissolve(b);hold(b,false);return true;}},
 // Straight across the hall, along the lane drawn before; his shadow never leaves the floor.
 swoop:{form:'contact',ownSound:true,flaps:true,aim(b,a){b.plan=P.dive(player(b),b.e,b.hall,b.random);b.start={x:b.e.x,y:b.e.y};b.shapes=[lane(b.plan.from,b,a,b.plan.length)];},
  prepare(b){b.harmless=true;b.rise=30;b.dives=0;},during(b,a){glide(b,b.t/a.prepare);},
  start(b,a){b.along=0;b.play(a.sound);},
  run(b,a,dt){
   if(b.resting!=null){b.resting+=dt;b.tell=Math.min(1,b.resting/a.again);glide(b,b.tell);if(b.resting<a.again-1e-9)return false;b.resting=null;b.tell=null;b.along=0;b.play(a.sound);return false;}
   const p=b.plan,d=Math.min(a.speed*LYRA*dt,p.length-b.along);b.moving=true;b.rise=16;
   if(G.hits(lane(b.e,b,a,d),F.playerBox(b.scene)))F.strike(b,a.damage);b.along+=d;b.e.x=p.from.x+Math.cos(p.angle)*b.along;b.e.y=p.from.y+Math.sin(p.angle)*b.along;b.e.direcao=dirOf(p.angle);trail(b,b.e);
   if(b.along<p.length-1e-6)return false;if(++b.dives<a.dives){this.aim(b,a);b.resting=0;b.rise=30;return false;}
   b.rise=0;b.flyer=null;hold(b,false);return true;}},
 // Flames that close on the place where Lyra was, with one way out.
 cage:{aim(b,a){b.show={kind:'cage',ring:P.cage(player(b),a,b.hall,b.random)};b.show.r=b.show.ring?.r;},prepare(b){b.harmless=true;if(!b.show.ring)b.t=Infinity;},start(b){if(b.show.ring)b.play('fire');},
  run(b,a){const c=b.show.ring;if(!c){b.show=null;hold(b,false);return true;}const r=b.show.r=c.r*(1-(1-a.until/a.radius)*Math.min(1,b.t/a.close)),hit=F.playerBox(b.scene);
   for(const v of c.flames){const q=P.flameAt(c,v,r);if(CollisionSystem.overlaps({...q,w:a.flame,h:a.flame},hit,false)){F.strike(b,a.damage);break;}}
   if(b.t<a.close)return false;b.fx.add(b.boss.clips.fade,{x:c.x,y:c.y});b.show=null;hold(b,false);return true;}},
 // Marks on the floor: only the true ones burst, exactly where they are drawn.
 prophecy:{aim(b,a){b.show={kind:'prophecy',marks:P.prophecy(player(b),a,b.hall,b.random)};},prepare(b){look(b,b.e);},
  start(b,a){const real=b.show.marks.filter(m=>m.real);F.fire(b,real,a.damage);for(const m of real){b.fx.add(b.boss.clips[a.clip],{x:m.x,y:m.y,w:m.r*4.2,h:m.r*4.2});b.waves.push({x:m.x,y:m.y,r:m.r,t:0,life:.3});}b.show={...b.show,spent:true};},run(b){if(b.t<.4)return false;b.show=null;return true;}},
 /* A row of shades with fixed gaps. He hovers aside, open to attack, and touches nobody: the gaps stay gaps. */
 crossing:{form:'contact',ownSound:true,aim(b,a){this.next(b,a,undefined);b.rows=0;},next(b,a,axis){const c=P.crossing(player(b),a,b.hall,b.random,axis);b.show={kind:'crossing',row:c,d:0,moving:false};},
  prepare(b){b.harmless=true;},start(b,a){b.show.moving=true;b.play(a.sound);},
  run(b,a,dt){const w=b.show,c=w.row;look(b,b.e);
   if(!w.moving){w.wait=(w.wait??0)+dt;b.tell=Math.min(1,w.wait/a.again);if(w.wait<a.again-1e-9)return false;b.tell=null;w.moving=true;b.play(a.sound);return false;}
   const step=Math.min(a.speed*LYRA*dt,c.travel-w.d),hit=F.playerBox(b.scene);w.d+=step;for(const q of P.rowAt(c,w.d-step/2))if(CollisionSystem.overlaps({...q,w:a.body.w+(c.axis==='x'?step:0),h:a.body.h+(c.axis==='y'?step:0)},hit,false)){F.strike(b,a.damage);break;}
   if(w.d<c.travel-1e-6)return false;b.play('vanish');for(const q of P.rowAt(c,w.d))b.fx.add(b.boss.clips.fade,{x:q.x,y:q.y-14,alpha:.7});
   if(++b.rows<a.rows){this.next(b,{...a,prepare:a.again},c.axis==='x'?'y':'x');return false;}b.show=null;hold(b,false);return true;}},
});
const lane=(p,b,a,length)=>G.lane({x:p.x,y:p.y,...a.sweep},b.plan.angle,length);
function glide(b,q){const k=ease(q/.6),p=b.plan;b.e.x=b.start.x+(p.from.x-b.start.x)*k;b.e.y=b.start.y+(p.from.y-b.start.y)*k;b.moving=true;b.e.direcao=dirOf(p.angle);}
const trail=(b,p)=>{b.trails.push({x:p.x,y:p.y,lift:b.lift,row:p.direcao,true:p===b.e,t:0});if(b.trails.length>40)b.trails.shift();};
// Everyone at a vertex, then swaps at a steady pace. Entity 0 is the true one.
function deal(b,plan,interval){const f={kind:'formation',...plan,interval,done:0};for(let i=1;i<(plan.n??plan.vertices.length);i++)b.echoes.push(echo(b,b.e.x,b.e.y,{t:.2}));cast(b,f,0,0);for(const p of [b.e,...b.echoes])blink(b,p);return f;}
function cast(b,f,k,q){const last=f.places.length-1,now=f.places[Math.min(k,last)],to=f.places[Math.min(k+1,last)];[b.e,...b.echoes].forEach((p,i)=>{const u=f.vertices[now[i]],v=f.vertices[to[i]];p.x=u.x+(v.x-u.x)*q;p.y=u.y+(v.y-u.y)*q;if(u!==v)p.direcao=dirOf(Math.atan2(v.y-u.y,v.x-u.x));});}
function swap(b,f,t){const n=f.places.length-1,k=Math.min(n,Math.floor(t/f.interval+1e-9)),q=k<n?ease((t/f.interval-k)/.75):0;if(k>f.done){f.done=k;b.play('wing');}cast(b,f,k,q);b.moving=true;if(k<n&&q<1)for(const p of [b.e,...b.echoes])trail(b,p);return k>=n;}

/* ---- last stand ---- with no life left: untouchable, harmless to the touch, and a plan of shots to survive. */
F.finales.farce={
 begin(b,a){immune(b,true);b.harmless=true;b.moving=true;b.rise=0;const f=P.farce(a,b.hall,b.random);b.last={...f,leaving:f.gone,t:0,shot:0,beat:0,gone:0,phase:'gather'};b.play('summon');b.fx.add(b.boss.clips.vortex,{x:b.e.x,y:b.e.y-10});},
 step(b,a,dt){const f=b.last,T=f.times;f.t+=dt;const t=f.t;b.wing+=dt*b.boss.sprite.fps;F.styles.flight.step(b,dt);
  if(f.phase==='gather'){if(t<T.shuffle)return false;b.show=deal(b,{...f,n:f.vertices.length},a.interval);f.copies=[...b.echoes];f.phase='swap';}
  if(f.phase==='swap'){if(!swap(b,b.show,t-T.shuffle))return false;f.phase='fire';b.play('cast');for(const p of [b.e,...b.echoes]){look(b,p);b.fx.add(b.boss.clips.gather,{x:p.x,y:p.y-18,w:84,h:84,alpha:.7,layer:'floor'});}}
  // The spiral comes from the middle of the hall: he goes there by himself, the copies hold the corners.
  if(f.phase==='fire'&&t>=T.middle){f.phase='spiral';blink(b,b.e);Object.assign(b.e,f.center);b.e.direcao=0;blink(b,b.e);}
  for(;f.shot<f.shots.length&&f.shots[f.shot].t<=t+1e-9;f.shot++){const s=f.shots[f.shot],late=(t-s.t)*a.speed*LYRA,x=s.x+Math.cos(s.angle)*late,y=s.y+Math.sin(s.angle)*late;
   // Never born on top of her.
   if(Math.hypot(player(b).x-s.x,player(b).y-s.y)<34)continue;F.shot(b,a,s.angle,{from:{x,y},reach:0});}
  for(;f.beat<f.beats.length&&f.beats[f.beat].t<=t+1e-9;f.beat++)b.play(a.sound);
  for(;f.gone<f.leaving.length&&f.leaving[f.gone].t<=t+1e-9;f.gone++)dissolve(b,[f.copies[f.leaving[f.gone].entity-1]],'fade');
  return t>=T.end;},
 end(b){F.styles.flight.stop(b);b.last=null;},
};

/* The conjuring of a barrage, read from the state of the attack so that nothing of it can outlive the attack: it grows until the first
 * shot, beats while there are others and fades after the last. It says who is about to fire, never where. */
const FADE=.18;
function charge(b){const a=b.spec;if(a?.type!=='barrage'||b.attack!==a.id||!(b.e.vidas>0)||!(player(b)?.vidas>0))return null;const clip=b.boss.clips.charge,[from,to]=clip.size,who=[b.e,...b.gang.filter(p=>b.echoes.includes(p))];
 if(b.state==='prepare'||b.state==='execute'&&!b.beat){const q=b.state==='execute'?1:Math.min(1,b.t/a.prepare);return {who,frame:clip.frames[Math.min(clip.frames.length-1,Math.floor(q*clip.frames.length))],size:from+(to-from)*q,alpha:.45+.55*q};}
 const beat=.5+.5*Math.sin(b.time*22),left=b.state==='execute'?1:b.state==='recover'?1-b.t/FADE:0;
 return left>0?{who,frame:clip.beat[Math.floor(b.time*clip.fps)%clip.beat.length],size:from+(to-from)*(.45+.15*beat),alpha:(.55+.2*beat)*left}:null;}

/* ---- drawing ---- */
function sprite(b,c,p,{alpha=1,lift=b.lift,skins=null,dx=0,row=null}={}){const s=b.scene,sp=b.boss.sprite,col=sp.walk[Math.floor(b.wing)%sp.walk.length],x=p.x-s.cameraX-sp.size/2+dx,y=p.y-s.cameraY+sp.base-sp.size-b.boss.movement.lift-lift+Math.round(Math.sin(b.wing*.75)*2);
 for(const [id,q] of skins??F.skins(b)){const img=b.image(id);if(!F.ready(img))continue;c.globalAlpha=alpha*q;c.drawImage(img,col*sp.cell,sp.rows[row??p.direcao]*sp.cell,sp.cell,sp.cell,x,y,sp.size,sp.size);}}
/* The true one and the copies in one order of depth, so that nothing but the shadow and the opacity tells them apart. */
function drawActors(b,c,line,front,terminal){if(terminal&&front)return; // the projectiles of the last stand stay over everyone
 const here=y=>terminal||(y>line)===front,all=[...b.echoes,b.e].filter(p=>here(p.y)).sort((p,q)=>p.y-q.y);
 c.save();try{c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  for(const g of b.trails)if(here(g.y))sprite(b,c,g,{alpha:.3*(1-g.t/.16)*(g.true?1:opacity(b)),lift:g.lift,row:g.row});
  if(b.show?.kind==='crossing'){const w=b.show,q=w.moving?1:Math.min(1,(b.state==='prepare'?b.t/b.spec.prepare:b.tell??0)*1.6),d=w.row.axis==='x'?(w.row.sign>0?2:1):(w.row.sign>0?0:3);for(const p of P.rowAt(w.row,w.d))if(here(p.y))sprite(b,c,{...p,direcao:d},{alpha:.72*q,skins:[['shade',1]],lift:0});}
  for(const p of all){const own=p===b.e,dx=p.ripple>0?Math.sin(p.ripple*70)*3:own&&b.state==='transition'?Math.round(Math.sin(b.t*70)*1.4):0;
   if(own&&b.flash>0)c.filter='brightness(1.7)';
   if(p.ripple>0){sprite(b,c,p,{alpha:opacity(b)*.4,dx:dx*1.8});sprite(b,c,p,{alpha:opacity(b)*.55,dx:-dx});}
   else sprite(b,c,p,{alpha:own?1:opacity(b)*Math.min(1,p.t/.2),dx});c.filter='none';}
  // His fire, over the copies that pass in front: the flaming blade tells the true one apart.
  if(here(b.e.y))root.BMAdventureFlames?.boss(c,b,b.boss.movement.lift+b.lift-Math.round(Math.sin(b.wing*.75)*2));
  // Over all of them, or a copy passing in front would hide the warning.
  const spell=charge(b);if(spell){c.globalAlpha=1;for(const p of spell.who)if(here(p.y))root.BMAdventureEffects.paint(c,b.image(b.boss.clips.charge.sheet),b.boss.clips.charge,spell.frame,{x:p.x-b.scene.cameraX,y:p.y-b.scene.cameraY-18-b.lift,w:spell.size,h:spell.size,alpha:spell.alpha});}
  if(b.show?.kind==='cage'&&b.show.ring){const {ring,r}=b.show,s=b.scene,clip=b.boss.clips.blaze,q=b.state==='prepare'?b.t/b.spec.prepare:1;c.globalAlpha=1;ring.flames.forEach((v,i)=>{const f=P.flameAt(ring,v,r);if(here(f.y))root.BMAdventureEffects.paint(c,b.image(clip.sheet),clip,root.BMAdventureEffects.frameOf(clip,b.time+i*.13,true),{x:f.x-s.cameraX,y:f.y-s.cameraY+5,alpha:.35+.65*q});});}
 }finally{c.restore();}}
const seals=new Map();
/* The mark of a prophecy, drawn once for each kind. True: whole rim and seven runes. False: a broken rim and gaps among the runes. */
function seal(real,r){const key=real+':'+r;let o=seals.get(key);if(o)return o;const n=Math.ceil(r*2+12);o=root.document.createElement('canvas');o.width=o.height=n;const c=o.getContext('2d'),m=n/2;c.translate(m,m);c.shadowColor='#1b0730';c.shadowBlur=3;c.strokeStyle='#f0a8ff';c.fillStyle=real?'rgba(96,20,140,.42)':'rgba(96,20,140,.26)';c.lineWidth=2.5;c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
 if(real){c.stroke();c.lineWidth=1.2;c.beginPath();c.arc(0,0,r*.72,0,TAU);c.stroke();}else{for(let i=0;i<7;i++){c.beginPath();c.arc(0,0,r,i*TAU/7,(i+.62)*TAU/7);c.stroke();}}
 c.lineWidth=1.8;for(let i=0;i<7;i++){if(!real&&i%2)continue;c.save();c.rotate(i*TAU/7);c.translate(0,-r*.86);c.beginPath();c.moveTo(-3,4);c.lineTo(0,-4);c.lineTo(3,4);c.moveTo(-3,0);c.lineTo(3,0);c.stroke();c.restore();}
 if(real){c.lineWidth=1.4;c.beginPath();for(let i=0;i<=7;i++){const a=i*3*TAU/7-Math.PI/2;c[i?'lineTo':'moveTo'](Math.cos(a)*r*.7,Math.sin(a)*r*.7);}c.stroke();}
 seals.set(key,o);return o;}
function drawGround(b,c,x,y){
 if(b.show?.kind==='prophecy'&&!b.show.spent){const p=Math.min(1,b.t/b.spec.prepare);for(const m of b.show.marks){const o=seal(m.real,m.r),k=m.real?.72+.28*Math.sin(b.t*11):.8;c.save();c.globalAlpha=Math.min(1,p*4)*k;c.translate(m.x-x,m.y-y);c.rotate(m.turn+(m.real?b.t*.5:0));c.drawImage(o,-o.width/2,-o.height/2);c.restore();if(m.real){c.fillStyle=`rgba(255,190,255,${(.28*p).toFixed(3)})`;c.beginPath();c.arc(m.x-x,m.y-y,m.r*p,0,TAU);c.fill();}}}
 if(b.show?.kind==='cage'&&b.show.ring){const {ring,r}=b.show,p=b.state==='prepare'?b.t/b.spec.prepare:1;c.strokeStyle=`rgba(214,120,255,${(.55*p).toFixed(3)})`;c.lineWidth=2;c.beginPath();c.arc(ring.x-x,ring.y-y,r,ring.way+ring.half,ring.way-ring.half+TAU);c.stroke();}
 // Where the row will pass, and where it will not.
 if(b.show?.kind==='crossing'&&!b.show.moving){const {row}=b.show,q=b.state==='prepare'?b.t/b.spec.prepare:b.tell??0,h=b.hall,w=row.axis==='x'?b.spec.body.h:b.spec.body.w;c.fillStyle=`rgba(176,70,255,${(.1+.2*q).toFixed(3)})`;for(const v of row.places)if(row.axis==='x')c.fillRect(h.x-x,v-w/2-y,h.w,w);else c.fillRect(v-w/2-x,h.y-y,w,h.h);}
 // The shadow: only the true one has it.
  if(b.state!=='defeat'){const k=1-Math.min(.35,b.lift/90);c.fillStyle='rgba(8,4,18,.42)';c.beginPath();c.ellipse(b.e.x-x,b.e.y+7-y,18*k,6.5*k,0,0,TAU);c.fill();}
}
function drawPlan(b,c,x,y,outline){c.strokeStyle='#d58bff';for(const p of b.echoes)outline(CollisionSystem.box(p,'hurtBox'),'#7d6bff');
 for(const l of [b.flyer?.leg,...b.echoes.map(p=>p.flyer?.leg)]){if(!l)continue;c.beginPath();if(l.kind==='line'){c.moveTo(l.x-x,l.y-y);c.lineTo(l.x+Math.cos(l.angle)*l.length-x,l.y+Math.sin(l.angle)*l.length-y);}else c.ellipse(l.cx-x,l.cy-y,l.rx,l.ry,0,0,TAU);c.stroke();}
 if(b.show?.vertices){c.beginPath();b.show.vertices.forEach((v,i)=>c[i?'lineTo':'moveTo'](v.x-x,v.y-y));c.closePath();c.stroke();}
 c.fillStyle='#ffe07a';c.font='10px monospace';c.textAlign='center';c.fillText('VERDADEIRO',b.e.x-x,b.e.y-64-y);
 return `ilusoes ${b.echoes.length}  ${b.immune?'INVULNERAVEL':'vulneravel'}  contato ${b.harmless||b.calm>0?'nao':'sim'}  ${b.court?'cortejo '+b.court.pattern:b.show?.pattern??b.show?.kind??''}  ${b.last?'TERMINAL '+b.last.phase+' '+b.last.t.toFixed(1)+'/'+b.last.times.end.toFixed(1):''}`;}
return Object.freeze({dissolve,opacity,court,charge,dirOf});});
