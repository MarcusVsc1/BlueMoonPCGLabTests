/* BM_AION_V1 — what Aion knows, as plain data and pure functions: no storage, no scene, no randomness. Aion knows only the partidas
 * in which Lyra was met: the caller reports nothing else. An event turns one profile into the next; reporting it twice changes nothing.
 * Phases are numbered from 1. `event` orders facts; ids are stable identifiers, never texts of the interface. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureAionMemory=api;})(globalThis,function(){'use strict';
const SCHEMA=1,LIMITS=Object.freeze({bosses:64,consumed:256,dialogues:512});
const CATEGORIES=Object.freeze(['enemy','elite','boss','environment','trap','projectile','status','unknown']),ENVIRONMENT=new Set(['lava','abyss','hole']);
const empty=()=>({schema:SCHEMA,events:0,partidas:0,visits:0,victories:0,defeats:0,furthestPhase:0,furthestInterlude:0,lastEncounter:null,lastOutcome:null,lastDefeat:null,lastVictory:null,defeatsBy:{},bosses:{},consumed:{},dialogues:{}});
const isId=v=>typeof v==='string'&&/^[A-Za-z0-9][\w:.-]{0,63}$/.test(v),idOf=v=>isId(v)?v:null;
const count=v=>Number.isSafeInteger(v)&&v>=0,at=(map,k)=>Object.hasOwn(map,k)?map[k]:0;
const put=(map,k,v,limit)=>Object.hasOwn(map,k)||Object.keys(map).length<limit?{...map,[k]:v}:map;
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};

/* The record of AdventureDeathCause, reduced to its identifiers. Without one the defeat stands, with an unknown cause. */
function describe(cause){const type=cause?.type,category=type==='enemy'?(cause.elite?'elite':'enemy'):type==='hazard'?(ENVIRONMENT.has(cause.id)?'environment':'trap'):['boss','projectile','status'].includes(type)?type:'unknown',out={category,source:category==='unknown'?null:idOf(cause.id)};
 for(const k of ['variant','attack','effect'])if(category!=='unknown'&&isId(cause[k]))out[k]=cause[k];return out;}

/* ---- events ----
 * encounter {run,index,phase}: index-th meeting of that partida, after `phase` was completed.
 * defeat {run,phase,theme,cause}, victory {run,phase}: at most one of them per partida.
 * consume {id,occurrence}: a milestone was told. dialogue {id}: a dialogue was really shown. */
function apply(p,e){const n=p.events+1,next=more=>({...p,events:n,...more});
 switch(e.type){
  case 'encounter':{const last=p.lastEncounter;if(last?.run===e.run&&last.index>=e.index)return p;
   return next({partidas:p.partidas+(e.index===1?1:0),visits:p.visits+1,furthestPhase:Math.max(p.furthestPhase,e.phase),furthestInterlude:Math.max(p.furthestInterlude,e.phase),lastEncounter:{run:e.run,index:e.index,phase:e.phase,event:n}});}
  case 'defeat':{if(p.lastOutcome?.run===e.run)return p;const cause=describe(e.cause),base={run:e.run,phase:e.phase,event:n};
   return next({defeats:p.defeats+1,furthestPhase:Math.max(p.furthestPhase,e.phase),defeatsBy:{...p.defeatsBy,[cause.category]:at(p.defeatsBy,cause.category)+1},bosses:cause.category==='boss'&&cause.source?put(p.bosses,cause.source,at(p.bosses,cause.source)+1,LIMITS.bosses):p.bosses,lastOutcome:{kind:'defeat',...base},lastDefeat:{...base,theme:idOf(e.theme),...cause}});}
  case 'victory':{if(p.lastOutcome?.run===e.run)return p;const base={run:e.run,phase:e.phase,event:n};return next({victories:p.victories+1,furthestPhase:Math.max(p.furthestPhase,e.phase),lastOutcome:{kind:'victory',...base},lastVictory:base});}
  case 'consume':return isId(e.id)&&count(e.occurrence)&&at(p.consumed,e.id)<e.occurrence?next({consumed:put(p.consumed,e.id,e.occurrence,LIMITS.consumed)}):p;
  case 'dialogue':return isId(e.id)?next({dialogues:put(p.dialogues,e.id,at(p.dialogues,e.id)+1,LIMITS.dialogues)}):p;
  default:throw Error('Acontecimento desconhecido: '+e.type);}}

/* ---- milestones ---- what happened and may be told. The same fact happening again has the same id and a higher occurrence, so one
 * number per id says what was already told. pending: nothing but `consume` clears it. How often is worth telling is for the dialogues. */
function milestones(p){const list=[],add=(id,occurrence)=>list.push({id,occurrence,pending:at(p.consumed,id)<occurrence}),o=p.lastOutcome;
 if(p.partidas>=1)add('first-encounter',1);if(p.partidas>=2)add('reunion',p.partidas-1);
 if(o&&p.lastEncounter?.event>o.event)add('return-after-'+o.kind,o.kind==='defeat'?p.defeats:p.victories);
 if(p.victories)add('victories',p.victories);for(const [id,n] of Object.entries(p.bosses))if(n>=2)add('boss-defeats:'+id,n);
 if(p.furthestPhase)add('phase:'+p.furthestPhase,1);if(p.furthestInterlude)add('interlude:'+p.furthestInterlude,1);return list;}

/* What a visit means, from the profile BEFORE its own encounter was counted. Fixed for the whole visit.
 * after: the last outcome known when this partida began. firstReturn: nobody came back between that outcome and this visit.
 * milestones: as they stood at the arrival; fresh: born with this very visit. */
function context(before,after,e,facts={}){const firstOfRun=e.index===1,old=new Map(milestones(before).map(m=>[m.id,m.occurrence])),totals=p=>({partidas:p.partidas,visits:p.visits,victories:p.victories,defeats:p.defeats});
 return freeze(structured({run:e.run,interlude:e.index,completedPhase:e.phase,boss:idOf(facts.boss),firstEver:before.partidas===0,firstOfRun,
  // Known from another partida, whichever visit of this one it is.
  knownBefore:before.partidas-(firstOfRun?0:1)>0,after:before.lastOutcome?.kind??null,firstReturn:firstOfRun&&!!before.lastOutcome&&before.lastEncounter?.run===before.lastOutcome.run,
  before:totals(before),known:totals(after),lastOutcome:before.lastOutcome,lastDefeat:before.lastDefeat,lastVictory:before.lastVictory,
  milestones:milestones(after).map(m=>({...m,fresh:(old.get(m.id)??0)<m.occurrence}))}));}
const structured=v=>JSON.parse(JSON.stringify(v));

/* ---- stored form ---- migrations[n] turns schema n into n+1. There is no older schema yet. */
const migrations=Object.freeze({});
/* Returns {state:'ok'|'repaired'|'damaged'|'future',profile}. Absent fields take their default; a field of the wrong kind is dropped alone. */
function read(text,steps=migrations,target=SCHEMA){let raw;try{raw=JSON.parse(text);}catch{return {state:'damaged',profile:empty()};}
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Number.isInteger(raw.schema)||raw.schema<1)return {state:'damaged',profile:empty()};
 if(raw.schema>target)return {state:'future',profile:empty()};
 try{for(let v=raw.schema;v<target;v++)raw={...steps[v](raw),schema:v+1};}catch{return {state:'damaged',profile:empty()};}
 const p=empty();let repaired=false;const take=(k,ok,clean=v=>v)=>{if(raw[k]===undefined||raw[k]===null)return;if(ok(raw[k]))p[k]=clean(raw[k]);else repaired=true;},object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 for(const k of ['events','partidas','visits','victories','defeats','furthestPhase','furthestInterlude'])take(k,count);
 const tally=(k,limit,allowed=isId)=>take(k,object,v=>{const good=Object.entries(v).filter(([id,n])=>allowed(id)&&count(n)&&n>0);if(good.length!==Object.keys(v).length||good.length>limit)repaired=true;return Object.fromEntries(good.slice(0,limit));});
 tally('defeatsBy',CATEGORIES.length,id=>CATEGORIES.includes(id));for(const k of ['bosses','consumed','dialogues'])tally(k,LIMITS[k]);
 const fact=v=>object(v)&&isId(v.run)&&count(v.phase)&&count(v.event),base=v=>({run:v.run,phase:v.phase,event:v.event});
 take('lastEncounter',v=>fact(v)&&count(v.index),v=>({run:v.run,index:v.index,phase:v.phase,event:v.event}));take('lastVictory',fact,base);
 take('lastOutcome',v=>fact(v)&&['defeat','victory'].includes(v.kind),v=>({kind:v.kind,...base(v)}));
 take('lastDefeat',v=>fact(v)&&CATEGORIES.includes(v.category),v=>{const out={...base(v),theme:idOf(v.theme),category:v.category,source:idOf(v.source)};for(const k of ['variant','attack','effect'])if(isId(v[k]))out[k]=v[k];return out;});
 // A lost counter never contradicts the ones that survived.
 const floor=(k,n)=>{if(p[k]<n){p[k]=n;repaired=true;}};floor('partidas',p.victories+p.defeats);floor('visits',p.partidas);floor('events',Math.max(0,...['lastEncounter','lastOutcome','lastDefeat','lastVictory'].map(k=>p[k]?.event??0)));
 return {state:repaired?'repaired':'ok',profile:p};}
return Object.freeze({SCHEMA,LIMITS,CATEGORIES,empty,describe,apply,milestones,context,read,write:p=>JSON.stringify(p),freeze});});
