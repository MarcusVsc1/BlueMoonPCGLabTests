'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const I=require('../../model/AdventureInfluence'),R=require('../../model/AdventureRuntimeInfluence'),create=require('../../model/AdventureNavigation'),factory=require('../../model/AdventurePhases');
const grid=m=>({COLUMNS:m[0].length,LINES:m.length,SIZE:32,cells:m[0].map((_,x)=>m.map(r=>({tipo:r[x]})))});
const N=create({tile:(m,x,y)=>m.cells[x]?.[y],solid:(m,x,y)=>!m.cells[x]?.[y]||Number(m.cells[x][y].tipo)>=6});
const eq=(a,b)=>assert.deepEqual(a,b);
// Same scenario executed on the CommonJS modules and the actual browser modules.
function scenario(P,N,I,s,go,restart,leave,solid,motion){
 const initial=P.influence(s),first=s.map,descriptor=P.current(s),plan=P.planningInfluence(s),run=s._bmAdventure;
 const cells=first.cells;let checks=0;
 const check=(v,label)=>{if(!v)throw Error(label);checks++;};
 const same=(a,b,label)=>check(JSON.stringify(a)===JSON.stringify(b),label);
 const refs=(a,b)=>Object.keys(plan.layers).filter(k=>['entryDistance','portalDistance','exitDistance','entry','portal','exit','isolation','clearance','degree'].includes(k)).every(k=>a.layers[k]===b.layers[k]);
 check(initial.basis==='runtime'&&initial.terrainRevision===0,'initial revision');same(initial.layers,plan.layers,'initial planning/runtime');check(refs(initial,P.influence(s)),'stable structural cache');
 // Explicit audit regression: a real cell becomes a wall after the first read.
 cells[5][5].tipo=6;const audit=P.influence(s);check(solid(first,5,5)&&Object.values(audit.layers).every(f=>f[5][5]===null),'audit cell');check(audit.layers.entryDistance!==initial.layers.entryDistance&&initial.layers.entryDistance[5][5]!==null,'immutable old field');
 cells[5][5].tipo=0;
 // A single choke point separates both source regions; no path around the door.
 for(let y=1;y<first.LINES-1;y++)cells[12][y].tipo=6;
 cells[12][6].tipo=0;const open=P.influence(s),a=open.sources.entries.find(p=>p.x===9&&p.y===6),b=open.sources.portals[0];
 check(a.x===9&&a.y===6&&b.x===15&&b.y===9,'linear fixture anchors');check(I.distance(N.snapshot(first).matrix,[a])[b.y][b.x]===9&&open.layers.portalDistance[a.y][a.x]===9,'open both directions');check(P.influence(s,{enemies:[a],treasures:[b]}).layers.enemyDistance[b.y][b.x]===9,'runtime open forward distance');
 cells[12][6].tipo=13;const closed=P.influence(s);check(closed.terrainRevision===open.terrainRevision+1&&I.distance(N.snapshot(first).matrix,[a])[b.y][b.x]===null&&closed.layers.portalDistance[a.y][a.x]===null,'closed both directions');check(Object.values(closed.layers).every(f=>f[6][12]===null),'all blocked fields');check(solid(first,12,6),'closed collision');if(motion)check(motion(first)===10,'closed motion');
 check(P.influence(s,{enemies:[a],treasures:[b]}).layers.enemyDistance[b.y][b.x]===null,'runtime forward distance');check(!refs(open,closed)&&refs(closed,P.influence(s)),'invalidated once');
 const e={x:8,y:6,strength:2},t={x:15,y:9};const sampled=P.influence(s,{enemies:[e,{x:12,y:6}],treasures:[t]});
 check(refs(closed,sampled)&&sampled.sources.enemies.length===1&&sampled.layers.enemy[6][8]===2&&sampled.layers.enemyDistance[t.y][t.x]===null&&sampled.layers.treasureDistance[a.y][a.x]===null,'dynamic source filtering and disconnected components');
 const moved=P.influence(s,{enemies:[{x:9,y:6}],treasures:[]});check(refs(sampled,moved)&&moved.layers.enemyDistance[6][9]===0&&moved.layers.enemy[6][8]===.8,'dynamic update keeps structural cache');
 // Visual metadata and passable type changes do not invalidate traversal.
 cells[8][6].tipo=1;cells[8][6].bmVisual='test';check(refs(closed,P.influence(s)),'no topology change');
 // A blocked anchor must never cause an exception or be moved to another tile.
 cells[b.x][b.y].tipo=13;const blocked=P.influence(s);check(blocked.sources.portals.length===0&&blocked.blockedSources.portals.length===1&&blocked.blockedSources.portals[0].x===b.x&&blocked.blockedSources.portals[0].y===b.y,'blocked portal omitted');check(blocked.layers.portalDistance.every(row=>row.every(v=>v===null)),'no phantom portal');cells[b.x][b.y].tipo=0;
 cells[a.x][a.y].tipo=6;const noEntry=P.influence(s);check(noEntry.sources.entries.length===1&&noEntry.blockedSources.entries.length===1&&noEntry.layers.entryDistance[6][8]===null,'blocked entry omitted');cells[a.x][a.y].tipo=0;
 const beforeVisit=P.influence(s);same(P.planningInfluence(s).layers,plan.layers,'planning independent');check(P.current(s)===descriptor,'descriptor identity');
 go('next');const next=P.influence(s);check(next.basis==='runtime'&&next.terrainRevision===0&&!refs(beforeVisit,next)&&s.map!==first,'distinct grid/cache');go('back');check(s.map===first&&s._bmAdventure===run&&refs(beforeVisit,P.influence(s)),'revisit keeps revision and cache');
 cells[12][6].tipo=0;const reopened=P.influence(s);check(!solid(first,12,6)&&I.distance(N.snapshot(first).matrix,[a])[b.y][b.x]===9&&reopened.layers.portalDistance[a.y][a.x]===9,'reopen');check(P.influence(s,{enemies:[a],treasures:[b]}).layers.enemyDistance[b.y][b.x]===9,'runtime reopened forward distance');if(motion)check(motion(first)===32,'open motion');
 same(P.planningInfluence(s).layers,plan.layers,'unchanged planning after revisit');check(refs(plan,P.planningInfluence(s)),'planning structural cache retained');
 // Returned diagnostics are copies, while field arrays are immutable.
 const diag=P.influence(s),diagOriginalX=diag.sources.entries[0].x;diag.sources.entries[0].x=-1;diag.summary.entryDistance.count=-1;check(P.influence(s).sources.entries[0].x===diagOriginalX&&P.influence(s).summary.entryDistance.count>=0&&Object.isFrozen(diag.layers.entryDistance[0]),'diagnostics isolation');
 restart();check(s.map!==first&&P.influence(s).terrainRevision===0&&!refs(reopened,P.influence(s)),'restart cache isolation');leave();check(P.influence(s)===null&&P.planningInfluence(s)===null,'traditional isolation');return {checks,openDistance:9,closedDistance:null,reopenedDistance:9,closedRevision:closed.terrainRevision,reopenedRevision:reopened.terrainRevision};
}
function unit(){
 // Independently verify cache key includes both snapshot identity and anchor identity.
 const g=grid([[0,0,0],[6,6,6],[0,0,0]]),v=N.snapshot(g),a={entries:[{x:0,y:0}],portals:[],exits:[]},b={entries:[{x:2,y:2}],portals:[],exits:[]};
 assert.strictEqual(R.structural(v,a),R.structural(v,a));assert.notStrictEqual(R.structural(v,a),R.structural(v,b));assert.equal(R.structural(v,b).fields.entryDistance[2][0],2);assert.equal(R.structural(v,a).fields.entryDistance[2][0],null);
 const empty=grid([[6,6],[6,6]]),all=R.structural(N.snapshot(empty),{entries:[{x:0,y:0}],portals:[],exits:[]});assert(all.fields.entryDistance.every(r=>r.every(x=>x===null)));eq(all.blockedSources.entries,[{x:0,y:0}]);
 const scene={_bmMode:'adventure',stageIndex:4,pc:{x:288,y:192,vidas:77},w:860,h:640,spritesE:[],spritesPoder:[],gamer:{estagios:[]},limparCena(){}};
 const P=factory({active:s=>s._bmMode==='adventure',combat:()=>true,blocked:()=>false,falling:()=>false,empty:()=>true,graphMode:()=> 'linear',navigation:N.snapshot,clearDamage:()=>{},clearStatus:()=>{},endUltimate:()=>{}});
 const reset=()=>{const m=grid(P.matrix(P.catalog[0]));scene._bmAdventure={seed:'42',stageIndex:4,mapIndex:0};scene.map=m;scene.estagio={mapa:m,sprites:[],eventos:[]};scene.gamer.estagios[4]=scene.estagio;Object.assign(scene.pc,{x:288,y:192});};reset();
 const go=kind=>{const p=P.status(scene).portals.find(p=>p.kind===kind),createMap=({m})=>grid(m);Object.assign(scene.pc,{x:160,y:160});P.advance(scene,createMap);Object.assign(scene.pc,{x:p.x,y:p.y});assert(P.advance(scene,createMap));for(let i=0;i<100&&P.transitioning(scene);i++)P.tickTransition(scene,1/60);assert(!P.transitioning(scene));};
 const result=scenario(P,N,I,scene,go,reset,()=>{scene._bmMode='traditional';},(m,x,y)=>m.cells[x][y].tipo>=6);
 // Verify generated content planning stays identical even if runtime is queried
 // before the plan is first requested, and verify actual dynamic sprite sampling.
 const F=factory({active:()=>true,navigation:N.snapshot});const s={_bmAdventure:{seed:'42',mapIndex:1},spritesE:[],spritesPoder:[],estagio:{sprites:[]}};const d=F.current(s);s.map=grid(F.matrix(d));const clean=F.placement(s),p=clean.enemies[0];assert(p);s.map.cells[p.x][p.y].tipo=6;const live=F.influence(s);assert.equal(live.layers.entryDistance[p.y][p.x],null);assert.strictEqual(clean,F.placement(s));const another={_bmAdventure:{seed:'42',mapIndex:1}};another.map=grid(F.matrix(F.current(another)));another.map.cells[p.x][p.y].tipo=6;F.influence(another);eq(F.placement(another),clean);
 s.map.cells[p.x][p.y].tipo=0;const e={x:p.x*32+16,y:p.y*32+16,vidas:2,props:{tipo:'npc'}},t={x:e.x,y:e.y,_bmAdventurePlacedReward:true};s.spritesE=[e];s.spritesPoder=[t];s.estagio.sprites=[e,t];const present=F.influence(s);eq(present.sources.enemies,[{x:p.x,y:p.y}]);eq(present.sources.treasures,[{x:p.x,y:p.y}]);e.vidas=0;s.toRemove=[t];const absent=F.influence(s);eq(absent.sources.enemies,[]);eq(absent.sources.treasures,[]);assert.strictEqual(present.layers.entryDistance,absent.layers.entryDistance);
 // Overlay follows the live fields, not the planning descriptor. Use a visible
 // cell and capture the actual draw path, including viewport clipping.
 const o={_bmAdventure:{seed:'42',mapIndex:0},w:860,h:640,cameraX:-142,cameraY:-152,spritesE:[]};o.map=grid(F.matrix(F.current(o)));const painted=[];o.ctx={save(){},restore(){},beginPath(){},arc(){},fill(){},stroke(){},strokeText(){},fillText(){},fillRect(x,y,w,h){painted.push([x,y,w,h]);}};F.setInfluenceLayer(o,'degree');F.draw(o);const has=()=>painted.some(([x,y])=>x===5*32+142&&y===5*32+152);assert(has());painted.length=0;o.map.cells[5][5].tipo=6;F.draw(o);assert(!has());painted.length=0;o.map.cells[5][5].tipo=0;F.draw(o);assert(has());
 return {...result,cacheKeys:true,allBlocked:true,planUnchanged:true,dynamicSprites:true,overlay:true};
}
function native(root=path.resolve(__dirname,'../..')){
 const load=require('../core/game-loader').createLoader(root),c=load(42,12,true,'bmAdventureRoom=empty&bmAdventureGraph=linear');
 const r=vm.runInContext(`(()=>{const M=BMAdventureMode,P=BMAdventurePhases,N=BMAdventureNavigation,I=BMAdventureInfluence,C=CollisionSystem,s=cena1;M.start(s);
 const go=kind=>{const p=P.status(s).portals.find(p=>p.kind===kind);s.pc.x=160;s.pc.y=160;M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;if(!M.stepPhase(s))throw Error('portal '+kind);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);if(M.transitionActive(s))throw Error('fade');};
 const ground={atravessa:0,props:{tipo:'npc'}};const motion=m=>C.axis({x:12*32-16,y:6*32+16,w:12,h:12,...ground},m,32,'x');
 return (${scenario.toString()})(P,N,I,s,go,()=>M.restart(s),()=>M.returnToSelection(s),(m,x,y)=>C.solid(m,x,y,ground),motion);})()`,c,{timeout:120000});
 const c2=load(42,12,true,'bmAdventureRoom=empty');const generated=vm.runInContext(`(()=>{const M=BMAdventureMode,P=BMAdventurePhases,s=cena1;M.start(s);const p=P.status(s).portals[0];s.pc.x=p.x;s.pc.y=p.y;if(!M.stepPhase(s))throw Error('portal');for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);const plan=P.placement(s),e=plan?.enemies[0];if(!e)throw Error('plano ausente');const original=P.current(s),before=P.influence(s),n=s.estagio.sprites.length;s.map.cells[e.x][e.y].tipo=6;const after=P.influence(s);return {planUnchanged:P.placement(s)===plan,descriptorUnchanged:P.current(s)===original,fieldChanged:before.layers.entryDistance!==after.layers.entryDistance,blocked:after.layers.entryDistance[e.y][e.x]===null,noRespawn:s.estagio.sprites.length===n};})()`,c2);for(const k of Object.keys(generated))assert.equal(generated[k],true,k);
 return JSON.parse(JSON.stringify({...r,generated}));
}
if(require.main===module){const result={unit:unit()};if(!process.argv.includes('--unit'))result.native=native();console.log(JSON.stringify(result,null,2));}module.exports={unit,native};
