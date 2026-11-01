// Test sulle regole di training_mobile_s.html (chiavi ts_). Dati solo fittizi.
'use strict';
const assert = require('assert');
const { load } = require('./harness');

const FILE = 'training_mobile_s.html';
const T = [];
const test = (name, fn) => T.push({ name: 'training_mobile_s: ' + name, fn });

const CFG = done => ({ start: '2026-01-05', done, sync: {}, theme: 'light', ytChannel: 'Canale Test' });
const S = (idx, tplKey, entries) => ({ idx, date: '2026-01-05', tplKey, name: tplKey, block: 'std', entries });
const E = (id, sets) => ({ id, name: id, sets: sets.map(([w, r]) => ({ w, r })) });
const app = (done, sessions) => load(FILE, { storage: { ts_cfg: CFG(done), ts_sessions: sessions || [] } });
const target = (a, done, id) => a.json('targetFor(buildSession(' + done + ').ex.find(e=>e.id==="' + id + '"),infoFor(' + done + '))');
const focusOn = (a, id) => { a.ev('renderToday()'); a.ev('openFocusEx(cur.ex.findIndex(e=>e.id==="' + id + '"))'); };
const allRows = a => a.ev('cur.ex.forEach(e=>rowsFor(e))');
const fillAllExcept = (a, keep) => a.ev('(()=>{const a=getActiveRef();cur.ex.forEach(e=>a.data[e.id].forEach((r,i)=>{r.w=6;r.r=8;r.done=!' +
  JSON.stringify(keep) + '.some(k=>k[0]===e.id&&k[1]===i);}));})()');
const timer = a => a.json('timer');

test('rotazione upper, lower, upper', () => {
  const a = app(0);
  assert.deepStrictEqual([0, 1, 2].map(d => a.ev('infoFor(' + d + ').tplKey')), ['upper', 'lower', 'upper']);
});

test('nessuna fase ne\' deload', () => {
  const a = app(0);
  for (let d = 0; d < 30; d++) {
    const info = a.json('infoFor(' + d + ')');
    assert.ok(!('phase' in info), 'fase alla seduta ' + d);
    const tpl = a.json('TEMPLATES.' + info.tplKey + '.ex()');
    a.json('buildSession(' + d + ').ex').forEach((e, i) => {
      assert.deepStrictEqual([e.sets, e.lo, e.hi], [tpl[i].sets, tpl[i].lo, tpl[i].hi], e.id + ' alla seduta ' + d);
      assert.ok(!e.tech, e.id + ' di tecnica');
    });
  }
});

test('peso: overhead press al top, manubri +2: 10', () => {
  const a = app(2, [S(0, 'upper', [E('ohp', [[8, 10], [6, 9], [6, 8]])])]);
  const ex = a.json('buildSession(2).ex.find(e=>e.id==="ohp")');
  assert.deepStrictEqual([ex.lo, ex.hi], [8, 10]);
  assert.strictEqual(target(a, 2, 'ohp').w, 10);
});

test('peso: push-up al top, nessun aumento di kg, variante piu\' difficile', () => {
  const a = app(2, [S(0, 'upper', [E('pushup', [[0, 12], [0, 12], [0, 12]])])]);
  const t = target(a, 2, 'pushup');
  assert.ok(!(t.w > 0), 'peso proposto ' + t.w);
  assert.ok(/variante pi[uù] difficile/.test(t.reason), 'motivazione: ' + t.reason);
});

test('superset reverse fly + alzate laterali adiacenti', () => {
  const a = app(0);
  const ex = a.json('buildSession(0).ex');
  const i = ex.findIndex(e => e.id === 'reverfly');
  assert.strictEqual(ex[i + 1].id, 'lateral');
  assert.strictEqual(ex[i].sup, ex[i + 1].sup);
  assert.strictEqual(ex[i].suptype, 'superset');
  assert.ok(a.json('buildSteps(buildSession(0).ex)').some(g => g.length === 2 && g[0] === i && g[1] === i + 1));
});

test('timer: superset, recupero solo dopo la seconda', () => {
  const a = app(0);
  focusOn(a, 'reverfly');
  a.ev('toggleDone("reverfly",0,75)');
  assert.ok(!timer(a).run, 'nessun recupero dopo il reverse fly');
  a.ev('toggleDone("lateral",0,60)');
  assert.ok(timer(a).run, 'recupero dopo le alzate laterali');
});

test('timer: nessun recupero all\'ultima serie della seduta', () => {
  const a = app(0);
  focusOn(a, 'reverfly');
  allRows(a);
  fillAllExcept(a, [['lateral', 2]]);
  a.ev('startRest(90)');
  a.ev('toggleDone("lateral",2,60)');
  assert.ok(!timer(a).run, 'timer fermo');
  assert.strictEqual(timer(a).t, 0);
});

test('timer: con una serie aperta altrove il recupero parte', () => {
  const a = app(0);
  focusOn(a, 'reverfly');
  allRows(a);
  fillAllExcept(a, [['lateral', 2], ['curl', 0]]);
  a.ev('toggleDone("lateral",2,60)');
  assert.ok(timer(a).run);
});

test('conferma completamento: rifiuto non salva', () => {
  const a = app(0);
  focusOn(a, 'pushup');
  allRows(a);
  fillAllExcept(a, []);
  a.answers.push(false);
  a.ev('completeSession()');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.strictEqual(a.json('SESS()').length, 0);
  assert.strictEqual(a.ev('cfg.done'), 0);
});

test('conferma completamento: accettazione salva e passa allo Storico', () => {
  const a = app(0);
  focusOn(a, 'pushup');
  allRows(a);
  fillAllExcept(a, []);
  a.ev('completeSession()');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.strictEqual(a.calls.alert.length, 0);
  assert.strictEqual(a.json('SESS()').length, 1);
  assert.strictEqual(JSON.parse(a.storage.getItem('ts_cfg')).done, 1);
  assert.ok(a.el('nav-hist').classList.contains('active'));
  assert.strictEqual(a.el('tb-title').textContent, 'Storico');
});

const ohpHist = () => [S(0, 'upper', [E('ohp', [[8, 10], [6, 9], [6, 8]])])]; // proposto 10

test('conferma peso superiore: una volta per esercizio, di nuovo se sale', () => {
  const a = app(2, ohpHist());
  focusOn(a, 'ohp');
  a.ev('updateSet("ohp",0,"w","12")');
  a.ev('toggleDone("ohp",0,120)');
  a.ev('toggleDone("ohp",1,120)');
  assert.strictEqual(a.calls.confirm.length, 1);
  a.ev('updateSet("ohp",2,"w","14")');
  a.ev('toggleDone("ohp",2,120)');
  assert.strictEqual(a.calls.confirm.length, 2);
});

test('nessuna conferma per peso uguale, prima volta, corpo libero, spunta tolta', () => {
  const a = app(2, ohpHist().concat([S(0, 'upper', [E('pushup', [[0, 10], [0, 10], [0, 9]])])]));
  focusOn(a, 'ohp');
  a.ev('toggleDone("ohp",0,120)'); // 10 kg, uguale al proposto
  a.ev('toggleDone("ohp",0,120)'); // spunta tolta
  focusOn(a, 'curl');
  a.ev('updateSet("curl",0,"w","30")');
  a.ev('toggleDone("curl",0,90)'); // prima esecuzione
  focusOn(a, 'pushup');
  a.ev('updateSet("pushup",0,"w","5")');
  a.ev('toggleDone("pushup",0,90)'); // corpo libero
  assert.strictEqual(a.calls.confirm.length, 0);
});

test('nessun esercizio oltre 12 ripetizioni, push-up 8-12, core crunch su fit ball', () => {
  const a = app(0);
  ['upper', 'lower'].forEach(k => a.json('TEMPLATES.' + k + '.ex()').forEach(e => assert.ok(e.hi <= 12, e.id + ' hi ' + e.hi)));
  const pu = a.json('TEMPLATES.upper.ex().find(e=>e.id==="pushup")');
  assert.deepStrictEqual([pu.lo, pu.hi], [8, 12]);
  const core = a.json('TEMPLATES.lower.ex().filter(e=>e.abs)');
  assert.strictEqual(core.length, 1);
  assert.strictEqual(core[0].name, 'Crunch su fit ball');
});

module.exports = T;
