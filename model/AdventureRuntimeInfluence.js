/* Runtime structural influence. Derived data only; the live Grid remains the
 * authority via AdventureNavigation. Planning never uses this cache. */
(function(root,factory){
    const api=factory(typeof module==='object'&&module.exports?require('./AdventureInfluence'):root.BMAdventureInfluence);
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BMAdventureRuntimeInfluence=api;
})(globalThis,function(I){
    'use strict';
    // Snapshot identity is unique to a Grid and revision. Anchor identity is
    // unique to a planning descriptor. Weak keys allow discarded phases to GC.
    const cache=new WeakMap(), names=Object.freeze(['entries','portals','exits']);
    function onFloor(m,p){return !!p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&m[p.y]?.[p.x]===0;}
    function structural(view,anchors){
        if(!view||!Array.isArray(view.matrix)||!anchors)throw Error('Snapshot de influência inválido');
        let byAnchors=cache.get(view);if(!byAnchors){byAnchors=new WeakMap();cache.set(view,byAnchors);}
        let result=byAnchors.get(anchors);if(result)return result;
        const m=view.matrix,sources={},blockedSources={};
        for(const key of names){
            // A closed portal/start anchor is not a BFS seed. Keep its original
            // position for diagnostics, never move it or alter the portal state.
            sources[key]=Object.freeze(anchors[key].filter(p=>onFloor(m,p)).map(p=>Object.freeze({...p})));
            blockedSources[key]=Object.freeze(anchors[key].filter(p=>!onFloor(m,p)).map(p=>Object.freeze({...p})));
        }
        Object.freeze(sources);Object.freeze(blockedSources);
        const fields=I.structural(m,sources),summary=Object.freeze(Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Object.freeze(I.summary(v))])));
        result=Object.freeze({m,sources,blockedSources,fields,summary,basis:'runtime',profile:view.profile??'ground',terrainRevision:view.revision});
        byAnchors.set(anchors,result);return result;
    }
    return Object.freeze({structural,onFloor});
});
