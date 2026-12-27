/* Adapter for native Sokoban boards; world coordinates are x=column,y=row. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureSokobanPlan=api;})(globalThis,function(){'use strict';
const MIN_SIDE=5,MAX_SIDE=10,MAX_AREA=70;
function validSize(w,h){return Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>=MIN_SIDE&&h>=MIN_SIDE&&w<=MAX_SIDE&&h<=MAX_SIDE&&w*h<=MAX_AREA;}
// Prefer useful intermediate sizes, then every other legal size. Outer walls are extra.
function sizes(){const a=[];for(let w=MIN_SIDE;w<=MAX_SIDE;w++)for(let h=MIN_SIDE;h<=MAX_SIDE;h++)if(validSize(w,h))a.push({w,h});return a.sort((a,b)=>Math.abs(a.w*a.h-42)-Math.abs(b.w*b.h-42)||Math.abs(a.w-a.h)-Math.abs(b.w-b.h)||b.w*b.h-a.w*a.h||a.w-b.w).map(({w,h})=>({w:w+2,h:h+2}));}
const DIR=[[0,-1],[0,1],[-1,0],[1,0]],key=(x,y)=>`${x},${y}`;
// Convert a reserved outer footprint to the exact solver domain. Existing walls
// on the rim remain structural; only the single floor door is left open.
function enclosure(reservation){
 const {x,y,w,h}=reservation.rect,door=reservation.access.inside,outside=reservation.access.outside;
 if(reservation.border!==1||!validSize(w-2,h-2))throw Error('Sokoban: reserva sem perimetro');
 const inside={x:2*door.x-outside.x,y:2*door.y-outside.y},rect={x:x+1,y:y+1,w:w-2,h:h-2},rim=[];
 if(!inRect(rect,inside))throw Error('Sokoban: entrada invalida');
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(!inRect(rect,{x:i,y:j})&&(i!==door.x||j!==door.y))rim.push({x:i,y:j});
 return {rect,access:{inside,outside:{...outside}},door:{...door},rim};
}
const inRect=(r,p)=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.h;
function project(matrix,reservation,winner){
 const {x,y,w,h}=reservation.rect, a=winner?.snapshot,b=winner?.board;
 if(!validSize(w,h)||!a||!b||a.length!==h||b.length!==h||a.some(r=>r.length!==w)||b.some(r=>r.length!==w))return null;
 const cells=[],walls=[],boxes=[],goals=[];let start=null;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p={x:x+i,y:y+j},t=a[j][i]?.tipo,g=b[j][i]?.tipo;
  if(matrix[p.y]?.[p.x]!==0||!['vazio','parede','caixa','jogador'].includes(t)||!['vazio','parede','caixa','jogador'].includes(g)||(t==='parede')!==(g==='parede'))return null;
  cells.push(p);if(t==='parede')walls.push(p);if(t==='caixa')boxes.push(p);if(g==='caixa')goals.push(p);if(t==='jogador'){if(start)return null;start=p;}
 }
 if(!start||start.x!==reservation.access.inside.x||start.y!==reservation.access.inside.y||boxes.length<2||boxes.length!==goals.length||boxes.every(p=>goals.some(g=>g.x===p.x&&g.y===p.y)))return null;
 return {rect:{...reservation.rect},cells,walls,boxes,goals,start,outside:{...reservation.access.outside},...(reservation.rim?{rim:reservation.rim,door:reservation.door}: {})};
}
// Full-map cardinal flood. The generated matrix is immutable; boxes are explicit obstacles.
function reachable(matrix,from,to,walls=[],boxes=[]){const blocked=new Set([...walls,...boxes].map(p=>key(p.x,p.y))),valid=(x,y)=>matrix[y]?.[x]===0&&!blocked.has(key(x,y));if(!valid(from.x,from.y)||!valid(to.x,to.y))return false;const q=[from],seen=new Set([key(from.x,from.y)]);for(let i=0;i<q.length;i++){const p=q[i];if(p.x===to.x&&p.y===to.y)return true;for(const [dx,dy] of DIR){const x=p.x+dx,y=p.y+dy,k=key(x,y);if(valid(x,y)&&!seen.has(k)){seen.add(k);q.push({x,y});}}}return false;}
// Replay the native solver's solution using sword pushes (player stays on stand cell).
// A manual reset makes temporary isolation legal. No solver internals duplicated.
function certify(matrix,p,solution){if(!p||solution?.status!=='solved'||!Array.isArray(solution.pushes)||solution.pushes.length<2)return false;
 let boxes=p.boxes.map(q=>({...q})),player=p.start;
 const at=i=>({x:p.rect.x+i%p.rect.w,y:p.rect.y+Math.floor(i/p.rect.w)}),same=(a,b)=>a.x===b.x&&a.y===b.y;
 const domain=matrix.map((row,y)=>row.map((v,x)=>inRect(p.rect,{x,y})?v:6));
 if(!reachable(domain,p.start,p.start,p.walls,boxes))return false;
 for(const step of solution.pushes){if(![step.from,step.to,step.stand].every(i=>Number.isSafeInteger(i)&&i>=0&&i<p.rect.w*p.rect.h))return false;const from=at(step.from),to=at(step.to),stand=at(step.stand),dx=to.x-from.x,dy=to.y-from.y;
  const idx=boxes.findIndex(q=>same(q,from));if(idx<0||Math.abs(dx)+Math.abs(dy)!==1||stand.x!==from.x-dx||stand.y!==from.y-dy||boxes.some(q=>same(q,to))||p.walls.some(q=>same(q,to))||!reachable(domain,player,stand,p.walls,boxes))return false;
  boxes[idx]=to;player=stand;
 }
 return boxes.every(q=>p.goals.some(g=>same(q,g)));
}
// 15H.4B: N1 falls to "always push a box closer to a goal"; N2 cannot be solved that way, so at least one push must
// first take a box away. The classifier's own 1..5 level is not used. Only N1 and N2 have rules; N3/N4 stay as before.
const levels=Object.freeze({
 1:m=>m.greedyStatus==='solved'&&m.nonDecreasing===0&&m.boxLines<=5&&m.pushes<=8,
 2:m=>m.greedyStatus==='greedy_failed'&&m.boxLines>=4&&m.pushes>=6});
const meets=(analysis,level)=>!levels[level]||levels[level](analysis.metrics);
// No trivial diagnostic fallback: acceptance uses the original difficulty evaluator.
function choose(matrix,reservation,{generate,solve,level}){
 if(!validSize(reservation.rect.w,reservation.rect.h))return {plan:null,rejections:[{source:'native',reason:'invalid-size'}]};
 const generated=generate(reservation),analysis=generated?.analysis;
 const reject=reason=>({plan:null,rejections:[{source:'native',reason}],stats:generated?.stats??null});
 if(!generated?.winner)return reject('no-native-candidate');
 if(analysis?.status!=='solved'||analysis.trivial!==false)return reject('trivial-or-unrated');
 if(!meets(analysis,level))return reject('below-level');
 const p=project(matrix,reservation,generated.winner);if(!p)return reject('invalid-board');
 const solution=solve(generated.winner);if(!certify(matrix,p,solution))return reject('no-certified-solution');
 return {plan:{...p,source:'native',solution:solution.pushes,analysis},rejections:[],stats:generated.stats??null};
}
return Object.freeze({MIN_SIDE,MAX_SIDE,MAX_AREA,validSize,sizes,enclosure,inRect,project,reachable,certify,meets,choose});
});
