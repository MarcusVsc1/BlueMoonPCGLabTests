'use strict';
// 15E.4F.1.2: the doorway is cleared, outsiders freeze with their state, insiders fight on.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),loader=require('../core/game-loader').createLoader(root,{preparation:'current'});
const c=loader(9,12,false,'bmAdventurePlanning=sync&bmAdventureArena=1&bmAdventureDifficulty=3&bmAdventureBudget=tactical');
let pkg;const M=c.BMAdventurePhaseMaterialization;c.BMAdventurePhaseMaterialization={...M,prepareLocal(p,...r){pkg=p;return M.prepareLocal(p,...r);}};
const run=code=>vm.runInContext(code,c);run('globalThis.s=cena1;BMAdventureMode.start(s);BMTestEnterDungeon(s);');
const s=c.s,A=c.BMAdventureMode,arena=pkg.arena,{rect,door}=arena,Arena=c.BMAdventureArenaRuntime,CA=run('CombatArena'),CS=run('CollisionSystem');
const calm=()=>{s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;};
const put=(x,y)=>{s.pc.x=x;s.pc.y=y;s.pc.vx=s.pc.vy=0;CS.sync(s.pc,s.map);};
const heal=()=>{s.pc.vidas=s.pc.maxVidas;};
const step=n=>{for(let i=0;i<n;i++){heal();s.passo(1/60);}};
const go=target=>{const p=A.phaseStatus(s).portals.find(p=>p.target===target);if(!p?.open)return false;
    put(-99,-99);A.stepPhase(s);put(p.x,p.y);A.stepPhase(s);for(let i=0;i<300&&A.transitionActive(s);i++)A.tickTransition(s,1/60);return s._bmAdventure.mapIndex===target;};
const count=run('BMAdventurePhases.status(s).total'),seen=new Set();
const walk=()=>{const here=s._bmAdventure.mapIndex;if(here===arena.mapId)return true;seen.add(here);calm();
    for(const p of A.phaseStatus(s).portals){if(p.target<0||p.target>=count||seen.has(p.target)||!go(p.target))continue;if(walk())return true;go(here);}return false;};
assert(walk(),'route');calm();

// Geometry of the doorway: "in" points into the room.
const z=32,dir=door.x<rect.x?[1,0]:door.x>=rect.x+rect.w?[-1,0]:door.y<rect.y?[0,1]:[0,-1];
const doorC={x:(door.x+.5)*z,y:(door.y+.5)*z},at=(k,side=0)=>({x:doorC.x+dir[0]*k-dir[1]*side,y:doorC.y+dir[1]*k+dir[0]*side});
const make=(kind,p,extra={})=>{const e=c.BMAdventureCombat.createEnemy(s,{...c.BMAdventureEnemyCatalog.stats(kind,3),x:2,y:2,...extra});
    e.x=p.x;e.y=p.y;CS.sync(e,s.map);s.estagio.sprites.push(e);s.incluirInimigos();return e;};
const floor=(x,y)=>s.map.cells[x]?.[y]?.tipo===0&&!(x>=rect.x-1&&x<=rect.x+rect.w&&y>=rect.y-1&&y<=rect.y+rect.h);
const far=[];for(let x=1;x<31;x++)for(let y=1;y<23;y++)if(floor(x,y)&&Math.hypot(x-door.x,y-door.y)>6)far.push({x:(x+.5)*z,y:(y+.5)*z});

const inDoor=make('morcego',at(0)),straddle=make('diabinho',at(14)),near=make('caveira',at(-20)),crowd=make('caveira',at(-18,6));
const inside=make('diabinho',at(3*z));
const necro=make('necromante',far.at(-1),{variantId:'necromante-reanimacao',variantClassification:'elite'});
const ogre=make('ogro',far[0]);
const fallen=make('caveira',far[Math.floor(far.length/2)]);necro.provocou=true;
fallen.vidas=0;s.bmResolveEnemyDeath(fallen);s.removeSprites();
assert.equal(c.BMAdventureSkeleton.snapshot(s).length,1,'corpse outside');
Object.assign(ogre,{charStop:.4,atingido:.2,imune:.1,globalCD:1.5});ogre.provocou=true;
c.BMAdventureStatusSystem.apply(s,ogre,'burning',{intensity:6,source:{owner:'player',id:'test'}});
const shot={x:far[1].x,y:far[1].y,w:8,h:8,vx:0,vy:0,props:{tipo:'tiroE'},mover(){},comportar(){},colidiuCom:()=>false,desenhar(){}};s.spritesTE.push(shot);

const expelled=[inDoor,straddle,near,crowd],before=new Map([...expelled,inside,necro,ogre].map(e=>[e,{vidas:e.vidas,x:e.x,y:e.y}]));
// Lyra steps in, away from the door.
s.pc.imune=9;const entry=at(5*z);put(entry.x,entry.y);CA.update(s,0);
assert.equal(Arena.status(s).state,'closing','activates with a crowded doorway');
assert.equal(s.map.cells[door.x][door.y].tipo,13,'sealed');
for(const e of expelled){const b=CS.box(e),state=s.map._bmCombatArenaActive;
    assert(!state.members.has(e),'expelled is outside the fight');
    assert(!CS.overlaps({...b,w:b.w*2,h:b.h*2},{...doorC,w:z,h:z},false),'clear of the door');
    assert.equal(s.map.cells[Math.floor(e.x/z)][Math.floor(e.y/z)].tipo,0,'on floor');
    assert(!state.cells.has(`${Math.floor(e.x/z)},${Math.floor(e.y/z)}`),'outer side');
    assert.equal(e.vidas,before.get(e).vidas);
    for(const o of s.spritesE)if(o!==e)assert(!CS.overlaps(b,CS.box(o),false),'no overlap');
    assert(Math.hypot(e.x-before.get(e).x,e.y-before.get(e).y)<3*z,'short move');}
assert(s.map._bmCombatArenaActive.members.has(inside),'insider stays in the fight');
assert.equal(inside.x,before.get(inside).x);assert(s.toRemove.includes(shot),'flying hostile shot removed');

const snap=e=>JSON.stringify([e.x,e.y,e.vidas,e.provocou,e.charStop,e.atingido,e.imune,e.spCD,e.swCD,e.globalCD,e.direcao]);
const outsiders=[...expelled,necro,ogre],frozen=outsiders.map(snap),corpse=JSON.stringify(c.BMAdventureSkeleton.snapshot(s)),
    status=JSON.stringify(c.BMAdventureStatusSystem.snapshot(s,ogre));
const frames=outsiders.map(e=>e.frame),events=s.estagio.eventos?.length;
step(30);for(let i=0;i<300;i++){heal();s.pc.imune=9;s.passo(1/60);}
assert(outsiders.every((e,i)=>e.frame>frames[i]),'outsiders keep animating');
// The frozen hit state is neither shown nor altered.
const drawn=e=>{const got={},ctx={save(){},restore(){},translate(){},fillRect(){},beginPath(){},arc(){},stroke(){},moveTo(){},lineTo(){},set globalAlpha(v){got.alpha??=v;},get globalAlpha(){return 1;},drawImage:(...a)=>{got.sx??=a[1];got.sy??=a[2];}},img=s.assets.img;
    s.assets.img=name=>({name,complete:true,naturalWidth:576,naturalHeight:384});e.desenhar(ctx);s.assets.img=img;return got;};
const hurt=snap(ogre),shown=drawn(ogre);assert.equal(shown.alpha,1,'no frozen blink or transparency');assert.equal(snap(ogre),hurt);
assert.equal(Arena.status(s).state,'active');
assert.deepEqual(outsiders.map(snap),frozen,'outsiders frozen with their state');
assert.equal(JSON.stringify(c.BMAdventureSkeleton.snapshot(s)),corpse,'corpse clock frozen, no reanimation');
assert.equal(JSON.stringify(c.BMAdventureStatusSystem.snapshot(s,ogre)),status,'status frozen');
assert(!s.spritesE.some(e=>e._bmNecromancerOwner===necro),'nobody summoned from outside');
for(const e of outsiders){assert(!CA.canContact(s,e));assert(!CA.canHit(s,e,{props:{modelo:'espada'}}),'Lyra cannot hit outsiders');}
// Insiders behave and hurt normally.
assert(CA.canContact(s,inside)&&CA.canHit(s,inside,{props:{modelo:'espada'}}));
s.pc.imune=0;s.pc.atingido=0;heal();const hp=s.pc.vidas;put(inside.x,inside.y);s.checaColisao(1/60);assert(s.pc.vidas<hp,'no invulnerability');

// Only the participants decide the victory.
for(let n=0;n<60&&Arena.status(s).state==='active';n++){
    for(const e of [...s.map._bmCombatArenaActive.members]){e.imune=0;while(e.vidas>0)c.BMAdventureCombat.hitEnemy(s,e,{x:e.x,y:e.y,props:{tipo:'tiro',modelo:'espada'}});s.bmResolveEnemyDeath(e);}
    s.pc.imune=9;step(1);}
assert.equal(Arena.status(s).state,'cleared');assert.equal(s.map.cells[door.x][door.y].tipo,0,'reopened');assert(Arena.status(s).rewarded);
assert(outsiders.every(e=>e.vidas>0&&s.spritesE.includes(e)),'outsiders survive');
const resumed=outsiders.map(snap);for(let i=0;i<60;i++){heal();s.pc.imune=9;s.passo(1/60);}
assert(outsiders.every((e,i)=>snap(e)!==resumed[i]),'outsiders resume');
assert.notEqual(JSON.stringify(c.BMAdventureSkeleton.snapshot(s)),corpse,'corpse clock resumes');
// Ending the run or dying leaves nothing suspended.
const fake={map:s.map,adventure:{},members:new Set(),saved:[],markers:[],state:'active',cells:new Set()};
for(const end of [()=>CA.reset(s),()=>{s.pc.vidas=0;CA.afterCombat(s);}]){
    s.map._bmCombatArenaActive=fake;assert(CA.suspended(s,ogre));end();assert(!CA.suspended(s,ogre),'no permanent freeze');heal();}
// Traditional arenas are untouched.
s.map._bmCombatArenaActive={members:new Set(),state:'active'};assert(!CA.suspended(s,ogre)&&CA.canContact(s,ogre)&&CA.canHit(s,ogre,{}));
s.map._bmCombatArenaActive=null;
console.log('arena isolation: ok');
