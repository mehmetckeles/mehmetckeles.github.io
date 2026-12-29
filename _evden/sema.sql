-- Evden servisi (D1). Yalnız kayıt tutar; görüntüler KV'dedir ve süresi dolunca kendiliğinden silinir.
CREATE TABLE IF NOT EXISTS kare (id TEXT PRIMARY KEY, tur TEXT NOT NULL, mime TEXT NOT NULL, boyut INTEGER NOT NULL, parca INTEGER NOT NULL, z INTEGER NOT NULL, son INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS anahtar (ozet TEXT PRIMARY KEY, zaman INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS esleme (ozet TEXT PRIMARY KEY, son INTEGER NOT NULL);
