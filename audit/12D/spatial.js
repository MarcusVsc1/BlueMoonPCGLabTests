'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const factory=require('../../model/AdventurePhases'),T=require('../../model/AdventureThemeProfiles'),B=require('../../model/AdventureEnemyBudget');
const I=require('../../model/AdventureInfluence'),C=require('../../model/AdventureContentPlacement');
const hist={},positions={},groups={compact:[],large:[]};
let selections=0,jitterChanged=0,bonusSum=0,enemyHeatZero=0,enemyDecisions=0;
const sum=(r,key)=>(r[key]||0);
for(let seed=0;seed<128;seed++)for(const theme of Object.keys(T.catalog)){
    const P=factory({active:()=>true,theme:()=>theme,difficulty:()=>1+seed%5}),s={_bmAdventure:{seed,mapIndex:1}};
    const d=P.current(s),p=P.placement(s),{sources,layers}=P.influence(s),m=P.matrix(d),q=d.generation.quality;
    const w=d.columns,h=d.lines,tiles=m.flat(),floor=tiles.filter(v=>!v).length;
    const feature=[floor/((w-2)*(h-2)),q.articulationTiles/floor,q.clear3Centers/floor,q.deadEnds/floor,q.largestOpenSquare,d.generation.gateways.length-d.generation.regions.length+1];
    // Fraction of interior floor in each quadrant; preserve orientation of portals.
    for(const top of [true,false])for(const left of [true,false]){
        let n=0,a=0;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)if((y<h/2)===top&&(x<w/2)===left){a++;if(!m[y][x])n++;}
        feature.push(n/a);
    }
    groups[w===20?'compact':'large'].push({theme,feature});
    const start={x:Math.floor(d.start.x/32),y:Math.floor(d.start.y/32)},anchors=[...sources.portals,start];
    const arrival=I.distance(m,anchors),enemies=[],rewards=[];
    for(const pick of p.decisions){
        const occupied=[...enemies,...rewards],space=I.distance(m,occupied),dynamic=I.content(m,{enemies,treasures:rewards});
        const r=positions[pick.kind]??={n:0,clearance:0,arrival:0,first:0};
        r.n++;r.clearance+=pick.clearance;r.arrival+=pick.arrivalDistance;r.first+=+(occupied.length===0);
        const fields={...layers,...dynamic},terms=Object.entries(C.recipes[pick.kind]);let best=-Infinity;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            if(m[y][x]||arrival[y][x]<4||(pick.preferred>0&&layers.clearance[y][x]<2))continue;
            if(space[y][x]!==null&&space[y][x]<4)continue;
            if([...anchors,...occupied].some(v=>Math.abs(v.x-x)+Math.abs(v.y-y)<3))continue;
            best=Math.max(best,terms.reduce((s,[key,weight])=>s+fields[key][y][x]*weight,0));
        }
        assert(best>=pick.score-1e-8);if(best-pick.score>1e-8)jitterChanged++;bonusSum+=best-pick.score;selections++;
        if(pick.kind!=='recovery'){enemyDecisions++;enemyHeatZero+=+(dynamic.enemy[pick.y][pick.x]===0);enemies.push(pick);}else rewards.push(pick);
    }
}
// Deterministic k-means, farthest-first starts; profiles not used until after fitting.
for(const [size,rs] of Object.entries(groups)){
    const mean=rs[0].feature.map((_,j)=>rs.reduce((s,r)=>s+r.feature[j],0)/rs.length);
    const sd=mean.map((m,j)=>Math.sqrt(rs.reduce((s,r)=>s+(r.feature[j]-m)**2,0)/rs.length)||1);
    const xs=rs.map(r=>r.feature.map((v,j)=>(v-mean[j])/sd[j]));
    const dist=(a,b)=>a.reduce((s,v,j)=>s+(v-b[j])**2,0);
    let centers=[xs[0]],labels=[];
    while(centers.length<4){const ds=xs.map(x=>Math.min(...centers.map(c=>dist(x,c))));centers.push(xs[ds.indexOf(Math.max(...ds))]);}
    for(let i=0;i<50;i++){
        const next=xs.map(x=>{const ds=centers.map(c=>dist(x,c));return ds.indexOf(Math.min(...ds));});
        if(next.every((v,j)=>v===labels[j]))break;labels=next;
        centers=centers.map((c,k)=>{const assigned=xs.filter((_,j)=>labels[j]===k);return assigned.length?c.map((_,j)=>assigned.reduce((s,x)=>s+x[j],0)/assigned.length):c;});
    }
    hist[size]=centers.map((_,k)=>Object.fromEntries(Object.keys(T.catalog).map(t=>[t,rs.filter((r,j)=>labels[j]===k&&r.theme===t).length])));
}
// Different enumeration oracle: explicit cartesian product of counts, no recursive pruning.
let budgets=0;
const kinds=Object.keys(B.catalog);
for(const size of ['compact','large'])for(const role of ['main','exit','optional'])for(let difficulty=1;difficulty<=5;difficulty++){
    const target=11+4*(difficulty-1)+2*(size==='large')+(role==='exit')-(role==='optional');
    let best=0;
    for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
        if(a+b+c+d>(size==='large'?6:5)||[a,b,c,d].filter(Boolean).length<2)continue;
        const cost=a*3+b*4+c*5+d*7;if(cost<=target)best=Math.max(cost,best);
    }
    for(let seed=0;seed<64;seed++){
        const plan=B.plan({size,role,difficulty,seed});assert.equal(plan.budget,target);
        assert([best,best-1].includes(plan.planned));
        assert(kinds.every(k=>plan.roster.filter(e=>e.kind===k).length<=3));budgets++;
    }
}
const load=require('../../tests/core/game-loader').createLoader(path.resolve(__dirname,'../..'));
const lootLayer=vm.runInContext(`(()=>{const s=cena1;BMAdventureMode.start(s);const kind=BMAdventureCombat.queueLoot(s,{vidas:0,props:{tipo:'npc'},x:144,y:144});
    for(let i=0;i<60;i++)s.gameDefiner();return {kind,pickups:s.spritesPoder.length,treasureSources:BMAdventurePhases.influence(s).sources.treasures.length};})()`,load(42,12));
fs.writeFileSync(path.join(__dirname,'spatial.json'),JSON.stringify({hist,positions,selections,jitterChanged,meanRawScoreLoss:bonusSum/selections,enemyDecisions,enemyHeatZero,independentBudgetPlans:budgets,lootLayer},null,2));
