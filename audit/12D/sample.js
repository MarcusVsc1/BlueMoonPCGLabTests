'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const Graph = require('../../model/AdventureMapGraph'), phases = require('../../model/AdventurePhases');
const Themes = Object.keys(require('../../model/AdventureThemeProfiles').catalog);
const root = __dirname;
const inc = (hist, key) => { hist[key] = (hist[key] || 0) + 1; };
const round = n => +n.toFixed(4);
function statistics(values) {
    if (!values.length) return null;
    const a = [...values].sort((x,y) => x-y);
    const q = f => round(a[Math.ceil(f*a.length)-1]);
    return {n:a.length, min:round(a[0]), mean:round(a.reduce((s,v)=>s+v,0)/a.length), median:q(.5), p95:q(.95), p99:q(.99), max:round(a.at(-1))};
}
// Exact canonical adjacency code. Only permute within equal degree (and optionally role).
function signature(adj, labels) {
    const keys = adj.map((row,i)=>`${labels?.[i]||''}:${row.reduce((a,b)=>a+b)}`);
    const order = keys.map((_,i)=>i).sort((a,b)=>keys[a].localeCompare(keys[b]));
    let best = Infinity;
    function visit(i, bits) {
        if(i===order.length){best=Math.min(best,bits);return;}
        for(let j=i;j<order.length && keys[order[i]]===keys[order[j]];j++){
            [order[i],order[j]]=[order[j],order[i]];
            let v=bits;
            for(let k=0;k<i;k++)v=2*v+adj[order[i]][order[k]];
            visit(i+1,v);
            [order[i],order[j]]=[order[j],order[i]];
        }
    }
    visit(0,0);return order.map(i=>keys[i]).join('/')+'|'+best;
}
function topology(g, store) {
    const a = g.nodes.map(()=>Array(g.count).fill(0));
    for(const {a:i,b:j} of g.edges){assert(!a[i][j] && i!==j);a[i][j]=a[j][i]=1;}
    const d=a.map((row,i)=>row.map((v,j)=>i===j?0:v?1:Infinity));
    for(let k=0;k<d.length;k++)for(let i=0;i<d.length;i++)for(let j=0;j<d.length;j++)d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
    assert(d.flat().every(Number.isFinite));
    for(const n of g.nodes){
        const [w,h]=n.id===0?[18,12]:n.size==='large'?[30,22]:[20,14];
        const ps=Graph.portals(g,n.id,w,h);
        assert.equal(new Set(ps.map(p=>p.x+','+p.y)).size,ps.length);
        assert.deepEqual(ps.filter(p=>!p.phase).map(p=>p.target),a[n.id].flatMap((v,i)=>v?[i]:[]));
        inc(store.degrees,a[n.id].reduce((x,y)=>x+y));inc(store.roles,n.role);
    }
    inc(store.classes,signature(a));inc(store.roleClasses,signature(a,g.nodes.map(n=>n.role)));
    inc(store.diameter,Math.max(...d.flat()));inc(store.cycles,g.edges.length-g.count+1);
    inc(store.entryExit,d[0][g.exit]);inc(store.branchDepth,Math.max(...d.map(row=>Math.min(...g.spine.map(i=>row[i])))));
    store.maxCloseness.push(Math.max(...d.map(row=>(g.count-1)/row.reduce((s,n)=>s+n))));
}
// Orthogonal grid oracle: unit edge relaxation with a queue of scalar indices.
function distances(m, points) {
    const w=m[0].length, d=new Int16Array(w*m.length).fill(-1), q=[];
    for(const {x,y} of points){assert.equal(m[y][x],0);if(d[y*w+x]<0){d[y*w+x]=0;q.push(y*w+x);}}
    for(let i=0;i<q.length;i++)for(const j of [q[i]+1,q[i]-1,q[i]+w,q[i]-w]){
        if(m[Math.floor(j/w)]?.[j%w]===0 && d[j]===-1){d[j]=d[q[i]]+1;q.push(j);}
    }
    return d;
}
function reverseBits(row,w){let n=0;for(let i=0;i<w;i++)n=2*n+((row>>>i)&1);return n;}
function pop(v){let n=0;while(v){v&=v-1;n++;}return n;}
function transforms(rows,w){const reflected=rows.map(v=>reverseBits(v,w));return [rows,rows.slice().reverse(),reflected,reflected.slice().reverse()];}
function draw(r){return r.mask.map(v=>Array.from({length:r.w},(_,x)=>((v>>>x)&1)?'.':'#').join(''));}
function mix(i){let n=Math.imul(i^(i>>>16),0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return (n^(n>>>16))>>>0;}
const boundaries=['0','1','2','42','2147483647','2147483648','4294967295','4294967296','9007199254740991','00042'];
const seeds=new Set(boundaries), rows=[], extra=[], failures=[], strata={}, species={}, compositions={}, regionDimensions={}, algorithms={};
const topo={degrees:{},roles:{},classes:{},roleClasses:{},cycles:{},entryExit:{},branchDepth:{},diameter:{},maxCloseness:[]};
const startTime=performance.now();
let peakRSS=0, repeats=0;
function audit(seed, i, targeted) {
    const theme=Themes[i%4], difficulty=targeted?5:1+Math.floor(i/4)%5;
    const g=Graph.generate(seed);
    if(!targeted)topology(g,topo);
    const candidates=g.nodes.slice(1).filter(n=>!targeted || n.size==='compact'&&n.role==='optional');
    if(!candidates.length)return;
    const stratum=n=>[theme,difficulty,n.size,n.role].join('/');
    candidates.sort((a,b)=>(strata[stratum(a)]||0)-(strata[stratum(b)]||0));
    const node=candidates[0];if(!targeted)inc(strata,stratum(node));
    const P=phases({active:()=>true,theme:()=>theme,difficulty:()=>difficulty}), s={_bmAdventure:{seed,mapIndex:node.id}};
    const cfg={seed,theme,difficulty,mapIndex:node.id,role:node.role,size:node.size};
    try{
        const t=performance.now(), d=P.current(s), t1=performance.now(), plan=P.placement(s), t2=performance.now(), m=P.matrix(d), w=d.columns;
        const {layers,sources}=P.influence(s), gen=d.generation, q=gen.quality, before=gen.refinement.before;
        const floor=m.flat().filter(v=>v===0).length;
        const portals=d.portals, entry=distances(m,sources.entries), cell=p=>p.y*w+p.x;
        assert.equal(entry.filter(v=>v>=0).length,floor);
        assert(m[0].every(Boolean)&&m.at(-1).every(Boolean)&&m.every(r=>r[0]&&r.at(-1)));
        assert.deepEqual(Array.from(entry,v=>v<0?null:v),layers.entryDistance.flat());
        let route=0,stretch=0;
        for(const p of portals){const field=distances(m,[p]);for(const b of portals){const dist=field[cell(b)];assert(dist>=0);route=Math.max(route,dist);if(dist)stretch=Math.max(stretch,dist/(Math.abs(p.x-b.x)+Math.abs(p.y-b.y)));}}
        const things=[...plan.enemies,...plan.rewards], safety=distances(m,[...portals,{x:Math.floor(d.start.x/32),y:Math.floor(d.start.y/32)}]);
        for(const [j,p] of things.entries()){
            assert(safety[cell(p)]>=4);const field=distances(m,[p]);for(const b of things.slice(j+1))assert(field[cell(b)]>=4);
        }
        const mask=m.map(row=>row.reduce((s,v,x)=>s+(v===0?2**x:0),0));
        let longest=0;
        for(let y=1;y<m.length-1;y++)for(let x=1;x<w-1;x++)if(m[y][x]===0){
            for(const [dx,dy] of [[1,0],[0,1]]){let a=x,b=y,count=0;while(m[b][a]===0 && m[b+dx][a+dy]!==0 && m[b-dx][a-dy]!==0){count++;a+=dx;b+=dy;}longest=Math.max(longest,count);}
        }
        const sum=k=>plan.enemies.reduce((s,v)=>s+v[k],0), b=plan.budget;
        assert.equal(sum('cost'),b.spent);assert.equal(b.planned-b.spent,plan.refusals.reduce((s,r)=>s+(r.cost||0),0));
        const sameSources=JSON.stringify(sources.entries)===JSON.stringify(sources.portals);
        const r={cfg,w,mask,msGeom:t1-t,msPlan:t2-t1,totalMs:t2-t, floor:floor/((w-2)*(m.length-2)),cuts:q.articulationTiles,
            dead:q.deadEnds,square:q.largestOpenSquare,clear3:q.clear3Centers/floor,cycleDensity:q.tileCycleRank/floor,longest,
            route,stretch,regions:gen.regions.length,loops:gen.gateways.length-gen.regions.length+1,repairs:gen.repairs,edits:gen.refinement.edits.length,
            cutReduction:before.articulationTiles-q.articulationTiles,clearGain:q.clear3Centers-before.clear3Centers,routeMetricZero:+(q.entryExitDistance===0),
            sameSources:+sameSources,refusals:plan.refusals.length,minArrival:Math.min(...things.map(p=>safety[cell(p)])),
            count:plan.enemies.length,hp:sum('hp'),xp:sum('xp'),damage:sum('damage'),target:b.target,planned:b.planned,spent:b.spent,
            unplaced:b.unplaced,fallback:plan.decisions.filter(p=>!p.preferred).length};
        (targeted?extra:rows).push(r);
        if(!targeted){
            for(const v of gen.regions){const [x,y,a,b]=v.bounds;inc(regionDimensions,`${a-x+1}x${b-y+1}`);inc(algorithms,`${theme}/${node.size}/${v.algorithm}`);}
            for(const p of plan.enemies)inc(species,`${difficulty}/${p.kind}`);
            inc(compositions,`${difficulty}/${plan.enemies.map(p=>p.kind).join('+')}`);
            if(i%25===0){
                const other=phases({active:()=>true,theme:()=>theme,difficulty:()=>difficulty});
                const s2={_bmAdventure:{seed,mapIndex:g.count-1}};other.placement(s2);s2._bmAdventure.mapIndex=node.id;
                other.influence(s2);assert.deepEqual(other.current(s2),d);assert.deepEqual(other.placement(s2),plan);
                const diff=phases({active:()=>true,theme:()=>theme,difficulty:()=>difficulty%5+1});assert.deepEqual(diff.current(s),d);repeats++;
            }
        }
    }catch(err){failures.push({...cfg,error:err.stack});}
    peakRSS=Math.max(peakRSS,process.memoryUsage().rss);
}
let cursor=1;while(seeds.size<1000)seeds.add(String(mix(cursor++)));
[...seeds].forEach((seed,i)=>audit(seed,i,false));
for(let i=0;extra.length<120 && i<1000;i++){const seed=String(mix(cursor++));if(!seeds.has(seed))audit(seed,i,true);}
const metrics=Object.keys(rows[0]).filter(k=>typeof rows[0][k]==='number'&&k!=='w');
const summary=(rs,keys=metrics)=>Object.fromEntries(keys.map(k=>[k,statistics(rs.map(r=>r[k]))]));
const grouped=(key,fields)=>Object.fromEntries([...new Set(rows.map(r=>r.cfg[key]))].map(v=>[v,summary(rows.filter(r=>r.cfg[key]===v),fields)]));
let nearest=null,compared=0;
for(const [i,r] of rows.entries()){
    const forms=transforms(r.mask,r.w);
    for(const s of rows.slice(0,i)){
        if(s.cfg.size!==r.cfg.size||s.cfg.role!==r.cfg.role||r.route!==s.route||s.regions!==r.regions)continue;
        compared++;
        for(const [orientation,mask] of forms.entries()){
            const h=mask.reduce((n,v,y)=>n+pop(v^s.mask[y]),0), ratio=h/((r.w-2)*(mask.length-2));
            if(h>0 && (!nearest||ratio<nearest.ratio))nearest={ratio,tiles:h,orientation,a:r,b:s};
        }
    }
}
const features=['floor','clear3','square','cuts','dead','cycleDensity','longest','loops','regions'];
// Hold out every fifth block of four, so all four profiles occur in both splits.
const confusion={};let correct=0,tested=0;
for(const size of ['large','compact']){
    const train=rows.filter((r,i)=>r.cfg.size===size&&Math.floor(i/4)%5!==0);
    const mean=(rs,k)=>rs.reduce((s,r)=>s+r[k],0)/rs.length;
    const sd=features.map(k=>Math.sqrt(train.reduce((s,r)=>s+(r[k]-mean(train,k))**2,0)/train.length)||1);
    const centroids=Themes.map(t=>features.map(k=>mean(train.filter(r=>r.cfg.theme===t),k)));
    for(const r of rows.filter((r,i)=>r.cfg.size===size&&Math.floor(i/4)%5===0)){
        const ds=centroids.map(c=>c.reduce((s,v,j)=>s+((r[features[j]]-v)/sd[j])**2,0));
        const guess=Themes[ds.indexOf(Math.min(...ds))];inc(confusion,`${r.cfg.theme}/${guess}`);correct+=Number(guess===r.cfg.theme);tested++;
    }
}
const critical=Object.fromEntries(metrics.filter(k=>!['sameSources','routeMetricZero'].includes(k)).map(k=>{
    const sorted=[...rows,...extra].sort((a,b)=>a[k]-b[k]);const brief=r=>({...r.cfg,value:round(r[k])});
    return [k,{min:brief(sorted[0]),max:brief(sorted.at(-1))}];
}));
const write=(name,obj)=>fs.writeFileSync(path.join(root,name),JSON.stringify(obj,null,2)+'\n');
write('SEEDS_CRITICAS.json',{indexBase:0,algorithm:'multiregion-refined',metricExtremes:critical,failures,
    similar:{differentInteriorFraction:nearest.ratio,tiles:nearest.tiles,orientation:nearest.orientation,compared,first:nearest.a.cfg,second:nearest.b.cfg,
        regionCount:nearest.a.regions,portalDiameter:nearest.a.route,asciiFirst:draw(nearest.a),asciiSecond:draw(nearest.b)}});
topo.maxCloseness=statistics(topo.maxCloseness);
const classes=Object.entries(topo.classes).sort((a,b)=>b[1]-a[1]);
const roleClasses=Object.values(topo.roleClasses);delete topo.classes;delete topo.roleClasses;
write('RESULTADOS_AUDITORIA.json',{commit:require('node:child_process').execSync('git rev-parse HEAD',{cwd:root}).toString().trim(),node:process.version,
    sampling:{mainSeeds:seeds.size,mainMaps:rows.length,extraMaps:extra.length,pairedReplays:repeats,boundaries,strata},
    failures,topology:{...topo,exactClasses:classes.length,roleClasses:roleClasses.length,mostFrequent:classes.slice(0,5)},
    metrics:summary(rows),targeted:summary(extra,['refusals','unplaced','fallback','clear3','cuts','spent']),
    byTheme:grouped('theme',features),bySize:grouped('size',features),byDifficulty:grouped('difficulty',['count','hp','damage','xp','spent','target','unplaced']),
    regionDimensions,algorithms,species,compositions,themeClassifier:{features,tested,correct,confusion},
    durationSeconds:round((performance.now()-startTime)/1000),peakSampledProcessRSSBytes:peakRSS});
console.log({maps:rows.length,extra:extra.length,failures:failures.length});
