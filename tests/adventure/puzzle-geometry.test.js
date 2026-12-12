'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const G=require('../../model/AdventurePuzzleGeometry'),P=require('../../model/AdventureSokobanPlan');
const key=p=>`${p.x},${p.y}`,directions=[[1,0],[-1,0],[0,1],[0,-1]];
const blank=(w,h)=>Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x===0||y===0||x===w-1||y===h-1?6:0));
function flood(m,start,blocked){const seen=new Set(),q=[start];for(let i=0;i<q.length;i++){const p=q[i],k=key(p);if(seen.has(k)||blocked.has(k)||m[p.y]?.[p.x]!==0)continue;seen.add(k);for(const [dx,dy] of directions)q.push({x:p.x+dx,y:p.y+dy});}return seen;}
function unit(){let cases=0,accepted=0,refused=0,compact=0,large=0,firstSizes={};for(let seed=1;seed<=128;seed++)for(const [w,h] of [[20,14],[30,22]]){
 const slots=[{x:1,y:1},{x:w-3,y:h-3},{x:w-3,y:1},{x:1,y:h-3}],portals=slots.slice(0,2+seed%3),d={id:'fixture-'+seed,columns:w,lines:h,start:{x:112,y:h===14?208:240},portals,exit:portals[1]},opts={seed,sizes:P.sizes()};
 const before=JSON.stringify(d),p=G.plan(d,opts);assert.equal(JSON.stringify(d),before);assert.deepEqual(G.plan(d,opts),p);cases++;if(p.status!=='planned'){refused++;continue;}
 accepted++;if(w===20)compact++;else large++;const m=blank(w,h),beforeM=JSON.stringify(m),r=G.finish(m,p);assert(r.ok,r.reason);assert.equal(JSON.stringify(m),beforeM);const room=P.enclosure(p.reservation);assert(P.validSize(room.rect.w,room.rect.h));firstSizes[room.rect.w+'x'+room.rect.h]=(firstSizes[room.rect.w+'x'+room.rect.h]||0)+1;
 assert(Object.isFrozen(p)&&Object.isFrozen(p.reservation.rect));assert(p.anchors.every(q=>!G.inRect(p.zone,q)));assert(p.structuralWalls.every(q=>r.matrix[q.y][q.x]===6));assert(r.excludedCells.every(q=>r.matrix[q.y][q.x]===0));
 const footprint=new Set(p.reservation.cells.map(key));const external=flood(r.matrix,p.anchors[0],footprint);assert.equal(external.size,r.matrix.flat().filter(v=>v===0).length-p.reservation.cells.filter(q=>r.matrix[q.y][q.x]===0).length);assert.equal(flood(r.matrix,p.anchors[0],new Set()).size,r.matrix.flat().filter(v=>v===0).length);assert(external.has(key(p.reservation.access.outside))&&external.has(key(p.reservation.access.approach)));
 const crossing=[];for(let y=room.rect.y;y<room.rect.y+room.rect.h;y++)for(let x=room.rect.x;x<room.rect.x+room.rect.w;x++)for(const [dx,dy] of directions){const q={x:x+dx,y:y+dy};if(!P.inRect(room.rect,q)&&r.matrix[q.y]?.[q.x]===0)crossing.push(q);}assert.deepEqual(crossing,[room.door]);
 const required=G.protect([[1,1],[w-3,h-3]],p);assert.deepEqual(required[0],[1,1]);assert.deepEqual(required.at(-1),[w-3,h-3]);assert(p.requiredFloor.every(q=>required.some(a=>a[0]===q.x&&a[1]===q.y)));
 const missing=m.map(a=>a.slice());missing[room.rect.y][room.rect.x]=6;assert.equal(G.finish(missing,p).reason,'provider-did-not-preserve-floor');
 }
 assert(compact>0&&large===128&&Object.keys(firstSizes).length>=4);const impossible={columns:14,lines:12,id:'tiny',start:{x:6*32+16,y:5*32+16},portals:[{x:1,y:1},{x:11,y:9}]};assert.equal(G.plan(impossible,{sizes:P.sizes()}).status,'refused');assert.deepEqual(G.protect([[1,1],[2,2]],null),[[1,1],[2,2]]);
 return {cases,accepted,refused,compact,large,firstSizes,determinism:true,immutable:true,singleEntry:true,exteriorConnected:true,allRequiredFloor:true,providerRefusal:true,actualAnchorsOutside:true,disabledUnchanged:true};}
// Legacy precomposition is retained only as a unit reference; runtime now uses natural regions.
function native(){return require('./puzzle-spatial-integration.test.js').native(false);}
if(require.main===module)console.log(JSON.stringify({unit:unit(),...(process.argv.includes('--unit')?{}:{native:native()})},null,2));module.exports={unit,native};
