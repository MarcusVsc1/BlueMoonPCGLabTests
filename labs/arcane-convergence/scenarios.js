/* Laboratory of the Convergência arcana — directed situations: only data and the matrix of each room. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMConvergenceScenarios=api;})(globalThis,function(){'use strict';
const WALL=6,HOME=Object.freeze({x:6.5,y:7.5}),KINDS=['ogro','diabinho','caveira','morcego','escudeiro','necromante'],free={still:'0',hp:'0'};
const themes=Object.freeze({fortaleza:{name:'Fortaleza (arte própria)'},cavernas:{name:'Cavernas (terreno nativo)',floor:4},ruinas:{name:'Ruínas (terreno nativo)',floor:0,bare:true},santuario:{name:'Santuário (terreno nativo)',floor:2},claro:{name:'Fundo neutro claro',plain:['#b9bcc4','#b1b4bd']},escuro:{name:'Fundo neutro escuro',plain:['#262a36','#222631']}});
const line=(n,from=84,gap=46)=>Array.from({length:n},(_,i)=>({kind:KINDS[i%3],x:from+i*gap,y:0})),nine=[0,1,2].flatMap(i=>[-34,0,34].map(y=>({kind:KINDS[(i+y/34+3)%3],x:92+i*36,y})));
const spread=[[100,-58],[150,44],[205,-14],[250,66],[120,8],[230,-66],[80,70],[180,-44],[270,20]].map(([x,y],i)=>({kind:KINDS[i%3],x,y}));
const elite=(kind,x=130)=>[{kind,x,y:0,elite:true}],block=(xs,ys)=>xs.flatMap(x=>ys.map(y=>[x,y,WALL])),seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const list=Object.freeze({
 individual:{name:'Um inimigo imóvel',foes:line(1)},dois:{name:'Dois inimigos',foes:line(2)},tres:{name:'Três alinhados',foes:line(3)},quatro:{name:'Quatro alinhados',foes:line(4)},
 cinco:{name:'Cinco agrupados',foes:nine.slice(0,5)},compacto:{name:'Nove agrupados',foes:nine},disperso:{name:'Nove dispersos',foes:spread},
 encontro:{name:'Encontro da F1: três comuns ativos',foes:[{kind:'ogro',x:150,y:0},{kind:'diabinho',x:190,y:-60},{kind:'caveira',x:190,y:60}],with:free},arena:{name:'Arena: cinco comuns ativos',foes:spread.slice(0,5),with:free},misto:{name:'Um elite e três comuns ativos',foes:[...elite('ogro',160),{kind:'morcego',x:200,y:-70},{kind:'diabinho',x:220,y:60},{kind:'caveira',x:260,y:0}],with:free},
 comuns:{name:'As seis espécies comuns, ativas',foes:KINDS.map((kind,i)=>({kind,x:[150,150,150,230,230,270][i],y:[-66,0,66,-50,50,0][i]})),with:free},
 ...Object.fromEntries(KINDS.map(k=>[k+'elite',{name:{ogro:'Ogro',diabinho:'Diabinho',caveira:'Caveira',morcego:'Morcego',escudeiro:'Escudeiro',necromante:'Necromante'}[k]+' elite ativo',foes:elite(k,k==='necromante'?200:130),with:free}])),
 escudo:{name:'Escudeiro elite protegendo outros (parados)',foes:[{kind:'escudeiro',x:96,y:0,dir:1,elite:true},{kind:'ogro',x:140,y:0},{kind:'diabinho',x:128,y:44},{kind:'caveira',x:128,y:-44}]},
 parede:{name:'Inimigos perto de paredes',foes:[{kind:'ogro',x:130,y:0},{kind:'diabinho',x:130,y:46}],cells:block([9,10],[6])},corredor:{name:'Corredor estreito',foes:line(3,130,60),cells:block(seq(8,16),[...seq(2,6),...seq(8,12)])},
 mana:{name:'Abates e Mana: seis alvos com 1 de HP',foes:[84,130,176].flatMap(x=>[-30,30].map(y=>({kind:'diabinho',x,y:y*x/84}))),with:{hp:'0',manaNow:'25',reserve:'3'},weak:true},
 talos:{name:'Talos',boss:'talos',with:{still:'0'}},...Object.fromEntries([['investida','charge','investida'],['martelo','smash','martelo'],['circulo','arcane','Círculo da Condenação']].map(([k,a,n])=>[k,{name:'Talos: '+n,boss:'talos',attack:a,with:{still:'0'}}])),
 vesper:{name:'Vesper',boss:'vesper',with:{still:'0'}},...Object.fromEntries([['presas','fangs','Presas do Engano'],['cortejo','cortege','Cortejo'],['baralho','shuffle','embaralhamento'],['profecia','prophecy','ataque em área']].map(([k,a,n])=>[k,{name:'Vesper: '+n,boss:'vesper',attack:a,with:{still:'0'}}])),
 /* 15K.7.4E.2: falls. pits: native holes; abyss: the narrow path of the Adventure abyss. frail: Lyra with 1 of life. */
 ...Object.fromEntries([['buraco','Buraco',{}],['quedafatal','Queda fatal: 1 de vida',{frail:true}],['abismo','Abismo com caminho estreito',{abyss:true}]].map(([k,name,o])=>[k,{name,foes:[{kind:'ogro',x:230,y:0},{kind:'diabinho',x:250,y:70},{kind:'morcego',x:250,y:-70}],pits:block([9,10,11],o.abyss?[5,6,8,9]:[6,7,8]).map(([x,y])=>[x,y]),...o,with:o.frail?{life:'0'}:{}}])),
 fase:{name:'Fase gerada (seed)',free:true,with:free}});
function room(id,theme,R){const d=list[id],r=R.compose({id:'lab-'+id,role:'arena',lines:14,half:10,top:2,niches:[],ornaments:theme==='fortaleza'?[[3,'banner-navy'],[5,'torch'],[7,'window'],[9,'banner-navy']]:[],runner:1}),floor=themes[theme].floor;
 if(floor)for(const row of r.matrix)row.forEach((v,x)=>{if(v===0)row[x]=floor;});for(const c of r.door)r.matrix[c.y][c.x]=WALL;for(const [x,y,v] of d.cells??[])r.matrix[y][x]=v;return r;}
return Object.freeze({themes,list,room,HOME,WALL,KINDS});});
