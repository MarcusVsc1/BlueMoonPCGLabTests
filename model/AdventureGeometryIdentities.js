/* Reusable spatial grammars. No theme, difficulty, combat or scene dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureGeometryIdentities=api;})(globalThis,function(){
'use strict';
const providers=['bsp','cellular','random-walk'];
function identity(id,weights,partition,gate,shape,loops){return Object.freeze({id,weights:Object.freeze(Object.fromEntries(providers.map((k,i)=>[k,weights[i]]))),partition:Object.freeze(partition),gate,shape,loopChance:loops});}
const catalog=Object.freeze({
 ortogonal:identity('ortogonal',[7,2,1],{balance:.065,axis:4,jitter:.25},'center','rectangle',18),
 compartimentada:identity('compartimentada',[6,1,3],{balance:.035,axis:3,jitter:1.5},'offset','chambers',28),
 fragmentada:identity('fragmentada',[2,1,7],{balance:.006,axis:.5,jitter:3},'offset','fragment',42),
 organica:identity('organica',[1,7,2],{balance:.012,axis:1,jitter:2.4},'free','organic',35),
 axial:identity('axial',[5,3,2],{balance:.095,axis:5,jitter:.12},'center','axis',55)
});
function get(id){return Object.hasOwn(catalog,id)?catalog[id]:null;}
function random(seed){let n=2166136261;for(const c of String(seed)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return max=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*max);};}
function weighted(entries,r){const total=entries.reduce((n,e)=>n+e[1],0);let v=r(total);for(const [id,w] of entries){if(v<w)return id;v-=w;}throw Error('Pesos inválidos');}
// Functional model supplies eligible identities (optional); phase owns only preferences.
function phase(weights,seed,phaseIndex,mapIds){
 if(!weights||!Array.isArray(mapIds)||!Number.isSafeInteger(phaseIndex)||phaseIndex<0||mapIds.some(id=>!Number.isSafeInteger(id)||id<0)||new Set(mapIds).size!==mapIds.length)throw Error('Plano geométrico inválido');
 const entries=Object.entries(weights);if(!entries.length||entries.some(([id,w])=>!get(id)||!Number.isSafeInteger(w)||w<=0)||!Number.isSafeInteger(entries.reduce((n,e)=>n+e[1],0)))throw Error('Identidades inválidas');
 const r=random(`${seed}:phase:${phaseIndex}:identity`),dominant=weighted(entries,r),remaining=entries.filter(([id])=>id!==dominant),secondary=[],quota=Math.ceil(mapIds.length*2/3);
 while(remaining.length&&secondary.length<Math.min(2,mapIds.length-quota)){const id=weighted(remaining,r);secondary.push(id);remaining.splice(remaining.findIndex(e=>e[0]===id),1);}
 const assignment={},order=mapIds.slice().sort((a,b)=>a-b);for(let i=order.length-1;i>0;i--){const j=r(i+1);[order[i],order[j]]=[order[j],order[i]];}
 for(let i=0;i<order.length;i++)assignment[order[i]]=i<quota||!secondary.length?dominant:secondary[(i-quota)%secondary.length];
 return Object.freeze({dominant,secondary:Object.freeze(secondary),assignment:Object.freeze(assignment),eligible:Object.freeze(entries.map(([id])=>id))});
}
function select(plan,mapId,allowed=null){const eligible=allowed==null?plan.eligible:plan.eligible.filter(id=>allowed.includes(id));if(!eligible.length)return null;return get([plan.assignment[mapId],plan.dominant,...plan.secondary,...eligible].find(id=>eligible.includes(id)));}
// Allocate by weighted deficit without a mandatory quota per provider. Diversity
// is planned at phase level; a compact region need not contain all providers.
function regionalOrder(p,count,r){if(!p||!Number.isSafeInteger(count)||count<1)throw Error('Ordem regional inválida');const total=providers.reduce((n,k)=>n+p.weights[k],0),counts=Object.fromEntries(providers.map(k=>[k,0]));for(let i=0;i<count;i++){const ranked=providers.map(id=>({id,score:count*p.weights[id]/total-counts[id],tie:r(10000)})).sort((a,b)=>b.score-a.score||a.tie-b.tie);counts[ranked[0].id]++;}const order=providers.flatMap(id=>Array(counts[id]).fill(id));for(let i=order.length-1;i>0;i--){const j=r(i+1);[order[i],order[j]]=[order[j],order[i]];}return order;}
function gateway(p,lo,hi,width,r){const max=hi-width+1;if(p.gate==='center')return Math.floor((lo+max)/2);if(p.gate==='offset')return r(2)?lo:max;return lo+r(max-lo+1);}
// Modify provider output inside each region. All reserved cells are restored by the
// ordinary connectivity repair afterwards; partition boundaries are never touched.
function shape(m,p,r){const w=m[0].length,h=m.length,cx=(w-1)/2,cy=(h-1)/2,flip=r(2),side=r(2);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const dx=Math.abs(x-cx),dy=Math.abs(y-cy),edge=Math.min(x,y,w-1-x,h-1-y);switch(p.shape){
 case 'rectangle':if(x>=2&&x<=w-3&&y>=2&&y<=h-3)m[y][x]=0;else if((flip?x===1:x===w-2)&&dy>1.5)m[y][x]=6;break;
 case 'chambers':if(dx<=1&&dy>1.5&&w>=8)m[y][x]=6;else if(dy<=1||edge>=2)m[y][x]=0;break;
 case 'fragment':{
  // Architectural shell with interrupted internal dividers, not random noise.
  const along=flip?y:x,across=flip?x:y,length=flip?h:w,mid=Math.floor((flip?w:h)/2);
  if(edge>=2||across===mid||along>=2&&along<=length-3)m[y][x]=0;
  // Leave a wall stub at one end of the old divider; the other end is broken.
  if(across===mid&&(side?along<=2:along>=length-3)&&edge>=1)m[y][x]=6;
  break;
 }
 case 'organic':if((dx/(w/2))**2+(dy/(h/2))**2>.65&&r(100)<85)m[y][x]=6;else if((dx/(w/2))**2+(dy/(h/2))**2<.35)m[y][x]=0;break;
 case 'axis':{const a=flip?dy:dx,b=flip?dx:dy;if(a<=.5||b<=.5)m[y][x]=0;else if(a>1&&b>1)m[y][x]=6;break;}
 }}return m;}

// Structural degradation operates on actual partition seams, not noise. All
// edits are explicit; the caller supplies valid shared boundaries and reserves.
function degrade(m,edges,gateways,regions,reserved,r,maxSquare){
 const w=m[0].length,h=m.length,edits=[],ruptures=[],pillars=[];
 const safe=(x,y)=>x>0&&y>0&&x<w-1&&y<h-1&&!reserved.some(([a,b])=>Math.abs(x-a)<=1&&Math.abs(y-b)<=1);
 const point=(e,k,delta=0)=>e.axis===0?[e.seam+delta,k]:[k,e.seam+delta];
 const get=([x,y])=>m[y]?.[x],set=([x,y],v)=>{m[y][x]=v;};
 const order=edges.map(e=>({e,tie:r(1000000)})).sort((a,b)=>a.tie-b.tie);
 // At most one new breach per shared seam; preserve a wall remnant on that seam.
 for(const {e} of order){
  const candidates=[];for(let at=e.lo;at<e.hi;at++){
   const cells=[point(e,at),point(e,at+1)];
   if(!cells.every(([x,y])=>safe(x,y))||!cells.every(p=>get(p)===6))continue;
   if(![at,at+1].every(k=>get(point(e,k,-1))===0&&get(point(e,k,1))===0))continue;
   // At least one piece of the former wall must survive, including a 1-cell
   // separation from an existing gateway whenever space permits.
   if(!Array.from({length:e.hi-e.lo+1},(_,i)=>e.lo+i).some(k=>k!==at&&k!==at+1&&get(point(e,k))===6))continue;
   candidates.push({at,cells,tie:r(1000000)});
  }
  candidates.sort((a,b)=>a.tie-b.tie);for(const {at,cells} of candidates){
   cells.forEach(p=>set(p,0));if(maxSquare(m)>8){cells.forEach(p=>set(p,6));continue;}
   const g=Object.freeze({regions:Object.freeze([e.low,e.high]),axis:e.axis===0?'x':'y',seam:e.seam,start:at,width:2,kind:'breach'});
   ruptures.push(g);for(const [x,y] of cells)edits.push(Object.freeze({x,y,from:6,to:0,kind:'breach'}));break;
  }
 }
 const gateCells=[...gateways,...ruptures].flatMap(g=>Array.from({length:g.width},(_,k)=>g.axis==='x'?[g.seam,g.start+k]:[g.start+k,g.seam]));
 const pillarSafe=(x,y)=>safe(x,y)&&!gateCells.some(([a,b])=>Math.abs(x-a)<=1&&Math.abs(y-b)<=1);
 function placePillar(x,y,i){m[y][x]=6;pillars.push(Object.freeze({x,y,region:i}));edits.push(Object.freeze({x,y,from:0,to:6,kind:'pillar'}));}
 // Isolated remnants must have a full ring of floor, so removing their center
 // cannot disconnect the cardinal graph or close a portal. Limit one per region.
 for(let i=0;i<regions.length;i++){
  const [x,y,a,b]=regions[i].bounds,candidates=[];
  for(let yy=y+2;yy<=b-2;yy++)for(let xx=x+2;xx<=a-2;xx++){
   if(!pillarSafe(xx,yy))continue;let all=true;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(m[yy+dy][xx+dx]!==0)all=false;
   if(all)candidates.push([xx,yy]);
  }
  if(!candidates.length||r(100)>=65)continue;
  const [xx,yy]=candidates[r(candidates.length)];placePillar(xx,yy,i);
 }
 // A wide chamber can exceed the global 8x8 limit (particularly under pressure
 // with atypically large leaves). Break each 9x9 window with a protected remnant.
 while(maxSquare(m)>8){
  let window=null;outer:for(let y=1;y+8<h-1;y++)for(let x=1;x+8<w-1;x++){
   if(Array.from({length:9},(_,k)=>m[y+k].slice(x,x+9).every(v=>v===0)).every(Boolean)){window=[x,y];break outer;}
  }
  if(!window)throw Error('Janela aberta inconsistente');
  const [x,y]=window,candidates=[];
  for(let yy=y+1;yy<=y+7;yy++)for(let xx=x+1;xx<=x+7;xx++){
   if(!pillarSafe(xx,yy))continue;const i=regions.findIndex(({bounds:[a,b,c,d]})=>xx>a&&xx<c&&yy>b&&yy<d);if(i<0)continue;
   candidates.push({x:xx,y:yy,i,score:Math.abs(xx-x-4)+Math.abs(yy-y-4),tie:r(10000)});
  }
  candidates.sort((a,b)=>a.score-b.score||a.tie-b.tie);if(!candidates.length)throw Error('Janela sem posição segura para remanescente');
  const p=candidates[0];placePillar(p.x,p.y,p.i);
 }
 return Object.freeze({ruptures:Object.freeze(ruptures),pillars:Object.freeze(pillars),edits:Object.freeze(edits)});
}
return Object.freeze({catalog,get,phase,select,regionalOrder,gateway,shape,degrade});});
