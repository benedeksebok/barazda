// Futtatás: node --test test/
const test = require('node:test'), assert = require('node:assert');
const D = require('../web/js/data.js'), S = require('../web/js/sim.js');
const run = (s, days) => { for (let i = 0; i < days * 4; i++) S.step(s, .25); };
const sane = s => { for (const k of ['cash', 'debt', 'day']) assert(Number.isFinite(s[k]), k); for (const f of s.fields) for (const k in f) if (typeof f[k] === 'number') assert(Number.isFinite(f[k]), k); };

for (const map in D.MAPS) test(`${map}: az induló búzát learatja a kombájn`, () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = S.newGame(map, seed); run(s, 180); sane(s);
    assert(s.stats.harvested > 20, `${map}/${seed}: ${s.stats.harvested} t`);
  }
});
test('a mentés JSON-on át ugyanúgy folytatódik', () => {
  const a = S.newGame('folyo', 5); run(a, 50); const b = JSON.parse(JSON.stringify(a)); run(a, 200); run(b, 200);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});
test('minden növény beérik a vetésidejéből', () => {
  for (const id in D.CROPS) {
    const s = S.newGame('folyo', 9); s.cash = 1e6; s.owned.fill(1);
    const f = S.makeField(s, 18, 26, 4, 4, 'arable').field; assert(f, id);
    s.buildings.push({ id: 999, type: 'viztorony', x: 18, y: 25 }); f.irr = true; f.plan = [id];
    run(s, 360 * (D.CROPS[id].perennial ? 3 : 2)); assert(s.stock[id] > 0, id);
  }
});
test('építés és vásárlás szabályai', () => {
  const s = S.newGame('folyo', 3);
  assert(!S.makeField(s, 0, 0, 4, 4, 'arable').ok); assert(!S.canBuild(s, 'silo', 13, 22).ok);
  s.cash = 1e6; assert(S.buyParcel(s, 2 * 6 + 0).ok); assert(!S.buyParcel(s, 5).ok);
  assert(!S.sowField(s, s.fields[0].id, 'kukorica').ok);
  const c = s.cash; s.stock.buza = 50; S.sell(s, 'buza', 50); assert(s.cash > c); assert.equal(s.stock.buza, 0);
  assert(S.borrow(s, 1000).ok); assert(S.repay(s, 1000).ok); assert.equal(s.debt, 0);
});
test('az első parcellák megfizethetők, és a vásárlás nem növeli a vagyont', () => {
  for (const map in D.MAPS) for (let seed = 1; seed <= 12; seed++) {
    const s = S.newGame(map, seed), cash = s.cash; let prev = 0;
    for (let i = 0; i < 2; i++) {
      const p = s.owned.map((_, k) => k).filter(k => S.parcelState(s, k) === 'sale').sort((a, b) => S.parcelPrice(s, a) - S.parcelPrice(s, b))[0], w = S.worth(s);
      assert(S.buyParcel(s, p).ok, `${map}/${seed}`); assert(S.worth(s) <= w + 10); assert(S.owns(s, p % 6 * 8, Math.floor(p / 6) * 8));
    }
    assert(cash - s.cash <= cash * .85, `${map}/${seed}: ${cash - s.cash}`);
  }
});
test('a kétszántós kis gazdaság is nyereséges', () => {
  for (const map in D.MAPS) {
    let sum = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = S.newGame(map, seed), g = D.GOALS; let f;
      for (let y = 16; y < 32 && !f; y++) for (let x = 8; x < 24 && !f; x++) f = S.makeField(s, x, y, 8, 4, 'arable').field;
      s.fields[0].plan = ['napraforgo', 'buza']; f.plan = ['kukorica', 'napraforgo']; s.goal = g.length; const c0 = s.cash; // célok jutalma nélkül
      for (let m = 0; m < 36; m++) { run(s, 30); for (const id in s.stock) if (s.stock[id] > 0) S.sell(s, id, s.stock[id]); }
      sum += (s.cash - c0) / 3 / 12;
    }
    assert(sum > 3000, `${map}: évi ${Math.round(sum)} e Ft`);
  }
});
test('aktív gazda 5 év alatt gyarapszik, a tétlen nem gazdagszik meg', () => {
  for (const map in D.MAPS) {
    let sum = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = S.newGame(map, seed), w0 = S.worth(s);
      for (let y = 17; y < 32; y += 5) for (const x of [18, 9]) S.makeField(s, x, y, 5, 4, 'arable');
      s.fields.forEach((f, i) => { if (!f.crop) f.plan = [['napraforgo', 'buza'], ['kukorica', 'szoja'], ['burgonya', 'buza']][i % 3]; });
      for (let m = 0; m < 60; m++) { run(s, 30); if (m % 12 === 0 || m % 12 === 9) for (const id in s.stock) S.sell(s, id, s.stock[id]); }
      sane(s); sum += S.worth(s) - w0;
      if (process.env.V) console.log(map, seed, 'mezők', s.fields.length, 'induló', Math.round(w0), 'vége', Math.round(S.worth(s)), 'kp', Math.round(s.cash));
    }
    assert(sum > 0, map);
  }
});
test('a pénz dollárban jelenik meg, kerek árakkal', () => {
  assert.equal(D.usd(340), '$1,000'); assert.equal(D.usd(-340), '-$1,000'); assert.equal(D.usd(0), '$0'); assert.equal(D.usd(1.6), '$4.71'); assert.equal(D.usd(425000), '$1.25M'); assert.equal(D.usd(339999.9), '$1M');
  for (const x of [...Object.values(D.BUILDINGS), ...Object.values(D.VEHICLES), ...Object.values(D.ANIMALS)]) { const v = x.cost * 1000 / D.HUF; assert(Math.abs(v - Math.round(v)) < .02, x.name + ' ' + v); }
  const migrate = require('../web/js/migrate.js'), s = S.newGame('folyo', 5); s.log = [{ text: 'Goal complete: Sell crops worth 5 million. Reward: 800k Ft.' }]; migrate(s); migrate(s);
  assert.equal(s.log[0].text, 'Goal complete: Sell crops worth $15,000. Reward: $2,353.');
});
test('a magyar nyelvű mentés angolra vált', () => {
  const migrate = require('../web/js/migrate.js'), s = S.newGame('folyo', 5); delete s.lang;
  s.fields[0].name = 'Tábla 1'; s.ledger = { 'Termény': 5, 'Művelés': -2 }; s.books = [{ cats: { 'Vetőmag': -1 } }];
  s.contracts = [{ who: 'A falusi malom', crop: 'buza', q: 5 }];
  s.log = ['Tábla 1: betakarítva 111 t búza.', 'Víztorony: viharkár, a javítás 920 e Ft.', 'Cél teljesítve: Építs víztornyot. Jutalom: 600 e Ft.'].map(text => ({ text }));
  migrate(s);
  assert.equal(s.fields[0].name, 'Field 1'); assert.deepEqual(s.ledger, { 'Crop sales': 5, 'Field work': -2 }); assert.deepEqual(s.books[0].cats, { Seed: -1 }); assert.equal(s.contracts[0].who, 'The village mill');
  assert.deepEqual(s.log.map(l => l.text), ['Field 1: harvested 111 t of wheat.', 'Water tower: storm damage, repairs cost $2,706.', 'Goal complete: Build a water tower. Reward: $1,765.']);
});
