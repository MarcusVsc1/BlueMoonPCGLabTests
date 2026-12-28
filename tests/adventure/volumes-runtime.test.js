'use strict';
// 15I.3/15I.3B — peças volumétricas na partida: base, projétil, contorno pelos inimigos e transparência só quando a peça encobre o corpo de Lyra.
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'}),A=require('../../model/AdventureArchitecture');

{ // Partida viva: colisão da base, projétil, navegação ao redor e desenho.
 const c=load(4,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=fortaleza&bmAdventureDecoration=1');c.BMAdventureMode.start(c.cena1);for(let i=0;i<3;i++)c.cena1.passo(1/60);c.BMTestEnterDungeon(c.cena1);
 const s=c.cena1,R=c.BMAdventureDecorationRuntime,S=require('node:vm').runInContext('CollisionSystem',c),z=32,p=c.BMAdventurePhases.decorationSource(s).volumes.items[0],m=s.map;
 assert.equal(m.cells[p.x][p.y].tipo,A.BASE);assert.equal(m.cells[p.x+3]?.[p.y+2]?.tipo,0);
 const cx=(p.x+.5)*z,cy=(p.y+.5)*z,put=(e,x,y)=>{e.x=x;e.y=y;e.vx=e.vy=0;S.sync(e,m);};
 // Só a base bloqueia: passa-se pelo lado e por trás dela até o limite nativo.
 for(const [dx,dy] of [[1,0],[0,1]]){put(s.pc,cx+dx*40,cy+dy*40);for(let i=0;i<90;i++){s.pc.vx=-dx*135;s.pc.vy=-dy*135;S.move(s.pc,1/60);}assert(Math.abs((dx?s.pc.x-cx:s.pc.y-cy)-(z/2+6))<.01,'contato na borda da base');}
 const shot={scene:s,x:cx+60,y:cy,vx:-300,vy:0,w:8,h:8,props:{tipo:'tiro'},collisionBox:{w:8,h:8}};for(let i=0;i<30&&!shot._collisionWall;i++)S.moveProjectile(shot,1/60);assert(shot._collisionWall&&shot.x>cx+z/2,'projétil para na base');
 const nav=c.BMAdventurePhases.navigation(s,'hostile-ground').matrix;assert.equal(nav[p.y][p.x],6);assert.equal(nav[p.y+1][p.x],0);
 // Perseguição nativa: com a base no meio do caminho, o inimigo contorna e alcança Lyra.
 const open=(x,y)=>m.cells[x]?.[y]?.tipo===0,q=c.BMAdventurePhases.decorationSource(s).volumes.items.find(q=>[-2,-1,1,2].every(d=>open(q.x+d,q.y))),e=s.spritesE.find(e=>['0,0','0,1','1,1','2,0'].includes(`${e.imgX},${e.imgY}`));assert(q&&e);
 s.spritesE=[e];put(s.pc,(q.x+2.5)*z,(q.y+.5)*z);put(e,(q.x-1.5)*z,(q.y+.5)*z);e.provocou=true;let near=1e9,detoured=false;
 for(let i=0;i<900&&near>=20;i++){s.pc.vidas=100;s.pc.imune=99;s.pc.vx=s.pc.vy=0;s.passo(1/60);assert.notEqual(m.cells[Math.floor(e.x/z)][Math.floor(e.y/z)].tipo,A.BASE);detoured||=Math.floor(e.y/z)!==q.y;near=Math.min(near,Math.hypot(e.x-s.pc.x,e.y-s.pc.y));}
 assert(detoured&&near<20,'contorna a coluna: '+near);
}
{ // Transparência: relógio próprio, histerese e somente Lyra.
 let t=0,reads=0;const drawn=[],image={complete:true,naturalWidth:768,naturalHeight:768},ctx=()=>{const o={globalAlpha:1,getImageData:(x,y,w,h)=>{reads++;return {data:Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%4<3?90:(i>>2)%w>=2&&(i>>2)%w<=28?255:0)};},drawImage(){drawn.push(this.globalAlpha);}};return new Proxy(o,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)});};
 const root0=globalThis,keep=['location','document','BMAutoTile','BMAdventurePhases','performance'].map(k=>[k,Object.getOwnPropertyDescriptor(root0,k)]);
 root0.location={search:'?bmAdventureDecoration=1'};root0.document={createElement:()=>({getContext:ctx})};root0.BMAutoTile={recipes:Array.from({length:256},()=>[[0,0],[0,0],[0,0],[0,0]])};Object.defineProperty(root0,'performance',{configurable:true,value:{now:()=>t}});
 const w=14,h=12,matrix=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>x<1||x>w-2||y<3||y>h-2?6:0)),source={published:{},seed:1,phaseId:0,mapId:0,matrix,descriptor:{portals:[]},placement:{enemies:[],rewards:[]},volumes:{theme:'fortaleza',density:'medium',mapId:0,regions:[{kind:'sober',volumes:1,floor:null}],items:[{x:6,y:7,element:'pillar-round',region:0},{x:10,y:7,element:'pillar-round',region:0}],hidden:[],moves:[],stats:{}}};
 for(const p of source.volumes.items)matrix[p.y][p.x]=A.BASE;root0.BMAdventurePhases={decorationSource:()=>source};
 const R=require('../../utils/AdventureDecorationRuntime'),actor=(x,y)=>({x,y,renderOffset:{x:-15,y:-24},desenhar(){}});
 const s={_bmMode:'adventure',ctx:ctx(),w:448,h:384,cameraX:0,cameraY:0,pc:actor(100,330),spritesE:[],spritesT:[],spritesTE:[],assets:{img:()=>image},map:{COLUMNS:w,LINES:h,cells:Array.from({length:w},(_,x)=>Array.from({length:h},(_,y)=>({tipo:matrix[y][x]})))}};
 const frames=(ms,step)=>{for(let v=0;v<ms;v+=step){t+=step;R.draw(s);R.front(s);}return R.status(s).volumes;};
 const X=6*32+16,Y=7*32+16;assert.deepEqual(frames(48,16).map(v=>v.alpha),[1,1]);
 // Inimigo e projéteis atrás: a peça passa à frente deles, sem perder opacidade.
 s.spritesE=[actor(X,Y-28)];s.spritesTE=[actor(X,Y-40)];let v=frames(300,16);assert.equal(v[0].alpha,1);assert(v[0].over&&!v[1].over);
 s.spritesE=[];s.spritesTE=[];Object.assign(s.pc,{x:X,y:Y+24});assert.equal(frames(300,16)[0].alpha,1,'à frente');assert(!R.status(s).volumes[0].over);
 Object.assign(s.pc,{x:X+36,y:Y-10});assert.equal(frames(300,16)[0].alpha,1,'atrás sem sobreposição');
 // Atrás e coberta: 40% em 100–150 ms, em qualquer taxa de quadros, só nesta coluna.
 for(const step of [4,16,33]){Object.assign(s.pc,{x:X,y:Y+24});frames(400,16);Object.assign(s.pc,{x:X,y:Y-28});v=frames(60,step);assert(v[0].alpha>.4&&v[0].alpha<1,'transição suave '+step);v=frames(90,step);assert(Math.abs(v[0].alpha-.4)<1e-9,'40% '+step);assert.equal(v[1].alpha,1,'somente a coluna que cobre Lyra');}
 // Leituras de pixels só na preparação, uma por tipo de peça.
 const before=reads;frames(320,16);assert.equal(reads,before,'sem leitura por quadro');assert(before<=2);
 const settle=(x,y)=>{Object.assign(s.pc,{x:X,y:Y+60});frames(300,16);Object.assign(s.pc,{x,y});return frames(300,16);};
 // Encostada: a colisão nativa para a 22 px do centro da base. Ao lado, em qualquer altura do contato, nada encobre o corpo.
 for(const side of [-22,22])for(let dy=-22;dy<=22;dy+=2)assert.equal(settle(X+side,Y+dy)[0].alpha,1,`ao lado ${side},${dy}`);
 for(const [x,y] of [[-18,-30],[18,-30],[-22,-60],[22,-60]])assert.equal(settle(X+x,Y+y)[0].alpha,1,`só cabelo ou braço ${x},${y}`);
 // Diagonal: conta quanto do corpo está coberto, não o contato entre os retângulos dos sprites.
 for(const x of [-10,-6,0,6,10])assert(Math.abs(settle(X+x,Y-24)[0].alpha-.4)<1e-9,'atrás, parcial '+x);
 assert.equal(settle(X,Y-86)[0].alpha,1,'acima do topo: só os pés tocam a peça');
 // O topo completo da coluna também conta: com o corpo atrás só dele, ela apaga; logo acima, não.
 assert(Math.abs(settle(X,Y-64)[0].alpha-.4)<1e-9,'atrás do topo');assert.equal(settle(X,Y-72)[0].alpha,1,'quase todo acima do topo');
 // A espada em movimento não faz parte do corpo.
 s.spritesO=[actor(X,Y-20)];assert.equal(settle(X+30,Y-20)[0].alpha,1,'espada sobre a coluna');s.spritesO=[];
 // Limiar com histerese: na borda, oscilar um pixel não pisca.
 const share=x=>(29-16-(x-9))/18;let edge=0;while(share(edge)>=R.fade.enter)edge++;edge--;assert(Math.abs(settle(X+edge,Y-24)[0].alpha-.4)<1e-9,'limiar');
 for(let i=0;i<20;i++){s.pc.x=X+edge+i%2;v=frames(32,16);assert(Math.abs(v[0].alpha-.4)<1e-9,'histerese');}s.pc.x=X+edge+5;assert.equal(frames(160,16)[0].alpha,1);
 // Entre duas colunas próximas (vão de 2 células) nenhuma muda, e atravessar por trás das duas nunca apaga ambas.
 const [A1,B1]=R.current(s).pieces;B1.x=9;B1.left=9*32;B1.right=10*32;const M=X+48;for(let dy=-22;dy<=22;dy+=4)assert.deepEqual(settle(M,Y+dy).map(v=>v.alpha),[1,1],'entre as colunas '+dy);
 Object.assign(s.pc,{x:X-40,y:Y-26});frames(300,16);let both=0,low=[1,1];for(let x=X-40;x<=X+136;x+=135*.016){s.pc.x=x;v=frames(16,16);both+=v[0].alpha<.5&&v[1].alpha<.5;low=low.map((a,i)=>Math.min(a,v[i].alpha));}assert.equal(both,0);assert(low.every(a=>Math.abs(a-.4)<1e-9),'cada uma apaga na sua vez: '+low);
 // Inverter no meio do fade continua do valor atual, sem salto.
 settle(X,Y+24);s.pc.y=Y-24;const mid=frames(48,16)[0].alpha;s.pc.y=Y+24;const back=frames(16,16)[0].alpha;assert(mid>.4&&mid<1&&back>mid&&back-mid<.1,'reversão '+[mid,back]);
 for(const [k,d] of keep)d?Object.defineProperty(root0,k,d):delete root0[k];
}
console.log('OK volumes-runtime');
