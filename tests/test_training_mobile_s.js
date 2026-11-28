// Test sulle regole di training_mobile_s.html (chiavi ts_). Dati solo fittizi.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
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
const UP = 2, LO = 1; // indici di seduta con scheda Upper e Lower
const tplKeyOf = id => (UPPER.some(r => r[0] === id) ? 'upper' : 'lower');
const doneOf = id => (tplKeyOf(id) === 'upper' ? UP : LO);
// Storico con top chiuso: serie 1 a 12, le altre dentro il range.
const topHist = (id, w) => [S(0, tplKeyOf(id), [E(id, [[w, 12], [w, 10], [w, 9]])])];

// [id, nome, serie, lo, hi, recupero, attrezzo]
const UPPER = [
  ['chestpress', 'Chest press', 3, 8, 12, 90, 'machine'],
  ['latpulldown', 'Lat machine alla barra', 3, 8, 12, 90, 'machine'],
  ['shoulderpress', 'Shoulder press', 3, 8, 12, 90, 'machine'],
  ['rowdb', 'Rematore a un braccio con manubrio', 3, 8, 12, 90, 'dumbbell'],
  ['reverfly', 'Reverse fly su panca inclinata', 3, 8, 12, 60, 'dumbbell'],
  ['lateral', 'Alzate laterali con manubri', 3, 8, 12, 60, 'dumbbell'],
  ['curldb', 'Curl con manubri', 3, 8, 12, 60, 'dumbbell'],
  ['triextdb', 'Estensione tricipiti con manubrio sopra la testa', 3, 8, 12, 60, 'dumbbell']
];
const LOWER = [
  ['legpress', 'Leg press', 3, 8, 12, 90, 'machine'],
  ['rdldb', 'Stacco rumeno con manubri', 3, 8, 12, 90, 'dumbbell'],
  ['lunge', 'Bulgarian split squat con manubri', 3, 8, 12, 90, 'dumbbell'],
  ['hipthrustdb', 'Hip thrust con manubrio', 3, 8, 12, 90, 'dumbbell'],
  ['calf', 'Calf raise in piedi con manubri', 3, 8, 12, 60, 'dumbbell'],
  ['crunch', 'Crunch a terra', 2, 10, 12, 60, 'bodyweight'],
  ['revcrunch', 'Reverse crunch su panca', 2, 10, 12, 60, 'bodyweight']
];
// [id, passo, min, max] (null = nessun limite)
const LOADS = [
  ['chestpress', 5, 5, 90], ['latpulldown', 5, 5, 90], ['shoulderpress', 5, 5, 80], ['legpress', 10, 10, 200],
  ['rowdb', 2.5, null, null], ['reverfly', 2.5, null, null], ['lateral', 2.5, null, null], ['curldb', 2.5, null, null],
  ['triextdb', 2.5, null, null], ['rdldb', 2.5, null, null], ['lunge', 2.5, null, null], ['hipthrustdb', 2.5, null, null],
  ['calf', 2.5, null, null]
];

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

test('schede: elenco, ordine, nomi, serie, range, recuperi, attrezzo', () => {
  const a = app(0);
  [['upper', UPPER], ['lower', LOWER]].forEach(([k, exp]) => {
    const got = a.json('TEMPLATES.' + k + '.ex()').map(e => [e.id, e.name, e.sets, e.lo, e.hi, e.rest, e.equip]);
    assert.deepStrictEqual(got, exp, 'scheda ' + k);
  });
});

test('recupero massimo di 90 secondi in tutti gli esercizi', () => {
  const a = app(0);
  ['upper', 'lower'].forEach(k => a.json('TEMPLATES.' + k + '.ex()').forEach(e => {
    assert.ok(typeof e.rest === 'number' && e.rest > 0, e.id + ' recupero mancante');
    assert.ok(e.rest <= 90, e.id + ' recupero ' + e.rest + ' s oltre 90');
  }));
});

test('nessun bilanciere, nessun range oltre 12, addominali senza fit ball', () => {
  const a = app(0);
  ['upper', 'lower'].forEach(k => a.json('TEMPLATES.' + k + '.ex()').forEach(e => {
    assert.notStrictEqual(e.equip, 'barbell', e.id + ' con bilanciere');
    assert.ok(!/bilanciere|EZ/i.test(e.name), e.id + ' nome ' + e.name);
    assert.ok(e.hi <= 12, e.id + ' hi ' + e.hi);
  }));
  const core = a.json('TEMPLATES.lower.ex().filter(e=>e.abs)');
  assert.deepStrictEqual(core.map(e => e.name), ['Crunch a terra', 'Reverse crunch su panca']);
  core.forEach(e => {
    assert.ok(!/fit ?ball/i.test(e.name + ' ' + e.note + ' ' + e.yt), e.id + ' con fit ball');
    assert.strictEqual(e.equip, 'bodyweight', e.id + ' a corpo libero');
  });
  const ex = a.json('TEMPLATES.lower.ex()');
  const i = ex.findIndex(e => e.id === 'crunch');
  assert.strictEqual(i, ex.length - 2, 'crunch penultimo');
  assert.strictEqual(ex[i + 1].id, 'revcrunch');
  assert.ok(ex[i].sup && ex[i].sup === ex[i + 1].sup && ex[i].suptype === 'superset', 'superset addominali');
  assert.ok(!['upper', 'lower'].some(k => a.json('TEMPLATES.' + k + '.ex()').some(e => e.id !== 'crunch' && e.id !== 'revcrunch' && e.sup === ex[i].sup)), 'sup distinto');
});

test('passi e limiti di carico per esercizio', () => {
  const a = app(0);
  const all = a.json('TEMPLATES.upper.ex().concat(TEMPLATES.lower.ex())');
  LOADS.forEach(([id, step, min, max]) => {
    const e = all.find(x => x.id === id);
    assert.ok(e, id + ' mancante');
    assert.strictEqual(e.step, step, id + ' passo');
    assert.strictEqual(e.min == null ? null : e.min, min, id + ' min');
    assert.strictEqual(e.max == null ? null : e.max, max, id + ' max');
    assert.strictEqual(a.ev('stepOf(TEMPLATES.' + tplKeyOf(id) + '.ex().find(e=>e.id==="' + id + '"))'), step, id + ' stepOf');
  });
});

test('note manubri: stesso tipo di manubrio; rematore e split squat: recupero dopo i due lati; hip thrust', () => {
  const a = app(0);
  const all = a.json('TEMPLATES.upper.ex().concat(TEMPLATES.lower.ex())');
  all.filter(e => e.equip === 'dumbbell').forEach(e =>
    assert.ok(e.note.includes('Usa sempre lo stesso tipo di manubrio, fisso o componibile, per questo esercizio.'), e.id));
  ['rowdb', 'lunge'].forEach(id => assert.ok(/recupero parte dopo aver completato i due lati/.test(all.find(e => e.id === id).note), id));
  const ht = all.find(e => e.id === 'hipthrustdb').note;
  assert.ok(/appoggiata alla panca/.test(ht) && /manubrio sui fianchi/.test(ht), ht);
  all.forEach(e => assert.ok(!e.note.includes(String.fromCharCode(0x2014)), e.id + ' trattino lungo'));
});

[['lateral', 6, 7.5], ['lateral', 7.5, 10], ['chestpress', 20, 25], ['legpress', 60, 70], ['rdldb', 20, 22.5]].forEach(([id, w, exp]) => {
  test('peso successivo: ' + id + ' ' + w + ' -> ' + exp, () => {
    const a = app(doneOf(id), topHist(id, w));
    assert.strictEqual(target(a, doneOf(id), id).w, exp);
  });
});

test('top non chiuso o altra serie sotto il minimo: stesso peso', () => {
  let a = app(UP, [S(0, 'upper', [E('lateral', [[7.5, 11], [7.5, 10], [7.5, 9]])])]);
  assert.strictEqual(target(a, UP, 'lateral').w, 7.5);
  a = app(UP, [S(0, 'upper', [E('chestpress', [[40, 12], [40, 9], [40, 7]])])]);
  assert.strictEqual(target(a, UP, 'chestpress').w, 40);
});

test('leg press al massimo (200) con top chiuso: resta 200 con motivazione', () => {
  const a = app(LO, topHist('legpress', 200));
  const t = target(a, LO, 'legpress');
  assert.strictEqual(t.w, 200);
  assert.ok(/massimo/.test(t.reason), 'motivazione: ' + t.reason);
});

test('macchina vicino al massimo: il peso proposto non supera il massimo', () => {
  const a = app(UP, topHist('shoulderpress', 78));
  assert.strictEqual(target(a, UP, 'shoulderpress').w, 80);
});

test('prima esecuzione: nessun peso proposto', () => {
  const a = app(UP);
  ['chestpress', 'lateral'].forEach(id => assert.strictEqual(target(a, UP, id).w, null, id));
});

test('addominali al top: nessun aumento di kg, variante piu\' difficile', () => {
  ['crunch', 'revcrunch'].forEach(id => {
    const a = app(LO, [S(0, 'lower', [E(id, [[0, 12], [0, 12]])])]);
    const t = target(a, LO, id);
    assert.ok(!(t.w > 0), id + ' peso proposto ' + t.w);
    assert.ok(/variante pi[uù] difficile/.test(t.reason), id + ' motivazione: ' + t.reason);
  });
});

test('timer: superset addominali, recupero solo dopo il reverse crunch', () => {
  const a = app(LO);
  focusOn(a, 'crunch');
  a.ev('toggleDone("crunch",0,60)');
  assert.ok(!timer(a).run, 'nessun recupero dopo il crunch');
  a.ev('toggleDone("revcrunch",0,60)');
  assert.ok(timer(a).run, 'recupero dopo il reverse crunch');
});

test('due coppie di superset adiacenti con sup distinti', () => {
  const a = app(0);
  const ex = a.json('buildSession(0).ex');
  const steps = a.json('buildSteps(buildSession(0).ex)');
  [['reverfly', 'lateral'], ['curldb', 'triextdb']].forEach(([p, q]) => {
    const i = ex.findIndex(e => e.id === p);
    assert.strictEqual(ex[i + 1].id, q);
    assert.ok(ex[i].sup && ex[i].sup === ex[i + 1].sup, p + ' sup');
    assert.strictEqual(ex[i].suptype, 'superset');
    assert.ok(steps.some(g => g.length === 2 && g[0] === i && g[1] === i + 1), p + ' passo unico');
  });
  assert.notStrictEqual(ex.find(e => e.id === 'reverfly').sup, ex.find(e => e.id === 'curldb').sup);
  assert.strictEqual(steps.filter(g => g.length > 1).length, 2);
});

test('timer: superset, recupero solo dopo il secondo esercizio di ciascuna coppia', () => {
  const a = app(0);
  [['reverfly', 'lateral'], ['curldb', 'triextdb']].forEach(([p, q]) => {
    a.ev('timerStop()');
    focusOn(a, p);
    a.ev('toggleDone("' + p + '",0,60)');
    assert.ok(!timer(a).run, 'nessun recupero dopo ' + p);
    a.ev('toggleDone("' + q + '",0,60)');
    assert.ok(timer(a).run, 'recupero dopo ' + q);
    assert.strictEqual(timer(a).t, 60);
  });
});

test('timer: nessun recupero all\'ultima serie della seduta', () => {
  const a = app(0);
  focusOn(a, 'curldb');
  allRows(a);
  fillAllExcept(a, [['triextdb', 2]]);
  a.ev('startRest(90)');
  a.ev('toggleDone("triextdb",2,60)');
  assert.ok(!timer(a).run, 'timer fermo');
  assert.strictEqual(timer(a).t, 0);
});

test('timer: con una serie aperta altrove il recupero parte', () => {
  const a = app(0);
  focusOn(a, 'curldb');
  allRows(a);
  fillAllExcept(a, [['triextdb', 2], ['chestpress', 0]]);
  a.ev('toggleDone("triextdb",2,60)');
  assert.ok(timer(a).run);
});

test('conferma completamento: rifiuto non salva', () => {
  const a = app(0);
  focusOn(a, 'chestpress');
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
  focusOn(a, 'chestpress');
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

test('conferma peso superiore: una volta per esercizio, di nuovo se sale', () => {
  const a = app(UP, topHist('chestpress', 20)); // proposto 25
  focusOn(a, 'chestpress');
  a.ev('updateSet("chestpress",0,"w","30")');
  a.ev('toggleDone("chestpress",0,90)');
  a.ev('toggleDone("chestpress",1,90)');
  assert.strictEqual(a.calls.confirm.length, 1);
  a.ev('updateSet("chestpress",2,"w","35")');
  a.ev('toggleDone("chestpress",2,90)');
  assert.strictEqual(a.calls.confirm.length, 2);
});

test('nessuna conferma per peso uguale, prima volta, corpo libero, spunta tolta', () => {
  let a = app(UP, topHist('chestpress', 20));
  focusOn(a, 'chestpress');
  a.ev('toggleDone("chestpress",0,90)'); // 25 kg, uguale al proposto
  a.ev('toggleDone("chestpress",0,90)'); // spunta tolta
  focusOn(a, 'latpulldown');
  a.ev('updateSet("latpulldown",0,"w","30")');
  a.ev('toggleDone("latpulldown",0,90)'); // prima esecuzione
  assert.strictEqual(a.calls.confirm.length, 0);
  a = app(LO, [S(0, 'lower', [E('crunch', [[0, 12], [0, 12]])])]);
  focusOn(a, 'crunch');
  a.ev('updateSet("crunch",0,"w","5")');
  a.ev('toggleDone("crunch",0,60)'); // corpo libero
  assert.strictEqual(a.calls.confirm.length, 0);
});

test('peso con la virgola decimale: 7,5 registrato come 7.5', () => {
  const a = app(UP);
  focusOn(a, 'lateral');
  a.ev('updateSet("lateral",0,"w","7,5")');
  assert.strictEqual(a.json('getActiveRef().data.lateral[0].w'), '7.5');
  assert.strictEqual(a.json('getActiveRef().data.lateral[1].w'), '7.5');
});

test('testi di setup e Programma: palestra, niente casa, divano, EZ', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', FILE), 'utf8');
  const setup = html.slice(html.indexOf('<div id="setup"'), html.indexOf('<!-- APP -->'));
  const a = app(0);
  a.ev('renderProgram()');
  const prog = a.el('v-program').innerHTML;
  [['setup', setup], ['Programma', prog]].forEach(([k, txt]) => {
    assert.ok(!/casa/i.test(txt), k + ': casa');
    assert.ok(!/divano/i.test(txt), k + ': divano');
    assert.ok(!/EZ/.test(txt), k + ': EZ');
    assert.ok(/palestra/i.test(txt), k + ': palestra');
    assert.ok(!txt.includes(String.fromCharCode(0x2014)), k + ': trattino lungo');
  });
  assert.ok(/stesso tipo di manubrio/.test(prog) && /superset/.test(prog), 'Programma incompleto');
});

module.exports = T;
