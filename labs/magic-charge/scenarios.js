/* Laboratory of the magic charge — directed situations. Only data and the matrix of each room; nothing reaches the procedural generation. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.BMMagicLabScenarios=api;})(globalThis,function(root){'use strict';
const WALL=6,BASE=14;
/* Distances in px from Lyra, who starts looking to the right. A native floor type per theme: only the fortress has art of its own today. */
const themes=Object.freeze({fortaleza:{name:'Fortaleza (arte própria)'},cavernas:{name:'Cavernas (sem arte própria: terreno nativo)',floor:4,phase:'cavernas'},ruinas:{name:'Ruínas (sem arte própria: terreno nativo)',floor:0,phase:'ruinas'},santuario:{name:'Santuário (sem arte própria: terreno nativo)',floor:2,phase:'santuario'},claro:{name:'Fundo neutro claro',plain:['#b9bcc4','#b1b4bd']},escuro:{name:'Fundo neutro escuro',plain:['#262a36','#222631']}});
const line=(n,kind='ogro',from=84,gap=46)=>Array.from({length:n},(_,i)=>({kind:Array.isArray(kind)?kind[i%kind.length]:kind,x:from+i*gap,y:0}));
const elite=kind=>({foes:[{kind,x:130,y:0,elite:true}],with:{still:'0'}});
const list=Object.freeze({
 individual:{name:'Inimigo individual imóvel',foes:line(1)},
 movel:{name:'Inimigo individual em movimento',foes:[{kind:'ogro',x:150,y:-40}],with:{still:'0'}},
 dois:{name:'Dois inimigos alinhados',foes:line(2),with:{pierce:'1'}},
 tres:{name:'Três inimigos alinhados',foes:line(3),with:{pierce:'2'}},
 quatro:{name:'Quatro inimigos alinhados',foes:line(4,['ogro','diabinho'],80,58),with:{pierce:'3'}},
 compacto:{name:'Grupo compacto',foes:[0,1,2].flatMap(i=>[-34,0,34].map(y=>({kind:['ogro','diabinho','caveira'][(i+y/34+3)%3],x:92+i*36,y}))),with:{pierce:'3'}},
 disperso:{name:'Grupo disperso',foes:[[80,0,'ogro'],[150,-90,'diabinho'],[170,80,'caveira'],[230,0,'ogro'],[290,-70,'morcego'],[300,90,'diabinho']].map(([x,y,kind])=>({kind,x,y}))},
 parede:{name:'Inimigo atrás de parede',foes:[{kind:'ogro',x:110,y:0},{kind:'ogro',x:164,y:0},{kind:'diabinho',x:112,y:-46}],cells:[[10,6],[10,7],[10,8]].map(([x,y])=>[x,y,WALL])},
 corredor:{name:'Corredor estreito',foes:line(3,'diabinho',150,64),cells:Array.from({length:9},(_,i)=>i+8).flatMap(x=>[2,3,4,5,6,8,9,10,11,12].map(y=>[x,y,WALL])),with:{pierce:'3'}},
 escudo:{name:'Escudeiro comum',foes:[{kind:'escudeiro',x:96,y:0,dir:1},{kind:'ogro',x:150,y:0}],with:{pierce:'3'}},
 escudoelite:{name:'Escudeiro elite protegendo outros',foes:[{kind:'escudeiro',x:96,y:0,dir:1,elite:true},{kind:'ogro',x:136,y:0},{kind:'diabinho',x:176,y:0},{kind:'ogro',x:120,y:38}],with:{pierce:'3'}},
 morcegoelite:{name:'Morcego elite',...elite('morcego')},diabinhoelite:{name:'Diabinho elite',...elite('diabinho')},caveiraelite:{name:'Caveira elite',...elite('caveira')},
 necromante:{name:'Necromante com invocações',foes:[{kind:'necromante',x:190,y:0},{kind:'caveira',x:120,y:30}],with:{still:'0'}},
 talos:{name:'Talos',boss:'talos',with:{still:'0'}},vesper:{name:'Vesper',boss:'vesper',with:{still:'0'}},
 cortejo:{name:'Vesper durante o Cortejo',boss:'vesper',attack:'cortege',with:{still:'0'}},baralho:{name:'Vesper durante o embaralhamento',boss:'vesper',attack:'shuffle',with:{still:'0'}},
 arena:{name:'Arena opcional',arena:true,cells:[...Array.from({length:10},(_,i)=>i+11).flatMap(x=>[[x,3,WALL],[x,11,WALL]]),...[4,5,6,8,9,10].map(y=>[11,y,WALL]),...[4,5,6,7,8,9,10].map(y=>[20,y,WALL])],with:{still:'0',hp:'0'}},
 livre:{name:'Combate livre em fase gerada',free:true,with:{still:'0',hp:'0'}},
 obstaculos:{name:'Perto de vãos de porta e obstáculos',foes:[{kind:'ogro',x:150,y:0},{kind:'diabinho',x:110,y:-70},{kind:'caveira',x:210,y:66}],cells:[[8,6,BASE],[8,9,BASE],[9,5,WALL],[10,5,WALL],[12,5,WALL],[13,5,WALL],[13,9,WALL],[14,9,WALL],[16,9,WALL],[17,9,WALL],[5,6,WALL],[5,8,WALL]]},
 vitalidade:{name:'Combate com Vitalidade III',foes:[{kind:'ogro',x:150,y:0},{kind:'diabinho',x:190,y:-60},{kind:'morcego',x:190,y:60}],with:{still:'0',vitality:'3'}},
 passos:{name:'Combate com Passos ligeiros III',foes:[{kind:'ogro',x:150,y:0},{kind:'diabinho',x:190,y:-60},{kind:'morcego',x:190,y:60}],with:{still:'0',steps:'3'}},
 alternancia:{name:'Espada e magia alternadas',foes:[{kind:'ogro',x:40,y:0}],with:{auto:'alternar'}}
});
/* One plain hall for all; each situation only writes its own cells. `R` is AdventureBossRooms. */
const HOME=Object.freeze({x:6.5,y:7.5});
function room(id,theme,R){const d=list[id],r=R.compose({id:'lab-'+id,role:'arena',lines:14,half:10,top:2,niches:[],ornaments:theme==='fortaleza'?[[3,'banner-navy'],[5,'torch'],[7,'window'],[9,'banner-navy']]:[],runner:1});
 const floor=themes[theme].floor;if(floor)for(const row of r.matrix)row.forEach((v,x)=>{if(v===0)row[x]=floor;});for(const c of r.door)r.matrix[c.y][c.x]=WALL;for(const [x,y,v] of d.cells??[])r.matrix[y][x]=v;return r;}
return Object.freeze({themes,list,room,HOME,WALL,BASE});});
