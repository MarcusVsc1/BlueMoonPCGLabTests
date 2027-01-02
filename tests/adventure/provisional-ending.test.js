'use strict';
// 15M.3: uma partida comum (sem diagnóstico) até o fim do conteúdo: volta ao título, não é vitória, derrota nem abandono, e o perfil só guarda o encontro com Aion.
const assert=require('node:assert/strict'),path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'../..');
const c=require('../core/game-loader').createLoader(root,{preparation:'current'})(6,12,false,'bmAdventurePlanning=sync&bmAdventureIntro=0'),store=new Map();
c.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>{store.set(k,String(v));},removeItem:k=>store.delete(k)};
function scenario(){
 const s=cena1,M=BMAdventureMode,A=BMAdventureAionRuntime,out={};globalThis.BMAdventureAionRuntime={...A,disqualify(){}}; // o roteiro derrota os chefes pela ferramenta do console
 M.start(s);out.loja=A.partida(s);
 const go=j=>{for(const e of [...s.spritesE,...s.estagio.sprites])if(e?.props?.tipo==='npc')e.vidas=0;const p=M.phaseStatus(s).portals.find(p=>p.target===j);s.pc.x=-99;s.pc.y=-99;M.stepPhase(s);s.pc.x=p.x;s.pc.y=p.y;CollisionSystem.sync(s.pc,s.map);if(!M.stepPhase(s))throw Error('portal '+j);for(let i=0;i<100&&M.transitionActive(s);i++)M.tickTransition(s,1/60);};
 for(const f of [0,1]){BMTestEnterDungeon(s);const g=M.phaseStatus(s).graph;for(const j of g.spine.slice(1))go(j);go(g.count);BMTestCrossBoss(s,f?undefined:()=>{s.pc.atravessa=0;out.encontro=A.encounter(s);out.perfil=A.partida(s).store;});s.pc.atravessa=0;}
 out.fim=s._bmAdventure.outcome;out.resultado=BMAdventureRewardRuntime.snapshot(s).outcome;M.returnToSelection(s);out.modo=s._bmMode;out.ultimate=BMAdventureUltimate.globallyUnlocked();out.totais=A.totals();out.ultimo=A.lastOutcome();return JSON.stringify(out);}
const marks=()=>JSON.stringify([...store]);
const r=JSON.parse(vm.runInContext(`(${scenario})()`,c,{timeout:110000}));if(process.argv.includes('--ver'))console.log(r,marks().slice(0,900));
assert.equal(r.encontro,true);assert.equal(r.perfil,'profile','controle: o perfil grava de verdade');assert(store.size>0);assert.equal(r.fim,'content-end');assert.equal(r.resultado,'content-end');assert.equal(r.modo,'selection');assert.equal(r.ultimate,false);
assert(!/"(defeat|victory|abandon)[^"]*":\s*[1-9]/.test([...store.values()].join()),marks());assert(!r.ultimo,'sem desfecho: '+JSON.stringify(r.ultimo));assert(![...store].some(([k,v])=>/ultimate/i.test(k)&&v==='1'));
console.log('provisional-ending: ok');
