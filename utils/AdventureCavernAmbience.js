/* BM_CAVERN_AMBIENCE_V1 — the sound of the caverns: drops everywhere and, over them, at most one voice of the place, water, the wind of a wide chasm or the
 * deep. On the tracks of the game (BMAudio) and at the effects volume of the player; the music is never touched. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureNaturalTerrain'):root.BMAdventureNaturalTerrain);if(common)module.exports=api;else root.BMAdventureCavernAmbience=api;})(globalThis,function(root,T){'use strict';
// gain: each file a few dB under the music, from the measures of 15M.2A.
const VOICES=Object.freeze({gotas:Object.freeze({src:'assets/cavern-drips.ogg',gain:1}),rio:Object.freeze({src:'assets/cavern-river.ogg',gain:.55}),vento:Object.freeze({src:'assets/cavern-wind.ogg',gain:.13}),escuro:Object.freeze({src:'assets/cavern-deep.ogg',gain:.2})});
const NEAR=2,FAR=8,WATER=10,CHASM=16,LEAD=.25,STAY=4,MOVE=1,CUT=.35,ARENA=.4,Z=32,OVER=Object.freeze(['rio','vento','escuro']),clamp=v=>v<0?0:v>1?1:v;
/* Cells that each voice comes from: bodies of water and chasms wide enough, and the deep regions. */
function sources({ground:t,regions:g}){const h=t.length,w=t[0].length,out={rio:[],vento:[],escuro:[]},seen=new Set(),body=(x,y,ok)=>{const l=[[x,y]];seen.add(x+','+y);for(const [a,b] of l)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(a+i)+','+(b+j);if(!seen.has(k)&&ok(t[b+j]?.[a+i])){seen.add(k);l.push([a+i,b+j]);}}return l;};
 const wet=v=>v===T.SHALLOW||v===T.DEEP,pit=v=>v===T.ABYSS;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(g?.regions[g.at[y][x]]?.identity==='profunda'&&T.walkable(t[y][x]))out.escuro.push([x,y]);if(seen.has(x+','+y))continue;if(wet(t[y][x])){const l=body(x,y,wet);if(l.length>=WATER)out.rio.push(...l);}else if(pit(t[y][x])){const l=body(x,y,pit);if(l.length>=CHASM)out.vento.push(...l);}}
 return out;}
/* How present each voice is at a place, 0 to 1. The deep is all around whoever is in it. */
function presence(src,x,y){const o={};for(const k of OVER){let d=1e9;for(const [a,b] of src[k])d=Math.min(d,Math.hypot(a+.5-x,b+.5-y));o[k]=clamp((FAR-d)/(FAR-NEAR))*(k==='escuro'?.9:1);}return o;}
/* Who speaks over the drops. After one starts, no other does for STAY seconds; then only one that is clearly more present takes its place. */
function choose(state,near,dt){state.age=(state.age??STAY)+dt;const best=[...OVER].sort((a,b)=>near[b]-near[a])[0];if(state.voice&&near[state.voice]<=0)state.voice=null;if(best!==state.voice&&state.age>=STAY&&near[best]>(state.voice?near[state.voice]+LEAD:.08)){state.voice=best;state.age=0;}return state.voice;}
function create({make,effect}){const tracks={},level={},state={},known=new WeakMap();let place=null;
 const move=(k,to,rate,dt)=>{const now=level[k]??0;if(!now&&!to)return;let a=tracks[k];if(!a){a=tracks[k]=make();a.src=VOICES[k].src;a.loop=true;}const next=level[k]=to>now?Math.min(to,now+dt/rate):Math.max(to,now-dt/rate);effect(a,clamp(next*VOICES[k].gain));if(next>0&&a.paused)a.play()?.catch?.(()=>{});if(!next&&!a.paused)a.pause();};
 /* q: the place, or null out of the caverns. Its sound is the one of the place; 'base', the drops alone; 'none', none. still: paused, in conversation, defeated. */
 function step(s,dt,q,still){const hush=!q||still||q.sound==='none',share=s.map?._bmCombatArenas?.some(a=>a.state==='closing'||a.state==='active')?ARENA:1;if(q!==place){place=q;state.voice=null;state.age=STAY;}let voice=null,near=0;
  if(!hush&&!q.sound){if(!known.has(q))known.set(q,sources(q));const p=presence(known.get(q),s.pc.x/Z,s.pc.y/Z);voice=choose(state,p,dt);near=voice?p[voice]:0;}
  move('gotas',hush?0:share,hush?CUT:MOVE,dt);
  // The one that leaves goes silent before the next is heard: never more than the drops and one.
  const leaving=OVER.some(k=>k!==voice&&(level[k]??0)>0);for(const k of OVER)move(k,!hush&&k===voice&&!leaving?near*share:0,hush?CUT:MOVE,dt);
  if(!q&&Object.keys(tracks).length&&Object.values(level).every(v=>!v))close();}
 function close(){for(const k of Object.keys(tracks)){const a=tracks[k];a.pause();if(a.removeAttribute)a.removeAttribute('src');else a.src='';delete tracks[k];level[k]=0;}state.voice=null;state.age=STAY;place=null;}
 return Object.freeze({step,close,status:()=>({tracks:Object.keys(tracks),...Object.fromEntries(Object.keys(VOICES).map(k=>[k,+(level[k]??0).toFixed(2)]))})});}
let own=null;const game=()=>own??=create({make:()=>BMAudio.create(),effect:(a,v)=>BMSettings.effect(a,v)});
return Object.freeze({VOICES,sources,presence,choose,create,step:(...a)=>game().step(...a),close:()=>own?.close(),status:()=>own?.status()??null});});
