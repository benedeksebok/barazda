// Kezelőfelület, bevitel, mentés és a fő ciklus.
(function (root) {
  const { D, Sim, R, Snd, T, L } = root, $ = id => document.getElementById(id);
  let s = null, speed = 1, panel = null, goods = false, last = 0, uiT = 0, saveT = 0, seenLog = 0, market = 'buza', tipCrop = null, held = false, helpBack = false, overShown = false, clock = 0, renaming = 0, chartAt = -1;
  const SPEEDS = [0, .5, 1.5, 4.5]; // nap / másodperc
  const ZOOM = 1.35; // kezdő nagyítás, a kerek gomb is erre áll vissza
  const KEY = 'barazda2.mentes.', OLD = 'barazda.mentes.'; // a korábbi verzió mentéseit csak olvassa, felülírni nem írja felül
  const fmt = n => ({ format: v => v.toLocaleString(L.hu ? 'hu-HU' : 'en-US', { maximumFractionDigits: n }) }), nf = fmt(0), nf1 = fmt(1), nf2 = fmt(2), tons = v => v > 0 && v < 1 ? nf2.format(v) : v < 20 ? nf1.format(v) : nf.format(v);
  const money = D.usd;
  R.money = money;
  const P = { sprout: 'M12 21v-9M12 12c0-4.500 3-7 8-7 0 4.500-3 7-8 7M12 16c0-3.500-2.500-5.500-7-5.500 0 3.500 2.500 5.500 7 5.500', hand: 'M5 3l14 8-6 2-3 6z', arable: 'M3 20c4-8 4-10 5-16M9 20c1-8 2-10 2-16M15 20c-1-8-1-10-1-16M21 20c-4-8-4-10-4-16', pasture: 'M4 21V7l2-3 2 3v14M16 21V7l2-3 2 3v14M2 11h20M2 16h20', road: 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3', tree: 'M12 22v-7M12 2a6 6 0 0 1 5 9 4.500 4.500 0 0 1-3 5h-4a4.500 4.500 0 0 1-3-5 6 6 0 0 1 5-9z', build: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', land: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', raze: 'M4 20l9-9M11 5l8 8M9 7l4-4 8 8-4 4z',
    market: 'M4 9h16l-1.500 11h-13zM8 9l3-6M16 9l-3-6M10 13v4M14 13v4', money: 'M4 20V10M10 20V4M16 20v-7M22 20H2', gear: 'M7 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM18 19a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM4 11V5h7l2 6h6v3M11 16h4.500', jobs: 'M9 6h12M9 12h12M9 18h12M3 6l1.500 1.500L7 5M3 12l1.500 1.500L7 11M3 18h3', log: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5', cloud: 'M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-1A4.500 4.500 0 0 1 17 18z', rain: 'M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3', storm: 'M7 13a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 13M13 11l-3 5h4l-3 5', snow: 'M7 13a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 13zM8 17v.01M12 17v.01M16 17v.01M10 21v.01M14 21v.01',
    plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', pause: 'M8 5v14M16 5v14', menu: 'M4 7h16M4 12h16M4 17h16', snd: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6', mute: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4', x: 'M6 6l12 12M18 6L6 18', good: 'M4 12l5 5L20 6', bad: 'M12 3l10 18H2zM12 10v5M12 18v.01', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.01', goal: 'M5 21V4h13l-3 4 3 4H5',
    tech: 'M12 3l2.500 5.500 6 .700-4.500 4 1.200 6L12 16.200 6.800 19.200 8 13.200l-4.500-4 6-.700z', village: 'M3 21V11l5-4 5 4v10M13 21v-7h8v7M17 14V9l-2-2M2 21h20M7 21v-4h2v4', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4' };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const img = {}, cimg = id => `<img class="cr" src="${img[id] ||= R.icon(id)}" alt="">`, shot = (k, id) => img[k + id] ||= R.shot(k, id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FLAG = { // rajzolt zászlók: a zászlóemojik Windowson nem jelennek meg
    hu: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><path fill="#fff" d="M0 0h60v40H0z"/><path fill="#ce2939" d="M0 0h60v13.33H0z"/><path fill="#477050" d="M0 26.67h60V40H0z"/></svg>',
    en: '<svg class="flag" viewBox="0 0 60 40" aria-hidden="true"><clipPath id="uk"><path d="M30 20h30v20zv20H0zH0V0zV0h30z"/></clipPath><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40m0-40L0 40"/><path stroke="#c8102e" stroke-width="5" clip-path="url(#uk)" d="m0 0 60 40m0-40L0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/></svg>',
  };
  const btn = (act, label, o = {}) => `<button class="btn ${o.c || ''}" data-act="${act}" ${o.off ? 'disabled' : ''} ${o.t ? `title="${esc(o.t)}"` : ''}>${label}</button>`;
  const sw = (act, on, label) => `<button class="sw" data-act="${act}" aria-pressed="${!!on}"><span>${label}</span></button>`;
  const head = t => `<div class="head"><h2>${t}</h2><button class="x" data-act="close" aria-label="${T('Close')}">${ic('x')}</button></div>`;
  const bar = (v, col, mark) => `<div class="bar"><i style="width:${Math.round(Sim.clamp(v) * 100)}%;${col ? 'background:' + col : ''}"></i>${mark != null ? `<u style="left:${mark * 100}%"></u>` : ''}</div>`;
  const meter = (l, v, txt, col, mark) => `<div class="meter"><span>${l}</span>${bar(v, col, mark)}<span>${txt}</span></div>`;
  // Csak a ténylegesen megváltozott részeket cseréli, így a panel képei és görgetése a helyükön maradnak.
  function patch(a, b) {
    for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
    for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
    kids(a, b);
  }
  function kids(a, b) {
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => { const o = x[i]; if (!o) a.append(n); else if (o.nodeName !== n.nodeName) o.replaceWith(n); else if (n.nodeType === 1) patch(o, n); else if (o.data !== n.data) o.data = n.data; });
    for (const o of x.slice(y.length)) o.remove();
  }
  function set(el, html) { if (el._h === html || el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return; if (held && el.contains(held)) return; const a = document.activeElement, k = a && el.contains(a) && a.dataset.act; el._h = html; const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); if (k && document.activeElement?.dataset.act !== k) el.querySelector(`[data-act="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  const months = a => a.map(m => L.hu ? T(D.MONTHS[m]) : D.MONTHS[m].slice(0, 3)).join(', ');
  const N = id => T(D.ITEMS[id].name), n_ = id => N(id).toLowerCase(), fname = f => L.field(f.name), logText = l => L.fill(l.text, l.p);
  const day = d => { const q = Sim.date({ day: d ?? s.day }); return T('Year {0}, {1} {2}', q.y, T(D.MONTHS[q.m]), q.d); };
  const step2 = (act, txt, off) => `<span class="step"><button class="btn" data-act="${act}:-1" ${off ? 'disabled' : ''} aria-label="${T('Less')}">${ic('minus')}</button><b class="num">${txt}</b><button class="btn" data-act="${act}:1" aria-label="${T('More')}">${ic('plus')}</button></span>`;

  // ---------- HUD ----------
  const TOOLS = [[null, 'hand', 'Select'], ['arable', 'arable', 'Field'], ['pasture', 'pasture', 'Pasture'], ['road', 'road', 'Road'], ['tree', 'tree', 'Tree'], ['build', 'build', 'Build'], ['land', 'land', 'Land'], ['raze', 'raze', 'Demolish']];
  const PANELS = [['market', 'market', 'Market'], ['money', 'money', 'Finance'], ['gear', 'gear', 'Machines'], ['jobs', 'jobs', 'Jobs'], ['tech', 'tech', 'Upgrades'], ['village', 'village', 'Village'], ['log', 'log', 'News']];
  const buildOpen = () => R.tool === 'build' || !!D.BUILDINGS[R.tool];
  function hud() {
    const q = Sim.date(s), n = s.buildings.some(b => b.type === 'allomas') ? 7 : 3;
    set($('hud'), `<div class="money num ${s.cash < 0 ? 'neg' : ''}">${money(s.cash)}</div><div class="date num"><b>${day()}</b><div class="year"><i style="width:${Math.round(q.doy / 3.6)}%"></i></div></div>
      <div class="fc">${[s.wx, ...s.fc.slice(0, n)].map((w, i) => `<div title="${i ? (i === 1 ? T('Tomorrow') : T('In {0} days', i)) : T('Today')}${w.rain ? ', ' + T('{0} mm of rain', nf1.format(w.rain)) : ''}">${ic(w.kind)}<span class="num">${Math.round(w.temp)}°</span></div>`).join('')}</div><div class="sp"></div>
      <div class="speed" role="group" aria-label="${T('Speed')}">${[ic('pause'), '1×', '3×', '9×'].map((l, i) => `<button data-act="speed:${i}" class="${speed === i ? 'on' : ''}" aria-label="${i ? T('{0} speed', l) : T('Pause')}">${l}</button>`).join('')}</div>
      <button class="ib" data-act="sound" aria-label="${T(Snd.on ? 'Turn sound off' : 'Turn sound on')}">${ic(Snd.on ? 'snd' : 'mute')}</button><button class="ib" data-act="menu" aria-label="${T('Menu')}">${ic('menu')}</button>`);
    const count = { market: s.contracts.filter(c => !c.on || s.stock[c.crop] >= c.q).length, jobs: s.jobs.filter(j => j.wait).length, village: s.supply.filter(c => !c.on).length };
    set($('rail'), PANELS.map(([id, i, l]) => `<button data-act="panel:${id}" class="${panel === id ? 'on' : ''}">${ic(i)}${T(l)}${count[id] ? `<em>${count[id]}</em>` : ''}</button>`).join(''));
    set($('dock'), TOOLS.map(([id, i, l], k) => `<button data-act="tool:${id}" class="${id === 'build' ? (buildOpen() ? 'on' : '') : R.tool === id ? 'on' : ''}">${ic(i)}${T(l)}<kbd>${k + 1}</kbd></button>`).join(''));
    const g = Sim.goalOf(s), S = Sim.scen(s), live = S.f && !s.result;
    set($('goal'), (live ? `<b>${T(S.goal)}</b> <small>${T('until the end of year {0}', S.years)}</small>${bar(S.f(s), 'var(--sky)')}` : '') + (g ? `<div ${live ? 'class="also"' : ''}><b>${T(g.t)}</b>${g.r ? ` <span class="good">+${money(g.r)}</span>` : ''}<br><small>${T(g.wait?.(s) || g.h)}</small>${bar(g.f(s), 'var(--corn)')}</div>` : '')); $('goal').hidden = !g && !live;
    set($('layers'), [['none', 'Default'], ['water', 'Water'], ['nutr', 'Nutrients'], ['health', 'Condition'], ['weeds', 'Pests']].map(([k, l]) => `<button data-act="layer:${k}" class="${R.layer === k ? 'on' : ''}">${T(l)}</button>`).join(''));
    $('palette').hidden = !buildOpen(); if (buildOpen()) set($('palette'), Object.entries(D.BUILDINGS).filter(([k]) => k !== 'haz').map(([k, b]) => `<button data-act="tool:${k}" class="${R.tool === k ? 'on' : ''}" title="${esc(T(b.desc))}"><img src="${shot('b', k)}" alt="">${T(b.name)}<br><small>${money(b.cost)}</small></button>`).join('') + `<p>${T(D.BUILDINGS[R.tool]?.desc || 'Choose a building, then click where it should go.')}</p>`);
    set($('zoom'), `<button data-act="zoom:1" title="${T('Zoom in')}" aria-label="${T('Zoom in')}">${ic('plus')}</button><button class="home" data-act="zoom:0" title="${T('Reset zoom')}" aria-label="${T('Reset zoom')}"></button><button data-act="zoom:-1" title="${T('Zoom out')}" aria-label="${T('Zoom out')}">${ic('minus')}</button>`);
    R.minimap($('mini'), s);
  }

  // ---------- panelek ----------
  function priceChart(h) { const W = 356, H = 96, a = Math.min(...h) * .96, b = Math.max(...h) * 1.02, X = i => i / (h.length - 1) * (W - 78), Y = v => 8 + (1 - (v - a) / (b - a)) * (H - 26), l = h.length - 1; return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Prices over the past {0} weeks', h.length)}"><path d="M0 ${Y(b)}H${W - 78}M0 ${Y(a)}H${W - 78}" style="stroke:var(--line)"/><polyline points="${h.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" style="stroke:var(--plot)" stroke-width="2" stroke-linejoin="round"/><circle cx="${X(l)}" cy="${Y(h[l])}" r="4" style="fill:var(--plot);stroke:var(--bg)" stroke-width="2"/><g font-size="11" style="fill:var(--mute)"><text x="${W - 70}" y="14">max ${money(Math.max(...h))}</text><text x="${W - 70}" y="${H - 16}">min ${money(Math.min(...h))}</text><text x="0" y="${H - 2}">${T('{0} weeks ago', h.length)}</text><text x="${W - 78}" y="${H - 2}" text-anchor="end">${T('now')}</text></g></svg>`; }
  // Vagyon és készpénz havonta; az egér alatti hónap értékei a jelmagyarázatban olvashatók.
  const WC = { W: 356, H: 136, l: 2, r: 70 };
  function wealthChart() {
    const b = [...s.books, { day: s.day, cash: s.cash, worth: Sim.worth(s) }]; if (b.length < 3) return `<p><small>${T('The chart appears after two months.')}</small></p>`;
    const { W, H, l, r } = WC, all = b.flatMap(q => [q.cash, q.worth]), hi = Math.max(...all, 1), lo = Math.min(...all, 0), usd = 1000 / D.HUF, raw = (hi - lo) * usd / 3, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].find(k => k * mag >= raw) * mag / usd, top = Math.ceil(hi / st) * st, bot = Math.floor(lo / st) * st;
    const X = i => l + i / (b.length - 1) * (W - l - r), Y = v => 8 + (1 - (v - bot) / (top - bot)) * (H - 28), at = chartAt >= 0 && chartAt < b.length ? chartAt : b.length - 1, ticks = []; for (let v = bot; v <= top + st / 2; v += st) ticks.push(Math.abs(v) < st / 1e6 ? 0 : v);
    const path = k => b.map((q, i) => X(i).toFixed(1) + ',' + Y(q[k]).toFixed(1)).join(' '), S = [['worth', 'Net worth', 'var(--s1)'], ['cash', 'Cash', 'var(--s2)']];
    return `<div class="legend num">${S.map(([k, n, c]) => `<span><i style="background:${c}"></i>${T(n)} <b>${money(b[at][k])}</b></span>`).join('')}<small>${at === b.length - 1 ? T('now') : day(b[at].day)}</small></div>
      <svg class="wchart" data-n="${b.length}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Net worth and cash by month')}">${ticks.map(v => `<path d="M${l} ${Y(v).toFixed(1)}H${W - r}" style="stroke:${v ? 'var(--line)' : 'var(--off)'}"/><text x="${W - r + 7}" y="${(Y(v) + 4).toFixed(1)}">${money(v)}</text>`).join('')}${chartAt >= 0 ? `<path d="M${X(at).toFixed(1)} 8V${H - 20}" style="stroke:var(--mute)"/>` : ''}${S.map(([k, , c]) => `<polyline points="${path(k)}" fill="none" style="stroke:${c}" stroke-width="2" stroke-linejoin="round"/>`).join('')}${S.map(([k, , c]) => `<circle cx="${X(at).toFixed(1)}" cy="${Y(b[at][k]).toFixed(1)}" r="4.500" style="fill:${c};stroke:var(--bg)" stroke-width="2"/>`).join('')}<text x="${l}" y="${H - 3}">${day(b[0].day)}</text><text x="${W - r}" y="${H - 3}" text-anchor="end">${T('now')}</text></svg>`;
  }
  const priceStep = id => { const d = D.ITEMS[id].price * 1000 / D.HUF * .04, m = 10 ** Math.floor(Math.log10(d)); return D.kft(Math.max(1, [1, 2, 5, 10].find(k => k * m >= d) * m)); }, keepStep = id => { const l = D.GOODS[id]?.lot; return !l || l >= 10 ? 10 : l >= 4 ? 2 : l >= 1 ? .5 : .1; };
  const pick = (ids, act, sel, sub) => `<div class="pick">${ids.map(id => `<button data-act="${act}:${id}" class="${s.stock[id] >= .05 ? 'have' : ''}${id === sel ? ' now' : ''}"><img src="${img[id] ||= R.icon(id)}" alt="">${N(id)}<br><small class="num">${sub(id)}</small></button>`).join('')}</div>`;
  const PANEL = {
    market() {
      const c = Sim.capacity(s), h = s.market[market].hist, p = Sim.price(s, market), st = s.stock[market], ref = h[Math.max(0, h.length - 5)], ch = (p / ref - 1) * 100, u = s.rules[market] || {}, it = D.ITEMS[market], held = Sim.reserved(s, market) - (u.keep || 0), autos = Object.keys(D.ITEMS).filter(i => s.rules[i]?.on);
      const sub = id => `${money(Sim.price(s, id))}${s.stock[id] >= .05 ? ` · ${tons(s.stock[id])} t` : ''}`;
      return head(T('Market')) + s.contracts.map(k => { const have = s.stock[k.crop] >= k.q; return `<div class="item">${cimg(k.crop)}<div class="grow"><b>${T(k.who)}</b><br>${T('{0} t of {1}, {2}', nf1.format(k.q), n_(k.crop), money(k.pay))}<br><small>${T('Due: {0}', day(k.due))}${k.on ? ', ' + T('{0} t in stock', tons(s.stock[k.crop])) : ''}</small></div>${k.on ? btn('deliver:' + k.id, T('Deliver'), { c: have ? 'pri' : '', off: !have }) : btn('accept:' + k.id, T('Accept'), { c: 'pri', t: T('15% penalty if late') })}</div>`; }).join('') +
        `<div class="item">${cimg(market)}<div class="grow"><b>${N(market)}</b><br><small>${T('In stock: {0} t', tons(st))}${st > 0 && s.qual[market] ? ' · ' + T('quality {0}', Math.round(s.qual[market] * 100)) : ''}${it.age && st > 0 ? ' · ' + T('aged {0} years', nf1.format((s.age[market] || 0) / 360)) : ''}</small></div><div style="text-align:right"><span class="big num">${money(p)}</span> <small>${T('per t')}</small><br><small class="${ch >= 0 ? 'good' : 'badc'}">${T('{0}% in a month', (ch >= 0 ? '+' : '') + nf1.format(ch))}</small></div></div>${D.GOODS[market] ? `<p><small>${T(it.desc)}</small></p>` : ''}${priceChart(h)}
        <div class="row" style="margin:8px 0 10px">${[.25, .5, 1].map(k => btn(`sell:${market}:${k}`, k === 1 ? T('Sell all') : T('Sell {0}%', k * 100), { off: st <= 0, c: k === 1 ? 'pri' : '' })).join('')}</div>
        <div class="rule">${sw(`rule:${market}:on:0`, u.on, T('Sell automatically'))}${u.on ? `<div><span>${T('Only at or above')}</span>${step2(`rule:${market}:min`, u.min ? money(u.min) : T('any price'), !u.min)}</div>` : ''}<div><span>${T('Keep in reserve')}</span>${step2(`rule:${market}:keep`, `${nf1.format(u.keep || 0)} t`, !u.keep)}</div><small>${T('Automatic selling and processing never touch the reserve.')}${held > 0 ? ' ' + T('Another {0} t is set aside for orders.', tons(held)) : ''}</small></div>` + (autos.length ? `<div class="rule"><div><span>${T('Selling automatically now: {0}', `<b>${autos.map(n_).join(', ')}</b>`)}</span>${btn('autooff', T('Turn all off'), { c: 'pri' })}</div><small>${T('A small amount of these goods is sold every day.')}</small></div>` : '') +
        meter(T('Dry storage'), Sim.used(s, 'dry') / c.dry, `${nf.format(Sim.used(s, 'dry'))}/${c.dry} t`, 'var(--corn)') + meter(T('Cold storage'), Sim.used(s, 'cool') / c.cool, `${nf.format(Sim.used(s, 'cool'))}/${c.cool} t`, 'var(--sky)') + (c.cellar ? meter(T('Cellar'), Sim.used(s, 'cellar') / c.cellar, `${nf.format(Sim.used(s, 'cellar'))}/${c.cellar} t`, 'var(--nutr)') : '') +
        `<h3>${T('Crops')}</h3>${pick(Object.keys(D.CROPS), 'mk', market, sub)}<h3>${T('Products')}</h3>${pick(Object.keys(D.GOODS), 'mk', market, sub)}`;
    },
    money() {
      const lim = Sim.creditLimit(s), y = {}; for (const b of [...s.books.slice(-11).map(b => b.cats), s.ledger]) for (const k in b) y[k] = (y[k] || 0) + b[k]; const rows = Object.entries(y).sort((a, b) => b[1] - a[1]), sum = rows.reduce((a, r) => a + r[1], 0), top = Math.max(1, ...rows.map(r => Math.abs(r[1])));
      return head(T('Finance')) + `<small>${T('Net worth')}</small><div class="big num">${money(Sim.worth(s))}</div>${wealthChart()}<h3>${T('Loan')}</h3><p>${T('You owe {0} of a {1} limit, at 9% interest a year.', `<b>${money(s.debt)}</b>`, money(lim))}</p>${bar(lim ? s.debt / lim : 0, 'var(--red)')}<div class="row" style="margin-top:10px">${[3000, 15000].map(v => btn('borrow:' + D.kft(v), T('Borrow {0}', money(D.kft(v))), { off: s.debt + D.kft(v) > lim })).join('')}${btn('repay:' + D.kft(3000), T('Repay {0}', money(D.kft(3000))), { off: !s.debt || s.cash <= 0 })}${btn('repay:1e9', T('Repay all'), { off: !s.debt || s.cash <= 0 })}</div>
        <h3>${T('Insurance')}</h3>${sw('insure', s.insured, T('Crop insurance, {0} a month. Covers 60% of losses.', money(s.fields.filter(f => f.kind === 'arable').reduce((a, f) => a + Sim.area(f), 0) * 1.6)))}
        <h3>${T('Past 12 months')}</h3><table>${rows.map(([k, v]) => `<tr><td>${T(k)}</td><td style="width:38%;padding-left:10px"><div class="bar" style="background:none"><i style="width:${Math.abs(v) / top * 100}%;background:${v < 0 ? 'var(--red)' : 'var(--green)'}"></i></div></td><td class="num" style="width:88px">${v > 0 ? '+' : ''}${money(v)}</td></tr>`).join('')}<tr><td><b>${T('Balance')}</b></td><td></td><td class="num"><b class="${sum < 0 ? 'badc' : 'good'}">${sum > 0 ? '+' : ''}${money(sum)}</b></td></tr></table>`;
    },
    gear() {
      const c = Sim.capacity(s), J = id => s.jobs.find(j => j.id === id);
      return head(`${T('Machines')} <small>${T('{0}/{1} spaces', s.vehicles.length, c.veh)}</small>`) + (Sim.grip(s) < .85 ? `<p class="warnc"><small>${T('Muddy ground: off-road, machines are {0}% slower.', Math.round((1 - Sim.grip(s)) * 100))}</small></p>` : '') + `<div class="list">${s.vehicles.map(v => { const d = D.VEHICLES[v.type], j = J(v.job), sc = Sim.serviceCost(v), f = j && Sim.fieldById(s, j.field); return `<div><span style="width:12px;height:34px;border-radius:4px;background:${d.color}"></span><div class="grow"><b>${T(d.name)}</b> <small>${T(d.kind === 'kombajn' ? 'combine' : 'tractor')}</small><br><small>${j ? `${T(D.JOBS[j.type].name)}, ${f ? esc(fname(f)) : ''}` : T(v.st === 'park' ? 'In the shed' : 'Heading home')}</small>${bar(v.cond, v.cond < .35 ? 'var(--red)' : '')}</div>${btn('service:' + v.id, T('Service {0}', money(sc)), { off: v.cond > .95 })}${btn('sellv:' + v.id, T('Sell'), { c: 'dan', off: v.st !== 'park' })}</div>`; }).join('') || `<p>${T('You have no machines. Nothing gets done without them.')}</p>`}</div>${sw('autoserv', s.autoServ, T('Service automatically below 50% condition'))}<h3>${T('Dealer')}</h3><div class="list">${Object.entries(D.VEHICLES).map(([k, d]) => `<div><span style="width:12px;height:34px;border-radius:4px;background:${d.color}"></span><div class="grow"><b>${T(d.name)}</b><br><small>${T(d.desc)} ${T('{0} acres/day.', d.rate)}</small></div>${btn('buyv:' + k, money(d.cost), { c: 'pri', off: s.cash < d.cost || s.vehicles.length >= c.veh, t: s.vehicles.length >= c.veh ? T('No free space, build a machine shed') : '' })}</div>`).join('')}</div>`;
    },
    jobs() { const ok = (i, d) => s.jobs[i + d] && s.jobs[i + d].field !== s.jobs[i].field; return head(T('Jobs')) + (s.jobs.length ? `<p><small>${T('Free machines take the first job on the list.')}</small></p><div class="list">${s.jobs.map((j, i) => { const f = Sim.fieldById(s, j.field); return `<div><button class="grow" style="text-align:left" data-act="go:${f.id}"><b>${T(D.JOBS[j.type].name)}${j.crop ? ': ' + n_(j.crop) : ''}</b><br><small>${esc(fname(f))}. ${T(j.veh ? 'In progress' : j.wait || 'Waiting for the previous job')}</small>${bar(j.i / Sim.area(f))}</button><button class="x" data-act="mv:${j.id}:-1" ${ok(i, -1) ? '' : 'disabled'} aria-label="${T('Move up')}">${ic('up')}</button><button class="x" data-act="mv:${j.id}:1" ${ok(i, 1) ? '' : 'disabled'} aria-label="${T('Move down')}">${ic('down')}</button>${btn('cancel:' + j.id, T('Cancel'), { c: 'dan' })}</div>`; }).join('')}</div>` : `<p>${T('No jobs in the queue. Select a field and give it a task, or set up a crop rotation.')}</p>`); },
    tech() { return head(T('Upgrades')) + `<p><small>${T('Each one is a single purchase and works on the whole farm.')}</small></p><div class="list">${Object.entries(D.TECH).map(([k, t]) => { const own = s.tech[k], lock = s.lvl < t.lvl; return `<div><div class="grow"><b>${T(t.name)}</b><br><small>${T(t.desc)}${lock ? `<br><span class="warnc">${T('Available when the village is: {0}.', T(D.VILLAGE[t.lvl].name).toLowerCase())}</span>` : ''}</small></div>${own ? `<span class="good">${ic('good')}</span>` : btn('tech:' + k, money(t.cost), { c: 'pri', off: lock || s.cash < t.cost })}</div>`; }).join('')}</div>`; },
    village() {
      const l = D.VILLAGE[s.lvl], nx = D.VILLAGE[s.lvl + 1], q = Sim.date(s), S = Sim.scen(s), F = s.fair, have = Object.keys(D.ITEMS).filter(i => s.stock[i] >= .05).sort((a, b) => Sim.fairScore(s, b) - Sim.fairScore(s, a)), last = F.last;
      return head(T('Village')) + (S.f ? `<h3>${T(S.name)}</h3><p>${T(S.desc)}</p>${s.result ? `<p class="${s.result.won ? 'good' : 'badc'}"><b>${T(s.result.won ? 'Completed' : 'Not completed')}</b></p>` : bar(S.f(s), 'var(--sky)')}` : '') +
        `<h3>${T('Reputation')}</h3><p><b>${T(l.name)}</b>${nx ? ` · ${T('{0} of {1} points to the next level', s.rep, nx.rep)}` : ''}</p>${nx ? bar((s.rep - l.rep) / (nx.rep - l.rep), 'var(--corn)') : ''}<p style="margin-top:6px"><small>${T('An order is worth 1 point, a yearly contract 3, and a fair prize 1 to 3. Missed deadlines cost points.')}</small></p>
        <div class="list perks">${D.VILLAGE.map((v, i) => `<div class="${i > s.lvl ? 'off' : ''}">${ic(i > s.lvl ? 'minus' : 'good')}<div class="grow"><b>${T(v.name)}</b><br><small>${T(v.perk)}</small></div></div>`).join('')}</div>` +
        (s.lvl > 1 ? `<h3>${T('Yearly contracts')}</h3>` + (s.supply.map(k => `<div class="item">${cimg(k.crop)}<div class="grow"><b>${T(k.who)}</b><br>${T('{0} t of {1} a month, {2} per t', nf2.format(k.q), n_(k.crop), money(k.price))}<br><small>${k.on ? T('{0} deliveries left', k.left) + (k.miss ? ', ' + T('{0} missed', k.miss) : '') : T('Offer ends: {0}', day(k.exp))}</small></div>${k.on ? '' : btn('supply:' + k.id, T('Sign'), { c: 'pri' })}</div>`).join('') || `<p><small>${T('New offers arrive every January, based on last year’s harvest.')}</small></p>`) + (s.supply.some(k => !k.on) ? `<p><small>${T('Deliveries happen on their own on the 1st of each month. A missed one costs 20%, and after three the contract ends.')}</small></p>` : '') : '') +
        `<h3>${T('Harvest Fair, August 20')}</h3>` + (s.lvl > 0 ? (last ? `<p><small>${T('Year {0}: {1}, {2} points, place {3}.', last.y, N(last.id), last.me, last.place)} ${last.riv.map(v => `${v.n} ${v.v}`).join(', ')}</small></p>` : '') + (have.length ? `<p><small>${T('Choose what to enter. The score shows its quality; last year’s winner loses 10 points.')}</small></p><div class="pick">${have.map(id => `<button data-act="enter:${id}" class="${F.entry === id ? 'now' : ''}" aria-pressed="${F.entry === id}"><img src="${img[id] ||= R.icon(id)}" alt="">${N(id)}<br><small class="num">${T('{0} points', Sim.fairScore(s, id))}</small></button>`).join('')}</div>${F.entry ? `<p><small>${T('A small sample of your entry is set aside until the fair. It is only used if you sell or deliver the last of it yourself.')}</small></p>` : ''}` : `<p><small>${T('You need something in storage to enter.')}</small></p>`) : `<p><small>${T('You can enter once the village reaches the Village level. You have {0} of {1} reputation points.', s.rep, D.VILLAGE[1].rep)}</small></p>`);
    },
    log() { return head(T('News')) + `<div class="list">${s.log.map(l => `<div class="k-${l.kind}">${ic(l.kind === 'warn' ? 'bad' : l.kind)}<${l.x != null ? `button data-act="fly:${l.x}:${l.y}"` : 'div'} class="grow" style="text-align:left">${esc(logText(l))}<br><small>${day(l.day)}</small></${l.x != null ? 'button' : 'div'}></div>`).join('')}</div>`; },
  };

  // ---------- kijelölés ----------
  // Termények a jobb felső sarokban: a kijelölt tábla vagy épület adatlapja ideiglenesen a helyére kerül.
  function goodsPanel() {
    const sel = !!R.sel && !R.tool, open = goods && !sel, b = $('cropsBtn'); set(b, ic('sprout') + T('Crops')); b.hidden = open; b.classList.toggle('side', sel); $('goods').hidden = !open; if (!open) return; $('game').classList.add('insp');
    const cur = panel === 'market' ? market : null, sub = id => money(Sim.price(s, id)) + (s.stock[id] >= .05 ? `<br>${tons(s.stock[id])} t` : '');
    set($('goodsBody'), head(T('Crops')) + pick(Object.keys(D.CROPS), 'show', cur, sub) + `<h3>${T('Products')}</h3>` + pick(Object.keys(D.GOODS), 'show', cur, sub));
  }
  function inspect() {
    const el = $('inspect'), sel = R.sel; $('game').classList.toggle('insp', !!sel && !R.tool); if (!sel || R.tool) { el.hidden = true; renaming = 0; return; }
    const o = sel.t === 'field' ? Sim.fieldById(s, sel.id) : sel.t === 'bld' ? Sim.bldById(s, sel.id) : sel; if (!o) { R.sel = null; el.hidden = true; return; } if (renaming !== o.id) renaming = 0;
    el.hidden = false; set($('inspectBody'), sel.t === 'bld' ? bld(o) : sel.t === 'field' ? (o.kind === 'arable' ? arable(o) : pasture(o)) : '');
    const i = $('rename'); if (i && document.activeElement !== i) { i.value = fname(o); i.focus(); i.select(); root.shell?.typing?.(true); }
  }
  const fhead = f => renaming === f.id ? `<div class="head"><input id="rename" maxlength="24" aria-label="${T('Name')}">${btn('named', 'OK', { c: 'pri' })}</div>` : head(`${esc(fname(f))} <small>${T('{0} acres', Sim.area(f))}</small><button class="x pen" data-act="rename:${f.id}" title="${T('Rename')}" aria-label="${T('Rename')}">${ic('pen')}</button>`);
  const STORE = { silo: ['dry', 200, 'Dry storage', 'var(--corn)'], huto: ['cool', 120, 'Cold storage', 'var(--sky)'], pince: ['cellar', 80, 'Cellar', 'var(--nutr)'] };
  function room(b) { // szabad hely; az azonos fajta raktárak készlete közös
    const [kind, size, label, col] = STORE[b.type], cap = Sim.capacity(s)[kind], used = Sim.used(s, kind), left = Math.max(0, cap - Math.round(used)), n = v => nf.format(v), many = s.buildings.filter(q => q.type === b.type).length > 1;
    return `<div class="rule" style="margin-top:8px"><div><span>${T('Free space')}</span><b class="num ${left < 1 ? 'badc' : ''}">${left < 1 ? T('Full') : n(left) + ' t'}</b></div>${meter(T(label), cap ? used / cap : 1, `${nf.format(used)}/${nf.format(cap)} t`, col)}<small>${many ? T('Buildings of the same kind share their storage. This one adds {0} t.', n(size * (Sim.linked(s, b) ? 1 : .5))) : ''}</small></div>`;
  }
  function bld(b) {
    const d = D.BUILDINGS[b.type], m = d.make; let h = head(T(d.name)) + `<img src="${shot('b', b.type)}" alt="" style="width:192px;display:block;margin:0 auto"><p>${T(d.desc)}</p>${d.up ? `<p><small>${T('Upkeep: {0} a month', money(d.up))}</small></p>` : ''}`;
    if (d.link) h += Sim.linked(s, b) ? `<p><small class="good">${T('Connected to the village by road')}</small></p>` : `<p class="badc"><b>${T('No road to the village')}</b><br><small>${T(!m ? 'It only gives half its storage space.' : m.to === 'bor' ? 'It works at half pace and gives half its storage space.' : 'It works at half pace.')} ${T('Build a road from its side to the road leading to the village.')}</small></p>`;
    if (STORE[b.type]) h += room(b);
    if (m) {
      const val = m.from.map(id => [id, Sim.price(s, m.to) * m.k - m.run - Sim.price(s, id)]);
      h += `<div class="item" style="margin-top:8px">${m.from.map(cimg).join('')}<span>→</span>${cimg(m.to)}<div class="grow"><b>${T(b.st || 'Waiting for raw material')}</b><br><small>${T('Made so far: {0} t', tons(b.made || 0))}</small></div></div>${sw(`pause:${b.id}`, !b.off, T('In operation'))}
        ${m.from.length > 1 ? `<h3>${T('Raw material')}</h3><div class="row">${[['', T('Any')], ...m.from.map(id => [id, N(id)])].map(([id, l]) => btn(`src:${b.id}:${id}`, l, { c: (b.src || '') === id ? 'pri' : '' })).join('')}</div>` : ''}
        <h3>${T('Gain over selling raw')}</h3><table>${val.map(([id, v]) => `<tr><td>${T('1 t of {0}', n_(id))}</td><td class="num ${v < 0 ? 'badc' : 'good'}">${v > 0 ? '+' : ''}${money(v)}</td></tr>`).join('')}</table><p style="margin-top:6px"><small>${T('At today’s prices, after running costs. To hold back raw material, set a reserve for it on the Market.')}</small></p>`;
    }
    return h + `<div class="row" style="margin-top:12px">${b.type === 'geppark' ? btn('panel:gear', T('Machines'), { c: 'pri' }) : ''}${m ? btn('show:' + m.to, T('Stock and market'), { c: 'pri' }) : b.type === 'silo' || b.type === 'huto' ? btn('panel:market', T('Stock and market'), { c: 'pri' }) : ''}${b.type === 'haz' ? btn('panel:money', T('Finance'), { c: 'pri' }) : btn(`razeb:${b.x}:${b.y}`, T('Demolish (+{0})', money(d.cost * .35)), { c: 'dan' })}</div>`;
  }
  const lvl = v => T(v < .2 ? 'low' : v < .45 ? 'medium' : 'high');
  function arable(f) {
    const c = f.crop && D.CROPS[f.crop], q = Sim.date(s), jobs = s.jobs.filter(j => j.field === f.id), J = t => jobs.some(j => j.type === t), ripe = Sim.isRipe(f), tower = Sim.near(s, 'viztorony', f), bio = Sim.scen(s).bio;
    let h = fhead(f);
    if (c) { const e = Sim.expected(s, f), young = c.perennial && f.age < 1; h += `<div class="item" style="border:0;padding-top:0">${cimg(f.crop)}<div class="grow"><b>${N(f.crop)}</b><br><small>${ripe ? T('Ripe, ready to harvest') : young ? T('Young orchard, bears next year') : f.done ? T('Already picked this year') : f.growth < 1 ? T('Freshly sown') : T('Growth: {0}%', Math.min(99, Math.floor(f.growth / c.need * 100)))}</small></div><div style="text-align:right"><b class="num">${young || f.done || f.growth < 8 ? '–' : nf.format(e) + ' t'}</b><br><small>${young || f.done || f.growth < 8 ? T('expected') : '≈ ' + money(e * Sim.price(s, f.crop))}</small></div></div>${bar(f.growth / c.need, ripe ? 'var(--corn)' : '')}`; }
    else h += `<p>${T(f.tilled ? 'Plowed and ready to sow.' : f.stubble ? 'Stubble after the harvest.' : 'Lying fallow.')}</p>`;
    if (jobs.length) h += `<p style="margin-top:8px"><small>${jobs.map(j => `${T(D.JOBS[j.type].name)}: ${j.veh ? Math.round(j.i / Sim.area(f) * 100) + '%' : T(j.wait || 'queued')}`).join(' · ')}</small></p>`;
    h += `<h3>${T('Condition')}</h3>` + meter(T('Water'), f.water, c ? T(f.water < c.water - .15 ? 'low' : f.water > c.water + .3 ? 'too much' : 'good') : nf.format(f.water * 100) + '%', 'var(--sky)', c && c.water) + meter(T('Nutrients'), f.nutr, T(f.nutr < .3 ? 'low' : f.nutr < .5 ? 'medium' : 'plentiful'), 'var(--nutr)') + meter(T('Weeds'), f.weeds, lvl(f.weeds), f.weeds > .45 ? 'var(--red)' : 'var(--warn)') + meter(T('Pests'), f.pests, lvl(f.pests), f.pests > .45 ? 'var(--red)' : 'var(--warn)') + meter(T('Disease'), f.dis, lvl(f.dis), f.dis > .45 ? 'var(--red)' : 'var(--warn)') + (f.dmg > .02 ? meter(T('Damage'), f.dmg, Math.round(f.dmg * 100) + '%', 'var(--red)') : '');
    h += `<div class="row" style="margin-top:10px">${ripe ? btn(`job:${f.id}:harvest`, T('Harvest'), { c: 'pri', off: J('harvest') }) : ''}${c ? '' : btn(`job:${f.id}:till`, T('Plow'), { off: f.tilled || J('till') })}${['fert', 'weed', 'spray'].filter(t => !bio || t !== 'spray').map(t => btn(`job:${f.id}:${t}`, T({ fert: bio ? 'Spread manure' : 'Fertilize', weed: 'Weed', spray: 'Spray' }[t]), { off: J(t), t: money(bio && t === 'fert' ? 0 : Sim.jobCost(f, t, null, s)) })).join('')}${c ? btn(`plow:${f.id}`, T('Plow under'), { c: 'dan', off: J('till'), t: T('The crop will be lost') }) : ''}</div>`;
    if (s.manure >= 1 || bio) h += `<p style="margin-top:6px"><small>${T('Manure: {0} t. One tonne fertilizes one acre for free.', nf.format(s.manure))}</small></p>`;
    h += sw(`irr:${f.id}`, f.irr, T(tower ? 'Irrigation' : 'Irrigation (needs a water tower nearby)'));
    const t = D.CROPS[tipCrop]; h += `<h3>${T(c || J('sow') ? 'Add to rotation' : 'Sow')}</h3><div class="pick">${Object.entries(D.CROPS).map(([k, d]) => `<button data-act="crop:${f.id}:${k}" data-tip="${k}" class="${f.plan.includes(k) ? 'now' : ''}" aria-pressed="${f.plan.includes(k)}"><img src="${img[k] ||= R.icon(k)}" alt="">${N(k)}${d.sow.includes(q.m) ? `<span class="sown">${T('Sow now')}</span>` : ''}</button>`).join('')}</div><div class="tip">${t ? `<b>${T(t.name)}</b>. ${T(t.desc)}<br>${T('Sow in: {0}. Seed: {1}. Price: {2} per t.', months(t.sow), money(t.seed * Sim.area(f)), money(Sim.price(s, tipCrop)))}` : T('Crops marked “Sow now” are in season. Others are sown when their season comes. A green outline means the crop is in the rotation.')}</div>`;
    h += `<h3>${T('Crop rotation')}</h3><div class="chips">${f.plan.map((p, i) => `<button class="chip" data-act="unplan:${f.id}:${i}" title="${T('Remove')}"><img src="${img[p] ||= R.icon(p)}" alt="">${N(p)}</button>`).join('') || `<small>${T('Empty. Whatever you sow joins the rotation.')}</small>`}</div>`;
    h += `<h3>${T('Automation')}</h3>${sw(`auto:${f.id}:sow`, f.auto.sow, T('Sow by rotation'))}${sw(`auto:${f.id}:care`, f.auto.care, T('Fertilizing and crop protection'))}${sw(`auto:${f.id}:harvest`, f.auto.harvest, T('Harvest as soon as it’s ripe'))}`;
    if (f.hist?.length) { const sum = f.hist.reduce((a, e) => a + e.v - e.c, 0), P = v => `<b class="${v < 0 ? 'badc' : 'good'}">${v > 0 ? '+' : ''}${money(v)}</b>`; h += `<h3>${T('Results')}</h3><table class="hist">${f.hist.slice(-6).reverse().map(e => `<tr><td>${T('Year {0}', e.y)}</td><td>${N(e.crop)}</td><td class="num">${nf.format(e.t)} t</td><td class="num">${P(e.v - e.c)}</td></tr>`).join('')}${f.hist.length > 1 ? `<tr><td colspan="3">${T('Total of the last {0}', f.hist.length)}</td><td class="num sum">${P(sum)}</td></tr>` : ''}</table><p><small>${T('Value at the price on harvest day, minus seed, field work and irrigation.')}</small></p>`; }
    return h + `<div class="row" style="margin-top:10px">${btn('rmfield:' + f.id, T('Remove field'), { c: 'dan' })}</div>`;
  }
  function pasture(f) {
    const a = f.animal && D.ANIMALS[f.animal], cap = Sim.herdCap(f), barn = Sim.near(s, 'istallo', f); let h = fhead(f);
    if (f.count) { const inc = Object.entries(a.out).reduce((v, [id, t]) => v + t * f.count * f.health * Sim.price(s, id), 0); h += `<div class="item" style="border:0;padding-top:0"><img src="${shot('a', f.animal)}" alt="" style="width:80px"><div class="grow"><b>${f.count} ${T(f.count === 1 ? a.one : a.name).toLowerCase()}</b><br><small>${T('Room for {0}. Produces {1}.', cap, T(a.prod))}</small></div></div>${meter(T('Health'), f.health, Math.round(f.health * 100) + '%', f.health < .5 ? 'var(--red)' : '')}<table style="margin-top:8px">${Object.entries(a.out).map(([id, t]) => `<tr><td>${T('{0} per month', N(id))}</td><td class="num">${tons(f.count * t * f.health)} t</td></tr>`).join('')}<tr><td>${T('Worth per month')}</td><td class="num">${money(inc)}</td></tr><tr><td>${T('Manure per month')}</td><td class="num">${nf1.format(f.count * a.manure)} t</td></tr><tr><td>${T('Feed per month')}</td><td class="num">${nf1.format(f.count * a.feed)} t</td></tr><tr><td>${T('Barn nearby')}</td><td>${barn ? T('yes') : `<b class="badc">${T('no')}</b>`}</td></tr></table><p style="margin-top:8px"><small>${T('Animals eat alfalfa from storage, then corn. When it runs out, pricier feed is bought in.')} ${T('Products go into storage. The Market shows whether they sell automatically.')}</small></p><div class="row" style="margin-top:10px">${[1, 5, 20].map(n => btn(`buya:${f.id}:${f.animal}:${n}`, `+${n}`, { off: f.count >= cap || s.cash < a.cost, t: T('{0} each', money(a.cost)) })).join('')}${btn(`sella:${f.id}:5`, T('Sell {0}', 5))}${btn(`sella:${f.id}:1e9`, T('Sell all'), { c: 'dan' })}</div>`; }
    else h += `<p>${T('Empty pasture. Choose an animal!')}</p><div class="list">${Object.entries(D.ANIMALS).map(([k, d]) => `<div><img src="${shot('a', k)}" alt="" style="width:62px"><div class="grow"><b>${T(d.name)}</b><br><small>${T('{0} each, room for {1}. Gives {2}.', money(d.cost), d.dens * Sim.area(f), T(d.prod))}</small></div>${btn(`buya:${f.id}:${k}:5`, T('Buy {0}', 5), { c: 'pri', off: s.cash < d.cost * 5 })}</div>`).join('')}</div>`;
    return h + `<div class="row" style="margin-top:12px">${btn('rmfield:' + f.id, T('Remove pasture'), { c: 'dan' })}</div>`;
  }

  // ---------- értesítések ----------
  function toast(kind, text, x, y) {
    const f = $('feed'), b = document.createElement('button'); b.className = 'k-' + kind; b.innerHTML = ic(kind === 'warn' ? 'bad' : kind) + `<span>${esc(text)}</span>`;
    b.onclick = () => { if (x != null) R.flyTo(x, y); b.remove(); }; f.append(b); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => b.remove(), kind === 'bad' || kind === 'goal' ? 9000 : 6000);
  }
  function pumpLog() { const n = s.log.filter(l => l.id > seenLog && !l.quiet).reverse(); if (s.log[0]) seenLog = Math.max(seenLog, s.log[0].id); if (!n.length) return; let snd = null; for (const l of n.slice(-4)) { toast(l.kind, logText(l), l.x, l.y); snd = l.kind === 'goal' ? 'goal' : l.kind === 'bad' ? 'bad' : l.kind === 'good' ? 'good' : snd; } if (snd) Snd.play(snd); }
  function res(r, ok) { if (r && r.ok) { if (ok) Snd.play(ok); } else { Snd.play('no'); if (r && r.why) toast('warn', L.fill(r.why, r.p) + '.'); } draw(); return r && r.ok; }

  // ---------- mentés ----------
  function save(slot, quiet) { if (!s || s.over) return; try { localStorage.setItem(KEY + slot, JSON.stringify(s)); if (!quiet) toast('good', T('Saved.')); } catch { toast('bad', T('Couldn’t save, storage is full.')); } }
  function read(slot) { try { const o = JSON.parse(localStorage.getItem(KEY + slot) ?? localStorage.getItem(OLD + slot)); return o && (o.v === 1 || o.v === 2) ? root.migrate(o) : null; } catch { return null; } }
  function start(state) { s = root.game = state; zoom = null; seenLog = s.log[0] ? s.log[0].id - 1 : 0; panel = null; goods = false; R.sel = null; R.tool = null; speed = 1; saveT = Math.floor(s.day / 30); overShown = false; helpBack = false; const b = s.buildings[0]; R.cam.z = ZOOM; const [x, y] = [b.x + 2, b.y + 3]; R.cam.x = (x - y) * 32; R.cam.y = (x + y) * 16; $('menu').innerHTML = ''; $('game').hidden = false; Snd.init(); draw(); }

  // ---------- menü ----------
  let pickMap = 'folyo', pickScen = 'free', seeds = {};
  function menu(over) {
    const slots = ['auto', '1', '2', '3'].map(k => [k, read(k)]), playing = s && !$('game').hidden && !over; for (const m in D.MAPS) seeds[m] ||= Math.floor(Math.random() * 1e9); const debt = D.SCENARIOS[pickScen].cash;
    $('menu').innerHTML = `<div class="sheet main"><header>${playing ? `<button class="x" data-act="resume" aria-label="${T('Close')}">${ic('x')}</button>` : ''}<h1>Barázda</h1><p>${over ? T('The bank foreclosed on the farm in year {0}. Start again, and keep a bigger reserve next time.', Sim.date(s).y) : T('Turn a small homestead into a thriving farm.')}</p><div class="hb">${btn('lang', L.hu ? FLAG.en + 'English' : FLAG.hu + 'Magyar')}${btn('crops', T('Crop info'))}${btn('help', T('Help'))}</div></header><div class="body"><div class="cols"><div>
      ${playing ? `<div class="row" style="margin-bottom:16px">${btn('resume', T('Continue'), { c: 'pri' })}${[1, 2, 3].map(n => btn('save:' + n, T('Save to slot {0}', n))).join('')}</div>` : slots[0][1] ? `<div class="row" style="margin-bottom:16px">${btn('load:auto', T('Continue last game'), { c: 'pri' })}</div>` : ''}
      ${slots.some(([k, v]) => v) ? `<h3>${T('Saved games')}</h3><div class="row">${slots.filter(([, v]) => v).map(([k, v]) => btn('load:' + k, `${k === 'auto' ? T('Autosave') : T('Slot {0}', k)} <small>${T(D.MAPS[v.map].name)}, ${T('year {0}', Sim.date(v).y)}, ${money(v.cash)}</small>`)).join('')}</div>` : ''}
      <h3>${T('New farm')}</h3><div class="maps">${Object.entries(D.MAPS).map(([k, m]) => `<button data-act="pick:${k}" class="${k === pickMap ? 'on' : ''}"><canvas width="192" height="192" data-map="${k}"></canvas><strong>${T(m.name)}</strong><small>${T(m.desc)}</small><br><small>${T('Starting money: {0}', money(debt ? D.kft(debt) : m.cash))}</small></button>`).join('')}</div>
      </div><aside class="scen"><h3>${T('Game mode')}</h3>${Object.entries(D.SCENARIOS).map(([k, m]) => `<button data-act="scen:${k}" class="${k === pickScen ? 'on' : ''}" aria-pressed="${k === pickScen}"><img src="gfx/scen_${k}.webp" alt=""><span><strong>${T(m.name)}</strong><small>${T(m.desc)}</small></span></button>`).join('')}</aside></div><div class="row">${btn('new', T('Start new game'), { c: playing || slots[0][1] ? '' : 'pri' })}${btn('reroll', T('Other landscapes'))}${root.shell?.quit ? btn('quit', T('Exit game'), { c: 'exit' }) : ''}<span style="margin-left:auto"></span>${btn('fullscreen', T('Full screen'), { t: 'F' })}${btn('about', T('About'))}</div></div></div>`;
    for (const c of $('menu').querySelectorAll('canvas')) preview(c, c.dataset.map); fitMenu();
  }
  function fitMenu() { // alacsony ablakban a térképek annyival lesznek laposabbak, hogy az egész menü kiférjen
    const m = $('menu'), b = m.querySelector('.main'); if (!b) return; const cs = [...b.querySelectorAll('canvas')]; for (const c of cs) c.style.height = '';
    const w = cs[0].clientWidth, over = b.offsetHeight + 2 * parseFloat(getComputedStyle(m).paddingTop) - m.clientHeight; if (over > 0) for (const c of cs) c.style.height = Math.max(64, w - Math.ceil(over)) + 'px';
  }
  addEventListener('resize', fitMenu);
  function result() { // a forgatókönyv vége; utána szabadon folytatható
    const S = Sim.scen(s), w = s.result.won; s.result.seen = true; Snd.play(w ? 'goal' : 'bad');
    $('menu').innerHTML = `<div class="sheet" style="width:min(520px,100%)"><header><h1 style="font-size:36px">${T(w ? 'You did it!' : 'Time is up')}</h1><p>${T(S.name)}</p></header><div class="body"><p>${w ? T('Goal reached in year {0}: {1}.', Sim.date({ day: s.result.day }).y, T(S.goal)) : T('The goal was not reached: {0}. You got to {1}%.', T(S.goal), Math.floor(Sim.clamp(S.f(s)) * 100))}</p><table style="margin-top:12px"><tr><td>${T('Net worth')}</td><td class="num">${money(Sim.worth(s))}</td></tr><tr><td>${T('Harvested so far')}</td><td class="num">${nf.format(s.stats.harvested)} t</td></tr><tr><td>${T('Orders completed')}</td><td class="num">${s.stats.contracts}</td></tr></table><div class="row" style="margin-top:18px">${btn('resume', T('Keep playing'), { c: 'pri' })}${btn('menu', T('Menu'))}</div></div></div>`;
  }
  function preview(c, m) { const t = Sim.newGame(m, seeds[m], pickScen), k = c.getContext('2d'), n = 4; for (let i = 0; i < D.N * D.N; i++) { const x = i % D.N, y = Math.floor(i / D.N); k.fillStyle = t.road[i] ? '#f0e2bd' : t.bid[i] ? '#c65a3e' : t.terr[i] === 1 ? '#4a93cf' : t.fid[i] ? '#e3bf4f' : t.terr[i] === 2 ? '#4f8a48' : ['#a5bf69', '#94bd60', '#82b957'][Math.min(2, Math.max(0, Math.floor((t.fert[i] - .3) * 5)))]; k.fillRect(x * n, y * n, n, n); } k.strokeStyle = '#fff'; k.lineWidth = 2; k.strokeRect(32, 64, 64, 64); }
  const back = t => head(t).replace('close', 'back');
  function help() {
    const keys = [['Space', 'pause'], ['+ −', 'speed'], ['.', 'speed up'], ['1–8', 'tools'], ['Esc', 'back, close'], ['F', 'full screen on and off'], ['M', 'market'], ['C', 'crops'], ['K', 'finance'], ['T', 'machines'], ['J', 'jobs'], ['U', 'upgrades'], ['V', 'village'], ['N', 'news'], ['W A S D', 'move the map']];
    helpBack = true; $('menu').innerHTML = `<div class="sheet help" style="width:min(720px,100%)"><div class="body">${back(T('Help'))}
      <p>${T('A year has 360 days. Plow, sow, tend your fields, harvest, then sell at a good price. Machines do the jobs you assign on their own and travel faster on roads.')}</p>
      <h3>${T('Tips from an old hand')}</h3><p>${T('Rotate your crops: sowing the same one again lets pests spread. Soybeans and alfalfa put nutrients back into the soil. Prices are low at harvest, so it pays to wait if you have a silo and a cold store. Build a road across water to make a bridge.')}</p>
      <h3>${T('Roads')}</h3><p>${T('Rain and melting snow turn the ground to mud, which slows machines everywhere except on roads. Silos, cold stores and processing buildings work at full pace only if a road connects them to the village.')}</p>
      <h3>${T('Processing and selling')}</h3><p>${T('A windmill, an oil press, a wine cellar and a cheese dairy turn raw material into pricier goods. On the Market you can set a lowest price and a reserve for each item, and the farm sells on its own. Manure from your animals replaces fertilizer.')}</p>
      <h3>${T('The village')}</h3><p>${T('Fill orders to earn reputation. As the village grows, it opens the Harvest Fair, yearly contracts, a wholesale market and your own shop.')}</p>
      <h3>${T('Keys')}</h3><div class="keys">${keys.map(([k, t]) => `<kbd>${T(k)}</kbd><span>${T(t)}</span>`).join('')}</div>
      <h3>${T('Mouse and trackpad')}</h3><p>${T('Drag to move the map, scroll or pinch to zoom, or use the buttons in the bottom right corner; the round one resets the zoom. While building, drag with the right button to move the map.')}</p></div></div>`;
  }

  function crops() { // növényhatározó: a vethető hónapok kiemelve
    helpBack = true; $('menu').innerHTML = `<div class="sheet" style="width:min(1040px,100%)"><div class="body">${back(T('Crop info'))}
      <p>${T('The marked months are when you can sow.')}</p><ul class="crops">${Object.entries(D.CROPS).map(([id, c]) => `<li><img src="${R.icon(id)}" alt=""><div><h3>${T(c.name)}</h3><p>${T(c.desc)}</p><ol aria-label="${T('Sow in {0}', c.sow.map(m => T(D.MONTHS[m])).join(', '))}">${D.MONTHS.map((m, i) => `<li${c.sow.includes(i) ? ' class="on"' : ''}>${T(m)[0].toUpperCase()}</li>`).join('')}</ol></div></li>`).join('')}</ul></div></div>`;
    $('menu').scrollTop = 0;
  }

  function about() {
    helpBack = true; const v = root.shell?.version; $('menu').innerHTML = `<div class="sheet" style="width:min(460px,100%)"><header><h1>Barázda</h1>${v ? `<p>${T('Version {0}', v)}</p>` : ''}</header><div class="body"><p>© Benedek Sebők</p><div class="row" style="margin-top:16px">${btn('back', T('Back'), { c: 'pri' })}</div></div></div>`;
  }

  // ---------- műveletek ----------
  const F = id => Sim.fieldById(s, +id);
  const A = {
    speed: n => { speed = +n; Snd.play('click'); }, sound: () => Snd.toggle(), menu: () => menu(), resume: () => { $('menu').innerHTML = ''; }, help, crops, about, quit: () => root.shell.quit(), fullscreen: () => { if (root.shell?.fullscreen) root.shell.fullscreen(); else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }, back: () => { helpBack = false; menu(s && s.over); },
    tool: t => { t = t === 'null' ? null : t; R.tool = R.tool === t || (t === 'build' && buildOpen()) ? null : t; R.drag = null; R.cv.classList.toggle('tool', !!R.tool); Snd.play('click'); },
    goods: () => { goods = !(goods && (!R.sel || R.tool)); if (goods && !R.tool) R.sel = null; $('goodsBody').scrollTop = 0; Snd.play('click'); },
    panel: p => { panel = panel === p ? null : p; $('panelBody').scrollTop = 0; Snd.play('click'); }, layer: l => { R.layer = l; },
    zoom: d => { zoom = { x: innerWidth / 2, y: innerHeight / 2, left: +d ? push(zoom, d * .35) : Math.log(ZOOM / R.cam.z), v: zoom ? zoom.v : 0 }; Snd.play('click'); }, // a képernyő közepe marad a helyén
    mk: c => { market = c; }, sell: (c, k) => { const r = Sim.sell(s, c, s.stock[c] * k); if (res(r, 'coin')) toast('good', T('Sold for {0}.', money(r.v))); },
    accept: id => { const c = s.contracts.find(q => q.id == id); if (c) { c.on = true; Snd.play('place'); } }, deliver: id => { const r = Sim.deliver(s, +id); if (res(r, 'coin')) toast('good', T('Delivered for {0}.', money(r.v))); },
    borrow: v => res(Sim.borrow(s, +v), 'coin'), repay: v => res(Sim.repay(s, +v), 'coin'), insure: () => { s.insured = !s.insured; },
    autooff: () => { for (const id in s.rules) s.rules[id].on = false; Snd.play('click'); },
    rule: (id, k, d) => { const u = s.rules[id] ||= {}, st = priceStep(id), ks = keepStep(id); if (k === 'on') u.on = !u.on; else if (k === 'keep') u.keep = +Math.max(0, (u.keep || 0) + d * ks).toFixed(1); else { const v = u.min ? Math.round(u.min / st) + +d : Math.round(Sim.price(s, id) / st); u.min = v * st < D.ITEMS[id].price * .3 ? 0 : v * st; } Snd.play('click'); },
    supply: id => { const c = s.supply.find(q => q.id == id); if (c) { c.on = true; Snd.play('place'); } }, enter: id => { s.fair.entry = s.fair.entry === id ? null : id; Snd.play('click'); }, tech: id => res(Sim.buyTech(s, id), 'coin'), autoserv: () => { s.autoServ = !s.autoServ; }, mv: (id, d) => Sim.moveJob(s, +id, +d),
    pause: id => { const b = Sim.bldById(s, +id); b.off = !b.off; b.st = b.off ? 'Paused' : 'Waiting for raw material'; }, src: (id, k) => { Sim.bldById(s, +id).src = k || null; }, show: id => { market = id; panel = 'market'; $('panelBody').scrollTop = 0; Snd.play('click'); },
    rename: id => { renaming = +id; }, named: () => named(true), lang: () => { L.toggle(); applyLang(); menu(s && s.over); },
    buyv: k => res(Sim.buyVehicle(s, k), 'coin'), sellv: id => res(Sim.sellVehicle(s, +id), 'coin'), service: id => res(Sim.service(s, +id), 'place'),
    cancel: id => Sim.cancelJob(s, +id), go: id => { const f = F(id); R.tool = null; R.sel = { t: 'field', id: f.id }; R.flyTo(f.x + f.w / 2, f.y + f.h / 2); }, fly: (x, y) => R.flyTo(+x, +y),
    job: (id, t) => res(Sim.addJob(s, +id, t), 'place'), plow: id => res(Sim.addJob(s, +id, 'till'), 'place'),
    irr: id => { const f = F(id); if (!Sim.near(s, 'viztorony', f)) return res({ ok: false, why: 'This needs a water tower within 9 tiles' }); f.irr = !f.irr; },
    crop: (id, c) => { const f = F(id); tipCrop = c; const now = !f.crop && D.CROPS[c].sow.includes(Sim.date(s).m) && !s.jobs.some(j => j.field === f.id && j.type === 'sow'); if (now) { if (res(Sim.sowField(s, f.id, c), 'place') && !f.plan.includes(c)) f.plan.unshift(c); } else if (f.plan.length < 6) { f.plan.push(c); Snd.play('click'); } else res({ ok: false, why: 'A rotation can hold 6 crops at most' }); },
    unplan: (id, i) => F(id).plan.splice(+i, 1), auto: (id, k) => { const f = F(id); f.auto[k] = !f.auto[k]; },
    rmfield: id => { Sim.removeField(s, +id); R.sel = null; Snd.play('place'); }, razeb: (x, y) => { if (res(Sim.demolish(s, +x, +y), 'place')) R.sel = null; },
    buya: (id, k, n) => res(Sim.buyAnimals(s, +id, k, +n), 'coin'), sella: (id, n) => res(Sim.sellAnimals(s, +id, +n), 'coin'),
    save: n => { save(n); $('menu').innerHTML = ''; }, load: n => { const o = read(n); if (o) start(o); }, scen: m => { pickScen = m; const y = $('menu').scrollTop; menu(s && s.over); $('menu').scrollTop = y; }, pick: m => { pickMap = m; const y = $('menu').scrollTop; menu(s && s.over); $('menu').scrollTop = y; }, reroll: () => { seeds = {}; menu(s && s.over); }, new: () => { start(Sim.newGame(pickMap, seeds[pickMap], pickScen)); seeds = {}; save('auto', true); },
    close: e => 0,
  };
  function named(ok) { const i = $('rename'); if (!i) return; const id = renaming, v = i.value, f = F(id); renaming = 0; if (ok && f && v.trim() !== fname(f)) Sim.rename(s, id, v); root.shell?.typing?.(false); i.blur(); draw(); }
  addEventListener('focusout', e => { if (e.target.id === 'rename' && renaming) named(true); });
  function applyLang() { document.documentElement.lang = L.hu ? 'hu' : 'en'; $('map').setAttribute('aria-label', T('Map of the farm')); $('mini').setAttribute('aria-label', T('Minimap')); root.shell?.lang?.(L.hu ? 'hu' : 'en'); }
  document.addEventListener('pointermove', e => { const c = e.target.closest?.('.wchart'); let i = -1; if (c) { const b = c.getBoundingClientRect(), n = +c.dataset.n, x = (e.clientX - b.left) / b.width * WC.W; i = Math.max(0, Math.min(n - 1, Math.round((x - WC.l) / (WC.W - WC.l - WC.r) * (n - 1)))); } if (i !== chartAt) { chartAt = i; if (panel === 'money') draw(); } });
  document.addEventListener('pointerdown', e => { held = e.target.closest?.('button'); Snd.init(); }, true);
  addEventListener('pointerup', () => setTimeout(() => { held = false; }), true); addEventListener('pointercancel', () => { held = false; }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; held = false; const [k, ...a] = b.dataset.act.split(':');
    if (k === 'close') { if (b.closest('#panel')) panel = null; else if (b.closest('#goods')) goods = false; else R.sel = null; } else A[k](...a); draw();
  });
  document.addEventListener('pointerover', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.dataset.tip !== tipCrop && !scrolling()) { tipCrop = t.dataset.tip; inspect(); } });

  // ---------- térkép: egér ----------
  let pan = null; const cv = R.cv;
  const tile = e => R.toTile(e.clientX, e.clientY).map(Math.floor);
  const target = e => { const b = R.hit(e.clientX, e.clientY); if (b) return { t: 'bld', id: b.id }; const [x, y] = tile(e), i = Sim.inside(x, y) ? Sim.at(x, y) : -1; return i < 0 ? null : s.fid[i] ? { t: 'field', id: s.fid[i] } : s.bid[i] > 0 ? { t: 'bld', id: s.bid[i] } : null; }; // ami a mutató alatt látszik
  function apply(e) { // vonszolva is használható eszközök
    const [x, y] = tile(e); if (pan.last === x + ',' + y) return; const first = !pan.last; pan.last = x + ',' + y; const t = R.tool; let r;
    if (t === 'road') r = Sim.setRoad(s, x, y); else if (t === 'tree') r = Sim.plantTree(s, x, y);
    else if (t === 'raze') { const i = Sim.inside(x, y) && Sim.at(x, y); if (!first && i !== false && (s.fid[i] || s.bid[i])) return; const o = first && target(e), b = o && o.t === 'bld' && Sim.bldById(s, o.id); r = b ? Sim.demolish(s, b.x, b.y) : Sim.demolish(s, x, y); R.over = null; }
    if (r && r.did) Snd.play('place'); else if (first && r && !r.ok) res(r);
  }
  function drop(e) { // félbehagyja a húzást: nem mozgat, nem épít, és nem jelöl ki semmit
    pan = null; R.drag = R.hover = null; cv.classList.remove('drag'); if (e && cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
  }
  cv.addEventListener('pointerdown', e => {
    if (!s) return; cv.setPointerCapture(e.pointerId); R.fly = zoom = null; const t = R.tool; pan = { x: e.clientX, y: e.clientY, cx: R.cam.x, cy: R.cam.y, moved: false, mode: 'pan' };
    if (e.button === 0 && t && t !== 'build') { if (t === 'arable' || t === 'pasture') { pan.mode = 'rect'; R.hover = R.drag = tile(e); } else if (['road', 'tree', 'raze'].includes(t)) { pan.mode = 'paint'; apply(e); } else pan.mode = 'click'; }
  });
  cv.addEventListener('pointermove', e => {
    if (!s) return; if (pan && (!e.buttons || document.elementFromPoint(e.clientX, e.clientY)?.closest('.card'))) return drop(e); // nyitott panel fölé ért, vagy elveszett a gomb felengedése
    R.hover = tile(e); if (R.tool === 'raze') R.over = pan ? null : target(e); if (!pan) return;
    if (Math.hypot(e.clientX - pan.x, e.clientY - pan.y) > 5) pan.moved = true;
    if (pan.mode === 'pan' && pan.moved) { cv.classList.add('drag'); R.cam.x = pan.cx - (e.clientX - pan.x) / R.cam.z; R.cam.y = pan.cy - (e.clientY - pan.y) / R.cam.z; R.clampCam(); } else if (pan.mode === 'paint') apply(e);
  });
  cv.addEventListener('pointerup', e => {
    if (!pan) return; const p = pan, [x, y] = tile(e), t = R.tool; pan = null; cv.classList.remove('drag');
    if (p.mode === 'rect' && R.drag) { const a = R.drag; R.drag = null; const r = Sim.makeField(s, Math.min(a[0], x), Math.min(a[1], y), Math.abs(a[0] - x) + 1, Math.abs(a[1] - y) + 1, t); if (res(r, 'place')) { A.tool('null'); R.sel = { t: 'field', id: r.field.id }; } }
    else if (p.mode === 'click' && !p.moved) { if (t === 'land') { if (Sim.inside(x, y)) res(Sim.buyParcel(s, Sim.parcelOf(x, y)), 'coin'); } else if (D.BUILDINGS[t]) { if (res(Sim.build(s, t, x, y), 'place') && !e.shiftKey) A.tool('null'); } }
    else if (p.mode === 'pan' && !p.moved) { if (e.button === 2) { R.tool = null; R.sel = null; cv.classList.remove('tool'); } else if (!t) { R.sel = target(e); if (R.sel) { $('inspectBody').scrollTop = 0; Snd.play('click'); } } }
    draw();
  });
  cv.addEventListener('pointercancel', drop); cv.addEventListener('lostpointercapture', () => { if (pan) drop(); }); cv.addEventListener('pointerleave', () => { if (!pan) R.hover = null; }); addEventListener('contextmenu', e => e.preventDefault());
  // Az egérgörgő rovátkánként nagyot lép. Rugó viszi a célhoz a nagyítást és a paneleket: a sebesség folytonos marad, így az egymást követő rovátkák egyetlen mozgássá olvadnak.
  // m.left a hátralévő út, m.v a sebesség; visszaadja az ebben a képkockában megteendő utat (kritikusan csillapított rugó pontos megoldása, a képfrissítéstől független).
  function spring(m, dt, eps) {
    const w = 14, e = Math.exp(-w * dt), c = w * m.left - m.v, left = (m.left + c * dt) * e, k = m.left - left; m.v = w * left - c * e; m.left = left;
    if (Math.abs(left) < eps && Math.abs(m.v) < eps * w) { m.left = m.v = 0; return k + left; } return k;
  }
  const push = (m, d) => (m && m.left * d > 0 ? m.left : 0) + d; // irányváltáskor a maradék út elvész
  let zoom = null, roll = null;
  // a térképen passzív figyelő: blokkoló esetén a böngésző minden képkockánál a rajzolásra várna
  cv.addEventListener('wheel', e => {
    if (!s) return; const d = Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)); wheelT = performance.now();
    if (e.ctrlKey) { zoom = null; R.zoomAt(e.clientX, e.clientY, Math.exp(-d * .012)); return; }
    if (d) zoom = { x: e.clientX, y: e.clientY, left: Math.max(-1.2, Math.min(1.2, push(zoom, -d * .0022))), v: zoom ? zoom.v : 0 };
  }, { passive: true });
  function glide(dt) { if (!zoom || !dt) return; const z = R.cam.z, k = spring(zoom, dt, .0005); R.zoomAt(zoom.x, zoom.y, Math.exp(k)); if (!zoom.left || k && Math.abs(R.cam.z - z) < 1e-9) zoom = null; }
  // Panelek: csak az egérgörgőt simítjuk, a trackpad a rendszer saját, eleve folyamatos görgetésénél marad.
  // A trackpad mindig egész képpontokat küld. Az egér lépése tört szám vagy 40 többszöröse (macOS), illetve a wheelDelta nem a háromszorosa (Windows).
  // A nagyságról csak a mozdulat első eseménye dönt: ha menet közben váltana, a gyors trackpad-mozdulat megakadna.
  let mouse = false, panelT = -1e9;
  for (const id of ['panelBody', 'inspectBody', 'goodsBody', 'menu']) $(id).addEventListener('wheel', e => {
    const el = e.currentTarget, now = performance.now(), d = e.deltaMode ? e.deltaY * 30 : e.deltaY; if (d && now - panelT > 200 && !(roll && roll.el === el)) mouse = d % 40 === 0 || !!e.wheelDeltaY && e.wheelDeltaY !== -3 * e.deltaY; if (d) panelT = now; wheelT = now;
    if (e.ctrlKey || !d || !e.cancelable) return; if (!Number.isInteger(d)) mouse = true; if (!mouse) { roll = null; return; }
    e.preventDefault(); const m = roll && roll.el === el ? roll : null, at = m ? m.at : el.scrollTop, max = el.scrollHeight - el.clientHeight;
    roll = { el, at, left: Math.max(-at, Math.min(max - at, push(m, d))), v: m ? m.v : 0 };
  }, { passive: false });
  function glidePanel(dt) {
    if (!roll || !dt) return; const { el } = roll; if (Math.abs(el.scrollTop - roll.at) > 2) { roll = null; return; } // közben más görgette, például panelváltás
    roll.at = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, roll.at + spring(roll, dt, .3))); el.scrollTop = roll.at; if (!roll.left) roll = null;
  }
  const mini = e => { if (!s || !(e.buttons & 1)) return; const r = $('mini').getBoundingClientRect(); R.flyTo((e.clientX - r.left) / r.width * D.N, (e.clientY - r.top) / r.height * D.N); }; $('mini').addEventListener('pointerdown', mini); $('mini').addEventListener('pointermove', mini);

  // ---------- billentyűzet ----------
  const keys = new Set();
  addEventListener('keydown', e => {
    if (e.target.id === 'rename') { if (e.key === 'Enter') named(true); else if (e.key === 'Escape') named(false); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
    if ($('menu').innerHTML) { if (k === 'escape') { if (helpBack) { helpBack = false; menu(s && s.over); } else if (s && !s.over && !$('game').hidden) A.resume(); } return; }
    if (!s) return;
    if (k === ' ') { e.preventDefault(); document.activeElement?.blur?.(); if (speed) { A.prev = speed; speed = 0; } else speed = A.prev || 1; }
    else if (k === '+' || k === '=' || k === '.') speed = Math.min(3, speed + 1); else if (k === '-') speed = Math.max(0, speed - 1);
    else if (/^[1-8]$/.test(k)) A.tool(String(TOOLS[k - 1][0]));
    else if (k === 'escape') { if (R.drag) { R.drag = null; pan = null; } else if (R.tool) A.tool('null'); else if (R.sel) R.sel = null; else if (goods) goods = false; else if (panel) panel = null; else menu(); }
    else { const p = { m: 'market', k: 'money', t: 'gear', j: 'jobs', u: 'tech', v: 'village', n: 'log' }[k]; if (p) A.panel(p); else if (k === 'c') A.goods(); else keys.add(k); }
    draw();
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());

  // ---------- fő ciklus ----------
  const BUSY = 400; // ms; ennyi szünet után számít befejezettnek a görgetés, hogy lassú rovátkák közé se essen nehéz munka
  let scrollT = -1e9, wheelT = -1e9; document.addEventListener('scroll', () => { scrollT = performance.now(); }, true);
  const scrolling = () => !!roll || performance.now() - scrollT < BUSY;
  function draw(auto) { if (!s || $('game').hidden) return; uiT = 0; hud(); if (auto === true && scrolling()) return; // görgetés közben a panelek várnak
    $('panel').hidden = !panel; $('panel').classList.toggle('tall', panel === 'market'); if (panel) set($('panelBody'), PANEL[panel]());
    $('corner').style.visibility = panel === 'market' && $('panel').getBoundingClientRect().bottom > $('corner').getBoundingClientRect().top - 8 ? 'hidden' : ''; // a magas piacpanel a minitérkép helyére is lenyúlhat
    inspect(); goodsPanel(); }
  function engines() { // a képernyő közepéhez legközelebbi járó gépek hangereje és iránya
    const e = { traktor: [0, 0], kombajn: [0, 0] };
    for (const v of [...s.vehicles, ...s.trucks || []]) if (v.st !== 'park' && v.st !== 'stop' && !(v.hold > 0)) { const [x, y] = R.toScreen(v.x + .5, v.y + .5), dx = (x - innerWidth / 2) / innerWidth, dy = (y - innerHeight / 2) / innerHeight, k = D.VEHICLES[v.type]?.kind || 'traktor', l = Math.max(0, 1 - Math.hypot(dx, dy) * 1.15) * Math.min(1, R.cam.z / 1.6); if (l > e[k][0]) e[k] = [l, Math.max(-.7, Math.min(.7, dx * 1.6)), v.st === 'work']; }
    return e;
  }
  // Az egérgörgős simítás a térképpel közös szálon fut: ha a térkép miatt akadozna, a térkép képe a görgetés végéig áll (a játék közben halad).
  let slow = 0, heavyT = -1e9;
  function yields(ms) { slow = roll && ms > 21 ? slow + 1 : 0; if (slow > 1) heavyT = performance.now(); return !!roll && performance.now() - heavyT < 3000; }
  let demo = null;
  function loop(t) {
    const dt = Math.min(.1, (t - last) / 1000 || 0), still = yields(t - last); last = t; clock += dt; const open = !!$('menu').innerHTML; glidePanel(dt);
    if (s && !$('game').hidden) {
      if (!open && speed && !s.over) { let d = dt * SPEEDS[speed]; while (d > 0) { const h = Math.min(.1, d); Sim.step(s, h); d -= h; } }
      if (!open) { const v = 700 * dt / R.cam.z, m = (a, b) => keys.has(a) || keys.has(b); if (m('w', 'arrowup')) R.cam.y -= v; if (m('s', 'arrowdown')) R.cam.y += v; if (m('a', 'arrowleft')) R.cam.x -= v; if (m('d', 'arrowright')) R.cam.x += v; if (keys.size) { R.fly = null; R.clampCam(); } }
      glide(dt); Photo.busy = !!zoom || !!roll || performance.now() - Math.max(scrollT, wheelT) < BUSY;
      const run = !!speed && !open && !s.over; if (!still) R.frame(s, speed || open ? dt : dt * .4, run ? 1 : 0); pumpLog(); Snd.ambient(s, Sim.date(s).m, clock, run ? engines() : null);
      if ((uiT += dt) > .25) draw(true);
      if (!Photo.busy && Math.floor(s.day / 30) !== saveT) { saveT = Math.floor(s.day / 30); save('auto', true); }
      if (s.over && !overShown) { overShown = true; localStorage.setItem(KEY + 'auto', 'null'); menu(true); }
      if (s.result && !s.result.seen && !open && !s.over) result();
    } else { if (!demo) { demo = Sim.newGame('folyo', 11); for (let i = 0; i < 110; i++) Sim.step(demo, 1); R.cam.x = -300; R.cam.y = 660; R.cam.z = 1.5; } R.frame(demo, dt); }
    requestAnimationFrame(loop);
  }
  addEventListener('beforeunload', () => { if (s && !$('game').hidden) save('auto', true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && s && !$('game').hidden) save('auto', true); });
  applyLang(); menu(); requestAnimationFrame(loop);
})(globalThis);
