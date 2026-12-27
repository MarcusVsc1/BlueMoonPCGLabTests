/* Ledger of material opportunities. No planner, scene, sprites or delivery logic. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.BMAdventureRewardHistory = api;
})(globalThis, function () {
    'use strict';
    const text = value => typeof value === 'string' && value.length > 0;
    const index = value => Number.isSafeInteger(value) && value >= 0;
    const id = ({phase, map, source, category, type}) =>
        JSON.stringify([phase, map, source, category, type]);

    function specification(raw) {
        const {phase, map, source, category, type, quantity = 1, required = false,
            family = null, level = null, dependency = null} = raw;
        if (!index(phase) || !(map === -1 || index(map)) || ![source, category, type].every(text) ||
            !index(quantity) || !quantity || typeof required !== 'boolean' ||
            (family !== null && !text(family)) || (level !== null && (!family || !index(level) || !level)) ||
            (dependency !== null && (!text(dependency.kind) || !text(dependency.targetId) || !index(dependency.targetMap))) ||
            ['maze-passage','mimic-passage','barriers-passage','projectiles-passage','abyss-passage'].includes(family) || (family && dependency?.kind === 'lever' && dependency.targetMap !== map)) {
            throw new TypeError('Oportunidade de recompensa inválida');
        }
        const spec = {phase, map, source, category, type, quantity, required, family, level,
            dependency: dependency && Object.freeze({
                kind: dependency.kind, targetId: dependency.targetId, targetMap: dependency.targetMap
            })};
        return Object.freeze({id: id(spec), ...spec});
    }

    function create() {
        const entries = new Map(), closedPhases = new Set();
        let outcome = null;
        const closed = phase => closedPhases.has(phase) || outcome !== null;
        const same = (left,right) => left.planned === right.planned &&
            JSON.stringify(left.spec) === JSON.stringify(right.spec);

        // Preflight the entire batch before changing the ledger. Publication and
        // the returned commit execute consecutively on the main thread.
        function prepare(raws, planned) {
            if (typeof planned !== 'boolean') throw new TypeError('Origem do registro de recompensa inválida');
            const staged = new Map();
            for (const raw of raws) {
                const spec = specification(raw), row = {spec, planned, available: 0, acquired: 0, sourceCompleted: false};
                if (closed(spec.phase)) throw Error('Fase de recompensa encerrada');
                const prior = staged.get(spec.id) ?? entries.get(spec.id);
                if (prior) {
                    if (!same(prior,row)) throw Error('Oportunidade divergente: ' + spec.id);
                } else staged.set(spec.id, row);
            }
            return () => {
                for (const [key,row] of staged) {
                    if (closed(row.spec.phase)) return false;
                    if (entries.has(key) && !same(entries.get(key),row)) throw Error('Oportunidade divergente: ' + key);
                }
                for (const [key, row] of staged) {
                    if (!entries.has(key)) entries.set(key, row);
                }
                return true;
            };
        }
        function record(raw) {
            const key = id(raw);
            prepare([raw], false)();
            return key;
        }
        function set(key, event, total) {
            const row = entries.get(key);
            if (!row || closed(row.spec.phase)) return false;
            if (event === 'complete') {
                if (!row.spec.family || row.sourceCompleted) return false;
                row.sourceCompleted = true;
                return true;
            }
            if (event !== 'available' && event !== 'acquired') return false;
            const max = event === 'available' ? row.spec.quantity : row.available;
            if (!index(total) || total <= row[event] || total > max) return false;
            row[event] = total;
            return true;
        }
        function closePhase(phase) {
            if (!index(phase) || closed(phase)) return false;
            closedPhases.add(phase);
            return true;
        }
        function finish(phase, reason) {
            if (outcome !== null || !text(reason)) return false;
            closePhase(phase);
            outcome = reason;
            return true;
        }
        function snapshot({phase, category, type, functional, state} = {}) {
            const opportunities = [];
            const totals = {planned: 0, available: 0, acquired: 0, missed: 0, offered: 0};
            for (const {spec, planned, available, acquired, sourceCompleted} of entries.values()) {
                const status = acquired === spec.quantity ? 'acquired' : closed(spec.phase) ? 'missed'
                    : available > acquired ? 'available' : planned ? 'planned' : 'pending';
                if ((phase !== undefined && spec.phase !== phase) || (category !== undefined && spec.category !== category) ||
                    (type !== undefined && spec.type !== type) || (functional !== undefined && !!spec.dependency !== functional) ||
                    (state !== undefined && state !== status)) continue;
                opportunities.push(Object.freeze({...spec, planned, available, acquired, sourceCompleted, state: status}));
                totals.planned += planned ? spec.quantity : 0;
                totals.available += available;
                totals.acquired += acquired;
                totals.missed += status === 'missed' ? spec.quantity - acquired : 0;
                totals.offered += Number(available > 0);
            }
            opportunities.sort((a,b) => a.phase-b.phase || a.map-b.map || (a.id < b.id ? -1 : 1));
            return Object.freeze({opportunities: Object.freeze(opportunities), totals: Object.freeze(totals),
                closedPhases: Object.freeze([...closedPhases].sort((a,b)=>a-b)), outcome});
        }
        return Object.freeze({prepare, record, set, closePhase, finish, snapshot, has: key => entries.has(key)});
    }
    return Object.freeze({create, id});
});
