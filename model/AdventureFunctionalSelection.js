/* Select existing puzzle sources, then replay the native obstacle and dependency contracts. */
(function(root,factory){
    const common=typeof module==='object'&&module.exports;
    const api=factory(name=>common?require('./'+name):root['BM'+name]);
    if(common)module.exports=api;else root.BMAdventureFunctionalSelection=api;
})(globalThis,function(get){
    'use strict';
    const version='functional-selection-v3', maxAttempts=40, maxSkip=1;
    const priority=['key-door','lever','lava'];
    const fields={'key-door':'keyDoor',lever:'lever',lava:'environment'};
    const drainModes={spikes:'reward-lever',sokoban:'reward-lever-sokoban',
        mirrors:'reward-lever-mirrors',mimic:'reward-lever-mimic',barriers:'reward-lever-barriers'};
    const overlayFields=Object.values(fields);
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const requireValid=(ok,reason)=>{if(!ok)throw Error('Functional selection: '+reason);};

    function requests(input){
        const obstacle=get('AdventureObstacleSelectionPolicy').policy(input);
        const order=[], seen=new Set();
        function add(ids){
            const row=priority.map(family=>ids.find(id=>id.startsWith(family+':'))).filter(Boolean);
            const key=row.join('|');
            if(row.length&&!seen.has(key)){seen.add(key);order.push(row);}
        }
        // Ambient lava is drawn apart (AdventureLavaPhasePlan.appendAmbient): a functional lava request has
        // no spatial mode, and already resolved like 'optional'.
        for(const ids of obstacle.order)add(ids.map(id=>id==='lava:spatial'?'lava:optional':id));
        // On refusal, keep a usable subset; when possible retain the progression door.
        for(const ids of order){
            for(const family of [...priority].reverse())add(ids.filter(id=>!id.startsWith(family+':')));
        }
        const progression=ids=>Number(ids.some(id=>id.startsWith('key-door:')&&id!=='key-door:optional'));
        order.sort((a,b)=>progression(b)-progression(a));
        return {version,seed:obstacle.seed,phaseId:obstacle.phaseId,budget:obstacle.budget,order};
    }

    function occupied(overlays){
        const door=overlays.keyDoor?.door, local=overlays.lever?.local;
        const maps=new Set();
        if(door)for(const id of [door.mountMap,door.targetMap,door.keyMap])maps.add(id);
        if(local)maps.add(local.mapId);
        return maps;
    }

    function alternatives(id,entries){
        const [family,mode]=id.split(':');
        if(family==='key-door'){
            const optional=mode==='optional';
            return entries.filter(e=>optional||e.level<=2)
                .map(e=>({family,mode:optional?'reward-optional':'reward-mandatory',source:e.id}));
        }
        if(family==='lever')return entries.filter(e=>Object.hasOwn(drainModes,e.family))
            .map(e=>({family,mode:'reward-local-'+e.family,source:e.id}));
        const boots=entries.map(e=>({family,mode:'reward-optional',source:e.id}));
        const drain=entries.filter(e=>Object.hasOwn(drainModes,e.family))
            .map(e=>({family,mode:drainModes[e.family],source:e.id}));
        const ordered=mode.startsWith('drain')?[...drain,...boots]:[...boots,...drain];
        const levels=new Map(entries.map(e=>[e.id,e.level]));
        return ordered.sort((a,b)=>levels.get(a.source)-levels.get(b.source));
    }

    function overlay(base,{family,mode,source},excludedMaps){
        if(family==='key-door')return get('AdventureKeyDoorPlan').create(base,mode,{sourceId:source});
        if(family==='lever')return get('AdventureLeverPhasePlan').create(base,mode,source);
        return get('AdventureLavaPhasePlan').create(base,mode,undefined,undefined,{sourceId:source,excludedMaps});
    }

    // skip: how many valid compositions to pass over, for a phase that needs its elements somewhere else (AdventurePhasePuzzles.fulfil).
    function select(input,base,skip=0){
        let left=skip;
        const policy=requests(input);
        const registry=get('AdventureObstacleBudgetPlan').checkBase(base,policy.seed,policy.budget);
        const skillOffers=get('AdventureSkillOfferPolicy');
        const materialEntries=skillOffers.eligible(registry.entries);
        const entries=materialEntries.filter(e=>e.mapId!==base.graph.entry&&e.mapId!==base.graph.exit)
            .sort((a,b)=>a.level-b.level||a.slot-b.slot);
        const byId=new Map(entries.map(e=>[e.id,e])), attempts=[], cache=new Map();
        function reject(request,choices,reason,issues=[]){
            attempts.push({request,choices,status:'refused',reason,issues});
            return null;
        }
        function evaluate(choices,overlays){
            const trial=get('AdventureObstacleJointPlan').certifyFunctional(base,overlays);
            if(trial.status!=='planned')return {reason:trial.reason,issues:trial.detail.issues};
            const functional=get('AdventureFunctionalDependencies').analyze({...base,...overlays});
            if(!functional.valid)return {reason:'functional-dependencies',issues:functional.issues};
            const required=(functional.omissions??[]).filter(o=>!o.exitReachable).map(o=>o.source);
            if(required.some(source=>byId.get(source).level>2))
                return {reason:'mandatory-source-above-level-2',issues:required};
            if(overlays.keyDoor?.door.targetComponent===base.graph.exit&&
                !required.includes(overlays.keyDoor.door.rewardSource))return {reason:'mandatory-source-bypass'};
            return {overlays,selected:choices,proof:{...trial.proof,functional,required}};
        }
        function search(request,choices,overlays){
            if(attempts.length>=maxAttempts)return null;
            const id=request[choices.length];
            if(!id){
                let result=evaluate(choices,overlays);
                if(result.reason)return reject(request,choices,result.reason,result.issues);
                const {required,functional}=result.proof;
                if(functional.bindings.length===materialEntries.length&&required.length<choices.length){
                    // Reuse the existing family priority and certify each smaller draft from scratch.
                    result=null;
                    for(const choice of [...choices].reverse()){
                        if(required.includes(choice.source))continue;
                        const kept=choices.filter(c=>c!==choice);
                        const retained=Object.fromEntries(kept.map(c=>[fields[c.family],overlays[fields[c.family]]]));
                        const smaller=evaluate(kept,retained);
                        if(!smaller.reason&&required.every(source=>smaller.proof.required.includes(source))){
                            result=smaller;
                            break;
                        }
                    }
                    if(!result)return reject(request,choices,'optional-functional-saturation');
                }
                if(!skillOffers.canMeetMinimum(policy.phaseId,materialEntries,result.proof.functional.bindings))
                    return reject(request,choices,'skill-offer-minimum');
                if(left>0){left--;return reject(request,result.selected,'redistributed');}
                attempts.push({request,choices:result.selected,status:'planned',reason:null,issues:[]});
                return result;
            }

            const excluded=occupied(overlays);
            const candidates=alternatives(id,entries.filter(e=>!excluded.has(e.mapId)));
            if(!candidates.length)return reject(request,choices,'no-eligible-source:'+id);
            for(const choice of candidates){
                if(attempts.length>=maxAttempts)break;
                const key=JSON.stringify([choice,choice.family==='lava'?[...excluded].sort((a,b)=>a-b):[]]);
                if(!cache.has(key))cache.set(key,overlay(base,choice,excluded));
                const result=cache.get(key), next=[...choices,choice];
                if(result.status!=='planned'){
                    const detail=result.attempts?.find(a=>a.mapId===byId.get(choice.source).mapId);
                    reject(request,next,choice.family+':'+result.reason,detail?.reason?[detail.reason,...(detail.issues??[])]:[]);
                    continue;
                }
                const selected=search(request,next,{...overlays,[fields[choice.family]]:result});
                if(selected)return selected;
            }
            return null;
        }

        for(const request of policy.order){
            const result=search(request,[],{});
            if(result){
                // A functional reward replaces the material of a native slot; it never adds a puzzle.
                const slots=registry.entries.map(e=>({id:e.id,family:e.family,source:'local',mapId:e.mapId}));
                const ledger={total:policy.budget,localLimit:policy.budget,localSpent:slots.length,
                    obstacleSpent:0,spent:slots.length,unused:policy.budget-slots.length,slots};
                return {policy,attempts,ledger,...(skip?{skip}:{}),...result};
            }
            if(attempts.length>=maxAttempts)break;
        }
        return {policy,attempts,selected:null};
    }

    function validate(input,base,pkg){
        const skip=pkg.joint?.skip??0;
        requireValid(Number.isInteger(skip)&&skip>=0&&skip<=maxSkip&&(!skip||input.phaseId>0),'redistribution');
        const result=select(input,base,skip);
        const {overlays,...joint}=result;
        requireValid(overlays&&same(pkg.joint,joint),'selection replay mismatch');
        const received=Object.fromEntries(overlayFields.filter(k=>Object.hasOwn(pkg,k)).map(k=>[k,pkg[k]]));
        requireValid(same(Object.entries(received).sort(),Object.entries(overlays).sort()),'overlay replay mismatch');
        return true;
    }

    function validateFallback(input,info){
        const policy=requests(input);
        return info&&Object.keys(info).length===2&&same(info.policy,policy)&&Array.isArray(info.attempts)&&
            info.attempts.length<=maxAttempts&&(!policy.order.length||info.attempts.length>0)&&
            info.attempts.every(row=>row?.status==='refused'&&typeof row.reason==='string'&&
                policy.order.some(request=>same(request,row.request))&&Array.isArray(row.choices)&&Array.isArray(row.issues));
    }

    return Object.freeze({version,maxSkip,select,validate,validateFallback});
});
