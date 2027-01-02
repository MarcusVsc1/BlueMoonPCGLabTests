/* Reward chests: presentation and interaction over the native reward objects. No planning, no rolls. */
(function(root){
    'use strict';
    const OPEN=0.2,SLIDE=0.35,STAY=1,FADE=0.4,SIZE=32,HALF=10,FLOOR=[0,2];
    // Art and body at 70%. The closed art (x 5..42, y 10..45 of its 48px frame) is centred on the
    // anchor; the body shares its bottom edge.
    const SCALE=0.7,BODY=SIZE*SCALE,ART_X=23.5,ART_Y=27.5,ART_BOTTOM=(45-ART_Y)*SCALE;
    // Column/first row of each variant on assets/chest.png (48x48, four opening frames going down).
    const SKIN=Object.freeze({red:Object.freeze([1,0]),gray:Object.freeze([4,4]),blue:Object.freeze([10,0])});
    const RED=['barriers','spikes','projectiles','abyss'];
    const registry=new WeakMap(),shownMap=new WeakMap();
    const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&!!s.map&&s.stageIndex===s._bmAdventure.stageIndex;
    const cellOf=v=>Math.floor(v/SIZE);
    const floor=(map,x,y)=>FLOOR.includes(map.cells[x]?.[y]?.tipo);
    const closed=c=>c.state==='closed'||c.state==='opening';
    const locked=c=>closed(c)||c.state==='sliding';
    const base=c=>c.y+ART_BOTTOM;
    // Lyra's art ends 6px below her position; other actors stand on their physical box.
    const feet=(s,e)=>e===s.pc?e.y+6:e.y+(e.collisionBox?.offsetY??0)+(e.collisionBox?.h??e.h??0)/2;

    function add(s,id,color,anchor,rect){
        let list=registry.get(s.map);if(!list)registry.set(s.map,list=new Map());
        let c=list.get(id);
        if(c)return c;
        const {x,y}=anchor;
        // A reward outside walkable floor keeps its previous presentation.
        if(!floor(s.map,cellOf(x),cellOf(y)))return null;
        c={id,color,x,y,cx:cellOf(x),cy:cellOf(y),rect,state:'closed',t:0,at:{x,y},to:{x,y},items:[],art:new Map(),
            body:{...body(anchor),props:{tipo:'objeto',subtipo:'bau'}}};
        list.set(id,c);return c;
    }
    function hold(c,item){
        item._bmChest=c;item._bmChestLocked=c.state!=='open';
        const draw=item.desenhar;
        item.desenhar=function(...args){if(!closed(c))return draw?.apply(this,args);};
        c.items.push(item);c.art.set(item,draw);
    }
    // 15E.2C: a monetary treasure sits in a gray chest.
    function treasure(s,item){
        const c=add(s,`money:${cellOf(item.x)},${cellOf(item.y)}`,'gray',item);
        if(c)hold(c,item);
    }
    // Red belongs to puzzle rewards; gray to every other map reward. Other puzzle hosts keep their look.
    function skin(s,kind,id){
        const family=root.BMAdventureFunctionalRewardRuntime?.host(s,kind,id);
        if(!family)return {color:'gray'};
        return RED.includes(family)?{color:'red',rect:redHosts(s).find(h=>h)?.rect}:null;
    }
    const redHosts=s=>[root.BMAdventureBarrierRuntime,root.BMAdventureProjectileRuntime,root.BMAdventureSpikeRuntime,root.BMAdventureAbyssRuntime]
        .map(r=>r?.reward(s)).concat(root.BMAdventureRewardRuntime?.lavaReward?.(s)??null,root.BMAdventureArenaRuntime?.reward(s)??null);
    function offerChest(s,offer){
        const list=registry.get(s.map),id=offer.item.id;
        if(list?.has(id))return list.get(id);
        // Debug-only fixed offers keep their plain presentation.
        if(root.BMAdventureEquipment?.isTestOffer?.(offer))return null;
        const k=skin(s,'boots',id);
        const c=k&&add(s,id,k.color,offer,k.rect);
        if(c)c.offer=true;
        return c;
    }
    // Lyra left while a chest was open: on return it is gone and its reward rests at the final spot.
    function leave(map){
        for(const c of registry.get(map)?.values()??[]){
            if(c.state==='closed'||c.state==='gone')continue;
            move(c,c.to.x,c.to.y);release(c);c.state='gone';
        }
    }
    const release=c=>{for(const item of c.items)item._bmChestLocked=false;};
    function sync(s){
        if(!active(s))return;
        const last=shownMap.get(s);
        if(last!==s.map){if(last)leave(last);shownMap.set(s,s.map);}
        for(const host of [...redHosts(s),root.BMAdventureBossRuntime?.chest(s)]){
            if(!host)continue;
            for(const item of host.items){
                if(!item||item._bmChest||!(item.props?.consumableId||item.props?.skillRewardId||item.props?.equipmentRewardId||item.props?.moneyValue))continue;
                const c=add(s,`cell:${cellOf(item.x)},${cellOf(item.y)}`,host.color??'red',item,host.rect);
                if(c)hold(c,item);
            }
        }
        for(const key of s.spritesO??[]){
            if(!key._bmAdventureKeyDoorKey||key._bmChest)continue;
            const k=skin(s,'key',key._bmAdventureKeyDoorKey);
            const c=k&&add(s,`key:${key._bmAdventureKeyDoorKey}`,k.color,key,k.rect);
            if(c)hold(c,key);
        }
        const offers=root.BMAdventureEquipment?.available(s)??[];
        for(const offer of offers)offerChest(s,offer);
        // Equipment already taken elsewhere must not leave an empty closed chest behind.
        for(const [id,c] of registry.get(s.map)??[])
            if(c.offer&&c.state==='closed'&&!offers.some(o=>o.item.id===id))registry.get(s.map).delete(id);
    }
    const chests=s=>active(s)?[...(registry.get(s.map)?.values()??[])]:[];
    const moved=(offer,c)=>({...offer,x:c.at.x,y:c.at.y});
    // Where an equipment offer can be picked up; null while the chest still holds it.
    function position(s,offer){
        if(!active(s))return offer;
        const c=offerChest(s,offer);
        return !c?offer:locked(c)?null:moved(offer,c);
    }
    // Where it is drawn; null while it is still inside the chest.
    function view(s,offer){
        const c=active(s)&&offerChest(s,offer);
        return !c?offer:closed(c)?null:{...moved(offer,c),still:locked(c)};
    }

    // Straight line toward Lyra, at most one tile, stopping before the first cell `ok` rejects.
    function slide(from,toward,ok){
        const dx=toward.x-from.x,dy=toward.y-from.y,length=Math.hypot(dx,dy),max=Math.min(SIZE,length);
        const safe=(px,py)=>[[-HALF,-HALF],[HALF,-HALF],[-HALF,HALF],[HALF,HALF]].every(([ox,oy])=>{
            const x=cellOf(px+ox),y=cellOf(py+oy);
            return x===cellOf(from.x)&&y===cellOf(from.y)||ok(x,y);
        });
        let best={x:from.x,y:from.y};
        for(let d=2;d<=max;d+=2){
            const x=from.x+dx/length*d,y=from.y+dy/length*d;
            if(!safe(x,y))break;
            best={x,y};
        }
        return best;
    }
    const destination=(s,c)=>slide(c,s.pc,(x,y)=>floor(s.map,x,y)&&
        !(c.rect&&(x<c.rect.x||y<c.rect.y||x>=c.rect.x+c.rect.w||y>=c.rect.y+c.rect.h))&&
        ![...(s.spritesSpike??[]),...(s.spritesO??[]).filter(o=>!o._bmChest)]
            .some(o=>cellOf(o.x)===x&&cellOf(o.y)===y));
    // Planning geometry, shared with the certificates that must strike this chest.
    const body=anchor=>({x:anchor.x,y:anchor.y+ART_BOTTOM-BODY/2,w:BODY,h:BODY});
    // Lyra's blade box per facing (down, left, right, up), relative to her position: the opaque
    // pixels of assets/object.png through CollisionSystem.swordPose.
    const BLADE=Object.freeze([[2.9,11.25,12.5,19.5],[-17.584,-6,18.281,12.5],
        [17.895,-6,19.094,13.021],[-2.1,-22.74,12.5,18.688]].map(Object.freeze));
    // Would a swing from `from` open a chest anchored at `anchor`? `margin` shrinks the contact.
    function strikes(from,anchor,margin=0){
        const b=body(anchor);
        return BLADE.some(([dx,dy,w,h])=>Math.abs(from.x+dx-b.x)<=(w+b.w)/2-margin&&Math.abs(from.y+dy-b.y)<=(h+b.h)/2-margin);
    }
    function open(s,c){
        if(c.state!=='closed')return false;
        c.state='opening';c.t=0;c.to=destination(s,c);s.assets?.play('chest');
        return true;
    }
    function move(c,x,y){
        const dx=x-c.at.x,dy=y-c.at.y;
        c.at={x,y};
        for(const item of c.items){item.x+=dx;item.y+=dy;}
    }
    function update(s,dt){
        if(!active(s))return;
        sync(s);
        for(const c of chests(s)){
            if(c.state==='closed'){
                if((s.spritesT??[]).some(w=>w.props?.modelo==='espada'&&w.colidiuCom(c.body))&&open(s,c)&&c.color==='red')
                    root.BMAdventureBarrierRuntime?.solve(s,c.x,c.y);
                continue;
            }
            if(c.state==='gone')continue;
            c.t+=dt;
            if(c.state==='opening'&&c.t>=OPEN-1e-9){c.state='sliding';c.t-=OPEN;}
            if(c.state==='sliding'){
                const p=Math.min(1,Math.max(0,c.t/SLIDE)),ease=1-(1-p)*(1-p);
                move(c,c.x+(c.to.x-c.x)*ease,c.y+(c.to.y-c.y)*ease);
                if(p>=1-1e-9){c.state='open';c.t-=SLIDE;release(c);}
            }
            if(c.state==='open'&&c.t>=STAY-1e-9){c.state='fading';c.t-=STAY;}
            if(c.state==='fading'&&c.t>=FADE-1e-9)c.state='gone';
        }
    }
    // Cardinal navigation sees the whole cell. Physical actors collide with the smaller body in limit().
    function blocks(map,x,y,s){
        const list=registry.get(map);
        if(!list||s?.x!==undefined||!['pc','npc'].includes(s?.props?.tipo))return false;
        // Some anchors sit between two tiles: every tile the body really covers is closed to routes.
        const reach=(SIZE+BODY)/2-1;
        for(const c of list.values())if(c.state!=='gone'&&Math.abs(c.body.x-(x+.5)*SIZE)<reach&&Math.abs(c.body.y-(y+.5)*SIZE)<reach)return true;
        return false;
    }
    // Clamps one movement axis of Lyra or an enemy (box b) against chest bodies; never traps an overlap.
    function limit(map,s,b,delta,axis){
        const list=registry.get(map);
        if(!list||!delta||!['pc','npc'].includes(s?.props?.tipo))return delta;
        const h=axis==='x',dir=Math.sign(delta),half=(h?b.w:b.h)/2,other=(h?b.h:b.w)/2,lead=(h?b.x:b.y)+dir*half;
        for(const c of list.values()){
            if(c.state==='gone'||Math.abs((h?b.y:b.x)-(h?c.body.y:c.body.x))>=other+BODY/2-.01)continue;
            const gap=((h?c.body.x:c.body.y)-dir*BODY/2-lead)*dir;
            if(gap>=-.01)delta=dir*Math.min(dir*delta,Math.max(0,gap));
        }
        return delta;
    }
    function paint(s,c,img,front){
        const frame=c.state==='closed'?0:c.state==='opening'?Math.min(3,Math.floor(c.t/OPEN*4)):3;
        const [col,row]=SKIN[c.color],ctx=s.ctx,size=48*SCALE;
        ctx.save();
        ctx.imageSmoothingEnabled=false;
        if(c.state==='fading')ctx.globalAlpha*=Math.max(0,1-c.t/FADE);
        ctx.drawImage(img,col*48,(row+frame)*48,48,48,c.x-ART_X*SCALE-s.cameraX,c.y-ART_Y*SCALE-s.cameraY,size,size);
        ctx.restore();
        // The revealed reward stays on top of its own chest: redraw the art this chest was painted over.
        if(closed(c))return;
        for(const item of c.items)if(s.spritesO.includes(item)||front&&s.spritesPoder.includes(item))c.art.get(item)?.call(item,ctx);
    }
    // One half of the native split around Lyra: enemies keep their order, chests slot in by their base.
    function layer(s,front,enemies){
        sync(s);
        const img=s.assets?.img('chest');
        const list=img&&s.ctx?chests(s).filter(c=>c.state!=='gone'&&(base(c)>feet(s,s.pc))===front).sort((a,b)=>base(a)-base(b)):[];
        const under=e=>list.filter(c=>base(c)<feet(s,e)).length;
        for(let i=0;i<=list.length;i++){
            for(const e of enemies)if(!list.length||under(e)===i)e.desenhar(s.ctx);
            if(i<list.length)paint(s,list[i],img,front);
        }
    }
    // Equipment offers still to be taken: solid while the chest holds them, loose at c.at afterwards.
    const offers=s=>chests(s).filter(c=>c.offer&&root.BMAdventureEquipment?.available(s).some(o=>o.item.id===c.id))
        .map(c=>({x:c.to.x,y:c.to.y,w:BODY,h:BODY,solid:locked(c),settle(x,y){c.at={x,y};c.to={x,y};}}));
    const status=s=>chests(s).map(c=>({id:c.id,color:c.color,x:c.x,y:c.y,at:{...c.at},
        state:c.state,reward:locked(c)?'locked':c.items.some(i=>s.spritesPoder.includes(i)||s.spritesO.includes(i))||
            root.BMAdventureEquipment?.available(s).some(o=>o.item.id===c.id)?'available':'collected'}));
    const api=Object.freeze({SKIN,SCALE,BLADE,body,strikes,slide,OPEN,SLIDE,sync,update,layer,blocks,limit,position,view,status,offers,treasure});
    if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureChest=api;
})(globalThis);
