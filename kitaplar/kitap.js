/* Dinlenen kitap.
   bolumler.json: bölümlerin sırası ve açılış günleri. metin ve ses alanı olan bölüm açıktır; olmayan soluk görünür.
   Yeni bölüm açmak: dosyaları koy, bolumler.json'da o bölüme sure, metin ve ses yaz. Başka bir şey değişmez.
   oysa-1.json: {sure, paragraflar:[{tur?, k:[[kelime, başlangıç, bitiş, işaret?], …]}]}
   işaret cümlenin son kelimesindedir. 1: paragraf ağırlığıyla bitiyor, 2: doğal durak.
   Temel kural: metin sayfa dolana kadar akar; dolmaya yakın yerler arasında ağır biten paragraf seçilir,
   o yoksa doğal durak, paragraf sonu, cümle sonu. Yalnız bir alt başlığın ya da bölümün son sayfası kısa kalabilir.
   İki sayfalı düzende bölüm sağ sayfadan başlar, gerekirse sol sayfa boş bırakılır.
   Cümlenin ortasında sayfa çevrilmez. */
{
  const $ = i => document.getElementById(i);
  const oda = $('oda'), ses = $('ses'), kitap = $('kitap'), yer = $('yer'), konum = $('konum'), durum = $('durum');
  const ANAHTAR = 'mck-oysa', sakin = matchMedia('(prefers-reduced-motion:reduce)'), yan = matchMedia('(min-width:560px) and (max-height:539px)');
  let P = [], K = [], sayfalar = [], acik = -1, simdi = -1, isaretli = [], sure = 1499, bekleyen = null, istendi = false, surukleme = false, sonKayit = 0, blobYolda = null, boy = '', donen = null, basladi = false, cift = false,
    bolumler = [], bolum = null, yazildi = false, sonda = false, bekleyis = 0, sira = 0, yukleme = 0, bekler = false, ilkSes = 0, sade = false;

  /* kalınan yer: bölüm, paragraf ve kelime. Ses yenilenip zamanlar kaysa da yerinde kalır */
  const oku = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { return {}; } };
  const kaydet = (t, bitti) => { sonKayit = Date.now(); if (!yazildi) return; const k = Math.max(0, bul(K.length, m => K[m][1] <= t + .04)), p = Math.max(0, bul(P.length, m => P[m].bas <= k)); try { localStorage.setItem(ANAHTAR, JSON.stringify({ b: bolum.no, k, p, i: k - P[p].bas, bitti: bitti ? 1 : 0 })); } catch (e) {} };
  /* Kayıtlı yer: paragraf ve içindeki kelime. Metinde kelime eklenip çıksa da paragraf yerinde kalır.
     Eski kayıtlarda yalnız kelimenin sırası (k) var; metin dosyasındaki "eski" listesi, yani önceki metnin paragraf başları, onu paragrafa çevirir */
  const kayitli = (y, eski) => {
    let p = y.p, i = y.i; if (p == null) { if (!eski) return y.k || 0; p = Math.max(0, bul(eski.length, m => eski[m] <= y.k)); i = y.k - eski[p]; }
    return P[p] ? P[p].bas + Math.min(Math.max(0, i), P[p].k.length - 1) : 0;
  };
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı'], bolumAdi = b => SIRA[b.no] + ' bölüm';
  const icinde = b => b.basliklar ? b.basliklar.join(', ') : bolumAdi(b);      /* bölümde ne var: kitabın kendi başlıkları */
  const AY = [['Ocak', 'ta'], ['Şubat', 'ta'], ['Mart', 'ta'], ['Nisan', 'da'], ['Mayıs', 'ta'], ['Haziran', 'da'], ['Temmuz', 'da'], ['Ağustos', 'ta'], ['Eylül', 'de'], ['Ekim', 'de'], ['Kasım', 'da'], ['Aralık', 'ta']];
  const hazir = b => !!(b && b.ses && b.metin);
  const gun = b => { const [y, a, g] = (b.tarih || '').split('-').map(Number); return a && new Date(y, a - 1, g) > new Date() ? g + ' ' + AY[a - 1][0] : ''; };
  const gunde = b => { const g = gun(b); return g ? g + '’' + AY[+b.tarih.split('-')[1] - 1][1] : 'hazırlanıyor'; };
  const sonraki = () => bolum && bolumler.find(b => b.no === bolum.no + 1);
  const sa = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + '.' + String(t % 60).padStart(2, '0'); };
  const soyle = s => { durum.textContent = $('sDurum').textContent = s || ''; durum.hidden = !s; };
  const etiket = s => ['oynat', 'sCal'].forEach(i => $(i).setAttribute('aria-label', s));
  const an = () => bekleyen ?? ses.currentTime;
  const kapali = () => !kitap.classList.contains('acik');
  const el = (ad, sinif, yazi) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };

  /* ---------- sayfa sesi: kısık, dört ayrı hâl, art arda aynısı gelmez ---------- */
  let ac = null, hisirti = [], sonHisirti = -1;
  function sesAc() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try { ac = new C(); } catch (e) { return; }
    [1, 2, 3, 4].forEach(i => fetch(`sayfa-${i}.mp3`).then(r => r.arrayBuffer()).then(b => new Promise((t, h) => ac.decodeAudioData(b, t, h))).then(b => hisirti.push(b)).catch(() => {}));
  }
  function sayfaSesi() {
    if (!ac || !hisirti.length || document.hidden || kapali()) return;
    let i; do i = Math.floor(Math.random() * hisirti.length); while (i === sonHisirti && hisirti.length > 1);
    sonHisirti = i;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = hisirti[i]; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = .14 + Math.random() * .05;
    s.connect(g); g.connect(ac.destination); s.start();
  }

  /* ---------- dizgi ---------- */
  const cumleSonu = w => /[.?!…][”"’]?$/.test(w);
  const sinif = (p, a) => [P[p].tur || '', a > 0 ? 'devam' : '', !P[p].tur && P[p - 1].tur ? 'ilk' : ''].join(' ').trim();
  function parca(p, a, b) {            /* paragrafın a..b kelimeleri */
    const e = el('p', sinif(p, a));
    for (let i = a; i < b; i++) { const s = el('span', '', P[p].k[i][0]); s.dataset.i = P[p].bas + i; if (i > a) e.append(' '); e.append(s); }
    return e;
  }
  function olculer() {
    const g = oda.clientWidth, y = oda.clientHeight, r = document.documentElement.style;
    const dar = yan.matches; cift = dar ? g >= 800 : g >= 900 && y >= 560;
    const alt = dar ? 8 : cift ? 128 : 108, h0 = y - alt - (cift && !dar ? 34 : 8);     /* dar: telefon yan, düğmeler kitabın yanında */
    const w = Math.round(dar ? (cift ? Math.min((g - 276) / 2, 400) : Math.min(g - 276, h0 * 1.15)) : cift ? Math.min((g - 90) / 2, h0 * .7, 540) : Math.min(g - 14, h0 * .8, 520));
    const fs = dar ? 16 : cift ? Math.max(17, Math.min(20.5, w / 24.5)) : w < 340 ? 15.5 : w > 440 ? 18.5 : 16.5, lh = Math.round(fs * 1.4 * 2) / 2;
    const ust = dar ? 36 : cift ? 54 : 42, dip = dar ? 30 : cift ? 48 : 36, n = Math.floor((h0 - ust - dip) / lh), h = n * lh + ust + dip;
    const v = { w: w + 'px', h: h + 'px', fs: fs + 'px', lh: lh + 'px', ust: ust + 'px', dip: dip + 'px', ic: (cift && !dar ? w * .115 : w < 340 ? 20 : 25) + 'px', y: (cift && !dar ? 26 : 7) + (h0 - h) / 2 + 'px', en: (cift ? 2 * w : w) + 'px', sol: Math.round((g - (cift ? 2 * w : w) - 248) / 2) + 'px', kap: Math.max(100, w * 1.467 / h * 100) + '%', in: n < 14 ? .5 : 3 };
    for (const a in v) r.setProperty('--' + a, v[a]);
    oda.classList.toggle('cift', cift);
    return { ad: [w, lh, n, cift].join(), sinir: n * lh + 2, lh };
  }
  function diz(cevir) {
    const o = olculer(); if (o.ad === boy || !P.length) return; boy = o.ad;
    const kap = el('div', 'olcu'), g = el('div', 'govde'), sinir = o.sinir; kap.append(g); kitap.append(kap);
    sayfalar = [];
    let blok = [];
    P.forEach((p, i) => { if (blok.length && p.tur === 'bolum') { bol(blok); blok = []; } blok.push(i); });
    bol(blok); sagdan(); kap.remove(); acik = -1;

    function sagdan() { if (cift && sayfalar.length % 2) sayfalar.push({ bos: 1, p: [] }); }      /* sonraki sayfa sağa gelsin */
    function bol(ps) {                 /* bir bölüm başlığından öbürüne; yeni bölüm yeni sayfadan başlar */
      if (P[ps[0]].tur === 'yazar') { sayfalar.push({ baslik: 1, p: ps.map(i => [i, 0, P[i].k.length]) }); return; }
      sagdan(); const c = [];          /* cümleler: [paragraf, a, b, paragraf sonu mu, işaret, metin] */
      ps.forEach(i => { const q = P[i].k; let a = 0; q.forEach((w, j) => { const son = j === q.length - 1; if (son || (!P[i].tur && cumleSonu(w[0]))) { c.push([i, a, j + 1, son, w[3] || 0, q.slice(a, j + 1).map(x => x[0]).join(' ')]); a = j + 1; } }); });
      const N = c.length, en = [0, 1].map(() => Array(N + 1).fill(Infinity)), nx = [[], []]; en[0][N] = en[1][N] = 0;
      for (let a = N - 1; a >= 0; a--) {
        g.replaceChildren(); let p = null, pi = -1, bas = 0;      /* bas: sayfadaki son alt başlığın bittiği yer */
        for (let b = a + 1; b <= N; b++) {
          const s = c[b - 1];
          if (s[0] !== pi) { pi = s[0]; p = el('p', sinif(pi, s[1])); g.append(p); } else p.append(' ');
          p.append(s[5]);
          const h = g.offsetHeight; if (h > sinir && b > a + 1) break;
          const bos = 1 - h / sinir, tur = P[s[0]].tur, kalan = (sinir - h) / o.lh; if (tur) bas = h;
          const biter = b < N && P[c[b][0]].tur === 'ara';                                          /* alt başlık burada bitiyor */
          const bosluk = b === N ? Math.max(0, 6 - h / o.lh) * 3                                    /* son sayfada bir iki satır kalmasın */
            : (kalan < 1.5 ? 0 : 300 * Math.pow(bos, 2.6) * (biter ? .35 : 1)) + (tur ? 60 : 0)
              + (bas && h - bas < 3.5 * o.lh ? 25 : 0) + (!s[3] && p.offsetHeight < 1.5 * o.lh ? 4 : 0);      /* alt başlık da, paragrafın ilk satırı da sayfa dibinde yalnız kalmasın */
          const yer = b === N || tur || biter || s[4] === 1 ? 0 : s[4] === 2 ? 1 : s[3] ? 2 : 3;
          /* yaprak sağ sayfanın sonunda döner: orada ağır ya da doğal durak aranır. Soldan sağa geçiş çevirme değildir, her cümle sonu olur */
          [[0, .5, 1, 2], cift ? [0, 1.5, 9, 14] : [0, 1.5, 7, 22]].forEach((ceza, sag) => {
            const m = bosluk + ceza[yer] + en[cift ? 1 - sag : sag][b]; if (m < en[sag][a]) { en[sag][a] = m; nx[sag][a] = b; }
          });
        }
      }
      for (let a = 0, sag = 1, b; a < N; a = b, sag = cift ? 1 - sag : 1) {
        b = nx[sag][a];
        const s = [];
        for (let q = a; q < b; q++) { const x = c[q], y = s[s.length - 1]; if (y && y[0] === x[0]) y[2] = x[2]; else s.push([x[0], x[1], x[2]]); }
        sayfalar.push({ p: s, isaret: c[b - 1][4], psonu: c[b - 1][3], dolu: 0 });
      }
    }
    sayfalar.forEach((s, i) => {
      if (s.bos) return;
      const ilk = s.p[0], son = s.p[s.p.length - 1]; s.a = P[ilk[0]].bas + ilk[1]; s.b = P[son[0]].bas + son[2] - 1; s.no = cift ? i + 1 : i;      /* tek sayılar sağda */
      for (let q = ilk[0]; q >= 0; q--) if (P[q].tur === 'bolum') { s.ad = duz(P[q]); break; }
      s.acar = P[ilk[0]].tur === 'bolum';
    });
    /* çevirme anı: son kelimenin bitişiyle sonraki kelimenin başlangıcı arasındaki sessizlik */
    const dolu = sayfalar.filter(s => !s.bos);
    dolu.forEach((s, i) => { const y = dolu[i + 1]; if (!i) s.t = 0; if (y) { const u = K[s.b][2], v = K[y.a][1]; y.t = Math.min(u + Math.min(.3, Math.max(0, v - u) * .22), v - .03); } });
    sayfalar.forEach((s, i) => { if (s.bos) { const y = sayfalar[i + 1]; s.t = y ? y.t : Infinity; s.a = y ? y.a : K.length; s.b = s.a - 1; } });      /* boş sayfa karşısındakiyle birlikte gelir */
    sayfalar.push({ son: 1, p: [], a: K.length, b: K.length, t: Infinity });
    if (cift) sayfalar.unshift({ bos: 1, p: [], a: -1, b: -1, t: -1 });
    simdi = -1; ciz(an(), !cevir);
  }
  const duz = p => p.k.map(w => w[0]).join(' ').replace(/\u00ad/g, '');
  function sayfaYap(i) {
    const s = sayfalar[i], solda = cift && i % 2 === 0;
    if (!s) return el('article', 'sayfa' + (solda ? ' solda' : ''));
    const e = el('article', 'sayfa' + (s.baslik ? ' baslik' : s.son ? ' son' : '') + (solda ? ' solda' : '')), g = el('div', 'govde');
    if (s.son) { g.append(...sonYazi()); e.append(g); return e; }
    if (!s.baslik && !s.bos) { if (!s.acar) e.append(el('div', 'bas', cift && solda ? 'Oysa' : s.ad)); e.append(el('div', 'no', s.no)); }
    g.append(...s.p.map(x => parca(...x))); e.append(g); return e;
  }

  /* Bölümün ardındaki yaprak: sonraki bölüm açıksa Devam et, değilse günü */
  function sonYazi() {
    const s = sonraki(); if (!s) return [el('p', 'ad2', 'Son')];
    if (!hazir(s)) return [el('p', 'ad2', bolumAdi(s)), el('p', 'gun', gunde(s))];
    const b = el('button', 'devamet', 'Devam et'); b.type = 'button'; return [el('p', 'ad2', bolumAdi(s)), b];
  }
  yer.addEventListener('click', e => { if (sonda && e.target.closest('.devamet')) bolumAc(sonraki(), true); });
  async function sonaGel() {           /* son cümle biraz havada kalsın, sonra yaprak döner */
    const n = ++sira; clearTimeout(bekleyis);
    await Promise.all([new Promise(t => { bekleyis = setTimeout(t, 2600); }), listeOku()]);
    if (n !== sira || !ses.paused || !sondaMi(an())) return;
    sonda = true; kitap.classList.add('bitti'); ciz(sure);
    yer.querySelectorAll('.sayfa.son .govde').forEach(g => g.replaceChildren(...sonYazi())); sozSon();
  }
  const sondaMi = t => t > sure - 5;
  function sondanCik() { sira++; sonda = false; kitap.classList.remove('bitti'); $('sozSon').hidden = true; $('soz').hidden = false; }

  /* ---------- sayfayı çevirme ----------
     acik: görünen tek sayfanın, geniş ekranda sağdaki sayfanın sırası */
  const sag = i => cift ? i | 1 : i;
  /* Yaprak on iki şerittir ve her şeritte sayfanın bir kopyası durur. Kopyada kelimelerin tek tek durması gerekmez; yalnız okunan yerdekiler kalır */
  const sadelestir = e => { e.querySelectorAll('[data-i]').forEach(k => { if (Math.abs(k.dataset.i - simdi) > 3) k.replaceWith(k.textContent); }); e.normalize(); };
  function goster(i, sessiz) {
    i = sag(i);
    if (i === acik || (!sayfalar[i] && !sayfalar[i - 1])) return;
    secBirak();
    const ileri = i > acik, eskiSira = acik, yeniler = cift ? [sayfaYap(i - 1), sayfaYap(i)] : [sayfaYap(i)];
    if (donen) donen();
    const ilkKez = !yer.querySelector('.sayfa'); acik = i;
    if (sessiz || ilkKez || kapali() || sakin.matches || document.hidden) { yer.replaceChildren(...yeniler); isaretle(simdi); return; }
    sayfaSesi();
    const onSira = ileri ? eskiSira : i, S = 12, w = yer.offsetWidth;      /* yaprağın ön yüzü */
    const eski = onSira < 0 && [...yer.children].map(x => x.cloneNode(true));                      /* bölüm değişirken eski yaprak döner */
    const on0 = eski ? eski[eski.length - 1] : sayfaYap(onSira), ar0 = cift ? sayfaYap(onSira + 1) : null;
    const alttaki = cift ? [eski ? eski[0] : sayfaYap(ileri ? eskiSira - 1 : i - 1), sayfaYap(ileri ? i : eskiSira)] : [sayfaYap(ileri ? i : eskiSira)];
    const karart = el('div', 'karart'), yaprak = el('div', 'yaprak'), serit = []; let ana = yaprak;
    sadelestir(on0); if (ar0) sadelestir(ar0);
    for (let k = 0; k < S; k++) {
      const s = el('div', 'serit'), on = el('div', 'yuz'), ar = el('div', 'yuz arka-yuz'), kop = on0.cloneNode(true);
      s.style.width = w / S + 'px'; s.style.left = k ? w / S + 'px' : 0; kop.style.left = -k * w / S + 'px'; on.append(kop);
      if (ar0) { const a = ar0.cloneNode(true); a.style.left = -(w - (k + 1) * w / S) + 'px'; ar.append(a); }
      on.append(el('div', 'golgelik')); ar.append(el('div', 'golgelik')); s.append(on, ar); ana.append(s); ana = s; serit.push([s, on, ar]);
    }
    yaprak.setAttribute('aria-hidden', 'true');
    yer.replaceChildren(...alttaki, karart, yaprak); isaretle(simdi);
    /* bütün kareler baştan hesaplanır, çizmesi tarayıcıya kalır; sayfa o sırada sesi izlese de yaprak takılmaz */
    const SURE = 1100, N = 44, ak = [], oynat = (e, kareler) => ak.push(e.animate(kareler, { duration: SURE, fill: 'both' }));
    const an1 = Array.from({ length: N + 1 }, (_, i) => {
      const u = i / N, h = u < .5 ? 2.6 * u * u * (1 - .46 * u) : 1 - Math.pow(1 - u, 2.4) * 2.639;   /* ağır kalkar, yumuşak yatar */
      const e = Math.min(1, Math.max(0, h)), q = ileri ? e : 1 - e; return { q, kiv: Math.sin(Math.PI * q) };
    });
    serit.forEach(([s, on, ar], k) => {
      const g = .04 + .02 * k, g2 = g + .02; on.style.setProperty('--g', g); on.style.setProperty('--g2', g2); ar.style.setProperty('--g', g2 * .7); ar.style.setProperty('--g2', g * .7);
      oynat(s, an1.map(({ q, kiv }) => { const buk = (ileri ? 1 : -1) * kiv * 5, aci = k ? buk * (1 - k / S * .5) : -180 * q - buk * 3.2; return { transform: `rotateY(${Math.max(-180, Math.min(k ? 40 : 0, aci))}deg)` }; }));
      [on, ar].forEach(y => oynat(y.lastChild, an1.map(({ kiv }) => ({ opacity: kiv }))));
    });
    oynat(karart, an1.map(({ q }) => ({ opacity: .7 * (1 - q) * Math.min(1, q * 5) })));
    const bitir = () => { if (donen !== bitir) return; donen = null; clearTimeout(emniyet); ak.forEach(a => a.cancel()); yer.replaceChildren(...yeniler); isaretle(simdi); };
    const emniyet = setTimeout(bitir, SURE + 400); donen = bitir; ak[0].onfinish = bitir;
  }
  function isaretle(i) {
    isaretli.forEach(e => e.classList.remove('s'));
    isaretli = basladi && !bekler && i >= 0 ? [...yer.querySelectorAll(`.sayfa [data-i="${i}"]`)] : [];
    isaretli.forEach(e => e.classList.add('s'));
  }

  /* ---------- sesin anına göre çizim ---------- */
  const bul = (n, f) => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (f(m)) a = m + 1; else b = m; } return a - 1; };
  const sayfaAn = t => sonda ? sayfalar.length - 1 : Math.max(0, bul(sayfalar.length, m => sayfalar[m].t <= t + .02));
  function ciz(t, sessiz) {
    if (!sayfalar.length || !yazildi) return;
    if (sonda && !sondaMi(t)) sondanCik();      /* ses kilit ekranından, kulaklıktan baştan başlatılsa da sayfa sesle gider */
    if (!surukleme) { konum.value = t; cubuk(t); }
    const w = bul(K.length, m => K[m][1] <= t + .04), s = sayfaAn(t);
    if (w !== simdi) { simdi = w; isaretle(w); }
    if (sade) sozCiz(t, w);
    goster(s, sessiz);
  }
  const sKonum = $('sKonum');
  function cubuk(t) { [konum, sKonum].forEach(k => { k.style.setProperty('--p', t / sure * 100 + '%'); k.setAttribute('aria-valuetext', sa(t) + ' / ' + sa(sure)); }); if (!surukleme) sKonum.value = t; $('gecen').textContent = $('sGecen').textContent = sa(t); }

  /* ---------- basit dinleme ekranı ----------
     Masadaki kitabın fotoğrafı yerinde durur; altında okunan satır, çal düğmesi. Satırlar sesle yukarı akar, söylenen kelime koyulaşır.
     Kitap bu ekranın üstünde açılır, kapanınca buraya döner; ikisi aynı sesi izler. */
  let satirlar = [], satir = -1, sozEn = '';
  function sozKur() {                  /* metni satırlara böler: her satır tek satıra sığar, cümle ve virgül yerleri gözetilir */
    const k = $('soz'), st = getComputedStyle(k), en = k.clientWidth - 4, yeni = en + '/' + st.fontSize + '/' + (bolum && bolum.no) + '/' + K.length;
    if (!K.length || en < 50 || yeni === sozEn) return; sozEn = yeni; satirlar = []; satir = -1;
    const c = document.createElement('canvas').getContext('2d'), yaziT = (P, it) => { c.font = `${it ? 'italic ' : ''}400 ${st.fontSize} ${st.fontFamily}`; return P.k.map(w => c.measureText(duzK(w[0]) + ' ').width); };
    P.forEach(p => {
      const g = yaziT(p, p.tur), n = p.k.length, m = Array(n + 1).fill(Infinity), nx = []; m[n] = 0;
      for (let a = n - 1; a >= 0; a--) for (let b = a + 1, w = 0; b <= n; b++) {
        w += g[b - 1]; if (w > en && b > a + 1) break;
        let ic = 0; for (let q = a; q < b - 1; q++) if (cumleSonu(p.k[q][0])) ic += .55;                /* satırın ortasında cümle bitmesin */
        const sonk = p.k[b - 1][0], bos = Math.max(0, 1 - w / en), ceza = (b === n || cumleSonu(sonk) ? 0 : /[,:;]["”’]?$/.test(sonk) ? .12 : .4) + bos * bos * (b === n ? .3 : .8) + (b - a === 1 && n > 1 ? .5 : 0) + ic * 1.3 + .5;
        if (ceza + m[b] < m[a]) { m[a] = ceza + m[b]; nx[a] = b; }
      }
      for (let a = 0; a < n; a = nx[a]) satirlar.push({ a: p.bas + a, b: p.bas + nx[a], tur: p.tur });
    });
    satirlar.forEach((x, i) => { const v = K[x.a][1], u = i ? K[x.a - 1][2] : 0; x.t = i ? Math.max(u, v - .35) : 0; });      /* sıradaki satır, sesinden az önce yerine gelir */
    $('akan').replaceChildren(...satirlar.map(x => el('p', x.tur ? 'baslikli' : '', K.slice(x.a, x.b).map(w => duzK(w[0])).join(' '))));
  }
  const duzK = w => w.replace(/\u00ad/g, '');
  function sozCiz(t, w) {
    if (!satirlar.length || sonda) return;
    const i = Math.max(0, bul(satirlar.length, m => satirlar[m].t <= t)), a = $('akan'), c = a.children;
    if (i !== satir) {
      const eski = c[satir], x = satirlar[i], yakin = Math.abs(i - satir) < 3; a.classList.toggle('atla', !yakin);
      if (eski) { eski.textContent = eski.textContent; eski.className = eski.className.replace(/ ?simdi/, ''); }
      const e = c[i]; e.replaceChildren(...K.slice(x.a, x.b).flatMap((q, n) => [el('span', '', duzK(q[0])), ' '])); e.className += ' simdi';
      a.style.transform = `translateY(calc(var(--sh) * ${-i}))`; satir = i; a.dataset.w = '';
    }
    if (a.dataset.w !== String(w)) { a.dataset.w = w; [...c[i].children].forEach((e, n) => e.classList.toggle('s', satirlar[i].a + n <= w)); }
  }
  function sozSon() {
    const s = sonraki(), e = $('sozSon'); e.replaceChildren(el('p', '', s ? bolumAdi(s) : 'Son'));
    if (s && hazir(s)) { const b = el('button', 'devamet', 'Devam et'); b.type = 'button'; b.onclick = () => bolumAc(s, true); e.append(b); } else if (s) e.append(el('p', 'gun', gunde(s)));
    e.hidden = false; $('soz').hidden = true;
  }

  /* ---------- ses ---------- */
  function tamamini() {                /* sunucu ileri sarmaya izin vermiyorsa sesin tamamı indirilir */
    if (blobYolda) return;
    const hangi = bolum; soyle('Ses yükleniyor…'); ses.pause();
    blobYolda = fetch(bolum.ses).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => {
      if (hangi !== bolum) return; bekleyen = an(); ses.src = URL.createObjectURL(b); ses.load(); soyle(''); if (istendi && !bekler) cal();
    }).catch(() => { if (hangi !== bolum) return; blobYolda = null; soyle('Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin.'); });
  }
  /* Telefon sesi yalnız dokunuşla açar: dokunuşta ses sessizce açılıp durdurulur, kitap yerleşince sakince çalar */
  function kilitAc() { istendi = bekler = true; clearTimeout(ilkSes); sesAc(); document.body.classList.add('caliyor'); ses.preload = 'auto'; ses.muted = true; const p = ses.play(); if (p) p.catch(() => {}); ses.pause(); if (bekleyen !== null && ses.readyState >= 1) uygula(); }
  function vazgec() { clearTimeout(ilkSes); bekler = istendi = false; ses.muted = false; document.body.classList.remove('caliyor'); }
  const sakince = ms => { clearTimeout(ilkSes); ilkSes = setTimeout(() => { if (bekler) yazildi ? cal() : sakince(300); }, ms); };
  function cal() { clearTimeout(ilkSes); bekler = false; ses.muted = false; istendi = true; sesAc(); if (bekleyen !== null && ses.readyState >= 1) uygula(); if (blobYolda && !ses.src.startsWith('blob:')) return; const p = ses.play(); if (p) p.catch(e => { if (e.name === 'NotAllowedError') vazgec(); });
  }
  function uygula() {
    if (bekleyen === null) return;
    const s = ses.seekable, t = bekleyen;
    if (t > 0 && !ses.src.startsWith('blob:') && (!s.length || s.end(s.length - 1) < t)) { if (istendi) tamamini(); return; }
    ses.currentTime = t; bekleyen = null;
  }
  function git(t) { sondanCik(); t = Math.min(Math.max(0, t), sure - .5); bekleyen = t; if (ses.readyState >= 1) uygula(); ciz(t); kaydet(t); }
  ses.onloadedmetadata = uygula;
  ses.onplay = () => { if (!sade && (!basladi || kapaniyor)) return ses.pause();      /* kulaklık ya da kilit ekranı, kitap masadayken çalmaz */
    if (bekler || ses.paused) return; secBirak(); document.body.classList.add('caliyor'); etiket('Duraklat'); requestAnimationFrame(akis); };
  ses.onpause = () => { if (bekler) return; document.body.classList.remove('caliyor'); etiket('Dinle'); if (bekleyen === null && !ses.ended && yazildi) kaydet(ses.currentTime); };
  ses.onended = () => { if (!sondaMi(ses.currentTime)) return;      /* iPhone ses daha başlarken de "bitti" diyebiliyor */
    istendi = false; kaydet(sure, true); sonaGel(); };
  ses.onwaiting = () => { if (!bekler) soyle('Ses yükleniyor…'); };
  ses.onplaying = () => { if (bekler) return; soyle(''); isaretle(simdi); };
  ses.ontimeupdate = () => { if (bekleyen !== null) return; ciz(ses.currentTime); if (!ses.paused && Date.now() - sonKayit > 5000) kaydet(ses.currentTime); };
  ses.onerror = () => { if (!ses.src.startsWith('blob:')) tamamini(); else soyle('Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin.'); };
  function akis() { if (ses.paused) return; if (bekleyen === null) ciz(ses.currentTime); requestAnimationFrame(akis); }

  /* ---------- masadaki kitap: kapağın fotoğraftaki dört köşesi ---------- */
  const KOSE = [[137, 1010], [622, 915.5], [884.5, 1443], [290, 1557]], FW = 1080, FH = 1650, DIKEY = 1;      /* DIKEY: kitap.css'teki object-position ile aynı */
  function masada() {                  /* fotoğraf kutusuna göre */
    const f = $('foto'), W = f.offsetWidth, H = f.offsetHeight, s = Math.max(W / FW, H / FH), x = (W - FW * s) / 2, y = (H - FH * s) * DIKEY;
    return KOSE.map(([a, b]) => [a * s + x, b * s + y]);
  }
  function yerlestir() { const k = masada(), x = k.map(p => p[0]), y = k.map(p => p[1]), m = $('masadaki').style; m.left = Math.min(...x) + 'px'; m.top = Math.min(...y) + 'px'; m.width = Math.max(...x) - Math.min(...x) + 'px'; m.height = Math.max(...y) - Math.min(...y) + 'px'; }
  function izdusum([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {     /* birim kareyi dört köşeye oturtan dönüşüm */
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
    return [x1 - x0 + g * x1, x3 - x0 + k * x3, x0, y1 - y0 + g * y1, y3 - y0 + k * y3, y0, g, k];
  }
  /* Kitap masadan ele gelir; geri: elden masaya döner. Bütün yol baştan hesaplanıp tarayıcıya verilir:
     kareleri o çizer, sayfa o sırada başka iş yapsa da kitap takılmaz. */
  const UCUS = 1050;
  let ucanlar = [];
  function ucur(geri, sonra) {
    oda.classList.toggle('oku', !geri); $('perde').classList.toggle('indi', !geri);
    if (sakin.matches) { kitap.classList.toggle('hazir', !geri); return sonra(); }
    const k = $('kapak'), w = k.offsetWidth, h = k.offsetHeight, f = $('foto').getBoundingClientRect(), o = oda.getBoundingClientRect();
    const x = kitap.offsetLeft - (cift ? kitap.offsetWidth / 2 : 0) + k.offsetLeft, y = kitap.offsetTop + k.offsetTop, b = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    const gor = yan.matches ? 100 / parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kap')) : 1, v0 = (1 - gor) * .38, M = izdusum(masada());      /* kapağın görünen parçası, fotoğraftaki kapakta tam kendi yerine oturur */
    const a = [[0, v0], [1, v0], [1, v0 + gor], [0, v0 + gor]].map(([p, q]) => { const z = M[6] * p + M[7] * q + 1; return [(M[0] * p + M[1] * q + M[2]) / z + f.left - o.left, (M[3] * p + M[4] * q + M[5]) / z + f.top - o.top]; });
    const yol = Array.from({ length: 61 }, (_, i) => {
      const q = (geri ? 60 - i : i) / 60, e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, kalk = Math.sin(Math.PI * e) * -18;
      const m = izdusum(a.map((p, n) => [p[0] + (b[n][0] - p[0]) * e, p[1] + (b[n][1] - p[1]) * e + kalk]));
      return { transform: `matrix3d(${[m[0] / w, m[3] / w, 0, m[6] / w, m[1] / h, m[4] / h, 0, m[7] / h, 0, 0, 1, 0, m[2], m[5], 0, 1].map(v => +v.toFixed(10)).join()}) translate(${-x}px,${-y}px)` };
    });
    oda.classList.add('yolda'); if (!geri) { kitap.classList.add('hazir', 'masada'); kitap.offsetWidth; } kitap.classList.toggle('masada', !!geri);
    const sec = { duration: UCUS, fill: 'both' };
    ucanlar = [$('el').animate(yol, sec), $('kalkis').animate(geri ? [{ opacity: 0 }, { opacity: 0, offset: .72 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0, offset: .28 }, { opacity: 0 }], sec)];
    let bitti = false; const bitir = () => { if (bitti) return; bitti = true; if (geri) kitap.classList.remove('hazir'); ucanlar.forEach(u => u.cancel()); sonra(); setTimeout(() => { if (!yolda) oda.classList.remove('yolda'); }, 1000); };
    ucanlar[0].onfinish = bitir; setTimeout(bitir, UCUS + 400);
  }

  /* ---------- kapak ve düğmeler ---------- */
  const sayfayiKoy = () => { yer.replaceChildren(); acik = -1; goster(sayfaAn(an()), true); };      /* kitap kapalıyken hazırlanır, kapak açılırken iş çıkmaz */
  function kapagi(a) {
    if (a && !yer.firstChild) sayfayiKoy();
    kitap.classList.toggle('acik', a); yer.inert = !a; fihrist(false);
    if (a) sayfaSesi();
  }
  /* "Devam et" kalınan paragrafın başından sürer */
  const parBasi = t => { const p = P.filter(p => K[p.bas][1] <= t + .04).pop(); return p ? K[p.bas][1] : 0; };
  /* Açılış ve kapanış. Telefonun geri tuşu da kitabı kapatır */
  let yolda = false, kapansin = false, kapaniyor = false, sadeBiraksin = false, katman = 0;      /* katman: kitap geçmişte kaçıncı adımda; basit ekran hep birincidir */
  const derin = () => (history.state && history.state.kitap) || 0;
  const ekle = n => { try { history.pushState({ kitap: n }, '', '#oysa'); } catch (e) {} };
  const geriGit = n => { const k = derin() - n; if (k > 0) try { history.go(-k); } catch (e) {} };
  function sadeAc() {
    if (basladi || yolda || sade) return;
    sade = true; ekle(1); sondanCik(); document.body.classList.add('sade'); $('dinleti').hidden = false; $('masadaki').disabled = true; scrollTo(0, 0);
    yerlestir(); sozKur(); if (yazildi) { ciz(an(), true); cal(); } else { kilitAc(); sakince(0); }
    $('sCal').focus({ preventScroll: true });
  }
  function sadeBirak() {
    if (!sade) return; if (basladi) { sadeBiraksin = true; return; }
    const bitti = sonda || ses.ended, t = yazildi ? parBasi(an()) : an();
    vazgec(); ses.pause(); soyle(''); sade = sadeBiraksin = false; sondanCik();
    bekleyen = bitti ? 0 : t; if (ses.readyState >= 1) uygula(); if (!bitti) kaydet(t);
    document.body.classList.remove('sade'); $('dinleti').hidden = true; $('masadaki').disabled = false; geriGit(0); simdi = satir = -1; ciz(an(), true); yerlestir();
    const s = sonraki(); if (bitti && hazir(s)) bolumAc(s, false).then(girisYaz); else girisYaz();
    $('dinle').focus({ preventScroll: true });
  }
  function basla() {
    if (basladi || yolda) return;
    basladi = yolda = true; kapansin = false; document.body.classList.add('okuyor'); $('sayfa').inert = true; $('kumanda').inert = false;
    katman = sade ? 2 : 1; ekle(katman); const surer = sade;      /* basit ekrandan gelince ses sürer, durmuşsa durur */
    if (!surer) sondanCik(); sayfayiKoy(); if (!surer) kilitAc();
    ucur(false, () => { yolda = false; if (kapansin) return birak(); kapagi(true); if (!surer) sakince(sakin.matches ? 900 : 2250); });
  }
  function birak() {                   /* kitabı masaya koyar. Basit ekrandan açılmışsa oraya döner ve ses sürer; değilse ses durur, yer saklanır */
    if (!basladi) return;
    if (yolda) { kapansin = true; return; }
    secBirak(); if ($('onizle').open) $('onizle').close();
    const bitti = sonda || ses.ended, t = yazildi ? parBasi(an()) : an();
    yolda = kapaniyor = true; const don = sade; if (!don) { vazgec(); ses.pause(); soyle(''); } if (!bitti && !don) { bekleyen = t; if (ses.readyState >= 1) uygula(); kaydet(t); }
    $('kumanda').inert = true; kapagi(false); girisYaz(); geriGit(katman - 1);
    setTimeout(() => ucur(true, () => {
      yolda = basladi = kapaniyor = false; document.body.classList.remove('okuyor'); $('sayfa').inert = false;
      if (don) { kitap.classList.remove('bitti'); $('sCal').focus({ preventScroll: true }); if (sadeBiraksin) sadeBirak(); return; }
      sondanCik(); if (bitti) { bekleyen = 0; if (ses.readyState >= 1) uygula(); }
      simdi = -1; ciz(an(), true);
      const s = sonraki(); if (bitti && hazir(s)) bolumAc(s, false).then(girisYaz); else girisYaz();
      $('dinle').focus({ preventScroll: true });
    }), sakin.matches ? 0 : 1250);
  }
  addEventListener('popstate', () => { const n = derin(); if (basladi && !kapaniyor && n < katman) birak(); if (sade && n < 1) sadeBirak(); if (n && !sade && !basladi) geriGit(0); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sade && !basladi) sadeBirak(); });
  /* Kitap açıkken sayfa yenilenmişse ya da başka sayfadan dönülmüşse, fazla kalan geçmiş adımı silinir */
  if (location.hash === '#oysa') try { if (derin()) history.go(-derin()); else history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  /* Düğme ne yapacağını söyler. Sonraki bölümün günü düğmede değil, bölüm listesinde durur */
  function girisYaz() {
    if (!bolum) return;                /* liste daha gelmedi; gelince yazılır */
    const y = oku(), t = an(), yarim = t > 12 && t < sure - 1, bitti = y.bitti && y.b === bolum.no;
    $('dinleYazi').textContent = yarim ? 'Devam et' : bitti ? 'Yeniden dinle' : bolumAdi(bolum).replace('bölüm', 'bölümü') + ' dinle';
    $('kaldi').textContent = yarim ? sa(t) + ' / ' + sa(sure) : Math.round(sure / 60) + ' dk';
    $('bastan').hidden = !yarim;
    let kisim = '';
    $('bolumListe').replaceChildren(...bolumler.map(b => {
      const li = el('li'), acik = hazir(b), d = el(acik ? 'button' : 'div', acik ? '' : 'soluk'); if (acik) d.type = 'button';
      d.append(el('i', '', b.no), el('span', '', icinde(b)), el('b', '', acik ? Math.round(b.sure / 60) + ' dk' : gun(b) || 'hazırlanıyor'));
      if (acik) d.onclick = () => { if (b.no !== bolum.no) bolumAc(b, false); sadeAc(); };
      if (b.kisim && b.kisim !== kisim) li.append(el('div', 'kisim', kisim = b.kisim));
      li.append(d); return li;
    }));
  }
  $('bolumlerAc').onclick = () => { const a = $('bolumListe').hidden; $('bolumListe').hidden = !a; $('bolumlerAc').setAttribute('aria-expanded', a); };
  $('kitaplar').onclick = e => { e.preventDefault(); if (basladi) { if (sade) sadeBiraksin = true; birak(); } else if (sade) sadeBirak(); else scrollTo({ top: 0, behavior: sakin.matches ? 'auto' : 'smooth' }); };
  function fihrist(a) { if (a) secBirak(); $('fihrist').hidden = !a; $('bol').setAttribute('aria-expanded', a); }
  $('dinle').onclick = sadeAc; $('masadaki').onclick = $('sKitap').onclick = basla; $('sKapat').onclick = sadeBirak;
  $('bastan').onclick = () => { git(0); sadeAc(); };
  $('kumanda').inert = true;
  $('kapat').onclick = birak;
  $('bol').onclick = () => fihrist($('fihrist').hidden);
  $('oynat').onclick = $('sCal').onclick = () => { if (bekler) return vazgec(); if (ses.paused) { if (sonda && hazir(sonraki())) return bolumAc(sonraki(), true); if (ses.ended || an() > sure - 1) git(0); cal(); } else { istendi = false; ses.pause(); } };
  $('geri').onclick = $('sGeri').onclick = () => git(an() - 15);
  $('ileri').onclick = $('sIleri').onclick = () => git(an() + 15);
  [konum, sKonum].forEach(k => { k.oninput = () => { surukleme = true; cubuk(+k.value); }; k.onchange = () => { surukleme = false; git(+k.value); }; });

  /* ---------- sevilen cümleyi paylaşma ----------
     Parmağı cümlenin üstünde tutmak (farede sürüklemek) cümleyi seçer, ses durur. Seçim cümle cümle büyür, paragrafı aşmaz.
     Seçim yokken sıradan dokunuş yine hiçbir şey yapmaz. */
  const BAG = 'https://mehmetcihatkeles.com/kitaplar/';
  let sec = null, basili = null;       /* sec: {p, a, b, ilk, caldi}; a ve b paragrafın içindeki kelimeler, b dahil */
  const secSil = () => { yer.querySelectorAll('mark').forEach(m => m.replaceWith(...m.childNodes)); yer.querySelectorAll('.sec').forEach(e => e.classList.remove('sec')); };
  function secBirak() { if (!sec) return; sec = null; $('secim').hidden = true; secSil(); }
  function secBitir() { const c = sec && sec.caldi; secBirak(); if (c) cal(); }
  function kelimede(x, y, yakin) {     /* parmağın altındaki, yoksa en yakın kelime */
    let en = null, uz = yakin ? 1e9 : 15;
    yer.querySelectorAll('.sayfa:not(.baslik) [data-i]').forEach(e => { for (const k of e.getClientRects()) { const d = Math.hypot(Math.max(k.left - x, 0, x - k.right), 1.6 * Math.max(k.top - y, 0, y - k.bottom)); if (d < uz) { uz = d; en = +e.dataset.i; } } });
    return en;
  }
  function cumlesi(i) {                /* kelimenin cümlesi: [paragraf, ilk, son] */
    const n = P.findIndex(p => i < p.bas + p.k.length), p = P[n]; if (!p || p.tur) return null;
    let a = i - p.bas, b = a; while (a > 0 && !cumleSonu(p.k[a - 1][0])) a--; while (b < p.k.length - 1 && !cumleSonu(p.k[b][0])) b++;
    return [n, a, b];
  }
  function secCiz() {
    const p = P[sec.p]; secSil();
    yer.querySelectorAll('.sayfa p').forEach(q => {
      const s = [...q.querySelectorAll('[data-i]')].filter(e => { const i = e.dataset.i - p.bas; return i >= sec.a && i <= sec.b; }); if (!s.length) return;
      s.forEach(e => e.classList.add('sec')); const m = el('mark'), c = document.createRange(); c.setStartBefore(s[0]); c.setEndAfter(s[s.length - 1]); c.surroundContents(m);      /* kelime araları da boyansın */
    });
    $('secPar').hidden = sec.a === 0 && sec.b === p.k.length - 1;
  }
  function secBasla(x, y) {
    const i = kelimede(x, y), c = i !== null && cumlesi(i); if (!c) return false;
    const caldi = sec ? sec.caldi : !ses.paused; istendi = false; ses.pause();
    sec = { p: c[0], a: c[1], b: c[2], ilk: c, caldi }; $('secim').hidden = true; secCiz();
    try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
    return true;
  }
  function secUzat(x, y) {
    const i = kelimede(x, y, true), c = i !== null && cumlesi(i); if (!c || c[0] !== sec.p) return;
    sec.a = Math.min(sec.ilk[1], c[1]); sec.b = Math.max(sec.ilk[2], c[2]); secCiz();
  }
  function secCubuk() {                /* seçimin üstünde; yer yoksa altında */
    const c = $('secim'), o = oda.getBoundingClientRect(), h = [...yer.querySelectorAll('.sec')].map(e => e.getBoundingClientRect()); if (!h.length) return;
    c.hidden = false;
    const ust = Math.min(...h.map(k => k.top)) - o.top, alt = Math.max(...h.map(k => k.bottom)) - o.top, orta = (Math.min(...h.map(k => k.left)) + Math.max(...h.map(k => k.right))) / 2 - o.left, w = c.offsetWidth, y = c.offsetHeight;
    c.style.left = Math.max(8, Math.min(o.width - w - 8, orta - w / 2)) + 'px';
    c.style.top = (ust - y - 5 >= $('perde').scrollTop + 2 ? ust - y - 5 : Math.min(alt + 8, oda.clientHeight - y - 6)) + 'px';
  }
  const secilir = () => basladi && !yolda && !bekler && !donen && !sonda && yazildi && !kapali() && $('fihrist').hidden;
  kitap.addEventListener('pointerdown', e => {
    if (!e.isPrimary) { if (basili) { clearTimeout(basili.z); basili = null; } return; }
    if (e.button || !secilir() || e.target.closest('button')) return;
    const b = basili = { x: e.clientX, y: e.clientY, fare: e.pointerType === 'mouse', no: e.pointerId };
    b.z = setTimeout(() => { if (basili === b && secilir()) b.secti = secBasla(b.x, b.y); }, 420);
    try { kitap.setPointerCapture(e.pointerId); } catch (x) {}
  });
  kitap.addEventListener('pointermove', e => {
    const b = basili; if (!b || e.pointerId !== b.no) return;
    const uzak = Math.hypot(e.clientX - b.x, e.clientY - b.y) > (b.fare ? 5 : 10);
    if (b.secti) { if (uzak && sec) secUzat(e.clientX, e.clientY); return; }
    if (!uzak) return;
    clearTimeout(b.z); if (b.fare && secilir()) b.secti = secBasla(b.x, b.y); if (!b.secti) basili = null;
  });
  const birakildi = e => {
    const b = basili; if (!b || e.pointerId !== b.no) return; clearTimeout(b.z); basili = null;
    if (b.secti) { if (sec) secCubuk(); return; }
    if (!sec || e.type === 'pointercancel') return;
    const i = kelimede(b.x, b.y), c = i !== null && cumlesi(i);      /* seçim varken: aynı paragrafta dokunulan cümleye uzar, başka yerde seçim kalkar */
    if (!c || c[0] !== sec.p || c[1] >= sec.a && c[2] <= sec.b) return secBitir();
    sec.a = Math.min(sec.a, c[1]); sec.b = Math.max(sec.b, c[2]); secCiz(); secCubuk();
  };
  kitap.addEventListener('pointerup', birakildi); kitap.addEventListener('pointercancel', birakildi);
  $('secKapat').onclick = secBitir;
  $('secPar').onclick = () => { if (!sec) return; sec.a = 0; sec.b = P[sec.p].k.length - 1; secCiz(); secCubuk(); };

  /* Görsel: gorsel.jpg (duvar, gölge, boş kitap sayfası) üstüne seçilen sözler, kitabın adı ve yazarı. 1080 × 1920, hikâye boyu */
  const resimAl = a => new Promise((t, h) => { const r = new Image(); r.onload = () => t(r); r.onerror = h; r.src = a; });
  const ADRES = 'mehmetcihatkeles.com/kitaplar';      /* görselde, kitabın altındaki zeminde; hikâyede düğmelerin kapattığı yerin üstünde kalır */
  function tirnaksiz(kel) {            /* söz büyük tırnakların içinde duracak: bütünü saran tırnak kalkar, içeridekiler teke iner, eşi seçilmemiş olan silinir */
    const h = [...kel.join(' ')], ac = [], es = {}; h.forEach((c, i) => { if (c === '“') ac.push(i); else if (c === '”' && ac.length) { const a = ac.pop(); es[a] = i; es[i] = a; } });
    const butun = es[0] === h.length - 1;
    return h.map((c, i) => c !== '“' && c !== '”' ? c : !(i in es) || butun && (!i || i === h.length - 1) ? '' : c === '“' ? '‘' : '’').join('').split(' ');
  }
  async function gorselYap(kel, adres = ADRES) {
    kel = tirnaksiz(kel);
    const GAR = '"EB Garamond",Garamond,Georgia,serif', BAS = 'Baskervville,Baskerville,Georgia,serif', metin = kel.join(' ');
    const [zemin] = await Promise.all([resimAl('gorsel.jpg'), document.fonts.load('400 40px "EB Garamond"', metin + '-Mehmet Cihat Keleş'), document.fonts.load('italic 400 40px "EB Garamond"', 'Tekrar, Sorumluluk ve Tanıklık Üzerine'), document.fonts.load('400 40px Baskervville', 'oysa')].map((x, i) => i ? x.catch(() => {}) : x));
    const t = el('canvas'); t.width = 1080; t.height = 1920; const c = t.getContext('2d'); c.drawImage(zemin, 0, 0);
    const uzun = kel.join(' ').length > 420, KEN = uzun ? 80 : 102, X = 90 + KEN + 6, EN = 900 - 2 * KEN, TIR = uzun ? 94 : 104, UST = 240 + (uzun ? 66 : 84) + TIR, BOY = (uzun ? 1312 : 1290) - UST - TIR;
    const satirla = () => {            /* satırlar; uzun kelime kitabın hece yerlerinden bölünür */
      const S = []; let s = []; const sig = a => c.measureText(a.join(' ')).width <= EN;
      kel.forEach(w => {
        const h = w.split('\u00ad'), d = h.join('');
        if (sig([...s, d])) return s.push(d);
        for (let q = h.length - 1; q > 0; q--) { const on = h.slice(0, q).join(''), ar = h.slice(q).join(''); if (on.length > 1 && ar.length > 2 && sig([...s, on + '-'])) { S.push([...s, on + '-']); s = [ar]; return; } }
        if (s.length) S.push(s); s = [d];
      });
      S.push(s); return S;
    };
    let fs = 66, S, lh;
    for (; ; fs--) { c.font = `400 ${fs}px ${GAR}`; S = satirla(); lh = Math.round(fs * (uzun ? 1.37 : 1.42)); if (S.length * lh <= BOY && (fs <= 46 || S.length * lh <= 620) || fs <= 28) break; }
    const kisa = S.length < 7; if (kisa) { kel = kel.map(w => w.replace(/\u00ad/g, '')); S = satirla(); }
    let y = UST + (BOY - S.length * lh) / 2; c.fillStyle = '#241c15'; c.textBaseline = 'alphabetic';
    S.forEach((s, i) => {
      const b = y + i * lh + lh * .5 + fs * .3, g = c.measureText(s.join(' ')).width;
      if (kisa) return c.fillText(s.join(' '), X + (EN - g) / 2, b);
      if (i === S.length - 1 || s.length < 2 || g < EN * .72) return c.fillText(s.join(' '), X, b);
      const ara = (EN - s.reduce((m, w) => m + c.measureText(w).width, 0)) / (s.length - 1); let x = X; s.forEach(w => { c.fillText(w, x, b); x += c.measureText(w).width + ara; });
    });
    /* tırnaklar: kapaktaki yazının harfinden, iri ve toprak rengi; sözün iki ucunda karşılıklı durur */
    const genis = kisa ? Math.max(...S.map(s => c.measureText(s.join(' ')).width)) : EN, sol = X + (EN - genis) / 2, son = y + S.length * lh;
    c.font = `400 210px ${BAS}`; c.fillStyle = '#a67c4a';
    const tirnak = (h, x, ust) => { const m = c.measureText(h); c.fillText(h, x === null ? sol + genis - m.actualBoundingBoxRight : x + m.actualBoundingBoxLeft, ust + m.actualBoundingBoxAscent); };
    tirnak('“', sol, y - 88); tirnak('”', null, son + 26);
    const o = X + EN / 2; c.textAlign = 'center'; c.fillStyle = 'rgba(77,58,41,.55)'; c.fillRect(o - 34, 1330, 68, 2);
    c.fillStyle = '#241c15'; c.font = `400 62px ${BAS}`; if ('letterSpacing' in c) c.letterSpacing = '8px'; c.fillText('oysa', o + 4, 1402); if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.fillStyle = '#4d3a29'; c.font = `italic 400 34px ${GAR}`; c.fillText('Tekrar, Sorumluluk ve Tanıklık Üzerine', o, 1462);
    c.fillStyle = '#5d4936'; c.font = `400 30px ${GAR}`; c.fillText('Mehmet Cihat Keleş', o, 1520);
    if (adres) { c.fillStyle = '#3f2e1e'; c.font = `400 31px ${GAR}`; if ('letterSpacing' in c) c.letterSpacing = '1.5px'; c.fillText(adres, 540, 1648); }
    gorselYap.boy = fs;
    return new Promise((ol, h) => t.toBlob(b => b ? ol(b) : h(), 'image/jpeg', .93));
  }
  let gorsel = null, gorselAdres = '', acildi = 0;
  const onizle = $('onizle'), soz = s => { $('onSoz').textContent = s || ''; };
  const paylasir = f => { try { return !!navigator.share && navigator.canShare({ files: [f] }); } catch (e) { return false; } };
  $('secPaylas').onclick = async () => {
    if (!sec) return; const kel = P[sec.p].k.slice(sec.a, sec.b + 1).map(w => w[0]), d = $('secPaylas'); d.disabled = true;
    try {
      gorsel = new File([await gorselYap(kel)], 'oysa.jpg', { type: 'image/jpeg' });
      if (!sec) return;
      URL.revokeObjectURL(gorselAdres); $('onGorsel').src = gorselAdres = URL.createObjectURL(gorsel); $('onGorsel').alt = kel.join(' ').replace(/\u00ad/g, '') + ' Oysa, Mehmet Cihat Keleş';
      const p = paylasir(gorsel); $('onPaylas').hidden = !p; $('onIndir').classList.toggle('ana', !p); soz(''); onizle.showModal(); acildi = Date.now();
    } catch (e) { soyle('Görsel hazırlanamadı. Yeniden deneyin.'); setTimeout(() => soyle(''), 3500); }
    finally { d.disabled = false; }
  };
  $('onPaylas').onclick = () => navigator.share({ files: [gorsel], text: 'Oysa, Mehmet Cihat Keleş\n' + BAG }).then(() => { onizle.close(); secBirak(); }, e => {
    if (e.name === 'AbortError' || e.name === 'InvalidStateError') return;      /* vazgeçildi ya da paylaşma ekranı zaten açık */
    $('onPaylas').hidden = true; $('onIndir').classList.add('ana'); soz('Burada paylaşma açılmadı. Görseli kaydedip paylaşabilirsiniz.');
  });
  $('onIndir').onclick = () => { const a = el('a'); a.href = gorselAdres; a.download = 'oysa.jpg'; document.body.append(a); a.click(); a.remove(); };
  $('onBag').onclick = async () => {
    try { await navigator.clipboard.writeText(BAG); soz('Bağlantı kopyalandı.'); } catch (e) { soz(BAG); }
  };
  $('onKapat').onclick = () => onizle.close();
  onizle.onclick = e => { if (e.target === onizle && Date.now() - acildi > 600) onizle.close(); };      /* çift dokunuşun ikincisi kapatmasın */

  /* Sayfaya sıradan dokunmak hiçbir şeyi değiştirmez: atlama, çevirme, kaydırma, metin kopyalama yok; dinleme düğmelerle yönetilir */
  ['touchmove', 'contextmenu', 'selectstart', 'dragstart'].forEach(a => oda.addEventListener(a, e => { if (basladi && !e.target.closest('.kumanda, .fihrist, .secim') && (a !== 'touchmove' || (innerHeight >= 546 || yan.matches) && e.target.closest('.kitap'))) e.preventDefault(); }, { passive: false }));
  addEventListener('keydown', e => { if (e.key === 'Escape') { fihrist(false); if (sec && !$('onizle').open) secBitir(); } });
  let bekle; addEventListener('resize', () => { clearTimeout(bekle); bekle = setTimeout(() => { yerlestir(); diz(); if (sade) { sozKur(); simdi = -1; ciz(an(), true); } }, 200); });

  if ('mediaSession' in navigator) {
    [['play', () => { if (ses.paused && (sade || basladi)) $('sCal').onclick(); }], ['pause', () => { if (!ses.paused) $('sCal').onclick(); }], ['seekbackward', () => git(an() - 15)], ['seekforward', () => git(an() + 15)], ['seekto', d => git(d.seekTime)]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} });
  }

  olculer(); yerlestir();
  const yazi = document.fonts ? Promise.race([Promise.all(['400 20px', 'italic 400 20px', '400 20px b'].map(f => document.fonts.load(f.endsWith('b') ? '400 40px Baskervville' : f + ' "EB Garamond"', 'ağışöüç'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0;
  /* ---------- bölümler ---------- */
  const listeOku = () => fetch('bolumler.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(v => { bolumler = v.bolumler; if (bolum) { bolum = Object.assign(bolum, bolumler.find(b => b.no === bolum.no)); icindekiler(); } }).catch(e => { if (!bolumler.length) throw e; });
  function icindekiler() {
    $('yerler').replaceChildren(...bolumler.map(b => {
      const li = el('li'), acik = hazir(b), d = el(acik ? 'button' : 'span', 'bolumu', null); if (acik) d.type = 'button'; else li.className = 'soluk';
      d.append(el('span', '', b.no === bolum.no ? bolumAdi(b) : icinde(b)), el('b', '', acik ? sa(b.sure) : gun(b) || 'hazırlanıyor')); li.append(d);
      if (b.no !== bolum.no) { if (acik) d.onclick = () => { fihrist(false); bolumAc(b, true); }; return li; }
      const yaz = (yazi, t) => { fihrist(false); git(t); if (ses.paused) cal(); }, ol = el('ol');
      d.onclick = () => yaz('', 0); d.setAttribute('aria-current', 'true');
      P.forEach(p => { if (p.tur !== 'bolum' && p.tur !== 'ara') return; const l = el('li'), x = el('button'), t = K[p.bas][1]; x.type = 'button'; if (p.tur === 'bolum') x.className = 'tam'; x.append(el('span', '', duz(p)), el('b', '', sa(t))); x.onclick = () => yaz('', t); l.append(x); ol.append(l); });
      li.append(ol); return li;
    }));
  }
  /* Bölümü olduğu yerde açar. Ses, dokunuşun içinde istenir; yoksa telefon çalmaz */
  function bolumAc(b, calsin, kaldigi) {
    sondanCik(); const n = ++yukleme; ses.pause(); bolum = b; yazildi = false; blobYolda = null; bekleyen = 0; istendi = !!calsin; surukleme = false;
    ses.src = b.ses; ses.load(); if (calsin) kilitAc();
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Oysa · ' + bolumAdi(b), artist: 'Mehmet Cihat Keleş', artwork: [{ src: new URL('kapak.jpg', location.href).href, type: 'image/jpeg' }] }); } catch (e) {}
    oda.setAttribute('aria-label', 'Oysa, ' + bolumAdi(b).toLocaleLowerCase('tr'));
    return Promise.all([fetch(b.metin, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }), yazi]).then(([v]) => {
      if (n !== yukleme) return;
      P = v.paragraflar; K = []; sure = v.sure; konum.max = sKonum.max = Math.floor(sure); $('toplam').textContent = $('sToplam').textContent = sa(sure);
      P.forEach(p => { p.bas = K.length; K.push(...p.k); }); yazildi = true;
      const kelime = kaldigi ? kayitli(kaldigi, v.eski) : 0;
      if (kelime > 0 && K[kelime]) { bekleyen = parBasi(K[kelime][1]); if (ses.readyState >= 1) uygula(); }
      icindekiler(); boy = ''; simdi = -1; if (sade) sozKur(); diz(true); if (basladi || sade) kaydet(an()); if (calsin && !kapali()) sakince(2100); else if (calsin && sade) sakince(0);
    }).catch(() => soyle('Kitabın metni açılamadı. Sayfayı yenileyip yeniden deneyin.'));
  }
  listeOku().then(async () => {
    const y = oku(); let b = bolumler.find(x => x.no === y.b && hazir(x)) || bolumler[0], kaldigi = y.b === b.no ? y : null;
    const s = bolumler.find(x => x.no === b.no + 1);
    if (y.bitti && y.b === b.no) { kaldigi = null; if (hazir(s)) b = s; }
    yer.inert = true; await bolumAc(b, false, kaldigi); if (basladi && !kapansin && !kapaniyor) { kilitAc(); sakince(2500); } else if (sade) { kilitAc(); sakince(0); } if (!yazildi) return;
    if (!basladi) girisYaz();
    yerlestir();
  }).catch(() => soyle('Kitap açılamadı. Sayfayı yenileyip yeniden deneyin.'));
  /* sekme kapanırken son kelime yazılır; geri gelince yeni bölüm açılmış mı bakılır */
  addEventListener('pagehide', () => { if ((basladi || sade) && !sonda && !ses.ended) kaydet(an()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if ((basladi || sade) && !sonda && !ses.ended) kaydet(an()); } else if (sonda) sonaGel(); });
  /* Kitap açık ve ses çalarken telefonun ekranı kararmaz; duraklayınca, bitince ya da kitap kapanınca telefon kendi hâline döner */
  let isik = null, isikYolda = false;
  function isikBak() {
    const gerek = document.body.classList.contains('caliyor') && (!kapali() || sade) && !document.hidden && !ses.error;
    if (!gerek) { if (isik) { isik.release().catch(() => {}); isik = null; } return; }
    if (isik || isikYolda || !('wakeLock' in navigator)) return;
    isikYolda = true;
    navigator.wakeLock.request('screen').then(k => { isik = k; isikYolda = false; k.addEventListener('release', () => { if (isik === k) isik = null; }); isikBak(); }, () => { isikYolda = false; });
  }
  const goz = new MutationObserver(isikBak); [document.body, kitap].forEach(e => goz.observe(e, { attributes: true, attributeFilter: ['class'] }));
  document.addEventListener('visibilitychange', isikBak); ses.addEventListener('error', isikBak); ses.addEventListener('playing', isikBak);
  window.__kitap = () => ({ sade, satirlar, satir, bolum, sonda, sayfalar, K, P, acik, simdi, gorselYap, tirnaksiz });
}
