/* Dinlenen kitap.
   bolumler.json: bölümlerin sırası ve açılış günleri. metin ve ses alanı olan bölüm açıktır; olmayan soluk görünür.
   Yeni bölüm açmak: dosyaları koy, bolumler.json'da o bölüme sure, metin ve ses yaz. Başka bir şey değişmez.
   oysa-1.json: {sure, paragraflar:[{tur?, k:[[kelime, başlangıç, bitiş, işaret?], …]}]}
   işaret cümlenin son kelimesindedir. 1: paragraf ağırlığıyla bitiyor, 2: doğal durak.
   Temel kural: metin sayfa dolana kadar akar, sayfa sığan son ağır paragraf sonunda çevrilir.
   Öyle bir yer sayfayı fazla boş bırakacaksa doğal durağa, o da yoksa paragraf ya da cümle sonuna bakılır.
   Cümlenin ortasında sayfa çevrilmez. */
{
  const $ = i => document.getElementById(i);
  const oda = $('oda'), ses = $('ses'), kitap = $('kitap'), yer = $('yer'), konum = $('konum'), durum = $('durum');
  const ANAHTAR = 'mck-oysa', sakin = matchMedia('(prefers-reduced-motion:reduce)'), yan = matchMedia('(min-width:560px) and (max-height:539px)');
  let P = [], K = [], sayfalar = [], acik = -1, simdi = -1, isaretli = [], sure = 1499, bekleyen = null, istendi = false, surukleme = false, sonKayit = 0, blobYolda = null, boy = '', donen = null, basladi = false, cift = false,
    bolumler = [], bolum = null, yazildi = false, sonda = false, bekleyis = 0, sira = 0, yukleme = 0, bekler = false, ilkSes = 0;

  /* kalınan yer: bölüm ve kelime. Ses yenilenip zamanlar kaysa da kelime yerinde kalır */
  const oku = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { return {}; } };
  const kaydet = (t, bitti) => { sonKayit = Date.now(); if (!yazildi) return; try { localStorage.setItem(ANAHTAR, JSON.stringify({ b: bolum.no, k: Math.max(0, bul(K.length, m => K[m][1] <= t + .04)), bitti: bitti ? 1 : 0 })); } catch (e) {} };
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı'], bolumAdi = b => SIRA[b.no] + ' bölüm';
  const AY = [['Ocak', 'ta'], ['Şubat', 'ta'], ['Mart', 'ta'], ['Nisan', 'da'], ['Mayıs', 'ta'], ['Haziran', 'da'], ['Temmuz', 'da'], ['Ağustos', 'ta'], ['Eylül', 'de'], ['Ekim', 'de'], ['Kasım', 'da'], ['Aralık', 'ta']];
  const hazir = b => !!(b && b.ses && b.metin);
  const gun = b => { const [y, a, g] = (b.tarih || '').split('-').map(Number); return a && new Date(y, a - 1, g) > new Date() ? g + ' ' + AY[a - 1][0] : ''; };
  const gunde = b => { const g = gun(b); return g ? g + '’' + AY[+b.tarih.split('-')[1] - 1][1] : 'hazırlanıyor'; };
  const sonraki = () => bolum && bolumler.find(b => b.no === bolum.no + 1);
  const sa = t => { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + '.' + String(t % 60).padStart(2, '0'); };
  const soyle = s => { durum.textContent = s || ''; durum.hidden = !s; };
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
    const v = { w: w + 'px', h: h + 'px', fs: fs + 'px', lh: lh + 'px', ust: ust + 'px', dip: dip + 'px', ic: (cift && !dar ? w * .115 : w < 340 ? 20 : 25) + 'px', y: (cift && !dar ? 26 : 7) + (h0 - h) / 2 + 'px', en: (cift ? 2 * w : w) + 'px', sol: Math.round((g - (cift ? 2 * w : w) - 248) / 2) + 'px', kap: Math.max(100, w * 1.467 / h * 100) + '%' };
    for (const a in v) r.setProperty('--' + a, v[a]);
    oda.classList.toggle('cift', cift);
    return { ad: [w, lh, n, cift].join(), sinir: n * lh + 2 };
  }
  function diz(cevir) {
    const o = olculer(); if (o.ad === boy || !P.length) return; boy = o.ad;
    const kap = el('div', 'olcu'), g = el('div', 'govde'), sinir = o.sinir; kap.append(g); kitap.append(kap);
    sayfalar = [];
    let blok = [];
    P.forEach((p, i) => { if (blok.length && p.tur === 'bolum') { bol(blok); blok = []; } blok.push(i); });
    bol(blok); kap.remove(); acik = -1;

    function bol(ps) {                 /* bir bölüm başlığından öbürüne; yeni bölüm yeni sayfadan başlar */
      if (P[ps[0]].tur === 'yazar') { sayfalar.push({ baslik: 1, p: ps.map(i => [i, 0, P[i].k.length]) }); return; }
      const c = [];                    /* cümleler: [paragraf, a, b, paragraf sonu mu, işaret, metin] */
      ps.forEach(i => { const q = P[i].k; let a = 0; q.forEach((w, j) => { const son = j === q.length - 1; if (son || (!P[i].tur && cumleSonu(w[0]))) { c.push([i, a, j + 1, son, w[3] || 0, q.slice(a, j + 1).map(x => x[0]).join(' ')]); a = j + 1; } }); });
      const N = c.length, en = Array(N + 1).fill(Infinity), nx = Array(N + 1); en[N] = 0;
      for (let a = N - 1; a >= 0; a--) {
        g.replaceChildren(); let p = null, pi = -1;
        for (let b = a + 1; b <= N; b++) {
          const s = c[b - 1];
          if (s[0] !== pi) { pi = s[0]; p = el('p', sinif(pi, s[1])); g.append(p); } else p.append(' ');
          p.append(s[5]);
          const h = g.offsetHeight; if (h > sinir && b > a + 1) break;
          const bos = 1 - h / sinir, tur = P[s[0]].tur;
          const m = b === N ? 0 : 22 * bos * bos + (tur ? 60 : s[4] === 1 ? 0 : s[4] === 2 ? 3 : s[3] ? 4 : 9);
          if (m + en[b] < en[a]) { en[a] = m + en[b]; nx[a] = b; }
        }
      }
      for (let a = 0; a < N; a = nx[a]) {
        const s = [];
        for (let q = a; q < nx[a]; q++) { const x = c[q], y = s[s.length - 1]; if (y && y[0] === x[0]) y[2] = x[2]; else s.push([x[0], x[1], x[2]]); }
        sayfalar.push({ p: s, isaret: c[nx[a] - 1][4], psonu: c[nx[a] - 1][3], dolu: 0 });
      }
    }
    sayfalar.forEach((s, i) => {
      const ilk = s.p[0], son = s.p[s.p.length - 1]; s.a = P[ilk[0]].bas + ilk[1]; s.b = P[son[0]].bas + son[2] - 1; s.no = i;
      for (let q = ilk[0]; q >= 0; q--) if (P[q].tur === 'bolum') { s.ad = duz(P[q]); break; }
      s.acar = P[ilk[0]].tur === 'bolum';
    });
    /* çevirme anı: son kelimenin bitişiyle sonraki kelimenin başlangıcı arasındaki sessizlik */
    sayfalar.forEach((s, i) => { const y = sayfalar[i + 1]; if (!i) s.t = 0; if (y) { const u = K[s.b][2], v = K[y.a][1]; y.t = u + Math.min(.3, Math.max(0, v - u) * .22); } });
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
    if (n !== sira || !ses.paused) return;
    sonda = true; kitap.classList.add('bitti'); ciz(sure);
    yer.querySelectorAll('.sayfa.son .govde').forEach(g => g.replaceChildren(...sonYazi()));
  }
  function sondanCik() { sira++; sonda = false; kitap.classList.remove('bitti'); }

  /* ---------- sayfayı çevirme ----------
     acik: görünen tek sayfanın, geniş ekranda sağdaki sayfanın sırası */
  const sag = i => cift ? i | 1 : i;
  function goster(i, sessiz) {
    i = sag(i);
    if (i === acik || (!sayfalar[i] && !sayfalar[i - 1])) return;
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
    for (let k = 0; k < S; k++) {
      const s = el('div', 'serit'), on = el('div', 'yuz'), ar = el('div', 'yuz arka-yuz'), kop = on0.cloneNode(true);
      s.style.width = w / S + 'px'; s.style.left = k ? w / S + 'px' : 0; kop.style.left = -k * w / S + 'px'; on.append(kop);
      if (ar0) { const a = ar0.cloneNode(true); a.style.left = -(w - (k + 1) * w / S) + 'px'; ar.append(a); }
      s.append(on, ar); ana.append(s); ana = s; serit.push([s, on, ar]);
    }
    yaprak.setAttribute('aria-hidden', 'true');
    yer.replaceChildren(...alttaki, karart, yaprak); isaretle(simdi);
    const SURE = 1100, bas = performance.now(); let kare;
    const bitir = () => { cancelAnimationFrame(kare); donen = null; yer.replaceChildren(...yeniler); isaretle(simdi); };
    donen = bitir;
    const adim = z => {
      const u = Math.min(1, Math.max(0, (z - bas) / SURE)); if (u >= 1) return bitir();
      const h = u < .5 ? 2.6 * u * u * (1 - .46 * u) : 1 - Math.pow(1 - u, 2.4) * 2.639;   /* ağır kalkar, yumuşak yatar */
      const e = Math.min(1, Math.max(0, h)), q = ileri ? e : 1 - e, kiv = Math.sin(Math.PI * q), buk = (ileri ? 1 : -1) * kiv * 5;
      serit.forEach(([s, on, ar], k) => {
        const aci = k ? buk * (1 - k / S * .5) : -180 * q - buk * 3.2;
        s.style.transform = `rotateY(${Math.max(-180, Math.min(k ? 40 : 0, aci))}deg)`;
        const g = (.04 + .02 * k) * kiv, g2 = g + .02 * kiv; on.style.setProperty('--g', g); on.style.setProperty('--g2', g2); ar.style.setProperty('--g', g2 * .7); ar.style.setProperty('--g2', g * .7);
      });
      karart.style.opacity = .7 * (1 - q) * Math.min(1, q * 5);
      kare = requestAnimationFrame(adim);
    };
    adim(bas);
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
    if (!surukleme) { konum.value = t; cubuk(t); }
    const w = bul(K.length, m => K[m][1] <= t + .04), s = sayfaAn(t);
    if (w !== simdi) { simdi = w; isaretle(w); }
    goster(s, sessiz);
  }
  function cubuk(t) { konum.style.setProperty('--p', t / sure * 100 + '%'); konum.setAttribute('aria-valuetext', sa(t) + ' / ' + sa(sure)); $('gecen').textContent = sa(t); }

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
  ses.onplay = () => { if (!basladi || kapaniyor) return ses.pause();      /* kulaklık ya da kilit ekranı, kitap masadayken çalmaz */
    if (bekler) return; document.body.classList.add('caliyor'); $('oynat').setAttribute('aria-label', 'Duraklat'); requestAnimationFrame(akis); };
  ses.onpause = () => { if (bekler) return; document.body.classList.remove('caliyor'); $('oynat').setAttribute('aria-label', 'Dinle'); if (bekleyen === null && !ses.ended && yazildi) kaydet(ses.currentTime); };
  ses.onended = () => { istendi = false; kaydet(sure, true); sonaGel(); };
  ses.onwaiting = () => { if (!bekler) soyle('Ses yükleniyor…'); };
  ses.onplaying = () => { if (bekler) return; soyle(''); isaretle(simdi); };
  ses.ontimeupdate = () => { if (bekleyen !== null) return; ciz(ses.currentTime); if (!ses.paused && Date.now() - sonKayit > 5000) kaydet(ses.currentTime); };
  ses.onerror = () => { if (!ses.src.startsWith('blob:')) tamamini(); else soyle('Ses açılamadı. Bağlantınızı kontrol edip yeniden deneyin.'); };
  function akis() { if (ses.paused) return; if (bekleyen === null) ciz(ses.currentTime); requestAnimationFrame(akis); }

  /* ---------- masadaki kitap: kapağın fotoğraftaki dört köşesi ---------- */
  const KOSE = [[137, 1010], [622, 915.5], [884.5, 1443], [290, 1557]], DIKEY = 1;      /* DIKEY: kitap.css'teki object-position ile aynı */
  function masada() {                  /* fotoğraf kutusuna göre */
    const f = $('foto'), W = f.offsetWidth, H = f.offsetHeight, s = Math.max(W / 1080, H / 1650), x = (W - 1080 * s) / 2, y = (H - 1650 * s) * DIKEY;
    return KOSE.map(([a, b]) => [a * s + x, b * s + y]);
  }
  function yerlestir() { const k = masada(), x = k.map(p => p[0]), y = k.map(p => p[1]), m = $('masadaki').style; m.left = Math.min(...x) + 'px'; m.top = Math.min(...y) + 'px'; m.width = Math.max(...x) - Math.min(...x) + 'px'; m.height = Math.max(...y) - Math.min(...y) + 'px'; }
  function donusum(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {     /* w×h dikdörtgeni dört köşeye oturtan matrix3d */
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
    return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(9)).join()})`;
  }
  function ucur(geri, sonra) {         /* kitap masadan ele gelir; geri: elden masaya döner */
    const u = $('ucan'), k = $('kapak'), w = k.offsetWidth, h = k.offsetHeight, f = $('foto').getBoundingClientRect(), o = oda.getBoundingClientRect(), a = masada().map(p => [p[0] + f.left - o.left, p[1] + f.top - o.top]);
    const x = kitap.offsetLeft - (cift ? kitap.offsetWidth / 2 : 0) + k.offsetLeft, y = kitap.offsetTop + k.offsetTop, b = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
    oda.classList.toggle('oku', !geri); $('perde').classList.toggle('indi', !geri);
    if (sakin.matches) { kitap.classList.toggle('hazir', !geri); return sonra(); }
    u.style.width = w + 'px'; u.style.height = h + 'px'; u.classList.toggle('geri', !!geri); u.hidden = false;
    const bas = performance.now(), adim = z => {
      const q = Math.min(1, Math.max(0, (z - bas) / 1050)), i = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, e = geri ? 1 - i : i, kalk = Math.sin(Math.PI * e) * -18;
      u.style.transform = donusum(w, h, a.map((p, i) => [p[0] + (b[i][0] - p[0]) * e, p[1] + (b[i][1] - p[1]) * e + kalk]));
      if (geri) kitap.classList.remove('hazir');
      if (q < 1) return requestAnimationFrame(adim);
      if (!geri) kitap.classList.add('hazir'); sonra(); requestAnimationFrame(() => { u.hidden = true; });
    };
    adim(bas);
  }

  /* ---------- kapak ve düğmeler ---------- */
  function kapagi(a) {
    if (a) { yer.replaceChildren(); acik = -1; goster(sayfaAn(an()), true); }
    kitap.classList.toggle('acik', a); yer.inert = !a; fihrist(false);
    if (a) sayfaSesi();
  }
  /* "Devam et" kalınan paragrafın başından sürer */
  const parBasi = t => { const p = P.filter(p => K[p.bas][1] <= t + .04).pop(); return p ? K[p.bas][1] : 0; };
  /* Açılış ve kapanış. Telefonun geri tuşu da kitabı kapatır */
  let yolda = false, kapansin = false, kapaniyor = false, gecmiste = false;
  function basla() {
    if (basladi || yolda) return;
    basladi = yolda = true; kapansin = false; document.body.classList.add('okuyor'); $('sayfa').inert = true; $('kumanda').inert = false;
    try { history.pushState({ kitap: 1 }, '', '#oysa'); gecmiste = true; } catch (e) {}
    kilitAc();
    ucur(false, () => { yolda = false; if (kapansin) return birak(); kapagi(true); sakince(sakin.matches ? 900 : 2250); });
  }
  function birak() {                   /* sesi durdurur, yeri saklar, kitabı masaya koyar */
    if (!basladi) return;
    if (yolda) { kapansin = true; return; }
    const bitti = sonda || ses.ended, t = yazildi ? parBasi(an()) : an();
    yolda = kapaniyor = true; vazgec(); ses.pause(); soyle(''); if (!bitti) { bekleyen = t; if (ses.readyState >= 1) uygula(); kaydet(t); }
    $('kumanda').inert = true; kapagi(false); girisYaz();
    if (gecmiste) { gecmiste = false; try { history.back(); } catch (e) {} }
    setTimeout(() => ucur(true, () => {
      yolda = basladi = kapaniyor = false; document.body.classList.remove('okuyor'); $('sayfa').inert = false; sondanCik(); if (bitti) { bekleyen = 0; if (ses.readyState >= 1) uygula(); }
      simdi = -1; ciz(an(), true);
      const s = sonraki(); if (bitti && hazir(s)) bolumAc(s, false).then(girisYaz); else girisYaz();
      $('dinle').focus({ preventScroll: true });
    }), sakin.matches ? 0 : 1250);
  }
  addEventListener('popstate', () => { if (gecmiste) { gecmiste = false; birak(); } });
  /* Kitap açıkken sayfa yenilenmişse ya da başka sayfadan dönülmüşse, fazla kalan geçmiş adımı silinir */
  if (location.hash === '#oysa') try { if (history.state && history.state.kitap) history.back(); else history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  /* Düğme ne yapacağını söyler. Sonraki bölümün günü düğmede değil, bölüm listesinde durur */
  function girisYaz() {
    if (!bolum) return;                /* liste daha gelmedi; gelince yazılır */
    const y = oku(), t = an(), yarim = t > 12 && t < sure - 1, bitti = y.bitti && y.b === bolum.no;
    $('dinleYazi').textContent = yarim ? 'Devam et' : bitti ? 'Yeniden dinle' : bolumAdi(bolum).replace('bölüm', 'bölümü') + ' dinle';
    $('kaldi').textContent = yarim ? sa(t) + ' / ' + sa(sure) : Math.round(sure / 60) + ' dk';
    $('bastan').hidden = !yarim;
    $('bolumListe').replaceChildren(...bolumler.map(b => {
      const li = el('li'), acik = hazir(b), d = el(acik ? 'button' : 'div', acik ? '' : 'soluk'); if (acik) d.type = 'button';
      d.append(el('span', '', bolumAdi(b)), el('b', '', acik ? Math.round(b.sure / 60) + ' dk' : gun(b) || 'hazırlanıyor'));
      if (acik) d.onclick = () => { if (b.no !== bolum.no) bolumAc(b, false); basla(); };
      li.append(d); return li;
    }));
  }
  $('bolumlerAc').onclick = () => { const a = $('bolumListe').hidden; $('bolumListe').hidden = !a; $('bolumlerAc').setAttribute('aria-expanded', a); };
  $('kitaplar').onclick = e => { e.preventDefault(); if (basladi) birak(); else scrollTo({ top: 0, behavior: sakin.matches ? 'auto' : 'smooth' }); };
  function fihrist(a) { $('fihrist').hidden = !a; $('bol').setAttribute('aria-expanded', a); }
  $('dinle').onclick = $('masadaki').onclick = basla;
  $('bastan').onclick = () => { git(0); basla(); };
  $('kumanda').inert = true;
  $('kapat').onclick = birak;
  $('bol').onclick = () => fihrist($('fihrist').hidden);
  $('oynat').onclick = () => { if (bekler) return vazgec(); if (ses.paused) { if (sonda && hazir(sonraki())) return bolumAc(sonraki(), true); if (ses.ended || an() > sure - 1) git(0); cal(); } else { istendi = false; ses.pause(); } };
  $('geri').onclick = () => git(an() - 15);
  $('ileri').onclick = () => git(an() + 15);
  konum.oninput = () => { surukleme = true; cubuk(+konum.value); };
  konum.onchange = () => { surukleme = false; git(+konum.value); };

  /* Sayfaya dokunmak hiçbir şeyi değiştirmez: atlama, çevirme, kaydırma, metin seçme yok; dinleme düğmelerle yönetilir */
  ['touchmove', 'contextmenu', 'selectstart', 'dragstart'].forEach(a => oda.addEventListener(a, e => { if (basladi && !e.target.closest('.kumanda, .fihrist') && (a !== 'touchmove' || (innerHeight >= 546 || yan.matches) && e.target.closest('.kitap'))) e.preventDefault(); }, { passive: false }));
  addEventListener('keydown', e => { if (e.key === 'Escape') fihrist(false); });
  let bekle; addEventListener('resize', () => { clearTimeout(bekle); bekle = setTimeout(() => { yerlestir(); diz(); }, 200); });

  if ('mediaSession' in navigator) {
    [['seekbackward', () => git(an() - 15)], ['seekforward', () => git(an() + 15)], ['seekto', d => git(d.seekTime)]].forEach(([a, f]) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} });
  }

  olculer(); yerlestir();
  const yazi = document.fonts ? Promise.race([Promise.all(['400 20px', 'italic 400 20px', '400 20px b'].map(f => document.fonts.load(f.endsWith('b') ? '400 40px Baskervville' : f + ' "EB Garamond"', 'ağışöüç'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : 0;
  /* ---------- bölümler ---------- */
  const listeOku = () => fetch('bolumler.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(v => { bolumler = v.bolumler; if (bolum) { bolum = Object.assign(bolum, bolumler.find(b => b.no === bolum.no)); icindekiler(); } }).catch(e => { if (!bolumler.length) throw e; });
  function icindekiler() {
    $('yerler').replaceChildren(...bolumler.map(b => {
      const li = el('li'), acik = hazir(b), d = el(acik ? 'button' : 'span', 'bolumu', null); if (acik) d.type = 'button'; else li.className = 'soluk';
      d.append(el('span', '', bolumAdi(b)), el('b', '', acik ? sa(b.sure) : gun(b) || 'hazırlanıyor')); li.append(d);
      if (b.no !== bolum.no) { if (acik) d.onclick = () => { fihrist(false); bolumAc(b, true); }; return li; }
      const yaz = (yazi, t) => { fihrist(false); git(t); if (ses.paused) cal(); }, ol = el('ol');
      d.onclick = () => yaz('', 0); d.setAttribute('aria-current', 'true');
      P.forEach(p => { if (p.tur !== 'bolum' && p.tur !== 'ara') return; const l = el('li'), x = el('button'), t = K[p.bas][1]; x.type = 'button'; x.append(el('span', '', duz(p)), el('b', '', sa(t))); x.onclick = () => yaz('', t); l.append(x); ol.append(l); });
      li.append(ol); return li;
    }));
  }
  /* Bölümü olduğu yerde açar. Ses, dokunuşun içinde istenir; yoksa telefon çalmaz */
  function bolumAc(b, calsin, kelime) {
    sondanCik(); const n = ++yukleme; ses.pause(); bolum = b; yazildi = false; blobYolda = null; bekleyen = 0; istendi = !!calsin; surukleme = false;
    ses.src = b.ses; ses.load(); if (calsin) kilitAc();
    try { navigator.mediaSession.metadata = new MediaMetadata({ title: 'Oysa · ' + bolumAdi(b), artist: 'Mehmet Cihat Keleş' }); } catch (e) {}
    oda.setAttribute('aria-label', 'Oysa, ' + bolumAdi(b).toLocaleLowerCase('tr'));
    return Promise.all([fetch(b.metin, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }), yazi]).then(([v]) => {
      if (n !== yukleme) return;
      P = v.paragraflar; K = []; sure = v.sure; konum.max = Math.floor(sure); $('toplam').textContent = sa(sure);
      P.forEach(p => { p.bas = K.length; K.push(...p.k); }); yazildi = true;
      if (kelime > 0 && K[kelime]) { bekleyen = parBasi(K[kelime][1]); if (ses.readyState >= 1) uygula(); }
      icindekiler(); boy = ''; simdi = -1; diz(true); if (basladi) kaydet(an()); if (calsin && !kapali()) sakince(2100);
    }).catch(() => soyle('Kitabın metni açılamadı. Sayfayı yenileyip yeniden deneyin.'));
  }
  listeOku().then(async () => {
    const y = oku(); let b = bolumler.find(x => x.no === y.b && hazir(x)) || bolumler[0], kelime = y.b === b.no ? y.k : 0;
    const s = bolumler.find(x => x.no === b.no + 1);
    if (y.bitti && y.b === b.no) { kelime = 0; if (hazir(s)) b = s; }
    yer.inert = true; await bolumAc(b, false, kelime); if (basladi && !kapansin && !kapaniyor) { kilitAc(); sakince(2500); } if (!yazildi) return;
    if (!basladi) girisYaz();
    yerlestir();
  }).catch(() => soyle('Kitap açılamadı. Sayfayı yenileyip yeniden deneyin.'));
  /* sekme kapanırken son kelime yazılır; geri gelince yeni bölüm açılmış mı bakılır */
  addEventListener('pagehide', () => { if (basladi && !sonda && !ses.ended) kaydet(an()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (basladi && !sonda && !ses.ended) kaydet(an()); } else if (sonda) sonaGel(); });
  /* Kitap açık ve ses çalarken telefonun ekranı kararmaz; duraklayınca, bitince ya da kitap kapanınca telefon kendi hâline döner */
  let isik = null, isikYolda = false;
  function isikBak() {
    const gerek = document.body.classList.contains('caliyor') && !kapali() && !document.hidden && !ses.error;
    if (!gerek) { if (isik) { isik.release().catch(() => {}); isik = null; } return; }
    if (isik || isikYolda || !('wakeLock' in navigator)) return;
    isikYolda = true;
    navigator.wakeLock.request('screen').then(k => { isik = k; isikYolda = false; k.addEventListener('release', () => { if (isik === k) isik = null; }); isikBak(); }, () => { isikYolda = false; });
  }
  const goz = new MutationObserver(isikBak); [document.body, kitap].forEach(e => goz.observe(e, { attributes: true, attributeFilter: ['class'] }));
  document.addEventListener('visibilitychange', isikBak); ses.addEventListener('error', isikBak); ses.addEventListener('playing', isikBak);
  window.__kitap = () => ({ bolum, sonda, sayfalar, K, P, acik, simdi });
}
