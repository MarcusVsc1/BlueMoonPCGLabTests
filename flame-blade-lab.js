/* 15K.7.3A — experimental laboratory of the Lâmina flamejante, NOT part of the game: only flame-blade-lab.html loads this file.
 * Real Lyra, sword, enemies, bosses and rooms; the effects come from utils/AdventureFlameArt. Here are only the rooms, the controls and the
 * local simulations (mastery of the sword, applications of burning). No rule of the game is changed: what is simulated lives in this page. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./utils/AdventureFlameArt'):root.BMAdventureFlameArt);if(common)module.exports=api;else root.BMFlameBladeLab=api;})(globalThis,function(root,Art){'use strict';
const names=set=>Object.fromEntries(Object.entries(set).map(([k,v])=>[k,k+' · '+v.name]));
const PARTS=Object.freeze({steel:'Recoloração',glow:'Brilho',light:'Luz no cenário',embers:'Brasas',flame:'Chamas',trail:'Rastro',arc:'Arco',burn:'Efeito nos inimigos'});
const ATTACKS={auto:'Sorteio normal',smash:'Talos · Martelo',charge:'Talos · Investida',arcane:'Talos · Decreto',volley:'Talos · Flechas',bombard:'Talos · Julgamento',radial:'Talos · Círculo',fangs:'Vesper · Presas',cortege:'Vesper · Cortejo',shuffle:'Vesper · Baralho',swoop:'Vesper · Rasante',cage:'Vesper · Cárcere',prophecy:'Vesper · Falsa Profecia',crossing:'Vesper · Travessia',farce:'Vesper · Grande Farsa'};
/* group: panel; mount: changing it rebuilds the room. */
const options=Object.freeze({
 level:{group:'Lyra',title:'Lâmina flamejante',values:{0:'Ausente',1:'Nível I',2:'Nível II',3:'Nível III'},base:'3'},
 style:{group:'Lyra',title:'Alternativa',values:names(Art.swordLooks.high),base:'B'},
 power:{group:'Lyra',title:'Intensidade',values:{1:'Discreta',2:'Moderada',3:'Intensa'},base:'2'},
 source:{group:'Lyra',title:'Técnica das chamas',values:{procedural:'Procedural',recurso:'Recurso gráfico',hibrida:'Híbrida'},base:'procedural'},
 dir:{group:'Lyra',title:'Direção',values:{2:'Direita',1:'Esquerda',0:'Baixo',3:'Cima'},base:'2'},
 auto:{group:'Lyra',title:'Ataque automático',values:{0:'Desligado',1:'Ligado'},base:'0'},
 rate:{group:'Lyra',title:'Velocidade de ataque',values:{1:'100%',1.5:'150%',2:'200%'},base:'1'},
 mastery:{group:'Maestria (simulação)',title:'Movimento no golpe',values:{1:'I · bloqueado',2:'II · 50%',3:'III · livre'},base:'1'},
 walk:{group:'Maestria (simulação)',title:'Deslocamento',values:{manual:'Manual',avanco:'Avança',recuo:'Recua',lateral:'Lateral',diagonal:'Diagonal',troca:'Troca de direção'},base:'manual'},
 enemy:{group:'Inimigos',title:'Espécie',mount:true,values:{none:'Nenhum',morcego:'Morcego',diabinho:'Diabinho',caveira:'Caveira',ogro:'Ogro',escudeiro:'Escudeiro',necromante:'Necromante',todos:'Todas',talos:'Talos',vesper:'Vesper'},base:'ogro'},
 elite:{group:'Inimigos',title:'Variante',mount:true,values:{0:'Comum',1:'Elite'},base:'0'},
 count:{group:'Inimigos',title:'Quantidade',mount:true,values:Object.fromEntries([1,2,3,5,6,10,20].map(n=>[n,String(n)])),base:'1'},
 still:{group:'Inimigos',title:'Movimento',values:{1:'Imóveis',0:'Livres'},base:'1'},
 hp:{group:'Inimigos',title:'Vida',mount:true,values:{1:'Infinita',0:'Normal'},base:'1'},
 burn:{group:'Inimigos',title:'Queimadura',values:{golpes:'Pelos golpes',0:'Nenhuma',1:'1 aplicação',2:'2 aplicações',3:'3 aplicações',ciclo:'Ciclo demonstrativo',mista:'Mista (0 a 3)'},base:'golpes'},
 bstyle:{group:'Inimigos',title:'Alternativa',values:names(Art.burnLooks),base:'D'},
 attack:{group:'Chefes',title:'Ataque',values:ATTACKS,base:'auto'},
 stage:{group:'Chefes',title:'Etapa',mount:true,values:{1:'Primeira',2:'Segunda'},base:'1'},
 copies:{group:'Chefes',title:'Fogo e cópias de Vesper',values:{real:'Só no verdadeiro',oculta:'Oculto durante a ilusão',espelho:'Espelhado nas cópias'},base:'espelho'},
 scene:{group:'Apresentação',title:'Cenário',mount:true,values:{fortaleza:'Fortaleza',neutro:'Piso neutro',escuro:'Ambiente escuro',lava:'Próximo à lava',corredor:'Corredor (câmera móvel)'},base:'fortaleza'},
 time:{group:'Apresentação',title:'Velocidade',values:{1:'Normal','0.5':'50%','0.25':'25%','0.1':'10%'},base:'1'},
 hud:{group:'Apresentação',title:'HUD',values:{1:'Visível',0:'Oculta'},base:'1'},
 diag:{group:'Apresentação',title:'Diagnóstico',values:{0:'Desligado',1:'Ligado'},base:'0'}
});
function config(search=''){const q=new URLSearchParams(search),c=Object.fromEntries(Object.entries(options).map(([k,o])=>{const v=q.get(k);return [k,v!==null&&Object.hasOwn(o.values,v)?v:o.base];}));
 // The look that is suggested for the level, unless the address names another one.
 if(!q.has('style'))c.style=suggested(c.level);if(!Art.swordLooks[c.level==='3'?'high':'low'][c.style])c.style='A';
 c.off=(q.get('off')||'').split(',').filter(k=>Object.hasOwn(PARTS,k));return c;}
const suggested=level=>level==='3'?'B':'C';
const isBoss=c=>c.enemy==='talos'||c.enemy==='vesper';

/* ---- applications ---- independent, 3 s each; at the limit the oldest one is renewed. Times left, oldest first. */
const BURN=3;
const stack=Object.freeze({
 apply(list,max){const l=[...list];if(max<1)return l;if(l.length>=max)l.sort((a,b)=>a-b).shift();return [...l,BURN];},
 tick:(list,dt)=>list.map(v=>v-dt).filter(v=>v>1e-9)});
// Three blows, a fourth one that renews the oldest, and then each runs out by itself.
const CYCLE=Object.freeze({hits:[.4,1.3,2.2,3.1],length:7.4});
function cycleAt(t){t%=CYCLE.length;let l=[],now=0;for(const h of [...CYCLE.hits,Infinity]){const to=Math.min(h,t);l=stack.tick(l,to-now);now=to;if(h>t)break;l=stack.apply(l,3);}return l;}

/* ---- rooms ---- */
let R=null;const built=new Map();
function roomOf(id){if(built.has(id))return built.get(id);R??=root.BMAdventureBossRooms;
 const hall=()=>R.compose({id:'lab-'+id,role:'arena',lines:14,half:10,top:2,niches:[5,9],ornaments:[[3,'banner-navy'],[5,'torch'],[7,'window'],[9,'banner-navy']]});
 let r=id==='corredor'?R.rooms.approach:hall();
 if(id==='lava')for(const [x0,x1] of [[4,8],[16,20]])for(let y=5;y<=10;y++)for(let x=x0;x<=x1;x++)if(!((x===x0||x===x1)&&(y===5||y===10)))r.matrix[y][x]=5;
 if(id==='neutro')r={...r,matrix:r.matrix.map(l=>l.map(v=>v===R.WALL?v:0))};
 // Lava is part of the floor for the walls and the decoration.
 const fixture=root.BMAdventureAntechamberRuntime.fixture({matrix:r.matrix.map(l=>l.map(v=>v===5?0:v)),layout:r.layout,index:r.index,gateOf:()=>({phase:'closed',t:0,error:null})});
 r={...r,fixture};built.set(id,r);return r;}

let cfg=null,scene=null,fx=null,room=null,targets=[],clock=0,paused=false,queued=0,stale=true,home=null,cost={n:0,ms:0,max:0},hiding=0,Boss=null;
const ours=()=>!!room&&root.BMAdventureMode.active(scene),sword=()=>scene.spritesT.find(w=>w.props.modelo==='espada'&&!w._collisionExpired)??null;
const forward=()=>CollisionSystem.direction(Number(cfg.dir));

/* ---- targets ---- */
function endless(e){if(e.maxVidas<=1)Object.defineProperty(e,'vidas',{get:()=>1,set(){},configurable:true});}
function spawn(){targets=[];if(cfg.enemy==='none')return;const C=root.BMAdventureEnemyCatalog,kinds=cfg.enemy==='todos'?C.ids('expanded'):[cfg.enemy],n=cfg.enemy==='todos'?Math.max(6,Number(cfg.count)):Number(cfg.count),z=32,h=room.hall,f=forward();
 for(let i=0;i<n;i++){const kind=kinds[i%kinds.length],v=cfg.elite==='1'?root.BMAdventureElitePlan.catalog.find(o=>o.kind===kind):null;
  const at=n===1?{x:home.x+f.x*29,y:home.y+f.y*29+(f.y?0:2)}:place(i,n,h,z);
  const e=root.BMAdventureCombat.createEnemy(scene,{...C.stats(kind,1),x:Math.floor(at.x/z),y:Math.floor(at.y/z),slot:i,...(v?{variantId:v.id,variantClassification:'elite'}:{})});
  Object.assign(e,at);CollisionSystem.sync(e,scene.map);if(kind!=='necromante')e.direcao=0;if(cfg.hp==='1')endless(e);
  const hit=e.colidiuCom;e.colidiuCom=function(o){return o===scene.pc?false:hit.call(this,o);}; // Lyra is not disturbed while the effects are compared
  watch(e);targets.push({e,stacks:[],seed:i*7+3,index:i});scene.estagio.sprites.push(e);}
 scene.incluirInimigos();}
function place(i,n,h,z){const cols=Math.min(n,n>10?7:5),rows=Math.ceil(n/cols),c=i%cols,r=Math.floor(i/cols),w=Math.min(h.w-3,n>10?17:14)*z;return {x:(h.x+h.w/2)*z+(cols>1?(c/(cols-1)-.5)*w:0)+(r%2?16:0),y:(cfg.scene==='lava'?h.y+(r%2?h.h-1.2:1.3)+Math.floor(r/2)*(r%2?-1:1):Math.min(h.y+2.6,h.y+h.h/2)+r*(n>10?2.4:3))*z};}
// The fire goes with the drawing of its owner, at the same depth.
function watch(e){const draw=e.desenhar;e.desenhar=function(c){draw.call(this,c);const t=targets.find(v=>v.e===this);if(t)timed(()=>burnOn(c,t));};}
function level(t){if(cfg.off.includes('burn')||!(t.e.vidas>0))return 0;if(cfg.burn==='mista')return t.index%4;if(cfg.burn==='ciclo')return cycleAt(clock+t.index*.35).length;return cfg.burn==='golpes'?t.stacks.length:Number(cfg.burn);}
/* The silhouette of the standing frame: the walk does not shake the flames. */
function bodyOf(e){const s=scene,img=s.assets.img(e.imagem),runs=CollisionSystem.frameMask(img,144*e.imgX+48,192*e.imgY+e.direcao*48,48,48)?.runs;return runs?.length?Art.silhouette(runs,e.x+e.renderOffset.x-s.cameraX,e.y+e.renderOffset.y-s.cameraY-(e.imagem==='zombie'?0:30/48),30/48):null;}
const shieldSide=e=>ShieldEnemy.is(e)?({0:1,1:-1,2:1})[e.direcao]??null:null;
function burnOn(c,t){const n=level(t);if(!n)return;const body=bodyOf(t.e);if(body)fx.burning(c,body,{level:n,style:cfg.bstyle,t:clock,seed:t.seed,power:Number(cfg.power),front:shieldSide(t.e)});}

/* ---- bosses ---- the real encounter, with its room, effects, attacks and conversation (skipped). */
const brain=()=>isBoss(cfg)?Boss.brain(scene):null,stageOf=()=>Boss.status(scene)?.stage;
function bossBody(b,p,own){const sp=b.boss.sprite,s=scene,img=b.image(b.boss.stages.slice(0,b.stage+1).findLast(v=>v.skin)?.skin??sp.asset),runs=CollisionSystem.frameMask(img,sp.idle*sp.cell,sp.rows[p.direcao]*sp.cell,sp.cell,sp.cell)?.runs;if(!runs?.length)return null;
 const fly=b.style.layer?b.boss.movement.lift+b.lift-Math.round(Math.sin(b.wing*.75)*2):0;return Art.silhouette(runs,p.x-s.cameraX-sp.size/2,p.y-s.cameraY+sp.base-sp.size-fly,sp.size/sp.cell);}
const illusion=b=>b.echoes.length>0||b.immune;
function bossFire(c,b,here){const t=targets[0];if(!t||t.e!==b.e||!['combat'].includes(stageOf()))return;const n=level(t);if(!n)return;const fake=illusion(b);
 const put=(p,alpha,seed)=>{if(!here(p)||!(alpha>.02))return;const body=bossBody(b,p);if(body)fx.burning(c,body,{level:n,style:cfg.bstyle,t:clock,seed,alpha,power:Number(cfg.power)});};
 if(cfg.copies==='espelho')for(const p of b.echoes)put(p,root.BMAdventureBossPhantoms.opacity(b)*Math.min(1,p.t/.2)*(p.ripple>0?.5:1),3); // the same flicker for all: nothing may tell them apart
 put(b.e,cfg.copies==='oculta'?(fake?0:1-hiding/.4):1,3);}
function bossEnter(){const q=new URLSearchParams(location.search);q.set('bmBossId',cfg.enemy);history.replaceState(null,'',location.pathname+'?'+q);const s=scene,run=s._bmAdventure;run.mapIndex=root.BMAdventureBossRooms.INDEX.arena;
 const boss=Boss.bossOf(s),r=root.BMAdventureBossRooms.room('arena',boss.arenas.fortaleza);room={...r,boss:true};mountMap(r);s.pc.y=(r.lines-3)*32;Boss.enter(s,'arena');
 // Straight to the fight: the doors, the presentation and the conversation run without being seen.
 for(let i=0;i<900&&stageOf()!=='combat';i++){Boss.step(s,.05);if(Boss.talking(s))Boss.feed(s,.05,{held:new Set(i%2?['back']:[]),any:false,focused:true});}
 const b=Boss.brain(s);if(!b)throw Error('Chefe não iniciado');if(cfg.stage==='2')Boss.tools.half(s);targets=[{e:b.e,stacks:[],seed:3,index:3,hold:b.e.vidas}];if(!b.style.layer)watchBoss(b);force();}
function watchBoss(b){const draw=b.e.desenhar;b.e.desenhar=function(c){draw.call(this,c);timed(()=>bossFire(c,b,()=>true));};}
function force(){const b=brain();if(!b)return;const own=Object.hasOwn(b.boss.attacks,cfg.attack);if(own&&cfg.attack===b.boss.finale){if(stageOf()==='combat')Boss.tools.kill(scene);}else b.force=own&&!b.court?cfg.attack:null;} // a cortège forced over another one would keep the copies of both

/* ---- the room ---- */
function mountMap(r){const s=scene;for(const k of ['spritesE','spritesT','spritesTE','spritesXP','spritesO','spritesPoder','spritesEV','spritesTP','spritesSpike','toRemove'])s[k].length=0;s.estagio.sprites.length=0;s.spriteCounter=0;s.boss=null;
 s.estagio.mapa=s.map=new Grid({COLUMNS:r.columns,LINES:r.lines,SIZE:32,assets:s.assets,m:r.matrix.map(l=>[...l])});
 home={x:cfg.scene==='lava'&&!isBoss(cfg)?476:(r.hall.x+r.hall.w/2)*32,y:(r.hall.y+r.hall.h/2+1.5)*32};Object.assign(s.pc,{...home,vx:0,vy:0,direcao:Number(cfg.dir),charStop:0,atingido:0,imune:0,swCD:0,globalCD:0});CollisionSystem.sync(s.pc,s.map);}
function enter(){const s=scene;fx.clear();hiding=0;clock=0;built.delete('lava');root.BMAdventureDamageNumbers.clearForPhase(s);
 // A new temporary partida for each room: nothing of a fight reaches the next one.
 root.BMAdventureMode.startLab(s);root.BMAdventureAionRuntime?.disqualify(s,'laboratório da Lâmina flamejante');s._bmAdventure.roomId='flame-blade-lab';
 if(isBoss(cfg))bossEnter();else{s._bmAdventure.mapIndex=root.BMAdventureBossRooms.INDEX.arena;room=roomOf(cfg.scene);mountMap(room);spawn();}
 // Drawn between the enemies and the sword, where the native effects of a blow are.
 s.spritesXP.push({x:-99,y:-99,w:0,h:0,props:{tipo:'boom'},mover(){},comportar(){},colidiuCom:()=>false,desenhar(c){timed(()=>fx.under(c,s.cameraX,s.cameraY));}});
 look();root.BMAdventureMode.updateCamera(s);}
const look=()=>fx.set({level:Number(cfg.level),style:cfg.style,power:Number(cfg.power),source:cfg.source,without:cfg.off});
let spent=0;function timed(f){const t=performance.now();f();spent+=performance.now()-t;}

/* ---- commands ---- what the panel presses for the player goes through the same commands as the keyboard. */
const WALK={avanco:f=>[f.x,f.y],recuo:f=>[-f.x,-f.y],lateral:f=>f.x?[0,1]:[1,0],diagonal:f=>f.x?[f.x,1]:[1,f.y]};
/* Out for 1.5 s with blows, back without them. The first frame of a blow stands still, so that it leaves in the chosen direction. */
function orders(p){if(cfg.auto!=='1'&&cfg.walk==='manual')return null;const f=forward(),beat=clock%3,go=cfg.walk==='manual'?null:cfg.walk==='troca'?[[1,0],[0,1],[-1,0],[0,-1]][Math.floor(clock/.3)%4]:WALK[cfg.walk](f);
 const out=cfg.walk==='manual'||cfg.walk==='troca'||beat<1.5,strike=(cfg.auto==='1'||go&&cfg.walk!=='troca'&&input.comandos.espada.valor)&&out&&p.swCD<=0&&p.globalCD<=0&&p.charStop<=0;
 if(strike)return {strike:true,move:[0,0],dir:Number(cfg.dir)};if(!go)return cfg.auto==='1'?{move:null}:null;
 if(cfg.walk==='troca')return {move:go};const d=[p.x-home.x,p.y-home.y],k=Math.hypot(...d);return {move:out?go:k>4?d.map(v=>Math.abs(v)>3?-Math.sign(v):0):[0,0]};}
function command(p,run){const o=orders(p),k=input.comandos,keys=['esquerda','direita','cima','baixo','espada'],before=keys.map(n=>k[n].valor),facing=p.direcao;
 if(o){if(o.move){k.esquerda.valor=o.move[0]<0?1:0;k.direita.valor=o.move[0]>0?1:0;k.cima.valor=o.move[1]<0?1:0;k.baixo.valor=o.move[1]>0?1:0;}if(o.strike){k.espada.valor=1;p.direcao=o.dir;}}
 const had=sword();try{run.call(p);}finally{keys.forEach((n,i)=>k[n].valor=before[i]);}
 const w=sword();if(w&&w!==had&&cfg.mastery!=='1')p.charStop=0;
 if(w&&cfg.mastery!=='1')p.direcao=w.direcao; // the blow keeps the side in which it began
 else if(!w&&o&&!o.strike&&cfg.walk!=='manual'&&o.move&&!o.move[0]&&!o.move[1])p.direcao=Number(cfg.dir);}

/* ---- frame ---- */
function dark(c){const v=root.BMAdventureViewport.area(scene);c.save();c.globalCompositeOperation='destination-over';c.fillStyle='#000';c.fillRect(v.x,v.y,v.w,v.h);c.globalCompositeOperation='multiply';c.fillStyle='#2b3158';c.fillRect(v.x,v.y,v.w,v.h);c.restore();
 // Fire gives its own light: it is drawn once more over the darkness.
 const w=sword(),X=scene.cameraX,Y=scene.cameraY;fx.under(c,X,Y);if(w)fx.over(c,w,X,Y);for(const t of targets)if(!isBoss(cfg))burnOn(c,t);const b=brain();if(b)bossFire(c,b,()=>true);}
function top(){const c=scene.ctx;if(cfg.scene==='escuro'&&!isBoss(cfg))timed(()=>dark(c));timed(()=>fx.loose(c,scene.cameraX,scene.cameraY));if(cfg.diag==='1')diagnose(c);}
/* How far each part goes beyond the tip and the sides of the steel, in native px (alpha over 30%). */
const reached=new Map();
function reach(dir){const l=Art.lookOf(Number(cfg.level),cfg.style),key=[dir,cfg.level,cfg.style,cfg.power].join();if(reached.has(key))return reached.get(key);const s={imgX:3,imgY:1},m=fx.sheets.mask(s,dir),out={tip:0,up:0,down:0};
 if(l?.flame){const size=Math.max(0,Math.min(2,Art.POWER[cfg.power].size+l.flame-2)),o=fx.sheets.blaze(s,dir,size),q=new OffscreenCanvas(o.width,o.height).getContext('2d'),d=(q.drawImage(o,0,0),q).getImageData(0,0,o.width,o.height).data,N=Art.CELL,k=Art.DRAWN/Art.SRC;
  for(let y=0;y<N;y++)for(let x=0;x<o.width;x++)if(d[(y*o.width+x)*4+3]>77){const px=x%N-Art.PAD,py=y-Art.PAD,t=m.horizontal?px:py,q=m.horizontal?py:px;out.tip=Math.max(out.tip,(m.forward?t+1-m.to:m.from-t)*k);out.up=Math.max(out.up,(m.axis-q)*k);out.down=Math.max(out.down,(q+1-m.axis)*k);}}
 reached.set(key,out);return out;}
function diagnose(c){const s=scene,X=s.cameraX,Y=s.cameraY,box=(b,color,w=1)=>{c.strokeStyle=color;c.lineWidth=w;c.strokeRect(b.x-b.w/2-X,b.y-b.h/2-Y,b.w,b.h);};c.save();for(const t of targets)box(CollisionSystem.box(t.e,'hurtBox'),'#54e98b');
 const w=sword();if(w){CollisionSystem.swordPose(w);const b=CollisionSystem.box(w,'attackBox'),d=CollisionSystem.direction(w.direcao),h=w._swordHand,r=reach(w.direcao),tip={x:b.x+d.x*b.w/2,y:b.y+d.y*b.h/2};box(b,'#ffe04a');
  c.fillStyle='#fff';c.fillRect(h.x-X-1.5,h.y-Y-1.5,3,3);c.fillStyle='#ff4dd8';c.fillRect(tip.x-X-1.5,tip.y-Y-1.5,3,3);
  const past=fx.status().past.at(-1)??[],dx=tip.x-w.x+12.5,dy=tip.y-w.y+12.5;c.strokeStyle='#4dd2ff';c.beginPath();past.forEach((p,i)=>c[i?'lineTo':'moveTo'](p.x+dx-X,p.y+dy-Y));c.stroke();
  c.setLineDash([3,2]);if(d.x)box({x:b.x+d.x*r.tip/2,y:b.y+(r.down-r.up)/2,w:b.w+r.tip,h:r.up+r.down||b.h},'#ff8a34');else box({x:b.x+(r.down-r.up)/2,y:b.y+d.y*r.tip/2,w:r.up+r.down||b.w,h:b.h+r.tip},'#ff8a34');c.setLineDash([]);}
 c.font='11px monospace';c.textBaseline='bottom';const v=root.BMAdventureViewport.area(s);c.fillStyle='#000a';c.fillRect(8,v.y+v.h-24,640,18);c.fillStyle='#fff';c.fillText('amarelo: hitbox da espada · branco: mão · rosa: ponta · azul: trajeto · tracejado: limite do fogo · verde: corpo atingível',12,v.y+v.h-9);c.restore();}
function simulate(dt,step){clock+=dt;const s=scene;spent=0;const began=performance.now();s.bmEnemyShouldAct=cfg.still==='1'?()=>false:undefined;if(cfg.still!=='1')delete s.bmEnemyShouldAct;
 for(const t of targets)t.stacks=stack.tick(t.stacks,dt);const b=brain();if(b&&b.boss.finale!==cfg.attack)force();if(b)hiding=illusion(b)?.4:Math.max(0,hiding-dt);
 const p=s.pc;p.vidas=p.maxVidas;p.mana=p.maxMana??p.mana;step.call(s,dt);
 if(cfg.hp==='1')for(const t of targets){if(!isBoss(cfg)){if(t.e.vidas>0)t.e.vidas=t.e.maxVidas;}else if(stageOf()==='combat'&&b&&t.e.vidas>0){t.e.vidas=t.hold;b.seen=t.hold;}}
 meter(performance.now()-began);}
let shown=0,frames=0,seen=0,label=null;
function meter(total){cost.n++;cost.ms+=spent;cost.max=Math.max(cost.max,spent);cost.total=(cost.total??0)+total;frames++;const now=performance.now();if(label&&now-shown>500){const f=fx.status();label.textContent=`${Math.round(frames*1000/(now-seen))} FPS · efeito ${(cost.ms/cost.n).toFixed(3)} ms (JS) de ${(cost.total/cost.n).toFixed(2)} ms · ${f.embers} brasas · golpes ${f.swings}`;shown=seen=now;frames=0;}}

/* ---- panel ---- closed it takes no key and no click of the game. */
function set(values){const old=cfg,next={...cfg,...values};if('level' in values&&!('style' in values)&&(values.level==='3')!==(old.level==='3'))next.style=suggested(next.level);if(!Art.swordLooks[next.level==='3'?'high':'low'][next.style])next.style='A';cfg=next;
 const q=new URLSearchParams(location.search);for(const k of Object.keys(options))q.set(k,cfg[k]);for(const [k,o] of Object.entries(options))if(k!=='level'&&k!=='style'&&cfg[k]===o.base)q.delete(k);if(cfg.off.length)q.set('off',cfg.off.join());else q.delete('off');if(!isBoss(cfg))q.delete('bmBossId');history.replaceState(null,'',location.pathname+'?'+q);
 if(Object.keys(values).some(k=>options[k]?.mount&&old[k]!==cfg[k]))enter();else{look();if('dir' in values&&!sword())scene.pc.direcao=Number(cfg.dir);if('burn' in values)for(const t of targets)t.stacks=[];if('attack' in values)force();}stale=true;refresh();}
let refresh=()=>{};
function panel(){const d=document.createElement('details');d.id='lab';d.style.cssText='position:fixed;right:8px;top:8px;max-height:calc(100vh - 32px);overflow:auto;background:#17151cee;color:#e4ddce;font:13px Arial;padding:6px 10px;border:1px solid #9e8969;z-index:9';d.innerHTML='<summary>Laboratório · Lâmina flamejante</summary>';const selects={};let group='';
 const row=(...n)=>{const l=document.createElement('label');l.style.cssText='display:flex;justify-content:space-between;gap:12px;margin:3px 0';l.append(...n);d.append(l);return l;},title=t=>{const h=document.createElement('div');h.textContent=t;h.style.cssText='margin:8px 0 2px;color:#dfc28b;font-weight:bold';d.append(h);};
 const button=(text,f)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='flex:1;font:12px Arial';b.onclick=()=>{f(b);b.blur();};return b;};
 row(button('Pausar',b=>{paused=!paused;b.textContent=paused?'Continuar':'Pausar';}),button('Quadro +1',()=>{queued++;}),button('Golpe',()=>{strike=true;}),button('Reiniciar',enter));row(button('Derrotar chefe',()=>{if(brain())Boss.tools.finish(scene);}),button('Restaurar padrão',()=>set({...Object.fromEntries(Object.entries(options).map(([k,o])=>[k,o.base])),off:[]})));
 for(const [k,o] of Object.entries(options)){if(o.group!==group)title(group=o.group);const s=document.createElement('select');s.onchange=()=>{set({[k]:s.value});s.blur();};selects[k]=s;row(o.title,s);if(k!=='style')for(const [v,n] of Object.entries(o.values))s.append(new Option(n,v));}
 title('Componentes');const checks={};for(const [k,n] of Object.entries(PARTS)){const i=document.createElement('input');i.type='checkbox';i.onchange=()=>{set({off:i.checked?cfg.off.filter(v=>v!==k):[...cfg.off,k]});i.blur();};checks[k]=i;row(n,i);}
 label=document.createElement('div');label.style.cssText='margin-top:8px;font:11px monospace';d.append(label);
 refresh=()=>{selects.style.replaceChildren(...Object.entries(names(Art.swordLooks[cfg.level==='3'?'high':'low'])).map(([v,n])=>new Option(n,v)));for(const k of Object.keys(options))selects[k].value=cfg[k];for(const k of Object.keys(PARTS))checks[k].checked=!cfg.off.includes(k);};refresh();document.body.append(d);}
let strike=false;

function boot(s){scene=s;cfg=config(location.search);fx=Art.create({image:n=>s.assets.img(n)});Boss=root.BMAdventureBossRuntime;
 const M=root.BMAdventureMode,still=()=>false,own=()=>ours()&&!room.boss;
 root.BMAdventurePlanningLifecycle={...root.BMAdventurePlanningLifecycle,start:()=>true};
 const again=(...a)=>{const r=M.start(...a);if(cfg)setTimeout(enter);return r;};
 root.BMAdventureMode=Object.freeze({...M,startLab:M.start,start:again,restart:again,stepPhase:x=>ours()?false:M.stepPhase(x),drawPhase:x=>ours()?true:M.drawPhase(x)});
 // The rooms of the laboratory use the door through which the rooms of the bosses are drawn. With a boss everything is native.
 root.BMAdventureBossRuntime=Object.freeze({...Boss,room:x=>own()?room.fixture.sealed||room.fixture.masonry:Boss.room(x),source:x=>own()?room.fixture.source(x):Boss.source(x),descriptor:(x,i)=>own()?{id:room.id,role:'boss-arena',columns:room.columns,lines:room.lines,start:home,walls:[],exit:null,portals:[],generated:false,room}:Boss.descriptor(x,i),portals:(x,a)=>own()?[]:Boss.portals(x,a),debug(x){Boss.debug(x);if(ours())top();}});
 const N=root.BMAdventureCombat;root.BMAdventureCombat=Object.freeze({...N,speed:(x,v)=>N.speed(x,v)*(ours()&&cfg.mastery==='2'&&sword()?.5:1),swordInterval:(x,v)=>N.swordInterval(x,v)/(ours()?Number(cfg.rate):1),
  hitEnemy(x,e,shot){const n=N.hitEnemy(x,e,shot);const t=targets.find(v=>v.e===e);if(ours()&&t&&n>0&&shot.props.modelo==='espada')t.stacks=stack.apply(t.stacks,Number(cfg.level));return n;}});
 const F=root.BMAdventureBossFighter,layer=F.styles.flight.layer;F.styles.flight.layer=function(b,c,line,front,terminal){layer.call(this,b,c,line,front,terminal);if(ours()&&!terminal)timed(()=>bossFire(c,b,p=>(p.y>line)===front));};
 const add=s.adicionar,move=s.mover,step=s.passo,frame=s.bmRenderFrame,hud=s.desenharHUD,map=s.desenharMapa;
 s.adicionar=function(e){if(e?.props?.tipo==='pc'){const act=e.comportar;e.comportar=function(){return ours()?command(this,act):act.call(this);};}
  if(e?.props?.modelo==='espada'){const draw=e.desenhar;e.desenhar=function(c){draw.call(this,c);timed(()=>fx.over(scene.ctx,this,scene.cameraX,scene.cameraY));};const r=add.call(this,e);if(ours()){CollisionSystem.swordPose(e);fx.begin(e);}return r;}return add.call(this,e);};
 // After the movement of the step and before its drawing.
 s.mover=function(dt){const r=move.call(this,dt);if(ours()){for(const w of this.spritesT)if(w.props.modelo==='espada')CollisionSystem.swordPose(w);timed(()=>fx.step(dt));}return r;};
 s.desenharHUD=function(){if(ours()&&cfg.hud==='0')return root.BMAdventureViewport.chrome(this);return hud.call(this);};
 s.desenharMapa=function(){if(!ours()||room.boss||cfg.scene!=='neutro')return map.call(this);const c=this.ctx,h=room.hall;c.fillStyle='#24262d';c.fillRect(0,0,this.w,this.h);c.fillStyle='#7d818b';c.fillRect(h.x*32-this.cameraX,h.y*32-this.cameraY,h.w*32,h.h*32);c.fillStyle='#757983';for(let y=0;y<h.h;y++)for(let x=y%2;x<h.w;x+=2)c.fillRect((h.x+x)*32-this.cameraX,(h.y+y)*32-this.cameraY,32,32);};
 s.passo=function(dt){if(!ours())return step.call(this,dt);if(paused&&!queued){if(stale&&!root.BMAdventureBossRuntime.modal(this))this.bmRenderFrame();stale=false;return;}if(paused){queued--;stale=true;}const k=input.comandos.espada,v=k.valor;if(strike){k.valor=1;strike=this.pc.swCD>0||this.pc.globalCD>0;}simulate((paused?1/60:dt)*Number(cfg.time),step);if(k.valor!==v)k.valor=v;};
 s.paused=true;const wait=()=>{if(s.assets.progresso()<100)return requestAnimationFrame(wait);s.paused=false;fx.prepare({imgX:3,imgY:1});enter();panel();root.__labReady=true;};requestAnimationFrame(wait);}
return Object.freeze({options,PARTS,config,suggested,stack,cycleAt,CYCLE,BURN,boot,set,enter,reach,
 pause(v=true){paused=v;},frame(){queued++;},strike(){strike=true;},get fx(){return fx;},status:()=>({cfg:{...cfg},clock,paused,targets:targets.map(t=>({kind:t.e._bmAdventureEnemyKind,elite:t.e._bmAdventureVariant??null,x:t.e.x,y:t.e.y,hp:t.e.vidas,level:level(t),stacks:[...t.stacks]})),fx:fx?.status(),stage:isBoss(cfg)?stageOf():null}),
 cost(reset=false){const r={frames:cost.n,mean:cost.ms/Math.max(1,cost.n),max:cost.max,total:(cost.total??0)/Math.max(1,cost.n)};if(reset)cost={n:0,ms:0,max:0};return r;}});});
