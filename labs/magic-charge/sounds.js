/* Laboratory of the magic charge — sound sets. Uses the channels of the game (AssetsManager.play) without changing them.
 * The choices were made from envelope, duration and spectrum: nobody has listened to them yet. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMMagicLabSounds=api;})(globalThis,function(){'use strict';
const events=Object.freeze({start:'Início do carregamento',stage1:'1º estágio atingido',stage2:'2º estágio atingido',hold:'Manutenção (uma vez, sem repetir)',shot1:'Disparo da carga menor',shot2:'Disparo da carga máxima',impact:'Impacto da carga menor',blast:'Explosão',wall:'Dissipação na parede',block:'Bloqueio do escudeiro elite',cancel:'Cancelamento',empty:'Mana insuficiente'});
const L='labs/magic-charge/recursos/audio/',lib=(name,dur,use)=>[name,{name:name+'.ogg',url:L+name+'.ogg',origin:'biblioteca',dur,use}],own=(id,file,dur,use)=>[id,{name:file,url:'assets/'+file,origin:'projeto',dur,use}];
const files=Object.freeze(Object.fromEntries([
 lib('Wind7',.13,'Sopro curtíssimo'),lib('Wind4',.25,'Já é som do jogo (Wind4)'),lib('Absorb1',1.46,'Absorção que decai'),lib('Absorb2',1.16,'Já é o reinício das runas'),lib('Saint1',1.64,'Brilho longo'),lib('Saint2',1.84,'Brilho longo e agudo'),lib('Saint3',.53,'Já é o apagar das runas'),lib('Saint5',.82,'Nota clara, ataque rápido'),lib('Reflection',.74,'Já é o espelho'),
 lib('Ice2',.88,'Cristal com corpo'),lib('Ice3',.7,'Cristal curto'),lib('Flash2',1.65,'Clarão agudo'),lib('Shot1',.85,'Disparo agudo e fraco'),lib('Shot3',.91,'Disparo energético'),lib('Fire2',1.32,'Fogo muito grave'),lib('Fire3',1.14,'Fogo com ataque rápido'),lib('Explosion1',1.6,'Explosão com ataque rápido'),lib('Explosion2',1.82,'Explosão com ataque lento (0,47 s)'),
 lib('Thunder1',1.09,'Já é som de chefe'),lib('Thunder8',.81,'Estalo elétrico'),lib('Thunder10',.97,'Estalo elétrico claro'),lib('Raise1',1.11,'Subida aguda'),lib('Raise2',1.13,'Subida grave'),lib('Skill2',.99,'Energia aguda'),lib('Skill3',1.1,'Energia com ataque imediato'),lib('Up1',1.06,'Subida média'),lib('Sound1',.83,'Toque sintético'),lib('Sound2',1.02,'Toque sintético agudo'),
 lib('Heal3',1.08,'Lembra cura'),lib('Powerup',2.21,'Fortalecimento longo'),lib('Parry',.6,'Choque metálico grave'),lib('Paralyze2',.3,'Estalo seco agudo'),lib('Buzzer1',.32,'Recusa grave'),lib('Cancel1',.2,'Cancelamento curto'),lib('Evasion1',.41,'Sopro médio'),lib('Evasion2',.52,'Sopro agudo'),lib('Miss',.37,'Sopro curto'),lib('Bell2',1.01,'Sino'),lib('Down2',1.09,'Descida'),lib('Recovery',.86,'Lembra cura'),lib('Neon',.99,'Zumbido elétrico'),
 own('p-fire','fire.ogg',.54,'Disparo normal do jogo'),own('p-explosao','explosion.mp3',1,'Impacto normal do jogo'),own('p-magic','magic.ogg',1,'Runas completas e arena'),own('p-Magic1','Magic1.ogg',1,'Chefe'),own('p-Magic4','Magic4.ogg',1.33,'Chefe'),own('p-Shot2','Shot2.ogg',.54,'Chefe'),own('p-flash','flash.ogg',1,'Espelhos'),own('p-Thunder2','Thunder2.ogg',1,'Chefe')]));
/* [file, volume, rate]. Without an entry the event is silent, or keeps what the game already plays (common impact, shield). */
const sets=Object.freeze({
 A:{name:'Discreto',stage1:['Wind7',.5],stage2:['Saint5',.42],shot1:['p-fire',1,.92],shot2:['Shot3',.6,.9],blast:['Fire3',.55],wall:['Miss',.28],cancel:['Cancel1',.35],empty:['Buzzer1',.22]},
 B:{name:'Mágico',start:['Raise2',.26],stage1:['Ice3',.48],stage2:['Flash2',.5],shot1:['Shot3',.5,1.15],shot2:['Skill2',.55],impact:['Ice2',.4],blast:['Explosion1',.55,1.1],wall:['Evasion1',.3],block:['Parry',.55],cancel:['Cancel1',.4],empty:['Buzzer1',.25]},
 C:{name:'Impactante',start:['Up1',.32],stage1:['Thunder8',.45],stage2:['Raise1',.55],shot1:['Fire3',.55,1.1],shot2:['Fire2',.85],impact:['Fire3',.4,1.25],blast:['Explosion1',.8,.92],wall:['Evasion2',.32],block:['Parry',.7,.9],cancel:['Down2',.28,1.3],empty:['Buzzer1',.3]},
 D:{name:'Cristalino',start:['Absorb1',.24],stage1:['Saint5',.48],stage2:['Skill3',.42],shot1:['Shot1',1],shot2:['Shot3',.65],impact:['Ice3',.38,1.2],blast:['Thunder10',.55],wall:['Miss',.3],block:['Parry',.5,1.15],cancel:['Cancel1',.35],empty:['Paralyze2',.2]}});
// The concentration is only heard after the button has been held for a while, so that taps stay clean. It never changes the times of the charge.
const START=.25,GAP=.07;
/* What an event plays with these choices: [file, volume, rate], or null. */
function pick(cfg,event){const own=cfg.picks?.[event];if(own==='nenhum')return null;const v=sets[cfg.sound]?.[event];return own?[own,v?.[1]??.5,own===v?.[0]?v[2]??1:1]:v?[v[0],v[1],v[2]??1]:null;}
function create(assets){const last=new Map(),recent=[];let log=[];const key=f=>'magic-lab:'+f;
 const load=f=>{if(!assets.audios[key(f)])assets.loadAudio(key(f),files[f].url);};
 return Object.freeze({
  prepare(cfg){for(const e of Object.keys(events)){const p=pick(cfg,e);if(p)load(p[0]);}},
  /* Returns true when the set answers for the event. Two equal sounds almost together become one, and a third explosion in a row is softer. */
  play(cfg,event,now){const p=pick(cfg,event);if(!p)return cfg.picks?.[event]==='nenhum';if(now-(last.get(event)??-9)<GAP)return true;last.set(event,now);load(p[0]);let volume=p[1]*Number(cfg.volume);
   if(event==='blast'){while(recent.length&&now-recent[0]>.35)recent.shift();volume*=[1,.7,.5,.4][Math.min(3,recent.length)];recent.push(now);}
   if(volume>0){assets.play(key(p[0]),volume,p[2]);log.push({t:now,event,file:p[0],volume:+volume.toFixed(3),rate:p[2]});if(log.length>400)log.shift();}return true;},
  stop(cfg,event){const p=pick(cfg,event),src=p&&assets.audios[key(p[0])]?.src;if(src)for(const c of assets.channels)if(c.audio.src===src&&!c.audio.paused)c.audio.pause();},
  reset(){last.clear();recent.length=0;},log:()=>log,clearLog(){log=[];},note(e){log.push(e);}});}
return Object.freeze({events,files,sets,START,GAP,pick,create});});
