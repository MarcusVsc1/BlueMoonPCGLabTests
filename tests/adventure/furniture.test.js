'use strict';
// Decoração da Fortaleza 2 — salão do trono e biblioteca: recortes, regras de lugar, um trono por fase, Sync/Worker, colisão e oclusão.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),zlib=require('node:zlib'),root=path.resolve(__dirname,'../..');
const {createLoader}=require('../core/game-loader'),load=createLoader(root,{preparation:'current'});
const D=require('../../model/AdventureDecorationPlan'),A=require('../../model/AdventureArchitecture'),C=require('../../model/AdventureDecorationCatalog'),V=require('../../model/AdventureVolumePlan');
const plain=o=>JSON.parse(JSON.stringify(o)),theme=C.get(C.FIRST),K=D.prepare(theme),art=id=>K.volume.get(id).layers[0].rect;

{ // Recortes: medidos nos pixels da folha original.
 const p=fs.readFileSync(path.join(root,theme.sheets.furniture.src)),w=p.readUInt32BE(16),h=p.readUInt32BE(20),idat=[];assert.deepEqual([w,h,p[24],p[25],p[28]],[768,768,8,6,0]);
 for(let i=8;i<p.length;){const n=p.readUInt32BE(i);if(p.toString('latin1',i+4,i+8)==='IDAT')idat.push(p.subarray(i+8,i+8+n));i+=n+12;}
 const raw=zlib.inflateSync(Buffer.concat(idat)),S=w*4,px=Buffer.alloc(S*h);
 for(let y=0;y<h;y++){const f=raw[y*(S+1)];for(let x=0;x<S;x++){const a=x>3?px[y*S+x-4]:0,b=y?px[(y-1)*S+x]:0,c=x>3&&y?px[(y-1)*S+x-4]:0,q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c);px[y*S+x]=raw[y*(S+1)+1+x]+[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][f];}}
 const alpha=(x,y)=>px[(y*w+x)*4+3],column=(x,y,n)=>Math.max(...Array.from({length:n},(_,i)=>alpha(x,y+i))),line=(x,y,n)=>Math.max(...Array.from({length:n},(_,i)=>alpha(x+i,y)));
 const [x,y,tw,th]=art('throne');assert.equal(column(x,y,th),0);assert.equal(column(x+tw-1,y,th),0);assert.equal(line(x,y,tw),0,'nada acima');assert(line(x,y+1,tw)>200);
 let l=w,r=0;for(let j=y;j<y+th;j++)for(let i=x;i<x+tw;i++)if(alpha(i,j)>200){l=Math.min(l,i);r=Math.max(r,i);}assert(Math.abs((l+r+1)/2-(x+tw/2))<=1,'trono centrado');assert((r-l+1)*2/3<=64,'cabe nas duas células da base');
 for(const id of ['books-narrow','books-wide']){const [a,b,n,m]=art(id);assert.equal(n,48*(K.volume.get(id).cells||1));assert.equal(m,96);for(const i of [a,a+n-1])for(let j=b;j<b+m-6;j++)assert.equal(alpha(i,j),255,'móveis vizinhos sem fresta');}
}
function enter(seed,geometry,query=''){const c=load(seed,12,false,`bmAdventurePlanning=sync&bmAdventureIntro=0&bmAdventureTheme=${geometry}${query}`);let pkg,cfg;const M=c.BMAdventurePhaseMaterialization;c.BMAdventurePhaseMaterialization={...M,prepareLocal:(p,f,...a)=>{pkg=p;cfg=f;return M.prepareLocal(p,f,...a);}};c.BMAdventureMode.start(c.cena1);for(let i=0;i<3;i++)c.cena1.passo(1/60);c.BMTestEnterDungeon(c.cena1);return {c,pkg,cfg};}
const seen={throne:0,library:0,geometries:new Set()};
for(const [seed,geometry] of [[4,'fortaleza'],[41,'ruinas'],[15,'cavernas'],[38,'santuario'],[28,'fortaleza']]){
 const on=enter(seed,geometry),off=enter(seed,geometry,'&bmAdventureDecoration=0'),{volumes,...core}=on.pkg,label=geometry+' '+seed;
 assert.deepEqual(plain(core),plain(off.pkg),label+': plano funcional intacto');assert.equal(off.pkg.volumes,undefined);
 assert.deepEqual(plain(V.append(core,on.cfg).volumes),plain(volumes),label+': repetível');assert(on.c.BMAdventurePlanningProtocol.validatePackage(on.pkg,on.cfg,0));
 assert(volumes.maps.flatMap(m=>m.items).filter(i=>i.element==='throne').length<=1,label+': um trono por fase');
 for(const v of volumes.maps){const map=core.maps.find(m=>m.mapId===v.mapId),raw=on.c.BMAdventureLavaPhasePlan&&core.environment?on.c.BMAdventureLavaPhasePlan.overlay(map.matrix.map(r=>[...r]),core.environment,v.mapId):map.matrix,free=(x,y)=>raw[y]?.[x]===0,where=label+' mapa '+(v.mapId+1);
  assert(v.regions.filter(r=>r.volumes&&r.kind==='library').length<=1);
  v.regions.forEach((r,i)=>{const items=v.items.filter(p=>p.region===i);
   if(r.kind==='throne'){seen.throne++;seen.geometries.add(geometry);const t=items.find(p=>p.element==='throne'),others=items.filter(p=>p!==t);assert.equal(t.w,2);
    // De costas para a parede (ou uma célula à frente dela), nave livre e tudo espelhado no eixo.
    assert([1,2].some(n=>raw[t.y-n]?.[t.x]===6&&raw[t.y-n]?.[t.x+1]===6),where);for(let n=1;n<=3;n++)for(let x=t.x;x<t.x+2;x++)assert(free(x,t.y+n),where+': livre à frente');
    for(const p of others)assert(others.some(q=>q.y===p.y&&q.x===2*t.x+1-p.x),where+': simetria');if(r.floor){assert.equal(r.floor.type,'runner');assert(r.floor.cells.includes((t.y+1)*raw[0].length+t.x));}}
   if(r.kind==='library'){seen.library++;seen.geometries.add(geometry);const shelves=items.filter(p=>p.element.startsWith('books')).sort((a,b)=>a.x-b.x),cells=shelves.flatMap(D.footprint);assert(cells.length>=3,where+': nunca uma estante sozinha');
    for(const p of cells){assert.equal(raw[p.y-1][p.x],6,where+': encostada na parede');for(let n=1;n<=3;n++)assert(free(p.x,p.y+n),where+': circulação à frente');}
    shelves.forEach((p,j)=>{const q=shelves[j+1];if(q&&q.x===p.x+(p.w||1))assert.notEqual(p.element,q.element,where+': alternância');});}});}
}
assert(seen.throne>=4&&seen.library>=3&&seen.geometries.size===4,JSON.stringify([seen.throne,seen.library,[...seen.geometries]]));

{ // No jogo: base sólida para Lyra, inimigos e projéteis; transparência só com Lyra atrás.
 const {c,pkg}=enter(41,'ruinas'),s=c.cena1,at=pkg.volumes.maps.find(m=>m.items.some(p=>p.element==='throne')),t=at.items.find(p=>p.element==='throne'),R=c.BMAdventureDecorationRuntime;
 const g=c.BMAdventurePhases.status(s).graph,link=new Map();for(const e of g.edges){const [a,b]=Array.isArray(e)?e:[e.from??e.a,e.to??e.b];for(const [p,q] of [[a,b],[b,a]])(link.get(p)??link.set(p,[]).get(p)).push(q);}
 const prev=new Map([[0,null]]),q=[0];for(const v of q)for(const w of link.get(v)||[])if(!prev.has(w)){prev.set(w,v);q.push(w);}const route=[];for(let v=at.mapId;v;v=prev.get(v))route.unshift(v);
 for(const to of route){for(const p of c.BMAdventurePhases.status(s).portals)c.BMAdventurePhases.setPortalRequirement(s,p.target,'x',true);s.spritesE.length=0;s.estagio.sprites=s.estagio.sprites.filter(e=>e.props?.tipo!=='npc');s.spriteCounter=s.estagio.sprites.length;s.pc.x=s.pc.y=0;c.BMAdventureMode.stepPhase(s);const p=c.BMAdventurePhases.status(s).portals.find(p=>p.target===to);Object.assign(s.pc,{x:p.x,y:p.y});assert(c.BMAdventureMode.stepPhase(s));for(let i=0;i<100&&c.BMAdventureMode.transitionActive(s);i++)c.BMAdventureMode.tickTransition(s,1/60);}
 assert.equal(s._bmAdventure.mapIndex,at.mapId);s.spritesE.length=0;
 for(const x of [t.x,t.x+1])assert.equal(s.map.cells[x][t.y].tipo,A.BASE);const nav=c.BMAdventurePhases.navigation(s).matrix;for(const x of [t.x,t.x+1])assert.notEqual(nav[t.y][x],0);assert.equal(nav[t.y+1][t.x],0);
 const e=R.current(s),piece=e.pieces.find(p=>p.element.id==='throne');assert.deepEqual([piece.left,piece.right,piece.bottom],[t.x*32,(t.x+2)*32,(t.y+1)*32]);
}
console.log('OK furniture',JSON.stringify({throne:seen.throne,library:seen.library,geometries:[...seen.geometries]}));
