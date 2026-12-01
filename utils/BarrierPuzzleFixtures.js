/* Hand-authored laboratory layouts. Not the procedural generator. */
(function(root){'use strict';
function corridor({name,description,groups,mask,gates,switches,mode='corner'}){
 const w=10,h=8,walls=[],barriers=[];for(const [x,y,g] of gates){for(let j=0;j<h;j++)if(j!==y)walls.push([x,j]);barriers.push([x,y,g]);}
 return {name,description,w,h,groups,initialMask:mask,walls,barriers,switches,terminals:[[0,4],[9,4]],mode};
}
function quadrants({name,description,crossed}){
 const w=10,h=8,barriers=[[4,1,0],[1,3,1],[8,3,2]],walls=[];
 for(let y=0;y<h;y++)if(y!==1)walls.push([4,y]);
 for(let x=0;x<w;x++)if(x!==1&&x!==4&&x!==8)walls.push([x,3]);
 return {name,description,w,h,groups:3,initialMask:7,walls,barriers,
 switches:crossed?[[1,1,6],[2,6,5],[2,5,3],[7,1,6]]:[[1,1,2],[2,6,1],[7,1,4]],terminals:[[0,1],[9,6]],mode:'corner'};
}
const fixtures=[
 corridor({name:'Complementares — básico',description:'Alterne as barreiras vermelhas e azuis.',groups:2,mask:1,gates:[[3,2,0],[6,5,1]],switches:[[1,4,3],[4,5,3]]}),
 corridor({name:'Complementares — sequência',description:'Alterne o mesmo circuito em três regiões sucessivas.',groups:2,mask:1,gates:[[2,2,0],[4,5,1],[7,2,0]],switches:[[1,4,3],[3,5,3],[5,2,3]]}),
 corridor({name:'Travessia — dois sentidos',description:'Chegue ao terminal oposto. As barreiras ficam abertas.',groups:2,mask:1,gates:[[2,2,0],[5,5,1],[7,2,0]],switches:[[1,4,3],[3,5,3],[6,2,3],[8,4,3]],mode:'path'}),
 corridor({name:'Dois grupos independentes',description:'Cada interruptor controla somente sua cor.',groups:2,mask:3,gates:[[3,2,0],[6,5,1]],switches:[[1,4,1],[4,5,2]]}),
 quadrants({name:'Três grupos independentes',description:'Explore o ramo lateral e volte para abrir o caminho principal.',crossed:false}),
 quadrants({name:'Interruptores cruzados',description:'Cada cristal alterna dois grupos; escolha o circuito correto.',crossed:true})
];
const api={all:()=>JSON.parse(JSON.stringify(fixtures)),get:i=>JSON.parse(JSON.stringify(fixtures[i]))};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzleFixtures=api;
})(typeof globalThis==='object'?globalThis:this);
