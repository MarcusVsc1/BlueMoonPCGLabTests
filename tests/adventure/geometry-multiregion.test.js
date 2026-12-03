'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const G=require('../../model/AdventureMapGenerator'),M=require('../../model/AdventureGeometryMultiregion'),P=require('../../model/AdventurePhases')({});
function unit(){let checks=0;const ok=(v,msg)=>{assert(v,msg);checks++;};const report=[];
 for(const d of P.catalog.slice(1,3)){
  const layouts=new Set(),counts=[],squares=[],prior=[],ratios=[],loopCounts=[];let gates=0;
  for(let seed=0;seed<512;seed++){
   const g=G.generate(d,seed,'multiregion'),m=G.matrix(g),meta=g.generation,rs=meta.regions,gs=meta.gateways;
   ok(JSON.stringify(g)===JSON.stringify(G.generate(d,seed,'multiregion')));ok(G.connected(m));ok(JSON.stringify(m)===JSON.stringify(P.matrix(g)));ok(rs.length>=3);ok(new Set(rs.map(r=>r.algorithm)).size===3);ok(gs.length>=rs.length-1);ok(gs.length<=rs.length-1+Math.max(1,Math.floor(rs.length/4)));
   ok(m[0].every(t=>t===6)&&m.at(-1).every(t=>t===6)&&m.every(row=>row[0]===6&&row.at(-1)===6));
   for(const r of rs){const [x,y,a,b]=r.bounds;ok(a-x-1<=10&&b-y-1<=10);ok(a-x-1>=4&&b-y-1>=4);ok(r.floorTiles>=9);ok(m.slice(y+1,b).reduce((n,row)=>n+row.slice(x+1,a).filter(v=>v===0).length,0)===r.floorTiles);}
   for(const e of gs){ok(e.width===2||e.width===3);ok(e.regions[0]!==e.regions[1]);for(let k=0;k<e.width;k++)for(let t=-1;t<=1;t++)ok((e.axis==='x'?m[e.start+k][e.seam+t]:m[e.seam+t][e.start+k])===0,'Portal regional bloqueado');gates++;}
   const seen=new Set([0]);while(true){let n=seen.size;for(const e of gs){const [a,b]=e.regions;if(seen.has(a)||seen.has(b)){seen.add(a);seen.add(b);}}if(n===seen.size)break;}ok(seen.size===rs.length);
   for(const [x,y] of [[1,1],[6,3],[11,8],[Math.floor(d.start.x/32),Math.floor(d.start.y/32)],[d.exit.x,d.exit.y]])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(x+dx>0&&y+dy>0&&x+dx<d.columns-1&&y+dy<d.lines-1)ok(m[y+dy][x+dx]===0,'Âncora bloqueada');
   const actual=m.flat().filter(x=>x===0).length;ok(actual===rs.reduce((n,r)=>n+r.floorTiles,0)+gs.reduce((n,e)=>n+e.width,0));ok(actual===meta.quality.floorTiles);ok(meta.quality.largestOpenSquare<=9);ok(meta.floorRatio>.25&&meta.floorRatio<1);
   // Independent brute-force validation of the maximum empty square.
   let max=0;for(let y=1;y<d.lines-1;y++)for(let x=1;x<d.columns-1;x++){for(let k=1;k<Math.min(d.columns-x,d.lines-y);k++){let good=true;for(let i=0;i<k&&good;i++)if(m[y+k-1][x+i]!==0||m[y+i][x+k-1]!==0)good=false;if(!good)break;max=Math.max(max,k);}}ok(max===meta.quality.largestOpenSquare);
   const old=G.generate(d,seed,'hybrid-auto');prior.push(M.quality(G.matrix(old)).largestOpenSquare);counts.push(rs.length);squares.push(max);ratios.push(meta.floorRatio);loopCounts.push(gs.length-rs.length+1);layouts.add(JSON.stringify(g.walls));
  }
  const summarize=a=>({min:Math.min(...a),max:Math.max(...a),mean:a.reduce((x,y)=>x+y,0)/a.length});ok(layouts.size>=500);report.push({map:d.id,seeds:512,unique:layouts.size,regions:summarize(counts),largestOpenSquare:summarize(squares),previousLargestOpenSquare:summarize(prior),floorRatio:summarize(ratios),optionalConnections:summarize(loopCounts),gateways:gates});
 }
 return {checks,maps:1024,report};
}
function native(root){const loader=require('../core/game-loader').createLoader(root);let maps=0;for(const query of ['bmAdventureRoom=empty&bmAdventureGraph=linear','bmAdventureRoom=empty&bmAdventureGraph=linear&bmAdventureGeometry=multiregion']){const c=loader(42,12,true,query);const result=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{const s=cena1,M=BMAdventureMode;M.start(s);const first=s.map;const go=kind=>{const p=M.phaseStatus(s).portals.find(x=>x.kind===kind);s.pc.x=160;s.pc.y=160;M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;if(!M.stepPhase(s))throw Error('portal');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);if(M.transitionActive(s))throw Error('fade');};go('next');const map=s.map,info=M.phaseStatus(s);go('next');const second=s.map,info2=M.phaseStatus(s);go('back');const cached=s.map===map;go('back');const back=s.map===first;go('next');go('next');return {info,info2,back,cached,secondCached:s.map===second};})()`,c)));assert(result.back&&result.cached&&result.secondCached);for(const info of [result.info,result.info2]){assert.equal(info.generation.algorithm,query.includes('bmAdventureGeometry=')?'multiregion':'multiregion-refined');assert(info.generation.regions.length>=3);assert(info.generation.quality.largestOpenSquare<=9);maps++;}}return {passed:true,maps};}
if(require.main===module){const result={unit:unit()};if(!process.argv.includes('--unit'))result.native=native(path.resolve(__dirname,'../..'));console.log(JSON.stringify(result,null,2));}module.exports={unit,native};
