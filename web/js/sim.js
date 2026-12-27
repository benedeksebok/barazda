// Szimulációs mag. Nem nyúl a DOM-hoz, ezért Node alatt is tesztelhető.
(function (root) {
  const D = root.D, N = D.N, P = D.P, Q = N / P;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const at = (x, y) => y * N + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

  function rnd(s) { // mulberry32, az állapota mentődik
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const rr = (s, a, b) => a + rnd(s) * (b - a);
  const date = s => { const d = Math.floor(s.day); return { y: 1 + Math.floor(d / 360), m: Math.floor(d % 360 / 30), d: d % 30 + 1, doy: d % 360 }; };
  const dateStr = (s, day) => { const q = date({ day: day ?? s.day }); return `Year ${q.y}, ${D.MONTHS[q.m]} ${q.d}`; };

  // ---------- új játék ----------
  // a 2.0-ban jött mezők; a régi mentések is innen kapják meg őket
  const extras = () => ({ rules: { tej: { on: true }, gyapju: { on: true }, tojas: { on: true }, hus: { on: true } }, qual: {}, age: {}, made: {}, madeLast: {}, sold: {}, manure: 0, tech: {}, lvl: 0, supply: [], trucks: [], haul: [], fair: { entry: null, last: null, won: null }, autoServ: false });
  const scen = s => D.SCENARIOS[s.scen] || D.SCENARIOS.free;
  function newGame(mapId, seed, scenId = 'free') {
    const M = D.MAPS[mapId];
    const s = {
      v: 2, scen: scenId, result: null, map: mapId, seed, rng: seed | 0, day: 60, cash: M.cash, debt: 0, rep: 0, insured: false,
      terr: new Array(N * N).fill(0), road: new Array(N * N).fill(0), fid: new Array(N * N).fill(0), bid: new Array(N * N).fill(0), fert: [],
      owned: new Array(Q * Q).fill(0), fields: [], buildings: [], vehicles: [], jobs: [], houses: [], nextId: 1,
      stock: {}, market: {}, contracts: [], log: [], fx: [], wx: null, fc: [], wet: 0, tn: 0, mud: 0, pack: 0, links: 1,
      lang: 'en', ledger: {}, books: [], done: {}, negMonths: 0, over: false,
      stats: { fields: 0, sown: 0, harvested: 0, sold: 0, contracts: 0, parcels: 0, processed: 0, prizes: 0, supply: 0 },
      ...extras(),
    };
    // sima zaj a talajhoz és az erdőkhöz
    const noise = (k) => {
      const g = Array.from({ length: (k + 2) * (k + 2) }, () => rnd(s));
      return (x, y) => {
        const u = x / N * k, v = y / N * k, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w = k + 2;
        const q = t => t * t * (3 - 2 * t), A = q(a), B = q(b);
        return (g[j * w + i] * (1 - A) + g[j * w + i + 1] * A) * (1 - B) + (g[(j + 1) * w + i] * (1 - A) + g[(j + 1) * w + i + 1] * A) * B;
      };
    };
    const n1 = noise(6), n2 = noise(9), n3 = noise(5);
    const farm = (x, y) => x >= 8 && x < 24 && y >= 16 && y < 32;
    const vill = (x, y) => x >= 32 && y < 16;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = at(x, y);
      s.fert[i] = +clamp(M.fert + (n1(x, y) - .5) * .5).toFixed(3);
      if (!vill(x, y) && n2(x, y) > 1 - M.trees * (farm(x, y) ? .75 : 1.6) - .12 && rnd(s) < .85) s.terr[i] = 2;
    }
    const lake = (cx, cy, r) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - cx, (y - cy) * 1.2) < r + (n3(x, y) - .5) * 2.4) s.terr[at(x, y)] = 1; };
    if (mapId === 'folyo') {
      for (let y = 0; y < N; y++) { const c = 27.5 + Math.sin(y / 7.5) * 1.9 + (n3(20, y) - .5); for (let x = 0; x < N; x++) if (Math.abs(x - c) < 1.25) s.terr[at(x, y)] = 1; }
      lake(38, 38, 3.4);
    } else if (mapId === 'domb') { lake(28, 35, 3.6); lake(5, 9, 3.2); lake(40, 25, 2.6); }
    else lake(30, 38, 2.3);
    for (const [px, py] of [[1, 2], [2, 2], [1, 3], [2, 3]]) s.owned[py * Q + px] = 1;
    // országút a tanyától a faluig, utcák
    const rd = (x, y) => { const i = at(x, y); s.road[i] = 1; if (s.terr[i] === 2) s.terr[i] = 0; };
    for (let x = 12; x <= 36; x++) rd(x, 24);
    for (let y = 2; y <= 24; y++) rd(36, y);
    for (let x = 33; x <= 46; x++) { rd(x, 4); rd(x, 9); rd(x, 13); }
    for (let y = 4; y <= 13; y++) rd(42, y);
    const spots = [];
    for (let y = 2; y < 15; y++) for (let x = 33; x < 47; x++) if (!s.road[at(x, y)] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inside(x + a, y + b) && s.road[at(x + a, y + b)])) spots.push([x, y]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [spots[i], spots[j]] = [spots[j], spots[i]]; }
    s.houses.push({ x: 38, y: 7, v: 'church' }); s.bid[at(38, 7)] = -1;
    for (const [x, y] of spots) if (rnd(s) < .62 && !(x === 38 && y === 7)) { s.houses.push({ x, y, v: Math.floor(rnd(s) * 6) }); s.bid[at(x, y)] = -1; s.terr[at(x, y)] = 0; }

    // induló gazdaság
    const clear = (x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) s.terr[at(a, b)] = 0; };
    const put = (type, x, y) => { const b = D.BUILDINGS[type]; clear(x, y, b.w, b.h); addBuilding(s, type, x, y); };
    put('haz', 13, 22); put('geppark', 16, 22); put('silo', 20, 23);
    addVehicle(s, 'traktor1'); addVehicle(s, 'kombajn1');
    clear(10, 26, 7, 5);
    const f = addField(s, 10, 26, 7, 5, 'arable');
    Object.assign(f, { crop: 'buza', growth: 26, acc: 24, tilled: false, plan: ['buza', 'napraforgo'] });
    openMarket(s);
    if (scen(s).debt) inherit(s, addField, put, clear);
    while (s.fc.length < 8) s.fc.push(genWeather(s, s.day + s.fc.length));
    s.wx = s.fc.shift();
    note(s, 'info', 'Welcome to the farm! Your wheat field is already green, and you can harvest it in July.', [], 13, 27);
    if (scenId !== 'free') note(s, 'goal', scen(s).desc);
    return s;
  }

  function openMarket(s) { // hiányzó áruk felvétele féléves ártörténettel
    for (const id in D.ITEMS) { if (s.market[id]) continue; s.stock[id] = 0; s.market[id] = { f: rr(s, .92, 1.08), glut: 0, hist: [] }; for (let k = 0; k < 26; k++) { stepMarket(s, id); s.market[id].hist.push(+price(s, id, s.day - (26 - k) * 7).toFixed(1)); } }
  }
  function inherit(s, addField, put, clear) { // eladósodott örökség: nagyobb, de elhanyagolt gazdaság
    const S = scen(s); s.debt = D.kft(S.debt); s.cash = D.kft(S.cash);
    put('istallo', 9, 19); put('huto', 21, 17); s.buildings.at(-1).linked = true; addVehicle(s, 'traktor1'); for (const v of s.vehicles) v.cond = .4;
    for (const [x, y, w, h] of [[18, 26, 5, 5], [13, 17, 6, 4]]) { clear(x, y, w, h); Object.assign(addField(s, x, y, w, h, 'arable'), { stubble: true, weeds: .35, nutr: .35, plan: ['napraforgo', 'buza'] }); }
  }

  // ---------- segédek ----------
  // text: angol minta {0} helyekkel; p: a behelyettesített értékek (lásd i18n.js: L.fill), így a hír nyelvváltás után is érthető marad
  function note(s, kind, text, p, x, y, quiet) { s.log.unshift({ id: s.nextId++, day: s.day, kind, text, p, x, y, quiet }); if (s.log.length > 80) s.log.pop(); }
  function pay(s, cat, v) { s.cash -= v; s.ledger[cat] = (s.ledger[cat] || 0) - v; }
  function earn(s, cat, v) { s.cash += v; s.ledger[cat] = (s.ledger[cat] || 0) + v; }
  const parcelOf = (x, y) => Math.floor(y / P) * Q + Math.floor(x / P);
  const owns = (s, x, y) => inside(x, y) && !!s.owned[parcelOf(x, y)];
  const fieldById = (s, id) => s.fields.find(f => f.id === id);
  const bldById = (s, id) => s.buildings.find(b => b.id === id);
  const area = f => f.w * f.h;
  function near(s, type, f) {
    const r = D.BUILDINGS[type].r, cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    return s.buildings.some(b => b.type === type && Math.hypot(b.x + .5 - cx, b.y + .5 - cy) <= r);
  }
  // ---------- utak ----------
  const nets = new WeakMap(); // a faluból úton elérhető mezők; útépítéskor és bontáskor újraszámoljuk
  function network(s) {
    let net = nets.get(s); if (net) return net; net = new Set([at(36, 9)]);
    for (const k of net) { const x = k % N, y = Math.floor(k / N); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(x + a, y + b) && s.road[at(x + a, y + b)]) net.add(at(x + a, y + b)); }
    nets.set(s, net); return net;
  }
  function touches(s, type, x, y) { // van-e az épület valamelyik oldala mellett a faluba vezető út
    const d = D.BUILDINGS[type], net = network(s), on = (a, b) => inside(a, b) && net.has(at(a, b));
    for (let a = x; a < x + d.w; a++) if (on(a, y - 1) || on(a, y + d.h)) return true;
    for (let b = y; b < y + d.h; b++) if (on(x - 1, b) || on(x + d.w, b)) return true;
    return false;
  }
  const linked = (s, b) => !D.BUILDINGS[b.type].link || !!b.linked || touches(s, b.type, b.x, b.y); // b.linked: az út bevezetése előtt épült, mindig bekötöttnek számít
  const pace = (s, b) => linked(s, b) ? 1 : .5;
  const grip = s => s.wx && s.wx.temp < 0 ? 1 : 1 - .6 * (s.mud || 0); // földön haladás szorzója; a fagyott talaj kemény
  function stepMud(s) { // eső és olvadó hó áztatja, a meleg szárítja
    const w = s.wx, melt = Math.min(s.pack || 0, Math.max(0, w.temp) * 2.5), snow = w.kind === 'snow';
    s.pack = Math.min(60, (s.pack || 0) - melt + (snow ? w.rain : 0));
    s.mud = clamp((s.mud || 0) + ((snow ? 0 : w.rain) + melt) / 22 - (w.temp < 0 ? 0 : .05 + w.temp * .008));
    if (!s.mudTold && grip(s) < .7) { s.mudTold = 1; note(s, 'info', 'The ground is muddy. Machines move much slower until it dries, except on roads.'); }
  }
  function capacity(s) {
    const n = t => s.buildings.reduce((a, b) => a + (b.type === t ? pace(s, b) : 0), 0);
    return { dry: 60 + 200 * n('silo'), cool: 25 + 120 * n('huto'), cellar: 80 * n('pince'), veh: 3 * n('geppark'), manure: 40 + 120 * n('istallo') };
  }
  function used(s, kind) { let t = 0; for (const id in s.stock) if (D.ITEMS[id].store === kind) t += s.stock[id]; return t; }
  function put(s, id, q, qual = .8) { // beraktároz; az új tétel átlagolódik a készlet minőségével és korával; visszaadja, mennyi fért be
    const st = D.ITEMS[id].store, p = Math.max(0, Math.min(q, capacity(s)[st] - used(s, st))), h = s.stock[id]; s.made[id] = (s.made[id] || 0) + q;
    if (p > 0) { s.qual[id] = (h * (s.qual[id] ?? qual) + p * qual) / (h + p); s.age[id] = h * (s.age[id] || 0) / (h + p); s.stock[id] = h + p; } return p;
  }
  // amit a szabály, az elvállalt megrendelések és a következő szerződéses szállítás lefoglal: ehhez az automata eladás és a feldolgozás nem nyúl
  const reserved = (s, id) => (s.rules[id]?.keep || 0) + s.contracts.reduce((a, c) => a + (c.on && c.crop === id ? c.q : 0), 0) + s.supply.reduce((a, c) => a + (c.on && c.crop === id ? c.q : 0), 0);
  const sample = (s, id) => s.fair.entry === id ? .1 : 0; // a versenyre benevezett terményből ennyi tonna félre van téve: az eladás, a feldolgozás és az etetés sem viszi el
  const free = (s, id) => Math.max(0, s.stock[id] - reserved(s, id) - sample(s, id));
  function landValue(s, p) {
    let v = 0; const px = p % Q * P, py = Math.floor(p / Q) * P;
    for (let y = py; y < py + P; y++) for (let x = px; x < px + P; x++) v += s.terr[at(x, y)] === 1 ? 25 : 70 + 130 * s.fert[at(x, y)];
    return v;
  }
  // Az első parcellák kedvezményesek (40%-tól indul), a nyolcadik vásárlás után a teljes, lassan emelkedő ár él.
  function parcelPrice(s, p) { const n = s.stats.parcels; const q = D.kft(50); return D.kft(Math.round(landValue(s, p) * Math.min(.4 + .12 * n, 1 + .04 * n) / q) * 50); }
  function worth(s) {
    let v = s.cash - s.debt;
    s.owned.forEach((o, p) => { if (o) v += o > 1 ? Math.min(o, landValue(s, p)) : landValue(s, p); }); // vett földnél a vételár számít, különben az olcsó föld ingyen hitelt adna
    for (const b of s.buildings) v += D.BUILDINGS[b.type].cost * .7;
    for (const a of s.vehicles) v += D.VEHICLES[a.type].cost * .6 * (.4 + .6 * a.cond);
    for (const f of s.fields) if (f.count) v += f.count * D.ANIMALS[f.animal].cost * .75;
    for (const id in s.stock) v += s.stock[id] * price(s, id) * .9;
    return v;
  }
  const creditLimit = s => Math.max(0, Math.round((8000 + Math.max(0, worth(s) + s.debt) * .4) / D.kft(1000)) * D.kft(1000));

  // ---------- építés ----------
  function canField(s, x, y, w, h) {
    if (w < 2 || h < 2) return { ok: false, why: 'It needs at least 2×2 tiles' };
    if (w * h > 100) return { ok: false, why: 'A field can be 100 acres at most' };
    let trees = 0;
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) {
      const i = at(a, b);
      if (!owns(s, a, b)) return { ok: false, why: 'This land isn’t yours' };
      if (s.terr[i] === 1) return { ok: false, why: 'Water is in the way' };
      if (s.road[i] || s.fid[i] || s.bid[i]) return { ok: false, why: 'This spot is already taken' };
      if (s.terr[i] === 2) trees++;
    }
    return { ok: true, trees };
  }
  function addField(s, x, y, w, h, kind) {
    const f = { id: s.nextId++, kind, x, y, w, h };
    let fr = 0;
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { const i = at(a, b); s.terr[i] = 0; s.fid[i] = f.id; fr += s.fert[i]; }
    f.fert = fr / (w * h);
    if (kind === 'arable') Object.assign(f, { crop: null, tilled: false, stubble: false, growth: 0, acc: 0, dmg: 0, ripe: 0, age: 0, nutr: clamp(.35 + f.fert * .5), water: .5, weeds: .08, pests: 0, dis: 0, irr: false, plan: [], last: null, auto: { sow: true, care: true, harvest: true } });
    else Object.assign(f, { animal: null, count: 0, health: .85 });
    f.name = (kind === 'arable' ? 'Field ' : 'Pasture ') + (s.fields.filter(q => q.kind === kind).length + 1);
    s.fields.push(f);
    return f;
  }
  function makeField(s, x, y, w, h, kind) {
    const c = canField(s, x, y, w, h); if (!c.ok) return c;
    const cost = w * h * (kind === 'arable' ? 8 : 14) + c.trees * 15;
    if (s.cash < cost) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Construction', cost); if (kind === 'arable') s.stats.fields++;
    return { ok: true, field: addField(s, x, y, w, h, kind), cost };
  }
  function canBuild(s, type, x, y) {
    const b = D.BUILDINGS[type];
    for (let q = y; q < y + b.h; q++) for (let p = x; p < x + b.w; p++) {
      if (!owns(s, p, q)) return { ok: false, why: 'This land isn’t yours' };
      const i = at(p, q);
      if (s.terr[i] === 1) return { ok: false, why: 'You can’t build on water' };
      if (s.road[i] || s.fid[i] || s.bid[i]) return { ok: false, why: 'This spot is already taken' };
    }
    return s.cash < b.cost ? { ok: false, why: 'You can’t afford this' } : { ok: true };
  }
  function addBuilding(s, type, x, y) {
    const b = { id: s.nextId++, type, x, y }, d = D.BUILDINGS[type];
    for (let q = y; q < y + d.h; q++) for (let p = x; p < x + d.w; p++) { s.bid[at(p, q)] = b.id; s.terr[at(p, q)] = 0; }
    s.buildings.push(b); return b;
  }
  function build(s, type, x, y) { const c = canBuild(s, type, x, y); if (!c.ok) return c; pay(s, 'Construction', D.BUILDINGS[type].cost); addBuilding(s, type, x, y); return { ok: true }; }
  function setRoad(s, x, y) {
    if (!inside(x, y)) return { ok: false, why: 'Outside the map' };
    const i = at(x, y); if (s.road[i]) return { ok: true };
    if (!owns(s, x, y)) return { ok: false, why: 'This land isn’t yours' };
    if (s.fid[i] || s.bid[i]) return { ok: false, why: 'This spot is already taken' };
    const c = s.terr[i] === 1 ? 160 : 14; if (s.cash < c) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Construction', c); s.road[i] = 1; nets.delete(s); if (s.terr[i] === 2) s.terr[i] = 0; return { ok: true, did: true };
  }
  function plantTree(s, x, y) {
    if (!inside(x, y)) return { ok: false, why: 'Outside the map' };
    const i = at(x, y); if (!owns(s, x, y)) return { ok: false, why: 'This land isn’t yours' };
    if (s.terr[i] || s.road[i] || s.fid[i] || s.bid[i]) return { ok: false, why: 'This spot is already taken' };
    if (s.cash < 12) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Construction', 12); s.terr[i] = 2; return { ok: true, did: true };
  }
  function demolish(s, x, y) {
    if (!owns(s, x, y)) return { ok: false, why: 'This land isn’t yours' };
    const i = at(x, y);
    if (s.fid[i]) return removeField(s, s.fid[i]);
    if (s.bid[i] > 0) {
      const b = bldById(s, s.bid[i]), d = D.BUILDINGS[b.type];
      if (b.type === 'haz') return { ok: false, why: 'You can’t demolish the farmhouse' };
      if (b.type === 'geppark' && s.vehicles.length > capacity(s).veh - 3) return { ok: false, why: 'Sell some machines first, they wouldn’t fit' };
      for (let k = 0; k < N * N; k++) if (s.bid[k] === b.id) s.bid[k] = 0;
      s.buildings = s.buildings.filter(q => q !== b); earn(s, 'Construction', d.cost * .35);
      return { ok: true, did: true };
    }
    if (s.road[i]) { s.road[i] = 0; nets.delete(s); return { ok: true, did: true }; }
    if (s.terr[i] === 2) { if (s.cash < 15) return { ok: false, why: 'You can’t afford this' }; pay(s, 'Construction', 15); s.terr[i] = 0; return { ok: true, did: true }; }
    return { ok: false, why: 'Nothing to demolish here' };
  }
  function removeField(s, id) {
    const f = fieldById(s, id); if (!f) return { ok: false };
    if (f.count) sellAnimals(s, id, f.count);
    for (let k = 0; k < N * N; k++) if (s.fid[k] === id) s.fid[k] = 0;
    for (const j of s.jobs.filter(j => j.field === id)) cancelJob(s, j.id);
    s.fields = s.fields.filter(q => q !== f); return { ok: true, did: true };
  }
  function parcelState(s, p) {
    const x = p % Q, y = Math.floor(p / Q);
    if (s.owned[p]) return 'own';
    if (x >= 4 && y < 2) return 'village';
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < Q && y + b >= 0 && y + b < Q && s.owned[(y + b) * Q + x + a]) ? 'sale' : 'far';
  }
  function buyParcel(s, p) {
    const st = parcelState(s, p), c = parcelPrice(s, p);
    if (st !== 'sale') return { ok: false, why: { own: 'You already own this', village: 'The village land isn’t for sale', far: 'You can only buy plots next to your land' }[st] };
    if (s.cash < c) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Land purchases', c); s.owned[p] = c; s.stats.parcels++; return { ok: true, did: true };
  }

  // ---------- gépek és munkák ----------
  function homeOf(s) {
    const g = s.buildings.find(b => b.type === 'geppark') || s.buildings[0], d = D.BUILDINGS[g.type];
    const c = []; for (let x = g.x; x < g.x + d.w; x++) c.push([x, g.y + d.h], [x, g.y - 1]);
    for (let y = g.y; y < g.y + d.h; y++) c.push([g.x + d.w, y], [g.x - 1, y]);
    const free = ([x, y]) => inside(x, y) && !s.bid[at(x, y)] && (s.terr[at(x, y)] !== 1 || s.road[at(x, y)]);
    return c.find(q => free(q) && s.road[at(q[0], q[1])]) || c.find(free) || [g.x, g.y];
  }
  function addVehicle(s, type) { const [x, y] = homeOf(s); s.vehicles.push({ id: s.nextId++, type, x, y, a: 0, st: 'park', path: null, job: 0, cond: 1 }); }
  function buyVehicle(s, type) {
    const d = D.VEHICLES[type];
    if (s.vehicles.length >= capacity(s).veh) return { ok: false, why: 'No free space. Build another machine shed' };
    if (s.cash < d.cost) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Machines', d.cost); addVehicle(s, type); return { ok: true };
  }
  function sellVehicle(s, id) {
    const v = s.vehicles.find(q => q.id === id); if (!v) return { ok: false };
    if (v.st !== 'park') return { ok: false, why: 'It’s working, wait until it gets home' };
    earn(s, 'Machines', D.VEHICLES[v.type].cost * .55 * (.4 + .6 * v.cond)); s.vehicles = s.vehicles.filter(q => q !== v); return { ok: true };
  }
  const serviceCost = v => Math.round(D.VEHICLES[v.type].cost * .12 * (1 - v.cond));
  function service(s, id) {
    const v = s.vehicles.find(q => q.id === id), c = serviceCost(v);
    if (s.cash < c) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Machines', c); v.cond = 1; return { ok: true };
  }
  function jobCost(f, type, crop, s) { // s megadásával a trágya leszámítódik a műtrágya árából
    const a = area(f); if (type === 'fert' && s) return Math.max(0, a - s.manure) * D.JOBS.fert.cost;
    if (type === 'sow') return a * D.CROPS[crop].seed;
    if (type === 'harvest') return a * (D.JOBS.harvest.cost + (D.CROPS[f.crop]?.pick || 0));
    return a * D.JOBS[type].cost;
  }
  function addJob(s, fieldId, type, crop) {
    const f = fieldById(s, fieldId);
    if (s.jobs.some(j => j.field === fieldId && j.type === type)) return { ok: false, why: 'This job is already queued' };
    if (type === 'harvest' && !isRipe(f)) return { ok: false, why: 'Not ripe yet' };
    if (type === 'spray' && scen(s).bio) return { ok: false, why: 'Organic farms can’t use sprays' };
    s.jobs.push({ id: s.nextId++, field: fieldId, type, crop: crop || null, i: 0, veh: 0, paid: false }); return { ok: true };
  }
  function sowField(s, id, crop) {
    const f = fieldById(s, id), c = D.CROPS[crop], m = date(s).m;
    if (!c.sow.includes(m)) return { ok: false, why: '{0}: not in its sowing season now', p: ['=' + c.name] };
    if (f.crop) return { ok: false, why: 'There is still a crop on this field' };
    if (s.jobs.some(j => j.field === id && j.type === 'sow')) return { ok: false, why: 'Sowing is already queued' };
    if (!f.tilled) addJob(s, id, 'till');
    addJob(s, id, 'sow', crop); return { ok: true };
  }
  function cancelJob(s, id) {
    const j = s.jobs.find(q => q.id === id); if (!j) return;
    const v = s.vehicles.find(q => q.id === j.veh); if (v) goHome(s, v);
    const f = fieldById(s, j.field);
    if (j.paid && f && j.i === 0) { const c = j.cost ?? jobCost(f, j.type, j.crop); earn(s, j.type === 'sow' ? 'Seed' : j.type === 'harvest' ? 'Harvesting' : 'Field work', c); f.spent = Math.max(0, (f.spent || 0) - c); s.manure += j.man || 0; }
    s.jobs = s.jobs.filter(q => q !== j);
  }
  function moveJob(s, id, d) { // sorrend: egy tábla saját munkái nem előzhetik meg egymást
    const i = s.jobs.findIndex(j => j.id === id), k = i + d; if (i < 0 || !s.jobs[k] || s.jobs[k].field === s.jobs[i].field) return { ok: false }; [s.jobs[i], s.jobs[k]] = [s.jobs[k], s.jobs[i]]; return { ok: true };
  }
  function rename(s, id, name) { const f = fieldById(s, id); name = String(name).trim().replace(/\s+/g, ' ').slice(0, 24); if (f && name) f.name = name; }
  function route(s, x0, y0, x1, y1) { // Dijkstra, az úton olcsóbb haladni, sárban még inkább
    const soft = 1 / grip(s), [grass, crop, wood] = [4, 6, 9].map(c => Math.round(c * soft)); // egész költség kell: a vödrök indexe
    const cost = new Float32Array(N * N).fill(1e9), prev = new Int32Array(N * N).fill(-1), S = at(x0, y0), T = at(x1, y1);
    const buckets = [[S]]; cost[S] = 0;
    for (let c = 0; c < buckets.length; c++) for (const i of buckets[c] || []) {
      if (cost[i] !== c) continue;
      if (i === T) { const p = []; for (let k = T; k !== -1; k = prev[k]) p.push([k % N, Math.floor(k / N)]); return p.reverse(); }
      const x = i % N, y = (i - x) / N;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + a, Y = y + b; if (!inside(X, Y)) continue;
        const k = at(X, Y); if (s.bid[k] || (s.terr[k] === 1 && !s.road[k])) continue;
        const nc = c + (s.road[k] ? 2 : s.terr[k] === 2 ? wood : s.fid[k] ? crop : grass);
        if (nc < cost[k]) { cost[k] = nc; prev[k] = i; (buckets[nc] ||= []).push(k); }
      }
    }
    return null;
  }
  const tileOf = (f, i) => { const r = Math.floor(i / f.w), c = i % f.w; return [f.x + (r % 2 ? f.w - 1 - c : c), f.y + r]; };
  function goHome(s, v) {
    v.job = 0; v.hold = 0; const [hx, hy] = homeOf(s), p = route(s, Math.round(v.x), Math.round(v.y), hx, hy);
    if (p) { v.path = p; v.st = 'home'; } else { v.x = hx; v.y = hy; v.st = 'park'; v.path = null; }
  }
  const GAP = .3; // nap; ennyi szünettel indulnak el egymás után a gépek a színből, hogy ne csússzanak egymásra
  function assign(s) {
    const busy = new Set();
    for (const j of s.jobs) {
      if (busy.has(j.field)) continue; busy.add(j.field);
      if (j.veh) continue;
      const f = fieldById(s, j.field), kind = j.type === 'harvest' ? D.CROPS[f.crop].mach : 'traktor';
      j.wait = null;
      const cost = jobCost(f, j.type, j.crop, s);
      if (!j.paid && j.type === 'fert' && scen(s).bio && s.manure < area(f)) { j.wait = 'Not enough manure'; continue; }
      if (!j.paid && s.cash < cost) { j.wait = 'Not enough money'; continue; }
      const cand = s.vehicles.filter(v => !v.job && D.VEHICLES[v.type].kind === kind && v.cond > .05);
      if (!cand.length) { j.wait = s.vehicles.some(v => D.VEHICLES[v.type].kind === kind) ? 'Waiting for a free machine' : kind === 'kombajn' ? 'Needs a combine' : 'Needs a tractor'; continue; }
      cand.sort((a, b) => D.VEHICLES[b.type].rate - D.VEHICLES[a.type].rate || Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y));
      const v = cand[0], [tx, ty] = tileOf(f, j.i), p = route(s, Math.round(v.x), Math.round(v.y), tx, ty);
      if (!p) { j.wait = 'Unreachable, build a road or bridge'; continue; }
      if (!j.paid) { pay(s, j.type === 'sow' ? 'Seed' : j.type === 'harvest' ? 'Harvesting' : 'Field work', cost); j.paid = true; j.cost = cost; f.spent = (f.spent || 0) + cost; if (j.type === 'fert') { j.man = Math.min(s.manure, area(f)); s.manure -= j.man; } }
      if (v.st === 'park') { const t = Math.max(s.day, s.gate || 0); v.hold = t - s.day; s.gate = t + GAP; }
      j.veh = v.id; v.job = j.id; v.path = p; v.st = 'go';
    }
  }
  function moveTo(v, x, y, speed, t) { // visszaadja a maradék időt, vagy -1-et, ha nem ért oda
    const dx = x - v.x, dy = y - v.y, d = Math.hypot(dx, dy);
    if (d > .001) v.a = Math.atan2(dy, dx);
    if (d <= speed * t) { v.x = x; v.y = y; return t - d / speed; }
    v.x += dx / d * speed * t; v.y += dy / d * speed * t; return -1;
  }
  function stepVehicle(s, v, dt) {
    const d = D.VEHICLES[v.type]; let t = dt, guard = 400;
    if (v.hold > 0) { const w = Math.min(v.hold, t); v.hold -= w; t -= w; } // még a színben várakozik
    while (t > 1e-6 && v.st !== 'park' && guard--) {
      if (v.st === 'work') {
        const j = s.jobs.find(q => q.id === v.job); if (!j) { goHome(s, v); continue; }
        const f = fieldById(s, j.field), [x, y] = tileOf(f, j.i);
        const rate = d.rate * (s.tech.preciz ? 1.15 : 1) * (.45 + .55 * v.cond) * (s.wx.rain > 3 ? .5 : 1) * (j.type === 'harvest' && d.kind === 'traktor' ? .7 : 1);
        t = moveTo(v, x, y, rate, t); if (t < 0) return;
        j.i++; v.cond = Math.max(.05, v.cond - (s.tech.muhely ? .000225 : .00045));
        if (j.i >= area(f)) { finish(s, j, f); s.jobs = s.jobs.filter(q => q !== j); v.job = 0; assign(s); if (!v.job) goHome(s, v); }
      } else {
        const p = v.path && v.path[0];
        if (!p) { if (v.st === 'go') v.st = 'work'; else v.st = 'park'; continue; }
        t = moveTo(v, p[0], p[1], s.road[at(p[0], p[1])] ? 15 : 9 * grip(s), t); if (t < 0) return;
        v.path.shift();
      }
    }
  }
  // ---------- teherautó: az eladott áruval a faluba megy, üresen jön vissza; csak látvány, a pénz az eladáskor megjön ----------
  const LOAD = { buza: 'gabona', repce: 'gabona', kukorica: 'gabona', napraforgo: 'gabona', szoja: 'gabona' };
  function ship(s, id) { // kézi eladásonként és szállításonként egy teherautó; az automatikus eladáshoz és a raktárból kiszoruló áruhoz nem indul
    if (!Array.isArray(s.haul)) s.haul = []; s.trucks ||= [];
    s.haul.push({ load: LOAD[id] || (D.GOODS[id] || id === 'lucerna' ? 'aru' : 'lada') });
  }
  function dispatch(s) { // az induló teherautók egymás után, távolságot tartva hagyják el a gépszínt
    if (!Array.isArray(s.haul) || !s.haul.length || s.day < (s.gate || 0)) return; const h = s.haul.shift(); if (h.auto) return; const S = D.TOWN.stops, last = s.trucks.at(-1), stop = last ? (last.stop + 1) % S.length : 0;
    const [x, y] = homeOf(s), path = route(s, x, y, ...S[stop]); if (!path) return; // ha nincs járható út, a vevő maga jön érte
    s.trucks.push({ id: s.nextId++, x, y, a: path[1] ? Math.atan2(path[1][1] - y, path[1][0] - x) : 0, st: 'out', stop, load: h.load, path, t: .5 }); s.gate = s.day + GAP;
  }
  function stepTruck(s, v, t) {
    let guard = 400;
    while (t > 1e-6 && v.st !== 'done' && guard--) {
      if (v.st === 'stop') { const w = Math.min(v.t, t); v.t -= w; t -= w; if (v.t > 1e-9) return; v.path = route(s, v.x, v.y, ...homeOf(s)); v.load = ''; v.st = v.path ? 'back' : 'done'; continue; }
      const p = v.path[0]; if (!p) { v.st = v.st === 'out' ? 'stop' : 'done'; continue; }
      t = moveTo(v, p[0], p[1], s.road[at(p[0], p[1])] ? 14 : 8 * grip(s), t); if (t < 0) return; v.path.shift();
    }
  }
  const isRipe = f => !!f.crop && f.growth >= D.CROPS[f.crop].need && !(D.CROPS[f.crop].perennial && f.age < 1);
  const condOf = f => f.growth > 0 ? f.acc / f.growth : .8;
  function expected(s, f) {
    const c = D.CROPS[f.crop]; let m = condOf(f) * (1 - f.dmg);
    if (c.bee && near(s, 'mehes', f)) m *= 1.12;
    return area(f) * c.yield * m * 1.42;
  }
  function book(s, f, crop, t, v) { (f.hist ||= []).push({ y: date(s).y, crop, t: +t.toFixed(1), v: Math.round(v), c: Math.round(f.spent || 0) }); if (f.hist.length > 16) f.hist.shift(); f.spent = 0; } // a tábla eredménye: termés, értéke, költsége
  function finish(s, j, f) {
    if (j.type === 'till' && f.crop && f.growth > 3) book(s, f, f.crop, 0, 0);
    if (j.type === 'till') Object.assign(f, { crop: null, tilled: true, stubble: false, weeds: .03, growth: 0, acc: 0, dmg: 0, ripe: 0, age: 0, pests: f.pests * .4, dis: f.dis * .4 });
    else if (j.type === 'sow') { Object.assign(f, { crop: j.crop, tilled: false, stubble: false, growth: 0, acc: 0, dmg: 0, ripe: 0, age: 0 }); if (f.last === j.crop) { f.pests += .18; f.dis += .15; } s.stats.sown++; if (f.plan.length && f.plan[0] === j.crop) f.plan.push(f.plan.shift()); }
    else if (j.type === 'fert') f.nutr = clamp(f.nutr + .42);
    else if (j.type === 'weed') f.weeds *= .1;
    else if (j.type === 'spray') { f.pests *= .1; f.dis *= .12; }
    else {
      const c = D.CROPS[f.crop], id = f.crop, q = expected(s, f), got = put(s, id, q, clamp(condOf(f))); s.stats.harvested += q; book(s, f, id, q, q * price(s, id));
      const over = q - got > .5, v = (q - got) * price(s, id) * .75, at = [f.x + f.w / 2, f.y + f.h / 2]; if (over) { earn(s, 'Crop sales', v); s.stats.sold += v; }
      over ? note(s, 'warn', '{0}: harvested {1} t of {2}. {3} t didn’t fit in storage and sold at a reduced price.', [f.name, Math.round(q), '~' + c.name, Math.round(q - got)], ...at) : note(s, 'good', '{0}: harvested {1} t of {2}.', [f.name, Math.round(q), '~' + c.name], ...at);
      f.last = id; f.ripe = 0; f.dmg = 0;
      if (c.regrow) { f.growth = 0; f.acc = 0; }
      else if (c.perennial) { f.growth = 0; f.acc = 0; f.done = true; }
      else Object.assign(f, { crop: null, stubble: true, growth: 0, acc: 0 });
    }
  }

  // ---------- piac ----------
  function price(s, id, day) {
    const c = D.ITEMS[id], m = s.market[id], doy = ((day ?? s.day) % 360 + 360) % 360;
    const hv = { buza: 195, repce: 165, kukorica: 275, napraforgo: 255, szoja: 260, lucerna: 170, burgonya: 215, paprika: 230, paradicsom: 225, dinnye: 220, szolo: 265, alma: 265 }[id], S = scen(s);
    const season = hv == null ? 1 : 1 - .13 * Math.cos((doy - hv) / 360 * 2 * Math.PI);
    const extra = (S.bio ? 1.25 : 1) * (c.age ? 1 + c.age * Math.min(5, (s.age?.[id] || 0) / 360) : 1) * (D.GOODS[id] && s.lvl > 3 ? 1.1 : 1);
    return c.price * extra * m.f * season * (1 - m.glut) * (1 + Math.min(.1, s.rep * .008));
  }
  function stepMarket(s, id) { const m = s.market[id]; m.f = clamp(m.f + (1 - m.f) * .05 + (rnd(s) - .5) * .085, .6, 1.6); m.glut *= .86; }
  const volume = (s, id) => (D.ITEMS[id].vol || D.CROPS[id].yield * 260) * (s.lvl > 2 ? 2 : 1); // ennyi áru felezné meg az árat
  const cat = id => D.GOODS[id] ? 'Product sales' : 'Crop sales';
  function sell(s, id, q, auto) {
    q = Math.min(q, s.stock[id]); if (!(q > 0)) return { ok: false, why: 'Nothing to sell' };
    const m = s.market[id], vol = volume(s, id), g1 = clamp(m.glut + q / vol * .5, 0, .5);
    const p0 = price(s, id), p1 = p0 * (1 - g1) / (1 - m.glut), v = q * (p0 + p1) / 2;
    m.glut = g1; s.stock[id] -= q; if (s.stock[id] < .05) s.stock[id] = 0;
    earn(s, cat(id), v); s.stats.sold += v; if (!auto) ship(s, id); return { ok: true, v };
  }
  function offer(s) {
    const goods = Object.keys(D.GOODS).filter(i => s.stock[i] > 0 || s.made[i] || s.madeLast[i]), ids = Object.keys(D.CROPS).filter(i => i !== 'lucerna'), have = [...ids.filter(i => s.stock[i] > 5 || s.fields.some(f => f.crop === i)), ...goods];
    const id = have.length && rnd(s) < .75 ? have[Math.floor(rnd(s) * have.length)] : ids[Math.floor(rnd(s) * ids.length)], g = D.GOODS[id], size = Math.min(2, 1 + s.rep * .05);
    const q = g ? +Math.max(.1, g.lot * rr(s, .6, 1.4) * size).toFixed(1) : Math.round(D.CROPS[id].yield * rr(s, 7, 18) * size), days = Math.round(rr(s, 60, 200));
    const list = g ? ['The bakery', 'The Little Inn', 'The school kitchen', 'The growers’ co-op', 'The spa hotel'] : ['The village mill', 'The school kitchen', 'The market greengrocer', 'The fair committee', 'The growers’ co-op', 'The Little Inn'], who = id === 'gyapju' ? 'The weaving workshop' : list[Math.floor(rnd(s) * list.length)];
    s.contracts.push({ id: s.nextId++, who, crop: id, q, pay: Math.round(q * price(s, id) * rr(s, 1.18, 1.42)), due: Math.floor(s.day) + days, exp: Math.floor(s.day) + 25, on: false });
    note(s, 'info', '{0} is looking for {1} t of {2}.', ['=' + who, q, '~' + D.ITEMS[id].name]);
  }
  function deliver(s, id) {
    const c = s.contracts.find(q => q.id === id); if (!c || s.stock[c.crop] < c.q) return { ok: false, why: 'You don’t have enough stock' };
    s.stock[c.crop] -= c.q; ship(s, c.crop); earn(s, 'Orders', c.pay); s.stats.contracts++; s.contracts = s.contracts.filter(q => q !== c); fame(s, 1); return { ok: true, v: c.pay };
  }

  function autoSell(s) { // naponta kis tételekben ad el, hogy ne verje le az árat, és megáll a kért ár alatt
    for (const id in s.rules) {
      const u = s.rules[id]; if (!u.on) continue; const q = Math.min(free(s, id), Math.max(volume(s, id) * .015, .05)); if (!(q > 0) || price(s, id) < (u.min || 0)) continue;
      const r = sell(s, id, q, true); if (r.ok) { const a = s.sold[id] ||= [0, 0]; a[0] += q; a[1] += r.v; }
    }
  }

  // ---------- feldolgozás ----------
  function processAll(s) {
    const cap = capacity(s);
    for (const b of s.buildings) {
      const m = D.BUILDINGS[b.type].make; if (!m) continue; if (b.off) { b.st = 'Paused'; continue; }
      let left = m.rate * (s.tech.uzem ? 1.5 : 1) * pace(s, b), full = false; const day = left;
      for (const id of b.src ? [b.src] : m.from) {
        let q = Math.min(left, free(s, id)); if (q < .001) continue; const so = D.ITEMS[m.to].store, room = cap[so] - used(s, so) + (D.ITEMS[id].store === so ? q : 0);
        if (q * m.k > room) { q = Math.max(0, room / m.k); full = true; } if (q < .001) continue;
        s.stock[id] -= q; put(s, m.to, q * m.k, clamp((s.qual[id] ?? .8) + .04)); pay(s, 'Processing', q * m.run); left -= q; s.stats.processed += q; b.made = (b.made || 0) + q * m.k;
      }
      b.st = left < day ? 'Working' : full ? 'Storage is full' : 'Waiting for raw material';
    }
  }

  // ---------- fejlesztések, falu ----------
  function buyTech(s, id) {
    const t = D.TECH[id]; if (s.tech[id]) return { ok: false, why: 'You already have this' }; if (s.lvl < t.lvl) return { ok: false, why: 'The village has to grow first' }; if (s.cash < t.cost) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Upgrades', t.cost); s.tech[id] = Math.floor(s.day) || 1; return { ok: true };
  }
  const levelOf = rep => D.VILLAGE.reduce((a, l, i) => rep >= l.rep ? i : a, 0);
  function fame(s, d) { // a falu szintje nem csökken vissza
    s.rep = Math.max(0, s.rep + d); const l = levelOf(s.rep); while (s.lvl < l) { s.lvl++; note(s, 'goal', 'The village has grown: {0}. {1}', ['=' + D.VILLAGE[s.lvl].name, '=' + D.VILLAGE[s.lvl].perk], 38, 9); }
  }
  // A falu látható része a szint szerint; két szint között a házak száma a hírnévvel nő. Nem mentődik, így a korábbi mentésekben is működik.
  let seen = {};
  function town(s) {
    const T = D.TOWN, l = s.lvl, a = T.look[l], b = T.look[l + 1], lo = D.VILLAGE[l].rep, k = b ? clamp((s.rep - lo) / (D.VILLAGE[l + 1].rep - lo)) : 0;
    if (seen.houses === s.houses && seen.l === l && seen.k === k) return seen;
    const lies = (x, y) => T.clear.some(q => q[0] === x && q[1] === y) || T.sites.some(([, a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h) || x >= T.square[0] && y >= T.square[1] && x < T.square[0] + T.square[2] && y < T.square[1] + T.square[3];
    const free = s.houses.filter(h => h.v !== 'church' && !lies(h.x, h.y)), n = Math.round(free.length * (a.show + (b ? (b.show - a.show) * k : 0)));
    const list = free.slice(0, n).map((h, i) => ({ t: (i * 7 % 10) / 10 < a.tall ? 'e' + h.v % 3 : 'h' + h.v, x: h.x, y: h.y, w: 1, h: 1 }));
    for (const [t, x, y, w, h, from, to = 9] of T.sites) if (l >= from && l <= to) list.push({ t, x, y, w, h });
    const tiles = new Set(); for (const o of list) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) tiles.add(at(x, y));
    const [qx, qy, qw, qh, ql] = T.square;
    return seen = { houses: s.houses, l, k, list, tiles, key: l * 100 + n, square: l >= ql ? [qx, qy, qw, qh] : null, lamps: l > 3 ? T.lamps : [], paved: (x, y) => a.pave > 0 && x >= 32 && y < 16 && (a.pave > 1 || x === 36 || y === 9) };
  }
  function offerSupply(s) { // januárban: havi szállítás egy évig, rögzített áron, a tavalyi termelés arányában
    s.supply = s.supply.filter(c => c.on); if (s.lvl < 2) return; const ids = Object.keys(D.ITEMS).filter(i => i !== 'lucerna' && s.madeLast[i] > 0 && !s.supply.some(c => c.crop === i)); let n = 0;
    while (ids.length && n < 3 && s.supply.length < 5) {
      const id = ids.splice(Math.floor(rnd(s) * ids.length), 1)[0], raw = s.madeLast[id] * rr(s, .25, .45) / 12, q = raw >= 3 ? Math.round(raw) : +raw.toFixed(raw < .1 ? 2 : 1); if (q <= 0) continue; const m = s.market[id];
      s.supply.push({ id: s.nextId++, who: ['The supermarket', 'The hospital kitchen', 'The canning factory', 'The hotel chain'][n], crop: id, q, price: price(s, id) / m.f / (1 - m.glut) * rr(s, 1.08, 1.2), left: 12, miss: 0, on: false, exp: Math.floor(s.day) + 45 }); n++;
    }
    if (n) note(s, 'info', 'Shops are offering yearly supply contracts. See the Village panel.');
  }
  function monthlySupply(s) {
    for (const c of [...s.supply]) {
      if (!c.on) { if (s.day > c.exp) s.supply = s.supply.filter(k => k !== c); continue; }
      const it = '~' + D.ITEMS[c.crop].name;
      if (s.stock[c.crop] >= c.q - 1e-6) { s.stock[c.crop] = Math.max(0, s.stock[c.crop] - c.q); ship(s, c.crop); earn(s, 'Supply contracts', c.q * c.price); s.stats.sold += c.q * c.price; }
      else { const v = c.q * c.price * .2; c.miss++; pay(s, 'Supply contracts', v); note(s, 'bad', '{0}: not enough {1} for this month’s delivery, you paid a {2} penalty.', ['=' + c.who, it, { usd: v }]); if (c.miss > 2) { s.supply = s.supply.filter(k => k !== c); fame(s, -3); note(s, 'bad', '{0} cancelled the contract for {1}.', ['=' + c.who, it]); continue; } }
      if (--c.left <= 0) { s.supply = s.supply.filter(k => k !== c); s.stats.supply++; note(s, 'goal', '{0}: a full year of {1} delivered. Your reputation has grown.', ['=' + c.who, it]); fame(s, 3); }
    }
  }
  const fairScore = (s, id) => Math.round(clamp((s.qual[id] ?? .8) - (s.fair.won === id ? .1 : 0) + (D.ITEMS[id].age ? Math.min(.12, (s.age[id] || 0) / 360 * .04) : 0)) * 100);
  function fair(s) { // augusztus 20-i terményverseny
    if (s.lvl < 1) return; const id = s.fair.entry; s.fair.entry = null; if (!id || !(s.stock[id] > 0)) { s.fair.last = null; note(s, 'info', 'The Harvest Fair was held without your produce this year.', [], 38, 9); return; }
    const me = fairScore(s, id), riv = ['Kovács', 'Szabó', 'Tóth'].map(n => ({ n, v: Math.round(rr(s, 62, 90) + s.lvl) })), place = 1 + riv.filter(q => q.v > me).length, prize = [0, D.kft(4000), D.kft(2000), D.kft(800), 0][place], it = '~' + D.ITEMS[id].name;
    s.fair.last = { y: date(s).y, id, me, place, riv: riv.sort((a, b) => b.v - a.v) };
    if (place < 4) { earn(s, 'Rewards', prize); s.stats.prizes++; if (place === 1) s.fair.won = id; note(s, 'goal', 'Harvest Fair: your {0} came in at number {1} with {2} points. Prize: {3}.', [it, place, me, { usd: prize }], 38, 9); fame(s, 4 - place); }
    else note(s, 'info', 'Harvest Fair: your {0} got {1} points and came last. Better tended crops score higher.', [it, me], 38, 9);
  }

  // ---------- állatok, hitel ----------
  const herdCap = f => f.animal ? area(f) * D.ANIMALS[f.animal].dens : 0;
  function buyAnimals(s, id, kind, n) {
    const f = fieldById(s, id), a = D.ANIMALS[kind];
    if (f.count && f.animal !== kind) return { ok: false, why: 'A pasture can hold only one kind of animal' };
    f.animal = kind; n = Math.min(n, herdCap(f) - f.count);
    if (n <= 0) return { ok: false, why: 'The pasture is full' };
    if (s.cash < n * a.cost) return { ok: false, why: 'You can’t afford this' };
    pay(s, 'Livestock', n * a.cost); f.count += n; return { ok: true };
  }
  function sellAnimals(s, id, n) {
    const f = fieldById(s, id); n = Math.min(n, f.count); if (!n) return { ok: false, why: 'Nothing to sell' };
    earn(s, 'Livestock', n * D.ANIMALS[f.animal].cost * .8 * (.4 + .6 * f.health)); f.count -= n; if (!f.count) f.animal = null; return { ok: true };
  }
  function borrow(s, v) { if (s.debt + v > creditLimit(s)) return { ok: false, why: 'You’ve reached your credit limit' }; s.debt += v; s.cash += v; return { ok: true }; }
  function repay(s, v) { v = Math.min(v, s.debt, Math.max(0, s.cash)); if (v <= 0) return { ok: false, why: 'Nothing to repay' }; s.debt -= v; s.cash -= v; return { ok: true }; }

  // ---------- időjárás és csapások ----------
  function genWeather(s, day) {
    const M = D.MAPS[s.map], doy = Math.floor(day) % 360, m = Math.floor(doy / 30), k = doy % 30 / 30 - .5, T = D.TEMPS;
    const base = k < 0 ? T[m] * (1 + k) + T[(m + 11) % 12] * -k : T[m] * (1 - k) + T[(m + 1) % 12] * k;
    s.tn = s.tn * .78 + (rnd(s) - .5) * 5.5; s.wet = clamp(s.wet * .97 + (rnd(s) - .5) * .32, -1, 1);
    let temp = base + s.tn + (m > 3 && m < 9 ? scen(s).heat || 0 : 0), rain = 0, kind = rnd(s) < .35 + s.wet * .2 ? 'cloud' : 'sun';
    if (rnd(s) < .27 + M.rain + (scen(s).rain || 0) + s.wet * .2) { rain = 1 + rnd(s) * rnd(s) * 24; kind = temp < 1 ? 'snow' : 'rain'; temp -= 1.5; if (temp > 17 && rnd(s) < .24) { kind = 'storm'; rain += 6; } }
    return { temp: +temp.toFixed(1), rain: +rain.toFixed(1), kind };
  }
  function hurt(s, f, d, why) {
    if (f.kind !== 'arable' || !f.crop || f.growth < 3) return;
    const c = D.CROPS[f.crop], lost = (1 - f.dmg) * d, frost = why.startsWith('frost');
    if (!f.dmg) f.frost = f.frostPay = 0;
    f.dmg = clamp(f.dmg + lost);
    let v = s.insured ? area(f) * c.yield * c.price * lost * .6 * clamp(f.growth / c.need) : 0, sum = lost; if (v) earn(s, 'Insurance', v);
    // a kis fagykárok összegyűlnek, és csak a határt elérve szólnak: meteorológiai állomással 10%, nélküle 1%
    if (frost) {
      sum = f.frost = (f.frost || 0) + lost; v = f.frostPay = (f.frostPay || 0) + v;
      if (Math.round(sum * 100) < (s.buildings.some(b => b.type === 'allomas') ? 10 : 1)) return;
      f.frost = f.frostPay = 0;
    }
    let t = '{0}: {1}, {2}% of the crop was lost.'; const p = [f.name, '=' + why, Math.round(sum * 100)];
    if (v) { t += ' Insurance pays {3}.'; p.push({ usd: v }); }
    note(s, 'bad', t, p, f.x + f.w / 2, f.y + f.h / 2);
  }
  function disasters(s, q) {
    const w = s.wx, soft = s.buildings.some(b => b.type === 'allomas') ? .7 : 1, fs = s.fields.filter(f => f.crop);
    if (w.kind === 'storm' && fs.length && rnd(s) < .16) {
      const f = fs[Math.floor(rnd(s) * fs.length)], cx = f.x + f.w / 2, cy = f.y + f.h / 2;
      s.fx.push({ type: 'hail', x: cx, y: cy, t: 2 });
      for (const g of fs) if (Math.hypot(g.x + g.w / 2 - cx, g.y + g.h / 2 - cy) < 6) hurt(s, g, rr(s, .12, .4) * soft * (s.tech.halo ? .35 : 1), 'hailstorm');
    }
    if (w.kind === 'storm' && rnd(s) < .02 && !s.fx.some(e => e.type === 'twister')) { s.fx.push({ type: 'twister', x: rr(s, 4, 20), y: 2, vx: rr(s, -.4, 1.1), vy: 3.4, t: 14, hit: [] }); note(s, 'bad', 'A tornado is heading this way!', [], 14, 8); }
    if (w.temp > 24 && s.wet < -.25 && rnd(s) < .012) { const r = fs.filter(f => ['buza', 'repce', 'kukorica', 'napraforgo'].includes(f.crop) && f.growth > 70); if (r.length) { const f = r[Math.floor(rnd(s) * r.length)]; s.fx.push({ type: 'fire', x: f.x + f.w / 2, y: f.y + f.h / 2, t: 3 }); hurt(s, f, rr(s, .25, .6), 'a fire broke out'); } }
    if (s.wet > .55 && w.rain > 12 && rnd(s) < .25) for (const f of fs) { let wet = false; for (let y = f.y - 2; y < f.y + f.h + 2; y++) for (let x = f.x - 2; x < f.x + f.w + 2; x++) if (inside(x, y) && s.terr[at(x, y)] === 1) wet = true; if (wet) { f.water = 1; hurt(s, f, rr(s, .08, .25), 'flooded'); } }
    if (q.m > 3 && q.m < 9 && fs.length && rnd(s) < .004) { const f = fs[Math.floor(rnd(s) * fs.length)]; f.pests = clamp(f.pests + .5); note(s, 'warn', '{0}: voles are spreading, spraying is a good idea.', [f.name], f.x + f.w / 2, f.y + f.h / 2); }
  }
  function stepFx(s, dt) {
    for (const e of s.fx) {
      e.t -= dt;
      if (e.type === 'twister') {
        e.x += (e.vx + Math.sin(e.t * 1.7) * 1.2) * dt; e.y += e.vy * dt;
        const x = Math.floor(e.x), y = Math.floor(e.y); if (!inside(x, y)) { e.t = 0; continue; }
        const i = at(x, y), id = s.fid[i] || s.bid[i];
        if (s.terr[i] === 2) s.terr[i] = 0;
        if (id > 0 && !e.hit.includes(id)) {
          e.hit.push(id); const f = fieldById(s, id), b = bldById(s, id);
          if (f) hurt(s, f, rr(s, .3, .7), 'hit by a tornado');
          if (b) { const c = Math.round((400 + D.BUILDINGS[b.type].cost * .2) * (s.insured ? .4 : 1)); pay(s, 'Damage', c); note(s, 'bad', '{0}: storm damage, repairs cost {1}.', ['=' + D.BUILDINGS[b.type].name, { usd: c }], x, y); }
        }
      }
    }
    s.fx = s.fx.filter(e => e.t > 0);
  }

  // ---------- napi és havi lépés ----------
  function growRate(c, T) { return clamp((T - c.base) / (c.opt - c.base)) * (T > 33 ? .7 : 1); }
  function dayField(s, f, q) {
    const w = s.wx, sand = D.MAPS[s.map].sand, T = w.temp, c = f.crop && D.CROPS[f.crop];
    f.water = clamp(f.water + w.rain * .012 - (.004 + .0010 * Math.max(0, T) * (1 + sand * .35)) - (c ? c.water * (s.tech.mag ? .004 : .006) : 0));
    if (f.irr) { if (!near(s, 'viztorony', f)) f.irr = false; else { const tgt = c ? c.water : .4; if (f.water < tgt) { const d = Math.min(s.tech.csepp ? .09 : .06, tgt - f.water), v = area(f) * d * (s.tech.csepp ? 5.4 : 9); f.water += d; f.spent = (f.spent || 0) + v; pay(s, 'Irrigation', v); } } }
    if (T > 6) f.weeds = clamp(f.weeds + (.0035 + .006 * f.weeds) * (c && f.growth > c.need * .5 ? .5 : 1) * (f.tilled ? .6 : 1));
    if (!c) { f.nutr = clamp(f.nutr + .0006, 0, 1); return; }
    if (T > 10) { f.pests = clamp(f.pests + .0012 + f.pests * .014 * rnd(s)); f.dis = clamp(f.dis + (f.water > .7 ? .006 : -.002) + f.dis * .01 * rnd(s)); }
    const lim = c.frost - (s.tech.mag ? 3 : 0); if (T < lim && f.growth > 1) hurt(s, f, clamp((lim - T) * .07, .05, .5), 'frost damage');
    if (c.perennial) {
      if (q.doy === 60) { f.growth = 0; f.acc = 0; f.dmg = 0; f.ripe = 0; f.done = false; if (s.day - (f.born ??= s.day) > 200) f.age++; }
      f.born ??= s.day;
      if (f.done || q.m < 2 || q.m > 10) return;
      if (f.crop === 'alma' && q.m === 3 && T < (s.tech.mag ? -1.5 : 1.5)) hurt(s, f, .15, 'frost during blossom');
    } else f.born = undefined;
    if (f.growth >= c.need) {
      if (isRipe(f) && f.ripe++ === 0) note(s, 'good', '{0}: {1} ready to harvest!', [f.name, '~' + c.name], f.x + f.w / 2, f.y + f.h / 2);
      if (f.ripe > 35) { f.dmg = clamp(f.dmg + .015); if (f.dmg > .92 && !c.perennial && !c.regrow) { note(s, 'bad', '{0}: the unharvested {1} spoiled.', [f.name, '~' + c.name], f.x, f.y); book(s, f, f.crop, 0, 0); for (const j of s.jobs.filter(j => j.field === f.id)) cancelJob(s, j.id); Object.assign(f, { crop: null, stubble: true, growth: 0, acc: 0, dmg: 0, ripe: 0 }); } }
      return;
    }
    const r = growRate(c, T); if (!r) return;
    f.nutr = clamp(f.nutr - c.n * r / c.need * (s.tech.preciz && c.n > 0 ? .75 : 1));
    f.acc += r * health(f); f.growth += r;
  }
  function health(f) {
    const c = D.CROPS[f.crop];
    const off = f.water - c.water, water = off < 0 ? 1 - clamp(-off - .12) * 1.7 : 1 - clamp(off - .28) * .8, food = .5 + .5 * Math.min(1, f.nutr / .4);
    return clamp(water, .1) * food * (1 - .6 * f.weeds) * (1 - .6 * f.pests) * (1 - .6 * f.dis) * (.78 + .32 * f.fert);
  }
  function autopilot(s, f, q) {
    const bio = scen(s).bio, food = !bio || s.manure >= area(f);
    if (s.jobs.some(j => j.field === f.id)) return;
    if (f.auto.harvest && isRipe(f)) return void addJob(s, f.id, 'harvest');
    if (f.auto.care && f.crop && !isRipe(f)) {
      if (f.weeds > .35) return void addJob(s, f.id, 'weed');
      if (!bio && Math.max(f.pests, f.dis) > .32) return void addJob(s, f.id, 'spray');
      if (f.nutr < .3 && food) return void addJob(s, f.id, 'fert');
    }
    if (f.auto.sow && !f.crop && f.plan.length) {
      const c = D.CROPS[f.plan[0]]; if (c.sow.includes(q.m) && !(c.sow[c.sow.length - 1] === q.m && q.d > 22)) { if (f.nutr < .4 && f.auto.care && food) addJob(s, f.id, 'fert'); sowField(s, f.id, f.plan[0]); }
    }
  }
  function dayStep(s) {
    const q = date(s);
    s.fc.push(genWeather(s, s.day + 8)); s.wx = s.fc.shift(); stepMud(s);
    for (const f of [...s.fields]) if (f.kind === 'arable') { dayField(s, f, q); autopilot(s, f, q); } else if (f.count) dayHerd(s, f, q);
    processAll(s);
    const cold = s.buildings.some(b => b.type === 'huto') ? 1 : 0; for (const id in s.stock) if (s.stock[id] > 0) { const c = D.ITEMS[id]; s.stock[id] *= c.spoil ? c.spoil[cold] : c.store === 'cool' ? [.994, .9992][cold] : 1; if (c.age) s.age[id] = (s.age[id] || 0) + 1; }
    autoSell(s);
    if (s.autoServ) for (const v of s.vehicles) if (v.st === 'park' && v.cond < .5 && s.cash > serviceCost(v) * 2) service(s, v.id);
    disasters(s, q);
    if (Math.floor(s.day) % 7 === 0) for (const id in s.market) { stepMarket(s, id); const h = s.market[id].hist; h.push(+price(s, id).toFixed(1)); if (h.length > 104) h.shift(); }
    if (rnd(s) < .022 && s.contracts.length < 4) offer(s);
    if (q.m === 6 && q.d === 25 && s.lvl > 0) note(s, 'info', 'The Harvest Fair is on August 20. Enter your best produce in the Village panel.', [], 38, 9);
    if (q.m === 7 && q.d === 20) fair(s);
    for (const c of [...s.contracts]) {
      if (!c.on && s.day > c.exp) s.contracts = s.contracts.filter(k => k !== c);
      else if (c.on && s.day > c.due) { s.contracts = s.contracts.filter(k => k !== c); const v = Math.round(c.pay * .15); pay(s, 'Orders', v); fame(s, -1); note(s, 'bad', '{0}: deadline missed, you paid a {1} penalty.', ['=' + c.who, { usd: v }]); }
    }
    if (q.d === 1) month(s, q);
    const g = goalOf(s);
    if (g && g.f(s) >= 1) { s.done[g.id] = 1; if (g.r) earn(s, 'Rewards', g.r); note(s, 'goal', g.r ? 'Goal complete: {0}. Reward: {1}.' : 'Goal complete: {0}.', ['=' + g.t, { usd: g.r }]); }
    const S = scen(s);
    if (S.f && !s.result) { const won = S.f(s) >= 1; if (won || s.day >= S.years * 360) { s.result = { won, day: Math.floor(s.day) }; note(s, won ? 'goal' : 'bad', won ? 'Scenario complete: {0}.' : 'Time is up: {0}.', ['=' + S.name]); } }
  }
  const goalOf = s => D.GOALS.find(g => !s.done[g.id]);
  function dayHerd(s, f, q) {
    const a = D.ANIMALS[f.animal], graze = q.m > 2 && q.m < 10 ? .55 : 0; let need = f.count * a.feed / 30 * (1 - graze);
    for (const id of ['lucerna', 'kukorica']) { const u = Math.min(need, Math.max(0, s.stock[id] - sample(s, id))); s.stock[id] -= u; need -= u; }
    if (need > 1e-6) pay(s, 'Feed', need * 74);
    const cold = s.wx.temp < 2 && !near(s, 'istallo', f);
    f.health = clamp(f.health + (cold ? -.012 : .006), .1);
    for (const id in a.out) { const t = f.count * a.out[id] / 30 * f.health, p = put(s, id, t, .52 + .34 * f.health); if (t > p + 1e-9) { const v = (t - p) * price(s, id) * .75; earn(s, 'Product sales', v); s.stats.sold += v; } }
    s.manure = Math.max(s.manure, Math.min(capacity(s).manure, s.manure + f.count * a.manure / 30));
  }
  function month(s, q) {
    let up = 90; for (const b of s.buildings) up += D.BUILDINGS[b.type].up; pay(s, 'Upkeep', up);
    let g = 0; for (const v of s.vehicles) { g += D.VEHICLES[v.type].up; if (v.cond < .3) note(s, 'warn', '{0}: slow and worn, send it for service.', ['=' + D.VEHICLES[v.type].name]); } if (g) pay(s, 'Machines', g);
    if (s.debt) pay(s, 'Interest', s.debt * .09 / 12);
    if (s.insured) pay(s, 'Insurance', s.fields.filter(f => f.kind === 'arable').reduce((a, f) => a + area(f), 0) * 1.6);
    const bees = s.buildings.filter(b => b.type === 'mehes').length; if (bees && q.m > 4 && q.m < 9) earn(s, 'Honey', bees * 85);
    for (const f of s.fields) if (f.count) {
      const a = D.ANIMALS[f.animal];
      if (f.health > .6) { let n = Math.floor(f.count * a.breed + rnd(s)); n = Math.min(n, herdCap(f) - f.count); if (f.count > 1 && n > 0) f.count += n; }
      else if (f.health < .3) { const n = Math.ceil(f.count * .1); f.count -= n; note(s, 'bad', n === 1 ? '{0}: {1} animal died in the cold. Build a barn.' : '{0}: {1} animals died in the cold. Build a barn.', [f.name, n], f.x, f.y); if (!f.count) f.animal = null; }
    }
    if (q.m === 0) { s.madeLast = s.made; s.made = {}; offerSupply(s); }
    monthlySupply(s);
    const so = Object.values(s.sold); if (so.length) { note(s, 'info', 'Sold automatically last month: {0} t for {1}.', [+so.reduce((a, v) => a + v[0], 0).toFixed(1), { usd: so.reduce((a, v) => a + v[1], 0) }], undefined, undefined, true); s.sold = {}; }
    s.books.push({ day: s.day, cash: Math.round(s.cash), worth: Math.round(worth(s)), cats: s.ledger }); if (s.books.length > 60) s.books.shift();
    s.ledger = {};
    if (s.cash < 0) { s.negMonths++; if (s.negMonths >= 6 && s.debt >= creditLimit(s) - 500) { s.over = true; note(s, 'bad', 'The bank foreclosed on the farm.'); } else note(s, 'warn', 'You’re in the red! Sell crops or take out a loan.'); } else s.negMonths = 0;
  }
  function step(s, dt) { // dt napban
    if (s.over) return;
    while (dt > 0) {
      const next = Math.floor(s.day) + 1, h = Math.min(dt, next - s.day);
      for (const v of s.vehicles) stepVehicle(s, v, h);
      if (s.trucks?.length) { for (const v of s.trucks) stepTruck(s, v, h); s.trucks = s.trucks.filter(v => v.st !== 'done'); }
      if (s.fx.length) stepFx(s, h);
      s.day += h; dt -= h;
      if (next - s.day < 1e-7) { s.day = next; dayStep(s); }
      assign(s); dispatch(s);
    }
  }
  root.Sim = { newGame, step, date, dateStr, at, inside, area, clamp, owns, parcelOf, parcelState, parcelPrice, buyParcel, fieldById, bldById, near, capacity, used, worth, creditLimit,
    canField, makeField, removeField, canBuild, build, setRoad, plantTree, demolish, buyVehicle, sellVehicle, service, serviceCost, addJob, sowField, cancelJob, jobCost, isRipe, expected, condOf, health, route, tileOf,
    price, sell, deliver, reserved, buyTech, goalOf, scen, fairScore, levelOf, town, extras, openMarket, moveJob, rename, buyAnimals, sellAnimals, herdCap, borrow, repay, homeOf, linked, touches, grip };
  if (typeof module !== 'undefined') module.exports = root.Sim;
})(globalThis);
