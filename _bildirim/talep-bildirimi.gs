/*
 * Site talepleri · anında bildirim
 * "Site talepleri · mehmetcihatkeles.com" tablosuna bağlı Apps Script.
 * Formdan yeni bir talep düştüğünde Mehmet'e e-posta gönderir: kişinin adı,
 * köpeği, tarihleri ve hazır mesajla açılan "WhatsApp'ta yanıtla" düğmesi.
 *
 * Ayrıca "Site talepleri" takviminde anında bir hatırlatma açar (telefon öter; ertesi gece silinir) ve
 * tek dokunuşla günleri "Misafirler" takvimine yazan "Takvime işle" bağlantısı verir.
 *
 * Kurulum: Uzantılar → Apps Script → bu dosyayı yapıştır → kur() çalıştır →
 *   Dağıt → Yeni dağıtım → Web uygulaması (Çalıştıran: ben, Erişim: yalnızca ben).
 * Deneme: sonTalebiGonder() tablodaki son talep için bildirimi yeniden yollar.
 */

var AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];

var KADIN = ('ayşe fatma emine hatice zeynep elif merve büşra esra özge özlem gamze gizem derya ebru ece eda ela elçin '+
  'esin ezgi gül gülay gülşen hande hülya ipek irem kübra leyla melek melike meltem merve nazlı neslihan nihan nil nilay '+
  'nilüfer nur nuray nurcan pelin pınar rabia seda selin selma serap sevgi sevil sevim sibel sinem şeyma şule tuba tuğba '+
  'tülay yasemin yeşim zehra zerrin aslı aysun aylin aynur bahar banu başak berna betül beyza burcu canan cansu ceren cemre '+
  'damla defne dilek dilara didem duygu dilan ecem elvan emel esma feride figen filiz funda gonca gökçe hilal ilknur ilayda '+
  'işıl kader lale mine mehtap müge naz nazan nermin nesrin oya özden reyhan rukiye sema semra serpil sevda songül şebnem '+
  'şirin tuğçe türkan yağmur yıldız zuhal açelya aleyna arzu asena aybike aysel azra bengü berrak buse cennet çiğdem '+
  'ece elanur fadime feyza gülsüm hacer hale havva jale kevser lerzan mediha nalan necla nergis nevin perihan saadet sanem '+
  'selda serra simge sude şenay tijen ümran yeliz zübeyde melis melisa beril bilge ayten aynur ayşegül ebrar ilknur gülsen').split(' ');

var ERKEK = ('ahmet mehmet mustafa ali hüseyin hasan ibrahim ismail osman yusuf murat ömer ramazan halil süleyman abdullah '+
  'mahmut recep salih fatih kadir emre burak serkan kemal cem can onur tolga volkan erkan erdem ercan erhan ozan oğuz orhan '+
  'okan hakan kaan kerem koray kubilay levent metin mert mesut necati nihat nuri orçun serdar sinan tuncay tarık tamer '+
  'taner tayfun uğur ufuk yavuz yasin yiğit yunus zafer bülent cengiz cihan cihat çağlar çağatay doğan engin enes eren '+
  'ertuğrul faruk ferhat furkan gökhan güven harun ilker ilhan kenan kürşat batuhan baran barış berk berkay bora caner '+
  'emir emirhan erol ersin göktuğ görkem hamza hikmet ilyas kamil kazım koray mehmetcan muhammed musa nazım oktay özgür '+
  'rıza sami sedat selim semih sercan şahin şükrü tahsin turgut tuncer turan utku vedat veli yalçın yılmaz zeki adem '+
  'alper arda atakan aydın bekir burhan cüneyt dursun egemen eyüp ferdi gürkan hilmi ihsan irfan kutay mithat nedim '+
  'necip nevzat oğuzhan önder rüştü sadık sait sefa selçuk sertaç tufan ümit taylan yasir yener').split(' ');

var TAKVIM_BILDIRIM = 'Site talepleri';
var TAKVIM_MISAFIR = 'Misafirler';
var SUTUN_TAKVIM = 8; // H sütunu: "Takvime işlendi" damgası
// "Takvime işle" web uygulamasının adresi (Dağıt → Dağıtımları yönet). doGet değişirse aynı dağıtıma yeni sürüm verilir.
var WEB_URL = 'https://script.google.com/macros/s/AKfycbzMsFg2F_QOtQ-WPgHzruVZZfko1cSL3pE_WgezOQSErTZiNLHieQbFsgXsG4VsBlm3/exec';

function kur() {
  var ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['talepGeldi', 'temizle'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('talepGeldi').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('temizle').timeBased().everyDays(1).atHour(3).inTimezone('Europe/Istanbul').create();
  takvim(TAKVIM_BILDIRIM, '#d50000');
  takvim(TAKVIM_MISAFIR, '#0b8043');
  anahtar();
  var sayfa = ss.getSheets()[0];
  if (!sayfa.getRange(1, SUTUN_TAKVIM).getValue()) sayfa.getRange(1, SUTUN_TAKVIM).setValue('Takvim');
  konuSekmesi(ss);
}

function talepGeldi(e) {
  var sayfa = e && e.range ? e.range.getSheet() : SpreadsheetApp.getActive().getSheets()[0];
  var satir = e && e.range ? e.range.getRow() : sayfa.getLastRow();
  satiriGonder(sayfa, satir);
}

function sonTalebiGonder() {
  var sayfa = SpreadsheetApp.getActive().getSheets()[0];
  satiriGonder(sayfa, sayfa.getLastRow());
}

function satiriGonder(sayfa, satir) {
  var v = sayfa.getRange(satir, 1, 1, 7).getDisplayValues()[0];
  var t = talepOku(v);
  t.isleLink = isleLinki(t, satir);
  var b = bildirim(t, sayfa.getParent().getUrl());
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(),
    subject: b.konu,
    body: b.duz,
    htmlBody: b.html,
    name: 'Site talepleri'
  });
  hatirlat(t, b);
  if (t.cesit === 'uyum') konuKaydet(sayfa.getParent(), v);
}

/* ---------- köpekle ilgili konu formları: ayrı sekmede, her soru bir sütun ---------- */

var KONU_SEKME = 'Konu formları';
var KONU_SUTUN = [
  ['Geldiği an', null], ['Ad', null], ['Telefon', null], ['Köpek', null],
  ['Ne zamandır sizinle', 'Köpek ne zamandır sizinle'], ['En çok zorlayan', 'En çok zorlayan'],
  ['İşaretlenen konular', 'İşaretlenen konular'], ['Sıklık', 'Sıklık'], ['Şiddet', 'Şiddet'],
  ['İlk ne zaman fark edildi', 'İlk ne zaman fark edildi'], ['Son aylarda gidişat', 'Son aylarda gidişat'],
  ['Sahibini yorması', 'Sahibini yorması'], ['Denenenler', 'Denenenler'], ['Kiminle oluyor', 'Kiminle oluyor'],
  ['Günlük düzeni değiştirebilme', 'Günlük düzeni değiştirebilme'], ['Doldurma süresi (sn)', 'Doldurma süresi'],
  ['Anlattıkları', '#anlatti'], ['Okuma', '#okuma'], ['Telefonda ilk soru', 'Telefonda ilk soru'],
  ['Gösterilen düşünüş', 'Gösterilen düşünüş']
];
var KONU_DEGERLENDIRME = ['Görüşme tarihi', 'Telefonda ne çıktı', 'Form ne kadar yansıttı (0–10)', 'Okuma tuttu mu', 'Köpeği görünce', 'Notlar'];

function konuSekmesi(ss) {
  var sh = ss.getSheetByName(KONU_SEKME);
  if (!sh) {
    sh = ss.insertSheet(KONU_SEKME);
    var bas = KONU_SUTUN.map(function (k) { return k[0]; }).concat(KONU_DEGERLENDIRME);
    sh.getRange(1, 1, 1, bas.length).setValues([bas]).setFontWeight('bold');
    sh.getRange(1, KONU_SUTUN.length + 1, 1, KONU_DEGERLENDIRME.length).setBackground('#fff8c4');
    sh.setFrozenRows(1); sh.setFrozenColumns(2);
  }
  return sh;
}

function konuAyikla(v) {
  var metin = String(v[6]), satirlar = metin.split('\n'), d = {}, okuma = [], anlatti = [], bolum = '';
  satirlar.forEach(function (l) {
    if (l === 'OKUMA') { bolum = 'okuma'; return; }
    if (l === 'Anlattıkları:') { bolum = 'anlatti'; return; }
    if (bolum === 'anlatti') { if (/^OKUMA$/.test(l)) { bolum = 'okuma'; return; } if (l !== '' || anlatti.length) anlatti.push(l); return; }
    if (bolum === 'okuma' && /^· /.test(l)) { okuma.push(l.slice(2)); return; }
    var m = l.match(/^([^:(]+?)(?:\s*\([^)]*\))?:\s*(.*)$/);
    if (m) d[m[1].trim()] = m[2].trim();
  });
  d['#okuma'] = okuma.join('\n');
  d['#anlatti'] = anlatti.join('\n').trim();
  return d;
}

function konuKaydet(ss, v) {
  var sh = konuSekmesi(ss), d = konuAyikla(v);
  var son = sh.getLastRow();
  if (son > 1) {
    var var_ = sh.getRange(2, 1, son - 1, 3).getDisplayValues();
    if (var_.some(function (r) { return r[0] === v[0] && r[2] === v[3]; })) return;
  }
  var sayi = function (x) { var m = String(x || '').match(/^(\d+)\/10$/); return m ? +m[1] : (x || ''); };
  var satir = KONU_SUTUN.map(function (k, i) {
    if (i === 0) return v[0]; if (i === 1) return v[2]; if (i === 2) return "'" + v[3]; if (i === 3) return v[4];
    var x = d[k[1]] || ''; if (k[1] === 'Doldurma süresi') x = String(x).replace(/\s*sn$/, '');
    return sayi(x);
  });
  sh.appendRow(satir);
}

/* Bir kez: ana sekmedeki eski konu formlarını yeni sekmeye taşır (tekrar yazmaz). */
function konuFormlariniDoldur() {
  var ss = SpreadsheetApp.getActive(), ana = ss.getSheets()[0];
  var v = ana.getRange(2, 1, Math.max(ana.getLastRow() - 1, 0), 7).getDisplayValues();
  v.forEach(function (r) { if (/^uyum/i.test(r[1])) konuKaydet(ss, r); });
}

/* ---------- takvim ---------- */

function takvim(ad, renk) {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('takvim:' + ad);
  var c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) {
    var bul = CalendarApp.getOwnedCalendarsByName(ad);
    c = bul.length ? bul[0] : CalendarApp.createCalendar(ad, { color: renk, timeZone: 'Europe/Istanbul' });
    p.setProperty('takvim:' + ad, c.getId());
  }
  return c;
}

function anahtar() {
  var p = PropertiesService.getScriptProperties();
  var k = p.getProperty('anahtar');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('anahtar', k); }
  return k;
}

function imza(satir) {
  var b = Utilities.computeHmacSha256Signature(String(satir), anahtar());
  return Utilities.base64EncodeWebSafe(b).slice(0, 16);
}

function isleLinki(t, satir) {
  var gunVar = (t.cesit === 'gunduz' && t.gunler && t.gunler.length) || (t.cesit === 'konaklama' && t.giris && t.cikis);
  if (!gunVar) return '';
  return WEB_URL + '?s=' + satir + '&k=' + imza(satir);
}

/* Talep gelir gelmez: "Site talepleri" takviminde iki dakika sonrasına kısa bir kayıt; telefon takvimin sesiyle uyarır. */
function hatirlat(t, b) {
  var bas = new Date(Date.now() + 2 * 60 * 1000);
  var son = new Date(bas.getTime() + 15 * 60 * 1000);
  // Takvim açıklamada HTML bağlantıyı gösterir: uzun adresler yerine iki kısa, dokunulabilir satır.
  var baglantilar = [t.wa ? '<a href="' + b.link + '">WhatsApp\'ta yanıtla</a>' : 'Telefon okunamadı: ' + esc(t.tel)];
  if (t.isleLink) baglantilar.push('<a href="' + t.isleLink + '">Takvime işle</a>');
  var bilgi = ['Telefon: ' + t.tel, 'Köpek: ' + t.kopek, tarihAdi(t) + ': ' + t.tarihler];
  if (t.ayrinti) bilgi.push(t.ayrinti);
  var acik = esc(b.metin) + '<br><br>' + baglantilar.join('<br>') + '<br><br>' + esc(bilgi.join('\n')).replace(/\n/g, '<br>');
  var ev = takvim(TAKVIM_BILDIRIM, '#d50000').createEvent(b.konu, bas, son, { description: acik });
  ev.removeAllReminders();
  ev.addPopupReminder(0);
}

/* Her gece 03.00 civarı: "Site talepleri" takvimindeki önceki günlerin hatırlatmalarını siler.
   Talebin kendisi e-postada ve tabloda kalır; "Misafirler" takvimine dokunulmaz. */
function temizle() {
  var bugun = new Date(); bugun.setHours(0, 0, 0, 0);
  var bas = new Date(bugun.getTime() - 60 * 24 * 60 * 60 * 1000);
  takvim(TAKVIM_BILDIRIM, '#d50000').getEvents(bas, bugun).forEach(function (ev) {
    if (ev.getEndTime() <= bugun) ev.deleteEvent();
  });
}

function gunTarihi(d) { return new Date(d.y, d.a - 1, d.g); }

/* "Takvime işle" bağlantısı: yalnızca Mehmet'in hesabıyla açılır (web uygulaması, erişim: yalnızca ben). */
function doGet(e) {
  if (e.parameter.gorus) return ucretGorusu(e.parameter);
  if (e.parameter.gelis || e.parameter.alis) return gelisSaati(e.parameter);
  if (e.parameter.misafir) return misafirlerJson();
  if (e.parameter.tanisma) return tanismaGunuJson(String(e.parameter.tanisma));
  if (e.parameter.geceler) return geceSayilariJson(e.parameter);
  if (e.parameter.profil) return profilJson(String(e.parameter.profil));
  var satir = parseInt(e.parameter.s, 10);
  if (!satir || e.parameter.k !== imza(satir)) return sayfaYaz('Bağlantı geçersiz', 'Bu bağlantı tanınmadı.');
  var sayfa = SpreadsheetApp.getActive().getSheets()[0];
  var damga = sayfa.getRange(satir, SUTUN_TAKVIM).getDisplayValue();
  var t = talepOku(sayfa.getRange(satir, 1, 1, 7).getDisplayValues()[0]);
  var kim = (t.kopekAdi || 'Köpek') + ' · ';
  if (damga) return sayfaYaz('Zaten işlenmiş', t.adSoyad + ' talebi daha önce takvime işlenmiş (' + damga + ').');
  var c = takvim(TAKVIM_MISAFIR, '#0b8043');
  var acik = [t.adSoyad, 'Telefon: ' + t.tel, 'Köpek: ' + t.kopek, t.ayrinti].join('\n');
  var yazilan;
  if (t.cesit === 'gunduz' && t.gunler && t.gunler.length) {
    t.gunler.forEach(function (d) { c.createAllDayEvent(kim + 'gündüz · ' + t.adSoyad, gunTarihi(d), { description: acik }); });
    yazilan = liste(t.gunler.map(function (d) { return tarihYaz(d, t.buYil); })) + ' (' + t.gunler.length + ' gün, gündüz misafirliği)';
  } else if (t.cesit === 'konaklama' && t.giris && t.cikis) {
    var bitis = gunTarihi(t.cikis); bitis.setDate(bitis.getDate() + 1);
    c.createAllDayEvent(kim + 'konaklama · ' + t.adSoyad, gunTarihi(t.giris), bitis, { description: acik });
    yazilan = tarihYaz(t.giris, t.buYil) + ' – ' + tarihYaz(t.cikis, t.buYil) + ' (konaklama)';
  } else {
    return sayfaYaz('Tarih yok', 'Bu talepte takvime yazılacak belli bir gün yok.');
  }
  sayfa.getRange(satir, SUTUN_TAKVIM).setValue('Takvime işlendi · ' + Utilities.formatDate(new Date(), 'Europe/Istanbul', 'dd.MM.yyyy HH:mm'));
  return sayfaYaz('Takvime işlendi', t.adSoyad + ' · ' + (t.kopekAdi || '') + '<br>' + esc(yazilan) + '<br><br>"Misafirler" takviminde.');
}

function sayfaYaz(baslik, metin) {
  var html = '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;max-width:460px;margin:12vh auto;padding:0 22px;color:#1a1a1a">' +
    '<h1 style="font-size:26px;margin:0 0 14px">' + esc(baslik) + '</h1>' +
    '<p style="font-size:18px;line-height:1.5;margin:0">' + metin + '</p></div>';
  return HtmlService.createHtmlOutput(html).setTitle(baslik);
}

/* ---------- talebi okuma ---------- */

function kucuk(s) { return String(s).replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase(); }
function buyukBas(s) {
  s = kucuk(s);
  var ilk = s.charAt(0);
  ilk = ilk === 'i' ? 'İ' : (ilk === 'ı' ? 'I' : ilk.toUpperCase());
  return ilk + s.slice(1);
}
function kelimeler(s) { return String(s).trim().split(/\s+/).filter(Boolean).map(buyukBas).join(' '); }

function hitap(adSoyad) {
  var ad = kelimeler(adSoyad).split(' ')[0] || '';
  if (!ad) return 'Merhaba';
  var k = kucuk(ad);
  if (KADIN.indexOf(k) > -1) return 'Merhaba ' + ad + ' Hanım';
  if (ERKEK.indexOf(k) > -1) return 'Merhaba ' + ad + ' Bey';
  return 'Merhaba ' + ad;
}

function kopekAdi(s) {
  var parca = String(s).split(/[,(\/;:\-–]/)[0].trim();
  if (!parca) return '';
  if (/\s(ve|&|ile)\s/i.test(' ' + parca + ' ')) return kelimeler(parca).replace(/ (Ve|İle) /g, function (m) { return kucuk(m); });
  return buyukBas(parca.split(/\s+/)[0]);
}

function tarihCoz(s) {
  var m = String(s).match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  return m ? { g: +m[1], a: +m[2], y: +m[3] } : null;
}
function tarihYaz(d, buYil) {
  return d.g + ' ' + AYLAR[d.a - 1] + (d.y !== buYil ? ' ' + d.y : '');
}
function liste(arr) {
  if (arr.length < 2) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' ve ' + arr[arr.length - 1];
}

function telefon(s) {
  var r = String(s).replace(/\D/g, '');
  if (/^0\d{10}$/.test(r)) r = '9' + r;
  else if (/^5\d{9}$/.test(r)) r = '90' + r;
  return r.length >= 11 ? r : '';
}

function talepOku(v) {
  var t = { zaman: v[0], tur: v[1], adSoyad: kelimeler(v[2]), tel: v[3], kopek: v[4], tarihler: v[5], ayrinti: v[6] };
  var buYil = new Date().getFullYear();
  var ham = String(v[5]);
  t.kopekAdi = kopekAdi(v[4]);
  t.hitap = hitap(v[2]);
  t.wa = telefon(v[3]);
  if (/^uyum/i.test(t.tur)) {
    t.cesit = 'uyum';
    t.konu = ham.replace(/^Konu:\s*/, '');
  } else if (/^bak[ıi]m/i.test(t.tur)) {
    t.cesit = 'bakim';
  } else if (/^tan[ıi]şma/i.test(t.tur)) {
    t.cesit = 'tanisma';
    // "4 Ocak 2027 Pazartesi, saat 11.00"; 29 Aralık 2026'dan önceki taleplerde burada düşünülen konaklama yazıyor
    var gz = ham.match(/^(\d{1,2} \S+) (\d{4}) (\S+), saat (\d{1,2}\.\d{2})$/);
    if (gz) t.gorusme = gz[1] + (+gz[2] === buYil ? '' : ' ' + gz[2]) + ' ' + gz[3] + ', saat ' + gz[4];
  } else if (/^g[üu]nd[üu]z/i.test(ham)) {
    t.cesit = 'gunduz';
    t.gunler = (ham.match(/\d{1,2}\.\d{1,2}\.\d{4}/g) || []).map(tarihCoz);
  } else {
    var iki = ham.split(/→|->/);
    t.cesit = 'konaklama';
    t.giris = tarihCoz(iki[0]);
    t.cikis = iki[1] ? tarihCoz(iki[1]) : null;
  }
  t.buYil = buYil;
  return t;
}

/* ---------- mesaj ---------- */

function whatsappMetni(t) {
  var icin = t.kopekAdi ? t.kopekAdi + ' için ' : '';
  if (t.cesit === 'uyum') {
    return t.hitap + ', ' + (t.kopekAdi ? t.kopekAdi + ' hakkında ' : '') + 'yazdıklarınızı aldım. Okuyup üzerine düşüneceğim, sonra sizi arayacağım.';
  }
  if (t.cesit === 'bakim') {
    return t.hitap + ', ' + icin + 'bakım notlarınızı aldım. Teşekkür ederim.';
  }
  if (t.cesit === 'tanisma') {
    if (t.gorusme) return t.hitap + ', ' + icin + 'tanışma talebinizi aldım. Seçtiğiniz zaman: ' + t.gorusme + '. Kesinleştirmek için sizi arayacağım.';
    return t.hitap + ', ' + icin + 'tanışma talebinizi aldım. Uygun bir günü birlikte belirlemek için sizi arayacağım.';
  }
  if (t.cesit === 'gunduz' && t.gunler && t.gunler.length) {
    var g = t.gunler.map(function (d) { return tarihYaz(d, t.buYil); });
    return t.hitap + ', ' + icin + liste(g) + (g.length > 1 ? ' tarihlerindeki' : ' tarihindeki') +
      ' gündüz misafirliği talebinizi aldım. Görüşmek üzere.';
  }
  if (t.cesit === 'konaklama' && t.giris && t.cikis) {
    return t.hitap + ', ' + icin + tarihYaz(t.giris, t.buYil) + ' – ' + tarihYaz(t.cikis, t.buYil) +
      ' tarihlerindeki konaklama talebinizi aldım. Görüşmek üzere.';
  }
  return t.hitap + ', ' + icin + 'ön rezervasyon talebinizi aldım. Görüşmek üzere.';
}

function ozet(t) {
  if (t.cesit === 'uyum') return 'Köpekle ilgili konu' + (t.konu ? ' · ' + t.konu : '');
  if (t.cesit === 'bakim') return 'Bakım notu';
  if (t.cesit === 'tanisma') return 'Tanışma' + (t.gorusme ? ', ' + t.gorusme : '');
  if (t.cesit === 'gunduz') {
    var n = t.gunler ? t.gunler.length : 0;
    return 'Gündüz misafirliği' + (n ? ', ' + n + ' gün' : '');
  }
  if (t.giris && t.cikis) return 'Konaklama, ' + tarihYaz(t.giris, t.buYil) + ' – ' + tarihYaz(t.cikis, t.buYil);
  return 'Ön rezervasyon';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* "Tarihler" sütununun adı: tanışmada görüşme günü, düşünülen konaklamayla karışmasın */
function tarihAdi(t) {
  return t.cesit !== 'tanisma' ? 'Tarihler' : t.gorusme ? 'Tanışma günü (onayınızı bekliyor)' : 'Düşünülen konaklama';
}

function bildirim(t, tabloUrl) {
  var metin = whatsappMetni(t);
  var link = t.wa ? 'https://wa.me/' + t.wa + '?text=' + encodeURIComponent(metin) : '';
  var deneme = /deneme/i.test(t.tur + ' ' + t.adSoyad) ? 'Deneme · ' : '';
  var konu = deneme + 'Yeni talep · ' + (t.adSoyad || 'İsimsiz') + ' · ' + ozet(t);

  var satirlar = [
    ['Tür', t.tur], ['Ad', t.adSoyad], ['Telefon', t.tel], ['Köpek', t.kopek],
    [tarihAdi(t), t.tarihler], ['Ayrıntılar', t.ayrinti], ['Geldiği an', t.zaman]
  ].filter(function (r) { return String(r[1]).trim(); });

  var duz = konu + '\n\n' + satirlar.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
    '\n\nHazır yanıt:\n' + metin + (link ? '\n\nWhatsApp\'ta yanıtla: ' + link : '') + (t.isleLink ? '\nTakvime işle: ' + t.isleLink : '') + '\n\nTablo: ' + tabloUrl;

  var tr = satirlar.map(function (r) {
    var deger = r[0] === 'Telefon' && t.wa
      ? '<a href="tel:+' + t.wa + '" style="color:#1a1a1a">' + esc(r[1]) + '</a>'
      : esc(r[1]).replace(/\n/g, '<br>');
    return '<tr><td style="padding:6px 14px 6px 0;color:#777;vertical-align:top;white-space:nowrap">' + r[0] +
      '</td><td style="padding:6px 0;color:#1a1a1a">' + deger + '</td></tr>';
  }).join('');

  var dugme = link
    ? '<a href="' + link + '" style="display:inline-block;background:#1f8f4e;color:#fff;text-decoration:none;' +
      'font-weight:600;font-size:17px;padding:14px 26px;border-radius:10px">WhatsApp\'ta yanıtla</a>'
    : '<p style="color:#a33">Telefon numarası okunamadı; yanıtı elle göndermek gerekiyor.</p>';

  var html =
    '<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:15px;line-height:1.5;max-width:560px">' +
    '<p style="margin:0 0 4px;color:#777;font-size:13px">' + esc(deneme) + 'mehmetcihatkeles.com · yeni talep</p>' +
    '<h2 style="margin:0 0 16px;font-size:21px;color:#1a1a1a">' + esc(t.adSoyad || 'İsimsiz') + ' · ' + esc(ozet(t)) + '</h2>' +
    '<table style="border-collapse:collapse;margin:0 0 20px">' + tr + '</table>' +
    '<p style="margin:0 0 6px;color:#777;font-size:13px">Hazır yanıt</p>' +
    '<div style="background:#f3f1ea;border-radius:10px;padding:12px 14px;margin:0 0 18px;color:#1a1a1a">' + esc(metin) + '</div>' +
    dugme + (t.isleLink ? ' &nbsp; <a href="' + t.isleLink + '" style="display:inline-block;background:#fff;color:#0b8043;' +
      'border:2px solid #0b8043;text-decoration:none;font-weight:600;font-size:17px;padding:12px 22px;border-radius:10px">Takvime işle</a>' : '') +
    '<p style="margin:22px 0 0;font-size:13px;color:#777">WhatsApp düğmesi bu mesajla açar; göndermeden önce değiştirebilirsiniz.' +
    (t.isleLink ? ' Takvime işle, günleri "Misafirler" takvimine yazar. ' : ' ') +
    '<a href="' + tabloUrl + '" style="color:#777">Tüm talepler</a></p>' +
    '</div>';

  return { konu: konu, duz: duz, html: html, metin: metin, link: link };
}


/* ---------- Sitedeki "Bugünkü misafirlerimiz" ----------
   "Misafirler" takviminden bugünün köpeklerini okur; yalnızca köpeğin adı ve kaç gün kalacağı çıkar
   (aile adı, telefon, tarih çıkmaz). Başlığı "İPTAL" ile başlayan ya da içinde "gizli" geçen kayıtlar görünmez.
   Aynı köpek iki kez yazılmışsa bir kez sayılır. 10 dakika önbellekte tutulur.
   Bugün gelecek ama henüz gelmemiş köpek "bekleniyor: true" taşır; yarın gelecekler ayrı "yarin" listesindedir.
   Geliş saati siteye çıkmaz, yalnız geldi mi diye bakmak için okunur.
   Yaklaşan tanışmalar ayrı "tanismalar" listesindedir (yaklasanTanismalar).
   Site bunu ayrı bir dağıtımla okur: Dağıt → Yeni dağıtım → Web uygulaması, Çalıştıran: ben, Erişim: Herkes.
   (Takvime işle bağlantıları imza ister; herkese açık dağıtım onları açmaz.) */
function misafirlerJson() {
  var on = CacheService.getScriptCache(), k = 'misafirler11-' + Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyyMMdd');
  var veri = on.get(k);
  if (!veri) {
    veri = JSON.stringify(bugunkuMisafirler());
    on.put(k, veri, 600);
  }
  return ContentService.createTextOutput(veri).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Tanışma günü evde olacak köpekler ----------
   ?tanisma=2027-01-04 → {"gun":"2027-01-04","kopekler":[{"ad":"Lucy","renk":"siyah","boy":"buyuk"}]}
   Tanışma formu, aile günü seçince okur (js/tanisma.js). Yalnız ad, görünüş ve kayıtta yazıyorsa Cins, Yaş, Cinsiyet,
   Kısır satırları, bir de kaçıncı gelişi olduğu ve ilk geldiği ay çıkar; aile adı, telefon, not, geliş-gidiş günü ve saati çıkmaz. Yalnız bugünden TANISMA_ILERI gün
   sonrasına kadar (bugün: tanışma günü açılan /tanismaya-gelirken/ sayfası için), tek tek gün sorulur. Cedric evin köpeği olduğu için listede yoktur, site onu ayrıca gösterir.
   Tanışma saatleri 10.00–14.00: o gün 14.00'te ya da sonra gelecek, 10.00'da ya da önce gidecek köpek sayılmaz. */
var TANISMA_ILERI = 21, TANISMA_BAS = 10, TANISMA_SON = 14;
function tanismaGunuJson(g) {
  var cevap = function (o) { return ContentService.createTextOutput(o).setMimeType(ContentService.MimeType.JSON); };
  var bugun = new Date(gunYazi(new Date()) + 'T12:00:00+03:00');
  var fark = /^\d{4}-\d{2}-\d{2}$/.test(g) ? Math.round((new Date(g + 'T12:00:00+03:00') - bugun) / 864e5) : -1;
  if (!(fark >= 0 && fark <= TANISMA_ILERI)) return cevap('{"kopekler":null}');
  var on = CacheService.getScriptCache(), k = 'tanisma2-' + g, veri = on.get(k);
  if (!veri) {
    var c = CalendarApp.getCalendarsByName(TAKVIM_MISAFIR)[0];
    if (!c) return cevap('{"kopekler":null}');
    var gun = new Date(g + 'T12:00:00+03:00');
    var liste = gununKayitlari(c, gun, bugun).filter(function (x) { return sade(x.ad) !== EV_KOPEGI && tanismadaEvde(x, g); });
    liste.forEach(function (x) { x._dogru = !!x._kimlik; });
    try { gelisSayilari(c, liste, gun); } catch (hata) { console.log('geliş sayısı: ' + hata); }
    veri = JSON.stringify({ gun: g, kopekler: liste.map(tanismaKopegi) });
    on.put(k, veri, 600);
  }
  return cevap(veri);
}
function tanismadaEvde(x, g) {
  var saat = function (ne) { var m = x._acik.match(new RegExp('Ev Ekranı · ' + ne + ' saati: (\\d{1,2})\\.(\\d{2})')); return m ? +m[1] + m[2] / 60 : null; };
  if (x.giris === g) {
    var gelis = saat('geliş');
    if (gelis !== null ? gelis >= TANISMA_SON : /Aile · geliş: (öğleden sonra|akşam)/.test(x._acik)) return false;
  }
  if (x.cikis === g) {
    var gidis = saat('gidiş');
    if (gidis !== null && gidis <= TANISMA_BAS) return false;
  }
  return true;
}
function tanismaKopegi(x) {
  var o = { ad: x.ad };
  // kaçıncı gelişi ve ilk geldiği ay: yalnız kayıtta "Kimlik:" satırı varsa. Geçmiş ada göre tutulur, aynı adlı iki köpek karışabilir;
  // satır, geçmişin bu köpeğe ait olduğu doğrulanınca yazılır. Tek kayıt varsa geçmiş eksik olabilir, yazılmaz.
  if (x._dogru && x.gelis > 1) { o.gelis = x.gelis; o.ilk = x.ilk; }
  ['renk', 'boy', 'kulak'].forEach(function (k) { if (x[k]) o[k] = x[k]; });
  [['cins', 'cins'], ['yas', 'yaş'], ['cinsiyet', 'cinsiyet'], ['kisir', 'kısır']].forEach(function (k) {
    var m = x._acik.match(new RegExp('(?:^|\\n)\\s*' + k[1] + '\\s*:\\s*([^\\n]+)', 'i'));
    if (!m) return;
    // satıra başka bir şey (ad, telefon, not) yazılmışsa bilgi hiç çıkmaz: değer tam olarak beklenen biçimde olmalı
    var d = m[1].trim(), y;
    if (k[0] === 'kisir') d = /^evet$/i.test(d) ? 'kısır' : /^hay[ıi]r$/i.test(d) ? 'kısır değil' : '';
    else if (k[0] === 'cinsiyet') d = (sade(d).match(/^(disi|erkek)$/) || [''])[0].replace('disi', 'dişi');
    else if (k[0] === 'yas') d = (y = d.match(/^(\d{1,2})(?: (yaş|aylık))?$/i)) ? y[1] + ' ' + (y[2] || 'yaş').toLowerCase() : '';
    else if (!/^[a-zçğıöşüâîû-]+(?: [a-zçğıöşüâîû-]+){0,3}$/i.test(d) || /(^| )(han[ıi]m|bey)( |$)/i.test(d)) d = '';
    if (d) o[k[0]] = d;
  });
  return o;
}

function bugunkuMisafirler() {
  var c = CalendarApp.getCalendarsByName(TAKVIM_MISAFIR)[0];
  if (!c) return { misafirler: [], yarin: [] };
  var bugun = new Date(Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyy-MM-dd') + 'T12:00:00');
  var liste = gununKayitlari(c, bugun, bugun);
  // yarın başlayan kayıtlar; bugün evde olup yarın da kalan köpek (kayıt ikiye bölünmüşse) yeniden sayılmaz
  var kalanlar = {};
  liste.forEach(function (x) { if (x.kalan > 0) kalanlar[x.ad.toLocaleLowerCase()] = 1; });
  var yarin = gununKayitlari(c, new Date(bugun.getTime() + 864e5), bugun).filter(function (x) { return x._gun === 1 && !kalanlar[x.ad.toLocaleLowerCase()]; });
  var hepsi = liste.concat(yarin);
  try { gelisSayilari(c, hepsi); } catch (hata) { console.log('geliş sayısı: ' + hata); }
  hepsi.forEach(function (x) { delete x._kimlik; delete x._bas; delete x._gun; delete x._acik; });
  // yarın gelecekler için siteye ad, tür, görünüş ve geliş sayısı yeter; tarih ve gün sayısı çıkmaz
  yarin.forEach(function (x) { delete x.giris; delete x.cikis; delete x.alis; delete x.kalan; delete x.yeni; });
  return { tarih: Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyy-MM-dd'), misafirler: liste, yarin: yarin, tanismalar: yaklasanTanismalar() };
}

/* ---------- Yaklaşan tanışmalar ----------
   Kesinleşen randevular Mehmet'in kendi takviminde "Tanışma görüşmesi · Köpek · Aile" başlığıyla, saatli kayıt olarak durur.
   Bugünden TANISMA_GOSTER gün sonrasına kadar olanlardan siteye yalnız köpeğin adı, ailenin ön adı
   ("Gizem Hanım"; Mehmet, 30 Ara 2026), gün ve başlangıç saati çıkar; soyadı çıkmaz, açıklama (telefon, notlar) hiç okunmaz. Görüşme bitince kayıt kendiliğinden düşer.
   Başlık tam bu biçimde değilse (parça eksik, köpek adı tek kelime değil) hiçbir şey çıkmaz: aile adı yanlışlıkla görünmesin.
   Birden çok köpek "Pamuk ve Mia" ya da "Pamuk, Mia" diye yazılabilir. Başlığında "gizli" ya da "İPTAL" geçen kayıt görünmez. */
var TANISMA_GOSTER = 3;
function yaklasanTanismalar() {
  try {
    var simdi = new Date(), son = new Date(gunYazi(new Date(simdi.getTime() + TANISMA_GOSTER * 864e5)) + 'T23:59:59+03:00');
    return CalendarApp.getDefaultCalendar().getEvents(simdi, son).map(function (ev) {
      var baslik = ev.getTitle() || '', p = baslik.split('·').map(function (x) { return x.trim(); });
      if (ev.isAllDayEvent() || /gizli|iptal/.test(sade(baslik)) || p.length !== 3 || sade(p[0]) !== 'tanisma gorusmesi' || !p[2]) return null;
      if (!/^[a-zçğıöşüâîû]+(?:(?: ve |, ?)[a-zçğıöşüâîû]+)*$/i.test(p[1].replace(/İ/g, 'i'))) return null;
      var bas = ev.getStartTime(), aile = hitap(p[2]).replace('Merhaba ', '');   // yalnız ilk kelime: "Gizem Dölek" → "Gizem Hanım"
      var o = { ad: p[1], gun: gunYazi(bas), saat: Utilities.formatDate(bas, 'Europe/Istanbul', 'HH:mm').replace(':', '.') };
      if (/^[a-zçğıöşüâîû ]+$/i.test(aile.replace(/İ/g, 'i'))) o.aile = aile;
      return o;
    }).filter(Boolean);
  } catch (hata) { console.log('tanışmalar: ' + hata); return []; }
}

/* ---------- Gece gece evdeki misafir sayısı ----------
   Sitedeki ücret hesapları okur (js/geceler.js). Yalnız tarih ve sayı çıkar; ad, aile, saat çıkmaz.
   ?geceler=1                    → bugünden sonraki bütün geceler: {"geceler":{"2026-12-31":3}}
   ?geceler=1&giris=…&cikis=…    → o günlerde kayıtlı rezervasyonun yapıldığı andaki sayılar: kendisi ve ondan sonra
                                   takvime yazılanlar sayılmaz. KADEME_BASI'ndan önce yazılmış kayıtta boş döner (normal ücret).
                                   Kayıt bulunamazsa yeni rezervasyon gibi herkes sayılır.
   Kayıtta "Gece artışı: 0,10,20" satırı varsa (ön rezervasyon formu yazar) ailenin gördüğü artış aynen döner: {"artis":{…}}.
   &k=köpeğin adı verilirse aynı gün gelen köpekler adıyla ayrılır.
   Bir gece, kaydın ilk gününden alış gününden önceki güne kadar sayılır; tek günlük kayıt (gündüz) sayılmaz.
   Cedric evin köpeği olduğu için sayılmaz. "gizli" kayıt sitede görünmez ama köpek evdedir, sayılır.
   İPTAL ve ÇİFT KAYIT başlıkları sayılmaz; aynı gece aynı ad (ya da Kimlik) bir kez sayılır. */
var EV_KOPEGI = 'cedric', KADEME_BASI = '2026-12-27T14:36:00+03:00';   // kademeli ücretin yayına girdiği an
function geceSayilariJson(p) {
  var cevap = function (x) { return ContentService.createTextOutput(x).setMimeType(ContentService.MimeType.JSON); };
  var g = String(p.giris || ''), c = String(p.cikis || ''), tarih = /^\d{4}-\d{2}-\d{2}$/;
  if (g || c) {
    var gece = tarih.test(g) && tarih.test(c) ? (new Date(c + 'T12:00:00Z') - new Date(g + 'T12:00:00Z')) / 864e5 : 0;
    if (!(gece > 0 && gece <= 120)) return cevap('{"geceler":null}');
  }
  var ad = sade(p.k || '').slice(0, 40), on = CacheService.getScriptCache(), k = 'geceler2-' + Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyyMMdd') + g + c + ad;
  var veri = on.get(k);
  if (!veri) { veri = JSON.stringify(g ? rezervasyonSayilari(g, c, ad) : { geceler: geceSayilari() }); on.put(k, veri, 600); }
  return cevap(veri);
}
function gunYazi(d) { return Utilities.formatDate(d, 'Europe/Istanbul', 'yyyy-MM-dd'); }
function konaklamaKayitlari(bas, son) {
  var c = CalendarApp.getCalendarsByName(TAKVIM_MISAFIR)[0], liste = [];
  if (!c) throw new Error('Misafirler takvimi bulunamadı');   // site bu durumda normal ücreti gösterir
  c.getEvents(bas, son).forEach(function (ev) {
    var baslik = ev.getTitle() || '', acik = ev.getDescription() || '';
    if (/^\s*İPTAL/i.test(baslik) || /ÇİFT KAYIT/i.test(baslik) || !ev.isAllDayEvent()) return;
    var ilk = baslik.split('·')[0].trim(), km = acik.match(/(?:^|\n|<br>)\s*kimlik\s*:\s*([^\n<]+)/i);
    if (!ilk || sade(ilk) === EV_KOPEGI) return;
    var adlar = ilk.split(/\s+(?:ve|ile)\s+|\s*[&,+]\s*/i).filter(String).map(sade);
    if (km && adlar.length === 1) adlar = [sade(km[1])];
    // başlıkta tek ad, notta "2 köpek" yazıyorsa kalan köpekler de sayılır
    var m = acik.match(/(?:^|[\n>,]\s*)([2-9])\s*köpek(?=\s*(?:[.,\n<]|$))/i);
    for (var i = adlar.length; m && i < +m[1]; i++) adlar.push(adlar[0] + '#' + (i + 1));
    // bitiş takvimde alış gününün ertesi günüdür; son gece alış gününden önceki gecedir
    var k = { bas: gunYazi(ev.getAllDayStartDate()), alis: gunYazi(new Date(ev.getAllDayEndDate().getTime() - 12 * 36e5)), adlar: adlar, yazildi: ev.getDateCreated().getTime() };
    var ar = acik.match(/Gece artışı: ((?:0|10|20|30)(?:,(?:0|10|20|30))*)/);
    if (ar) k.artis = ar[1].split(',').map(Number);
    if (k.bas < k.alis) liste.push(k);
  });
  return liste;
}
function geceleriSay(liste, bas, son) {
  var evde = {}, sayi = {};
  liste.forEach(function (k) {
    for (var d = new Date((k.bas > bas ? k.bas : bas) + 'T12:00:00+03:00'), g = gunYazi(d); g < k.alis && g < son; d = new Date(d.getTime() + 864e5), g = gunYazi(d)) {
      evde[g] = evde[g] || {};
      k.adlar.forEach(function (a) { evde[g][a] = 1; });
    }
  });
  Object.keys(evde).sort().forEach(function (g) { sayi[g] = Object.keys(evde[g]).length; });
  return sayi;
}
function geceSayilari() {
  var simdi = new Date(), son = new Date(simdi.getTime() + 400 * 864e5);
  return geceleriSay(konaklamaKayitlari(simdi, son), gunYazi(simdi), gunYazi(son));
}
function rezervasyonSayilari(giris, cikis, ad) {
  var liste = konaklamaKayitlari(new Date(giris + 'T00:00:00+03:00'), new Date(cikis + 'T00:00:00+03:00'));
  var ayni = liste.filter(function (k) { return k.bas === giris; }), tam = ayni.filter(function (k) { return k.alis === cikis; });
  if (ad) {
    var adlar = ad.split(/\s+(?:ve|ile)\s+|\s*[&,+]\s*/).filter(String);
    var adli = function (k) { return k.adlar.some(function (a) { return adlar.some(function (x) { return a === x || a.indexOf(x + '-') === 0; }); }); };
    ayni = ayni.filter(adli); tam = tam.filter(adli);
  }
  // aynı günlerde iki kayıt varsa önce yazılan esas alınır (aile için düşük olan)
  var ben = (tam.length ? tam : ayni).sort(function (a, b) { return a.yazildi - b.yazildi; })[0];
  if (ben) {
    if (ben.yazildi < new Date(KADEME_BASI).getTime()) return { geceler: {} };
    if (ben.artis) {
      // artış satırı kaydın ilk gecesinden başlar; sonradan uzatılan geceler normal ücretle kalır
      var artis = {}, d = new Date(giris + 'T12:00:00+03:00');
      ben.artis.forEach(function (y) { if (y) artis[gunYazi(d)] = y; d = new Date(d.getTime() + 864e5); });
      return { artis: artis };
    }
    liste = liste.filter(function (k) { return k.yazildi < ben.yazildi && !k.adlar.some(function (a) { return ben.adlar.indexOf(a) > -1; }); });
  }
  return { geceler: geceleriSay(liste, giris, cikis) };
}

/* Bugün gelecek köpek geldi mi? "(geldi)" yazılmışsa ya da planlanan saat geçtiyse evet (Çalışma Merkezi de böyle sayar).
   Saat yoksa ailenin seçtiği gün diliminin sonu, o da yoksa öğlen 12.00 esas alınır. */
function gelmediMi(acik) {
  var t = acik.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');
  var m = t.match(/Ev Ekranı · geliş saati: (\d{1,2})\.(\d{2})(?: \((geldi)\))?/);
  if (m && m[3]) return false;
  var d = t.match(/Aile · geliş: (sabah|öğleden sonra|öğle|akşam)/);
  var saat = d ? { 'sabah': '12:00', 'öğle': '14:00', 'öğleden sonra': '18:00', 'akşam': '21:00' }[d[1]]
    : m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '12:00';
  return Utilities.formatDate(new Date(), 'Europe/Istanbul', 'HH:mm') < saat;
}

/* "Leo · tanışma · …": köpek o gün yalnız tanışmaya geliyor, evde kalmıyor; misafir listesine, tanışma listesine ve geliş sayısına girmez. */
function tanismaKaydi(baslik) { return /(?:^|·)\s*tan[ıi]şma/i.test(baslik); }

/* "hangi" gününde takvimde olan köpekler; gün sayıları bugüne göre hesaplanır. */
function gununKayitlari(c, hangi, bugun) {
  var gorulen = {}, liste = [];
  c.getEventsForDay(hangi).forEach(function (ev) {
    var baslik = ev.getTitle() || '';
    if (/^\s*İPTAL/i.test(baslik) || /gizli/i.test(baslik) || tanismaKaydi(baslik) || !ev.isAllDayEvent()) return;
    var parca = baslik.split('·').map(function (x) { return x.trim(); });
    var ad = parca[0];
    if (!ad || gorulen[ad.toLocaleLowerCase()]) return;
    gorulen[ad.toLocaleLowerCase()] = 1;
    var bas = ev.getAllDayStartDate(), son = ev.getAllDayEndDate();   // son: ertesi gün (hariç)
    var gun = function (d) { return Math.round((new Date(Utilities.formatDate(d, 'Europe/Istanbul', 'yyyy-MM-dd') + 'T12:00:00') - bugun) / 864e5); };
    var kalan = gun(son) - 1;   // bugünden sonra kaç gün daha (0: bugün gidiyor)
    var tek = gun(son) - gun(bas) <= 1;   // tek günlük kayıt: gündüz misafirliği
    var tur = ((parca[1] || '').indexOf('gündüz') === 0 || tek) ? 'gunduz' : 'konaklama';
    // açıklamadaki "Renk: …" ve "Boy: …" satırları (yalnız bu iki bilgi siteye çıkar)
    var acik = ev.getDescription() || '', kayit = { ad: ad, tur: tur, kalan: kalan, yeni: gun(bas) === 0, _gun: gun(bas) };
    if (kayit.yeni && gelmediMi(acik)) kayit.bekleniyor = true;
    var r = acik.match(/(?:^|\n|<br>)\s*renk\s*:\s*([^\n<]+)/i), b = acik.match(/(?:^|\n|<br>)\s*boy\s*:\s*([^\n<]+)/i);
    // etiket yoksa serbest yazıdan oku ("Orta boy, kahverengi, Cocker" gibi);
    // otomatik aktarım satırı ve kimlik satırı hariç
    var serbest = acik.replace(/<br\s*\/?>/gi, '\n').split('\n').filter(function (s) {
      return !/aktarıldı|^\s*kimlik\s*:/i.test(s);
    }).join(' ');
    kayit.renk = renkAdi(r ? r[1] : serbest);
    kayit.boy = boyAdi(b ? b[1] : serbest);
    var kl = acik.match(/(?:^|\n|<br>)\s*kulak\s*:\s*([^\n<]+)/i);
    kayit.kulak = kulakAdi(kl ? kl[1] : serbest);
    if (!kayit.kulak) delete kayit.kulak;
    if (!kayit.renk) delete kayit.renk;
    if (!kayit.boy) delete kayit.boy;
    var km = acik.match(/(?:^|\n|<br>)\s*kimlik\s*:\s*([^\n<]+)/i);
    kayit._kimlik = km ? sade(km[1]) : null;
    kayit._acik = acik.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');
    kayit._bas = Utilities.formatDate(bas, 'Europe/Istanbul', 'yyyy-MM-dd');
    // panelin "hesabı hazırla" listesi için: bırakış ve alış günü (alış = son - 1 gün), açıklamada yazıyorsa alış saati
    kayit.giris = kayit._bas;
    kayit.cikis = Utilities.formatDate(new Date(son.getTime() - 864e5 + 12 * 36e5), 'Europe/Istanbul', 'yyyy-MM-dd');
    var al = acik.match(/alı[şs][^\n<]*?(\d{1,2})[.:](\d{2})/i);
    if (al && +al[1] < 24) kayit.alis = ('0' + al[1]).slice(-2) + ':' + al[2];
    liste.push(kayit);
  });
  return liste;
}

function sade(x) { return String(x).toLocaleLowerCase('tr').replace(/[çğışöü]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ş': 's', 'ö': 'o', 'ü': 'u' }[c]; }).replace(/\s+/g, ' ').trim(); }
function renkAdi(x) {
  var t = sade(x);
  if (/beyaz/.test(t) && /siyah/.test(t)) return 'beyaz-siyah';
  var l = ['kahverengi', 'beyaz', 'siyah', 'gri', 'sari', 'krem', 'kizil'];
  for (var i = 0; i < l.length; i++) if (t.indexOf(l[i]) > -1) return l[i];
  if (/kahve/.test(t)) return 'kahverengi';
  if (/altin|golden/.test(t)) return 'sari';
  return undefined;
}
// kulak: "Kulak: düşük/dik" satırı ya da serbest yazıdaki ırk adından
function kulakAdi(x) {
  var t = sade(x);
  if (/\b(dusuk|sarkik|yatik)/.test(t) || /cocker|spaniel|beagle|basset|golden|labrador|retriever|setter|pointer|dachshund|teckel|bloodhound|cavalier|maltese|malti|shih|pudel|poodle|kanis/.test(t)) return 'dusuk';
  if (/\bdik\b/.test(t) || /husky|kurdu|malinois|corgi|chihuahua|shiba|akita|spitz|pomeranian|french|fransiz|yorkshire|westie/.test(t)) return 'dik';
  return undefined;
}
function boyAdi(x) { var t = sade(x); return /\b(kucuk|mini|minik)/.test(t) ? 'kucuk' : /\b(buyuk|iri)\b/.test(t) ? 'buyuk' : /\borta\b/.test(t) ? 'orta' : undefined; }

/* ---------- Kaçıncı gelişi ----------
   Geçmiş (Ocak 2022 – Ekim 2026) bu tablonun "Misafir geçmişi" sekmesinde: bir köpek bir satır,
   gelişleri "Tarihler" sütununda (yyaagg, sonda g = gündüz). "Takma adlar" sekmesi farklı yazımları
   aynı köpeğe bağlar (Dobi → dobby). 1 Kasım 2026'dan sonrası doğrudan "Misafirler" takviminden sayılır.
   Aynı adlı iki farklı köpek için takvim açıklamasına "Kimlik: maya-jack" gibi bir satır yazılır.
   Siteye yalnızca sayı ve ilk gelişin ayı çıkar. */
var GECMIS_SEKME = 'Misafir geçmişi', TAKMA_SEKME = 'Takma adlar', GECMIS_SON = '2026-11-01';
/* sonGun: sayımın bittiği gün (verilmezse bugün); ileri bir gün sorulurken aradaki gelişler de sayılsın diye */
function gelisSayilari(takvim, liste, sonGun) {
  var ss = SpreadsheetApp.getActive(), takma = {}, gecmis = {};
  var t = ss.getSheetByName(TAKMA_SEKME);
  if (t) t.getDataRange().getValues().slice(1).forEach(function (r) { if (r[0]) takma[sade(r[0])] = sade(r[1]); });
  var g = ss.getSheetByName(GECMIS_SEKME);
  if (g) g.getDataRange().getValues().slice(1).forEach(function (r) {
    if (!r[0]) return;
    gecmis[sade(r[0])] = String(r[5]).replace(/^'/, '').split(/\s+/).filter(String).map(function (x) {
      return '20' + x.slice(0, 2) + '-' + x.slice(2, 4) + '-' + x.slice(4, 6);
    });
  });
  var kimlikBul = function (ad, acik) {
    var km = (acik || '').match(/(?:^|\n|<br>)\s*kimlik\s*:\s*([^\n<]+)/i), k = km ? sade(km[1]) : sade(ad);
    return takma[k] || k;
  };
  // 1 Kasım 2026'dan bugüne Misafirler takvimindeki kayıtlar (iptaller hariç, aynı gün iki kez yazılmışsa bir)
  var yeni = {}, bugun = sonGun || new Date();
  takvim.getEvents(new Date(GECMIS_SON + 'T00:00:00+03:00'), new Date(bugun.getTime() + 864e5)).forEach(function (ev) {
    var baslik = ev.getTitle() || '';
    if (/^\s*İPTAL/i.test(baslik) || tanismaKaydi(baslik) || !ev.isAllDayEvent()) return;
    var k = kimlikBul(baslik.split('·')[0].trim(), ev.getDescription());
    var gun = Utilities.formatDate(ev.getAllDayStartDate(), 'Europe/Istanbul', 'yyyy-MM-dd');
    (yeni[k] = yeni[k] || {})[gun] = 1;
  });
  liste.forEach(function (x) {
    var k = x._kimlik ? (takma[x._kimlik] || x._kimlik) : kimlikBul(x.ad, '');
    var tarihler = (gecmis[k] || []).filter(function (d) { return d < GECMIS_SON; })
      .concat(Object.keys(yeni[k] || {}).filter(function (d) { return d <= x._bas; }));
    tarihler = tarihler.filter(function (d, i, a) { return a.indexOf(d) === i; }).sort();
    if (tarihler.indexOf(x._bas) < 0) tarihler.push(x._bas);
    x.gelis = tarihler.filter(function (d) { return d <= x._bas; }).length;
    x.ilk = tarihler[0].slice(0, 7);
    x.kimlik = k;
  });
}

/* ---------- Köpek profili ----------
   ?profil=kaju — sitedeki /kopek/ sayfası bunu herkese açık dağıtımdan okur. Çıkan: köpeğin adı, bugüne kadarki
   gelişlerin tarihi ve kaç gece sürdüğü, toplamlar. Aile adı, telefon ve ileri tarihli kayıtlar çıkmaz.
   Geçmiş: "Misafir geçmişi" (Tarihler + Geceler sütunları); 1 Kasım 2026'dan sonrası "Misafirler" takvimi. */
function profilVerisi(istek) {
  var ss = SpreadsheetApp.getActive(), takma = {}, k = sade(istek);
  var t = ss.getSheetByName(TAKMA_SEKME);
  if (t) t.getDataRange().getValues().slice(1).forEach(function (r) { if (r[0]) takma[sade(r[0])] = sade(r[1]); });
  k = takma[k] || k;
  var ad = '', gelisler = {};
  var g = ss.getSheetByName(GECMIS_SEKME);
  if (g) g.getDataRange().getValues().slice(1).forEach(function (r) {
    if (sade(r[0]) !== k) return;
    ad = r[1];
    var tar = String(r[5]).replace(/^'/, '').split(/\s+/).filter(String), gece = String(r[6] || '').split(/\s+/);
    tar.forEach(function (x, i) {
      var gun = '20' + x.slice(0, 2) + '-' + x.slice(2, 4) + '-' + x.slice(4, 6);
      if (gun >= GECMIS_SON) return;
      var n = /g$/.test(x) ? 0 : (parseInt(gece[i], 10) || 1);
      gelisler[gun] = { gun: gun, gece: n, tur: n ? 'konaklama' : 'gunduz' };
    });
  });
  var c = CalendarApp.getCalendarsByName(TAKVIM_MISAFIR)[0];
  if (c) c.getEvents(new Date(GECMIS_SON + 'T00:00:00+03:00'), new Date(Date.now() + 400 * 864e5)).forEach(function (ev) {
    var baslik = ev.getTitle() || '';
    if (/^\s*İPTAL/i.test(baslik) || tanismaKaydi(baslik) || !ev.isAllDayEvent()) return;
    var parca = baslik.split('·').map(function (x) { return x.trim(); });
    var km = (ev.getDescription() || '').match(/(?:^|\n|<br>)\s*kimlik\s*:\s*([^\n<]+)/i), e = km ? sade(km[1]) : sade(parca[0]);
    if ((takma[e] || e) !== k) return;
    if (!ad) ad = parca[0];
    var bas = Utilities.formatDate(ev.getAllDayStartDate(), 'Europe/Istanbul', 'yyyy-MM-dd');
    var n = Math.round((ev.getAllDayEndDate() - ev.getAllDayStartDate()) / 864e5) - 1;
    var gunduz = (parca[1] || '').indexOf('gündüz') === 0 || n < 1;
    gelisler[bas] = { gun: bas, gece: gunduz ? 0 : n, tur: gunduz ? 'gunduz' : 'konaklama' };
  });
  var liste = Object.keys(gelisler).sort().map(function (d) { return gelisler[d]; });
  return { kimlik: k, ad: ad || istek, liste: liste };
}

function profilJson(istek) {
  var on = CacheService.getScriptCache(), bugun = Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyy-MM-dd');
  var anahtar = 'profil1-' + sade(istek).replace(/[^a-z0-9-]/g, '').slice(0, 40) + '-' + bugun, veri = on.get(anahtar);
  if (!veri) {
    var v = profilVerisi(istek);
    // yalnızca bugüne kadarki gelişler: ileri tarihli kayıtlar herkese açık sayfada görünmez
    var l = v.liste.filter(function (x) { return x.gun <= bugun; });
    var kon = l.filter(function (x) { return x.tur === 'konaklama'; });
    var uzun = kon.reduce(function (a, x) { return x.gece > a.gece ? x : a; }, { gece: 0 });
    veri = JSON.stringify({
      ad: v.ad, kimlik: v.kimlik, kayitBaslangic: '2022-01', bugun: bugun,
      gelis: l.length, konaklama: kon.length, gunduz: l.length - kon.length,
      gece: kon.reduce(function (a, x) { return a + x.gece; }, 0),
      enUzun: uzun.gece ? { gun: uzun.gun, gece: uzun.gece } : null,
      liste: l
    });
    on.put(anahtar, veri, 600);
  }
  return ContentService.createTextOutput(veri).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Hatırlatma sayfası (/gelirken/): ailenin bildirdiği yaklaşık geliş saati ----------
   Herkese açık dağıtımdan ?gelis=1&k=KOD&saat=14:30 ile çağrılır. KOD, aileye giden bağlantının # sonrası
   ("köpek|kime|bırakış|alış|n", base64url). Misafirler takviminde o gün başlayan ve başlığı köpeğin adıyla açılan
   kaydı bulur, açıklamasına Ev Ekranı ile ortak plan satırını yazar: "Ev Ekranı · geliş saati: 14.30"
   (parantezsiz = plan). Aynı türden satır varsa yalnız o satır değişir; "(geldi)" yazılmışsa hiçbir şeye dokunmaz.
   Aile adı, telefon ya da başka bilgi yazılmaz, geri de dönmez. */
function gelisSaati(p) {
  // ?alis=1: /alirken/ sayfasından alma saati; aynı kural, kaydın son gününe ve "gidiş" satırına uygulanır
  var alis = !!p.alis, tur = alis ? 'gidiş' : 'geliş', olmus = alis ? 'gitti' : 'geldi';
  var cevap = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  // saati belli olmayan aile gün dilimi seçer: sabah, öğle, öğleden sonra, akşam
  var DILIM = { sabah: 'sabah', ogle: 'öğle', oglesonra: 'öğleden sonra', aksam: 'akşam' };
  var dilim = p.dilim && Object.prototype.hasOwnProperty.call(DILIM, String(p.dilim)) ? DILIM[String(p.dilim)] : null;
  var saat = dilim ? null : String(p.saat || '').match(/^(\d{1,2})[:.](\d{2})$/);
  if (p.dilim && !dilim) return cevap({ ok: false, neden: 'saat' });
  if (!dilim && (!saat || +saat[1] > 23 || +saat[2] > 59)) return cevap({ ok: false, neden: 'saat' });
  var t;
  try {
    var b = String(p.k || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b.length % 4) b += '=';
    t = Utilities.newBlob(Utilities.base64Decode(b)).getDataAsString('UTF-8').split('|');
  } catch (x) { return cevap({ ok: false, neden: 'kod' }); }
  var ad = String(t[0] || '').trim(), g = alis ? t[3] : t[2];
  if (!ad || !/^\d{4}-\d{2}-\d{2}$/.test(g || '')) return cevap({ ok: false, neden: 'kod' });
  var bugun = Utilities.formatDate(new Date(), 'Europe/Istanbul', 'yyyy-MM-dd');
  var fark = Math.round((new Date(g + 'T12:00:00') - new Date(bugun + 'T12:00:00')) / 864e5);
  if (fark < 0 || fark > 60) return cevap({ ok: false, neden: 'tarih' });
  // bugün için geçmiş bir alma saati plan olamaz: Ev Ekranı plan saatinden bir saat sonra köpeği gitmiş sayar
  if (alis && saat && fark === 0 && ('0' + saat[1]).slice(-2) + ':' + saat[2] < Utilities.formatDate(new Date(), 'Europe/Istanbul', 'HH:mm')) return cevap({ ok: false, neden: 'gecmis' });
  var c = CalendarApp.getCalendarsByName(TAKVIM_MISAFIR)[0];
  if (!c) return cevap({ ok: false, neden: 'takvim' });
  var ilk = function (x) { return sade(String(x || '').split('·')[0].replace(/\s+(ve|&|ile)\s.*$/i, '')); };
  var aranan = ilk(ad);
  var ev = c.getEventsForDay(new Date(g + 'T12:00:00')).filter(function (x) {
    if (!x.isAllDayEvent()) return false;
    // geliş: kaydın ilk günü; alma: son günü (takvimdeki bitiş ertesi gündür, 12 saat geri gidilir)
    var gun = alis ? new Date(x.getAllDayEndDate().getTime() - 12 * 36e5) : x.getAllDayStartDate();
    return Utilities.formatDate(gun, 'Europe/Istanbul', 'yyyy-MM-dd') === g && !/^\s*İPTAL/i.test(x.getTitle() || '') && ilk(x.getTitle()) === aranan;
  })[0];
  if (!ev) return cevap({ ok: false, neden: 'kayit' });
  // saat → Ev Ekranı plan satırı (biçimi değişmez); dilim → ayrı "Aile · geliş: akşam" satırı (Ev Ekranı onu okumaz).
  // Saat kaydedilince ailenin dilim satırı kalkar; dilim kaydedilince Ev Ekranı satırına dokunulmaz (o satırlar silinmez).
  var satir = dilim ? 'Aile · ' + tur + ': ' + dilim : 'Ev Ekranı · ' + tur + ' saati: ' + ('0' + saat[1]).slice(-2) + '.' + saat[2];
  var AILE = new RegExp('^Aile · ' + tur + ': .+$');
  var RE = dilim ? AILE : new RegExp('^Ev Ekranı · ' + tur + ' saati: \\d{1,2}\\.\\d{2}$');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var acik = ev.getDescription() || '';
    var duz = function (x) { return x.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim(); };
    // köpek gelmiş (almada: gitmiş) olarak işaretlendiyse (açıklama düz yazı da olsa HTML de olsa) hiçbir şeye dokunma
    if (new RegExp('Ev Ekranı · ' + tur + ' saati: \\d{1,2}\\.\\d{2} \\(' + olmus + '\\)').test(acik.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' '))) return cevap({ ok: true, zaten: 1 });
    // almada önce saat yazılmışsa dilim kabul edilmez: eski saat kalır, Ev Ekranı köpeği o saatten sonra gitmiş sayardı; aileden yeni saat istenir
    var plan = alis && dilim && acik.replace(/<[^>]*>/g, ' ').match(/Ev Ekranı · gidiş saati: (\d{1,2}\.\d{2})/);
    if (plan) return cevap({ ok: false, neden: 'saatvar', saat: plan[1] });
    // satırlar \n ya da <br> ile ayrılır; ayırıcılar olduğu gibi korunur, yalnız plan satırı değişir
    var p = acik ? acik.split(/(\r?\n|<br\s*\/?>)/i) : [], i = -1;
    for (var j = 0; j < p.length; j += 2) if (RE.test(duz(p[j]))) i = j;
    if (i >= 0) p[i] = satir;
    else { if (p.length) p.push(/<br\s*\/?>/i.test(acik) ? '<br>' : '\n'); p.push(satir); }
    if (!dilim) for (var k = p.length - 1; k >= 0; k -= 2) if (AILE.test(duz(p[k]))) p.splice(k ? k - 1 : 0, k ? 2 : (p.length > 1 ? 2 : 1));
    // CalendarApp açıklamayı yazarken varsayılan hatırlatıcıları kapatıyor (15 Ara denemesinde görüldü); öyleyse geri aç
    var varsayilan = !ev.getPopupReminders().length && !ev.getEmailReminders().length;
    ev.setDescription(p.join(''));
    if (varsayilan) ev.resetRemindersToDefault();
  } finally { lock.releaseLock(); }
  return cevap(dilim ? { ok: true, dilim: dilim } : { ok: true, saat: ('0' + saat[1]).slice(-2) + '.' + saat[2] });
}

/* ---------- Ücret görüşü (/odeme/): ailenin 1 (düşük) – 10 (fazla) cevabı ----------
   ?gorus=6&id=…&giris=…&cikis=…&kopek=1&tutar=12000&iz=10-8-6&ad=Ali Bey. iz: çubukta gezilen yerler. Tablonun "Ücret görüşleri" sekmesine bir satır yazar,
   Mehmet'e kısa bir e-posta gönderir. Aynı id yeniden gelirse satır güncellenir. Takvime hiçbir şey yazılmaz. */
var GORUS_SEKME = 'Ücret görüşleri';
// "10-8-6" → "fazla → fazlaya yakın → adil"
function gorusYolu(iz) {
  if (!/^\d{1,2}(-\d{1,2}){0,11}$/.test(String(iz || ''))) return '';
  var l = String(iz).split('-').map(function (x) { x = +x; return x <= 2 ? 'düşük' : x <= 4 ? 'düşüğe yakın' : x <= 6 ? 'adil' : x <= 8 ? 'fazlaya yakın' : 'fazla'; })
    .filter(function (x, i, a) { return x !== a[i - 1]; });
  return l.length > 1 ? l.join(' → ') : 'doğrudan ' + l[0];
}
function ucretGorusu(p) {
  var cevap = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var puan = /^([1-9]|10)$/.test(String(p.gorus)) ? +p.gorus : 0, G = /^\d{4}-\d{2}-\d{2}$/;
  var id = String(p.id || ''), tutar = /^\d{1,7}$/.test(String(p.tutar)) ? +p.tutar : 0, kopek = /^\d{1,2}$/.test(String(p.kopek)) ? +p.kopek : 1;
  if (!puan || !tutar || !/^[a-z0-9]{8,30}$/.test(id) || !G.test(p.giris || '') || !G.test(p.cikis || '')) return cevap({ ok: false });
  // ad bağlantıdan gelir: yalnız harf, boşluk, nokta, kesme ve tire kalır (tabloda formüle dönüşemez)
  var ad = kelimeler(String(p.ad || '').replace(/[^A-Za-zÇĞİÖŞÜçğıöşüâîû .'-]/g, '').replace(/^[^A-Za-zÇĞİÖŞÜçğıöşü]+/, '').slice(0, 40)) || 'Adsız bağlantı';
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(GORUS_SEKME);
    if (!sh) {
      sh = ss.insertSheet(GORUS_SEKME, ss.getNumSheets());   // sona eklenir: ilk sekme form talepleridir
      sh.getRange(1, 1, 1, 8).setValues([['Zaman', 'Aile', 'Bıraktığı gün', 'Aldığı gün', 'Köpek', 'Tutar (TL)', 'Görüş (1 düşük – 10 fazla)', 'Kimlik']]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    if (!sh.getRange(1, 9).getValue()) sh.getRange(1, 9).setValue('Çubuktaki yolu').setFontWeight('bold');
    var yol = gorusYolu(p.iz);
    var son = sh.getLastRow(), sira = son > 1 ? sh.getRange(2, 8, son - 1, 1).getDisplayValues().map(function (r) { return r[0]; }).indexOf(id) : -1;
    if (sira < 0 && son > 2000) return cevap({ ok: false });
    var yer = sira < 0 ? son + 1 : sira + 2, onceki = sira < 0 ? 0 : +sh.getRange(yer, 7).getValue();
    var satir = [new Date(), ad, p.giris, p.cikis, kopek, tutar, puan, "'" + id, yol];
    if (sira < 0) sh.appendRow(satir); else sh.getRange(yer, 1, 1, 9).setValues([satir]);
    // herkese açık uç: günde en çok 10 e-posta (kota talep bildirimleriyle ortak). Posta gitmese de cevap tabloda durur
    var c = PropertiesService.getScriptProperties(), bugun = gunYazi(new Date()), s = String(c.getProperty('GORUS_POSTA') || '').split('|'), n = s[0] === bugun ? +s[1] : 0;
    if (onceki !== puan && n < 10) try {
      c.setProperty('GORUS_POSTA', bugun + '|' + (n + 1));
      MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), name: 'Site talepleri',
        subject: 'Ücret görüşü: ' + ad + ' · ' + puan + '/10',
        body: ad + ' ücrete ' + puan + ' verdi' + (onceki ? ' (önce ' + onceki + ' demişti)' : '') + '. 1 düşük, 10 fazla.\n' + (yol ? 'Çubuktaki yolu: ' + yol + '\n' : '') +
          p.giris.split('-').reverse().join('.') + ' – ' + p.cikis.split('-').reverse().join('.') + ' · ' + kopek + ' köpek · ' + tutar.toLocaleString('tr-TR') + ' TL\n\nBütün cevaplar: ' + ss.getUrl() + '#gid=' + sh.getSheetId() });
    } catch (x) { console.error(x); }
  } finally { lock.releaseLock(); }
  return cevap({ ok: true });
}
