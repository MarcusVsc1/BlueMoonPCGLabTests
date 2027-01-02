/* BM_CAMPAIGN_V1 — the campaign as data: which phases there are, what each one asks for, and where Lyra may go next. The number of a phase,
 * its theme, its difficulty, its geometry and its boss are separate things: a phase only says whether its theme is fixed, and no theme says
 * in which phase it is. Pure: no scene, no DOM and no random number of the game. What already has a table of its own stays there: levels of
 * the puzzles (AdventurePuzzleFamilySelector), skills (AdventureSkillOfferPolicy) and equipment (AdventureRewardSelection). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMAdventureCampaign=api;})(globalThis,function(){'use strict';
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze);}return v;};
/* theme: fixed, or null when it is chosen in the Refuge. maps: the most maps the phase may have. boss: the group its boss comes from. */
const phase=(act,maps,theme,boss)=>({act,maps,theme,boss}),WITCH=n=>'bruxa-'+n;
const phases=freeze([phase(1,7,'fortaleza','convencional'),phase(1,9,null,'convencional'),phase(1,11,WITCH(1),'bruxa'),phase(2,13,null,'convencional'),phase(2,15,null,'convencional'),phase(2,17,WITCH(2),'bruxa'),phase(3,19,null,'superior'),phase(3,21,null,'superior'),phase(3,23,WITCH(3),'bruxa-final')]);
/* The phases that can be played today. After the last one the partida ends for lack of content, which is not a victory. */
const PLAYABLE=2;
/* What grows in each playable phase, over the numbers of the same difficulty in the first one. encounter: points added to the budget of a map. */
const growth=freeze([
 {enemy:{hp:1,contact:1,defense:1,xp:1},encounter:0,eliteMaps:1,boss:{hp:1,damage:1,defense:1,xp:1}},
 {enemy:{hp:1.35,contact:1.35,defense:1.1,xp:1.2},encounter:2,eliteMaps:2,boss:{hp:1.6,damage:1.75,defense:1.4,xp:1.25,gold:[50,70],chest:{common:.3,uncommon:.6,rare:.1}}}]);
const rule=i=>{const r=phases[i];if(!r)throw new RangeError('Fase fora da campanha: '+i);return r;};
// shortcut: a phase that cannot be played yet grows like the last one that can; give it a line of its own when it is made.
const growthOf=i=>growth[Math.min(i,growth.length-1)];

/* How many puzzles a phase asks for, passages and corners counted alike. The first one sets the measure: its core (2, or 3 from difficulty 3 on, planned
 * and proved with the obstacles) and one more in a corner. A later phase asks for the same share of its own fewest maps, rounded up, and for one more
 * at every second map beyond them, as far as there are maps: the first and the last of a phase never hold one. What goes past the core comes in
 * corners, with a reward; a phase where they do not fit keeps what does. */
const puzzleCore=difficulty=>difficulty>=3?3:2;
// puzzleMinimum: the approved floor, the core of the first phase in proportion to the fewest maps (3 in difficulties 1-2 and 5 from 3 on, in the second).
// puzzleGoal asks for more, by the size of the phase; what is published may fall short of either when the geometry certifies no other.
// The draw of the graph spans three sizes: `maps` and the two below it (AdventureMapGraph).
const fewestMaps=i=>rule(i).maps-2;
const puzzleMinimum=(i,difficulty)=>Math.ceil(puzzleCore(difficulty)*fewestMaps(i)/fewestMaps(0));
const puzzleGoal=(i,difficulty,maps=fewestMaps(i))=>{const first=puzzleCore(difficulty)+1;return i?Math.min(maps-2,Math.ceil(first*fewestMaps(i)/fewestMaps(0))+Math.floor((maps-fewestMaps(i))/2)):first;};

/* Themes that a partida may visit. portal: colour of its portal in the Refuge; about: what the confirmation says, never what waits inside. */
const themes=freeze({
 fortaleza:{id:'fortaleza',name:'Fortaleza',portal:'#f0bd4a',about:'Salões de pedra, tochas acesas e corredores guardados há gerações.'},
 cavernas:{id:'cavernas',name:'Cavernas',portal:'#b484ff',about:'Galerias de rocha escura, cristais que brilham sozinhos e água que nunca viu o sol.'}});
const FIRST='fortaleza',VISITS=2,APART=2,REVISIT=.25;

/* ---- the partida ---- themes: one for each phase already opened; offers: what each Refuge showed and what was taken there. */
const opening=()=>({themes:[FIRST],offers:[]});
const journey=run=>run.journey??=opening();
const themeOf=(run,i=run?.phaseIndex??0)=>run?.journey?.themes[i]??(i?null:FIRST);
/* Each phase plans from a seed of its own, so that no draw of one depends on another. The first one is the seed of the player. */
const planningSeed=(run,i=run.phaseIndex)=>i?`${run.seed}:fase:${i+1}:${themeOf(run,i)}`:String(run.seed);

function stream(key){let n=2166136261;for(const c of String(key)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return ()=>{n=(n+0x6D2B79F5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
/* Model C. Up to two destinations for the phase `target` (from 0), a function of the seed and of what the partida did.
 * New: never visited. Again: from the second act on, visited once, with two phases in between. Neither: refused by the previous choice. */
function destinations({seed,target,visited,offers=[]},catalog=themes){const {theme,act}=rule(target);if(theme)return [theme];
 const last=offers.find(o=>o.phase===target-1),out=last?last.shown.filter(t=>t!==last.taken):[],r=stream(`${seed}:destinos:${target+1}`),pool=Object.keys(catalog).filter(t=>!out.includes(t)),times=t=>visited.filter(v=>v===t).length;
 const fresh=pool.filter(t=>!times(t)),again=act<2?[]:pool.filter(t=>times(t)>0&&times(t)<VISITS&&target-visited.lastIndexOf(t)-1>=APART),take=l=>l.splice(Math.floor(r()*l.length),1)[0],list=[];
 if(!fresh.length&&!again.length)return [FIRST];
 list.push(take(fresh.length?fresh:again));const pair=fresh.length&&again.length?(r()<REVISIT?again:fresh):fresh.length?fresh:again;if(pair.length)list.push(take(pair));return list;}
/* What the Refuge after the current phase offers. Settled the first time it is asked, for as long as Lyra stays. shown: these instead, for diagnostics. */
function offer(run,shown){const j=journey(run),phase=run.phaseIndex+1;if(phase>=PLAYABLE)return null;let o=j.offers.find(o=>o.phase===phase);if(!o)j.offers.push(o={phase,shown:shown??destinations({seed:run.seed,target:phase,visited:j.themes,offers:j.offers}),taken:null});return o;}
function choose(run,theme){const o=offer(run);if(!o?.shown.includes(theme))return false;o.taken=theme;journey(run).themes[o.phase]=theme;return true;}
/* Diagnostics: the partida as if it had come this far, by the destinations of its own seed or by one that was asked for. */
function direct(run,phase,theme){for(run.phaseIndex=0;run.phaseIndex<phase;run.phaseIndex++){const asked=run.phaseIndex===phase-1&&Object.hasOwn(themes,theme??'')?[theme]:undefined;choose(run,offer(run,asked).shown[0]);}}
/* How the pages name where Lyra is, as the map of the HUD does. */
const label=run=>run&&themes[themeOf(run)]?`${themes[themeOf(run)].name} · Fase ${run.phaseIndex+1}`:null;
return Object.freeze({label,phases,PLAYABLE,themes,growth,FIRST,rule,growthOf,puzzleCore,fewestMaps,puzzleMinimum,puzzleGoal,journey,themeOf,planningSeed,destinations,offer,choose,direct,last:run=>run.phaseIndex+1>=PLAYABLE});});
