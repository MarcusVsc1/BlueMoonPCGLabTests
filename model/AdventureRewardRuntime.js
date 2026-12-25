/* Main-thread projection of published plans and native reward events. */
globalThis.BMAdventureRewardRuntime = (() => {
    'use strict';
    const runs = new WeakMap(), pickups = new WeakMap();
    const {budgets:skillBudgets,supports:materialFamily,eligible:eligiblePuzzles} = BMAdventureSkillOfferPolicy;
    const potionQuantity = Object.freeze({1:1, 2:2, 3:3, 4:4});
    const skillChoice = Object.freeze({type:'skill-choice',category:'skill',quantity:1});
    function skillPolicy(phase, history, budgets = skillBudgets) {
        const budget = budgets[phase];
        if (!budget) return null;
        const {target, limit, minimum = 0} = budget;
        const previousTarget = budgets[phase-1]?.target ?? 0;
        let offered = 0, acquired = 0;
        for (const row of history.opportunities) {
            if (row.phase >= phase || row.category !== skillChoice.category) continue;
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
    const firstPhaseSkillPolicy = skillPolicy(0,{opportunities:[]});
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
    function selectPuzzleSkills(seed, phase, entries, policy = phase === 0 ? firstPhaseSkillPolicy : null) {
        if (!policy?.remainingOffers) return new Set();
        const eligible = eligiblePuzzles(entries);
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
        const eligible = eligiblePuzzles(entries);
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
    // 15E.2C: money draws use their own keys, so the other rewards keep their relative odds.
    const unit = key => ((Math.imul(hash(key),1664525)+1013904223) >>> 0)/0x100000000;
    function moneyValue(key, rank, phase) {
        const M = globalThis.BMAdventureMoney;
        return M && unit(key+':money-v1') < M.economy.materialMoneyChance
            ? M.rollValue(rank, phase+1, unit(key+':money-value-v1')) : 0;
    }
    // Optional-room hearts; every map that has one is guarded.
    const treasureValue = (seed, phase, map, p) => moneyValue(`${seed}:${phase}:${map}:${p.x},${p.y}:treasure`,'guarded',phase);
    // 15E.4E: the treasure ringed by lava is one more material source, with a level 1 puzzle's money and
    // potions and never a skill.
    const lavaTreasure = 'lava-treasure', lavaItems = new WeakMap();
    function selectMaterial(seed, phase, entry, quantities = potionQuantity) {
        if (!materialFamily(entry.family) && entry.family !== lavaTreasure) return null;
        const level = entry.level ?? 1;
        const quantity = quantities[level];
        if (!Number.isInteger(level) || level < 1 || level > 4 || !Number.isSafeInteger(quantity) || quantity < 1)
            throw Error('Nível ou quantidade de recompensa inválido');
        const types = level <= 2 && entry.family === 'spikes'
            ? ['heart','hp-potion','mana-potion'] : ['hp-potion','mana-potion'];
        const value = moneyValue(`${seed}:${phase}:${entry.id}`, level <= 2 ? 'puzzleSimple' : 'puzzleComplex', phase);
        if (value) return Object.freeze({type:'money', category:'money', quantity:1, value});
        const key = `${seed}:${phase}:${entry.id}:material-v1`;
        const limit = Math.floor(0x100000000 / types.length) * types.length;
        let attempt = 0, draw;
        do { draw = hash(key+(attempt?`:${attempt}`:'')); attempt++; } while (draw >= limit);
        const type = types[draw % types.length];
        return Object.freeze({type, category:type === 'heart' ? 'recovery' : 'consumable',
             quantity:type === 'heart' ? 1 : quantity});
    }
    // 15E.4A plans the F1 equipment; 15E.4B delivers it as the puzzle's only material reward.
    const equipmentBudgets = Object.freeze([Object.freeze({minimum:1, extraChance:.2, uncommonChance:.25})]);
    // sources: corner puzzles whose reward is neither a skill nor a functional binding.
    // functional: slots of the equipment the phase already offers, which shares the budget.
    function planEquipment(seed, phase, sources, functional = [], cornerPuzzles = sources.length) {
        const budget = equipmentBudgets[phase];
        if (!budget) return null;
        const E = globalThis.BMAdventureEquipment;
        // FNV alone is visibly biased over these similar keys: finish with an avalanche mix.
        const draw = key => {
            let n = hash(`${seed}:${phase}:${key}:equipment-v1`);
            n = Math.imul(n^(n>>>16),0x85ebca6b);
            n = Math.imul(n^(n>>>13),0xc2b2ae35);
            return ((n^(n>>>16))>>>0)/0x100000000;
        };
        const target = budget.minimum + (draw('extra') < budget.extraChance ? 1 : 0);
        const offered = Object.fromEntries(E.slots.map(slot => [slot,0]));
        for (const slot of functional) offered[slot]++;
        const offers = sources.map(source => ({source, score:draw(source.id+':source')}))
            .sort((a,b) => a.score-b.score || (a.source.id<b.source.id?-1:1))
            .slice(0, Math.max(0,target-functional.length))
            .map(({source}) => {
                // A slot weighs 1/(1+times already offered in the phase).
                const weights = E.slots.map(slot => 1/(1+offered[slot]));
                let pick = draw(source.id+':slot')*weights.reduce((a,b)=>a+b), i = 0;
                while (i < weights.length-1 && pick >= weights[i]) pick -= weights[i++];
                const slot = E.slots[i];
                offered[slot]++;
                const rarity = draw(source.id+':rarity') < budget.uncommonChance ? 'uncommon' : 'common';
                const pool = Object.keys(E.catalog).map(id => E.get(id)).filter(item => item.slot === slot && item.rarity === rarity && item.id !== 'sword-iron'); // the initial sword is never offered
                const item = pool[Math.floor(draw(source.id+':item')*pool.length)];
                return Object.freeze({source:source.id, map:source.mapId, family:source.family,
                    itemId:item.id, slot, rarity, level:0, replaces:source.replaces});
            });
        const deficit = Math.max(0, target-functional.length-offers.length);
        return Object.freeze({target, functional:Object.freeze([...functional]), offers:Object.freeze(offers), deficit,
            cause:!deficit ? null : !cornerPuzzles ? 'no-corner-puzzle' : 'sources-used-by-skills'});
    }
    const identity = spec => BMAdventureRewardHistory.id(spec);
    const active = s => s?._bmMode === 'adventure' && !!s._bmAdventure && s.stageIndex === s._bmAdventure.stageIndex;
    function state(s) {
        const run = s?._bmAdventure;
        if (!run) return null;
        if (!runs.has(run)) runs.set(run, {ledger: BMAdventureRewardHistory.create(), phases: new Map(),
            phaseStarts: new Map(), drops: new Map()});
        return runs.get(run);
    }
    function phaseStart(h,phase) {
        if (!h.phaseStarts.has(phase)) h.phaseStarts.set(phase,h.ledger.snapshot({category:skillChoice.category}));
        return h.phaseStarts.get(phase);
    }
    function mapKey(map, key) { return JSON.stringify([map, key]); }
    function encounterSource(p) { return `encounter:${p.x},${p.y}:${p.kind}`; }
    function prepare(s, pkg, production, quantities = potionQuantity, budgets = skillBudgets) {
        if (!active(s) || !BMAdventurePhaseMaterialization.isPrepared(pkg) ||
            pkg.phaseId !== s._bmAdventure.phaseIndex || pkg.seed !== s._bmAdventure.seed) {
            throw Error('Plano de recompensas não validado para a fase atual');
        }
        const run = s._bmAdventure, h = state(s), phase = pkg.phaseId;
        const rows = [], puzzleKeys = new Map(), puzzleMaterials = new Map(), targets = new Map();
        const bindings = new Map();
        for (const map of pkg.mapIds) {
            const binding = BMAdventureFunctionalRewardRuntime.bindingFor(pkg, map);
            if (binding) bindings.set(binding.targetId, binding);
        }
        const boundPuzzles = new Set([...bindings.values()].map(b => b.sourceId));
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
        const eligible = eligiblePuzzles(pkg.puzzleIndex.all,boundPuzzles);
        const policy = skillPolicy(phase,phaseStart(h,phase),budgets);
        const natural = selectPuzzleSkills(pkg.seed,phase,eligible,policy);
        const {skills,deficit} = applySkillMinimum(pkg.seed,phase,eligible,natural,policy);
        if (deficit > 0) throw Error('Plano não atende ao mínimo de ofertas de habilidade');
        const env = pkg.environment;
        // Functional equipment already offered by the phase shares the budget.
        const functional = env?.status === 'planned'
            ? [...(env.plan.boots ? ['boots'] : []), ...env.plan.terrains.filter(t => t.target && !production).map(() => 'sword')] : [];
        const materials = eligible.map(entry => ({entry,
            material:skills.has(entry.id)?skillChoice:selectMaterial(pkg.seed,phase,entry,quantities)}));
        const lavaCells = new Map();
        if (production && env?.status === 'planned') for (const terrain of env.plan.terrains) if (terrain.target) {
            const mapId = terrain.mapId, entry = {id:`phase:${phase}:map:${mapId}:${lavaTreasure}`, mapId, family:lavaTreasure, level:1};
            lavaCells.set(mapId, terrain.target.cell);
            materials.push({entry, material:selectMaterial(pkg.seed,phase,entry,quantities)});
        }
        const equipment = planEquipment(pkg.seed,phase,materials.filter(m => m.material !== skillChoice)
            .map(({entry,material}) => ({id:entry.id, mapId:entry.mapId, family:entry.family,
                replaces:Object.freeze({type:material.type, category:material.category})})),functional,eligible.length+lavaCells.size);
        for (let {entry,material} of materials) {
            const offer = equipment?.offers.find(o => o.source === entry.id);
            if (offer) material = Object.freeze({type:offer.itemId, category:'equipment', quantity:1});
            const key = puzzle(entry,material.category,material.type,{level:entry.level ?? 1,quantity:material.quantity});
            puzzleMaterials.set(mapKey(entry.mapId,entry.family),materialGroup(material,key));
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
        if (env?.status === 'planned') {
            const {boots, terrains, mechanisms} = env.plan;
            for (const offer of [boots,...(production ? [] : env.testOffers)].filter(Boolean)) {
                const wet = terrains.find(t => t.target)?.mapId ?? terrains[0]?.mapId ?? offer.mapId;
                const bootsOffer = offer.id === 'lava-boots';
                target(offer.mapId,offer.id,'equipment',bootsOffer ? 'anti-lava-boots' : offer.id,
                    bootsOffer ? {kind:'boots',targetId:offer.id,targetMap:wet} : null);
            }
            for (const terrain of terrains) if (terrain.target && !production) {
                target(terrain.mapId,'lava-reward:'+terrain.mapId,'equipment','lava-reward',null);
            }
            for (const mechanism of mechanisms) if (mechanism.cell) {
                const map = mechanism.mapId, id = 'lava-device:'+map;
                target(map,id,'mechanism','lava-drain',{kind:'lever',targetId:id,targetMap:map});
            }
        }
        for (const map of pkg.mapIds) for (const reward of pkg.record(map).encounter?.rewards ?? []) {
            const money = treasureValue(pkg.seed,phase,map,reward);
            add(map,encounterSource(reward),money ? 'money' : 'recovery',money ? 'money' : reward.kind);
        }
        const commit = h.ledger.prepare(rows, true);
        return () => {
            if (s._bmAdventure !== run || run.phaseIndex !== phase || !commit()) return;
            h.phases.set(phase,{puzzleKeys, puzzleMaterials, targets, skillPolicy:policy, equipment, lavaCells});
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
    function materialGroup(material,key) {
        return {...material,key,available:new WeakSet(),acquired:new WeakSet(),availableCount:0,acquiredCount:0};
    }
    // First visit of the lava map: the items join the stage and the red chest holds them.
    function mountLavaTreasure(s) {
        const c = context(s), cell = c?.plan?.lavaCells.get(c.map);
        if (!cell || lavaItems.has(s.map)) return false;
        const items = createPuzzleItems(s,lavaTreasure,cell.x,cell.y);
        lavaItems.set(s.map, items);
        s.estagio.sprites.push(...items); s.incluirInimigos();
        return true;
    }
    const lavaReward = s => { const items = lavaItems.get(s.map); return items ? {items} : null; };
    function createPuzzleItems(s, family, x, y, level) {
        if (!materialFamily(family) && family !== lavaTreasure) return [];
        const c = context(s);
        if (!c) return [s.gamer.criarPoder('heart',x,y)];
        let group = c.plan?.puzzleMaterials.get(mapKey(c.map,family));
        if (!group) {
            // The native local path can plan a single puzzle without publishing a phase package.
            const source = `phase:${c.phase}:map:${c.map}:${family}`;
            level ??= globalThis.BMAdventurePhases?.naturalPuzzleSelection(s)?.level ?? 1;
            const entry = {id:source,family,level};
            const policy = c.plan ? null : skillPolicy(c.phase,phaseStart(c.h,c.phase));
            const skillPlanned = selectPuzzleSkills(s._bmAdventure.seed,c.phase,[entry],policy).has(source) &&
                c.h.ledger.snapshot({phase:c.phase,category:skillChoice.category}).opportunities.length < policy.remainingOffers;
            const material = skillPlanned?skillChoice:selectMaterial(s._bmAdventure.seed,c.phase,entry);
            const spec = {phase:c.phase,map:c.map,source,family,level,...material};
            group = materialGroup(material,c.h.ledger.record(spec));
        }
        return Array.from({length:group.quantity},()=>{
            let item;
            if (group.type === skillChoice.type) {
                item = new Sprite({x:x*32+16,y:y*32+16,w:24,h:24,vm:0,
                    props:{tipo:'poder',skillRewardId:`puzzle-skill:${group.key}`},
                    desenhar(ctx=this.scene.ctx){
                        BMAdventureSkillChoiceMenu.drawMarker(ctx,this.scene,this.x-this.scene.cameraX,this.y-this.scene.cameraY,this._bmChestLocked);
                    }});
            } else if (group.category === 'equipment') {
                const slot = BMAdventureEquipment.get(group.type).slot;
                item = new Sprite({x:x*32+16,y:y*32+16,w:24,h:24,vm:0,
                    props:{tipo:'poder',equipmentId:group.type,equipmentRewardId:`puzzle-equipment:${group.key}`},
                    desenhar(ctx=this.scene.ctx){
                        BMAdventureEquipmentMenu.drawOffer(this.scene,ctx,{x:this.x,y:this.y,still:this._bmChestLocked},slot);
                    }});
            } else {
                item = group.type === 'heart' ? s.gamer.criarPoder('heart',x,y)
                    : group.type === 'money' ? BMAdventureMoney.pickup(group.value,x,y)
                    : BMAdventureConsumables.createPickup(group.type,x,y);
            }
            pickups.set(item,{run:s._bmAdventure,map:s.map,phase:c.phase,key:group.key,material:group});
            return item;
        });
    }
    function tagPuzzle(s, family, item, level) {
        const c = context(s);
        if (!c || !materialFamily(family)) return;
        if (pickups.has(item)) return;
        if (globalThis.BMAdventureConsumables?.definition(item)) {
            runtimePickup(s,item,`puzzle:${family}`,'consumable',item.props.consumableId,{family,level:level ?? null});
            return;
        }
        const key = c.plan?.puzzleKeys.get(mapKey(c.map,family));
        if (key) tag(s,item,key);
        else runtimePickup(s,item,`puzzle:${family}`,'recovery','heart',{family,level:level ?? null});
    }
    function treasure(s,p) {
        const c = context(s);
        return c ? treasureValue(s._bmAdventure.seed,c.phase,c.map,p) : 0;
    }
    function tagEncounter(s,item,p) {
        const money = item.props?.moneyValue;
        runtimePickup(s,item,encounterSource(p),money ? 'money' : 'recovery',money ? 'money' : p.kind);
    }
    function tagDrop(s,item,kind) {
        const c = context(s);
        if (!c) return;
        const area = mapKey(c.phase,c.map), ordinal = (c.h.drops.get(area) ?? 0) + 1;
        c.h.drops.set(area,ordinal);
        runtimePickup(s,item,`enemy-drop:${ordinal}`,kind==='heart'?'recovery':'consumable',kind);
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
        if (ref.material && (event === 'available' || event === 'acquired')) {
            const group=ref.material, seen=group[event], counter=event+'Count';
            if (seen.has(item)) return false;
            const total=group[counter]+1;
            if (!state(s).ledger.set(ref.key,event,total)) return false;
            seen.add(item);group[counter]=total;return true;
        }
        return state(s).ledger.set(ref.key,event,1);
    }
    function canChooseSkill(s,item) {
        const ref = pickups.get(item);
        if (!(ref?.material?.type === skillChoice.type && active(s) &&
            ref.run === s._bmAdventure && ref.map === s.map && s.pc?.vidas > 0 && s.spritesPoder.includes(item) &&
            ref.material.available.has(item) && !ref.material.acquired.has(item) &&
            !BMAdventurePhases.transitioning(s) && (globalThis.BMMimicDungeonRuntime?.canCollect(s,item)??true))) return false;
        const c = context(s);
        if (!c || ref.phase !== c.phase) return false;
        const policy = c.plan ? c.plan.skillPolicy : skillPolicy(c.phase,phaseStart(c.h,c.phase));
        const history = c.h.ledger.snapshot({phase:c.phase,category:skillChoice.category});
        return policy !== null && history.outcome === null && !history.closedPhases.includes(c.phase) &&
            history.totals.acquired < policy.remainingOffers;
    }
    // A conventional equipment pickup Lyra may take now.
    function canTakeEquipment(s,item) {
        const ref = pickups.get(item);
        return !!(ref?.material?.category === 'equipment' && active(s) && ref.run === s._bmAdventure && ref.map === s.map &&
            s.pc?.vidas > 0 && s.spritesPoder.includes(item) && !s.toRemove.includes(item) && !item._bmChestLocked &&
            ref.material.available.has(item) && !ref.material.acquired.has(item) &&
            !BMAdventurePhases.transitioning(s) && (globalThis.BMMimicDungeonRuntime?.canCollect(s,item)??true));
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
            if (h.ledger.closePhase(phase)) {
                h.phaseStarts.delete(phase);
                phaseStart(h,phase+1);
            }
            h.phases.delete(phase);
            h.drops.clear();
        }
    }
    function finish(s,reason) {
        if (s?._bmAdventure) {
            const h = state(s);
            h.ledger.finish(s._bmAdventure.phaseIndex,reason);
            h.phases.clear();
            h.phaseStarts.clear();
            h.drops.clear();
        }
    }
    const noSkillDeficits = Object.freeze([]);
    function snapshot(s,filter) {
        const base=(state(s)?.ledger ?? BMAdventureRewardHistory.create()).snapshot(filter);
        return Object.freeze({...base,skillDeficits:noSkillDeficits});
    }
    const equipmentPlan = s => context(s)?.plan?.equipment ?? null;
    return Object.freeze({planEquipment, equipmentPlan, equipmentBudgets, prepare, snapshot, selectMaterial, selectPuzzleSkills, applySkillMinimum, skillPolicy, skillBudgets, potionQuantity, createPuzzleItems, mountLavaTreasure, lavaReward, treasure, treasureValue, canChooseSkill, canTakeEquipment, runtimePickup, tagPuzzle, tagEncounter, tagDrop, tagTarget,
        completeTarget, release, acquireOffer, closePhase, finish,
        mounted: (s,item) => itemEvent(s,item,'available'),
        acquired: (s,item) => itemEvent(s,item,'acquired'),
        complete: (s,item) => itemEvent(s,item,'complete')});
})();
