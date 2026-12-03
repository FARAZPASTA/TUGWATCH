// Multi-device sync regression test: proves edits from several PCs/phones (incl. offline) are never lost.
// Run: npm run test:sync
// Simulates multiple TugWatch devices sharing one Firebase RTDB, to prove no data loss.
const fs = require('fs'), vm = require('vm');
const path = require('path');
const pub = path.join(__dirname, '..', 'public');
const jsDir = path.join(pub, 'js');
const html = [fs.readFileSync(path.join(pub, 'index.html'), 'utf8')].concat(
  fs.existsSync(jsDir) ? fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(jsDir, f), 'utf8')) : []).join('\n');
const a = html.indexOf('var TWSync = (function () {'), b = html.indexOf('window.TWSync = TWSync;', a);
if (a < 0 || b < 0) { console.error('TWSync engine not found in public/index.html or public/js/'); process.exit(1); }
const engineSrc = html.slice(a, b) + 'window.TWSync = TWSync;';

// ---- mock RTDB ----
const store = { tugwatch: {} };
const listeners = []; // {path, cb, dev}
function getAt(path) { let o = store; for (const p of path.split('/').filter(Boolean)) { if (o == null || typeof o !== 'object') return null; o = o[p]; } return o === undefined ? null : JSON.parse(JSON.stringify(o)); }
function strip(v) { // firebase: arrays -> keep, drop null/empty
  if (v === null || v === undefined) return undefined;
  if (Array.isArray(v)) { const a = v.map(strip).map(x => x === undefined ? null : x); return a.length ? a : undefined; }
  if (typeof v === 'object') { const o = {}; let any = false; for (const k of Object.keys(v)) { const s = strip(v[k]); if (s !== undefined) { o[k] = s; any = true; } } return any ? o : undefined; }
  return v;
}
function setAt(path, val) {
  const parts = path.split('/').filter(Boolean); let o = store;
  for (let i = 0; i < parts.length - 1; i++) { if (typeof o[parts[i]] !== 'object' || o[parts[i]] === null) o[parts[i]] = {}; o = o[parts[i]]; }
  const sv = strip(val === null ? undefined : JSON.parse(JSON.stringify(val)));
  if (sv === undefined) delete o[parts[parts.length - 1]]; else o[parts[parts.length - 1]] = sv;
  for (const l of listeners) if (l.dev.online && (path.startsWith(l.path) || l.path.startsWith(path))) setTimeout(() => l.dev.online && l.cb({ val: () => getAt(l.path) }), 1);
}
function makeDB(dev) {
  return {
    ref(path) {
      return {
        on(ev, cb) { if (path === '.info/connected') { dev.connCbs.push(cb); setTimeout(() => cb({ val: () => dev.online }), 1); return; } listeners.push({ path, cb, dev }); setTimeout(() => dev.online && cb({ val: () => getAt(path) }), 1); },
        once() { return dev.online ? Promise.resolve({ val: () => getAt(path) }) : new Promise(() => {}); },
        set(v) { if (!dev.online) return new Promise(() => {}); setAt(path, v); return Promise.resolve(); },
        update(obj) { if (!dev.online) return new Promise(() => {}); for (const k of Object.keys(obj)) setAt(path + '/' + k, obj[k]); return Promise.resolve(); },
        transaction(fn, done) {
          if (!dev.online) return;
          setTimeout(() => { const cur = getAt(path); const nv = fn(cur); setAt(path, nv); done(null, true, { val: () => getAt(path) }); }, 2);
        },
        off() {}
      };
    }
  };
}
function makeDevice(name, role) {
  const dev = { name, online: true, connCbs: [] };
  const ls = {};
  const ctx = {
    console: { log() {}, warn: (...a) => { if (process.env.V) console.log('[' + name + ']', ...a); } },
    setTimeout, clearTimeout, Promise, JSON, Object, Array, Date, String, Math, isFinite,
    localStorage: { getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
    document: { getElementById: () => null, querySelector: () => null, addEventListener() {}, visibilityState: 'visible', activeElement: null },
    DB: {}, CU: { role, username: role === 'master' ? 'FARAZ' : 'SAFWAN' }, MASTER: { username: 'FARAZ' },
    FB_READY: true, _cloudHydrated: true,
    safeArrayExtract: v => !v ? [] : Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : typeof v === 'object' ? Object.values(v).filter(x => x && typeof x === 'object') : [],
  };
  ctx.window = ctx; ctx.window.addEventListener = () => {};
  ctx.FB_DB = makeDB(dev);
  vm.createContext(ctx); vm.runInContext(engineSrc, ctx);
  dev.ctx = ctx; dev.S = ctx.TWSync;
  dev.goOffline = () => { dev.online = false; dev.connCbs.forEach(c => c({ val: () => false })); };
  dev.goOnline = () => { dev.online = true; dev.connCbs.forEach(c => c({ val: () => true })); for (const l of listeners) if (l.dev === dev) l.cb({ val: () => getAt(l.path) }); };
  dev.boot = (cols) => { dev.S.init(); for (const c of cols) dev.ctx.FB_DB.ref('tugwatch/' + c).on('value', s => dev.S.applyIncoming(c, s.val())); };
  return dev;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
function check(label, cond) { console.log((cond ? '  ✅ ' : '  ❌ ') + label); if (!cond) fails++; }
const ids = a => (a || []).map(x => x.id).sort().join(',');
const COLS = ['vessels', 'crew', 'dorEntries', 'hsd', 'accounts', 'masterName'];

(async () => {
  // initial cloud data (as the old app stored it: arrays)
  store.tugwatch = {
    vessels: [{ id: 'v1', name: 'SAARVIN 1' }, { id: 'v2', name: 'SAARVIN 2' }],
    crew: Array.from({ length: 20 }, (_, i) => ({ id: 'c' + i, name: 'Crew ' + i })),
    dorEntries: [{ id: 'd1', note: 'first' }],
    hsd: { v1: { rob: 10 }, v2: { rob: 20 } },
    accounts: [{ id: 'a1', username: 'AVESH', role: 'staff' }],
    masterName: 'Faraz',
  };
  // Device B has OLD local data incl. an offline DOR written before upgrade
  const A = makeDevice('PC-A', 'master'), B = makeDevice('PHONE-B', 'staff');
  B.ctx.DB = JSON.parse(JSON.stringify(store.tugwatch));
  B.ctx.DB.dorEntries.push({ id: 'dB0', note: 'written offline before upgrade', _ts: '2026-12-01' });
  A.boot(COLS); B.boot(COLS);
  await wait(60);

  console.log('1) Upgrade / first boot keeps offline record');
  await wait(600);
  check('cloud has offline DOR from phone', ids(getAt('tugwatch/dorEntries')) === 'd1,dB0');
  check('PC-A received it', ids(A.ctx.DB.dorEntries) === 'd1,dB0');

  console.log('2) Two devices add different records at the same moment');
  A.ctx.DB.vessels.push({ id: 'v3', name: 'NEW FROM A' }); A.S.schedule(0);
  B.ctx.DB.vessels.push({ id: 'v4', name: 'NEW FROM B' }); B.S.schedule(0);
  await wait(700);
  check('cloud has both new vessels', ids(getAt('tugwatch/vessels')) === 'v1,v2,v3,v4');
  check('PC-A has both', ids(A.ctx.DB.vessels) === 'v1,v2,v3,v4');
  check('PHONE-B has both', ids(B.ctx.DB.vessels) === 'v1,v2,v3,v4');

  console.log('3) Phone offline for a while; office deletes & edits; phone adds');
  B.goOffline();
  B.ctx.DB.dorEntries.push({ id: 'dB1', note: 'offline entry at sea' }); B.S.schedule(0);
  B.ctx.DB.dorEntries.push({ id: 'dB2', note: 'second offline entry' }); B.S.schedule(0);
  A.ctx.DB.dorEntries = A.ctx.DB.dorEntries.filter(d => d.id !== 'd1'); A.S.schedule(0);
  A.ctx.DB.vessels.find(v => v.id === 'v1').name = 'SAARVIN 1 (renamed)'; A.S.schedule(0);
  await wait(700);
  check('office changes saved while phone offline', ids(getAt('tugwatch/dorEntries')) === 'dB0' && getAt('tugwatch/vessels')[0].name.includes('renamed'));
  B.goOnline();
  await wait(900);
  check('phone offline entries reached cloud', ids(getAt('tugwatch/dorEntries')) === 'dB0,dB1,dB2');
  check('deleted DOR d1 NOT resurrected by phone', !ids(B.ctx.DB.dorEntries).includes('d1'));
  check('phone sees rename', B.ctx.DB.vessels.find(v => v.id === 'v1').name.includes('renamed'));
  check('PC-A has phone entries', ids(A.ctx.DB.dorEntries) === 'dB0,dB1,dB2');

  console.log('4) Live update arriving while a local edit is still pending');
  A.ctx.DB.crew.push({ id: 'cA', name: 'Pending on A' }); // not yet synced
  B.ctx.DB.crew.push({ id: 'cB', name: 'From B' }); B.S.schedule(0);
  await wait(300); // B's update hits A's listener before A syncs
  check('A kept its pending crew after incoming update', A.ctx.DB.crew.some(c => c.id === 'cA'));
  A.S.schedule(0); await wait(600);
  check('cloud has both crew', getAt('tugwatch/crew').some(c => c.id === 'cA') && getAt('tugwatch/crew').some(c => c.id === 'cB'));

  console.log('5) Device local data wiped by accident (cache cleared / bug)');
  B.ctx.DB.crew = []; B.S.schedule(0);
  await wait(800);
  check('cloud crew NOT wiped (blocked)', (getAt('tugwatch/crew') || []).length === 22);
  check('device crew restored from cloud', B.ctx.DB.crew.length === 22);

  console.log('6) Normal single deletion still works');
  A.ctx.DB.crew = A.ctx.DB.crew.filter(c => c.id !== 'c5'); A.S.schedule(0);
  await wait(700);
  check('c5 deleted in cloud', !getAt('tugwatch/crew').some(c => c.id === 'c5'));
  check('c5 deleted on phone', !B.ctx.DB.crew.some(c => c.id === 'c5'));

  console.log('7) Object map (HSD) edits to different vessels at once');
  A.ctx.DB.hsd.v1 = { rob: 11 }; A.S.schedule(0);
  B.ctx.DB.hsd.v2 = { rob: 22 }; B.S.schedule(0);
  await wait(700);
  const h = getAt('tugwatch/hsd');
  check('both HSD edits kept', h.v1.rob === 11 && h.v2.rob === 22);

  console.log('8) Staff device cannot overwrite accounts');
  B.ctx.DB.accounts.push({ id: 'evil', username: 'HACK', role: 'master' }); B.S.schedule(0);
  await wait(700);
  check('staff account change not pushed', !getAt('tugwatch/accounts').some(a => a.id === 'evil'));

  console.log('9) Records without an id survive concurrent edits');
  A.ctx.DB.vessels.push({ name: 'NO-ID BOAT' }); A.S.schedule(0); await wait(600);
  B.ctx.DB.vessels.push({ id: 'v5', name: 'B boat' }); B.S.schedule(0); await wait(600);
  check('no-id record kept', getAt('tugwatch/vessels').some(v => v.name === 'NO-ID BOAT') && getAt('tugwatch/vessels').some(v => v.id === 'v5'));

  console.log('10) Restore (allowed mass change) replaces data');
  A.S.allowMassChange(60000); A.ctx.DB.crew = [{ id: 'only', name: 'restored' }]; A.S.schedule(0);
  await wait(800);
  check('restore applied in cloud', ids(getAt('tugwatch/crew')) === 'only');
  check('restore applied on phone', ids(B.ctx.DB.crew) === 'only');

  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})();
