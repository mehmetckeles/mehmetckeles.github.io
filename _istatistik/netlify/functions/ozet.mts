import type { Config } from "@netlify/functions";
import { ziyaretler, ozetler, SITELER, gunAdi, gunBasi, cors } from "../lib/ortak.mts";

type Kayit = { t: number; kim: string; yol: string };
type Gun = Record<string, Kayit[]>; // site → kayıtlar

async function gunuOku(gun: string): Promise<Gun> {
  const sonuc: Gun = Object.fromEntries(SITELER.map((s) => [s, []]));
  const { blobs } = await ziyaretler().list({ prefix: `${gun}/` });
  for (const { key } of blobs) {
    const [, site, govde] = key.split("/");
    if (!sonuc[site] || !govde) continue;
    const i = govde.indexOf("."), j = govde.indexOf(".", i + 1);
    if (i < 0 || j < 0) continue;
    const t = parseInt(govde.slice(0, i - 4), 36);
    let yol = "/";
    try { yol = decodeURIComponent(govde.slice(j + 1)); } catch {}
    sonuc[site].push({ t, kim: govde.slice(i + 1, j), yol });
  }
  return sonuc;
}

// Biten günler bir kez özetlenip saklanır; bugün her seferinde yeniden sayılır.
async function gun(gunAdiStr: string, bugun: string): Promise<Gun> {
  if (gunAdiStr === bugun) return gunuOku(gunAdiStr);
  const o = ozetler();
  const kayitli = (await o.get(`gun/${gunAdiStr}`, { type: "json" })) as Gun | null;
  if (kayitli) return kayitli;
  const g = await gunuOku(gunAdiStr);
  await o.setJSON(`gun/${gunAdiStr}`, g);
  return g;
}

function say(k: Kayit[]) {
  return { ziyaretci: new Set(k.map((x) => x.kim)).size, sayfa: k.length };
}

export default async (req: Request) => {
  const now = Date.now();
  const bugun = gunAdi(now);
  const gunler = Array.from({ length: 7 }, (_, i) => gunAdi(gunBasi(now) - i * 86400_000 + 3600_000));
  const veriler = await Promise.all(gunler.map((g) => gun(g, bugun)));

  const siteler: Record<string, unknown> = {};
  const hepsi: Record<string, Kayit[]> = { son3saat: [], bugun: [], hafta: [] };
  for (const s of SITELER) {
    const hafta = veriler.flatMap((v) => v[s] ?? []);
    const bugunK = veriler[0][s] ?? [];
    const son3 = bugunK.concat(veriler[1][s] ?? []).filter((x) => x.t >= now - 3 * 3600_000);
    // Saat saat bugün (Türkiye saati)
    const saatlik = Array(24).fill(0);
    for (const x of bugunK) saatlik[Math.floor((x.t - gunBasi(now)) / 3600_000)]++;
    // Son 7 günün en çok açılan sayfaları
    const sayac = new Map<string, number>();
    for (const x of hafta) sayac.set(x.yol, (sayac.get(x.yol) ?? 0) + 1);
    const sayfalar = [...sayac].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([yol, n]) => ({ yol, n }));
    siteler[s] = { son3saat: say(son3), bugun: say(bugunK), hafta: say(hafta), saatlik, sayfalar };
    hepsi.son3saat.push(...son3); hepsi.bugun.push(...bugunK); hepsi.hafta.push(...hafta);
  }
  siteler.hepsi = { son3saat: say(hepsi.son3saat), bugun: say(hepsi.bugun), hafta: say(hepsi.hafta) };

  return Response.json(
    { simdi: new Date(now).toISOString(), bugun, baslangic: "2026-12-10", siteler },
    { headers: { ...cors(req.headers.get("origin")), "cache-control": "no-store" } },
  );
};

export const config: Config = { path: "/api/ozet", method: ["GET"] };
