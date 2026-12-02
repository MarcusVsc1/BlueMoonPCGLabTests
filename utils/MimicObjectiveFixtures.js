/* Hand-authored cases; witnesses are cardinal input distances, NOT a solver. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.BMMimicObjectiveFixtures=factory();})(globalThis,function(){
 const cases=[
 {name:'1 — Individual / Direta',mode:'direct',trigger:[1,7],spawn:[5,2],walls:[[2,7],[2,6],[4,4],[5,4],[6,4]],objective:{kind:'individual',mimic:[[8,2]]},witness:[[1,0,3]]},
 {name:'2 — Simultâneo / Espelho X',mode:'mirror-x',trigger:[1,7],spawn:[8,7],walls:[[2,3],[3,3],[4,3],[6,3],[7,3],[8,3]],objective:{kind:'simultaneous',mimic:[[5,5]],player:[4,5]},witness:[[1,0,3],[0,-1,2]]},
 {name:'3 — Sequencial / Invertida',mode:'inverse',trigger:[1,7],spawn:[8,2],walls:[[4,7],[7,4],[2,2],[3,2],[5,7]],objective:{kind:'sequential',mimic:[[6,2],[6,5],[3,5]]},witness:[[1,0,2],[0,-1,3],[1,0,3]]},
 {name:'4 — Simultâneo / Espelho Y',mode:'mirror-y',trigger:[1,7],spawn:[5,2],walls:[[4,7],[3,3],[4,3],[5,3],[1,4]],objective:{kind:'simultaneous',mimic:[[7,5]],player:[3,4]},witness:[[1,0,2],[0,-1,3]]}
 ];
 function get(i){const q=cases[i];if(!q)throw Error('Caso inexistente');const room={x:4,y:1,w:10,h:10},world=p=>[p[0]+room.x,p[1]+room.y];return {name:q.name,mode:q.mode,room,trigger:world(q.trigger),spawn:world(q.spawn),walls:q.walls.map(world),objective:{kind:q.objective.kind,mimic:q.objective.mimic.map(world),...(q.objective.player?{player:world(q.objective.player)}:{})},witness:q.witness.map(a=>a.slice()),gate:world([9,5]),entry:{x:80,y:272}};}
 function makeCells(f){const {x,y,w,h}=f.room;return Array.from({length:18},(_,a)=>Array.from({length:12},(_,b)=>({tipo:((a>=x&&a<x+w&&b>=y&&b<y+h)||(a>=1&&a<x&&b===8)||(a>=x+w&&a<=16&&b===6))&&![...f.walls,f.gate].some(p=>p[0]===a&&p[1]===b)?0:6})));}
 return Object.freeze({count:cases.length,get,makeCells});});
