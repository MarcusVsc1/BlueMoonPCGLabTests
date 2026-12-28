/* BM_AION_V1 — the memory of Aion in the partida: which profile a session may touch, what each partida already reported, and the
 * questions that the dialogues will ask. The game calls begin, encounter, defeat, victory and end where those facts happen.
 * Nothing here changes the partida or draws a random number of the game, and no failure here reaches the game. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(root,common?require('../model/AdventureAionMemory'):root.BMAdventureAionMemory,common?require('./AdventureAionStorage'):root.BMAdventureAionStorage);if(common)module.exports=api;else root.BMAdventureAionRuntime=api;})(globalThis,function(root,M,Storage){'use strict';
const KEYS=Object.freeze({profile:'bmAdventureAionMemory',diagnostic:'bmAdventureAionMemory.diagnostic'}),PARAM='bmAionMemory';
const active=s=>s?._bmMode==='adventure'&&!!s._bmAdventure&&s.stageIndex===s._bmAdventure.stageIndex;

/* ---- eligibility ---- Every bm* parameter directs or changes the partida, except the ones listed here: a parameter still to be
 * invented is a diagnostic until someone says otherwise. A seed only repeats a partida. */
const ORDINARY=Object.freeze({bmAdventureIntro:()=>true,bmAdventurePlanning:v=>v==='sync'||v==='worker'});
function eligibility(location=root.location){const q=new URLSearchParams(location?.search||''),page=(location?.pathname??'').split('/').pop();
 if(page&&page!=='index.html')return {store:'temporary',reason:'página: '+page};
 if(q.has(PARAM))return {store:'diagnostic',reason:PARAM};
 for(const [k,v] of q)if(/^bm/.test(k)&&!(Object.hasOwn(ORDINARY,k)&&ORDINARY[k](v)))return {store:'temporary',reason:k};
 return {store:'profile',reason:null};}
const local=()=>root.localStorage,page=Storage.temporary();
const stores={profile:Storage.create({key:KEYS.profile,storage:local}),diagnostic:Storage.create({key:KEYS.diagnostic,storage:local,replaceable:true}),temporary:Storage.create({key:'temporary',storage:()=>page})};

/* ---- partida ---- */
// Unique without Math.random, which tests and tools may replace: random bytes where they exist, and always the clock and a counter.
let serial=0;
function newId(){let noise='';try{noise=Array.from(root.crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('');}catch{noise=Math.floor((root.performance?.now?.()??0)*1000).toString(36);}return `${Date.now().toString(36)}-${(++serial).toString(36)}-${noise}`;}
// The screen of Game Over still belongs to the partida.
const runs=new WeakMap(),of=s=>s?._bmMode==='adventure'?runs.get(s._bmAdventure)??null:null,storeOf=r=>stores[r.store];
const watchers=new Set(),changed=(s,what)=>{for(const f of watchers)f(s,what);};
const guard=(name,fn,otherwise=null)=>(...a)=>{try{return fn(...a)??otherwise;}catch(error){root.console?.warn?.('[Blue Moon] memória de Aion:',name,error);return otherwise;}};
const begin=guard('início',s=>{if(!active(s)||runs.has(s._bmAdventure))return;const r={id:newId(),...eligibility(),visits:[],context:null,outcome:null,told:[]};runs.set(s._bmAdventure,r);storeOf(r).open();changed(s,'begin');});
const end=guard('fim',s=>{const run=s?._bmAdventure;if(run&&runs.delete(run))changed(s,'end');});
// Tools of the console changed the partida: from here on it reports to the page only. What was already known stays known.
const disqualify=guard('desqualificação',(s,reason)=>{const r=of(s);if(r?.store!=='profile')return;r.store='temporary';r.reason=reason;changed(s,'disqualify');});
const inspect=(s,r)=>{if(s.pc?.atravessa===1)disqualify(s,'noclip');return r;};

/* ---- facts ---- Lyra has taken shape before Aion. One meeting per interlude, whatever is rebuilt, paused or repeated. */
/* told: dialogues that ended in this visit; talks: how many of them Lyra asked for. */
function meet(s,r,interlude,phase,facts){if(r.outcome||r.visits.some(v=>v.interlude===interlude))return false;const e={type:'encounter',run:r.id,index:r.visits.length+1,phase};
 r.visits.push({interlude,phase,told:[],talks:0});const {before,after}=storeOf(r).commit(e);r.context=M.context(before,after,e,facts);changed(s,'encounter');return true;}
const encounter=guard('encontro',s=>{const r=of(s);if(!r||!root.BMAdventureRefugeRuntime?.aion(s))return false;const phase=s._bmAdventure.phaseIndex;return meet(s,inspect(s,r),phase,phase+1,{boss:root.BMAdventureBossRuntime?.fallen?.(s)});},false);
const finish=(s,kind,facts)=>{const r=of(s);if(!r||r.outcome)return false;r.outcome=kind;if(r.visits.length){inspect(s,r);storeOf(r).commit({type:kind,run:r.id,phase:s._bmAdventure.phaseIndex+1,...facts(s)});}changed(s,kind);return r.visits.length>0;};
// The last HP is gone and AdventureDeathCause already holds the blow. True when Aion comes to know it.
const defeat=guard('derrota',s=>finish(s,'defeat',()=>({theme:root.BMAdventureDecorationCatalog?.forPhase(s._bmAdventure.phaseIndex)?.id??null,cause:root.BMAdventureDeathCause?.snapshot(s)??null})),false);
/* For the end of the campaign, which does not exist yet: call it once, where the partida is won. Never for a boss or a phase. */
const victory=guard('vitória',s=>s?.pc?.vidas>0&&finish(s,'victory',()=>({})),false);

/* ---- questions ---- copies or frozen data; asking never writes nor marks anything. */
const copy=v=>M.freeze(JSON.parse(JSON.stringify(v))),knowledge=s=>{const r=of(s);return r?storeOf(r).profile():null;};
const ask=(name,fn)=>guard(name,s=>{const p=knowledge(s);return p&&copy(fn(p));});
const profile=ask('perfil',p=>p),lastOutcome=ask('desfecho',p=>p.lastOutcome),lastDefeat=ask('derrota',p=>p.lastDefeat);
const totals=ask('contadores',({partidas,visits,victories,defeats,furthestPhase,defeatsBy,bosses})=>({partidas,visits,victories,defeats,furthestPhase,defeatsBy,bosses}));
const milestones=ask('marcos',M.milestones);
// Only during a visit to Aion, and always the same for that visit.
const context=guard('contexto',s=>{const r=of(s);return r?.context&&root.BMAdventureRefugeRuntime?.aion(s)&&r.visits.some(v=>v.interlude===s._bmAdventure.phaseIndex)?r.context:null;});
const partida=guard('partida',s=>{const r=of(s),run=s?._bmAdventure;return r&&copy({id:r.id,eligible:r.store==='profile',store:r.store,reason:r.reason,met:r.visits.length>0,visits:r.visits.length,interludes:r.visits.map(v=>v.interlude),phase:run.phaseIndex+1,completedPhase:r.visits.at(-1)?.phase??0,boss:r.context?.boss??null,outcome:r.outcome,selected:r.selected??null,told:r.told,visit:{told:r.visits.at(-1)?.told??[],talks:r.visits.at(-1)?.talks??0}});});

/* ---- telling ---- selected: chosen for this visit, kept nowhere. presented: really shown, to its end. consume: these milestones were
 * told. What was presented is kept twice: by Aion, in the profile, and by Lyra, in the partida alone (told). */
const known=id=>typeof id==='string'&&/^[A-Za-z0-9][\w:.-]{0,63}$/.test(id);
const select=guard('seleção',(s,id)=>{const r=of(s);if(!r||id!==null&&!known(id)||!context(s))return false;r.selected=id;changed(s,'select');return true;},false);
const consume=guard('consumo',(s,id)=>{const r=of(s),m=r&&M.milestones(storeOf(r).profile()).find(v=>v.id===id&&v.pending);if(!m)return false;storeOf(r).commit({type:'consume',id,occurrence:m.occurrence});changed(s,'consume');return true;},false);
const present=guard('apresentação',(s,id,told=[],voluntary=false)=>{const r=of(s),v=r?.visits.at(-1);if(!r||!known(id))return false;if(!r.told.includes(id))r.told.push(id);if(v){if(!v.told.includes(id))v.told.push(id);if(voluntary)v.talks++;}storeOf(r).commit({type:'dialogue',id});r.selected=null;for(const m of told)consume(s,m);changed(s,'present');return true;},false);
const presented=guard('diálogos',(s,id)=>{const p=knowledge(s);return p&&Object.hasOwn(p.dialogues,id)?p.dialogues[id]:0;},0);

// Development only: it always answers for the isolated profile, never for the real one.
const diagnostics=Object.freeze({PARAM,eligibility,store:stores.diagnostic,status:s=>{const r=of(s);return r?storeOf(r).status():null;},watch:f=>{watchers.add(f);return ()=>watchers.delete(f);},
 visit:s=>{const r=of(s);return r?.store==='diagnostic'&&meet(s,r,'simulated:'+(r.visits.length+1),r.visits.length+1,{});},
 exhaust:(s,ids)=>{const r=of(s);if(r?.store==='diagnostic'&&r.visits.length){r.visits.at(-1).told.push(...ids);changed(s,'exhaust');}}});
return Object.freeze({KEYS,begin,encounter,defeat,victory,end,disqualify,profile,totals,lastOutcome,lastDefeat,milestones,context,partida,select,present,consume,presented,diagnostics});});
