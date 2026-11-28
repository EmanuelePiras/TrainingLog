// Uso offline e installazione (entrambe le app)
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { load } = require('./harness');
const ROOT = path.join(__dirname, '..');
const T = [];
const test = (name, fn) => T.push({ name: 'pwa: ' + name, fn });
const APPS = [['training_mobile.html', 'mobile', 'tt_'], ['training_mobile_s.html', 'mobile_s', 'ts_']];

APPS.forEach(([file, k]) => {
  test(file + ': manifest, icone e registrazione del service worker', () => {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(html.includes('<link rel="manifest" href="manifest_' + k + '.webmanifest">'), 'link al manifest');
    assert.ok(html.includes('rel="apple-touch-icon" href="icons/icon_' + k + '_192.png"'), 'icona iOS');
    assert.ok(/navigator\.serviceWorker\.register\('sw\.js'\)/.test(html), 'registrazione sw.js');
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest_' + k + '.webmanifest'), 'utf8'));
    assert.strictEqual(man.start_url, file);
    assert.strictEqual(man.id, file);
    assert.strictEqual(man.display, 'standalone');
    man.icons.forEach(ic => assert.ok(fs.existsSync(path.join(ROOT, ic.src)), 'icona ' + ic.src));
    assert.deepStrictEqual(man.icons.map(ic => ic.sizes), ['192x192', '512x512']);
  });
});

test('sw.js: sintassi, file in cache, nessuna cache per JSONBin', () => {
  const src = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  new Function(src); // errore di sintassi = test fallito
  APPS.forEach(([file, k]) => {
    [file, 'manifest_' + k + '.webmanifest', 'icons/icon_' + k + '_192.png', 'icons/icon_' + k + '_512.png'].forEach(f => {
      assert.ok(src.includes("'" + f + "'"), f + ' non in cache');
      assert.ok(fs.existsSync(path.join(ROOT, f)), f + ' mancante');
    });
  });
  assert.ok(!/jsonbin/i.test(src.replace(/^\/\/.*$/gm, '')), 'jsonbin nel codice del service worker');
  assert.ok(/req\.method!=='GET'/.test(src), 'richieste non GET escluse');
});

test('senza supporto service worker le app partono comunque', () => {
  APPS.forEach(([file, k, p]) => {
    const a = load(file, { storage: {} });
    a.ev('init()');
    assert.strictEqual(a.el('setup').style.display, 'flex', file + ' schermata iniziale');
  });
});

module.exports = T;
