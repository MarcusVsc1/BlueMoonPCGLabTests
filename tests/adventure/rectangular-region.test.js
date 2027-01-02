// The corner analyser gives what it gave before its inner loop changed (15M.1C): every candidate, in the same order, and the same totals. The matrices come
// from real plannings of the Adventure; the digests were taken with the file of commit b79b51c.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),R=require('../../model/AdventureRectangularRegion'),rows=require('./rectangular-region.fixtures.json');let none=0;
for(const [i,c] of rows.entries()){const m=c.m.map(r=>[...r].map(v=>v==='#'?6:0)),seen=[],out=R.analyze(m,c.a.map(([x,y])=>({x,y})),{...c.o,onCandidate:q=>seen.push(q)});assert.equal(seen.length,c.n,`entrada ${i}`);assert.equal(createHash('sha256').update(JSON.stringify([out,seen])).digest('hex'),c.sha,`entrada ${i}`);if(!c.n)none++;}
assert(none>=4);assert.throws(()=>R.analyze([[6]],[],{}),/invalida/);console.log(`ok ${rows.length} análises reais iguais às de antes, ${none} sem candidato`);
