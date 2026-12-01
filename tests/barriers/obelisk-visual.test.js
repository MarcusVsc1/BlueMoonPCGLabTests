'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=require('../../utils/BarrierPuzzleRuntime'),S=require('../../utils/BarrierPuzzleState');
const png=fs.readFileSync(path.join(__dirname,'../../assets/barrier-obelisks.png'));assert.equal(png.readUInt32BE(16),256);assert.equal(png.readUInt32BE(20),224);assert.equal(png[25],6);
const calls=[];const ctx={save(){},restore(){},drawImage(...args){calls.push(args);},fillRect(){},strokeRect(){},fillText(){}};
const C={size:()=>32,bounds:()=>({w:20,h:20}),box:a=>a,overlaps:()=>false};
const layout={w:10,h:5,groups:3,initialMask:7,walls:[],barriers:[[0,0,0],[1,0,0],[2,0,1],[2,1,1],[4,0,2],[5,0,2]],switches:Array.from({length:7},(_,i)=>[i+1,3,i+1]),terminals:[[0,4],[9,4]],mode:'corner'};
const map={},scene={map,pc:{x:0,y:0,vidas:5},spritesE:[]};const r=R.mountRegion(scene,layout,{x:1,y:2},C);r.native=true;
// Fallback before load; no rendering exception.
R.draw(r,ctx,0,0);assert.equal(calls.length,0);
let loads=0;global.Image=class {constructor(){this.complete=true;this.naturalWidth=256;loads++;}};
function draw(){calls.length=0;R.draw(r,ctx,0,0);return calls.map(a=>a.slice(1));}
const before=JSON.stringify(r.state);let result=draw();assert.equal(loads,1);assert.equal(result.length,13);assert.equal(JSON.stringify(r.state),before);
for(let i=0;i<6;i++)assert.deepEqual(result[i].slice(0,4),[224,32*layout.barriers[i][2],32,32]);
for(let i=0;i<7;i++)assert.deepEqual(result[6+i].slice(0,4),[i*32,96,32,32]);
assert.deepEqual(result[0].slice(4),[32,64,32,32]);assert.deepEqual(result[1].slice(4),[64,64,32,32]);assert.deepEqual(result[3].slice(4),[96,96,32,32]);
assert(R.toggle(r,6,C));assert.equal(r.state.mask,0);result=draw();assert.equal(result[12][1],192);R.update(r,.05);result=draw();assert.equal(result[0][0],160);R.update(r,.2);result=draw();assert.equal(result[0][0],0);assert.equal(result[12][1],96);assert(!S.blocked(r.state,0,0));
assert(R.complete(r));result=draw();assert.deepEqual(result[0].slice(0,2),[0,160]);assert.deepEqual(result[2].slice(0,2),[32,160]);assert.deepEqual(result[4].slice(0,2),[64,160]);assert(result.slice(6).every(a=>a[1]===128));assert(!R.toggle(r,0,C));
// Persistent path does not acquire the disabled graphics on crossing / reward.
const p=R.mountRegion(scene,{...layout,mode:'path',persistentPath:true},{x:1,y:10},C);p.native=true;assert(!R.complete(p));assert(R.toggle(p,6,C));R.update(p,.3);calls.length=0;R.draw(p,ctx,0,0);assert(calls.slice(0,6).every(a=>a[1]===0));assert(calls.slice(6).every(a=>a[2]===96));
// Historical labs keep their original canvas drawing.
p.native=false;calls.length=0;R.draw(p,ctx,0,0);assert.equal(calls.length,0);assert.equal(loads,1);
console.log(JSON.stringify({passed:true,atlas:[256,224],tile:32,framesPerGroup:8,switchMasks:7,cases:['fallback','single image load','raised frames','seven masks','horizontal and vertical placement','flash','intermediate and lowered frames','completed indicators','persistent path','legacy lab','draw does not mutate state']},null,2));
