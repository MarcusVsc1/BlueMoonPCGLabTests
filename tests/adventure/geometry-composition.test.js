'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const G=require('../../model/AdventureMapGenerator'),P=require('../../model/AdventurePhases')({});
function unit(){let checks=0;const ok=(v,msg)=>{assert(v,msg);checks++;};const report=[];
 for(const d of P.catalog.slice(1,3)){
  const selected=new Set();for(let seed=0;seed<256;seed++){const g=G.generate(d,seed,'hybrid-auto');selected.add(g.generation.algorithm);ok(G.compositions.includes(g.generation.algorithm));}ok(selected.size===G.compositions.length);
  for(const id of G.compositions){const layouts=new Set(),axes=new Set(),orders=new Set();let minFloor=1,maxFloor=0,repairs=0;
   for(let seed=0;seed<256;seed++){
    const g=G.generate(d,seed,id),m=G.matrix(g),meta=g.generation,{axis,seam,gateway,width}=meta.partition;
    ok(JSON.stringify(g)===JSON.stringify(G.generate(d,seed,id)));ok(G.connected(m));ok(JSON.stringify(P.matrix(g))===JSON.stringify(m));
    ok(meta.regions.length===2&&meta.regions[0].algorithm!==meta.regions[1].algorithm);ok(meta.regions.every(r=>r.floorTiles>0));ok(meta.regions.reduce((n,r)=>n+r.repairs,0)===meta.repairs);
    ok(m[0].every(t=>t===6)&&m.at(-1).every(t=>t===6)&&m.every(row=>row[0]===6&&row.at(-1)===6));
    const boundary=axis==='x'?m.map(row=>row[seam]):m[seam];ok(width===3&&boundary.every((v,i)=>v===(Math.abs(i-gateway)<=1?0:6)));
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)ok((axis==='x'?m[gateway+i][seam+j]:m[seam+j][gateway+i])===0,'Passagem estreita');
    for(const [x,y] of [[1,1],[6,3],[11,8],[Math.floor(d.start.x/32),Math.floor(d.start.y/32)],[d.exit.x,d.exit.y]])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(x+dx>0&&y+dy>0&&x+dx<d.columns-1&&y+dy<d.lines-1)ok(m[y+dy][x+dx]===0,'Posição obrigatória bloqueada');
    const floor=m.flat().filter(v=>v===0).length;ok(floor===meta.regions.reduce((n,r)=>n+r.floorTiles,3));ok(Math.abs(meta.floorRatio-floor/((d.columns-2)*(d.lines-2)))<1e-12);ok(meta.floorRatio>.25&&meta.floorRatio<1);
    layouts.add(JSON.stringify(g.walls));axes.add(axis);orders.add(meta.regions.map(r=>r.algorithm).join('+'));minFloor=Math.min(minFloor,meta.floorRatio);maxFloor=Math.max(maxFloor,meta.floorRatio);repairs+=meta.repairs;
   }ok(layouts.size>200);ok(orders.size===2);report.push({map:d.id,composition:id,seeds:256,unique:layouts.size,axes:[...axes],orders:[...orders],minFloor,maxFloor,repairs});
  }
 }
 return {checks,maps:1536,report};
}
function native(root){const loader=require('../core/game-loader').createLoader(root);for(const recipe of ['hybrid-auto',...G.compositions]){const c=loader(42,12,true,'bmAdventureRoom=empty&bmAdventureGraph=linear&bmAdventureGeometry='+recipe);const result=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const s=cena1,M=BMAdventureMode;M.start(s);const first=s.map;const go=kind=>{const p=M.phaseStatus(s).portals.find(x=>x.kind===kind);s.pc.x=160;s.pc.y=160;M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;if(!M.stepPhase(s))throw Error('portal');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);if(M.transitionActive(s))throw Error('fade');};go('next');const map=s.map,info=M.phaseStatus(s);go('back');const back=s.map===first;go('next');return {info,back,cached:s.map===map};})()`,c)));assert(result.back&&result.cached);assert.equal(result.info.generation.regions.length,2);assert(G.compositions.includes(result.info.generation.algorithm));if(recipe!=='hybrid-auto')assert.equal(result.info.generation.algorithm,recipe);}return {passed:true,configurations:4};}
if(require.main===module){const result={unit:unit()};if(!process.argv.includes('--unit'))result.native=native(path.resolve(__dirname,'../..'));console.log(JSON.stringify(result,null,2));}module.exports={unit,native};
