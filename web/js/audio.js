// Hangok WebAudióval előállítva, hangfájlok nélkül: természet, eső, gépek és jelzések.
(function (root) {
  let ac, out, nature, rain, wind, crickets, motors, on = localStorage.getItem('barazda.hang') !== '0', next = { bird: 2, drop: 0, frog: 9, thunder: 6 };
  const node = (type, o) => { const n = ac['create' + type](); for (const k in o) n[k] instanceof AudioParam ? n[k].value = o[k] : n[k] = o[k]; return n; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[n.length - 1]; };
  const glide = (p, v, t = .8) => p.setTargetAtTime(v, ac.currentTime, t);
  function noise(sec, pink) { // rózsaszín zaj: a természetes zúgáshoz közelebb áll, mint a fehér
    const n = ac.sampleRate * sec, fade = ac.sampleRate * .4 | 0, raw = new Float32Array(n + fade), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let p = [0, 0, 0], l = 0;
    for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; if (pink) { p[0] = .99765 * p[0] + w * .099; p[1] = .963 * p[1] + w * .2965; p[2] = .57 * p[2] + w * 1.0527; raw[i] = (p[0] + p[1] + p[2] + w * .1848) * .16; } else { l = l * .985 + w * .015; raw[i] = l * 5; } }
    for (let i = 0; i < n; i++) d[i] = raw[i]; for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); } // varratmentes ismétlés
    const s = node('BufferSource', { buffer: b, loop: true }); s.start(); return s;
  }
  const lfo = (freq, amt, target, type = 'sine') => { const o = node('Oscillator', { type }); o.frequency.value = freq; chain(o, node('Gain', { gain: amt })).connect(target); o.start(); return o; };
  function hum(freq) { // motorzúgás a Gellert tankjának receptje szerint: 2 másodperc, varratmentesen ismételhető
    const RATE = 22050, n = RATE * 2, raw = new Float32Array(n), d = new Float32Array(n), k = 1 - Math.exp(-2 * Math.PI * 420 / RATE); let a = 0, b = 0, peak = 0;
    for (let i = 0; i < n; i++) { const t = i / RATE, ph = 2 * Math.PI * freq * t + .5 * Math.sin(2 * Math.PI * 1.5 * t); let h = 0; for (let m = 1; m < 7; m++) h += Math.sin(m * ph) / m; raw[i] = h * (.75 + .25 * Math.sin(2 * Math.PI * freq / 4 * t)) + Math.random() * 1.4 - .7; }
    for (let i = 0; i < 2 * n; i++) { a += (raw[i % n] - a) * k; b += (a - b) * k; if (i >= n) { d[i - n] = b; peak = Math.max(peak, Math.abs(b)); } } // a második kör már beállt szűrővel szól
    return d.map(v => v / peak * .9155);
  }
  function motor(freq) {
    const d = hum(freq), b = ac.createBuffer(1, d.length, 22050), g = node('Gain', { gain: 0 }), pan = node('StereoPanner', {}); b.copyToChannel(d, 0);
    const s = node('BufferSource', { buffer: b, loop: true }); s.start(); chain(s, g, pan, out); return { g, pan };
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    ac = new AudioContext(); out = node('Gain', { gain: on ? .5 : 0 }); chain(out, node('DynamicsCompressor', { threshold: -14, ratio: 3 }), ac.destination); nature = node('Gain', { gain: 1 }); nature.connect(out);
    // eső: sötét, puha suhogás éles sistergés nélkül
    rain = { g: node('Gain', { gain: 0 }), f: node('BiquadFilter', { type: 'lowpass', frequency: 900, Q: .2 }) }; const swell = node('Gain', { gain: 1 }); chain(noise(7, true), node('BiquadFilter', { type: 'highpass', frequency: 160, Q: .2 }), rain.f, node('BiquadFilter', { type: 'lowpass', frequency: 2200, Q: .2 }), swell, rain.g, nature); lfo(.11, .16, swell.gain);
    wind = { g: node('Gain', { gain: 0 }), f: node('BiquadFilter', { type: 'bandpass', frequency: 330, Q: .5 }) }; const gust = node('Gain', { gain: .7 }); chain(noise(9, true), wind.f, gust, wind.g, nature); lfo(.07, .3, gust.gain); lfo(.05, 110, wind.f.frequency);
    crickets = node('Gain', { gain: 0 }); for (const [f, r, p] of [[4150, 17, -.5], [4480, 14.5, .5]]) { const o = node('Oscillator', {}), a = node('Gain', { gain: .5 }), b = node('Gain', { gain: .5 }); o.frequency.value = f; o.start(); lfo(r, .5, a.gain); lfo(r / 23, .5, b.gain); chain(o, a, b, node('StereoPanner', { pan: p }), crickets); } crickets.connect(nature);
    motors = { traktor: motor(54), kombajn: motor(42) };
  }
  function tone(f0, f1, len, vol, type = 'sine', at = 0, dest = out, atk = .012) { if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .05); }
  const S = { click: () => tone(520, 420, .06, .09, 'triangle'), place: () => { tone(190, 90, .13, .3, 'triangle'); tone(660, 700, .08, .05, 'sine', .05); }, coin: () => { tone(988, 990, .1, .1, 'triangle'); tone(1319, 1320, .25, .1, 'triangle', .08); }, no: () => tone(210, 150, .16, .14, 'triangle'), good: () => [523, 659, 784].forEach((f, i) => tone(f, f, .28, .09, 'triangle', i * .09)), bad: () => { tone(330, 311, .25, .12, 'triangle'); tone(262, 233, .4, .12, 'triangle', .18); }, goal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .4, .1, 'triangle', i * .11)) };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const place = () => { const p = node('StereoPanner', { pan: rnd(-.8, .8) }); p.connect(nature); setTimeout(() => p.disconnect(), 6000); return p; };
  const BIRDS = [ // énekminták
    p => { const f = rnd(2600, 3300); for (let i = 0; i < 5; i++) tone(f * (i % 2 ? .8 : 1), f * (i % 2 ? .78 : 1.04), .13, .02, 'sine', i * .17, p, .03); }, // kétszótagú füttyögés
    p => { const f = rnd(3300, 4100); for (let i = 0; i < 9; i++) tone(f, f * .82, .05, .013, 'sine', i * .075, p); }, // csicsergés
    p => { let at = 0; for (let i = 0; i < 6; i++) { const f = rnd(1900, 3000), l = rnd(.1, .24); tone(f, f * rnd(.8, 1.25), l, .018, 'sine', at, p, .03); at += l + rnd(.02, .1); } }, // rigóféle dallam
    p => { for (let i = 0; i < 2; i++) { tone(660, 650, .22, .022, 'sine', i * 1.3, p, .04); tone(525, 515, .34, .022, 'sine', i * 1.3 + .34, p, .04); } }, // kakukk
    p => { for (let i = 0; i < 3; i++) tone(440, 400, i === 1 ? .5 : .24, .018, 'sine', [0, .32, .9][i], p, .06); }, // gerle
  ];
  function ambient(s, month, t, eng) {
    if (!ac) return; const w = s.wx, wet = w.rain > 0 && w.kind !== 'snow', warm = month > 1 && month < 10, heavy = Math.min(1, w.rain / 20);
    glide(rain.g.gain, wet ? .2 + heavy * .1 : 0, 1.6); glide(rain.f.frequency, 750 + heavy * 650, 2);
    glide(wind.g.gain, w.kind === 'storm' ? .42 : wet ? .2 : month < 2 || month > 9 ? .26 : .13, 2.5);
    glide(crickets.gain, !wet && w.temp > 17 && month > 5 && month < 9 ? .009 : 0, 2.5);
    for (const k in motors) { const [l, p, work] = eng ? eng[k] : [0, 0, false]; glide(motors[k].g.gain, l * (work ? .32 : .29), .1); glide(motors[k].pan.pan, p, .2); }
    if (t > next.bird) { next.bird = t + rnd(3, month < 6 ? 8 : 13); if (warm && !wet) BIRDS[Math.floor(Math.random() * (month > 2 && month < 7 ? 5 : 3))](place()); }
    if (wet && t > next.drop) { next.drop = t + rnd(.12, .5); const f = rnd(500, 1100); tone(f, f * 1.25, .07, .008, 'sine', 0, nature, .01); }
    if (t > next.frog) { next.frog = t + rnd(9, 20); if (month > 2 && month < 8 && w.temp > 11 && s.map !== 'homok') { const p = place(), f = rnd(260, 330); for (let i = 0; i < 6; i++) tone(f, f * 1.12, .07, .012, 'triangle', i * .12, p); } }
    if (w.kind === 'storm' && t > next.thunder) { next.thunder = t + rnd(7, 16); tone(62, 34, 2.8, .16, 'triangle', 0, nature, .35); tone(47, 30, 3.6, .14, 'sine', .4, nature, .5); }
  }
  root.Snd = { init, play: k => S[k] && S[k](), ambient, tap: () => { const a = node('Analyser', { fftSize: 8192, smoothingTimeConstant: .6 }); out.connect(a); return a; }, get on() { return on; }, toggle() { on = !on; localStorage.setItem('barazda.hang', on ? '1' : '0'); if (out) out.gain.value = on ? .5 : 0; } };
})(globalThis);
