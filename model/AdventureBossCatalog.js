/* BM_BOSS_V2 — identity of every boss and its draw. Data only: a new boss is a new entry; the flow, the state machine, the effects
 * and the audio read it and never name a boss. Lengths in tiles of 32 px, times in seconds, speeds relative to Lyra's base speed. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBehemothCatalog'):root.BMAdventureBehemothCatalog);if(common)module.exports=api;else root.BMAdventureBossCatalog=api;})(globalThis,function(Behemoth){'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
// Where a conventional boss may wait: F1, F2, F4 and F5, whatever the theme.
const CONVENTIONAL=Object.freeze({phases:Object.freeze([0,1,3,4])});
const talos={
 id:'talos',name:'Talos',title:'o Guardião Corrompido',fallen:'derrotado',
 // Every field is optional; a boss with none is eligible everywhere. weight: 1 unless given, the same for all today.
 eligibility:CONVENTIONAL,
 arenas:{fortaleza:'talos-fortaleza',cavernas:'talos-cavernas'},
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
/* Vesper flies his own planned course and multiplies himself. Same fields as any boss; what is his: `movement`, the kinds of attack
 * played by AdventureBossPhantoms, and `finale`, the attack he still has with no life left. */
const vesper={
 id:'vesper',name:'Vesper',title:'o Senhor das Farsas',fallen:'derrotado',
 eligibility:CONVENTIONAL,
 arenas:{fortaleza:'vesper-fortaleza',cavernas:'vesper-cavernas'},
 attributes:{hp:900,/* proposal of the user, like the defense: not approved as balance yet */speed:.8,contactDamage:22,defense:20,recoveryDefense:20},
 // On the floor, under the flight: the sword reaches him as it reaches anyone.
 body:{w:36,h:24},hurt:{w:46,h:54,offsetY:-15},
 // margin: distance kept from the walls, in px. echo: what an illusion is worth.
 movement:{type:'flight',margin:[72,56],lift:10,exposed:{time:2,speed:.45}},
 echo:{opacity:.85,share:.5,grace:.8},
 sprite:{asset:'demon',cell:96,rows:[0,1,2,3],walk:[0,1,2,1],steps:[],idle:1,size:72,base:14,fps:7},
 portrait:{asset:'portrait',sx:144,sy:0,sw:144,sh:144},
 music:{src:'assets/boss%202.ogg',loop:true,fadeOut:1.6}, // provisional: the theme of Talos
 images:{demon:'assets/winged_demon.png',portrait:'assets/bossportrait.png',vortex:'assets/Darkness3.png',moon:'assets/tktk_Darkness_1.png',poof:'assets/tktk_Darkness_6.png',star:'assets/tktk_Darkness_14.png',flame:'assets/tktk_Darkness_15.png',pillar:'assets/tktk_Darkness_18.png',orb:'assets/tktk_Darkness_20.png',flash:'assets/Flash.png'},
 /* Looks made in memory from the original sheet. body, wings: [hue, saturation, brightness] over the purple and the pink of the
  * art; gold, white and black stay. `ember` is the alternative shown for comparison (?bmBossTint=ember). */
 recolors:{fury:{of:'demon',body:[322,1.25,.95],wings:[352,1.25,1.02]},ember:{of:'demon',body:[352,1.45,.82],wings:[22,1.35,1.08]},shade:{of:'demon',body:[262,1.5,.6],wings:[272,1.1,.85],all:true}},
 sounds:{summon:{src:'assets/darkness2.ogg',gain:.5,gap:.4},cast:{src:'assets/Darkness4.ogg',gain:.22,gap:.3},vanish:{src:'assets/reflection.ogg',gain:.4,gap:.35},wing:{src:'assets/Wind4.ogg',gain:.5,gap:.28},fire:{src:'assets/Fire1.ogg',gain:.5,gap:.4},
  fang:{src:'assets/Shot2.ogg',gain:.32,gap:.1},burst:{src:'assets/Darkness4.ogg',gain:.16,gap:.42},hurt:{src:'assets/Sword1.ogg',gain:.25,gap:.15},defeat:{src:'assets/Collapse3.ogg',gain:.85}},
 clips:{
  vortex:{sheet:'vortex',frames:[0,1,2,3,5,6,7,8],fps:12,w:120,h:120,layer:'floor'},
  moon:{sheet:'moon',frames:range(2,17),fps:28,w:96,h:96,layer:'world',alpha:.75},
  poof:{sheet:'poof',frames:range(4,9),fps:18,w:104,h:104,layer:'world',blend:'lighter'},
  fade:{sheet:'poof',frames:range(4,9),fps:18,w:90,h:90,alpha:.6,layer:'floor',blend:'lighter'},
  gather:{sheet:'star',frames:range(0,9),fps:13,w:120,h:120,layer:'top',blend:'lighter'},
  // The conjuring of the fangs: `frames` as it grows, `beat` while there are shots left. size: [first, last], in px.
  charge:{sheet:'star',frames:[1,2,4,5,8,9],beat:[4,6],fps:10,size:[44,104],w:104,h:104,blend:'lighter'},
  burst:{sheet:'poof',frames:[4,6,8],fps:18,w:34,h:34,alpha:.7,layer:'world',blend:'lighter'},
  ritual:{sheet:'vortex',frames:range(0,3),fps:10,w:150,h:150,layer:'floor'},
  aura:{sheet:'star',frames:[4,8,9,8],fps:10,w:150,h:150,alpha:.7,layer:'top',blend:'lighter'},
  blaze:{sheet:'flame',frames:[8,9,10,9],fps:10,w:42,h:42,ay:.76,layer:'world'},
  pillar:{sheet:'pillar',frames:range(2,12),fps:20,w:190,h:190,ay:.735,alpha:.85,layer:'world'},
  spark:{sheet:'poof',frames:range(4,9),fps:16,w:70,h:70,layer:'top',blend:'lighter'},
  flash:{sheet:'flash',frames:range(6,14),fps:20,w:230,h:230,layer:'top',blend:'lighter'}},
 // Only frames of a live projectile: the birth and the explosion of these sheets are never repeated on it.
 projectiles:{fang:{sheet:'star',frames:[4,9],fps:10,w:72,h:72,body:10,blend:'lighter'},orb:{sheet:'orb',frames:[3,4],fps:8,w:52,h:52,body:10}},
 palette:{wave:'214,120,255',ember:'190,70,255'},
 /* `with`, in a stage, changes any of these numbers for that stage. */
 attacks:{
  fangs:{type:'barrage',nature:'arcane',name:'Presas do Engano',shots:3,interval:.25,speed:1.45,shooters:1,prepare:.5,recover:.4,cooldown:1.4,damage:18,sound:'fang',projectile:'fang'},
  cortege:{type:'cortege',nature:'arcane',name:'Cortejo das Sombras',echoes:2,duration:8,prepare:.6,recover:.3,cooldown:13,damage:0,prepareSound:'summon'},
  shuffle:{type:'shuffle',nature:'arcane',name:'Baralho de Sombras',sizes:[3,4],radius:3.7,swaps:8,interval:.1,hold:.9,lock:.3,shots:5,spread:70,speed:1.45,prepare:.45,recover:1.2,cooldown:10,damage:20,prepareSound:'summon',sound:'cast',projectile:'fang'},
  swoop:{type:'swoop',nature:'physical',name:'Rasante Infernal',dives:1,sweep:{w:52,h:34},speed:3,prepare:.8,again:.6,recover:.9,cooldown:7,damage:34,sound:'wing'},
  cage:{type:'cage',nature:'arcane',name:'Cárcere Profano',radius:3.5,count:25,opening:56,close:2,until:.5,flame:14,prepare:1,recover:.8,cooldown:11,damage:20,prepareSound:'fire'},
  prophecy:{type:'prophecy',nature:'arcane',name:'Falsa Profecia',count:6,real:3,radius:1.35,gap:3.2,prepare:1.3,recover:1,cooldown:9,damage:28,prepareSound:'summon',sound:'cast',clip:'pillar'},
  crossing:{type:'crossing',nature:'physical',name:'Travessia dos Condenados',rows:1,gaps:2,speed:1.5,body:{w:36,h:24},prepare:1.1,again:.9,recover:1,cooldown:11,damage:22,prepareSound:'summon',sound:'wing'},
  farce:{type:'farce',nature:'arcane',name:'Grande Farsa',count:8,radius:4.1,swaps:[12,14],interval:.1,gather:.6,prepare:.6,waves:{count:2,shots:7,interval:1},spiral:{prepare:.35,duration:2.6,interval:.2,arms:5,turn:17},collapse:{pause:.3,interval:.16,shots:5,last:16},tail:.8,speed:.8,damage:18,sound:'burst',projectile:'orb'}},
 stages:[
  {id:'jester',pause:[.7,1.3],speed:.8,attacks:{fangs:{weight:2.4},cortege:{weight:2.6,repeat:false,when:c=>!c.echoes},shuffle:{weight:1.8,repeat:false},swoop:{weight:1.7,repeat:false,when:c=>!c.echoes},crossing:{weight:1.4,repeat:false,when:c=>!c.echoes}}},
  {id:'fury',skin:'fury',enter:{hp:.5},transition:{duration:1.2,sound:'cast',clips:['ritual','aura']},pause:[.45,.95],speed:1.05,
   attacks:{fangs:{weight:2,with:{shooters:2}},cortege:{weight:2.2,repeat:false,when:c=>!c.echoes,with:{echoes:4}},shuffle:{weight:1.8,repeat:false,with:{sizes:[5,6],swaps:12,hold:.7,shots:7,spread:100,recover:1}},swoop:{weight:1.7,repeat:false,when:c=>!c.echoes,with:{dives:2}},
    cage:{weight:1.8,repeat:false,when:c=>!c.echoes},prophecy:{weight:1.9,repeat:false,when:c=>!c.echoes},crossing:{weight:1.6,repeat:false,when:c=>!c.echoes,with:{rows:2}}}}],
 finale:'farce',
 defeat:{duration:2,sound:'defeat',flash:'flash',clip:'spark',tint:'#12071c'},
 rewards:{xp:1000,gold:[40,60],equipment:{rarity:'uncommon'}},
 dialogue:'vesper',
};
/* Balthor never leaves his pyramid: four towers fight for him. Same fields as any boss; what is his: `movement`, played by
 * AdventureBalthorFight, and `battle`, the times and measures of AdventureBalthorBattle (seconds, px, px/s, degrees), approved by the user
 * with the life, the Defense and the damages below. He is not a guardian and does not die: beaten, he goes back to sleep and stays. */
const balthor={
 id:'balthor',name:'Balthor',title:'o Dragão Dorminhoco',fallen:'derrotado',
 eligibility:CONVENTIONAL,
 arenas:{fortaleza:'balthor-fortaleza',cavernas:'balthor-cavernas',ruinas:'balthor-ruinas',santuario:'balthor-santuario'},
 attributes:{hp:1500,speed:0,contactDamage:20,defense:20,recoveryDefense:20},
 // Only the trunk; what a shot may reach is in the arena (parts).
 body:{w:62,h:108,offsetY:-52},hurt:{w:62,h:108,offsetY:-52},
 movement:{type:'throne'},
 battle:{mira:.5,preparo:1,rajada:2,/* growth of the burst, inside its 2 s */saida:.22,helice:13/* sideways reach of each line of the burst, from its axis */,descanso:2.5,residual:5,/* between two shots of one tower */cadencia:1,clarao:.3/* flash before each */,tiro:150,reinicio:2,
  colapso:{transferencia:1.5,preparo:1,ida:2.5,pausa:.4,volta:2.5,amplitude:90,curva:2/* 1: constant speed; more: heavier */,sentido:0/* drawn; 1 clockwise; -1 */},abrir:1.2,janela:10,aviso:2,tremor:1,rampa:.7,fechar:.8,
  lamina:{quantas:3,/* second phase */segunda:5,velocidade:250,abertura:.45,preparo:.7},bocejo:{vida:.4,preparo:4,corrente:2.4,sopro:2,virada:1.6},ligacao:{aviso:1,ativa:2.5,folga:1.5}},
 // close: seconds between the slam of the entrance and the first words.
 presentation:{close:1.7},
 portrait:{asset:'portrait',sx:0,sy:144,sw:144,sh:144},
 music:{src:'assets/boss%202.ogg',loop:true,fadeOut:1.6}, // provisional: the theme of Talos
 images:{dragon:'assets/balthor.png',arena:'assets/balthor-arena.png',electric:'assets/balthor-electric.png',sleep:'assets/balthor-sleep.png',portrait:'assets/bossportrait.png'},
 // Chosen by duration and envelope; nobody has listened to them yet. pitch: a fixed rate.
 sounds:{ronco:{src:'assets/Growl.ogg',gain:.24},dormir:{src:'assets/Sleep.ogg',gain:.4,pitch:[.8,.8]},bolha:{src:'assets/Sleep.ogg',gain:.25,pitch:[1.15,1.25],gap:.9},portao:{src:'assets/Close3.ogg',gain:.8,pitch:[.8,.8]},estrondo:{src:'assets/Earth5.ogg',gain:.6,pitch:[.7,.7]},
  sobressalto:{src:'assets/Paralyze1.ogg',gain:.35},despertar:{src:'assets/Monster1.ogg',gain:.7,pitch:[.8,.8]},rugido:{src:'assets/Monster5.ogg',gain:.8,pitch:[.8,.8]},
  energizar:{src:'assets/Paralyze3.ogg',gain:.5,gap:.09},mira:{src:'assets/switch2.ogg',gain:.4,pitch:[1.3,1.3],gap:.09},rajada:{src:'assets/Thunder9.ogg',gain:.55,gap:.09},dissipar:{src:'assets/Break.ogg',gain:.65,gap:.09},recusa:{src:'assets/reflection.ogg',gain:.22,pitch:[1.3,1.3],gap:.09},bloqueio:{src:'assets/reflection.ogg',gain:.32,pitch:[.9,.9],gap:.09},
  transferencia:{src:'assets/Absorb1.ogg',gain:.55},alerta:{src:'assets/Paralyze3.ogg',gain:.55,pitch:[.75,.75]},colapso:{src:'assets/Thunder6.ogg',gain:.6},inversao:{src:'assets/Machine.ogg',gain:.18,pitch:[1.5,1.5]},residual:{src:'assets/Paralyze1.ogg',gain:.35,gap:.09},
  abrir:{src:'assets/Earth4.ogg',gain:.6},fechar:{src:'assets/Collapse1.ogg',gain:.4},vulneravel:{src:'assets/Down2.ogg',gain:.5,pitch:[.7,.7]},aviso:{src:'assets/Monster1.ogg',gain:.35,pitch:[1.1,1.1]},tremor:{src:'assets/Earth5.ogg',gain:.35,pitch:[.8,.8]},escorregar:{src:'assets/fall.ogg',gain:1},
  bocejo:{src:'assets/Wind2.ogg',gain:.7,pitch:[1,1]}/* over when the current begins */,corrente:{src:'assets/Wind2.ogg',gain:.5,pitch:[.9,.9]},sopro:{src:'assets/Thunder8.ogg',gain:.7,pitch:[.6,.6]},fase2:{src:'assets/Monster5.ogg',gain:.8,pitch:[1.05,1.05]},
  giratorio:{src:'assets/Evasion2.ogg',gain:.45,pitch:[.8,.8]},ricochete:{src:'assets/Paralyze2.ogg',gain:.22,pitch:[1.2,1.2],gap:.09},ligacao:{src:'assets/Thunder3.ogg',gain:.4,pitch:[1.2,1.2],gap:.09},ferido:{src:'assets/Damage3.ogg',gain:.4,pitch:[.7,.7],gap:.09},derrota:{src:'assets/Monster2.ogg',gain:.8,pitch:[.6,.6]}},
 clips:{},projectiles:{},
 attacks:{contato:{type:'touch',name:'Contato',damage:20},rajada:{type:'throne',name:'Rajada helicoidal',damage:32},colapso:{type:'throne',name:'Colapso elétrico',damage:35},residual:{type:'throne',name:'Descarga residual',damage:18},giratorio:{type:'throne',name:'Bumerangue elétrico',damage:20},ligacao:{type:'throne',name:'Conexão elétrica',damage:18},bocejo:{type:'throne',name:'Grande Bocejo',damage:40}},
 stages:[{id:'drowsy',pause:[0,0],attacks:{}}],
 // stays: no death; reaction: seconds before the last words; duration: from them to the reward, while he falls asleep.
 defeat:{stays:true,reaction:1.1,duration:1.4},
 rewards:{xp:1000,gold:[40,60],equipment:{rarity:'uncommon'}},
 dialogue:'balthor',
};
/* Behemoth is one boss with six forms, one for each theme: a single entry of the draw, with the weight of any other. `forms` is what is
 * fought; the entry itself carries the first of them only so that it reads like any boss. Only Lyra speaks. */
const colossus={fallen:'derrotado',eligibility:CONVENTIONAL,arenas:Object.fromEntries(Object.keys(Behemoth.variants).map(theme=>[theme,'behemoth-'+theme])),dialogue:'behemoth',
 // The arrival is the presentation: he comes, Lyra speaks, he roars, she answers.
 presentation:{present:0},
 music:{src:'assets/boss%202.ogg',loop:true,fadeOut:1.6}, // provisional: the theme of Talos
 projectiles:{},
 // stays: his arena paints itself, so the encounter never paints his remains; duration: he falls and fades (AdventureBehemothView), counted from the blow and not from the end of the conversation.
 defeat:{stays:true,reaction:.9,duration:3,since:true},
 rewards:{xp:1000,gold:[40,60],equipment:{rarity:'uncommon'}}};
const form=theme=>({...Behemoth.boss(theme),...colossus}),behemoth={...form('fortaleza'),forms:Object.fromEntries(Object.keys(Behemoth.variants).map(theme=>[theme,form(theme)]))};
const bosses=freeze({talos,vesper,balthor,behemoth});
// The boss as he is in one theme.
const formOf=(b,theme)=>b?.forms?.[theme]??b;
/* The boss as he is in one phase: more life, more Defense (the lower one of his openings too, in the same proportion) and heavier blows, and a richer reward. What he does, when and how fast stays the same. by: the
 * growth of the phase (AdventureCampaign). Rounding is left to the blow itself. */
function grown(b,{hp,damage,defense,xp,gold,chest}){if(hp===1&&damage===1&&defense===1&&xp===1)return b;const each=(o,f)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,f(v)])),life=Math.round(b.attributes.hp*hp),hit=n=>n*damage,guard=n=>Math.round(n*defense);
 return freeze({...b,attributes:{...b.attributes,hp:life,defense:guard(b.attributes.defense),recoveryDefense:guard(b.attributes.recoveryDefense),contactDamage:hit(b.attributes.contactDamage)},attacks:each(b.attacks,a=>({...a,damage:hit(a.damage)})),...(b.rules&&{rules:{...b.rules,hp:life,defense:guard(b.rules.defense),damage:each(b.rules.damage,hit)}}),
  rewards:{...b.rewards,xp:Math.round(b.rewards.xp*xp),...(gold&&{gold}),...(chest&&{equipment:{shares:chest}})}});}
// One conjunction, open to new criteria: progression and restrictions arrive in the context. Nobody is met twice in a partida.
const rules={phases:(v,c)=>v.includes(c.phase),themes:(v,c)=>v.includes(c.theme),minimumLevel:(v,c)=>(c.level??1)>=v,excludes:(v,c)=>!v.some(id=>c.defeated?.includes(id)),when:(v,c)=>v(c)};
function eligible(context,list=bosses){return Object.values(list).filter(b=>!context.defeated?.includes(b.id)&&Object.entries(b.eligibility||{}).every(([k,v])=>{if(!rules[k])throw Error('Regra de elegibilidade desconhecida: '+k);return rules[k](v,context);}));}
/* Independent stream: its own key, no shared generator, so drawing (or not) a boss never moves maps, puzzles, enemies or rewards. */
function stream(key){let n=2166136261;for(const c of String(key)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}n>>>=0;return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function draw(seed,context,list=bosses){const options=eligible(context,list).sort((a,b)=>a.id<b.id?-1:1),weight=b=>b.weight??1;let pick=stream(`${seed}:${context.phase}:boss-v1`)()*options.reduce((n,b)=>n+weight(b),0);return options.find(b=>(pick-=weight(b))<0)??options.at(-1)??null;}
const fullName=b=>`${b.name}, ${b.title}`;
// Who hurt Lyra, for the Game Over: an attack of the boss, or its body when there is none.
const damageSource=(b,attack=null)=>freeze({type:'boss',id:b.id,name:fullName(b),attack:attack??'contact',detail:attack?b.attacks[attack].name:'Contato'});
return Object.freeze({bosses,formOf,grown,get:id=>Object.hasOwn(bosses,id)?bosses[id]:null,eligible,draw,stream,fullName,damageSource});});
