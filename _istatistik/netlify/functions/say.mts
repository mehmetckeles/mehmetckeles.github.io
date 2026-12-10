import type { Config, Context } from "@netlify/functions";
import { createHash, randomBytes } from "node:crypto";
import { ziyaretler, SITELER, gunAdi, IZINLI, cors } from "../lib/ortak.mts";

// Her sayfa açılışı tek bir kayıt olur; kayıt hiç güncellenmez (sayaç tutulmaz, sayım listeden yapılır).
// Anahtar: gün/site/zaman.ziyaretçi.sayfa  → sayım için kaydın içini okumaya gerek kalmaz.
// Ziyaretçi kimliği IP ile tarayıcının gizli tuzla özetidir; IP'nin kendisi saklanmaz.
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|python|curl|wget|httpclient|axios|node-fetch/i;

export default async (req: Request, context: Context) => {
  const origin = req.headers.get("origin");
  const h = cors(origin);
  if (!origin || !IZINLI.test(origin)) return new Response(null, { status: 403, headers: h });
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204, headers: h });

  let b: { s?: string; p?: string; r?: string };
  try { b = JSON.parse(await req.text()); } catch { return new Response(null, { status: 400, headers: h }); }
  const site = String(b.s ?? "");
  if (!(SITELER as readonly string[]).includes(site)) return new Response(null, { status: 400, headers: h });

  const tuz = Netlify.env.get("SAYAC_TUZ");
  if (!tuz) return new Response("SAYAC_TUZ tanımlı değil", { status: 500, headers: h });
  const kim = createHash("sha256").update(`${tuz}|${context.ip}|${ua}`).digest("hex").slice(0, 12);
  const yol = encodeURIComponent(String(b.p ?? "/").slice(0, 160));
  const now = Date.now();
  const anahtar = `${gunAdi(now)}/${site}/${now.toString(36)}${randomBytes(2).toString("hex")}.${kim}.${yol}`;

  let kaynak = "";
  try { if (b.r) kaynak = String(b.r).includes("/") ? new URL(String(b.r)).hostname : String(b.r).slice(0, 80); } catch {}
  await ziyaretler().setJSON(anahtar, { k: kaynak, u: context.geo?.country?.code ?? "", m: /mobi/i.test(ua) ? 1 : 0 });
  return new Response(null, { status: 204, headers: h });
};

export const config: Config = { path: "/api/say", method: ["POST"] };
