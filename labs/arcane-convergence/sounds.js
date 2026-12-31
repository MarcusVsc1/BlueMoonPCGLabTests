/* Laboratory of the Convergência arcana — sound sets, played through the channels of the game. Chosen by duration, envelope and spectrum:
 * nobody has listened to them yet. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMConvergenceSounds=api;})(globalThis,function(){'use strict';
const events=Object.freeze({start:'Ativação',loop:'Som contínuo',salvo:'Salva (um só para os três)',impact:'Impacto',block:'Bloqueio do escudeiro elite',mana:'Mana recuperada',end:'Encerramento'});
const L='labs/arcane-convergence/recursos/audio/',lib=(name,dur,use)=>[name,{name:name+'.ogg',url:L+name+'.ogg',dur,use}];
const files=Object.freeze(Object.fromEntries([
 lib('Saint2',1.84,'Brilho longo e agudo'),lib('Saint1',1.64,'Brilho longo, médio'),lib('Saint4',1.79,'Brilho que cresce, muito agudo'),lib('Saint5',.82,'Nota clara, ataque imediato'),lib('Powerup',2.21,'Fortalecimento, ataque imediato'),lib('Up4',1.67,'Subida aguda'),lib('Up3',2.01,'Subida longa'),lib('Raise1',1.11,'Subida aguda curta'),lib('Magic2',1.56,'Nota grave e mágica'),lib('Teleport',6,'Transformação longa'),
 lib('Starlight',3.07,'Cintilação muito aguda, sustentada'),lib('Neon',.99,'Zumbido de energia'),lib('Machine',3.66,'Zumbido grave e regular'),lib('Magic3',4.77,'Cintilação longa'),lib('Darkness3',1.34,'Rumor grave'),
 lib('Ice1',.55,'Cristal curtíssimo e agudo'),lib('Ice5',.81,'Cristal agudo'),lib('Laser1',1.09,'Energia com ataque em 0,15 s'),lib('Shot1',.85,'Disparo agudo e fraco'),lib('Flash1',.73,'Clarão de ataque imediato'),lib('Skill1',.9,'Energia aguda e fraca'),lib('Heal1',.55,'Sopro luminoso'),lib('Evasion2',.52,'Sopro agudo'),lib('Sound2',1.02,'Toque sintético agudo'),
 lib('Paralyze1',.34,'Estalo muito curto'),lib('Paralyze2',.3,'Estalo seco agudo'),lib('Thunder10',.97,'Estalo elétrico claro'),lib('Thunder8',.81,'Estalo elétrico'),lib('Miss',.37,'Sopro curto'),lib('Wind7',.13,'Sopro curtíssimo'),lib('Parry',.6,'Choque metálico (já em uso)'),
 lib('Item3',1.11,'Nota de coleta'),lib('Recovery',.86,'Recuperação'),lib('Bell3',1.04,'Sino muito agudo'),lib('Heal3',1.08,'Cura'),lib('Down1',1.68,'Descida longa'),lib('Down2',1.09,'Descida'),lib('Silence',.56,'Corte suave'),lib('Absorb1',1.46,'Absorção que decai')]));
/* [file, volume, rate] */
const sets=Object.freeze({
 A:{name:'Arcano e cristalino',start:['Saint2',.6],loop:['Starlight',.1,.8],salvo:['Ice1',.3],impact:['Paralyze1',.35],block:['Parry',.5],mana:['Bell3',.22],end:['Down1',.3,1.2]},
 B:{name:'Energético e impactante',start:['Powerup',.55],loop:['Neon',.14,.8],salvo:['Laser1',.34],impact:['Thunder10',.22,1.2],block:['Parry',.6,.9],mana:['Item3',.3],end:['Down2',.4]},
 C:{name:'Etéreo e luminoso',start:['Saint1',.6],loop:['Magic2',.12],salvo:['Heal1',.34,1.15],impact:['Miss',.35],block:['Parry',.45],mana:['Recovery',.3],end:['Silence',.45]},
 D:{name:'Energia estelar (composição da biblioteca)',start:['Up4',.55],loop:['Machine',.12,1.4],salvo:['Flash1',.26,1.15],impact:['Paralyze2',.22],block:['Parry',.5],mana:['Bell3',.2,.9],end:['Absorb1',.4]}});
const GAP=.09;
/* 15K.7.4E.1C — what may be done with the same file when the salvos come close together. The file itself never changes. */
const LIMIT=2,TONES=[1,1.05,.96,1.03,.98,1.07],voices=Object.freeze({A:{name:'Original, sem alteração'},B:{name:'Original a 60% do volume'},C:{name:'Original, no máximo duas ao mesmo tempo'},D:{name:'Original com pequena variação de tom'},E:{name:'Original, volume conforme a sobreposição'}});
/* E keeps the added energy of the overlapping copies at that of a single one. */
const voiced=(k,p,{n,every,dur})=>k==='B'?[p[1]*.6,p[2]]:k==='D'?[p[1],p[2]*TONES[n%TONES.length]]:k==='E'?[p[1]*Math.min(1,Math.sqrt(every/dur)),p[2]]:[p[1],p[2]];
function pick(cfg,event){const own=cfg.picks?.[event];if(own==='nenhum')return null;const v=sets[cfg.sound]?.[event];return own?[own,v?.[1]??.35,own===v?.[0]?v[2]??1:1]:v?[v[0],v[1],v[2]??1]:null;}
/* cfg(): current choices. track(): a new player of the game, for the continuous sound only. */
function create(assets,cfg,{track,volume}){const key=f=>'convergence:'+f,last=new Map();let now=0,loop=null,wanted=false,level=0,log=[],n=0;
 const load=f=>{if(!assets.audios[key(f)])assets.loadAudio(key(f),files[f].url);};
 const silence=()=>{if(loop&&!loop.audio.paused)loop.audio.pause();};
 return Object.freeze({prepare(){for(const e of Object.keys(events)){const p=pick(cfg(),e);if(p)load(p[0]);}},
  play(event,every=9){let p=pick(cfg(),event);if(!p||now-(last.get(event)??-9)<(event==='salvo'?1e-6:GAP))return;last.set(event,now);load(p[0]);if(event==='start')n=0;if(event==='salvo'){p=[p[0],...voiced(cfg().voice,p,{n:n++,every,dur:files[p[0]].dur})];if(cfg().voice==='C'){const same=(assets.channels??[]).filter(c=>c.audio.src.endsWith('/'+files[p[0]].name)&&!c.audio.paused&&!c.audio.ended).sort((a,b)=>a.fim-b.fim);while(same.length>=LIMIT){const c=same.shift();c.audio.pause();c.fim=0;}}}const v=p[1]*Number(cfg().volume);log.push({t:now,event,file:p[0],volume:v,rate:p[2]});if(log.length>300)log.shift();if(v>0)assets.play(key(p[0]),v,p[2]);},
  loop(on){wanted=on;},
  // Fades with the simulation, so that a pause never leaves it behind.
  step(dt,clock){now=clock;const p=cfg().ambient==='1'?pick(cfg(),'loop'):null,goal=wanted&&p?1:0;level=goal>level?Math.min(1,level+dt/.4):Math.max(0,level-dt/.3);if(!p||!(level>0)){silence();return;}
   if(loop?.file!==p[0]){silence();loop={file:p[0],audio:track()};loop.audio.src=files[p[0]].url;loop.audio.loop=true;}loop.audio.playbackRate=p[2];volume(loop.audio,p[1]*level*Number(cfg().volume));if(loop.audio.paused)loop.audio.play()?.catch?.(()=>{});},
  hush:silence,status:()=>({level,playing:!!loop&&!loop.audio.paused,file:loop?.file??null}),log:()=>log});}
return Object.freeze({events,files,sets,voices,voiced,LIMIT,pick,create,GAP});});
