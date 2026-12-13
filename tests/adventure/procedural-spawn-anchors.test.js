'use strict';
// Pure native phase audit; run in separate processes before and after installation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const tile=p=>({x:Math.floor(p.x/32),y:Math.floor(p.y/32)}), key=p=>`${p.x},${p.y}`;
const safe=(m,p)=>m[p.y]?.[p.x]===0;
const oldCoords=[{x:6,y:3},{x:11,y:8}], themes=['fortaleza','ruinas','cavernas','santuario'];
function audit(root,stage,out,complete){const report={stage,complete,status:'running',rows:[],diagnostics:[],errors:[],summary:{maps:0,generated:0,enemies:0,rewards:0,refusals:0,unsafe:0,oldFloor:{'6,3':0,'11,8':0}}};let context={};
 try{const req=n=>require(path.join(root,'model',n+'.js')),G=req('AdventureMapGenerator'),Graph=req('AdventureMapGraph'),P=req('AdventurePhases'),I=req('AdventureInfluence');
 const count=complete?100:10;
 // Regression: the pure phase factory supports geometry inspection without runtime callbacks.
 if(stage==='depois'){for(const algorithm of [...G.algorithms,...G.compositions,...G.multiregional,'auto','hybrid-auto']){const opts={algorithm:()=>algorithm},s={_bmAdventure:{seed:42,mapIndex:1}},p=P(opts),q=P({...opts,active:()=>true});assert.deepEqual(p.current(s),q.current({_bmAdventure:{seed:42,mapIndex:1}}),'Pure phase factory: runtime callback leaked into geometry');}report.purePhaseFactory=true;}
 for(const theme of themes)for(let seed=1;seed<=count;seed++){
  const difficulty=1+(seed-1)%5,opts={active:()=>true,theme:()=>theme,difficulty:()=>difficulty,budgetMode:()=> 'tactical',legacySpatialAnchors:()=>true},p=P(opts),q=P(opts),s={_bmAdventure:{seed:String(seed),mapIndex:0}},r={_bmAdventure:{seed:String(seed),mapIndex:0}},g=Graph.generate(String(seed));
  const topology=hash(g),identityPlan=hash(p.geometryPlan(s));
  // Generate in reverse traversal order to check independent descriptor/placement caches.
  const saved=new Map();for(const n of [...g.nodes].reverse()){r._bmAdventure.mapIndex=n.id;saved.set(n.id,{descriptor:hash(q.current(r)),placement:hash(q.placement(r))});}
  for(const n of g.nodes){context={theme,seed,map:n.id};s._bmAdventure.mapIndex=n.id;const d=p.current(s),m=p.matrix(d),start=tile(d.start),anchors=[{x:1,y:1},start,...d.portals],plan=p.placement(s),row={...context,role:n.role,size:n.size,difficulty,topology,identityPlan,identity:d.generation?.identity??null,dimensions:[d.columns,d.lines],start,portals:d.portals,exit:d.exit,generated:!!d.generated,descriptor:hash(d),matrix:hash(m),quality:d.generation?.quality??null,oldFloor:Object.fromEntries(oldCoords.map(a=>[key(a),safe(m,a)])),content:plan?{enemies:plan.enemies,rewards:plan.rewards,roster:plan.budget?.roster??null,budget:plan.budget?.target??null,spent:plan.budget?.spent??null,refusals:plan.refusals}:null};
   report.rows.push(row);const sum=report.summary;sum.maps++;sum.generated+=+row.generated;assert(G.connected(m),'Mapa desconectado');assert.deepEqual(saved.get(n.id),{descriptor:row.descriptor,placement:hash(plan)},'Dependencia da ordem de visita');
   assert(m[0].every(t=>t===6)&&m.at(-1).every(t=>t===6)&&m.every(a=>a[0]===6&&a.at(-1)===6),'Borda aberta');
   for(const a of anchors)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=a.x+dx,y=a.y+dy;if(x>0&&y>0&&x<d.columns-1&&y<d.lines-1)assert.equal(m[y][x],0,'Ancora real bloqueada');}
   if(row.generated){assert.equal(row.quality.components,1);for(const k of Object.keys(row.oldFloor))sum.oldFloor[k]+=+row.oldFloor[k];if(stage==='depois'){const reserved=G.reservedAnchors(d);assert.deepEqual(reserved,[[1,1],[start.x,start.y],...d.portals.filter(a=>!d.exit||a.x!==d.exit.x||a.y!==d.exit.y).map(a=>[a.x,a.y]),...(d.exit?[[d.exit.x,d.exit.y]]:[])]);}}
   if(plan){const actual=[...plan.enemies,...plan.rewards];sum.enemies+=plan.enemies.length;sum.rewards+=plan.rewards.length;sum.refusals+=plan.refusals.length;assert.equal(new Set(actual.map(key)).size,actual.length,'Conteudo sobreposto');const trueAnchors=[start,...d.portals],dist=I.distance(m,trueAnchors);const unsafe=actual.filter(a=>!safe(m,a)||dist[a.y]?.[a.x]===null||dist[a.y]?.[a.x]<4||trueAnchors.some(b=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<3));sum.unsafe+=unsafe.length;assert.equal(unsafe.length,0,'Conteudo inseguro');}
  }
  // Fixed positioning, linear progression and legacy identity snapshots are deliberately preserved.
  if(seed<=Math.min(count,5)){for(const [mode,extra] of [['fixed',{placementMode:()=> 'fixed'}],['linear',{graphMode:()=> 'linear'}],['identity-legacy',{identityMode:()=> 'legacy'}]]){const f=P({...opts,...extra}),t={_bmAdventure:{seed:String(seed),mapIndex:0}},ids=mode==='linear'?[1,2]:g.nodes.slice(1).map(n=>n.id);for(const id of ids){context={theme,seed,map:id,mode};t._bmAdventure.mapIndex=id;const d=f.current(t),m=f.matrix(d);for(const a of oldCoords)assert(safe(m,a),'Diagnostico perdeu spawn legado');report.diagnostics.push({...context,descriptor:hash(d),placement:hash(f.placement(t))});}}}
 }
 report.status='completed';
 }catch(e){report.status='failed';report.errors.push({...context,error:e.stack||String(e)});}
 finally{fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({stage,status:report.status,...report.summary,diagnostics:report.diagnostics.length,errors:report.errors}));}
 if(report.status!=='completed')process.exitCode=1;
 return report;
}
function compare(before,after){assert.equal(before.status,'completed');assert.equal(after.status,'completed');assert.equal(before.rows.length,after.rows.length);assert.deepEqual(before.diagnostics,after.diagnostics,'Modo de diagnostico alterado');
 const totals={maps:0,generated:0,changedGeometry:0,unchangedGeometry:0,diagnosticsPreserved:after.diagnostics.length,oldFloorBefore:before.summary.oldFloor,oldFloorAfter:after.summary.oldFloor,freed:{'6,3':0,'11,8':0},contentBefore:{enemies:before.summary.enemies,rewards:before.summary.rewards,refusals:before.summary.refusals},contentAfter:{enemies:after.summary.enemies,rewards:after.summary.rewards,refusals:after.summary.refusals},themes:{},violations:[]};
 for(let i=0;i<before.rows.length;i++){const a=before.rows[i],b=after.rows[i],id={seed:a.seed,theme:a.theme,map:a.map};const th=totals.themes[a.theme]??={maps:0,generated:0,changed:0,floorBefore:0,floorAfter:0,open5Before:0,open5After:0};totals.maps++;th.maps++;
  for(const k of ['seed','theme','map','role','size','difficulty','topology','identityPlan','identity','dimensions','start','portals','exit','generated'])assert.deepEqual(b[k],a[k],`${JSON.stringify(id)}: ${k} alterado`);
  if(!a.generated){assert.equal(b.descriptor,a.descriptor,'Sala inicial alterada');continue;}
  totals.generated++;th.generated++;const changed=a.matrix!==b.matrix;totals.changedGeometry+=+changed;totals.unchangedGeometry+=+!changed;th.changed+=+changed;th.floorBefore+=a.quality.floorTiles;th.floorAfter+=b.quality.floorTiles;th.open5Before+=a.quality.open5Windows;th.open5After+=b.quality.open5Windows;for(const k of Object.keys(totals.freed))totals.freed[k]+=+(a.oldFloor[k]&&!b.oldFloor[k]);
  assert(!!a.content===!!b.content,'Plano de conteudo ausente');if(a.content){assert.deepEqual(b.content.roster,a.content.roster,'Roster mudou');assert.equal(b.content.budget,a.content.budget,'Orcamento mudou');const slots=p=>p.enemies.map(e=>e.slot??e.kind).sort();const missing=slots(a.content).filter(k=>!slots(b.content).includes(k));if(missing.length||b.content.rewards.length<a.content.rewards.length||b.content.refusals.length>a.content.refusals.length||(b.content.spent??0)<(a.content.spent??0))totals.violations.push({...id,missing,before:a.content,after:b.content});}
 }
 assert(totals.changedGeometry>0,'Remocao nao modificou nenhuma geometria');for(const k of Object.keys(totals.freed))assert(totals.freed[k]>0,'Ancora permaneceu fixa: '+k);return totals;
}
if(require.main===module){const root=path.resolve(process.argv[2]||path.join(__dirname,'../..')),stage=process.argv[3],out=process.argv[4];if(!['antes','depois'].includes(stage)||!out)throw Error('Uso: node procedural-spawn-anchors.test.js <projeto> <antes|depois> <relatorio> [--complete]');audit(root,stage,path.resolve(out),process.argv.includes('--complete'));}
module.exports={audit,compare};
