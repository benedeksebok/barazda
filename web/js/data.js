// Játékadatok: növények, állatok, épületek, gépek, térképek. A belső pénzegység ezer forint (eFt), a mentések miatt; a képernyőn minden összeg dollár (lásd D.HUF).
(function (root) {
  const D = {};
  D.HUF = 340; // árfolyam: 1 dollár = 340 Ft (2026. december)
  D.kft = usd => Math.round(usd * D.HUF / 10) / 100; // dollár → belső egység
  D.usd = v => { // belső egység → kiírt dollárösszeg
    const d = v * 1000 / D.HUF, a = Math.abs(d), f = (n, o) => n.toLocaleString('en-US', o);
    return (d < 0 && a >= .005 ? '-$' : '$') + (a >= 999999.5 ? f(a / 1e6, { maximumFractionDigits: a < 1e8 ? 2 : 1 }) + 'M' : a >= 10 || a < .005 ? f(Math.round(a)) : Number.isInteger(+a.toFixed(2)) ? a.toFixed(0) : a.toFixed(2));
  };
  D.N = 48; D.P = 8; // térképméret és parcellaméret mezőben; 1 mező = 1 hold
  D.MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  D.TEMPS = [-1, 1, 6, 12, 17, 20, 22, 21.5, 17, 11, 5, 1];

  // sow: vetési hónapok (0 = január); need: hőegység az éréshez; price: eFt/t; yield: t/hold; frost: ennyi fokig bírja
  D.CROPS = {
    buza:       { name: 'Wheat', sow: [8,9,10], base: 0, opt: 16, need: 108, seed: 38, price: 78, yield: 3.0, n: .30, water: .42, frost: -19, store: 'dry', mach: 'kombajn', desc: 'A reliable autumn crop, harvested in summer.' },
    repce:      { name: 'Rapeseed', sow: [7,8], base: 1, opt: 15, need: 122, seed: 46, price: 172, yield: 1.7, n: .42, water: .45, frost: -14, store: 'dry', mach: 'kombajn', bee: 1, desc: 'Needs plenty of nutrients, but pays well.' },
    kukorica:   { name: 'Corn', sow: [3,4], base: 8, opt: 22, need: 108, seed: 55, price: 68, yield: 4.6, n: .48, water: .55, frost: 0, store: 'dry', mach: 'kombajn', desc: 'High yield, also good as feed.' },
    napraforgo: { name: 'Sunflower', sow: [3,4], base: 6, opt: 22, need: 104, seed: 44, price: 165, yield: 1.7, n: .32, water: .36, frost: -2, store: 'dry', mach: 'kombajn', bee: 1, desc: 'Copes well with drought.' },
    szoja:      { name: 'Soybeans', sow: [3,4], base: 8, opt: 22, need: 94, seed: 48, price: 158, yield: 1.6, n: -.25, water: .52, frost: 0, store: 'dry', mach: 'kombajn', desc: 'Replenishes the soil with nitrogen.' },
    lucerna:    { name: 'Alfalfa', sow: [2,3,7], base: 4, opt: 19, need: 44, seed: 36, price: 46, yield: 1.7, n: -.12, water: .48, frost: -20, store: 'dry', mach: 'traktor', regrow: 1, desc: 'A feed crop you can mow several times a year.' },
    burgonya:   { name: 'Potatoes', sow: [2,3,4], base: 5, opt: 19, need: 88, seed: 120, price: 62, yield: 8.0, n: .42, water: .55, frost: -1, store: 'cool', mach: 'traktor', pick: 45, desc: 'Does best in loose soil with steady watering.' },
    paprika:    { name: 'Peppers', sow: [4,5], base: 10, opt: 24, need: 70, seed: 190, price: 205, yield: 3.7, n: .46, water: .62, frost: 2, store: 'cool', mach: 'traktor', pick: 95, desc: 'Delicate and thirsty, but valuable.' },
    paradicsom: { name: 'Tomatoes', sow: [4,5], base: 9, opt: 23, need: 68, seed: 175, price: 122, yield: 5.8, n: .46, water: .60, frost: 2, store: 'cool', mach: 'traktor', pick: 90, desc: 'Ripens fast, spoils fast.' },
    dinnye:     { name: 'Watermelon', sow: [4], base: 11, opt: 24, need: 66, seed: 130, price: 74, yield: 7.6, n: .34, water: .45, frost: 3, store: 'cool', mach: 'traktor', pick: 60, bee: 1, desc: 'Likes warmth and sandy soil.' },
    szolo:      { name: 'Grapes', sow: [2,3,9,10], base: 8, opt: 21, need: 118, seed: 620, price: 215, yield: 3.4, n: .16, water: .36, frost: -17, store: 'cool', mach: 'traktor', pick: 110, perennial: 1, desc: 'Perennial. Bears fruit from the second year.' },
    alma:       { name: 'Apples', sow: [2,3,9,10], base: 5, opt: 20, need: 128, seed: 540, price: 98, yield: 7.0, n: .20, water: .50, frost: -20, store: 'cool', mach: 'traktor', pick: 100, perennial: 1, bee: 1, desc: 'Perennial. Sensitive to spring frost.' },
  };
  D.ANIMALS = {
    tehen: { name: 'Cows', cost: 640, dens: 1, income: 62, feed: .30, breed: .03, prod: 'milk' },
    juh:   { name: 'Sheep', cost: 92, dens: 3, income: 9.5, feed: .05, breed: .06, prod: 'wool and cheese' },
    malac: { name: 'Pigs', cost: 75, dens: 3, income: 10, feed: .09, breed: .11, prod: 'meat' },
    tyuk:  { name: 'Chickens', cost: 5, dens: 12, income: .8, feed: .003, breed: .10, prod: 'eggs' },
  };
  D.BUILDINGS = {
    haz:       { name: 'Farmhouse', w: 2, h: 2, cost: 0, up: 0, desc: 'The heart of the farm.' },
    silo:      { name: 'Silo', w: 1, h: 1, cost: 3200, up: 12, desc: '+200 t of dry storage for grain and feed.' },
    huto:      { name: 'Cold store', w: 2, h: 2, cost: 5600, up: 45, desc: '+120 t of cold storage. Fruit and vegetables spoil more slowly.' },
    geppark:   { name: 'Machine shed', w: 3, h: 2, cost: 3800, up: 15, desc: 'Room for 3 machines. They set out from here.' },
    viztorony: { name: 'Water tower', w: 1, h: 1, cost: 2600, up: 20, r: 9, desc: 'Lets you irrigate fields within 9 tiles.' },
    istallo:   { name: 'Barn', w: 2, h: 2, cost: 4200, up: 25, r: 10, desc: 'Winter shelter for animals within 10 tiles.' },
    mehes:     { name: 'Apiary', w: 1, h: 1, cost: 850, up: 5, r: 7, desc: '+12% yield for nearby pollinated crops, plus honey income.' },
    allomas:   { name: 'Weather station', w: 1, h: 1, cost: 1100, up: 6, desc: '7-day forecast instead of 3, and milder storm damage.' },
  };
  D.VEHICLES = {
    traktor1: { name: 'Beetle 45', kind: 'traktor', cost: 5800, rate: 5, up: 38, color: '#d8432f', desc: 'Small tractor for every job.' },
    traktor2: { name: 'Buffalo 180', kind: 'traktor', cost: 18500, rate: 11, up: 85, color: '#2f6fb8', desc: 'Large tractor, twice the pace.' },
    kombajn1: { name: 'Grasshopper', kind: 'kombajn', cost: 10500, rate: 5, up: 48, color: '#e9a820', desc: 'Small combine for grain.' },
    kombajn2: { name: 'Dragon X', kind: 'kombajn', cost: 31000, rate: 11, up: 110, color: '#3f9b57', desc: 'Wide header, fast harvest.' },
  };
  D.JOBS = {
    till:    { name: 'Plowing', cost: 6 },
    sow:     { name: 'Sowing', cost: 0 },
    fert:    { name: 'Fertilizing', cost: 11 },
    weed:    { name: 'Weeding', cost: 5 },
    spray:   { name: 'Spraying', cost: 7 },
    harvest: { name: 'Harvesting', cost: 4 },
  };
  D.MAPS = {
    folyo:  { name: 'River Bend', desc: 'Fertile floodplain. The river gives water, but it can flood.', fert: .72, rain: .02, trees: .12, sand: .1, cash: 12000 },
    domb:   { name: 'Foothills', desc: 'Wooded land with lakes. More rain, more trees to clear.', fert: .60, rain: .06, trees: .30, sand: .25, cash: 14000 },
    homok:  { name: 'Sandy Ridge', desc: 'Dry, windy, poor soil. For experienced farmers.', fert: .42, rain: -.07, trees: .06, sand: .85, cash: 16000 },
  };
  D.GOALS = [
    { id: 'field', t: 'Mark out a new field', h: 'Pick the Field tool (2) and drag a rectangle on your own land.', r: 300, f: s => s.stats.fields / 1 },
    { id: 'sow', t: 'Sow a field', h: 'Click the field and choose a crop. Sunflower or corn is a good pick in spring.', r: 400, f: s => s.stats.sown / 1 },
    { id: 'harv', t: 'Harvest 80 tonnes of crops', h: 'Winter wheat ripens in July. The combine starts on its own if automation is on.', r: 800, f: s => s.stats.harvested / 80 },
    { id: 'sell', t: 'Sell crops worth $15,000', h: 'Open the Market (P). Prices are lower at harvest and rise by winter.', r: 800, f: s => s.stats.sold / D.kft(15000) },
    { id: 'water', t: 'Build a water tower', h: 'You can turn on irrigation for fields within its range.', r: 600, f: s => s.buildings.filter(b => b.type === 'viztorony').length },
    { id: 'land', t: 'Buy two new plots', h: 'Use the Land tool (7) to buy plots next to your land. Sell crops on the Market (P) to pay for them.', r: 1500, f: s => s.stats.parcels / 2 },
    { id: 'anim', t: 'Keep at least 15 animals', h: 'Drag out a pasture (3), then click it and buy animals.', r: 1200, f: s => s.fields.reduce((a, f) => a + (f.count || 0), 0) / 15 },
    { id: 'contr', t: 'Complete 3 orders', h: 'The village sends orders to the Market panel, paying above market price.', r: 2500, f: s => s.stats.contracts / 3 },
    { id: 'w1', t: 'Reach a net worth of $235,000', h: 'Land, buildings, machines and stock all count.', r: 4000, f: s => root.Sim.worth(s) / D.kft(235000) },
    { id: 'w2', t: 'Become the biggest farmer around: $750,000', h: 'From here on, it’s all up to you.', r: 0, f: s => root.Sim.worth(s) / D.kft(750000) },
  ];
  // az árak kerek dollárösszegre igazítva
  const round = v => { const d = v * 1000 / D.HUF, q = d >= 20000 ? 500 : d >= 5000 ? 100 : d >= 1000 ? 50 : d >= 100 ? 10 : d >= 20 ? 5 : 1; return D.kft(Math.round(d / q) * q); };
  for (const x of [...Object.values(D.BUILDINGS), ...Object.values(D.VEHICLES), ...Object.values(D.ANIMALS)]) { x.cost = round(x.cost); if (x.up) x.up = round(x.up); }
  for (const m of Object.values(D.MAPS)) m.cash = round(m.cash);
  for (const g of D.GOALS) g.r = round(g.r);
  root.D = D;
  if (typeof module !== 'undefined') module.exports = D;
})(globalThis);
