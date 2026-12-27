// Futtatás: npm test
const test = require('node:test'), ok = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const W = path.join(__dirname, '../web/js/'), D = require(W + 'data.js'), L = require(W + 'i18n.js'), Sim = require(W + 'sim.js'), migrate = require(W + 'migrate.js');
const days = (s, n) => { for (let i = 0; i < n; i++) Sim.step(s, 1); };
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
function sane(s) { const walk = (o, p) => { if (typeof o === 'number') ok.ok(Number.isFinite(o), p); else if (o && typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k); }; walk(s, 's'); for (const k in s.stock) ok.ok(s.stock[k] > -1e-6, k); ok.ok(s.manure > -1e-6); }
const game = (scen, map = 'folyo') => { const s = Sim.newGame(map, 5, scen); s.cash = 1e5; return s; };
function put(s, type) { for (let y = 16; y < 32; y++) for (let x = 8; x < 24; x++) if (Sim.canBuild(s, type, x, y).ok) { ok.ok(Sim.build(s, type, x, y).ok); return s.buildings.at(-1); } ok.fail('nincs hely: ' + type); }
function land(s, kind, w, h) { for (let y = 16; y < 32; y++) for (let x = 8; x < 24; x++) if (Sim.canField(s, x, y, w, h).ok) return Sim.makeField(s, x, y, w, h, kind).field; ok.fail('nincs hely'); }

test('minden forgatókönyv és térkép három évig hibátlanul fut, és elmenthető', () => {
  for (const m in D.MAPS) for (const k in D.SCENARIOS) { const s = Sim.newGame(m, 3, k); days(s, 1080); sane(s); sane(JSON.parse(JSON.stringify(s))); }
});
test('a feldolgozók a megadott arányban termelnek, és a tartalékhoz nem nyúlnak', () => {
  for (const [type, d] of Object.entries(D.BUILDINGS)) if (d.make) {
    const s = game(), m = d.make, id = m.from[0]; put(s, type); if (D.ITEMS[id].store === 'cool') put(s, 'huto'); s.stock[id] = 10; s.rules[id] = { keep: 9.5 }; days(s, 1);
    const kept = s.stock[id]; ok.ok(kept > 9.2 && kept <= 9.5 + 1e-6, type + ' ' + kept); near(s.stock[m.to], .5 * m.k, .02); ok.equal(s.buildings.at(-1).off, undefined);
  }
});
test('a feldolgozás leáll szünetben és tele raktárnál', () => {
  const s = game(), b = put(s, 'pince'); s.stock.szolo = 20; b.off = true; days(s, 1); ok.equal(s.stock.bor, 0); ok.equal(b.st, 'Paused');
  b.off = false; s.stock.bor = 80; days(s, 1); near(s.stock.bor, 80); ok.equal(b.st, 'Storage is full');
});
test('a bor érlelve drágul, legfeljebb öt évig', () => {
  const s = game(), p = a => { s.age.bor = a * 360; return Sim.price(s, 'bor'); }; const p0 = p(0); near(p(1) / p0, 1.2); near(p(5) / p0, 2); near(p(9) / p0, 2);
});
test('az automatikus eladás figyeli az árhatárt, a tartalékot és a vállalt megrendelést', () => {
  const s = game(); s.stock.buza = 50; s.rules.buza = { on: true, min: 1e6 }; days(s, 5); near(s.stock.buza, 50);
  s.rules.buza = { on: true, min: 0, keep: 20 }; s.contracts = [{ id: 1, who: 'The bakery', crop: 'buza', q: 10, pay: 1, due: 1e6, on: true }]; days(s, 60); near(s.stock.buza, 30, .01);
});
test('az állatok terméket és trágyát adnak, a trágya kiváltja a műtrágyát', () => {
  const s = game(), f = land(s, 'pasture', 4, 4); s.rules.tej.on = false; Sim.buyAnimals(s, f.id, 'tehen', 10); days(s, 30); ok.ok(s.stock.tej > 1.5 && s.stock.tej < 4.2); ok.ok(s.manure > 7 && s.manure < 9);
  const a = s.fields[0]; s.manure = 20; near(Sim.jobCost(a, 'fert', null, s), 15 * D.JOBS.fert.cost); Sim.addJob(s, a.id, 'fert'); Sim.step(s, .01); near(s.manure, 0); const j = s.jobs.find(q => q.type === 'fert'), c = s.cash; if (j.i === 0) { Sim.cancelJob(s, j.id); near(s.manure, 20); near(s.cash - c, 165); }
});
test('biogazdaságban nincs permetezés, és trágya nélkül nincs trágyázás', () => {
  const s = game('bio'), f = s.fields[0]; ok.equal(Sim.addJob(s, f.id, 'spray').ok, false); Sim.addJob(s, f.id, 'fert'); Sim.step(s, .01); ok.equal(s.jobs[0].wait, 'Not enough manure'); s.manure = 40; Sim.step(s, .01); ok.ok(s.jobs[0].veh);
});
test('falu: szintlépés, éves szerződés, elmaradt szállítás', () => {
  const s = game(); s.rep = 7; Sim.levelOf(7) === 2 || ok.fail(); s.lvl = 2; s.supply = [{ id: 9, who: 'The supermarket', crop: 'buza', q: 5, price: 80, left: 2, miss: 0, on: true, exp: 0 }]; s.stock.buza = 5; days(s, 30); near(s.stock.buza, 0); ok.equal(s.supply[0].left, 1);
  const rep = s.rep; s.stock.buza = 5; days(s, 30); ok.equal(s.supply.length, 0); ok.equal(s.rep, rep + 3); ok.equal(s.stats.supply, 1);
  s.supply = [{ id: 9, who: 'The supermarket', crop: 'dinnye', q: 5, price: 80, left: 12, miss: 0, on: true, exp: 0 }]; days(s, 90); ok.equal(s.supply.length, 0); ok.equal(s.rep, rep);
});
test('falu: minden szintlépés látszik, és semmi nem áll úton vagy egymáson', () => {
  for (const m in D.MAPS) for (let seed = 1; seed < 9; seed++) {
    const s = Sim.newGame(m, seed), before = JSON.stringify(s); let last = null;
    D.VILLAGE.forEach((v, l) => {
      s.lvl = l; s.rep = v.rep; const t = Sim.town(s), kinds = new Set(t.list.map(o => o.t).filter(k => !/^[he]\d$/.test(k))), used = new Set(), homes = t.list.length - kinds.size;
      for (const o of t.list) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) { const i = Sim.at(x, y); ok.ok(!s.road[i], o.t + ' úton'); ok.ok(!used.has(i), o.t + ' máson'); used.add(i); }
      const depot = t.list.find(o => o.t === 'raktar'); ok.ok(depot && D.TOWN.stops[0][0] >= depot.x && D.TOWN.stops[0][0] < depot.x + depot.w && D.TOWN.stops[0][1] === depot.y + depot.h, 'a teherautó a raktár előtt áll meg'); for (const q of D.TOWN.stops) ok.ok(s.road[Sim.at(...q)]);
      for (const [x, y] of D.TOWN.lamps) ok.ok(s.road[Sim.at(x, y)]);
      if (last) { ok.ok([...kinds].some(k => !last.kinds.has(k)), 'nincs új épület: ' + v.name); ok.ok(homes > last.homes); } last = { kinds, homes };
      const n = t.list.length; s.rep = 0; ok.equal(Sim.town(s).list.length, n); // elvesztett hírnévvel sem tűnik el ház
    });
    s.lvl = s.rep = 0; ok.equal(JSON.stringify(s), before);
  }
});
test('teherautó: eladáskor és szállításkor megrakva a faluba megy, lerakodik, üresen hazatér', () => {
  const run = (go, load) => {
    const s = game(); for (const f of s.fields) f.auto = {}; go(s); const cash = s.cash; ok.equal(s.trucks.length, 0); const seq = []; let far = null;
    for (let i = 0; i < 400; i++) { Sim.step(s, .025); const t = s.trucks[0]; const k = t ? t.st + ':' + t.load : '-'; if (seq.at(-1) !== k) seq.push(k); if (t && t.st === 'stop') far = [t.x, t.y]; if (t && t.st !== 'stop') ok.ok(s.road[Sim.at(Math.round(t.x), Math.round(t.y))] || t.y > 20, 'letért az útról'); }
    ok.deepEqual(seq, ['out:' + load, 'stop:' + load, 'back:', '-']); ok.ok(D.TOWN.stops.some(q => q[0] === far[0] && q[1] === far[1])); ok.ok(cash > 1e5);
  };
  run(s => { s.stock.buza = 50; ok.ok(Sim.sell(s, 'buza', 50).ok); }, 'gabona'); run(s => { s.stock.alma = .1; ok.ok(Sim.sell(s, 'alma', .1).ok); }, 'lada'); // a mennyiség nem számít
  run(s => { s.stock.sajt = 5; s.contracts = [{ id: 1, who: 'The bakery', crop: 'sajt', q: 5, pay: 100, due: 1e6, on: true }]; ok.ok(Sim.deliver(s, 1).ok); }, 'aru');
});
test('teherautó: eladásonként pontosan egy indul, árumozgás nélkül és automatikus eladáskor egy sem', () => {
  const fresh = () => { const s = game(); for (const f of s.fields) f.auto = {}; return s; }, count = (s, n, each) => { const ids = new Set(); for (let i = 0; i < n; i++) { if (each) each(i); Sim.step(s, .1); for (const t of s.trucks) ids.add(t.id); } return ids.size; };
  ok.equal(count(fresh(), 300), 0); const a = fresh(); a.stock.buza = 100; ok.equal(count(a, 300, i => { if (i < 5) Sim.sell(a, 'buza', 20); }), 5); ok.equal(a.trucks.length + a.haul.length, 0);
  const n = fresh(); ok.equal(Sim.sell(n, 'buza', 5).ok, false); ok.equal(count(n, 50), 0);
  const b = fresh(); b.rules = { tojas: { on: true, min: 0 } }; ok.equal(count(b, 300, () => { b.stock.tojas = 1; }), 0); ok.ok(b.stats.sold > 0 && b.haul.length === 0); b.stock.buza = 5; ok.equal(count(b, 5, i => { if (!i) Sim.sell(b, 'buza', 5); }), 1);
  const h = fresh(), f = land(h, 'pasture', 4, 4); h.rules = {}; Sim.buyAnimals(h, f.id, 'tehen', 10); h.stock.alma = 1e4; ok.equal(count(h, 100), 0); ok.ok(h.stats.sold > 0); // a tele raktárból kiszoruló tej sem indít
  const c = fresh(); c.stock.buza = 30; for (let i = 0; i < 3; i++) Sim.sell(c, 'buza', 10); Sim.step(c, .5); const d = JSON.parse(JSON.stringify(c)); days(d, 25); ok.equal(d.trucks.length + d.haul.length, 0);
  for (const haul of [undefined, null, { q: 1, top: 1, load: 'lada', day: 1, now: true }]) { const o = JSON.parse(JSON.stringify(fresh())); o.haul = haul; delete o.trucks; days(o, 1); o.stock.buza = 5; Sim.sell(o, 'buza', 5); Sim.step(o, .5); ok.equal(o.trucks.length, 1); sane(o); } // korábbi mentések
});
test('januárban a tavalyi termés alapján jönnek ajánlatok', () => { const s = game(); s.lvl = 2; s.made = { buza: 200, liszt: 30 }; s.day = 359; s.supply = []; days(s, 1); ok.ok(s.supply.length > 0); for (const c of s.supply) ok.ok(c.q > 0 && c.q * 12 < 100 && c.price > 0); });
test('terményverseny augusztus 20-án: a jó minőség díjat ér', () => {
  const s = game(); s.lvl = 1; s.rep = 3; s.stock.buza = 5; s.qual.buza = 1; s.fair.entry = 'buza'; s.day = 7 * 30 + 18; days(s, 1); ok.equal(s.fair.last.place, 1); ok.equal(s.rep, 6); ok.equal(Sim.fairScore(s, 'buza'), 90);
});
test('a benevezett terményt az eladás, a feldolgozás és az etetés sem viszi el a verseny előtt', () => {
  const run = (id, prep) => { const s = game(); s.lvl = 1; s.day = 6 * 30; s.stock[id] = 1; s.qual[id] = 1; s.fair.entry = id; prep(s); days(s, 49); ok.ok(s.stock[id] < .2, id + ' ' + s.stock[id]); ok.equal(s.fair.last?.id, id); };
  run('buza', s => { s.rules.buza = { on: true }; }); run('napraforgo', s => put(s, 'olajuto'));
  run('kukorica', s => { const f = land(s, 'pasture', 4, 4); ok.ok(Sim.buyAnimals(s, f.id, 'tehen', 10).ok); });
});
test('a terményverseny célja jelzi, hogy előbb Falu szint kell', () => { const g = D.GOALS.find(q => q.id === 'fair'), s = game(); ok.ok(g.wait(s)); s.lvl = 1; ok.ok(!g.wait(s)); });
test('fejlesztés: szint, ár, egyszeri vásárlás', () => { const s = game(); ok.equal(Sim.buyTech(s, 'halo').ok, false); ok.ok(Sim.buyTech(s, 'csepp').ok); ok.equal(Sim.buyTech(s, 'csepp').ok, false); s.cash = 0; ok.equal(Sim.buyTech(s, 'muhely').ok, false); });
test('munkák sorrendje: egy tábla saját munkái nem cserélhetők fel', () => { const s = game(), J = (id, field) => ({ id, field, type: 'weed', i: 0, veh: 0 }); s.jobs = [J(1, 1), J(2, 1), J(3, 2)]; ok.equal(Sim.moveJob(s, 2, -1).ok, false); ok.ok(Sim.moveJob(s, 3, -1).ok); ok.deepEqual(s.jobs.map(j => j.id), [1, 3, 2]); ok.equal(Sim.moveJob(s, 1, -1).ok, false); });
test('az egyszerre indított gépek egymás után, távolságot tartva hagyják el a színt', () => {
  const s = game(); for (const f of s.fields) f.auto = {}; Sim.build(s, 'geppark', 8, 16); for (let i = 0; i < 2; i++) ok.ok(Sim.buyVehicle(s, 'traktor1').ok);
  const fs = [s.fields[0], land(s, 'arable', 4, 4), land(s, 'arable', 4, 4)]; for (const f of fs) { f.auto = {}; Sim.addJob(s, f.id, 'weed'); }
  const out = new Set(); let min = 9;
  for (let i = 0; i < 60; i++) { Sim.step(s, .02); const go = s.vehicles.filter(v => v.st === 'go' && !(v.hold > 0)); for (const v of go) out.add(v.id); for (const a of go) for (const b of go) if (a !== b) min = Math.min(min, Math.hypot(a.x - b.x, a.y - b.y)); }
  ok.equal(out.size, 3); ok.ok(min > 1.8, 'legkisebb távolság: ' + min); days(s, 20); ok.equal(s.jobs.length, 0); ok.ok(s.vehicles.every(v => v.st === 'park'));
});
test('táblák eredménye és átnevezése', () => { const s = game(), f = s.fields[0]; days(s, 200); ok.ok(f.hist.length >= 1 && f.hist[0].t > 20 && f.hist[0].v > f.hist[0].c); Sim.rename(s, f.id, '  Alsó   dűlő '); ok.equal(f.name, 'Alsó dűlő'); Sim.rename(s, f.id, '  '); ok.equal(f.name, 'Alsó dűlő'); });
test('forgatókönyv: teljesítés és határidő', () => { const s = game('orokseg'); s.debt = 0; days(s, 1); ok.equal(s.result.won, true); const t = game('orokseg'); t.day = 5 * 360 - 1; days(t, 1); ok.equal(t.result.won, false); });
test('automatikus szerviz', () => { const s = game(); s.vehicles[0].cond = .3; days(s, 1); ok.ok(s.vehicles[0].cond < .5); s.autoServ = true; days(s, 1); ok.ok(s.vehicles[0].cond > .9); });
test('az 1-es verziójú mentés átalakul és továbbjátszható', () => {
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, 'mentes-v1.json'))), cash = old.cash, goal = old.goal, s = migrate(old); ok.equal(s.v, 2); near(s.cash, cash); ok.equal(Object.keys(s.done).length, goal); for (const id in D.ITEMS) ok.ok(s.market[id].hist.length > 20 && s.stock[id] >= 0);
  L.set(true); for (const l of s.log) ok.ok(l.text in L.HU, l.text); L.set(false);
  days(s, 720); sane(s); const again = migrate(JSON.parse(JSON.stringify(s))); ok.deepEqual(again, JSON.parse(JSON.stringify(s)));
});
test('minden adat- és szimulációs szövegnek van magyar fordítása, azonos helyőrzőkkel', () => {
  const need = new Set(D.MONTHS); for (const o of [D.ITEMS, D.ANIMALS, D.BUILDINGS, D.VEHICLES, D.JOBS, D.MAPS, D.TECH, D.SCENARIOS, D.VILLAGE]) for (const v of Object.values(o)) for (const k of ['name', 'desc', 'one', 'prod', 'goal', 'perk']) if (v[k]) need.add(v[k]); for (const g of D.GOALS) { need.add(g.t).add(g.h); if (g.wait) need.add(g.wait({ lvl: 0 })); }
  const src = fs.readFileSync(W + 'sim.js', 'utf8'); for (const m of src.matchAll(/(?:why: |j\.wait = |(?:pay|earn)\(s, )'([^']+)'/g)) need.add(m[1]);
  const ui = fs.readFileSync(W + 'ui.js', 'utf8'); for (const m of ui.matchAll(/[^\w$.]T\('([^']+)'/g)) need.add(m[1]);
  ok.deepEqual([...need].filter(k => !(k in L.HU)), []); const ph = t => (t.match(/\{\d\}/g) || []).sort().join(); ok.deepEqual(Object.entries(L.HU).filter(([a, b]) => ph(a) !== ph(b)), []);
});
test('a hírek mindkét nyelven kitöltődnek', () => { const s = game(); days(s, 400); for (const hu of [true, false]) { L.set(hu); for (const l of s.log) { const t = L.fill(l.text, l.p); ok.ok(!/\{\d\}|undefined|NaN|[=~]/.test(t), t); if (hu) ok.ok(l.text in L.HU, l.text); } } });

const ways = s => { // utat épít az utolsó épület oldalától a tanya előtti útig
  const b = s.buildings.at(-1), d = D.BUILDINGS[b.type]; for (let k = b.x - 1, y = b.y; y !== 24; y += Math.sign(24 - y)) ok.ok(Sim.setRoad(s, k, y).ok, k + ',' + y); for (let x = b.x - 1; x < 12; x++) ok.ok(Sim.setRoad(s, x, 24).ok); };
test('az út nélküli feldolgozó és raktár fél ütemben működik, bekötve teljesen, útbontás után újra félig', () => {
  const s = game(); s.stock.buza = 60; const dry = Sim.capacity(s).dry; ok.equal(dry, 260); // a kezdő siló az út mellett áll
  ok.ok(Sim.build(s, 'malom', 10, 18).ok); const b = s.buildings.at(-1); ok.equal(Sim.linked(s, b), false); days(s, 1); near(b.made, .7 * .78);
  ways(s); ok.ok(Sim.linked(s, b)); days(s, 1); near(b.made, 2.1 * .78); ok.ok(Sim.demolish(s, 9, 21).ok); ok.equal(Sim.linked(s, b), false);
  ok.ok(Sim.build(s, 'silo', 18, 18).ok); ok.equal(Sim.capacity(s).dry, dry + 100); const copy = JSON.parse(JSON.stringify(s)); ok.equal(Sim.linked(copy, copy.buildings.at(-1)), false);
});
test('a kezdő raktárak minden forgatókönyvben be vannak kötve, a korábbi mentések épületei pedig annak számítanak', () => {
  for (const m in D.MAPS) for (const k in D.SCENARIOS) { const s = Sim.newGame(m, 3, k); ok.ok(s.buildings.every(b => Sim.linked(s, b)), m + k); }
  const s = game(); put(s, 'huto'); const c = Sim.capacity(s).cool; delete s.links; const t = migrate(JSON.parse(JSON.stringify(s))); ok.equal(Sim.capacity(t).cool, c + 60); put(t, 'silo'); ok.equal(Sim.linked(t, t.buildings.at(-1)), false); ok.equal(Sim.linked(migrate(t), t.buildings.at(-1)), false);
});
test('sár: eső és olvadás után a földön lassabb a gép, úton és fagyban nem', () => {
  const s = game(), wx = (temp, rain, kind) => { s.fc[0] = { temp, rain, kind }; days(s, 1); }; for (const f of s.fields) f.auto = {}; s.mud = s.pack = 0; wx(12, 0, 'sun'); near(Sim.grip(s), 1); wx(12, 25, 'rain'); const g = Sim.grip(s); ok.ok(g < .5 && g >= .4, 'eső ' + g);
  for (let i = 0; i < 12; i++) wx(18, 0, 'sun'); near(Sim.grip(s), 1); wx(-3, 20, 'snow'); near(s.mud, 0); wx(6, 0, 'sun'); ok.ok(Sim.grip(s) < .75, 'olvadás'); wx(-5, 0, 'sun'); near(Sim.grip(s), 1);
  const run = (mud, y) => { const v = { type: 'traktor1', x: 14, y, a: 0, st: 'home', path: [[20, y]], job: 0, cond: 1 }; s.wx = { temp: 10, rain: 0, kind: 'sun' }; s.mud = mud; s.vehicles = [v]; Sim.step(s, .1); return v.x - 14; }; s.day = 100.1; near(run(1, 25), .36); s.day = 100.1; near(run(0, 25), .9); s.day = 100.1; near(run(1, 24), 1.5);
});
test('sárban is mindig van útvonal, és a gép inkább az utat választja', () => {
  const s = game(); s.wx = { temp: 10, rain: 0, kind: 'sun' }; for (let m = 0; m <= 1; m += .05) { s.mud = m; const p = Sim.route(s, 16, 24, 10, 28); ok.ok(p && p.length >= 11, 'sár ' + m); }
  const roads = m => { s.mud = m; return Sim.route(s, 12, 25, 23, 25).filter(([x, y]) => s.road[y * 48 + x]).length; }; ok.ok(roads(1) >= roads(0) && roads(1) >= 10);
});
test('fagykár: állomással csak 10%-onként szól, nélküle 1% alatt hallgat, a biztosítás összege nem vész el', () => {
  const run = (station, insured) => {
    const s = game(), f = s.fields[0]; if (station) put(s, 'allomas'); s.insured = insured; s.log = []; s.fields = [f]; let paid = 0;
    Object.assign(f, { crop: 'buza', growth: 50, dmg: 0, auto: {} });
    for (let i = 0; i < 25; i++) { s.fc[0] = { temp: -19.5, rain: 0, kind: 'sun' }; days(s, 1); }
    const n = s.log.filter(e => e.p && e.p[1] === '=frost damage'); for (const e of n) if (e.p[3]) paid += e.p[3].usd; return { f, n: n.map(e => e.p[2]), paid };
  };
  const a = run(true, false), b = run(false, false), c = run(true, true);
  ok.ok(a.f.dmg > .7 && a.n.length >= 5 && a.n.length <= 7 && a.n.every(p => p >= 10), JSON.stringify(a.n)); near(a.f.dmg, b.f.dmg);
  ok.ok(b.n.length > a.n.length && b.n.every(p => p >= 1)); ok.ok(c.paid > 0 && c.n.length === a.n.length);
});
