'use strict';
// 15K.7.3A laboratory: masks, loops, applications and options, without a browser. The real art and the drawing are checked in Edge (delivery tools).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Art=require('../../utils/AdventureFlameArt.js'),L=require('../../flame-blade-lab.js'),root=path.join(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
{// The mask takes the steel and leaves the gold of the hilt, in the four directions.
 for(let dir=0;dir<4;dir++){const d=new Uint8ClampedArray(48*48*4),paint=(t,c,rgb)=>{const along=dir===0||dir===2?t:47-t,[x,y]=dir===1||dir===2?[along,c]:[c,along],i=(y*48+x)*4;d.set([...rgb,255],i);};
  for(let t=2;t<46;t++)for(let c=22;c<27;c++)paint(t,c,t<20?[214,160,40]:[190+t%3*20,195+t%3*20,200+t%3*20]);for(let c=14;c<35;c++)paint(19,c,[214,160,40]);paint(18,14,[210,210,210]); // a bright speck on the guard
  const m=Art.bladeMask(d,dir);assert.equal(m.cells.size,26*5,'only the blade '+dir);for(const p of m.cells.values()){const t=m.horizontal?p.x:p.y;assert((m.forward?t:47-t)>=20);}
  assert.equal(Math.abs(m.axis-24.5)<=.5,true);const tip=[...m.cells.values()].reduce((a,b)=>b.u>a.u?b:a),t=m.horizontal?tip.x:tip.y;assert.equal(m.forward?t:47-t,45,'u grows to the tip');
  assert.equal(m.at(-1,24),null);assert.equal(m.at(49,24),null,'no wrap to the next row');}
 assert.equal(Art.bladeMask(new Uint8ClampedArray(48*48*4),0).cells.size,0);}
{// The recolour keeps light and dark.
 for(const level of [1,2])for(let l=.5;l<.98;l+=.05)assert(Art.steelHeat({l:l+.04,u:.5},level)>Art.steelHeat({l,u:.5},level));assert(Art.steelHeat({l:.8,u:.5},2)>Art.steelHeat({l:.8,u:.5},1));}
{// The fire is a closed loop: the frame after the last one is the first.
 const o={w:12,h:20,cool:.06,rough:.35,pull:.34,source:(x,y)=>y>17&&x>3&&x<9?1:0},a=Art.burn(o);assert.equal(a.length,Art.LOOP);assert.deepEqual(Art.burn(o)[0],a[0],'same picture every time');
 const jump=(p,q)=>p.reduce((n,v,i)=>n+Math.abs(v-q[i]),0),steps=a.map((f,i)=>jump(f,a[(i+1)%a.length]));assert(steps.at(-1)<=Math.max(...steps.slice(0,-1))*1.15,'no jump at the end of the loop');}
{// Silhouette: the shadow drawn in the sheet is not the body, and no point falls between the wings.
 const runs=[];for(let y=4;y<30;y++)runs.push({x:18,y,w:12});for(let y=4;y<16;y++)runs.push({x:0,y,w:8},{x:40,y,w:8});runs.push({x:16,y:36,w:16},{x:16,y:37,w:16});
 const s=Art.silhouette(runs,100,200,.5);assert.equal(s.y+s.h,215);for(let u=0;u<=1;u+=.1)for(let q=0;q<=1;q+=.1){const p=s.at(u,q);assert(p.x>=109-1e-9&&p.x<=115+1e-9&&p.y<=215,JSON.stringify([u,q,p]));}}
{// Applications: independent, at most the level, the oldest one is renewed.
 let l=[];for(let i=0;i<3;i++){l=L.stack.apply(L.stack.tick(l,1),3);}assert.deepEqual(l,[1,2,3]);l=L.stack.apply(l,3);assert.deepEqual(l,[2,3,3]);l=L.stack.tick(l,2);assert.deepEqual(l,[1,1]);assert.deepEqual(L.stack.apply([],0),[]);assert.deepEqual(L.stack.apply([2],1),[3]);
 const n=[];for(let t=0;t<L.CYCLE.length;t+=.05){const k=L.cycleAt(t).length;if(n.at(-1)!==k)n.push(k);}assert.deepEqual(n,[0,1,2,3,2,1,0]);}
{// Address and suggestions.
 assert.equal(L.config('?level=1').style,L.suggested('1'));assert.equal(L.config('?level=1&style=E').style,'A','E exists only at level III');assert.equal(L.config('?level=9').level,'3');assert.equal(L.config('?enemy=constructor').enemy,'ogro');assert.deepEqual(L.config('?off=glow,x').off,['glow']);assert.equal(L.config('?enemy=ogro&burn=3').burn,'3');
 assert.equal(Art.lookOf(0,'A'),null);assert.deepEqual(Art.lookOf(1,'B'),Art.lookOf(2,'B'),'I and II share the look');assert.notDeepEqual(Art.lookOf(3,'B'),Art.lookOf(2,'B'));}
{// Isolation.
 assert(!/flame-blade-lab/.test(read('index.html')),'the game does not load the laboratory');
 for(const f of ['flame-blade-lab.js','utils/AdventureFlameArt.js']){assert(!/Math\.random/.test(read(f)),'no RNG of the game: '+f);assert(!/localStorage|sessionStorage|indexedDB/.test(read(f)),'nothing kept: '+f);}}
console.log('flame-blade-lab ok');
