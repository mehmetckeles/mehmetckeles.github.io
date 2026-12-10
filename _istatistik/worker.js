// mck-istatistik: mehmetcihatkeles.com ve alt sitelerinin ziyaret sayacı (Cloudflare Worker + D1).
// Kaynağın aslı bu dosya (depoda _istatistik/worker.js). Bağlantılar: DB = D1 "mck-istatistik", SAYAC_TUZ = gizli değişken.
// Her sayfa açılışı tek satır olur (ziyaret). Sayfa açık durdukça 30 sn'de bir /api/nabiz gelir; canli tablosunda
// ziyaretçi başına tek satır güncellenir, "şu an sitede" son 75 sn'de haber verenlerdir. Ziyaretçi kimliği IP ile tarayıcının tuzlu özetidir; IP saklanmaz, çerez yok.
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

const CANLI_MS = 75e3;
const canliYaz = (env, t, site, kim, yol, mobil) =>
  env.DB.prepare("INSERT INTO canli (kim, t, site, yol, mobil) VALUES (?, ?, ?, ?, ?) ON CONFLICT(kim) DO UPDATE SET t = excluded.t, site = excluded.site, yol = excluded.yol, mobil = excluded.mobil")
    .bind(kim, t, site, yol, mobil);

async function say(req, env, o, h, nabiz) {
  if (!o || !IZINLI.test(o)) return bos(403, h);
  const ua = req.headers.get("user-agent") || "";
  if (!ua || BOT.test(ua)) return bos(204, h);
  let b;
  try { b = JSON.parse(await req.text()); } catch { return bos(400, h); }
  const site = String(b.s || "");
  if (!SITELER.includes(site)) return bos(400, h);
  if (!env.SAYAC_TUZ) return bos(500, h);
  const kim = await ozetle(`${env.SAYAC_TUZ}|${req.headers.get("cf-connecting-ip") || ""}|${ua}`);
  const t = Date.now(), yol = String(b.p || "/").slice(0, 160), mobil = /mobi/i.test(ua) ? 1 : 0;
  const yaz = [canliYaz(env, t, site, kim, yol, mobil)];
  if (!nabiz) {
    yaz.push(env.DB.prepare("INSERT INTO ziyaret (t, site, kim, yol, kaynak, ulke, mobil) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(t, site, kim, yol, String(b.r || "").slice(0, 80), (req.cf && req.cf.country) || "", mobil));
    yaz.push(env.DB.prepare("DELETE FROM canli WHERE t < ?").bind(t - 3600e3));
  }
  await env.DB.batch(yaz);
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
  sorgular.push(env.DB.prepare("SELECT site, yol, mobil FROM canli WHERE t >= ? ORDER BY t DESC LIMIT 200").bind(now - CANLI_MS));
  sorgular.push(env.DB.prepare("SELECT site, yol, COUNT(*) AS n FROM ziyaret WHERE t >= ? GROUP BY site, yol ORDER BY n DESC").bind(pencere.hafta));
  const sonuc = await env.DB.batch(sorgular);
  const canliSatir = sonuc[sonuc.length - 2].results;
  const canli = { hepsi: { kisi: canliSatir.length, mobil: canliSatir.filter((r) => r.mobil).length, sayfalar: [] } };
  for (const s of SITELER) canli[s] = { kisi: 0, mobil: 0, sayfalar: [] };
  const say2 = {};
  for (const r of canliSatir) {
    if (!canli[r.site]) continue;
    canli[r.site].kisi++; if (r.mobil) canli[r.site].mobil++;
    const k = r.site + "\u0000" + r.yol; say2[k] = (say2[k] || 0) + 1;
  }
  for (const k of Object.keys(say2).sort((a, b) => say2[b] - say2[a])) {
    const [site, yol] = k.split("\u0000");
    if (canli[site].sayfalar.length < 5) canli[site].sayfalar.push({ yol, n: say2[k] });
    if (canli.hepsi.sayfalar.length < 5) canli.hepsi.sayfalar.push({ site, yol, n: say2[k] });
  }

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
    { simdi: new Date(now).toISOString(), bugun: gunAdi(now), baslangic: "2026-12-10", siteler, canli },
    { headers: { ...h, "cache-control": "no-store" } },
  );
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const o = req.headers.get("origin");
    const h = cors(o);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...h, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "access-control-max-age": "86400" } });
    if (u.pathname === "/api/say" && req.method === "POST") return say(req, env, o, h, false);
    if (u.pathname === "/api/nabiz" && req.method === "POST") return say(req, env, o, h, true);
    if (u.pathname === "/api/ozet" && req.method === "GET") return ozet(env, h);
    return new Response("mehmetcihatkeles.com ziyaret sayacı", { headers: { "content-type": "text/plain; charset=utf-8" } });
  },
};
