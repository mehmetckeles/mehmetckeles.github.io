# Evden servisi

Mehmet'in telefonundaki "Evden" uygulaması ve kareleri 6 saat tutan Cloudflare Worker (`evden`). Siteye henüz bağlı değil.

- `kaynak/`: uygulama ve servis. `node yap.mjs <node_modules> evden-servis.js` tek dosyada toplar (esbuild ve mediabunny gerekir).
- `evden-servis.js`: Cloudflare'e konan dosya. Bağlantılar: `DB` = D1 `evden`, `DEPO` = KV `evden`.
- `sema.sql`: D1 tabloları. `dene.js`: yerelde uçtan uca deneme (`wrangler dev --port 8790`).
- Telefon eşleme: `esleme` tablosuna tek kullanımlık kodun SHA-256 özeti ve bitiş saati (ms) yazılır, telefonda `/#esles=KOD` açılır.
