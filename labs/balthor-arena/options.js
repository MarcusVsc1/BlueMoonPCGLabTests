/* Laboratory of Balthor (15L.2A) — choices of the panel and of the address. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMBalthorOptions=api;})(globalThis,function(){'use strict';
const tower={inativa:'Inativa',energizando:'Energizando (repete)',energizada:'Energizada',dissipada:'Dissipada',residual:'Descarga residual (repete)',colapso:'Preparação do Colapso'},yes={1:'Sim',0:'Não'},on={1:'Ligado',0:'Desligado'};
const o=(group,title,base,values)=>Object.freeze({group,title,base,values:Object.freeze(values)});
const options=Object.freeze({
 tema:o('Arena','Temática','fortaleza',{fortaleza:'Fortaleza',cavernas:'Cavernas',ruinas:'Ruínas',santuario:'Santuário'}),
 dist:o('Arena','Distribuição das torres','A',{A:'A · simétrica',B:'B · ampla',C:'C · compacta'}),
 material:o('Arena','Material da pirâmide','B',{A:'A · alvenaria única',B:'B · própria da temática'}),
 patamares:o('Arena','Patamares','3',{2:'Dois',3:'Três'}),
 portao:o('Arena','Portão de entrada','fechado',{aberto:'Aberto',fechado:'Fechado'}),
 dragao:o('Balthor','Tamanho','120',{90:'90 px (proporção de Talos)',120:'120 px (natural)',160:'160 px (ampliado)'}),
 balthor:o('Balthor','Estado','acordado',{dormindo:'Dormindo',despertando:'Despertando (repete)',acordado:'Ocioso e acordado',energizando:'Energizando uma torre',protegido:'Protegido',vulneravel:'Vulnerável',dano:'Recebendo dano (repete)',bocejo:'Preparando o Grande Bocejo (repete)'}),
 olhos:o('Balthor','Pálpebras ao dormir','1',{1:'Fechadas (recorte recolorido)',0:'Arte original (olhos abertos)'}),
 fase:o('Balthor','Fase visual','1',{1:'Primeira',2:'Segunda (conexões)'}),
 torre:o('Torres','Modelo','B',{A:'A · cristal em pedestal',B:'B · cristal alado em coluna',C:'C · núcleo flutuante'}),
 paleta:o('Torres','Paleta elétrica','azul',{amarela:'Amarelo e branco',azul:'Azul elétrico e branco',verde:'Verde elétrico e amarelo'}),
 t1:o('Torres','Torre 1 (noroeste)','inativa',tower),t2:o('Torres','Torre 2 (nordeste)','inativa',tower),t3:o('Torres','Torre 3 (sudeste)','inativa',tower),t4:o('Torres','Torre 4 (sudoeste)','inativa',tower),
 escada:o('Escadaria','Estado','fechada',{fechada:'1 · Fechada',abrindo:'2 · Abrindo',aberta:'3 · Aberta',transformando:'4 · Virando rampa',escorrega:'5 · Escorrega',fechando:'6 · Fechando'}),
 previa:o('Prévias','Ao abrir a página','nenhuma',{nenhuma:'Nenhuma',despertar:'Entrada e despertar',energizacao:'Energização',helice:'Rajada helicoidal',giratorios:'Projéteis giratórios',residual:'Descarga residual',conexoes:'Conexões elétricas',colapso:'Colapso elétrico',bocejo:'Grande Bocejo (antecipação)',abertura:'Abertura da pirâmide',escorregar:'Escorregamento',tudo:'Todas, em sequência'}),
 repetir:o('Prévias','Repetir a prévia','0',yes),
 alvo:o('Prévias','Torre usada','4',{1:'Torre 1',2:'Torre 2',3:'Torre 3',4:'Torre 4'}),
 bloqueio:o('Prévias','A pirâmide barra os ataques','0',{0:'Não (passam por cima)',1:'Sim (param nela)'}),
 feixe:o('Prévias','Feixes do Colapso (provisório)','parede',{parede:'Até a parede',curto:'Curtos (190 px)'}),
 giro:o('Prévias','Giro do Colapso (provisório)','22',{14:'14° por segundo',22:'22° por segundo',32:'32° por segundo'}),
 tremor:o('Apresentação','Tremor de tela','1',on),som:o('Apresentação','Sons','1',on),musica:o('Apresentação','Música do jogo','0',on),hud:o('Apresentação','HUD','1',{1:'Visível',0:'Oculta'}),barra:o('Apresentação','Barra do chefe (ilustrativa)','1',{1:'Visível',0:'Oculta'}),
 diag:o('Apresentação','Diagnóstico geométrico','0',{0:'Desligado',1:'Ligado'}),escala:o('Apresentação','Ampliação sem suavização','1',{1:'Nativa (860 × 640)',2:'2 vezes',3:'3 vezes'}),velocidade:o('Apresentação','Velocidade','1',{'0.25':'25%','0.5':'50%',1:'100%'})});
const MOUNT=['tema','dist','material','patamares','dragao'];
const config=(search='')=>{const q=new URLSearchParams(search);return Object.fromEntries(Object.entries(options).map(([k,v])=>[k,q.has(k)&&Object.hasOwn(v.values,q.get(k))?q.get(k):v.base]));};
const address=(cfg,search='')=>{const q=new URLSearchParams(search);for(const [k,v] of Object.entries(options))if(cfg[k]===v.base)q.delete(k);else q.set(k,cfg[k]);return q;};
const choose=(old,values)=>{const next={...old};for(const [k,v] of Object.entries(values))if(options[k]&&Object.hasOwn(options[k].values,String(v)))next[k]=String(v);return next;};
return Object.freeze({options,MOUNT,config,address,choose});});
