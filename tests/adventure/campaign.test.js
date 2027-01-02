'use strict';
// 15M.3: as nove fases previstas, as duas jogáveis, e os destinos do Refúgio (Modelo C).
const assert=require('node:assert/strict'),C=require('../../model/AdventureCampaign');
assert.equal(C.phases.length,9);assert.deepEqual(C.phases.map((_,i)=>C.rule(i).maps),[7,9,11,13,15,17,19,21,23]);assert.equal(C.PLAYABLE,2);
const run=(seed,phaseIndex=0)=>({seed,phaseIndex});
// Fluxo normal depois da F1: só Cavernas, estável, e a resposta do jogador não muda a oferta.
for(let s=1;s<=60;s++){const r=run(s),o=C.offer(r);assert.deepEqual([...o.shown],['cavernas']);assert.equal(C.offer(r),o,'estável');assert.equal(C.choose(r,'fortaleza'),false);assert.equal(o.taken,null);assert(C.choose(r,'cavernas'));assert.equal(C.themeOf(r,1),'cavernas');r.phaseIndex=1;assert.equal(C.label(r),'Cavernas · Fase 2');assert(C.last(r)&&C.offer(r)===null);assert.equal(C.planningSeed(r),s+':fase:2:cavernas');}
{const r=run(7);assert.equal(C.planningSeed(r),'7');assert.equal(C.label(r),'Fortaleza · Fase 1');C.direct(r,1,'fortaleza');assert.equal(C.themeOf(r),'fortaleza','diagnóstico');assert.equal(C.label(r),'Fortaleza · Fase 2');}
// Modelo C com um catálogo completo, em partidas inteiras.
const all=Object.fromEntries(['fortaleza','cavernas','ruinas','santuario','vulcao','neve'].map(t=>[t,{}]));let second=0,again=0;
for(let seed=1;seed<=400;seed++){const visited=['fortaleza'],offers=[];
 for(let target=1;target<8;target++){const q={seed,target,visited:[...visited],offers:[...offers]},shown=C.destinations(q,all);assert.deepEqual(C.destinations(q,all),shown,'determinístico');const fixed=C.rule(target).theme;
  if(fixed){assert.deepEqual([...shown],[fixed]);visited.push(fixed);continue;}
  assert(shown.length>=1&&shown.length<=2&&new Set(shown).size===shown.length);const before=offers.find(o=>o.phase===target-1);
  for(const t of shown){const n=visited.filter(v=>v===t).length;if(before?.shown.includes(t)&&t!==before.taken)assert.fail('recusada volta na fase seguinte');
   if(n){assert(target>=3,'revisita só do segundo ato em diante');assert(n<2,'no máximo duas visitas');assert(target-visited.lastIndexOf(t)-1>=2,'duas fases entre visitas');}}
  const fresh=Object.keys(all).filter(t=>!visited.includes(t)&&!(before?.shown.includes(t)&&t!==before.taken));if(fresh.length)assert(!visited.includes(shown[0]),'o primeiro portal é de uma inédita');
  if(target>=3&&fresh.length>1&&shown.length===2&&Object.keys(all).some(t=>{const n=visited.filter(v=>v===t).length;return n===1&&target-visited.lastIndexOf(t)-1>=2&&!(before?.shown.includes(t)&&t!==before.taken);})){second++;if(visited.includes(shown[1]))again++;}
  const taken=shown[(seed+target)%shown.length];offers.push({phase:target,shown,taken});visited.push(taken);}}
assert(second>200);const share=again/second;assert(share>.18&&share<.32,'perto de 25%: '+share.toFixed(3)+' de '+second);
assert.deepEqual(C.destinations({seed:1,target:1,visited:['fortaleza'],offers:[]},{fortaleza:{}}),['fortaleza'],'sem alternativa, Fortaleza');
// F2 sobre a F1.
const g=C.growthOf(1);assert.equal(g.enemy.hp,1.35);assert.equal(g.enemy.contact,1.35);assert.equal(g.enemy.defense,1.1);assert.equal(g.enemy.xp,1.2);assert.equal(g.encounter,2);assert.equal(g.eliteMaps,2);assert.deepEqual([...g.boss.gold],[50,70]);
console.log('campaign: ok',second,'pares elegíveis,',(share*100).toFixed(1)+'% com revisita');
