/* Laboratory of the caverns — ambient sound of the partida (15M.2B). One base for the whole cavern and, over it, at most one voice of the place: water, the wind
 * of a wide chasm, or the deep. It plays on the tracks of the game (BMAudio), at the effects volume of the player, and never touches the music. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMCavernasAmbience=api;})(globalThis,function(){'use strict';
/* gain: loudness of each file brought to a few dB under the music, from the measures of 15M.2A. Worked out, not chosen by ear. */
const VOICES={gotas:{name:'Gotas',file:'Drips.ogg',gain:1},rio:{name:'Água',file:'River.ogg',gain:.55},vento:{name:'Vento',file:'Wind.ogg',gain:.13},escuro:{name:'Profundezas',file:'Darkness.ogg',gain:.2}};
const NEAR=2,FAR=8,WATER=10,CHASM=16,LEAD=.25,STAY=4,MOVE=1,CUT=.35,ARENA=.4,Z=32,clamp=v=>v<0?0:v>1?1:v;
/* Cells that each voice comes from: bodies of water and chasms wide enough, and the deep regions. */
function sources(m,T){const t=m.map.terrain,h=t.length,w=t[0].length,out={rio:[],vento:[],escuro:[]},seen=new Set(),body=(x,y,ok)=>{const l=[[x,y]];seen.add(x+','+y);for(const [a,b] of l)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(a+i)+','+(b+j);if(!seen.has(k)&&ok(t[b+j]?.[a+i])){seen.add(k);l.push([a+i,b+j]);}}return l;};
 const wet=v=>v===T.SHALLOW||v===T.DEEP,pit=v=>v===T.ABYSS;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(m.regions?.regions[m.regions.at[y][x]]?.identity==='profunda'&&T.walkable(t[y][x]))out.escuro.push([x,y]);if(seen.has(x+','+y))continue;if(wet(t[y][x])){const l=body(x,y,wet);if(l.length>=WATER)out.rio.push(...l);}else if(pit(t[y][x])){const l=body(x,y,pit);if(l.length>=CHASM)out.vento.push(...l);}}
 return out;}
/* How present each voice is at a place, 0 to 1. The deep is all around whoever is in it. */
function presence(src,x,y){const o={};for(const k of Object.keys(src)){let d=1e9;for(const [a,b] of src[k])d=Math.min(d,Math.hypot(a+.5-x,b+.5-y));o[k]=clamp((FAR-d)/(FAR-NEAR))*(k==='escuro'?.9:1);}return o;}
/* Who speaks over the base. After one starts, no other does for STAY seconds; then only one that is clearly more present takes its place. */
function choose(state,near,dt){state.age=(state.age??STAY)+dt;const best=Object.keys(near).sort((a,b)=>near[b]-near[a])[0];if(state.voice&&near[state.voice]<=0)state.voice=null;if(best!==state.voice&&state.age>=STAY&&near[best]>(state.voice?near[state.voice]+LEAD:.08)){state.voice=best;state.age=0;}return state.voice;}
/* s: the scene; where(s): the map of the laboratory under Lyra, or null; T: terrain. make, effect: a track of the game and its effects volume. */
function create({s,where,T,make,effect,quiet=()=>false,held=()=>false}){const tracks={},level={},mix={on:true,geral:1,...Object.fromEntries(Object.entries(VOICES).map(([k,v])=>[k,v.gain]))},state={},known=new WeakMap();let map=null;
 const track=k=>{if(!tracks[k]){const a=tracks[k]=make();a.src='labs/cavernas/recursos/sons/'+VOICES[k].file;a.loop=true;a.volume=0;level[k]=0;}return tracks[k];};
 const move=(k,to,rate,dt)=>{const now=level[k]??0;if(!now&&!to)return 0;const a=track(k),next=to>now?Math.min(to,now+dt/rate):Math.max(to,now-dt/rate);level[k]=next;effect(a,clamp(next*mix[k]*mix.geral));if(next>0&&a.paused)a.play()?.catch?.(()=>{});if(!next&&!a.paused)a.pause();return next;};
 function step(dt){const m=where(s),hush=!mix.on||!m||quiet(s),share=held(s)?ARENA:1;if(m!==map){map=m;state.voice=null;state.age=STAY;}let voice=null,near=0;
  if(m&&!hush){if(!known.has(m))known.set(m,sources(m,T));const p=presence(known.get(m),s.pc.x/Z,s.pc.y/Z);voice=choose(state,p,dt);near=voice?p[voice]:0;}
  move('gotas',hush?0:share,hush?CUT:MOVE,dt);
  // The one that leaves goes silent before the next is heard: never more than the base and one.
  const others=['rio','vento','escuro'],leaving=others.some(k=>k!==voice&&(level[k]??0)>0);for(const k of others)move(k,!hush&&k===voice&&!leaving?near*share:0,hush?CUT:MOVE,dt);
  return {voice,near};}
 const status=()=>Object.fromEntries(Object.keys(VOICES).map(k=>[k,+(level[k]??0).toFixed(2)]));
 return {step,mix,status,close(){for(const a of Object.values(tracks))a.pause();}};}
/* The controls: on or off, and the share of each voice, to compare while walking. They give the keyboard back to the game. */
function panel(a){const box=document.createElement('details'),head=document.createElement('summary'),now=document.createElement('p'),back=()=>document.activeElement?.blur();box.id='som-cavernas';box.style.cssText='position:fixed;right:8px;bottom:8px;background:#221f29;color:#eee6da;padding:8px 10px;font:14px system-ui,Arial;border-radius:6px;z-index:5;min-width:250px';head.textContent='Ambientação sonora';head.style.cursor='pointer';now.setAttribute('role','status');now.style.margin='6px 0 0';
 const line=(text,input,out)=>{const l=document.createElement('label');l.style.cssText='display:grid;grid-template-columns:96px 1fr 44px;gap:8px;align-items:center;margin-top:5px';l.append(text,input,out??'');box.append(l);},on=document.createElement('input');on.type='checkbox';on.checked=a.mix.on;on.addEventListener('change',()=>{a.mix.on=on.checked;back();});box.append(head);line('Ligada',on);
 for(const [k,text] of [['geral','Geral'],...Object.entries(VOICES).map(([k,v])=>[k,v.name])]){const i=document.createElement('input'),o=document.createElement('output');i.type='range';i.min=0;i.max=k==='geral'?2:1;i.step=.01;i.value=a.mix[k];o.textContent=Number(i.value).toFixed(2);i.addEventListener('input',()=>{a.mix[k]=Number(i.value);o.textContent=Number(i.value).toFixed(2);});i.addEventListener('change',back);line(text,i,o);}
 head.addEventListener('click',()=>setTimeout(back));box.append(now);document.body.append(box);return ()=>{const t=Object.entries(a.status()).filter(([,v])=>v>0).map(([k,v])=>`${VOICES[k].name} ${Math.round(v*100)}%`).join(' + ')||'Silêncio';if(now.textContent!==t)now.textContent=t;};}
/* Runs beside the partida, on the clock of the page: a paused game goes quiet too. */
function start(o,show=true){const a=create(o),tell=show?panel(a):()=>{};let last=performance.now(),run=true;const tick=t=>{if(!run)return;a.step(Math.min(.1,Math.max(0,(t-last)/1000)));last=t;tell();requestAnimationFrame(tick);};requestAnimationFrame(tick);addEventListener('pagehide',()=>{run=false;a.close();});return a;}
return Object.freeze({VOICES,sources,presence,choose,create,start});});
