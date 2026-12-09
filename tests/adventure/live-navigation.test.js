'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const create=require('../../model/AdventureNavigation'),I=require('../../model/AdventureInfluence');
const phaseFactory=require('../../model/AdventurePhases');
const grid=m=>({COLUMNS:m[0].length,LINES:m.length,SIZE:32,cells:m[0].map((_,x)=>m.map(r=>({tipo:r[x]})))});
const tile=(m,x,y)=>m.cells[x]?.[y];
// Independent fixture policy; native() exercises the actual CollisionSystem.
const N=create({tile,solid:(m,x,y,a)=>!tile(m,x,y)||Number(tile(m,x,y).tipo)===13||(a.atravessa!==1&&Number(tile(m,x,y).tipo)>=6)});
function unit(){
 const m=grid([[6,6,6,6,6,6,6],[6,6,6,6,6,6,6],[6,0,0,0,0,0,6],[6,6,6,6,6,6,6]]),p={x:1,y:2},q={x:5,y:2};
 const d=v=>I.distance(v.matrix,[p])[q.y][q.x];
 const a=N.snapshot(m);assert.equal(d(a),4);assert.equal(a.revision,0);assert.strictEqual(N.snapshot(m),a);assert(Object.isFrozen(a)&&Object.isFrozen(a.matrix)&&a.matrix.every(Object.isFrozen));assert.throws(()=>{a.matrix[2][3]=6;},TypeError);
 m.cells[3][2].tipo=13;const b=N.snapshot(m);assert.equal(b.revision,1);assert.equal(d(b),null);assert.equal(a.matrix[2][3],0);assert.equal(b.matrix[2][3],6);assert.equal(I.distance(b.matrix,[q])[2][1],null);assert.strictEqual(N.snapshot(m),b);
 m.cells[3][2]={tipo:0};const c=N.snapshot(m);assert.equal(c.revision,2);assert.equal(d(c),4);assert.equal(I.distance(c.matrix,[q])[2][1],4);
 m.cells[3][2].tipo=1;assert.strictEqual(N.snapshot(m),c);m.cells[3][2].tipo=5.5;assert.strictEqual(N.snapshot(m),c);m.cells[3][2].bmVisual='different';assert.strictEqual(N.snapshot(m),c);
 const other=grid([[0,0],[0,0]]);const independent=N.snapshot(other);assert.equal(independent.revision,0);assert.strictEqual(N.snapshot(m),c);assert.notStrictEqual(independent,c);other.cells[0][0].tipo=6;assert.equal(N.snapshot(other).revision,1);assert.strictEqual(N.snapshot(m),c);
 for(const [kind,expected] of [[0,true],[1,true],[5.5,true],[6,false],[8,false],[9,false],[11,false],[13,false],[-1,false],[undefined,false],[NaN,false]]){m.cells[3][2].tipo=kind;assert.equal(N.walkable(m,3,2),expected,String(kind));}
 assert(!N.walkable(m,-1,2)&&!N.walkable(m,7,2)&&!N.walkable(m,1.5,2));m.cells[3][2]=undefined;assert(!N.walkable(m,3,2));assert.throws(()=>N.snapshot({}),/Grid vivo/);
 const s={_bmMode:'adventure',_bmAdventure:{seed:'42',mapIndex:0},map:m};const P=phaseFactory({active:s=>s._bmMode==='adventure',navigation:N.snapshot});assert.strictEqual(P.navigation(s),N.snapshot(m));s._bmMode='traditional';assert.equal(P.navigation(s),null);
 // Non-square grid verifies row-major projection from column-major storage.
 let grids=0;for(let mask=0;mask<4096;mask++){const matrix=Array.from({length:3},(_,y)=>Array.from({length:4},(_,x)=>mask&(1<<(y*4+x))?0:6)),g=grid(matrix),view=N.snapshot(g);assert.deepEqual(view.matrix,matrix);assert.strictEqual(N.snapshot(g),view);grids++;}
 // Real phase module with a minimal scene adapter. It retains the very same
 // Grid object on revisits; a navigation query must not replace the plan.
 const F=phaseFactory({active:()=>true,combat:()=>true,blocked:()=>false,falling:()=>false,empty:()=>true,graphMode:()=> 'linear',navigation:N.snapshot,clearDamage:()=>{},clearStatus:()=>{},endUltimate:()=>{}});
 const first=grid(F.matrix(F.catalog[0])),stage={mapa:first,sprites:[],eventos:[]};
 const scene={_bmMode:'adventure',_bmAdventure:{seed:'42',stageIndex:4,mapIndex:0},stageIndex:4,pc:{x:288,y:192,vidas:77},map:first,estagio:stage,gamer:{estagios:[0,1,2,3,stage]},spritesE:[],w:860,h:640,limparCena(){}};
 const createMap=({m})=>grid(m),base=F.navigation(scene);first.cells[5][5].tipo=6;const changed=F.navigation(scene);assert.equal(changed.revision,base.revision+1);
 const go=kind=>{const p=F.status(scene).portals.find(p=>p.kind===kind);Object.assign(scene.pc,{x:160,y:160});F.advance(scene,createMap);Object.assign(scene.pc,{x:p.x,y:p.y});assert(F.advance(scene,createMap));for(let i=0;i<100&&F.transitioning(scene);i++)F.tickTransition(scene,1/60);assert(!F.transitioning(scene));};
 go('next');assert.notStrictEqual(scene.map,first);assert.equal(F.navigation(scene).revision,0);go('back');assert.strictEqual(scene.map,first);assert.strictEqual(F.navigation(scene),changed);assert.equal(F.matrix(F.current(scene))[5][5],0);assert.equal(scene.pc.vidas,77);
 return {grids,doorBothDirections:true,revisions:true,unchangedIdentity:true,immutable:true,mapIsolation:true,legacyWrites:true,traditionalIsolation:true,phaseLifecycleFixture:true};
}
function native(root=path.resolve(__dirname,'../..')){
 const load=require('../core/game-loader').createLoader(root),c=load(42,12,true,'bmAdventureRoom=empty&bmAdventureGraph=linear');
 const r=JSON.parse(JSON.stringify(vm.runInContext(`(()=>{
 const M=BMAdventureMode,P=BMAdventurePhases,N=BMAdventureNavigation,C=CollisionSystem,I=BMAdventureInfluence,s=cena1;
 M.start(s);const run=s._bmAdventure,first=s.map,descriptor=P.current(s),original=P.matrix(descriptor),initial=P.navigation(s),stable=initial===P.navigation(s);
 const equalInitial=JSON.stringify(initial.matrix)===JSON.stringify(original);
 // Reproduce the audit cell, writing exactly as a legacy puzzle would.
 first.cells[5][5].tipo=6;const wall=P.navigation(s);const wallSolid=C.solid(first,5,5,{atravessa:0,props:{tipo:'npc'}});
 const immutable=initial.matrix[5][5]===0&&wall.matrix[5][5]===6&&P.matrix(descriptor)[5][5]===0;
 const wallStable=wall===P.navigation(s);
 function go(kind){const portal=M.phaseStatus(s).portals.find(p=>p.kind===kind);s.pc.x=160;s.pc.y=160;M.stepPhase(s);s.pc.x=portal.x;s.pc.y=portal.y;if(!M.stepPhase(s))throw Error('portal '+kind);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);if(M.transitionActive(s))throw Error('fade infinito');}
 go('next');const nextMap=s.map,next=P.navigation(s);const nextDistinct=nextMap!==first&&next!==wall;go('back');const persisted=s.map===first&&P.navigation(s)===wall&&s.map.cells[5][5].tipo===6&&s._bmAdventure===run;
 first.cells[5][5]={tipo:0};const open=P.navigation(s),openSolid=C.solid(first,5,5,{atravessa:0,props:{tipo:'npc'}});const reopened=open.matrix[5][5]===0&&open.revision===wall.revision+1;
 // Controlled native Grid and real CollisionSystem.axis: closed door blocks
 // an actor's physical motion and the BFS in both directions; open door restores both.
 const layout=[[6,6,6,6,6,6,6],[6,6,6,6,6,6,6],[6,0,0,0,0,0,6],[6,6,6,6,6,6,6]],g=new Grid({COLUMNS:7,LINES:4,assets:s.assets,m:layout});
 const a={x:80,y:80,w:12,h:12,atravessa:0,props:{tipo:'npc'}};g.cells[3][2].tipo=13;const closed=N.snapshot(g),closedMotion=C.axis(a,g,32,'x'),closedReverse=I.distance(closed.matrix,[{x:5,y:2}])[2][1],closedForward=I.distance(closed.matrix,[{x:1,y:2}])[2][5];
 g.cells[3][2].tipo=0;a.x=80;const restored=N.snapshot(g),openMotion=C.axis(a,g,32,'x'),openForward=I.distance(restored.matrix,[{x:1,y:2}])[2][5],openReverse=I.distance(restored.matrix,[{x:5,y:2}])[2][1];
 M.restart(s);const restartFresh=s.map!==first&&P.navigation(s).revision===0&&P.navigation(s).matrix[5][5]===0;M.returnToSelection(s);
 return {equalInitial,stable,wallSolid,immutable,wallStable,nextDistinct,persisted,reopened,openSolid,initialRevision:initial.revision,wallRevision:wall.revision,nextRevision:next.revision,closedMotion,openMotion,closedForward,closedReverse,openForward,openReverse,restartFresh,traditional:P.navigation(s)};
 })()`,c,{timeout:120000})));
 for(const k of ['equalInitial','stable','wallSolid','immutable','wallStable','nextDistinct','persisted','reopened','restartFresh'])assert.equal(r[k],true,k);
 assert.equal(r.openSolid,false);assert.equal(r.initialRevision,0);assert.equal(r.wallRevision,1);assert.equal(r.nextRevision,0);assert.equal(r.closedMotion,10);assert.equal(r.openMotion,32);assert.equal(r.closedForward,null);assert.equal(r.closedReverse,null);assert.equal(r.openForward,4);assert.equal(r.openReverse,4);assert.equal(r.traditional,null);return r;
}
if(require.main===module){const result={unit:unit()};if(!process.argv.includes('--unit'))result.native=native();console.log(JSON.stringify(result,null,2));}module.exports={unit,native};
