// Kezelőfelület, bevitel, mentés és a fő ciklus.
(function (root) {
  const { D, Sim, R, Snd } = root, $ = id => document.getElementById(id);
  let s = null, speed = 1, panel = null, last = 0, uiT = 0, saveT = 0, seenLog = 0, market = 'buza', tipCrop = null, held = false, helpBack = false, overShown = false, clock = 0;
  const SPEEDS = [0, .5, 1.5, 4.5]; // nap / másodperc
  const ZOOM = 1.35; // kezdő nagyítás, a kerek gomb is erre áll vissza
  const KEY = 'barazda.mentes.', nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
  const money = D.usd;
  R.money = money;
  const P = { hand: 'M5 3l14 8-6 2-3 6z', arable: 'M3 20c4-8 4-10 5-16M9 20c1-8 2-10 2-16M15 20c-1-8-1-10-1-16M21 20c-4-8-4-10-4-16', pasture: 'M4 21V7l2-3 2 3v14M16 21V7l2-3 2 3v14M2 11h20M2 16h20', road: 'M8 3L4 21M16 3l4 18M12 4v3M12 11v3M12 18v3', tree: 'M12 22v-7M12 2a6 6 0 0 1 5 9 4.500 4.500 0 0 1-3 5h-4a4.500 4.500 0 0 1-3-5 6 6 0 0 1 5-9z', build: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', land: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14', raze: 'M4 20l9-9M11 5l8 8M9 7l4-4 8 8-4 4z',
    market: 'M4 9h16l-1.500 11h-13zM8 9l3-6M16 9l-3-6M10 13v4M14 13v4', money: 'M4 20V10M10 20V4M16 20v-7M22 20H2', gear: 'M7 19a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM18 19a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM4 11V5h7l2 6h6v3M11 16h4.500', jobs: 'M9 6h12M9 12h12M9 18h12M3 6l1.500 1.500L7 5M3 12l1.500 1.500L7 11M3 18h3', log: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M5 19l1.400-1.400M17.600 6.400L19 5', cloud: 'M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-1A4.500 4.500 0 0 1 17 18z', rain: 'M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3', storm: 'M7 13a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 13M13 11l-3 5h4l-3 5', snow: 'M7 13a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500-.5A4 4 0 0 1 17 13zM8 17v.01M12 17v.01M16 17v.01M10 21v.01M14 21v.01',
    plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', pause: 'M8 5v14M16 5v14', menu: 'M4 7h16M4 12h16M4 17h16', snd: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6', mute: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4', x: 'M6 6l12 12M18 6L6 18', good: 'M4 12l5 5L20 6', bad: 'M12 3l10 18H2zM12 10v5M12 18v.01', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8v.01', goal: 'M5 21V4h13l-3 4 3 4H5' };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const img = {}, cimg = id => `<img class="cr" src="${img[id] ||= R.icon(id)}" alt="">`, shot = (k, id) => img[k + id] ||= R.shot(k, id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = (act, label, o = {}) => `<button class="btn ${o.c || ''}" data-act="${act}" ${o.off ? 'disabled' : ''} ${o.t ? `title="${esc(o.t)}"` : ''}>${label}</button>`;
  const sw = (act, on, label) => `<button class="sw" data-act="${act}" aria-pressed="${!!on}"><span>${label}</span></button>`;
  const head = t => `<div class="head"><h2>${t}</h2><button class="x" data-act="close" aria-label="Close">${ic('x')}</button></div>`;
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
  function set(el, html) { if (el._h === html) return; if (held && el.contains(held)) return; const a = document.activeElement, k = a && el.contains(a) && a.dataset.act; el._h = html; const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); if (k && document.activeElement?.dataset.act !== k) el.querySelector(`[data-act="${CSS.escape(k)}"]`)?.focus({ preventScroll: true }); }
  const MS = D.MONTHS.map(m => m.slice(0, 3)), months = a => a.map(m => MS[m]).join(', ');

  // ---------- HUD ----------
  const TOOLS = [[null, 'hand', 'Select'], ['arable', 'arable', 'Field'], ['pasture', 'pasture', 'Pasture'], ['road', 'road', 'Road'], ['tree', 'tree', 'Tree'], ['build', 'build', 'Build'], ['land', 'land', 'Land'], ['raze', 'raze', 'Demolish']];
  const PANELS = [['market', 'market', 'Market'], ['money', 'money', 'Finance'], ['gear', 'gear', 'Machines'], ['jobs', 'jobs', 'Jobs'], ['log', 'log', 'News']];
  const buildOpen = () => R.tool === 'build' || !!D.BUILDINGS[R.tool];
  function hud() {
    const q = Sim.date(s), n = s.buildings.some(b => b.type === 'allomas') ? 7 : 3;
    set($('hud'), `<div class="money num ${s.cash < 0 ? 'neg' : ''}">${money(s.cash)}</div><div class="date num"><b>Year ${q.y}, ${D.MONTHS[q.m]} ${q.d}</b><div class="year"><i style="width:${Math.round(q.doy / 3.6)}%"></i></div></div>
      <div class="fc">${[s.wx, ...s.fc.slice(0, n)].map((w, i) => `<div title="${i ? (i === 1 ? 'Tomorrow' : `In ${i} days`) : 'Today'}${w.rain ? ', ' + nf1.format(w.rain) + ' mm of rain' : ''}">${ic(w.kind)}<span class="num">${Math.round(w.temp)}°</span></div>`).join('')}</div><div class="sp"></div>
      <div class="speed" role="group" aria-label="Speed">${[ic('pause'), '1×', '3×', '9×'].map((l, i) => `<button data-act="speed:${i}" class="${speed === i ? 'on' : ''}" aria-label="${i ? l + ' speed' : 'Pause'}">${l}</button>`).join('')}</div>
      <button class="ib" data-act="sound" aria-label="Turn sound ${Snd.on ? 'off' : 'on'}">${ic(Snd.on ? 'snd' : 'mute')}</button><button class="ib" data-act="menu" aria-label="Menu">${ic('menu')}</button>`);
    const waiting = s.jobs.filter(j => j.wait).length, offers = s.contracts.filter(c => !c.on || s.stock[c.crop] >= c.q).length;
    set($('rail'), PANELS.map(([id, i, l]) => `<button data-act="panel:${id}" class="${panel === id ? 'on' : ''}">${ic(i)}${l}${id === 'market' && offers ? `<em>${offers}</em>` : id === 'jobs' && waiting ? `<em>${waiting}</em>` : ''}</button>`).join(''));
    set($('dock'), TOOLS.map(([id, i, l], k) => `<button data-act="tool:${id}" class="${id === 'build' ? (buildOpen() ? 'on' : '') : R.tool === id ? 'on' : ''}">${ic(i)}${l}<kbd>${k + 1}</kbd></button>`).join(''));
    const g = D.GOALS[s.goal], v = g && Sim.clamp(g.f(s)); set($('goal'), g ? `<b>${g.t}</b>${g.r ? ` <span class="good">+${money(g.r)}</span>` : ''}<br><small>${g.h}</small>${bar(v, 'var(--corn)')}` : ''); $('goal').hidden = !g;
    set($('layers'), [['none', 'Default'], ['water', 'Water'], ['nutr', 'Nutrients'], ['health', 'Condition'], ['weeds', 'Pests']].map(([k, l]) => `<button data-act="layer:${k}" class="${R.layer === k ? 'on' : ''}">${l}</button>`).join(''));
    $('palette').hidden = !buildOpen(); if (buildOpen()) set($('palette'), Object.entries(D.BUILDINGS).filter(([k]) => k !== 'haz').map(([k, b]) => `<button data-act="tool:${k}" class="${R.tool === k ? 'on' : ''}" title="${esc(b.desc)}"><img src="${shot('b', k)}" alt="">${b.name}<br><small>${money(b.cost)}</small></button>`).join('') + `<p>${D.BUILDINGS[R.tool]?.desc || 'Choose a building, then click where it should go.'}</p>`);
    set($('zoom'), `<button data-act="zoom:1" title="Zoom in" aria-label="Zoom in">${ic('plus')}</button><button class="home" data-act="zoom:0" title="Reset zoom" aria-label="Reset zoom"></button><button data-act="zoom:-1" title="Zoom out" aria-label="Zoom out">${ic('minus')}</button>`);
    R.minimap($('mini'), s);
  }

  // ---------- panelek ----------
  function priceChart(h) { const W = 356, H = 96, a = Math.min(...h) * .96, b = Math.max(...h) * 1.02, X = i => i / (h.length - 1) * (W - 62), Y = v => 8 + (1 - (v - a) / (b - a)) * (H - 26), l = h.length - 1; return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Prices over the past ${h.length} weeks"><path d="M0 ${Y(b)}H${W - 62}M0 ${Y(a)}H${W - 62}" style="stroke:var(--line)"/><polyline points="${h.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" style="stroke:var(--plot)" stroke-width="2" stroke-linejoin="round"/><circle cx="${X(l)}" cy="${Y(h[l])}" r="4" style="fill:var(--plot);stroke:var(--bg)" stroke-width="2"/><g font-size="11" style="fill:var(--mute)"><text x="${W - 54}" y="14">max ${money(Math.max(...h))}</text><text x="${W - 54}" y="${H - 16}">min ${money(Math.min(...h))}</text><text x="0" y="${H - 2}">${h.length} weeks ago</text><text x="${W - 62}" y="${H - 2}" text-anchor="end">now</text></g></svg>`; }
  const PANEL = {
    market() {
      const c = Sim.capacity(s), h = s.market[market].hist, p = Sim.price(s, market), st = s.stock[market], ref = h[Math.max(0, h.length - 5)], ch = (p / ref - 1) * 100;
      return head('Market') + s.contracts.map(k => { const have = s.stock[k.crop] >= k.q; return `<div class="item">${cimg(k.crop)}<div class="grow"><b>${k.who}</b><br>${k.q} t of ${D.CROPS[k.crop].name.toLowerCase()}, ${money(k.pay)}<br><small>Due: ${Sim.dateStr(s, k.due)}${k.on ? `, ${nf.format(s.stock[k.crop])} t in stock` : ''}</small></div>${k.on ? btn('deliver:' + k.id, 'Deliver', { c: have ? 'pri' : '', off: !have }) : btn('accept:' + k.id, 'Accept', { c: 'pri', t: '15% penalty if late' })}</div>`; }).join('') +
        `<div class="item">${cimg(market)}<div class="grow"><b>${D.CROPS[market].name}</b><br><small>In stock: ${nf1.format(st)} t</small></div><div style="text-align:right"><span class="big num">${money(p)}</span> <small>per t</small><br><small class="${ch >= 0 ? 'good' : 'badc'}">${ch >= 0 ? '+' : ''}${nf1.format(ch)}% in a month</small></div></div>${priceChart(h)}
        <div class="row" style="margin:8px 0 14px">${[.25, .5, 1].map(k => btn(`sell:${market}:${k}`, k === 1 ? 'Sell all' : `Sell ${k * 100}%`, { off: st <= 0, c: k === 1 ? 'pri' : '' })).join('')}</div>` +
        meter('Dry storage', Sim.used(s, 'dry') / c.dry, `${nf.format(Sim.used(s, 'dry'))}/${c.dry} t`, 'var(--corn)') + meter('Cold storage', Sim.used(s, 'cool') / c.cool, `${nf.format(Sim.used(s, 'cool'))}/${c.cool} t`, 'var(--sky)') +
        `<h3>Crops</h3><div class="pick">${Object.keys(D.CROPS).map(id => `<button data-act="mk:${id}" class="${s.stock[id] > 0 ? 'have' : ''}${id === market ? ' now' : ''}"><img src="${img[id] ||= R.icon(id)}" alt="">${D.CROPS[id].name}<br><small class="num">${money(Sim.price(s, id))}${s.stock[id] > 0 ? ` · ${nf.format(s.stock[id])} t` : ''}</small></button>`).join('')}</div>`;
    },
    money() {
      const lim = Sim.creditLimit(s), y = {}; for (const b of [...s.books.slice(-11).map(b => b.cats), s.ledger]) for (const k in b) y[k] = (y[k] || 0) + b[k]; const rows = Object.entries(y).sort((a, b) => b[1] - a[1]), sum = rows.reduce((a, r) => a + r[1], 0), top = Math.max(1, ...rows.map(r => Math.abs(r[1])));
      return head('Finance') + `<small>Net worth</small><div class="big num">${money(Sim.worth(s))}</div><h3>Loan</h3><p>You owe <b>${money(s.debt)}</b> of a ${money(lim)} limit, at 9% interest a year.</p>${bar(lim ? s.debt / lim : 0, 'var(--red)')}<div class="row" style="margin-top:10px">${[3000, 15000].map(v => btn('borrow:' + D.kft(v), 'Borrow ' + money(D.kft(v)), { off: s.debt + D.kft(v) > lim })).join('')}${btn('repay:' + D.kft(3000), 'Repay ' + money(D.kft(3000)), { off: !s.debt || s.cash <= 0 })}${btn('repay:1e9', 'Repay all', { off: !s.debt || s.cash <= 0 })}</div>
        <h3>Insurance</h3>${sw('insure', s.insured, `Crop insurance, ${money(s.fields.filter(f => f.kind === 'arable').reduce((a, f) => a + Sim.area(f), 0) * 1.6)} a month. Covers 60% of losses.`)}
        <h3>Past 12 months</h3><table>${rows.map(([k, v]) => `<tr><td>${k}</td><td style="width:42%;padding-left:10px"><div class="bar" style="background:none"><i style="width:${Math.abs(v) / top * 100}%;background:${v < 0 ? 'var(--red)' : 'var(--green)'}"></i></div></td><td class="num" style="width:88px">${v > 0 ? '+' : ''}${money(v)}</td></tr>`).join('')}<tr><td><b>Balance</b></td><td></td><td class="num"><b class="${sum < 0 ? 'badc' : 'good'}">${sum > 0 ? '+' : ''}${money(sum)}</b></td></tr></table>`;
    },
    gear() {
      const c = Sim.capacity(s), J = id => s.jobs.find(j => j.id === id);
      return head(`Machines <small>${s.vehicles.length}/${c.veh} spaces</small>`) + `<div class="list">${s.vehicles.map(v => { const d = D.VEHICLES[v.type], j = J(v.job), sc = Sim.serviceCost(v); return `<div><span style="width:12px;height:34px;border-radius:4px;background:${d.color}"></span><div class="grow"><b>${d.name}</b> <small>${d.kind === 'kombajn' ? 'combine' : 'tractor'}</small><br><small>${j ? `${D.JOBS[j.type].name}, ${Sim.fieldById(s, j.field)?.name}` : v.st === 'park' ? 'In the shed' : 'Heading home'}</small>${bar(v.cond, v.cond < .35 ? 'var(--red)' : '')}</div>${btn('service:' + v.id, `Service ${money(sc)}`, { off: v.cond > .95 })}${btn('sellv:' + v.id, 'Sell', { c: 'dan', off: v.st !== 'park' })}</div>`; }).join('') || '<p>You have no machines. Nothing gets done without them.</p>'}</div><h3>Dealer</h3><div class="list">${Object.entries(D.VEHICLES).map(([k, d]) => `<div><span style="width:12px;height:34px;border-radius:4px;background:${d.color}"></span><div class="grow"><b>${d.name}</b><br><small>${d.desc} ${d.rate} acres/day.</small></div>${btn('buyv:' + k, money(d.cost), { c: 'pri', off: s.cash < d.cost || s.vehicles.length >= c.veh, t: s.vehicles.length >= c.veh ? 'No free space, build a machine shed' : '' })}</div>`).join('')}</div>`;
    },
    jobs() { return head('Jobs') + (s.jobs.length ? `<div class="list">${s.jobs.map(j => { const f = Sim.fieldById(s, j.field); return `<div><button class="grow" style="text-align:left" data-act="go:${f.id}"><b>${D.JOBS[j.type].name}${j.crop ? ': ' + D.CROPS[j.crop].name.toLowerCase() : ''}</b><br><small>${f.name}. ${j.veh ? 'In progress' : j.wait || 'Waiting for the previous job'}</small>${bar(j.i / Sim.area(f))}</button>${btn('cancel:' + j.id, 'Cancel', { c: 'dan' })}</div>`; }).join('')}</div>` : '<p>No jobs in the queue. Select a field and give it a task, or set up a crop rotation.</p>'); },
    log() { return head('News') + `<div class="list">${s.log.map(l => `<div class="k-${l.kind}">${ic(l.kind === 'warn' ? 'bad' : l.kind)}<${l.x != null ? `button data-act="fly:${l.x}:${l.y}"` : 'div'} class="grow" style="text-align:left">${esc(l.text)}<br><small>${Sim.dateStr(s, l.day)}</small></${l.x != null ? 'button' : 'div'}></div>`).join('')}</div>`; },
  };

  // ---------- kijelölés ----------
  function inspect() {
    const el = $('inspect'), sel = R.sel; $('game').classList.toggle('insp', !!sel && !R.tool); if (!sel || R.tool) { el.hidden = true; return; }
    const o = sel.t === 'field' ? Sim.fieldById(s, sel.id) : sel.t === 'bld' ? Sim.bldById(s, sel.id) : sel; if (!o) { R.sel = null; el.hidden = true; return; }
    el.hidden = false; set($('inspectBody'), sel.t === 'bld' ? bld(o) : sel.t === 'field' ? (o.kind === 'arable' ? arable(o) : pasture(o)) : '');
  }
  function bld(b) { const d = D.BUILDINGS[b.type]; return head(d.name) + `<img src="${shot('b', b.type)}" alt="" style="width:192px;display:block;margin:0 auto"><p>${d.desc}</p>${d.up ? `<p><small>Upkeep: ${money(d.up)} a month</small></p>` : ''}<div class="row" style="margin-top:12px">${b.type === 'geppark' ? btn('panel:gear', 'Machines', { c: 'pri' }) : ''}${b.type === 'silo' || b.type === 'huto' ? btn('panel:market', 'Stock and market', { c: 'pri' }) : ''}${b.type === 'haz' ? btn('panel:money', 'Finance', { c: 'pri' }) : btn(`razeb:${b.x}:${b.y}`, `Demolish (+${money(d.cost * .35)})`, { c: 'dan' })}</div>`; }
  const lvl = v => v < .2 ? 'low' : v < .45 ? 'medium' : 'high';
  function arable(f) {
    const c = f.crop && D.CROPS[f.crop], q = Sim.date(s), jobs = s.jobs.filter(j => j.field === f.id), J = t => jobs.some(j => j.type === t), ripe = Sim.isRipe(f), tower = Sim.near(s, 'viztorony', f);
    let h = head(`${f.name} <small>${Sim.area(f)} acres</small>`);
    if (c) { const e = Sim.expected(s, f), young = c.perennial && f.age < 1; h += `<div class="item" style="border:0;padding-top:0">${cimg(f.crop)}<div class="grow"><b>${c.name}</b><br><small>${ripe ? 'Ripe, ready to harvest' : young ? 'Young orchard, bears next year' : f.done ? 'Already picked this year' : f.growth < 1 ? 'Freshly sown' : `Growth: ${Math.min(99, Math.floor(f.growth / c.need * 100))}%`}</small></div><div style="text-align:right"><b class="num">${young || f.done || f.growth < 8 ? '–' : nf.format(e) + ' t'}</b><br><small>${young || f.done || f.growth < 8 ? 'expected' : '≈ ' + money(e * Sim.price(s, f.crop))}</small></div></div>${bar(f.growth / c.need, ripe ? 'var(--corn)' : '')}`; }
    else h += `<p>${f.tilled ? 'Plowed and ready to sow.' : f.stubble ? 'Stubble after the harvest.' : 'Lying fallow.'}</p>`;
    if (jobs.length) h += `<p style="margin-top:8px"><small>${jobs.map(j => `${D.JOBS[j.type].name}: ${j.veh ? Math.round(j.i / Sim.area(f) * 100) + '%' : j.wait || 'queued'}`).join(' · ')}</small></p>`;
    h += `<h3>Condition</h3>` + meter('Water', f.water, c ? (f.water < c.water - .15 ? 'low' : f.water > c.water + .3 ? 'too much' : 'good') : nf.format(f.water * 100) + '%', 'var(--sky)', c && c.water) + meter('Nutrients', f.nutr, f.nutr < .3 ? 'low' : f.nutr < .5 ? 'medium' : 'plentiful', 'var(--nutr)') + meter('Weeds', f.weeds, lvl(f.weeds), f.weeds > .45 ? 'var(--red)' : 'var(--warn)') + meter('Pests', f.pests, lvl(f.pests), f.pests > .45 ? 'var(--red)' : 'var(--warn)') + meter('Disease', f.dis, lvl(f.dis), f.dis > .45 ? 'var(--red)' : 'var(--warn)') + (f.dmg > .02 ? meter('Damage', f.dmg, Math.round(f.dmg * 100) + '%', 'var(--red)') : '');
    h += `<div class="row" style="margin-top:10px">${ripe ? btn(`job:${f.id}:harvest`, 'Harvest', { c: 'pri', off: J('harvest') }) : ''}${c ? '' : btn(`job:${f.id}:till`, 'Plow', { off: f.tilled || J('till') })}${['fert', 'weed', 'spray'].map(t => btn(`job:${f.id}:${t}`, { fert: 'Fertilize', weed: 'Weed', spray: 'Spray' }[t], { off: J(t), t: money(Sim.jobCost(f, t)) })).join('')}${c ? btn(`plow:${f.id}`, 'Plow under', { c: 'dan', off: J('till'), t: 'The crop will be lost' }) : ''}</div>`;
    h += sw(`irr:${f.id}`, f.irr, tower ? 'Irrigation' : 'Irrigation (needs a water tower nearby)');
    const t = D.CROPS[tipCrop]; h += `<h3>${c || J('sow') ? 'Add to rotation' : 'Sow'}</h3><div class="pick">${Object.entries(D.CROPS).map(([k, d]) => `<button data-act="crop:${f.id}:${k}" data-tip="${k}" class="${f.plan.includes(k) ? 'now' : ''}" aria-pressed="${f.plan.includes(k)}"><img src="${img[k] ||= R.icon(k)}" alt="">${d.name}${d.sow.includes(q.m) ? '<span class="sown">Sow now</span>' : ''}</button>`).join('')}</div><div class="tip">${t ? `<b>${t.name}</b>. ${t.desc}<br>Sow in: ${months(t.sow)}. Seed: ${money(t.seed * Sim.area(f))}. Price: ${money(Sim.price(s, tipCrop))} per t.` : 'Crops marked “Sow now” are in season. Others are sown when their season comes. A green outline means the crop is in the rotation.'}</div>`;
    h += `<h3>Crop rotation</h3><div class="chips">${f.plan.map((p, i) => `<button class="chip" data-act="unplan:${f.id}:${i}" title="Remove"><img src="${img[p] ||= R.icon(p)}" alt="">${D.CROPS[p].name}</button>`).join('') || '<small>Empty. Whatever you sow joins the rotation.</small>'}</div>`;
    return h + `<h3>Automation</h3>${sw(`auto:${f.id}:sow`, f.auto.sow, 'Sow by rotation')}${sw(`auto:${f.id}:care`, f.auto.care, 'Fertilizing and crop protection')}${sw(`auto:${f.id}:harvest`, f.auto.harvest, 'Harvest as soon as it’s ripe')}<div class="row" style="margin-top:10px">${btn('rmfield:' + f.id, 'Remove field', { c: 'dan' })}</div>`;
  }
  function pasture(f) {
    const a = f.animal && D.ANIMALS[f.animal], cap = Sim.herdCap(f), barn = Sim.near(s, 'istallo', f); let h = head(`${f.name} <small>${Sim.area(f)} acres</small>`);
    if (f.count) h += `<div class="item" style="border:0;padding-top:0"><img src="${shot('a', f.animal)}" alt="" style="width:80px"><div class="grow"><b>${f.count} ${(f.count === 1 ? a.name.replace(/s$/, '') : a.name).toLowerCase()}</b><br><small>Room for ${cap}. Produces ${a.prod}.</small></div></div>${meter('Health', f.health, Math.round(f.health * 100) + '%', f.health < .5 ? 'var(--red)' : '')}<table style="margin-top:8px"><tr><td>Monthly income</td><td class="num">${money(f.count * a.income * f.health)}</td></tr><tr><td>Feed per month</td><td class="num">${nf1.format(f.count * a.feed)} t</td></tr><tr><td>Barn nearby</td><td>${barn ? 'yes' : '<b class="badc">no</b>'}</td></tr></table><p style="margin-top:8px"><small>Animals eat alfalfa from storage, then corn. When it runs out, pricier feed is bought in.</small></p><div class="row" style="margin-top:10px">${[1, 5, 20].map(n => btn(`buya:${f.id}:${f.animal}:${n}`, `+${n}`, { off: f.count >= cap || s.cash < a.cost, t: money(a.cost) + ' each' })).join('')}${btn(`sella:${f.id}:5`, 'Sell 5')}${btn(`sella:${f.id}:1e9`, 'Sell all', { c: 'dan' })}</div>`;
    else h += `<p>Empty pasture. Choose an animal!</p><div class="list">${Object.entries(D.ANIMALS).map(([k, d]) => `<div><img src="${shot('a', k)}" alt="" style="width:62px"><div class="grow"><b>${d.name}</b><br><small>${money(d.cost)} each, room for ${d.dens * Sim.area(f)}. Gives ${d.prod}.</small></div>${btn(`buya:${f.id}:${k}:5`, 'Buy 5', { c: 'pri', off: s.cash < d.cost * 5 })}</div>`).join('')}</div>`;
    return h + `<div class="row" style="margin-top:12px">${btn('rmfield:' + f.id, 'Remove pasture', { c: 'dan' })}</div>`;
  }

  // ---------- értesítések ----------
  function toast(kind, text, x, y) {
    const f = $('feed'), b = document.createElement('button'); b.className = 'k-' + kind; b.innerHTML = ic(kind === 'warn' ? 'bad' : kind) + `<span>${esc(text)}</span>`;
    b.onclick = () => { if (x != null) R.flyTo(x, y); b.remove(); }; f.append(b); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => b.remove(), kind === 'bad' || kind === 'goal' ? 9000 : 6000);
  }
  function pumpLog() { const n = s.log.filter(l => l.id > seenLog).reverse(); if (!n.length) return; seenLog = s.log[0].id; let snd = null; for (const l of n.slice(-4)) { toast(l.kind, l.text, l.x, l.y); snd = l.kind === 'goal' ? 'goal' : l.kind === 'bad' ? 'bad' : l.kind === 'good' ? 'good' : snd; } if (snd) Snd.play(snd); }
  function res(r, ok) { if (r && r.ok) { if (ok) Snd.play(ok); } else { Snd.play('no'); if (r && r.why) toast('warn', r.why + '.'); } draw(); return r && r.ok; }

  // ---------- mentés ----------
  function save(slot, quiet) { if (!s || s.over) return; try { localStorage.setItem(KEY + slot, JSON.stringify(s)); if (!quiet) toast('good', 'Saved.'); } catch { toast('bad', 'Couldn’t save, storage is full.'); } }
  function read(slot) { try { const o = JSON.parse(localStorage.getItem(KEY + slot)); return o && o.v === 1 ? root.migrate(o) : null; } catch { return null; } }
  function start(state) { s = root.game = state; zoom = null; seenLog = s.log[0] ? s.log[0].id - 1 : 0; panel = null; R.sel = null; R.tool = null; speed = 1; saveT = Math.floor(s.day / 30); overShown = false; helpBack = false; const b = s.buildings[0]; R.cam.z = ZOOM; const [x, y] = [b.x + 2, b.y + 3]; R.cam.x = (x - y) * 32; R.cam.y = (x + y) * 16; $('menu').innerHTML = ''; $('game').hidden = false; Snd.init(); draw(); }

  // ---------- menü ----------
  let pickMap = 'folyo', seeds = {};
  function menu(over) {
    const slots = ['auto', '1', '2', '3'].map(k => [k, read(k)]), playing = s && !$('game').hidden && !over; for (const m in D.MAPS) seeds[m] ||= Math.floor(Math.random() * 1e9);
    $('menu').innerHTML = `<div class="sheet"><header>${playing ? `<button class="x" data-act="resume" aria-label="Close">${ic('x')}</button>` : ''}<h1>Barázda</h1><p>${over ? `The bank foreclosed on the farm in year ${Sim.date(s).y}. Start again, and keep a bigger reserve next time.` : 'Turn a small homestead into a thriving farm.'}</p><div class="hb">${btn('crops', 'Crop info')}${btn('help', 'Help')}</div></header><div class="body">
      ${playing ? `<div class="row" style="margin-bottom:16px">${btn('resume', 'Continue', { c: 'pri' })}${[1, 2, 3].map(n => btn('save:' + n, `Save to slot ${n}`)).join('')}</div>` : slots[0][1] ? `<div class="row" style="margin-bottom:16px">${btn('load:auto', 'Continue last game', { c: 'pri' })}</div>` : ''}
      ${slots.some(([k, v]) => v) ? `<h3>Saved games</h3><div class="row">${slots.filter(([, v]) => v).map(([k, v]) => btn('load:' + k, `${k === 'auto' ? 'Autosave' : 'Slot ' + k} <small>${D.MAPS[v.map].name}, year ${Sim.date(v).y}, ${money(v.cash)}</small>`)).join('')}</div>` : ''}
      <h3>New farm</h3><div class="maps">${Object.entries(D.MAPS).map(([k, m]) => `<button data-act="pick:${k}" class="${k === pickMap ? 'on' : ''}"><canvas width="192" height="192" data-map="${k}"></canvas><strong>${m.name}</strong><small>${m.desc}</small><br><small>Starting money: ${money(m.cash)}</small></button>`).join('')}</div><div class="row">${btn('new', 'Start new game', { c: playing || slots[0][1] ? '' : 'pri' })}${btn('reroll', 'Other landscapes')}${root.shell?.quit ? btn('quit', 'Exit game', { c: 'exit' }) : ''}<span style="margin-left:auto"></span>${btn('fullscreen', 'Full screen', { t: 'F' })}${btn('about', 'About')}</div></div></div>`;
    for (const c of $('menu').querySelectorAll('canvas')) preview(c, c.dataset.map);
  }
  function preview(c, m) { const t = Sim.newGame(m, seeds[m]), k = c.getContext('2d'), n = 4; for (let i = 0; i < D.N * D.N; i++) { const x = i % D.N, y = Math.floor(i / D.N); k.fillStyle = t.road[i] ? '#f0e2bd' : t.bid[i] ? '#c65a3e' : t.terr[i] === 1 ? '#4a93cf' : t.fid[i] ? '#e3bf4f' : t.terr[i] === 2 ? '#4f8a48' : ['#a5bf69', '#94bd60', '#82b957'][Math.min(2, Math.max(0, Math.floor((t.fert[i] - .3) * 5)))]; k.fillRect(x * n, y * n, n, n); } k.strokeStyle = '#fff'; k.lineWidth = 2; k.strokeRect(32, 64, 64, 64); }
  function help() {
    helpBack = true; $('menu').innerHTML = `<div class="sheet help" style="width:min(720px,100%)"><div class="body">${head('Help').replace('close', 'back')}
      <p>A year has 360 days. Plow, sow, tend your fields, harvest, then sell at a good price. Machines do the jobs you assign on their own and travel faster on roads.</p>
      <h3>Tips from an old hand</h3><p>Rotate your crops: sowing the same one again lets pests spread. Soybeans and alfalfa put nutrients back into the soil. Prices are low at harvest, so it pays to wait if you have a silo and a cold store. Build a road across water to make a bridge.</p>
      <h3>Keys</h3><div class="keys"><kbd>Space</kbd><span>pause</span><kbd>+ and −</kbd><span>speed</span><kbd>1–8</kbd><span>tools</span><kbd>Esc</kbd><span>back, close</span><kbd>F</kbd><span>full screen on and off</span><kbd>M</kbd><span>market</span><kbd>K</kbd><span>finance</span><kbd>T</kbd><span>machines</span><kbd>J</kbd><span>jobs</span><kbd>N</kbd><span>news</span><kbd>W A S D, arrows</kbd><span>move the map</span></div>
      <h3>Mouse and trackpad</h3><p>Drag to move the map, scroll or pinch to zoom, or use the buttons in the bottom right corner; the round one resets the zoom. While building, drag with the right button to move the map.</p></div></div>`;
  }

  function crops() { // növényhatározó: a vethető hónapok kiemelve
    helpBack = true; $('menu').innerHTML = `<div class="sheet" style="width:min(1040px,100%)"><div class="body">${head('Crop info').replace('close', 'back')}
      <p>The marked months are when you can sow.</p><ul class="crops">${Object.entries(D.CROPS).map(([id, c]) => `<li><img src="${R.icon(id)}" alt=""><div><h3>${c.name}</h3><p>${c.desc}</p><ol aria-label="Sow in ${c.sow.map(m => D.MONTHS[m]).join(', ')}">${D.MONTHS.map((m, i) => `<li${c.sow.includes(i) ? ' class="on"' : ''}>${m[0]}</li>`).join('')}</ol></div></li>`).join('')}</ul></div></div>`;
    $('menu').scrollTop = 0;
  }

  function about() {
    helpBack = true; const v = root.shell?.version; $('menu').innerHTML = `<div class="sheet" style="width:min(460px,100%)"><header><h1>Barázda</h1>${v ? `<p>Version ${v}</p>` : ''}</header><div class="body"><p>© Benedek Sebők</p><div class="row" style="margin-top:16px">${btn('back', 'Back', { c: 'pri' })}</div></div></div>`;
  }

  // ---------- műveletek ----------
  const F = id => Sim.fieldById(s, +id);
  const A = {
    speed: n => { speed = +n; Snd.play('click'); }, sound: () => Snd.toggle(), menu: () => menu(), resume: () => { $('menu').innerHTML = ''; }, help, crops, about, quit: () => root.shell.quit(), fullscreen: () => { if (root.shell?.fullscreen) root.shell.fullscreen(); else if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }, back: () => { helpBack = false; menu(s && s.over); },
    tool: t => { t = t === 'null' ? null : t; R.tool = R.tool === t || (t === 'build' && buildOpen()) ? null : t; R.drag = null; R.cv.classList.toggle('tool', !!R.tool); Snd.play('click'); },
    panel: p => { panel = panel === p ? null : p; $('panelBody').scrollTop = 0; Snd.play('click'); }, layer: l => { R.layer = l; },
    zoom: d => { zoom = { x: innerWidth / 2, y: innerHeight / 2, left: +d ? push(zoom, d * .35) : Math.log(ZOOM / R.cam.z), v: zoom ? zoom.v : 0 }; Snd.play('click'); }, // a képernyő közepe marad a helyén
    mk: c => { market = c; }, sell: (c, k) => { const r = Sim.sell(s, c, s.stock[c] * k); if (res(r, 'coin')) toast('good', `Sold for ${money(r.v)}.`); },
    accept: id => { const c = s.contracts.find(q => q.id == id); if (c) { c.on = true; Snd.play('place'); } }, deliver: id => { const r = Sim.deliver(s, +id); if (res(r, 'coin')) toast('good', `Delivered for ${money(r.v)}.`); },
    borrow: v => res(Sim.borrow(s, +v), 'coin'), repay: v => res(Sim.repay(s, +v), 'coin'), insure: () => { s.insured = !s.insured; },
    buyv: k => res(Sim.buyVehicle(s, k), 'coin'), sellv: id => res(Sim.sellVehicle(s, +id), 'coin'), service: id => res(Sim.service(s, +id), 'place'),
    cancel: id => Sim.cancelJob(s, +id), go: id => { const f = F(id); R.tool = null; R.sel = { t: 'field', id: f.id }; R.flyTo(f.x + f.w / 2, f.y + f.h / 2); }, fly: (x, y) => R.flyTo(+x, +y),
    job: (id, t) => res(Sim.addJob(s, +id, t), 'place'), plow: id => res(Sim.addJob(s, +id, 'till'), 'place'),
    irr: id => { const f = F(id); if (!Sim.near(s, 'viztorony', f)) return res({ ok: false, why: 'This needs a water tower within 9 tiles' }); f.irr = !f.irr; },
    crop: (id, c) => { const f = F(id); tipCrop = c; const now = !f.crop && D.CROPS[c].sow.includes(Sim.date(s).m) && !s.jobs.some(j => j.field === f.id && j.type === 'sow'); if (now) { if (res(Sim.sowField(s, f.id, c), 'place') && !f.plan.includes(c)) f.plan.unshift(c); } else if (f.plan.length < 6) { f.plan.push(c); Snd.play('click'); } else res({ ok: false, why: 'A rotation can hold 6 crops at most' }); },
    unplan: (id, i) => F(id).plan.splice(+i, 1), auto: (id, k) => { const f = F(id); f.auto[k] = !f.auto[k]; },
    rmfield: id => { Sim.removeField(s, +id); R.sel = null; Snd.play('place'); }, razeb: (x, y) => { if (res(Sim.demolish(s, +x, +y), 'place')) R.sel = null; },
    buya: (id, k, n) => res(Sim.buyAnimals(s, +id, k, +n), 'coin'), sella: (id, n) => res(Sim.sellAnimals(s, +id, +n), 'coin'),
    save: n => { save(n); $('menu').innerHTML = ''; }, load: n => { const o = read(n); if (o) start(o); }, pick: m => { pickMap = m; const y = $('menu').scrollTop; menu(s && s.over); $('menu').scrollTop = y; }, reroll: () => { seeds = {}; menu(s && s.over); }, new: () => { start(Sim.newGame(pickMap, seeds[pickMap])); seeds = {}; save('auto', true); },
    close: e => 0,
  };
  document.addEventListener('pointerdown', e => { held = e.target.closest?.('button'); Snd.init(); }, true);
  addEventListener('pointerup', () => setTimeout(() => { held = false; }), true); addEventListener('pointercancel', () => { held = false; }, true);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; held = false; const [k, ...a] = b.dataset.act.split(':');
    if (k === 'close') { if (b.closest('#panel')) panel = null; else R.sel = null; } else A[k](...a); draw();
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
  // Az egér első lépése tört szám (macOS) vagy nagy ugrás (Windows), a trackpadé kis egész; a mozdulat végéig az első esemény dönt.
  let mouse = false, panelT = -1e9;
  for (const id of ['panelBody', 'inspectBody', 'menu']) $(id).addEventListener('wheel', e => {
    const el = e.currentTarget, now = performance.now(), d = e.deltaMode ? e.deltaY * 30 : e.deltaY; if (now - panelT > 200 && !(roll && roll.el === el)) mouse = false; panelT = wheelT = now;
    if (e.ctrlKey || !d || !e.cancelable) return; if (!Number.isInteger(d) || Math.abs(d) >= 40) mouse = true; if (!mouse) { roll = null; return; }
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
    if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
    if ($('menu').innerHTML) { if (k === 'escape') { if (helpBack) { helpBack = false; menu(s && s.over); } else if (s && !s.over && !$('game').hidden) A.resume(); } return; }
    if (!s) return;
    if (k === ' ') { e.preventDefault(); document.activeElement?.blur?.(); if (speed) { A.prev = speed; speed = 0; } else speed = A.prev || 1; }
    else if (k === '+' || k === '=') speed = Math.min(3, speed + 1); else if (k === '-') speed = Math.max(0, speed - 1);
    else if (/^[1-8]$/.test(k)) A.tool(String(TOOLS[k - 1][0]));
    else if (k === 'escape') { if (R.drag) { R.drag = null; pan = null; } else if (R.tool) A.tool('null'); else if (R.sel) R.sel = null; else if (panel) panel = null; else menu(); }
    else { const p = { m: 'market', k: 'money', t: 'gear', j: 'jobs', n: 'log' }[k]; if (p) A.panel(p); else keys.add(k); }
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
    inspect(); }
  function engines() { // a képernyő közepéhez legközelebbi járó gépek hangereje és iránya
    const e = { traktor: [0, 0], kombajn: [0, 0] };
    for (const v of s.vehicles) if (v.st !== 'park') { const [x, y] = R.toScreen(v.x + .5, v.y + .5), dx = (x - innerWidth / 2) / innerWidth, dy = (y - innerHeight / 2) / innerHeight, k = D.VEHICLES[v.type].kind, l = Math.max(0, 1 - Math.hypot(dx, dy) * 1.15) * Math.min(1, R.cam.z / 1.6); if (l > e[k][0]) e[k] = [l, Math.max(-.7, Math.min(.7, dx * 1.6)), v.st === 'work']; }
    return e;
  }
  let demo = null;
  function loop(t) {
    const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; clock += dt; const open = !!$('menu').innerHTML; glidePanel(dt);
    if (s && !$('game').hidden) {
      if (!open && speed && !s.over) { let d = dt * SPEEDS[speed]; while (d > 0) { const h = Math.min(.1, d); Sim.step(s, h); d -= h; } }
      if (!open) { const v = 700 * dt / R.cam.z, m = (a, b) => keys.has(a) || keys.has(b); if (m('w', 'arrowup')) R.cam.y -= v; if (m('s', 'arrowdown')) R.cam.y += v; if (m('a', 'arrowleft')) R.cam.x -= v; if (m('d', 'arrowright')) R.cam.x += v; if (keys.size) { R.fly = null; R.clampCam(); } }
      glide(dt); Photo.busy = !!zoom || !!roll || performance.now() - Math.max(scrollT, wheelT) < BUSY;
      const run = !!speed && !open && !s.over; R.frame(s, speed || open ? dt : dt * .4, run ? 1 : 0); pumpLog(); Snd.ambient(s, Sim.date(s).m, clock, run ? engines() : null);
      if ((uiT += dt) > .25) draw(true);
      if (!Photo.busy && Math.floor(s.day / 30) !== saveT) { saveT = Math.floor(s.day / 30); save('auto', true); }
      if (s.over && !overShown) { overShown = true; localStorage.removeItem(KEY + 'auto'); menu(true); }
    } else { if (!demo) { demo = Sim.newGame('folyo', 11); for (let i = 0; i < 110; i++) Sim.step(demo, 1); R.cam.x = -300; R.cam.y = 660; R.cam.z = 1.5; } R.frame(demo, dt); }
    requestAnimationFrame(loop);
  }
  addEventListener('beforeunload', () => { if (s && !$('game').hidden) save('auto', true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && s && !$('game').hidden) save('auto', true); });
  menu(); requestAnimationFrame(loop);
})(globalThis);
