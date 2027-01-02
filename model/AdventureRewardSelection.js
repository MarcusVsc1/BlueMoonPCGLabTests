/* Deterministic reward draws shared by the planner (Sync and Worker) and the reward runtime. */
(function(root,factory){const common=typeof module==='object'&&module.exports;
const api=factory(n=>common?require('./'+n):root['BM'+n]);if(common)module.exports=api;else root.BMAdventureRewardSelection=api;})(globalThis,function(get){
'use strict';
const offers=()=>get('AdventureSkillOfferPolicy');
    function skillPolicy(phase, history, budgets = offers().budgets) {
        const budget = budgets[phase];
        if (!budget) return null;
        const {target, limit, minimum = 0} = budget;
        const previousTarget = budgets[phase-1]?.target ?? 0;
        let offered = 0, acquired = 0;
        for (const row of history.opportunities) {
            if (row.phase >= phase || row.category !== 'skill') continue;
            offered += Number(row.available > 0);
            acquired += row.acquired;
        }
        const missing = Math.max(0,previousTarget-offered);
        return Object.freeze({
            target, limit, offered, acquired, minimum,
            probability:Math.min(70,50+10*missing)/100,
            remainingOffers:Math.max(0,limit-acquired)
        });
    }
    function hash(key) {
        let value = 2166136261;
        for (const c of key) {
            value ^= c.charCodeAt(0);
            value = Math.imul(value, 16777619);
        }
        return value >>> 0;
    }
    function skillScore(seed, phase, id) {
        return (Math.imul(hash(`${seed}:${phase}:${id}:skill-v1`),1664525)+1013904223) >>> 0;
    }
    function selectPuzzleSkills(seed, phase, entries, policy = phase === 0 ? skillPolicy(0,{opportunities:[]}) : null) {
        if (!policy?.remainingOffers) return new Set();
        const eligible = offers().eligible(entries);
        const availableSlots = eligible.length >= 2 ? eligible.length-1 : eligible.length;
        const candidates = eligible.map(({id})=>({id,score:skillScore(seed,phase,id)}))
            .filter(({score})=>score < policy.probability*0x100000000);
        // Use the seed's scores to resolve surplus candidates, independent of map order.
        candidates.sort((a,b)=>a.score-b.score || (a.id===b.id?0:a.id<b.id?-1:1));
        return new Set(candidates.slice(0,Math.min(policy.remainingOffers,availableSlots)).map(({id})=>id));
    }
    // Apply the configured minimum after the natural draw. Unlike the natural
    // draw, this guarantee may use the slot reserved for common rewards.
    function applySkillMinimum(seed, phase, entries, selected, policy) {
        const eligible = offers().eligible(entries);
        const skills = new Set(selected);
        const minimum = policy?.minimum ?? 0;
        const goal = Math.min(minimum, eligible.length, Math.max(0,policy?.remainingOffers ?? 0));
        if (skills.size < goal) {
            const pending = eligible.filter(entry=>!skills.has(entry.id))
                .map(entry=>({id:entry.id,score:skillScore(seed,phase,entry.id)}))
                .sort((a,b)=>a.score-b.score || (a.id===b.id?0:a.id<b.id?-1:1));
            for (const {id} of pending.slice(0,goal-skills.size)) skills.add(id);
        }
        return Object.freeze({skills, deficit:Math.max(0,minimum-skills.size)});
    }
    // By phase. rarity: from the rarest to the most common; the shares add up to one. convert: when the puzzles cannot carry the
    // whole target, treasures of optional rooms do (AdventureRewardRuntime).
    const equipmentBudgets = Object.freeze([
        {minimum:1, extraChance:.2, rarity:Object.freeze({uncommon:.25, common:.75})},
        {minimum:1, extraChance:.4, convert:true, rarity:Object.freeze({rare:.1, uncommon:.45, common:.45})}
    ].map(Object.freeze));
    // u in [0,1). The last one also takes what rounding leaves.
    function rarityOf(shares, u) {
        const names = Object.keys(shares);
        for (const name of names) if ((u -= shares[name]) < 0) return name;
        return names.at(-1);
    }
    // Which sources receive the phase equipment. A planned arena has already won its place.
    function equipmentSources(seed, phase, sources, functionalCount = 0) {
        const budget = equipmentBudgets[phase];
        if (!budget) return null;
        // FNV alone is visibly biased over these similar keys: finish with an avalanche mix.
        const draw = key => {
            let n = hash(`${seed}:${phase}:${key}:equipment-v1`);
            n = Math.imul(n^(n>>>16),0x85ebca6b);
            n = Math.imul(n^(n>>>13),0xc2b2ae35);
            return ((n^(n>>>16))>>>0)/0x100000000;
        };
        const target = budget.minimum + (draw('extra') < budget.extraChance ? 1 : 0);
        const ranked = sources.map(source => ({source, score:draw(source.id+':source')}))
            .sort((a,b) => a.score-b.score || (a.source.id<b.source.id?-1:1));
        const need = Math.max(0,target-functionalCount);
        const reserved = ranked.filter(r => r.source.family === 'arena').slice(0,need);
        const kept = new Set([...reserved, ...ranked.filter(r => r.source.family !== 'arena').slice(0,need-reserved.length)]);
        return {draw, target, chosen:ranked.filter(r => kept.has(r))};
    }
    const arenaId = (phase, mapId) => `phase:${phase}:map:${mapId}:arena`;
    // Would the arena be drawn among the sources of this plan (the one that would exist without it)?
    // shortcut: the plan does not know which skills the partida already took, so the arena counts on a clean history; hand them over in the configuration if its share ever matters.
    function arenaWins(pkg, mapId) {
        const phase = pkg.phaseId, D = get('AdventureFunctionalDependencies');
        const bound = new Set((D.directed(pkg) ? D.bindings(pkg) : []).map(b => b.sourceId));
        const entries = [...pkg.puzzles.registry.entries, ...(pkg.extraPuzzle?.entry ? [pkg.extraPuzzle.entry] : [])];
        const eligible = offers().eligible(entries,bound), policy = skillPolicy(phase,{opportunities:[]});
        const {skills} = applySkillMinimum(pkg.seed,phase,eligible,selectPuzzleSkills(pkg.seed,phase,eligible,policy),policy);
        const env = pkg.environment?.status === 'planned' ? pkg.environment.plan : null;
        const sources = [...eligible.filter(e => !skills.has(e.id)),
            ...(env?.terrains ?? []).filter(t => t.target).map(t => ({id:`phase:${phase}:map:${t.mapId}:lava-treasure`})),
            // Not the 'arena' family here: in this draw it is one more source, not a reservation yet.
            {id:arenaId(phase,mapId), family:'arena-candidate'}];
        return equipmentSources(pkg.seed,phase,sources,env?.boots ? 1 : 0).chosen.some(r => r.source.family === 'arena-candidate');
    }
    return Object.freeze({hash, skillPolicy, selectPuzzleSkills, applySkillMinimum, equipmentBudgets, rarityOf, equipmentSources, arenaId, arenaWins});
});
