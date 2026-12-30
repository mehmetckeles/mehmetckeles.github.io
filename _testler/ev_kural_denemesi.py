"""Evde duran ışık kuralları, takılı kalan kamerayla (30 Aralık 2026). Ev Ekranı'nın eve yazdığı kuralları gerçek Home Assistant motorunda, sahte cihazlarla çalıştırır.
Kurulum: python3 -m venv /tmp/hav && /tmp/hav/bin/pip install homeassistant freezegun    Çalıştırma: /tmp/hav/bin/python -I _testler/ev_kural_denemesi.py
Süreler hızlandırılır (15 dakika → 8 saniye); eve bağlanmaz. Bir durum bozulursa çıkış kodu 1 olur."""
import asyncio, copy, datetime as DT, json, os, subprocess, sys, tempfile
from freezegun import freeze_time
import homeassistant.util.dt as du
du.utcnow = lambda: DT.datetime.now(DT.timezone.utc)
du.now = lambda tz=None: DT.datetime.now(tz or du.DEFAULT_TIME_ZONE)
from homeassistant import auth, loader
from homeassistant.config_entries import ConfigEntries
from homeassistant.core import HomeAssistant
from homeassistant.helpers import area_registry, category_registry, device_registry, entity_registry, floor_registry, issue_registry, label_registry, restore_state, template
from homeassistant.setup import async_setup_component

EKRAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ekran', 'ev', 'index.html')
KURAL_JS = r'''
const m=require('fs').readFileSync(process.argv[1],'utf8'),B='/* EVİN HÂLİ · BAŞI */',S='/* EVİN HÂLİ · SONU */',satir=(b)=>{const l=m.split('\n').filter(x=>x.trim().startsWith(b));if(l.length!==1)throw new Error(b);return l[0]};
const k=m.slice(m.indexOf('  function kurallar() {'),m.indexOf('  function evApi('));
const kod=m.slice(m.indexOf(B),m.indexOf(S))+'\nvar SURE=EvinHali.AYAR.sure;'+['var AYAR = EvinHali.AYAR','var KISI = AYAR','var HOLA =','function geceYuzde','function salonYuzde','function odaBul','function kusDk'].map(satir).join('\n')+k+'\nreturn JSON.stringify(kurallar())';
console.log(new Function(kod)());'''
KURAL = json.loads(subprocess.run(['node', '-e', KURAL_JS, EKRAN], capture_output=True, text=True, check=True).stdout)

def hizli(kimlik):
    t = json.dumps([r for r in KURAL if r['id'] in kimlik])
    assert t.count('"id": "ev') == len(kimlik), 'kural bulunamadı'
    for a, b in (('"for": {"minutes": 5}', '"for": {"seconds": 1}'), ('> 600', '> 2'), ('"seconds": 150', '"seconds": 1'), ('{"minutes": 2}', '{"seconds": 2}'), ('"seconds": 30}', '"seconds": 0.3}'), ('> 900', '> 8'), ('{"minutes": 1}', '{"seconds": 0.5}')):
        t = t.replace(a, b)
    return json.loads(t)

SA, CO, MU = ('binary_sensor.%s_person_detection' % o for o in ('salon_kamerasi', 'calisma_odasi', 'mutfak_kamerasi'))
LAMBADER, AVIZE, SALON, HOL, P = 'light.calisma_odasi_lambader', 'light.cihat_avize_lambasi', 'light.oturma_odasi_oturma_odasi', 'light.oturma_odasi_hue_essential_lamp_1', 'media_player.oturma_odasi_samsung_projector_n2'
I1, I2 = 'light.salon_1', 'light.salon_2'
AKSAM, SABAH = '2026-12-30 16:00:00', '2026-12-31 02:30:00'   # 19.00 ve 05.30, İstanbul
CALISMA, SALONK, SABAHK, SONDUR = 'ev_calisma_odasi_karanlikta_isik', 'ev_salon_oturma_isigi', 'ev_sabah_erken_kalkis_isigi', 'ev_calisma_odasi_bosalinca_isik'

async def dene(kimlik, an, basla, f):
    """basla: başlangıçta 'on' olan cihazlar (takılı kamera böyle kurulur). Dönen: lambalara gelen komutlar."""
    h = HomeAssistant(tempfile.mkdtemp()); h.config.latitude, h.config.longitude = 40.99, 29.12
    await h.config.async_set_time_zone('Europe/Istanbul'); loader.async_setup(h); template.async_setup(h)
    for m in (area_registry, category_registry, floor_registry, label_registry, entity_registry, device_registry, issue_registry):
        s = m.async_load(h)
        if asyncio.iscoroutine(s): await s
    h.config_entries = ConfigEntries(h, {}); h.auth = await auth.auth_manager_from_config(h, [], []); await restore_state.async_load(h)
    c = []
    def isik(x):
        e = x.data['entity_id']; e = [e] if isinstance(e, str) else e
        c.append(('yandı' if x.service == 'turn_on' else 'söndü', e))
        for k in e: h.states.async_set(k, 'on' if x.service == 'turn_on' else 'off')
    for s in ('turn_on', 'turn_off'): h.services.async_register('light', s, isik)
    h.services.async_register('logbook', 'log', lambda x: None)
    h.states.async_set('sun.sun', 'below_horizon'); h.states.async_set(SALON, 'off', {'entity_id': [I1, I2, HOL]})
    for k in (SA, CO, MU, LAMBADER, AVIZE, HOL, P, I1, I2): h.states.async_set(k, 'on' if k in basla else 'off')
    assert await async_setup_component(h, 'automation', {'automation': hizli(kimlik)}); await h.async_start(); await h.async_block_till_done()
    await asyncio.sleep(2.2)
    async def ver(k, s, bekle=.2): h.states.async_set(k, s); await asyncio.sleep(bekle)
    async def otur(sn):
        for _ in range(int(sn * 2)): await ver(SA, 'on', .25); await ver(SA, 'off', .25)
    await f(ver, otur); await asyncio.sleep(.3); await h.async_stop(force=True)
    return [x[0] for x in c], [k for x in c for k in x[1]]

async def bekle(ver, otur): await asyncio.sleep(3)
async def gir(ver, otur): await ver(CO, 'on')
async def kop(ver, otur):
    for _ in range(3): await ver(CO, 'unavailable'); await ver(CO, 'on')
async def elle(ver, otur): await ver(LAMBADER, 'off', 3)
async def cozul(ver, otur): await ver(CO, 'off'); await ver(CO, 'on')
async def avize(ver, otur): await ver(AVIZE, 'on', 1.6)
async def kalk(ver, otur): await otur(5); await asyncio.sleep(10)
async def otururkenTakil(ver, otur): await otur(5); await ver(SA, 'on', 10)
async def salonKop(ver, otur):
    for _ in range(12): await ver(SA, 'unavailable'); await ver(SA, 'on')
DURUM = [
    ('Çalışma odası: gerçekten giren olursa lambader yanar', [CALISMA], AKSAM, [], gir, ['yandı']),
    ('Çalışma odası: saatlerdir "kişi var"da takılı kamera lambader yakmaz', [CALISMA], AKSAM, [CO], bekle, []),
    ('Çalışma odası: takılı kamera kopup gelirse de yakmaz', [CALISMA], AKSAM, [CO], kop, []),
    ('Çalışma odası: lambader elle söndürülünce takılı kamera yeniden yakmaz', [CALISMA], AKSAM, [CO, LAMBADER], elle, []),
    ('Çalışma odası: takılma çözülünce giren için yine yanar', [CALISMA], AKSAM, [CO], cozul, ['yandı']),
    ('Yukarı çıkınca: kamera takılı olsa da lambader söner', [CALISMA, SONDUR], AKSAM, [CO, LAMBADER], avize, ['söndü']),
    ('Sabah: üç kamera da takılıyken ışık yanmaz', [SABAHK], SABAH, [SA, CO, MU], bekle, []),
    ('Salon: oturana yanar, kalkınca söner', [SALONK], AKSAM, [], kalk, ['yandı', 'söndü']),
    ('Salon: takılı kamera ışık yakmaz', [SALONK], AKSAM, [SA], bekle, []),
    ('Salon: kopup kopup gelen takılı kamera ışık yakmaz', [SALONK], AKSAM, [SA], salonKop, []),
    ('Salon: ışık yandıktan sonra kamera takılırsa ışık açık kalmaz', [SALONK], AKSAM, [], otururkenTakil, ['yandı', 'söndü']),
]
async def ana():
    hata = 0
    for ad, kimlik, an, basla, f, beklenen in DURUM:
        with freeze_time(an, tick=True, real_asyncio=True): sonuc, lamba = await dene(kimlik, an, basla, f)
        tamam = sonuc == beklenen and not (SALONK in kimlik and HOL in lamba); hata += not tamam
        print(('GEÇTİ ' if tamam else 'HATA  ') + ad + ' — ' + (', '.join(sonuc) or 'ışık komutu yok'), flush=True)
    print('\nIşık kuralları: %d/%d' % (len(DURUM) - hata, len(DURUM))); sys.exit(1 if hata else 0)
asyncio.run(ana())
