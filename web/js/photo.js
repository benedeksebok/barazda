// Előre renderelt, valósághű képek (web/gfx): táj, épületek, növények, állatok, gépek. A grafika/render.py és elok.py készíti őket.
// A régi, kódból rajzolt grafika a render.js-ben megmaradt: ha az ON értéke false, vagy hiányzik egy kép, az látszik.
(function (root) {
  const ON = true;
  const D = root.D, Sim = root.Sim, N = D.N, CW = 512, CH = 256, PAD = 16, DENS = 3;
  const P = { on: ON, state: ON ? 'load' : 'off' };
  const iso = (x, y) => [(x - y) * 32, (x + y) * 16];
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mk = (w, h, o) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', o)]; };

  // --- képek: név → [horgony x, y, szélesség, magasság] játékegységben ---
  const DEF = { haz: [78, 66, 160, 136], geppark: [78, 58, 192, 146], silo: [36, 72, 72, 108], huto: [78, 54, 160, 124], viztorony: [40, 78, 80, 114], istallo: [78, 62, 160, 132], mehes: [38, 22, 76, 58], allomas: [38, 56, 80, 92], church: [38, 76, 80, 112], malom: [78, 92, 160, 164], olajuto: [78, 66, 160, 136], pince: [46, 44, 128, 100], sajtmuhely: [78, 66, 160, 136], hid_x: [54, 24, 108, 68], hid_y: [54, 24, 108, 68], nad: [20, 18, 40, 26] };
  for (const k of ['virag0', 'virag1', 'virag2', 'bokor']) DEF[k] = [30, 16, 60, 32];
  for (let v = 0; v < 6; v++) { DEF['h' + v] = [36, 44, 72, 80]; DEF['h' + v + '_a'] = [36, 70, 130, 106]; DEF['h' + v + '_ho'] = DEF['h' + v]; }
  for (const k of ['haz', 'geppark', 'silo', 'huto', 'viztorony', 'istallo', 'mehes', 'allomas', 'church', 'malom', 'olajuto', 'pince', 'sajtmuhely']) { const [a, b, w, h] = DEF[k]; DEF[k + '_a'] = [a, b + 40, w + 110, h + 40]; DEF[k + '_ho'] = DEF[k]; }
  // a falu szintjeihez tartozó épületek (grafika/falu.py)
  const TOWN = { haranglab: [36, 60, 72, 96], vasar: [78, 46, 160, 116], raktar: [78, 56, 160, 126], iskola: [78, 56, 160, 126], uzletek: [78, 56, 160, 126], csarnok: [78, 56, 192, 144], stand: [36, 32, 72, 68], varoshaza: [78, 92, 160, 164], sajatbolt: [36, 60, 72, 96], kut: [36, 30, 72, 66], lampa: [10, 36, 20, 42], e0: [36, 60, 72, 96], e1: [36, 60, 72, 96], e2: [36, 60, 72, 96] };
  for (const [k, [a, b, w, h]] of Object.entries(TOWN)) { DEF[k] = DEF[k + '_ho'] = [a, b, w, h]; DEF[k + '_a'] = [a, b + 40, w + 110, h + 40]; }
  const TREE = [48, 92, 96, 100], TS = [30, 86, 150, 100], SEASON = ['tavasz', 'nyar', 'osz', 'tel'];
  for (const v of [0, 1]) { DEF[`fenyo${v}`] = DEF[`fenyo${v}_ho`] = TREE; DEF[`fenyo${v}_a`] = TS; }
  for (const t of ['lomb0', 'lomb1', 'lomb2', 'nyir0', 'nyir1']) { for (const s of SEASON) DEF[`${t}_${s}`] = TREE; for (const s of ['nyar', 'tel']) DEF[`${t}_${s}_a`] = TS; }
  // képlapok: név → [horgony x, y, cella szélesség, magasság, oszlopok, sorok]
  const SHEET = { a_tehen: [22, 28, 60, 42, 10, 4], a_juh: [16, 20, 46, 30, 10, 4], a_malac: [17, 18, 44, 28, 10, 4], a_tyuk: [12, 15, 34, 24, 10, 4], g_traktor1: [33, 44, 96, 62, 12, 4], g_traktor2: [40, 53, 114, 76, 12, 4], g_kombajn1: [56, 54, 140, 86, 12, 4], g_kombajn2: [68, 65, 168, 106, 12, 4], g_kombajn1_ut: [56, 54, 140, 86, 12, 4], g_kombajn2_ut: [68, 65, 168, 106, 12, 4], m_till: [24, 24, 64, 38, 8, 2], m_weed: [32, 26, 76, 46, 8, 2], m_sow: [28, 32, 76, 50, 8, 2], m_spray: [46, 40, 116, 66, 8, 2] };
  for (const k of ['g_teher', 'g_teher_gabona', 'g_teher_lada', 'g_teher_aru']) SHEET[k] = [36, 42, 122, 66, 12, 4];
  for (let i = 0; i < 4; i++) SHEET['a_ember' + i] = [8, 16, 24, 22, 10, 4];
  const CARGO = ['burgonya', 'paprika', 'paradicsom', 'dinnye', 'szolo', 'alma', 'lucerna'], CROP = Object.keys(D.CROPS);
  for (const k of ['fert', ...CARGO]) SHEET['m_' + k] = [28, 36, 82, 56, 8, 2];
  for (const k of CROP) SHEET['n_' + k] = [40, 50, 80, 88, 6, 2];
  Object.assign(DEF, { karo: [6, 14, 16, 18], kerites_x: [6, 14, 44, 34], kerites_y: [38, 14, 44, 34] });
  const TEX = ['fu_tavasz', 'fu_nyar', 'fu_osz', 'fu_tel', 'fold_raw', 'fold_till', 'fold_crop', 'fold_stub', 'ut', 'ko', 'viz', 'jeg', 'ho'];
  const spr = {}, tex = {}, pats = new Map();

  const mips = (im, w, h) => { const out = [im]; for (let i = 0; i < 2; i++) { const p = out[i], [c, k] = mk(Math.ceil(w / 2 ** (i + 1)), Math.ceil(h / 2 ** (i + 1))); k.imageSmoothingQuality = 'high'; k.drawImage(p, 0, 0, c.width, c.height); out.push(c); } return out; };
  const get = n => new Promise((ok, no) => { const im = new Image(); im.onload = () => im.decode().then(() => ok(im), no); im.onerror = () => no(new Error('gfx/' + n)); im.src = `gfx/${n}.webp`; });
  if (ON) Promise.all([...Object.entries(DEF).map(async ([n, [ox, oy, w, h]]) => { const im = await get(n), [c, k] = mk(im.naturalWidth, im.naturalHeight); k.drawImage(im, 0, 0); spr[n] = { m: mips(c, c.width, c.height), d: c.width / w, w, h, ox, oy }; }), ...Object.entries(SHEET).map(async ([n, [ox, oy, w, h, cols, rows]]) => { const im = await get(n), [c, k] = mk(im.naturalWidth, im.naturalHeight); k.drawImage(im, 0, 0); spr[n] = { m: mips(c, c.width, c.height), d: c.width / (w * cols), w, h, ox, oy, cols, rows }; }), ...TEX.map(async n => { const im = await get(n), [c, k] = mk(im.naturalWidth, im.naturalHeight); k.drawImage(im, 0, 0); tex[n] = c; })])
    .then(() => { P.state = 'ok'; }, e => { console.warn('Barázda: hiányzó kép, a régi grafika látszik.', e.message); P.state = 'off'; });
  P.sprite = n => P.state === 'ok' ? spr[n] : null;
  // a képernyőn látszó méretnek megfelelő felbontás kiválasztása (kicsinyítve ne vibráljon)
  P.draw = (g, s, x, y, px, k = 1) => { const r = s.d / (px * k), i = r > 3.2 ? 2 : r > 1.6 ? 1 : 0; g.drawImage(s.m[i], x - s.ox * k, y - s.oy * k, s.w * k, s.h * k); };

  P.cell = (g, s, i, x, y, px, k = 1) => { const r = s.d / (px * k), l = r > 3.2 ? 2 : r > 1.6 ? 1 : 0, m = s.m[l], q = m.width / (s.w * s.cols), e = l ? .5 : 0; g.drawImage(m, (i % s.cols) * s.w * q + e, Math.floor(i / s.cols) * s.h * q + e, s.w * q - 2 * e, s.h * q - 2 * e, x - s.ox * k, y - s.oy * k, s.w * k, s.h * k); };
  const dir = (a, n) => ((Math.round(a / (2 * Math.PI) * n) % n) + n) % n;
  P.crop = (g, id, stage, v, x, y, px) => P.cell(g, spr['n_' + id], v * 6 + stage, x, y, px);
  P.animal = (g, kind, a, frame, x, y, px) => P.cell(g, spr['a_' + kind], dir(a, 8) * 5 + frame, x, y, px);
  // jármű: a munkagép a traktor mögött, a haladási iránytól függően alatta vagy fölötte
  const HITCH = { till: .72, weed: .72, sow: .72, spray: .9 };
  P.vehicle = (g, type, a, roll, cx, cy, k, bob, imp, px, mist) => {
    const d = dir(a, 16), q = d / 16 * 2 * Math.PI, ph = ((Math.floor(roll) % 3) + 3) % 3, name = imp && 'm_' + imp, draw = () => { if (!name || !spr[name]) return; const o = (HITCH[imp] || .94) * k + (k > 1 ? .06 : 0), [x, y] = iso(cx - Math.cos(q) * o, cy - Math.sin(q) * o); const e = k > 1 ? 1.1 : 1; P.cell(g, spr[name], d, x, y, px, e); if (mist) for (let i = 0; i < 18; i++) { const v = (-.82 + i * .0965) * e, b = o + .315 * e; mist(...iso(cx - Math.cos(q) * b - Math.sin(q) * v, cy - Math.sin(q) * b + Math.cos(q) * v), i, e); } };
    const front = Math.cos(q) + Math.sin(q) >= -.01, [x, y] = iso(cx, cy); if (front) draw(); P.cell(g, spr['g_' + type], d * 3 + ph, x, y - bob, px); if (!front) draw();
  };
  P.icon = id => P.state === 'ok' && D.ITEMS[id] ? `gfx/icon_${id}.webp` : null;

  // --- évszakok ---
  const GRASS = [['tel'], ['tel'], ['tel', 'tavasz', .55], ['tavasz'], ['tavasz'], ['nyar', 'tavasz', .4], ['nyar'], ['nyar'], ['nyar', 'osz', .45], ['osz'], ['osz', 'tel', .35], ['tel', 'osz', .35]];
  const leafSeason = m => m < 2 || m > 10 ? 'tel' : m < 4 ? 'tavasz' : m > 8 ? 'osz' : 'nyar';
  P.tree = (x, y, h, m, snowy) => { const u = hash(x * 3 + 1, y * 5 + 2); return h < .3 ? `fenyo${u < .5 ? 0 : 1}${snowy ? '_ho' : ''}` : h < .75 ? `lomb${Math.floor(u * 3)}_${leafSeason(m)}` : `nyir${u < .5 ? 0 : 1}_${leafSeason(m)}`; };
  P.treeAt = (x, y) => { const [a, b] = iso(x + .5, y + .5); return [a + (hash(y, x) - .5) * 14, b + 1 + (hash(y + 7, x + 3) - .5) * 5, .8 + hash(x + 11, y + 4) * .24]; };
  const treeShadow = n => /^fenyo/.test(n) ? n.slice(0, 6) + '_a' : /_tel$/.test(n) ? n + '_a' : n.split('_')[0] + '_nyar_a';

  // --- talajrétegek ---
  const NS = 128, noise = new Float32Array(NS * NS); // lágy, ismétlődő zaj a természetes szélekhez
  for (const [q, a] of [[8, .5], [16, .3], [32, .2]]) for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const u = x / NS * q, v = y / NS * q, i = Math.floor(u), j = Math.floor(v), f = t => t * t * (3 - 2 * t), s = f(u - i), t = f(v - j), H = (a, b) => hash((a % q) + q * 100, (b % q) + q * 50); noise[y * NS + x] += a * ((H(i, j) * (1 - s) + H(i + 1, j) * s) * (1 - t) + (H(i, j + 1) * (1 - s) + H(i + 1, j + 1) * s) * t); }
  const mw = CW + 2 * PAD, mh = CH + 2 * PAD, [shape, sk] = mk(mw, mh, { willReadFrequently: true }), [soft, fk] = mk(mw, mh, { willReadFrequently: true }), masks = new Map();
  let layer, lk;
  function pattern(k, n) { let p = pats.get(n); if (!p) { p = k.createPattern(tex[n], 'repeat'); p.setTransform(new DOMMatrix().scale(1 / DENS)); pats.set(n, p); } return p; }
  function mask(id, ox, oy, blur, thr, paint) { // alakzat → elmosás → küszöb zajjal: szabálytalan, puha szél
    sk.setTransform(1, 0, 0, 1, 0, 0); sk.globalCompositeOperation = 'source-over'; sk.clearRect(0, 0, mw, mh); sk.setTransform(1, 0, 0, 1, PAD - ox, PAD - oy); sk.fillStyle = sk.strokeStyle = '#000'; paint(sk);
    fk.clearRect(0, 0, mw, mh); fk.filter = `blur(${blur}px)`; fk.drawImage(shape, 0, 0); fk.filter = 'none';
    const src = fk.getImageData(0, 0, mw, mh).data;
    return thr.map(([lo, hi, amp, top = 1], q) => {
      const key = id + q; let m = masks.get(key); if (!m) masks.set(key, m = mk(mw, mh)); const im = m[1].createImageData(mw, mh), d = im.data;
      for (let y = 0, i = 3; y < mh; y++) { const ny = ((y - PAD + oy) & (NS - 1)) * NS; for (let x = 0; x < mw; x++, i += 4) { const a = src[i]; if (!a) continue; const t = (a / 255 + (noise[ny + ((x - PAD + ox) >> 1 & (NS - 1))] - .5) * amp - lo) / (hi - lo); d[i] = t <= 0 ? 0 : t >= 1 ? 255 * top : t * t * (3 - 2 * t) * 255 * top; } }
      m[1].putImageData(im, 0, 0); return m[0];
    });
  }
  function lay(k, m, ox, oy, dens, fill, al = 1, after) { // mintával kitöltött maszk a rétegre
    lk.setTransform(1, 0, 0, 1, 0, 0); lk.globalAlpha = 1; lk.globalCompositeOperation = 'copy'; lk.drawImage(m, PAD, PAD, CW, CH, 0, 0, CW * dens, CH * dens); lk.globalCompositeOperation = 'source-in'; lk.setTransform(dens, 0, 0, dens, -ox * dens, -oy * dens); lk.fillStyle = fill[0] === '#' ? fill : pattern(lk, fill); lk.fillRect(ox, oy, CW, CH);
    if (after) after(lk); k.save(); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = al; k.drawImage(layer, 0, 0, CW * dens, CH * dens, 0, 0, CW * dens, CH * dens); k.restore();
  }
  const rhomb = (k, x, y, w = 1, h = 1) => { k.moveTo(...iso(x, y)); k.lineTo(...iso(x + w, y)); k.lineTo(...iso(x + w, y + h)); k.lineTo(...iso(x, y + h)); k.closePath(); };
  const clipMap = k => { k.beginPath(); rhomb(k, 0, 0, N, N); k.clip(); };

  // --- cellák: a térkép 6×6 téglalapja, mindegyik csak változáskor rajzolódik újra ---
  const cells = [];
  for (let cy = 0; cy < 6; cy++) for (let cx = -3; cx < 3; cx++) {
    const ox = cx * CW, oy = cy * CH, near = [], far = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, b] = iso(x + .5, y + .5), r = m => a > ox - 32 - m && a < ox + CW + 32 + m && b > oy - 16 - m && b < oy + CH + 16 + m; if (r(40)) near.push([x, y, y * N + x]); if (r(150)) far.push([x, y, y * N + x]); }
    if (near.length) cells.push({ ox, oy, near, far, sig: null, lo: null, hi: null });
  }
  function sign(c, S, env) { let h = env | 0; for (const [, , i] of c.far) { const b = S.bid[i]; h = Math.imul(h, 31) + S.terr[i] + (S.road[i] ? 4 : 0) + (S.fid[i] ? 8 : 0) + (b ? 16 + (b + 1) * 64 : 0) | 0; } return h; }
  function build(c, S, m, ice, dens, town) {
    const { ox, oy } = c, w = CW * dens, h = CH * dens, at = (x, y) => x >= 0 && y >= 0 && x < N && y < N ? y * N + x : -1, wet = (x, y) => S.terr[Math.max(0, Math.min(N - 1, y)) * N + Math.max(0, Math.min(N - 1, x))] === 1;
    if (!layer) [layer, lk] = mk(CW * DENS, CH * DENS);
    const lo = dens === 1, name = lo ? 'lo' : 'hi'; let L = c[name]; if (!L || L.dens !== dens) { const [cv, k] = mk(w, h); L = c[name] = { cv, k, dens }; } L.sig = c.sig;
    if (!c.snow) { [c.snow, c.nk] = mk(CW, CH); [c.shade, c.hk] = mk(CW, CH); }
    const k = L.k; k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.save(); k.setTransform(dens, 0, 0, dens, -ox * dens, -oy * dens); clipMap(k);
    // fű, nagy léptékű árnyalatokkal
    const [g1, g2, t] = GRASS[m]; k.fillStyle = pattern(k, 'fu_' + g1); k.fillRect(ox, oy, CW, CH); if (g2) { k.globalAlpha = t; k.fillStyle = pattern(k, 'fu_' + g2); k.fillRect(ox, oy, CW, CH); k.globalAlpha = 1; }
    k.globalCompositeOperation = 'soft-light'; k.fillStyle = 'rgba(255,250,215,.42)'; k.fillRect(ox, oy, CW, CH); k.globalCompositeOperation = 'source-over'; // napfényesebb fű
    for (let i = 0; i < 70; i++) { const [x, y] = iso(hash(i, 91) * N, hash(17, i) * N), r = 90 + hash(i, 5) * 170; if (x + r < ox || x - r > ox + CW || y + r / 2 < oy || y - r / 2 > oy + CH) continue; k.save(); k.translate(x, y); k.scale(1, .5); const gr = k.createRadialGradient(0, 0, 0, 0, 0, r), col = i % 3 === 0 ? '214,196,96' : i % 3 === 1 ? '16,38,10' : '150,190,70'; gr.addColorStop(0, `rgba(${col},.17)`); gr.addColorStop(1, `rgba(${col},0)`); k.fillStyle = gr; k.fillRect(-r, -r, 2 * r, 2 * r); k.restore(); }
    // letaposott föld az épületek körül
    const yard = c.near.filter(([, , i]) => S.bid[i] > 0 || town.tiles.has(i));
    if (yard.length) { const [q] = mask('y', ox, oy, 7, [[.25, .75, .5]], s => { s.beginPath(); for (const [x, y] of yard) rhomb(s, x - .12, y - .12, 1.24, 1.24); s.fill(); }); lay(k, q, ox, oy, dens, 'ut', .62); }
    // utak: kopott szél, kavics, füves középsáv
    const roads = c.near.filter(([, , i]) => S.road[i] && S.terr[i] !== 1);
    const lines = (s, list = roads) => { for (const [x, y] of list) { const [a, b] = iso(x + .5, y + .5); let n = 0; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const i = at(x + dx, y + dy); if (i < 0 || !S.road[i]) continue; n++; const o = i >= 0 && S.terr[i] === 1 ? .62 : .52, [u, v] = iso(x + .5 + dx * o, y + .5 + dy * o); s.moveTo(a, b); s.lineTo(u, v); } if (!n) { s.moveTo(a - .1, b); s.lineTo(a + .1, b); } } };
    if (roads.length) {
      const [out, inn] = mask('r', ox, oy, 2.6, [[.12, .5, .35], [.42, .68, .4]], s => { s.lineCap = s.lineJoin = 'round'; s.lineWidth = 19; s.beginPath(); lines(s); s.stroke(); });
      const [mid] = mask('k', ox, oy, 1.6, [[.42, .8, .9]], s => { s.lineCap = 'round'; s.lineWidth = 4.5; s.beginPath(); lines(s); s.stroke(); });
      lay(k, out, ox, oy, dens, 'fold_raw', .7);
      lay(k, inn, ox, oy, dens, 'ut', 1, l => { l.globalCompositeOperation = 'destination-out'; l.globalAlpha = .6; l.setTransform(1, 0, 0, 1, 0, 0); l.drawImage(mid, PAD, PAD, CW, CH, 0, 0, CW * dens, CH * dens); l.globalAlpha = 1; });
    }
    // a falu kövezett utcái és főtere, földes szegéllyel
    const paved = roads.filter(([x, y]) => town.paved(x, y)), sq = town.square;
    if (paved.length || sq) {
      const [rim, top] = mask('p', ox, oy, 1.4, [[.1, .4, .25], [.5, .7, .16]], s => { s.lineCap = s.lineJoin = 'round'; s.lineWidth = 22; s.beginPath(); lines(s, paved); s.stroke(); if (sq) { s.beginPath(); rhomb(s, ...sq); s.fill(); } });
      lay(k, rim, ox, oy, dens, 'ut', .9); lay(k, top, ox, oy, dens, 'ko');
    }
    // víz: part, nedves szegély, víztükör
    const water = c.near.filter(([, , i]) => S.terr[i] === 1);
    if (water.length) {
      const [bank, damp, deep] = mask('w', ox, oy, 7, [[.2, .42, .3], [.34, .5, .24], [.42, .56, .2]], s => { s.beginPath(); for (const [x, y] of water) { const e = x === 0 ? .6 : 0, f = y === 0 ? .6 : 0; rhomb(s, x - .01 - e, y - .01 - f, 1.02 + e + (x === N - 1 ? .6 : 0), 1.02 + f + (y === N - 1 ? .6 : 0)); } s.fill(); });
      lay(k, bank, ox, oy, dens, 'ut', .9); lay(k, damp, ox, oy, dens, '#2c2417', .6); lay(k, deep, ox, oy, dens, ice ? 'jeg' : 'viz'); if (ice) lay(k, deep, ox, oy, dens, '#6f9db8', .42);
      const dry = [[0, -1], [-1, 0], [1, 0], [0, 1]];
      for (const [x, y, i] of water) if (!S.road[i]) for (const [dx, dy] of dry) if (!wet(x + dx, y + dy)) for (let j = 0; j < 3; j++) { const u = hash(x * 5 + dx + j * 11, y * 7 + dy * 3); if (u > .42) continue; const v = hash(y + j * 13, x * 3 + dx) - .5, [a, b] = iso(x + .5 + dx * .45 + (dx ? 0 : v), y + .5 + dy * .45 + (dy ? 0 : v)); P.draw(k, spr.nad, a, b, dens, .6 + u); }
      for (const [x, y, i] of water) if (S.road[i]) { const r = (a, b) => at(a, b) >= 0 && S.road[at(a, b)], ns = r(x, y - 1) || r(x, y + 1), we = r(x - 1, y) || r(x + 1, y); if (we || !ns) P.draw(k, spr.hid_x, ...iso(x, y), dens); if (ns) P.draw(k, spr.hid_y, ...iso(x, y), dens); }
    }
    // virágok, magasabb fű
    if (m > 1 && m < 9) for (const [x, y, i] of c.near) if (!S.terr[i] && !S.road[i] && !S.fid[i] && !(S.bid[i] > 0) && !town.tiles.has(i) && !(sq && x >= sq[0] && y >= sq[1] && x < sq[0] + sq[2] && y < sq[1] + sq[3])) { const u = hash(x * 7 + 3, y * 11 + 5), n = u < .1 ? 'bokor' : u < .16 && m > 2 && m < 9 ? 'virag' + Math.floor(u * 1000 % 3) : null; if (n) { const [a, b] = iso(x + .5, y + .5); P.draw(k, spr[n], a, b, dens, .55 + u * 2); } }
    k.restore(); if (!lo) return;
    // hótakaró külön rétegen, hogy fokozatosan jelenhessen meg
    const q = c.nk; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, CW, CH);
    if (m < 4 || m > 9) {
      q.save(); q.setTransform(1, 0, 0, 1, -ox, -oy); clipMap(q); q.fillStyle = pattern(q, 'ho'); q.globalAlpha = .95; q.fillRect(ox, oy, CW, CH); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(255,255,255,.45)'; q.fillRect(ox, oy, CW, CH); q.globalCompositeOperation = 'destination-out';
      const cut = (m0, a) => { q.save(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = a; q.drawImage(m0, -PAD, -PAD); q.restore(); };
      if (water.length) cut(masks.get('w0')[0], ice ? .72 : 1); if (roads.length) cut(masks.get('r1')[0], .5);
      const fl = c.near.filter(([, , i]) => S.fid[i]); if (fl.length) cut(mask('f', ox, oy, 3, [[.3, .7, .5]], s => { s.beginPath(); for (const [x, y] of fl) rhomb(s, x, y); s.fill(); })[0], .34);
      q.restore();
    }
    // árnyékok külön rétegen: az egymásra eső árnyék nem sötétebb
    const a = c.hk; a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, CW, CH); a.save(); a.setTransform(1, 0, 0, 1, -ox, -oy); clipMap(a);
    for (const [x, y, i] of c.far) if (S.terr[i] === 2) { const [px, py, s] = P.treeAt(x, y); P.draw(a, spr[treeShadow(P.tree(x, y, hash(x, y), m, false))], px, py, 1, s); }
    for (const b of S.buildings) P.draw(a, spr[b.type + '_a'], ...iso(b.x, b.y), 1); for (const o of town.list) P.draw(a, spr[o.t + '_a'], ...iso(o.x, o.y), 1); for (const [x, y] of town.lamps) P.draw(a, spr.lampa_a, ...iso(x + .9, y + .1), 1);
    a.restore();
  }

  // --- szántóföld mezőnként, a munka közbeni változás miatt külön ---
  let soils = new Map();
  P.soil = (g, kind, x, y, edge, px) => { // edge: 1 felső-jobb, 2 jobb-alsó, 4 bal-alsó, 8 bal-felső szél
    const key = `${kind},${x & 7},${y & 7},${edge}`; let s = soils.get(key);
    if (!s) {
      if (soils.size > 700) soils = new Map(); const X = x & 7, Y = y & 7, [a, b] = iso(X, Y), [c, k] = mk(66 * DENS, 34 * DENS); k.setTransform(DENS, 0, 0, DENS, (33 - a) * DENS, (1 - b) * DENS); k.beginPath();
      const side = (x0, y0, x1, y1, nx, ny, bit) => { for (let i = 0; i < 9; i++) { const t = i / 9, o = edge & bit ? .015 + .05 * hash(i + X * 9 + bit * 100, Y * 13 + bit) : -.02; const [u, v] = iso(X + x0 + (x1 - x0) * t + nx * o, Y + y0 + (y1 - y0) * t + ny * o); i || bit > 1 ? k.lineTo(u, v) : k.moveTo(u, v); } };
      side(0, 0, 1, 0, 0, 1, 1); side(1, 0, 1, 1, -1, 0, 2); side(1, 1, 0, 1, 0, -1, 4); side(0, 1, 0, 0, 1, 0, 8); k.closePath(); k.fillStyle = pattern(k, 'fold_' + kind); k.fill();
      s = { m: mips(c, c.width, c.height), d: DENS, w: 66, h: 34, ox: 33, oy: 1 }; soils.set(key, s);
    }
    P.draw(g, s, ...iso(x, y), px);
  };

  // --- kirajzolás ---
  // Minden cellának van egy kis felbontású, mindig kész képe (lo); a nagyításhoz való éles kép (hi) képkockánként egyesével készül el, így mozgatás közben nincs akadás.
  // Nagyítás és görgetés közben (busy) nem készül új kép, csak utána, hogy lassabb vagy leterhelt gépen is sima maradjon.
  let tick = 0, live = [], last = null;
  P.ground = (g, S, cam, W, H, dpr, m, snow, town) => {
    const z = cam.z * dpr, dens = z <= 1.05 ? 1 : z <= 2.05 ? 2 : 3, ice = m < 2 && snow > .5, env = (m * 2 + (ice ? 1 : 0)) * 1000 + town.key; tick++;
    const tx = dpr * (W / 2 - cam.x * cam.z), ty = dpr * (H / 2 - cam.y * cam.z), X = v => Math.round(v * z + tx), Y = v => Math.round(v * z + ty);
    const fresh = last !== S; last = S; live = []; let job = null, rank = 9; const want = (c, d, k) => { if (k < rank) { rank = k; job = [c, d]; } };
    cells.forEach((c, i) => {
      const r = c.r = [X(c.ox), Y(c.oy), X(c.ox + CW), Y(c.oy + CH)], on = r[2] > 0 && r[3] > 0 && r[0] < W * dpr && r[1] < H * dpr;
      if (fresh || c.sig === null || on && c.env !== env || (tick + i) % (on ? 6 : 36) === 0) { c.sig = sign(c, S, env); c.env = env; }
      if (on) { live.push(c); if (!c.lo || fresh) build(c, S, m, ice, 1, town); if (dens > 1 && c.hi && c.hi.sig !== c.sig) want(c, dens, 0); else if (c.lo.sig !== c.sig) want(c, 1, 1); else if (dens > 1 && (!c.hi || c.hi.dens < dens)) want(c, dens, 2); }
      else { if (c.hi && c.hi.dens === 3) c.hi = null; if (!c.lo || c.lo.sig !== c.sig) want(c, 1, 3); }
    });
    if (job && !P.busy) build(job[0], S, m, ice, job[1], town);
    P.stamp(g, 'base', 1);
  };
  const pick = (c, z) => { const h = c.hi, ok = h && (h.sig === c.sig || c.lo.sig !== c.sig); return ok && z > 1.05 ? h.cv : c.lo.cv; };
  P.stamp = (g, what, al) => { if (al <= .01) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = al; for (const c of live) { const r = c.r; g.drawImage(what === 'base' ? pick(c, (r[2] - r[0]) / CW) : c[what], r[0], r[1], r[2] - r[0], r[3] - r[1]); } g.restore(); };
  P.shot = id => P.state === 'ok' && (DEF[id] || D.ANIMALS[id]) ? `gfx/shot_${id}.webp` : null;
  root.Photo = P;
})(globalThis);
