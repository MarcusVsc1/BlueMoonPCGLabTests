'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const key=p=>`${p.x},${p.y}`;
function audit(root,stage,complete){
 const after=stage==='depois',load=n=>require(path.join(root,'model',n)),P=load('AdventurePhases'),G=load('AdventureMapGenerator'),Graph=load('AdventureMapGraph'),I=load('AdventureInfluence'),Budget=load('AdventureEnemyBudget'),Spawn=after?load('AdventureSpawnPoint'):null;
 const result={stage,status:'completed',phases:0,entryMaps:0,otherMaps:0,plans:0,enemies:0,recoveries:0,checks:0,rows:[],errors:[]};const spawnPositions=new Set(),geometries=new Set(),rosters=new Set();
 const ck=(x,msg)=>{assert(x,msg);result.checks++;},eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);result.checks++;};
 for(const theme of ['fortaleza','ruinas','cavernas','santuario'])for(let seed=1;seed<=(complete?100:10);seed++){
  try{const textSeed=String(seed),opts={active:()=>true,theme:()=>theme,budgetMode:()=> 'tactical',difficulty:()=>1+(seed-1)%5},p=P(opts),s={_bmAdventure:{seed:textSeed,mapIndex:0,preparationFlow:true}},graph=Graph.generate(textSeed),d=p.current(s),m=G.matrix(d),plan=p.geometryPlan(s);result.phases++;result.entryMaps+=+!!d.generated;ck(G.connected(m),'mapa inicial desconectado');
   const stable={graph:digest(graph),plan:digest(Object.fromEntries(Object.entries(plan.assignment).filter(([k])=>k!=='0'))),other:[],preparation:null,legacy:null};
   if(after){ck(d.generated&&d.id==='phase-1-map-1'&&d.columns===20&&d.lines===14,'descritor inicial');eq(d.generation.identity,plan.dominant,'identidade dominante');eq(plan.assignment[0],plan.dominant);eq(d.spatial.spawn,Spawn.choose({seed:textSeed,phase:0,columns:d.columns,lines:d.lines}),'surgimento');ck(d.generation.quality.largestOpenSquare<=8,'quadrado aberto');
    spawnPositions.add(key(d.spatial.spawn));geometries.add(digest(d.walls));const {entries,portals,exits}=p.planningInfluence(s).sources;eq({entries,portals,exits},{entries:d.spatial.entries,portals:d.spatial.portals,exits:d.spatial.exits});eq(d.portals.map(q=>q.target),Graph.neighbors(graph,0));eq(d.spatial.geometryAnchors,G.reservedAnchors(d));
    for(const a of d.spatial.anchors)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(a.x+dx>0&&a.y+dy>0&&a.x+dx<d.columns-1&&a.y+dy<d.lines-1)eq(m[a.y+dy][a.x+dx],0,'zona de chegada');
    for(const q of d.portals){ck(Math.abs(q.x-d.spatial.spawn.x)+Math.abs(q.y-d.spatial.spawn.y)>=4,'portal sobre chegada');ck(Math.max(Math.abs(q.x-d.spatial.spawn.x),Math.abs(q.y-d.spatial.spawn.y))>=3,'vizinhança sobreposta');}
    const dist=I.distance(m,d.spatial.anchors);
    for(const profile of ['classic','expanded','tactical'])for(let level=1;level<=5;level++){
     const f=P({...opts,budgetMode:()=>profile==='classic'?'scaled':profile,difficulty:()=>level}),u={_bmAdventure:{seed:textSeed,mapIndex:0,preparationFlow:true}},other=f.current(u),a=f.placement(u),budget=Budget.plan({seed:textSeed,id:d.id,difficulty:level,size:'compact',role:'entry',profile});eq(other,d,'dificuldade alterou geometria');ck(a&&a.budget&&a.refusals.length===0,'recusa '+JSON.stringify({profile,level,refusals:a?.refusals}));eq(a.budget.roster,budget.roster,'orcamento divergente');eq(a.enemies.length,budget.roster.length);eq(a.budget.spent,budget.planned);eq(a.rewards.length,0);rosters.add(a.enemies.map(e=>e.kind).sort().join(','));result.plans++;result.enemies+=a.enemies.length;result.recoveries+=+!!a.placementRecovery;
     for(let j=0;j<a.enemies.length;j++){const e=a.enemies[j];eq(m[e.y][e.x],0);ck(dist[e.y][e.x]>=4,'distancia de chegada');ck(d.spatial.anchors.every(q=>Math.abs(q.x-e.x)+Math.abs(q.y-e.y)>=3),'adjacencia');const spacing=I.distance(m,a.enemies.slice(0,j));ck(spacing[e.y][e.x]===null||spacing[e.y][e.x]>=4,'distancia entre inimigos');if(['escudeiro','necromante'].includes(e.kind))for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)eq(m[e.y+dy]?.[e.x+dx],0,'espaco de combate');}
    }
   }else{ck(!d.generated,'base anterior esperada');eq(p.placement(s),null,'base anterior experimental');}
   // Existing rooms and their content are compared byte-for-byte across the patch.
   for(const node of graph.nodes.slice(1)){s._bmAdventure.mapIndex=node.id;stable.other.push([node.id,digest(p.current(s)),digest(p.placement(s))]);result.otherMaps++;}
   s._bmAdventure.mapIndex=-1;stable.preparation=digest(p.current(s));eq(p.placement(s),null);s._bmAdventure.mapIndex=graph.count;stable.nextPreparation=digest(p.current(s));eq(p.placement(s),null);
   const legacy=P(opts),l={_bmAdventure:{seed:textSeed,mapIndex:0}};stable.legacy=digest([legacy.current(l),legacy.placement(l)]);result.rows.push({theme,seed,stable});
  }catch(e){result.errors.push({theme,seed,error:e.stack||String(e)});break;}
 }
 result.uniqueSpawns=spawnPositions.size;result.uniqueGeometries=geometries.size;result.uniqueRosters=rosters.size;if(result.errors.length)result.status='failed';return result;
}
function compare(a,b){const violations=[];if(a.status!=='completed'||b.status!=='completed')violations.push('auditoria incompleta');if(a.phases!==b.phases||a.otherMaps!==b.otherMaps)violations.push('contagem alterada');if(a.entryMaps!==0||b.entryMaps!==b.phases||b.plans!==b.phases*15)violations.push('cobertura inicial');if(b.uniqueSpawns<Math.min(10,b.phases)||b.uniqueGeometries<Math.min(20,b.phases)||b.uniqueRosters<2)violations.push('diversidade insuficiente');for(let i=0;i<a.rows.length;i++)if(JSON.stringify(a.rows[i])!==JSON.stringify(b.rows[i]))violations.push('regressao fora do mapa inicial: '+a.rows[i].theme+'/'+a.rows[i].seed);return {phases:b.phases,entryMaps:b.entryMaps,otherMapsPreserved:b.otherMaps,plans:b.plans,enemies:b.enemies,recoveries:b.recoveries,uniqueSpawns:b.uniqueSpawns,uniqueGeometries:b.uniqueGeometries,uniqueRosters:b.uniqueRosters,violations};}
if(require.main===module){const root=path.resolve(process.argv[2]),stage=process.argv[3],out=process.argv[4],r=audit(root,stage,process.argv.includes('--complete'));if(out)fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');const {rows,...summary}=r;console.log(JSON.stringify(summary));if(r.status!=='completed')process.exitCode=1;}
module.exports={audit,compare};
