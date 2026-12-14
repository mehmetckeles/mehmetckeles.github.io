#!/bin/bash
# Ev Ekranı içtiması: Home Assistant'a "evhali_ictima" komutunu ekler. Tablet günün içtimasını bu komutla Ev Hâli aracına bırakır.
# Yazma anahtarı zaten Pi'de (secrets.yaml içinde evhali_key); bu betik onu görmez, yalnızca adıyla anar.
set -e
D=/home/mehmet/homeassistant; CFG=$D/configuration.yaml
sudo grep -q '^rest_command:' "$CFG" || { echo "configuration.yaml içinde rest_command bölümü bulunamadı. Hiçbir şey değişmedi."; exit 1; }
if sudo grep -q '^  evhali_ictima:' "$CFG"; then echo "evhali_ictima zaten var. Hiçbir şey değişmedi."; exit 0; fi
sudo cp "$CFG" "$CFG.yedek-14aralik-ictima"
sudo python3 - "$CFG" <<'PY'
import sys
p=sys.argv[1]; L=open(p,encoding='utf-8').read().split('\n')
i=[n for n,l in enumerate(L) if l.startswith('rest_command:')][0]
ek='''  evhali_ictima:
    url: "https://evhali.cihatk.workers.dev/ictima"
    method: POST
    content_type: "application/json"
    headers:
      x-ev-key: !secret evhali_key
    timeout: 20
    payload: '{{ {"tarih": tarih, "veri": veri} | tojson }}'
'''.rstrip('\n').split('\n')
L[i+1:i+1]=ek; open(p,'w',encoding='utf-8').write('\n'.join(L))
PY
echo "evhali_ictima komutu eklendi."
echo "TAMAM"
