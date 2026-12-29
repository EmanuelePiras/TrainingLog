// Test sulle regole di training_mobile.html (chiavi tt_). Dati solo fittizi.
'use strict';
const assert = require('assert');
const { load } = require('./harness');

const FILE = 'training_mobile.html';
const T = [];
const test = (name, fn) => T.push({ name: 'training_mobile: ' + name, fn });

const CFG = (done, extra) => Object.assign({ start: '2026-01-05', done, sync: {}, theme: 'light', ytChannel: 'Canale Test' }, extra || {});
const S = (idx, tplKey, phase, entries) => ({ idx, date: '2026-01-05', tplKey, name: tplKey, phase, entries });
const E = (id, sets, tech) => ({ id, name: id, sets: sets.map(([w, r]) => ({ w, r })), tech: !!tech });
const app = (done, sessions, extra) => load(FILE, { storage: { tt_cfg: CFG(done, extra), tt_sessions: sessions || [] } });
const modeB = done => ({ deload: { macro: Math.floor(done / 28), mode: 'B' } });
const target = (a, done, id) => a.json('targetFor(buildSession(' + done + ').ex.find(e=>e.id==="' + id + '"),infoFor(' + done + '))');
const exOf = (a, done, id) => a.json('buildSession(' + done + ').ex.find(e=>e.id==="' + id + '")');
// Apre la schermata esercizio sul passo che contiene l'esercizio indicato.
const focusOn = (a, id) => { a.ev('renderToday()'); a.ev('openFocusEx(cur.ex.findIndex(e=>e.id==="' + id + '"))'); };
const allRows = a => a.ev('cur.ex.forEach(e=>rowsFor(e))');
// Segna come completate tutte le serie della seduta tranne quelle indicate [[id, i], ...].
const fillAllExcept = (a, keep) => a.ev('(()=>{const a=getActiveRef();cur.ex.forEach(e=>a.data[e.id].forEach((r,i)=>{r.w=20;r.r=8;r.done=!' +
  JSON.stringify(keep) + '.some(k=>k[0]===e.id&&k[1]===i);}));})()');
const timer = a => a.json('timer');

// Rotazione e fasi
test('rotazione delle sedute 0-4', () => {
  const a = app(0);
  assert.deepStrictEqual([0, 1, 2, 3, 4].map(d => a.ev('infoFor(' + d + ').tplKey')), ['lowerA', 'upperA', 'lowerB', 'upperB', 'lowerA']);
});

test('fasi del macrociclo per seduta', () => {
  const a = app(0);
  const ph = d => a.ev('infoFor(' + d + ').phase.name');
  [0, 7].forEach(d => assert.strictEqual(ph(d), 'Accumulo base', 'seduta ' + d));
  [8, 15].forEach(d => assert.strictEqual(ph(d), 'Accumulo+', 'seduta ' + d));
  [16, 23].forEach(d => assert.strictEqual(ph(d), 'Intensificazione', 'seduta ' + d));
  [24, 27].forEach(d => assert.strictEqual(ph(d), 'Deload', 'seduta ' + d));
  assert.strictEqual(ph(28), 'Accumulo base');
});

test('range delle alzate principali per fase', () => {
  const a = app(0);
  const main = { squat: 0, bench: 1, deadlift: 2, ohp: 3 };
  [[0, 6, 8], [8, 5, 7], [16, 4, 6]].forEach(([base, lo, hi]) => {
    Object.entries(main).forEach(([id, off]) => {
      const e = exOf(a, base + off, id);
      assert.ok(e.main, id + ' marcato main');
      assert.deepStrictEqual([e.lo, e.hi], [lo, hi], id + ' alla seduta ' + (base + off));
    });
  });
});

test('gli accessori non cambiano range con la fase', () => {
  const a = app(0);
  [0, 8, 16].forEach(base => {
    const hack = exOf(a, base, 'hack');
    assert.deepStrictEqual([hack.lo, hack.hi], [6, 8], 'hack squat alla seduta ' + base);
    for (let k = 0; k < 4; k++) {
      const tplKey = a.ev('infoFor(' + (base + k) + ').tplKey');
      const tpl = a.json('TEMPLATES.' + tplKey + '.ex()');
      a.json('buildSession(' + (base + k) + ').ex').forEach((e, i) => {
        if (!e.main) assert.deepStrictEqual([e.lo, e.hi], [tpl[i].lo, tpl[i].hi], e.id + ' alla seduta ' + (base + k));
      });
    }
  });
});

test('deload A (predefinito): meta\' delle serie, ripetizioni al minimo, recupero max 120 s', () => {
  const a = app(0);
  for (let d = 24; d < 28; d++) {
    assert.strictEqual(a.ev('infoFor(' + d + ').deloadMode'), 'A', 'modalita\' alla seduta ' + d);
    const tplKey = a.ev('infoFor(' + d + ').tplKey');
    const tpl = a.json('TEMPLATES.' + tplKey + '.ex()');
    a.json('buildSession(' + d + ').ex').forEach((e, i) => {
      assert.strictEqual(e.sets, Math.ceil(tpl[i].sets / 2), e.id + ' serie alla seduta ' + d);
      assert.strictEqual(e.hi, e.lo, e.id + ' ripetizioni al minimo alla seduta ' + d);
      assert.strictEqual(e.lo, tpl[i].lo, e.id + ' minimo del range alla seduta ' + d);
      assert.ok(e.rest <= 120, e.id + ' recupero ' + e.rest + ' alla seduta ' + d);
      assert.ok(!e.tech, e.id + ' di tecnica nel deload');
    });
  }
});

test('deload B: 2 serie e recupero max 90 s', () => {
  const a = app(24, [], modeB(24));
  for (let d = 24; d < 28; d++) {
    assert.strictEqual(a.ev('infoFor(' + d + ').deloadMode'), 'B', 'modalita\' alla seduta ' + d);
    a.json('buildSession(' + d + ').ex').forEach(e => {
      assert.strictEqual(e.sets, 2, e.id + ' alla seduta ' + d);
      assert.ok(e.rest <= 90, e.id + ' recupero ' + e.rest + ' alla seduta ' + d);
    });
  }
  assert.strictEqual(a.ev('infoFor(52).deloadMode'), 'A', 'la scelta vale solo per il macrociclo in cui e\' stata fatta');
});

test('deload: scelta solo alla prima seduta e prima di spuntare serie', () => {
  const a = app(24);
  a.ev('renderToday()');
  assert.ok(/setDeloadMode\('B'\)/.test(a.el('v-today').innerHTML), 'scelta visibile alla prima seduta');
  a.ev('setDeloadMode("B")');
  assert.strictEqual(a.ev('infoFor(24).deloadMode'), 'B');
  assert.strictEqual(a.ev('cur.ex.find(e=>e.id==="squat").sets'), 2);
  assert.deepStrictEqual(JSON.parse(a.storage.getItem('tt_cfg')).deload, { macro: 0, mode: 'B' });
  a.ev('cur.ex.forEach(e=>rowsFor(e))');
  a.ev('getActiveRef().data.squat[0].done=true');
  a.ev('setDeloadMode("A")');
  assert.strictEqual(a.ev('infoFor(24).deloadMode'), 'B', 'nessun cambio a seduta iniziata');
  const b = app(25, [], modeB(25));
  b.ev('renderToday()');
  assert.ok(!/setDeloadMode/.test(b.el('v-today').innerHTML), 'nessuna scelta dalla seconda seduta');
  b.ev('setDeloadMode("A")');
  assert.strictEqual(b.ev('infoFor(25).deloadMode'), 'B');
});

test('pendolo squat/stacco', () => {
  const a = app(0);
  let prevSquatTech = null;
  for (let r = 0; r < 6; r++) {
    const sq = exOf(a, r * 4, 'squat'), dl = exOf(a, r * 4 + 2, 'deadlift');
    assert.notStrictEqual(!!sq.tech, !!dl.tech, 'rotazione ' + r + ': uno solo di tecnica');
    const heavy = sq.tech ? dl : sq, tech = sq.tech ? sq : dl;
    assert.strictEqual(heavy.sets, 4, 'rotazione ' + r + ': spinta 4 serie');
    assert.strictEqual(tech.sets, 3, 'rotazione ' + r + ': tecnica 3 serie');
    if (prevSquatTech !== null) assert.notStrictEqual(!!sq.tech, prevSquatTech, 'rotazione ' + r + ': scambio');
    prevSquatTech = !!sq.tech;
  }
  [24, 26, 52, 54].forEach(d => a.json('buildSession(' + d + ').ex').forEach(e => assert.ok(!e.tech, e.id + ' di tecnica nel deload (seduta ' + d + ')')));
});

// Peso proposto
test('peso a) accessorio macchina al top: 62', () => {
  const a = app(4, [S(0, 'lowerA', 'Accumulo base', [E('hack', [[60, 8], [55, 7], [55, 6]])])]);
  assert.strictEqual(target(a, 4, 'hack').w, 62);
});

test('peso b) serie sotto il minimo: 60, punta a piu\' ripetizioni', () => {
  const a = app(4, [S(0, 'lowerA', 'Accumulo base', [E('hack', [[60, 8], [55, 6], [55, 5]])])]);
  const t = target(a, 4, 'hack');
  assert.strictEqual(t.w, 60);
  assert.strictEqual(t.reason, 'punta a più ripetizioni');
});

test('peso c) serie 1 sotto il top: 60', () => {
  const a = app(4, [S(0, 'lowerA', 'Accumulo base', [E('hack', [[60, 7], [60, 8], [60, 8]])])]);
  assert.strictEqual(target(a, 4, 'hack').w, 60);
});

test('peso d) cambio di fase con top chiuso: 92', () => {
  const a = app(16, [S(8, 'lowerA', 'Accumulo+', [E('squat', [[90, 7], [90, 7], [90, 6], [90, 6]])])]);
  assert.ok(!exOf(a, 16, 'squat').tech, 'squat di spinta alla seduta 16');
  assert.strictEqual(target(a, 16, 'squat').w, 92);
});

test('peso d) cambio di fase senza top: 90, nuova fase', () => {
  const a = app(16, [S(8, 'lowerA', 'Accumulo+', [E('squat', [[90, 6], [90, 6], [90, 6], [90, 5]])])]);
  const t = target(a, 16, 'squat');
  assert.strictEqual(t.w, 90);
  assert.ok(t.reason.startsWith('nuova fase'), 'motivazione: ' + t.reason);
});

test('peso e) dopo il deload: 112', () => {
  const a = app(32, [
    S(16, 'lowerA', 'Intensificazione', [E('squat', [[120, 6], [120, 6], [120, 5], [120, 5]])]),
    S(24, 'lowerA', 'Deload', [E('squat', [[72, 6], [72, 6]])])
  ]);
  assert.strictEqual(a.ev('infoFor(32).phase.name'), 'Accumulo base');
  assert.ok(!exOf(a, 32, 'squat').tech, 'squat di spinta alla seduta 32');
  assert.strictEqual(target(a, 32, 'squat').w, 112);
});

test('peso f) squat di tecnica: 90', () => {
  const a = app(4, [S(0, 'lowerA', 'Accumulo base', [E('squat', [[100, 8], [100, 8], [100, 7], [100, 7]])])]);
  assert.ok(exOf(a, 4, 'squat').tech, 'squat di tecnica alla seduta 4');
  const t = target(a, 4, 'squat');
  assert.strictEqual(t.w, 90);
  assert.ok(t.reason.startsWith('tecnica'), 'motivazione: ' + t.reason);
});

test('peso g) tecnica a peso pari o superiore conta come riferimento: 92', () => {
  const a = app(8, [
    S(0, 'lowerA', 'Accumulo base', [E('squat', [[88, 7], [88, 7], [88, 7], [88, 6]])]),
    S(4, 'lowerA', 'Accumulo base', [E('squat', [[90, 8], [90, 8], [90, 7]], true)])
  ]);
  assert.ok(!exOf(a, 8, 'squat').tech, 'squat di spinta alla seduta 8');
  assert.strictEqual(target(a, 8, 'squat').w, 92);
});

test('peso g) tecnica a peso inferiore resta esclusa: riferimento 88', () => {
  const a = app(8, [
    S(0, 'lowerA', 'Accumulo base', [E('squat', [[88, 7], [88, 7], [88, 7], [88, 6]])]),
    S(4, 'lowerA', 'Accumulo base', [E('squat', [[79, 8], [79, 8], [79, 8]], true)])
  ]);
  assert.strictEqual(target(a, 8, 'squat').w, 88);
});

test('peso h) deload A all\'85%: 102', () => {
  const a = app(24, [S(16, 'lowerA', 'Intensificazione', [E('squat', [[120, 5], [120, 5], [120, 5], [120, 4]])])]);
  const t = target(a, 24, 'squat');
  assert.strictEqual(t.w, 102);
  assert.strictEqual(t.reps, 4);
});

test('peso h) deload B al 60%: 72', () => {
  const a = app(24, [S(16, 'lowerA', 'Intensificazione', [E('squat', [[120, 5], [120, 5], [120, 5], [120, 4]])])], modeB(24));
  assert.strictEqual(target(a, 24, 'squat').w, 72);
});

test('peso e) dopo il deload A: 112', () => {
  const a = app(32, [
    S(16, 'lowerA', 'Intensificazione', [E('squat', [[120, 6], [120, 6], [120, 5], [120, 5]])]),
    S(24, 'lowerA', 'Deload', [E('squat', [[102, 4], [102, 4]])])
  ]);
  assert.strictEqual(target(a, 32, 'squat').w, 112);
});

// Passi di carico
test('passi di carico per attrezzo', () => {
  const a = app(0);
  const st = (w, eq) => a.ev('stepFor(' + w + ',"' + eq + '")');
  assert.strictEqual(st(19, 'dumbbell'), 1);
  assert.strictEqual(st(20, 'dumbbell'), 2);
  assert.strictEqual(st(35, 'dumbbell'), 2);
  assert.strictEqual(st(36, 'dumbbell'), 1);
  [10, 50, 150].forEach(w => ['machine', 'barbell', 'bodyweight'].forEach(eq => assert.strictEqual(st(w, eq), 1, eq + ' ' + w)));
});

test('incrementi proposti', () => {
  const a = app(0);
  const inc = (w, eq) => a.ev('incFor(' + w + ',"' + eq + '")');
  assert.strictEqual(inc(12, 'dumbbell'), 1);
  assert.strictEqual(inc(24, 'dumbbell'), 2);
  assert.strictEqual(inc(40, 'dumbbell'), 1);
  assert.strictEqual(inc(50, 'machine'), 1);
  assert.strictEqual(inc(100, 'machine'), 3);
});

// Timer di recupero
test('timer: serie alternate panca e rematore, recupero dopo ogni serie', () => {
  const a = app(1);
  focusOn(a, 'bench');
  a.ev('toggleDone("bench",0,120)');
  assert.ok(timer(a).run, 'recupero dopo la panca');
  a.ev('timerStop()');
  a.ev('toggleDone("rowdb",0,120)');
  assert.ok(timer(a).run, 'recupero dopo il rematore');
});

test('panca e rematore: 4 serie ciascuno, recupero 120 s', () => {
  const a = app(0);
  ['bench', 'rowdb'].forEach(id => {
    const e = exOf(a, 1, id);
    assert.strictEqual(e.sets, 4, id + ' serie');
    assert.strictEqual(e.rest, 120, id + ' recupero');
  });
});

test('Upper B: trazioni 4 serie, rematore petto appoggiato dopo l\'inclinata', () => {
  const a = app(0);
  const ex = a.json('buildSession(3).ex');
  const ids = ex.map(e => e.id);
  assert.strictEqual(ex.find(e => e.id === 'pullup').sets, 4);
  assert.strictEqual(ids.indexOf('rowcs'), ids.indexOf('inclinedb') + 1);
  const r = ex.find(e => e.id === 'rowcs');
  assert.deepStrictEqual([r.sets, r.lo, r.hi, r.rest, r.equip], [3, 8, 10, 90, 'dumbbell']);
  assert.ok(!r.sup, 'non accoppiato');
  assert.strictEqual(a.ev('ID2YT.rowcs'), 'chest supported dumbbell row');
});

test('timer: superset alzate laterali e face pull, recupero solo dopo la seconda', () => {
  const a = app(3);
  focusOn(a, 'lateral');
  a.ev('toggleDone("lateral",0,60)');
  assert.ok(!timer(a).run, 'nessun recupero dopo le alzate laterali');
  a.ev('toggleDone("facepull",0,60)');
  assert.ok(timer(a).run, 'recupero dopo il face pull');
  assert.strictEqual(timer(a).total, 60);
});

test('timer: nessun recupero all\'ultima serie della seduta, timer fermato', () => {
  const a = app(1);
  focusOn(a, 'bench');
  allRows(a);
  fillAllExcept(a, [['bench', 3]]);
  a.ev('startRest(90)');
  a.ev('toggleDone("bench",3,150)');
  const t = timer(a);
  assert.ok(!t.run, 'timer fermo');
  assert.strictEqual(t.t, 0);
});

test('timer: con una serie aperta altrove il recupero parte', () => {
  const a = app(1);
  focusOn(a, 'bench');
  allRows(a);
  fillAllExcept(a, [['bench', 3], ['dip', 2]]);
  a.ev('toggleDone("bench",3,150)');
  assert.ok(timer(a).run, 'recupero avviato');
});

// Conferme
test('conferma completamento: rifiuto non salva', () => {
  const a = app(0);
  focusOn(a, 'squat');
  allRows(a);
  fillAllExcept(a, []);
  a.answers.push(false);
  a.ev('completeSession()');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.strictEqual(a.json('SESS()').length, 0);
  assert.strictEqual(a.ev('cfg.done'), 0);
  assert.strictEqual(JSON.parse(a.storage.getItem('tt_cfg')).done, 0);
});

test('conferma completamento: accettazione salva e passa allo Storico', () => {
  const a = app(0);
  focusOn(a, 'squat');
  allRows(a);
  fillAllExcept(a, []);
  a.ev('completeSession()');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.strictEqual(a.calls.alert.length, 0);
  assert.strictEqual(a.json('SESS()').length, 1);
  assert.strictEqual(a.ev('cfg.done'), 1);
  assert.strictEqual(JSON.parse(a.storage.getItem('tt_cfg')).done, 1);
  assert.ok(a.el('nav-hist').classList.contains('active'), 'Storico attivo');
  assert.ok(!a.el('v-history').classList.contains('hidden'), 'vista Storico visibile');
  assert.strictEqual(a.el('tb-title').textContent, 'Storico');
});

const hackHist = () => [S(0, 'lowerA', 'Accumulo base', [E('hack', [[60, 8], [55, 7], [55, 6]])])]; // proposto 62

test('conferma peso superiore: una volta per esercizio, di nuovo se sale', () => {
  const a = app(4, hackHist());
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","65")');
  a.ev('toggleDone("hack",0,120)');
  assert.strictEqual(a.calls.confirm.length, 1);
  a.ev('toggleDone("hack",1,120)');
  assert.strictEqual(a.calls.confirm.length, 1, 'stesso peso: nessuna nuova conferma');
  a.ev('updateSet("hack",2,"w","67")');
  a.ev('toggleDone("hack",2,120)');
  assert.strictEqual(a.calls.confirm.length, 2, 'peso salito: nuova conferma');
  assert.ok(a.ev('getActiveRef().data.hack.every(r=>r.done)'));
});

test('conferma peso superiore: rifiuto lascia la serie non spuntata', () => {
  const a = app(4, hackHist());
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","65")');
  a.answers.push(false);
  a.ev('toggleDone("hack",0,120)');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.ok(!a.ev('getActiveRef().data.hack[0].done'));
});

test('nessuna conferma per peso uguale o inferiore', () => {
  const a = app(4, hackHist());
  focusOn(a, 'hack');
  a.ev('toggleDone("hack",0,120)');
  a.ev('updateSet("hack",1,"w","58")');
  a.ev('toggleDone("hack",1,120)');
  assert.strictEqual(a.calls.confirm.length, 0);
});

test('nessuna conferma alla prima esecuzione', () => {
  const a = app(0);
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","100")');
  a.ev('toggleDone("hack",0,120)');
  assert.strictEqual(a.calls.confirm.length, 0);
});

test('nessuna conferma a corpo libero', () => {
  const a = app(5, [S(1, 'upperA', 'Accumulo base', [E('dip', [[0, 9], [0, 9], [0, 9]])])]);
  focusOn(a, 'dip');
  a.ev('updateSet("dip",0,"w","10")');
  a.ev('toggleDone("dip",0,120)');
  assert.strictEqual(a.calls.confirm.length, 0);
});

test('nessuna conferma quando si toglie la spunta', () => {
  const a = app(4, hackHist());
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","65")');
  a.ev('toggleDone("hack",0,120)');
  a.ev('toggleDone("hack",0,120)');
  assert.strictEqual(a.calls.confirm.length, 1);
  assert.ok(!a.ev('getActiveRef().data.hack[0].done'));
});

// Interfaccia
test('nessun pulsante di eliminazione serie nella schermata esercizio', () => {
  const a = app(1);
  focusOn(a, 'dip');
  assert.ok(!/removeSet\(/.test(a.el('fc-body').innerHTML), 'esercizio singolo');
  focusOn(a, 'bench');
  assert.ok(!/removeSet\(/.test(a.el('fc-body').innerHTML), 'coppia');
});

test('coppie rese come sequenza intercalata', () => {
  const a = app(1);
  focusOn(a, 'bench');
  const seq = Array.from(a.el('fc-body').innerHTML.matchAll(/toggleDone\('(\w+)',(\d+)/g)).map(m => m[1] + m[2]);
  assert.deepStrictEqual(seq, ['bench0', 'rowdb0', 'bench1', 'rowdb1', 'bench2', 'rowdb2', 'bench3', 'rowdb3']);
});

test('riscaldamento sulle alzate principali', () => {
  const a = app(0);
  const wu = a.ev('warmupFor(100,"barbell")');
  ['40×5', '60×3', '80×2'].forEach(s => assert.ok(wu.includes(s), s + ' in ' + wu));
  assert.strictEqual(a.ev('warmupFor(25,"barbell")'), '');
});

// Coerenza dei dati
test('nessun esercizio oltre 12 ripetizioni', () => {
  const a = app(0);
  for (let d = 0; d < 28; d++) a.json('buildSession(' + d + ').ex').forEach(e => assert.ok(e.hi <= 12, e.id + ' hi ' + e.hi + ' alla seduta ' + d));
});

// ---- Rientro graduale (data odierna controllata, dati fittizi) ----
const setDay = (a, day) => a.ev('(()=>{const R=globalThis.__RD||(globalThis.__RD=Date);const t=new R("' + day + 'T09:00:00").getTime();' +
  'globalThis.Date=class extends R{constructor(...x){if(x.length)super(...x);else super(t);}static now(){return t;}};})()');
const plus = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const D0 = '2026-03-20'; // il periodo successivo comprende il cambio dell'ora di fine marzo
// Storico: una seduta piena per ciascuna scheda, serie 1 a 100 kg, top non chiuso. dates[3] e' l'ultima seduta.
const IDS = {
  lowerA: ['squat', 'hack', 'rdl', 'calfstand'], upperA: ['bench', 'rowdb', 'dip', 'curlinc', 'crunchcable'],
  lowerB: ['deadlift', 'bss', 'legcurlpron', 'calfseat'], upperB: ['ohp', 'pullup', 'inclinedb', 'rowcs', 'lateral', 'facepull', 'dragonflag']
};
const ROTK = ['lowerA', 'upperA', 'lowerB', 'upperB'];
const hist4 = (phase, last) => ROTK.map((k, i) => Object.assign(S(i, k, phase || 'Accumulo base',
  IDS[k].map(id => E(id, [[100, 6], [100, 6], [100, 6], [100, 6]]))), { date: plus(last || D0, i - 3) }));
const away = (days, done, extra, phase) => {
  const a = app(done === undefined ? 4 : done, hist4(phase), extra);
  setDay(a, plus(D0, days));
  a.ev('renderToday()');
  return a;
};
const html = a => a.el('v-today').innerHTML;
const cfgOf = a => JSON.parse(a.storage.getItem('tt_cfg'));
const curT = (a, id) => a.json('targetFor(cur.ex.find(e=>e.id==="' + id + '"),cur.info)');
const curE = (a, id) => a.json('cur.ex.find(e=>e.id==="' + id + '")');
// Completa la seduta corrente ai pesi proposti, con le ripetizioni minime (o quelle indicate).
const doSession = (a, day, reps) => {
  if (day) setDay(a, day);
  a.ev('renderToday()');
  allRows(a);
  a.ev('(()=>{const d=getActiveRef().data;cur.ex.forEach(e=>d[e.id].forEach(r=>{if(r.w==="")r.w=50;r.r=' + (reps || 'e.lo') + ';r.done=true;}));})()');
  a.ev('completeSession()');
  a.ev('renderToday()');
  return a.json('SESS()').pop();
};
const near = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-9, m + ': ' + x + ' invece di ' + y);

test('rientro: soglie dei giorni di assenza', () => {
  [[6, null], [7, 1], [13, 1], [14, 2], [27, 2], [28, 3], [55, 3], [56, 4], [200, 4]].forEach(([d, lv]) => {
    const a = away(d);
    const p = a.json('retProposal()');
    if (lv === null) { assert.strictEqual(p, null); assert.ok(!/acceptReturn/.test(html(a))); }
    else {
      assert.deepStrictEqual([p.days, p.lv], [d, lv], d + ' giorni');
      assert.ok(html(a).includes(d + ' giorni') && /acceptReturn/.test(html(a)) && /declineReturn/.test(html(a)) && /pickRetLevel\(4\)/.test(html(a)));
    }
  });
});

test('rientro: nessuna proposta senza storico o a seduta iniziata', () => {
  const a = app(0); setDay(a, '2026-12-01'); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()'), null);
  a.ev('startInjuryReturn()');
  assert.ok(!cfgOf(a).ret);
  const b = away(20); allRows(b);
  b.ev('getActiveRef().data.hack[0].done=true;LS.s(KA,getActiveRef())'); b.ev('renderToday()');
  assert.strictEqual(b.json('retProposal()'), null);
  b.ev('startReturn(2,"pausa")'); b.ev('startInjuryReturn()');
  assert.ok(!cfgOf(b).ret);
});

test('rientro: la data odierna e\' quella locale anche poco dopo mezzanotte', () => {
  const a = app(0);
  assert.strictEqual(a.ev('fmt(new Date(2026,6,10,0,30))'), '2026-07-10');
  assert.strictEqual(a.ev('daysBetween("2026-03-28","2026-03-30")'), 2);
  assert.strictEqual(a.ev('daysBetween("2026-10-24","2026-10-26")'), 2);
});

test('rientro: pesi, serie e ripetizioni di ogni livello (pausa e fastidio)', () => {
  const plan = {
    pausa: { 1: [[0.9, 0]], 2: [[0.8, 2]], 3: [[0.7, 2], [0.85, 3]], 4: [[0.6, 2], [0.75, 3], [0.9, 3]] },
    fastidio: { 1: [[0.9, 2], [0.9, 3]], 2: [[0.8, 2], [0.9, 3]], 3: [[0.7, 2], [0.85, 3]], 4: [[0.6, 2], [0.75, 3], [0.9, 3]] }
  };
  const res = { 1: 1, 2: 0.95, 3: 0.9, 4: 0.85 };
  Object.keys(plan).forEach(kind => [1, 2, 3, 4].forEach(lv => {
    const a = away(1); // livello scelto a mano
    a.ev('startReturn(' + lv + ',"' + kind + '")');
    const rots = plan[kind][lv];
    for (let n = 0; n < rots.length * 4; n++) {
      const [pct, maxSets] = rots[Math.floor(n / 4)], tag = kind + ' L' + lv + ' seduta ' + n;
      assert.strictEqual(a.ev('cur.info.phase.name'), 'Rientro', tag);
      assert.strictEqual(a.ev('cur.info.tplKey'), ROTK[n % 4], tag);
      const tpl = a.json('TEMPLATES[cur.info.tplKey].ex()');
      a.json('cur.ex').forEach((e, i) => {
        const t = tpl[i], lo = t.main ? 6 : t.lo;
        assert.deepStrictEqual([e.lo, e.hi, e.rest, !!e.tech], [lo, lo, t.rest, false], tag + ' ' + e.id);
        assert.strictEqual(e.sets, maxSets ? Math.min(t.sets, maxSets) : t.sets - 1, tag + ' ' + e.id + ' serie');
        const p = kind === 'fastidio' && ['squat', 'deadlift', 'rdl'].includes(e.id) ? 0.5 : pct;
        assert.strictEqual(curT(a, e.id).w, a.ev('roundLoad(100*' + p + ',"' + e.equip + '")'), tag + ' ' + e.id + ' peso');
      });
      const s = doSession(a, plus(D0, 1));
      assert.strictEqual(s.phase, 'Rientro');
      s.entries.forEach(e => near(e.ret, kind === 'fastidio' && ['squat', 'deadlift', 'rdl'].includes(e.id) ? Math.min(0.95, res[lv]) : res[lv], tag + ' ret ' + e.id));
    }
    assert.ok(!cfgOf(a).ret, 'rientro concluso');
    assert.strictEqual(a.ev('cfg.done'), lv >= 3 ? 28 : 4);
  }));
});

test('rientro: riscaldamento mantenuto, testata senza fase, RIR, spinta e modalita\' di deload', () => {
  const a = away(14, 24);
  a.ev('acceptReturn()');
  const h = html(a).split('class="led"')[0];
  assert.ok(/Rientro/.test(h) && /rot\. 1\/1/.test(h) && /80%/.test(h));
  assert.ok(!/RIR|spinta|setDeloadMode|Accumulo|Deload/.test(h));
  focusOn(a, 'squat');
  assert.ok(/risc\. /.test(a.el('fc-body').innerHTML));
  a.ev('openSettings()'); a.ev('renderProgram()');
  assert.ok(/Rientro L2.*rotazione 1\/1.*80%/.test(a.el('ss-pos').innerHTML));
  assert.ok(/Ora: .*Rientro L2/.test(a.el('v-program').innerHTML));
});

test('rientro: scelta di un altro livello', () => {
  const a = away(30);
  a.ev('pickRetLevel(2)');
  assert.ok(/L2: 1 rotazione/.test(html(a)));
  a.ev('acceptReturn()');
  assert.strictEqual(cfgOf(a).ret.lv, 2);
  assert.strictEqual(a.ev('cfg.done'), 4);
  assert.ok(!/acceptReturn/.test(html(a)), 'nessuna nuova proposta subito dopo l\'avvio');
});

test('rientro: rifiuto della proposta fino a una seduta nuova', () => {
  const a = away(10);
  a.ev('declineReturn()');
  assert.strictEqual(cfgOf(a).retNo, D0);
  assert.ok(!/acceptReturn/.test(html(a)));
  setDay(a, plus(D0, 40)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()'), null);
  assert.strictEqual(curT(a, 'hack').w, 100, 'carico pieno');
  const s = doSession(a);
  assert.strictEqual(s.phase, 'Accumulo base');
  assert.ok(!('ret' in s.entries[0]));
  setDay(a, plus(D0, 47)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()').lv, 1);
});

test('rientro: ciclo fermo e ripresa dalla stessa scheda', () => {
  const a = away(14, 6);
  a.ev('acceptReturn()');
  ['lowerB', 'upperB', 'lowerA', 'upperA'].forEach((k, i) => {
    assert.strictEqual(a.ev('cur.info.tplKey'), k);
    assert.strictEqual(a.ev('cfg.done'), 6);
    doSession(a, plus(D0, 14 + i));
  });
  assert.ok(!cfgOf(a).ret);
  assert.strictEqual(a.ev('cfg.done'), 6);
  assert.strictEqual(a.ev('cur.info.phase.name'), 'Accumulo base');
  assert.strictEqual(a.ev('cur.info.tplKey'), 'lowerB');
});

test('rientro: salto al nuovo macrociclo con L3, L4 e nel Deload', () => {
  [[28, 10, 28], [56, 10, 28], [28, 28, 28], [56, 30, 56], [28, 0, 0], [7, 24, 28], [14, 27, 28], [7, 23, 23], [14, 28, 28]].forEach(([d, from, to]) => {
    const a = away(d, from);
    a.ev('acceptReturn()');
    assert.strictEqual(a.ev('cfg.done'), to, d + ' giorni da ' + from);
    assert.strictEqual(a.ev('cur.info.phase.name'), 'Rientro');
    a.ev('cancelReturn()');
    assert.strictEqual(a.ev('cfg.done'), from, 'annullato da ' + from);
  });
});

test('rientro: bozza rigenerata all\'avvio, per ogni seduta, all\'annullamento e alla fine', () => {
  const a = away(14); allRows(a);
  const w = () => { allRows(a); return a.ev('getActiveRef().data.hack[0].w'); };
  assert.strictEqual(w(), 100);
  a.ev('acceptReturn()');
  assert.strictEqual(w(), 80);
  assert.strictEqual(a.ev('getActiveRef().data.hack.length'), 2);
  a.ev('cancelReturn()');
  assert.strictEqual(w(), 100);
  a.ev('acceptReturn()');
  const keys = new Set();
  for (let i = 0; i < 4; i++) {
    allRows(a);
    keys.add(JSON.parse(a.storage.getItem('tt_active')).idx);
    doSession(a, plus(D0, 14 + i));
  }
  assert.strictEqual(keys.size, 4);
  assert.strictEqual(JSON.parse(a.storage.getItem('tt_active')).idx, 4);
  assert.strictEqual(w(), 95);
});

test('rientro: termina dopo la prima seduta, con conferma e senza serie spuntate', () => {
  const a = away(14);
  a.ev('acceptReturn()');
  assert.ok(/cancelReturn/.test(html(a)) && !/endReturn/.test(html(a)));
  a.ev('endReturn()'); assert.ok(cfgOf(a).ret, 'nessun termine a zero sedute');
  doSession(a);
  assert.ok(!/cancelReturn/.test(html(a)) && /endReturn/.test(html(a)));
  a.ev('cancelReturn()'); assert.ok(cfgOf(a).ret, 'nessun annullamento dopo la prima');
  a.answers.push(false); a.ev('endReturn()'); assert.ok(cfgOf(a).ret, 'conferma rifiutata');
  allRows(a); a.ev('getActiveRef().data.bench[0].done=true;LS.s(KA,getActiveRef())'); a.ev('renderToday()');
  assert.ok(!/endReturn/.test(html(a)));
  a.ev('endReturn()'); assert.ok(cfgOf(a).ret);
  a.ev('getActiveRef().data.bench[0].done=false;LS.s(KA,getActiveRef())'); a.ev('endReturn()');
  assert.ok(!cfgOf(a).ret);
  assert.strictEqual(a.ev('cfg.done'), 4);
  assert.strictEqual(curT(a, 'hack').w, 95);
});

test('rientro: ripresa alla percentuale prevista, poi progressione normale', () => {
  const a = away(30);
  a.ev('acceptReturn()');
  for (let i = 0; i < 8; i++) doSession(a, plus(D0, 30 + i));
  assert.strictEqual(a.ev('cfg.done'), 28);
  assert.ok(!curE(a, 'squat').tech === (a.ev('cur.info.heavy') === 'squat'));
  let t = curT(a, 'hack');
  assert.deepStrictEqual([t.w, t.reason], [90, 'ripresa dopo rientro, 90%']);
  doSession(a, plus(D0, 38), 'e.hi');
  for (let i = 0; i < 3; i++) doSession(a, plus(D0, 39 + i));
  t = curT(a, 'hack');
  assert.strictEqual(t.w, 92, 'progressione normale');
  assert.ok(/serie 1 al top/.test(t.reason));
});

const RE = (id, w, ret) => Object.assign(E(id, [[w, 6], [w, 6]]), { ret });
test('rientro: ripresa senza -7%, nuova fase o incremento; tecnica e deload', () => {
  const top = [[100, 6], [100, 6], [100, 6], [100, 6]];
  const h = (ph, ret) => [S(0, 'lowerA', ph, [E('squat', top)]), S(0, 'lowerA', 'Rientro', [RE('squat', 80, 0.95)]), S(0, 'lowerA', 'Rientro', [RE('squat', 90, ret)])];
  assert.strictEqual(target(app(56, h('Intensificazione', 0.95)), 56, 'squat').w, 95, 'niente -7%');
  assert.strictEqual(target(app(8, h('Accumulo base', 0.95)), 8, 'squat').w, 95, 'niente nuova fase');
  assert.strictEqual(target(app(8, h('Accumulo base', 0.85)), 8, 'squat').w, 85, 'ret piu\' basso');
  const t = target(app(4, h('Accumulo base', 0.9)), 4, 'squat');
  assert.strictEqual(t.w, 80, 'tecnica -10%');
  assert.ok(/^ripresa dopo rientro, 90%/.test(t.reason));
  assert.strictEqual(target(app(24, h('Intensificazione', 0.9)), 24, 'squat').w, 85, 'deload sul riferimento');
  assert.strictEqual(target(app(4, [S(0, 'lowerA', 'Accumulo base', [E('hack', [[60, 8], [60, 8], [60, 8]])]), S(0, 'lowerA', 'Rientro', [RE('hack', 54, 1)])]), 4, 'hack').w, 60, 'nessun incremento');
});

test('rientro: esercizio con sole entry di rientro o senza storico', () => {
  const a = app(4, [S(0, 'lowerA', 'Rientro', [RE('hack', 40, 0.9)]), S(0, 'lowerA', 'Rientro', [RE('hack', 45, 0.9)])]);
  assert.strictEqual(target(a, 4, 'hack').w, 45);
  assert.strictEqual(target(a, 4, 'rdl').w, null);
  assert.ok(/^prima volta/.test(target(a, 4, 'rdl').reason));
});

test('rientro: nuova assenza, si riparte dal livello piu\' alto o si prosegue', () => {
  const a = away(14);
  a.ev('acceptReturn()');
  doSession(a, plus(D0, 14));
  setDay(a, plus(D0, 20)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()'), null, '6 giorni');
  setDay(a, plus(D0, 21)); a.ev('renderToday()');
  const p = a.json('retProposal()');
  assert.deepStrictEqual([p.lv, p.again], [2, true], 'resta il livello in corso');
  a.ev('declineReturn()');
  assert.strictEqual(cfgOf(a).ret.n, 1);
  assert.strictEqual(a.json('retProposal()'), null);
  doSession(a, plus(D0, 22));
  setDay(a, plus(D0, 22 + 30)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()').lv, 3);
  a.ev('acceptReturn()');
  const c = cfgOf(a);
  assert.deepStrictEqual([c.ret.lv, c.ret.kind, c.ret.n, c.done], [3, 'pausa', 0, 28]);
  a.ev('cancelReturn()');
  assert.strictEqual(a.ev('cfg.done'), 4, 'stato prima del primo avvio');
});

test('rientro: avviato ma mai iniziato, nuova proposta dopo 7 giorni dall\'avvio', () => {
  const a = away(10);
  a.ev('acceptReturn()');
  setDay(a, plus(D0, 16)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()'), null);
  setDay(a, plus(D0, 17)); a.ev('renderToday()');
  assert.strictEqual(a.json('retProposal()').lv, 2);
});

test('rientro: nuova assenza nel tipo fastidio, la scala riparte dal 50%', () => {
  const a = away(2);
  a.ev('startInjuryReturn()');
  assert.deepStrictEqual([cfgOf(a).ret.lv, cfgOf(a).ret.kind], [1, 'fastidio']);
  doSession(a, plus(D0, 2));
  setDay(a, plus(D0, 9)); a.ev('answerAsk(true)');
  assert.strictEqual(cfgOf(a).lad.pct.squat, 60);
  a.ev('acceptReturn()');
  const c = cfgOf(a);
  assert.deepStrictEqual([c.ret.kind, c.ret.lv, c.ret.n, c.lad.pct.squat, c.lad.pct.rdl], ['fastidio', 1, 0, 50, 50]);
  a.ev('cancelReturn()');
  assert.ok(!cfgOf(a).lad && !cfgOf(a).ask && !cfgOf(a).ret);
});

test('fastidio durante un rientro in corso: vale il livello piu\' alto', () => {
  const a = away(60);
  a.ev('acceptReturn()');
  doSession(a, plus(D0, 60));
  setDay(a, plus(D0, 61)); a.ev('startInjuryReturn()');
  assert.deepStrictEqual([cfgOf(a).ret.lv, cfgOf(a).ret.kind, cfgOf(a).ret.n], [4, 'fastidio', 0]);
  assert.strictEqual(cfgOf(a).lad.ret, 0.85);
});

const LAD = (sq, dl, rdl, ret) => ({ lad: { pct: { squat: sq, deadlift: dl, rdl }, ret: ret || 0.95 } });
test('scala: domanda dal giorno dopo, salvata, con si\', no e nessuna risposta', () => {
  const Q = 'Il mattino dopo era tutto come prima?';
  const a = app(4, hist4(), LAD(50, 50, 50));
  setDay(a, plus(D0, 1));
  doSession(a);
  assert.ok(!html(a).includes(Q), 'non lo stesso giorno');
  assert.deepStrictEqual(cfgOf(a).ask.ids.sort(), ['rdl', 'squat']);
  // riapertura dell'app
  const b = load(FILE, { storage: { tt_cfg: cfgOf(a), tt_sessions: a.json('SESS()') } });
  setDay(b, plus(D0, 2)); b.ev('renderToday()');
  assert.ok(html(b).includes(Q));
  b.ev('answerAsk(true)');
  assert.deepStrictEqual(cfgOf(b).lad.pct, { squat: 60, deadlift: 50, rdl: 60 });
  assert.ok(!html(b).includes(Q));
  setDay(a, plus(D0, 2)); a.ev('answerAsk(false)');
  assert.deepStrictEqual(cfgOf(a).lad.pct, { squat: 50, deadlift: 50, rdl: 50 });
  assert.ok(!cfgOf(a).ask);
  doSession(a); // Upper A: nessun esercizio in scala
  assert.ok(!cfgOf(a).ask);
  doSession(a, plus(D0, 3)); // Lower B: stacco, nessuna risposta
  doSession(a, plus(D0, 4));
  assert.ok(html(a).includes(Q), 'domanda ancora in sospeso');
  doSession(a, plus(D0, 5)); // Lower A
  assert.deepStrictEqual(cfgOf(a).lad.pct, { squat: 50, deadlift: 50, rdl: 50 });
  assert.deepStrictEqual(cfgOf(a).ask.ids.sort(), ['rdl', 'squat']);
});

test('scala: la risposta aggiorna la bozza gia\' generata', () => {
  const a = app(4, hist4(), Object.assign(LAD(50, 50, 50), { ask: { date: D0, ids: ['squat', 'rdl'] } }));
  setDay(a, plus(D0, 1)); a.ev('renderToday()'); allRows(a);
  assert.strictEqual(a.ev('getActiveRef().data.squat[0].w'), 50);
  a.ev('answerAsk(true)'); allRows(a);
  assert.strictEqual(a.ev('getActiveRef().data.squat[0].w'), 60);
});

test('scala: con un si\' al 90% l\'esercizio esce, poi ripresa al 95%', () => {
  const a = app(4, hist4(), LAD(90, 90, 80));
  doSession(a, plus(D0, 1));
  setDay(a, plus(D0, 2)); a.ev('answerAsk(true)');
  assert.deepStrictEqual(cfgOf(a).lad.pct, { deadlift: 90, rdl: 90 });
  const t = target(a, 8, 'squat');
  assert.strictEqual(t.w, 95);
  const b = app(4, hist4(), { lad: { pct: { rdl: 90 }, ret: 0.95 }, ask: { date: D0, ids: ['rdl'] } });
  setDay(b, plus(D0, 1)); b.ev('renderToday()'); b.ev('answerAsk(true)');
  assert.ok(!('lad' in cfgOf(b)));
});

test('scala: prosegue dopo la fine del rientro, gli altri esercizi tornano al ciclo', () => {
  const a = away(3, 0);
  a.ev('startInjuryReturn()');
  for (let i = 0; i < 8; i++) doSession(a, plus(D0, 3 + i));
  assert.ok(!cfgOf(a).ret);
  assert.strictEqual(a.ev('cfg.done'), 0);
  const sq = curE(a, 'squat'), rdl = curE(a, 'rdl'), hack = curE(a, 'hack');
  assert.deepStrictEqual([sq.sets, sq.lo, sq.hi, !!sq.tech], [3, 6, 6, false]);
  assert.deepStrictEqual([rdl.sets, rdl.lo, rdl.hi], [3, 8, 8]);
  assert.deepStrictEqual([hack.sets, hack.lo, hack.hi], [3, 6, 8]);
  assert.strictEqual(curT(a, 'squat').w, 50);
  assert.strictEqual(curT(a, 'hack').w, 100);
  const s = doSession(a, plus(D0, 11));
  assert.strictEqual(s.phase, 'Accumulo base');
  assert.strictEqual(s.entries.find(e => e.id === 'squat').ret, 0.95);
  assert.ok(!('ret' in s.entries.find(e => e.id === 'hack')));
  setDay(a, plus(D0, 12)); a.ev('answerAsk(true)');
  assert.strictEqual(cfgOf(a).lad.pct.squat, 60);
  assert.strictEqual(target(a, 16, 'squat').w, 60);
  assert.ok(!exOf(a, 4, 'squat').tech, 'nessuna tecnica in scala');
});

test('scala nel deload: percentuale piu\' bassa e serie del deload', () => {
  const chk = (lad, mode, sets, w) => {
    const a = app(24, hist4('Intensificazione'), Object.assign(LAD(lad, 50, 50), mode === 'B' ? modeB(24) : {}));
    assert.strictEqual(exOf(a, 24, 'squat').sets, sets);
    assert.strictEqual(target(a, 24, 'squat').w, w, lad + ' ' + mode);
  };
  chk(90, 'A', 2, 85); chk(70, 'A', 2, 70); chk(80, 'B', 2, 60); chk(50, 'B', 2, 50);
});

test('scala attiva e rientro di tipo pausa: percentuale piu\' bassa, scala conservata', () => {
  const a = away(60, 4, LAD(80, 50, 70));
  a.ev('acceptReturn()');
  assert.strictEqual(curT(a, 'squat').w, 60);
  assert.strictEqual(cfgOf(a).lad.pct.squat, 80);
  const s = doSession(a);
  assert.strictEqual(s.entries.find(e => e.id === 'squat').ret, 0.85);
  assert.ok(cfgOf(a).ask);
  const b = away(60, 4, LAD(80, 50, 70));
  b.ev('startInjuryReturn()');
  assert.strictEqual(cfgOf(b).lad.pct.squat, 50);
  b.ev('cancelReturn()');
  assert.strictEqual(cfgOf(b).lad.pct.squat, 80, 'la scala precedente torna com\'era');
});

test('annulla ultima seduta: ripristina ciclo, rientro, scala e domanda', () => {
  const a = away(3, 5);
  a.ev('startInjuryReturn()');
  const state = () => { const c = cfgOf(a); return { done: c.done, ret: c.ret, lad: c.lad, ask: c.ask }; };
  const stack = [];
  for (let i = 0; i < 9; i++) { // 8 sedute di rientro, compresa l'ultima, e una piena
    setDay(a, plus(D0, 3 + i)); a.ev('renderToday()');
    if (i % 3 === 0) a.ev('answerAsk(true)');
    stack.push(state());
    doSession(a);
  }
  assert.strictEqual(a.ev('cfg.done'), 6);
  while (stack.length) {
    a.ev('undoLast()');
    assert.deepStrictEqual(state(), stack.pop());
  }
  assert.strictEqual(a.ev('cfg.done'), 5);
  assert.strictEqual(a.json('SESS()').length, 4);
});

test('annulla: sedute esistenti senza dati di ripristino', () => {
  const a = away(1, 4);
  a.ev('undoLast()');
  assert.strictEqual(a.ev('cfg.done'), 3);
  const b = away(30, 10);
  b.ev('acceptReturn()'); b.ev('undoLast()');
  assert.strictEqual(b.ev('cfg.done'), 9);
  assert.ok(!cfgOf(b).ret);
});

test('modifica dallo Storico: conserva tech e ret', () => {
  const a = app(8, [S(0, 'lowerA', 'Rientro', [Object.assign(E('squat', [[80, 6]], true), { ret: 0.95 }), E('hack', [[60, 8]])])]);
  a.ev('openEditSession(0)'); a.ev('updateEditSet(0,0,"w","82")'); a.ev('saveEditSession()');
  const e = a.json('SESS()[0].entries');
  assert.deepStrictEqual([e[0].tech, e[0].ret, e[0].sets[0].w], [true, 0.95, 82]);
  assert.deepStrictEqual([e[1].tech, 'ret' in e[1]], [false, false]);
});

test('modifica dallo Storico: esercizio aggiunto a una seduta di rientro ha ret; etichetta Rientro', () => {
  const a = away(14);
  a.ev('acceptReturn()');
  doSession(a);
  a.ev('(()=>{const s=SESS();s[4].entries=s[4].entries.filter(e=>e.id!=="hack");LS.s(KSE,s);})()');
  a.ev('openEditSession(4)'); a.ev('addEditExercise("hack")');
  a.ev('updateEditSet(3,0,"w","80")'); a.ev('updateEditSet(3,0,"r","6")'); a.ev('saveEditSession()');
  assert.strictEqual(a.json('SESS()[4].entries').find(e => e.id === 'hack').ret, 0.95);
  assert.strictEqual((a.el('v-history').innerHTML.match(/ret-tag">Rientro/g) || []).length, 1);
});

test('esporta e importa conservano i nuovi campi', () => {
  const a = away(3);
  a.ev('startInjuryReturn()'); doSession(a);
  a.ev('globalThis.__out=null;Blob=function(p){__out=p[0];}'); a.ev('exportData()');
  const out = JSON.parse(a.ev('__out'));
  const b = app(0);
  b.ev('globalThis.FileReader=function(){this.readAsText=f=>this.onload({target:{result:f}});}');
  b.ev('importData({target:{files:[' + JSON.stringify(JSON.stringify(out)) + '],value:""}})');
  assert.deepStrictEqual(cfgOf(b), cfgOf(a));
  assert.deepStrictEqual(b.json('SESS()'), a.json('SESS()'));
  ['ret', 'lad', 'ask'].forEach(k => assert.ok(cfgOf(b)[k], k));
  assert.strictEqual(b.ev('cur.info.phase.name'), 'Rientro');
});

test('dati esistenti senza i nuovi campi: nessuna modifica e bozza conservata', () => {
  const act = { idx: 4, data: { squat: [{ w: 77, r: 5, done: true }] } };
  const a = load(FILE, { storage: { tt_cfg: CFG(4), tt_sessions: hist4(), tt_active: act } });
  setDay(a, plus(D0, 2)); a.ev('renderToday()'); a.ev('renderHistory()'); a.ev('renderProgram()'); a.ev('openSettings()');
  assert.deepStrictEqual(cfgOf(a), CFG(4));
  assert.deepStrictEqual(JSON.parse(a.storage.getItem('tt_active')), act);
  assert.ok(!/Rientro/.test(html(a)));
});

test('nessun trattino lungo nei testi dell\'app', () => {
  assert.ok(!require('./harness').appSource(FILE).includes('\u2014'));
});

// ---- RDL e split squat nelle sedute di tecnica ----
const COMP = [['rdl', 4, 0, 'lowerA'], ['bss', 2, 6, 'lowerB']]; // id, seduta di tecnica, seduta di spinta, scheda
const full3 = (id, w, r) => E(id, [[w, r], [w, r], [w, r]]);

test('tecnica: RDL e split squat a 2 serie e -10%, range e recuperi invariati', () => {
  COMP.forEach(([id, td, pd, k]) => {
    const a = app(td, [S(0, k, 'Accumulo base', [full3(id, 100, 6)])]);
    const tpl = a.json('TEMPLATES.' + k + '.ex()').find(e => e.id === id);
    [td, td + 8, td + 16].forEach(d => {
      const e = exOf(a, d, id), t = target(a, d, id);
      assert.deepStrictEqual([e.tech, e.sets, e.lo, e.hi, e.rest], [true, 2, tpl.lo, tpl.hi, tpl.rest], id + ' ' + d);
      assert.deepStrictEqual([t.w, t.reason], [90, 'tecnica \u221210% · 2 serie'], id + ' ' + d);
    });
    [pd, pd + 8, pd + 16].forEach(d => {
      const e = exOf(a, d, id);
      assert.deepStrictEqual([!!e.tech, e.sets, target(a, d, id).w], [false, 3, 100], id + ' ' + d);
    });
  });
});

test('tecnica: gli altri esercizi restano invariati', () => {
  const a = app(0);
  for (let d = 0; d < 24; d++) {
    const tpl = a.json('TEMPLATES[infoFor(' + d + ').tplKey].ex()'), heavy = a.ev('infoFor(' + d + ').heavy');
    a.json('buildSession(' + d + ').ex').forEach((e, i) => {
      if (['rdl', 'bss'].includes(e.id)) return;
      const tec = ['squat', 'deadlift'].includes(e.id) && e.id !== heavy;
      assert.deepStrictEqual([!!e.tech, e.sets, e.rest], [tec, tec ? 3 : tpl[i].sets, tpl[i].rest], e.id + ' ' + d);
    });
  }
});

test('tecnica: etichetta tec, entry salvate con tech true e testo del Programma', () => {
  COMP.forEach(([id, td, pd, k]) => {
    const a = app(td, [S(0, k, 'Accumulo base', [full3(id, 100, 6)])]);
    a.ev('renderToday()');
    assert.strictEqual((html(a).match(/>tec</g) || []).length, 2);
    assert.strictEqual(doSession(a).entries.find(e => e.id === id).tech, true);
  });
  const b = app(0); b.ev('renderProgram()');
  assert.ok(/RDL con lo squat, Bulgarian split squat con lo stacco/.test(b.el('v-program').innerHTML));
});

test('tecnica: RDL e split squat mai riferimento, poi progressione dalla seduta piena', () => {
  COMP.forEach(([id, td, pd, k]) => [90, 100, 120].forEach(w => {
    const tec = S(0, k, 'Accumulo base', [E(id, [[w, 10], [w, 10]], true)]);
    const open = app(pd, [S(0, k, 'Accumulo base', [full3(id, 100, 6)]), tec]);
    assert.strictEqual(target(open, pd, id).w, 100, id + ' top aperto, tecnica a ' + w);
    const top = app(pd, [S(0, k, 'Accumulo base', [full3(id, 100, 10)]), tec]);
    assert.strictEqual(target(top, pd, id).w, { rdl: 102.5, bss: 103 }[id], id + ' top chiuso');
    assert.strictEqual(target(top, td, id).w, 90, id + ' nuova tecnica dal riferimento pieno');
  }));
});

test('tecnica: con sole sedute di tecnica si propone l\'ultimo peso usato', () => {
  COMP.forEach(([id, td, pd, k]) => {
    const a = app(pd, [S(0, k, 'Accumulo base', [E(id, [[24, 10], [24, 10]], true)])]);
    [td, pd].forEach(d => assert.deepStrictEqual([target(a, d, id).w, target(a, d, id).reason], [24, 'solo sedute di tecnica: ultimo peso usato']));
  });
});

test('tecnica: assente nel Deload e nel rientro', () => {
  [24, 26, 52, 54].forEach(d => app(0).json('buildSession(' + d + ').ex').forEach(e => assert.ok(!e.tech && e.sets === 2, e.id)));
  [4, 6].forEach(d => {
    const a = away(14, d); a.ev('acceptReturn()');
    a.json('cur.ex').forEach(e => assert.ok(!e.tech, e.id));
    assert.strictEqual(curT(a, d === 4 ? 'rdl' : 'bss').w, 80);
    assert.ok(doSession(a).entries.every(e => !e.tech));
  });
});

test('tecnica: la scala ha la precedenza sull\'RDL; il contorno segue la rotazione', () => {
  const a = app(4, hist4(), LAD(50, 50, 60));
  const r = exOf(a, 4, 'rdl');
  assert.deepStrictEqual([!!r.tech, r.sets, r.lo, r.hi, target(a, 4, 'rdl').w], [false, 3, 8, 8, 60]);
  const b = exOf(a, 2, 'bss');
  assert.ok(!exOf(a, 2, 'deadlift').tech, 'stacco in scala');
  assert.deepStrictEqual([b.tech, b.sets, target(a, 2, 'bss').w], [true, 2, 90]);
  const c = app(4, hist4(), { lad: { pct: { squat: 80 }, ret: 0.95 } });
  assert.deepStrictEqual([exOf(c, 4, 'rdl').tech, exOf(c, 4, 'rdl').sets], [true, 2]);
});

test('tecnica: primo peso dopo un rientro con ripresa e -10%, ripresa piena alla spinta', () => {
  COMP.forEach(([id, td, pd, k]) => {
    const h = [S(0, k, 'Accumulo base', [full3(id, 100, 6)]), S(0, k, 'Rientro', [RE(id, 80, 0.9)])];
    const t = target(app(td, h), td, id);
    assert.strictEqual(t.w, { rdl: 80, bss: 81 }[id], id);
    assert.ok(/^ripresa dopo rientro, 90% · tecnica/.test(t.reason));
    h.push(S(0, k, 'Accumulo base', [E(id, [[81, 8], [81, 8]], true)]));
    assert.strictEqual(target(app(pd, h), pd, id).w, 90, id + ' spinta');
  });
});

test('tecnica: sedute esistenti senza tech restano riferimento', () => {
  COMP.forEach(([id, td, pd, k]) => {
    const old = full3(id, 100, 6); delete old.tech;
    [old, full3(id, 100, 6)].forEach(e => {
      const a = app(pd, [S(0, k, 'Accumulo base', [full3(id, 90, 6)]), S(td, k, 'Accumulo base', [e])]);
      assert.strictEqual(target(a, pd, id).w, 100);
      assert.strictEqual(target(a, td, id).w, 90);
    });
  });
});

test('modifica dallo Storico: contorno aggiunto a una seduta di tecnica ha tech true', () => {
  const add = (d, prev) => {
    const a = app(d + 1, [Object.assign(S(d, 'lowerA', 'Accumulo base', []), prev ? { prev: { done: d } } : {})]);
    a.ev('openEditSession(0)'); a.ev('addEditExercise("rdl")');
    a.ev('updateEditSet(0,0,"w","80")'); a.ev('updateEditSet(0,0,"r","8")'); a.ev('saveEditSession()');
    return !!a.json('SESS()[0].entries[0]').tech;
  };
  assert.deepStrictEqual([add(4, true), add(0, true), add(4, false)], [true, false, false]);
});

// ---- Ripresa protetta: nome visibile del rientro con kind 'fastidio' ----
const views = a => { ['renderToday', 'renderHistory', 'renderProgram', 'openSettings'].forEach(f => a.ev(f + '()')); return ['v-today', 'v-history', 'v-program', 'ss-pos'].map(id => a.el(id).innerHTML).join('\n'); };
const reasons = a => a.json('cur.ex.map(e=>targetFor(e,cur.info).reason)').join('\n');

test('ripresa protetta: scritte in testata, pulsanti, conferme, posizione, storico e motivazioni', () => {
  const a = away(2);
  a.ev('startInjuryReturn()');
  assert.ok(a.calls.confirm[0].startsWith('Avviare la ripresa protetta? Livello L1: 2 rotazioni') && a.calls.confirm[0].endsWith('Squat, stacco e RDL ripartono dal 50%.'));
  assert.ok(/<\/span>Ripresa protetta<\/span>/.test(html(a)) && html(a).includes('seduta di ripresa 1/8') && html(a).includes('>Annulla ripresa<'));
  assert.ok(/^ripresa protetta 90% · /.test(curT(a, 'hack').reason) && /^scala 50%/.test(curT(a, 'squat').reason));
  assert.ok(!/rientro/i.test(html(a) + reasons(a)));
  a.ev('openSettings()');
  assert.ok(a.el('ss-pos').innerHTML.includes('Ripresa protetta L1 · rotazione 1/2') && a.el('ss-pos').innerHTML.includes('seduta di ripresa 1/8'));
  a.answers.push(false); a.ev('cancelReturn()');
  assert.strictEqual(a.calls.confirm.pop(), 'Annullare la ripresa protetta e tornare alla posizione precedente del ciclo?');
  doSession(a);
  assert.ok(html(a).includes('>Termina ripresa<'));
  a.answers.push(false); a.ev('endReturn()');
  assert.strictEqual(a.calls.confirm.pop(), 'Terminare la ripresa protetta e riprendere il ciclo normale?');
  a.ev('renderHistory()');
  assert.strictEqual((a.el('v-history').innerHTML.match(/ret-tag">Ripresa protetta</g) || []).length, 1);
  setDay(a, plus(D0, 12)); a.ev('renderToday()');
  assert.ok(html(a).includes('Nuova assenza durante la ripresa protetta') && html(a).includes('Prosegui la ripresa protetta') && !/rientro/i.test(html(a)));
  a.ev('declineReturn()'); a.ev('endReturn()');
  assert.ok(target(a, 4, 'hack').reason.startsWith('dopo ripresa protetta, 100%'));
});

test('rientro di tipo pausa: scritte invariate, posizione senza tipo', () => {
  const a = away(14);
  a.ev('acceptReturn()');
  assert.ok(/<\/span>Rientro<\/span>/.test(html(a)) && html(a).includes('seduta di rientro 1/4') && html(a).includes('>Annulla rientro<'));
  assert.ok(/^rientro 80% · /.test(curT(a, 'hack').reason));
  a.ev('openSettings()');
  assert.ok(a.el('ss-pos').innerHTML.includes('Rientro L2 · rotazione 1/1') && !a.el('ss-pos').innerHTML.includes('pausa'));
  a.answers.push(false); a.ev('cancelReturn()');
  assert.strictEqual(a.calls.confirm.pop(), 'Annullare il rientro e tornare alla posizione precedente del ciclo?');
  doSession(a);
  assert.ok(html(a).includes('>Termina rientro<'));
  a.answers.push(false); a.ev('endReturn()');
  assert.strictEqual(a.calls.confirm.pop(), 'Terminare il rientro e riprendere il ciclo normale?');
  setDay(a, plus(D0, 21)); a.ev('renderToday()');
  assert.ok(html(a).includes('Nuova assenza durante il rientro') && html(a).includes('>Prosegui il rientro<'));
  a.ev('renderHistory()');
  assert.ok(a.el('v-history').innerHTML.includes('ret-tag">Rientro<'));
  assert.ok(!/Ripresa protetta/i.test(html(a) + a.el('v-history').innerHTML + a.el('ss-pos').innerHTML + reasons(a)));
  a.ev('declineReturn()'); a.ev('endReturn()');
  assert.ok(target(a, 4, 'hack').reason.startsWith('ripresa dopo rientro, 95%'));
});

test('nessun "fastidio" nei testi visibili', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', FILE), 'utf8');
  const page = src.replace(/<script>[\s\S]*<\/script>/, '');
  assert.ok(!/fastidio/i.test(page));
  assert.ok(page.includes('>Ripresa protetta</button>') && page.includes('Dopo un infortunio: carichi ridotti, squat, stacco e RDL ripartono dal 50%') && page.includes('id="ret-inj-msg"'));
  // Nel codice resta solo come valore interno: 'fastidio' tra apici o chiave della tabella RET.
  const code = require('./harness').appSource(FILE).replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/fastidio/i.test(code.replace(/'fastidio'|\bfastidio:\[/g, '')));
  const a = away(30);
  a.ev('startInjuryReturn()');
  for (let i = 0; i < 10; i++) {
    assert.ok(!/fastidio/i.test(views(a) + reasons(a)), 'seduta ' + i);
    doSession(a, plus(D0, 30 + i));
  }
  assert.ok(!cfgOf(a).ret);
  assert.ok(!/fastidio/i.test(views(a) + a.calls.confirm.join() + a.calls.alert.join()));
});

test('ripresa gia\' avviata con kind fastidio: prosegue invariata', () => {
  const ret = { lv: 1, kind: 'fastidio', n: 1, start: plus(D0, -1), prev: { done: 3 } };
  const h = hist4();
  Object.assign(h[3], { phase: 'Rientro', prev: { done: 3, ret: Object.assign({}, ret, { n: 0 }), lad: LAD(50, 50, 50).lad } });
  const c = Object.assign(CFG(3), { ret }, LAD(50, 50, 50));
  const key = 'r' + [ret.start, 'fastidio', 1, 3, 1].join('_');
  const act = { idx: key, data: { squat: [{ w: 47, r: 6, done: true }, { w: 47, r: '', done: false }] } };
  const a = load(FILE, { storage: { tt_cfg: c, tt_sessions: h, tt_active: act } });
  setDay(a, plus(D0, 1)); const v = views(a);
  assert.deepStrictEqual(cfgOf(a), c);
  assert.deepStrictEqual(JSON.parse(a.storage.getItem('tt_active')), act, 'bozza conservata');
  assert.ok(v.includes('seduta di ripresa 2/8') && v.includes('ret-tag">Ripresa protetta<'));
  assert.strictEqual(a.ev('cur.info.tplKey'), 'lowerA');
  assert.deepStrictEqual([curT(a, 'squat').w, curE(a, 'squat').sets, curT(a, 'hack').w], [50, 2, 90]);
  const s = doSession(a);
  assert.deepStrictEqual([s.phase, s.prev.ret.kind, cfgOf(a).ret.kind, cfgOf(a).ret.n, cfgOf(a).done], ['Rientro', 'fastidio', 'fastidio', 2, 3]);
});

// ---- Pesi componibili con i dischi ----
const LOAD = { squat: 'bar', deadlift: 'bar', rdl: 'bar', bench: 'bar', ohp: 'bar', hack: 'two', calfstand: 'two', dip: 'one', pullup: 'one', calfseat: 'one' };
const EQ = { bar: 'barbell', two: 'machine', one: 'bodyweight' };

test('dischi: tipo di carico di ogni esercizio e nota sui manubri', () => {
  app(0).json('Object.values(TEMPLATES).flatMap(t=>t.ex())').forEach(e => {
    assert.strictEqual(e.load, LOAD[e.id], e.id);
    assert.strictEqual(e.note.endsWith(' Peso = un solo manubrio.'), e.equip === 'dumbbell', e.id + ' nota');
  });
});

test('dischi: incrementi', () => {
  const a = app(0);
  const ex = {
    bar: [[48, 49], [65, 66.5], [69, 70], [70, 72], [80, 82], [86, 87.5], [100, 102.5]],
    two: [[39, 40], [60, 62], [100, 102.5]],
    one: [[8, 9.5], [11, 12], [12, 13], [58, 59.5]]
  };
  Object.keys(ex).forEach(l => ex[l].forEach(([w, to]) => assert.strictEqual(a.ev('nextLoad(' + w + ',"' + EQ[l] + '","' + l + '")'), to, l + ' ' + w)));
});

test('dischi: arrotondamenti', () => {
  const a = app(0);
  const ex = {
    bar: [[81, 80], [72, 72], [63, 62.5], [45, 45], [43, 42.5], [48, 47.5], [77.4, 77.5], [83.7, 84], [18, 20], ['100*0.9*0.9', 80]],
    two: [[35.1, 35], [33.15, 32.5], [23.4, 24], [90, 90]],
    one: [[10.8, 11], [52.2, 52.25], [0.9, 1]]
  };
  Object.keys(ex).forEach(l => ex[l].forEach(([w, to]) => assert.strictEqual(a.ev('roundLoad(' + w + ',"' + EQ[l] + '","' + l + '")'), to, l + ' ' + w)));
});

test('dischi: ogni peso proposto e\' componibile e il piu\' vicino', () => {
  const a = app(0), side = [];
  for (let k = 0; k <= 40; k++) [0, 1, 1.25, 2, 2.25, 2.5, 3, 3.25, 3.5, 3.75, 4.5].forEach(s => side.push(5 * k + s));
  const all = { bar: side.map(x => 20 + 2 * x), two: side.map(x => 2 * x), one: side };
  const best = (list, x) => list.reduce((m, w) => (Math.abs(w - x) < Math.abs(m - x) - 1e-6 ? w : m));
  Object.keys(all).forEach(l => {
    const got = a.json('(()=>{const o=[];for(let w=5;w<=180;w+=0.25)o.push([w,roundLoad(w*0.85,"machine","' + l + '"),nextLoad(w,"machine","' + l + '")]);return o;})()');
    got.forEach(([w, r, n]) => {
      assert.strictEqual(r, best(all[l], w * 0.85), l + ' arrotondamento ' + w);
      assert.strictEqual(n, best(all[l].filter(x => x >= w + 1 - 1e-6), w * 1.025), l + ' incremento ' + w);
    });
  });
});

test('dischi: motivazione con aumento reale, peso uguale non componibile che resta', () => {
  const hk = (w, r) => app(4, [S(0, 'lowerA', 'Accumulo base', [E('hack', [[w, r], [w, r], [w, r]])])]);
  let t = target(hk(60, 8), 4, 'hack');
  assert.deepStrictEqual([t.w, t.reason], [62, 'serie 1 al top, resto in range \u2192 +2 kg']);
  t = target(app(1, [S(1, 'upperA', 'Accumulo base', [E('bench', [[65, 8], [65, 8], [65, 8], [65, 8]])])]), 1, 'bench');
  assert.deepStrictEqual([t.w, t.reason], [66.5, 'serie 1 al top, resto in range \u2192 +1.5 kg']);
  t = target(app(1, [S(1, 'upperA', 'Accumulo base', [E('bench', [[65.3, 8], [65.3, 8], [65.3, 8], [65.3, 8]])])]), 1, 'bench');
  assert.deepStrictEqual([t.w, t.reason], [67, 'serie 1 al top, resto in range \u2192 +1.7 kg']);
  assert.strictEqual(target(hk(61, 7), 4, 'hack').w, 61, 'stesso peso');
  assert.strictEqual(target(app(16, [S(8, 'lowerA', 'Accumulo+', [E('squat', [[91, 6], [91, 6], [91, 6], [91, 5]])])]), 16, 'squat').w, 91, 'nuova fase');
  const h = [S(0, 'lowerA', 'Accumulo base', [E('hack', [[61, 8], [61, 8], [61, 8]])]), S(0, 'lowerA', 'Rientro', [RE('hack', 55, 1)])];
  assert.strictEqual(target(app(4, h), 4, 'hack').w, 61, 'ripresa al 100%');
});

test('dischi: tecnica, deload, nuovo ciclo, rientro e ripresa protetta', () => {
  const sq = (ph, w) => [S(0, 'lowerA', ph, [E('squat', [[w, 5], [w, 5], [w, 5], [w, 5]])])];
  assert.strictEqual(target(app(4, sq('Accumulo base', 90)), 4, 'squat').w, 80, 'tecnica');
  assert.strictEqual(target(app(24, sq('Intensificazione', 91)), 24, 'squat').w, 77.5, 'deload');
  assert.strictEqual(target(app(32, sq('Intensificazione', 90)), 32, 'squat').w, 84, 'nuovo ciclo');
  const h = hist4();
  h.forEach(s => s.entries.forEach(e => e.sets.forEach(x => { x.w = 39; })));
  const a = app(4, h);
  setDay(a, plus(D0, 7)); a.ev('renderToday()'); a.ev('acceptReturn()');
  assert.deepStrictEqual([curT(a, 'squat').w, curT(a, 'hack').w], [35, 35]);
  a.ev('cancelReturn()'); a.ev('startInjuryReturn()');
  assert.deepStrictEqual([curT(a, 'squat').w, curT(a, 'hack').w], [20, 35], 'minimo la sbarra');
});

test('dischi: manubri, altre macchine e zavorra a zero invariati', () => {
  const a = app(0), rl = (w, eq) => a.ev('[roundLoad(' + w + ',"' + eq + '"),nextLoad(' + w + ',"' + eq + '")].join()');
  assert.deepStrictEqual([rl(12, 'dumbbell'), rl(24, 'dumbbell'), rl(40, 'dumbbell'), rl(50, 'machine'), rl(100, 'machine')], ['12,13', '24,26', '40,41', '50,51', '100,103']);
  assert.strictEqual(rl(48.4, 'machine').split(',')[0], '48');
  const full = (d, k, id, w, r) => target(app(d, [S(d, k, 'Accumulo base', [full3(id, w, r)])]), d, id);
  assert.strictEqual(full(2, 'lowerB', 'legcurlpron', 40, 10).w, 41);
  assert.strictEqual(full(1, 'upperA', 'crunchcable', 40, 12).w, 41);
  assert.strictEqual(full(3, 'upperB', 'facepull', 20, 12).w, 21);
  assert.strictEqual(full(3, 'upperB', 'lateral', 10, 12).w, 11);
  assert.strictEqual(full(3, 'upperB', 'dragonflag', 5, 8).w, 6);
  const z = full(1, 'upperA', 'dip', 0, 9);
  assert.deepStrictEqual([z.w, z.reason], [0, 'top chiuso \u2192 aggiungi zavorra o rep']);
  const b = app(24, [S(0, 'upperA', 'Intensificazione', [full3('dip', 0, 9)])]);
  assert.strictEqual(target(b, 25, 'dip').w, null, 'deload a zavorra zero come prima');
});

test('riscaldamento: multipli di 5 kg, minimo 20, senza ripetizioni e sotto il peso di lavoro', () => {
  const a = app(0), wu = w => a.ev('warmupFor(' + w + ',"barbell")');
  assert.strictEqual(wu(82), 'bil.\u00d710 \u00b7 35\u00d75 \u00b7 50\u00d73 \u00b7 65\u00d72');
  assert.strictEqual(wu(62.5), 'bil.\u00d710 \u00b7 25\u00d75 \u00b7 35\u00d73 \u00b7 50\u00d72');
  assert.strictEqual(wu(30), 'bil.\u00d710 \u00b7 25\u00d72');
  for (let w = 30; w <= 220; w += 0.5) {
    const p = wu(w).split(' \u00b7 ').slice(1).map(x => parseFloat(x));
    p.forEach((x, i) => assert.ok(x % 5 === 0 && x > (i ? p[i - 1] : 20) && x < w, w + ': ' + p));
  }
});

// ---- Virgola decimale ----
test('virgola: seduta singola e serie alternate, numero salvato alla chiusura', () => {
  const a = app(1);
  focusOn(a, 'dip');
  a.ev('updateSet("dip",0,"w","7,25")');
  assert.deepStrictEqual(a.json('getActiveRef().data.dip.map(r=>r.w)'), [7.25, 7.25, 7.25]);
  assert.strictEqual(a.el('w_dip_1').value, 7.25);
  focusOn(a, 'bench');
  a.ev('updateSet("bench",0,"w"," 62,5 ")'); a.ev('updateSet("rowdb",0,"w","22.5")');
  a.ev('["bench","rowdb","dip"].forEach(id=>{updateSet(id,0,"r","6");toggleDone(id,0,60);})');
  a.ev('renderFocus()');
  assert.ok(a.el('fc-body').innerHTML.includes('value="62.5"'));
  a.ev('completeSession()');
  const e = a.json('SESS()[0].entries');
  assert.deepStrictEqual(e.map(x => [x.id, x.sets]), [['bench', [{ w: 62.5, r: 6 }]], ['rowdb', [{ w: 22.5, r: 6 }]], ['dip', [{ w: 7.25, r: 6 }]]]);
});

test('virgola: campo vuoto e testo non valido', () => {
  const a = app(4, hackHist());
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","")');
  assert.deepStrictEqual(a.json('getActiveRef().data.hack.map(r=>r.w)'), ['', 62, 62]);
  assert.deepStrictEqual(a.json('[numW("abc"),numW(null),numW("0"),numW(70)]'), ['abc', '', 0, 70]);
});

test('virgola: bozza gia\' salvata corretta alla lettura e chiusa senza perdere serie', () => {
  const act = { idx: 4, data: { hack: [{ w: '62,5', r: '8', done: true }, { w: '62,5', r: '7', done: true }, { w: 60, r: '', done: false }] } };
  const a = load(FILE, { storage: { tt_cfg: CFG(4), tt_sessions: hackHist(), tt_active: act } });
  a.ev('renderToday()');
  assert.deepStrictEqual(JSON.parse(a.storage.getItem('tt_active')).data.hack.map(r => r.w), [62.5, 62.5, 60]);
  a.ev('completeSession()');
  assert.deepStrictEqual(a.json('SESS()').pop().entries[0].sets, [{ w: 62.5, r: 8 }, { w: 62.5, r: 7 }]);
});

test('virgola: modifica dallo Storico', () => {
  const a = app(4, hackHist());
  a.ev('openEditSession(0)'); a.ev('updateEditSet(0,0,"w","62,5")'); a.ev('updateEditSet(0,1,"w","57.5")'); a.ev('saveEditSession()');
  assert.deepStrictEqual(a.json('SESS()[0].entries[0].sets'), [{ w: 62.5, r: 8 }, { w: 57.5, r: 7 }, { w: 55, r: 6 }]);
});

test('virgola: la conferma per peso superiore usa il valore corretto', () => {
  const a = app(4, hackHist()); // proposto 62
  focusOn(a, 'hack');
  a.ev('updateSet("hack",0,"w","62,5")'); a.ev('toggleDone("hack",0,120)');
  assert.deepStrictEqual(a.calls.confirm, ['Hai inserito 62.5 kg, sopra i 62 proposti. Confermi?']);
  a.ev('toggleDone("hack",1,120)');
  assert.strictEqual(a.calls.confirm.length, 1, 'stesso peso');
  a.ev('updateSet("hack",2,"w","61,5")'); a.ev('toggleDone("hack",2,120)');
  assert.strictEqual(a.calls.confirm.length, 1, 'peso inferiore');
});

module.exports = T;
