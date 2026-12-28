/* 15K.1A — experimental laboratory of the Astral Refuge, NOT part of the game: only interlude-lab.html loads this file.
 * The approved composition is the one of the game (AdventureRefuge, AdventureRefugeArt, AdventureRefugeHUD), used from here as it is;
 * this file only adds the alternatives that were compared and the live scene that switches them. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('./model/AdventureRefuge'):root.BMAdventureRefuge,common?require('./utils/AdventureRefugeArt'):root.BMAdventureRefugeArt);if(common)module.exports=api;else root.BMInterludeLab=api;})(globalThis,function(root,M,A){'use strict';
const {CELL,COLS,ROWS,W,H,CAMERA,VOID,plate,mirror,walkable,matrix,quadrant,blob,rock,levitation,star,mote,drift}=M;
const options=Object.freeze({
 Layout:{title:'Geometria',values:{A:'A · plataforma central',B:'B · extensões',C:'C · ilhas interligadas'},base:'C'},
 Portals:{title:'Portais',values:{2:'Dois destinos',1:'Um destino'},base:'2'},
 Material:{title:'Material',values:{light:'Pedra clara',gray:'Pedra cinza',gold:'Clara com filete dourado',celestial:'Pedra celeste',starry:'Estrelada'},base:'gold'},
 Bridge:{title:'Pontes e nuvens',values:{stone:'Pedra',cloud:'Nuvens',hybrid:'Híbrida'},base:'hybrid'},
 Tint:{title:'Tom das nuvens',values:{original:'Original',soft:'Azul discreto',night:'Azul noturno'},base:'night'},
 Portal:{title:'Portal',values:{gothic:'Arco gótico',arch:'Portal de mármore',portico:'Pórtico de colunas',energy:'Energia livre',circle:'Círculo mágico',guardians:'Guardiões'},base:'gothic'},
 Color:{title:'Cor dos portais',values:{energy:'Energia por destino',full:'Energia e estrutura',neutral:'Neutra'},base:'energy'},
 Ornament:{title:'Ornamentos',values:{none:'Nenhum',seal:'Selo discreto no piso',balustrade:'Balaustrada nas pontes',fence:'Grades douradas'},base:'seal'},
 Aion:{title:'Altura de Aion',values:{30:'30 px (escala de Lyra)',36:'36 px',42:'42 px'},base:'36'},
 Ambient:{title:'Efeitos',values:{0:'Sem efeitos',1:'Discretos',2:'Elaborados'},base:'1'},
 Hud:{title:'HUD',values:{compact:'Reduzida',full:'Convencional',0:'Sem HUD'},base:'compact'},
 Talk:{title:'Retrato',values:{0:'Desligado',1:'Demonstração'},base:'0'},
 Debug:{title:'Diagnóstico',values:{0:'Desligado',1:'Ligado'},base:'0'}
});
const config=(search='')=>{const q=new URLSearchParams(search);return Object.fromEntries(Object.entries(options).map(([k,o])=>{const v=q.get('bmInterlude'+k);return [k,v!==null&&Object.hasOwn(o.values,v)?v:o.base];}));};

/* ---- geometry ---- rectangles in cells with cut corners; everything is symmetric around the middle of the canvas. */
const plans={
 A:two=>({plates:[plate(11,15,42,32,5)],bridges:[],aion:24,portals:two?[[312,15],[552,15]]:[[432,15]]}),
 B:two=>({plates:two?[plate(14,14,20,26,1),mirror(plate(14,14,20,26,1)),plate(14,21,39,32,4)]:[plate(22,14,31,23,2),plate(14,21,39,32,4)],bridges:[],aion:25,portals:two?[[280,14],[584,14]]:[[432,14]]}),
 C:two=>M.plans[two?2:1]
};
const destinations=Object.freeze({2:[{id:'frio',color:'#58c8ff'},{id:'vulcânico',color:'#ff7a35'}],1:[{id:'Bruxa',color:'#b484ff'}]});
const NEUTRAL='#cdd6ff',half={circle:0,energy:1,gothic:2};
/* The layout of the game, with the destinations and the areas of glow that were compared here. */
function layout(c){const l=M.layout(plans[c.Layout](c.Portals==='2'),half[c.Portal]??3),ring=c.Portal==='circle';
 return {...l,id:c.Layout,portals:l.portals.map(({x,y},i)=>({x,y:ring?y+18:y,dest:destinations[c.Portals][i],zone:ring?{x:x-34,y:y-4,w:68,h:44}:{x:x-26,y,w:52,h:26}}))};}

/* walk: the walkable cloud bridge, one cell wider than the path. skirt: clouds hugging the lower part of the stone. */
function clouds(l,kind){if(kind==='stone')return {walk:null,skirt:null,puffs:[]};
 const walk=kind==='cloud'&&l.bridges.length?(x,y)=>l.bridges.some(b=>x>=b.x0-1&&x<=b.x1+1&&y>=b.y0-1&&y<=b.y1+1):null,islands=l.id==='C'&&kind==='hybrid';
 const e=M.puffs({plates:l.plates.filter(p=>islands||p.y1>=31),bridges:kind==='hybrid'?l.bridges:[]},true);
 return {walk,skirt:e.length?blob(e):null,puffs:e};}

/* ================================================= live scene ================================================= */
const files={...A.files,heavenE:'Heaven_E.png',gate:'gate3.png',insideC:'Inside_C.png'};
/* edge and floor: [sheet,x,y,w,h] repeated; face: 96x96 wall of the front; line: colours of the border. */
const materials=Object.freeze({
 light:{edge:['inside',504,552,48,48],floor:['floor',0,48,48,48],face:['inside',480,624],line:['#f4f7ff','#6d7699']},
 gray:{edge:['outside',24,72,48,48],floor:['outside',24,72,48,48],face:['outside',0,144],line:['#c9ccd6','#4b4f60']},
 gold:{edge:A.style.edge,floor:A.style.floor,face:A.style.face,line:A.style.line,trim:A.style.trim},
 celestial:{edge:['inside',408,552,48,48],floor:['floor',96,48,48,48],face:['inside',384,624],line:['#dbe9fb','#3f5673']},
 starry:{edge:['inside',504,552,48,48],floor:['outside',696,552,48,48],face:['inside',480,624],line:['#f4f7ff','#6d7699'],trim:['#f0ca68','#8f6420']}
});
const tints={original:null,soft:['#dfe8fb','#a9b8e0'],night:A.style.tone};
const {canvas,paint,halo,vortex}=A,Q=A.Q,cut=(k,...r)=>A.cut(img(k),...r);
let cfg=null,scene=null,plan=null,art=null,clock=0,glows=[],talk=null,cost={n:0,ms:0,max:0,build:0};
const img=k=>scene.assets.img('interlude:'+k);

function build(){const began=performance.now(),l=plan,tone=tints[cfg.Tint],cl=clouds(l,cfg.Bridge),warm=tone&&['#e9f1ff','#9fb2da'];
 // The path of clouds is lighter than the others and has its own relief: it must read as ground.
 const path=cfg.Bridge==='cloud'?f=>{if(!cl.walk)return;f.drawImage(A.puff(img,cl.walk,l.bridges[0].y0-1,l.bridges[0].y1+5,warm),0,0);for(const b of l.bridges)for(let y=b.y0;y<=b.y1+1;y+=1.5)f.drawImage(A.puff(img,blob([[(b.x0+b.x1+1)/2,y+.5,(b.x1-b.x0+3)/2,1.5]]),y-1.5,y+2.6,warm),0,0);}:null;
 art={sky:art?.sky||A.sky(img('sky')),still:A.still(img,l,cl.puffs,{...materials[cfg.Material],tone,path,ornament:t=>ornaments(t,l,Q)}),drifts:art?.tint===cfg.Tint?art.drifts:A.drifts(img,tone),tint:cfg.Tint,
  aion:A.aion(img,Number(cfg.Aion)),portal:frame(),swirl:new Map(),column:new Map()};
 cost={n:0,ms:0,max:0,build:performance.now()-began};}
function ornaments(t,l,Q){
 if(cfg.Ornament==='seal'){const {x,y}=l.aion,k=Q/CELL,o=paint(cut('dungeonC',0,480,144,144),cfg.Material==='gold'?'#d9a944':'#7f95d8');t.save();t.globalCompositeOperation='multiply';t.globalAlpha=.55;t.drawImage(o,x*k-93,(y-4)*k-72,186,144);t.restore();}
 if(cfg.Ornament==='balustrade')for(const b of l.bridges)for(const x of [b.x0*Q-13,(b.x1+1)*Q-1]){const h=(b.y1-b.y0+1)*Q;t.drawImage(img('insideC'),480,624,14,100,x,b.y0*Q-18,14,h-20);t.drawImage(img('insideC'),480,724,14,44,x,b.y1*Q+Q-38,14,44);}
 // Heaven_E has only frontal and lateral fences: the frontal one fits the northern edge, behind the characters.
 if(cfg.Ornament==='fence'){const p=l.plates.at(-1),y=p.y0*Q+4,free=[];for(let x=p.x0+p.cut;x<=p.x1-p.cut;x++)if(!l.grid[p.y0-1][x])free.push(x);
  for(let i=0;i<free.length;){let j=i;while(free[j+1]===free[j]+1)j++;const x0=free[i]*Q,w=(free[j]-free[i]+1)*Q;for(let o=0;o<w;o+=144){const k=Math.min(144,w-o);t.drawImage(img('heavenE'),384,0,k,96,x0+o,y-62,k,64);}t.drawImage(img('heavenE'),384,0,6,96,x0+w-6,y-62,6,64);i=j+1;}}}

/* ---- pieces ---- */
const cached=(map,key,make)=>{if(!map.has(key))map.set(key,make());return map.get(key);};
/* hole: opening of the structure, in its own px; the base line is the bottom of the picture. */
function frame(){let o=null;
 if(cfg.Portal==='gothic')return A.arch(img);
 if(cfg.Portal==='arch'){o=canvas(116,96);const c=o.getContext('2d');c.drawImage(img('gate'),16,288,116,96,0,0,116,96);c.clearRect(18,21,75,75);o=paint(o,'#c9d2ee',.55);return {image:o,k:.76,cx:55.5,hole:[18,21,75,75]};}
 if(cfg.Portal==='portico'){o=canvas(144,138);const c=o.getContext('2d');for(const x of [0,96])c.drawImage(img('dungeonC'),0,384,48,96,x,42,48,96);c.drawImage(img('dungeonC'),0,336,144,48,0,0,144,48);o=paint(o,'#c9d2ee',.5);return {image:o,k:.62,cx:72,hole:[36,44,72,94]};}
 if(cfg.Portal==='guardians'){o=canvas(176,96);const c=o.getContext('2d');c.drawImage(img('castle'),144,528,48,96,0,0,48,96);c.drawImage(img('castle'),192,528,48,96,128,0,48,96);o=paint(o,'#c9d2ee',.5);return {image:o,k:.62,cx:88,hole:null};}
 return null;}
const colorOf=p=>cfg.Color==='neutral'?NEUTRAL:p.dest.color;
const swirl=color=>cached(art.swirl,color,()=>A.swirl(img,color));
function drawPortal(c,p,i,t){const color=colorOf(p),near=glows[i]||0,live=cfg.Ambient!=='0',pulse=live?A.pulse(t,i):.5,f=art.portal;
 A.portalLight(c,p,color,pulse,near);if(f?.hole)A.portalHole(c,p,f,color,swirl(color),t,near);
 if(cfg.Portal==='energy'||cfg.Portal==='guardians'){const w=48+3*pulse,h=74+3*pulse;c.save();c.globalAlpha=.85;c.translate(p.x,p.y-38);c.scale(.6,1);c.drawImage(halo('#0a1440',42),-42,-42);c.restore();vortex(c,swirl(color),p.x,p.y-38,w,h,0,.95);c.save();c.beginPath();c.ellipse(p.x,p.y-38,w*.36,h*.36,0,0,7);c.clip();vortex(c,swirl(color),p.x,p.y-38,w*1.1,h*1.1,t,.8);c.restore();}
 if(cfg.Portal==='circle'){const ring=cached(art.column,'ring'+color,()=>paint(cut('dungeonC',144,480,144,144),color));c.save();c.globalAlpha=.75+.25*near;c.drawImage(ring,p.x-46,p.y-24,92,52);const n=5+Math.floor(t*(live?9:0))%5,beam=cached(art.column,n+color,()=>paint(cut('light',n%5*192,Math.floor(n/5)*192,192,192),color));c.globalAlpha=.5+.35*near;c.drawImage(beam,p.x-72,p.y-91,144,120);c.restore();}
 if(f)A.portalFrame(c,p,f,cfg.Color==='full'?cached(art.column,'frame'+color,()=>paint(f.image,color,.45)):f.image);}
function debug(c){const l=plan;c.save();c.font='bold 10px monospace';c.textAlign='center';for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const v=l.grid[y][x];if(!v)continue;const hit=l.solid.has(y*COLS+x);c.fillStyle=hit?'rgba(255,48,72,.55)':v===2?'rgba(90,200,255,.32)':'rgba(70,255,150,.26)';c.fillRect(x*CELL+.5,y*CELL+.5,CELL-1,CELL-1);
   c.fillStyle='#ffe24d';if(!l.grid[y-1]?.[x])c.fillRect(x*CELL,y*CELL,CELL,2);if(!l.grid[y+1]?.[x])c.fillRect(x*CELL,y*CELL+14,CELL,2);if(!l.grid[y][x-1])c.fillRect(x*CELL,y*CELL,2,CELL);if(!l.grid[y][x+1])c.fillRect(x*CELL+14,y*CELL,2,CELL);}
  const tag=(v,x,y,color)=>{c.lineWidth=3;c.strokeStyle='#000';c.strokeText(v,x,y);c.fillStyle=color;c.fillText(v,x,y);};
  for(const p of l.portals){const z=p.zone;c.strokeStyle='#ff5cf0';c.lineWidth=2;c.strokeRect(z.x,z.y,z.w,z.h);tag('portal: '+p.dest.id,p.x,z.y+z.h+11,'#ff9cf6');}
  c.strokeStyle='#4dd2ff';c.strokeRect(l.start.x-6,l.start.y-6,12,12);tag('entrada',l.start.x+36,l.start.y+4,'#4dd2ff');tag('Aion',l.aion.x+34,l.aion.y-4,'#ffcf66');const b=root.CollisionSystem?.box?.(scene.pc)??{x:scene.pc.x,y:scene.pc.y,w:12,h:12};c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(b.x-b.w/2,b.y-b.h/2,b.w,b.h);c.restore();}

/* ---- frame ---- replaces only what the scene draws around the real characters. */
let last=0;
function render(s){const began=performance.now(),c=s.ctx,t=clock,dt=Math.max(0,clock-last),level=Number(cfg.Ambient);last=clock;s.cameraX=CAMERA;s.cameraY=0;
 plan.portals.forEach((p,i)=>{const d=Math.hypot(s.pc.x-p.x,s.pc.y-p.y-14),want=Math.max(0,Math.min(1,(110-d)/80));glows[i]=(glows[i]||0)+(want-(glows[i]||0))*(1-Math.exp(-dt*5));});
 c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=true;c.drawImage(art.sky,0,0);if(level)A.ambient(c,t,false,art.drifts,level>1);c.translate(-CAMERA,0);c.drawImage(art.still,0,0);
  const feet=s.pc.y+6,things=[...plan.portals.map((p,i)=>[cfg.Portal==='circle'?0:p.y,()=>drawPortal(c,p,i,t)]),[plan.aion.y,()=>A.drawAion(c,plan.aion,art.aion,t,!!level)]];for(const [y,draw] of things)if(y<=feet)draw();
  A.shadow(c,s.pc);
  c.setTransform(1,0,0,1,0,0);s.desenhar();c.setTransform(1,0,0,1,-CAMERA,0);for(const [y,draw] of things)if(y>feet)draw();if(cfg.Debug==='1')debug(c);c.setTransform(1,0,0,1,0,0);if(level)A.ambient(c,t,true,art.drifts,level>1);}finally{c.restore();}
 if(cfg.Hud==='compact')root.BMAdventureRefugeHUD.draw(s);else if(cfg.Hud==='full')s.desenharHUD();
 if(talk){const v=talk.sequence.snapshot();root.BMMessageWindow.draw(c,talk.images,talk.pages[v.page],{open:v.open,revealed:v.revealed,complete:v.state==='complete',closing:v.state==='closing',time:talk.time});}
 const ms=performance.now()-began;cost.n++;cost.ms+=ms;cost.max=Math.max(cost.max,ms);}
// Only the portrait and the window: the sentences say that they are a demonstration, they are not lines of Aion.
function speak(s){const images={hud:s.assets.img('hud'),aion:img('face'),lyra:s.assets.img('lyraAdventurePortrait')},pages=root.BMMessageWindow.layout(s.ctx,[{speaker:'Aion',portrait:'aion',side:'right',text:'[Demonstração do laboratório] O retrato de Aion fica do lado direito da caixa de mensagem.'},{speaker:'Lyra',portrait:'lyra',side:'left',text:'[Demonstração do laboratório] O retrato de Lyra continua do lado esquerdo.'}],images);talk={images,pages,time:0,sequence:root.BMMessageSequence.create({pages,skippable:true})};}

/* ---- lifecycle ---- */
const MUSIC='assets/magical.ogg';
function enter(s,keep=false){plan=layout(cfg);build();glows=[];const map=new Grid({COLUMNS:COLS,LINES:ROWS,SIZE:CELL,assets:s.assets,m:matrix(plan)});s.estagio.mapa=s.map=map;s._bmAdventure.roomId='interlude-lab';
 const fits=keep&&[-6,5.9].every(a=>[-6,5.9].every(b=>walkable(plan,Math.floor((s.pc.x+a)/CELL),Math.floor((s.pc.y+b)/CELL))));if(!fits)Object.assign(s.pc,{...plan.start,direcao:3,vx:0,vy:0});
 talk=null;if(cfg.Talk==='1')speak(s);const M=root.BMAdventureMusic;if(!M.owns(s.gamer.tema)||!s.gamer.tema.src.endsWith('magical.ogg'))M.start(s,MUSIC,true);}
function set(values){cfg={...cfg,...values};const q=new URLSearchParams(location.search);for(const k of Object.keys(options))if(cfg[k]===options[k].base)q.delete('bmInterlude'+k);else q.set('bmInterlude'+k,cfg[k]);history.replaceState(null,'',location.pathname+'?'+q);enter(scene,true);}
/* Closed by default and outside the canvas, at the corner of the page. */
function panel(){const d=document.createElement('details');d.style.cssText='position:fixed;right:8px;bottom:8px;background:#17151cee;color:#e4ddce;font:13px Arial;padding:6px 10px;border:1px solid #9e8969;z-index:9';d.innerHTML='<summary>Laboratório</summary>';
 for(const [k,o] of Object.entries(options)){const l=document.createElement('label'),s=document.createElement('select');l.style.cssText='display:flex;justify-content:space-between;gap:12px;margin:4px 0';l.append(o.title,s);for(const [v,name] of Object.entries(o.values))s.append(new Option(name,v,false,cfg[k]===v));s.onchange=()=>{set({[k]:s.value});s.blur();};d.append(l);}
 document.body.append(d);}
function boot(s){scene=s;cfg=config(location.search);for(const [k,f] of Object.entries(files))s.assets.loadImage('interlude:'+k,'assets/'+f);root.BMAdventureIntro?.preload?.();
 const M=root.BMAdventureMode,still=()=>false,room=start=>(...a)=>{const r=start(...a);enter(s);return r;};
 // A temporary partida: no planning, no crossing to a phase, a still camera.
 root.BMAdventurePlanningLifecycle={...root.BMAdventurePlanningLifecycle,start:()=>true};root.BMAdventureDecorationRuntime={...root.BMAdventureDecorationRuntime,front:still};
 root.BMAdventureMode=Object.freeze({...M,start:room(M.start),restart:room(M.restart),stepPhase:still,drawPhase:still,updateCamera:x=>{x.cameraX=CAMERA;x.cameraY=0;return true;}});
 const pressed=new Set();addEventListener('keydown',e=>pressed.add(e.code));addEventListener('keyup',e=>pressed.delete(e.code));addEventListener('blur',()=>pressed.clear());
 const step=s.passo,frame=s.bmRenderFrame,ours=()=>!!plan&&root.BMAdventureMode.active(s)&&s._bmAdventure?.roomId==='interlude-lab';
 s.passo=function(dt){if(!ours())return step.call(this,dt);clock+=dt;if(!talk)return step.call(this,dt);talk.time+=dt;if(talk.sequence.step(dt,{action:!!input.comandos.espada?.valor||pressed.has('Enter'),cancel:pressed.has('Escape')})==='closed')talk=null;render(this);};
 s.bmRenderFrame=function(){return ours()?render(this):frame.call(this);};
 s.paused=true;const wait=()=>{if(s.assets.progresso()<100||!Object.keys(files).every(k=>img(k)?.naturalWidth))return requestAnimationFrame(wait);s.paused=false;root.BMAdventureMode.start(s);panel();};requestAnimationFrame(wait);}
return Object.freeze({CELL,COLS,ROWS,VOID,options,config,layout,walkable,matrix,quadrant,clouds,rock,levitation,star,mote,drift,materials,files,boot,set,enter,status:()=>({cfg,plan,clock,talk:!!talk,glows:[...glows]}),cost:()=>({frames:cost.n,mean:cost.ms/Math.max(1,cost.n),max:cost.max,build:cost.build})});});
