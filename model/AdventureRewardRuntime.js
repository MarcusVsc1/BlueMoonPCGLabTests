/* Main-thread projection of published plans and native reward events. */
globalThis.BMAdventureRewardRuntime = (() => {
    'use strict';
    const runs = new WeakMap(), pickups = new WeakMap();
    const materialFamilies = new Set(['sokoban','mirrors','mimic','maze','spikes']);
    const identity = spec => BMAdventureRewardHistory.id(spec);
    const active = s => s?._bmMode === 'adventure' && !!s._bmAdventure && s.stageIndex === s._bmAdventure.stageIndex;
    function state(s) {
        const run = s?._bmAdventure;
        if (!run) return null;
        if (!runs.has(run)) runs.set(run, {ledger: BMAdventureRewardHistory.create(), phases: new Map(), drops: new Map()});
        return runs.get(run);
    }
    function mapKey(map, key) { return JSON.stringify([map, key]); }
    function encounterSource(p) { return `encounter:${p.x},${p.y}:${p.kind}`; }
    function prepare(s, pkg, production) {
        if (!active(s) || !BMAdventurePhaseMaterialization.isPrepared(pkg) ||
            pkg.phaseId !== s._bmAdventure.phaseIndex || pkg.seed !== s._bmAdventure.seed) {
            throw Error('Plano de recompensas não validado para a fase atual');
        }
        const run = s._bmAdventure, h = state(s), phase = pkg.phaseId;
        const rows = [], puzzleKeys = new Map(), targets = new Map();
        const bindings = new Map();
        for (const map of pkg.mapIds) {
            const binding = BMAdventureFunctionalRewardRuntime.bindingFor(pkg, map);
            if (binding) bindings.set(binding.targetId, binding);
        }
        const byPuzzle = new Map([...bindings.values()].map(b => [b.sourceId,b]));
        function add(map, source, category, type, extra = {}) {
            const spec = {phase, map, source, category, type, ...extra};
            rows.push(spec);
            return identity(spec);
        }
        function puzzle(entry, category, type, extra) {
            const key = add(entry.mapId, entry.id, category, type,
                {family: entry.family, level: entry.level ?? null, ...extra});
            puzzleKeys.set(mapKey(entry.mapId,entry.family), key);
            return key;
        }
        function target(map, id, category, type, dependency, required = false) {
            const binding = bindings.get(id);
            if (binding && pkg.joint?.proof?.required) required = pkg.joint.proof.required.includes(binding.sourceId);
            const key = binding
                ? puzzle(pkg.puzzleIndex.byId(binding.sourceId), category, type, {
                    dependency:{kind:binding.kind,targetId:binding.targetId,targetMap:binding.targetMap}, required
                })
                : add(map, id, category, type, {dependency, required});
            targets.set(mapKey(map,id), key);
        }
        for (const entry of pkg.puzzleIndex.all) {
            if (materialFamilies.has(entry.family) && !byPuzzle.has(entry.id)) puzzle(entry,'recovery','heart');
        }
        const keys = pkg.keyDoor;
        if (keys?.status === 'planned') for (const door of keys.doors ?? [keys.door]) {
            const required = door.targetComponent === pkg.graph.exit || keys.targets?.includes(pkg.graph.exit) === true;
            target(door.keyMap, door.id, 'key', 'key', {kind:'key',targetId:door.id,targetMap:door.targetMap}, required);
        }
        if (pkg.lever?.status === 'planned') {
            const map = pkg.lever.local.mapId, id = 'local-lever:'+map;
            const impact = pkg.lever.joint?.leverImpact?.find(row => row.mapId === map);
            target(map,id,'mechanism','obstacle-toggle',{kind:'lever',targetId:id,targetMap:map},
                impact?.withoutToggleExitReachable === false);
        }
        const env = pkg.environment;
        if (env?.status === 'planned') {
            const {boots, terrains, mechanisms} = env.plan;
            for (const offer of [boots,...(production ? [] : env.testOffers)].filter(Boolean)) {
                const wet = terrains.find(t => t.target)?.mapId ?? terrains[0]?.mapId ?? offer.mapId;
                const bootsOffer = offer.id === 'lava-boots';
                target(offer.mapId,offer.id,'equipment',bootsOffer ? 'anti-lava-boots' : offer.id,
                    bootsOffer ? {kind:'boots',targetId:offer.id,targetMap:wet} : null);
            }
            for (const terrain of terrains) if (terrain.target) {
                target(terrain.mapId,'lava-reward:'+terrain.mapId,'equipment','lava-reward',null);
            }
            for (const mechanism of mechanisms) if (mechanism.cell) {
                const map = mechanism.mapId, id = 'lava-device:'+map;
                target(map,id,'mechanism','lava-drain',{kind:'lever',targetId:id,targetMap:map});
            }
        }
        for (const map of pkg.mapIds) for (const reward of pkg.record(map).encounter?.rewards ?? []) {
            add(map,encounterSource(reward),'recovery',reward.kind);
        }
        const commit = h.ledger.prepare(rows, true);
        return () => {
            if (s._bmAdventure !== run) return;
            commit();
            h.phases.set(phase,{puzzleKeys, targets});
        };
    }

    function context(s) {
        if (!active(s)) return null;
        const {phaseIndex:phase, mapIndex:map} = s._bmAdventure;
        if (!Number.isSafeInteger(phase) || !Number.isSafeInteger(map)) return null;
        const h = state(s);
        return {h, phase, map, plan:h.phases.get(phase)};
    }
    function tag(s, item, key) {
        if (item && key) pickups.set(item,{run:s._bmAdventure, map:s.map, key});
    }
    function runtimePickup(s, item, source, category, type, extra) {
        const c = context(s);
        if (!c) return;
        const spec = {phase:c.phase,map:c.map,source,category,type,...extra};
        const key = identity(spec);
        if (!c.h.ledger.has(key)) c.h.ledger.record(spec);
        tag(s,item,key);
    }
    function tagPuzzle(s, family, item, level) {
        const c = context(s);
        if (!c || !materialFamilies.has(family)) return;
        if (globalThis.BMAdventureConsumables?.definition(item)) {
            runtimePickup(s,item,`puzzle:${family}`,'consumable',item.props.consumableId,{family,level:level ?? null});
            return;
        }
        const key = c.plan?.puzzleKeys.get(mapKey(c.map,family));
        if (key) tag(s,item,key);
        else runtimePickup(s,item,`puzzle:${family}`,'recovery','heart',{family,level:level ?? null});
    }
    function tagEncounter(s,item,p) { runtimePickup(s,item,encounterSource(p),'recovery',p.kind); }
    function tagDrop(s,item,kind) {
        const c = context(s);
        if (!c) return;
        const area = mapKey(c.phase,c.map), ordinal = (c.h.drops.get(area) ?? 0) + 1;
        c.h.drops.set(area,ordinal);
        runtimePickup(s,item,`enemy-drop:${ordinal}`,'recovery',kind);
    }
    function target(s,id) {
        const c = context(s);
        return c && c.plan?.targets.get(mapKey(c.map,id));
    }
    function tagTarget(s,id,item) { tag(s,item,target(s,id)); }
    function completeTarget(s,id) {
        const key = target(s,id);
        if (key) state(s).ledger.set(key,'complete',1);
    }
    function itemEvent(s,item,event) {
        const ref = pickups.get(item);
        if (!ref || !active(s) || ref.run !== s._bmAdventure || ref.map !== s.map) return false;
        return state(s).ledger.set(ref.key,event,1);
    }
    function release(s,id,grant = false) {
        const key = target(s,id);
        if (!key) return;
        const ledger = state(s).ledger;
        ledger.set(key,'available',1);
        // Lever delivery grants access to the device; it never actuates it.
        if (grant) ledger.set(key,'acquired',1);
    }
    function acquireOffer(s,id) {
        const key = target(s,id);
        if (key) state(s).ledger.set(key,'acquired',1);
    }
    function closePhase(s) {
        if (active(s)) {
            const h = state(s), phase = s._bmAdventure.phaseIndex;
            h.ledger.closePhase(phase);
            h.phases.delete(phase);
            h.drops.clear();
        }
    }
    function finish(s,reason) {
        if (s?._bmAdventure) {
            const h = state(s);
            h.ledger.finish(s._bmAdventure.phaseIndex,reason);
            h.phases.clear();
            h.drops.clear();
        }
    }
    function snapshot(s,filter) {
        return (state(s)?.ledger ?? BMAdventureRewardHistory.create()).snapshot(filter);
    }
    return Object.freeze({prepare, snapshot, runtimePickup, tagPuzzle, tagEncounter, tagDrop, tagTarget,
        completeTarget, release, acquireOffer, closePhase, finish,
        mounted: (s,item) => itemEvent(s,item,'available'),
        acquired: (s,item) => itemEvent(s,item,'acquired'),
        complete: (s,item) => itemEvent(s,item,'complete')});
})();
