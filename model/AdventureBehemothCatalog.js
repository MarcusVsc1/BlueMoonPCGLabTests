/* BM_BEHEMOTH_V1 — Behemoth, o Colosso Errante: what every variant shares, and what tells them apart. AdventureBossCatalog holds his one
 * entry (draw, arenas, reward) and takes each form from here. A variant is the same boss for the campaign (same id). `tema` and `dano` are the numbers of what only it does (AdventureBehemothThemes). */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureBehemothSounds'):root.BMAdventureBehemothSounds);if(common)module.exports=api;else root.BMAdventureBehemothCatalog=api;})(globalThis,function(Sounds){'use strict';
const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);return Object.freeze(o);};
/* Measures of the sprite at 128 px; the others follow the chosen size. body: what touches the ground, the same in the four directions, so
 * that a turn never puts him inside a wall. */
const SIZE=128,body=freeze({w:76,h:44,foot:3});
const rules=freeze({
 hp:2000,defense:25,damage:{contato:22,investida:30,pisao:25,salto:35},
 andar:{velocidade:48,giro:.28,firme:.55,passo:15,pausa:[1.5,2.6]},
 investida:{preparo:1,velocidade:280,atordoado:2,alinhar:1.8,corrida:72,passo:27},
 furia:{velocidade:360,preparo:.8,cargas:3,reposicao:.9,minimo:.3,ritmo:130,exausto:4},
 pisao:{preparo:1.2,descida:.2,paralisia:1.2,tremor:.4,recuperacao:1.5,recarga:9,peso:2},
 salto:{preparo:.8,ar:1.8,fixo:.9,raio:72,recuperacao:1.5,recarga:12,peso:2},
 peso:5,irritacao:3,rugido:1.4,etapas:{ruptura:.5,colera:.3},ruptura:2.2,colera:2,
 entrada:{passos:1.4,ritmo:66,parada:.5,rugido:1.4}});
/* fundo: colour of the crack; brilho: its light; caco: falling pieces; ornato: what no crack may cover (rectangles of the 96 px cell, for
 * down, left, right and up). */
const variant=(name,theme,look,own={})=>({name,theme,sheet:'behemoth-'+theme,...look,...own});
const variants=freeze({
 fortaleza:variant('Behemoth Encouraçado','fortaleza',{fundo:'#07080c',brilho:'#ff9a2e',caco:['#5b616e','#7f8796','#3b404b'],vapor:'#d8d8dc',ornato:[[[21,0,15,53],[60,0,15,53]],[[46,0,16,57],[33,0,40,45]],[[34,0,16,57],[23,0,40,45]],[[21,0,16,53],[59,0,16,53]]]},{dano:{canhao:24,cerco:28},tema:{transicao:2.2,bala:{raio:8,explosao:32},artilharia:{preparo:1,entre:.6,velocidade:220,mira:[.4,.9],recarga:7,peso:3},
  cerco:{velocidade:160,intervalo:.4,bala:250,sentido:0},acidente:{espera:.5},fumaca:{duracao:4,de:32,ate:96,opacidade:.6,teto:.75}}}),
 cavernas:variant('Behemoth Cristalino','cavernas',{fundo:'#130a22',brilho:'#c77dff',caco:['#9a4df0','#c99bff','#3a2f55'],vapor:'#d9cdea',ornato:[[[0,0,96,49]],[[0,0,96,48]],[[0,0,96,48]],[[0,0,96,49]]]},{dano:{cristal:16,ricochete:20,fragmento:14},tema:{transicao:2.2,formacao:{chance:.5,aviso:1.1,vida:30,limite:6,distancia:[54,88],furia:2},
  ressonancia:{salvas:3,intervalo:4,aviso:1.1,cristais:6,esferas:4,esfera:260,velocidade:150,ricochetes:3,raio:9},fragmentos:{quantos:8,velocidade:170}}}),
 ruinas:variant('Behemoth Ancestral','ruinas',{fundo:'#0c120c',brilho:'#59d99a',caco:['#4b5a41','#6d7a58','#2c3628'],vapor:'#cfd6c6'},{dano:{raiz:12,espinho:15,planta:18},tema:{transicao:2.2,raizes:{preparo:.6,aviso:1.2,prende:1.5,raio:24,vida:30,recarga:8,peso:3},
  dominio:{cresce:8,fica:8,recua:4,area:.5,insiste:3},vegetacao:{intervalo:1.5,limite:10,rasteiras:5,carnivoras:5,inicio:4,recarga:5,aviso:1.2,respiro:1},rasteira:{prende:2,vida:20},carnivora:{vida:60,alcance:48,preparo:.6,recarga:3,cura:40}}}),
 santuario:variant('Behemoth Sagrado','santuario',{fundo:'#3a1f06',brilho:'#ffcf3d',caco:['#e6dcc6','#c4a45a','#a69a82'],vapor:'#fff4d8',ornato:[[[22,0,14,49],[60,0,15,49],[35,0,26,44]],[[48,0,14,58],[38,0,28,45]],[[34,0,15,58],[30,0,29,45]],[[21,0,15,49],[59,0,16,49],[35,0,26,44]]]},{dano:{pilar:22,julgamento:24,eco:18},tema:{transicao:2.2,pilares:{peso:1,recarga:9,quantos:3,entre:.8,aviso:1,raio:32},
  julgamento:{aviso:[2.2,2,2.8,2.4,2.2],inversao:2.2,golpe:.5,pausa:.7,so:0},modos:{convencional:.3,eco:.35,travessia:.35},eco:{espera:2},travessia:{some:.4,aviso:.8}}}),
 vulcao:variant('Behemoth Vulcânico','vulcao',{fundo:'#12080c',brilho:'#ff6a2a',caco:['#3f3644','#5c4c5e','#ff7a33'],vapor:'#b9aeb4'},{dano:{bomba:22,rocha:22,geiser:26},tema:{transicao:2.2,bombas:{peso:1,recarga:9,voo:1.3},rochas:{raio:28,queda:1.2},geiser:{raio:28,aviso:1.1,jorro:.9},
  erupcao:{duracao:15,fases:[{geiser:1.1,jorros:1,rocha:2.4,rochas:1},{geiser:1,jorros:2,rocha:1.5,rochas:1},{geiser:.9,jorros:3,rocha:1.1,rochas:2}]},pocas:{duracao:6,quente:4.5,queda:.8,diametro:[48,64],distancia:[80,160],passagem:34}}}),
 neve:variant('Behemoth Glacial','neve',{fundo:'#1c3354',brilho:'#8fe9ff',caco:['#dff2ff','#9cc4e4','#6f8fb0'],vapor:'#eefaff'},{dano:{floco:18,estilhaco:16},tema:{transicao:2.5,rastro:{duracao:4},estilhacos:{chance:.5,espera:.45,velocidade:210},flocos:{emissao:15,intervalo:1.2,tamanho:[48,64],velocidade:[100,140],amplitude:[32,64],ondas:[2,3]}}})});
const NAMES=Object.freeze({canhao:'Artilharia de Cerco',cerco:'Cerco Móvel',bomba:'Bombas Vulcânicas',rocha:'Erupção Vulcânica',geiser:'Gêiser de Lava',floco:'Nevasca Glacial',estilhaco:'Estilhaços de gelo',cristal:'Formação Cristalina',ricochete:'Ressonância Cristalina',fragmento:'Fragmentação Cristalina',raiz:'Raízes Aprisionadoras',espinho:'Domínio da Natureza',planta:'Planta carnívora',pilar:'Pilares de Luz',julgamento:'Julgamento Celestial',eco:'Eco Sagrado'});
/* What stands in the arena of each theme. pecas: [cut-out, width in tiles]; monte: loose chips left on the floor, never a block; caco: flying pieces;
 * chao: tile, and a rare one; som: material of the break. dim: shade over the floor. */
const p=(...l)=>l.map(v=>Array.isArray(v)?v:[v,1]);
const themes=freeze({
 fortaleza:{name:'Fortaleza',chao:['chao_fortaleza'],pecas:p('pilastra','pilastra2','estatua','anjo',['anjo2+anjo',2]),monte:['caco_cinza'],caco:'caco_cinza',po:'#b9b4ab',som:'pedra',dim:0},
 cavernas:{name:'Cavernas',chao:['chao_cavernas2','chao_cavernas'],pecas:p('estalagmite','cristal','estalagmite2',['cristalao',2]),monte:['caco_cinza','caco_cristal'],caco:'caco_cristal',po:'#a59c92',som:'cristal',dim:.12},
 ruinas:{name:'Ruínas',chao:['chao_ruinas','chao_ruinas2'],pecas:p('coluna','entalhado','coluna2','musgo',['entalhado+entalhado2',2]),monte:['caco_terra','caco_musgo'],caco:'caco_terra',po:'#c2ab84',som:'pedra',dim:.08},
 santuario:{name:'Santuário',chao:['chao_santuario','chao_santuario2'],pecas:p('colunata','colunata2','deusa','anjo',['colunata2+colunata2',2]),monte:['caco_marmore'],caco:'caco_marmore',po:'#dcd6c8',som:'pedra',dim:.1},
 vulcao:{name:'Vulcão (experimental)',chao:['chao_vulcao'],pecas:p('magma','magma2','vulcanico',['rochalava',2]),monte:['caco_lava','caco_vulcao'],caco:'caco_lava',po:'#8d7468',som:'pedra',dim:.28},
 neve:{name:'Neve (experimental)',chao:['chao_neve','chao_neve2'],pecas:p('gelo','pilargelo','gelo2','gelo3',['rochaneve2+rochaneve',2]),monte:['caco_gelo'],caco:'caco_gelo',po:'#dcecf6',som:'gelo',dim:.2}});
const merge=(a,b={})=>Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v&&typeof v==='object'&&!Array.isArray(v)?merge(v,b[k]):b[k]??v]));
/* Numbers of one variant: those of everybody and its own. */
const base=id=>{const v=variants[id];if(!v)throw Error('Variante desconhecida: '+id);return {...rules,damage:{...rules.damage,...v.dano},...(v.tema&&{tema:v.tema})};};
// Sheets of one form: the same for all, his own, and what grows in the Ancestral.
const images=id=>Object.fromEntries([['cenario','cenario'],['efeitos','efeitos'],['tematicos','tematicos'],[variants[id].sheet,id],...(id==='ruinas'?['ancestral-32','ancestral-48','queima-32']:[]).map(k=>[k,k])].map(([k,file])=>[k,'assets/behemoth-'+file+'.png']));
/* The boss as AdventureBossFighter wants him. own: numbers of the laboratory over the ones above. */
function boss(id='fortaleza',{size=SIZE,rules:own}={}){const K=merge(base(id),own),k=size/SIZE,at=(name,type,damage)=>({name,type,damage});
 return freeze({id:'behemoth',name:'Behemoth',title:'o Colosso Errante',variant:id,size,rules:K,movement:{type:'colosso'},body:{w:Math.round(body.w*k),h:Math.round(body.h*k)},hurt:{w:1,h:1},
  attributes:{hp:K.hp,defense:K.defense,recoveryDefense:K.defense,contactDamage:K.damage.contato,speed:K.andar.velocidade/135},stages:[{}],clips:{},images:images(id),sounds:Sounds.sounds,
  attacks:{investida:at('Investida Colossal','charge',K.damage.investida),pisao:at('Pisão Colossal','pisao',K.damage.pisao),salto:at('Salto Colossal','salto',K.damage.salto),...Object.fromEntries(Object.keys(variants[id].dano??{}).map(k=>[k,at(NAMES[k],k,K.damage[k])]))}});}
return Object.freeze({SIZE,body,rules,variants,themes,boss,base,merge});});
