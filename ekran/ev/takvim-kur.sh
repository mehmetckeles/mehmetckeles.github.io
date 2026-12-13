#!/bin/bash
# Ev Ekranı takvim köprüsü: aracının adresini yalnızca Pi'de saklar ve Home Assistant'a "takvim_yaz" komutunu ekler.
set -e
D=/home/mehmet/homeassistant; CFG=$D/configuration.yaml; SEC=$D/secrets.yaml
echo; echo "Google'daki 'Web uygulaması' adresini yapıştır ve Enter'a bas:"
read -r URL
URL=$(echo "$URL" | tr -d '[:space:]')
case "$URL" in https://script.google.com/macros/s/*/exec) ;; *) echo "Bu adres beklenen biçimde değil (https://script.google.com/macros/s/.../exec). Hiçbir şey değişmedi."; exit 1;; esac
grep -q '^rest_command:' "$CFG" || { echo "configuration.yaml içinde rest_command bölümü bulunamadı. Hiçbir şey değişmedi."; exit 1; }
cp "$CFG" "$CFG.yedek-13aralik-takvim"
touch "$SEC"; sed -i '/^takvim_koprusu:/d' "$SEC"; printf 'takvim_koprusu: "%s"\n' "$URL" >> "$SEC"; chmod 600 "$SEC"
if grep -q '^  takvim_yaz:' "$CFG"; then echo "takvim_yaz zaten var; yalnızca adres güncellendi."; else
python3 - "$CFG" <<'PY'
import sys
p=sys.argv[1]; L=open(p,encoding='utf-8').read().split('\n')
i=[n for n,l in enumerate(L) if l.startswith('rest_command:')][0]
ek='''  takvim_yaz:
    url: !secret takvim_koprusu
    method: post
    content_type: "application/json"
    timeout: 30
    payload: '{"ad": {{ ad | tojson }}, "tur": {{ tur | tojson }}, "takvim_gun": {{ takvim_gun | tojson }}, "yeni_gun": {{ yeni_gun | tojson }}, "saat": {{ saat | default(none) | tojson }}, "oldu": {{ oldu | default(false) | tojson }}}'
'''.rstrip('\n').split('\n')
L[i+1:i+1]=ek; open(p,'w',encoding='utf-8').write('\n'.join(L))
PY
echo "takvim_yaz komutu eklendi."; fi
echo "Adres kaydedildi (yalnızca bu Pi'de, secrets.yaml içinde)."
echo "--- configuration.yaml, rest_command bölümünün başı ---"; grep -n -A9 '^rest_command:' "$CFG" | sed 's/!secret.*/!secret (gizli)/'
echo "TAMAM"
