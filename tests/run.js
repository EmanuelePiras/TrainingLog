// Punto di ingresso dei test: node tests/run.js dalla radice del repository.
'use strict';
const tests = [].concat(
  require('./test_training_mobile'),
  require('./test_training_mobile_s'),
  require('./test_pwa')
);

let passed = 0;
const failed = [];
for (const t of tests) {
  try {
    t.fn();
    passed++;
    console.log('OK       ' + t.name);
  } catch (e) {
    failed.push(t.name);
    console.log('FALLITO  ' + t.name);
    console.log('         ' + String(e && e.message || e).split('\n').join('\n         '));
  }
}
console.log('\nTotale: ' + tests.length + ', superati: ' + passed + ', falliti: ' + failed.length);
if (failed.length) process.exitCode = 1;
