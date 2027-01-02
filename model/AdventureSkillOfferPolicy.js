/* Shared by phase planning and runtime reward projection. */
(function(root,factory){
    const policy=factory();
    if(typeof module==='object'&&module.exports)module.exports=policy;
    else root.BMAdventureSkillOfferPolicy=policy;
})(globalThis,function(){
    'use strict';
    const budgets=Object.freeze([
        {target:1,limit:2,minimum:1}, {target:3,limit:4,minimum:1}, {target:5,limit:7},
        {target:8,limit:10}, {target:11,limit:14}, {target:14,limit:17}
    ].map(Object.freeze));
    const families=new Set(['sokoban','mirrors','mimic','maze','spikes','barriers','projectiles','abyss']);
    const supports=family=>families.has(family);
    const minimumFor=phase=>budgets[phase]?.minimum??0;
    function eligible(entries,bound=new Set()){
        return entries.filter(({family,id})=>supports(family)&&!bound.has(id));
    }
    function canMeetMinimum(phase,entries,bindings=[]){
        const minimum=minimumFor(phase);
        return !minimum||(minimum<=budgets[phase].limit&&
            eligible(entries,new Set(bindings.map(binding=>binding.sourceId))).length>=minimum);
    }
    return Object.freeze({budgets,supports,minimumFor,eligible,canMeetMinimum});
});
