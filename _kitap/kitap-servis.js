/* Kitaplar sayfasının ses ve metin deposu (Cloudflare Worker "kitap", ücretsiz plan).
   DEPO: KV, dosyalar 1 MB'lık parçalarla. DB: D1, tek kullanımlık yükleme anahtarlarının SHA-256 özeti.
   GET /d/AD            dosya; Range desteklenir (telefonda ileri geri sarma bununla çalışır)
   PUT /y/AD?p=0        parça · POST /y/AD {tip,boy,n} dosyayı açar · DELETE /y/AD siler (x-anahtar gerekir) */
const PARCA = 1048576, SITE = ['https://mehmetcihatkeles.com', 'https://www.mehmetcihatkeles.com'], AD = /^[a-z0-9][a-z0-9.-]{0,80}$/;
const yanit = (d, s) => new Response(typeof d === 'string' ? d : JSON.stringify(d), { status: s, headers: { 'cache-control': 'no-store' } });
async function izinli(q, env) {
  const a = q.headers.get('x-anahtar'); if (!a || a.length < 32) return false;
  const o = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(a)))].map(b => b.toString(16).padStart(2, '0')).join('');
  return !!await env.DB.prepare('SELECT 1 FROM anahtar WHERE ozet=? AND bitis>?').bind(o, Date.now()).first();
}
export default {
  async fetch(q, env) {
    const u = new URL(q.url), [, yol, ad, fazla] = u.pathname.split('/');
    if (fazla !== undefined || !AD.test(ad || '')) return yanit('Bulunamadı', 404);
    if (yol === 'y') {
      if (!await izinli(q, env)) return yanit('İzin yok', 403);
      if (q.method === 'PUT') { const p = +u.searchParams.get('p'), g = await q.arrayBuffer(); if (!(p >= 0 && p < 60) || !g.byteLength || g.byteLength > PARCA) return yanit('Parça hatalı', 400); await env.DEPO.put(`${ad}/${p}`, g); return yanit({ p, boy: g.byteLength }, 200); }
      if (q.method === 'POST') { const m = await q.json(); if (!(m.boy > 0) || m.n !== Math.ceil(m.boy / PARCA)) return yanit('Bilgi hatalı', 400); await env.DEPO.put(ad, JSON.stringify({ tip: m.tip, boy: m.boy, n: m.n, oz: m.oz })); return yanit({ tamam: 1 }, 200); }
      if (q.method === 'DELETE') { const l = await env.DEPO.list({ prefix: ad + '/' }); await env.DEPO.delete(ad); for (const k of l.keys) await env.DEPO.delete(k.name); return yanit({ silinen: l.keys.length + 1 }, 200); }
      return yanit('Yöntem yok', 405);
    }
    if (yol !== 'd') return yanit('Bulunamadı', 404);
    const kok = q.headers.get('origin'), b = new Headers({ 'accept-ranges': 'bytes', 'vary': 'Origin', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' });
    if (SITE.includes(kok)) { b.set('access-control-allow-origin', kok); b.set('access-control-allow-headers', 'range'); b.set('access-control-expose-headers', 'content-range, content-length, accept-ranges'); }
    if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: b });
    if (q.method !== 'GET' && q.method !== 'HEAD') return yanit('Yöntem yok', 405);
    const m = await env.DEPO.get(ad, { type: 'json' }); if (!m) return new Response('Bulunamadı', { status: 404, headers: b });
    b.set('content-type', m.tip); b.set('etag', `"${m.oz}"`); b.set('cache-control', 'public, max-age=3600');      /* silinince en geç bir saatte telefonlardan da gider */
    if (q.headers.get('if-none-match') === `"${m.oz}"`) return new Response(null, { status: 304, headers: b });
    let bas = 0, son = m.boy - 1, durum = 200; const r = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || ''), ir = q.headers.get('if-range');
    if (r && (r[1] || r[2]) && (!ir || ir === `"${m.oz}"`)) {
      if (r[1]) { bas = +r[1]; if (r[2]) son = Math.min(son, +r[2]); } else bas = Math.max(0, m.boy - +r[2]);
      if (bas > son) { b.set('content-range', `bytes */${m.boy}`); return new Response(null, { status: 416, headers: b }); }
      durum = 206; b.set('content-range', `bytes ${bas}-${son}/${m.boy}`);
    }
    b.set('content-length', son - bas + 1);
    if (q.method === 'HEAD') return new Response(null, { status: durum, headers: b });
    let p = Math.floor(bas / PARCA); const sp = Math.floor(son / PARCA);
    const akis = new ReadableStream({ async pull(c) {
      if (p > sp) return c.close();
      const g = await env.DEPO.get(`${ad}/${p}`, { type: 'arrayBuffer', cacheTtl: 3600 }); if (!g) return c.error(new Error('parça yok'));
      const x = p === Math.floor(bas / PARCA) ? bas % PARCA : 0, y = p === sp ? son % PARCA + 1 : g.byteLength; p++; c.enqueue(new Uint8Array(g, x, y - x)); if (p > sp) c.close();
    } });
    const { readable, writable } = new FixedLengthStream(son - bas + 1); akis.pipeTo(writable).catch(() => {});
    return new Response(readable, { status: durum, headers: b });
  }
};
