// A magyar nyelvű korábbi mentések szövegeit (táblanevek, pénzügyi kategóriák, hírek, megrendelők) angolra, a forintos összegeket dollárra váltja betöltéskor.
(function (root) {
  const CROPS = { 'búza': 'wheat', 'repce': 'rapeseed', 'kukorica': 'corn', 'napraforgó': 'sunflower', 'szója': 'soybeans', 'lucerna': 'alfalfa', 'burgonya': 'potatoes', 'paprika': 'peppers', 'paradicsom': 'tomatoes', 'görögdinnye': 'watermelon', 'szőlő': 'grapes', 'alma': 'apples' };
  const NAMES = { 'Tanyaház': 'Farmhouse', 'Siló': 'Silo', 'Hűtőház': 'Cold store', 'Gépszín': 'Machine shed', 'Víztorony': 'Water tower', 'Istálló': 'Barn', 'Méhészet': 'Apiary', 'Meteorológiai állomás': 'Weather station', 'Bogár 45': 'Beetle 45', 'Bivaly 180': 'Buffalo 180', 'Szöcske': 'Grasshopper', 'Sárkány X': 'Dragon X' };
  const GOALS = { 'Jelölj ki egy új szántót': 'Mark out a new field', 'Vess el egy táblát': 'Sow a field', 'Takaríts be 80 tonna termést': 'Harvest 80 tonnes of crops', 'Adj el terményt 5 millióért': 'Sell crops worth $15,000', 'Építs víztornyot': 'Build a water tower', 'Vásárolj két új parcellát': 'Buy two new plots', 'Tarts legalább 15 állatot': 'Keep at least 15 animals', 'Teljesíts 3 megrendelést': 'Complete 3 orders', 'Érj el 80 milliós vagyont': 'Reach a net worth of $235,000', 'Legyél a vidék legnagyobb gazdája: 250 millió': 'Become the biggest farmer around: $750,000' };
  const CATS = { 'Építkezés': 'Construction', 'Földvásárlás': 'Land purchases', 'Gépek': 'Machines', 'Művelés': 'Field work', 'Vetőmag': 'Seed', 'Betakarítás': 'Harvesting', 'Termény': 'Crop sales', 'Megrendelés': 'Orders', 'Állatok': 'Livestock', 'Biztosítás': 'Insurance', 'Károk': 'Damage', 'Öntözés': 'Irrigation', 'Jutalom': 'Rewards', 'Takarmány': 'Feed', 'Állati termék': 'Animal products', 'Fenntartás': 'Upkeep', 'Kamat': 'Interest', 'Méz': 'Honey' };
  const WHO = { 'A falusi malom': 'The village mill', 'Az iskolai konyha': 'The school kitchen', 'A piactéri zöldséges': 'The market greengrocer', 'A vásár szervezői': 'The fair committee', 'A termelői szövetkezet': 'The growers’ co-op', 'A Kisvendéglő': 'The Little Inn' };
  const WHY = { 'jégverés': 'hailstorm', 'tűz ütött ki': 'a fire broke out', 'elöntötte a belvíz': 'flooded', 'forgószél söpört végig': 'hit by a tornado', 'fagykár': 'frost damage', 'virágzáskori fagy': 'frost during blossom' };
  const t = (d, k) => d[k] ?? k, name = v => t(NAMES, v.replace(/^Tábla (?=\d)/, 'Field ').replace(/^Legelő (?=\d)/, 'Pasture '));
  const NOTES = [
    [/^Isten hozott a tanyán!.*$/, () => 'Welcome to the farm! Your wheat field is already green, and you can harvest it in July.'],
    [/^Forgószél közeledik.*$/, () => 'A tornado is heading this way!'],
    [/^A bank felszámolta.*$/, () => 'The bank foreclosed on the farm.'],
    [/^Mínuszban a kassza!.*$/, () => 'You’re in the red! Sell crops or take out a loan.'],
    [/^(.+?) (\d+) t terményt keres: (.+)\.$/, (_, w, q, c) => `${t(WHO, w)} is looking for ${q} t of ${t(CROPS, c)}.`],
    [/^Cél teljesítve: (.+?)\.(?: Jutalom: (\d+) e Ft\.)?$/, (_, g, r) => `Goal complete: ${t(GOALS, g)}.` + (r ? ` Reward: ${r}k Ft.` : '')],
    [/^(.+?): betakarítva (\d+) t (.+?)\.(?: (\d+) t nem fért.*)?$/, (_, f, q, c, x) => `${name(f)}: harvested ${q} t of ${t(CROPS, c)}.` + (x ? ` ${x} t didn’t fit in storage and sold at a reduced price.` : '')],
    [/^(.+?): (.+), a termés (\d+)%-a odaveszett\.(?: A biztosító (\d+) e Ft-ot fizet\.)?$/, (_, f, w, p, i) => `${name(f)}: ${t(WHY, w)}, ${p}% of the crop was lost.` + (i ? ` Insurance pays ${i}k Ft.` : '')],
    [/^(.+?): elszaporodtak a pockok.*$/, (_, f) => `${name(f)}: voles are spreading, spraying is a good idea.`],
    [/^(.+?): viharkár, a javítás (\d+) e Ft\.$/, (_, b, c) => `${name(b)}: storm damage, repairs cost ${c}k Ft.`],
    [/^(.+?): beérett a (.+)!$/, (_, f, c) => `${name(f)}: ${t(CROPS, c)} ready to harvest!`],
    [/^(.+?): a be nem takarított (.+) tönkrement\.$/, (_, f, c) => `${name(f)}: the unharvested ${t(CROPS, c)} spoiled.`],
    [/^(.+?): lejárt a határidő, (\d+) e Ft kötbért fizettél\.$/, (_, w, v) => `${t(WHO, w)}: deadline missed, you paid a ${v}k Ft penalty.`],
    [/^(.+?): lassú és kopott.*$/, (_, v) => `${name(v)}: slow and worn, send it for service.`],
    [/^(.+?): (\d+) állat elpusztult.*$/, (_, f, n) => `${name(f)}: ${n} ${n === '1' ? 'animal' : 'animals'} died in the cold. Build a barn.`],
  ];
  const note = v => { for (const [re, fn] of NOTES) if (re.test(v)) return v.replace(re, fn); return v; };
  const cats = c => { const r = {}; for (const k in c) { const e = t(CATS, k); r[e] = (r[e] || 0) + c[k]; } return r; };
  // a korábbi, forintos hírek dollárra váltva
  const dollars = v => v.replace(/(-?\d+)k Ft/g, (_, n) => root.D.usd(+n)).replace('worth 5 million', 'worth $$15,000').replace('worth of 80 million', 'worth of $$235,000').replace('around: 250 million', 'around: $$750,000');
  function migrate(s) { english(s); for (const l of s.log) l.text = dollars(l.text); return s; }
  function english(s) {
    if (s.lang === 'en') return s;
    for (const f of s.fields) f.name = name(f.name);
    for (const l of s.log) l.text = note(l.text);
    for (const c of s.contracts) c.who = t(WHO, c.who);
    for (const j of s.jobs) j.wait = null; // a szimuláció a következő lépésben újra kitölti
    s.ledger = cats(s.ledger); for (const b of s.books) b.cats = cats(b.cats);
    s.lang = 'en'; return s;
  }
  root.migrate = migrate;
  if (typeof module !== 'undefined') module.exports = migrate;
})(globalThis);
