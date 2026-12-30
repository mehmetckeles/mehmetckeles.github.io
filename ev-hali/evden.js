/* Evden · evin kendi hikâyeleri (Ev hâli). Kendi başına çalışır: sayfanın ölçümlerine ve saatine dokunmaz.
   Kaynak { kareler: [{ tur: 'foto' | 'video', src, z }] } döner; z çekim saati sayılır (ms; gönderme anından 10 dakika öncesi). Kareler Mehmet'in telefonundaki Evden uygulamasından gelir. 6 saatten eski kare gösterilmez.
   Kaynak cevap vermezse, kare yoksa ya da geçmiş bir an açıksa bölüm gizlenir. */
(function () {
  'use strict';
  var KAYNAK = window.EVDEN_KAYNAK || 'https://evden.cihatk.workers.dev/kareler.json', OMUR = 6 * 3600000, FOTO = 5000;
  var kutu = document.getElementById('evden'), serit = document.getElementById('evdenSerit'), geri = document.getElementById('geri');
  if (!kutu || !serit || !KAYNAK) return;
  var KARELER = [], sakin = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function yas(z) {
    var dk = Math.max(0, Math.floor((Date.now() - z) / 60000));
    return dk < 5 ? 'Az önce' : dk < 60 ? dk + ' dk önce' : Math.floor(dk / 60) + ' saat önce';
  }
  function taze() { return KARELER.filter(function (k) { var y = Date.now() - k.z; return y >= -300000 && y < OMUR; }); }
  function medya(k, kucuk) {
    var m = document.createElement(k.tur === 'video' ? 'video' : 'img');
    if (k.tur === 'video') { m.muted = true; m.playsInline = true; m.preload = kucuk ? 'metadata' : 'auto'; m.src = k.src + (kucuk ? '#t=0.1' : ''); }
    else { m.alt = kucuk ? '' : 'Evden bir fotoğraf, ' + yas(k.z).toLocaleLowerCase('tr'); m.draggable = false; m.decoding = 'async'; m.src = k.src; }
    return m;
  }

  function ad(li, k) {
    li.querySelector('b').textContent = yas(k.z);
    li.firstChild.setAttribute('aria-label', (k.tur === 'video' ? 'Video, ' : 'Fotoğraf, ') + yas(k.z).toLocaleLowerCase('tr'));
  }
  function ciz() {
    var l = taze();
    kutu.hidden = !l.length || !!(geri && !geri.hidden);
    var imza = l.map(function (k) { return k.src; }).join('|');
    /* aynı kareler dururken yalnız yaşları yenilenir, görüntü yeniden indirilmez */
    if (serit.dataset.imza === imza) { [].forEach.call(serit.children, function (li, i) { ad(li, l[i]); }); return; }
    serit.dataset.imza = imza; serit.textContent = '';
    serit.className = 'evden-serit' + (l.length === 1 ? ' tek' : l.length === 2 ? ' iki' : '');
    l.forEach(function (k) {
      var li = document.createElement('li'), b = document.createElement('button'), kare = document.createElement('span'), s = document.createElement('b');
      b.type = 'button';
      kare.className = 'evden-kare'; kare.appendChild(medya(k, true));
      if (k.tur === 'video') kare.insertAdjacentHTML('beforeend', '<span class="evden-oynat" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M1 0l10 6-10 6z"/></svg></span>');
      b.appendChild(kare); b.appendChild(s);
      b.onclick = function () { ac(k); };
      li.appendChild(b); ad(li, k); serit.appendChild(li);
    });
  }

  /* Tam ekran: sağa dokun ileri, sola dokun geri, basılı tut durur, aşağı çek kapanır */
  var SES = false, D = null, L = [], I = 0, gecen = 0, onceki = 0, dur = false, raf = 0, M = null;
  function kur() {
    D = document.createElement('dialog'); D.className = 'evden-bak'; D.tabIndex = -1; D.setAttribute('aria-label', 'Evden');
    D.innerHTML = '<div class="evden-sahne"></div><button type="button" class="evden-yan evden-geri" aria-label="Önceki"></button><button type="button" class="evden-yan evden-ileri" aria-label="Sonraki"></button>' +
      '<div class="evden-ust"><div class="evden-cizgi" aria-hidden="true"></div><div class="evden-satir"><span aria-live="polite"></span><button type="button" class="evden-ses" hidden></button><button type="button" class="evden-kapat" aria-label="Kapat">×</button></div></div>';
    document.body.appendChild(D);
    D.querySelector('.evden-ses').onclick = function () { SES = !SES; ses(); };
    D.querySelector('.evden-kapat').onclick = function () { D.close(); };
    D.addEventListener('close', function () { cancelAnimationFrame(raf); if (M && M.pause) M.pause(); M = null; D.querySelector('.evden-sahne').textContent = ''; document.documentElement.style.overflow = ''; });
    D.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); git(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); git(-1); } });
    var y0 = 0, t0 = 0, basili = false, yut = false;
    D.addEventListener('pointerdown', function (e) { if (e.target.closest('.evden-kapat,.evden-ses')) return; basili = true; yut = false; y0 = e.clientY; t0 = Date.now(); bekle(true); });
    D.addEventListener('pointerup', function (e) {
      if (!basili) return; basili = false;
      if (e.clientY - y0 > 80) { yut = true; D.close(); return; }
      yut = Date.now() - t0 > 350; bekle(false);
    });
    D.addEventListener('pointercancel', function () { basili = false; bekle(false); });
    D.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    D.querySelector('.evden-geri').onclick = function () { if (yut) { yut = false; return; } git(-1); };
    D.querySelector('.evden-ileri').onclick = function () { if (yut) { yut = false; return; } git(1); };
  }
  function ses() {
    var b = D.querySelector('.evden-ses'), video = L[I].tur === 'video';
    b.hidden = !video; b.textContent = SES ? 'Sesi kapat' : 'Sesi aç'; if (video && M) M.muted = !SES;
  }
  function bekle(v) { dur = v; if (M && M.play) { if (v) M.pause(); else M.play().catch(function () {}); } }
  function git(n) { if (I + n >= L.length) { D.close(); return; } I = Math.max(0, I + n); goster(); }
  function cizgi(oran) { [].forEach.call(D.querySelectorAll('.evden-cizgi i'), function (c, i) { c.style.setProperty('--d', i < I ? 1 : i > I ? 0 : oran); }); }
  function goster() {
    var k = L[I], sahne = D.querySelector('.evden-sahne');
    if (M && M.pause) M.pause();
    M = medya(k, false); sahne.textContent = ''; sahne.appendChild(M);
    D.querySelector('.evden-satir span').textContent = yas(k.z);
    gecen = 0; onceki = 0; dur = false; cizgi(0); ses();
    var m = M; if (m.play) m.play().catch(function () { if (M === m && SES) { SES = false; ses(); m.play().catch(function () {}); } });
  }
  function akis(t) {
    raf = requestAnimationFrame(akis);
    var adim = onceki ? Math.min(100, t - onceki) : 0; onceki = t;
    if (dur || !M) return;
    var video = L[I].tur === 'video';
    if (!video && !M.complete) return;
    if (video) { if (!M.duration) return; cizgi(Math.min(1, M.currentTime / M.duration)); if (M.ended && !sakin) git(1); return; }
    if (sakin) { cizgi(1); return; }
    gecen += adim; cizgi(Math.min(1, gecen / FOTO)); if (gecen >= FOTO) git(1);
  }
  function ac(k) {
    if (!D) kur();
    L = taze(); I = Math.max(0, L.indexOf(k)); if (!L.length) { ciz(); return; }
    D.querySelector('.evden-cizgi').innerHTML = L.map(function () { return '<i></i>'; }).join('');
    document.documentElement.style.overflow = 'hidden'; D.showModal(); D.focus(); goster(); cancelAnimationFrame(raf); raf = requestAnimationFrame(akis);
  }

  function yukle() {
    return fetch(KAYNAK, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      KARELER = ((j && j.kareler) || []).map(function (k) { return { tur: k.tur, src: k.src, z: typeof k.z === 'number' ? k.z : Date.parse(k.z) }; }).filter(function (k) { return k.src && isFinite(k.z); }).sort(function (a, b) { return b.z - a.z; });
    }).catch(function () {}).then(ciz);
  }
  if (geri) new MutationObserver(ciz).observe(geri, { attributes: true, attributeFilter: ['hidden'] });
  setInterval(function () { if (!document.hidden) yukle(); }, 300000);
  setInterval(ciz, 60000);
  window.EvdenYenile = yukle;
  yukle();
})();
