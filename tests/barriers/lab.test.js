'use strict';
const assert=require('node:assert/strict'),S=require('../../utils/BarrierPuzzleState'),R=require('../../utils/BarrierPuzzleRuntime'),F=require('../../utils/BarrierPuzzleFixtures');
// Test-only finite cell reachability check for the six hand-authored fixtures.
// No production solver, difficulty model, or procedural generator yet.
function audit(f,side){const s=S.create(f),start=s.terminals[side],end=s.terminals[1-side],id=(x,y,m)=>`${x},${y},${m}`,q=[{x:start[0],y:start[1],m:s.mask,n:0}],dist=new Map([[id(...start,s.mask),0]]),edges=new Map(),wins=new Set();let best=Infinity;
 for(let i=0;i<q.length;i++){const {x,y,m}=q[i],k=id(x,y,m),n=dist.get(k),next=[];if(x===end[0]&&y===end[1]){wins.add(k);continue;}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(!S.blocked(s,x+dx,y+dy,m))next.push([x+dx,y+dy,m,0]);
 for(const sw of s.switches){if(Math.abs(x-sw[0])+Math.abs(y-sw[1])<=1&&!S.blocked(s,x,y,m^sw[2]))next.push([x,y,m^sw[2],1]);}
 edges.set(k,next.map(v=>id(...v.slice(0,3))));for(const [a,b,c,cost] of next){const kk=id(a,b,c);if(!dist.has(kk)||dist.get(kk)>n+cost){dist.set(kk,n+cost);q.push({x:a,y:b,m:c});}}
 }
 for(const k of wins)best=Math.min(best,dist.get(k));const back=new Set(wins);let changed=true;while(changed){changed=false;for(const [k,to] of edges)if(!back.has(k)&&to.some(t=>back.has(t))){back.add(k);changed=true;}}assert.equal(back.size,dist.size,'reachable softlock');assert(Number.isFinite(best)&&best>0,'unreachable or trivial');return {side,states:dist.size,minToggles:best};}
const cases=F.all().map((f,i)=>({case:i+1,name:f.name,forward:audit(f,0),...(f.mode==='path'?{reverse:audit(f,1)}:{})}));
const f=F.get(0),s=S.create(f);assert.equal(s.mask,1);assert.equal(S.toggle(s,0,b=>b[2]===1),false);assert.equal(s.mask,1);assert.equal(s.actions,0);assert(S.toggle(s,0));assert.equal(s.mask,2);assert(S.reset(s));assert.equal(s.mask,1);assert(S.complete(s));assert.equal(s.mask,0);assert(!S.toggle(s,0));assert(!S.reset(s));
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;
const C={size:()=>32,bounds:()=>({w:25,h:20}),solid:()=>false,box:a=>a,overlaps:overlap,sword:()=>{},};const map={},pc={x:48,y:144,w:12,h:12,vidas:7},scene={pc,map,spritesE:[],toRemove:[]};const r=R.mountRegion(scene,f,{x:0,y:0},C);R.installCollision(C);R.installCollision(C);assert(C.solid(map,3,2,pc));assert(!C.solid(map,6,5,pc));assert(!C.solid({},3,2,pc));const sword={scene,pc,props:{modelo:'espada'},_swordBlade:[{x:48,y:144,w:10,h:10}]};C.sword(sword,1/60);C.sword(sword,1/60);assert.equal(r.state.actions,1);assert(!C.solid(map,3,2,pc));assert(C.solid(map,6,5,pc));assert(!R.hitSword(C,{...sword,props:{modelo:'fireball'}}));
// Occupancy of a closing gate cancels the whole switch, even if another gate opens.
scene.spritesE.push({...R.box(r,[3,2],12),vidas:1});assert(!R.toggle(r,1,C));assert.equal(r.state.mask,2);scene.spritesE.length=0;
for(const fps of [30,60,120]){r.visual.fill(0);for(let i=0;i<fps;i++)R.update(r,1/fps);assert.deepEqual(r.visual,[0,1]);}assert(R.complete(r));assert(!R.reset(r,C));assert(!C.solid(map,3,2,pc)&&!C.solid(map,6,5,pc));R.unmount(r);assert(!C.solid(map,2,0,pc));
console.log(JSON.stringify({passed:true,cases,runtime:'state, collision, sword once, fireball exclusion, atomic occupancy, completion, reset, FPS, unmount'},null,2));
