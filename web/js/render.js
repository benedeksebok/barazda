// Izometrikus megjelenítő. A képek a photo.js-ből jönnek; az itteni, kódból rajzolt grafika a tartalék, ha azok nem érhetők el.
(function (root) {
  const { D, Sim, Photo, T: tr } = root, N = D.N, TW = 32, TH = 16, SS = 3;
  const cv = document.getElementById('map'), g = cv.getContext('2d');
  const cam = { x: 0, y: 770, z: 1.25 }, R = { cam, hover: null, tool: null, sel: null, layer: 'none', drag: null };
  let W = 0, H = 0, dpr = 1, S = null, T = 0, DT = 0, month = -1, tiles = {}, crops = new Map(), sprites = new Map(), parts = [], bits = [], snow = 0;
  const iso = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lit = (c, k) => k >= 0 ? mix(c, '#ffffff', k) : mix(c, '#141a3c', -k);

  // --- alap primitívek ---
  function poly(c, pts, fill) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = fill; c.fill(); }
  function box(c, x, y, z, w, d, h, col, top) { // a tengelyekkel párhuzamos doboz
    const A = iso(x, y + d, z), B = iso(x + w, y + d, z), C = iso(x + w, y, z), up = p => [p[0], p[1] - h];
    poly(c, [A, B, up(B), up(A)], lit(col, -.06)); poly(c, [B, C, up(C), up(B)], lit(col, -.26));
    poly(c, [up(iso(x, y, z)), up(C), up(B), up(A)], top || lit(col, .16));
  }
  function gable(c, x, y, z, w, d, h, col, wall) { // nyeregtető, a gerinc az x tengellyel párhuzamos
    const o = .07, a = iso(x - o, y + d + o, z - 1), b = iso(x + w + o, y + d + o, z - 1), r1 = iso(x - o, y + d / 2, z + h), r2 = iso(x + w + o, y + d / 2, z + h), e = iso(x + w + o, y - o, z - 1), f = iso(x - o, y - o, z - 1);
    poly(c, [f, e, r2, r1], lit(col, .2)); poly(c, [iso(x + w, y + d, z), iso(x + w, y, z), iso(x + w, y + d / 2, z + h)], lit(wall, -.26)); poly(c, [a, b, r2, r1], col);
    c.strokeStyle = lit(col, -.18); c.lineWidth = .7; for (let i = 1; i < 4; i++) { const t = i / 4; c.beginPath(); c.moveTo(a[0] + (r1[0] - a[0]) * t, a[1] + (r1[1] - a[1]) * t); c.lineTo(b[0] + (r2[0] - b[0]) * t, b[1] + (r2[1] - b[1]) * t); c.stroke(); }
  }
  function cyl(c, x, y, z, r, h, col, dome) {
    const [cx, cy] = iso(x, y, z), rx = r * TW * 1.35, ry = rx / 2, gr = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
    gr.addColorStop(0, lit(col, .1)); gr.addColorStop(.35, lit(col, .35)); gr.addColorStop(1, lit(col, -.35));
    c.fillStyle = gr; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - h); c.ellipse(cx, cy - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
    c.fillStyle = lit(col, .25); c.beginPath(); if (dome) { c.moveTo(cx - rx, cy - h); c.quadraticCurveTo(cx - rx * .6, cy - h - dome, cx, cy - h - dome); c.quadraticCurveTo(cx + rx * .6, cy - h - dome, cx + rx, cy - h); c.ellipse(cx, cy - h, rx, ry, 0, 0, Math.PI); c.fillStyle = gr; } else c.ellipse(cx, cy - h, rx, ry, 0, 0, 7); c.fill();
  }
  function win(c, x, y, z, w, h, col, side) { // ablak vagy ajtó a homlokzaton
    const a = side ? iso(x, y, z) : iso(x, y, z), b = side ? iso(x, y - w, z) : iso(x + w, y, z);
    poly(c, [a, b, [b[0], b[1] - h], [a[0], a[1] - h]], col);
  }
  function sprite(key, w, h, ox, oy, fn) { // gyorsítótárazott rajz; ox, oy a horgonypont
    let s = sprites.get(key); if (s) return s;
    const c = document.createElement('canvas'); c.width = w * SS; c.height = h * SS; const k = c.getContext('2d'); k.scale(SS, SS); k.translate(ox, oy); k.lineCap = k.lineJoin = 'round'; fn(k);
    s = { c, w, h, ox, oy }; sprites.set(key, s); return s;
  }
  const blit = (s, x, y) => s.m ? Photo.draw(g, s, x, y, cam.z * dpr) : g.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);

  // --- talaj ---
  const GRASS = ['#cfd6c4', '#b9c49a', '#9dbb68', '#86b957', '#7cb551', '#83b34e', '#96b350', '#a5b053', '#a3ab55', '#a99e56', '#a7a273', '#c4cbb4'];
  function tileSprite(key, fn) { return tiles[key] ||= sprite('t' + month + key, 66, 34, 33, 1, c => { c.beginPath(); c.moveTo(0, -.8); c.lineTo(32.9, 16); c.lineTo(0, 32.8); c.lineTo(-32.9, 16); c.closePath(); c.clip(); fn(c); }); }
  function setMonth(m) {
    if (m === month) return; month = m; tiles = {}; for (const k of [...sprites.keys()]) if (/^(t|tree)/.test(k)) sprites.delete(k);
  }
  const fillT = (c, col) => { c.fillStyle = col; c.fillRect(-34, -2, 68, 38); };
  function furrows(c, col, lw, n = 5) { c.strokeStyle = col; c.lineWidth = lw; for (let i = 0; i < n; i++) { const v = (i + .5) / n, a = iso(0, v), b = iso(1, v); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
  function grassTile(v) {
    return tileSprite('g' + v, c => {
      const b = GRASS[month]; fillT(c, lit(b, (v - 2) * .022));
      for (let i = 0; i < 9; i++) { const h1 = hash(i * 7 + v, v * 31 + 5), h2 = hash(v * 13 + i, i * 17 + 3), [x, y] = iso(h1, h2); c.strokeStyle = lit(b, i % 2 ? -.16 : .22); c.lineWidth = .8; c.beginPath(); c.moveTo(x - 1.2, y - 2.4); c.lineTo(x, y); c.lineTo(x + 1.4, y - 2); c.stroke(); }
      if (month > 2 && month < 8 && v > 2) for (let i = 0; i < 4; i++) { const [x, y] = iso(hash(i, v * 3), hash(v, i * 5)); c.fillStyle = ['#f6efe0', '#e5533d', '#f3c13a', '#7f8fdc'][(i + v) % 4]; c.beginPath(); c.arc(x, y - 1, 1, 0, 7); c.fill(); }
    });
  }
  const soilTile = (k) => tileSprite('s' + k, c => {
    const base = { till: '#8a5f3f', crop: '#96704c', stub: '#c9ad6c', raw: '#a58a5c' }[k]; fillT(c, base);
    if (k === 'till') { furrows(c, '#6d472d', 2.6); furrows(c, '#a57a55', .8); } else if (k === 'crop') furrows(c, '#80593a', 1.6); else if (k === 'stub') { furrows(c, '#a98848', 1.4); } else for (let i = 0; i < 12; i++) { const [x, y] = iso(hash(i, 3), hash(5, i)); c.fillStyle = i % 2 ? '#8fa05a' : '#8b7146'; c.fillRect(x - 1, y - 1, 2.4, 1.4); }
  });
  const roadTile = (m, br) => tileSprite('r' + m + (br ? 'b' : ''), c => {
    fillT(c, br ? '#9b7350' : lit(GRASS[month], -.03));
    if (br) { c.strokeStyle = '#7c5838'; c.lineWidth = .9; for (let i = 0; i < 8; i++) { const v = i / 8; c.beginPath(); if (m & 5 && !(m & 10)) { c.moveTo(...iso(0, v)); c.lineTo(...iso(1, v)); } else { c.moveTo(...iso(v, 0)); c.lineTo(...iso(v, 1)); } c.stroke(); } return; }
    const q = (x0, y0, x1, y1, col) => poly(c, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], col), a = .2, b = .8;
    for (const [e, col] of [[.05, '#c0a478'], [0, '#dcc699']]) { q(a - e, a - e, b + e, b + e, col); if (m & 1) q(a - e, -.1, b + e, .5, col); if (m & 2) q(.5, a - e, 1.1, b + e, col); if (m & 4) q(a - e, .5, b + e, 1.1, col); if (m & 8) q(-.1, a - e, .5, b + e, col); }
  });

  // --- növények ---
  const line = (c, x, y, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); };
  const dot = (c, x, y, r, col, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); c.fill(); };
  const PLANT = {
    buza(c, x, y, k, h) { const col = k < .75 ? mix('#5da53c', '#8fb23f', k) : mix('#b8b246', '#e8bd4b', (k - .75) * 4), t = 3 + 10 * k; for (let i = -1; i < 2; i++) { line(c, x + i * 1.6, y, x + i * 2.3 + h, y - t, col, 1); if (k > .6) dot(c, x + i * 2.4 + h, y - t - 1.4, .9, lit(col, .15), 2.2); } },
    repce(c, x, y, k, h) { const t = 3 + 11 * k; line(c, x, y, x + h, y - t, '#5f9a45', 1.3); dot(c, x, y - t * .4, 2.6, '#5f9a45', 1.8); if (k > .5) { const y2 = k < .9 ? '#f7da2e' : '#c4a655'; dot(c, x + h, y - t, 2.4, y2, 2); dot(c, x + h - 2, y - t + 2, 1.6, y2); dot(c, x + h + 2, y - t + 2, 1.6, lit(y2, .2)); } },
    kukorica(c, x, y, k, h) { const t = 3 + 19 * k, col = k > .9 ? '#b9a552' : '#4b9440'; line(c, x, y, x, y - t, lit(col, -.1), 1.5); c.strokeStyle = col; c.lineWidth = 1.4; for (let i = 0; i < 2 + k * 3; i++) { const yy = y - t * (.25 + i * .17), s = i % 2 ? 1 : -1; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + s * 3, yy - 4, x + s * 5.4, yy); c.stroke(); } if (k > .65) { dot(c, x + 1.6, y - t * .55, 1.3, '#f2c230', 2.6); line(c, x, y - t, x + h, y - t - 3, '#d9bd6a', 1.2); } },
    napraforgo(c, x, y, k, h) { const t = 3 + 16 * k, col = k > .92 ? '#8c7a42' : '#4f9440'; line(c, x, y, x, y - t, col, 1.4); dot(c, x - 2.2, y - t * .45, 2.4, col, 1.3); dot(c, x + 2.2, y - t * .6, 2.4, lit(col, .1), 1.3); if (k > .55) { dot(c, x, y - t, 3.5, k > .92 ? '#c49b35' : '#f8b91f', 3.2); dot(c, x, y - t, 1.7, '#5a3820', 1.5); } },
    szoja(c, x, y, k) { const col = k > .92 ? '#b49a57' : '#5a9c49', r = 1.5 + 2.6 * k; dot(c, x - 1.6, y - r, r * .8, lit(col, -.12)); dot(c, x + 1.4, y - r, r * .8, col); dot(c, x, y - r * 1.8, r * .75, lit(col, .14)); },
    lucerna(c, x, y, k) { const r = 1.4 + 2.2 * k; dot(c, x - 1.6, y - r, r, '#4e9a4d'); dot(c, x + 1.8, y - r * 1.2, r * .9, '#62ad55'); if (k > .65) { dot(c, x, y - r * 2.3, 1.2, '#8a72cf'); dot(c, x + 2.6, y - r * 2, 1, '#a48fe0'); } },
    burgonya(c, x, y, k) { const r = 1.6 + 2.8 * k, col = k > .92 ? '#a59650' : '#437f3d'; dot(c, x, y, 4.2, '#7a5334', 1.8); dot(c, x - 1.8, y - r, r * .85, col); dot(c, x + 1.8, y - r, r * .85, lit(col, .12)); if (k > .5 && k < .92) { dot(c, x, y - r * 2, 1.1, '#fbf3fb'); dot(c, x + 2.4, y - r * 1.8, .9, '#e2c5ea'); } },
    paprika(c, x, y, k) { const r = 1.5 + 2.8 * k; dot(c, x, y - r * 1.2, r * 1.15, '#3f8c42', r * 1.2); dot(c, x + 1, y - r * 1.7, r * .6, '#5aa552'); if (k > .6) for (let i = 0; i < 3; i++) dot(c, x - 2.6 + i * 2.5, y - 2.4 - (i % 2) * 2.6, 1.1, k > .85 ? '#db2f24' : '#e6c53a', 2); },
    paradicsom(c, x, y, k) { const t = 3 + 11 * k; line(c, x, y, x, y - t - 2, '#b08a58', 1); for (let i = 0; i < 3; i++) dot(c, x + (i % 2 ? 1 : -1), y - 2 - i * t / 3, 1.5 + 1.8 * k, i % 2 ? '#4a9446' : '#5ba650'); if (k > .6) for (let i = 0; i < 3; i++) dot(c, x + (i % 2 ? 2 : -1.8), y - 2.6 - i * t / 3.4, 1.45, k > .85 ? '#e23b2a' : '#e8a33b'); },
    dinnye(c, x, y, k) { c.strokeStyle = '#4d9147'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 5, y); c.quadraticCurveTo(x, y - 4, x + 5, y - 1); c.stroke(); dot(c, x - 3, y - 1.5, 2 * k + .8, '#5ba04e', 1.2 * k + .6); dot(c, x + 3.4, y - 2, 2 * k + .8, '#4c9145', 1.2 * k + .6); if (k > .55) { const r = 1.5 + 2.2 * k; dot(c, x, y - r * .8, r, '#2c6e3b', r * .8); line(c, x - r * .3, y - r * 1.4, x - r * .3, y - .6, '#8cc474', .8); line(c, x + r * .45, y - r * 1.3, x + r * .45, y - .8, '#8cc474', .7); } },
  };
  function cropSprite(id, stage, v) {
    const key = id + stage + v; let s = crops.get(key); if (s) return s;
    const tall = 46; s = { c: document.createElement('canvas'), w: 72, h: 34 + tall, ox: 36, oy: tall }; s.c.width = s.w * SS; s.c.height = s.h * SS;
    const c = s.c.getContext('2d'); c.scale(SS, SS); c.translate(36, tall); c.lineCap = 'round'; const k = stage / 5;
    if (id === 'szolo') { for (let r = 0; r < 2; r++) { const v0 = .27 + r * .48; line(c, ...iso(0, v0, 9), ...iso(1, v0, 9), '#8f8a80', .6); for (let i = 0; i < 4; i++) { const [x, y] = iso((i + .5) / 4, v0); line(c, x, y, x, y - 11, '#7d5c3e', 1.4); if (k > .1) { const col = k > .9 ? '#8da04a' : '#5a9a45', q = 1.5 + 3 * Math.min(1, k * 1.5); dot(c, x - 2, y - 8, q, lit(col, -.12)); dot(c, x + 2, y - 9.5, q, col); dot(c, x, y - 12, q * .8, lit(col, .15)); } if (k > .6) { const p = k > .85 ? '#5b2f78' : '#9bb35c'; dot(c, x - 1, y - 5, 1.3, p, 2); dot(c, x + 3, y - 6, 1.2, lit(p, .12), 1.8); } } } }
    else if (id === 'alma') { const [x, y] = iso(.5, .5); dot(c, x + 2, y + 1, 12, '#1c2a3a22', 5); line(c, x, y, x, y - 12, '#7a5638', 3.2); if (k < .05) { for (const [a, b] of [[-7, -20], [6, -22], [-2, -25], [9, -16]]) line(c, x, y - 10, x + a, y + b, '#7a5638', 1.4); } else { const col = '#4d9444'; for (const [a, b, r] of [[-7, -17, 8], [7, -17, 8], [0, -23, 9], [-3, -14, 7]]) dot(c, x + a, y + b, r, lit(col, (a + 7) / 70 - .1)); dot(c, x + 2, y - 26, 5, lit(col, .2)); for (let i = 0; i < 12; i++) { const a = x - 11 + hash(i, v) * 23, b = y - 12 - hash(v + 3, i) * 17; if (k < .35) dot(c, a, b, 1.5, i % 2 ? '#fff' : '#f7cbd8'); else if (k > .65) dot(c, a, b, 1.7, k > .85 ? '#d8302a' : '#b8c44c'); } } }
    else { const nr = id === 'dinnye' ? 2 : id === 'buza' || id === 'lucerna' ? 5 : 4, nc = nr === 2 ? 3 : nr === 5 ? 6 : 5; for (let a = 0; a < nc + nr - 1; a++) for (let r = 0; r < nr; r++) { const i = a - r; if (i < 0 || i >= nc) continue; const j = hash(i + v * 9, r * 5 + v), [x, y] = iso((i + .5) / nc + (j - .5) * .07, (r + .5) / nr); PLANT[id](c, x, y, Math.max(.08, k * (.9 + j * .1)), (j - .5) * 2.4); } }
    crops.set(key, s); return s;
  }
  function tree(v) {
    return sprite('tree' + v, 56, 74, 28, 62, c => {
      dot(c, 3, 0, 14, '#1b254522', 6); const bare = month < 2 || month > 10;
      if (v === 0) { line(c, 0, 0, 0, -10, '#6e4e38', 3); const col = bare ? '#5b8470' : '#3f7d55'; for (let i = 0; i < 4; i++) { const w = 14 - i * 2.8, y = -8 - i * 11; poly(c, [[-w, y], [0, y - 17], [0, y + 3.5]], lit(col, .1)); poly(c, [[w, y], [0, y - 17], [0, y + 3.5]], lit(col, -.14)); if (bare) poly(c, [[-w * .5, y - 7], [0, y - 17], [w * .4, y - 9]], '#eef3f4'); } return; }
      const h = v === 1 ? 30 : 38; line(c, 0, 0, 0, -h * .6, v === 2 ? '#dcd8cc' : '#75543a', v === 2 ? 2.6 : 3.8);
      if (bare) { c.strokeStyle = '#75543a'; for (const [a, b] of [[-9, -10], [8, -13], [-4, -19], [4, -22], [11, -6]]) line(c, 0, -h * .5, a, -h * .5 + b, '#7a5b42', 1.3); return; }
      const col = month > 8 ? ['#d98a2f', '#d3b13a'][v - 1] : month < 4 ? ['#93c05a', '#a7cc69'][v - 1] : ['#5a9b46', '#74ad4e'][v - 1], r = v === 2 ? 8 : 11;
      dot(c, -r * .7, -h * .72, r, lit(col, -.1)); dot(c, r * .75, -h * .7, r * .95, lit(col, -.2)); dot(c, 0, -h - 1, r * 1.05, col); dot(c, -r * .35, -h - r * .35, r * .55, lit(col, .16));
    });
  }

  // --- épületek ---
  const ROOFS = ['#c65a3e', '#b04a3a', '#5a6ca8', '#cf7f45', '#8c5a48', '#4f8a7c'], WALLS = ['#f7efdc', '#f1dcae', '#e6ebef', '#f5d3c0', '#dbe7cf', '#fbf8f0'];
  const DRAW = {
    haz(c) { box(c, .2, .25, 0, 1.6, 1.3, 20, '#fbf6e8'); gable(c, .2, .25, 20, 1.6, 1.3, 18, '#b9503a', '#fbf6e8'); for (const x of [.36, 1.02, 1.4]) win(c, x, 1.55, 6, .2, 8, '#2f3f8a'); win(c, .7, 1.55, 0, .22, 13, '#6b4630'); win(c, 1.8, 1.2, 7, .3, 8, '#2f3f8a', 1); box(c, .55, .55, 30, .16, .16, 14, '#a5563f'); box(c, .2, 1.6, 0, 1.6, .06, 3, '#4b5bb0'); },
    silo(c) { cyl(c, .5, .55, 0, .3, 44, '#c3ccd6', 11); c.strokeStyle = '#8d99a855'; c.lineWidth = .8; const [x, y] = iso(.5, .55); for (let i = 1; i < 6; i++) { c.beginPath(); c.ellipse(x, y - i * 8, 13, 6.5, 0, 0, Math.PI); c.stroke(); } win(c, .42, .95, 1, .16, 9, '#24326b'); },
    huto(c) { box(c, .12, .15, 0, 1.76, 1.65, 23, '#e8eef4'); box(c, .12, .15, 23, 1.76, 1.65, 3, '#4c78c0'); win(c, .35, 1.8, 1, .5, 14, '#8fa5bd'); win(c, 1.05, 1.8, 1, .5, 14, '#8fa5bd'); box(c, .4, .4, 26, .4, .4, 6, '#b8c4d0'); box(c, 1.1, .4, 26, .4, .4, 6, '#b8c4d0'); },
    geppark(c) { box(c, .1, .2, 0, 2.8, 1.45, 20, '#dfb878'); gable(c, .1, .2, 20, 2.8, 1.45, 12, '#5569b5', '#dfb878'); for (const x of [.3, 1.18, 2.06]) { win(c, x, 1.65, 0, .64, 15, '#3a3340'); win(c, x, 1.65, 11, .64, 4, '#f3dcae'); } },
    viztorony(c) { for (const [a, b] of [[.3, .3], [.7, .3], [.3, .7], [.7, .7]]) line(c, ...iso(a, b), ...iso(.5 + (a - .5) * .6, .5 + (b - .5) * .6, 40), '#8b8f9c', 2); line(c, ...iso(.3, .7), ...iso(.62, .62, 22), '#a7abb7', 1); line(c, ...iso(.7, .7), ...iso(.38, .62, 22), '#a7abb7', 1); cyl(c, .5, .5, 38, .3, 17, '#3f7fc4', 9); const [x, y] = iso(.5, .5, 44); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 2, y - 8); c.quadraticCurveTo(x + 4, y, x - 2, y + 1); c.quadraticCurveTo(x - 8, y, x - 2, y - 8); c.fill(); },
    istallo(c) { box(c, .1, .3, 0, 1.8, 1.4, 21, '#b8463a'); gable(c, .1, .3, 21, 1.8, 1.4, 17, '#7a4a3a', '#b8463a'); win(c, .7, 1.7, 0, .56, 15, '#f6ead6'); win(c, .75, 1.7, 1, .46, 13, '#8a3329'); line(c, ...iso(.75, 1.7, 1), ...iso(1.21, 1.7, 14), '#f6ead6', 1.1); line(c, ...iso(1.21, 1.7, 1), ...iso(.75, 1.7, 14), '#f6ead6', 1.1); win(c, .28, 1.7, 9, .22, 6, '#f6ead6'); win(c, 1.45, 1.7, 9, .22, 6, '#f6ead6'); },
    mehes(c) { [[.15, .2, '#f3c13a'], [.58, .18, '#6e83d6'], [.15, .62, '#e2664b'], [.58, .6, '#f3efe2']].forEach(([x, y, k]) => { box(c, x, y, 2, .26, .26, 9, k); box(c, x - .02, y - .02, 11, .3, .3, 2, '#cfd4dc'); win(c, x + .06, y + .26, 3.5, .14, 1.6, '#3a2c22'); }); },
    allomas(c) { box(c, .28, .28, 0, .44, .44, 14, '#fafafa'); box(c, .26, .26, 14, .48, .48, 2, '#4b5bb0'); for (let i = 0; i < 4; i++) win(c, .32, .72, 2 + i * 3, .36, 1, '#c2cad6'); line(c, ...iso(.5, .5, 16), ...iso(.5, .5, 42), '#8b8f9c', 1.6); const [x, y] = iso(.5, .5, 42); line(c, x - 7, y - 2, x + 7, y + 2, '#5a5f6e', 1); dot(c, x - 7, y - 2, 2.2, '#d8432f'); dot(c, x + 7, y + 2, 2.2, '#d8432f'); },
    malom(c) { cyl(c, 1, 1, 0, .5, 52, '#fbf6e8', 20); const [x, y] = iso(1, 1.5, 56); for (let i = 0; i < 4; i++) line(c, x, y, x + Math.cos(.5 + i * 1.571) * 30, y + Math.sin(.5 + i * 1.571) * 30, '#8a6547', 3); },
    olajuto(c) { box(c, .1, .25, 0, 1.3, 1.4, 20, '#b8644a'); gable(c, .1, .25, 20, 1.3, 1.4, 14, '#6e4a3c', '#b8644a'); cyl(c, 1.7, .7, 0, .2, 28, '#c3ccd6', 6); cyl(c, 1.7, 1.3, 0, .2, 28, '#c3ccd6', 6); },
    pince(c) { dot(c, ...iso(.6, .5), 26, '#6f9d4a', 14); box(c, 1, .15, 0, .85, .75, 14, '#fbf6e8'); gable(c, 1, .15, 14, .85, .75, 11, '#b9503a', '#fbf6e8'); win(c, 1.25, .9, 0, .3, 11, '#6b4630'); },
    sajtmuhely(c) { box(c, .1, .3, 0, 1.4, 1.3, 20, '#fbf6e8'); gable(c, .1, .3, 20, 1.4, 1.3, 15, '#b9503a', '#fbf6e8'); win(c, .7, 1.6, 0, .25, 13, '#6b4630'); cyl(c, 1.75, .9, 0, .18, 22, '#c3ccd6', 4); },
    // a falu szintjeihez tartozó épületek egyszerűsített rajza
    haranglab(c) { for (const [a, b] of [[.28, .28], [.72, .28], [.28, .72], [.72, .72]]) line(c, ...iso(a, b), ...iso(.5 + (a - .5) * .5, .5 + (b - .5) * .5, 36), '#7a5638', 2.4); const a = iso(.24, .76, 36), b = iso(.76, .76, 36), d = iso(.76, .24, 36), t = iso(.5, .5, 58); poly(c, [a, b, t], '#8c5a48'); poly(c, [b, d, t], '#6e4538'); },
    vasar(c) { cyl(c, .78, .75, 0, .42, 18, '#f3efe2'); const [x, y] = iso(.78, .75, 18); for (let i = 0; i < 6; i++) poly(c, [[x - 22 + i * 7.3, y + 4], [x - 14.7 + i * 7.3, y + 4], [x, y - 24]], i % 2 ? '#f3efe2' : '#d8432f'); box(c, 1.2, 1.25, 0, .6, .4, 9, '#a07850', '#3f9b57'); box(c, .25, 1.5, 0, .6, .4, 9, '#a07850', '#4c78c0'); },
    raktar(c) { box(c, .1, .5, 0, 1.75, 1, 27, '#a07850'); gable(c, .1, .5, 27, 1.75, 1, 14, '#5569b5', '#a07850'); box(c, .1, 1.5, 0, 1.75, .27, 5, '#b9b3a6'); for (const x of [.3, 1]) win(c, x, 1.5, 6, .4, 16, '#2c8a50'); box(c, 1.5, 1.55, 5, .2, .2, 6, '#c98b4a'); },
    iskola(c) { box(c, .1, .5, 0, 1.7, 1, 24, '#f1dcae'); gable(c, .1, .5, 24, 1.7, 1, 17, '#b9503a', '#f1dcae'); for (const x of [.25, .5, 1.25, 1.5]) win(c, x, 1.5, 9, .15, 11, '#33448f'); win(c, .87, 1.5, 0, .2, 15, '#6b4630'); },
    uzletek(c) { for (let i = 0; i < 3; i++) { box(c, .1 + i * .6, .4, 0, .6, 1, 28, WALLS[i + 1]); gable(c, .1 + i * .6, .4, 28, .6, 1, 14, ROOFS[i], WALLS[i + 1]); win(c, .16 + i * .6, 1.4, 2, .48, 12, '#33448f'); win(c, .13 + i * .6, 1.4, 15, .54, 5, ['#d8432f', '#4c78c0', '#3f9b57'][i]); } },
    csarnok(c) { box(c, .1, .45, 0, 2.75, 1.3, 28, '#a8523c'); gable(c, .1, .45, 28, 2.75, 1.3, 17, '#5569b5', '#a8523c'); for (let i = 0; i < 5; i++) win(c, .25 + i * .53, 1.75, 1, .33, 19, '#33448f'); },
    stand(c) { box(c, .15, .3, 0, .7, .4, 9, '#a07850'); box(c, .1, .22, 18, .8, .55, 3, '#d8432f', '#f3efe2'); },
    varoshaza(c) { box(c, .1, .4, 0, 1.75, 1.15, 40, '#f1dcae'); gable(c, .1, .4, 40, 1.75, 1.15, 16, '#b9503a', '#f1dcae'); for (const x of [.25, .5, 1.25, 1.5]) for (const z of [7, 25]) win(c, x, 1.55, z, .15, 10, '#33448f'); box(c, .75, 1.2, 0, .45, .45, 68, '#f1dcae'); win(c, .87, 1.65, 0, .2, 15, '#6b4630'); const [x, y] = iso(.97, 1.65, 58); dot(c, x, y, 5, '#fff'); const a = iso(.72, 1.68, 68), b = iso(1.23, 1.68, 68), d = iso(1.23, 1.17, 68), t = iso(.97, 1.42, 92); poly(c, [a, b, t], '#4f8a7c'); poly(c, [b, d, t], '#38685f'); },
    sajatbolt(c) { emeletes(c, '#fbf6e8', '#b9503a'); win(c, .15, .85, 14, .66, 5, '#3f9b57'); },
    kut(c) { cyl(c, .5, .5, 0, .34, 6, '#cfc8b8'); const [x, y] = iso(.5, .5, 6); dot(c, x, y, 12, '#59a3d8', 6); line(c, x, y, x, y - 14, '#d9effa', 2); },
    lampa(c) { line(c, 0, 0, 0, -28, '#2c2f3b', 1.6); dot(c, 0, -30, 2.4, '#fff3b8'); },
    e0(c) { emeletes(c, '#f1dcae', '#b9503a'); }, e1(c) { emeletes(c, '#f5d3c0', '#5a6ca8'); }, e2(c) { emeletes(c, '#dbe7cf', '#b04a3a'); },
    church(c) { box(c, .25, .3, 0, .7, .42, 17, '#fbf3df'); gable(c, .25, .3, 17, .7, .42, 11, '#a84a3c', '#fbf3df'); box(c, .02, .34, 0, .32, .32, 38, '#fbf3df'); win(c, .12, .66, 25, .1, 7, '#24326b'); const a = iso(0, .68, 38), b = iso(.36, .68, 38), d = iso(.36, .32, 38), t = iso(.18, .5, 66); poly(c, [a, b, t], '#4f8a7c'); poly(c, [b, d, t], '#38685f'); line(c, t[0], t[1], t[0], t[1] - 6, '#e0b040', 1.2); line(c, t[0] - 2, t[1] - 4, t[0] + 2, t[1] - 4, '#e0b040', 1.2); },
  };
  function emeletes(c, wall, roof) { box(c, .1, .15, 0, .8, .7, 30, wall); gable(c, .1, .15, 30, .8, .7, 12, roof, wall); for (const z of [4, 18]) for (const x of [.2, .6]) win(c, x, .85, z, .15, 8, '#33448f'); win(c, .42, .85, 0, .12, 10, '#6b4630'); }
  function house(v) { return Photo.sprite('h' + v) || sprite('h' + v, 90, 110, 45, 74, c => { const w = v % 2 ? .78 : .66, h = 12 + (v % 3) * 3; box(c, .11, .16, 0, w, .66, h, WALLS[v]); gable(c, .11, .16, h, w, .66, 11, ROOFS[v], WALLS[v]); win(c, .2, .82, 4, .14, 6, '#33448f'); win(c, .56, .82, 4, .14, 6, '#33448f'); win(c, .4, .82, 0, .11, 8.5, '#6b4630'); win(c, .11 + w, .6, 4, .2, 6, '#33448f', 1); box(c, .28, .3, h + 5, .09, .09, 9, '#a5563f'); }); }
  const bsprite = t => Photo.sprite(t) || (t === 'church' ? sprite('church', 110, 150, 50, 90, DRAW.church) : sprite('b' + t, 220, 200, 100, 90, DRAW[t]));

  // --- kijelölés ---
  const masks = new WeakMap(), edge = col => col === '#1f8a48' ? '#ffffff' : '#1d3324'; // a körvonal külső szegélye
  function mask(s) { // az épület sziluettje színenként, és az átlátszósága a kattintáshoz
    let m = masks.get(s); if (m) return m;
    const src = s.m ? s.m[0] : s.c, c = document.createElement('canvas'), w = c.width = Math.ceil(s.w * 2), h = c.height = Math.ceil(s.h * 2), k = c.getContext('2d', { willReadFrequently: true }); k.imageSmoothingQuality = 'high'; k.drawImage(src, 0, 0, w, h);
    const px = k.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3];
    m = { a, w, h, col: {}, tint: q => m.col[q] ||= (() => { const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const n = t.getContext('2d'); n.drawImage(src, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = q; n.fillRect(0, 0, t.width, t.height); return t; })() };
    masks.set(s, m); return m;
  }
  function halo(list, x, y, col) { // körvonal az épület mögé rajzolva, így magát az épületet nem takarja
    const u = 1 / cam.z; for (const [q, r] of [[edge(col), 3.6 * u], [col, 2.4 * u]]) for (const s of list) { const t = mask(s).tint(q); for (let i = 0; i < 16; i++) g.drawImage(t, x - s.ox + Math.cos(i * Math.PI / 8) * r, y - s.oy + Math.sin(i * Math.PI / 8) * r, s.w, s.h); }
  }
  function hit(px, py) { // a képernyőn látható épület a mutató alatt
    if (!S) return null; const X = (px - W / 2) / cam.z + cam.x, Y = (py - H / 2) / cam.z + cam.y, dep = b => b.x + b.y + D.BUILDINGS[b.type].w + D.BUILDINGS[b.type].h;
    for (const b of [...S.buildings].sort((p, q) => dep(q) - dep(p))) { const s = bsprite(b.type), m = mask(s), [x, y] = iso(b.x, b.y), a = Math.round((X - x + s.ox) * 2), c = Math.round((Y - y + s.oy) * 2); for (const [i, j] of [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]]) if (a + i >= 0 && c + j >= 0 && a + i < m.w && c + j < m.h && m.a[(c + j) * m.w + a + i] > 90) return b; }
    return null;
  }

  // --- állatok és járművek ---
  function animal(kind, flip) {
    return sprite('a' + kind + flip, 30, 26, 15, 21, c => {
      if (flip) c.scale(-1, 1); dot(c, 0, 0, 8, '#1b254522', 2.6);
      const legs = (h, w, col) => { for (const x of [-w, -w + 2.4, w - 2.4, w]) line(c, x, -h, x, -.3, col, 1.4); };
      if (kind === 'tehen') { legs(6, 5, '#7b5233'); c.fillStyle = '#a5683c'; c.beginPath(); c.roundRect(-7.5, -13, 14.5, 8, 3); c.fill(); dot(c, -2, -10, 2.8, '#f8efe0', 2.2); dot(c, 8.4, -13, 2.9, '#a5683c', 2.5); dot(c, 10.3, -12.1, 1.5, '#f0cdb4'); line(c, 7.2, -15, 6.4, -17, '#efe6d0', 1); line(c, 9.2, -15.2, 10, -17, '#efe6d0', 1); }
      if (kind === 'juh') { legs(5, 3.6, '#4b3f3a'); for (const [x, y] of [[-4, -7], [0, -8.4], [4, -7], [0, -6]]) dot(c, x, y, 3.5, y < -8 ? '#fffdf6' : '#ece6d8', 3); dot(c, 7.3, -8.6, 2, '#4b3f3a', 2.4); }
      if (kind === 'malac') { legs(4, 4, '#d58d86'); dot(c, 0, -6, 6.6, '#efb0a6', 4); dot(c, 6.6, -6.8, 2.8, '#f3bcb2'); dot(c, 9, -6.4, 1.2, '#d58d86'); }
      if (kind === 'tyuk') { line(c, 0, -2.5, 0, 0, '#e0a030', 1); dot(c, 0, -4.6, 3.3, '#fbf4e6', 2.6); poly(c, [[-2, -5], [-5, -8.4], [-3.6, -3.6]], '#e6d8bf'); dot(c, 2.8, -7.4, 1.5, '#fbf4e6'); dot(c, 2.8, -9, .9, '#d8302a'); poly(c, [[4, -7.8], [5.8, -7.1], [4, -6.7]], '#eaa72c'); }
    });
  }
  // --- járművek: saját koordináta-rendszerben (u előre, v oldalra, z felfelé; mezőben mérve) ---
  const UP = 39, heading = new Map();
  function rig(cx, cy, ang, k, lift) {
    const ca = Math.cos(ang), sa = Math.sin(ang), c = g;
    const P = (u, v, z) => iso(cx + (u * ca - v * sa) * k, cy + (u * sa + v * ca) * k, z * k * UP + lift);
    const near = ca - sa >= 0 ? 1 : -1, front = ca + sa >= 0; // melyik oldala, illetve vége néz felénk
    const seen = (nu, nv, nz) => .612 * (nu * ca - nv * sa + nu * sa + nv * ca) + .5 * nz > .001;
    const tone = (col, nu, nv, nz) => lit(col, Math.max(0, nz) * .2 + (1 - Math.abs(nz)) * (-.3 + .27 * Math.max(0, nu * sa + nv * ca)) - (nz < 0 ? .3 : 0));
    // konvex oldalprofil (u, z; óramutató járásával egyező sorrend) kihúzva v0 és v1 között
    function prof(pts, v0, v1, col, o = {}) {
      const a = o.alpha ?? 1; c.globalAlpha = a;
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], du = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(du, dz), nu = -dz / l, nz = du / l; if (!seen(nu, 0, nz)) return; const f = [P(p[0], v0, p[1]), P(q[0], v0, q[1]), P(q[0], v1, q[1]), P(p[0], v1, p[1])]; poly(c, f, tone(o.top && nz > .8 ? o.top : col, nu, 0, nz)); if (o.edge) outline(f, o.edge, o.lw); });
      const s = pts.map(p => P(p[0], near > 0 ? v1 : v0, p[1])); poly(c, s, tone(col, 0, near, 0)); if (o.edge) outline(s, o.edge, o.lw); c.globalAlpha = 1;
    }
    function outline(pts, col, w = 1) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.stroke(); }
    const block = (u0, u1, v0, v1, z0, z1, col, o) => prof([[u0, z0], [u0, z1], [u1, z1], [u1, z0]], v0, v1, col, o);
    const rod = (a, b, col, w) => { const p = P(...a), q = P(...b); line(c, p[0], p[1], q[0], q[1], col, w * k); };
    const disc = (u, v, z, r, col) => { c.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, p = P(u + Math.cos(a) * r, v, z + Math.sin(a) * r); i ? c.lineTo(...p) : c.moveTo(...p); } c.closePath(); c.fillStyle = col; c.fill(); };
    function wheel(u, v, r, w, rim, roll) { // gumi bordákkal, színes felnivel
      const out = v + near * w / 2, inn = v - near * w / 2; for (let i = 0; i <= 6; i++) disc(u, inn + (out - inn) * i / 6, r, r, i < 6 ? '#22242e' : '#343743');
      const n = r > .19 ? 14 : 11; for (let i = 0; i < n; i++) { const a = roll / r + i / n * 6.2832, x = Math.cos(a), z = Math.sin(a); if (seen(x, 0, z)) rod([u + x * r, inn, r + z * r], [u + Math.cos(a + .16) * r, out, r + Math.sin(a + .16) * r], '#4b4f5e', 1.5); rod([u + x * r * .8, out, r + z * r * .8], [u + x * r * .97, out, r + z * r * .97], '#22242e', 1.1); }
      disc(u, out, r, r * .62, lit(rim, -.28)); disc(u, out, r, r * .54, rim); for (let i = 0; i < 6; i++) { const a = roll / r + i * 1.0472; disc(u + Math.cos(a) * r * .34, out, r + Math.sin(a) * r * .34, r * .085, lit(rim, -.4)); } disc(u, out, r, r * .15, '#eceef4');
    }
    function fender(u, v0, v1, r, z, col) { // íves sárvédő
      const N0 = 9, A = i => Math.PI * (.06 + .9 * i / N0), q = i => [u + Math.cos(A(i)) * r, z + Math.sin(A(i)) * r];
      for (let i = 0; i < N0; i++) { const a = q(i), b = q(i + 1), m = (A(i) + A(i + 1)) / 2; if (seen(Math.cos(m), 0, Math.sin(m))) poly(c, [P(a[0], v0, a[1]), P(b[0], v0, b[1]), P(b[0], v1, b[1]), P(a[0], v1, a[1])], tone(col, Math.cos(m), 0, Math.sin(m))); }
      c.strokeStyle = lit(col, -.12); c.lineWidth = 1.7 * k; c.beginPath(); for (let i = 0; i <= N0; i++) { const a = q(i), p = P(a[0], near > 0 ? Math.max(v0, v1) : Math.min(v0, v1), a[1]); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke();
    }
    return { P, near, front, prof, block, rod, disc, wheel, fender };
  }
  const HITCHED = new Set(['till', 'weed', 'sow', 'spray']);
  const GLASS = '#a9d6ea', DARK = '#2c2f3b';
  function implement(m, type, roll, crop) { // vontatott munkagépek
    const { block, prof, rod, disc, wheel, near } = m, tines = (n, w, fn) => { for (let i = 0; i < n; i++) fn(near * (-w + 2 * w * i / (n - 1))); };
    rod([-.42, 0, .2], [-.62, 0, .2], '#4c505f', 2.6);
    if (type === 'till') { tines(4, .36, v => { rod([-.7, v, .24], [-.78, v, .03], '#59607a', 2.4); prof([[-.86, 0], [-.8, .15], [-.68, .06], [-.7, 0]], v - .035, v + .035, '#b9c3d2'); }); block(-.72, -.64, -.42, .42, .22, .28, '#3f62b5'); }
    else if (type === 'weed') { tines(7, .52, v => { rod([-.66, v, .24], [-.8, v, .12], '#6b7082', 1.5); rod([-.8, v, .12], [-.7, v, .0], '#aab2c2', 1.5); }); block(-.7, -.63, -.58, .58, .22, .27, '#e9a820'); }
    else if (type === 'sow') { wheel(-.72, -near * .42, .12, .07, '#e8e2d0', roll); tines(6, .32, v => rod([-.74, v, .24], [-.82, v, .0], '#50566a', 1.5)); prof([[-.8, .24], [-.92, .46], [-.54, .46], [-.64, .24]], -.38, .38, '#3f9b57', { top: '#245c35' }); wheel(-.72, near * .43, .12, .07, '#e8e2d0', roll); }
    else if (type === 'spray') { wheel(-.8, -near * .24, .17, .08, '#f0b429', roll); prof([[-1.04, .27], [-1.09, .38], [-1.02, .5], [-.68, .5], [-.61, .38], [-.66, .27]], -.2, .2, '#eef3f7', { top: '#dfe8ef' }); block(-.88, -.8, -.06, .06, .5, .54, '#3f7fc4'); rod([-1.1, -.85, .3], [-1.1, .85, .3], '#d8432f', 2.2); rod([-1.1, 0, .46], [-1.1, .6, .3], '#8a90a2', 1); rod([-1.1, 0, .46], [-1.1, -.6, .3], '#8a90a2', 1); c_spray(m); wheel(-.8, near * .24, .17, .08, '#f0b429', roll); }
    else { const fert = type === 'fert', col = fert ? '#b06a35' : '#4c78c0'; wheel(-.94, -near * .25, .15, .09, '#e8e2d0', roll); prof([[-1.22, .2], [-1.27, .44], [-.62, .44], [-.67, .2]], -.24, .24, col, { top: fert ? '#5d4229' : crop || '#d8b45a' }); if (!fert) { const p = m.P(-.94, 0, .46); dot(g, p[0], p[1], 11, lit(crop || '#d8b45a', .08), 5); } else disc(-1.29, 0, .22, .09, '#cfd4de'); wheel(-.94, near * .25, .15, .09, '#e8e2d0', roll); }
  }
  function c_spray(m) { g.globalAlpha = .4; for (let i = 0; i < 9; i++) { const v = -.8 + i * .2, a = m.P(-1.1, v, .28), b = m.P(-1.16, v - .07, .02), d = m.P(-1.16, v + .07, .02); poly(g, [a, b, d], '#d9effa'); } g.globalAlpha = 1; }
  function tractor(m, d, roll, job, crop) {
    const { block, prof, rod, disc, wheel, fender, near, front, P } = m, col = d.color, rim = d.rate > 6 ? '#f3f1e6' : '#f0c53a';
    const side = s => { wheel(.37, s * .2, .145, .1, rim, roll); wheel(-.24, s * .27, .25, .15, rim, roll); fender(-.24, s * .17, s * .36, .285, .25, col); };
    const imp = () => job && implement(m, job, roll, crop);
    if (front) imp(); side(-near);
    block(-.4, .52, -.08, .08, .13, .24, '#3a3d49');
    const hood = () => {
      prof([[.02, .22], [.02, .47], [.34, .45], [.53, .38], [.57, .3], [.55, .2]], -.115, .115, col); // lekerekített orr
      const s = near * .117; for (let i = 0; i < 4; i++) rod([.2 + i * .055, s, .27], [.2 + i * .055, s, .37], lit(col, -.45), 1.2); rod([.05, s, .245], [.5, s, .225], '#f7f3e4', 1.5);
      if (front) { for (let i = 0; i < 4; i++) rod([.565, -.06 + i * .04, .22], [.565, -.06 + i * .04, .31], DARK, 1.6); for (const v of [-.085, .085]) { const p = P(.555, v, .345); dot(g, p[0], p[1], 1.9, '#fff3b8', 1.6); } }
      rod([.27, -near * .06, .44], [.27, -near * .06, .7], '#454956', 2.6); rod([.27, -near * .06, .69], [.24, -near * .06, .73], '#6a6f80', 2.2);
    };
    const cab = () => {
      block(-.42, .03, -.15, .15, .22, .4, col); rod([-.26, 0, .4], [-.27, 0, .53], '#35538f', 6); const h = P(-.25, 0, .6); dot(g, h[0], h[1], 3.1, '#e9b98f'); dot(g, h[0], h[1] - 2.2, 3.5, '#d9b25a', 1.7); rod([-.06, 0, .42], [-.12, 0, .52], DARK, 1.4);
      prof([[-.41, .4], [-.37, .76], [-.02, .76], [.04, .4]], -.165, .165, GLASS, { alpha: .5 }); prof([[-.41, .4], [-.37, .76], [-.02, .76], [.04, .4]], -.165, .165, GLASS, { alpha: .22, edge: DARK, lw: 1.3 });
      const e = [[-.41, .4], [-.37, .76], [-.02, .76], [.04, .4]].map(q => P(q[0], near * .165, q[1])); g.strokeStyle = DARK; g.lineWidth = 1.4; g.beginPath(); e.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.stroke();
      prof([[-.44, .76], [-.41, .82], [-.02, .82], [.05, .76]], -.19, .19, col); const b = P(-.3, 0, .85); dot(g, b[0], b[1], 1.8, '#f5a623', 2.2);
    };
    if (front) { cab(); hood(); } else { hood(); cab(); }
    side(near); if (!front) imp();
  }
  function combine(m, d, roll, work) {
    const { block, prof, rod, disc, wheel, near, front, P } = m, col = d.color;
    const side = s => { wheel(-.5, s * .2, .13, .09, '#f3f1e6', roll); wheel(.16, s * .28, .22, .15, '#f3f1e6', roll); };
    const W = work ? .6 : .34, header = () => { // vágóasztal forgó motollával; úton összecsukva
      prof([[.52, .03], [.5, .22], [.6, .22], [.86, .03]], -W, W, '#c8483a'); const a = work ? T * 5 : roll * 4; for (let i = 0; i < 6; i++) { const q = a + i * 1.0472, u = .76 + Math.cos(q) * .11, z = .22 + Math.sin(q) * .11; rod([u, -W + .03, z], [u, W - .03, z], i % 2 ? '#f3d36a' : '#d9a92f', 1.5); } for (const s of [-near, near]) { rod([.5, s * (W - .01), .24], [.76, s * (W - .01), .22], '#8d2f26', 2); disc(.76, s * (W - .01), .22, .035, '#eceef4'); }
    };
    const body = () => { prof([[-.72, .24], [-.78, .4], [-.68, .56], [.12, .6], [.2, .5], [.2, .2]], -.21, .21, col); const s = near * .212; rod([-.66, s, .34], [.14, s, .34], '#f7f3e4', 2); for (let i = 0; i < 4; i++) rod([-.6 + i * .06, s, .42], [-.6 + i * .06, s, .51], lit(col, -.45), 1.3); prof([[-.44, .57], [-.5, .7], [.06, .7], [.02, .59]], -.2, .2, lit(col, -.1), { top: '#e3bd57' }); rod([-.02, near * .2, .66], [-.72, near * .24, .68], '#d5dae4', 3.4); };
    const cab = () => { block(.18, .42, -.16, .16, .22, .4, col); const h = P(.27, 0, .58); rod([.26, 0, .4], [.26, 0, .52], '#3f7a4d', 6); dot(g, h[0], h[1], 3, '#e9b98f'); dot(g, h[0], h[1] - 2.2, 3.3, '#c9563f', 1.6); prof([[.17, .4], [.17, .74], [.4, .74], [.47, .4]], -.17, .17, GLASS, { alpha: .55, edge: DARK, lw: 1.3 }); prof([[.13, .74], [.16, .8], [.42, .8], [.47, .74]], -.19, .19, col); const b = P(.2, 0, .83); dot(g, b[0], b[1], 1.8, '#f5a623', 2.2); prof([[.38, .16], [.38, .3], [.56, .2], [.56, .08]], -.1, .1, '#4a4e5c'); };
    if (!front) header(); side(-near); if (front) { body(); cab(); } else { cab(); body(); } side(near); if (front) header();
  }
  // Épület mellett a gép kirajzolt helye annyival húzódik el, hogy a vágóasztal vagy a szórókeret ne lógjon a falba; a szimulációt nem érinti.
  const shifts = new Map();
  function clearance(X, Y, a, u0, u1, half, sh) { // u0…u1: a kinyúló rész hossza a haladási irányban, half: fél szélessége, mezőben; sh: az eddigi elhúzódás
    const c = Math.cos(a), s = Math.sin(a), nu = Math.ceil((u1 - u0) / .1), nw = Math.ceil(half / .05);
    for (let k = 0; k < 6; k++) { // a legmélyebben belógó épületmezőből kitolja, amíg van ilyen
      const hit = new Map(); for (let i = 0; i <= nu; i++) for (let q = 0; q <= nw; q++) { const u = u0 + (u1 - u0) * i / nu, w = half * (2 * q / nw - 1), px = X + sh[0] + u * c - w * s, py = Y + sh[1] + u * s + w * c, x = Math.floor(px), y = Math.floor(py); if (!Sim.inside(x, y) || !S.bid[Sim.at(x, y)]) continue; const h = hit.get(y * N + x) || [x, y, 9e9, -9e9, 9e9, -9e9]; h[2] = Math.min(h[2], px); h[3] = Math.max(h[3], px); h[4] = Math.min(h[4], py); h[5] = Math.max(h[5], py); hit.set(y * N + x, h); }
      let best = null; for (const [x, y, x0, x1, y0, y1] of hit.values()) { const m = []; if (X < x) m.push([x - x1, 0]); if (X > x + 1) m.push([x + 1 - x0, 0]); if (Y < y) m.push([0, y - y1]); if (Y > y + 1) m.push([0, y + 1 - y0]); m.sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1])); if (m[0] && (!best || Math.abs(m[0][0] + m[0][1]) > Math.abs(best[0] + best[1]))) best = m[0]; }
      if (!best) break; sh = [sh[0] + best[0] + Math.sign(best[0]) * .01, sh[1] + best[1] + Math.sign(best[1]) * .01];
    }
    return Math.hypot(...sh) < 1.2 ? sh : [0, 0];
  }
  function vehicle(v) {
    const d = D.VEHICLES[v.type], k = d.rate > 6 ? 1.22 : 1, j = v.job && S.jobs.find(q => q.id === v.job), work = v.st === 'work', bob = work ? Math.sin(T * 19) * .25 : 0;
    let a = heading.get(v.id) ?? v.a; const df = Math.atan2(Math.sin(v.a - a), Math.cos(v.a - a)); a += df * Math.min(1, DT * 9); heading.set(v.id, a); // lágy kanyarodás
    const comb = d.kind === 'kombajn', wide = work && j?.type === 'spray', ease = Math.max(0, 1 - DT * 6), was = (shifts.get(v.id) || [0, 0]).map(q => q * ease); // a visszatérés lágy
    const sh = comb ? clearance(v.x + .5, v.y + .5, a, -.85 * k, .94 * k, (work ? .625 : .36) * k, was) : wide ? clearance(v.x + .5, v.y + .5, a, -1.25 * k, -.6 * k, .87 * k, was) : was; shifts.set(v.id, sh);
    const x = v.x + .5 + sh[0], y = v.y + .5 + sh[1], photo = Photo.state === 'ok', m = rig(x, y, a, k, bob), roll = (v.x * Math.cos(v.a) + v.y * Math.sin(v.a)) / k;
    if (!photo) { const sh = [[-.55, -.38], [.62, -.3], [.62, .3], [-.55, .38]].map(q => m.P(q[0], q[1], 0)); g.globalAlpha = .22; poly(g, sh, '#141a3c'); g.globalAlpha = 1; }
    const f = j && Sim.fieldById(S, j.field), type = j && v.st !== 'home' ? j.type : null, cargo = f && { burgonya: '#b98d55', paprika: '#d8302a', paradicsom: '#e0402f', dinnye: '#3d7f49', szolo: '#5b2f78', alma: '#cf3029', lucerna: '#6aa552' }[f.crop];
    if (photo) {
      const imp = d.kind !== 'traktor' || !type ? null : HITCHED.has(type) ? type : type === 'fert' ? 'fert' : Photo.sprite('m_' + f?.crop) ? f.crop : 'lucerna';
      Photo.vehicle(g, v.type + (comb && !work ? '_ut' : ''), a, d.kind === 'traktor' ? roll * 24 : work ? T * 14 : roll * 14, x, y, k, bob, imp, cam.z * dpr, imp === 'spray' && work ? (px, py, i, e) => { for (let n = 0; n < 3; n++) { const t = (T * 2.2 + i * .37 + n / 3) % 1; g.globalAlpha = .34 * (1 - t); cloud(px, py - 8.5 * e * (1 - t), .7 + t * 1.5, '#e6f3fb'); } g.globalAlpha = 1; } : null);
    } else if (d.kind === 'traktor') tractor(m, d, roll, type, cargo); else combine(m, d, roll, work);
    if (v.st === 'park' || !DT) return; const at = (u, w) => [x + (u * Math.cos(a) - w * Math.sin(a)) * k, y + (u * Math.sin(a) + w * Math.cos(a)) * k];
    if (Math.random() < DT * 7) puff(...(d.kind === 'traktor' ? at(.24, -m.near * .06) : at(-.7, 0)), (d.kind === 'traktor' ? .76 : .56) * k * UP, '#8f95a5', .9, .32);
    if (work && Math.random() < DT * 12 && j.type !== 'spray') puff(...at(d.kind === 'traktor' ? -.9 : -.8, Math.random() * .6 - .3), 2, j.type === 'harvest' ? '#ecd9a2' : '#c9a987', 1.5, .3);
  }
  // --- teherautó: az út jobb oldalán halad, a raktár felőli oldalon parkol, a hazatérő kikerüli a parkolókat ---
  const lanes = new Map();
  function truck(v) {
    let [a, ox, oy] = lanes.get(v.id) || [v.a, 0, 0]; a += Math.atan2(Math.sin(v.a - a), Math.cos(v.a - a)) * Math.min(1, DT * 8);
    const i = Sim.at(Math.round(v.x), Math.round(v.y)), sq = v.y === 9 && v.x > 36.5, w = S.terr[i] === 1 ? .08 : !S.road[i] ? 0 : v.st === 'stop' ? -.32 : sq && v.st === 'back' ? -.2 : .2, e = Math.min(1, DT * 6); ox += (-Math.sin(v.a) * w - ox) * e; oy += (Math.cos(v.a) * w - oy) * e; if (!lanes.has(v.id) && lanes.size > 50) lanes.clear(); lanes.set(v.id, [a, ox, oy]);
    const x = v.x + .5 + ox, y = v.y + .5 + oy;
    if (Photo.state === 'ok') Photo.vehicle(g, 'teher' + (v.load ? '_' + v.load : ''), a, (v.x * Math.cos(v.a) + v.y * Math.sin(v.a)) * 14, x, y, 1, 0, null, cam.z * dpr);
    else {
      const m = rig(x, y, a, 1, 0), roll = v.x + v.y, bed = () => { m.block(-.66, .2, -.23, .23, .2, .33, '#2c8a50', { top: v.load ? { gabona: '#d8b45a', lada: '#d8432f', aru: '#e6d8bf' }[v.load] : '#5d4229' }); if (v.load) m.block(-.6, .14, -.19, .19, .33, .45, { gabona: '#d8b45a', lada: '#c98b4a', aru: '#e6d8bf' }[v.load]); }, cab = () => { m.block(.25, .62, -.21, .21, .14, .36, '#2c8a50'); m.block(.27, .54, -.19, .19, .36, .54, GLASS, { top: '#f3f1e6' }); };
      for (const u of [.43, -.42]) m.wheel(u, -m.near * .19, .105, .07, '#f3f1e6', roll); if (m.front) { bed(); cab(); } else { cab(); bed(); } for (const u of [.43, -.42]) m.wheel(u, m.near * .19, .105, .07, '#f3f1e6', roll);
    }
    if (DT && v.st !== 'stop' && Math.random() < DT * 5) puff(x - Math.cos(a) * .66, y - Math.sin(a) * .66, 4, '#8f95a5', .8, .26);
  }

  // --- járókelők: az utcák szélén sétálnak, a főtéren elidőznek; csak látvány, nem mentődik ---
  let folk = { houses: null, list: [] };
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], EDGE = .41;
  function street(x, y) { return x >= 33 && x < 47 && y >= 2 && y < 14 && S.road[Sim.at(x, y)]; }
  function stroll(p) { // a következő pont: az úton tovább, vissza csak zsákutcából
    if (p.sq) { const free = p.mid ? p.sq : p.sq.slice(0, 1), [x, y] = free[Math.floor(Math.random() * free.length)]; p.mid = !p.mid; p.to = [x + .15 + Math.random() * .7, y + .15 + Math.random() * .7]; p.wait = Math.random() < .5 ? 1 + Math.random() * 5 : 0; return; }
    const o = [0, 1, 2, 3].filter(d => street(p.x + DIRS[d][0], p.y + DIRS[d][1])), f = o.filter(d => d !== (p.d + 2) % 4), l = f.length ? f : o; if (!l.length) { p.dead = true; return; }
    p.d = l.includes(p.d) && Math.random() < .55 ? p.d : l[Math.floor(Math.random() * l.length)]; const [a, b] = DIRS[p.d]; p.x += a; p.y += b; p.to = [p.x + .5 - b * p.edge, p.y + .5 + a * p.edge]; p.wait = Math.random() < .08 ? 1 + Math.random() * 3 : 0;
  }
  function walk(dt, town, add, vis) {
    if (folk.houses !== S.houses || folk.lvl !== S.lvl) folk = { houses: S.houses, lvl: S.lvl, list: [] }; // szintlépéskor a tér beépítése is változik
    const L = folk.list, n = D.TOWN.folk[S.lvl], out = n * (S.wx.rain > 0 ? .35 : S.wx.temp < 0 ? .6 : 1);
    if (L.length < n) { const st = []; for (let y = 2; y < 14; y++) for (let x = 33; x < 47; x++) if (street(x, y)) st.push([x, y]); while (st.length && L.length < n) {
      const [x, y] = st[Math.floor(Math.random() * st.length)], p = { k: (L.length + (L.length >> 2)) % 4, x, y, d: Math.floor(Math.random() * 4), edge: EDGE - Math.random() * .06, v: .2 + Math.random() * .1, a: 0, al: 0, st: Math.random() * 4, wait: 0 };
      if (town.square && L.length % 4 === 3) { const [qx, qy, w, h] = town.square, all = []; for (let j = qy; j < qy + h; j++) for (let i = qx; i < qx + w; i++) if (!town.tiles.has(Sim.at(i, j))) all.push([i, j]); const hub = all.find(([i, j]) => all.filter(([u, v]) => Math.abs(u - i) + Math.abs(v - j) === 1).length > 1) || all[0]; if (hub) p.sq = [hub, ...all.filter(([u, v]) => Math.abs(u - hub[0]) + Math.abs(v - hub[1]) === 1)]; } // középről minden szabad mező egyenesen elérhető
      stroll(p); [p.px, p.py] = p.to; stroll(p); L.push(p);
    } }
    L.length = Math.min(L.length, n);
    L.forEach((p, i) => {
      p.al = Math.max(0, Math.min(1, p.al + (i < out ? dt : -dt))); if (p.dead || !p.al && i >= out) return;
      const dx = p.to[0] - p.px, dy = p.to[1] - p.py, d = Math.hypot(dx, dy), go = p.v * dt * (p.k === 2 ? 1.25 : 1); let still = false;
      if (d > go) { p.px += dx / d * go; p.py += dy / d * go; p.a = Math.atan2(dy, dx); p.st += go * 13; } else if ((p.wait -= dt) > 0) still = true; else stroll(p);
      if (!vis(p.px - .5, p.py - .5)) return;
      add(Math.floor(p.px) + Math.floor(p.py) + .4, () => { g.globalAlpha = p.al; const [x, y] = iso(p.px, p.py); if (Photo.state === 'ok') Photo.animal(g, 'ember' + p.k, p.a, still ? 4 : Math.floor(p.st) & 3, x, y, cam.z * dpr); else { line(g, x, y, x, y - 4, '#2c2f3b', 1.8); line(g, x, y - 4, x, y - 8, ['#3f62b5', '#d8432f', '#e0a52c', '#cfc8b8'][p.k], 2.8); dot(g, x, y - 10, 1.6, '#e9b98f'); } g.globalAlpha = 1; });
    });
  }
  let soft = new Map(); // puha szélű füst- és porfelhő
  function cloud(x, y, r, col) { let c = soft.get(col); if (!c) { c = document.createElement('canvas'); c.width = c.height = 48; const k = c.getContext('2d'), q = k.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, col); q.addColorStop(.45, col + '99'); q.addColorStop(1, col + '00'); k.fillStyle = q; k.fillRect(0, 0, 48, 48); soft.set(col, c); } r *= 2.3; g.drawImage(c, x - r, y - r, r * 2, r * 2); }
  function puff(x, y, z, col, r, al) { if (bits.length < 160) bits.push({ x, y, z, col, al, t: 1, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: r * (.8 + Math.random() * .7) }); }

  // --- kamera ---
  function resize() { dpr = Math.min(3, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; }
  const toScreen = (x, y, z = 0) => { const [a, b] = iso(x, y, z); return [(a - cam.x) * cam.z + W / 2, (b - cam.y) * cam.z + H / 2]; };
  const toTile = (px, py) => { const a = (px - W / 2) / cam.z + cam.x, b = (py - H / 2) / cam.z + cam.y; return [(a / TW + b / TH) / 2, (b / TH - a / TW) / 2]; };
  function clampCam() { cam.z = Math.max(.35, Math.min(3.2, cam.z)); cam.x = Math.max(-N * TW, Math.min(N * TW, cam.x)); cam.y = Math.max(0, Math.min(N * 2 * TH, cam.y)); }
  function zoomAt(px, py, k) { const [x, y] = toTile(px, py); cam.z *= k; clampCam(); const [a, b] = iso(x, y); cam.x = a - (px - W / 2) / cam.z; cam.y = b - (py - H / 2) / cam.z; clampCam(); R.fly = null; }
  function flyTo(x, y) { const [a, b] = iso(x, y); R.fly = [a, b]; }

  const LAYER = { water: f => ['#d9b06a', '#2f6fd0', f.water], nutr: f => ['#e4d3a8', '#5b3a86', f.nutr], health: f => ['#d8432f', '#3f9b57', f.crop ? Math.min(1, Sim.condOf(f) * 1.25) * (1 - f.dmg) : .5], weeds: f => ['#e9efdf', '#b3402f', Math.max(f.weeds, f.pests, f.dis)] };

  // --- képkocka ---
  function frame(state, dt, alpha) {
    S = state; T += dt; DT = alpha === 0 ? 0 : dt; const q = Sim.date(S); setMonth(q.m); snow += ((S.wx.temp < 0 && (S.wx.kind === 'snow' || snow > .3) ? 1 : 0) - snow) * Math.min(1, dt * .8);
    if (R.fly) { const k = Math.min(1, dt * 7); cam.x += (R.fly[0] - cam.x) * k; cam.y += (R.fly[1] - cam.y) * k; if (Math.hypot(R.fly[0] - cam.x, R.fly[1] - cam.y) < 1) R.fly = null; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const sky = g.createLinearGradient(0, 0, 0, H), gray = S.wx.rain > 0 ? .5 : 0; sky.addColorStop(0, mix('#a9c8ea', '#8a97ad', gray)); sky.addColorStop(1, mix('#e8eff6', '#bcc6d2', gray)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (Photo.state === 'load') return; const photo = Photo.state === 'ok', town = Sim.town(S);
    g.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (W / 2 - cam.x * cam.z), dpr * (H / 2 - cam.y * cam.z)); g.lineCap = g.lineJoin = 'round';
    const A = iso(0, N), B = iso(N, N), C = iso(N, 0), dn = (p, h) => [p[0], p[1] + h]; // a terepasztal pereme
    poly(g, [A, B, dn(B, 46), dn(A, 46)], '#8a6448'); poly(g, [B, C, dn(C, 46), dn(B, 46)], '#6d4c38'); poly(g, [A, B, dn(B, 9), dn(A, 9)], lit(GRASS[month], -.22)); poly(g, [B, C, dn(C, 9), dn(B, 9)], lit(GRASS[month], -.36)); poly(g, [dn(A, 24), dn(B, 24), dn(B, 28), dn(A, 28)], '#a57d5b'); poly(g, [dn(B, 24), dn(C, 24), dn(C, 28), dn(B, 28)], '#805c45');
    const fm = new Map(S.fields.map(f => [f.id, f])), jm = new Map(); for (const j of S.jobs) if (j.i > 0 && !jm.has(j.field)) jm.set(j.field, j);
    const ord = new Map(), add = (k, fn) => { const l = ord.get(k); l ? l.push(fn) : ord.set(k, [fn]); };
    const vis = (x, y) => { const [a, b] = toScreen(x + .5, y + .5); return a > -60 * cam.z && a < W + 60 * cam.z && b > -30 * cam.z && b < H + 90 * cam.z; };
    if (photo) { Photo.ground(g, S, cam, W, H, dpr, month, snow, town); photoTiles(); } else plainTiles();
    function layerTile(f, x, y, px, py) {
      if (f && f.kind === 'arable' && LAYER[R.layer]) { const [a, b, v] = LAYER[R.layer](f); add(x + y + .5, () => { g.globalAlpha = .72; poly(g, [[px, py], [px + 32, py + 16], [px, py + 32], [px - 32, py + 16]], mix(a, b, Math.max(0, Math.min(1, v)))); g.globalAlpha = 1; }); }
    }
    function arable(f, x, y, px, py, h) {
        const j = jm.get(f.id), r = y - f.y, c = x - f.x, idx = r * f.w + (r % 2 ? f.w - 1 - c : c), done = j && idx < j.i;
        let soil = f.crop ? 'crop' : f.tilled ? 'till' : f.stubble ? 'stub' : 'raw', cr = f.crop, k = cr ? Math.min(5, Math.floor(f.growth / D.CROPS[cr].need * 5)) : 0;
        if (cr && D.CROPS[cr].perennial && (f.done || month < 2 || month > 10)) k = 0;
        if (done) { if (j.type === 'till') { soil = 'till'; cr = null; } if (j.type === 'sow') { soil = 'crop'; cr = null; } if (j.type === 'harvest' && !D.CROPS[cr].perennial) { soil = 'stub'; cr = null; } }
        photo ? Photo.soil(g, soil, x, y, (r ? 0 : 1) | (c === f.w - 1 ? 2 : 0) | (r === f.h - 1 ? 4 : 0) | (c ? 0 : 8), cam.z * dpr) : blit(soilTile(soil), px, py);
        if (cr) { const v = h > .5 ? 1 : 0, s = photo ? null : cropSprite(cr, k, v), dm = f.dmg > .35; add(x + y, () => { if (dm) g.globalAlpha = .55; if (photo) Photo.crop(g, cr, k, v, px, py, cam.z * dpr); else blit(s, px, py); g.globalAlpha = 1; }); }
        if (f.irr && h > .86 && T % 3 < 2) add(x + y, () => { g.strokeStyle = '#d8f0ffcc'; g.lineWidth = 1; for (let n = 0; n < 5; n++) { const a = T * 3 + n * 1.26; g.beginPath(); g.moveTo(px, py + 4); g.quadraticCurveTo(px + Math.cos(a) * 9, py - 12, px + Math.cos(a) * 18, py + 14 + Math.sin(a) * 8); g.stroke(); } });
    }
    function photoTiles() {
      const trees = [], lays = [];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = y * N + x; if (!S.fid[i] && S.terr[i] !== 2 && S.terr[i] !== 1 || !vis(x, y)) continue; const f = S.fid[i] && fm.get(S.fid[i]), [px, py] = iso(x, y), h = hash(x, y);
        if (f && f.kind === 'arable') { arable(f, x, y, px, py, h); lays.push([f, x, y, px, py]); }
        else if (S.terr[i] === 2) trees.push([x, y, h]);
        else if (S.terr[i] === 1 && !S.road[i] && h > .5 && !(month < 2 && snow > .5)) { const w = Math.sin(T * .9 + x * 2.3 + y * 1.7) * .5 + .5; g.strokeStyle = `rgba(235,246,250,${.22 * w})`; g.lineWidth = .7; g.beginPath(); for (let n = 0; n < 3; n++) { const a = px - 12 + hash(x + n, y) * 20 + w * 3, b = py + 9 + n * 5; g.moveTo(a, b); g.quadraticCurveTo(a + 4, b - 1.2, a + 8, b); } g.stroke(); }
      }
      Photo.stamp(g, 'snow', snow); Photo.stamp(g, 'shade', S.wx.rain > 0 ? .2 : .42);
      for (const l of lays) layerTile(...l);
      for (const [x, y, h] of trees) { const s = Photo.sprite(Photo.tree(x, y, h, month, snow > .5)), [a, b, k] = Photo.treeAt(x, y); add(x + y, () => Photo.draw(g, s, a, b, cam.z * dpr, k)); }
    }
    function photoPasture(f) {
      const px = cam.z * dpr, x1 = f.x + f.w, y1 = f.y + f.h, put = (n, x, y, o) => { if (vis(Math.min(x, N - 1), Math.min(y, N - 1))) add(x + y + o, () => Photo.draw(g, Photo.sprite(n), ...iso(x, y), px)); };
      for (let x = f.x; x <= x1; x++) for (const y of [f.y, y1]) { put('karo', x, y, -.6); if (x < x1) put('kerites_x', x, y, -.5); }
      for (let y = f.y; y <= y1; y++) for (const x of [f.x, x1]) { if (y > f.y && y < y1) put('karo', x, y, -.6); if (y < y1) put('kerites_y', x, y, -.5); }
      for (let i = 0; i < Math.min(f.count, 40); i++) { // lassan sétál, aztán megáll legelni
        const u = hash(i, f.id), v = hash(f.id + 9, i * 3), p = T * .11 + u * 20, b = Math.floor(p), e = Math.min(1, (p - b) / .6), t = .4 * (b + e * e * (3 - 2 * e)) + u * 20, A = t * (.6 + v) + v * 9, B = t * (.5 + u) + u * 7;
        const ax = f.x + .4 + (f.w - .8) * (.5 + .5 * Math.sin(A)), ay = f.y + .4 + (f.h - .8) * (.5 + .5 * Math.cos(B)), dir = Math.atan2(-Math.sin(B) * (.5 + u) * (f.h - .8), Math.cos(A) * (.6 + v) * (f.w - .8)), fr = e < 1 ? Math.floor(T * 4 + i) & 3 : 4;
        add(Math.floor(ax) + Math.floor(ay) + .4, () => Photo.animal(g, f.animal, dir, fr, ...iso(ax, ay), px));
      }
    }
    function plainTiles() { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!vis(x, y)) continue; const i = y * N + x, [px, py] = iso(x, y), h = hash(x, y), f = S.fid[i] && fm.get(S.fid[i]);
      if (S.road[i]) { const r = (a, b) => Sim.inside(a, b) && S.road[b * N + a]; blit(roadTile((r(x, y - 1) ? 1 : 0) | (r(x + 1, y) ? 2 : 0) | (r(x, y + 1) ? 4 : 0) | (r(x - 1, y) ? 8 : 0), S.terr[i] === 1), px, py); continue; }
      if (S.terr[i] === 1) {
        const ice = month < 2 && snow > .5, w = Math.sin(T * 1.1 + x * .9 + y * 1.3) * .5 + .5; poly(g, [[px, py - .6], [px + 32.7, py + 16], [px, py + 32.7], [px - 32.7, py + 16]], ice ? '#c5dbe8' : mix('#3f88c5', '#59a3d8', w * .6));
        if (!ice && h > .55) { g.strokeStyle = `rgba(255,255,255,${.15 + .3 * w})`; g.lineWidth = 1; g.beginPath(); g.moveTo(px - 7 + w * 4, py + 14); g.quadraticCurveTo(px + w * 4, py + 11, px + 7 + w * 4, py + 14); g.stroke(); }
        const sh = '#e2d2a3', l = (a, b) => Sim.inside(a, b) && S.terr[b * N + a] !== 1; g.strokeStyle = sh; g.lineWidth = 3; g.beginPath(); if (l(x, y - 1)) { g.moveTo(px, py); g.lineTo(px + 32, py + 16); } if (l(x - 1, y)) { g.moveTo(px, py); g.lineTo(px - 32, py + 16); } g.stroke(); g.lineWidth = 1.6; g.beginPath(); if (l(x + 1, y)) { g.moveTo(px + 32, py + 16); g.lineTo(px, py + 32); } if (l(x, y + 1)) { g.moveTo(px - 32, py + 16); g.lineTo(px, py + 32); } g.stroke(); continue;
      }
      if (f && f.kind === 'arable') { arable(f, x, y, px, py, h); }
      else { blit(grassTile(Math.floor(h * 5)), px, py); if (S.terr[i] === 2) { const t = tree(h < .3 ? 0 : h < .72 ? 1 : 2), ox = (hash(y, x) - .5) * 14; add(x + y, () => blit(t, px + ox, py + 17)); } }
      if (snow > .05 && !S.bid[i]) { g.globalAlpha = snow * (f ? .5 : .72); poly(g, [[px, py - .5], [px + 32.6, py + 16], [px, py + 32.5], [px - 32.6, py + 16]], '#f3f7fb'); g.globalAlpha = 1; }
      layerTile(f, x, y, px, py);
    } }
    // birtokhatár, eladó föld
    const Q = N / D.P, quad = (x, y, w, h) => [iso(x, y), iso(x + w, y), iso(x + w, y + h), iso(x, y + h)];
    for (let p = 0; p < Q * Q; p++) {
      const x = p % Q * D.P, y = Math.floor(p / Q) * D.P, st = Sim.parcelState(S, p), edge = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
      if (st === 'own') { g.strokeStyle = '#ffffffd0'; g.lineWidth = 1.8; g.setLineDash([7, 5]); const o = (a, b) => a >= 0 && b >= 0 && a < Q && b < Q && S.owned[b * Q + a], X = p % Q, Y = Math.floor(p / Q), c = quad(x, y, 8, 8); if (!o(X, Y - 1)) edge(c[0], c[1]); if (!o(X + 1, Y)) edge(c[1], c[2]); if (!o(X, Y + 1)) edge(c[3], c[2]); if (!o(X - 1, Y)) edge(c[0], c[3]); g.setLineDash([]); }
      else if (R.tool === 'land') { const hv = R.hover && Sim.inside(...R.hover) && Sim.parcelOf(...R.hover) === p; g.globalAlpha = st === 'sale' ? (hv ? .62 : .34) : .3; poly(g, quad(x, y, 8, 8), st === 'sale' ? '#f0b429' : '#2b5134'); g.globalAlpha = 1; if (st === 'sale') { const [a, b] = iso(x + 4, y + 4); add(1e6, () => tag(a, b, R.money(Sim.parcelPrice(S, p)), S.cash >= Sim.parcelPrice(S, p) ? '#2b5134' : '#b3402f')); } }
    }
    // kijelölés: a tábla kerete és a hatókör a talajon fekszik, az épületet a körvonala jelöli
    const mk = R.tool === 'raze' ? R.hover && R.over && { ...R.over, col: '#f0b429' } : !R.tool && R.sel && { ...R.sel, col: snow > .4 ? '#1f8a48' : '#ffffff' }; // havon a fehér nem látszana
    if (mk && mk.t === 'field') { const f = fm.get(mk.id); if (f) { const p = quad(f.x, f.y, f.w, f.h); g.globalAlpha = .1; poly(g, p, mk.col); g.globalAlpha = 1; for (const [c, w] of [[edge(mk.col), 5], [mk.col, 2.6]]) { g.strokeStyle = c; g.lineWidth = w / cam.z; g.beginPath(); p.forEach((k, i) => i ? g.lineTo(...k) : g.moveTo(...k)); g.closePath(); g.stroke(); } } }
    if (mk && mk.t === 'bld' && !R.tool) { const b = Sim.bldById(S, mk.id), d = b && D.BUILDINGS[b.type]; if (d && d.r) ring(b.x + .5, b.y + .5, d.r, '#2f6fd0'); }
    tileMark(true);
    // legelők kerítése és állatai
    for (const f of S.fields) if (f.kind === 'pasture') {
      if (photo) { photoPasture(f); continue; }
      const post = (x, y) => add(x + y - .6, () => { const [a, b] = iso(x, y); line(g, a, b, a, b - 9, '#8a6547', 1.8); }), rail = (x, y, X, Y) => add(x + y - .5, () => { const a = iso(x, y), b = iso(X, Y); for (const z of [4, 7.5]) line(g, a[0], a[1] - z, b[0], b[1] - z, '#b08a62', 1.2); });
      for (let x = f.x; x <= f.x + f.w; x++) for (const y of [f.y, f.y + f.h]) { post(x, y); if (x < f.x + f.w) rail(x, y, x + 1, y); }
      for (let y = f.y; y <= f.y + f.h; y++) for (const x of [f.x, f.x + f.w]) { post(x, y); if (y < f.y + f.h) rail(x, y, x, y + 1); }
      for (let i = 0; i < Math.min(f.count, 40); i++) { const u = hash(i, f.id), v = hash(f.id + 9, i * 3), t = T * .08 + u * 20, ax = f.x + .4 + (f.w - .8) * (.5 + .5 * Math.sin(t * (.6 + v) + v * 9)), ay = f.y + .4 + (f.h - .8) * (.5 + .5 * Math.cos(t * (.5 + u) + u * 7)), fl = Math.cos(t * (.6 + v) + v * 9) - (-Math.sin(t * (.5 + u) + u * 7)) < 0 ? 1 : 0; add(Math.floor(ax) + Math.floor(ay) + .4, () => blit(animal(f.animal, fl), ...iso(ax, ay))); }
    }
    const roofSnow = (n, x, y) => { if (photo && snow > .02) { g.globalAlpha = Math.min(1, snow); blit(Photo.sprite(n + '_ho'), ...iso(x, y)); g.globalAlpha = 1; } }; // hó a tetőkön, a talajéval együtt nő és olvad
    for (const b of S.buildings) { const d = D.BUILDINGS[b.type]; add(b.x + b.y + d.w + d.h - 2 + .3, () => { if (mk && mk.t === 'bld' && mk.id === b.id) halo(photo && snow > .02 ? [bsprite(b.type), Photo.sprite(b.type + '_ho')] : [bsprite(b.type)], ...iso(b.x, b.y), mk.col); blit(bsprite(b.type), ...iso(b.x, b.y)); roofSnow(b.type, b.x, b.y); }); }
    for (const o of town.list) add(o.x + o.y + o.w + o.h - 2 + .3, () => { blit(o.t[0] === 'h' && o.t.length === 2 ? house(+o.t[1]) : bsprite(o.t), ...iso(o.x, o.y)); roofSnow(o.t, o.x, o.y); });
    for (const [x, y] of town.lamps) add(x + y - .2, () => { blit(bsprite('lampa'), ...iso(x + .9, y + .1)); roofSnow('lampa', x + .9, y + .1); });
    for (const v of S.vehicles) if (v.st !== 'park' && !(v.hold > 0)) add(Math.round(v.x) + Math.round(v.y) + .6, () => vehicle(v));
    for (const v of S.trucks || []) add(Math.round(v.x) + Math.round(v.y) + .6, () => truck(v));
    walk(dt, town, add, vis);
    for (const e of S.fx) add(e.type === 'hail' ? 1e5 : Math.floor(e.x + e.y) + .8, () => {
      const [x, y] = iso(e.x, e.y);
      if (e.type === 'twister') for (let i = 0; i < 16; i++) { const a = T * 9 + i * .8, r = 4 + i * 2.5; g.fillStyle = `rgba(${95 + i * 4},${100 + i * 4},${120 + i * 4},.42)`; g.beginPath(); g.ellipse(x + Math.sin(a) * (2 + i * .5), y - i * 9, r, r * .4, 0, 0, 7); g.fill(); }
      if (e.type === 'fire') for (let i = 0; i < 14; i++) { const k = (T * 1.6 + i * .37) % 1, a = hash(i, 4) * 70 - 35, b = hash(4, i) * 30 - 15; dot(g, x + a, y + b - k * 26, 6 * (1 - k), k < .4 ? '#ffd34a' : '#e8622c', 8 * (1 - k)); }
      if (e.type === 'hail') { g.strokeStyle = '#ffffffdd'; g.lineWidth = 2; for (let i = 0; i < 70; i++) { const k = (T * 2.6 + hash(i, 1)) % 1, a = hash(i, 2) * 360 - 180, b = hash(3, i) * 180 - 90; dot(g, x + a, y + b - (1 - k) * 160, 1.7, '#fff'); } }
    });
    for (const k of [...ord.keys()].sort((a, b) => a - b)) if (k < 1e6) for (const fn of ord.get(k)) fn();
    for (const b of bits) { b.t -= dt * 1.4; b.z += dt * 11; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.max(0, b.t) * b.al; const [x, y] = iso(b.x, b.y, b.z); if (photo) cloud(x, y, b.r * (2 - b.t), b.col); else dot(g, x, y, b.r * (2 - b.t), b.col); } g.globalAlpha = 1; bits = bits.filter(b => b.t > 0);
    // táblajelzők
    if (!R.tool) for (const f of S.fields) { const m = mark(f); if (m) { const [x, y] = iso(f.x + f.w / 2, f.y + f.h / 2, 30 + Math.sin(T * 3) * 2); pin(x, y, m); } }
    if (!R.tool || R.tool === 'road') for (const b of S.buildings) if (!Sim.linked(S, b)) { const d = D.BUILDINGS[b.type], [x, y] = iso(b.x + d.w / 2, b.y + d.h / 2, 46 + Math.sin(T * 3) * 2); pin(x, y, 'road'); }
    overlay(); for (const fn of ord.get(1e6) || []) fn();
    // időjárás
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const w = S.wx;
    if (w.rain > 0) { const n = Math.min(260, 60 + w.rain * 12); if (w.kind === 'snow') { for (let i = 0; i < n; i++) { const x = (hash(i, 1) * W + Math.sin(T + i) * 20 + T * 14) % W, y = (hash(2, i) * H + T * (40 + hash(i, 3) * 40)) % H; dot(g, x, y, 1 + hash(i, 7) * 1.8, '#ffffffd0'); } } else { g.fillStyle = 'rgba(40,52,92,.10)'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(214,230,248,.5)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < n; i++) { const x = (hash(i, 1) * (W + 100) - T * 120 % W + W) % (W + 60), y = (hash(2, i) * H + T * 900) % H; g.moveTo(x, y); g.lineTo(x - 3, y + 15); } g.stroke(); if (w.kind === 'storm' && Math.sin(T * 1.7) * Math.sin(T * 5.3) > .955) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, 0, W, H); } } }
  }
  function mark(f) { if (f.kind !== 'arable') return null; if (Sim.isRipe(f)) return S.jobs.some(j => j.field === f.id) ? null : 'ripe'; if (!f.crop && !f.plan.length && !S.jobs.some(j => j.field === f.id)) return 'idle'; if (f.crop && f.growth > 5 && f.water < D.CROPS[f.crop].water - .28) return 'dry'; if (f.crop && Math.max(f.weeds, f.pests, f.dis) > .5) return 'bug'; return null; }
  function pin(x, y, m) { const col = { ripe: '#f0b429', idle: '#2b5134', dry: '#2f7fd0', bug: '#d8432f', road: '#b4581c' }[m], k = Math.max(1, 1.1 / cam.z); g.save(); g.translate(x, y); g.scale(k, k); poly(g, [[-4, 7], [4, 7], [0, 13]], '#fff'); dot(g, 0, 0, 10, '#fff'); dot(g, 0, 0, 8, col); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1.7; g.beginPath(); if (m === 'ripe') { g.moveTo(-3.4, .4); g.lineTo(-1, 3); g.lineTo(3.8, -2.8); g.stroke(); } else if (m === 'idle') { g.moveTo(-3.6, 0); g.lineTo(3.6, 0); g.moveTo(0, -3.6); g.lineTo(0, 3.6); g.stroke(); } else if (m === 'dry') { g.moveTo(0, -4.6); g.quadraticCurveTo(5.4, 2.6, 0, 3.8); g.quadraticCurveTo(-5.4, 2.6, 0, -4.6); g.fill(); } else if (m === 'road') { g.moveTo(-1.6, -4); g.lineTo(-4, 4); g.moveTo(1.6, -4); g.lineTo(4, 4); g.moveTo(0, -3); g.lineTo(0, -1.4); g.moveTo(0, 1); g.lineTo(0, 3); g.stroke(); } else { g.moveTo(0, -4); g.lineTo(0, 1); g.moveTo(0, 3.7); g.lineTo(0, 3.8); g.stroke(); } g.restore(); }
  function tag(x, y, text, col) { const k = 1 / cam.z; g.save(); g.translate(x, y); g.scale(k, k); g.font = '600 13px "Avenir Next","Segoe UI",sans-serif'; const w = g.measureText(text).width + 18; g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -13, w, 26, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 1); g.restore(); }
  function ring(x, y, r, col) { const [a, b] = iso(x, y); g.fillStyle = col + '1f'; g.strokeStyle = col; g.lineWidth = 1.8; g.setLineDash([6, 5]); g.beginPath(); g.ellipse(a, b, r * TW * 1.414, r * TH * 1.414, 0, 0, 7); g.fill(); g.stroke(); g.setLineDash([]); }
  function area(x, y, w, h, col, fill = .28) { const p = [iso(x, y), iso(x + w, y), iso(x + w, y + h), iso(x, y + h)]; g.globalAlpha = fill; poly(g, p, col); g.globalAlpha = 1; g.strokeStyle = col; g.lineWidth = 2.2 / Math.min(1.4, cam.z); g.beginPath(); p.forEach((k, i) => i ? g.lineTo(...k) : g.moveTo(...k)); g.closePath(); g.stroke(); }
  function tileMark(ground) { // egyetlen mező jelölése a talajon, hogy ne fusson át a fán; épületen felül marad, különben nem látszana
    const h = R.hover, t = R.tool; if (!h || !['road', 'tree', 'raze', 'arable', 'pasture'].includes(t) || R.drag || t === 'raze' && R.over || !Sim.inside(...h) || ground === !!S.bid[h[1] * N + h[0]]) return;
    area(...h, 1, 1, t === 'raze' ? '#f0b429' : Sim.owns(S, ...h) ? '#3fae5a' : '#d8432f');
  }
  function overlay() {
    const h = R.hover; if (!h || !R.tool || !Sim.inside(...h)) return; const ok = '#3fae5a', no = '#d8432f';
    if (R.tool === 'arable' || R.tool === 'pasture') { const a = R.drag || h, x = Math.min(a[0], h[0]), y = Math.min(a[1], h[1]), w = Math.abs(a[0] - h[0]) + 1, d = Math.abs(a[1] - h[1]) + 1; if (R.drag) { const c = Sim.canField(S, x, y, w, d), cost = w * d * (R.tool === 'arable' ? 8 : 14) + (c.trees || 0) * 15; area(x, y, w, d, c.ok ? ok : no); tag(...iso(x + w / 2, y + d / 2, 10), c.ok ? `${w}×${d} ${tr('acres')} · ${R.money(cost)}` : tr(c.why), c.ok ? '#2b5134' : '#b3402f'); } }
    else if (D.BUILDINGS[R.tool]) { const d = D.BUILDINGS[R.tool], c = Sim.canBuild(S, R.tool, ...h); if (d.r) ring(h[0] + .5, h[1] + .5, d.r, '#2f6fd0'); area(...h, d.w, d.h, c.ok ? ok : no); g.globalAlpha = .75; blit(bsprite(R.tool), ...iso(...h)); g.globalAlpha = 1; if (!c.ok) tag(...iso(h[0] + d.w / 2, h[1] + d.h / 2, -26), tr(c.why), '#b3402f'); else if (d.link && !Sim.touches(S, R.tool, ...h)) tag(...iso(h[0] + d.w / 2, h[1] + d.h / 2, -26), tr('Needs a road to the village'), '#8a5a1c'); }
    tileMark(false);
  }
  function minimap(c, state) {
    const seen = Sim.town(state).tiles, k = c.getContext('2d'), n = c.width / N, sale = '#ffffff40'; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, f = state.fid[i] && Sim.fieldById(state, state.fid[i]); k.fillStyle = state.road[i] ? '#eadbb4' : state.bid[i] > 0 || seen.has(i) ? '#c65a3e' : state.terr[i] === 1 ? '#4a93cf' : f ? (f.kind === 'pasture' ? '#a9d27a' : Sim.isRipe(f) ? '#f0b429' : f.crop ? '#4f9a45' : '#8a5f3f') : state.terr[i] === 2 ? '#5c8f4c' : GRASS[Math.max(0, month)]; k.fillRect(x * n, y * n, n + .5, n + .5); if (!Sim.owns(state, x, y)) { k.fillStyle = '#2b51342e'; k.fillRect(x * n, y * n, n + .5, n + .5); } }
    k.strokeStyle = '#fff'; k.lineWidth = 2; k.beginPath(); [[0, 0], [W, 0], [W, H], [0, H]].forEach(([a, b], i) => { const [x, y] = toTile(a, b); i ? k.lineTo(x * n, y * n) : k.moveTo(x * n, y * n); }); k.closePath(); k.stroke();
  }
  function icon(id) { // terménykép a paneleken, a táblák rajzaiból
    if (Photo.icon(id)) return Photo.icon(id);
    const c = document.createElement('canvas'); c.width = c.height = 96; const k = c.getContext('2d'); k.scale(3, 3); k.lineCap = 'round';
    if (D.GOODS[id]) { dot(k, 16, 18, 10, { tej: '#eef3f7', gyapju: '#ece6d8', tojas: '#e2b28c', hus: '#d9776a', liszt: '#e8dcc0', olaj: '#e0a52c', bor: '#7a1f38', sajt: '#eab94a' }[id]); return c.toDataURL(); }
    if (id === 'szolo') { for (const [x, y] of [[11, 13], [16, 13], [21, 13], [13.5, 17.5], [18.5, 17.5], [16, 22]]) dot(k, x, y, 3.2, y > 17 ? '#5b2f78' : '#74419a'); line(k, 16, 10, 16, 5, '#7a5638', 1.6); dot(k, 20, 7, 3.6, '#5a9a45', 2.4); }
    else if (id === 'alma') { dot(k, 12.8, 18, 6.6, '#d8302a', 7.6); dot(k, 19.2, 18, 6.6, '#c42822', 7.6); dot(k, 11, 15, 1.8, '#f08a7c', 2.4); line(k, 16, 12, 17, 6, '#7a5638', 1.6); dot(k, 20.4, 7.6, 3.4, '#5a9a45', 1.9); }
    else { const z = { kukorica: 1.25, napraforgo: 1.45, buza: 1.9, repce: 1.75, paradicsom: 1.7 }[id] || 2.3; k.translate(16, 28); k.scale(z, z); PLANT[id](k, 0, 0, id === 'szoja' || id === 'burgonya' || id === 'repce' || id === 'napraforgo' ? .85 : 1, 0); }
    return c.toDataURL();
  }
  function shot(kind, id) { if (Photo.shot(id)) return Photo.shot(id); const s = kind === 'b' ? bsprite(id) : animal(id, 0), c = document.createElement('canvas'), z = kind === 'b' ? 1.9 : 6, d = D.BUILDINGS[id] || { w: 1, h: 1 }; c.width = 192; c.height = 144; const k = c.getContext('2d'), f = kind === 'b' ? (/silo|viz|allomas/.test(id) ? 1.75 : z / Math.max(1, (d.w + d.h) / 2.6) * 1.15) : z; const tall = id === 'silo' || id === 'viztorony' || id === 'allomas', [a, b] = kind === 'b' ? iso(d.w / 2, d.h / 2, tall ? 26 : 12) : [0, -8]; k.translate(96 - a * f, 76 - b * f); k.drawImage(s.c, -s.ox * f, -s.oy * f, s.w * f, s.h * f); return c.toDataURL(); }
  addEventListener('resize', resize); resize();
  Object.assign(R, { frame, hit, toTile, toScreen, zoomAt, flyTo, clampCam, minimap, icon, shot, cv }); root.R = R;
})(globalThis);
