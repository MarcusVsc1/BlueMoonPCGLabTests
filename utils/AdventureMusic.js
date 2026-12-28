/* BM_PHASE_MUSIC_V1 — the music of the Adventure on the theme player of the game (Web Audio, with the loop metadata of each file).
 * One track per visual theme of the phase, never per geometry of a map: a new theme only needs an entry in `tracks`. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureDecorationCatalog'):root.BMAdventureDecorationCatalog);if(common)module.exports=api;else root.BMAdventureMusic=api;})(globalThis,function(root,C){'use strict';
// The files on disk have a space in their names; loop points are the ones written in them.
const tracks=Object.freeze({fortaleza:Object.freeze({src:'assets/dungeon%201.ogg',loop:true})});
const trackOf=phase=>{const id=C.forPhase(phase)?.id;return id&&Object.hasOwn(tracks,id)?tracks[id]:null;};

const music=new WeakMap(); // theme player -> {own, src, raw, fade}; anyone else changing the track takes it back
const ours=t=>{const m=t&&music.get(t);return m&&m.src===t.src?m:null;};
const nominal=t=>typeof BMSettings==='undefined'?1:BMSettings.nominal(t);
const playing=t=>!!t&&!t.paused&&!t.ended;
function start(s,src,loop=true){const t=s.gamer?.tema;if(!t)return;try{t.pause();t.src=src;t.loop=loop;t.volume=nominal(t);music.set(t,{own:true,src:t.src,raw:src,fade:null});BMGameOver.playAudio(t,'música da aventura');}catch(error){root.console?.warn?.('[Blue Moon] música da aventura',error);}}
function silence(t){try{t.pause();if(t.removeAttribute)t.removeAttribute('src');else t.src='';t.volume=nominal(t);}catch(_){}music.delete(t);}
function fade(s,time){const t=s.gamer?.tema;if(!playing(t))return;music.set(t,{own:ours(t)?.own??false,src:t.src,raw:ours(t)?.raw,fade:{t:0,time,from:t.volume}});}
// Share of the chosen volume, for a track of ours that is not fading.
function level(s,share){const t=s.gamer?.tema,m=ours(t);if(m&&!m.fade)t.volume=nominal(t)*share;}
function step(s,dt){const t=s.gamer?.tema,m=ours(t);if(!m?.fade)return;m.fade.t+=dt;const q=m.fade.t/m.fade.time;if(q>=1)silence(t);else t.volume=m.fade.from*(1-q);}
// Restart, title or a new partida.
function reset(s){const t=s.gamer?.tema;if(ours(t))silence(t);else if(t)music.delete(t);}

// Decoded in the antechamber, so that it starts on time.
function prepare(s,phase=s._bmAdventure?.phaseIndex){const k=trackOf(phase),a=s.assets,key='phase-music:'+k?.src;if(k&&a&&!a.audios?.[key])a.loadAudio?.(key,k.src);}
// On every arrival at a map of the phase: the same track already playing is left alone.
function phase(s){const k=trackOf(s._bmAdventure.phaseIndex),t=s.gamer?.tema,m=ours(t);if(k&&!(m?.raw===k.src&&!m.fade&&playing(t)))start(s,k.src,k.loop);}
return Object.freeze({tracks,trackOf,start,fade,level,step,reset,prepare,phase,playing,owns:t=>ours(t)?.own===true});});
