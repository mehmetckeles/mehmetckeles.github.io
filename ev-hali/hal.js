/* Ev hâli: sitenin her sayfasındaki canlı bant için evin o anki cümlesi.
   Cümle, Evin saati sayfasının açılış cümlesiyle aynı öncelik sırasıyla seçilir (ev-hali/index.html → lede);
   şerit ile saat her zaman aynı şeyi söyler. Biri değişirse öteki de değişmeli. */
(function () {
  'use strict';
  var KAYNAK = 'https://evhali.cihatk.workers.dev';
  var TZ = 3 * 3600000, DK = 60000, SA = 3600000;
  var zmn = function (v) { var t = Date.parse(v); return isFinite(t) ? t : null; };
  var sayi = function (v) { return typeof v === 'number' && isFinite(v) ? v : null; };
  function gunBatimi(t) {
    var gun = Math.floor((t + TZ) / 86400000) + 2440588 - 2451545 + .0008, lw = 29.12, fi = 40.99 * Math.PI / 180;
    var J = gun - lw / 360, M = (357.5291 + .98560028 * J) % 360, Mr = M * Math.PI / 180;
    var C = 1.9148 * Math.sin(Mr) + .02 * Math.sin(2 * Mr) + .0003 * Math.sin(3 * Mr), L = ((M + C + 180 + 102.9372) % 360) * Math.PI / 180;
    var Jt = 2451545 + J + .0053 * Math.sin(Mr) - .0069 * Math.sin(2 * L), d = Math.asin(Math.sin(L) * Math.sin(23.44 * Math.PI / 180));
    var w = Math.acos((Math.sin(-.833 * Math.PI / 180) - Math.sin(fi) * Math.sin(d)) / (Math.cos(fi) * Math.cos(d)));
    return (Jt + w / (2 * Math.PI) - 2440587.5) * 86400000;
  }
  function gunBasi(t) { var d = new Date(t + TZ); d.setUTCHours(7, 0, 0, 0); var b = d.getTime() - TZ; return b > t ? b - 24 * SA : b; }
  // Tatil günleri (Mehmet ve evdeki köpekler evde değil). Bu aralıkta: kamerada görülen kişi Cihat sayılmaz,
  // çalışma odası cümlesi susar; üst kat TV ve klima okumaları (16 Aralık'ta TV takılı 'açık' okunuyordu) cümle kurmaz.
  // Tatil boyunca bant ve sayfa tatili, tarihleri ve dönüşe kalan süreyi söyler (16 Aralık 2026, Mehmet: "Tarih ve dönüş saati yazsın").
  // Liste yalnızca burada durur; sayfa (ev-hali/index.html) EvHal.tatil ile okur. bas: çıkış, son: dönüş.
  // kim: tatile birlikte gidilen köpek (Mehmet'in isteği: "Cedric'le tatildeyiz"); açılışta yüzüyle görünür.
  var TATIL = [{ bas: '2026-12-17T10:00:00+03:00', son: '2026-12-20T15:00:00+03:00', kim: 'Cedric' }];
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function tatil(t) {
    for (var i = 0; i < TATIL.length; i++) { var b = Date.parse(TATIL[i].bas), s = Date.parse(TATIL[i].son); if (t >= b && t < s) return { bas: b, son: s, kim: TATIL[i].kim || '' }; }
    return null;
  }
  function tatilde(t) { return !!tatil(t); }
  // Temizlik günü (21 Aralık 2026, Mehmet: "Bugün evde komple temizlik var."). O gün kapı sık açılır, kameralar temizlik yapanları görür,
  // ses yükselir: bant ve açılış tek cümle söyler, kapı ve ses dönemleri bahçe partisi ya da hareket sayılmaz, Evin günü o saatlerden cümle kurmaz.
  // Gün bitince kendiliğinden kalkar; liste yalnızca burada durur, sayfa EvHal.temizlik ile okur. Ev Ekranı'nda aynı tarihler ekran/ev/index.html → TEMIZLIK.
  var TEMIZLIK = [{ bas: '2026-12-21T07:00:00+03:00', son: '2026-12-22T00:00:00+03:00' }];
  var TEMIZLIK_SOZ = 'Bugün evde genel temizlik var.';
  function temizlikte(t) { return TEMIZLIK.some(function (x) { return t >= Date.parse(x.bas) && t < Date.parse(x.son); }); }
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
    return donem.filter(function (d) { return d.son - d.bas >= 4 * DK; });
  }
  function bahceDonemleri(olaylar, bas, son) {
    var o = (olaylar || []).map(function (x) { return [zmn(x.z), x.s]; }).filter(function (x) { return x[0] !== null; }).sort(function (a, b) { return a[0] - b[0]; });
    var acik = [], b = null;
    o.forEach(function (x) { if (x[1] === 1 && b === null) b = x[0]; else if (x[1] === 0 && b !== null) { acik.push([b, x[0]]); b = null; } });
    if (b !== null) acik.push([b, Math.max(b + 2 * DK, Math.min(son, Date.now()))]);
    var p = []; acik.filter(function (a) { return a[1] > bas && a[0] <= son; }).forEach(function (a) { var d = p[p.length - 1]; if (d && a[0] - d.son <= 5 * DK) d.son = Math.max(d.son, a[1]); else p.push({ bas: a[0], son: a[1] }); });
    return p;
  }
  // Alt kat kameraları (salon, mutfak, çalışma odası) son 20 dakikada kişi ya da köpek gördüyse ev alt kattadır.
  // Kamera, cihaz okumasının (TV, klima) önüne geçer: 16 Aralık 2026 sabahı üst kat TV'si kapalıyken açık okundu ve sayfa "film saati" dedi.
  // Takılı kalmış bir kamera (son bir saatte hep aynı, sıfırdan büyük değer) sayılmaz. Aynı kural sayfada ve hal.js'te var.
  function altKatta(hepsi, simdi) {
    var d = hepsi.filter(function (q) { return q.z > simdi - 60 * DK && q.z <= simdi && q.sa !== null; });
    function takili(k) { var a = d.filter(function (q) { return q[k] !== null; }); return a.length >= 10 && a[0][k] > 0 && a.every(function (q) { return q[k] === a[0][k]; }); }
    var odalar = ['sa', 'mu', 'co'].filter(function (k) { return !takili(k); });
    return d.filter(function (q) { return q.z > simdi - 20 * DK && odalar.some(function (k) { return q[k] > 0; }); }).length >= 2;
  }
  // Ev yukarıda mı? "Üst katta…", "Ev uykuya geçti." ve "Akşam oldu, köpekler üst katta." alt katın boş görünmesine dayanır.
  // Boş görünmek, boş olduğunu bilmek değildir (26 Aralık 2026, kayıtlı günlerle deneme): şu durumlarda yukarı cümlesi kurulmaz, sıradaki kural konuşur.
  // 1) Alt katta müzik çalıyor ya da projektör açık. 2) Üç oda kamerası da takılı: kameralar boş değil, bilmiyor.
  // 3) Son 20 dakikada takılı olmayan bir kamera tek kez bile birini gördü. 21.00–07.00 arasında tek okuma yetmez (ev o saatte
  //    yukarıdadır; tek bir kamera okuması cümleyi bozmasın), altKatta'nın iki okuması aranır. Kameradan hiç veri gelmiyorsa eski kural sürer.
  // 4) Salon kamerası son dört saat içinde başlayıp hiç değişmeden hem kişiyi hem köpeği (3) görüyor: bu takılma değil, orada oturan insandır
  //    (26 Aralık 2026 22.30: iki saattir salonda maç izlenirken "köpekler üst katta" yazdı). Kayıtlı günlerde gece boyu takılan salon okumaları
  //    hep yalnız kişi (1) ya da yalnız köpek (2) idi; ikisini birlikte gösteren en uzun salon okuması 2,2 saat sürdü. Mutfak kamerası
  //    ise bir gece boyunca 3'te takıldı; bu yüzden kural yalnızca salon için.
  // Sayfa da bu işlevi kullanır (EvHal.yukarida).
  var OTURMA_SA = 4;
  function oturuluyor(hepsi, simdi) {
    var a = hepsi.filter(function (q) { return q.z <= simdi && q.sa !== null; }), i = a.length - 1;
    if (i < 0 || a[i].sa !== 3 || a[i].z <= simdi - 15 * DK) return false;
    while (i > 0 && a[i - 1].sa === 3) i--;
    return simdi - a[i].z < OTURMA_SA * SA;
  }
  function yukarida(hepsi, simdi, s) {
    if (altKatta(hepsi, simdi) || oturuluyor(hepsi, simdi) || (s && (s.muzik === 'caliyor' || s.projektor === 'acik'))) return false;
    var d = hepsi.filter(function (q) { return q.z > simdi - 60 * DK && q.z <= simdi && q.sa !== null; });
    if (!d.length) return true;
    var odalar = ['sa', 'mu', 'co'].filter(function (k) { var a = d.filter(function (q) { return q[k] !== null; }); return !(a.length >= 10 && a[0][k] > 0 && a.every(function (q) { return q[k] === a[0][k]; })); });
    if (!odalar.length) return false;
    var sa = new Date(simdi + TZ).getUTCHours(); if (sa >= 21 || sa < 7) return true;
    return !d.some(function (q) { return q.z > simdi - 20 * DK && odalar.some(function (k) { return q[k] > 0; }); });
  }
  // Takılı cihaz okuması: üst kat TV'si ya da kliması 7 saat ve daha uzun süre hiç kapanmadan 'açık' geliyorsa okuma takılmıştır, yok sayılır
  // (15 Aralık 2026 18.05'ten beri ikisi de kapalıyken 'açık' geliyordu; sayfa her sabah "film saati" dedi). Yatak odası kliması bütün gece
  // gerçekten çalışabildiği için dışarıda. Okuma evde düzelip 'kapalı' gelince kendiliğinden yeniden kullanılır.
  // Satırlardaki takılı değerleri null yapar, simdi anı takılı döneme düşüyorsa s'yi düzeltip döndürür. Sayfa EvHal.takiliCihaz ile kullanır.
  // Sınır 26 Aralık 2026'da 12 saatten 7'ye indi: kayıtlı günlerde gerçek film akşamları en çok 5,8 saat sürdü,
  // takılan okuma ise ilk 12 saat boyunca "film saati" dedirtiyordu.
  var TAKILI_SA = 7;
  function takiliCihaz(hepsi, s, simdi) {
    var y = {};
    [['tv', 'tv_ust'], ['ku', 'klima_ust']].forEach(function (c) {
      var k = c[0], d = [];
      function bitir() {
        if (d.length && d[d.length - 1].z - d[0].z >= TAKILI_SA * SA) {
          if (d[0].z <= simdi && d[d.length - 1].z >= simdi - 15 * DK) y[c[1]] = null;
          d.forEach(function (q) { q[k] = null; });
        }
        d = [];
      }
      hepsi.forEach(function (q) { if (q[k] === 1) d.push(q); else if (q[k] === 0) bitir(); });
      bitir();
    });
    return Object.assign({}, s, y);
  }
  // "köpekler de yanında": son 45 dakikada en az iki okumada köpek görülmüş ve sonuncusu en çok 20 dakika önce olmalı. Cümlenin ikinci yarısı da
  // şimdiki zamanda (26 Aralık 2026; önceden köpek odadan çıktıktan sonra 40 dakikaya kadar sürüyordu). Sayfa da kullanır (EvHal.yanindaKopek).
  function yanindaKopek(w, k, simdi) {
    var a = w.filter(function (q) { return q[k] >= 2; });
    return a.length >= 2 && a[a.length - 1].z > simdi - 20 * DK;
  }
  // Cihat bilgisayar başında mı? Cümle, çalışma odasında 15 dakika geçirince kurulur (30 Aralık 2026, Mehmet: "PC başında 15 dakika vakit geçirirsem bu yazsın").
  // O gün 16.20'de cümle, odada yatan köpeğin okumaları ile kişinin tek bir okumasından kurulmuştu; artık yalnız kişi okumaları sayılır.
  // Oturuş: birbirini izleyen kişi okumaları; ilki ile sonuncusu arasında en az 15 dakika olmalı. Kamera masada kıpırdamadan oturanı kaçırabildiği için
  // araya giren yalnız köpek (2) okumaları 15 dakikaya, tek bir boş (0) okuma 10 dakikaya kadar oturuşu bölmez; o arada mutfakta ya da
  // salonda kişi görüldüyse böler. En son ölçümde oda boşsa cümle hemen susar (25 Aralık 2026 14.55).
  // Salon kamerası takılıysa (saSay false) sayılmaz; takılı değilse ve oturuş boyunca salonda kişi en az o kadar sık görüldüyse salon kuralları konuşur.
  // Sayfa da kullanır (EvHal.masada).
  var MASA_DK = 15;
  function masada(hepsi, saSay, simdi) {
    var a = hepsi.filter(function (q) { return q.z > simdi - 120 * DK && q.z <= simdi && q.co !== null; }), i = a.length - 1;
    var kisi = function (v) { return v === 1 || v === 3; }, baska = function (q) { return kisi(q.mu) || (saSay && kisi(q.sa)); };
    if (i < 0 || a[i].co === 0) return false;
    // j: son bakılan kişi okuması (ya da şimdi); k'ye kadar olan ara oturuşu bölüyor mu
    function surer(k, sonZ, ara) {
      return !ara.some(baska) && sonZ - a[k].z <= (ara.some(function (q) { return q.co === 0; }) ? 10 : 15) * DK + 30000;
    }
    var son = i; while (son >= 0 && !kisi(a[son].co)) son--;
    if (son < 0 || (son < i && !(a[son].z > simdi - 15 * DK && surer(son, simdi, a.slice(son + 1))))) return false;
    var ilk = son;
    for (var k = son - 1; k >= 0; k--) {
      if (!kisi(a[k].co)) continue;
      if (ilk - k > 1 && !surer(k, a[ilk].z, a.slice(k + 1, ilk))) break;
      if (a[ilk].z - a[k].z > 15 * DK + 30000) break;
      ilk = k;
    }
    if (a[son].z - a[ilk].z < MASA_DK * DK - 30000) return false;
    var o = a.slice(ilk, son + 1), co = o.filter(function (q) { return kisi(q.co); }).length, sa = saSay ? o.filter(function (q) { return kisi(q.sa); }).length : 0;
    return co > sa;
  }
  function odaHali(hepsi, simdi, muzik, s) {
    // Üst kattaki televizyon açık görünüyorsa ve alt kat kameraları kimseyi görmüyorsa ev yukarıdadır.
    if (s && s.tv_ust === 'acik' && !altKatta(hepsi, simdi)) return null;
    var w = hepsi.filter(function (q) { return q.z > simdi - 45 * DK && q.z <= simdi; });
    // Kamera işaretleri donmuşsa (son bir saatte üç oda da hiç değişmediyse) cümle kurulmaz: gerçek kullanımda algı hep kıpırdar
    var d = hepsi.filter(function (q) { return q.z > simdi - 60 * DK && q.z <= simdi && q.sa !== null; });
    if (d.length >= 10 && d.every(function (q) { return q.sa === d[0].sa && q.mu === d[0].mu && q.co === d[0].co; })) return null;
    // Tek bir odanın işareti takılı kalmışsa (son bir saatte hep aynı değer) o oda sayılmaz: gerçek kullanımda algı kıpırdar.
    function takili(k) { var a = d.filter(function (q) { return q[k] !== null; }); return a.length >= 10 && a[0][k] > 0 && a.every(function (q) { return q[k] === a[0][k]; }); }
    function oda(k) {
      if (takili(k)) return 0;
      var a = w.filter(function (q) { return q[k] > 0; });
      if (a.length < 5) return 0;
      if (!a.some(function (q) { return q.z > simdi - 15 * DK; }) || !a.some(function (q) { return q.z <= simdi - 30 * DK; })) return 0;
      return a.length;
    }
    if (!(s && s.tatil) && !takili('co') && masada(hepsi, !takili('sa'), simdi)) { // tatilde çalışma odasındaki kişi Cihat değil
      var kopek = yanindaKopek(w, 'co', simdi);
      return (muzik ? 'Cihat çalışma odasında, müzik eşliğinde çalışıyor' : 'Cihat çalışma odasında, bilgisayar başında') + (kopek ? '; köpekler de yanında.' : '.');
    }
    var sa = oda('sa'), co = oda('co');
    // Şömine cümlesi yalnızca salondaki NFC etiketi okutulunca söylenir (14 Aralık 2026 kararı): kamera ateşi görmez, salonda oturmak şömine demek değil.
    // Etiket evden 'somine: yaniyor' olarak gelene kadar bu cümle hiç kurulmaz; salon için ölçüme dayalı yeni cümle Mehmet'in onayını bekliyor.
    if (sa && sa >= co && w.filter(function (q) { return q.sa === 1 || q.sa === 3; }).length >= 3) {
      if (!(s && s.somine === 'yaniyor')) return null; // salonda biri var ama etiket yok: çalışma odası cümlesine de düşmez, sıradaki kurallar konuşur
      return muzik ? 'Salonda şömine yanıyor, müzik çalıyor; ateş başı vakti.' : 'Salonda şömine yanıyor; ateş başı vakti.';
    }
    return null;
  }
  // Salonda müzik: Cihat salonda otururken müzik çalıyorsa cümle havalandırmanın ve "Evde müzik çalıyor."un önüne geçer
  // (25 Aralık 2026 18.38: üç saattir şömine başında müzik dinlerken sayfa, açık pencereye bakıp "havalandırılıyor" diyordu).
  // Kamera ateşi görmez; cümle şömine demez, yalnızca ölçüleni söyler. Salon kamerası döndüğü için tek boş okuma yetmez:
  // son 45 dakikada en az 5 okumada ve son 10 dakikada en az bir kez salonda kişi görülmüş olmalı.
  // Sayfa da bu işlevi kullanır (EvHal.salonHali).
  function salonHali(hepsi, simdi, s) {
    if (!s || s.muzik !== 'caliyor' || s.tatil) return null;
    var d = hepsi.filter(function (q) { return q.z > simdi - 60 * DK && q.z <= simdi && q.sa !== null; });
    if (d.length >= 10 && d.every(function (q) { return q.sa === d[0].sa; })) return null; // takılı kalmış kamera sayılmaz
    var w = d.filter(function (q) { return q.z > simdi - 45 * DK; });
    var kisi = w.filter(function (q) { return q.sa === 1 || q.sa === 3; });
    if (kisi.length < 5 || kisi[0].z > simdi - 30 * DK || kisi[kisi.length - 1].z <= simdi - 10 * DK) return null;
    return 'Cihat salonda, müzik dinliyor' + (yanindaKopek(w, 'sa', simdi) ? '; köpekler de yanında.' : '.');
  }
  // Evin o anki cümlesi; ölçüm 15 dakikadan eskiyse null
  // Kapı uzun süredir (20 dk+) açıksa bu bir parti değil, serbest dolaşımdır. Aynı kural sayfada ve hal.js'te var.
  function kapiAcik(donemler, simdi) { return (donemler || []).some(function (d) { return d.bas <= simdi - 20 * DK && d.son >= simdi - 3 * DK; }); }
  function kapiCumle(oda) { return 'Bahçe partisi! Köpekler bahçeyle ev arasında serbest dolaşıyor.'; }
  function cumle(o, simdi) {
    simdi = simdi || Date.now();
    var ts = tatilSoz(simdi); if (ts) return ts;
    if (temizlikte(simdi)) return TEMIZLIK_SOZ;
    var s = (o && o.simdi) || {}, alindi = zmn(o && o.alindi);
    if (tatilde(simdi)) s = Object.assign({}, s, { tatil: 1, tv_ust: 'kapali', klima_ust: 'kapali', klima_yatak: 'kapali' });
    if (alindi === null || simdi - alindi > 15 * DK) return null;
    var bas = gunBasi(simdi), aksam = gunBatimi(bas + 12 * SA);
    var hepsi = ((o && o.satirlar) || []).map(function (x) { return { z: zmn(x.z), m: sayi(x.m), p: sayi(x.p), pj: sayi(x.pj), tv: sayi(x.tv), ku: sayi(x.ku), ky: sayi(x.ky), sa: sayi(x.sa), mu: sayi(x.mu), co: sayi(x.co) }; }).filter(function (x) { return x.z !== null; }).sort(function (a, b) { return a.z - b.z; });
    s = takiliCihaz(hepsi, s, simdi);
    var r = hepsi.filter(function (q) { return q.z > bas && q.z <= simdi; });
    var muz = muzikDonemleri(r), sonM = muz.length ? muz[muz.length - 1] : null;
    var oh = odaHali(hepsi, simdi, s.muzik === 'caliyor', s);
    if (kapiAcik(bahceDonemleri(o.bahce, bas, simdi), simdi)) return kapiCumle(oh);
    if (oh) return oh;
    var yuk = yukarida(hepsi, simdi, s);
    if (yuk && s.klima_yatak === 'acik') return 'Ev uykuya geçti.';
    if (yuk && s.tv_ust === 'acik') return 'Üst katta film saati; köpekler de orada.';
    if (yuk && s.klima_ust === 'acik') return 'Ev üst katta toplandı.';
    if (s.projektor === 'acik') return 'Alt katta sinema saati.';
    if (bahceDonemleri(o.bahce, bas, simdi).some(function (d) { return simdi - d.son <= 10 * DK; })) return 'Bahçe partisi zamanı.';
    // Gece yarısından 07.00'ye kadar "Akşam oldu" eskimiş kalıyordu; o saatlerde "Ev uykuya geçti." (26 Aralık 2026, Mehmet kartta seçti). Aynı kural sayfada.
    if (simdi >= aksam && yuk && !s.tatil) return new Date(simdi + TZ).getUTCHours() < 7 || hepsi.some(function (q) { return q.z >= aksam && (q.tv === 1 || q.ku === 1 || q.ky === 1); }) ? 'Ev uykuya geçti.' : 'Akşam oldu, köpekler üst katta.';
    var sh = salonHali(hepsi, simdi, s); if (sh) return sh;
    if (s.pencere === 'acik') return 'Ev şu an havalandırılıyor.';
    if (s.muzik === 'caliyor') return 'Evde müzik çalıyor.';
    if (sesDonemleri(o.ses, hepsi, bas, simdi).some(function (d) { return simdi - d.son <= 5 * DK; })) return 'Ev şu an hareketli.';
    return sonM && simdi - sonM.son > 30 * DK ? 'Evde sessiz saat.' : 'Evde gün sakin ilerliyor.';
  }
  // Evin günü: bugün 07.00'den bu yana üstte yazmış cümleler, sırasıyla. Her satırın anı için cümle yeniden kurulur;
  // 15 dakikadan kısa süren hâller ve "sakin/sessiz" dolgu cümleleri akışa girmez. Dönen: [{ z, c }] (eskiden yeniye).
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
      if (!k.c || DOLGU[k.c] || k.son - k.z < 15 * DK) return;
      if (a.length && a[a.length - 1].c === k.c) return;
      a.push({ z: k.z, c: k.c });
    });
    return a;
  }
  window.EvHal = { cumle: cumle, akis: akis, tatil: tatil, tatilSoz: tatilSoz, kalanYazi: kalanYazi, temizlik: temizlikte, temizlikSoz: TEMIZLIK_SOZ, takiliCihaz: takiliCihaz, salonHali: salonHali, sesBelirgin: sesBelirgin, yukarida: yukarida, yanindaKopek: yanindaKopek, masada: masada };
  // Bant ve noktalar: site.js bantı kurar, bu dosya evden gelen cümleyi yazar
  if (!window.EvHalTest) fetch(KAYNAK + '/ozet', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (o) {
    var c = cumle(o);
    document.querySelectorAll('.ev-nokta').forEach(function (n) { n.classList.toggle('eski', !c); });
    document.querySelectorAll('.ev-bant').forEach(function (b) { b.classList.toggle('eski', !c); var y = b.querySelector('.ev-cumle'); if (y && c) y.textContent = c; });
  }).catch(function () { document.querySelectorAll('.ev-nokta, .ev-bant').forEach(function (n) { n.classList.add('eski'); }); });
})();
