/* Geometric identities of natural maps: how the space is arranged, never what it is made of. Theme, geometric identity and environment
 * (rock, water, mine, crystal, depth) are three separate choices: any environment may come over any of these. A theme uses the entries it wants,
 * with its own weights and with other values of the parameters. Lengths in cells. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureNaturalShapes'):root.BMAdventureNaturalShapes);if(common)module.exports=api;else root.BMAdventureNaturalIdentities=api;})(globalThis,function(S){'use strict';
const f=(name,min,max,step,help)=>Object.freeze({name,min,max,step,help});
/* Every parameter there is. An identity has only those it reads. */
const fields=Object.freeze({
 room:f('Tamanho das câmaras',.4,1.3,.05,'Parte do espaço de cada sala que a câmara ocupa.'),
 variety:f('Variação das câmaras',0,.5,.05,'Diferença de tamanho entre as câmaras.'),
 knots:f('Salas de passagem (%)',0,60,5,'Salas reduzidas a um alargamento da galeria: o caminho fica mais longo.'),
 rock:f('Rocha entre salas',1,3,.1,'Espessura do que separa espaços sem ligação.'),
 narrow:f('Raio mínimo das galerias',1,2.5,.1,'O piso nunca tem menos de 2 células de largura.'),
 wide:f('Raio máximo das galerias',1,3.5,.1,'Largura nas expansões.'),
 sway:f('Sinuosidade',0,.6,.05,'Quanto as galerias saem da linha reta.'),
 rough:f('Irregularidade das bordas',0,1.6,.1,'Reentrâncias nas paredes.'),
 grain:f('Escala da irregularidade',1.5,8,.5,'Pequena: recortes curtos. Grande: curvas longas.'),
 smooth:f('Suavização',0,4,1,'Passadas do autômato que tira o ruído.'),
 loops:f('Rotas alternativas (%)',0,100,5,'Chance de cada ligação além das necessárias.'),
 fusion:f('Fusão de salas (%)',0,100,5,'Chance de duas salas ligadas virarem um só espaço.'),
 pillars:f('Pilares de rocha',0,1,.05,'Parte dos lugares possíveis que recebe um pilar.'),
 pockets:f('Ramificações extras',0,8,1,'Pequenas câmaras no fim de ramos próprios.'),
 hollow:f('Área do abismo (%)',8,40,1,'Parte do mapa que não se atravessa a pé.'),
 edge:f('Largura das margens',2,5,.5,'Piso em volta do abismo.'),
 islands:f('Ilhas',0,3,1,'No máximo; só onde cabem.'),
 crossings:f('Travessias candidatas',0,5,1,'No máximo, fora as que ligam as ilhas.')});
const entry=(id,name,weight,text,params,large=false)=>Object.freeze({id,name,weight,text,params:Object.freeze(params),large});
const catalog=Object.freeze({
 galerias:entry('galerias','Galerias subterrâneas',35,'Câmaras irregulares ligadas por galerias de largura variável.',{room:.8,variety:.25,knots:35,rock:1.9,narrow:1,wide:1.6,sway:.45,rough:.9,grain:3,smooth:1,loops:45,fusion:10}),
 formacoes:entry('formacoes','Grandes formações',25,'Espaços amplos e fundidos, com pilares naturais e estreitamentos.',{room:1.05,variety:.2,rock:1.5,narrow:1.1,wide:2,sway:.2,rough:1.2,grain:4,smooth:2,loops:70,fusion:75,pillars:.55}),
 ramificadas:entry('ramificadas','Cavernas ramificadas',25,'Regiões principais com ramos de extensões diferentes.',{room:.75,variety:.35,knots:45,rock:2.2,narrow:1,wide:1.3,sway:.55,rough:.8,grain:3,smooth:1,loops:10,fusion:5,pockets:5}),
 abismo:entry('abismo','Grande abismo',15,'A circulação contorna uma formação intransponível.',{room:.8,variety:.25,knots:15,rock:1.7,narrow:1,wide:1.8,sway:.3,rough:.9,grain:3.5,smooth:1,loops:40,fusion:20,hollow:20,edge:2.5,islands:1,crossings:2},true)});
/* An identity that needs a large map is never drawn for a small one; it may still be asked for. */
const LARGE=500,fits=(id,cells)=>!get(id).large||cells>LARGE;
const get=id=>Object.hasOwn(catalog,id)?catalog[id]:null,weights=Object.freeze(Object.fromEntries(Object.values(catalog).map(e=>[e.id,e.weight])));
/* One draw by weight. The weights are chances, never shares to be filled. */
function choose(seed,table=weights,cells=Infinity){const list=Object.entries(table).filter(([id,w])=>get(id)&&w>0&&fits(id,cells)),total=list.reduce((n,[,w])=>n+w,0);if(!list.length||!Number.isFinite(total))throw Error('Pesos de identidade inválidos');
 let v=S.random(`${seed}:identidade-natural`)()*total;for(const [id,w] of list){if(v<w)return id;v-=w;}return list.at(-1)[0];}
/* The parameters of an identity with other values on top; an unknown one or one out of its limits is refused. */
function params(id,over={}){const e=get(id);if(!e)throw Error('Identidade geométrica desconhecida: '+id);const out={...e.params};
 for(const [k,v] of Object.entries(over)){const q=fields[k];if(!Object.hasOwn(out,k)||!Number.isFinite(v)||v<q.min||v>q.max)throw Error(`Parâmetro inválido para ${id}: ${k}=${v}`);out[k]=v;}
 if(out.wide<out.narrow)out.wide=out.narrow;return Object.freeze(out);}
return Object.freeze({LARGE,fields,catalog,weights,get,fits,choose,params});});
