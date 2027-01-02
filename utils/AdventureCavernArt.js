/* BM_CAVERN_ART_V1 — the pictures of the caverns on the page. They are asked for one at a time, the most urgent first, kept while Lyra can need them and
 * then let go. What a puzzle will change is painted before it happens; a change nobody foresaw shows the old ground until the new one comes. Looks only. */
(function(root){'use strict';
const Atlas=root.BMAdventureCavernAtlas,Shop=root.BMAdventureCavernWorkshop,Painter=root.BMAdventureCavernPainter,Scenery=root.BMAdventureCavernScenery;
const {Z,NORTH}=Painter,VERSION='?bmCavernArt=2',WORKER='utils/AdventureCavernArtWorker.js'+VERSION,TURN=180,PATIENCE=6000,clock=()=>root.performance.now();
const canvas=(w,h)=>{const c=root.document.createElement('canvas');c.width=w;c.height=h;return c;},painted=f=>{const c=canvas(f.w,f.h);c.getContext('2d').putImageData(new root.ImageData(f.data,f.w,f.h),0,0);return c;};
let desk=null,held=[],parts=[],busy=null,sheet=null,serial=0;const entries=new WeakMap();
const report=why=>root.console?.warn?.('[Blue Moon] imagem das Cavernas',why);

/* ---- where it is painted ---- a Worker; without one, the page, between two frames; without the sheet, nowhere, and the ground is drawn plain. */
function open(){if(desk)return;const own=desk={send:null,close(){},failed:false};
 if(typeof root.Image==='function'&&!sheet){sheet=new root.Image();sheet.src=Atlas.SRC+VERSION;}
 const here=async()=>{try{const r=await root.fetch(Atlas.SRC+VERSION);if(!r.ok)throw Error('Folha das Cavernas ausente.');const work=Shop.create(await Atlas.art(await r.arrayBuffer()));if(desk!==own)return;own.send=q=>root.setTimeout(()=>{if(desk===own)receive(work(q));});pump();}catch(error){own.failed=true;report(error);}};
 if(typeof root.Worker!=='function'||typeof root.fetch!=='function'){own.failed=typeof root.fetch!=='function';if(!own.failed)here();return;}
 const lost=why=>{if(desk!==own||!own.worker)return;report(why);own.worker.terminate();own.worker=null;own.send=null;own.close=()=>{};busy=null;here();};
 try{const w=own.worker=new root.Worker(WORKER);own.close=()=>w.terminate();w.onmessage=e=>{if(desk===own&&own.worker)e.data.failed?lost(e.data.failed):receive(e.data);};w.onerror=e=>{e.preventDefault?.();lost(e.message);};own.send=q=>w.postMessage(q);}catch(error){own.worker=null;report(error);here();}}
function close(){desk?.close();desk=null;busy=null;sheet=null;for(const e of held)free(e);held=[];parts=[];}
function free(e){e.base=null;e.raw=null;e.moments=[];e.ready.clear();e.turn=null;}

/* ---- what is asked ---- */
const entryOf=q=>{let e=entries.get(q);if(!e)entries.set(q,e={id:++serial,scenery:q,base:null,moments:[],raw:null,box:null,lights:[],shown:null,ready:new Map(),turn:null,since:null});return e;};
/* The pictures that can be needed, the most urgent first; the others are let go. Each one: a scenery (see AdventureCavernScenery). */
function hold(list){open();const next=list.map(entryOf);for(const e of held)if(!next.includes(e)){free(e);if(busy?.entry!==e)desk?.send?.({id:e.id,drop:true});}for(const e of next.slice(1))e.ready.clear();held=next;parts=parts.filter(p=>p.entry===next[0]);if(held[0]?.base)foresee(held[0]);pump();}
const whole=e=>e&&!e.base?{entry:e}:null;
function pump(){if(busy||!desk?.send)return;const job=parts.find(p=>p.now)??whole(held[0])??parts[0]??whole(held.find(e=>!e.base));if(!job)return;
 parts=parts.filter(p=>p!==job);busy=job;const {scenery:{map,regions,options},id}=job.entry;desk.send({id,map,regions,options,...(job.key?{key:job.key,live:job.live,view:job.view}:{})});}
function receive(r){const {entry:e,key,live}=busy??{};busy=null;if(e&&held.includes(e)&&r?.id===e.id){
  if(!key)Object.assign(e,{W:r.W,H:r.H,box:r.box,base:painted(r.frames[0]),raw:r.frames.slice(1),moments:[],lights:r.lights,shown:flat(e.scenery.map.terrain),since:null,ms:r.ms});
  else if(e===held[0])e.ready.set(key,{key,live,view:r.view,layers:r.frames.map(painted),lights:r.lights,ms:r.ms});
  if(e===held[0])foresee(e);}else if(e)desk?.send?.({id:e.id,drop:true});
 pump();}
/* now: it already happened, and is on the screen without its picture. */
function part(e,live,now){const key=flat(live).join('');if(e.ready.has(key)||busy?.entry===e&&busy.key===key)return;const old=parts.find(p=>p.key===key);if(old){old.now||=now;return pump();}
 const cells=[];live.forEach((row,y)=>row.forEach((v,x)=>{if(v!==e.shown[y*row.length+x])cells.push([x,y]);}));if(cells.length)parts.push({entry:e,key,live,now,view:Painter.touched(cells,e.W,e.H)});pump();}
function foresee(e){const w=e.scenery.map.terrain[0].length,ground=e.scenery.map.terrain.map((_,y)=>Array.from(e.shown.subarray(y*w,(y+1)*w)));for(const live of Scenery.next(e.scenery,ground))part(e,live,false);}
const flat=m=>Uint8Array.from(m.flat()),same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);

/* ---- drawing ---- */
function ready(q){if(!desk)open();if(desk.failed)return true;const e=entryOf(q);if(e.base)return true;if(!held.includes(e)||held[0]!==e)hold([q,...held.filter(o=>o!==e).map(o=>o.scenery)]);e.since??=clock();return clock()-e.since>PATIENCE;}
/* One canvas of the water at most in each frame. */
function settle(e,all){while(e.raw?.length){e.moments.push(painted(e.raw.shift()));if(!all)break;}}
function commit(e,p){const put=(c,l,x,y)=>c.getContext('2d').drawImage(l,x,y),{x0,y0}=p.view;settle(e,true);put(e.base,p.layers[0],x0,y0);e.moments.forEach((c,i)=>put(c,p.layers[i+1]??p.layers[0],x0-e.box.x0,y0-e.box.y0));
 e.lights=p.lights;e.shown=flat(p.live);e.ready.clear();parts=parts.filter(q=>q.entry!==e);foresee(e);}
const layer=(c,e,p,f,alpha,x,y)=>{c.save();c.globalAlpha*=alpha;c.drawImage(p.layers[f]??p.layers[0],x+p.view.x0,y+p.view.y0);c.restore();};
/* Draws the ground of the scenery. ground: how it is now; after: without the walls that are dissolving, and how much of them is left. false: there is no picture yet. */
function draw(c,q,x,y,ground,after=null,left=1){const e=entryOf(q);if(!e.base)return false;const ms=clock(),f=[0,1,2,1][Math.floor(ms/260)%4];settle(e);const now=flat(ground);
 if(!same(now,e.shown)){const key=now.join(''),p=e.ready.get(key);if(!p){e.turn=null;part(e,ground,true);}else{if(e.turn?.part!==p)e.turn={part:p,t:ms-(e.faded?.key===key?e.faded.alpha*TURN:0)};if(ms-e.turn.t>=TURN){commit(e,p);e.turn=null;}}}else e.turn=null;
 c.drawImage(e.base,x,y);if(f&&e.moments[f-1])c.drawImage(e.moments[f-1],x+e.box.x0,y+e.box.y0);
 if(e.turn)layer(c,e,e.turn.part,f,(ms-e.turn.t)/TURN,x,y);
 e.faded=null;if(after){const key=flat(after).join(''),p=e.ready.get(key);if(p){layer(c,e,p,f,1-left,x,y);e.faded={key,alpha:1-left};}else part(e,after,true);}
 glow(c,e.lights,ms,x,y);return true;}
/* The breath of the lights: the light itself is already in the picture. */
const spots=new Map();function spot(name,[r,g,b]){let c=spots.get(name);if(!c){c=canvas(128,128);const d=c.getContext('2d'),q=d.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=8;i++)q.addColorStop(i/8,`rgba(${r*255|0},${g*255|0},${b*255|0},${(1-i/8)**2.2})`);d.fillStyle=q;d.fillRect(0,0,128,128);spots.set(name,c);}return c;}
function glow(c,lights,ms,x,y){if(!lights?.length)return;const w=c.canvas.width,h=c.canvas.height;c.save();c.globalCompositeOperation='lighter';for(const l of lights){if(l.r<80)continue;const R=l.r*.62,X=l.x+x,Y=l.y+y;if(X+R<0||Y+R<0||X-R>w||Y-R>h)continue;const k=l.x*.013+l.y*.007,lamp=l.name==='lampada',s=lamp?.5+.28*Math.sin(ms/410+k)+.22*Math.sin(ms/137+k*3):.5+.5*Math.sin(ms/1500+k);c.globalAlpha=(lamp?.05:.06)+(lamp?.07:.08)*s;c.drawImage(spot(l.name,l.color),X-R,Y-R,R*2,R*2);}c.restore();}
/* A closed barrier, 32x84, with its foot on the cell at (x, y). */
const pillars=new Map();function pillar(c,x,y,wet){const [sx,sy,w,h]=Atlas.CUTS.pillar,ok=sheet?.complete&&sheet.naturalWidth>0;let p=pillars.get(wet);if(!p&&ok){p=canvas(w,h);const d=p.getContext('2d');d.drawImage(sheet,sx,sy,w,h,0,0,w,h);if(wet){d.globalCompositeOperation='source-atop';d.fillStyle='rgba(64,142,150,.55)';d.fillRect(0,69,w,h-69);}pillars.set(wet,p);}
 c.save();c.fillStyle='rgba(8,8,14,.35)';c.beginPath();c.ellipse(x+16,y+27,17,6,0,0,7);c.fill();if(p)c.drawImage(p,x,y+Z-h);c.restore();}
const status=()=>({open:!!desk,worker:!!desk?.worker,failed:!!desk?.failed,busy:!!busy,held:held.map(e=>({id:e.id,ready:!!e.base,ms:e.ms??null,parts:e.ready.size})),waiting:parts.length,bytes:held.reduce((n,e)=>n+[e.base,...e.moments,...[...e.ready.values()].flatMap(p=>p.layers)].reduce((k,c)=>k+(c?c.width*c.height*4:0),0),0)});
root.BMAdventureCavernArt=Object.freeze({NORTH,open,close,hold,ready,draw,pillar,status});})(globalThis);
