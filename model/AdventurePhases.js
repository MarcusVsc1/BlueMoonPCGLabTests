/* Phase topology and map lifecycle; the partida identity is never replaced. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=api=>factory(api,require('./AdventureMapGenerator'),require('./AdventureMapGraph'),require('./AdventureViewport'),require('./AdventureGraphDiscovery'),require('./AdventureThemeProfiles'),require('./AdventureInfluence'),require('./AdventureContentPlacement'),require('./AdventureEnemyBudget'));
    else root.BMAdventurePhases=factory({
        active:s=>BMAdventureMode.active(s),
        combat:s=>BMAdventureCombat.active(s),
        endUltimate:s=>BMAdventureUltimateRuntime.endPhase(s,true),
        suspendUltimate:s=>BMAdventureUltimateRuntime.suspend(s),
        cancelCast:s=>BMAdventureUltimateRuntime.leaveMap(s),
        cancelDamageDraw:s=>BMAdventureDamageNumbers.beginFrame(s),
        drawUltimate:s=>BMAdventureUltimateRuntime.draw(s),
        clearStatus:(s,t)=>BMAdventureStatusSystem.clear(s,t),
        clearDamage:s=>BMAdventureDamageNumbers.clearForPhase(s),
        falling:p=>BMAbyss.isFalling(p),
        blocked:s=>BMGameOver.active()||s.paused||s.theEnd>0,
        spawn:(s,positions)=>BMAdventureCombat.spawnExperimentalEnemies(s,positions),
        reward:(s,p)=>{const item=s.gamer.criarPoder(p.kind,p.x,p.y);item._bmAdventurePlacedReward=true;s.estagio.sprites.push(item);s.incluirInimigos();},
        budgetMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureBudget'),
        placementMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventurePlacement'),
        tile:(m,x,y)=>CollisionSystem.tile(m,x,y),
        empty:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureRoom')==='empty',
        algorithm:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureGeometry'),
        theme:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureTheme'),
        difficulty:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureDifficulty'),
        influenceLayer:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureInfluence'),
        graphMode:()=>new URLSearchParams(root.location?.search||'').get('bmAdventureGraph')||'procedural',
        seed:()=>new URLSearchParams(root.location?.search||'').get('seed')??String(Math.floor(Math.random()*4294967296))
    },root.BMAdventureMapGenerator,root.BMAdventureMapGraph,root.BMAdventureViewport,root.BMAdventureGraphDiscovery,root.BMAdventureThemeProfiles,root.BMAdventureInfluence,root.BMAdventureContentPlacement,root.BMAdventureEnemyBudget);
})(globalThis,function(api,G,Graph,V,D,Themes,I,Placement,Budget){
    'use strict';
    const SIZE=32;
    const catalog=Object.freeze([
        Object.freeze({id:'experimental-room',columns:18,lines:12,start:Object.freeze({x:288,y:192}),exit:Object.freeze({x:15,y:9}),walls:Object.freeze([])}),
        Object.freeze({id:'experimental-crossing',columns:30,lines:22,start:Object.freeze({x:112,y:240}),exit:Object.freeze({x:27,y:18}),walls:Object.freeze([[9,5,9,11],[15,2,15,6],[15,10,15,13]].map(Object.freeze))}),
        Object.freeze({id:'experimental-court',columns:20,lines:14,start:Object.freeze({x:112,y:208}),exit:Object.freeze({x:17,y:11}),walls:Object.freeze([[7,4,9,4],[7,9,9,9],[13,4,15,4],[13,9,15,9]].map(Object.freeze))}),
        Object.freeze({id:'experimental-next-phase',columns:18,lines:12,start:Object.freeze({x:112,y:192}),exit:null,walls:Object.freeze([])})
    ]);
    const sessions=new WeakMap(), FADE=.3;
    const phaseOf=(s,i)=>i<(state(s).graph?.count??3)?0:1;
    const current=s=>s?._bmAdventure?descriptor(s,index(s)):catalog[0];
    const lists=['spritesE','spritesO','spritesPoder','spritesSpike','spritesEV','spritesTP','spritesD','darkRooms','sokobans','extras','paintCorridor'];
    function state(s){const run=s._bmAdventure;let t=sessions.get(run);if(!t){const seed=String(run.seed??api.seed?.()??2026);const explicit=api.algorithm?.()||null,linear=api.graphMode?.()==='linear',requested=api.theme?.(),profile=Themes.get(requested)||Themes.get(Themes.first);t={maps:new Map(),descriptors:new Map(),seed,algorithm:explicit||'multiregion-refined',profile,difficulty:Themes.difficulty(api.difficulty?.()),themed:!linear&&!explicit,budgetMode:api.budgetMode?.()||'scaled',graph:linear?null:Graph.generate(seed),visited:new Set([0]),transition:null,latch:false};sessions.set(run,t);}return t;}
    function discovery(s){const t=state(s),phase=phaseOf(s,index(s));if(!t.discovery||t.discoveryPhase!==phase){t.discovery=D.create(D.topology(t.graph,phase));t.discoveryPhase=phase;}return t.discovery;}
    function graphDiscovery(s){if(!api.active(s))return null;return {phase:phaseOf(s,index(s))+1,theme:phaseProfile(s,index(s))?.name??null,...D.snapshot(discovery(s))};}
    function markBossDefeated(s,id=index(s)){return api.active(s)&&D.defeated(discovery(s),id);}
    function phaseProfile(s,i){const t=state(s);return phaseOf(s,i)===0&&t.themed?{id:t.profile.id,name:t.profile.name,difficulty:t.difficulty}:null;}
    function descriptor(s,i){const t=state(s);if(!t.descriptors.has(i)){let d;
        if(!t.graph){d=catalog[i];if(i===1||i===2)d=G.generate(d,t.seed,t.algorithm);}
        else if(i===t.graph.count)d=catalog[3];
        else{const node=t.graph.nodes[i];if(!node)throw Error('Mapa fora do grafo');const base=i===0?catalog[0]:node.size==='large'?catalog[1]:catalog[2];const ps=Graph.portals(t.graph,i,base.columns,base.lines);const forward=ps.find(p=>p.phase)||ps.find(p=>p.target>i)||ps[0];d={...base,id:i===0?base.id:`phase-1-map-${i+1}`,portals:ps,exit:forward?{x:forward.x,y:forward.y}:null};if(i!==0)d=G.generate(d,t.seed,t.algorithm,t.themed?t.profile:null);}
        t.descriptors.set(i,d);}return t.descriptors.get(i);}
    const index=s=>s._bmAdventure.mapIndex??0;
    const point=p=>p?{x:p.x*SIZE+SIZE/2,y:p.y*SIZE+SIZE/2}:null;
    function portals(s){const i=index(s),d=current(s),out=[],t=state(s);if(t.graph){return (d.portals||[]).map(p=>{const visited=t.visited.has(p.target),kind=p.phase?'phase':visited?'back':'next',optional=t.graph.nodes[p.target]?.role==='optional';return {kind,target:p.target,...(p.destinationType||t.graph.nodes[p.target]?.type==='boss'||t.graph.nodes[p.target]?.role==='boss'?{destinationType:p.destinationType||'boss'}:{}),...point(p),open:!p.phase&&visited||live(s).length===0,label:p.phase?'Próxima fase':`Mapa ${p.target+1}${optional?' (opcional)':''}`};});}if(i>0&&phaseOf(s,i-1)===phaseOf(s,i))out.push({kind:'back',target:i-1,x:48,y:48,open:true,label:'Mapa anterior'});if(d.exit){const end=phaseOf(s,i+1)!==phaseOf(s,i);out.push({kind:end?'phase':'next',target:i+1,...point(d.exit),open:live(s).length===0,label:end?'Próxima fase':'Próximo mapa'});}return out;}
    const transitioning=s=>!!(api.active(s)&&state(s).transition);
    function matrix(d){return Array.from({length:d.lines},(_,y)=>Array.from({length:d.columns},(_,x)=>x===0||y===0||x===d.columns-1||y===d.lines-1||d.walls.some(([x1,y1,x2,y2])=>x>=x1&&x<=x2&&y>=y1&&y<=y2)?6:0));}
    const live=s=>[...new Set([...(s.spritesE||[]),...(s.estagio?.sprites||[])])].filter(e=>e?.props?.tipo==='npc'&&e.vidas>0);
    function status(s){if(!api.active(s))return null;const d=current(s);if(!d)return null;const i=index(s),t=state(s),p=portals(s),next=p.find(v=>v.kind!=='back'),phase=phaseOf(s,i);return {index:i+1,total:(t.graph?.count??3)+1,id:d.id,phaseIndex:phase+1,profile:phaseProfile(s,i),mapIndex:phase?1:i+1,columns:d.columns,lines:d.lines,remainingEnemies:live(s).length,exit:next?{x:next.x,y:next.y}:null,exitOpen:!!next?.open,portals:p,transition:t.transition?.leg??null,seed:t.seed,generated:!!d.generated,generation:d.generation??null,graph:t.graph&&phase===0?{...t.graph,current:i,visited:[...t.visited].sort((a,b)=>a-b)}:null};}
    // Static fields are cached by descriptor, never by the mutable player position.
    const influenceCache=new WeakMap();
    function influenceStatic(s){const d=current(s);let cache=influenceCache.get(d);if(!cache){const m=matrix(d),i=index(s),t=state(s),all=t.graph?(d.portals||[]):[...(i>0&&phaseOf(s,i-1)===phaseOf(s,i)?[{x:1,y:1,phase:false}]:[]),...(d.exit?[{...d.exit,phase:phaseOf(s,i+1)!==phaseOf(s,i)}]:[])];const points=ps=>ps.map(({x,y})=>({x,y}));const entries=points(all.filter(p=>!p.phase));if(i===0||phaseOf(s,i)!==phaseOf(s,i-1)||!entries.length)entries.push({x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)});const portals=points(all),exits=points(all.filter(p=>p.phase));const fields=I.structural(m,{entries,portals,exits});cache={m,sources:{entries,portals,exits},fields,summary:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,I.summary(v)]))};influenceCache.set(d,cache);}return cache;}
    // Plan once per descriptor, independent of traversal order and combat RNG.
    const placementCache=new WeakMap();
    function placement(s){if(!api.active(s))return null;const d=current(s),t=state(s),i=index(s);if(!t.graph||!d.generated||api.placementMode?.()==='fixed')return null;
        let plan=placementCache.get(d);if(!plan){const c=influenceStatic(s);const node=t.graph.nodes[i],encounter=t.budgetMode==='fixed'?null:Budget.plan({seed:t.seed,id:d.id,role:node.role,size:node.size,difficulty:t.difficulty});plan=Placement.plan(c.m,{seed:t.seed,id:d.id,role:node.role,encounter,fields:c.fields,sources:c.sources,start:{x:Math.floor(d.start.x/SIZE),y:Math.floor(d.start.y/SIZE)}});placementCache.set(d,plan);}return plan;}
    function spawnContent(s){const plan=placement(s);if(!plan)return api.spawn(s);const spawned=api.spawn(s,plan.enemies);if(spawned!==false)for(const p of plan.rewards)api.reward?.(s,p);return spawned;}
    function influence(s,options={}){if(!api.active(s))return null;const cache=influenceStatic(s),{m,fields,sources}=cache;
        // Dynamic sources are sampled on request. Future recipe planners can supply candidate positions explicitly.
        const enemies=options.enemies??live(s).filter(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>({x:Math.floor(e.x/SIZE),y:Math.floor(e.y/SIZE)})).filter(p=>m[p.y]?.[p.x]===0),treasures=options.treasures??[...new Set([...(s.spritesPoder||[]),...(s.estagio?.sprites||[])])].filter(e=>e?._bmAdventurePlacedReward&&!s.toRemove?.includes(e)).map(e=>({x:Math.floor(e.x/SIZE),y:Math.floor(e.y/SIZE)})).filter(p=>m[p.y]?.[p.x]===0);
        const dynamic=I.content(m,{enemies,treasures}),layers={...fields,...dynamic};return {id:current(s).id,columns:m[0].length,lines:m.length,sources:JSON.parse(JSON.stringify({...sources,enemies,treasures})),layers,summary:Object.fromEntries(Object.entries(layers).map(([k,v])=>[k,I.summary(v)]))};}
    const staticLayers=new Set(['entryDistance','portalDistance','exitDistance','entry','portal','exit','isolation','clearance','degree']);
    function setInfluenceLayer(s,name){if(!api.active(s)||name!==null&&!staticLayers.has(name))return false;state(s).influenceLayer=name;return true;}
    function drawInfluence(s){const t=state(s),name=t.influenceLayer===undefined?api.influenceLayer?.():t.influenceLayer;if(!staticLayers.has(name))return;const cache=influenceStatic(s),field=cache.fields[name],{min,max}=cache.summary[name],c=s.ctx;if(max===null)return;const v=V.area(s);c.save();try{c.globalAlpha=.42;for(let y=0;y<field.length;y++)for(let x=0;x<field[y].length;x++){const value=field[y][x],sx=x*SIZE-s.cameraX,sy=y*SIZE-s.cameraY;if(value===null||sx+SIZE<=v.x||sy+SIZE<=v.y||sx>=v.x+v.w||sy>=v.y+v.h)continue;const q=max===min?0:(value-min)/(max-min);c.fillStyle=`hsl(${Math.round(220*(1-q))},85%,50%)`;const x0=Math.max(v.x,sx),y0=Math.max(v.y,sy);c.fillRect(x0,y0,Math.min(v.x+v.w,sx+SIZE)-x0,Math.min(v.y+v.h,sy+SIZE)-y0);}}finally{c.restore();}}
    function camera(s){if(!api.active(s))return false;return V.camera(s);}
    function advance(s,createMap){if(!api.active(s)||!api.combat(s)||api.blocked(s)||!(s.pc?.vidas>0)||api.falling(s.pc))return false;
        const t=state(s);if(t.transition)return false;const near=portals(s).find(p=>Math.hypot(s.pc.x-p.x,s.pc.y-p.y)<=15);
        if(!near){t.latch=false;return false;}if(t.latch||!near.open)return false;
        const from=index(s),to=near.target,d=descriptor(s,to),cached=t.maps.get(to);let stage=cached?.stage;
        if(!stage){const map=createMap({COLUMNS:d.columns,LINES:d.lines,assets:s.assets,m:matrix(d)});if(!map||map.COLUMNS!==d.columns||map.LINES!==d.lines)throw Error('Mapa incompatível');stage={mapa:map,sprites:[],eventos:[]};}
        t.transition={from,to,kind:near.kind,stage,cached,leg:'out',elapsed:0};api.suspendUltimate?.(s);s.pc.vx=s.pc.vy=0;return true;
    }
    function swap(s,t,tr){const run=s._bmAdventure,p=s.pc,old=s.estagio,d=descriptor(s,tr.to),phaseChange=phaseOf(s,tr.from)!==phaseOf(s,tr.to);
        // Only the current phase retains visited maps. Projectiles and transient visual effects never travel.
        if(phaseChange){api.endUltimate(s);api.clearStatus(s,p);t.maps.clear();t.visited.clear();t.descriptors.clear();t.descriptors.set(tr.to,d);}else{api.cancelCast?.(s);t.maps.set(tr.from,{stage:old,arrays:Object.fromEntries(lists.map(k=>[k,s[k]||[]])),cursor:s.spriteCounter,boss:s.boss,bruxa:s.bruxa});}
        api.clearDamage(s);s.limparCena();s.toRemove=[];s.spritesT=[];s.spritesTE=[];s.spritesXP=[];s.extras=[];s.paintCorridor=[];s.sceneMessages=[];s.dialogo='';s.caution=false;s.boss=null;s.bruxa=null;
        s.gamer.estagios[s.stageIndex]=tr.stage;s.estagio=tr.stage;s.map=tr.stage.mapa;
        Object.assign(run,{phaseIndex:phaseOf(s,tr.to),mapIndex:tr.to,roomId:d.id,width:d.columns*SIZE,height:d.lines*SIZE,start:{...d.start},combatSpawned:!!tr.cached});
        if(phaseChange){t.discovery=null;discovery(s);}else D.enter(discovery(s),tr.from,tr.to);
        const reciprocal=d.portals?.find(p=>p.target===tr.from&&!p.phase);
        const arrival=t.graph?(phaseChange?d.start:point(reciprocal)):tr.kind==='back'?point(d.exit):tr.kind==='next'?{x:48,y:48}:d.start;
        if(!arrival)throw Error('Portal recíproco ausente');t.visited.add(tr.to);
        Object.assign(p,{x:arrival.x,y:arrival.y,vx:0,vy:0,onTP:true,lavaImmunity:false,_bmLavaHit:0,desaceleracao:1});p.mc=Math.floor(p.x/SIZE);p.ml=Math.floor(p.y/SIZE);
        if(tr.cached){for(const k of lists)s[k]=tr.cached.arrays[k];s.spriteCounter=tr.cached.cursor;s.boss=tr.cached.boss;s.bruxa=tr.cached.bruxa;t.maps.delete(tr.to);}else if(!api.empty())spawnContent(s);
        camera(s);t.latch=true;
    }
    function render(s,alpha){const c=s.ctx;if(!c)return; s.limpar();V.world(s,()=>{s.desenharMapa();draw(s);s.desenhar();api.drawUltimate?.(s);});s.desenharHUD();api.cancelDamageDraw?.(s);c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=alpha;c.fillStyle='#000';c.fillRect(0,0,s.w,s.h);}finally{c.restore();}}
    function tickTransition(s,dt){if(!transitioning(s))return false;const t=state(s),tr=t.transition;api.suspendUltimate?.(s);if(s.paused)return true;const step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0;
        if(tr.leg==='black'){swap(s,t,tr);tr.leg='in';tr.elapsed=0;render(s,1);return true;}
        tr.elapsed=Math.min(FADE,tr.elapsed+step);const q=tr.elapsed/FADE,alpha=q*q*(3-2*q);render(s,tr.leg==='out'?alpha:1-alpha);
        if(tr.elapsed>=FADE-1e-9){if(tr.leg==='out')tr.leg='black';else t.transition=null;}return true;
    }
    function draw(s){if(!api.active(s)||!s.ctx)return false;const c=s.ctx,t=state(s),v=V.area(s);drawInfluence(s);for(const p of portals(s)){if((!t.transition||t.transition.leg==='out'||(t.transition.leg==='in'&&t.transition.elapsed>0))&&D.visible(s,p,v))D.observe(discovery(s),index(s),p);const x=p.x-s.cameraX,y=p.y-s.cameraY;c.save();try{c.globalAlpha=1;c.strokeStyle=p.open?'#ffe39a':'#837b91';c.fillStyle=p.open?'rgba(255,195,74,.22)':'rgba(35,30,50,.45)';c.lineWidth=2;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=p.open?'#ffdf87':'#beb5c8';c.font='bold 12px Arial';c.textAlign='center';c.textBaseline='bottom';c.strokeStyle='#18121d';c.lineWidth=3;const label=p.open?p.label:'Derrote os inimigos';c.strokeText(label,x,y-16);c.fillText(label,x,y-16);}finally{c.restore();}}return true;}
    const types=new Set(['morcego','diabinho','caveira','ogro','escudeiro','necromante','ignisFatuus',4,5,8]);
    function spawnEnemy(s,type='ogro',count=1,hp=500,defense=0,damage=10){
        if(!api.active(s)||!api.combat(s)||api.blocked(s)||transitioning(s)||!(s.pc?.vidas>0))throw Error('Entre no Modo Aventura e feche os menus.');
        if(!types.has(type)||!Number.isInteger(count)||count<1||count>40||!Number.isFinite(hp)||hp<=0||!Number.isFinite(defense)||defense<0||!Number.isFinite(damage)||damage<0)throw Error('Parâmetros de inimigo inválidos.');
        const z=s.map.SIZE,px=Math.floor(s.pc.x/z),py=Math.floor(s.pc.y/z),info=status(s),cells=[];
        const occupied=new Set([...(s.spritesE||[]),...(s.spritesO||[]),...(s.spritesTP||[]),...(s.spritesPoder||[])].filter(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)).map(e=>`${Math.floor(e.x/z)},${Math.floor(e.y/z)}`));
        for(const p of info.portals)occupied.add(`${Math.floor(p.x/z)},${Math.floor(p.y/z)}`);
        for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=px+dx,y=py+dy;if(Math.hypot(dx,dy)<2||Math.hypot(dx,dy)>4||x<1||y<1||x>=s.map.COLUMNS-1||y>=s.map.LINES-1||occupied.has(`${x},${y}`)||api.tile(s.map,x,y)?.tipo!==0)continue;cells.push({x,y,d:Math.hypot(dx,dy)});}
        cells.sort((a,b)=>a.d-b.d||a.y-b.y||a.x-b.x);const out=[];
        for(const p of cells.slice(0,count)){const e=s.gamer.criarInimigo(type,p.x,p.y);if(!e)throw Error('Fábrica de inimigo indisponível.');e.vidas=e.maxVidas=hp;e._bmAdventureDefense=defense;e._bmAdventureContactDamage=damage;e._bmDebugSpawn=true;s.estagio.sprites.push(e);out.push(e);}s.incluirInimigos();return out;
    }
    return Object.freeze({catalog,current,matrix,status,camera,advance,draw,spawnEnemy,transitioning,tickTransition,graphDiscovery,markBossDefeated,influence,setInfluenceLayer,placement});
});
