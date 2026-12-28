/* BM_BOSS_V1 — identity of every boss and its draw. Data only: a new boss is a new entry; the flow, the state machine, the effects
 * and the audio read it and never name a boss. Lengths in tiles of 32 px, times in seconds, speeds relative to Lyra's base speed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBossCatalog=api;})(globalThis,function(){'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const talos={
 id:'talos',name:'Talos',title:'o Guardião Corrompido',fallen:'derrotado',
 // Every field is optional; a boss with none is eligible everywhere it has an arena.
 eligibility:{phases:[0]},
 arenas:{fortaleza:'talos-fortaleza'},
 attributes:{hp:1200,/* balancing proposal, not approved: see memory/04 */speed:.65,contactDamage:24,defense:35,recoveryDefense:10},
 // body: what blocks and hurts by contact; hurt: what Lyra's attacks reach. Centred on the feet, in px.
 body:{w:36,h:24},hurt:{w:46,h:54,offsetY:-15},
 sprite:{asset:'boss1',cell:96,rows:[0,1,2,3],walk:[0,1,2,1],steps:[0,2],idle:1,size:72,base:14,fps:6},
 portrait:{asset:'portrait',sx:288,sy:0,sw:144,sh:144},
 // The file on disk has a space in its name; its loop metadata are the user's.
 music:{src:'assets/boss%202.ogg',loop:true,fadeOut:1.6},
 images:{boss1:'assets/boss1.png',overload:'assets/boss1-overload.png',portrait:'assets/bossportrait.png',dust:'assets/Earth2.png',crush:'assets/tktk_Impact_27.png',wind:'assets/Blow.png',metal:'assets/tktk_Impact_4.png',circle:'assets/tktk_Chanting_6.png',ring:'assets/tktk_Impact_7.png',blade:'assets/tktk_Sword_4.png',orb:'assets/tktk_Impact_39.png',pillar:'assets/tktk_Light_6.png',gather:'assets/tktk_Charge_4.png',ritual:'assets/PreSpecial1.png',spark:'assets/Thunder2.png',flash:'assets/Flash.png'},
 // gain: relative to the effects volume; gap: shortest time between two plays; pitch: random variation.
 sounds:{step:{src:'assets/Knock.ogg',gain:.25,pitch:[.95,1.05]},smash:{src:'assets/Earth3.ogg',gain:.75},chargePrepare:{src:'assets/Magic1.ogg',gain:.55},charge:{src:'assets/Wind1.ogg',gain:.45},
  wall:{src:'assets/earth2.ogg',gain:.8},wallBreak:{src:'assets/Break.ogg',gain:.3},arcanePrepare:{src:'assets/Magic1.ogg',gain:.45},arcane:{src:'assets/Thunder1.ogg',gain:.7},volley:{src:'assets/Shot2.ogg',gain:.5},
  dissipate:{src:'assets/Thunder2.ogg',gain:.25,gap:.12},bombard:{src:'assets/Thunder5.ogg',gain:.65},radialPrepare:{src:'assets/Magic4.ogg',gain:.5},radial:{src:'assets/Thunder3.ogg',gain:.55},transition:{src:'assets/Thunder6.ogg',gain:.75},
  hurt:{src:'assets/Sword1.ogg',gain:.25,gap:.15},defeat:{src:'assets/Collapse3.ogg',gain:.85}},
 /* Clips: chosen frames of each sheet, never the whole sheet. cell/columns default to 192/5. w,h in px of the drawn cell;
  * ax,ay: point of the cell that sits on the anchor; layer: floor, world (by depth) or top. */
 clips:{
  dust:{sheet:'dust',frames:range(0,6),fps:16,w:110,h:110,ay:.72,alpha:.85,layer:'world'},
  crush:{sheet:'crush',frames:range(0,12),fps:26,w:150,h:150,ay:.76,layer:'world',blend:'lighter'},
  wind:{sheet:'wind',frames:range(0,5),fps:18,w:120,h:88,alpha:.65,layer:'world'},
  metal:{sheet:'metal',frames:range(0,9),fps:26,w:140,h:140,layer:'top',blend:'lighter'},
  circle:{sheet:'circle',frames:range(0,15),fps:16,layer:'floor',alpha:.9,blend:'lighter'},
  ring:{sheet:'ring',frames:range(0,8),fps:24,layer:'floor',blend:'lighter'},
  burst:{sheet:'orb',frames:range(5,8),fps:18,columns:2,w:56,h:56,layer:'top',blend:'lighter'},
  pillar:{sheet:'pillar',frames:range(4,19),fps:24,w:150,h:150,ay:.79,layer:'world',blend:'lighter'},
  gather:{sheet:'gather',frames:range(0,13),fps:14,w:130,h:130,layer:'top',blend:'lighter'},
  ritual:{sheet:'ritual',frames:range(0,16),fps:12,w:190,h:190,ay:.62,layer:'floor',blend:'lighter'},
  spark:{sheet:'spark',frames:[3,4,5,4],fps:14,w:58,h:58,alpha:.75,layer:'top',blend:'lighter'},
  surge:{sheet:'spark',frames:[1,2,3,4,5,4,3],fps:12,w:120,h:120,layer:'top',blend:'lighter'},
  flash:{sheet:'flash',frames:range(6,14),fps:20,w:230,h:230,layer:'top',blend:'lighter'}},
 projectiles:{blade:{sheet:'blade',frames:[1],w:140,h:140,ax:158/192,ay:.5,directional:true,body:12},orb:{sheet:'orb',frames:[1,2],fps:12,columns:2,w:62,h:62,body:12}},
 // lock: the direction follows Lyra until this many seconds before the blow, then is fixed; without it, fixed from the start.
 // nature: physical or arcane, both reduced by Lyra's native Defense. sound/clip names point to the tables above.
 attacks:{
  smash:{type:'cone',nature:'physical',name:'Martelo do Guardião',angle:120,range:2,prepare:.7,recover:1.2,cooldown:3,damage:32,sound:'smash',clips:['dust','crush']},
  charge:{type:'charge',nature:'physical',name:'Investida Inexorável',range:7,speed:3,prepare:1,lock:.45,recover:1.2,cooldown:6,damage:40,prepareSound:'chargePrepare',sound:'charge',trail:'wind',
   wall:{hitstop:.15,shake:.2,amplitude:3,sounds:['wall','wallBreak'],clips:['metal','dust']}},
  arcane:{type:'circle',nature:'arcane',name:'Decreto de Ruína',radius:3,prepare:1,recover:1.4,cooldown:5,damage:28,prepareSound:'arcanePrepare',sound:'arcane',prepareClip:'circle',clip:'ring'},
  volley:{type:'volley',nature:'arcane',name:'Flechas da Sentinela',angles:[-25,0,25],speed:1.5,prepare:.6,lock:.25,recover:.8,cooldown:3.5,damage:24,sound:'volley',projectile:'blade'},
  bombard:{type:'bombard',nature:'arcane',name:'Julgamento dos Céus',count:5,radius:1.25,gap:3.25,prepare:1.3,recover:1.2,cooldown:7,damage:30,prepareSound:'arcanePrepare',sound:'bombard',clip:'pillar'},
  radial:{type:'radial',nature:'arcane',name:'Círculo da Condenação',waves:2,count:8,interval:.5,offset:22.5,speed:1.2,prepare:1,recover:1.5,cooldown:6,damage:26,prepareSound:'radialPrepare',sound:'radial',prepareClip:'gather',projectile:'orb'}},
 /* Any number of stages. skin: another sheet, same layout, that takes over during the transition and stays. enter: every given condition must hold (hp: share of the maximum, time: seconds of combat). pause: time
  * walking between two attacks. weights: how much each attack is wanted, `near`/`far` = distances in px where it fits best. */
 stages:[
  {id:'guardian',pause:[.7,1.3],attacks:{smash:{weight:3,near:0,far:46},charge:{weight:2.2,near:110,far:270},arcane:{weight:1.8,near:0,far:84},volley:{weight:2.2,near:90,far:420}}},
  {id:'overload',skin:'overload',enter:{hp:.5},transition:{duration:1.5,sound:'transition',clips:['ritual','surge']},sparks:{clip:'spark',every:[.9,1.9]},pause:[.35,.8],
   attacks:{smash:{weight:2.4,near:0,far:46},charge:{weight:2.2,near:110,far:290},arcane:{weight:1.7,near:0,far:84},volley:{weight:1.6,near:90,far:420},bombard:{weight:2.2,near:60,far:420},radial:{weight:2.2,near:40,far:260}}}],
 defeat:{duration:2,sound:'defeat',flash:'flash',clip:'spark',tint:'#0b0a18'},
 rewards:{xp:1000,gold:[40,60],equipment:{rarity:'uncommon'}},
 dialogue:'talos',
};
const bosses=freeze({talos});
// One conjunction, open to new criteria: progression and restrictions arrive in the context.
const rules={phases:(v,c)=>v.includes(c.phase),themes:(v,c)=>v.includes(c.theme),minimumLevel:(v,c)=>(c.level??1)>=v,excludes:(v,c)=>!v.some(id=>c.defeated?.includes(id)),when:(v,c)=>v(c)};
function eligible(context,list=bosses){return Object.values(list).filter(b=>b.arenas[context.theme]&&Object.entries(b.eligibility||{}).every(([k,v])=>{if(!rules[k])throw Error('Regra de elegibilidade desconhecida: '+k);return rules[k](v,context);}));}
/* Independent stream: its own key, no shared generator, so drawing (or not) a boss never moves maps, puzzles, enemies or rewards. */
function stream(key){let n=2166136261;for(const c of String(key)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n>>>=0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function draw(seed,context,list=bosses){const options=eligible(context,list).sort((a,b)=>a.id<b.id?-1:1);return options.length?options[Math.floor(stream(`${seed}:${context.phase}:boss-v1`)()*options.length)]:null;}
const fullName=b=>`${b.name}, ${b.title}`;
// Who hurt Lyra, for the Game Over: an attack of the boss, or its body when there is none.
const damageSource=(b,attack=null)=>freeze({type:'boss',id:b.id,name:fullName(b),attack:attack??'contact',detail:attack?b.attacks[attack].name:'Contato'});
return Object.freeze({bosses,get:id=>Object.hasOwn(bosses,id)?bosses[id]:null,eligible,draw,stream,fullName,damageSource});});
