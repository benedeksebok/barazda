// Egyensúly-elemző: node test/balance.cjs [térkép]
const D = require('../web/js/data.js'), S = require('../web/js/sim.js');
const map = process.argv[2] || 'folyo', cats = {}, mult = {};
let acres = 0;
for (let seed = 1; seed <= 8; seed++) {
  const s = S.newGame(map, seed);
  for (let y = 17; y < 32; y += 5) for (const x of [18, 9]) S.makeField(s, x, y, 5, 4, 'arable');
  s.fields.forEach((f, i) => { if (!f.crop) f.plan = [['napraforgo', 'buza'], ['kukorica', 'szoja'], ['burgonya', 'buza']][i % 3]; });
  acres += s.fields.reduce((a, f) => a + f.w * f.h, 0) / 8;
  const seen = {};
  for (let d = 0; d < 1800; d++) {
    for (const f of s.fields) if (f.crop && S.isRipe(f) && f.ripe === 1) { const m = (mult[f.crop] ||= []); m.push([S.condOf(f), 1 - f.dmg, f.water, f.nutr, f.weeds, f.pests, f.dis]); }
    S.step(s, 1); if (d % 90 === 0) for (const id in s.stock) S.sell(s, id, s.stock[id]);
  }
  for (const b of s.books) for (const c in b.cats) cats[c] = (cats[c] || 0) + b.cats[c] / 8 / 5;
}
console.log(map, 'hold', acres, 'évi átlag eFt:', Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, Math.round(v)])));
for (const c in mult) console.log(c, mult[c].length, 'kond/ép/víz/táp/gyom/kárt/bet', mult[c].reduce((a, r) => a.map((v, i) => v + r[i]), [0,0,0,0,0,0,0]).map(v => (v / mult[c].length).toFixed(2)).join(' '));
