'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),os=require('node:os');
const root=path.resolve(__dirname,'../..');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,n+'.json'),'utf8'));
const write=(n,data)=>fs.writeFileSync(path.join(__dirname,n+'.json'),JSON.stringify(data,null,2)+'\n');
const results=read('RESULTADOS_AUDITORIA'),critical=read('SEEDS_CRITICAS');
const components=['probes','runtime','browser','reference','traversal','suites','extras','spatial'];
for(const key of components)results[key]=read(key);
const git=(...args)=>cp.execFileSync('git',args,{cwd:root,encoding:'utf8'}).trimEnd().split(/\r?\n/).filter(Boolean);
const dirty=git('status','--porcelain','--untracked-files=all','--','.',':(exclude)audit');
results.localInputs=dirty.map(line=>({status:line.slice(0,2),file:line.slice(3),sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,line.slice(3)))).digest('hex')}));
results.environment={platform:process.platform,release:os.release(),cpu:os.cpus()[0].model,logicalCPUs:os.cpus().length};
results.testSummary={commands:results.suites.length+results.extras.length,failed:[...results.suites,...results.extras].filter(r=>r.exit!==0).map(({file,args})=>({file,args}))};
critical.cases=[
    {seed:'137',theme:'fortaleza',difficulty:5,mapIndex:1,description:'Um morcego planejado consome um sorteio global. O ogro não chega ao alvo (2,7) em 20 s; movimento final inferior a 2 px em 5 s.',script:'runtime.js'},
    {seed:'4294967295',theme:'fortaleza',difficulty:5,mapIndex:1,description:'Dois morcegos planejados, dois sorteios globais descartados.',script:'runtime.js'},
    {seed:'1',theme:['fortaleza','santuario'],difficulty:1,mapIndex:1,description:'Matriz idêntica trocando apenas o perfil.',script:'probes.js'},
    {seed:'4138583131',theme:'fortaleza',difficulty:1,mapIndex:1,description:'Maior razão observada caminho/distância Manhattan entre portais: 3,8.',script:'sample.js'},
    {seed:'1095129209',theme:'fortaleza',difficulty:5,mapIndex:4,description:'Uma decisão usa o fallback de clearance; sem recusa.',script:'sample.js'},
    {seed:'3572985707',theme:'cavernas',difficulty:5,mapIndex:4,description:'11 células de articulação após refinamento.',script:'sample.js'}
];
write('RESULTADOS_AUDITORIA',results);write('SEEDS_CRITICAS',critical);
// These exact intermediate files were produced by the audit and just merged above.
for(const key of components)fs.unlinkSync(path.join(__dirname,key+'.json'));
