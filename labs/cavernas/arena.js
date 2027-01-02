/* Laboratory of the caverns — when a natural chamber may hold the combat arena of the Adventure. The chambers come from chambers.js; the probability, the
 * budget, the enemies, the reward, the closing and the victory are the ones of the game. Here only: what must stay outside, what a fight needs, and why not. */
(function(root,factory){const common=typeof module==='object'&&module.exports,q=n=>common?require('../../model/'+n):root['BM'+n],api=factory(q('AdventureNaturalShapes'),q('AdventureNaturalTerrain'),common?require('./chambers.js'):root.BMNaturalChambers);if(common)module.exports=api;else root.BMCavernasArena=api;})(globalThis,function(S,T,D){'use strict';
const MODES=Object.freeze({retangular:'Retangular do jogo',seca:'Câmara natural seca',natural:'Câmara natural com água rasa',hibrida:'Retangular ou, sem ela, natural'});
/* From the arenas of the fortress (36 to 64 cells, one closed cell) and from the measures of 15M.1D.1A. chase: share of the pairs of cells in which who walks
 * straight, sliding on the walls, arrives; the enemies of an arena do nothing else.
 * run: steps of Lyra from the access before the birth (0.75 s, about three cells walking). */
const LIMITS=Object.freeze({useful:36,total:110,narrow:.2,roomy:.6,gates:8,mouth:4,accesses:4,chase:.8,dry:16,enemies:4,run:5});
const DIR=S.DIR,code=(p,w)=>p.y*w+p.x;
const shape=matrix=>({h:matrix.length,w:matrix[0].length,walk:(x,y)=>matrix[y]?.[x]===0});
/* Doors with the cells around them, what was already placed, crossings and their two ends: the closing is always on the bank. */
function outside({portals,anchors=[],enemies=[],rewards=[],hold}){const l=[...portals.flatMap(p=>[p,...S.RING.map(([a,b])=>({x:p.x+a,y:p.y+b}))]),...anchors,...enemies,...rewards].map(({x,y})=>({x,y}));hold?.forEach((row,y)=>row.forEach((v,x)=>{if(v===T.CROSSING)l.push({x,y});}));return l;}
function chase(cells,is){let ok=0,all=0;for(const a of cells)for(const b of cells){if(a===b)continue;all++;let {x,y}=a;for(;;){const dx=Math.sign(b.x-x),dy=Math.sign(b.y-y);if(!dx&&!dy){ok++;break;}if(dx&&dy&&is(x+dx,y)&&is(x,y+dy)&&is(x+dx,y+dy)){x+=dx;y+=dy;}else if(dx&&is(x+dx,y))x+=dx;else if(dy&&is(x,y+dy))y+=dy;else break;}}return all?ok/all:0;}
/* Everybody is born wherever Lyra may be when the arena closes: apart from each other by the rule of the game and from her by its distance, plus half a cell
 * to each side. `from`: the cells she can reach between touching the inside and the birth. */
function births(from,spots,n){const far=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)>=2.75;return from.every(p=>{const free=spots.filter(q=>far(p,q)),chosen=[];return (function go(i){if(chosen.length===n)return true;for(let k=i;k<free.length;k++){const q=free[k];if(chosen.some(c=>Math.max(Math.abs(c.x-q.x),Math.abs(c.y-q.y))<=1))continue;chosen.push(q);if(go(k+1))return true;chosen.pop();if(!chosen.length&&k>i+12)return false;}return false;})(0);});}
/* The first reason against a chamber, or what the arena needs from it. route: `points` that must stay joined while it is not there. */
function judge(q,{w,h,walk,points},L=LIMITS){const no=reason=>({ok:false,reason});
 if(q.useful<L.useful)return no('pequena');if(q.total>L.total)return no('grande-demais');if(q.parts!==1)return no('separada');if(q.narrow.length/q.total>L.narrow)return no('estreita');if(q.roomy/q.total<L.roomy)return no('corredor');if(q.accesses.length>L.accesses)return no('muitos-acessos');if(q.gates.length>L.gates)return no('barreira-larga');if(q.accesses.some(a=>a.width>L.mouth))return no('boca-larga');if(q.dry<L.dry)return no('sem-piso-seco');
 const own=new Set(q.cells.map(p=>code(p,w))),shut=new Set([...own,...q.gates.map(p=>code(p,w))]),is=(x,y)=>x>=0&&x<w&&own.has(y*w+x),wet=new Set(q.wet.map(p=>code(p,w)));
 if(points.length){const d=S.distances(w,h,(x,y)=>walk(x,y)&&!shut.has(y*w+x),[points[0]]);if(points.some(p=>d(p.x,p.y)<0))return no('na-rota');}
 const c=chase(q.cells,is);if(c<L.chase)return {...no('perseguicao'),chase:c};
 // The rule of the game (four neighbours inside, two cells from what closes); those with the whole ring inside, when they are enough.
 const around=(p,l)=>l.every(([a,b])=>is(p.x+a,p.y+b)),spots=q.cells.filter(p=>around(p,DIR)&&q.gates.every(g=>Math.hypot(g.x-p.x,g.y-p.y)>=2)).sort((a,b)=>a.x-b.x||a.y-b.y),wide=spots.filter(p=>around(p,S.RING)),reach=S.distances(w,h,(x,y)=>shut.has(y*w+x),q.gates),from=q.cells.filter(p=>reach(p.x,p.y)<=L.run),born=[wide,spots].find(l=>births(from,l,L.enemies));if(!born)return {...no('sem-nascimento'),chase:c};
 const mid={x:q.cells.reduce((n,p)=>n+p.x,0)/q.total,y:q.cells.reduce((n,p)=>n+p.y,0)/q.total},reward=q.cells.filter(p=>!wet.has(code(p,w))&&around(p,S.RING)).sort((a,b)=>Math.hypot(a.x-mid.x,a.y-mid.y)-Math.hypot(b.x-mid.x,b.y-mid.y)||a.y-b.y||a.x-b.x)[0];if(!reward)return {...no('sem-lugar-do-premio'),chase:c};
 return {ok:true,chase:c,spawnCells:born,reward};}
/* Every chamber of a map of the phase, with its answer; the best accepted one first. */
function read(m,{wet=true,hold=null,enemies=true,limits=LIMITS}={}){const s=shape(m.matrix),put=k=>[...(m.placement?.[k]??[]),...(m.encounter?.[k]??[])],points=[...m.descriptor.portals,...(m.descriptor.spatial?.anchors??[]),...(enemies?put('enemies'):[]),...put('rewards')].map(({x,y})=>({x,y})),shallow=(x,y)=>hold?.[y]?.[x]===T.SHALLOW,out=outside({portals:m.descriptor.portals,anchors:m.descriptor.spatial?.anchors,enemies:enemies?put('enemies'):[],rewards:put('rewards'),hold});
 if(!wet)hold?.forEach((row,y)=>row.forEach((v,x)=>{if(v===T.SHALLOW)out.push({x,y});}));
 return D.detect({...s,shallow,outside:out},{maxGates:limits.gates+4}).map(q=>({chamber:q,...judge(q,{...s,points},limits)})).sort((a,b)=>b.ok-a.ok);}
const plain=l=>l.map(({x,y})=>({x,y}));
/* 15M.1D.2: between chambers as good as the best one (score within 5% of it), the one whose every access has two or three cells. */
const ALIKE=.95,tidy=q=>q.chamber.accesses.every(a=>a.width===2||a.width===3);
/* The place as the plan carries it. rect and door serve the readers of the rectangular arena; cells and gates are the truth. */
function region(m,{boca='nota',...opts}={}){const l=read(m,opts),first=l.find(a=>a.ok),q=first&&boca==='preferir'?l.find(a=>a.ok&&a.chamber.score>=first.chamber.score*ALIKE&&tidy(a))??first:first;return {spot:q?{rect:q.chamber.bounds,door:plain(q.chamber.gates)[0],changes:[],cells:plain(q.chamber.cells),gates:plain(q.chamber.gates),spawnCells:plain(q.spawnCells),reward:{x:q.reward.x,y:q.reward.y}}:null,why:l.length?q?null:l[0].reason:'sem-camara',list:l};}
return Object.freeze({MODES,LIMITS,outside,chase,judge,read,region});});
