import { getStore } from "@netlify/blobs";

// Kayıtlar Avrupa'da durur. Her getStore çağrısı aynı bölgeyi vermeli.
export const ziyaretler = () => getStore({ name: "ziyaret", region: "eu-central-1", consistency: "strong" });
export const ozetler = () => getStore({ name: "ozet", region: "eu-central-1" });

export const SITELER = ["ana", "okula", "tarihten", "finansal"] as const;
export type Site = (typeof SITELER)[number];

const IST = 3 * 3600_000; // Türkiye UTC+3, yaz saati yok
export const gunAdi = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
export const gunBasi = (ms: number) => { const d = new Date(ms + IST); d.setUTCHours(0, 0, 0, 0); return d.getTime() - IST; };

export const IZINLI = /^https:\/\/((www|okula)\.)?mehmetcihatkeles\.com$|^https:\/\/([a-z0-9-]+--)?(tarihten-kopekler|finansal-bilgiler-okulasi|gentle-marigold-0e07c1)\.netlify\.app$|^https:\/\/mehmetckeles\.github\.io$/;

export function cors(origin: string | null) {
  const h: Record<string, string> = { "vary": "origin" };
  if (origin && IZINLI.test(origin)) h["access-control-allow-origin"] = origin;
  return h;
}
