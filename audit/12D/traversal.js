'use strict';
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const load=require('../../tests/core/game-loader').createLoader(path.resolve(__dirname,'../..'));
function tour(reverse){
    const s=cena1,M=BMAdventureMode,P=BMAdventurePhases,C=BMAdventureCombat,U=BMAdventureUltimate;
    M.start(s);const g=P.status(s).graph,plans={},visited=[],stages=new Map(),xp=BMAdventureProgression;
    const player=s.pc,inv=s.inventory,initial=player.vidas;
    U.offer(s);U.acquire(s,'temporal-rupture');
    let expectedXp=0,revisits=0;
    function verify(x,msg){if(!x)throw Error(msg);}
    function clear(){
        for(const e of [...s.spritesE]){
            const value=e._bmAdventureXP;while(e.vidas>0)C.hitEnemy(s,e,{props:{modelo:'espada'}});
            expectedXp+=value;verify(xp.awardEnemy(s,e,{owner:'player'})===null,'second XP');
            s.bmResolveEnemyDeath(e);
        }
        s.removeSprites();verify(expectedXp===xp.snapshot(s).totalXp,'XP drift');
    }
    function go(id){
        Object.assign(player,{x:160,y:160});M.stepPhase(s);
        const p=P.status(s).portals.find(x=>x.target===id);verify(p?.open,'missing/open portal');
        Object.assign(player,{x:p.x,y:p.y});verify(M.stepPhase(s),'no transition');
        const clock=s.globalCounter;
        for(let i=0;i<65&&M.transitionActive(s);i++)s.passo(1/60);
        verify(!M.transitionActive(s)&&s.globalCounter===clock,'fade simulated world');
        verify(s.pc===player&&s.inventory===inv&&player.vidas===initial,'player replaced/damaged');
    }
    function dfs(id){
        visited.push(id);stages.set(id,s.estagio);
        plans[id]=[P.current(s).walls,P.placement(s),s.spritesE.map(e=>[e.x,e.y,e.vm,e.maxVidas,e._bmAdventureXP])];
        clear();let ns=P.status(s).portals.filter(p=>p.kind!=='phase').map(p=>p.target);
        if(reverse)ns.reverse();
        for(const n of ns)if(!visited.includes(n)){go(n);dfs(n);go(id);revisits++;verify(s.estagio===stages.get(id)&&!s.spritesE.length,'duplicate enemy or stage');}
    }
    dfs(0);for(const id of g.spine.slice(1))go(id);
    const charge=U.snapshot(s).energy;go(g.count);
    verify(U.snapshot(s).energy===charge&&P.status(s).portals.length===0&&P.graphDiscovery(s).visited===1,'phase boundary');
    return {plans,visited,expectedXp,revisits,charge};
}
const out=[];
for(const seed of [1,42,137,2026])for(const reverse of [false,true]){
    const c=load(seed,12,true,'bmAdventureDifficulty=5&bmAdventureUltimate=demo'),r=vm.runInContext(`(${tour})(${reverse})`,c);
    const hash=crypto.createHash('sha256').update(JSON.stringify(r.plans)).digest('hex');delete r.plans;
    if(reverse){assert.equal(hash,out.at(-1).hash);assert.equal(r.expectedXp,out.at(-1).expectedXp);}
    out.push({seed,reverse,hash,...r});
}
fs.writeFileSync(path.join(__dirname,'traversal.json'),JSON.stringify(out,null,2));
