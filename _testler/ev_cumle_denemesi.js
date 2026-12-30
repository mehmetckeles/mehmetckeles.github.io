// Ev Hâli cümle denemesi: canlı bandın ve Evin saati'nin cümle kuralları (ev-hali/hal.js) değişince çalıştırılır.
//   node _testler/ev_cumle_denemesi.js                      → yalnızca durumlar (geçmişte yanlış çıkan cümleler)
//   node _testler/ev_cumle_denemesi.js kayit.json           → durumlar + kayıtlı günler
//   node _testler/ev_cumle_denemesi.js --indir 14           → kayıtlı günleri servisten (/gun) indirir
//   ... --eski eski-hal.js                                  → eski kuralla karşılaştırır, değişen saatleri yazar
//   ... --gun 2026-12-24                                    → o günün cümlelerini saat saat yazar
// kayit.json: D1 "evhali" sorgusunun çıktısı → SELECT anahtar, deger FROM kayit WHERE anahtar LIKE 'gun:%'
// Kayıtlar depoya konmaz. Durumlardan biri bozulursa çıkış kodu 1 olur; kayıtlı günlerdeki çelişkiler yalnızca sayılır,
// çünkü kayıt gerçeğin kendisi değil: 11 Aralık öncesinde kamera yok, takılı kamera okuması da "biri var" gibi görünür.
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const DK = 60000, SA = 3600000, TZ = 3 * SA, ODA = ['sa', 'mu', 'co'];
const arg = process.argv.slice(2), secenek = (ad) => { const i = arg.indexOf(ad); return i < 0 ? null : arg.splice(i, 2)[1]; };
const eskiYol = secenek('--eski'), gunSec = secenek('--gun'), indir = secenek('--indir'), kayitYol = arg[0];

function halYukle(yol) {
  const pencere = { EvHalTest: 1 };
  vm.runInNewContext(fs.readFileSync(yol, 'utf8'), { window: pencere, Date, Math, Object, String, isFinite });
  return pencere.EvHal;
}
const HAL = halYukle(path.join(__dirname, '..', 'ev-hali', 'hal.js'));
const ist = (t) => new Date(t + TZ).toISOString().slice(0, 16).replace('T', ' ');
const hal = (v) => (v === 1 ? 'acik' : v === 0 ? 'kapali' : null);
const YUKARI = /uykuya geçti|[Üü]st kat/;

// Bir satırın anında servisin /ozet cevabı nasıl olurdu (son 24 saat; gelecekteki ölçümler verilmez)
function ozet(D, x) {
  const kes = (l) => l.filter((q) => q.t > x.t - 24 * SA && q.t <= x.t);
  return { alindi: x.z, satirlar: kes(D.satirlar), ses: kes(D.ses), bahce: kes(D.bahce),
    simdi: { muzik: x.m === 1 ? 'caliyor' : x.m === 0 ? 'durdu' : null, pencere: x.p > 0 ? 'acik' : 'kapali', projektor: hal(x.pj), tv_ust: hal(x.tv), klima_ust: hal(x.ku), klima_yatak: hal(x.ky) } };
}

// ---------- 1. Durumlar ----------
// kur: beş dakikalık okumalar, eskiden yeniye; sonuncusu 'saat' anında. Her alan bir dizi ya da tek değer.
function kur(saat, n, alan) {
  const son = Date.parse(saat + ':00+03:00'), satirlar = [];
  for (let i = 0; i < n; i++) {
    const t = son - (n - 1 - i) * 5 * DK, q = { z: new Date(t).toISOString(), t, m: 0, p: 0, pj: 0, tv: 0, ku: 0, ky: 0, sa: 0, mu: 0, co: 0 };
    for (const k in alan) { const a = alan[k]; if (Array.isArray(a)) { const j = i - (n - a.length); q[k] = j < 0 ? 0 : a[j]; } else q[k] = a; }
    satirlar.push(q);
  }
  return { satirlar, ses: [], bahce: [] };
}
const dizi = (s) => s.split('').map(Number);
const yaslar = (n, son) => Array.from({ length: n }, (_, i) => Math.max(0, son - (n - 1 - i) * 5)); // takılı okumanın yaşı: her ölçümde 5 dakika artar
const sesli = (D, f) => { const son = D.satirlar[D.satirlar.length - 1].t; for (let i = 180; i >= 0; i--) { const v = f(i); D.ses.push({ z: new Date(son - i * DK).toISOString(), t: son - i * DK, v, e: v + 5, a: v - 2 }); } return D; };
// kapı: [kaç dakika önce, 1 açıldı / 0 kapandı]
const kapi = (D, l) => { const son = D.satirlar[D.satirlar.length - 1].t; D.bahce = l.map(([dk, s]) => ({ z: new Date(son - dk * DK).toISOString(), t: son - dk * DK, s })); return D; };
const PARTI = 'Bahçe partisi zamanı.', partiDegil = (c) => !/Bahçe partisi/.test(c);
const FILM = 'Üst katta film saati; köpekler de orada.', AKSAM = 'Akşam oldu, köpekler üst katta.', UYKU = 'Ev uykuya geçti.';
const CO = 'Cihat çalışma odasında, bilgisayar başında', YAN = '; köpekler de yanında.';
const SAY = 'Cihat salonda, müzik dinliyor' + YAN;
const DURUM = [
  // Sürüm 1 (30 Aralık 2026): evden gelen gerçek okumalar, beş dakikalık sırayla
  ['25 Aralık 18.40: üç saattir şömine başında; dönen kamera ve odadan kısa çıkış cümleyi bozmaz', kur('2026-12-25T18:40', 24, { m: 1, p: 300, sa: dizi('333333111333000033'), mu: dizi('000333000022222232'), co: dizi('000000000000001110') }), SAY],
  ['30 Aralık 16.40: müzik açık, 25 dakikadır salonda', kur('2026-12-30T16:40', 24, { m: 1, sa: dizi('022033113'), mu: dizi('323233200'), co: dizi('222223000') }), SAY],
  ['30 Aralık 16.35: müzik kapalıyken de salonda olduğu söylenir', kur('2026-12-30T16:35', 24, { sa: dizi('0203333111'), co: dizi('2222223200') }), 'Cihat salonda' + YAN],
  ['13 Aralık 19.45: salon kamerası da kişi okurken saatlerdir çalışma odasında', kur('2026-12-13T19:45', 24, { sa: dizi('000000000022111111'), mu: dizi('000001112331133333'), co: dizi('131133333311313333') }), CO + YAN],
  ['30 Aralık 19.20: salonda otururken çalışma odası kamerası takılı; yanlış oda söylenmez', kur('2026-12-30T19:20', 24, { m: dizi('1111111111111'), sa: dizi('3333333333333'), mu: dizi('2222222222222'), co: dizi('3333333222222'.split('').reverse().join('')) }), (c) => !/^Cihat/.test(c)],
  // Takılı kamera (30 Aralık 2026): sa_y, mu_y, co_y kişi okumasının kaç dakikadır değişmediğidir. Oturanın okuması kısa kısa değişir, takılınınki değişmez.
  ['30 Aralık 19.20, okumanın yaşıyla: çalışma odası kamerası takılı, Mehmet salonda', kur('2026-12-30T19:20', 24, { m: 1, sa: 3, mu: 2, co: dizi('2223333333'), sa_y: 0, co_y: yaslar(24, 33) }), SAY],
  ['30 Aralık 12.20, okumanın yaşıyla: salon kamerası bir saattir takılı, Mehmet PC başında', kur('2026-12-30T12:20', 24, { m: 1, sa: 3, co: dizi('0000233333'), sa_y: yaslar(24, 61), co_y: yaslar(24, 26) }), 'Cihat çalışma odasında, müzik eşliğinde çalışıyor' + YAN],
  ['İki kamera da aynı anda donduysa oda söylenmez', kur('2026-12-30T19:20', 24, { m: 1, sa: 3, co: dizi('2223333333'), sa_y: yaslar(24, 33), co_y: yaslar(24, 33) }), 'Evde müzik çalıyor.'],
  ['Çalışma odası takılıyken salona yeni geçtiyse 15 dakika dolana dek oda söylenmez', kur('2026-12-30T15:00', 24, { m: 1, sa: dizi('111'), co: dizi('111111111'), sa_y: yaslar(24, 119).map((y, i) => (i > 20 ? 1 : y)), co_y: yaslar(24, 38) }), 'Evde müzik çalıyor.'],
  ['Takılı kamera bir kez kopup gelince canlı sayılmaz', kur('2026-12-30T12:20', 24, { sa: 3, co: dizi('0000133131'), sa_y: yaslar(24, 119).map((y, i) => (i > 21 ? (i - 22) * 5 : y)), co_y: 1 }), (c) => /^Cihat çalışma/.test(c)],
  ['Saatlerdir PC başında, okuma hep "kişi" ama canlı: takılı sayılmaz', kur('2026-12-30T15:00', 40, { co: Array(30).fill(1), co_y: 1 }), CO + '.'],
  ['PC başında kıpırdamadan oturan, başka odada kimse yoksa yerinde kalır', kur('2026-12-30T15:00', 24, { co: dizi('11111111'), co_y: yaslar(24, 33) }), CO + '.'],
  ['Takılı salon kamerası boş evde kimseyi salona oturtmaz', kur('2026-12-30T15:00', 40, { sa: Array(20).fill(3), sa_y: yaslar(40, 95) }), (c) => !c.startsWith('Cihat')],
  // Zaman (30 Aralık 2026, Mehmet): bir hâl ancak yeterince sürünce söylenir, kısa kesintiyle bitmez
  ['30 Aralık 18.13: bahçeden içecek alıp dönmek bahçe partisi değildir', kapi(kur('2026-12-30T18:15', 24, {}), [[2, 1], [0.5, 0]]), partiDegil],
  ['Kapı açılalı 4 dakika: henüz parti değil', kapi(kur('2026-12-30T14:00', 24, {}), [[4, 1]]), partiDegil],
  ['Kapı açılalı 5 dakika: bahçe partisi', kapi(kur('2026-12-30T14:00', 24, {}), [[5, 1]]), PARTI],
  ['Kapı arada iki dakika kapansa da parti sürer', kapi(kur('2026-12-30T14:00', 24, {}), [[9, 1], [6, 0], [4, 1]]), PARTI],
  ['Yarım saat arayla iki kısa çıkış parti etmez', kapi(kur('2026-12-30T14:00', 24, {}), [[40, 1], [38, 0], [3, 1], [1, 0]]), partiDegil],
  ['Parti biteli 6 dakika: cümle bitti', kapi(kur('2026-12-30T14:00', 24, {}), [[20, 1], [6, 0]]), partiDegil],
  ['20 dakikadır açık kapı: serbest dolaşım', kapi(kur('2026-12-30T14:00', 24, {}), [[21, 1]]), (c) => /serbest dolaşıyor/.test(c)],
  ['Müzik yeni başladı: henüz söylenmez', kur('2026-12-30T14:00', 24, { m: dizi('1') }), (c) => c !== 'Evde müzik çalıyor.'],
  ['Müzik 5 dakikadır çalıyor', kur('2026-12-30T14:00', 24, { m: dizi('11') }), 'Evde müzik çalıyor.'],
  ['Müzik bir an sustu: cümle sürer', kur('2026-12-30T14:00', 24, { m: dizi('1110') }), 'Evde müzik çalıyor.'],
  ['Müzik susalı 5 dakika oldu: cümle biter', kur('2026-12-30T14:00', 24, { m: dizi('11100') }), (c) => c !== 'Evde müzik çalıyor.'],
  ['Pencere bir an açılıp kapandı: havalandırma değil', kur('2026-12-30T14:00', 24, { p: dizi('00').concat([60, 0]) }), (c) => c !== 'Ev şu an havalandırılıyor.'],
  ['Projektör yeni açıldı: henüz sinema değil', kur('2026-12-30T20:00', 24, { co: 2, pj: dizi('11') }), (c) => !/sinema/.test(c)],
  ['Projektör 10 dakikadır açık: sinema', kur('2026-12-30T20:00', 24, { co: 2, pj: dizi('111') }), 'Alt katta sinema saati.'],
  ['Akşam bir an çalan müzik üst kat cümlesini bozmaz', kur('2026-12-24T21:55', 24, { m: dizi('1') }), AKSAM],
  ['Salonda 10 dakika: cümle henüz yok', kur('2026-12-30T10:00', 24, { sa: dizi('111') }), (c) => !c.startsWith('Cihat')],
  ['Salonda yatan köpek kimseyi salona oturtmaz', kur('2026-12-30T14:00', 24, { m: 1, sa: dizi('2222022222') }), 'Evde müzik çalıyor.'],
  ['Mutfak kamerası tek başına oda cümlesi kurmaz', kur('2026-12-30T14:00', 24, { mu: dizi('1131313') }), (c) => !c.startsWith('Cihat')],
  ['Mutfak kamerası çalışma odasındaki kişinin önüne geçmez', kur('2026-12-12T16:20', 24, { mu: dizi('3333333'), co: dizi('3133131') }), CO + YAN],
  ['Gece salon kamerasının okuması tek başına cümle kurmaz', kur('2026-12-29T00:30', 60, { sa: dizi('1313331') }), (c) => !c.startsWith('Cihat')],
  ['Salon saatlerdir 3\'te sabitken kişinin yeri salon sayılmaz', kur('2026-12-26T20:30', 60, { sa: Array(25).fill(3), mu: dizi('2000000') }), (c) => !c.startsWith('Cihat')],
  ['Ölçüm kesildiyse eski okumayla oda söylenmez', kur('2026-12-30T14:00', 24, { co: dizi('11111').concat([null, null, null, null]) }), (c) => !c.startsWith('Cihat')],
  ['PR 26: günlerdir "açık" okunan TV film cümlesi kurmaz', kur('2026-12-25T07:30', 288, { tv: 1, ku: 1 }), (c) => c !== FILM],
  ['PR 31: oda son ölçümde boşsa çalışma cümlesi susar', kur('2026-12-25T14:55', 12, { co: dizi('113111333110') }), (c) => !c.startsWith('Cihat')],
  ['30 Aralık 12.45: kamera masadakini iki ölçüm kaçırıp yalnız köpeği görse de cümle sürer', kur('2026-12-30T12:45', 20, { m: 1, sa: 3, co: dizi('33211111113322') }), 'Cihat çalışma odasında, müzik eşliğinde çalışıyor' + YAN],
  ['Çalışma odasında yalnız köpek, kişi mutfaktaysa cümle susar', kur('2026-12-30T12:45', 20, { co: dizi('33211111113322'), mu: dizi('11') }), (c) => !c.startsWith('Cihat')],
  ['Kişi 20 dakikadır görülmüyorsa cümle susar', kur('2026-12-30T12:55', 20, { co: dizi('3321111111332222') }), (c) => !c.startsWith('Cihat')],
  ['30 Aralık 16.20: yatan köpek ve tek bir kişi okuması çalışma cümlesi kurmaz', kur('2026-12-30T16:20', 24, { m: 1, sa: dizi('0033222033333'), mu: dizi('0002223233333'), co: dizi('0002222222223') }), (c) => !c.startsWith('Cihat çalışma')],
  ['PC başında 10 dakika: cümle henüz yok', kur('2026-12-30T10:00', 24, { co: dizi('111') }), (c) => !c.startsWith('Cihat')],
  ['PC başında 15 dakika: cümle kurulur', kur('2026-12-30T10:00', 24, { co: dizi('1111') }), CO + '.'],
  ['Odadan geçerken iki kez görülmek oturmak değildir', kur('2026-12-30T10:00', 24, { co: dizi('1222231'), mu: dizi('0110000') }), (c) => !c.startsWith('Cihat')],
  ['Akşamdan beri hiç değişmeyen çalışma odası kamerası cümle kurmaz', kur('2026-12-22T21:00', 40, { co: Array(30).fill(1) }), (c) => !c.startsWith('Cihat')],
  ['Çalışma cümlesi: odada, köpekler yanında', kur('2026-12-23T15:10', 12, { co: dizi('113133113133') }), CO + YAN],
  ['PR 33: açık pencere, salonda müzik dinleyenin önüne geçmez', kur('2026-12-25T16:38', 12, { m: 1, p: 300, sa: dizi('313320333133') }), 'Cihat salonda, müzik dinliyor' + YAN],
  ['PR 36: sürekli uğultu hareket sayılmaz', sesli(kur('2026-12-24T10:26', 38, { co: dizi('2022') }), (i) => (i > 60 ? -52 : -42)), (c) => c !== 'Ev şu an hareketli.'],
  ['Gerçek hareket hâlâ söylenir', sesli(kur('2026-12-24T10:26', 38, { co: dizi('2022') }), (i) => (i > 8 ? -50 : -36)), 'Ev şu an hareketli.'],
  ['14 Aralık kararı: etiket yoksa şömine denmez', kur('2026-12-24T14:00', 12, { sa: dizi('313313313313') }), (c) => !/şömine/.test(c)],
  // 26 Aralık: boş görünmek, boş olduğunu bilmek değildir
  ['Üç kamera da takılıyken "üst katta toplandı" denmez', kur('2026-12-13T16:40', 30, { sa: 1, mu: 1, co: 3, ku: dizi('1111') }), (c) => !YUKARI.test(c)],
  ['Alt katta projektör açıkken film cümlesi alt katındır', kur('2026-12-15T19:30', 24, { co: 2, pj: 1, tv: dizi('111111111111') }), 'Alt katta sinema saati.'],
  ['Alt katta müzik çalarken ev uykuya geçmez', kur('2026-12-14T20:30', 24, { m: 1, ku: dizi('11') }), 'Evde müzik çalıyor.'],
  ['On dakika önce odada görülen ev, akşam hemen yukarı çıkmaz', kur('2026-12-14T19:10', 24, { sa: 2, co: dizi('333200') }), (c) => c !== AKSAM],
  ['Akşam kameralar boşsa cümle yerinde', kur('2026-12-24T21:55', 24, {}), AKSAM],
  ['Bir kamera takılı, ötekiler boşsa akşam cümlesi yerinde', kur('2026-12-23T22:40', 24, { sa: 1 }), AKSAM],
  ['Kamera verisi yoksa akşam cümlesi yerinde', kur('2026-12-10T21:00', 24, { sa: null, mu: null, co: null }), AKSAM],
  ['Gece tek okuma uyuyan evi bozmaz', kur('2026-12-14T03:05', 100, { tv: Array(60).fill(1).concat(Array(40).fill(0)), co: dizi('200') }), UYKU],
  ['Akşam 22.20: tek kamera okuması yukarı cümlesini bozmaz', kur('2026-12-23T22:20', 24, { sa: 1, co: dizi('200') }), AKSAM],
  ['Gece yarısından sonra "Akşam oldu" denmez', kur('2026-12-24T05:00', 24, {}), UYKU],
  ['Salonda iki saattir kıpırdamadan maç izlenirken "köpekler üst katta" denmez', kur('2026-12-26T22:30', 60, { sa: Array(25).fill(3), co: 2, mu: dizi('2000000') }), (c) => !YUKARI.test(c)],
  ['Altı saattir hiç değişmeyen kamera takılıdır', kur('2026-12-26T23:30', 100, { sa: Array(75).fill(3) }), AKSAM],
  ['Film akşamı: beş saatlik TV hâlâ film', kur('2026-12-11T23:00', 90, { tv: Array(60).fill(1) }), FILM],
  ['Sekiz saattir kapanmayan TV film değildir', kur('2026-12-16T02:30', 120, { tv: Array(97).fill(1) }), (c) => c !== FILM],
  ['Köpek yarım saat önce çıktıysa "yanında" denmez', kur('2026-12-22T18:40', 12, { co: dizi('333311111111') }), CO + '.'],
];
let hata = 0;
for (const [ad, D, bekle] of DURUM) {
  const x = D.satirlar[D.satirlar.length - 1], c = HAL.cumle(ozet(D, x), x.t), gecti = typeof bekle === 'function' ? bekle(c || '') : c === bekle;
  if (!gecti) hata++;
  console.log((gecti ? 'GEÇTİ ' : 'HATA  ') + ad + ' — ' + c);
}
console.log(`\nDurumlar: ${DURUM.length - hata}/${DURUM.length}`);

// ---------- 2. Kayıtlı günler ----------
async function kayitOku() {
  const D = { satirlar: [], ses: [], bahce: [] }, ekle = (l, a) => a.forEach((q) => l.push(Object.assign({ t: Date.parse(q.z) }, q)));
  if (indir) {
    for (let i = Number(indir) - 1; i >= 0; i--) {
      const r = await fetch('https://evhali.cihatk.workers.dev/gun?g=' + new Date(Date.now() + TZ - i * 24 * SA).toISOString().slice(0, 10));
      if (!r.ok) throw new Error('Servis cevap vermedi: ' + r.status);
      const j = await r.json(); ekle(D.satirlar, j.satirlar); ekle(D.ses, j.ses); ekle(D.bahce, j.bahce);
    }
  } else {
    const ham = JSON.parse(fs.readFileSync(kayitYol, 'utf8')), satir = Array.isArray(ham) && ham[0] && ham[0].results ? ham[0].results : ham;
    satir.filter((k) => /^gun:/.test(k.anahtar)).forEach((k) => {
      const G = JSON.parse(k.deger), bas = Date.parse(G.g + 'T00:00:00+03:00'), an = (d) => new Date(bas + d * DK).toISOString(), y = (v) => (v === undefined ? null : v);
      ekle(D.satirlar, (G.r || []).map((a) => ({ z: a[0], p: a[2], m: a[4], pj: y(a[6]), tv: y(a[7]), ku: y(a[8]), ky: y(a[9]), sa: y(a[10]), mu: y(a[11]), co: y(a[12]), sa_y: y((a[13] || [])[0]), mu_y: y((a[13] || [])[1]), co_y: y((a[13] || [])[2]) })));
      ekle(D.ses, (G.sd || []).map((a) => ({ z: an(a[0]), v: a[1], e: y(a[2]), a: y(a[3]) })));
      ekle(D.bahce, (G.bk || []).map((a) => ({ z: an(a[0]), s: a[1] })));
    });
  }
  for (const k in D) D[k].sort((a, b) => a.t - b.t);
  return D;
}
// Cümleyle aynı andaki başka bir ölçümün çeliştiği satırlar
function celiski(D, x, c) {
  const c0 = [], ara = (a, b) => D.satirlar.filter((q) => q.t > x.t + a * DK && q.t <= x.t + b * DK), saat = new Date(x.t + TZ).getUTCHours();
  const h = ara(-60, 0), takili = ODA.filter((k) => { const a = h.filter((q) => q[k] !== null); return a.length >= 10 && a[0][k] > 0 && a.every((q) => q[k] === a[0][k]); });
  if (YUKARI.test(c)) {
    if (x.m === 1) c0.push('yukarı deniyor, alt katta müzik çalıyor');
    if (x.pj === 1) c0.push('yukarı deniyor, alt kat projektörü açık');
    if (takili.length === 3) c0.push('yukarı deniyor, üç kamera da takılı');
    if (saat >= 7 && saat < 21 && ara(-20, 0).some((q) => ODA.some((k) => !takili.includes(k) && q[k] > 0))) c0.push('yukarı deniyor, alt katta 20 dakika içinde biri görüldü');
  }
  if (/film saati/.test(c)) { let i = D.satirlar.indexOf(x), b = x.t; while (i >= 0 && D.satirlar[i].tv !== 0) { if (D.satirlar[i].tv === 1) b = D.satirlar[i].t; i--; } if (x.t - b >= 7 * SA) c0.push('film deniyor, TV 7 saattir hiç kapanmamış'); }
  const oda = /^Cihat salonda/.test(c) ? 'sa' : /^Cihat çalışma/.test(c) ? 'co' : null;
  if (oda && /köpekler de/.test(c) && !ara(-20, 0).some((q) => q[oda] >= 2)) c0.push('köpekler yanında deniyor, 20 dakikadır odada köpek görülmedi');
  if (saat < 7 && /^Akşam oldu/.test(c)) c0.push('eskiyen: gece yarısından sonra hâlâ "Akşam oldu"');
  return c0;
}
(async () => {
  if (kayitYol || indir) {
    const D = await kayitOku(), ESKI = eskiYol ? halYukle(eskiYol) : null, say = {}, donem = [], kamera = D.satirlar.filter((q) => q.sa !== null).length;
    console.log(`\nKayıt: ${ist(D.satirlar[0].t)} → ${ist(D.satirlar[D.satirlar.length - 1].t)}, ${D.satirlar.length} satır; kamera verisi olan ${kamera}, olmayan ${D.satirlar.length - kamera} (bu satırlarda kat ve oda cümleleri sınanamaz).`);
    const isle = (ad, c, x) => celiski(D, x, c || '').forEach((k) => { (say[k] = say[k] || { eski: 0, yeni: 0 })[ad]++; });
    let son = null;
    for (const x of D.satirlar) {
      const o = ozet(D, x), c = HAL.cumle(o, x.t), e = ESKI ? ESKI.cumle(o, x.t) : null;
      isle('yeni', c, x); if (ESKI) isle('eski', e, x);
      if (gunSec && ist(x.t).startsWith(gunSec)) { if (!son || son.c !== c) donem.push(son = { bas: x.t, c }); son.son = x.t; }
      if (ESKI && e !== c) { const d = donem.fark = donem.fark || [], s = d[d.length - 1]; if (s && s.e === e && s.c === c && x.t - s.son <= 6 * DK) { s.son = x.t; s.n++; } else d.push({ bas: x.t, son: x.t, n: 1, e, c }); }
    }
    console.log('\nÇelişen satırlar' + (ESKI ? ' (eski → yeni)' : ''));
    for (const k in say) console.log(`  ${ESKI ? say[k].eski + ' → ' : ''}${say[k].yeni}  ${k}`);
    if (gunSec) { console.log('\n' + gunSec); donem.forEach((d) => console.log(`  ${ist(d.bas).slice(11)}–${ist(d.son).slice(11)}  ${d.c}`)); }
    if (ESKI) { console.log('\nCümlesi değişen saatler'); (donem.fark || []).forEach((d) => console.log(`  ${ist(d.bas).slice(5)}–${ist(d.son).slice(11)} (${d.n})  ${d.e}  →  ${d.c}`)); }
  }
  process.exitCode = hata ? 1 : 0;
})();
