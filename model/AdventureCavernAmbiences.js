/* The regional identities of the Caverns, as data. AdventureAmbientRegions reads a profile like this one; another theme brings its own and the
 * module does not change. Nothing here draws, decorates or changes the ground: `graphics`, `decoration`, `crossings` and `transitions` are words
 * for the steps that will. Weights are chances, never shares to be filled. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureCavernAmbiences=api;})(globalThis,function(){'use strict';
const deep=v=>{for(const q of Object.values(v))if(q&&typeof q==='object')deep(q);return Object.freeze(v);},HIGH=1.3,MEDIUM=1;
/* likes: how much each trait of the ground (0..1) suits the identity, over `base`. usual: how much whole maps suit
 * it, from the tenth to the ninetieth of a hundred (measured on 160), so that no identity is favoured by its own scale. needs: what a region must really have: cells of it, their share of the region, and the
 * share of the walkable cells near it, for the main region and for another. Only water is asked for.
 * lean: how the environment layer changes its chances when this identity is meant for the map. */
const identities={
 rochosa:{name:'Rochosa',weight:30,base:.25,usual:[.47,.86],likes:{plain:.65,open:.1},
  graphics:{floor:['pedra','terra'],wall:'rocha-natural',tone:'neutro'},decoration:['estalagmites','colunas-de-pedra','cascalho','agrupamentos-minerais','pedras-soltas','ossadas','fissuras','umidade'],crossings:['pedra','madeira']},
 cristalina:{name:'Cristalina',weight:20,base:.15,usual:[.33,.42],likes:{open:.45,branch:.3,depth:.25},palettes:true,
  graphics:{floor:['pedra','deposito-mineral'],wall:'veios-minerais',tone:'familia'},decoration:['cristais-grandes','cristais-pequenos','depositos-minerais','veios','brilho-mineral'],crossings:['pedra','madeira']},
 inundada:{name:'Inundada',weight:20,base:0,usual:[0,.57],likes:{water:1},needs:{trait:'water',cells:14,share:.12,reach:[.25,.45]},
  lean:{first:'water',water:{nenhum:.05,lago:.3,'grande-lago':3,parcial:5,raso:4,curso:1,faixa:.5}},
  graphics:{floor:['pedra-umida','lodo'],wall:'rocha-umida',tone:'umido'},decoration:['pedras-submersas','cascatas','pocas','umidade'],crossings:['madeira','pedra','suspensa']},
 mina:{name:'Mina abandonada',weight:15,base:.15,usual:[.31,.54],likes:{gallery:.6,chasm:.2,plain:.15},axis:true,built:true,
  graphics:{floor:['terra-batida','tabuas'],wall:'rocha-escorada',tone:'terroso'},decoration:['sustentacao','trilhos','tabuas','escadas','cordas','ferramentas','caixas','barris','minerio-extraido','entulho','vagonetes','lanternas'],crossings:['madeira','suspensa','ruina']},
 profunda:{name:'Profunda',weight:15,base:.1,usual:[.32,.58],likes:{chasm:.7,depth:.45},
  graphics:{floor:['rocha-escura'],wall:'grande-parede',tone:'frio-arroxeado'},decoration:['fissuras','desniveis','minerais-esparsos','formacoes-isoladas'],crossings:['suspensa','pedra','ruina']}};
/* Compensation of the 15M.1D, measured on 480 natural seeds: the rocky identity was high in three of four geometries, and the deep one had its own place only
 * in the great abyss, which small maps never get. What one loses the other gains, so that the chance of water stays the same. */
const ROCKY=1.15,DEEPER=1.25;
const geometry={galerias:{rochosa:ROCKY,cristalina:MEDIUM,inundada:MEDIUM,mina:HIGH,profunda:DEEPER},formacoes:{rochosa:ROCKY,cristalina:HIGH,inundada:HIGH,mina:MEDIUM,profunda:DEEPER},ramificadas:{rochosa:ROCKY,cristalina:MEDIUM,inundada:MEDIUM,mina:HIGH,profunda:DEEPER},abismo:{rochosa:MEDIUM,cristalina:MEDIUM,inundada:MEDIUM,mina:HIGH,profunda:HIGH}};
/* Between neighbours: all high, but one. */
const pairs={'inundada+mina':MEDIUM/HIGH};
/* Extra chance as a second or third identity. The ground still decides who is eligible: this never asks for more water. */
const later={inundada:1.6};
/* How many identities a map gets; `small`: up to 500 cells. */
const counts={small:{1:75,2:25},large:{1:25,2:55,3:20}};
/* Shares of the walkable area: `aim` is where the target is drawn, `hard` what is still accepted. `least`: walkable cells of the smallest region
 * (the camera shows 18 x 12), `room`: how many of them must have free floor all around. */
const shares={2:[{aim:[.27,.43],hard:[.22,.47]}],3:[{aim:[.21,.33],hard:[.18,.37]},{aim:[.15,.24],hard:[.13,.28]}]},relevance={least:30,room:6};
/* What the real ground does to a chance, from the worst to the best map for the identity; and what being the intended one does. */
const structure=[.7,1.4],intended=8;
/* Colours of the crystals. Blue has art of its own in the library; the others will be the same art in another colour. */
const palettes={azul:{name:'Azul',weight:35,color:'#4f9be8',with:['violeta','verde']},violeta:{name:'Violeta',weight:25,color:'#a06be0',with:['azul','vermelha']},verde:{name:'Verde',weight:20,color:'#46c08a',with:['azul']},vermelha:{name:'Vermelha',weight:20,color:'#dc5a62',with:['violeta']}},second={chance:.5,share:[.1,.25]};
/* Cells of influence on each side, by the form of the border. */
const reach={aberta:4,margem:3,galeria:3,estreitamento:2,ponte:1};
/* From the first signs to the full presence of the second identity. */
const transitions={
 'rochosa>cristalina':['minerais-pequenos','concentracao-crescente','tonalidade-dominante'],
 'rochosa>inundada':['umidade','pocas','rochas-umidas','agua-rasa','regiao-inundada'],
 'rochosa>mina':['vestigios','tabuas-e-ferramentas','sustentacao','trilhos'],
 'rochosa>profunda':['rochas-mais-escuras','fissuras','formacoes-escuras','desniveis'],
 'mina>cristalina':['minerio-extraido','depositos-minerais','estruturas-junto-aos-cristais','cristais-naturais'],
 'mina>inundada':['madeira-deteriorada','trilhos-interrompidos','estruturas-submersas','agua-acumulada'],
 'mina>profunda':['estruturas-deterioradas','passarelas','rochas-mais-escuras','desniveis'],
 'cristalina>inundada':['cristais-nas-margens','depositos-submersos','agua-colorida'],
 'cristalina>profunda':['cristais-esparsos','rochas-mais-escuras','fissuras'],
 'profunda>inundada':['margens-escuras','lago-profundo','rochas-emergentes']};
return deep({id:'cavernas',identities,geometry,pairs,later,counts,shares,relevance,structure,intended,palettes,second,reach,transitions});});
