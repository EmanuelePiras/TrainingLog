// Caricamento delle app in un contesto vm isolato, con stub di DOM, localStorage e API del browser.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const sources = {};

// Estrae il contenuto del tag script ed esclude la chiamata finale a init().
function appSource(file) {
  if (sources[file]) return sources[file];
  const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) throw new Error('tag script non trovato in ' + file);
  const re = /\binit\(\);?\s*$/;
  if (!re.test(m[1])) throw new Error('chiamata finale init() non trovata in ' + file);
  sources[file] = m[1].replace(re, '');
  return sources[file];
}

function makeEl(tag, id) {
  const cls = new Set();
  const attrs = {};
  return {
    tagName: tag, id, innerHTML: '', textContent: '', value: '', disabled: false, onclick: null, scrollTop: 0,
    href: '', download: '',
    style: { setProperty(k, v) { this[k] = v; } },
    classList: {
      add: (...c) => c.forEach(x => cls.add(x)),
      remove: (...c) => c.forEach(x => cls.delete(x)),
      toggle(c, force) { const on = force === undefined ? !cls.has(c) : !!force; if (on) cls.add(c); else cls.delete(c); return on; },
      contains: c => cls.has(c)
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return k in attrs ? attrs[k] : null; },
    appendChild(c) { return c; }, removeChild() {}, remove() {}, click() {},
    addEventListener() {}, scrollIntoView() {}
  };
}

function memoryStorage(initial) {
  const m = new Map(Object.entries(initial || {}));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    clear: () => m.clear(),
    get length() { return m.size; },
    key: i => Array.from(m.keys())[i] || null
  };
}

// Carica un'app con localStorage nuovo; opts.storage: contenuto iniziale come oggetto chiave -> valore (non serializzato).
function load(file, opts) {
  opts = opts || {};
  const initial = {};
  Object.entries(opts.storage || {}).forEach(([k, v]) => { initial[k] = JSON.stringify(v); });
  const els = {};
  const calls = { confirm: [], alert: [], open: [], fetch: [] };
  const answers = [];
  const document = {
    getElementById: id => els[id] || (els[id] = makeEl('div', id)),
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: tag => makeEl(tag),
    body: makeEl('body'),
    documentElement: makeEl('html')
  };
  const sandbox = {
    console,
    localStorage: memoryStorage(initial),
    document,
    navigator: {},
    location: { reload() {} },
    confirm: msg => { calls.confirm.push(msg); return answers.length ? answers.shift() : true; },
    alert: msg => { calls.alert.push(msg); },
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    fetch: url => { calls.fetch.push(url); return Promise.reject(new Error('rete disabilitata nei test')); },
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    Blob: function Blob(parts, o) { this.parts = parts; this.type = o && o.type; }
  };
  sandbox.window = sandbox;
  sandbox.window.open = (url, target) => { calls.open.push(url); return null; };
  sandbox.innerHeight = 800;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(appSource(file), ctx, { filename: file });
  // Gli script successivi nello stesso contesto vedono le dichiarazioni const e let di primo livello dell'app.
  const ev = src => vm.runInContext(src, ctx);
  return {
    ev,
    json: src => JSON.parse(ev('JSON.stringify(' + src + ')')),
    el: id => document.getElementById(id),
    storage: sandbox.localStorage,
    calls,
    answers // risposte dei prossimi confirm (vuoto = true)
  };
}

module.exports = { load, appSource };
