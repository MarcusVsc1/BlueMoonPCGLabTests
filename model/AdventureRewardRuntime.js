/* Main-thread projection of published plans and native reward events. */
globalThis.BMAdventureRewardRuntime = (() => {
    'use strict';
    const runs = new WeakMap(), pickups = new WeakMap();
    const {budgets:skillBudgets,supports:materialFamily,eligible:eligiblePuzzles} = BMAdventureSkillOfferPolicy;
    const Selection = BMAdventureRewardSelection;
    const {skillPolicy,selectPuzzleSkills,applySkillMinimum,equipmentBudgets} = Selection;
    function hash(key) { return Selection.hash(key); }
    const potionQuantity = Object.freeze({1:1, 2:2, 3:3, 4:4});
    const skillChoice = Object.freeze({type:'skill-choice',category:'skill',quantity:1});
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
    // 15E.4A plans the equipment; 15E.4B delivers it as the puzzle's only material reward.
    // sources: corner puzzles whose reward is neither a skill nor a functional binding.
    // functional: slots of the equipment the phase already offers, which shares the budget.
    function planEquipment(seed, phase, sources, functional = [], cornerPuzzles = sources.length) {
        const picked = Selection.equipmentSources(seed,phase,sources,functional.length);
        if (!picked) return null;
        const {draw,target} = picked, E = globalThis.BMAdventureEquipment, budget = equipmentBudgets[phase];
        const offered = Object.fromEntries(E.slots.map(slot => [slot,0]));
        for (const slot of functional) offered[slot]++;
        const offers = picked.chosen
            .map(({source}) => {
                // A slot weighs 1/(1+times already offered in the phase).
                const weights = E.slots.map(slot => 1/(1+offered[slot]));
                let pick = draw(source.id+':slot')*weights.reduce((a,b)=>a+b), i = 0;
                while (i < weights.length-1 && pick >= weights[i]) pick -= weights[i++];
                const slot = E.slots[i];
                offered[slot]++;
                const rarity = Selection.rarityOf(budget.rarity,draw(source.id+':rarity'));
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
    // A phase with no optional-room reward at all still gets its gray chest: the farthest cell from the portals, with free
    // floor all around so that the chest never closes a way, away from enemies and puzzles and never in a room with an
    // obstacle or the arena. A free optional room comes first, then a main one, then one with a puzzle; the entry is the last.
    function secondarySpot(pkg) {
        const used = BMAdventurePhaseTopology.obstacleMaps(pkg);
        used.add(pkg.arena?.mapId);
        const puzzles = id => pkg.puzzleIndex.all.filter(e => e.mapId === id).map(e => e.plan.rect);
        const rank = id => id === pkg.graph.entry ? 3 : puzzles(id).length ? 2 : Number(pkg.graph.nodes.find(n => n.id === id).role !== 'optional');
        for (const map of pkg.mapIds.filter(id => !used.has(id)).sort((a,b) => rank(a)-rank(b) || a-b)) {
            const m = pkg.permanentMatrix(map), {descriptor,encounter} = pkg.record(map);
            const far = BMAdventureInfluence.distance(m,descriptor.portals), enemies = encounter?.enemies ?? [], rects = puzzles(map);
            let best = null;
            for (let y = 1; y < m.length-1; y++) for (let x = 1; x < m[0].length-1; x++) {
                if ([-1,0,1].some(b => [-1,0,1].some(a => m[y+b][x+a] !== 0)) || !(far[y][x] >= 4) ||
                    enemies.some(e => Math.abs(e.x-x)+Math.abs(e.y-y) < 3) ||
                    rects.some(r => x >= r.x-2 && x < r.x+r.w+2 && y >= r.y-2 && y < r.y+r.h+2)) continue;
                if (!best || far[y][x] > best.far) best = {x,y,far:far[y][x]};
            }
            if (best) return {map, x:best.x, y:best.y, kind:'heart'};
        }
        return null;
    }
    function prepare(s, pkg, production, quantities = potionQuantity, budgets = skillBudgets) {
        if (!active(s) || !BMAdventurePhaseMaterialization.isPrepared(pkg) ||
            pkg.phaseId !== s._bmAdventure.phaseIndex || BMAdventurePlanningRecovery.playerSeed(pkg) !== BMAdventureCampaign.planningSeed(s._bmAdventure)) {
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
        if (pkg.arena && !pkg.arena.directed) materials.push({material:Object.freeze({type:'none',category:'none'}),
            entry:{id:Selection.arenaId(phase,pkg.arena.mapId), mapId:pkg.arena.mapId, family:'arena', level:1}});
        const equipment = planEquipment(pkg.seed,phase,materials.filter(m => m.material !== skillChoice)
            .map(({entry,material}) => ({id:entry.id, mapId:entry.mapId, family:entry.family,
                replaces:Object.freeze({type:material.type, category:material.category})})),functional,eligible.length+lavaCells.size);
        for (let {entry,material} of materials) {
            const offer = equipment?.offers.find(o => o.source === entry.id);
            if (offer) material = Object.freeze({type:offer.itemId, category:'equipment', quantity:1});
            if (entry.family === 'arena' && !offer) continue;
            const key = puzzle(entry,material.category,material.type,{level:entry.level ?? 1,quantity:material.quantity});
            puzzleMaterials.set(mapKey(entry.mapId,entry.family),materialGroup(material,key));
        }
        // 15E.4F.1: the directed arena's equipment is fixed now, by the same rules, outside the shared budget.
        if (pkg.arena?.directed) {
            const entry = {id:Selection.arenaId(phase,pkg.arena.mapId), mapId:pkg.arena.mapId, family:'arena', level:1};
            const [offer] = planEquipment(pkg.seed,phase,[{...entry,replaces:Object.freeze({type:'none',category:'none'})}]).offers;
            const material = Object.freeze({type:offer.itemId, category:'equipment', quantity:1});
            const key = puzzle(entry,material.category,material.type,{level:1,quantity:1});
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
        const treasures = pkg.mapIds.flatMap(map => (pkg.record(map).encounter?.rewards ?? []).map(reward =>
            ({map, reward, id:`${map}:${encounterSource(reward)}`, money:treasureValue(pkg.seed,phase,map,reward) > 0})));
        // 15M.1D.3: every phase offers at least one equipment. When nothing above does, an optional-room treasure becomes
        // it: a monetary gray chest if there is one, a heart otherwise.
        const converted = [];
        const convert = (sources,offered) => {
            const offer = planEquipment(pkg.seed,phase,sources.map(t => ({id:t.id, mapId:t.map})),offered)?.offers[0];
            if (offer) converted.push({...sources.find(t => t.id === offer.source), itemId:offer.itemId, slot:offer.slot});
        };
        if (!functional.length && !equipment?.offers.length && !pkg.arena?.directed) {
            if (!treasures.length) {
                const spot = secondarySpot(pkg);
                if (spot) treasures.push({map:spot.map, reward:spot, id:`${spot.map}:${encounterSource(spot)}`, money:true, added:true});
            }
            const paid = treasures.filter(t => t.money);
            convert(paid.length ? paid : treasures,[]);
        }
        // 15M.3.1: the additional one that was drawn and found no puzzle: a monetary treasure first, then a heart. Never a chest of its own.
        const offered = [...functional,...(equipment?.offers ?? []).map(o => o.slot),...converted.map(t => t.slot)];
        if (equipmentBudgets[phase]?.convert && offered.length && offered.length < equipment.target) {
            const left = treasures.filter(t => !t.added && !converted.some(c => c.id === t.id)), paid = left.filter(t => t.money);
            if (left.length) convert(paid.length ? paid : left,offered);
        }
        for (const t of treasures) {
            const gear = converted.find(c => c.id === t.id);
            if (gear) {
                const key = add(t.map,encounterSource(t.reward),'equipment',gear.itemId,{quantity:1});
                gear.material = materialGroup({type:gear.itemId, category:'equipment', quantity:1},key);
            } else add(t.map,encounterSource(t.reward),t.money ? 'money' : 'recovery',t.money ? 'money' : t.reward.kind);
        }
        const commit = h.ledger.prepare(rows, true);
        return () => {
            if (s._bmAdventure !== run || run.phaseIndex !== phase || !commit()) return;
            h.phases.set(phase,{puzzleKeys, puzzleMaterials, targets, skillPolicy:policy, equipment, lavaCells, converted, seed:pkg.seed});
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
    function equipmentItem(id, rewardId, x, y) {
        const slot = BMAdventureEquipment.get(id).slot;
        return new Sprite({x:x*32+16,y:y*32+16,w:24,h:24,vm:0,
            props:{tipo:'poder',equipmentId:id,equipmentRewardId:rewardId},
            desenhar(ctx=this.scene.ctx){
                BMAdventureEquipmentMenu.drawOffer(this.scene,ctx,{x:this.x,y:this.y,still:this._bmChestLocked},slot);
            }});
    }
    // 15J: the equipment of a boss belongs to the phase, not to a map (-1), and to no puzzle budget.
    function createBossItem(s, source, id, x, y) {
        const c = context(s);
        if (!c) return null;
        const spec = {phase:c.phase,map:-1,source,category:'equipment',type:id,quantity:1};
        if (c.h.ledger.has(identity(spec))) return null;
        const key = c.h.ledger.record(spec), item = equipmentItem(id,`boss-equipment:${key}`,x,y);
        pickups.set(item,{run:s._bmAdventure,map:s.map,phase:c.phase,key,material:materialGroup({type:id,category:'equipment',quantity:1},key)});
        return item;
    }
    function createPuzzleItems(s, family, x, y, level) {
        if (!materialFamily(family) && family !== lavaTreasure && family !== 'arena') return [];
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
                item = equipmentItem(group.type,`puzzle-equipment:${group.key}`,x,y);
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
        return c ? treasureValue(c.plan?.seed ?? s._bmAdventure.seed,c.phase,c.map,p) : 0;
    }
    const convertedHere = s => { const c = context(s); return c?.plan?.converted.filter(g => g.map === c.map) ?? []; };
    // The optional-room treasure that carries an equipment of the phase, ready for its gray chest.
    function treasureEquipment(s,p) {
        const g = convertedHere(s).find(g => g.reward.x === p.x && g.reward.y === p.y);
        if (!g) return null;
        const item = equipmentItem(g.itemId,`treasure-equipment:${g.material.key}`,p.x,p.y);
        pickups.set(item,{run:s._bmAdventure,map:s.map,phase:s._bmAdventure.phaseIndex,key:g.material.key,material:g.material});
        return item;
    }
    const addedTreasure = s => convertedHere(s).filter(g => g.added).map(g => g.reward);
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
    return Object.freeze({planEquipment, equipmentPlan, equipmentBudgets, prepare, snapshot, selectMaterial, selectPuzzleSkills, applySkillMinimum, skillPolicy, skillBudgets, potionQuantity, createPuzzleItems, createBossItem, mountLavaTreasure, lavaReward, treasure, treasureEquipment, addedTreasure, treasureValue, canChooseSkill, canTakeEquipment, runtimePickup, tagPuzzle, tagEncounter, tagDrop, tagTarget,
        completeTarget, release, acquireOffer, closePhase, finish,
        mounted: (s,item) => itemEvent(s,item,'available'),
        acquired: (s,item) => itemEvent(s,item,'acquired'),
        complete: (s,item) => itemEvent(s,item,'complete')});
})();
