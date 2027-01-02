/* 15E.2A: Adventure money. One integer balance per partida (run.money); coins live per map.
 * Runtime only: never part of planning and never draws from the seeded or global RNG. */
(function(root){
    'use strict';
    const SIZE=32,FRAME=16,FRAMES=8;
    // All coin tuning: presentation (first four), collection and sound.
    // scale 1 = native 16px frames; anything below discards source pixels.
    const config=Object.freeze({scale:1,fps:10,dropTime:.35,dropHeight:18,
        radius:40,pullTime:.18,spread:14,demoValue:87,soundGap:.3});
    // Greedy order; optimal for this set. tint null = original gold art.
    const denominations=Object.freeze([
        {id:'platinum',value:50,tint:[112,204,220]},
        {id:'gold',value:10,tint:null},
        {id:'silver',value:5,tint:[164,172,188]},
        {id:'copper',value:1,tint:[196,104,62]}
    ].map(Object.freeze));
    // 15E.2B combat economy. Heart chance stays with the native loot config; chances never scale.
    const economy=Object.freeze({
        commonMoneyChance:.4,
        // 15K.4A.2: an elite always pays money; this single extra roll may add one potion.
        elitePotionChance:Object.freeze({'hp-potion':.2,'mana-potion':.2}),
        // 15E.2C: share of optional (non-mandatory) material rewards that become money.
        materialMoneyChance:.3,
        baseValue:Object.freeze(Object.fromEntries(Object.entries({common:[1,3],elite:[15,30],
            free:[10,20],guarded:[15,25],puzzleSimple:[20,30],puzzleComplex:[30,50]}).map(([k,v])=>[k,Object.freeze(v)]))),
        phaseGrowth:1.25
    });
    const valueRange=(rank,phase)=>economy.baseValue[rank].map(v=>Math.round(v*economy.phaseGrowth**(phase-1)));
    function rollValue(rank,phase,u){const [min,max]=valueRange(rank,phase);return min+Math.floor(u*(max-min+1));}
    const registry=new WeakMap(),sheets=new WeakMap();
    const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&!!s.map&&s.stageIndex===s._bmAdventure.stageIndex;
    const cellOf=v=>Math.floor(v/SIZE);
    const amount=n=>{if(!Number.isSafeInteger(n)||n<0)throw new RangeError('Valor monetário inválido');return n;};

    const balance=s=>active(s)?s._bmAdventure.money??0:0;
    function credit(s,value){
        amount(value);
        if(!active(s))return false;
        s._bmAdventure.money=amount(balance(s)+value);return true;
    }
    function debit(s,value){
        amount(value);
        if(!active(s)||value>balance(s))return false;
        s._bmAdventure.money=balance(s)-value;return true;
    }
    function decompose(value){
        amount(value);
        const out=[];
        for(const d of denominations)for(;value>=d.value;value-=d.value)out.push(d);
        return out;
    }

    const open=(map,x,y)=>root.BMAdventureNavigation.walkable(map,x,y,'lyra');
    // Cells Lyra can walk to from where she stands, with their cardinal distance.
    function reachable(s){
        // Over a narrowed abyss her centre may be above a pit while she stands on the path (15H.2.2).
        const at=typeof BMAbyss!=='undefined'?BMAbyss.standingCell?.(s.pc,s.map):null;
        const start=at?[at.x,at.y]:[cellOf(s.pc.x),cellOf(s.pc.y)],seen=new Map([[start.join(),{x:start[0],y:start[1],d:0}]]);
        for(const c of seen.values())for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
            const x=c.x+dx,y=c.y+dy,key=x+','+y;
            if(!seen.has(key)&&open(s.map,x,y))seen.set(key,{x,y,d:c.d+1});
        }
        return seen;
    }
    function clearLine(map,a,b){
        const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);
        for(let i=1;i<steps;i++){
            const x=cellOf(a.x+(b.x-a.x)*i/steps),y=cellOf(a.y+(b.y-a.y)*i/steps);
            // The coin's own floor may be under a fading chest.
            if((x!==cellOf(a.x)||y!==cellOf(a.y))&&!open(map,x,y))return false;
        }
        return true;
    }
    // Scatters the value around origin, only onto safe floor that Lyra can reach.
    // exact: a certified reward position is never moved, even over a hazard or under a chest.
    function drop(s,value,origin,{exact=false,group=null}={}){
        if(!active(s)||!s.pc)return [];
        const cells=reachable(s);
        const hazard=new Set((s.spritesSpike??[]).map(o=>cellOf(o.x)+','+cellOf(o.y)));
        const safe=(x,y)=>{const k=cellOf(x)+','+cellOf(y);return cells.has(k)&&!hazard.has(k)&&Number(s.map.cells[cellOf(x)][cellOf(y)].tipo)!==5;};
        const fits=(x,y)=>[[-6,-6],[6,-6],[-6,6],[6,6]].every(([dx,dy])=>safe(x+dx,y+dy));
        let from={x:origin.x,y:origin.y};
        if(!exact&&!safe(from.x,from.y)){
            const near=[...cells.values()].map(c=>({x:(c.x+.5)*SIZE,y:(c.y+.5)*SIZE}))
                .filter(p=>safe(p.x,p.y)).sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
            from=near[0]??{x:s.pc.x,y:s.pc.y};
        }
        let list=registry.get(s.map);if(!list)registry.set(s.map,list=[]);
        return decompose(value).map((d,i)=>{
            // Golden-angle ring: deterministic, shrinking toward the origin when walls are close.
            const angle=i*2.39996,r=config.spread+6*(i%3);
            let to=from;
            for(const k of [1,.66,.33]){
                const p={x:from.x+Math.cos(angle)*r*k,y:from.y+Math.sin(angle)*r*k};
                if(fits(p.x,p.y)&&clearLine(s.map,from,p)){to=p;break;}
            }
            const coin={kind:d,x:to.x,y:to.y,from,age:0,pull:0,phase:i,group};
            if(group)group.left++;
            list.push(coin);return coin;
        });
    }

    // 15E.2C: a monetary reward is a native pickup, so chests, puzzle completion and visibility
    // treat it like any item. Once it is really available it turns into coins.
    function pickup(value,tileX,tileY){
        return new Sprite({x:tileX*SIZE+16,y:tileY*SIZE+16,w:24,h:24,vm:0,
            props:{tipo:'poder',moneyValue:amount(value)},
            desenhar(ctx=this.scene.ctx){
                const image=this.scene.assets?.img('coin');
                if(!image)return;
                ctx.save();ctx.imageSmoothingEnabled=false;
                ctx.drawImage(image,0,0,FRAME,FRAME,Math.round(this.x-FRAME/2-this.scene.cameraX),Math.round(this.y-FRAME/2-this.scene.cameraY),FRAME,FRAME);
                ctx.restore();
            }});
    }
    function release(s){
        const items=s.spritesPoder??[];
        for(let i=items.length-1;i>=0;i--){
            const item=items[i],value=item.props?.moneyValue;
            if(!value||item._bmChestLocked||!(root.BMMimicDungeonRuntime?.canCollect(s,item)??true))continue;
            const cells=reachable(s),x=cellOf(item.x),y=cellOf(item.y);
            if(![[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>cells.has((x+dx)+','+(y+dy))))continue;
            items.splice(i,1);
            drop(s,value,item,{exact:true,group:{item,left:0,started:false}});
        }
    }
    // The first coin collected is "taking the reward" (puzzle completion); the last closes the history.
    function collected(s,group){
        if(!group.started){group.started=true;s.bmCompletePuzzlePickup?.(group.item);}
        if(--group.left===0)root.BMAdventureRewardRuntime?.acquired(s,group.item);
    }

    // ?bmAdventureMoney=demo: one composite drop per partida, on the first dungeon map.
    function demo(s){
        const run=s._bmAdventure;
        if(run.moneyDemo||run.mapIndex<0||!/[?&]bmAdventureMoney=demo(&|$)/.test(root.location?.search||''))return;
        run.moneyDemo=true;
        const cells=[...reachable(s).values()],far=cells.find(c=>c.d===3)??cells.at(-1);
        drop(s,config.demoValue,{x:(far.x+.5)*SIZE,y:(far.y+.5)*SIZE});
    }
    function update(s,dt){
        if(!active(s)||!s.pc||!(s.pc.vidas>0)||s.paused||s.theEnd>0||!(dt>0))return;
        demo(s);
        release(s);
        const run=s._bmAdventure;
        if(run.coinSound>0)run.coinSound-=dt;
        const list=registry.get(s.map);
        if(!list)return;
        for(let i=list.length-1;i>=0;i--){
            const c=list[i];c.age+=dt;
            if(c.age<config.dropTime)continue;
            const distance=Math.hypot(s.pc.x-c.x,s.pc.y-c.y);
            // A pull left behind by a map change or a teleport is forgotten.
            if(c.pull&&distance>config.radius*3)c.pull=0;
            if(!c.pull&&(distance>config.radius||!clearLine(s.map,c,s.pc)))continue;
            c.pull+=dt;
            if(c.pull>=config.pullTime-1e-9){
                list.splice(i,1);credit(s,c.kind.value);
                if(c.group)collected(s,c.group);
                // One sound at a time: a group never stacks or restarts it.
                if(!(run.coinSound>0)){
                    s.assets?.play?.('coin');
                    run.coinSound=s.assets?.audios?.coin?.duration||config.soundGap;
                }
            }
        }
    }

    // Where a coin is drawn (world): drop arc, floor, or flying to Lyra.
    function position(s,c){
        if(c.age<config.dropTime){
            const t=c.age/config.dropTime;
            return {x:c.from.x+(c.x-c.from.x)*t,y:c.from.y+(c.y-c.from.y)*t-config.dropHeight*4*t*(1-t)};
        }
        const t=Math.min(1,c.pull/config.pullTime)**2;
        return {x:c.x+(s.pc.x-c.x)*t,y:c.y+(s.pc.y-c.y)*t};
    }
    // Shading by luminance: the main gold tone becomes the tint and the other tones keep their
    // ratio to it, so outlines, shadows and highlights keep their contrast without washing out.
    function recolor(data,tint){
        const MAIN=187;
        for(let i=0;i<data.length;i+=4){
            if(!data[i+3])continue;
            const l=.299*data[i]+.587*data[i+1]+.114*data[i+2];
            for(let k=0;k<3;k++)data[i+k]=Math.min(255,Math.round(tint[k]*l/MAIN));
        }
        return data;
    }
    // Tinted sheets are built once per image; the source PNG is never touched.
    function sheet(image,d){
        if(!d.tint)return image;
        let cache=sheets.get(image);if(!cache)sheets.set(image,cache=new Map());
        if(!cache.has(d.id)){
            let out=image;
            try{
                const canvas=root.document.createElement('canvas');
                canvas.width=image.naturalWidth||image.width;canvas.height=image.naturalHeight||image.height;
                const c=canvas.getContext('2d');c.drawImage(image,0,0);
                const pixels=c.getImageData(0,0,canvas.width,canvas.height);
                recolor(pixels.data,d.tint);c.putImageData(pixels,0,0);out=canvas;
            }catch(error){root.console?.warn?.('Moeda sem variante cromática',error);}
            cache.set(d.id,out);
        }
        return cache.get(d.id);
    }
    // One half of the split around Lyra, like the other floor actors.
    function draw(s,front){
        if(!active(s)||!s.ctx||!s.pc)return;
        const image=s.assets?.img('coin'),list=registry.get(s.map);
        if(!image||!list?.length)return;
        const ctx=s.ctx,size=FRAME*config.scale;
        ctx.save();
        ctx.imageSmoothingEnabled=false;
        for(const c of [...list].sort((a,b)=>a.y-b.y)){
            if((c.y>s.pc.y)!==front)continue;
            const p=position(s,c),frame=(Math.floor(c.age*config.fps)+c.phase)%FRAMES;
            ctx.drawImage(sheet(image,c.kind),frame*FRAME,0,FRAME,FRAME,
                Math.round(p.x-size/2-s.cameraX),Math.round(p.y-size/2-s.cameraY),size,size);
        }
        ctx.restore();
    }
    // The coins themselves, for whoever has to take the floor from under them.
    const loose=s=>active(s)?registry.get(s.map)??[]:[];
    function settle(c,x,y){Object.assign(c,{x,y,from:{x,y},age:Math.max(c.age,config.dropTime),pull:0});}
    const coins=s=>active(s)?(registry.get(s.map)??[]).map(c=>({kind:c.kind.id,value:c.kind.value,x:c.x,y:c.y})):[];

    const api=Object.freeze({config,economy,valueRange,rollValue,denominations,balance,credit,debit,decompose,drop,pickup,update,draw,coins,loose,settle,reachable,recolor});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureMoney=api;
})(globalThis);
