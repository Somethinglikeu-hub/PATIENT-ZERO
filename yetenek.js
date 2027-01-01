// PATIENT ZERO: what he can learn, what he can shoot, and what he can pick up and throw.
'use strict';
/* ---- skills ---- no "+5%": every point adds a move or changes one. fork: only one of the pair. both: needs two points in each of two paths */
const PATHS = { kasap: ['Kasap', 'Bitirişler, öfke, kalabalık'], golge: ['Gölge', 'Kaçış, sırt, sessizlik'], nisan: ['Nişancı', 'Kafa, seken mermi, hızlı el'], tuzak: ['Tuzakçı', 'Tuzak, fırlatma, ateş, elektrik'], ortak: ['İki yol', 'İki yolun da ikişer puanı ister'], enf: ['Enfekte', 'Çok güçlü. Bedeli insanlığın'], canavar: ['Canavar', 'Pençe, atılış, kükreme'] };
const SKILLS = {
  h: { name: 'İnsan', max: 16, list: [
    { id: 'sicak', n: 'Sıcak El', p: 'kasap', t: 1, d: ['Bitirişten sonra 4 saniye hafif vuruşların ağır vurur, nefes harcamaz.'], pv: 'bitir', c: 1, ic: '<path d="M5 20c0-6 3-7 3-12 3 2 3 5 3 7 2-2 2-5 1-9 4 3 7 7 7 11"/><path d="M4 21h16"/>' },
    { id: 'ivme', n: 'Domino', p: 'kasap', t: 2, d: ['Bitiriş, yanındaki en yakın düşmanı da diz çöktürür.'], need: ['sicak'], pv: 'bitir', c: 1, ic: '<path d="M4 6l6 6-6 6M12 6l6 6-6 6"/>' },
    { id: 'kasirga', n: 'Kasırga', p: 'kasap', t: 3, d: ['Girdap düşmanları içine çeker ve seni daha hızlı taşır.'], fork: 'k', need: ['ivme'], pv: 'girdap', c: 1, ic: '<path d="M4 6h15M6 11h10M9 16h6M11 21h2"/><path d="M19 6c2 2 1 4-3 5"/>' },
    { id: 'celik', n: 'Çelik İrade', p: 'kasap', t: 3, d: ['Ağır vuruşa hazırlanırken darbeler seni durduramaz, yarısı işler.'], fork: 'k', need: ['ivme'], pv: 'vur', c: 1, ic: '<path d="M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="M8 12h8"/>' },
    { id: 'nefes', n: 'Son Nefes', p: 'kasap', t: 4, d: ['Günde bir kez ölümcül darbeden 25 canla kalkarsın, öfken dolar.', 'Kalkarken etrafını savurur, 4 saniye yara almazsın.'], need: ['kasirga', 'celik'], pv: 'girdap', c: 1, ic: '<path d="M12 20C5 15 3 11 4 8c1-4 6-4 8 0 2-4 7-4 8 0 1 3-1 7-8 12z"/><path d="M5 12h4l2-4 2 7 2-3h4"/>' },
    { id: 'golge', n: 'Gölge Adım', p: 'golge', t: 1, d: ['Kıl payı kaçınca etrafındaki herkesi biçersin.', 'Biçtiğin her düşman 6 can verir.'], pv: 'kac', c: 1, ic: '<path d="M4 20c4-1 5-5 4-9M10 21c4-3 5-8 3-13M16 20c3-4 3-9 1-15"/><path d="M3 9l18-5" stroke-width="2.6"/>' },
    { id: 'sirt', n: 'Sırttan', p: 'golge', t: 2, d: ['Seni görmeyene arkadan vurursan hemen diz çöker. Bitirişlerin ses çıkarmaz.'], need: ['golge'], pv: 'bitir', c: 1, ic: '<path d="M13 3l-4 9h5l-4 9"/><circle cx="17" cy="6" r="2.5"/>' },
    { id: 'kedi', n: 'Kedi', p: 'golge', t: 3, d: ['Kaçışın ardından bir kez daha, bedava kaçarsın.'], fork: 'g', need: ['sirt'], pv: 'kac', c: 1, ic: '<path d="M3 17c4 0 5-5 9-5s5 5 9 5M8 8l-4-3M16 8l4-3"/>' },
    { id: 'duman', n: 'Duman', p: 'golge', t: 3, d: ['Kıl payı kaçış duman bırakır: yakındakiler 2 saniye şaşırır.'], fork: 'g', need: ['sirt'], pv: 'kac', c: 1, ic: '<circle cx="8" cy="14" r="4"/><circle cx="15" cy="12" r="5"/><path d="M4 20h16"/>' },
    { id: 'ayna', n: 'Ayna', p: 'golge', t: 4, d: ['Kıl payı kaçış arkanda bir kopyanı bırakır. Düşmanlar 5 saniye ona koşar.'], need: ['kedi', 'duman'], pv: 'kac', c: 1, ic: '<circle cx="8" cy="6" r="3"/><path d="M8 9v7l-3 5M8 16l3 5"/><path d="M16 9v7l-3 5M16 16l3 5" stroke-dasharray="2 2"/><circle cx="16" cy="6" r="3" stroke-dasharray="2 2"/>' },
    { id: 'sogukk', n: 'Soğukkanlı', p: 'nisan', t: 1, d: ['Nişanın tam oturunca dünya yavaşlar. Nefes harcar.'], pv: 'ates', c: 1, ic: '<circle cx="12" cy="12" r="8"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>' },
    { id: 'sek', n: 'Seken Kurşun', p: 'nisan', t: 2, d: ['Kafadan vuruş, yakındaki bir düşmana daha seker.'], need: ['sogukk'], pv: 'ates', c: 1, ic: '<path d="M3 19l7-8 4 5 7-11"/><circle cx="21" cy="4" r="1.5"/>' },
    { id: 'cifte', n: 'Hızlı El', p: 'nisan', t: 3, d: ['Her bitiriş silahına 3 mermi sürer. Hızlı çekişin hep kritik vurur.'], fork: 'n', need: ['sek'], pv: 'ates', c: 1, ic: '<path d="M4 9h12v4H9l-1 6H4zM16 9l4-3M16 12h5"/>' },
    { id: 'delici', n: 'Delici', p: 'nisan', t: 3, d: ['Tam nişanla atılan mermi herkesi, kalkanı ve zırhı deler.'], fork: 'n', need: ['sek'], pv: 'ates', c: 1, ic: '<path d="M2 12h20M18 8l4 4-4 4M8 5v14M13 5v14"/>' },
    { id: 'sonk', n: 'Son Kurşun', p: 'nisan', t: 4, d: ['Şarjördeki son mermi üç kat vurur ve diz çöktürür.'], need: ['cifte', 'delici'], pv: 'ates', c: 1, ic: '<path d="M9 21V9c0-3 1-5 3-7 2 2 3 4 3 7v12zM9 16h6"/>' },
    { id: 'tuzak', n: 'Çivili Tuzak', p: 'tuzak', t: 1, d: ['Z: 1 hurdayla tuzak kur. Basan yere çakılır.', 'Tuzak kapanınca alev alır.'], pv: 'tuzak', c: 1, ic: '<path d="M2 19h20"/><path d="M4 19l2-9 2 9M10 19l2-13 2 13M16 19l2-9 2 9"/>' },
    { id: 'ustael', n: 'Usta El', p: 'tuzak', t: 2, d: ['Attığın her şey bir düşmana daha seker ve hep diz çöktürür.'], need: ['tuzak'], pv: 'at', c: 1, ic: '<path d="M4 20l7-7M11 13c-2-4 2-8 7-9 1 5-3 10-7 9z"/><path d="M15 17l5 3"/>' },
    { id: 'kundak', n: 'Kundakçı', p: 'tuzak', t: 3, d: ['Ateşin büyür, uzun yanar. Yanarak ölen, yere ateş bırakır.'], fork: 't', need: ['ustael'], pv: 'at', c: 1, ic: '<path d="M12 2c1 5 6 7 6 13a6 6 0 01-12 0c0-3 2-4 3-7 2 1 3 2 3 4"/>' },
    { id: 'kisa', n: 'Kısa Devre', p: 'tuzak', t: 3, d: ['Elektrik iki kat sürer. Tuzakların da çarpar.'], fork: 't', need: ['ustael'], pv: 'tuzak', c: 1, ic: '<path d="M13 2L5 13h6l-2 9 9-12h-6z"/>' },
    { id: 'bilardo', n: 'Bilardo', p: 'tuzak', t: 4, d: ['Havada tekmelediğin yaratık duvardan seker, bir hedefe daha uçar.', 'Son çarptığı yerde patlar.'], need: ['kundak', 'kisa'], pv: 'tekme', c: 1, ic: '<circle cx="6" cy="17" r="3.4"/><path d="M9 14l9-9M18 5l1 7M18 5l-7 1"/><path d="M21 3v18"/>' },
    { id: 'infaz', n: 'İnfazcı', p: 'ortak', t: 1, both: ['kasap', 'golge'], d: ['Kıl payı kaçıştan sonraki ilk vuruş doğrudan diz çöktürür.'], pv: 'bitir', c: 1, ic: '<path d="M4 20L18 6M18 6l-4 0M18 6l0 4M4 14l6 6"/><circle cx="19" cy="18" r="2.6"/>' },
    { id: 'yakin', n: 'Son Söz', p: 'ortak', t: 1, both: ['kasap', 'nisan'], d: ['Kurşunla bitiriş mermi harcamaz, arkasındakileri de savurur.'], pv: 'ates', c: 1, ic: '<path d="M3 9h9v4H7l-1 5H3zM14 6l6-3M15 11h7M14 15l6 4"/>' },
    { id: 'izbirak', n: 'İz Bırak', p: 'ortak', t: 2, both: ['golge', 'tuzak'], d: ['Kaçtığın yerde bedava bir tuzak kalır. 8 saniyede bir.'], pv: 'tuzak', c: 1, ic: '<path d="M3 20h8M5 20l1-6 1 6M14 6l6 3-6 3"/><path d="M4 9h8" stroke-dasharray="2 2"/>' },
    { id: 'barut', n: 'Barut İzi', p: 'ortak', t: 2, both: ['nisan', 'tuzak'], d: ['Tam nişanla atılan mermi değdiği yeri tutuşturur.'], pv: 'ates', c: 1, ic: '<path d="M4 12h9M13 8l8 4-8 4z"/><path d="M4 7c2 1 2 2 4 2M4 17c2-1 2-2 4-2"/>' },
    { id: 'kizil', n: 'Kızıl El', p: 'enf', t: 1, d: ['Nişan alırken F: kolundaki kök uzanır, önündekileri çeker ve diz çöktürür. Her seferi +6 bulaşma.'], pv: 'girdap', c: 2, ic: '<path d="M7 21c-1-6 1-8 1-12M12 21c0-6 1-9 0-17M17 21c1-6-1-8 0-12"/><path d="M5 21h14"/>' },
    { id: 'et', n: 'Doymayan El', p: 'enf', t: 2, need: ['kizil'], d: ['Bitirişlerin iki kat can verir. Her biri +1 bulaşma.'], pv: 'bitir', c: 1, ic: '<path d="M5 19c-3-6 2-13 8-13 5 0 7 4 5 7s-5 2-6 5-5 4-7 1z"/><circle cx="13" cy="10" r="2"/>' },
    { id: 'deri', n: 'Kabuk', p: 'enf', t: 3, need: ['et'], d: ['Bulaşman arttıkça daha az yara alırsın: en çok yüzde 40.'], pv: 'vur', c: 1, ic: '<path d="M12 3l7 4v6c0 4-3 7-7 8-4-1-7-4-7-8V7z"/><path d="M8 10l3 2-2 3 4 1"/>' }
  ] },
  b: { name: 'Canavar', max: 12, list: [
    { id: 'kan', n: 'Kan Sarhoşluğu', p: 'canavar', t: 1, d: ['Beslenince 7 saniye çıldırırsın: hızlı pençe, her vuruş can verir.', 'Her öldürüş süreyi 2 saniye uzatır.'], pv: 'vur', c: 1, ic: '<path d="M12 3c4 6 6 8 6 12a6 6 0 01-12 0c0-4 2-6 6-12z"/><path d="M9 15c0 2 1 3 3 3"/>' },
    { id: 'deprem', n: 'Deprem', p: 'canavar', t: 2, d: ['Atılınca indiğin yer çatlar, herkes savrulur.', 'İner inmez yine atıl: üç sıçrayışa kadar, nefes harcamadan.'], need: ['kan'], pv: 'tekme', c: 1, ic: '<path d="M12 2v7M8 6l4 4 4-4"/><path d="M2 15h6l2 3 3-5 2 4h7M6 21l3-2M18 21l-2-2"/>' },
    { id: 'suru', n: 'Sürü Çağrısı', p: 'canavar', t: 2, d: ['Kükreyince yakındaki iki yaratık 20 saniye senin için dövüşür.', 'Dört yaratık, 35 saniye.'], need: ['kan'], pv: 'girdap', c: 1, ic: '<circle cx="12" cy="7" r="3.2"/><circle cx="5" cy="12" r="2.4"/><circle cx="19" cy="12" r="2.4"/><path d="M6 21c0-5 2-8 6-8s6 3 6 8M1 20c0-3 1-5 4-5M23 20c0-3-1-5-4-5"/>' },
    { id: 'kok', n: 'Kök Fırtınası', p: 'canavar', t: 3, d: ['Öfken doluyken kükre: yerden kökler fışkırır.', 'Köklere takılan her düşman can verir, açlığını azaltır.'], need: ['deprem', 'suru'], pv: 'girdap', c: 1, ic: '<path d="M12 22c0-7-1-12 0-20M12 14c-4 0-6-3-7-8M12 16c4 0 6-3 7-9M12 20c-3 0-6-1-9-4M12 20c3 0 6-1 9-4"/>' }
  ] }
};
const SKILL = {}; for (const s in SKILLS) for (const k of SKILLS[s].list) { k.side = s; SKILL[k.id] = k; }
// every point asks for a little more than the one before it. Twelve used to fill a tree; a human can now earn sixteen
const skillNeed = n => n < 12 ? 8 + 4 * n : 30, skillPts = (xp, max = 12) => { let n = 0; while (n < max && xp >= skillNeed(n)) xp -= skillNeed(n++); return [n, n >= max ? 1 : xp / skillNeed(n)]; };
const skillCost = (k, l) => (k.c || 1) * l, skillSpent = (sk, side) => SKILLS[side].list.reduce((s, k) => s + skillCost(k, sk[k.id] || 0), 0), pathPts = (sk, p) => SKILLS.h.list.reduce((s, k) => s + (k.p === p ? skillCost(k, sk[k.id] || 0) : 0), 0);
const forkOf = k => k.fork && SKILLS[k.side].list.find(o => o !== k && o.fork === k.fork), skillOpen = (sk, k) => (!k.need || k.need.some(n => sk[n])) && (!k.both || k.both.every(p => pathPts(sk, p) >= 2)) && !(k.fork && sk[forkOf(k).id]);

/* ---- guns ---- foc: how fast the aim settles, brk: how hard it hits somebody's balance, loud: how far it is heard */
const GUNS = {
  tab: { n: 'Tabanca', mag: 7, dmg: 1.55, rate: .24, rel: 1.25, spread: .17, foc: 1.9, push: 3, loud: 17, brk: .75, len: 17 },
  pom: { n: 'Pompalı', mag: 3, dmg: .88, rate: .62, rel: 1.5, spread: .1, foc: 2.4, push: 13, loud: 25, brk: .6, len: 9.5, pel: 7, fan: .19 },
  arb: { n: 'Arbalet', mag: 1, dmg: 3.6, rate: .12, rel: 1.15, spread: .1, foc: 1.5, push: 9, loud: 2.5, brk: 1.9, len: 19, bolt: 1 }
};
const PART = { kafa: { dmg: 2.45, brk: 2.7, w: 'KAFA!' }, govde: { dmg: 1, brk: 1, w: 'BAM!' }, bacak: { dmg: .65, brk: 1.5, w: 'BACAK!' } };

/* ---- balance: fill it and he goes down on his knees ---- */
const BRK = { 0: 1.9, 1: 1.9, 2: 8, 3: 2.1, 4: 15, 5: 2.2, 7: 4, 8: 2.2, 9: 12, 10: 15, 11: 5, 12: 2 };
const BRKK = { light: .9, back: 1.05, heavy: 2.4, spin: 2, release: .5, whirl: .1, kick: 1, cek: 1.6, dalis: 3 };

/* ---- things lying about ---- sw: swings before it breaks, otherwise it is for throwing */
const JUNK = {
  sise: { n: 'Şişe', dmg: .9, brk: 1.5, v: 15 }, tugla: { n: 'Tuğla', dmg: 1.5, brk: 2.6, v: 14 }, yag: { n: 'Yağ bidonu', dmg: .8, brk: 1, v: 10 },
  boru: { n: 'Boru', dmg: 1.7, brk: 2.6, v: 14, sw: 4, hit: { d: .4, at: .14, reach: 2.35, arc: .05, dmg: 1.9, push: 8, cost: 7, stop: .09, shake: .26, brk: 1.5, obj: 1, w: 'DANG!' } },
  iskemle: { n: 'Sandalye', dmg: 2.2, brk: 3, v: 12, sw: 2, hit: { d: .5, at: .18, reach: 2.4, arc: -.25, dmg: 2.4, push: 11, cost: 9, stop: .11, shake: .36, brk: 2.4, obj: 1, w: 'ÇATIRT!' } },
  kapi: { n: 'Araba kapısı', dmg: 2.6, brk: 4, v: 11, sw: 3, hit: { d: .58, at: .22, reach: 2.4, arc: -.3, dmg: 2.6, push: 14, cost: 11, stop: .13, shake: .44, brk: 3, obj: 1, w: 'GONG!' } }
};
const JUNKAT = { rural: ['sise', 'tugla', 'boru', 'iskemle', 'sise', 'yag', 'kapi'], tarla: ['tugla', 'boru', 'sise', 'yag'], city: ['sise', 'tugla', 'boru', 'kapi', 'iskemle', 'yag', 'sise'], metro: ['boru', 'sise', 'tugla', 'iskemle'], district: ['sise', 'iskemle', 'boru', 'tugla', 'kapi'], harbour: ['boru', 'yag', 'tugla', 'sise'], island: ['boru', 'sise', 'tugla', 'yag'] };

/* ---- one weapon, two roads ---- */
const YOL = {
  pala: { kanat: ['Kanatan ağız', 'Her üçüncü kesik düşmanı kanatır, sonra patlar.'], karsi: ['Karşı ağız', 'Savuşturma daha kolay, savuşturduğun hemen diz çöker.'] },
  balta: { atis: ['Fırlatma baltası', 'Ağır vuruşta balta uçar, herkesi keser ve eline döner.'], yarik: ['Yarık baltası', 'Ağır vuruş yeri yarar: çevredeki herkesin dengesi bozulur.'] },
  zipkin: { ag: ['Ağ zıpkını', 'Ağır vuruş üç düşmanı birden çeker.'], civi: ['Çivi zıpkını', 'Ağır vuruş düşmanı olduğu yere çakar, 4 saniye kalkamaz.'] }
};

/* ---- somebody in every region has a name ---- */
const ELIT = {
  rural: { n: 'Muhtar', kind: 2, hp: 1.7, sp: 1.15, day: 2, tw: 'cagir', give: { guns: 'pom', sac: 6 }, s: 'Muhtarın av tüfeği artık senin. +6 fişek' },
  tarla: { n: 'Korucu', kind: 0, hp: 5, sp: 1.55, day: 2, tw: 'hizli', give: { bon: 1, sac: 5 }, s: 'Korucuyu avladın. +1 yetenek puanı, +5 fişek' },
  city: { n: 'Kasap Rıza', kind: 11, hp: 2.1, sp: 1.25, day: 2, tw: 'zirh', give: { guns: 'arb', ok: 6 }, s: 'Rıza\'nın sırtındaki arbaleti aldın. +6 ok' },
  metro: { n: 'Makinist', kind: 5, hp: 4, sp: 1.3, day: 1, tw: 'kor', give: { scrap: 9, bon: 1 }, s: 'Makinist son durağına vardı. +9 hurda, +1 yetenek puanı' },
  district: { n: 'Başhemşire', kind: 1, hp: 4.2, sp: 1.2, day: 1, tw: 'hizli', give: { med: 2, igne: 1, ok: 4 }, s: 'Başhemşirenin çantası: +2 ilk yardım kiti, +1 iğne, +4 ok' },
  harbour: { n: 'Kaptan', kind: 7, hp: 3, sp: 1.3, day: 1, tw: 'kor', give: { bon: 1, sac: 8 }, s: 'Kaptan gemisiyle battı. +1 yetenek puanı, +8 fişek' },
  island: { n: 'Yüzbaşı', kind: 11, hp: 2.6, sp: 1.35, day: 1, tw: 'cagir', give: { med: 1, ammo: 14, sac: 6 }, s: 'Yüzbaşının künyesi: +14 mermi, +6 fişek, +1 ilk yardım kiti' }
};
