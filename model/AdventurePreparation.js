/* Phase preparation room, shared by every phase: one fixed composition that never reads the seed. It is not a graph node.
 * Only roles are placed here; the art of each role and of the gate belongs to the theme of the phase
 * (`antechamber` in AdventureDecorationCatalog). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventurePreparation=api;})(globalThis,function(){
'use strict';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
/* # wall, . floor, G closed gate (wall until it opens), R rows/S sentinels: solid bases of the free-standing pieces.
 * The towers stand forward beside the steps; the gate closes the recess between them; two shallow bays open the aisles. */
const plan=freeze([
 '#########################',
 '#########################',
 '#########################',
 '##.....####GGG####.....##',
 '##.....###.....###.....##',
 '##.....###.....###.....##',
 '#.....R..S.....S..R.....#',
 '#.......................#',
 '#.......................#',
 '#.....R...........R.....#',
 '##.....................##',
 '########.........########',
 '#########################']);
const INDEX=-1,columns=plan[0].length,lines=plan.length,center=columns>>1,SIZE=32,FLOOR=0,WALL=6,BASE=14,NORTH=3;
const cells=mark=>plan.flatMap((row,y)=>[...row].flatMap((c,x)=>c===mark?[{x,y}]:[]));
const gateCells=cells('G'),gate=freeze({x:gateCells[0].x,y:gateCells[0].y,w:gateCells.length,cells:gateCells});
const start=freeze({x:center*SIZE+SIZE/2,y:10*SIZE+SIZE/2}),exit=freeze({x:center,y:gate.y});
// Walls as the row rectangles of every descriptor. The bases are not walls: only matrix() has them.
const walls=freeze(plan.flatMap((row,y)=>[...row.matchAll(/[#G]+/g)].map(m=>[m.index,y,m.index+m[0].length-1,y])));
const layout=freeze({
 gate,facing:NORTH,
 // Fronts higher than the two cells of the common wall, in half cells.
 tall:[{x:7,w:11,half:8}],
 pieces:[...cells('R').map(p=>({...p,role:'column'})),...cells('S').map(p=>({...p,role:'sentinel'}))],
 // y: last wall row of the face; half: height of the face.
 ornaments:[{x:8,y:5,half:8,role:'torch'},{x:16,y:5,half:8,role:'torch'},...[3,5,19,21].map(x=>({x,y:2,half:4,role:'window'}))],
 stairs:{x:10,y:4,w:5,h:2},carpet:{x:11,y:4,w:3,h:7},
});
// Seconds. shown: how long the closed gate is on screen, planning included; opening: the whole animation.
const timing=freeze({shown:.6,opening:1});
function matrix(){return plan.map(row=>[...row].map(c=>c==='.'?FLOOR:c==='#'||c==='G'?WALL:BASE));}
/* Standing in the open doorway, not merely near it. */
const inEntrance=p=>p.y<(gate.y+1)*SIZE&&p.y>=gate.y*SIZE&&p.x>=gate.x*SIZE&&p.x<(gate.x+gate.w)*SIZE;
function enabled(search=''){const q=new URLSearchParams(search);return q.get('bmAdventurePreparation')!=='legacy'&&q.get('bmAdventureGraph')!=='linear'&&q.get('bmAdventurePlacement')!=='fixed'&&q.get('bmAdventureIdentity')!=='legacy';}
function descriptor(target=null){if(target!==null&&(!Number.isInteger(target)||target<0))throw Error('Destino de preparacao invalido');return Object.freeze({id:'phase-preparation',role:'preparation',columns,lines,start,walls,exit:target===null?null:exit,portals:Object.freeze(target===null?[]:[Object.freeze({...exit,target,phase:false})]),generated:false});}
function isRoom(run,index,graphCount){return run?.preparationFlow===true&&(index===INDEX||index===graphCount);}
return Object.freeze({INDEX,layout,timing,matrix,inEntrance,enabled,descriptor,isRoom});});
