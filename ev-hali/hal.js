/* Evin hâli · sürüm 1 (30 Aralık 2026). Sürüm 0'ın dönüş noktası: commit 32cad36.
   Üç kat: ölçüm → evin hâli → söz. Ev yalnızca bir yerde, "EVİN HÂLİ" bölümünde yorumlanır; site, Ev Hâli sayfası ve Ev Ekranı aynı bölümü kullanır.
   Ev Ekranı (ekran/ev/index.html) internetsiz de çalışsın diye bölümün kopyasını taşır: burası değişince `node _testler/evin_hali_kopya.js --yaz`.
   Başka bir evde kurmak için AYAR'daki odalar, kişi, konum ve cihazlar o eve göre yazılır.
   Kurallar değişince: node _testler/ev_cumle_denemesi.js */
/* EVİN HÂLİ · BAŞI */
var EvinHali = (function () {
  'use strict';
  var DK = 60000, SA = 3600000, TZ = 3 * SA;
  var AYAR = {
    kisi: 'Cihat',         // kamera kişiyi tanımaz: alt katta görülen kişi evin sahibi sayılır
    evKopegi: 'Cedric',
    konum: { enlem: 40.99, boylam: 29.12 },
    // k: ölçüm satırlarındaki alan (0 boş, 1 kişi, 2 köpek, 3 ikisi); kamera: evdeki algı sensörünün adı.
    // sabitUc: bu odada saatlerce hiç değişmeyen "kişi ve köpek" okuması takılma sayılmaz; ev "yukarıda" denmez (26 Aralık 2026, maç akşamı; en çok sabitUcSa saat).
    // Mutfak kamerası bir gece boyunca 3'te takıldığı için orada geçmez. doner: kamera döndüğü için oturanı uzun süre
    // kaçırabilir; boş okumalar 25 dakikaya kadar oturuşu bölmez, kişi en son 10 dakika içinde görülmüş olmalıdır (25 Aralık 2026 18.38, şömine başı).
    // yedek: bu oda ancak kişi başka hiçbir odada oturmuyorsa söylenir (mutfak kamerası, kişi öbür odalardayken de sık sık kişi okuyor).
    odalar: [
      { k: 'sa', ad: 'salon', nerede: 'salonda', kamera: 'salon_kamerasi', sabitUc: true, doner: true },
      { k: 'mu', ad: 'mutfak', nerede: 'mutfakta', kamera: 'mutfak_kamerasi', yedek: true },
      { k: 'co', ad: 'çalışma odası', nerede: 'çalışma odasında', kamera: 'calisma_odasi' }
    ],
    cihaz: {
      kapi: 'binary_sensor.bahce_kapisi', pencere: 'binary_sensor.contact_sensor',
      salonIsik: 'light.oturma_odasi_oturma_odasi', hol: 'light.oturma_odasi_hue_essential_lamp_1', lambader: 'light.calisma_odasi_lambader', avize: 'light.cihat_avize_lambasi',
      klimaUst: 'climate.oturma_odasi_cihat_in_salonu', klimaYatak: 'climate.aile_odasi_uyku_odasi', projektor: 'media_player.oturma_odasi_samsung_projector_n2'
    },
    // SÜRELER (dakika; 30 Aralık 2026, Mehmet: "Anlık, o an bir şeyleri haber vermek zorunda değiliz"). Bir hâl ancak 'baslar' kadar sürünce söylenir;
    // sonra kesilirse, kesinti 'biter' kadar sürünce biter. Site, Ev Hâli sayfası, Ev Ekranı ve ışık kuralları yalnızca bu tabloya bakar.
    sure: {
      oda: { baslar: 15, biter: 10 },      // Mehmet: "PC başında 15 dakika". biter dönen kamera içindir; sabit kamera odayı boş görünce hemen biter (25 Aralık)
      bahce: { baslar: 5, biter: 5 },      // Mehmet: "5 dakika dolduktan sonra bunun bir bahçe partisi olduğunu anlayabiliriz"
      serbest: { baslar: 20, biter: 3 },   // kapı bu kadar uzun açıksa köpekler serbest dolaşıyordur
      hava: { baslar: 5, biter: 5 },
      muzik: { baslar: 5, biter: 5 },
      hareket: { baslar: 5, biter: 5 },
      film: { baslar: 10, biter: 10 },     // projektör, üst kat televizyonu ve klimalar
      yukari: { baslar: 20 },              // alt katta bu kadar süre kimse görülmediyse ev üst katta sayılabilir
      kopek: { biter: 20 },                // köpek bu kadar önce görüldüyse hâlâ oradadır
      sessiz: { baslar: 30 },              // müzik biteli bu kadar olduysa
      gunluk: { baslar: 15 },              // Evin günü'ne girmek için
      // Işık beklemez: karanlıkta çalışma odasına giren kişiye hemen yanar. Bekleyenler söndürme, yeniden yakma ve kuşun uyuduğu salon.
      isik: { girince: 0, holYeniden: 1, yukariSonra: 5, elleKapatinca: 10, sabahAra: 360,
        // Salon (kuş orada): geçip gidene yanmaz, oturana yanar. 25-30 Aralık kaydında oturan birini kameranın en uzun kaçırdığı süre 13 dakikaydı.
        salonOtur: 5, salonKalk: 15, salonGunBatimi: 40 },
      ekran: { kisi: 3, kopek: 10, altKat: 15, unutulan: 20, yokluk: 30, partiArasi: 20 }
    },
    takiliCihazSa: 7,      // hiç kapanmadan bu kadar 'açık' okunan TV/klima takılmıştır (gerçek film akşamları en çok 5,8 saat sürdü)
    sabitUcSa: 4,
    eskiDk: 15,            // bundan eski ölçümle söz kurulmaz
    // Tatil: ev sahibi ve köpeği evde değil. Kamerada görülen kişi o sayılmaz, üst kat okumaları cümle kurmaz. kim: tatile birlikte gidilen köpek.
    tatil: [{ bas: '2026-12-17T10:00:00+03:00', son: '2026-12-20T15:00:00+03:00', kim: 'Cedric' }],
    // Temizlik günü: kapı sık açılır, kameralar temizlik yapanları görür; o saatlerden bahçe partisi, hareket ya da oda cümlesi çıkmaz.
    temizlik: [{ bas: '2026-12-21T07:00:00+03:00', son: '2026-12-22T00:00:00+03:00' }]
  };
  var KISI = function (v) { return v === 1 || v === 3; }, KOPEK = function (v) { return v === 2 || v === 3; };
  function aralikta(liste, t) { for (var i = 0; i < liste.length; i++) { var b = Date.parse(liste[i].bas), s = Date.parse(liste[i].son); if (t >= b && t < s) return { bas: b, son: s, kim: liste[i].kim || '' }; } return null; }
  function tatil(t) { return aralikta(AYAR.tatil, t); }
  function temizlik(t) { return !!aralikta(AYAR.temizlik, t); }
  function saatKac(t) { return new Date(t + TZ).getUTCHours(); }
  /* ---------- 1. ölçüm: okumanın sağlığı ---------- */
  // Bağlantı kopması hareket değildir. Evin canlı hattında (Ev Ekranı) bir okuma ancak iki bilinen hâl arasında değişince olay sayılır:
  // unavailable → on "açıldı", unavailable → off "biri göründü" demek değildir (30 Aralık 2026: avizenin bağlantısı kopup gelince lambader söndü).
  function biliniyor(d) { return d !== null && d !== undefined && d !== '' && d !== 'unavailable' && d !== 'unknown'; }
  function gercekDegisim(once, simdi) { return biliniyor(once) && biliniyor(simdi) && once !== simdi; }
  // Okumanın yaşı (satırlarda sa_y, mu_y, co_y): kişi okuması kaç dakikadır hiç değişmedi. Beş dakikalık okuma tek başına takılı kamerayı oturandan
  // ayıramaz; yaş ayırır, çünkü odada gerçekten biri varken okuma kısa kısa açılıp kapanır. Yaş gelmiyorsa (eski kayıt) null: eskisi gibi davranılır.
  function yas(satir, oda, t) {
    for (var i = satir.length - 1; i >= 0; i--) { var q = satir[i]; if (q.z > t) continue; if (q.z <= t - AYAR.eskiDk * DK) break; var y = q[oda.k + '_y']; if (typeof y === 'number') return y + (t - q.z) / DK; }
    return null;
  }
  // Canlı: son 15 dakikada en az iki ayrı ölçümde yeni değişmiş. Kameranın bir kez kopup gelmesi canlılık sayılmaz.
  function canli(satir, oda, t) {
    var son = null, n = 0;
    satir.forEach(function (q) { var y = q[oda.k + '_y']; if (q.z <= t - 15 * DK || q.z > t || typeof y !== 'number' || y >= 5) return; if (son === null || q.z - son >= 3 * DK) { n++; son = q.z; } });
    return n >= 2;
  }
  // Donuk: şu an "kişi var" diyor ama okuma en az 15 dakikadır hiç değişmemiş. Kamera takılmış da olabilir, kişi kıpırdamıyor da olabilir.
  function donuk(satir, oda, t) { var y = yas(satir, oda, t); return y !== null && y >= AYAR.sure.oda.baslar && sonKisi(satir, oda, t); }
  function sonKisi(satir, oda, t) { for (var i = satir.length - 1; i >= 0; i--) if (satir[i].z <= t && satir[i][oda.k] !== null && satir[i][oda.k] !== undefined) return KISI(satir[i][oda.k]); return false; }
  // Kameranın sağlığı: 'yok' (son 15 dakikada okuma gelmedi), 'takili' (bir saattir hiç değişmeyen, sıfırdan büyük okuma), 'taze'.
  // 'sabit': salonda saatlerdir değişmeyen "kişi ve köpek". Alt katta birileri olduğunu düşündürür (26 Aralık), ama kişinin hangi odada olduğunu
  // söylemeye yetmez (30 Aralık 12.45: salon 3'te sabitken Mehmet çalışma odasındaydı).
  function kamera(satir, oda, t) {
    var a = satir.filter(function (q) { return q.z > t - 60 * DK && q.z <= t && q[oda.k] !== null; }), n = a.length;
    if (!n || a[n - 1].z <= t - AYAR.eskiDk * DK) return 'yok';
    if (n < 10 || !(a[0][oda.k] > 0) || !a.every(function (q) { return q[oda.k] === a[0][oda.k]; })) return 'taze';
    if (canli(satir, oda, t)) return 'taze'; // beş dakikada bir hep aynı görünse de okuma arada değişiyor: kamera çalışıyor, odada biri var
    if (!oda.sabitUc || a[0][oda.k] !== 3) return 'takili';
    for (var i = satir.length - 1, b = t; i >= 0; i--) { var q = satir[i]; if (q.z > t || q[oda.k] === null) continue; if (q[oda.k] !== 3) break; b = q.z; }
    return t - b < AYAR.sabitUcSa * SA ? 'sabit' : 'takili';
  }
  // Takılı cihaz okumaları satırlarda null olur; o ana denk geliyorsa s'deki değer de null olur.
  function takiliCihaz(satir, s, t) {
    var y = {};
    [['tv', 'tv_ust'], ['ku', 'klima_ust']].forEach(function (c) { // yatak odası kliması bütün gece gerçekten çalışabildiği için dışarıda
      var k = c[0], d = [];
      function bitir() {
        if (d.length && d[d.length - 1].z - d[0].z >= AYAR.takiliCihazSa * SA) {
          if (d[0].z <= t && d[d.length - 1].z >= t - AYAR.eskiDk * DK) y[c[1]] = null;
          d.forEach(function (q) { q[k] = null; });
        }
        d = [];
      }
      satir.forEach(function (q) { if (q[k] === 1) d.push(q); else if (q[k] === 0) bitir(); });
      bitir();
    });
    return Object.assign({}, s, y);
  }
  /* ---------- 2. evin hâli ---------- */
  // Bir hâl sürüyor mu? f(satır): true, false ya da null (bilinmiyor). Sürüyorsa { beri, son }, yoksa null.
  function suren(satir, f, t, sr) {
    var ilk = null, son = null, kes = null, p = 30000;   // kes: sondan geriye giderken, son 'var'dan sonraki ilk 'yok' okuması
    for (var i = satir.length - 1; i >= 0; i--) {
      var q = satir[i], v = q.z > t ? null : f(q); if (v === null) continue;
      if (!v) { kes = q.z; if (ilk !== null && ilk - kes >= sr.biter * DK - p + 5 * DK) break; if (ilk === null && t - kes >= sr.biter * DK - p) return null; continue; }
      if ((ilk === null ? t : ilk) - q.z > (AYAR.eskiDk + sr.biter) * DK) break;
      if (ilk !== null && kes !== null && ilk - kes >= sr.biter * DK + p) break;
      ilk = q.z; if (son === null) son = kes === null ? t : q.z; kes = null;
    }
    return ilk !== null && son - ilk >= sr.baslar * DK - p ? { beri: ilk, son: son } : null;
  }
  // Kapının açık olduğu dönemler [{bas, son}]; aradaki kısa kapanışlar dönemi bölmez. Yalnızca 'baslar' kadar sürenler bahçe partisidir:
  // bahçeden bir şey alıp dönmek parti değildir. hepsi: kısa açılışlar da istenirse true.
  function partiler(olaylar, bas, son, hepsi) {
    var o = (olaylar || []).map(function (x) { return [typeof x.z === 'number' ? x.z : Date.parse(x.z), x.s]; }).filter(function (x) { return isFinite(x[0]) && x[0] <= son; }).sort(function (a, b) { return a[0] - b[0]; });
    var acik = [], b = null, p = [], sr = AYAR.sure.bahce;
    o.forEach(function (x) { if (x[1] === 1 && b === null) b = x[0]; else if (x[1] === 0 && b !== null) { acik.push([b, x[0]]); b = null; } });
    if (b !== null) acik.push([b, Math.min(son, Date.now())]);
    acik.filter(function (a) { return a[1] > bas && a[0] <= son; }).forEach(function (a) { var d = p[p.length - 1]; if (d && a[0] - d.son <= sr.biter * DK) d.son = Math.max(d.son, a[1]); else p.push({ bas: a[0], son: a[1] }); });
    return hepsi ? p : p.filter(function (d) { return d.son - d.bas >= sr.baslar * DK; });
  }
  // Oturuş: bir odada birbirini izleyen KİŞİ okumaları; ilki ile sonuncusu arasında en az 15 dakika. Köpek okuması kişi sayılmaz.
  // Kamera kıpırdamadan oturanı kaçırabilir: araya giren yalnız köpek okumaları 15, boş okuma 10 dakikaya kadar oturuşu bölmez;
  // o arada sağlam bir kamera kişiyi başka odada gördüyse böler (dönen kamerada bölmez: 25 Aralık 18.25'te kısa bir çıkış üç saatlik oturuşu sıfırlıyordu). Son ölçümde oda boşsa oturuş hemen biter (25 Aralık 2026); dönen kamerada 10 dakika beklenir.
  function oturus(satir, oda, t, saglam) {
    var a = satir.filter(function (q) { return q.z > t - 120 * DK && q.z <= t && q[oda.k] !== null; }), i = a.length - 1, k = oda.k, p = 30000;
    if (i < 0 || a[i].z <= t - AYAR.eskiDk * DK || (a[i][k] === 0 && !oda.doner)) return null;
    var bolen = saglam.filter(function (o) { return o !== oda && !oda.doner; });
    function surer(j, sonZ, ara, sinir) { return !ara.some(function (q) { return bolen.some(function (o) { return KISI(q[o.k]); }); }) && sonZ - a[j].z <= sinir * DK + p; }
    function sinir(ara) { return oda.doner ? 25 : ara.some(function (q) { return q[k] === 0; }) ? 10 : 15; }
    var son = i; while (son >= 0 && !KISI(a[son][k])) son--;
    if (son < 0 || (son < i && !surer(son, t, a.slice(son + 1), oda.doner ? AYAR.sure.oda.biter : Math.min(sinir(a.slice(son + 1)), 14.9)))) return null;
    var ilk = son;
    for (var j = son - 1; j >= 0; j--) {
      if (!KISI(a[j][k])) continue;
      var ara = a.slice(j + 1, ilk);
      if (ara.length ? !surer(j, a[ilk].z, ara, sinir(ara)) : a[ilk].z - a[j].z > 15 * DK + p) break;
      ilk = j;
    }
    return a[son].z - a[ilk].z < AYAR.sure.oda.baslar * DK - p ? null : { oda: oda, beri: a[ilk].z, son: a[son].z };
  }
  // Köpek o odada mı: son 45 dakikada en az iki okuma, sonuncusu en çok 20 dakika önce
  function kopekOdada(satir, oda, t) {
    var a = satir.filter(function (q) { return q.z > t - 45 * DK && q.z <= t && KOPEK(q[oda.k]); });
    return a.length >= 2 && a[a.length - 1].z > t - AYAR.sure.kopek.biter * DK;
  }
  // Evin o anki özeti. satir: eskiden yeniye [{z, m, pj, tv, ku, ky, sa, mu, co, sa_y, mu_y, co_y}], s: anlık cihaz hâlleri.
  // kisi: { oda, beri } ya da null (bilinmiyor); yukarida: ev üst katta sayılabilir mi.
  function hal(satir, s, t) {
    var saglik = AYAR.odalar.map(function (o) { return kamera(satir, o, t); }), saglam = AYAR.odalar.filter(function (o, i) { return saglik[i] === 'taze'; }), veri = satir.some(function (q) { return q.z > t - 60 * DK && q.z <= t && AYAR.odalar.some(function (o) { return q[o.k] !== null; }); });
    var h = { t: t, tatil: !!tatil(t), temizlik: temizlik(t), kamera: veri, saglam: saglam.map(function (o) { return o.k; }), kisi: null, kopek: {}, yukarida: false };
    AYAR.odalar.forEach(function (o) { h.kopek[o.k] = saglam.indexOf(o) >= 0 && kopekOdada(satir, o, t); });
    var gorulen = satir.filter(function (q) { return q.z > t - AYAR.sure.yukari.baslar * DK && q.z <= t && saglam.some(function (o) { return q[o.k] > 0; }); }).length;
    if (!h.tatil && !h.temizlik) {
      // Birden çok odada oturuş varsa: sabit kameralı oda, kendi oturuşu boyunca kişi orada dönen kameradakinden sık görüldüyse öne geçer.
      // (13 Aralık 2026 akşamı: çalışma odasında saatlerce çalışılırken salon kamerası da ara ara kişi okudu.) Yedek oda en sona kalır.
      var say = function (o, x) { return satir.filter(function (q) { return q.z >= x.beri && q.z <= x.son && KISI(q[o.k]); }).length; };
      var a = saglam.map(function (o) { return oturus(satir, o, t, saglam); }).filter(Boolean), sira = function (x) { return x.oda.yedek ? 2 : x.oda.doner ? 1 : a.some(function (y) { return y !== x && !y.oda.yedek && say(y.oda, x) >= say(x.oda, x); }) ? 1.5 : 0; };
      a.sort(function (x, y) { return sira(x) - sira(y); });
      // Donuk okuma, canlı okumaya karşı kişiyi yerinde tutamaz: başka bir odanın kamerası şu an canlı canlı kişi görüyorsa kişi oradadır.
      a = a.filter(function (x) { return x.oda.yedek || !donuk(satir, x.oda, t) || !AYAR.odalar.some(function (o) { return o !== x.oda && !o.yedek && canli(satir, o, t) && sonKisi(satir, o, t); }); });
      // Şüphe: salon bir saattir hep "kişi ve köpek" okunuyorsa ('sabit') orada biri oturuyor da olabilir, kamera takılmış da. Aynı anda başka bir
      // odanın kamerası da 15 dakika aralıksız kişi okuyorsa hangisinin doğru olduğu bu kayıttan anlaşılamaz; yanlış oda söylemektense oda söylenmez.
      // 30 Aralık 2026 19.20: Mehmet saatlerdir salondaydı, çalışma odası kamerası 18.47'den beri "kişi var"da takılıydı; ev "çalışma odasında" dedi.
      // Okumanın yaşı biliniyorsa şüphe kalkar: söylenecek odanınki canlıysa ya da salonunki en az 10 dakika daha eskiyse takılı olan salondur, oda söylenir.
      var eskisi = function (o, x) { var y = yas(satir, o, t), w = yas(satir, x, t); return y !== null && w !== null && (y >= w + 10 || (canli(satir, x, t) && !canli(satir, o, t))); };
      var surekli = function (o) { var y = satir.filter(function (q) { return q.z > t - AYAR.sure.oda.baslar * DK - 30000 && q.z <= t && q[o.k] !== null; }); return y.length > 2 && y.every(function (q) { return KISI(q[o.k]); }); };
      if (a.length && !a[0].oda.yedek && AYAR.odalar.some(function (o, i) { return saglik[i] === 'sabit' && o !== a[0].oda && surekli(o) && !eskisi(o, a[0].oda); }) && surekli(a[0].oda)) { h.supheli = true; a = []; }
      if (a.length) h.kisi = { oda: a[0].oda, beri: a[0].beri };
    }
    // Yukarıda: alt katın boş görünmesi yetmez, boş olduğuna güvenilebilmeli. Müzik ya da projektör açıksa, bütün kameralar takılıysa ya da biri
    // görüldüyse ev yukarıda denmez. 21.00–07.00 arasında tek bir okuma cümleyi bozmaz, iki okuma aranır. Hiç kamera verisi yoksa saat konuşur.
    var gece = (saatKac(t) >= 21 || saatKac(t) < 7);
    h.yukarida = !(s && (s.muzik === 'caliyor' || s.projektor === 'acik')) && saglik.indexOf('sabit') < 0 && (!veri || (saglam.length > 0 && gorulen < (gece ? 2 : 1)));
    return h;
  }
  return { AYAR: AYAR, tatil: tatil, temizlik: temizlik, biliniyor: biliniyor, gercekDegisim: gercekDegisim, takiliCihaz: takiliCihaz, suren: suren, partiler: partiler, hal: hal };
})();
/* EVİN HÂLİ · SONU */

/* Söz: evin hâlinden tek cümle. Sitenin her sayfasındaki canlı bant ile Evin saati'nin açılışı aynı işlevi (EvHal.cumle) kullanır. */
(function () {
  'use strict';
  var KAYNAK = 'https://evhali.cihatk.workers.dev';
  var TZ = 3 * 3600000, DK = 60000, SA = 3600000, AYAR = EvinHali.AYAR, SURE = AYAR.sure, KIM = AYAR.kisi;
  var zmn = function (v) { var t = Date.parse(v); return isFinite(t) ? t : null; };
  var sayi = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  function gunBatimi(t) {
    var gun = Math.floor((t + TZ) / 86400000) + 2440588 - 2451545 + .0008, lw = AYAR.konum.boylam, fi = AYAR.konum.enlem * Math.PI / 180;
    var J = gun - lw / 360, M = (357.5291 + .98560028 * J) % 360, Mr = M * Math.PI / 180;
    var C = 1.9148 * Math.sin(Mr) + .02 * Math.sin(2 * Mr) + .0003 * Math.sin(3 * Mr), L = ((M + C + 180 + 102.9372) % 360) * Math.PI / 180;
    var Jt = 2451545 + J + .0053 * Math.sin(Mr) - .0069 * Math.sin(2 * L), d = Math.asin(Math.sin(L) * Math.sin(23.44 * Math.PI / 180));
    var w = Math.acos((Math.sin(-.833 * Math.PI / 180) - Math.sin(fi) * Math.sin(d)) / (Math.cos(fi) * Math.cos(d)));
    return (Jt + w / (2 * Math.PI) - 2440587.5) * 86400000;
  }
  function gunBasi(t) { var d = new Date(t + TZ); d.setUTCHours(7, 0, 0, 0); var b = d.getTime() - TZ; return b > t ? b - 24 * SA : b; }
  var TEMIZLIK_SOZ = 'Bugün evde genel temizlik var.', tatil = EvinHali.tatil, temizlikte = EvinHali.temizlik;
  function tatilde(t) { return !!tatil(t); }
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function gunAy(t) { var d = new Date(t + TZ); return { g: d.getUTCDate(), a: AYLAR[d.getUTCMonth()], s: String(d.getUTCHours()).padStart(2, '0') + '.' + String(d.getUTCMinutes()).padStart(2, '0') }; }
  function kalanYazi(ms) {
    var dk = Math.max(1, Math.round(ms / DK)), g = Math.floor(dk / 1440), s = Math.floor((dk % 1440) / 60), d = dk % 60;
    if (g) return g + ' gün' + (s ? ' ' + s + ' saat' : '');
    if (s) return s + ' saat' + (s < 3 && d ? ' ' + d + ' dakika' : '');
    return d + ' dakika';
  }
  // baslik: sayfanın sade açılışı; bilgi: saatin altındaki küçük satır; ötekisi: sitenin canlı bandı
  var GUNAD = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  function tatilSoz(t, tur) {
    var T = tatil(t); if (!T) return null;
    var b = gunAy(T.bas), s = gunAy(T.son), aralik = b.a === s.a ? b.g + '–' + s.g + ' ' + s.a : b.g + ' ' + b.a + ' – ' + s.g + ' ' + s.a;
    var gun = GUNAD[new Date(T.son + TZ).getUTCDay()], kimle = T.kim ? T.kim + "'le tatildeyiz" : 'Tatildeyiz';
    if (tur === 'baslik') return kimle + '.';
    if (tur === 'bilgi') return aralik + ' · dönüş ' + gun + ' ' + s.s + ' gibi';
    return kimle + '; ' + s.g + ' ' + s.a + ' ' + s.s + ' gibi dönüyoruz.';
  }
  function muzikDonemleri(r) {
    var d = [], a = null;
    r.forEach(function (q, i) { var ac = q.m === 1; if (ac) { if (!a) a = { son: q.z }; a.son = q.z; } if (a && (!ac || i === r.length - 1)) { d.push(a); a = null; } });
    return d;
  }
  // Sesin yakın zemini: hareket, evin günlük tabanını (+7 dB) aşmakla kalmaz, son 30 dakikanın arka planının (ortanca) da en az 5 dB üstüne çıkar.
  // 26 Aralık 2026 10.26: sabah çok sessizdi, sonra evde sürekli bir uğultu başladı; köpekler yatarken uğultu tek başına "hareketli" sayılıyordu.
  // d: sıralı dakikalar [zaman, orta, en yüksek, arka plan]. Arka plan ölçümü 10'dan azsa (eski kayıtlar) yalnızca günlük taban konuşur.
  // Sayfa da bu işlevi kullanır (EvHal.sesBelirgin).
  function sesBelirgin(d, liste) {
    var a = liste.filter(function (u) { return u[3] !== null && u[0] > d[0] - 30 * DK && u[0] <= d[0]; }).map(function (u) { return u[3]; }).sort(function (x, y) { return x - y; });
    if (a.length < 10) return true;
    var n = a.length, orta = n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
    return d[1] >= orta + 5;
  }
  function sesDonemleri(liste, hepsi, bas, simdi) {
    var dkS = (liste || []).map(function (d) { return [zmn(d.z), sayi(d.v), sayi(d.e), sayi(d.a)]; }).filter(function (d) { return d[0] !== null && d[1] !== null && d[0] > bas && d[0] <= simdi; });
    if (!dkS.length) return [];
    var disari = function (t) { return hepsi.some(function (q) { return q.m === 1 && t <= q.z && t > q.z - 5 * DK; }); };
    var temiz = dkS.filter(function (d) { return !disari(d[0]); });
    var aksam = gunBatimi(bas + 12 * SA), gunduz = temiz.filter(function (d) { return d[0] < aksam; });
    var orn = gunduz.length >= 20 ? gunduz : temiz;
    if (orn.length < 20) return [];
    var sirali = orn.map(function (d) { return d[1]; }).sort(function (a, b) { return a - b; }), taban = sirali[Math.floor(sirali.length * .1)];
    var yuk = dkS.filter(function (d) { return disari(d[0]) ? (d[2] !== null && d[3] !== null && d[2] - d[3] >= 20) : d[1] >= taban + 7 && sesBelirgin(d, dkS); }).map(function (d) { return d[0]; });
    var isaret = yuk.filter(function (t) { return yuk.filter(function (u) { return Math.abs(u - t) <= 3 * DK; }).length >= 3; });
    var donem = []; isaret.forEach(function (t) { var d = donem[donem.length - 1]; if (d && t - d.son <= 6 * DK) d.son = t; else donem.push({ bas: t - DK, son: t }); });
    return donem.filter(function (d) { return d.son - d.bas >= SURE.hareket.baslar * DK; });
  }
  // Kapı uzun süredir açıksa bu bir parti değil, serbest dolaşımdır.
  function kapiAcik(donemler, simdi) { return donemler.some(function (d) { return d.bas <= simdi - SURE.serbest.baslar * DK && d.son >= simdi - SURE.serbest.biter * DK; }); }
  // Her cümlenin şimdiki ve geçmiş hâli yan yana durur; Evin günü geçmiş hâli yazar.
  var YAN = '; köpekler de yanında.', YANDI = '; köpekler de yanındaydı.', SOZ = {
    serbest: ['Bahçe partisi! Köpekler bahçeyle ev arasında serbest dolaşıyor.', 'Bahçe partisi! Köpekler bahçeyle ev arasında serbest dolaştı.'],
    parti: ['Bahçe partisi zamanı.', 'Bahçe partisi yapıldı.'],
    uyku: ['Ev uykuya geçti.'], film: ['Üst katta film saati; köpekler de orada.', 'Üst katta film izlendi; köpekler de oradaydı.'], ust: ['Ev üst katta toplandı.'],
    sinema: ['Alt katta sinema saati.', 'Alt katta film izlendi.'], aksam: ['Akşam oldu, köpekler üst katta.', 'Akşam oldu, köpekler üst kata çıktı.'],
    somine: ['Salonda şömine yanıyor; ateş başı vakti.', 'Salonda şömine yandı; ateş başında vakit geçti.'], sominem: ['Salonda şömine yanıyor, müzik çalıyor; ateş başı vakti.', 'Salonda şömine yandı; ateş başında vakit geçti.'],
    hava: ['Ev şu an havalandırılıyor.', 'Ev havalandırıldı.'], muzik: ['Evde müzik çalıyor.', 'Evde müzik çaldı.'], hareket: ['Ev şu an hareketli.', 'Ev hareketlendi.'],
    sessiz: ['Evde sessiz saat.'], sakin: ['Evde gün sakin ilerliyor.']
  };
  // Oda cümleleri: her satır [şimdiki, köpekliyken şimdiki, geçmiş, köpekliyken geçmiş]; ilki müziksiz, ikincisi müzikli.
  // Mutfağın cümlesi yok: kamerası henüz buna yetecek kadar güvenilir değil.
  var CO = KIM + ' çalışma odasında, bilgisayar başındaydı', ODA = {
    co: [[KIM + ' çalışma odasında, bilgisayar başında.', KIM + ' çalışma odasında, bilgisayar başında' + YAN, CO + '.', CO + YANDI],
      [KIM + ' çalışma odasında, müzik eşliğinde çalışıyor.', KIM + ' çalışma odasında, müzik eşliğinde çalışıyor' + YAN, CO + '.', CO + YANDI]],
    sa: [[KIM + ' salonda.', KIM + ' salonda' + YAN, KIM + ' salondaydı.', KIM + ' salondaydı' + YANDI],
      [KIM + ' salonda, müzik dinliyor.', KIM + ' salonda, müzik dinliyor' + YAN, 'Salonda müzik çaldı; ' + KIM + ' oradaydı.', 'Salonda müzik çaldı; ' + KIM + ' ve köpekler oradaydı.']]
  };
  var GECMIS = {};
  Object.keys(SOZ).forEach(function (k) { GECMIS[SOZ[k][0]] = SOZ[k][1] || SOZ[k][0]; });
  Object.keys(ODA).forEach(function (k) { ODA[k].forEach(function (x) { GECMIS[x[0]] = x[2]; GECMIS[x[1]] = x[3]; }); });
  function gecmis(c) { return GECMIS[c] || c; }
  function odaSoz(h, muzik) { var k = h.kisi.oda.k; return ODA[k][muzik ? 1 : 0][h.kopek[k] ? 1 : 0]; }
  // Evin o anki cümlesi; ölçüm 15 dakikadan eskiyse null. Ev, bildiği en belirli şeyi söyler; genel cümle yalnızca daha belirlisi yoksa kurulur.
  function cumle(o, simdi) {
    simdi = simdi || Date.now();
    var ts = tatilSoz(simdi); if (ts) return ts;
    if (temizlikte(simdi)) return TEMIZLIK_SOZ;
    var s = (o && o.simdi) || {}, alindi = zmn(o && o.alindi);
    if (alindi === null || simdi - alindi > AYAR.eskiDk * DK) return null;
    var bas = gunBasi(simdi), aksam = gunBatimi(bas + 12 * SA);
    var hepsi = ((o && o.satirlar) || []).map(function (x) { return { z: zmn(x.z), m: sayi(x.m), p: sayi(x.p), pj: sayi(x.pj), tv: sayi(x.tv), ku: sayi(x.ku), ky: sayi(x.ky), sa: sayi(x.sa), mu: sayi(x.mu), co: sayi(x.co), sa_y: sayi(x.sa_y), mu_y: sayi(x.mu_y), co_y: sayi(x.co_y) }; }).filter(function (x) { return x.z !== null; }).sort(function (a, b) { return a.z - b.z; });
    s = EvinHali.takiliCihaz(hepsi, s, simdi);
    // Cihazların ham okuması değil, süren hâli konuşur: bir an açılıp kapanan şey cümleyi değiştirmez.
    var surer = function (k, sr) { return !!EvinHali.suren(hepsi, function (q) { return q[k] === null ? null : q[k] > 0; }, simdi, sr); };
    var muzik = surer('m', SURE.muzik), sinema = surer('pj', SURE.film), h = EvinHali.hal(hepsi, { muzik: muzik ? 'caliyor' : 'durdu', projektor: sinema ? 'acik' : 'kapali' }, simdi), kapi = EvinHali.partiler(o.bahce, bas, simdi), oda = h.kisi && h.kisi.oda.k, sa = new Date(simdi + TZ).getUTCHours(), gunduz = sa >= 7 && sa < 21;
    if (kapiAcik(kapi, simdi)) return SOZ.serbest[0];
    if (oda === 'co') return odaSoz(h, muzik);
    // Şömine yalnızca salondaki NFC etiketi okutulunca söylenir (14 Aralık 2026): kamera ateşi görmez.
    if (oda === 'sa' && s.somine === 'yaniyor') return SOZ[muzik ? 'sominem' : 'somine'][0];
    if (h.yukarida && surer('ky', SURE.film)) return SOZ.uyku[0];
    if (h.yukarida && surer('tv', SURE.film)) return SOZ.film[0];
    if (h.yukarida && surer('ku', SURE.film)) return SOZ.ust[0];
    if (sinema) return SOZ.sinema[0];
    if (kapi.some(function (d) { return simdi - d.son < SURE.bahce.biter * DK; })) return SOZ.parti[0];
    // Gece yarısından 07.00'ye kadar "Akşam oldu" denmez (26 Aralık 2026, Mehmet kartta seçti).
    if (simdi >= aksam && h.yukarida) return sa < 7 || hepsi.some(function (q) { return q.z >= aksam && (q.tv === 1 || q.ku === 1 || q.ky === 1); }) ? SOZ.uyku[0] : SOZ.aksam[0];
    // 21.00–07.00 arasında ev uyur ve kameralar yanılabilir: o saatlerde salon yalnızca müzik çalıyorsa söylenir (27–29 Aralık kayıtları).
    if (ODA[oda] && (gunduz || muzik)) return odaSoz(h, muzik);
    if (surer('p', SURE.hava)) return SOZ.hava[0];
    if (muzik) return SOZ.muzik[0];
    if (sesDonemleri(o.ses, hepsi, bas, simdi).some(function (d) { return simdi - d.son <= SURE.hareket.biter * DK; })) return SOZ.hareket[0];
    var muz = muzikDonemleri(hepsi.filter(function (q) { return q.z > bas && q.z <= simdi; })), sonM = muz.length ? muz[muz.length - 1] : null;
    return sonM && simdi - sonM.son > SURE.sessiz.baslar * DK ? SOZ.sessiz[0] : SOZ.sakin[0];
  }
  // Evin günü: bugün 07.00'den bu yana üstte yazmış cümleler, sırasıyla. Her satırın anı için cümle yeniden kurulur;
  // SURE.gunluk'ten kısa süren hâller ve "sakin/sessiz" dolgu cümleleri akışa girmez. Dönen: [{ z, c }] (eskiden yeniye).
  var DOLGU = { 'Evde gün sakin ilerliyor.': 1, 'Evde sessiz saat.': 1 };
  function akis(o, simdi, bas) {
    simdi = simdi || Date.now();
    if (bas == null) bas = gunBasi(simdi);
    var ac = function (v) { return v === 1 ? 'acik' : 'kapali'; };
    var r = ((o && o.satirlar) || []).map(function (x) { return { x: x, z: zmn(x.z) }; }).filter(function (q) { return q.z !== null && q.z > bas && q.z <= simdi && !tatilde(q.z) && !temizlikte(q.z); }).sort(function (a, b) { return a.z - b.z; });
    var d = [];
    r.forEach(function (q) {
      var x = q.x, c = cumle({ alindi: x.z, satirlar: o.satirlar, bahce: o.bahce, ses: o.ses, simdi: { muzik: x.m === 1 ? 'caliyor' : 'durdu', pencere: x.p > 0 ? 'acik' : 'kapali', projektor: ac(x.pj), tv_ust: ac(x.tv), klima_ust: ac(x.ku), klima_yatak: ac(x.ky) } }, q.z);
      var son = d[d.length - 1];
      if (son && son.c === c) son.son = q.z; else d.push({ z: q.z, son: q.z, c: c });
    });
    var a = [];
    d.forEach(function (k) {
      if (!k.c || DOLGU[k.c] || k.son - k.z < SURE.gunluk.baslar * DK) return;
      if (a.length && a[a.length - 1].c === k.c) return;
      a.push({ z: k.z, c: k.c });
    });
    return a;
  }
  window.EvHal = { cumle: cumle, akis: akis, gecmis: gecmis, tatil: tatil, tatilSoz: tatilSoz, kalanYazi: kalanYazi, temizlik: temizlikte, temizlikSoz: TEMIZLIK_SOZ, takiliCihaz: EvinHali.takiliCihaz, sesBelirgin: sesBelirgin };
  // Bant ve noktalar: site.js bantı kurar, bu dosya evden gelen cümleyi yazar. Sayfa açık kaldıkça dakikada bir tazelenir.
  function bant() {
    fetch(KAYNAK + '/ozet', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (o) {
      var c = cumle(o);
      document.querySelectorAll('.ev-nokta').forEach(function (n) { n.classList.toggle('eski', !c); });
      document.querySelectorAll('.ev-bant').forEach(function (b) { b.classList.toggle('eski', !c); var y = b.querySelector('.ev-cumle'); if (y && c) y.textContent = c; });
    }).catch(function () { document.querySelectorAll('.ev-nokta, .ev-bant').forEach(function (n) { n.classList.add('eski'); }); });
  }
  if (!window.EvHalTest) {
    bant();
    setInterval(function () { if (!document.hidden) bant(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) bant(); });
  }
})();
