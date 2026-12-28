'use strict';
// 15H.2.2: variable walkable width of the directed Adventure abyss, judged at Lyra's feet.
const assert=require('node:assert/strict'),vm=require('node:vm');
require('../../model/AdventureAbyssSurface');
const Surface=globalThis.BMAdventureAbyssSurface;
const corner=require('./abyss-corner.test.js'),passage=require('./abyss-passage.test.js');
const WIDTHS=[32,28,24,20];
const url=(mode,band,width,extra='')=>`bmAdventurePlanning=sync&bmAdventureAbyss=${mode}`+(band?`&bmAdventureAbyssLevel=${band}`:'')+(width?`&bmAdventureAbyssWidth=${width}`:'')+extra;
// 15I.2B redraw: follower seeds keep the band; none ends climbing to the chest, where contact stops her at 24 px, short of the 22 px aimed.
const SEEDS=[['1',5,1],['1',33,1],['1',3,2],['1',8,2],['1',7,2],['passage',25,1],['passage',45,1],['passage',36,2],['passage',9,2],['passage',117,2],['passage',277,2]];
const family=mode=>mode==='passage'?'abyss-passage':'abyss';
const open=(seed,search)=>{const g=corner.start(seed,search);return {...g,entry:g.pkg.puzzles.registry.entries.find(e=>e.family.startsWith('abyss'))};};

// ---- surface geometry ----
assert.deepEqual(Surface.reference,{x:0,y:6});
assert.throws(()=>Surface.create({rect:{x:0,y:0,w:1,h:1},matrix:[[0]],width:30}),/Largura/);
for(const width of WIDTHS){
    // One floor cell at (1,1) surrounded by pits, plus a diagonal floor cell at (2,2).
    const matrix=[[6,6,6,6],[6,0,6,6],[6,6,0,6],[6,6,6,6]],s=Surface.create({rect:{x:0,y:0,w:4,h:4},matrix,width}),m=(32-width)/2;
    assert.equal(s.inset,m);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const at=d=>s.unsafe(48+dx*d,48+dy*d);
        assert(!at(width/2-.51),width+': inside');assert(at(width/2+.51),width+': outside');
    }
    assert(s.unsafe(63.9,63.9)===m>0&&s.unsafe(64.1,63.9)&&s.unsafe(63.9,64.1),'diagonal cells never join');
    assert(!s.unsafe(-10,-10),'outside the room zone is not judged here');
}

// ---- drawing: rock and floor never stray more than 2px from the surface (art stand-in: ragged edge 6px into the pit) ----
{
    const solidTile=paint=>{const data=new Uint8ClampedArray(32*32*4);for(let y=0;y<32;y++)for(let x=0;x<32;x++)data.set(paint(x,y),(y*32+x)*4);return {width:32,data};};
    const floorArt=solidTile(()=>[0,255,0,255]);
    const clear={1:(x,y)=>y<6,4:(x,y)=>y>25,8:x=>x<6,2:x=>x>25}; // keyed by the side the ground is on
    const art=(ctx,img,mask)=>solidTile((x,y)=>[1,2,4,8].some(b=>255&~mask&b&&clear[b](x,y))?[0,0,0,0]:[200,0,0,255]);
    const canvas=()=>{const c={data:null};const ctx={canvas:c,clearRect(){},fillRect(){},drawImage(src){c.data=src.data;},getImageData:()=>({data:c.data.slice()}),
        createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image){c.data=image.data;}};c.getContext=()=>ctx;return c;};
    // Staircase, hairpin, straight and a dead end.
    const cells=['1,1','2,1','2,2','3,2','3,3','4,3','5,3','5,2','5,1','6,1','7,1','7,2','7,3','7,4'],rect={x:0,y:0,w:9,h:6};
    const matrix=Array.from({length:6},(_,y)=>Array.from({length:9},(_,x)=>cells.includes(x+','+y)?0:6));
    for(const width of WIDTHS){
        const surface=Surface.create({rect,matrix,width}),screen=canvas(),doc={createElement:canvas};
        screen.ownerDocument=doc;let layer=null;
        surface.draw({canvas:screen,drawImage(src){layer=src.data;}},floorArt,art,0,0,0,0,32);
        const W=rect.w*32,H=rect.h*32,safe=(x,y)=>!surface.unsafe(x+.5,y+.5);
        const near=(x,y,want)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(safe(x+dx,y+dy)===want)return true;return false;};
        let bites=0,spills=0;
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
            const i=(y*W+x)*4,rock=layer[i]===200&&layer[i+1]===0,ground=layer[i]===0&&layer[i+1]===255;
            if(safe(x,y)&&!ground){bites++;assert(near(x,y,false),`${width}px: rock deep inside the surface at ${x},${y}`);}
            if(!safe(x,y)&&ground){spills++;assert(near(x,y,true),`${width}px: floor far out over the void at ${x},${y}`);}
            if(!safe(x,y)&&!ground&&!rock)assert(layer[i]===0&&layer[i+2]===0,'only art, black or shaded floor over the void');
        }
        assert(bites>0,width+'px: the edge is not a straight cut');
    }
}

// ---- same phase whatever the width; defaults; untouched without the experimental parameters ----
const strip=pkg=>JSON.stringify(pkg,(k,v)=>k==='surfaceWidth'?undefined:v);
for(const [mode,seed,band] of [['1',7,2],['passage',45,1],['1',33,0]]){
    const packs=WIDTHS.map(width=>open(seed,url(mode,band,width)));
    packs.forEach((g,i)=>{assert.equal(g.cfg.abyssWidth,WIDTHS[i]);assert.equal(g.entry.plan.surfaceWidth,WIDTHS[i]);
        assert.equal(strip(g.pkg),strip(packs[0].pkg),`seed ${seed}: width changes nothing else`);
        assert(g.c.BMAdventurePlanningProtocol.validatePackage(g.pkg,g.cfg,0));});
    if(band){const def=open(seed,url(mode,band));assert.equal(def.entry.plan.surfaceWidth,{1:32,2:24}[band]);
        assert.equal(JSON.stringify(open(seed,url(mode,band,null,'&bmAdventureAbyssDebug=1')).pkg),JSON.stringify(def.pkg),'debug changes nothing');
        const wrong=JSON.parse(JSON.stringify(def.pkg)),e=wrong.puzzles.registry.entries.find(v=>v.family===family(mode));e.plan.surfaceWidth=28;
        wrong.maps.find(v=>v.mapId===e.mapId).descriptor.abyssGeometry=e.plan;assert.throws(()=>def.c.BMAdventurePlanningProtocol.validatePackage(wrong,def.cfg,0),/abyss surface/);
    }else{const legacy=open(seed,url(mode,0));assert(!('abyssWidth' in legacy.cfg)&&!('surfaceWidth' in legacy.entry.plan));
        assert.equal(JSON.stringify(legacy.pkg),strip(packs[0].pkg),'legacy directed package keeps its shape');}
}
const natural=open(3,'bmAdventurePlanning=sync'),ignored=open(3,'bmAdventurePlanning=sync&bmAdventureAbyssWidth=20&bmAdventureAbyssDebug=1');
assert.equal(JSON.stringify(ignored.pkg),JSON.stringify(natural.pkg),'no effect without a directed abyss');
assert.equal(natural.entry.plan.surfaceWidth,{1:32,2:24}[natural.entry.level],'natural width follows the level (15H.5)');
assert.throws(()=>open(3,url('1',0,30)),/32, 28, 24 ou 20/);
assert.throws(()=>open(3,url('1',0,0,'&bmAdventureAbyssDebug=2')),/Diagnostico/);

// ---- real engine: walk to the abyss map and drive Lyra with the direction commands ----
function enter(seed,search){
    const g=open(seed,search);Object.assign(g.c,{assert,pkg:g.pkg,entry:g.entry});
    vm.runInContext(`(()=>{
        const C=CollisionSystem,M=BMAdventureMode,hostiles=()=>[...new Set([...s.spritesE,...s.estagio.sprites])].filter(e=>BMAdventureMapContracts.hostile(e)&&!s.toRemove.includes(e));
        const release=()=>['esquerda','direita','cima','baixo'].forEach(k=>input.comandos[k].valor=0);
        const from=s._bmAdventure.mapIndex,prev=new Map([[from,null]]),queue=[from];
        for(const n of queue)for(const e of pkg.graph.edges){const o=e.a===n?e.b:e.b===n?e.a:null;if(o!==null&&!prev.has(o)){prev.set(o,n);queue.push(o);}}
        const route=[];for(let n=entry.mapId;n!==from;n=prev.get(n))route.unshift(n);
        for(const target of route){
            for(const e of hostiles())e.vidas=0;s.removeSprites();
            const ports=M.phaseStatus(s).portals,portal=ports.find(q=>q.target===target);
            const far=(i,j)=>s.map.cells[i][j].tipo===0&&ports.every(q=>Math.hypot(q.x-(i+.5)*32,q.y-(j+.5)*32)>32);
            const x=s.map.cells.findIndex((col,i)=>col.some((_,j)=>far(i,j))),y=s.map.cells[x].findIndex((_,j)=>far(x,j));
            s.pc.x=(x+.5)*32;s.pc.y=(y+.5)*32;C.sync(s.pc,s.map);M.stepPhase(s);
            Object.assign(s.pc,{x:portal.x,y:portal.y});C.sync(s.pc,s.map);assert(M.stepPhase(s),'portal');for(let i=0;i<200&&M.transitionActive(s);i++)M.tickTransition(s,1/60);
        }
        release();for(const e of hostiles())e.vidas=0;s.removeSprites();
        const frame=dt=>{s.pc.imune=9;s.passo(dt);};
        globalThis.hold=(dx,dy)=>{release();if(dx>0)input.comandos.direita.valor=1;if(dx<0)input.comandos.esquerda.valor=1;if(dy>0)input.comandos.baixo.valor=1;if(dy<0)input.comandos.cima.valor=1;};
        // Feet coordinates throughout.
        globalThis.place=(x,y)=>{release();s.pc.x=x;s.pc.y=y-6;s.pc.vx=s.pc.vy=0;C.sync(s.pc,s.map);frame(1/60);};
        globalThis.feet=()=>({x:s.pc.x,y:s.pc.y+6});
        globalThis.step=(dt=1/60)=>frame(dt);
        globalThis.recover=()=>{release();for(let i=0;i<120&&BMAbyss.isFalling(s.pc);i++){s.pc.vidas=s.pc.maxVidas;s.passo(1/30);}s.pc.vidas=s.pc.maxVidas;};
        globalThis.walk=(tx,ty,dt)=>{const stride=BMAdventureCombat.speed(s,s.pc.standardSpd)*dt,tol=Math.max(1,stride*.75);
            for(let i=0;i<900;i++){const f=feet(),dx=tx-f.x,dy=ty-f.y;
                if(Math.abs(dx)<=tol&&Math.abs(dy)<=tol){release();return true;}
                hold(Math.abs(dx)>tol?Math.sign(dx):0,Math.abs(dy)>tol?Math.sign(dy):0);frame(dt);if(BMAbyss.isFalling(s.pc))return false;}
            return false;};
    })()`,g.c);
    return g;
}

// Crossing each limit, on a controlled shape mounted over the room: threshold, fixed foot point, safe return.
{
    // 15I.2B: seed 7 now has its own chest beside this mounted shape; seed 3 keeps it away.
    const g=enter(3,url('1',2,24)),c=g.c,run=code=>vm.runInContext(code,c),r=g.entry.plan.rect;
    const mount=(cells,width)=>{
        const set=new Set(cells.map(q=>(r.x+q[0])+','+(r.y+q[1]))),matrix=g.entry.plan.matrix.map(row=>[...row]);
        for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++){const pit=!set.has(x+','+y);matrix[y][x]=pit?6:0;
            run(`{const t=s.map.cells[${x}][${y}];t.tipo=${pit?8:0};t.fallPit=${pit};t.bmAbyssTerrain='${pit?'pit':'floor'}';}`);}
        c.__matrix=JSON.stringify(matrix);
        run(`BMAbyss.setSurface(s.map,BMAdventureAbyssSurface.create({rect:${JSON.stringify(r)},matrix:JSON.parse(__matrix),width:${width}}))`);
    };
    const cx=(r.x+2.5)*32,cy=(r.y+2.5)*32;
    for(const width of WIDTHS)for(const speed of [135,194.4])for(const dt of [1/60,1/30]){
        run(`s.pc.standardSpd=${speed}`);mount([[2,2]],width);
        for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            const label=`${width}px ${speed}px/s dt ${dt.toFixed(3)} dir ${dx},${dy}`;
            c.recover();c.place(cx,cy);c.hold(dx,dy);let last;
            for(let i=0;i<60&&!run('BMAbyss.isFalling(s.pc)');i++){last=c.feet();c.step(dt);}
            assert(run('BMAbyss.isFalling(s.pc)'),label+': falls');
            const out=(last.x-cx)*dx+(last.y-cy)*dy;
            assert(out<width/2+.01&&out>width/2-speed*dt-.01,label+': threshold '+out);
            const hp=run('s.pc.vidas');for(let i=0;i<60&&run('BMAbyss.isFalling(s.pc)');i++)c.step(1/30);
            assert.equal(hp-run('s.pc.vidas'),run('Math.round(s.pc.maxVidas*.1)'),label+': 10% of max HP');
            // The command is still held: blocked, no second fall, and the return is inside the same cell, not ahead.
            for(let i=0;i<60;i++)c.step(dt);
            assert(!run('BMAbyss.isFalling(s.pc)'),label+': no chained fall');
            const back=c.feet();assert((back.x-cx)*dx+(back.y-cy)*dy<=out+.01&&Math.abs(back.x-cx)<=16&&Math.abs(back.y-cy)<=16,label+': return '+JSON.stringify(back));
            run('s.pc.vidas=s.pc.maxVidas');
        }
        // Cells touching only by a corner are never joined, even with long frames.
        mount([[1,1],[2,2]],width);c.recover();c.place((r.x+1.5)*32,(r.y+1.5)*32);c.hold(1,1);
        for(let i=0;i<30&&!run('BMAbyss.isFalling(s.pc)');i++)c.step(dt);
        assert(run('BMAbyss.isFalling(s.pc)'),`${width}px ${speed}: diagonal contact`);
    }
}

// Feet on the north edge of the path put Lyra's centre over the void: pursuit and coins still use her path cell.
{
    const g=enter(7,url('1',2,32)),c=g.c,run=code=>vm.runInContext(code,c),p=g.entry.plan;
    const set=new Set(p.route.map(q=>q.x+','+q.y));
    const q=p.route.find((v,i)=>i>0&&i<p.route.length-1&&!set.has(v.x+','+(v.y-1)));
    c.place((q.x+.5)*32,q.y*32+1);
    assert.equal(run('Math.floor(s.pc.y/32)'),q.y-1,'centre over the pit');
    assert(!run('BMAbyss.isFalling(s.pc)'),'feet on the path');
    assert.deepEqual({...run('BMAbyss.standingCell(s.pc,s.map)')},{x:q.x,y:q.y});
    const coins=run(`BMAdventureMoney.drop(s,30,{x:s.pc.x,y:s.pc.y})`);
    assert(coins.length,'coins dropped');
    for(const coin of coins)assert(set.has(Math.floor(coin.x/32)+','+Math.floor(coin.y/32)),'coin over the path');
}

// Real routes, both ways. The follower aims the feet at cell centres, holding two keys over staircases.
function waypoints(cells){
    const d=cells.slice(1).map((b,i)=>[b.x-cells[i].x,b.y-cells[i].y]),eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
    const centre=q=>[(q.x+.5)*32,(q.y+.5)*32],mid=i=>[(cells[i].x+cells[i+1].x+1)*16,(cells[i].y+cells[i+1].y+1)*16],out=[centre(cells[0])];
    for(let i=0;i<d.length;){
        let k=i;while(k+1<d.length&&!eq(d[k+1],d[k])&&(k===i||eq(d[k+1],d[k-1])))k++;
        if(k-i>=2){out.push(mid(i),mid(k),centre(cells[k+1]));i=k+1;continue;}
        out.push(centre(cells[i+1]));i++;
    }
    return out;
}
const failures=[];
for(const [mode,seed,band] of SEEDS){
    const g=enter(seed,url(mode,band,32)),c=g.c,run=code=>vm.runInContext(code,c),p=g.entry.plan,legs=waypoints(p.route);
    if(mode==='1'){const a=legs.at(-2),b=legs.at(-1),d=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(0,d-22)/d;legs[legs.length-1]=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];} // the chest
    for(const width of WIDTHS){
        run(`BMAbyss.setSurface(s.map,BMAdventureAbyssSurface.create({rect:${JSON.stringify(p.rect)},matrix:entry.plan.matrix,width:${width},goal:${mode==='1'?JSON.stringify(p.goal):null}}))`);
        for(const [speed,dt] of [[135,1/60],[135,1/30],[194.4,1/60],[194.4,1/30]]){
            run(`s.pc.standardSpd=${speed}`);
            for(const [way,path] of [['ida',legs],['volta',[...legs].reverse()]]){
                c.recover();c.place(...path[0]);
                const ok=path.slice(1).every(q=>c.walk(q[0],q[1],dt));
                // The follower is exact only at natural speed and 60 FPS; elsewhere its misses are reported, not judged.
                if(!ok){failures.push(`${family(mode)} ${seed} ${width}px ${speed}@${Math.round(1/dt)} ${way}`);assert(!(speed===135&&dt===1/60),failures.at(-1));}
            }
        }
    }
}
console.log('follower misses outside 135px/s at 60 FPS:',failures.length?failures.join('; '):'none');

// ---- the existing play flows at each width: falls, speed, sword on the chest, rewards, refusal, revisit, sync/Worker ----
// Seeds by reward: 6 equipment, 14 potion, 57 money, 5 key, 24 lava boots, 3 skill (15I.2B redraw).
for(const width of WIDTHS){
    const rewards=[];
    for(const seed of [6,14,57,5,24,3]){const out=corner.play(seed,url('1',0,width));assert(out&&out.chest,`seed ${seed} ${width}px: chest`);rewards.push(out.reward+(out.functional?'/'+out.functional:''));}
    for(const seed of [1,9])assert(passage.play(seed,url('passage',0,width)),`seed ${seed} ${width}px: passage`);
    console.log(width+'px',rewards.join(' '));
}
console.log('abyss surface: ok');
