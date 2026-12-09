'use strict';
// Diagnostic-only wrapper. Execute the original test as a CommonJS module, adding
// the observed per-seed counts to the output before the historical assertion.
// No source on disk is changed, and all original assertions remain in place.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../..'));
const file=path.join(root,'tests/barriers/path-agent.test.js');
const src=fs.readFileSync(file,'utf8');
const anchor='assert(cases[0].rows.length===2&&cases[1].rows.length===2&&cases[3].rows.length===2)';
if(src.split(anchor).length!==2)throw Error('PATH_AGENT_PROBE_ANCHOR_INVALID');
const code=src.replace(anchor,`console.error('BM_PATH_AGENT_COUNTS '+JSON.stringify(cases.map(c=>({seed:c.seed,rooms:c.rooms,rows:c.rows.length}))));${anchor.slice(0,-1)},${JSON.stringify(anchor)})`);
const test=new Module(file,module);test.filename=file;test.paths=Module._nodeModulePaths(path.dirname(file));test._compile(code,file);
