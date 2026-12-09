/* Seeded placement recipes: no engine, geometry mutation or combat RNG. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./AdventureInfluence'):root.BMAdventureInfluence);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureContentPlacement=api;})(globalThis,function(I){
'use strict';
const recipes=Object.freeze({recovery:Object.freeze({isolation:4,clearance:.35,degree:-.18,entry:-2,portal:-2}),morcego:Object.freeze({isolation:.7,clearance:.65,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),caveira:Object.freeze({isolation:.85,clearance:.8,degree:.25,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),diabinho:Object.freeze({isolation:.9,clearance:.5,degree:.22,entry:-3,portal:-3,enemy:-4,treasure:-1.5}),ogro:Object.freeze({isolation:.7,clearance:1.15,degree:.3,entry:-3,portal:-3,enemy:-4,treasure:-1.5})});
function hash(s){let n=2166136261;for(const c of String(s)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0)/4294967296;}
const key=p=>`${p.x},${p.y}`, manhattan=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const immutable=a=>Object.freeze(a.map(Object.freeze));
function plan(m,{seed='0',id='',role='main',fields,sources={entries:[],portals:[],exits:[]},start=null,encounter=null}={}){
 const structural=fields||I.structural(m,sources),anchors=[...sources.entries,...sources.portals,...sources.exits,...(start?[start]:[])],arrival=I.distance(m,anchors),reserved=new Set(anchors.map(key)),enemies=[],rewards=[],refusals=[],decisions=[];
 const floor=[];for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++)if(m[y][x]===0)floor.push({x,y});
 function pick(kind,slot=0){const occupied=[...enemies,...rewards],spacing=I.distance(m,occupied),dynamic={enemy:I.heat(m,enemies),treasure:I.heat(m,rewards)},layers={...structural,...dynamic},weights=recipes[kind];
  const score=I.combine(m,Object.entries(weights).map(([name,weight])=>({field:layers[name],weight})));
  // Hard exclusion: every possible arrival/portal, even if currently locked. No wall, overlap or adjacent spawn.
  const eligible=floor.filter(p=>!reserved.has(key(p))&&arrival[p.y][p.x]!==null&&arrival[p.y][p.x]>=4&&anchors.every(a=>manhattan(a,p)>=3)&&!occupied.some(a=>manhattan(a,p)<3)&&(spacing[p.y][p.x]===null||spacing[p.y][p.x]>=4));
  const preferred=eligible.filter(p=>structural.clearance[p.y][p.x]>=2),pool=preferred.length?preferred:eligible;
  if(!pool.length){refusals.push({kind,reason:'no-safe-cell'});return null;}
  const ranked=pool.map(p=>({...p,score:score[p.y][p.x],rank:score[p.y][p.x]+.6*hash(`${seed}:${id}:placement:${kind}:${encounter&&kind!=="recovery"?slot+":" : ""}${key(p)}`)})).sort((a,b)=>b.rank-a.rank||a.y-b.y||a.x-b.x);
  const {x,y,score:raw}=ranked[0];decisions.push({kind,x,y,score:raw,candidates:eligible.length,preferred:preferred.length,clearance:structural.clearance[y][x],arrivalDistance:arrival[y][x],spacing:spacing[y][x]});return {x,y};
 }
 // Optional branches get one native recovery pickup. No new economy or guardian mechanics.
 if(role==='optional'){const p=pick('recovery');if(p)rewards.push({...p,kind:hash(`${seed}:${id}:reward-kind`)<.5?'heart':'manaHeart'});}
 for(const entry of encounter?.roster??[{kind:'diabinho'},{kind:'ogro'}]){const p=pick(entry.kind,entry.slot);if(p)enemies.push({...p,...entry});else if(encounter)Object.assign(refusals.at(-1),{slot:entry.slot,cost:entry.cost});}
 const spent=encounter?enemies.reduce((n,p)=>n+p.cost,0):null;
 return Object.freeze({id,role,...(encounter?{budget:Object.freeze({target:encounter.budget,planned:encounter.planned,spent,unallocated:encounter.unallocated,unplaced:encounter.planned-spent,remaining:encounter.budget-spent,cap:encounter.cap,difficulty:encounter.difficulty,roster:encounter.roster})}:{}),enemies:immutable(enemies),rewards:immutable(rewards),refusals:immutable(refusals),decisions:immutable(decisions)});
}
return Object.freeze({recipes,plan});
});
