'use strict';
// Each child gets a fresh module cache. Keep exit status, not megabytes of assertions.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const report = [];
function run(file, args = []) {
    const start = performance.now();
    const p = spawnSync(process.execPath, [file, ...args], {cwd: root, encoding: 'utf8', maxBuffer: 32 << 20});
    report.push({file, args, seconds: +(0.001 * (performance.now() - start)).toFixed(2),
        exit: p.status, ...(p.status === 0 ? {} : {error: (p.error?.message || p.stderr || p.stdout).slice(-2000)})});
    console.log(file, ...args, p.status);
    fs.writeFileSync(path.join(__dirname, process.argv.includes('--extras')?'extras.json':'suites.json'), JSON.stringify(report, null, 2));
}
if (process.argv.includes('--extras')) {
    for(const dir of ['barriers','mimic'])for(const f of fs.readdirSync(path.join(root,'tests',dir)).sort())
        if(f.endsWith('.test.js'))run(`tests/${dir}/${f}`);
    run('tests/ui/permanent-items.test.js');
}
else {
    // Run individually: a stale assertion in one suite must not hide later results.
    for (const file of fs.readdirSync(path.join(root, 'tests/adventure')).sort())
        if (file.endsWith('.test.js')) run(`tests/adventure/${file}`);
    for (const suite of require('../../tests/run-all').suites.filter(s => !s.startsWith('adventure')))
        run('tests/run-all.js', ['--suite', suite, '--reference']);
}
