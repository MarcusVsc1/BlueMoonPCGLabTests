/* Themes describe geometry; difficulty and content budgets are separate axes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureThemeProfiles=api;})(globalThis,function(){
'use strict';
const ids=['bsp','cellular','random-walk'];
const identityWeights=Object.freeze({fortaleza:Object.freeze({ortogonal:12,compartimentada:3,axial:1}),ruinas:Object.freeze({fragmentada:12,compartimentada:1,organica:1}),cavernas:Object.freeze({organica:12,fragmentada:1}),santuario:Object.freeze({axial:12,ortogonal:1,compartimentada:1})});
const profile=(id,name,weights,loopChance)=>Object.freeze({id,name,weights:Object.freeze(Object.fromEntries(ids.map((k,i)=>[k,weights[i]]))),loopChance,identities:identityWeights[id]});
const catalog=Object.freeze({fortaleza:profile('fortaleza','Fortaleza',[6,2,2],15),ruinas:profile('ruinas','Ruínas',[2,2,6],45),cavernas:profile('cavernas','Cavernas',[2,6,2],35),santuario:profile('santuario','Santuário',[4,3,3],60)});
const first='fortaleza',last='santuario',middle=Object.freeze(['ruinas','cavernas']);
function random(seed){let n=2166136261;for(const c of String(seed)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function get(id){return Object.hasOwn(catalog,id)?catalog[id]:null;}
function difficulty(value,fallback=1){const n=Number(value);return value!==null&&value!==''&&Number.isInteger(n)&&n>=1&&n<=5?n:fallback;}
// Future full partida plan: fixed ends, shuffled middle decks, no consecutive repetitions.
// It is not the experimental two-phase lifecycle.
function sequence(seed,total){if(!Number.isInteger(total)||total<2||total>20)throw Error('Quantidade de fases inválida');const r=random(`${seed}:adventure:themes`),out=[first];let deck=[];while(out.length<total-1){if(!deck.length){deck=[...middle];if(r(2))deck.reverse();if(deck[0]===out.at(-1))deck.reverse();}out.push(deck.shift());}out.push(last);return Object.freeze(out);}
// Every provider survives in maps of three or more regions; allocate surplus by
// weighted deficit, then shuffle with a dedicated stream. No difficulty input.
function regionalOrder(p,count,r){if(!get(p?.id)||!Number.isInteger(count)||count<1)throw Error('Perfil regional inválido');const total=ids.reduce((n,id)=>n+p.weights[id],0),counts=Object.fromEntries(ids.map(id=>[id,count>=ids.length?1:0]));let remaining=count-Object.values(counts).reduce((a,b)=>a+b,0);while(remaining-->0){const ranked=ids.map(id=>({id,score:count*p.weights[id]/total-counts[id],tie:r(10000)})).sort((a,b)=>b.score-a.score||a.tie-b.tie);counts[ranked[0].id]++;}const order=ids.flatMap(id=>Array(counts[id]).fill(id));for(let i=order.length-1;i>0;i--){const j=r(i+1);[order[i],order[j]]=[order[j],order[i]];}return order;}
return Object.freeze({catalog,first,last,middle,get,difficulty,sequence,regionalOrder});});
