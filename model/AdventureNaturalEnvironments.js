/* What an environment layer may put over a natural map, as data: bodies that cannot be crossed on foot, waters, and the kinds of crossing. It says
 * nothing of themes, contents or tilesets. Tendencies are chances for each geometric identity, never a list of what is allowed: any structure may
 * be asked for over any identity. Shares are parts of the inside of the map; lengths and radii in cells. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('./AdventureNaturalShapes'):root.BMAdventureNaturalShapes);if(common)module.exports=api;else root.BMAdventureNaturalEnvironments=api;})(globalThis,function(S){'use strict';
const AUTO='auto',NONE='nenhum',deep=v=>{for(const q of Object.values(v))if(q&&typeof q==='object')deep(q);return Object.freeze(v);};
const abysses=deep({
 interno:{name:'Abismo interno',shape:'pool',share:[.07,.12]},
 divisor:{name:'Abismo divisor',shape:'cut',radius:[1.3,2.1]},
 peninsulas:{name:'Abismo com penínsulas',shape:'pool',share:[.13,.18],tongues:[1,3]},
 ilhas:{name:'Abismo com ilhas',shape:'pool',share:[.15,.2],islands:[1,2]},
 fissura:{name:'Fissura',shape:'crack',radius:[.95,1.3],length:[5,11]}});
const waters=deep({
 lago:{name:'Pequeno lago',shape:'pool',share:[.03,.06],fringe:true},
 'grande-lago':{name:'Grande lago',shape:'pool',share:[.11,.18],fringe:true},
 curso:{name:'Curso de água',shape:'cut',radius:[1,1.5],fringe:true,ford:.55},
 faixa:{name:'Faixa de água rasa',shape:'belt',radius:[1.3,2.1]},
 raso:{name:'Região rasa extensa',shape:'flood',share:[.35,.6]},
 parcial:{name:'Região parcialmente inundada',shape:'flood',share:[.22,.38],near:true,pools:true}});
/* min, max: lengths that suit each kind. A ruin joins nothing: what is broken stays as hard to cross as before. */
const crossings=deep({madeira:{name:'Ponte de madeira',min:2,max:7},suspensa:{name:'Ponte suspensa',min:4,max:12},pedra:{name:'Ponte natural de pedra',min:2,max:7},ruina:{name:'Travessia arruinada',min:3,max:12}});
const tendencies=deep({
 galerias:{abyss:{nenhum:55,fissura:30,interno:8,divisor:7},water:{nenhum:35,lago:25,curso:20,faixa:8,raso:7,parcial:5}},
 formacoes:{abyss:{nenhum:45,fissura:15,interno:15,divisor:10,ilhas:8,peninsulas:7},water:{nenhum:25,'grande-lago':25,lago:10,raso:15,parcial:15,curso:10}},
 ramificadas:{abyss:{nenhum:45,fissura:40,divisor:15},water:{nenhum:35,curso:30,lago:15,faixa:10,parcial:10}},
 abismo:{abyss:{divisor:35,ilhas:25,interno:20,peninsulas:20},water:{nenhum:75,lago:10,raso:5,faixa:5,parcial:5}}});
const draw=(table,r)=>{const l=Object.entries(table),sum=l.reduce((n,[,w])=>n+w,0);let v=r()*sum;for(const [id,w] of l){if(v<w)return id;v-=w;}return l.at(-1)[0];};
const BASE=Object.freeze({abyss:AUTO,water:AUTO,crossing:AUTO,islands:AUTO,extent:1});
/* What was asked, checked. An unknown value is an error, never something else in its place. */
function request(o={}){const q={...BASE,...o},ok=(v,t)=>v===AUTO||v===NONE||Object.hasOwn(t,v);if(Object.keys(q).some(k=>!Object.hasOwn(BASE,k))||!ok(q.abyss,abysses)||!ok(q.water,waters)||!(q.crossing===AUTO||Object.hasOwn(crossings,q.crossing))||![AUTO,'sim','nao'].includes(q.islands)||!(q.extent>=.6&&q.extent<=1.5))throw Error('Configuração ambiental inválida: '+JSON.stringify(o));return Object.freeze(q);}
/* The chances of an identity. `lean` multiplies some of them, for whoever wants a kind of map more often: {water: {id: factor}, abyss: {...}, first: the
 * one that stays when a small map would get both}. It is never a request: what is drawn may still be given up. */
const table=(identity,k,lean=null)=>lean?.[k]?Object.fromEntries(Object.entries(tendencies[identity][k]).map(([id,w])=>[id,w*(lean[k][id]??1)])):tendencies[identity][k];
/* The structures of a map. A small map drawn by chance gets one structure at the most. `skip`: 'abyss:id' or 'water:id' already given up. */
function choose(identity,q,{seed,small,skip=[],lean=null}){const t={abyss:table(identity,'abyss',lean),water:table(identity,'water',lean)},r=S.random(seed+':tendencia'),pick=(k)=>{const left=Object.fromEntries(Object.entries(t[k]).filter(([id])=>!skip.includes(k+':'+id))),v=draw(Object.keys(left).length?left:{nenhum:1},r);return q[k]===AUTO?v:q[k];};
 let abyss=pick('abyss'),water=pick('water');const coin=r()<.5;if(small&&abyss!==NONE&&water!==NONE){if(q.abyss===AUTO&&(q.water!==AUTO||(lean?.first?lean.first==='water':coin)))abyss=NONE;else if(q.water===AUTO)water=NONE;}return {abyss,water};}
/* The kind of a crossing, by its length. */
function structure(length,asked,r){const fits=id=>length>=crossings[id].min&&length<=crossings[id].max;if(asked!==AUTO&&asked!=='ruina')return fits(asked)?asked:null;const w=length>=6?{suspensa:60,madeira:20,pedra:20}:length>=4?{madeira:40,pedra:35,suspensa:25}:{pedra:50,madeira:50};return draw(Object.fromEntries(Object.entries(w).filter(([id])=>fits(id))),r);}
return Object.freeze({AUTO,NONE,BASE,abysses,waters,crossings,tendencies,table,request,choose,structure,draw});});
