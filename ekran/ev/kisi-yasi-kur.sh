#!/bin/bash
# Ev Hâli özeti: her odada kişi okumasının kaç saniyedir değişmediğini de gönderir ("kam_yas"). Takılı kalan kamera böyle ayırt edilir.
# Yalnızca configuration.yaml'daki özet şablonuna tek alan ekler; önce yedek alır, emin olamazsa hiçbir şeyi değiştirmez. Parola, anahtar okumaz.
set -e
D=${1:-/home/mehmet/homeassistant}; CFG=$D/configuration.yaml
if [ -w "$CFG" ] && [ -w "$D" ]; then S=; else S=sudo; fi
YEDEK="$CFG.yedek-kisi-yasi-$(date +%Y%m%d-%H%M%S)"
$S python3 - "$CFG" "$YEDEK" <<'PY'
import re,shutil,sys
p,yedek=sys.argv[1:3]; m=open(p,encoding='utf-8',newline='').read()
def dur(s): print(s+' Hiçbir şey değişmedi.'); sys.exit(1)
if 'kam_yas' in m: print('kam_yas zaten var. Hiçbir şey değişmedi.'); sys.exit(0)
b=re.search(r'^  evhali_ozet:[^\n]*\n(?:(?: {3,}[^\n]*|[ \t\r]*)\n?)*',m,re.M)
if not b: dur('evhali_ozet komutu bulunamadı.')
g=b.group(0); y=list(re.finditer(r'''(\\?["'])kam\1\s*:\s*(\{(?!\{))''',g))
if len(y)!=1: dur('"kam" alanı beklenen yerde değil (%d kez bulundu).'%len(y))
y=y[0]; t=y.group(1); i=y.start(2); n=0; j=i
while j<len(g):
    n+=(g[j]=='{')-(g[j]=='}')
    j+=1
    if n==0: break
if n or '{{' in g[i:j] or '{%' in g[i:j]: dur('"kam" alanının yazılışı beklenenden farklı.')
oda={'sa':'salon_kamerasi','mu':'mutfak_kamerasi','co':'calisma_odasi'}
def ifade(o): s='states.binary_sensor.%s_person_detection'%o; return '((now() - %s.last_changed).total_seconds() | int) if %s else none'%(s,s)
ek=t+'kam_yas'+t+': {'+', '.join(t+k+t+': '+ifade(o) for k,o in oda.items())+'}, '
k=b.start()+y.start(); shutil.copy2(p,yedek)
open(p,'w',encoding='utf-8',newline='').write(m[:k]+ek+m[k:])
print('kam_yas eklendi. Yedek: '+yedek)
PY
echo "TAMAM"
