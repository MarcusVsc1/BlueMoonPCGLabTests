/* Balthor — choices of the panel and of the address, and the scenarios. No choice here is an approved value of the campaign. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../../model/AdventureBalthorBattle'):root.BMAdventureBalthorBattle,common?require('../../model/AdventureBossCatalog'):root.BMAdventureBossCatalog,common?require('../../utils/AdventureBossDiagnostics'):root.BMAdventureBossDiagnostics);if(common)module.exports=api;else root.BMBalthorCombatOptions=api;})(globalThis,function(B,C,D){'use strict';
const o=(group,title,base,values)=>Object.freeze({group,title,base:String(base),values:Object.freeze(values)}),on={0:'Desligado',1:'Ligado'},BOSS=C.get('balthor'),R=B.rulesOf(BOSS);
const merge=(o={},base=R)=>Object.fromEntries(Object.keys(base).map(k=>[k,base[k]&&typeof base[k]==='object'?{...base[k],...o[k]}:o[k]??base[k]]));
// List of numbers; the first word of the unit is written after each one.
const n=(group,title,base,list,unit='')=>o(group,title,base,Object.fromEntries(list.map(v=>['v'+v,String(v).replace('.',',')+unit]))),num=(...a)=>{const r=n(...a);return Object.freeze({...r,base:'v'+a[2],num:true});};
const levels={perfil:'Do perfil',0:'Nenhum',1:'1',2:'2',3:'3'},gear=(...ids)=>({perfil:'Do perfil',nada:'Nenhum',...Object.fromEntries(ids)});
const options=Object.freeze({
 tema:o('Batalha','Temática','fortaleza',{fortaleza:'Fortaleza',cavernas:'Cavernas',ruinas:'Ruínas',santuario:'Santuário'}),
 vida:num('Batalha','Vida de Balthor',R.hp,[400,700,1000,1250,1500,1800,2500,3000]),
 dano:num('Batalha','Dano de Balthor',100,[50,75,100,125,150],'%'),
 fase:o('Batalha','Fase inicial','1',{1:'Primeira',2:'Segunda (40% de vida)'}),
 semente:o('Batalha','Sorteio','novo',{novo:'Novo a cada Partida',a:'Fixo A',b:'Fixo B',c:'Fixo C'}),
 perfil:o('Lyra','Perfil','fisica',{fisica:'Fim da F1 · física',magica:'Fim da F1 · mágica',inicial:'Sem nada (nível 1)'}),
 nivel:o('Lyra','Nível','perfil',{perfil:'Do perfil',1:'1',2:'2',3:'3',4:'4',5:'5',6:'6',8:'8',10:'10'}),
 passos:o('Lyra','Velocidade (Passos ligeiros)','0',{0:'Básica',1:'Aprimorada 1',2:'Aprimorada 2',3:'Aprimorada 3'}),
 chama:o('Lyra','Lâmina flamejante','perfil',levels),perfura:o('Lyra','Perfuração','perfil',levels),maestria:o('Lyra','Maestria da lâmina','perfil',levels),vital:o('Lyra','Vitalidade','perfil',levels),reserva:o('Lyra','Reserva arcana','perfil',levels),guarda:o('Lyra','Guarda de ferro','perfil',levels),foco:o('Lyra','Foco','perfil',levels),
 espada:o('Lyra','Espada','perfil',gear(['sword-sabre','Sabre'],['sword-steel','Espada de aço'],['sword-rapier','Florete'],['sword-enchanted','Lâmina encantada'])),
 corpo:o('Lyra','Armadura','perfil',gear(['body-leather','Gibão de couro'],['body-steel','Armadura de aço'],['body-sorcerer','Manto do feiticeiro'])),
 botas:o('Lyra','Botas','perfil',gear(['boots-combat','Botas de combate'],['boots-leather','Botas de couro (+8%)'],['boots-wind','Botas do vento (+15%)'])),
 pulso:o('Lyra','Bracelete','perfil',gear(['bracelet-strength','De força'],['bracelet-mage','Do mago'],['bracelet-focus','De concentração'])),
 suprema:o('Lyra','Ultimate','nenhuma',{nenhuma:'Nenhuma','arcane-convergence':'Convergência arcana','temporal-rupture':'Ruptura temporal',eruption:'Erupção'}),
 energia:o('Lyra','Energia da Ultimate','cheia',{cheia:'Cheia no começo',sempre:'Recarrega sempre',vazia:'Vazia'}),
 imortal:o('Lyra','Vida infinita','0',on),manaInf:o('Lyra','Mana infinita','0',on),
 descanso:num('Torres','Descanso depois de cada ataque',R.descanso,[2,2.5,3],' s'),mira:num('Torres','Mira fixada aos',R.mira,[.3,.5,.7],' s'),preparo:num('Torres','Energização e preparação',R.preparo,[.8,1,1.2,1.5],' s'),rajada:num('Torres','Duração da rajada',R.rajada,[1,1.5,2,2.5],' s'),residual:num('Torres','Descarga residual',R.residual,[3,4,5,6,8],' s'),
 rAmp:num('Torres','Amplitude da rajada (100% = 15L.2C)',R.helice*10,[100,115,130,150],'%'),rCad:num('Torres','Intervalo dos tiros de cada torre na residual',R.cadencia,[1,1.5,2],' s'),
 cAmp:num('Colapso','Amplitude',R.colapso.amplitude,[45,60,75,90],'°'),cVai:num('Colapso','Duração de cada movimento',R.colapso.ida,[1.5,2,2.5,3,4],' s'),cTrans:num('Colapso','Transferência',R.colapso.transferencia,[1,1.5,2],' s'),cPrep:num('Colapso','Antecipação',R.colapso.preparo,[.6,1,1.5,2],' s'),cPausa:num('Colapso','Pausa na inversão',R.colapso.pausa,[.2,.4,.6,1],' s'),cCurva:num('Colapso','Peso do movimento (1: velocidade constante)',R.colapso.curva,[1,1.5,2,3]),cDir:o('Colapso','Direção inicial','0',{0:'Sorteada','1':'Horária','-1':'Anti-horária'}),
 janela:num('Vulnerabilidade','Duração',R.janela,[5,6,8,10,12,15],' s'),aviso:num('Vulnerabilidade','Começa a despertar antes',R.aviso,[1.5,2,3],' s'),
 lamQtd:num('Bumerangues','Primeira fase, do 2.º ciclo em diante',R.lamina.quantas,[1,2,3,4,5]),lamSeg:num('Bumerangues','Segunda fase',R.lamina.segunda,[3,4,5,6]),lamVel:num('Bumerangues','Velocidade',R.lamina.velocidade,[190,220,250,280,300],' px/s'),
 bPrep:num('Grande Bocejo','Preparação',R.bocejo.preparo,[3,3.5,4,4.5,5.5],' s'),
 lAtiva:num('Conexões','Ativas por',R.ligacao.ativa,[1.5,2.5,4,0],' s (0: contínuas)'),lFolga:num('Conexões','Descanso',R.ligacao.folga,[1,1.5,2.5],' s'),
 som:o('Som','Efeitos','1',on),musica:o('Som','Música','1',on),
 dLyra:o('Diagnóstico','Área de Lyra','0',on),dBoss:o('Diagnóstico','Área de dano de Balthor','0',on),dTorre:o('Diagnóstico','Área de golpe das torres','0',on),dFisica:o('Diagnóstico','Colisões físicas','0',on),dTraj:o('Diagnóstico','Trajetórias previstas','0',on),dRajada:o('Diagnóstico','Geometria da rajada','0',on),dMira:o('Diagnóstico','Direção fixada das rajadas','0',on),dColapso:o('Diagnóstico','Perigo do Colapso','0',on),dAbrigo:o('Diagnóstico','Abrigos do Bocejo','0',on),dAltura:o('Diagnóstico','Altura de Lyra','0',on),dCiclo:o('Diagnóstico','Estado do ciclo','0',on),dTempo:o('Diagnóstico','Temporizadores','0',on),
 escala:o('Aparência','Ampliação sem suavização','1',{1:'Nativa (860 × 640)',2:'2 vezes',3:'3 vezes'}),velocidade:o('Som','Velocidade do jogo','1',{'0.25':'25%','0.5':'50%',1:'100%'})});
const MOUNT=['tema','vida','dano','fase','semente','perfil','nivel','passos','chama','perfura','maestria','vital','reserva','guarda','foco','espada','corpo','botas','pulso','suprema','energia'];
/* Scenarios: every one is the same fight, started at another moment. set: choices that come with it. again: events after which it starts over. */
const c=(name,help,more={})=>Object.freeze({name,help,...more});
const scenarios=Object.freeze({
 completa:c('Batalha completa','Desde Balthor adormecido. Entre na sala para o portão fechar.'),
 'completa-magica':c('Batalha completa · Lyra mágica','A mesma batalha, com a Lyra mágica do fim da F1.',{set:{perfil:'magica'}}),
 sequencia:c('Quatro rajadas e Colapso','O ciclo inteiro. Sem dissipar nenhuma torre, o Colapso vem depois da quarta rajada e do descanso.'),
 parcial:c('Quatro rajadas e descarga residual','A primeira torre já atirou e foi dissipada. Depois da quarta rajada, a descarga residual sai das torres que restam.'),
 helice:c('Rajada helicoidal','Só no laboratório: a mesma torre recomeça depois do descanso.',{again:['abrir']}),
 angulos:c('Rajadas em vários ângulos','Só no laboratório: uma torre de cada vez, sem fim.',{again:['abrir']}),
 dissipar:c('Dissipar as quatro torres','Energizadas e sem atacar: só a espada resolve.'),
 cortar:c('Rajada interrompida pela espada','Lyra começa ao lado da torre que vai atirar.',{again:['abrir']}),
 varias:c('Quarta torre, última chance','Três torres energizadas já atiraram; vem a quarta rajada e, sem dissipar nada, o Colapso.'),
 'colapso-preparo':c('Transferência e antecipação do Colapso','Repetem-se, sem girar.',{again:['colapso']}),
 colapso:c('Colapso completo','Transferência, antecipação, ida, inversão e volta; depois, 2 s de reinício.',{again:['ciclo']}),
 residual1:c('Descarga residual · uma torre','Um tiro por segundo, da torre que resta.',{again:['ciclo']}),
 residual2:c('Descarga residual · duas torres','Cada uma atira uma vez por segundo, alternadas.',{again:['ciclo']}),
 residual:c('Descarga residual · três torres','Cada uma atira uma vez por segundo, escalonadas.',{again:['ciclo']}),
 travessia:c('Tiros residuais sobre a pirâmide','A torre do alto à esquerda atira em Lyra, do outro lado da pirâmide.',{again:['ciclo']}),
 incompleto:c('Ciclo incompleto','A descarga acaba sem as quatro dissipadas: tudo se restaura.'),
 abertura:c('Abertura da pirâmide','As quatro acabaram de ser dissipadas.',{again:['fechada']}),
 fisica:c('Vulnerável · ataque físico','No topo, diante dele.',{set:{perfil:'fisica'},again:['ciclo']}),
 magica:c('Vulnerável · ataque mágico','No topo, a distância. Do chão, a magia não vale.',{set:{perfil:'magica'},again:['ciclo']}),
 escorregar:c('Escorregamento','A janela acaba com Lyra no topo.',{again:['fechada']}),
 limiar:c('Transição aos 40% de vida','Faltam 30 de vida para o limite: um ou dois golpes encerram a janela e trazem o Grande Bocejo.'),
 ciclo2:c('Segundo ciclo · três bumerangues','Antes de qualquer torre. A primeira só energiza depois que os três saírem e do descanso.'),
 giratorios:c('Segunda fase · salva de cinco','Só a salva, repetida.',{again:['livre']}),
 bocejo:c('Grande Bocejo','Abrigue-se atrás de uma torre.',{again:['ciclo']}),
 fase2:c('Segunda fase','Depois do Grande Bocejo, com 40% de vida: cinco bumerangues e, depois, torres com conexões.'),
 conexoes:c('Conexões elétricas','Duas torres energizadas, sem rajadas.',{again:['abrir','colapso']}),
 convergencia:c('Convergência arcana','Pronta, no topo, com a vida cheia. Ela para nos 40% e o Bocejo vem.',{set:{suprema:'arcane-convergence',perfil:'magica'},again:['ciclo']}),
 ruptura:c('Ruptura temporal','Pronta, no topo: a janela dura mais.',{set:{suprema:'temporal-rupture'},again:['ciclo']}),
 erupcao:c('Erupção','Pronta, no topo.',{set:{suprema:'eruption'},again:['ciclo']}),
 vitoria:c('Balthor derrotado','Falta um golpe.'),
 derrota:c('Lyra derrotada','Lyra tem 1 de vida, no caminho de uma rajada.')});
const own=(k,v)=>Object.hasOwn(options[k].values,v)?v:options[k].num&&Object.hasOwn(options[k].values,'v'+v)?'v'+v:null;
const plain=(k,v)=>options[k].num?v.slice(1):v,shown=(k,v)=>own(k,String(v));
/* A scenario brings its own bases; what is written in the address or chosen afterwards wins. */
const base=(k,scene)=>scenarios[scene]?.set?.[k]??options[k].base;
const config=(search='')=>{const q=new URLSearchParams(search),scene=Object.hasOwn(scenarios,q.get('cenario'))?q.get('cenario'):'completa';return {cenario:scene,...Object.fromEntries(Object.keys(options).map(k=>[k,(q.has(k)?own(k,q.get(k)):null)??base(k,scene)]))};};
const address=(cfg,search='')=>{const q=new URLSearchParams(search);if(cfg.cenario==='completa')q.delete('cenario');else q.set('cenario',cfg.cenario);for(const k of Object.keys(options))if(cfg[k]===base(k,cfg.cenario))q.delete(k);else q.set(k,plain(k,cfg[k]));return q;};
/* Changing the scenario takes back what the previous one had brought. */
const choose=(old,values)=>{const next={...old};if(values.cenario&&Object.hasOwn(scenarios,values.cenario)){next.cenario=values.cenario;for(const k of new Set([...Object.keys(scenarios[old.cenario].set??{}),...Object.keys(scenarios[next.cenario].set??{})]))if(old[k]===base(k,old.cenario))next[k]=base(k,next.cenario);}for(const [k,v] of Object.entries(values))if(options[k]){const w=shown(k,v);if(w!==null)next[k]=w;}return next;};
const N=(cfg,k)=>Number(plain(k,cfg[k]));
function rules(cfg){const v=k=>N(cfg,k),d=v('dano')/100;return merge({hp:v('vida'),damage:Object.fromEntries(Object.entries(R.damage).map(([k,x])=>[k,Math.round(x*d)])),descanso:v('descanso'),mira:Math.min(v('mira'),v('preparo')-.1),preparo:v('preparo'),rajada:v('rajada'),residual:v('residual'),cadencia:v('rCad'),helice:v('rAmp')/10,janela:v('janela'),aviso:v('aviso'),
 colapso:{transferencia:v('cTrans'),preparo:v('cPrep'),ida:v('cVai'),volta:v('cVai'),pausa:v('cPausa'),amplitude:v('cAmp'),curva:v('cCurva'),sentido:Number(cfg.cDir)},lamina:{quantas:v('lamQtd'),segunda:v('lamSeg'),velocidade:v('lamVel')},bocejo:{preparo:v('bPrep')},ligacao:{ativa:v('lAtiva'),folga:v('lFolga')}});}
/* Lyra at the end of F1: the builds of the game's own diagnostics. */
const PROFILES=Object.freeze({inicial:{level:1,points:{},skills:{},gear:[]},...D.builds});
const SKILLS=Object.freeze({passos:'quick-steps',chama:'flame-blade',perfura:'piercing',maestria:'blade-mastery',vital:'vitality',reserva:'arcane-reserve',guarda:'iron-guard',foco:'focus'}),GEAR=['espada','corpo','botas','pulso'];
function lyra(cfg){const p=PROFILES[cfg.perfil];return {level:cfg.nivel==='perfil'?p.level:Number(cfg.nivel),points:p.points,skills:Object.fromEntries(Object.entries(SKILLS).map(([k,id])=>[id,cfg[k]==='perfil'?p.skills[id]??0:Number(cfg[k])]).filter(([,v])=>v>0)),gear:GEAR.map(k=>cfg[k]==='perfil'?p.gear[GEAR.indexOf(k)]:cfg[k]==='nada'?null:cfg[k]).filter(Boolean)};}
return Object.freeze({options,scenarios,MOUNT,config,address,choose,rules,lyra,plain,merge,
 /* The entry of the catalog with the numbers chosen here. */
 boss(cfg){const r=rules(cfg);return {...BOSS,attributes:{...BOSS.attributes,hp:r.hp},battle:Object.fromEntries(Object.keys(BOSS.battle).map(k=>[k,r[k]])),attacks:Object.fromEntries(Object.entries(BOSS.attacks).map(([k,a])=>[k,{...a,damage:r.damage[k]}]))};}});});
