'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),{createLoader}=require('../core/game-loader');
const c=createLoader(path.resolve(__dirname,'../..'))(1,12);
c.location.search+='&bmBarrierCombat=1';
const cases=vm.runInContext(`(()=>{const s=cena1,C=CollisionSystem,R=BarrierPuzzleRuntime,P=BarrierPuzzleCombat,results=[];
function ok(test,value){if(!value)throw Error(test);results.push(test);}
function fixture(mask=0,walls=[[3,0],[3,1],[3,4]],barriers=[[3,2,0],[3,3,0]],groups=1,toggleMask=1,level=1){
 s.limparCena();const map=new Grid({COLUMNS:9,LINES:7,assets:s.assets,m:Array.from({length:7},(_,y)=>Array.from({length:9},(_,x)=>x===0||y===0||x===8||y===6?9:0))});
 const stage={mapa:map,sprites:[],eventos:[]};gerenciador.estagios[0]=stage;s.stageIndex=0;s.theEnd=0;s.paused=false;s.gameDefiner();s.pc.vidas=5;s.pc.atravessa=0;s.pc.imune=0;
 const layout={w:7,h:5,groups,initialMask:mask,walls,barriers,switches:[[1,1,toggleMask]],terminals:[[0,2],[6,2]],mode:'path'};
 const r=BarrierPuzzleDungeonRuntime.mountPath(s,stage,{roomId:999,cells:[{x:1,y:1}]},layout,[[-1,2],[7,2]],null);
 P.spawn(r,layout,level,'test',gerenciador,s);place(r,s.pc,[1,1]);return r;
}
function place(r,e,p){const b=R.box(r,p);Object.assign(e,{x:b.x,y:b.y,vx:0,vy:0});C.sync(e,r.map);}
function add(r,p,type='diabinho'){const e=gerenciador.criarInimigo(type,r.x+p[0],r.y+p[1]);s.adicionar(e);place(r,e,p);return e;}
function noGate(r,e){return r.state.barriers.every(g=>!C.overlaps(C.box(e),R.box(r,g),false));}
function pos(e){return [e.x,e.y,e.vx,e.vy,e.vidas].join(',');}
let r=fixture(0,undefined,undefined,1,1,2),e=s.spritesE.find(e=>e.props?.bmBarrierEnemy);ok('native puzzle enemy spawned',!!e);place(r,e,[2,2]);place(r,s.pc,[3,2]);
for(let i=0;i<120;i++){e.vx=32;e.vy=0;C.move(e,1/60);if(C.overlaps(C.box(e),C.box(s.pc),false))break;}
ok('enemy reaches Lyra on lowered barrier',C.overlaps(C.box(e),C.box(s.pc),false));s.checaColisao(1/60);ok('native damage on lowered barrier',s.pc.vidas===4);
place(r,s.pc,[1,1]);place(r,e,[2,2]);e.vx=32;for(let i=0;i<60;i++){e.vx=32;C.move(e,1/60);}ok('enemy enters open gate',!noGate(r,e));const hp=e.vidas;ok('gate closes with enemy on it',R.toggle(r,0,C)&&r.state.mask===1);ok('enemy safely displaced without damage',noGate(r,e)&&e.vidas===hp&&e.mc===Math.floor(e.x/32)&&e.ml===Math.floor(e.y/32));ok('equal-distance displacement prefers approach side',e.x<R.box(r,[3,2]).x);
place(r,e,[2,2]);for(let i=0;i<120;i++){e.vx=32;C.move(e,1/60);}ok('raised gate blocks pursuit',e.x<R.box(r,[3,2]).x&&noGate(r,e));ok('gate can reopen',R.toggle(r,0,C)&&r.state.mask===0);
place(r,e,[2,2]);for(let i=0;i<125;i++){e.vx=32;C.move(e,1/60);}ok('enemy crosses gate when lowered',e.x>R.box(r,[3,2]).x);
// Real sword contact performs the same displacement, once per attack.
place(r,e,[3,2]);place(r,s.pc,[1,1]);let sword=null;for(let d=0;d<4&&!sword;d++){const a=new Sprite({x:s.pc.x,y:s.pc.y,imagem:'object',direcao:d,w:12,h:12,imgX:3,imgY:1,props:{tipo:'tiro',modelo:'espada'},pc:s.pc});a.scene=s;C.swordPose(a);if(a._swordBlade.some(b=>C.overlaps(b,R.box(r,r.state.switches[0],20),false)))sword=a;}
ok('sword reaches switch',!!sword);const actions=r.state.actions;C.sword(sword,1/60);C.sword(sword,1/60);ok('native sword atomic activation only once',r.state.actions===actions+1&&r.state.mask===1&&noGate(r,e));
// Simultaneous closing of two circuits, with a stationary enemy occupying a candidate.
r=fixture(0,[[3,0],[3,1],[3,4]],[[3,2,0],[3,3,1]],2,3);let a=add(r,[3,2],'ogro'),b=add(r,[3,3]),f=add(r,[2,2]);const before=[a.vidas,b.vidas,f.vidas],fixed=pos(f);
ok('two circuits close together',R.toggle(r,0,C)&&r.state.mask===3);ok('all displacements nonoverlapping',[a,b].every(v=>noGate(r,v)&&![s.pc,f,v===a?b:a].some(t=>C.overlaps(C.box(v),C.box(t),false))));ok('HP and stationary actors preserved',a.vidas===before[0]&&b.vidas===before[1]&&pos(f)===fixed);
// Player veto must happen before any relocation or partial mask update.
R.toggle(r,0,C);place(r,a,[3,3]);place(r,s.pc,[3,2]);const ap=pos(a),m=r.state.mask,ac=r.state.actions;ok('Lyra veto is fully atomic',!R.toggle(r,0,C)&&r.state.mask===m&&r.state.actions===ac&&pos(a)===ap);
// Occupied source with off-center AABB.
place(r,s.pc,[1,1]);place(r,a,[2,2]);a.x=R.box(r,[3,2]).x-18;C.sync(a,r.map);ok('partial AABB overlap counts',!noGate(r,a));ok('partial overlap is evacuated',R.toggle(r,0,C)&&noGate(r,a));
// Reset can also raise a gate and must not resurrect or harm enemies.
r=fixture(1);R.toggle(r,0,C);e=add(r,[3,2]);const alive=e.vidas;ok('reset displaces enemy',R.reset(r,C)&&r.state.mask===1&&r.state.actions===0&&noGate(r,e)&&e.vidas===alive);
// No legal destination: isolated gate, no teleport through wall or pit.
const walls=[];for(let y=0;y<5;y++)for(let x=0;x<7;x++)if(![[0,2],[6,2],[1,1],[3,2],[2,2]].some(p=>p[0]===x&&p[1]===y))walls.push([x,y]);
r=fixture(0,walls,[[3,2,0]]);e=add(r,[3,2]);const pit=C.tile(r.map,r.x+2,r.y+2);pit.tipo=8;pit.fallPit=true;const ep=pos(e);ok('no destination refuses atomically',!R.toggle(r,0,C)&&r.state.mask===0&&r.state.actions===0&&pos(e)===ep);
// Removal of the obstruction allows progress; no permanent lock flag.
e.vidas=0;ok('retry after enemy death succeeds',R.toggle(r,0,C)&&r.state.mask===1);
return results;})()`,c,{timeout:20000});
assert.equal(cases.length,21);console.log(JSON.stringify({passed:true,checks:cases.length,cases},null,2));
