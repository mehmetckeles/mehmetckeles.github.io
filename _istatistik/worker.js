// mck-istatistik: mehmetcihatkeles.com ve alt sitelerinin ziyaret sayacı (Cloudflare Worker + D1).
// Kaynağın aslı bu dosya (depoda _istatistik/worker.js). Bağlantılar: DB = D1 "mck-istatistik", SAYAC_TUZ = gizli değişken.
// Her sayfa açılışı tek satır olur. Ziyaretçi kimliği IP ile tarayıcının tuzlu özetidir; IP saklanmaz, çerez yok.
const SITELER = ["ana", "okula", "tarihten", "finansal"];
const IZINLI = /^https:\/\/((www|okula|tarihten|finansal)\.)?mehmetcihatkeles\.com$|^https:\/\/mehmetckeles\.github\.io$/;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|python|curl|wget|httpclient|axios|node-fetch/i;
const IST = 3 * 3600e3; // Türkiye UTC+3, yaz saati yok
const gunBasi = (ms) => { const d = new Date(ms + IST); d.setUTCHours(0, 0, 0, 0); return d.getTime() - IST; };
const gunAdi = (ms) => new Date(ms + IST).toISOString().slice(0, 10);

function cors(o) {
  const h = { vary: "origin" };
  if (o && IZINLI.test(o)) h["access-control-allow-origin"] = o;
  return h;
}
const bos = (status, h) => new Response(null, { status, headers: h });

async function ozetle(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 6).map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function say(req, env, o, h) {
  if (!o || !IZINLI.test(o)) return bos(403, h);
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return bos(204, h);
  let b;
  try { b = JSON.parse(await req.text()); } catch { return bos(400, h); }
  const site = String(b.s || "");
  if (!SITELER.includes(site)) return bos(400, h);
  if (!env.SAYAC_TUZ) return bos(500, h);
  const kim = await ozetle(`${env.SAYAC_TUZ}|${req.headers.get("cf-connecting-ip") || ""}|${ua}`);
  await env.DB.prepare("INSERT INTO ziyaret (t, site, kim, yol, kaynak, ulke, mobil) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(Date.now(), site, kim, String(b.p || "/").slice(0, 160), String(b.r || "").slice(0, 80),
      (req.cf && req.cf.country) || "", /mobi/i.test(ua) ? 1 : 0)
    .run();
  return bos(204, h);
}

async function ozet(env, h) {
  const now = Date.now();
  const bas = gunBasi(now);
  const pencere = { son3saat: now - 3 * 3600e3, bugun: bas, hafta: bas - 6 * 864e5 };
  const adlar = Object.keys(pencere);
  const sorgular = [];
  for (const k of adlar) {
    sorgular.push(env.DB.prepare("SELECT site, COUNT(*) AS n, COUNT(DISTINCT kim) AS v FROM ziyaret WHERE t >= ? GROUP BY site").bind(pencere[k]));
    sorgular.push(env.DB.prepare("SELECT COUNT(*) AS n, COUNT(DISTINCT kim) AS v FROM ziyaret WHERE t >= ?").bind(pencere[k]));
  }
  sorgular.push(env.DB.prepare("SELECT site, yol, COUNT(*) AS n FROM ziyaret WHERE t >= ? GROUP BY site, yol ORDER BY n DESC").bind(pencere.hafta));
  const sonuc = await env.DB.batch(sorgular);

  const siteler = {};
  for (const s of SITELER) siteler[s] = { sayfalar: [] };
  siteler.hepsi = {};
  adlar.forEach((k, i) => {
    for (const s of SITELER) siteler[s][k] = { ziyaretci: 0, sayfa: 0 };
    for (const r of sonuc[i * 2].results) if (siteler[r.site]) siteler[r.site][k] = { ziyaretci: r.v, sayfa: r.n };
    const t = sonuc[i * 2 + 1].results[0] || { n: 0, v: 0 };
    siteler.hepsi[k] = { ziyaretci: t.v, sayfa: t.n };
  });
  for (const r of sonuc[sonuc.length - 1].results) {
    const l = siteler[r.site] && siteler[r.site].sayfalar;
    if (l && l.length < 5) l.push({ yol: r.yol, n: r.n });
  }
  return Response.json(
    { simdi: new Date(now).toISOString(), bugun: gunAdi(now), baslangic: "2026-12-10", siteler },
    { headers: { ...h, "cache-control": "no-store" } },
  );
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const o = req.headers.get("origin");
    const h = cors(o);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...h, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" } });
    if (u.pathname === "/api/say" && req.method === "POST") return say(req, env, o, h);
    if (u.pathname === "/api/ozet" && req.method === "GET") return ozet(env, h);
    return new Response("mehmetcihatkeles.com ziyaret sayacı", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
