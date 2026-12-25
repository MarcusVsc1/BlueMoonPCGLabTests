/* Versioned, seed-local selection policy. Does not publish or mutate a phase.
 * A family is drawn before its mode, so mode count does not bias family choice. */
(function(root,factory){const c=typeof module==='object'&&module.exports;const api=factory(n=>c?require('./'+n):root['BM'+n]);if(c)module.exports=api;else root.BMAdventureObstacleSelectionPolicy=api;})(globalThis,function(get){'use strict';
const VERSION='14E5C1-v1',FAMILIES=Object.freeze(['lava','key-door','lever']);
const countWeights=Object.freeze({2:Object.freeze([25,55,17,3]),3:Object.freeze([20,50,24,6])});
const modeWeights=Object.freeze({'lava:spatial':30,'lava:optional':30,'lava:focus':10,'lava:drain':10,'lava:drain-puzzle':10,'lava:drain-unlock':10,'key-door:mandatory':35,'key-door:optional':35,'key-door:serial':10,'key-door:independent':10,'key-door:cycle':10,'lever:local':100});
const ck=(v,m)=>{if(!v)throw Error('Obstacle selection: '+m);};
function normalize(input){ck(input&&typeof input.seed==='string'&&input.seed.length>0&&[2,3].includes(input.budget)&&Number.isSafeInteger(input.phaseId)&&input.phaseId>=0,'invalid seed/budget/phase');return {seed:input.seed,phaseId:input.phaseId,budget:input.budget};}
function random(input){let state=2166136261;for(const c of JSON.stringify([VERSION,input.seed,input.phaseId,input.budget])){for(let i=0;i<c.length;i++)state=Math.imul(state^c.charCodeAt(i),16777619)>>>0;}return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function pick(items,weights,rng){ck(items.length>0&&weights.length===items.length,'empty weighted choice');let v=rng()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<items.length;i++){v-=weights[i];if(v<0)return items[i];}return items.at(-1);}
function modes(families,budget,catalog){let rows=[{ids:[],cost:0,weight:1}];for(const f of families){rows=rows.flatMap(r=>Object.values(catalog).filter(d=>d.family===f&&r.cost+d.cost<=budget).map(d=>({ids:[...r.ids,d.id],cost:r.cost+d.cost,weight:r.weight*modeWeights[d.id]})));}return rows;}
// 15E.4E.1: ambient (spatial) lava has its own F1 draw, on its own stream, so it never competes with
// functional lava. Only about 40% of default partidas have a free map that takes the terrain: .44 gives 15-20%.
const AMBIENT_LAVA=.44;
function ambientLava(input){return input.phaseId===0&&random({seed:input.seed,phaseId:0,budget:'ambient-lava'})()<AMBIENT_LAVA;}
function familySets(n){const sets=[];for(let mask=1;mask<8;mask++){const f=FAMILIES.filter((_,i)=>mask&(1<<i));if(f.length===n)sets.push(f);}return sets;}
function policy(input){const q=normalize(input),rng=random(q),catalog=get('AdventureObstacleBudgetPlan').catalog;ck(Object.keys(modeWeights).every(k=>catalog[k]&&Number.isInteger(modeWeights[k])&&modeWeights[k]>0)&&Object.values(catalog).filter(d=>d.family!=='none').length===Object.keys(modeWeights).length,'catalog drift');const n=pick([0,1,2,3],countWeights[q.budget],rng);if(!n)return {version:VERSION,...q,requestedFamilies:[],order:[[]]};const sets=familySets(n).filter(f=>modes(f,q.budget,catalog).length);// 15E.4E: lava is rare in F1, a tenth of the weight of the other families.
 const weight=family=>q.phaseId===0&&family==='lava'?.1:1;
 const requestedFamilies=pick(sets,sets.map(set=>set.reduce((w,family)=>w*weight(family),1)),rng),order=[];const key=ids=>ids.join('|');function add(fs){const rows=modes(fs,q.budget,catalog).filter(r=>!order.some(ids=>key(ids)===key(r.ids)));if(rows.length){order.push(pick(rows,rows.map(r=>r.weight),rng).ids);return true;}return false;}
 add(requestedFamilies);add(requestedFamilies);let subset=requestedFamilies.slice();while(subset.length>1){const remove=Math.floor(rng()*subset.length);subset=subset.filter((_,i)=>i!==remove);add(subset);}if(n===1){const other=FAMILIES.filter(f=>!requestedFamilies.includes(f));add([pick(other,other.map(weight),rng)]);}order.push([]);ck(order.length<=5,'attempt cap');return {version:VERSION,...q,requestedFamilies,order};}
 function select(input,baseFor,skillMinimum){const p=policy(input),d=get('AdventureObstacleJointPlan').select({seed:p.seed,budget:p.budget,order:p.order},baseFor,skillMinimum);return {policy:p,draft:d};}
function validate(input,baseFor,result){ck(JSON.stringify(select(input,baseFor))===JSON.stringify(result),'noncanonical selection');return true;}
return Object.freeze({VERSION,countWeights,modeWeights,policy,ambientLava,select,validate});});
