/* BM_BEHEMOTH_V1 — the sounds of Behemoth, heard and approved by the user: do not change file, gain or pitch. `sounds` is in the format of
 * AdventureBossCatalog; `moments` says what each event of the fight plays. The laboratory has other candidates (labs/behemoth/sounds.js). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureBehemothSounds=api;})(globalThis,function(){'use strict';
const s=(file,gain,rate=1,gap=.09)=>({src:'assets/'+file+'.ogg',gain,pitch:[rate,rate],gap});
const sounds={
 passo:s('Earth3',.3,.7,.2), galope:s('Earth3',.42,.95,.16), respiracao:s('Wind6',.07,.55,1.2), bufada:s('Wind6',.2,.9),
 vapor:s('Fire1',.35,.7), rugido:s('Monster5',.85,.65), patas:s('Sand',.6,.7), investida:s('Earth1',.6,.75),
 parede:s('Explosion2',.6,.65), pedra:s('Break',.7,.75,.07), cristal:s('Crash',.5,.9,.07), gelo:s('Ice4',.65,.75,.07),
 preparo:s('Growl',.4,.8), pisao:s('Earth5',.8,.6), terremoto:s('Earth4',.6,.7), agacha:s('Push',.6,.6),
 salto:s('Dive',.4,1.4), queda:s('fall',.4,.7), pouso:s('Explosion2',.7,.55), nevasca:s('Wind7',.6,.8),
 congela:s('Ice5',.6,.9), vento:s('Wind3',.28,.8,2.3), quebra:s('Ice1',.45,1.1), estilhaco:s('Ice4',.5,1.1),
 bombas:s('Launch',.5,.7), rocha:s('Explosion1',.4,.9,.12), erupcao:s('Explosion2',.8,.45), geiser:s('Fire2',.42,.8,.15),
 magma:s('Splash',.45,.7), poca:s('Liquid',.4,.7,.12), esfria:s('Fire1',.5,.5), mira:s('Crossbow',.55,.6),
 canhao:s('Gun2',.5,.6,.05), bala:s('Explosion1',.42,.8,.08), cerco:s('Horn',.6,.6), bloqueio:s('Parry',.45,.8,.2),
 nasce:s('Raise1',.4,1.1,.12), ressonancia:s('Starlight',.45,.8), energia:s('Magic3',.45,1.1), refracao:s('Flash2',.4,1.1,.08),
 ricochete:s('reflection',.32,1.2), duro:s('Hammer',.3,1.6,.2), fragmentos:s('Crash',.65,1.1), brota:s('behemoth-earth2',.45,.8,.2),
 raiz:s('Earth1',.55), prende:s('Twine',.6,.8), espinhos:s('Earth4',.5), queima:s('Fire1',.5,.9,.12),
 corta:s('Sand',.5,1.3,.1), bote:s('Monster3',.35,1.5,.2), mordida:s('Damage4',.45,1.1), cura:s('Heal2',.5,.8),
 sinal:s('Bell2',.35,1.2,.1), pilar:s('Saint3',.5,1.1,.1), juizo:s('Saint1',.45,.8), juizogolpe:s('Saint5',.6,.9),
 eco:s('Wind5',.45,1.1), some:s('Teleport',.5,.9,.1), ultima:s('Growl',.7,.5), folego:s('Wind6',.6,.42),
 irritado:s('Monster1',.5,.65), furia:s('Monster4',.8,.65), exausto:s('Down2',.55,.6), ruptura:s('Collapse1',.6,.8),
 ferido:s('Damage3',.3,.8,.12), derrota:s('Monster2',.8,.5)};
// d: data of the event; som: what the obstacles of the theme are made of.
const moments=Object.freeze({
 passo:d=>[d.run?'galope':'passo'],destruido:(d,som)=>[som],preparo:d=>({investida:d.last?['patas','ultima']:['patas','bufada'],pisao:['preparo'],salto:['agacha'],artilharia:['mira']})[d.kind]??[],nevasca:()=>['nevasca'],congela:()=>['congela'],floco:()=>['vento'],pouso:()=>['pouso'],'estilhacos-formando':()=>['quebra'],estilhacos:()=>['estilhaco'],
 bombas:()=>['bombas'],impacto:()=>['rocha'],erupcao:()=>['erupcao'],'erupcao-fim':()=>['esfria'],geiser:()=>['geiser'],magma:()=>['magma'],poca:()=>['poca'],acidente:()=>['mira'],tiro:()=>['canhao'],explosao:()=>['bala'],cerco:()=>['rugido','cerco'],bloqueio:()=>['bloqueio'],investida:()=>['investida'],parede:()=>['parede'],irritado:d=>d.n===1?['irritado','bufada']:d.n===2?['irritado','vapor']:[],
 cristais:()=>['brota'],cristal:()=>['nasce'],grande:()=>['nasce'],'cristal-fim':d=>[d.by==='especial'?'energia':'cristal'],fragmentos:()=>['fragmentos'],ressonancia:()=>['rugido','ressonancia'],'salva-aviso':()=>['ressonancia'],salva:()=>['energia'],refracao:()=>['refracao'],ricochete:()=>['ricochete'],'ricochete-fim':()=>['cristal'],duro:()=>['duro'],
 'raizes-aviso':()=>['brota'],raizes:()=>['raiz'],presa:()=>['prende'],'raizes-fim':d=>d.by==='tempo'||d.by==='vazio'?[]:['corta'],broto:()=>['brota'],planta:()=>['corta'],'planta-fim':d=>[d.by==='erupcao'?'queima':'corta'],bote:()=>['bote'],cura:()=>['mordida','cura'],'bote-fim':()=>['mordida'],dominio:()=>['rugido','espinhos'],'dominio-cheio':()=>['espinhos'],'dominio-recua':()=>['espinhos'],queima:()=>['queima'],
 'pilar-aviso':()=>['sinal'],pilar:()=>['pilar'],'julgamento-aviso':d=>d.first?['rugido','juizo']:['juizo'],julgamento:()=>['juizogolpe'],eco:()=>['eco'],travessia:()=>['some'],'travessia-sinal':()=>['some'],
 rugido:()=>['rugido'],furia:()=>['vapor'],pisao:()=>['pisao','terremoto'],salto:()=>['salto'],fixado:()=>['queda'],exausto:()=>['exausto','vapor'],ruptura:()=>['ruptura'],estado:d=>d.state==='rugido'||d.state==='colera'?['furia']:d.state==='ruptura'?['irritado']:[],ferido:()=>['ferido'],derrota:()=>['derrota'],respiracao:()=>['respiracao'],folego:()=>['folego']});
return Object.freeze({sounds,moments});});
