/* Evden servisi: Mehmet'in telefonundan gelen kareyi 6 saat tutar, siteye verir.
   DB (D1): kayıtlar, telefon anahtarının özeti. DEPO (KV): görüntü parçaları, süresi dolunca Cloudflare siler. */
import SAYFA from './sayfa.html';
import UYGULAMA from './uygulama.js';
import SW from './sw.txt';
import BILDIRGE from './manifest.txt';
import IKON192 from './ikon-192.png';
import IKON512 from './ikon-512.png';

const OMUR = 6 * 3600e3, ONCE = 10 * 60e3, PARCA = 8 * 1024 * 1024, EN_COK = 60;
const SITE = ['https://mehmetcihatkeles.com', 'https://www.mehmetcihatkeles.com'];
const KIMLIK = /^[a-f0-9]{32}$/;
const TURLER = { 'video/mp4': 'video', 'video/quicktime': 'video', 'video/webm': 'video', 'image/jpeg': 'foto' };

const metin = (g, tur, ek) => new Response(g, { headers: { 'content-type': tur, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...ek } });
const json = (v, durum = 200, ek) => new Response(JSON.stringify(v), { status: durum, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...ek } });
const ozet = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function yetkili(istek, env) {
  const a = (istek.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!/^[a-f0-9]{64}$/.test(a)) return false;
  return !!(await env.DB.prepare('SELECT 1 FROM anahtar WHERE ozet=?').bind(await ozet(a)).first());
}
/* Çekim saati, gönderme anından 10 dakika öncesi sayılır. Telefon gönderme anını bildirir; ileri ya da bir saatten eski olamaz. */
function saatler(istek) {
  const simdi = Date.now(), g = Number(istek.headers.get('x-gonderme')) || simdi;
  const z = Math.min(simdi, Math.max(simdi - 3600e3, g)) - ONCE;
  return { z, son: z + OMUR };
}

async function goruntu(istek, env, id) {
  const k = await env.DB.prepare('SELECT mime,boyut,parca FROM kare WHERE id=? AND son>?').bind(id, Date.now()).first();
  if (!k) return json({ hata: 'yok' }, 404);
  let bas = 0, bit = k.boyut - 1, kismi = false;
  const r = /^bytes=(\d*)-(\d*)$/.exec(istek.headers.get('range') || '');
  if (r && (r[1] || r[2])) {
    kismi = true;
    if (r[1]) { bas = +r[1]; if (r[2]) bit = Math.min(bit, +r[2]); } else bas = Math.max(0, k.boyut - +r[2]);
    if (bas > bit) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${k.boyut}`, 'cache-control': 'no-store' } });
  }
  const baslik = { 'content-type': k.mime, 'accept-ranges': 'bytes', 'cache-control': 'no-store', 'content-length': String(bit - bas + 1), 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'cross-origin' };
  if (kismi) baslik['content-range'] = `bytes ${bas}-${bit}/${k.boyut}`;
  const durum = kismi ? 206 : 200;
  if (istek.method === 'HEAD') return new Response(null, { status: durum, headers: baslik });
  let n = Math.floor(bas / PARCA);
  const son = Math.floor(bit / PARCA);
  const akis = new ReadableStream({
    async pull(c) {
      if (n > son) return c.close();
      const b = await env.DEPO.get(`${id}/${n}`, 'arrayBuffer');
      if (!b) return c.error(new Error('parça yok'));
      const s = n * PARCA;
      c.enqueue(new Uint8Array(b, Math.max(0, bas - s), Math.min(b.byteLength, bit - s + 1) - Math.max(0, bas - s)));
      n++;
    },
  }, { highWaterMark: 0 });
  return new Response(akis.pipeThrough(new FixedLengthStream(bit - bas + 1)), { status: durum, headers: baslik });
}

export default {
  async fetch(istek, env) {
    const u = new URL(istek.url), y = u.pathname, m = istek.method;
    if (m === 'GET') {
      if (y === '/') return metin(SAYFA, 'text/html; charset=utf-8', { 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'; img-src 'self' blob:; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'" });
      if (y === '/uygulama.js') return metin(UYGULAMA, 'text/javascript; charset=utf-8');
      if (y === '/sw.js') return metin(SW, 'text/javascript; charset=utf-8');
      if (y === '/manifest.webmanifest') return metin(BILDIRGE, 'application/manifest+json; charset=utf-8');
      if (y === '/ikon-192.png') return metin(IKON192, 'image/png');
      if (y === '/ikon-512.png') return metin(IKON512, 'image/png');
      if (y === '/robots.txt') return metin('User-agent: *\nDisallow: /\n', 'text/plain');
    }
    try {
      if (m === 'GET' && y === '/kareler.json') {
        const { results } = await env.DB.prepare('SELECT id,tur,z FROM kare WHERE son>? ORDER BY z DESC, rowid DESC LIMIT ?').bind(Date.now(), EN_COK).all();
        const o = istek.headers.get('origin');
        return json({ kareler: results.map((k) => ({ id: k.id, tur: k.tur, src: `${u.origin}/kare/${k.id}`, z: k.z })) }, 200, { vary: 'origin', ...(SITE.includes(o) ? { 'access-control-allow-origin': o } : {}) });
      }
      const g = /^\/kare\/([a-f0-9]{32})$/.exec(y);
      if (g && (m === 'GET' || m === 'HEAD')) return await goruntu(istek, env, g[1]);

      /* Telefonu bir kez eşleme: kod D1'de kısa süreli durur, kullanılınca silinir. */
      if (m === 'POST' && y === '/esles') {
        const { kod, anahtar } = await istek.json();
        if (!/^[a-f0-9]{32,64}$/.test(kod || '') || !/^[a-f0-9]{64}$/.test(anahtar || '')) return json({ hata: 'kod' }, 400);
        const s = await env.DB.prepare('DELETE FROM esleme WHERE ozet=? AND son>? RETURNING ozet').bind(await ozet(kod), Date.now()).first();
        if (!s) return json({ hata: 'kod' }, 403);
        await env.DB.prepare('INSERT INTO anahtar (ozet,zaman) VALUES (?,?)').bind(await ozet(anahtar), Date.now()).run();
        return json({ tamam: true });
      }
      /* Paylaşımı servis işçisi karşılar; o hazır değilse kare burada kaybolmasın diye kişi uygulamaya döner. */
      if (m === 'POST' && y === '/paylas') return Response.redirect(`${u.origin}/?tekrar=1`, 303);

      const p = /^\/parca\/([a-f0-9]{32})\/(\d{1,3})$/.exec(y);
      const yazma = (m === 'PUT' && p) || (m === 'POST' && y === '/bitir') || (m === 'DELETE' && g) || (m === 'GET' && y === '/ben');
      if (!yazma) return json({ hata: 'yok' }, 404);
      if (!(await yetkili(istek, env))) return json({ hata: 'yetki' }, 401);
      if (y === '/ben') return json({ tamam: true });

      if (p) {
        const uzun = Number(istek.headers.get('content-length'));
        if (!uzun || uzun > PARCA) return json({ hata: 'boyut' }, 413);
        if (await env.DB.prepare('SELECT 1 FROM kare WHERE id=?').bind(p[1]).first()) return json({ hata: 'var' }, 409);
        await env.DEPO.put(`${p[1]}/${+p[2]}`, istek.body, { expiration: Math.ceil(saatler(istek).son / 1000) });
        return json({ tamam: true });
      }
      if (y === '/bitir') {
        const { id, mime, boyut } = await istek.json();
        if (!KIMLIK.test(id || '') || !TURLER[mime] || !Number.isInteger(boyut) || boyut < 1) return json({ hata: 'bilgi' }, 400);
        const { z, son } = saatler(istek);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM kare WHERE son<=?').bind(Date.now()),
          env.DB.prepare('INSERT OR IGNORE INTO kare (id,tur,mime,boyut,parca,z,son) VALUES (?,?,?,?,?,?,?)').bind(id, TURLER[mime], mime, boyut, Math.ceil(boyut / PARCA), z, son),
        ]);
        return json({ tamam: true, id, z });
      }
      /* Kaldır: kayıt silinir silinmez kare hiçbir yerden açılmaz, ardından dosyası da silinir. */
      const k = await env.DB.prepare('DELETE FROM kare WHERE id=? RETURNING parca').bind(g[1]).first();
      if (k) await Promise.all(Array.from({ length: k.parca }, (_, i) => env.DEPO.delete(`${g[1]}/${i}`)));
      return json({ tamam: true });
    } catch (e) {
      console.error(e);
      return json({ hata: 'servis' }, 500);
    }
  },
};
