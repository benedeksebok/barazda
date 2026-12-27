// Játékadatok: növények, termékek, állatok, épületek, gépek, fejlesztések, falu, forgatókönyvek, térképek. A belső pénzegység ezer forint (eFt), a mentések miatt; a képernyőn minden összeg dollár (lásd D.HUF).
(function (root) {
  const D = {};
  D.HUF = 340; // árfolyam: 1 dollár = 340 Ft (2026. december)
  D.kft = usd => Math.round(usd * D.HUF / 10) / 100; // dollár → belső egység
  D.usd = v => { // belső egység → kiírt dollárösszeg
    const d = v * 1000 / D.HUF, a = Math.abs(d), f = (n, o) => n.toLocaleString('en-US', o);
    if (root.L?.hu) { const h = (n, o) => n.toLocaleString('hu-HU', { useGrouping: 'always', ...o }); return (d < 0 && a >= .005 ? '−' : '') + (a >= 999999.5 ? h(a / 1e6, { maximumFractionDigits: a < 1e8 ? 2 : 1 }) + ' M' : a >= 10 || a < .005 ? h(Math.round(a)) : h(a, { minimumFractionDigits: Number.isInteger(+a.toFixed(2)) ? 0 : 2, maximumFractionDigits: 2 })) + ' $'; }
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
  // Termékek: állatoktól és feldolgozásból. vol: ennyi tonna viszi le érezhetően az árat; lot: egy megrendelés jellemző mérete; spoil: napi maradék hűtőház nélkül és hűtőházzal; age: éves drágulás az érleléssel
  D.GOODS = {
    tej:    { name: 'Milk', price: 150, store: 'cool', vol: 150, lot: 5, spoil: [.96, .985], desc: 'From cows, and a little from sheep. Spoils fast unless it becomes cheese.' },
    gyapju: { name: 'Wool', price: 700, store: 'dry', vol: 14, lot: .5, spoil: [1, 1], desc: 'From sheep. Keeps for as long as you like.' },
    tojas:  { name: 'Eggs', price: 480, store: 'cool', vol: 30, lot: .8, spoil: [.985, .996], desc: 'From chickens.' },
    hus:    { name: 'Pork', price: 650, store: 'cool', vol: 34, lot: 1.2, spoil: [.98, .996], desc: 'From pigs.' },
    liszt:  { name: 'Flour', price: 158, store: 'dry', vol: 620, lot: 14, spoil: [1, 1], desc: 'Ground from wheat in the mill.' },
    olaj:   { name: 'Cooking oil', price: 575, store: 'dry', vol: 190, lot: 6, spoil: [1, 1], desc: 'Pressed from sunflower or rapeseed.' },
    bor:    { name: 'Wine', price: 415, store: 'cellar', vol: 260, lot: 7, spoil: [1, 1], age: .2, desc: 'Made from grapes. Gains 20% in value for each year in the cellar, for up to five years.' },
    sajt:   { name: 'Cheese', price: 2250, store: 'cool', vol: 16, lot: .6, spoil: [.998, .9997], desc: 'Made from milk in the cheese dairy.' },
  };
  D.ITEMS = { ...D.CROPS, ...D.GOODS };
  // out: tonna termék havonta és állatonként; manure: tonna trágya havonta és állatonként
  D.ANIMALS = {
    tehen: { name: 'Cows', one: 'cow', cost: 640, dens: 1, out: { tej: .42 }, manure: .8, feed: .30, breed: .03, prod: 'milk' },
    juh:   { name: 'Sheep', one: 'sheep', cost: 92, dens: 3, out: { gyapju: .0085, tej: .025 }, manure: .1, feed: .05, breed: .06, prod: 'wool and milk' },
    malac: { name: 'Pigs', one: 'pig', cost: 75, dens: 3, out: { hus: .0155 }, manure: .16, feed: .09, breed: .11, prod: 'meat' },
    tyuk:  { name: 'Chickens', one: 'chicken', cost: 5, dens: 12, out: { tojas: .0017 }, manure: .008, feed: .003, breed: .10, prod: 'eggs' },
  };
  D.BUILDINGS = {
    haz:       { name: 'Farmhouse', w: 2, h: 2, cost: 0, up: 0, desc: 'The heart of the farm.' },
    silo:      { name: 'Silo', w: 1, h: 1, cost: 3200, up: 12, desc: '+200 t of dry storage for grain and feed.' },
    huto:      { name: 'Cold store', w: 2, h: 2, cost: 5600, up: 45, desc: '+120 t of cold storage. Fruit and vegetables spoil more slowly.' },
    geppark:   { name: 'Machine shed', w: 3, h: 2, cost: 3800, up: 15, desc: 'Room for 3 machines. They set out from here.' },
    viztorony: { name: 'Water tower', w: 1, h: 1, cost: 2600, up: 20, r: 9, desc: 'Lets you irrigate fields within 9 tiles.' },
    istallo:   { name: 'Barn', w: 2, h: 2, cost: 4200, up: 25, r: 10, desc: 'Winter shelter for animals within 10 tiles, and room for 120 t of manure.' },
    mehes:     { name: 'Apiary', w: 1, h: 1, cost: 850, up: 5, r: 7, desc: '+12% yield for nearby pollinated crops, plus honey income.' },
    allomas:   { name: 'Weather station', w: 1, h: 1, cost: 1100, up: 6, desc: '7-day forecast instead of 3, and milder storm damage. Frost alerts only come once losses reach 10%.' },
    // make: from → to; k: termék tonnánként; rate: feldolgozott t/nap; run: üzemköltség tonnánként
    malom:     { name: 'Windmill', w: 2, h: 2, cost: 6400, up: 30, make: { from: ['buza'], to: 'liszt', k: .78, rate: 1.4, run: 4 }, desc: 'Grinds wheat into flour, up to 1.4 t a day.' },
    olajuto:   { name: 'Oil press', w: 2, h: 2, cost: 7800, up: 38, make: { from: ['napraforgo', 'repce'], to: 'olaj', k: .42, rate: 1.1, run: 6 }, desc: 'Presses sunflower and rapeseed into cooking oil, up to 1.1 t a day.' },
    pince:     { name: 'Wine cellar', w: 2, h: 1, cost: 6900, up: 22, make: { from: ['szolo'], to: 'bor', k: .7, rate: 2, run: 8 }, desc: 'Turns grapes into wine and holds 80 t of it. Wine grows more valuable with age.' },
    sajtmuhely:{ name: 'Cheese dairy', w: 2, h: 2, cost: 5200, up: 32, make: { from: ['tej'], to: 'sajt', k: .1, rate: 1, run: 9 }, desc: 'Turns milk into cheese, up to 1 t of milk a day.' },
  };
  for (const k of ['silo', 'huto', 'malom', 'olajuto', 'pince', 'sajtmuhely']) D.BUILDINGS[k].link = true; // úttal a faluhoz kötve működnek teljes ütemben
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
  // Fejlesztések: egyszeri vásárlás, az egész gazdaságra hat; lvl: a falu ekkora szintje kell hozzá
  D.TECH = {
    csepp:   { name: 'Drip irrigation', cost: 5200, lvl: 0, desc: 'Irrigation costs 40% less and restores water faster.' },
    muhely:  { name: 'Farm workshop', cost: 3600, lvl: 0, desc: 'Machines wear out half as fast.' },
    mag:     { name: 'Hardy seed', cost: 4800, lvl: 1, desc: 'Crops survive 3 °C more frost and cope better with drought.' },
    halo:    { name: 'Hail nets', cost: 6800, lvl: 1, desc: 'Hailstorms do 65% less damage.' },
    preciz:  { name: 'Precision farming', cost: 9800, lvl: 2, desc: 'Machines work 15% faster and crops use 25% less nutrients.' },
    uzem:    { name: 'Modern processing', cost: 11500, lvl: 3, desc: 'Mills, presses, cellars and dairies work 50% faster.' },
  };
  // A falu szintjei a hírnév szerint
  D.VILLAGE = [
    { rep: 0, name: 'Hamlet', perk: 'Neighbours place small orders.' },
    { rep: 3, name: 'Village', perk: 'You can enter the Harvest Fair each August.' },
    { rep: 7, name: 'Large village', perk: 'Shops offer yearly supply contracts in January.' },
    { rep: 14, name: 'Market town', perk: 'A wholesale market opens: selling a lot lowers prices half as much.' },
    { rep: 24, name: 'Town', perk: 'Your own shop on the main square: processed goods sell for 10% more.' },
  ];
  // Mi látszik a faluból az egyes szinteken. show: a házak hányada; pave: 1 a főutca, 2 minden utca kövezett; tall: az emeletes házak aránya
  D.TOWN = {
    look: [{ show: .16, pave: 0, tall: 0 }, { show: .34, pave: 0, tall: 0 }, { show: .55, pave: 1, tall: 0 }, { show: .78, pave: 2, tall: .4 }, { show: 1, pave: 2, tall: 1 }],
    // épület, x, y, szélesség, mélység, ettől a szinttől, eddig a szintig; a helyükre soha nem kerül lakóház
    sites: [['haranglab', 38, 7, 1, 1, 0, 0], ['church', 38, 7, 1, 1, 1], ['raktar', 44, 7, 2, 2, 0], ['vasar', 44, 10, 2, 2, 1], ['iskola', 34, 7, 2, 2, 2], ['uzletek', 37, 11, 2, 2, 2], ['csarnok', 39, 11, 3, 2, 3], ['stand', 39, 7, 1, 1, 3], ['stand', 41, 8, 1, 1, 3], ['varoshaza', 40, 5, 2, 2, 4], ['kut', 39, 8, 1, 1, 4], ['sajatbolt', 37, 8, 1, 1, 4]],
    folk: [3, 7, 13, 21, 32], // járókelők száma szintenként
    stops: [[45, 9], [43, 9], [41, 9]], // itt rakodnak le a teherautók, a raktár előtt
    clear: [[43, 10], [46, 10]], // beépítetlen telkek, hogy ne takarják el a rakodást
    square: [39, 7, 3, 2, 3], // a főtér: x, y, szélesség, mélység, ettől a szinttől
    lamps: [[33, 4], [36, 4], [39, 4], [42, 4], [45, 4], [36, 6], [42, 6], [33, 9], [36, 9], [39, 9], [42, 9], [46, 9], [36, 11], [42, 11], [33, 13], [36, 13], [39, 13], [42, 13], [45, 13]],
  };
  // Forgatókönyvek: years: eddig kell teljesíteni; rain, heat: időjárás; debt, cash: indulás; bio: ökológiai szabályok
  D.SCENARIOS = {
    free:     { name: 'Free play', desc: 'No deadline. Build the farm at your own pace.' },
    aszaly:   { name: 'Dry decade', desc: 'Less rain and hotter summers. Reach a net worth of $400,000 by the end of year 10.', goal: 'Reach a net worth of $400,000', years: 10, rain: -.1, heat: 1.5, f: s => root.Sim.worth(s) / D.kft(400000) },
    orokseg:  { name: 'Indebted inheritance', desc: 'A larger farm, worn machines and a $70,000 loan. Pay it all back by the end of year 5.', goal: 'Pay back the whole loan', years: 5, debt: 70000, cash: 9000, f: s => 1 - s.debt / D.kft(70000) },
    bio:      { name: 'Organic farm', desc: 'No spraying and no artificial fertilizer, only manure, but everything sells for 25% more. Sell $600,000 worth by the end of year 7.', goal: 'Sell goods worth $600,000', years: 7, bio: true, f: s => s.stats.sold / D.kft(600000) },
  };
  D.GOALS = [
    { id: 'field', t: 'Mark out a new field', h: 'Pick the Field tool (2) and drag a rectangle on your own land.', r: 300, f: s => s.stats.fields / 1 },
    { id: 'sow', t: 'Sow a field', h: 'Click the field and choose a crop. Sunflower or corn is a good pick in spring.', r: 400, f: s => s.stats.sown / 1 },
    { id: 'harv', t: 'Harvest 80 tonnes of crops', h: 'Winter wheat ripens in July. The combine starts on its own if automation is on.', r: 800, f: s => s.stats.harvested / 80 },
    { id: 'sell', t: 'Sell crops worth $15,000', h: 'Open the Market (M). Prices are lower at harvest and rise by winter.', r: 800, f: s => s.stats.sold / D.kft(15000) },
    { id: 'water', t: 'Build a water tower', h: 'You can turn on irrigation for fields within its range.', r: 600, f: s => s.buildings.filter(b => b.type === 'viztorony').length },
    { id: 'land', t: 'Buy two new plots', h: 'Use the Land tool (7) to buy plots next to your land. Sell crops on the Market (M) to pay for them.', r: 1500, f: s => s.stats.parcels / 2 },
    { id: 'anim', t: 'Keep at least 15 animals', h: 'Drag out a pasture (3), then click it and buy animals.', r: 1200, f: s => s.fields.reduce((a, f) => a + (f.count || 0), 0) / 15 },
    { id: 'contr', t: 'Complete 3 orders', h: 'The village sends orders to the Market panel, paying above market price.', r: 2500, f: s => s.stats.contracts / 3 },
    { id: 'proc', t: 'Process your first 20 tonnes', h: 'Build a mill, an oil press, a cellar or a dairy from the Build menu (6).', r: 1800, f: s => s.stats.processed / 20 },
    { id: 'tech', t: 'Buy an upgrade', h: 'You’ll find them in the Upgrades panel (U).', r: 1200, f: s => Object.keys(s.tech).length },
    { id: 'fair', t: 'Win a prize at the Harvest Fair', h: 'Enter your best produce in the Village panel (V) before August 20.', wait: s => s.lvl < 1 && 'Fill orders first: the fair opens to you once the village reaches the Village level (3 reputation points).', r: 2000, f: s => s.stats.prizes },
    { id: 'w1', t: 'Reach a net worth of $235,000', h: 'Land, buildings, machines and stock all count.', r: 4000, f: s => root.Sim.worth(s) / D.kft(235000) },
    { id: 'w2', t: 'Become the biggest farmer around: $750,000', h: 'Processed goods and yearly contracts bring in the most.', r: 0, f: s => root.Sim.worth(s) / D.kft(750000) },
    { id: 'town', t: 'Help the village grow into a town', h: 'Your reputation grows with orders, yearly contracts and prizes at the Harvest Fair.', r: 6000, f: s => s.lvl / 4 },
    { id: 'w3', t: 'Build an estate worth $2 million', h: 'From here on, it’s all up to you.', r: 0, f: s => root.Sim.worth(s) / D.kft(2000000) },
  ];
  // az árak kerek dollárösszegre igazítva
  const round = v => { const d = v * 1000 / D.HUF, q = d >= 20000 ? 500 : d >= 5000 ? 100 : d >= 1000 ? 50 : d >= 100 ? 10 : d >= 20 ? 5 : 1; return D.kft(Math.round(d / q) * q); };
  for (const x of [...Object.values(D.BUILDINGS), ...Object.values(D.VEHICLES), ...Object.values(D.ANIMALS), ...Object.values(D.TECH)]) { x.cost = round(x.cost); if (x.up) x.up = round(x.up); }
  for (const m of Object.values(D.MAPS)) m.cash = round(m.cash);
  for (const g of D.GOALS) g.r = round(g.r);
  root.D = D;
  if (typeof module !== 'undefined') module.exports = D;
})(globalThis);
