# mehmetcihatkeles.com

Mehmet Cihat Keleş'in kişisel sitesi. GitHub Pages'te yayınlanır.

## Sayfalar
- `index.html` ana sayfa · `konaklama.html` konaklama, ücret hesaplama ve formlar
- `tut.html` Temel Uyum Terapisi · `cv.html` CV · `yazilar.html` + `yazi/` yazılar

## Yeni yazı eklemek
1. `icerik/yazilar/` altına mevcut yazılardaki biçimde bir `.md` dosyası koy.
2. `python3 build.py` çalıştır. Yazı sayfası, Yazılar listesi ve ana sayfadaki "Son yazılar" güncellenir.

## Fiyatı güncellemek
`js/hesap.js` dosyasının başındaki `FIYATLAR` listesi. Yeni fiyat, başladığı günle (`bas`) listenin sonuna eklenir; her gece kendi tarihinin ücretiyle hesaplanır, sayfalardaki fiyat yazısı (gecelikte en az–en çok aralığı, `EN_COK_ARTIS`) ve "… itibaren" notu kendiliğinden değişir. Aynı liste `bizde/index.html` ve `gelirken/index.html` içinde de durur; üçü birlikte değişir. Sonra `node _testler/fiyat_testi.js`. 26 Aralık 2026'da kayıtlı olan dört rezervasyon eski ücretle sürer (`ESKI_REZERVASYON`; ödeme sayfasında bırakılan günden, bizde ve gelirken sayfalarında köpeğin adı ve bırakılan günden tanınır); hepsi bitince liste silinebilir.
Fiyat geçmişi tablosuna yeni satır `konaklama.html` içinde, `<table class="hist">` içine eklenir; altındaki nottaki yıl da güncellenir. Tablo açık durur, Ücret sayfası ona bağlantı verir.

## Formlar
Tanışma (`tanisma-gorusmesi/`) ve ön rezervasyon (`on-rezervasyon/`) formları Google Form'a gönderir (`js/form.js` içinde `FORM` ve `ALAN`).
Tanışma günleri ve saatleri `js/tanisma.js` başındaki `SAATLER`, `GUNLER`, `KAPALI`, `ILERI` ile değişir (`ILERI` artarsa betikteki `TANISMA_ILERI` de). Aile gün seçince o gün evde olacak köpekler betiğin `?tanisma=GÜN` yanıtından gelir; takvim kaydındaki "Cins:", "Yaş:", "Cinsiyet:", "Kısır: evet/hayır" satırları da varsa görünür (satırda başka bir şey yazıyorsa hiç çıkmaz); kaçıncı gelişi olduğu yalnız "Kimlik:" satırı olan kayıtta görünür. Betik değişince `node _testler/bildirim_testi.js`.
Cevaplar Drive'daki "Site talepleri · mehmetcihatkeles.com" tablosuna düşer; her yeni talepte e-posta bildirimi gelir.

## Kitaplar (/kitaplar/)

Oysa'nın dinlendiği sayfa. Bölümler `kitaplar/bolumler.json` dosyasındadır: `ses` ve `metin` alanı olan bölüm açıktır, olmayan "Bölümler" listesinde ve İçindekiler'de günüyle soluk durur; bir bölüm bitince sonraki açıksa "Devam et", değilse günü görünür. Ses, metin ve kelime zamanları bu depoya HİÇ konmaz (depo herkese açık, geçmişi kalıcıdır): Cloudflare'deki ücretsiz `kitap` servisinde (kodu `_kitap/kitap-servis.js`) dururlar, `bolumler.json` onların tam adresini yazar. Yükleme `_kitap/yukle.sh` ile, tek kullanımlık anahtarla yapılır; anahtarın SHA-256 özeti D1 `kitap` tablosuna yazılır, iş bitince silinir. Yayımlanmamış bölüm servise de yüklenmez. Dosya adı sürümlüdür (`oysa-1-v2.mp3`): ses yenilenirse yeni adla yüklenir, `bolumler.json`'daki satır değişir, eskisi servisten silinir. Bölümü tümüyle kaldırmak için `bolumler.json` satırındaki `ses` ve `metin` çıkarılır, dosyalar servisten silinir.

## Eski adresler
`post/…` ve `blog/`, `on-rezervasyon/` gibi klasörler, Wix'teki eski adresleri yeni sayfalara yönlendirir.

## Yazı boyutları

Sitedeki bütün yazı boyutları `css/site.css` dosyasının başındaki dokuz basamaklı ölçekten gelir (`--t-etiket`, `--t-kucuk`, `--t-metin`, `--t-govde`, `--t-giris`, `--t-ara`, `--t-bolum`, `--t-sayfa`, `--t-vitrin`). Yeni bir öğe eklerken bunlardan birini kullanın; yeni bir piksel değeri yazmayın. Bir basamağı değiştirmek, o basamağı kullanan her yeri birlikte değiştirir.

## Paylaşım görseli ve arama motorları

- Bağlantı WhatsApp, Instagram ya da başka bir yerde paylaşıldığında görünen görsel `img/paylasim.jpg` (1200×630). Değiştirmek için aynı adla yenisini koymak yeterli.
- Tarayıcı sekmesindeki küçük simge (favicon): kökte `favicon.svg`, `favicon.ico` (16/32/48) ve `apple-touch-icon.png` (180, iPhone ana ekranı). Her sayfa bu üçüne bağlanır; `build.py` şablonu da. Bağlantısı olmayan eski yönlendirme sayfaları kökteki `favicon.ico`'yu kendiliğinden kullanır. Okula, Tarihten ve Finansal kendi depolarında kendi simgelerini taşır.
- `sitemap.xml` ve `robots.txt` arama motorları için. Yeni bir yazı eklendiğinde `sitemap.xml`'e bir satır eklenir.

## Dil

Müşteriye dönük her kelime, müşterinin yerinden ve onun yaptığı işle yazılır; işletmenin iç terimi yazılmaz. Sitede bir zamanlar "Teslim saati" yazıyordu. Müşteri bunu "köpeğimi size teslim edeceğim saat" diye okudu, oysa kastedilen köpeği geri alacağı saatti. Bu yüzden hesaplamada ve formlarda "Bırakacağınız gün", "Alacağınız gün", "Alacağınız saat" yazar. Yeni bir metin eklerken şunu sorun: Bunu ilk kez okuyan biri kendi kafasında hangi sahneyi kuruyor?

## Ücret ve ödeme sistemi

Bütün hesaplar `js/hesap.js` içindeki `FIYATLAR` listesi ve `FIYAT` bloğundan çalışır: gecelik ve gündüz ücreti, alış günü sınırları (15.00'ten sonra gündüz misafirliği, 19.00'dan sonra bir gecelik ücret; tam 19.00 gündüz sayılır, `tamGunDahil`), köpek, gece ve kreş indirimleri, ödeme sayfasındaki −%5 / +%20 ayarı. Bazı rakamlar sayfalarda düz yazı olarak da geçer (konaklama ve ücret sayfasındaki indirim satırları, ücret sayfasının açıklama satırı, fiyat geçmişi tablosu); fiyat değişince onlar da elle güncellenir. Ayrıntılı çalışma dosyası: https://claude.ai/artifact/K44dQGpXiZu4YuAqFWQL21

Geceye göre ücret ve yer (27 Aralık 2026, deneme): `js/geceler.js`. O gece evdeki köpek sayısı yeni gelenle birlikte 6 olunca gecelik ücret %10, 7'de %20, 8'de %30 artar; 2027 boyunca ev en çok 8 köpek ağırlar, dolu geceye hesaplayıcı ve ön rezervasyon formu yeni misafir almaz. Her gece kendi sayısıyla hesaplanır, Cedric sayılmaz, gündüz misafirliği ve akşam alış eki değişmez. Sayılar betikteki `geceSayilariJson()`'dan (`?geceler=1`, herkese açık dağıtım, yalnız tarih ve sayı) gelir; bilgi gelmezse normal ücret gösterilir. Ödeme, bizde ve gelirken sayfaları rezervasyonun takvime yazıldığı andaki sayıyı kullanır: sonradan gelenler ailenin ücretini değiştirmez; formdan gelen talepte ailenin gördüğü artış "Gece artışı: 0,10,20" satırıyla takvim kaydına da geçer ve aynen okunur (satır silinmez). `KADEME_BASI`'ndan önce yazılmış kayıtlar normal ücretle kalır. Test: `node _testler/kalabalik_testi.js`. Aile tarihlerini seçince hesaplayıcı o günlerde evde kaç köpek olacağını söyler (`js/hesap.js` › `evCumlesi`); 6. köpekten itibaren artışı ve erken planlama davetini ekler, ev doluysa en yakın uygun günleri gösterir. Sayı gelmezse bir şey yazmaz.

Her değişiklikten sonra uçtan uca test: depo klasöründe `python3 -m http.server 8767` açıkken `python3 _testler/hesap_testi.py` (13 Aralık 2026: 128/128).

Ev Hâli cümle kuralları (`ev-hali/hal.js`) değişince: `node _testler/ev_cumle_denemesi.js`. Kayıtlı günlerle ve eski kuralla karşılaştırmak için kullanım dosyanın başında yazar.

Sürüm 1 (30 Aralık 2026): evin hâli (kim nerede, hangi okumaya güvenilir) tek yerde çıkarılır: `ev-hali/hal.js` içindeki EVİN HÂLİ bölümü. Oda, kamera ve cihaz adları, tatil ve temizlik günleri oradaki `AYAR`dadır; başka bir evde kurarken önce orası değişir. Ev Ekranı aynı bölümün kopyasını taşır: değişince `node _testler/evin_hali_kopya.js --yaz` ve Ev Ekranı'nda `SURUM` artar. Evdeki on kural `ekran/ev/index.html` içindeki `kurallar()` listesindedir; tablet açılınca eve kurar. Hiçbir hâl anlık söylenmez: her hâlin ne kadar sürünce başladığı (`baslar`) ve ne kadar kesilince bittiği (`biter`) `AYAR.sure` tablosundadır; site, Ev Ekranı ve ışık kuralları oradan okur. Akşam salonda oturana yanan hafif ışığın yüzdesi `ekran/hol-isik.json` içinde `salon` ile değişir (yoksa 25, 0 → hiç yanmaz).

Takılı kamera (30 Aralık 2026): `ev-hali/hal.js`, kişi okumasının kaç dakikadır değişmediğine de bakar (satırlarda `sa_y`, `mu_y`, `co_y`; yoksa eskisi gibi davranır). Değer evden gelir: Pi'de bir kez `ekran/ev/kisi-yasi-kur.sh`, serviste (`evhali`) `kam_yas` alanı. Işık kuralları değişince: `_testler/ev_kural_denemesi.py` (kurulumu dosyanın başında).

Köpek kartı (`js/misafir.js`) son listeyi tarayıcıda saklar ve yenisi gelene kadar gösterir; yalnızca aynı günün, en çok 3 saatlik listesi. Değişince: `node _testler/misafir_karti_testi.js`.

## Panel (Çalışma Merkezi'ne taşındı)

15 Aralık 2026'dan beri panelin bütün işleri Çalışma Merkezi uygulamasında (https://claude.ai/artifact/X8USmxFAmfoXPSGisie3vp): Bugün › Şu an evde'de her köpeğin "Hesap →" düğmesi ödeme sayfasını /odeme/?hazirla&giris&cikis&saat(&kopek) ile dolu açar (alış saati takvim kaydındaki "Ev Ekranı · gidiş saati" satırından, yoksa açıklamadaki "alış … 17.00"dan, o da yoksa 19.00); Bugün › "Ailelere ve okumaya" kutusunda paylaşılan sayfaların bağlantıları (Kopyala, Aç) ve hazırlama ekranları (/bizde/?hazirla, /gelirken/?hazirla, /odeme/?hazirla); Rakamlar › "Site ziyaretleri". Uygulama başka adreslere istek atamadığı için ziyaret sayılarını mck-istatistik D1 veritabanından Mehmet'in Cloudflare bağlantısıyla okur (sorgular worker.js'teki /api/ozet ile aynı; worker'daki sorgu değişirse uygulamadaki de değişir).

mehmetcihatkeles.com/panel artık yalnız bir yönlendirme: eski ana ekran simgesi ve yer imleri Çalışma Merkezi'ne açılır. Ailelere giden sayfaların hiçbiri (bizde, gelirken, ödeme, formlar, konaklama) panele bağlı değildir; olduğu gibi sitede durur.

## Talep bildirimi

Ön rezervasyon ve tanışma formları Google Form'a, oradan Drive'daki "Site talepleri · mehmetcihatkeles.com" tablosuna düşer. Tabloya bağlı "Talep bildirimi" adlı Apps Script (Uzantılar → Apps Script) her yeni satırda cihatk@gmail.com'a "Yeni talep · Ad Soyad · …" başlıklı bir e-posta yollar: ad, telefon, köpek, tarihler, ayrıntılar ve hazır mesajla WhatsApp'ı açan "WhatsApp'ta yanıtla" düğmesi. Kodun bir kopyası _bildirim/talep-bildirimi.gs; değişiklik önce orada yapılır, sonra Apps Script'e yapıştırılır. kur() tetikleyiciyi ve iki takvimi kurar, sonTalebiGonder() son talep için bildirimi yeniden yollar.

Gmail kendinize gönderilen e-postada ses çıkarmadığı için (ve Google Formlar'ın kendi bildirimi Gmail'de gelen kutusuna düşmediği için) telefonu öttüren şey takvim: her talepte kırmızı "Site talepleri" takviminde iki dakika sonrasına, 0 dakikalık hatırlatmalı kısa bir kayıt açılır; temizle() her gece 03.00 civarı önceki günlerin bu kayıtlarını siler. E-postada ve bu kayıtta "WhatsApp'ta yanıtla" ve "Takvime işle" bağlantıları var. "Takvime işle" bir web uygulamasıdır (Dağıt → Dağıtımları yönet; Çalıştıran: Mehmet, Erişim: yalnızca Mehmet; adres koddaki WEB_URL): imzalı bağlantıyla açılınca gündüz günlerini ayrı ayrı, konaklamayı bırakış–alış arası tek şerit olarak yeşil "Misafirler" takvimine tüm gün kaydı yazar ve tablonun H sütununa "Takvime işlendi" damgası basar; ikinci dokunuşta yeniden yazmaz. Tanışma taleplerinde gün olmadığı için yalnız WhatsApp bağlantısı vardır. doGet değişirse aynı dağıtıma yeni sürüm verilir (adres değişmez); öteki işlevler kaydedilir kaydedilmez geçerlidir. Hazır mesajlar: gündüz misafirliği ve konaklama "… tarihlerindeki … talebinizi aldım. Görüşmek üzere.", tanışma "… tanışma talebinizi aldım. Uygun bir günü birlikte belirlemek için sizi arayacağım." Hitap ("Özge Hanım / Ali Bey") sık kullanılan adlardan tahmin edilir, tahmin edilemezse yalnız ad yazılır.

## Hızlı kapı (tanıyan aileler için)

Her sayfanın başında, Menü'nün yanında sarı "Planla" düğmesi var (/planla/: gündüz misafirliği, konaklama, ödeme, tanışma). Ana sayfanın en üstünde de "Gündüz misafirliği planla" ve "Konaklama planla" düğmeleri ile Ödeme ve Ücreti hesapla bağlantıları duruyor. Gündüz misafirliği /on-rezervasyon/?tur=gunduz adresine gider: form yalnız "Getireceğiniz gün"ü sorar, alınacak gün aynı gün sayılır, başka günler "+ Bir gün daha ekle" ile eklenir. Başlıktaki düğme build.py şablonunda da var; yeni sayfalara kendiliğinden gelir.

Ön rezervasyon formu tanıyan aileler için: ad, soyad, telefon ve köpek "Bilgilerimi bu telefonda hatırla" işaretliyse (varsayılan) ailenin kendi cihazında localStorage'da 'mck-aile' anahtarıyla saklanır; sonraki ziyarette "Bilgileriniz" kutusunda tek satır görünür, "Değiştir" alanları açar, işaret kaldırılıp gönderilirse kayıt silinir. Sağlık soruları tek soruya indi: "Son görüşmemizden bu yana değişen bir şey var mı?" (Hayır, her şey aynı / Evet → "Ne değişti?"); talebe "Son görüşmeden beri değişiklik: yok" ya da yazılan metin olarak gider. Zorunlu alerji sorusu yalnız tanışma formunda.

Ön rezervasyon gönderilince teşekkür ekranında misafirin seçtiği günler sarı kartta görünür (gündüzde her gün haftanın günüyle, konaklamada bırakış ve alış günü ile gece sayısı). Altında üç kutucuk: "Takvimime ekle" (iPhone, iPad ve bilgisayarda tek .ics dosyası, gündüzde her gün ayrı kayıt, konaklamada bırakıştan alışa tek şerit; Android'de, Instagram'ın tarayıcısında ve iPhone'daki Chrome'da her gün için ayrı "Google Takvim'e ekle" bağlantısı ve dosya), "WhatsApp'la kendime gönder" (wa.me ile misafirin formda yazdığı kendi numarasına, günlerin yazılı olduğu mesaj) ve "E-postayla gönder" (mailto, alıcıyı misafir yazar). Hiçbiri sunucuya bir şey göndermez; kod js/form.js'te tesekkurGoster().

## Köpekle ilgili konu formu (/uyum/)

Tanışma sayfasının başındaki "Ne için tanışmak istiyorsunuz?" seçiminden açılır (Planla → Tanışma); arama motorlarına kapalı. On soru (0–10 dokunmalı ölçekler), Mehmet için bir "Okuma" (js/uyum.js) ve aileye çıkışta gösterilen 18 düşünüşten biri ile haikusu (js/uyum-dusunus.js; seçim cevaplara göre puanlamayla). Gönderim "Site talepleri" tablosuna gider; bildirim betiği her formu ayrıca "Konu formları" sekmesine sütun sütun yazar, sarı sütunlar Mehmet'in değerlendirmesi için. Değerlendirme rehberi Drive'da: "Konu formu · değerlendirme rehberi" (https://docs.google.com/document/d/1xVL7RKwIVDeXj3p41MxY9MozNptj8arY8Cuzp2e1_Es/edit).

## Bakım notları (js/bakim.js)

Ön rezervasyonun dördüncü bölümü. Aile dokunarak seçer, hazır yazısını yapıştırır ya da "Sonra yazayım" der; sonraya bırakan notunu /gelirken/ sayfasında yazar. Sorular zorunlu değildir. Not, talebin ayrıntısında tek satır olarak "Site talepleri" tablosuna gider: "Bakım notları (aileden aktarıldı): Mama: … • İlacı: …". Tek satır olması ve "aktarıldı" kelimesi gereklidir: betik takvim açıklamasından köpeğin rengini okurken bu satırı böyle atlar. "Bilgilerimi bu telefonda hatırla" işaretliyse not ailenin cihazında ('mck-bakim', köpeğin adına göre) durur; sonraki talepte "Bakım notları aynı mı?" sorulur ve "Son görüşmemizden bu yana…" sorusunun yerini alır. /gelirken/'den gelenler tabloya "Bakım notu" türüyle düşer.

## Misafirlik onayı (/bizde/)

Mehmet bir rezervasyonu kabul edince aileye gönderdiği sayfa. Çalışma Merkezi › Bugün › "Misafirliği hazırla" → /bizde/?hazirla: kime, köpeğin adı, bırakacağı ve alacağı gün, kaç köpek. Ekran WhatsApp'a hazır mesajı ("Merhaba Ali Bey, 8–16 Aralık için rezervasyonunuzu yaptım. Pamuk'u bekliyoruz. Ayrıntılar bu bağlantıda: … Görüşmek üzere.") ve bağlantıyı verir. Ailenin sayfası: "Pamuk 8–16 Aralık'ta ikinci evinde.", altında "Rezervasyonunuzu yaptım. Pamuk'u bekliyoruz.", sarı kartta getireceği ve alacağı gün (haftanın günüyle) ve gece sayısı, "Gelmeden önce" ricası (konaklamada ayrıca aşı karnesi ricası ve "Bir yakınınızı paylaşın" düğmesi: Android'de rehberden kişi seçtirip WhatsApp'a adıyla numarasıyla hazır mesaj açar, iPhone'da WhatsApp'ı açıp ataç → Kişi ile seçmelerini söyler), imzadan sonra ince bir satırda tahmini ücret (satır sessiz bir okla ödeme sayfasını aynı tarihler, köpek sayısı ve adla, gizli bağlantıyla açar; aileler çoğunlukla 15.00'ten sonra aldığı için tahmin akşam alışa göre yapılır ve ödeme sayfası 19.00 ile açılır; kartta "Alış saatinize göre bu tutar değişebilir." yazar; fiyatlar bizde/index.html içinde, js/hesap.js ile birlikte güncellenir), imza ve WhatsApp düğmesi. Bilgiler bağlantıda # işaretinden sonra okunmaz bir dizi olarak taşınır; ad görünmez. Hiçbir yerde kayıt tutulmaz; tarih değişirse yeni bağlantı gönderilir. Arama motorlarına kapalı. Hazırlama ekranındaki "Çalışma Merkezi'ne gönder" düğmesi aynı diziyi Çalışma Merkezi uygulamasına (claude.ai, yalnız Mehmet açabilir) #misafirlik=… ile taşır; uygulama "Misafirlik kesinleşti mi?" kartını açar, "Evet, kesinleşti" denince misafir kaydını yazar ve ekip Misafirler takvimine işler. Uygulama bağlantıyı açılışta alamazsa aynı kart, paylaşılan bağlantı uygulamadaki "Panelden gönderdiğin bağlantıyı ekle" kutusuna yapıştırılarak açılır.

Ödeme sayfasının "Hesabı hazırlayıp gönder" bağlantıları da aynı yolla gizlidir (/odeme/#…); sayfa açılınca bilgiler adres çubuğuna ?… olarak yerleşir.

Alış saati: bütün hesaplayıcılar (Konaklama, Ücret, Ödeme) 19.00 ile başlar, çünkü aileler köpeği çoğunlukla 15.00'ten sonra alır. Hazırlanan ödeme bağlantıları saati her zaman taşır; saatsiz eski bağlantılar 12.00 ile açılır (o bağlantılar öyle hazırlanmıştı).

## Gelmeden önce hatırlatma (/gelirken/)

Konaklaması ya da gündüz misafirliği yaklaşan aileye Mehmet'in gönderdiği sayfa. Çalışma Merkezi › Bugün › "Hatırlatma hazırla" → /gelirken/?hazirla: misafirlik bağlantısı (/bizde/#…) yapıştırılırsa alanlar kendiliğinden dolar; yoksa kime, köpeğin adı, günler ve kaç köpek elle yazılır. Bağlantı /bizde/ ile aynı biçimde taşınır (# sonrası "köpek|kime|giriş|çıkış|n"), ad görünmez, kayıt tutulmaz. Ailenin sayfası: kalan gün ("3 gün kaldı", "Yarın", "Bugün"; sayfanın açıldığı güne göre hesaplanır), "Pamuk'u perşembe bekliyoruz.", sarı kartta günler, "Yanınızda getirin" listesi (konaklama sayfasındaki "Yanınızda getirmeniz gerekenler" ile aynı; gündüzde yalnız mama ve ilaç), hemen tarihlerin altında koyu "Geliş saatiniz" kutusu (aile yaklaşık saati seçip Kaydet'e basar; mesaj göndermesi gerekmez), konaklamada acil durumda aranacak yakın, imza ve tahmini ücret. Asıl yol Çalışma Merkezi uygulaması: Bugün › "Önümüzdeki 14 gün" listesinde gelecek her konaklama ve gündüz misafirliğinin yanında "Hatırlat →" düğmesi var; /gelirken/?hazirla#KOD'u köpeğin adı, aile (sık adlarda Hanım/Bey tahminiyle), günler ve köpek sayısı (kayıt notundaki "2 köpek") dolu açar, Mehmet yalnız bakıp Paylaş'a basar. Fiyatlar burada da yazılıdır; js/hesap.js ile birlikte güncellenir. Arama motorlarına kapalı.

Geliş saatinin kaydı: sayfa, talep bildirimi betiğinin herkese açık dağıtımına ("Site · bugünkü misafirler") ?gelis=1&k=KOD&saat=14:30 gönderir. Betikteki gelisSaati(), Misafirler takviminde o gün başlayan ve başlığı köpeğin adıyla açılan kaydın açıklamasına Ev Ekranı ile ortak plan satırını yazar: "Ev Ekranı · geliş saati: 14.30" (parantezsiz = plan). Aynı türden satır varsa yalnız o satır değişir; "(geldi)" yazılmışsa dokunmaz; aile adı ya da başka bilgi yazılmaz. Çalışma Merkezi'ndeki "Önümüzdeki 14 gün" listesi bu satırı "geliyor · 14.30 civarı" diye gösterir. Saati belli olmayan aile "Belli değilse" altındaki Sabah, Öğle, Öğleden sonra, Akşam seçeneklerinden birini seçer (?dilim=sabah|ogle|oglesonra|aksam); bu, Ev Ekranı satırına dokunmadan ayrı bir satır olarak yazılır: "Aile · geliş: öğleden sonra" (Ev Ekranı bu satırı okumaz, köpeği kendiliğinden geldi saymaz). Sonradan saat kaydedilirse dilim satırı kalkar; uygulama dilim satırı varsa onu ("geliyor · öğleden sonra"), yoksa saati gösterir. Kaydedemezse sayfa WhatsApp'tan yazmayı önerir. Seçilen saat ya da dilim ailenin telefonunda da hatırlanır (localStorage).

## Tanışmaya gelirken (/tanismaya-gelirken/)

Tanışması kesinleşen aileye gönderilen sayfa: gün ve saat, ailenin tanışma sırasındaki görevi (oturup izlemek; tanıştırmayı Mehmet yönetir), tanışmanın nasıl ilerlediği, gelirken işe yarayacaklar ve o gün evde olması beklenen köpekler. Bağlantı # sonrasında "köpek|kime|gün|saat" (2026-12-31, 13.00) olarak base64url ile taşınır; ad açık görünmez, kayıt tutulmaz. Hazırlama ekranı /tanismaya-gelirken/?hazirla; #KOD eklenirse dolu açılır. Köpek listesi tanışma formundakiyle aynıdır (`js/tanisma.js`, `Tanisma.evde`); betikten bilgi gelmezse kutu görünmez. Günü geçmiş bağlantı yeni gün için WhatsApp'a yönlendirir. Arama motorlarına kapalı.

## Alma saati (/alirken/)

Köpeği bugün ya da yakında alınacak aileye gönderilen, yalnızca saati soran sayfa: "Pamuk'u bugün ne zaman alırsınız?", yaklaşık saat kutusu, "Henüz belli değil mi?" altında Sabah, Öğle, Öğleden sonra, Akşam. Ücret ve hesap bu sayfada geçmez. Yol: Çalışma Merkezi › Aileler › Şu an evde › "Saat sor →" → /alirken/?hazirla#KOD (kod /bizde/ ve /gelirken/ ile aynı). Arama motorlarına kapalı.

Kayıt: ?alis=1&k=KOD&saat=18:30 (ya da &dilim=…) aynı betikteki gelisSaati()'ne gider; köpeğin adıyla açılan ve son günü alma günü olan Misafirler kaydına "Ev Ekranı · gidiş saati: 18.30" (plan) ya da "Aile · gidiş: akşam" satırı yazılır. "(gitti)" yazılmışsa dokunmaz; önceden saat yazılmışsa gün dilimi yerine yeni saat istenir; bugün için geçmiş saat kabul edilmez, çünkü Ev Ekranı plan saatinden bir saat sonra köpeği gitmiş sayar. Kaydedemezse sayfa WhatsApp'ı önerir.

## Yaklaşan tanışmalar

Ana sayfada kırmızı kartın altında küçük, yumuşak renkli şerit: "Yarın, 11.00 · Leo ve Gizem Hanım ile tanışıyoruz". Dokununca tanışma sayfası açılır. Veri, Mehmet'in kendi takvimindeki saatli "Tanışma görüşmesi · Köpek · Aile" kayıtlarından gelir (betikte yaklasanTanismalar(), `?misafir=1` yanıtındaki `tanismalar`): bugünden 3 gün sonrasına kadar (TANISMA_GOSTER), yalnız köpeğin adı, ailenin ön adı, gün ve saat; soyadı ve telefon çıkmaz. Başlık tam bu biçimde değilse kayıt görünmez; görüşme bitince şerit kalkar, tanışma yoksa hiç görünmez.

## Bugünkü misafirler

Ana sayfanın en üstünde kırmızı "3 köpek ikinci evinde" kartı (tarih, köpeklerin küçük yüzleri ve adları); dokununca konaklama sayfasındaki "Bugün evde" listesi açılır. Veri "Misafirler" takviminden gelir: bildirim betiğindeki misafirlerJson(), ayrı ve herkese açık bir dağıtımla (Dağıtımları yönet → "Site · bugünkü misafirler") yalnızca köpek adını, gündüz/konaklama bilgisini ve kalan gün sayısını verir; aile adı, telefon, tarih çıkmaz. Kayıt başlığının ilk parçası köpeğin adıdır ("Kaju · konaklama · Nejat" ya da yalnız "Dobi"); tek günlük kayıt gündüz misafirliği sayılır; başlığı "İPTAL" ile başlayan ya da içinde "gizli" geçen kayıt görünmez; aynı ad iki kez yazılmışsa bir kez sayılır. Betik değişirse bu dağıtıma da yeni sürüm verilir (adres değişmez). Bugün gelecek köpek, gelene kadar "Bugün geliyor", yarın gelecek köpek "Yarın geliyor" başlığı altında durur (25 Aralık 2026) ve evdekilerin sayısına katılmaz; ev boşsa başlık "1 köpek ikinci evine geliyor", yalnız yarın gelen varsa "1 köpek yarın ikinci evinde" olur. Geldi sayılması: "Ev Ekranı · geliş saati" satırında "(geldi)" varsa ya da saat geçtiyse; saat yoksa "Aile · geliş" diliminin sonunda, o da yoksa 12.00'de. Geliş saati siteye yazılmaz. Evde kimse yoksa ve gelecek de yoksa kart görünmez. Evin kendi köpeği Cedric (25 Aralık 2026) misafir sayılmaz: kart göründüğünde "ev sahibi" diye durur (konaklama listesinde kendi başlığıyla), sayıya katılmaz, takvimde kaydı olsa da misafirler arasında çıkmaz (js/misafir.js, EV_KOPEGI). Ana sayfadaki kartta ev sahibi başlığın sağında, misafirler çizginin altında durur: tek misafirin kalan günü de yazar, çoğalınca yalnız adları ve gelecek olanın "yarın geliyor"u kalır. css/site.css index.html'e ?v=N ile bağlı, kartın düzeni değişince N artırılır. Köpek yüzleri js/misafir.js içinde kodla çizilir. Renk, boy ve kulak önce takvim kaydının açıklamasından okunur: "Renk: kahverengi", "Boy: büyük", "Kulak: düşük" satırları ya da etiketsiz serbest yazı ("Orta boy, kahverengi, Cocker"); otomatik aktarım satırı hariç tutulur (betikte renkAdi/boyAdi/kulakAdi, yalnız bu üç bilgi siteye çıkar). Kulak, ırk adından da çıkarılır: cocker, beagle, golden, labrador, spaniel, basset, poodle, malti, shih tzu… → düşük (yanlardan sarkan, ucu dalgalı kulak); husky, alman kurdu, corgi, chihuahua, french, yorkshire… → dik. Bilinmiyorsa kulak köpeğin adından türeyen biçimde çizilir. js/misafir.js sayfalara ?v=N ile bağlı; dosya değişince N artırılır ki tarayıcı önbelleği eski çizimi göstermesin. Açıklamada yoksa ve Mehmet söylediyse dosyanın başındaki KOPEK tablosuna eklenir (renk: kahverengi, beyaz, beyaz-siyah, siyah, gri, sari, krem, kizil; boy: kucuk, orta, buyuk — küçük ve büyük yüz bir iki boy küçük/büyük çizilir); Lucy'nin çizimi tip:'avustralya' (üç renkli Avustralya çoban köpeği); Leila gibi kendi çizimi olan köpekte tabloya tip: 'schnauzer' yazılır (koyu gri baş, katlanan kulak, krem kaş ve sakal; 25 Aralık 2026); tabloda olmayan köpek adından türeyen bir renk ve orta boy alır, aynı gün her köpeğe ayrı renk düşer. Maskot görselleri gelince yüzler onlarla değiştirilebilir.


## Kaçıncı gelişi (Kasım 2026)

Konaklama sayfasındaki "Bugün evde" listesinde köpeğin adına dokununca kaçıncı gelişi olduğu ve ilk kez ne zaman geldiği açılır.
Geçmiş (Ocak 2022 – Ekim 2026, "İkinci Ev" ve "Cihat Keleş" takvimlerinden temizlenmiş) herkese açık depoda değil,
"Site talepleri" tablosunun "Misafir geçmişi" sekmesinde durur; "Takma adlar" sekmesi farklı yazımları birleştirir.
1 Kasım 2026'dan sonrası "Misafirler" takviminden kendiliğinden sayılır. Aynı adlı iki köpek için takvim açıklamasına
"Kimlik: maya-jack" gibi bir satır yazılır. Ayrıntılar, kararlar ve adı yazılmamış kalışlar: "Misafir Geçmişi · Arşiv" belgesi (https://claude.ai/artifact/XDSmYV5bk2YHKYfc84W55L). Sitenin genel işleri: "mehmetcihatkeles.com · Çalışma merkezi" (https://claude.ai/artifact/9JZdm4o1Er1687dZLQUuqD).

### Köpek profili (/kopek/#kimlik)
Konaklama sayfasındaki listede bir köpeğin adına ilk dokunuş geliş sayısını, ikinci dokunuş profilini açar; davet yazısı yoktur.
Profil herkese açıktır: ad, bugüne kadarki gelişlerin tarihi ve gece sayısı, toplamlar, en uzun kalış ve kayıtların Ocak 2022'den
başladığını söyleyen not. Aile adı, telefon ve ileri tarihli rezervasyonlar çıkmaz. Veri herkese açık dağıtımın ?profil=kimlik
yanıtından gelir (10 dakika önbellek). Gece sayıları "Misafir geçmişi"nin G sütunundan.

## Çalışma Merkezi kapısı (/merkez/)

mehmetcihatkeles.com/merkez: yalnızca Mehmet için, arama motorlarına kapalı. Açıldığı tarayıcıyı ziyaret sayımından çıkarır (mck-ben). Telefonun ana ekranına kırmızı お帰り simgesiyle eklenebilsin diye var (merkez/manifest.webmanifest); açılınca Claude'daki "Hokairi Çalışma Merkezi" uygulamasına (https://claude.ai/artifact/X8USmxFAmfoXPSGisie3vp) geçer. Uygulamanın kendisi burada değil, Claude'da durur.

## Ziyaret istatistikleri (Aralık 2026)

Çalışma Merkezi › Rakamlar › "Site ziyaretleri" (eskiden panelin en üstündeydi): son 3 saat, bugün ve son 7 gün; ziyaretçi sayısı ve açılan sayfa sayısı, en çok açılan beş sayfa. Sekmeler: Ana site, Okula (Köpeksel Bilgiler Okulası), Tarihten (Tarihten Köpekler), Finansal (Finansal Bilgiler Okulası), Hepsi. Sayım 10 Aralık 2026'da başladı; öncesi yok.

- Sayan: `js/say.js`. Her sayfanın sonunda `<script src="/js/say.js" defer>` var (build.py'nin footer'ı da ekler). Alt siteler (okula, tarihten, finansal depoları) aynı dosyayı `https://mehmetcihatkeles.com/js/say.js` adresinden yükler. Yeni bir sayfa açılınca bu satır eklenir. Sayfa yolu gönderilir, sorgu (?…) gönderilmez; ana sitede # sonrası da gönderilmez (ödeme ve misafirlik bağlantıları orada bilgi taşır).
- Sayıları tutan: Cloudflare'daki **mck-istatistik** Worker'ı (https://mck-istatistik.cihatk.workers.dev, hesap cihatk@) ve aynı adlı D1 veritabanı (bağlantı adı `DB`, tablo `ziyaret`). Kaynak bu depoda `_istatistik/` (`worker.js`, `sema.sql`). `/api/say` her açılışı tek satır yazar, `/api/ozet` sayar. Çerez yok; ziyaretçi kimliği IP ve tarayıcının gizli tuzla (`SAYAC_TUZ`, Worker'da gizli değişken) özetidir, IP saklanmaz. Botlar ve sitelerimizden gelmeyen istekler sayılmaz. Netlify kullanılmaz.
- Mehmet'in kendi ziyaretleri: /merkez/ (ve eski /panel/ adresi) açıldığı tarayıcıya `mck-ben` işareti koyar (localStorage ve tüm `.mehmetcihatkeles.com` alt alanlarında görünen tek bir işaret çerezi); o tarayıcıdan ana sitede ve alt sitelerde yapılan ziyaretler sayılmaz.
- "Şu an sitede": sayfa açık ve öndeyken say.js 30 sn'de bir `/api/nabiz` gönderir (en çok 60 dk); `canli` tablosunda ziyaretçi başına tek satır güncellenir, ziyaret sayısına eklenmez. Çalışma Merkezi son 75 sn'de haber verenleri gösterir; Rakamlar açıkken 30 sn'de bir yenilenir. Bir saatten eski satırlar yeni ziyaretlerde silinir.
- Kod değişikliği: Cloudflare panelinde Workers › mck-istatistik › Edit code ekranına `_istatistik/worker.js` yapıştırılır, Deploy. Tablo değişirse D1 › mck-istatistik › Console'da `sema.sql` çalıştırılır. Worker Git'e bağlı değil; depodaki dosya kaynağın aslıdır.
