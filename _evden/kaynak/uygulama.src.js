import { Input, Output, Conversion, BlobSource, BufferTarget, Mp4OutputFormat, MP4, QTFF, WEBM, MATROSKA } from 'mediabunny';
const PARCA = 8 * 1024 * 1024, KENAR = 720, HIZ = 2.5e6;
const el = (i) => document.getElementById(i), durum = (s) => { el('durum').textContent = s; };
const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const anahtar = () => localStorage.getItem('evden-anahtar');

/* ---- telefondaki sıra: uygulama yarıda kapanırsa kare kaybolmaz ---- */
const db = await new Promise((ok, no) => { const r = indexedDB.open('evden', 1); r.onupgradeneeded = () => r.result.createObjectStore('sira', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const islem = (kip, f) => new Promise((ok, no) => { const t = db.transaction('sira', kip), r = f(t.objectStore('sira')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });

async function iste(yol, sec = {}) {
  const r = await fetch(yol, { ...sec, headers: { authorization: `Bearer ${anahtar()}`, ...sec.headers } });
  if (!r.ok) throw Object.assign(new Error(yol), { kod: r.status });
  return r;
}

/* ---- küçültme: her telefonda oynayan H.264, kısa kenar 720; konum ve cihaz bilgisi yeni dosyaya geçmez ---- */
async function videoKucult(dosya, ilerle) {
  const input = new Input({ source: new BlobSource(dosya), formats: [MP4, QTFF, WEBM, MATROSKA] });
  const iz = await input.getPrimaryVideoTrack();
  if (!iz) throw new Error('görüntü yok');
  const g = await iz.getDisplayWidth?.() ?? iz.displayWidth, y = await iz.getDisplayHeight?.() ?? iz.displayHeight;
  const o = Math.min(1, KENAR / Math.min(g, y)), cift = (n) => 2 * Math.round(n * o / 2);
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const c = await Conversion.init({
    input, output, tracks: 'primary', tags: {}, showWarnings: false,
    video: { width: cift(g), height: cift(y), fit: 'fill', codec: 'avc', bitrate: HIZ, forceTranscode: true, allowTransformationMetadata: false, keyFrameInterval: 2 },
    audio: { codec: 'aac' }, // telefonun sesi zaten AAC; olduğu gibi kopyalanır
  });
  if (!c.isValid || !c.utilizedTracks.some((t) => t.type === 'video')) throw new Error('çevrilemedi');
  c.onProgress = ilerle;
  await c.execute();
  return new Blob([output.target.buffer], { type: 'video/mp4' });
}
async function fotoKucult(dosya) {
  const b = await createImageBitmap(dosya), o = Math.min(1, 1600 / Math.max(b.width, b.height));
  const t = document.createElement('canvas'); t.width = Math.round(b.width * o); t.height = Math.round(b.height * o);
  t.getContext('2d').drawImage(b, 0, 0, t.width, t.height); b.close();
  return new Promise((ok, no) => t.toBlob((x) => (x ? ok(x) : no(new Error('foto'))), 'image/jpeg', 0.85));
}
async function yukle(id, veri, zaman, ilerle) {
  const h = { 'x-gonderme': String(zaman) }, n = Math.ceil(veri.size / PARCA);
  for (let i = 0; i < n; i++) {
    for (let d = 0; ; d++) {
      try { await iste(`/parca/${id}/${i}`, { method: 'PUT', body: veri.slice(i * PARCA, (i + 1) * PARCA), headers: h }); break; }
      catch (e) { if (e.kod === 409) return; if (d >= 4 || (e.kod && e.kod < 500)) throw e; await new Promise((r) => setTimeout(r, 1000 * 2 ** d)); }
    }
    ilerle((i + 1) / n);
  }
  await iste('/bitir', { method: 'POST', body: JSON.stringify({ id, mime: veri.type, boyut: veri.size }), headers: { ...h, 'content-type': 'application/json' } });
}

/* ---- ekran ---- */
const adresler = [];
function satir(ul, gorsel, yazi, ad, tikla) {
  const li = document.createElement('li'), k = document.createElement('div'), s = document.createElement('span'), d = document.createElement('button');
  gorsel.className = 'on'; k.className = 'k'; s.textContent = yazi; k.append(s);
  d.type = 'button'; d.textContent = ad || ''; d.hidden = !ad; d.onclick = tikla || null;
  li.append(gorsel, k, d); ul.append(li); ul.hidden = false;
  return { li, k, s, d };
}
function onizleme(src, video) {
  const m = document.createElement(video ? 'video' : 'img'); if (video) { m.muted = true; m.playsInline = true; m.preload = 'metadata'; src += '#t=0.1'; } else m.alt = '';
  m.src = src; return m;
}
const kalan = (z) => { const dk = Math.max(1, Math.round((z + 6 * 3600e3 - Date.now()) / 60000)); return dk < 60 ? `${dk} dakika daha durur` : `${Math.floor(dk / 60)} saat ${dk % 60 ? `${dk % 60} dakika ` : ''}daha durur`; };
async function listele() {
  const { kareler } = await (await fetch('/kareler.json', { cache: 'no-store' })).json(), ul = el('kareler');
  ul.textContent = ''; ul.hidden = !kareler.length;
  kareler.forEach((k) => {
    const r = satir(ul, onizleme(k.src, k.tur === 'video'), kalan(k.z), 'Kaldır', async () => {
      r.d.disabled = true;
      try { await iste(`/kare/${k.id}`, { method: 'DELETE' }); await listele(); } catch (_) { r.d.disabled = false; r.s.textContent = 'Kaldırılamadı. Yeniden deneyin.'; }
    });
  });
  return kareler.length;
}

let calisiyor = false;
async function calis() {
  if (calisiyor) return; calisiyor = true;
  let kilit = null, hatali = false; const ul = el('sira');
  try {
    const l = (await islem('readonly', (s) => s.getAll())).sort((a, b) => a.zaman - b.zaman);
    if (l.length) try { kilit = await navigator.wakeLock?.request('screen'); } catch (_) { /* ekran kilidi şart değil */ }
    ul.textContent = ''; ul.hidden = !l.length;
    const isler = l.map((is) => {
      const video = is.dosya.type.startsWith('video/'), a = URL.createObjectURL(is.dosya); adresler.push(a);
      const r = satir(ul, onizleme(a, video), 'Sırada'), p = document.createElement('progress'); p.max = 1; p.value = 0; r.k.append(p);
      return { is, video, r, p };
    });
    for (const { is, video, r, p } of isler) {
      durum('Gönderiliyor. Bu ekran açık kalsın.');
      const sil = async () => { await islem('readwrite', (s) => s.delete(is.id)); r.li.remove(); ul.hidden = !ul.children.length; };
      let veri = is.hazir;
      if (!veri) {
        r.s.textContent = 'Küçültülüyor';
        try { veri = is.oldugu ? is.dosya : video ? await videoKucult(is.dosya, (x) => { p.value = x * 0.6; }) : await fotoKucult(is.dosya); }
        catch (e) {
          console.warn(e); hatali = true; p.remove();
          r.s.textContent = 'Küçültülemedi. Olduğu gibi giderse bazı telefonlarda açılmayabilir, dosyadaki konum bilgisi de silinmez.';
          r.d.hidden = false; r.d.textContent = 'Vazgeç'; r.d.onclick = sil;
          if (video) { const g = document.createElement('button'); g.type = 'button'; g.textContent = 'Olduğu gibi gönder'; g.onclick = async () => { await islem('readwrite', (s) => s.put({ ...is, oldugu: true })); calis(); }; r.k.append(g); }
          continue;
        }
        if (!is.oldugu) await islem('readwrite', (s) => s.put({ ...is, dosya: veri, hazir: veri }));
      }
      r.s.textContent = 'Yükleniyor'; p.value = 0.6;
      try { await yukle(is.id, veri, is.zaman, (x) => { p.value = 0.6 + x * 0.4; }); await sil(); }
      catch (e) {
        hatali = true; r.s.textContent = e.kod === 401 ? 'Bu telefon henüz eşlenmemiş.' : 'Yüklenemedi. Kare telefonda duruyor.';
        r.d.hidden = false; r.d.textContent = 'Yeniden dene'; r.d.onclick = () => calis();
      }
    }
    const n = await listele().catch(() => 0);
    durum(hatali ? 'Gitmeyen kare var.' : l.length ? 'Gönderildi.' : n ? 'Şu an görünenler' : 'Şu an görünen kare yok. Galeride bir kare açın, Paylaş’tan Evden’i seçin.');
  } finally { calisiyor = false; kilit?.release?.(); if (!hatali) while (adresler.length) URL.revokeObjectURL(adresler.pop()); }
}

el('dosya').onchange = async (e) => {
  const l = [...e.target.files], simdi = Date.now(); e.target.value = '';
  for (const dosya of l) await islem('readwrite', (s) => s.put({ id: hex(16), dosya, zaman: simdi }));
  calis();
};
let istem = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); istem = e; el('kur').hidden = !anahtar(); });
addEventListener('appinstalled', () => { el('kur').hidden = true; durum('Kuruldu. Galeride bir kare açın, Paylaş’tan Evden’i seçin.'); });
el('kur').onclick = async () => { if (istem) { await istem.prompt(); istem = null; el('kur').hidden = true; } };

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
navigator.storage?.persist?.();
const kod = /^#esles=([a-f0-9]{32,64})$/.exec(location.hash);
if (kod) {
  history.replaceState(null, '', '/');
  const a = hex(32), r = await fetch('/esles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kod: kod[1], anahtar: a }) }).catch(() => null);
  if (r?.ok) localStorage.setItem('evden-anahtar', a);
}
if (!anahtar()) durum(kod ? 'Bu bağlantının süresi dolmuş ya da daha önce kullanılmış.' : 'Bu telefon eşlenmemiş.');
else {
  el('sec').hidden = false; if (istem) el('kur').hidden = false;
  if (new URLSearchParams(location.search).has('tekrar')) { history.replaceState(null, '', '/'); await listele().catch(() => 0); durum('Kare alınamadı. Galeriden bir kez daha paylaşın ya da buradan seçin.'); }
  else calis();
}
addEventListener('online', () => { if (anahtar()) calis(); });
