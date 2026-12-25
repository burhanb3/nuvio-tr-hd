# Tasarım kararları

- **26 Aralık 2026 — Windows Desktop `1.1.45` (Java 25) yerel düzeltme kopyası:** Orijinal `D:\Nuvio` kurulumuna dokunulmaz; kullanıcı klasöründe (`%LOCALAPPDATA%\NuvioTRHD\DesktopFix-1.1.45`) yalnız incelenen `1.1.45` SHA-256 (`bc1f95b9...ec88fd`) JAR'ından yamalı kopya üretilir ve `Start-NuvioTRHD.ps1` SHA doğrulamasıyla başlatılır. `PatchDesktopJar` Java 25 (major 69) sınıfını JDK 21 ASM ile okurken ana sürüm baytını geçici 65 yapıp çıktıda 69'a geri yazar; çıktı Nuvio'nun gömülü Java 25.0.5.1 çalışma zamanında gerçek QuickJS eklenti yürütmesiyle doğrulanmıştır.
- Windows yerel düzeltme başlatıcısı başka Nuvio işlemini sessizce veya zorla kapatmaz. Kullanıcının kısayolu açması ve iletişim kutusunda onay vermesiyle normal pencere kapatma denenir. Açılış öncesi paket SHA ve classpath kontrolü zorunludur; yalnız kısayolun doğru olması uygulamanın doğru kopyada çalıştığı kanıtı değildir.

## 25 Aralık 2026 — 2.0.13 Internet Archive TV bölüm doğrulaması ve MoviesDrive 480p önceliği

- **Archive.org üzerinde `year`/`imdb_id` eksik dizi kayıtları yalnız bağımsız TMDB bölüm kanıtıyla (`tvEpisodeProof`) açılır.** Kanonik dizi adı + kesin `SxxExx` + çelişmeyen yıl şartına ek olarak şu üç kanıttan en az biri zorunludur: (1) özgül (genel olmayan, ≥6 harf veya ≥2 sözcük) TMDB bölüm adı, (2) TMDB bölüm adı + kesin bölüm yayın yılı (`episodeAirYear`), veya (3) aynı Archive kaydında aynı sezonun en az 2 farklı TMDB bölüm adının dosya adlarıyla eşleşmesi. Çıplak `Show.S01E01.720p.mp4` veya tek başına genel `Pilot` dosyası reddedilmeye devam eder (UK/US yeniden yapım çakışması engellenir).
- **Tam dizi başlığına sahip Archive kayıtlarında (`actualTitle === expectedTitle`, ör. `chernobyl_202407`) `.S01E01.<BölümAdı>` biçimli bölüm ön ekli dosya adları kabul edilir; önüne başka dizi adı eklenmiş dosyalar reddedilir.**
- **Elenen düşük boyutlu TV adayları:** `tvshows4mobile.org` (CAPTCHA), `fztvseries.net` (park sayfası), `todaytvseries1.com` (boş arama), `fztvseries.ng` (IMDb/yıl kanıtı yok, SFU yok).
- **MoviesDrive TV 4'lü sürüm planında `small[0]` (`480p`) çift 2160p'den önce tutulur**; 480p olmayan dizilerde çift 2160p yedeği yine korunur.

## 25 Aralık 2026 — 2.0.12 SubSense/SubDL düz-SRT vekil istisnası

- **`.zip` URL ön filtresi yalnız `subsense.nepiraw.com/api/<kaynak>/proxy/` düz-SRT vekiline istisna tanır (`isBlockedSubtitleUrl`).** Proxy sunucu tarafında arşivi açıp `text/plain; charset=utf-8` SRT döndürür; `fetchSubtitlePayload` gerçek içerik türü (`!/zip|gzip|html/`) ve SRT/VTT biçim denetimini aynen sürdürür. Keyfi `.zip`/`.rar` URL'leri yine indirime girmeden reddedilir.

## 25 Aralık 2026 — 2.0.11 HDRezka güncel prömiyer kuralı ve ölçülen sapma tabanlı HTTP altyazı sıralaması

- **HDRezka'da IMDb rozeti olmayan yeni prömiyerler yalnız güncel/gelecek yıl + (dizilerde) 1. sezon + kanonik URL/özgün başlık/yıl eşleşmesiyle kabul edilir (`identityConfidence: 90`).** Eski yıllardaki IMDb'siz sayfalar ve çelişen IMDb bağlantıları hâlâ reddedilir.
- **HTTP altyazı sıralaması senkron ölçümü sonrası gerçek sapmaya (`|offset| + driftEnd + quarterDrift`) göre güncellenir ve senkron öncesi TR gövde havuzu 8'e çıkarılır.** Nuvio'nun indirme motoru yalnız HTTP altyazıları kaydettiği için çevrimdışı indirmelerde 1. sıradaki HTTP altyazının gerçekten en yakın zamanlamaya sahip olması zorunludur.
- **`finalizePairsSync` yalnız bellek içi çalıştığından `searchTimeout` anında da (`runFinalSync`) yürütülür ve `computeNormalSpan` benzersiz `_contentKey` kümesiyle hesaplanır.** Böylece zaman aşımı veya aynı bozuk dosyanın tekrarları senkron oylamasını bozmaz.

## 25 Aralık 2026 — 2.0.10 alan adı geçiş direnci, MoviesDrive FSLv2/alt-başlık, DiziBox yeni dizi yılı ve FilmEkseni TV

- **Aynı-yayıncı alan adı geçişi yalnız sabit izinli TLD kümesiyle izlenir (`hdhubOrigin`, `jetOrigin`).** Sabit tek origin denetimi yayıncının `.one -> .lol` veya `.app -> .uk` geçişinde sağlayıcıyı tamamen kırıyordu; yabancı alan adlarına yönlendirme yine reddedilir.
- **MoviesDrive TV sezon/kitap alt başlığı kısıtlı bağlaç deseniyle açıldı (`and|book|chapter|part|vol`), serbest substring açılmadı.** Böylece `Harry.Potter.and.the.Philosophers.Stone.S01E01...mkv` kabul edilirken `Example.Series.Two.S01E02...mkv` gibi devam/yan diziler reddedilmeye devam eder; sayfa zaten IMDb + başlık + arşiv + bölüm düğümüyle bağlıdır.
- **MoviesDrive FSLv2/FSL R2 yedeği yalnızca Pixeldrain yoksa veya reddedilirse devreye girer** ve uzantısız R2 nesneleri `useDownloadBridge` kapalıyken kabul edilmez (4KHDHub ile aynı güvenlik/köprü sözleşmesi).
- **DiziBox `/yil/` yedeği yalnız ilk sezonunu yayımlayan yeni dizilerde çalışır:** `/yil/YYYY/` etiketi bulunan sayfalarda eski kural değişmez; etiketsiz yeni sayfada `2. Sezon` varsa veya `#category-posts` takvim yıllarının en küçüğü `target.year` değilse reddedilir.
- **FilmEkseni TV'de oynatıcı `<title>` tam IMDb + tam `SxxExx` zorunludur.** Yeni çıkan dizi sayfasında henüz IMDb bağlantısı olmasa bile `eksenload` `<title>` içinde hedef IMDb ve tek bölüm numarası yoksa aday üretilmez.

## 25 Aralık 2026 — 2.0.9 çevrimdışı indirme için HTTP küme çeşitliliği ve `creditsDur`/`span` eşleştirmesi

- **Nuvio çevrimdışı indirmesinde `memory://` indirilmez (`DownloadSubtitles.kt:32`).** Eklenti tarafında çevrimdışı indirmeyi güvenilir kılmanın yolu, 1. HTTP slota o dosyanın gerçek süresi (`video.duration - creditsDur`) ve FPS/`span` tutarlılığıyla en yakın Türkçe altyazıyı yerleştirmek, kalan 3 HTTP slotu ise farklı zamanlama kümeleriyle (`sameTimingCluster`, `>=3,5 sn`) doldurmaktır.
- **`sharedTracks` çapraz-kaynak havuzu yalnız aynı aramanın doğrulanmış adaylarını yeniden kullanır (sıfır ek HTTP) ve eski kaynağın sürüm etiketini taşmaz.** Böylece örneğin `Archive 4K`'daki "Tam sürüm eşleşmesi" etiketi `VixSrc` satırına sızmaz.
- **Tahmini (`release >= 74` / `creditsDur`) referans ile kesin (`paired` / `HLS` / `>=95`) referans ayrı etiketlenir:** kesin referansta `Senkron doğrulandı` (98), tahmini referansta `Süre/sürüm senkronu` (92).

## 25 Aralık 2026 — 2.0.8 altyazı senkronizasyonu (`memory://`), SubSense/Gestdown, performans ve HDFilmIzle

- **Otomatik senkronize altyazı `memory://` ile ayrı ek iz olarak sunulur; 4 HTTP altyazı korunur.**
  - Nuvio iOS/Android MPV köprüsü `sub-add` üzerinden `memory://<srt>` destekler; yerel `mpv.exe` ile 169 KB Türkçe UTF-8 SRT doğrulandı. `DownloadSubtitles.kt` yalnızca `http://`/`https://` indirdiği için çevrimdışı indirme etkilenmez.
  - Zaten senkron bir HTTP Türkçe altyazı varsa sentetik `memory://` üretilmez; mevcut HTTP izi `Senkron doğrulandı` etiketiyle en üste taşınır.
  - Güvenli eşik: Poisson yoğunluk düzeltmeli `inlierLift >= 0.26` ve `tightLift >= 0.19` + en az 3/4 çeyrek tutarlılığı şarttır; ilgisiz yapımların yanlış hizalanmasını önler. `autoSyncSubtitles` ayarıyla kapatılabilir.
  - `isSplitSubtitle`: CD1/CD2/700+678 MB her zaman reddedilir; `Part 1`/`Part 2` yalnızca hedef yapımın kendi başlığında `Part`/`Pt` geçmiyorsa reddedilir (Dune: Part Two korunur).
- **SubSense (yalnız TR) ve Gestdown/Addic7ed (yalnız dizi) eklendi; zayıf/anahtarlı altyazı kaynakları elendi.**
  - SubSense'te `SubtitleCat` (makine çeviri), `Xray` ve `.sub` filtrelenir; UTF-8 YTS-Subs ve ek SRT'ler alınır.
  - Gestdown daha önce (26 Kasım) Windows-1254 riski nedeniyle bekletilmişti; `subtitles.cjs` katı UTF-8 denetimi bozuk kodlamayı zaten eler, TMDB kimliği birebir bağlanır ve dizilerde hem ek TR hem sürüm etiketli EN senkron referansı sağlar.
  - Elenen altyazı servisleri: `tr-altyazi.altyazi.workers.dev` (boş), `turkcealtyaziorg-stremio-addon` (404/DNS), `subhero`/`subdl`/`subsource`/`submaker`/`wyzie` (404/401 anahtar), `podnapisi` (erişilemedi).
- **HDFilmIzle (`hdfilmizle.biz`) Hızlı İzle ve online paketine eklendi.**
  - Açık JSON arama + VidMoly HLS (`master.m3u8`); VidMoly `<title>` içindeki tam IMDb kimliği (`tt...`) ve yıl zorunludur. Dublaj `claimedAudioLanguages:['tr']`, altyazılı sekme `burnedSubtitleBasis:'site-label'` (DiziBox/JetFilmizle deseni); HLS indirilemez.
  - Elenen video adayları:
    - **SelcukFlix (`selcukflix.app`):** Sayfa şifresi çözülse de gömülü `four.pichive.online` Cloudflare 403 engeli veriyor; aşılmadı.
    - **SetFilmizle (`setfilmizle.ltd`):** Oynatıcı istemci anti-bot imza başlığı (`SPG_A`) istiyor; taklit edilmedi.
    - **VidSrc (`vidsrc.sh`):** `stream_urls` çözümü uzak WebAssembly (`vsdec.js`) istiyor, `cast_urls` captcha korumalı; uzak WASM çalıştırılmaz ve captcha aşılmaz.
    - **Diğer elenenler:** `hdfilmcehennemi`, `sezonlukdizi`, `dizigom`, `dizilla`, `yabancidizi`, `fullhdfilmizlesene`, `webteizle`, `filmmakinesi`, `vidsrc.xyz/cc/icu`, `autoembed`, `moviesapi`, `rivestream`, `flystream` (ağ/TLS/Cloudflare/bot engeli).

## 28 Kasım 2026 — 2.0.7 dizi bölümü süre penceresi

- **Sıkı ±%10 süre penceresi dizide yalnız bölümün kendi süresiyle uygulanır.**
  - TV hedefinin `runtimeMinutes` değeri `episode_run_time[0]`, yani dizinin genel bölüm süresidir. Pilot ve final bundan %10'dan fazla sapabilir.
  - `probe.cjs` sıkı pencereyi film için veya `identity.runtimeBasis === 'episode'` olan dizi bölümü için uygular. Diğer dizi adayları geniş pencereyi (0,7–1,35) alır.
  - `runtimeBasis:'episode'` değerini yalnız TMDB sezon yanıtından bölüm süresini okuyan kaynak koyar: Goojara ve MoviesDrive'ın 2+ sezon yolu. `resolveSeasonEpisode` istenen bölümün kendi `runtime` değerini döndürür.
  - Geniş pencere kimlik denetimi değildir; dizi adı, sezon ve bölüm eşleşmesi kaynakların kendi kurallarıyla aynen sürer.
- **Archive ve Waploaded dizi adaylarında 2.0.6 davranışı korunur (`strictShowRuntime:true`).**
  - Archive'da 0,1 yalnız zayıf bağlamalarda (yıl başlıkta, yerel ad, takma ad, kimlik-yıl) verilir; sıkı pencere orada kimlik desteğidir. Waploaded da aynı bayrakla sıkı kalır.
  - Hata yalnız Goojara ve HDRezka'da görüldü.
  - 14 bölümlük TV kapsamında, yalnız geniş pencereyle kabul edilen satırlar sarmalayıcıyla sayıldı. Hepsi HDRezka'dandı (Stranger Things S5E2, ×1,206); aynı süre DiziBak'ın bağımsız dosyasında da vardı.
  - Archive ve Waploaded hakkında bu sayım kanıt değildir: Waploaded hiç aday vermedi, Archive yalnız pinli dosya verdi.
  - Bu iki kaynakta uzun pilot yine reddedilebilir. Gevşetme ancak doğru bölüm dosyasının reddedildiği bir örnek görülürse ve kimlik bağı güçlüyse yapılır.
- **Upstream kilidi ana dal `6a4c781`'e taşındı.** 6 dosya farkının tamamı okundu:
  - Usenet kaynak grubu ve profil önyüklemesi.
  - iOS MPV'de bir Vulkan seçeneğinin kaldırılması.
  - Android'de AutoSync için ses tabanlı yedek, gece modu ve Usenet başlangıç ölçümü.
  - 17 ABI denetimi geçti. Sürüm etiketi değişmedi.
- **SeiCode 1. sezon boşluğu hata değil.** Detay yanıtı yalnız sitenin barındırdığı sezonları listeliyor (Solo Leveling yalnız 2, Jujutsu Kaisen yalnız 3). Frieren ve Death Note aramada yok. Sezon eşleme kuralı değişmedi.

## 26 Kasım 2026 — 2.0.6 dizi kapsamı ve JetFilmizle altyazılı sekme

- **JetFilmizle "Türkçe Altyazılı Orijinal Ses" Gold dosyaları eklenir, Türkçe altyazı ölçülmüş sayılmaz.** Sekme etiketi DiziBox'taki gibi `burnedSubtitleBasis:'site-label'` ile taşınır; `embeddedSubtitleLanguages` bunu TR saymaz, sıralamada gömülü TR puanı almaz, dış TR altyazılar yine eklenir. Ses dili iddiası `originalLanguage`; yalnız probe'un okuduğu ses izi ölçülmüş gösterilir. Neden: örneklemde yeni film eklemiyor (altyazılı Gold'u olan her filmde dublaj Gold da var) ama dublaj satırı çoğunlukla 360p iken altyazılı satır özgün sesli 1080p verebiliyor (Matrix 3,12 GB). Aynı worker dosyası iki sekmede çıkarsa çelişen iddia yerine yalnız dublaj satırı kalır. Ayrı ayar eklenmedi; `jetfilmizleEnabled` ikisini birlikte açar/kapatır.
- **HDRezka sayfa tavanı 1 MB.** Uzun dizilerin sayfası (sezon listesi + çevirmenler) 300 KB'yi aşıyor. 1 MB taşıma katmanının zaten uyguladığı tavandır; arama ve POST sınırları değişmedi.
- **HDRezka anime dizisi alınmaz; çizgi dizi/film ve anime filmi alınır.** Anime sezon gruplaması TMDB'den sık ayrıldığı için S/B yanlış bölüm seçebilir. "Romaji / English" özgün ad parçaları ayrı tam ad olarak eşleşir, alt dize eşleşmesi yapılmaz.
- **MoviesDrive aramaya new5'ten başlar.** Eski alan sorguyu düşüren 302 veriyor; yeniden gönderim korunur, ama ilk istek doğrudan güncel alana gider. Çok sezonlu paket sayfaları (IMDb kimliği yok) bilinçli olarak bağlanmaz.
- **POST reddi gövdeye göre.** Aynı form adresine farklı gövde (ör. başka `source_index`) ayrı istektir. GET davranışı değişmedi.
- **4KHDHub/HubCloud 60 sn asılması için kod değişmedi.** 4 ana liste koşusunun birinde HubCloud tarafında bir worker isteği 60 sn başlık vermedi. iOS native isteği iptal edilemez; mantıksal zaman aşımı bunu önlemez. Tek gözlem olduğu için 4KHDHub ana listede kalır. Tetikleyici: yeni bir 60 sn aşımı (simülasyon veya kullanıcı bildirimi). O zaman 4KHDHub probe sayısının azaltılması veya ayrı lane'e taşınması değerlendirilir.

## 26 Kasım 2026 — 2.0.5 sonrası test turu (kod değişmedi)

- **DiziBox Hızlı İzle'de kalır.**
  - Bugünkü ~10 dk'lık yavaş pencerede önbellekte olmayan adresler 17–50 sn'de döndü. iOS kuralında Hızlı İzle dönüşü 42 sn'ye uzadı; bu bir simülasyon kuralıdır, cihaz ölçümü değildir.
  - Pencere geçiciydi ve önceki kayıtlarda tekrarı yok. CizgiMax'i ayırma kararında saatlerce süren kesinti ve 60,6 sn'lik dönüş vardı.
  - Ayrı scraper'a taşıma tetikleyicisi: ikinci bir yavaş pencere veya 60 sn'yi aşan bir Hızlı İzle dönüşü.
  - Kullanıcı için geçici çözüm: Hızlı İzle ayarlarında `diziboxEnabled` kapatılır, sonra yenile düğmesine basılır.
- **Bölüm adresi tahmini eklenmez.** `-hd-izle` ve `-hd-1-izle` tahminlerinin her yanlışı, yavaş pencerede ~45 sn'lik bir native istek daha açar. Site eski adresi yeni adrese 301 ile yönlendiriyor ve kod yönlendirmeyi izliyor.
- **CizgiMax ana liste sınırı 4 sn kalır.**
  - Soğuk örnekler 3,6 ve 7,3 sn.
  - Bugün yalnız hazırlanmış bölüm 200 verdi, diğerleri ~1,2 sn'de 502. Sınırı uzatmak bunu çözmez, Drive satırı da akış işini bekler.
  - Soğuk istekte 200 canlı doğrulanamadı. Sınır uzatma ancak soğuk 200 örnekleri birikirse yeniden değerlendirilir.

## 26 Kasım 2026 — 2.0.5 Nuvio 1.0.1 kilidi ve yenile önerisi

- **Kullanıcıya "ekranı yeniden aç" değil, yenile düğmesi önerilir.** Nuvio 1.0.1 `StreamSearchSessions` sonuç bulan aramayı 15 dk tutar ve upstream yorumuna göre kaynak ekranı, oynatıcı kaynak paneli ve sonraki bölüm araması bunu paylaşır. Yalnız `reload` (`forceRefresh`) yeniden tarar. Eklenti ayarları arama anahtarında olmadığı için ayar değişikliğinden sonra da yenile gerekir. Eklenti içinde bunu aşmanın yolu yok (anahtar host tarafında); eklenti davranışı değişmedi.
- **Kilit 1.0.1'e güncellendi, `StreamSearchSessions.kt` izlenir.** Çağrı yeri değiştiği için eski `StreamsRepository` izlemesi çağrı argümanlarını artık görmüyordu. Yeni ABI denetimi `executeScraper` argümanlarını izler. Sürüm etiketi ile ana dal ayrı incelendi; ikisinde de 17 denetim geçti.
- **Doğrulayıcı ana dalı karşılaştırır, telefon sürümü çalıştırır.** Notlarda ana dal değişikliği sürüme yazılmaz; sürüm etiketi (`releaseCommit`) ayrıca okunur.

## 26 Kasım 2026 — 2.0.4 CizgiMax RubyVidHub HLS

- **2.0.1'deki "RubyVidHub kullanılmaz" kararının yerine geçer.** 2.0.1'deki 502 akış API'sinin aralıklı 502'siydi: 26 Kasım'da da site sayfaları açılırken akış API'si önce 200, ~12:15–12:29 UTC arasından itibaren bütün bölümlerde 502 verdi. Akış API'si çalışırken akış adresi (`/api/stream/media/?t=…&format=.m3u8`) site Referer'ıyla HLS ana listesi verdi; Referer olmadan 403. Ana liste, alt liste ve parçalar 25 dakika sonra da açıldı. Oynatıcı başlıklarıyla (Referer, libmpv/AVPlayer UA) alt liste ve parçalar 200/206. Yalnız bu girdi okunur: `type:'media'`, `lang:'dub'`, etiket tam `RubyVidHub`, yol sitenin kendi akış yolu. `fallbackSrc` (üçüncü taraf oynatıcı) hiç açılmaz.
- **Satırdan önce sağlayıcıda sert denetim.** Ana liste sitenin kendisinden gelmeli; bütün varyantlar, alt listenin son adresi ve bütün parçalar `cizgimax.online` veya alt alanında olmalı. Alt liste bitmiş olmalı (ENDLIST) ve süresi TMDB bölüm süresinin 0,7–1,35 katı olmalı. Drive'daki dosya adı gibi bir içerik kanıtı olmadığı için süre tek içerik denetimidir: TMDB süresi yoksa satır yok.
- **Probe hafif yol (`lightweightHls`) ve ana liste önbelleği.** Sağlayıcı alt listeyi zaten denetlediği için probe ikinci alt liste isteği ve parça HEAD'leri açmaz; ana liste metni `hlsMaster` olarak geçer (VixSrc deseni), probe ağ isteği yapmaz. Bedeli: karttaki süre `tmdb` kaynaklıdır.
- **Drive ve akış denetimi paralel, hatalar ayrı.** Akış başarısız olursa Drive satırı kaybolmaz (testle denetlenir). Drive satırı önce sıralanır.
- **Ayrı anahtar `cizgimaxOnlineEnabled` (varsayılan açık).** Akış ek bir alt alandan gelir; o alan yanıt vermezse iOS native isteği iptal edemez ve bu sağlayıcının bütün satırları düşebilir. Bu risk tasarımla giderilemez; anahtar kapalıyken akış yoluna ve alt alana istek gitmez (testle denetlenir). HLS kapalıysa da istek yok.
- **HLS indirilemez gösterilir;** çözünürlük oynatma listesinin beyanıdır (dosyadan doğrulanmış sayılmaz).
- **Uzantısız parça adresleri (`?p=…`) için varsayılan açık kalır.** FFmpeg `hls.c` `test_segment`: `extension_picky` açıkken izinli uzantısı olmayan parça reddedilir; bu denetim n8.0'da ve geriye taşındığı n6.1.3, n7.0.3, n7.1.1 ve sonrasında var (n6.1.2, n7.0.2, n7.1'de yok). mpv 0.40 ve sonrası (`demux_lavf.c`, `no_ext_picky`) HLS'de `extension_picky=0` verir. Riskli eşleşme: denetimli FFmpeg ile 0.40'tan eski mpv. Nuvio Android'in mpv-android-lib'i (0.1.12 Şubat 2026: 0.6.5-beta ve 1.0.1 sürümü; 0.2.1 Kasım 2026: yalnız ana dal) mpv'yi git ana dalından derleyen betikle üretiliyor. iOS: NuvioMobile `MPVKit` alt modülü (0.6.5-beta `bfeb6fc`, 1.0.1 `da4b7da`) Libmpv'yi `0.41.0-n8.1.2-nuvio.5…` etiketli derlemeden alıyor (mpv 0.41.0 + FFmpeg n8.1.2). Kaynak düzeyinde iki platformda da HLS için denetim kapalı olmalı; ikili derlemenin bunu değiştirmediği doğrulanmadı. Risk DiziBal/KultFilmler ile aynı sınıfta; cihaz testi gelince birlikte değerlendirilir.
- **Ana liste sınırı 4 sn kalır.** Bölümün ilk isteğinde akış API'si ~3,9–5,5 sn'de 502 döndü, sonraki isteklerde ~0,4 sn'de 200. Daha uzun beklemek soğuk istekte satır üretmiyor, yalnız lane'i geciktiriyor. Kullanıcıya ayar açıklamasında yenile düğmesi önerilir (2.0.5; 2.0.4 "kaynak ekranını yeniden açın" diyordu, Nuvio 1.0.1 arama önbelleğinde işe yaramaz); yeniden deneme döngüsü eklenmedi (iOS native isteği iptal edilemez, ek istek ek askı riski).
- **Akış API'si 502 iken site alanı devre dışı sayılmaz.** `http.cjs` devre kesicisi 5xx'i köken ve ilk yol bölümü (`/api`, `/oynat`) için ayrı sayar; bir anahtar ancak hiç başarılı yanıtı yokken 3 kez 5xx alırsa keser. Arama ve bölüm sayfaları 200 verdiği için köken açık kalır, `/oynat/` istekleri sürer (testle denetlenir).
- **Manifest biçimi `mp4, hls`.** İncelenen Nuvio 1.0.1 dosyalarında `formats` yalnız manifestten okunup saklanıyor; filtre olarak kullanıldığı görülmedi (bütün kaynak taranmadı). Ana ve Hızlı İzle sağlayıcıları zaten `hls` bildiriyor.

## 26 Kasım 2026 — 2.0.3 dolgulu MP4 düzeni

- **Yalnız aday bayrağıyla (`followMp4Boxes`), yalnız CizgiMax.** Ortak MP4 denetimi bütün kaynakları etkiler; diğer kaynaklarda ek native Range isteği açılmaz ve ana listenin askı riski değişmez. Bayraksız yol testte aynı Range dizisini verir.
- **En fazla iki atlama, yalnız bildirilen kutu sonları.** Video verisi içinde `moov` kelimesi aranmaz. Aralığın başındaki küçük kutular yalnız tamamlanmışsa ve `free/skip/wide/mdat` ise geçilir.
- **Dolgulu baş kanıt değildir.** Sonda video izi, piksel ve süre bulunmazsa satır yok. "Tek ftyp → null" testi korunur.
- **CizgiMax'in 2.0.1 `.mp4` kararı değişmedi:** `.ts` hâlâ eklenmez.

## 26 Kasım 2026 — 2.0.2 CizgiMax bağımsız scraper

- **Ayrı scraper (HDRezka/Goojara deseni).** Sitenin sunucusu çöktüğünde istek yanıtsız kalıyor ve iOS native isteği iptal edemiyor; ana listedeki kaynak bütçesi (10 sn) iPhone'da dönüşü kurtarmaz. Bu yüzden ana paketten çıkarıldı. Ana pakette kayıtlı `cizgimaxEnabled` yok sayılır.
- **Erken dönüş altyazıdan önce.** Bağımsız lane animasyon dışı veya anime başlıkta altyazı keşfi ve site isteği açmadan döner (`not_cartoon_series`). Böylece her dizi aramasında gereksiz ağ işi açılmaz.
- **Kaynak kodu değişmedi.** Sayı kuralı, yalnız Drive, yalnız `.mp4` ve `og:url` kararları (2.0.1) aynen geçerli.
- **2.0.1'deki RubyVidHub 502'si:** Aynı gün sitenin sunucusu çöktüğü için o ölçüm sunucu kesintisi olabilir. Site düzelince RubyVidHub akış adresi HLS master'ı verdi (Referer gerekli, alt liste ve parçalar başlıksız; ENDLIST'li VOD, 480–720p). Belirteç ömrü ölçülmedi. 2.0.1 reddinin yerine geçecek karar ayrı sürümde, ölçümle verilecek.
- **Gravity Falls dosya düzeni (ftyp + büyük `free` + `mdat` + sonda büyük `moov`) 2.0.2'de çözülmedi.** Ortak MP4 denetimine dokunmak bütün kaynakları etkiler. Ayrı sürümde, yalnız aday bayrağıyla (CizgiMax) ve en fazla iki kutu sınırı atlamasıyla ele alınacak. Yalnız `ftyp` + dolgudan satır üretilmeyecek; gerçek `moov` içinde video izi (piksel ve süre) zorunlu.
- **RareFilmm UA:** İstek UA vermediği için ok.ru giriş yönlendirmesi görülmedi. Masaüstü/iPhone UA eklenmedi; kod değişmedi.

## 26 Kasım 2026 — 2.0.1 sonrası elenen adaylar

- **BelgeselX eklenmedi (kimlik yetersiz).**
  - Dizi sayfasındaki `datePublished` sitenin yükleme tarihidir, ilk yayın yılı değildir (Planet Earth II: 2019).
  - IMDb kimliği 26 örnek dizinin hiçbirinde yoktu; yalnız bir sayfada görüldü.
  - Oynatıcı da kimlik vermiyor: ok.ru başlığı site adı, Drive dosya adı "P1.mkv" gibi.
  - Geriye yalnız Türkçe ad kalıyor ("AFRİKA", "TABU"). Bu, eklenmiş hiçbir kaynağın kabul etmediği kadar zayıf bir kimlik.
  - Site araması istemci tarafında Google özel aramasıyla yapılıyor; `/arama` 404 döndü. Tek yol ~650 KB site haritası veya slug tahmini.
  - Örneklerin yaklaşık dörtte biri sezon 0 olarak numaralı; bir dizide bütün bölümler 0. TMDB ile karşılaştırılacak numara yok.
  - Sunucular: bir yuva her bölümde aynı ilgisiz kayıtlı oynatıcı sayfasını döndürüyor. Yandex Disk bağlantısı 404 verdi. Drive yuvası 7 örnekte boştu; tek bulunan dosya 18 GB MKV. ok.ru 4 bölümün 1'inde dosya verdi (1080p MP4, Range 206).
  - Sitede ilk yayın yılı veya dış kimlik görünürse yeniden bakılabilir.
- **IzleAI:** Denenen alan adları park sayfasına yönleniyor; canlı site bulunamadı.
- **UHDMovies / MoviesMod:** Denenen alan adları park sayfası veya reklam yönlendirmesi. Önceki araştırmada (`compatibility/download-expansion-178.json`, `-186.json`) dosya zinciri form adımından geçiyordu. Son dosya sunucusu Range'i yok sayıyordu (MoviesMod) veya bağlantı üretmiyordu (UHDMovies). Yeni dış durum olmadan yeniden denenmez.
- **mobiletvshows:** FzTvSeries ile aynı altyapı. İndirme sayfasının başlığı FzTvSeries ve zincir aynı (`downloadmp4.php` → `filelink.php`). Yeni kaynak sayılmaz.
- **nkiri:** İkinci kez bağlantı zaman aşımı. Atlandı.

## 26 Kasım 2026 — 2.0.1 CizgiMax

- **Yalnız Drive sunucusu** (RubyVidHub kısmı 2.0.4'te değişti, yukarıda). Diğer sunucular: Sibnet 403, RubyVidHub 502 ve başka bir video hostuna gidiyor, Dzen AnimeCix API'sinin kopyası, bir CDN Cloudflare doğrulama sayfası veriyor. Drive herkese açık indirme adresi Range 206 veriyor, çerez/anahtar gerekmiyor; `confirm=t` büyük dosya virüs taraması uyarısına verilen standart yanıttır, koruma sabiti değildir.
- **Bölüm sayısı birebir.** Site TMDB/IMDb kimliği vermiyor; ad + ilk yayın yılı + sezon bölüm sayısı birlikte kimliktir. TMDB çizgi dizileri sık sık yarım bölüm olarak numaralar (SpongeBob S1 41 / S2 36, site 20). Sayı tutmazsa bölüm numarası güvenilmez sayılır ve bölüm sayfası istenmez. Yalnız `air_date <= bugün` olan bölümler sayılır.
- **Yalnız animasyon, anime hariç.** `isAnimation` (TMDB tür 16) ve `!isAnime`. Filmlerde çalışmaz (site film listesi ayrı ve az).
- **Dosya adı denetimi:** `.mp4` dışı (`.ts`, `.mkv`) ve Part/Parça/Kısım adları atlanır. `.ts` için konteyner beklentisi yok; eklenmedi.
- **og:url yedeği:** Taşıma katmanı son adresi bildirirse kimliği `og:url` ile aynı olmalı. Bildirmezse (adres istenen `/oynat/` ile aynıysa) sayfanın kendi kimliği kullanılır. Sayfada ikinci bir dosya kimliği varsa satır atılır.
- **Dublaj beyanı:** `claimedAudioLanguages:['tr']` sitenin `dub` listesine dayanır (KultFilmler deseni). Dosyada dil etiketi yok.
- **Altyazı politikası:** `subtitlePolicy:'require'` TR altyazısız satırları gizler; dublaj kaynaklarında da aynı. Ayrı istisna eklenmedi (ayar kullanıcının açık seçimidir).
- **Elenen siteler:** WCO (Cloudflare doğrulama sayfası), O2TvSeries (captcha), archive.org çizgi dizi koleksiyonları (404 / yanlış bölüm eşlemesi). Aşılmadı.

## 26 Kasım 2026 — 2.0.0 DiziBox

- **Yalnız Hızlı İzle ve online paket, yalnız dizi.** KultFilmler deseni; 7 sn kaynak bütçesi. Film, anime ve geçersiz bölümde istek açılmaz.
- **Kimlik bağı:** Bölüm sayfasında ad + sezon/bölüm; dizi sayfasında ad + ilk yayın yılı. Site TMDB/IMDb kimliği vermediği için güven 90'dır (DiziBal gibi). Yeniden çevrimler yalnız yıl ile ayrılır.
- **Yalnız King ("DBX Pro").** Moly (dış video hostu) okunmaz; incelenen Moly bölümünde video silinmişti. King yoksa ve DBX Pro seçeneği de yoksa dizi sayfası istenmez.
- **AES zarfı:** Parola oynatıcı sayfasının kendi verisidir; eklentide gömülü anahtar veya koruma sabiti yoktur. Çözülen metin yalnız regex ile okunur, çalıştırılmaz. Dosya adresi ve türü birebir denetlenir.
- **Range kuyruğu:** Sayfa ~1,8 MB ve http istemcisi büyük gövdeyi atar. Başlık, oynatıcı ve dizi bağlantısı son ~150 KB'dedir. `bytes=-320000` ile 206 alınır; sunucu tam gövde verirse sınır aşılır ve kaynak boş döner.
- **User-Agent:** Tarayıcı UA'sı olmadan her adım 403/404 verdi; "libmpv"/"Lavf" dizeleri de reddedildi (masaüstü denemesi). Nuvio fetch köprüsü eklentinin verdiği `User-Agent`'ı korur (yoksa kendi masaüstü UA'sını koyar). iOS MPV köprüsü akış başlıklarını `http-header-fields` ile iletir, yalnız Range'i siler. Bu yüzden akış başlığına da aynı UA eklendi. Standart tarayıcı kimliğidir, koruma sabiti değildir (JetFilmizle öncülü).
- **Altyazı etiketi:** `burnedSubtitleLanguage:'tr'` + `burnedSubtitleBasis:'site-label'`. Sıralamada TR altyazı puanı almaz ve yabancı sabit altyazı cezası da almaz. Satırda "Sitede Türkçe altyazılı olarak etiketlenmiş" yazar.
- **`.png` parçalar:** FFmpeg `extension_picky` denetimi reddedebilir; eklenti oynatıcı seçeneği veremez. (2.0.4 incelemesi: denetim FFmpeg n8.0 ve n6.1.3/n7.0.3/n7.1.1 ve sonrasında var; mpv 0.40 ve sonrası HLS'de kendisi kapatır.) Cihaz testi gelene kadar kaynak açık kalır; açılmazsa KultFilmler ile birlikte değerlendirilir.
- **Ad normalizasyonu:** `normalizeTitle` artık U+2000–U+303F aralığını (tipografik tırnak, tire, üç nokta, CJK noktalama) ayırıcı sayar; 々〆〇 (U+3005–3007) korunur. Önceki aralık (U+0400–U+9FFF) bunları harf sayıyordu.
- **19 Kasım notu güncellendi:** "dizibox.live: Cloudflare challenge" notu 26 Kasım'da geçerli değildi (challenge yok, çerez gerekmedi). Bu, yeni dış durum sayıldı.
- **MovieBox elendi:** Yeni arama API'si anonim istekte "invalid token". Belirteç üretilmez.

## 26 Kasım 2026 — 1.9.9 KultFilmler

- **Yalnız Hızlı İzle ve online paket.** Ana `Nuvio TR HD` taramasına eklenmedi. Yeni bir host iPhone'da askı yaparsa yalnız Hızlı İzle etkilenir. 6 sn kaynak bütçesi var; yalnız filmlerde çalışır.
- **Kimlik bağı:** Kartta ad + yıl, sayfada başlık, oynatıcıda IMDb kimliği. Oynatıcı kimliği bağlayıcıdır; kart ve sayfa yalnız aday seçer.
- **Dublaj beyanı:** Sayfa etiketi ve oynatıcıdaki dublaj işareti birlikte gerekir; çelişen satır atılır. Tek ses izi olduğu için `claimedAudioLanguages` kullanılır (FilmModu deseni). Bu bilgi ölçülmüş ses dili değildir ve sıralamada ölçülmüş ses gibi sayılmaz.
- **Paketli betik:** `unpackPacked` yalnız sözlük yerine koyma yapar. Betik çalıştırılmaz. Taban, yük ve kelime sayısı sınırlıdır. Oynatıcıdaki lisans/anahtar alanları okunmaz ve test verisine yazılmaz.
- **İkinci arama:** Yalnız özgün adla sonuç çıkmazsa TMDB'deki ikinci ad (İngilizce) ile aranır. Eşleşme yine kanonik adlarla yapılır.
- **Reddedilen adaylar:** İstemci başlığı veya çerez sınaması isteyen siteler (OpenAnime, UgurFilm) eklenmez. Bu ağdan yanıt vermeyen siteler için yönlendirme veya aracı kullanılmaz.
- **Tur kuralı:** Turda tek kaynak eklenir ve yayınlanır; DiziBox sonraki turdur.

## 25 Kasım 2026 — 1.9.8 askı izolasyonu (HDRezka, Anizone, AniMOM) ve kaynak onarımları

- **HDRezka 6. bağımsız scraper (`nuvio-tr-hd-hdrezka`).** Giriş hostu her dosyayı sabit bir CDN düğümüne 302 ile yönlendirir. iOS yönlendirmeyi kendisi izler ve iptal edilemez; yanıtsız düğümü önceden ayıklamak mümkün değil. Bu yüzden Goojara deseni uygulandı. Varsayılan açık kalır: kapsam taramalarında 18–22/37 başlıkta aday verdi; doğrulanmış dosya 21–22/37 başlıktan (gün başı) 12/37 ve 8/18 başlığa (akşam) düştü. Ana pakette `scanHdRezka` hiç paketlenmez; kayıtlı `hdrezkaEnabled` ana paketi etkilemez. Bağımsız şeritler `ISOLATED_LANES` listesinde toplanır: altyazı ön-sorgusu dosya doğrulandıktan sonra başlar, HLS/köprü/HTTP ayarları gösterilmez.
- **Anizone ve AniMOM yeni anahtarlarla varsayılan kapalı ve yalnız Ek Anime'de.** Eski `anizoneEnabled` / `animomEnabled: true` kayıtları yeniden açmaz (DiziYou deseni). Anime taraması yalnız Animecix ve SonAnime içerir.
- **SonAnime:** Arama listesi kimlik taşımadığı için yalnız aday seçimi ad/yıl/türle yapılır; bağlayıcı kimlik ayrıntı kaydındaki birebir TMDB kimliğidir. Kimliksiz ayrıntı veya süresi geçmiş bağlantı boş döner.
- **SeiCode tau-video:** Yalnız aynı kaydın `_id`, sezon ve bölümü birebir tutan https `.mp4` dosyaları; en fazla 4. Dosya adındaki kalite etiketi `claimedQuality`dir, doğrulanmış kalite değildir.
- **`safeUrl` kesme işareti:** `'` tarayıcı gibi `%27` olarak kodlanır; diğer tırnak/köşeli karakterler reddedilmeye devam eder.
- **VixSrc FHD:** `h=1` yalnız sayfa `canPlayFHD = true` dediğinde istenir; aksi halde 403 aldığı için bütün satırlar düşüyordu.
- **Tam kapsam taramaları aynı gün tekrarlanmaz.** Telefon aynı IP'yi paylaşabilir; Animecix ve voidboost kısıtlaması taramalarla ilişkili olabilir. Tek başlık iOS simülasyonu tercih edilir.

## 25 Kasım 2026 — 1.9.7 JetFilmizle, MP4 ses izi, hız ve lane paketleri

- **JetFilmizle eklendi (yalnız film, Gold MP4).** Kimlik tek IMDb bağlantısıyla doğrulanır; 200-stream veren varyantlar Nuvio'nun gövde tampon riski nedeniyle `HEAD Range: bytes=0-15` ile `206` vermeden GET probe'a geçirilmez. `POST /jetplayer` için standart tarayıcı `User-Agent` + `Origin` kullanılır; 404/boş aramada gereksiz TMDB `/translations` açılmaz. `*.workers.dev` engeli olan ağlarda `http.cjs` devre kesicisi 2 taşıma hatasında temiz keser.
- **MP4 büyük `moov` ses izi (`readAudioTracks: true`).** Yalnız opt-in kaynaklar için, ilk 128–256 KiB dışında kalan `soun` track'inin kendi `mdhd` dili en fazla 2×64 KiB Range okumasıyla ölçülür. `und` veya okunamayan alan ölçülmüş TR dublaj diye uydurulmaz; yayıncı sekme iddiası ayrı tutulur.
- **Ayna önceliği ve altyazı bütçesi.** Aynı aramada taşıma hatası veren ayna hostu (`hostFailed`) sonraki dosyalarda deneme listesinin sonuna itilir; başarısız host tamamen silinmez, yedek olarak kalır. Altyazı keşfinde `opensubtitles-v3.strem.io` öne alınır ve `429` alan origin için gereksiz hash sorgusu açılmaz.
- **Filmlerde `4KHDHub` sırası ve kapsamı.** Goojara'nın ayrı scraper'a çıkmasıyla açılan slotla `4KHDHub` filmlerde `FzMovies` ardına (online kaynakların önüne) alındı ve 10 sn kapsam verildi; `PlayIMDb` (4 sn), `VixSrc` (5 sn) ve `RareFilmm` (5 sn) kapsamlarıyla sınırlandı.
- **Lane bazlı paketleme + minify.** `src/core.cjs` üzerinden her scraper yalnız kendi sağlayıcılarını paketler ve `esbuild` `minify: true` ile derler; `src/index.cjs` geriye dönük tam uyumludur.
- **`todaytvseries` ve `HDHub4u` eklenmedi.** `todaytvseries.one` IMDb/MP4 indirme kanıtı vermedi; `HDHub4u` 5 başlık Pixeldrain koşulunu sağlamadı. Yeni kanıt olmadan tekrarlanmaz.

## 25 Kasım 2026 — 1.9.6 iOS 60 sn askı izolasyonu (DiziYou + Goojara)

- **DiziYou varsayılan kapalı, yeni opt-in anahtarıyla (`diziyouOptInEnabled`).** Mevcut kullanıcıların kayıtlı `diziyouEnabled: true` tercihi, İSS engel sunucusunda 60 sn asılı kalıp tüm dizi satırlarını silebildiği için yeni varsayılanı ezemez. Eski anahtar yok sayılır; yalnız erişilebilir ağda kullanıcı açıkça isterse `diziyouOptInEnabled` ile açabilir.
- **Goojara ana taramadan çıkarılıp 5. bağımsız scraper (`nuvio-tr-hd-goojara`) yapıldı.** iOS Ktor `followRedirects: 'manual'` ve `AbortSignal` desteklemediğinden dönen `wootly.ch/source` yönlendirmesinde ölü düğüme (`nara.nebula.to`) ilk bağlantıyı engellemek mümkün değil; aramalar arası kalıcı depolama da yok. `extraAnime` ve `fastOnline` desenindeki gibi ayrı scraper'a alınarak ana `nuvio-tr-hd` taraması 60 sn askısından tamamen yalıtıldı, çalışan düğümlerde Goojara katkısı da korundu.
- **Goojara sessiz zaman aşımında ikinci kez yenilenmez.** `probe.cjs` Goojara için yalnız anlık taşıma hatasında (`failure.network === true`) bir kez yeniden dener; 4,5 sn sessiz timeout sonrası ikinci istek iOS'ta ikinci bir 60 sn native askı oluşturacağından açılmaz.
- **Goojara boş/askıdayken altyazı ön-sorgusu açmaz.** `extraAnime` ile aynı ilke: gerçek medya byte'ları probe'u geçtikten sonra altyazı keşfi başlar.
- **Eski dört scraper kimliği ve ayarları korunur.** Yalnız yeni 5. kimlik `nuvio-tr-hd-goojara` eklenir.

## 25 Kasım 2026 — FzMovies

- **FzMovies eklendi (yalnız film).** Kimlik IMDb'ye bağlı: kart adı yalnız aday seçer; film sayfasında tek ve aynı IMDb kimliği gerekir. Dublajlı sayfalar açılmaz; ses dosyadan okunmadan dublaj iddiası yapılmaz. `identityConfidence` 90 (FzTvSeries, Goojara TV ve MoviesDrive ile aynı); süre ±%10 ve piksel dosyadan zorunlu.
- **Dosya adında yıl başlığın hemen ardında olmalı.** Aynı adla başlayan başka yapımlar (Inception_The_Cobol_Job_(2010)) böylece elenir.
- **Oturum çerezi yalnız `download1.php` ve `download.php` isteklerine gider.** Video adresi çerez veya Referer taşımaz. `dlink.php` ara sayfasına gidilmez; adres sayfadaki salt okunur alanlardan alınır. Kabul koşulları: aynı alan adı altında HTTPS host, `/res/<32 hex>/<32 hex>/` yolu, `.mp4`/`.mkv` uzantısı, sorgu boş ya da yalnız `fromwebsite`. Ham boşluk `%20` yapılır; başka dönüşüm yapılmaz.
- **Probe yedeği FzMovies'te iki.** Üç sunucudan biri bu hattan TLS hatası veriyor. Aynı yol ve sorgu, aynı ana alan adı, farklı host; 401/403/429 sonrası denenmez. Diğer kaynaklarda en fazla bir yedek kalır.
- **Filmlerde FzMovies MoviesDrive'ın hemen ardında, 10 sn kapsamla.** Goojara ardı HDRezka'nın Matrix 720p satırını düşürdü (0/3). 4KHDHub ardı FzMovies'i geç başlattı (1/9). 7,5 sn kapsam sağlıklı keşifleri kesti (3/9). MoviesDrive kapsamı 10 sn'de kaldı (12 sn denemesi sonuçsuz). Seçilen sırada MoviesDrive'ın Fury/Spider-Verse satırları daha seyrek çıktı; bu bilinen maliyettir ve telefonda gözlenmeli. Dizi sırası değişmedi.
- **Alternatif başlıkla arama yapılmadı.** Japonca özgün adlı filmler (Totoro, Your Name) için İngilizce adla arama, sitede gerçekten listelendiği ölçülmeden eklenmez.

## 20 Kasım 2026 — HubCloud 10Gbps eklenmez

- **HubCloud 10Gbps aday yapılmaz.** Terminal sayfası bu sunucu için sürdürmenin desteklenmediğini yazıyor. Range yoksa probe hiç geçmez. Üstelik iOS istemcisi her denemede gövdeyi okumaya devam edebilir; JS bunu iptal edemez ve mobil veri harcanır. Adres tek kullanımlıksa probe onu tüketir ve indirme kırılır. İki durum da bu bilgisayardan ölçülemiyor.
- **Yeniden açma koşulu:** son hosttan ölçülmüş 206 ve aynı adresin ikinci istekte de çalıştığı gösterilmeli. Ara adımlar (worker sayfaları) kodlanmaz.
- Uzantısız yönlendirme adresini köprüsüz kabul etmek gerekirse yalnız son adresin uzantısı gerçek kapla aynıysa kabul edilir; uzantısız son adres için gevşetme yapılmaz.

## 20 Kasım 2026 — FzTvSeries

- **FzTvSeries eklendi (yalnız dizi, anime değil).** Kimlik IMDb'ye bağlı: arama kartı adı yalnız aday seçer; dizi sayfasında tek ve aynı IMDb kimliği, sezon sayfasında varsa yine aynı kimlik gerekir. `identityConfidence` 90: sıralamada pikselin önüne geçmemesi için Goojara TV ve MoviesDrive ile aynı.
- **`filelink.php` ara sayfasına gidilmez.** Dosya adresi `sn` + `id` parametrelerinden kurulur. Koşullar: host 3–5 etiketli bir alan adı, `tvseries.in` değil; yol `.mp4` ile biter, `..` içermez; `ep` istenen `fileid` ile aynı. En fazla iki ayna; ikisi aynı yolda ve aynı ana alan adında olmalı.
- **Oturum çerezi yalnız indirme sayfasına gider.** Bölüm sayfasının anonim `PHPSESSID`'i yalnız `downloadmp4.php` isteğine eklenir. Aday başlıkları boştur (`index.cjs` çerezli adayı özel işler).
- **Probe yedek adresi FzTvSeries'e açıldı.** Archive'daki gibi en fazla bir yedek; aynı yol ve sorgu, aynı ana alan adı, farklı host. 401/403/429 sonrası denenmez. Başka alan adına geçilmez.
- **Dizilerde en uzun zincir önce.** 4KHDHub (7 adım, 8 sn kapsam) ve FzTvSeries (5 adım, 12 sn) Archive/Goojara'nın hemen ardından başlar. Geç başlayan uzun zincir, ilk biten kaynakların probe/altyazı yoğunluğuna denk gelip kapsamını aşıyor. Filmlerde sıra ayrı ölçülmeden değiştirilmez.
- **Kaynak eşzamanlılığı 4'te kaldı.** Telefon ölçümü olmadan artırılmaz. 4KHDHub kapsamı da 8 sn'de kaldı; sıra değişikliği yetti.

## 20 Kasım 2026 — dizi poster listesi, dönen yönlendirme, HDHub4u

- **4KHDHub dizi bağı aynı TMDB kaydının poster listesine genişletildi.** Bu, KARARLAR'daki "başka TV posteri için gevşetme" kuralıyla çelişmez: yalnız aynı kimliğin (dizi yanıtının `id`'si hedefle aynı) posterleri sayılır, poster uydurulmaz. Liste yalnız sayfanın türü, tam adı ve yılı tuttuğunda, ana poster tutmadığında yüklenir. Okunan sezonlar istenen sezon ve son sezondur; tüm sezonlar taranmaz.
- **Dönen yönlendirmede tek tekrar (AniMOM, Goojara).** Yalnız ilk Range isteği, yalnız `timeout_or_network` sonrası, en fazla bir kez. HTTP 4xx/5xx, HTML/yanlış dosya ve süre uyuşmazlığı tekrarlanmaz. Bu, Worker aynalarına tekrar eklememe kararıyla çelişmez: orada hata dosyanın kotasıydı ve tekrar telefondaki indirmeyi kurtarmazdı. Burada her istek farklı düğüme gidiyor ve probe çalışan düğümün adresini döndürüyor. Süre sınırı 4,5 sn'de kaldı; ölü düğüme uzun süre tanımak bir şey kazandırmaz.
- **Ağ engelini eklenti aşmaz.** `workers.dev`/`r2.dev` engelinde vekil, DoH veya başka host üzerinden yönlendirme yapılmaz. Hattın filtre ayarı kullanıcının kararıdır. Pixeldrain önce denenmeye ve devre kesici aynı ailedeki istekleri kesmeye devam eder.
- **Range desteklemeyen doğrudan dosya (hubcdn → Google) aday yapılmaz.** `http.bytes` 200 + büyük Content-Length'i reddeder. Bunu gevşetmek telefonda iptal edilemeyen çok GB'lık gövde okuması demektir.
- **Gofile eklenmez**: misafir hesap anahtarı ister (hesap/anahtar kuralı).
- **HDHub4u park edildi.** Yeniden deneme koşulu: `workers.dev` bu hattan erişilebilir olduğunda veya beş başlıkta (biri bölüm bazlı dizi) HubCloud terminallerinin anlamlı bir kısmında `availability` alanı boş Pixeldrain bulunduğunda. Eklenirse `hblinks.lol/archives/N` ara adımı gerekir; `shortlinkTarget` yalnız hubcloud hostunu kabul eder ve bu korunmalıdır.

## 19 Kasım 2026 — MoviesDrive kökü, eşzamanlılık ve Worker kotası

- **MoviesDrive kökü** yayıncının güncel alanıdır (`new4`). Kök değişirse mevcut kural geçerli kalır: sorgusuz `/search.php` yanıtı (son yazılar) kimlik kanıtı sayılmaz, yeni kökte bir kez gerçek arama yapılır.
- **MoviesDrive sürüm eşzamanlılığı 3.** 4KHDHub ile aynıdır. Genel fetch'ler havuzsuz olduğu için daha yükseğe çıkarılmaz.
- **Worker aynalarına yeniden deneme eklenmedi.** Kota hatası dosyaya ve zamana göre değişiyor (0/12–12/12). Yeniden deneme listelemeyi kurtarsa bile telefondaki indirme başlangıcı aynı kotaya takılabilir; listeyi olduğundan güvenilir gösterir. Pixeldrain önce denenmeye devam eder.
- **MoviesDrive TV paket sayfaları** (çok sezonlu, IMDb kimliksiz) eşlenmez. Sezon/bölüm kimliği kanıtı yoksa sonuç sayısı için kural gevşetilmez.

## 1.9.1 — altyazı hakkı, devre kesici ve ölü yayınlar

- **Devre kesici:** origin anahtarına ek olarak ilk yol segmenti (`p:origin/segment`) için de tutulur. Üç 5xx yanıtı gelmiş ve hiç başarılı yanıt yoksa o yol arama süresince atlanır. Böylece çalışan katalog yolu bozuk indirme yolunu kurtarmaz. Zaman aşımı devre kesiciye sayılmaz; yalnız taşıma hatası (`network:true`) sayılır. `timeout_or_network` neden metni AniMOM tekrarları için değişmez.
- **Altyazı hakkı:** ilk turda servis başına 4 aday alınır, kalanlar son tura ertelenir. 5xx veya devre kesiciyle düşen adayın hakkı iade edilir, zaman aşımında edilmez. Böylece yavaş servisin hakkı sonsuz döngüye girmez.
- **Altyazı eşleşmesi:**
  - Forced/foreign-parts-only altyazı tam film altyazısı değildir. Hedefin kendi adında "forced" geçmiyorsa reddedilir.
  - AltyazıDB ve stremio.homes satırları yalnız sürüm etiketi içerdiğinde (yıl/başlık yok) önlerine başlık.yıl eklenir. Bu, "tam sürüm" iddiası için gerçek ad kanıtı yerine geçmez.
- **HLS denetimleri:**
  - Bitmiş listenin süresi TMDB süresinin 0,7–1,35 katı dışındaysa, MP4/MKV'deki gibi elenir.
  - Tek parçalı listede yalnız ilk segment için bir HEAD yapılır. Yalnız DNS/TLS/bağlantı hatası eler; 403/404/405 ve yavaş CDN kalır.
  - Alt liste denetimi kaynak bazında isteğe bağlıdır (`verifyFirstVariant`) ve şimdilik yalnız HDFilmDelisi'de açıktır. 4 sn içinde gelen 5xx, taşıma hatası veya HTML yanıtı eler; zaman aşımı elemez. Sınır, canlıda 0,4–3,7 sn'de gelen 502'leri yakalamak için 2,5 sn'den 4 sn'ye çıkarıldı. Diğer hafif HLS kaynaklarına kanıt olmadan genişletilmez; her kaynağa bir istek ekler.
- **HDFilmDelisi kimliği** arama satırından değil sayfadan alınır: JSON-LD `sameAs` tam olarak `imdb.com/title/<imdb>/` olmalı ve yıl tutmalı. Oynatıcı `videoId` aynı IMDb olmalı. Erişim kapısı açıkça `public` + `requireAuthForWatch:false` olmalı; alan yoksa kapalı sayılır. Oynatıcı kodu yalnız çözülür, `new Function` çalıştırılmaz. `?format=.m3u8` işareti native indiricinin HLS'yi dosya sanmaması için korunur.

## 12 Kasım 2026 — çalışan eski Windows kurulumu

Kullanıcı bilgisayarı kullanırken uygulama kapatılmaz veya yeniden başlatılmaz. Düzeltilmiş yerel kopyaya masaüstü ve kullanıcı Başlat menüsü kısayollarıyla ulaşılır. Kısayol değişikliği zaten açık özgün uygulamayı düzeltmez; kullanıcı tamamen kapatıp yeniden açmalıdır. Ayrı native süreç sonucu normal UI doğrulaması olarak sunulmaz.

## 11 Kasım 2026 — Windows native yanıtı

- Byte verisi UTF-8 String üzerinden geri oluşturulamaz. Kaybolmuş byte'ları kabul etmek yerine desktop raw HTTP yanıtında orijinal bodyBytes korunur. Bounded gövde ve kesilme işareti uygulanır.
- Yerel Windows düzeltmesi yalnız incelenen JAR hash'ine uygulanır. Sistem kurulumuna erişim reddinde kullanıcı klasöründe kopya kullanılır. Gömülü Java17 uyumluluğu zorunlu.
- Native raw HTTP çağrısının bütün IP tekrarları/gövdesi 10 saniyeyle sınırlanır. Bu değişiklik fiziksel iPhone süresi hakkında kanıt oluşturmaz.

## 1.9.0 — kaynak aramasına ayrı zaman

- Hızlı İzle TMDB kimliğini doğruladıktan sonra en fazla 8 saniye arar ve toplamda 18 saniyelik mantıksal sınırı kullanır. Ana ve anime taramalarının mevcut toplam süreleri korunur.
- TMDB geçici ağ veya 5xx hatasında 3,5 saniyelik tek tekrar yapar. Film tekrarı aynı kimliğin daha küçük external_ids yanıtını ister. Ek vizyon tarihleri yoksa kanonik yıl kullanılır.
- MoviesDrive doğrulanan .beer ve .cyou yayıncı kökenleriyle çalışır. Yayıncının başka kökendeki ana sayfasına düşen arama bir kez yeniden gönderilir.

## 1.8.9 — masaüstü ve kaynak sınırları

- Desktop etiketi her dört scraperda, mobil platformların yanında bulunur. Desktop JVM QuickJS ayrıca gerçek uygulamada sınanmalıdır; tek başına manifest/QuickJS WASM testi cihazda oynatma kanıtı değildir.
- Aynı yayıncının alan değişiminde eksik q/page bir kez yeniden gönderilir; farklı host ve döngü reddedilir. Eski kaynağın geri gelmesi yeni bağımsız kaynak sayılmaz. FilmEkseni/Anizone HLS sadece online; senkron ve TR dublaj iddiaları kanıtıyla sınırlıdır.


## 28 Ekim 2026 — karşılaştırma kanıtının sınırı

- Rakip manifest/README iddiası, statik kod davranışı, canlı kaynak kontrolü ve fiziksel oynatıcı testi ayrı tutulur. Manifest girdisi bağımsız çalışan kaynak değildir; dört mevcut scraper grubu 19 yerleşik bağlayıcıyla karıştırılmaz.
- NiakVIO native laboratuvar yaklaşımı ve Streamline modüler test düzeni araştırma referansıdır; belgelerin varlığı bütün kaynakların başarılı olduğuna veya bizim daha üstün olduğumuza kanıt sayılmaz. Statik inceleme yeni sağlayıcı desteği olarak sunulmaz.
- Önerilen kaynak genişletme/ölçüm planı [değerlendirmede](DEGERLENDIRME.md); bu tur yeni ürün kararı/özellik uygulanmadı. Mevcut ücretsiz/hesapsız, doğru kimlik ve gerçek dosya kontrolleri korunur.

## 1.8.8 — çeviri ve alternatif ad sınırı

- Resmî yerel dosya adı yalnız aynı TMDB kaydından gelen çeviriyle kabul edilir; yıl/süre/IMDb/TMDB çelişkileri gevşetilmez. Bilinen İngilizce dosya, aynı item'daki resmî Türkçe alternatifini bastırmamalıdır. Her adapter lookup'u memoize eder; sırf başka başlık/yıl göründü diye ağ işi açılmaz.
- MoviesDrive'da franchise öneki bir lookup ipucudur, resmî alias kanıtı değildir. Aynı ID'nin alternatif başlık listesi gelmeden kaynak kabul edilmez. Arama, wrapper ve dosya birlikte bağlanır; özgün ad/yıl hedefte değişmez.
- MP4'te audioLanguages boşsa source language:tur veya Türkçe Dublaj yazısı ölçülmüş ses değildir. Yeni publisherLabelledTR3 ve verifiedTR0 ayrı tutulur. Aynı item/original ad/byte/piksel/süre kopyası artışa eklenmez; uygulamanın hash tekilleştirmesinin bütün kopyaları birleştirdiğini iddia etme.
- Gerçek720×298 dosya, adındaki480p diye doğrulanmış gösterilmez. Altı yeni dosya tüm film/dizi/anime kapsamı değildir. Native fiziksel süre ve offline/senkron testleri yapılmadı.


## 1.8.7 — sezon yılını ayrı doğrula

- Seri ilk yılı ile sonraki sezonun yılı ayrı kanonik bilgilerdir. Seri year'ını değiştirme; yalnız aynı TMDB sezon yanıtındaki tam show_id/sezon/bölüm ve pozitif süre ile seasonReleaseYear/aday runtime bağla. Kaynak Released Year aynı olmalıdır. Eksik API/süre/etiket varsa sonraki sezon elenir.
- Aynı4route kotasında ikinci yayımlanmış2160p sürümüne yer ayrılabilir. Kısıtlı ilk4K için body/başka host/hesap denenmez. Ayrı dosya aynı kısıtı aşan ayna olarak kullanılmaz; kendi public info ve gerçek medya kontrolleri geçmelidir.
- Yeni6MKV/2gerçek4K,tek serinin iki bölüm örneğidir. EN/HI/TA/TE, TRdublaj değildir; yeniTRdub0. S3'ün başarısızlığı ve regresyondaki0/sonra9-10-9 birlikte tutulur. Sezon API'sinin fixed ref testi canlı kullanıcı key'i veya fiziksel cihaz testi değildir.


## 1.8.6 — dosya yılı ve ilk sezon bağı

- Yıl alanı olmayan kaydı upload yılıyla eşleştirme. Aynı kanonik ad/yıl identifier öneğinde ve her dosyada bulunmalı, başlık yalnız tam ad veya sınırlı dil etiketi olmalı ve gerçek süre %90–110 geçmelidir. Baştan joker sorgu yok; AND/OR dalları açık gruplanır. Mevcut kimlik çelişkisi korumaları devam eder.
- MoviesDrive TV desteği yalnız kanonik ilk yılını veren ilk sezon sayfalarında, search ve article'da aynı IMDb ile açılır. Daha sonraki sezon yılı seri yılı değildir. Seri, sezon, tek bölüm başlığı ve dosyadaki tam S/E gerekir; paket veya benzer adlı yapım kabul edilmez.
- Ek dosyalar eski canlı baseline'a göre sayılır: Fury2, iki StrangerThings bölümünde3. MP4'ün sesi MKV'den devralınmaz. TVdosyaları EN+HI'dir; TRaltyazı TRdublaj değildir. Yeni4K0/anime0.
- Kaynak timeout tekrarları ve recovery birlikte tutulur. Yeni TV işi eklenirken toplam bütçe/native kota artırılmaz; fiziksel iPhone iptal veya stabilite garantisi verilmez. Fixture/QuickJS ve gerçek dosya başlığı, tam cihaz/oynatma/indirme/senkron testi değildir.


## 1.8.5 — aynı kayıttaki adlar ve ses ailesi

- Archive aramasında aynı TMDB film kaydının en fazla iki kanonik adı kullanılır. Romanizasyon, benzer başlık veya yeni video pini eklenmez. Dizi eşleştirmesi değişmez; alternatif ad aramasında gerçek süre %90–110 aralığında olmalıdır.
- Yeni katkı, önceki sürümün başarılı baseline'ına göre sayılır: sekiz eski dosya korundu, 12 dosya yeni. İlk boş ağ turu katkıyı büyütmek için kullanılmaz; .ia kopyaları ayrı seçenek sayılmaz. Sekiz MP4'ün okunamayan ses bilgisi, dört MKV'deki JA/EN kanıtından ayrıdır. TR altyazı, Türkçe dublaj değildir.
- Matroska eng varsayılanı yalnız Language alanı eksik ve track tam olduğunda uygulanır. Açık bilinmeyen/boş/kesilmiş alan varsayılmaz; BCP47 önceliklidir. Format varsayılanı, konuşmanın dinlendiği anlamına gelmez.
- Yalnız Hintçe aslı doğrulanan Archive türevinin sesi okunamıyorsa aynı item'daki açık original bağıyla elenir. Kendi ölçümünde başka dil bulunan türev korunur. Bu filtre genel bilinmeyen sesli kaynakları elemez; ek native iş veya sunucu gerektirmez.
- Dune'daki Hintçe ailenin kaldırılması bilinçli filtrelemedir. Fleabag/Death Note'un boş ağ turu ve 9/4 sonuçlu tekrarı birlikte saklanır. Eksik 1 MiB örnekteki Cluster/Attachments uyarıları tam dosya bozukluğu veya oynatma başarısı diye sunulmaz. Fiziksel cihaz, offline altyazı, senkron ve font testi yok.

## 1.8.4 — yayımlanmış ek dosya sunucusu

- HDHub Pixel'i aynı genel film/bölüm taramasında değerlendir; literal yayımlanmış URL ve aynıfiletuple gerekli. BaşkaTVposteri/yıl/S/E veya dosyaadı için korumaları gevşetme. Yeniayar/scraper/hesap/backend/per-titlepin yok.
- OrtakPixel kontrolleri MoviesDrive'ın eski kimlik ve HI-only reddini korur. Kısıt/403/429 sonrası başkaPixeldrainalanadı/hesapyolu deneme. Gerçek boyut/piksel/süre/ses gerekir; aynı bütçe ve nativekotaları korunur.
- EskiFSL/bridgeişini yeniPixelinfoadayına bariyer yapma; ayrıca yeniPixel için backendçağrısı açma. Eklenti içinde erkenprobe, Nuvio'da satırsatırsonuçAPI'si değildir.
- 15yeni dosya/6gerçek4K,11gömülüTR; bu6farklıkalite veya tümkatalog başarısı değildir. YeniTRdub/anime0. Masaüstü1kare/TRiziseçimi cihaz/tamindirme/offline/senkronkanıtı değildir. İlk4MiBtimeout ve sonra1MiBbaşarısını birlikte sakla.
- StrangerThings'te ölçülmüş4Kfilevar diye farklıposteridentityengelini atlama veya validationposteri uydurma. Mevcutresmiposterdoğrulamasıbaşarısızsa dosya pipelinebaşarısına sayılmaz. Gerekirse gelecek turda aynıTMDBimagesAPI'si ile genel doğrulama araştırılır.

## 1.8.3 — kaynak kapsamı için genel ad/yıl bağı

- Türkçe/özgün iki adın bir arada bulunduğu sürümleri kaçırma. Resmi TMDB adları veya açık iki parçalı dosya grameri gerekir; serbest öneki resmi alias diye kaydetme. Aynı özgün ad/yıl ve gerçek %90–110 süre zorunlu. Çelişen metadata kimliği/yılı gevşetilmez; üretim başlık/video pini eklenmez.
- HD sorgusunda year alanı eksikliğini başlıktaki yıl tamamlayabilir; sonrasında dosya adında ve gerçek sürede tekrar doğrulanır. Mevcut2sorgu/12satır ve nativekotaları korunur; TVdeğişmez. Çeviri yalnız gerektiğinde tek ortak istek.
- Yeni12dosyadan6MKV'de TR/EN ölçüldü; küçük6MP4'te dosyaadı dil iddiası gerçekTRdub sayılmaz. Yeni4K0; mevcut4K regresyon başarısı yeni4K katkısı değildir. Altyazı varlığı görsel senkron kanıtı değil.
- Hotel6sonuçtan0'a dönüş saklanır; yalnız iyi turu yayımlama. Node ve QuickJS, fiziksel Nuvio/indirme/offline/font kanıtı değildir. Challenge/sabitsecret/privatekey ile yeni kaynak sayısını artırma.

## 1.8.2 — uzantı kararı ve indirme katkısı

- Önceki zorunlu uzantısız MKV reddi yalnız doğrulanmış kaynak adayları için kaldırıldı. Gerçek MKV formatı ve Nuvio'nun .mp4 kayıt adı ayrı bilgilerdir. Boyut, format, ad, video, süre ve ses denetimi sonrası MPV içerik tanıma yolu kullanılabilir. Çıktı türü mkv kalır; genel JSON/Stremio ve HLS kontrolleri gevşetilmez.
- Masaüstü MPV'deki iki kısa örnek, fiziksel Nuvio indirme/offline kanıtı değildir. Bu ayrım belgede ve kullanıcı sonucunda belirtilir. Yeni native kaynak dosyaları elle incelenmiştir; release/head zorla güncellenmemiştir.
- MoviesDrive kısmi film/anime filmi kaynağıdır. Dokuz yeni MKV+TR ve bir 4K dosya bulundu; yeni TR dublaj veya dizi bölümü yok. EN+HI ses gerçektir; HI-only atlanır, TR ses uydurulmaz. Mevcut altyazı puanı görsel senkron ölçümü değildir.
- Native kotaları/bütçeler korunur; hesap/helper/backend kurulmaz. Native kayıt adı ve dışarı aktarımda yeniden adlandırma ihtiyacı kartı kalabalıklaştırmadan kaynak ayarında ve rehberde açıklanır.
- Fleabag2/DeathNote0 başarısız turu ve recovery5/4 birlikte saklanır. Your Name'in 24 saniyede korunan sonuçları hız garantisi sayılmaz. Tekrar sayıları tüm katalog kararlılığı değildir.

## 1.8.1 — kanıtlı katkıyı ayrı sayma

- İndirilebilir4K/TRdub ana hedef açık. YeniHLS sağlayıcısı bu boşluğu kapatmış sayılmaz. Çalışan uzantısızMKV, mevcutnative.mp4 adıyla doğruindirme kabul edilmez; query/fragment eki çözüm değil. Yeni kullanıcı sunucusu/hesap ekleme.
- Purstreamde publicfreeCDN yolunu tamTMDB ve bölümle sınırla; premium/başkahost/formatdönüştürme yok. Series sheet karma bölüm URL'leri kullanılmaz; own episode response + URL S/E gerekir. Kaynak1440p gerçek720p çıktığında720p kalır. TR35 senkronbaşarısı değildir.
- Main kaynak bütçesi ve dörtID korunur; ekonline işi yalnızHızlıİzle/legacyonline/all. Kaynak5.5s ve toplam8s mantıksal; nativeiptal/telefonhızı garantisi verme. TR/EN çeviri varsayılanı aynı, FR yalnızkaynak isteğinde. Yeniadapter4K/TRdub/anime garantisi diye tanıtılmaz.


## 1.8.0 — özgün sesli ücretsiz dosyalar

- HDRezka genel film/dizi araması main/files'a açık. Kimlik aynıIMDb + tamkanonikad/yıl; farklı ad yalnız aynıTMDBID alternative_titles yanıtından. Kaynaksearch ilksonucu veya altbaşlık benzerliği yeterli değildir. Dunealias testfixture'ı telefonTMDBAPI kanıtı değil.
- Dizide seçilen çevirinin kendi get_episodes yanıtında parentID/S/E bulunmalı. Bilinmeyen/gizli çeviriID, sonsezon veya mutlak bölüm tahmini yok. KaynakRUdublaj etiketi TR/EN sayılmaz; özgün veya açıkTR seçilir.
- Premium kalite/kayıt ve kısa teaser atlanır. Dune4K premium bulundu diye4Kkaynak eklendi deme. ÜcretsizMP4 literalURL yalnız kendi publicJSON yanıtından; mediaRange/byte/piksel/süre/hash korumaları aynı. HLS alternatifi indirilebilir yapılmaz.
- 31varyant/8örnek kısmi tarihsel başarı; Dune0 tekrar başarısızlığı ve sourceoff/onrecovery karşılaştırması birlikte raporlanır. Node/iPhone ağ farkını veya tümkatalogkararlılığı varsayma. Kotayı/bütçeyi artırma, yeni server/hesap ekleme.
- Kapsam testi kalite sınıfını kartla aynı gerçekpiksel kuralından hesaplar. Farklı kırpılmış480p iki kalite değildir. HariciTR sayısı ile tümTR/EN sayısı farklı; dillerarasımaxscore TRsenkronpuanı değildir.

## 1.7.9 — Goojara ve gerçek kalite

- Kısmi ama çalışan film/dizi dosya sağlayıcısı ana aramaya eklenebilir. Altı örnek tüm katalog başarısı değildir; yeni 4K/TR dub yokken var deme. Eski büyük/yüksek dosya ve online yolları koru.
- Goojara normal anonim oturum/nonce/arama/oynatıcı akışı kullanır. Remote script/eval, kullanıcı cookie/key, challenge çözümü ve kalıcı signed URL yok. Yalnız tam film IMDb veya bağlı TV sezon/bölüm zinciri kabul edilir. NoWayHome2022 ve Shameless2010 çelişkileri gevşetilmez.
- PublicCookieRedirectOrigin genel yetki izni değildir: yalnız belirtilen public player'a manual redirect öncesi anonim Cookie silinir; Authorization reddi devam eder. Native auto-follow header davranışı fiziksel test edilmedi. Video headers yalnız Referer; public oturum export edilmez.
- Gerçek piksel isimdeki kaliteyi geçer. HCSubs kaynak bildirimi görünür tutulur; dili bilinmiyorsa Sabit altyazı, EN/TR diye uydurulmaz. unknown hard-sub dosyası temiz eşleşme sayılmaz, ancak seçenekten otomatik silinmez.
- Coverage piksel çiftleri gerçek p sınıfı değildir; iki480p kırpma iki kalite vaadini karşılamaz. TR altyazı varlığı, diller arası max score ve görsel senkron ayrı kanıtlardır. Boş audioLanguages üzerine doğrulanmış EN veya TR dub yazılmaz.
- Keşif12s/main24s/native3/sub4/EN1 korunur. Node bounded transport ve QuickJS testleri iPhone native iptal/süre/tam indirme/offline kanıtı değildir.

## 1.7.8 — 27 Ekim 2026

- İndirme önceliği sıralama ve liste sınırından önce uygulanır; downloadFirst varsayılan açık, kapatılabilir. Büyük gerçek dosya küçük HLS satırlarından dolayı kaybolmaz. Online yollar silinmez; uygulamanın global provider sırasını pluginler arası kontrol ettiğimizi söyleme.
- RareFilmm kısmi eski film kataloğu ana grupta açık. Dokuz gerçek küçükMP4 üçfilm/ikiayrıdosyaturunda; bunu tümkatalog/4K/TRdub başarısı sayma. Video adları üretimepinlenmedi. Kaynak ses iddiası gerçek konteyner verisinden daha üstün değil; özgünTRses yeni dublaj değildir.
- Public OKVideo data-options kendi movieID/title/year/duration bağıyla okunur. Yalnız kaynak CDN URL'leri, gerçekRange ve MP4. Oynatıcı kalitelabeli her varyanta piksel diye yayılmaz. 3varyant/bütçe, headers kaynağa uygun; script/key/captcha/account0.
- ENhard yalnız açık yayıncı bildirimiyle EN görüntüde; pairedEN ile farkı korunur. MevcutTR/EN eşleştirme puanları aynen kalır; Güneş35 film düzeyi, Yol66 süre düzeyi, otomatik kaydırma/senkron garantisi yok.
- Native dosya uzantısı query/hash çıkarıldıktan sonra belirlenir. MP4PHP vequeryMKV yanlışadını doğru dosya diye kabul etme. Query HLS marker güvenliği farklıdır, korunur. Google200RangeignoredMKV ve Uploading sayfası yeni dosyaya sayılmaz; native bütünfilmi probeya indirme riskini alma.

## 1.7.7 kaynak ve hız kararları

- Yeni4.Hızlıİzle grubu eski3ID'yi silmez. HDFilmDelisi ve DiziBal fastOnline/all'da tek kez; main'in eskiPlayIMDb/Vix/diğeronline yolları korunur. Nativegrupcompletion kullanılabilir; per-rowstreaming ABI uydurma. Güncellemede Hızlıİzle etkinliği kontrol edilir.
- Kaynak slotu dosya/altyazı beklemez; pending işler ortak3probe kuyruğunda. Kaynak bütçesi root/native kotayı sıfırlamaz; başarısız bir kaynağa ikinci bütçeyle aynı aramada sınırsız deneme yok.
- Sağlıksız subtitle title isteği hash fan-out açmaz. Sağlıklı boşsubtitles array hash aramasına engel değil. Daha kısa metadata lookup ile body/hashkanıtı aynı şey değildir; senkron ölçüldü deme.
- DiziBal kaynakları exactcanonicalname/year/type veS/E ile bağlı. Türkçe adlar yalnız aynıTMDBID translations'tan; benzer başlık veya ilk sonuca fallback yok. Public player JSON literal, accessCode/privateguard geçilmez; geçici URL/token commit edilmez.
- HLS'nin master'daki bütün en fazla16varyantı hafif yolda tutulur. Mevcut4K'nın altıncı sırada kesilmesini düzeltmek, herfilm4K bulundu demek değildir. Yeni online/dublaj katkısı yeniindirilebilirdosya sayılmaz.
- Repo dokümanlarında ürün kullanımı önde, eski araştırma kayıtları arşivde. Hafıza/kanıt dosyalarını silme; hiçbir yeni kaynak yokken kapsam tamamlandı iddiası yazma. 0.6.5-beta kilidi20blob releaseaudit sonrası güncellendi.

## 1.7.6 güncel görünüm ve kaynak kararı (öncelikli)

- Kullanıcı bilinmiyor/?/tahmini göstermememizi istedi. Eski tüm alanlar zorunlu ve tahmin işaretli kararı artık geçerli değil. Kanıtlı en olası değer tek başına sunulur, hiçbir dayanak yoksa alan gizlenir. Kanıt seviyesi kod/raporda saklanır. İsimden gerçek piksel/byte doğrulaması üretme.
- Ses kanıtı konteyner/list > açık kaynak > dosya adı > özgün dil. Sonuncusu dublajda yanlış olabilir; gerçek HI-only üzerine EN ekleme. TR/EN/FR/ES/DE…HIson; en fazla5+N, ses/altyazı ayrı. Harici altyazı keşfi yalnızTR/EN kalır; diğer kodlar kaynak izlerinden gelir.
- HLS tek GB değeri modeldir; en yüksek sürüm/ortalama tercih, tepe0,8 katsayısı, çözünürlük/süre/codec fallback. Gerçek byte daima önce, live sonlu boyut yok. Modeli dosya indirmesi veya ölçüm kanıtı sayma.
- HDFilmDelisi yalnız movie/nonanime/online/HLS açıkken; public ve exactIMDb/original/year/pageJSON-LD. SEOmp4 gerçekdosya değil. Public literal decode normal kaynak verisi; eval/newFunction/license/sabitkey yok. ExactHLSURL marker native downloader filtresini korur; HLS asla indirilebilir değil.
- HDHub aynı12release bütçesinde küçük/yüksek/büyük birlikte incelenir; MB ve binarybirimler doğru. Yüksek dosya adı ipucu yalnız sıra, probe şartı aynı. Yeni genel dosya sağlayıcısı doğrulanmadığını gizleme; HLS dublajı indirme artışı sayma.

## 1.7.5 film/dizi dosya kararları

- Birkaç yapımda sağlam dosya veren kısmi kaynak da kullanılabilir. Waploaded güncel50 film/50dizi listesi tam katalog diye sunulmaz. Araması boşken aynı sorguyu tekrarlamak veya tüm eski arşivi telefondan gezmek yok.
- Dosya adı segmentini doğru uzantıyla kullanmak yalnız aynı kaynak/imza yolu ve bu tam adreste gerçek Range/konteyner kanıtıyla kabul edilir. HLS'ye MP4 adı verilmez. Yeni host için mevcut R2 köprüsünün destek verdiği varsayılmaz.
- Geçici public bilet ve yanıt anahtarı native normal indirme düğmesinin akışıdır; sabit üçüncü taraf key/token veya challenge çözümü değildir. İkili veriyi atob/native string üzerinden taşımak yerine JS içinde decode et; NUL içeren gerçek veri QuickJS fixture'ında sınanmalı.
- Yayıncının en sondaki 4–10 haneli dosya sayacı, gerçek S/E ve çoklu bölüm aralığından ayrı tutulur. Üst kayıt/yıl ve açık sezon/bölüm her aşamada zorunludur.
- Southland 2006 festival girişi bu tur sabit test referansıdır. Güncel telefon TMDB yanıtı kanıtı sayılmaz; üretimde yalnız resolveIdentity'nin verdiği releaseYears ve aynı IMDb geçerlidir. TR35/EN35, senkron başarı ölçütü değildir.

## 1.7.4 kısmi kaynak kararı (öncelikli)

- Kullanıcı birkaç sağlam seri/bölümü yeterli gördü; bir sağlayıcının bütün kataloğu çalışmak zorunda değil. Önceki geniş kapsam kapısı bu talimatla kalktı.
- Kısmi kaynaklar bağımsız Ek Anime scraper’ında; eski ana/anime ID/ayarları aynı, üçüncüIDTV vevarsayılanaçık. Native completion birleştirme kullanılır, per-resultstreaming alanı uydurulmaz.
- Kimlik/yıl/bölümvegerçekdosya kontrolleri sürer; yanlış bölümefallback yok. Dosyası bozulan bölüm atlanır.
- Ek format/Range/byte doğrulanınca isteğe bağlı metadata arızası dosyayı düşürmez; bilgi bilinmiyor kalır. Eski zorunlu süre/pinler korunur.
- Ek dosya kotası1/arama24s; ana3 aynı. Bu kotalar per-invocation; fiziksel iPhone süre garantisi değildir.
- SeiCode’da ENvar/TRyok gözlemini TRvar diye sunma. Araştırma artık küçükama gerçek dosya katkılarını da kabul eder.

## 1.7.3 indirme kararları

- Tekil çalışan dosya, kararlı genel kaynak demek değildir. AniMOM deneysel ve varsayılan kapalı; film/dizi kapsamı hedefi açık.
- MP4 metadata yalnız gerçek kutu sınırı/handler/tkhd üzerinden; en fazla1ek256KiBRange. İlk byte sunucusunu sonraki Range’ler için kullan; dönen aynalardan byte karıştırma.
- Deneysel CDN resmî yönlendirmesine yalnız ağ hatasında1yenileme; HTML/izin/429’de tekrar yok. Yeni server/hesap/sabit anahtar/pin ekleme.
- FIFO ve mevcut kaynak kotaları korunur; adil sıra prototipi geri alındı. Nativephysical3/scheduler sınırları ve TR/EN kontenjanları değişmez.
- TekilTRsüreuyumu tam sahne senkronu değildir; birleşik aramada yeni dosya görünmediğini saklama.

## 1.7.2 görünüm ve dil kararları

- Her sonuçta kalite, size ve language string’leri dolu; ses bilinmiyor ve boyut bilinmiyor yer tutucuları kullanılır. Native sıraya uy: kalite/GB/ses/altyazı.
- Bütün boyutlar decimal GB, Türkçe virgül/iki hane. MB/MiB/GiB karışmaz; gerçek byte ölçümü, tahmin ve bilinmiyor ayrılır.
- Ses EN/TR ile altyazı TR/EN ayrı bölümdedir. TR yok metni TR altyazı yok olur. Yalnız EN varsa iki bilgi de yazılır.
- EN de TR ile aynı kimlik/yıl/bölüm/kurgu/hash/release/süre/UTF-8 kontrolünü kullanır. Kendi dili doğru metadata koduyla en döner; TR etiketi EN’e taşınmaz.
- Dil başına4, toplam8; TR önce. Türkçe zorunlu ayarı yalnız EN ile karşılanmaz. Ortak native4 ve EN1 kotası TR’nin EN tarafından işgal edilmesini sınırlar.
- Gömülü HLS dilinde yalnız ilgili profilin referans verdiği grup sayılır. Video/altyazı alanı bilinmiyorsa varsayma. Fiziksel iki-dilli offline testi hâlâ yok.


## 1.7.1 ek kararlar

- Harici ses dosyası birleştirme yolu kullanıcı tarafından bırakıldı; kaynak içi özgün/TR/EN ses aranır.
- Nuvio kodunu değiştirmeden VLC harici oynatıcı font alternatifi var; mevcut0.6.4-beta yolu. İlk subtitle gönderilebilir; otomatik bizim TR seçimi/cihaz/offline aktarım kanıtı değildir.
- Yeni sağlayıcı için önce hesapsız gerçek RangeGETdosyası, sonra katalog entegrasyonu. Login,challenge veya imza sabiti ile boşluğu doldurma. Kurtarma araması yanlış film döndürebilir; release kimliğini tekrar kontrol et.
- AyrıHEAD zorunlu değil: gerçekRangeGET zaten izin/format/bytekanıtı taşır. Native fiziksel dosyafetch3 lease mantıksaltimeout’tan sonra bırakılmaz.
- MP4adlı uzantısız kaynağı MKVköprüsüne bağımlı yapma; gerçekkonteynerprobe belirler. Uzantısız gerçekMKV hâlâ uygunad gerektirir.


## 26 Ekim 2026 — 1.7.0 kullanıcı yönlendirmesi

- Genel sağlayıcı yöntemleri öncelikli; yeni manuel film/bölüm pini veya her yapımda sahne/senkron analizi ana yol değil.
- Yeni yardımcı bilgisayar/sunucu/backend bağımlılığı yok. Eski PC hazırlama prototipi önerisi artık geçerli değil. Mevcut isteğe bağlı1.4köprü değişmez; yeni sağlayıcılar onsuz çalışır.
- Kodları EN/TR/JA şeklinde göster; iddia ?; sabit altyazı uyarısı ses dili değildir. Harici dublajı varmış gibi üretme.
- Kaynak kalite iddiasını ölçülmüş gösterme: aynı HLS URL farklıkalite tekAuto, embed.mp4HTML video sayılmaz, reklamvideo seçilmez.
- Aynı aramada kesin izin/kayıp hatası tekrar zorlanmaz; yeni arama yeniden dener. Cache arama içidir; Nuvio VM ömrü kanıtlanmadan kalıcı cache iddiası yok.
- Altyazı süre yakınlığı tahmindir; otomatikoffset yok. Mojibake remote dosyası değiştirilmez; temiz alternatif seçilir. Font appyaması uygulanabilirlik kontrolüdür, telefon düzeltmesi değil.


## 1.6.4 ek kararlar

- Yabancı sabit altyazı kaynak sayısı için gizlenmez; görüntüye işlenmiş olduğu açık etiketlenir. Temiz TR hedefi başarısı sayılmaz; önerilende temiz online önce, kullanıcının boyut/kalite sırası korunur.
- Hızlı geçerli altyazı, diğer API veya aynı gruptaki takılan gövde bitmeden korunur. Daha güçlü hash/sürüm sonucu sonradan iyileştirebilir; veri tekilleşir. Zorunlu TR modunda süre sonu geçerli çifti silmez.
- Alttaki native fetch bitmeden kotayı bırakma. Sadece Promise.race mantıksal zaman aşımı olduğu için yeni fiziksel istek başlatıp sınırı aşma. Bu kota fiziksel iPhone dönüş garantisi değildir.
- Görüntü kimliğinde eşiği düşürmek yerine kare piksel/letterbox geometri ve zaman örneklemesi düzeltilir. Tek kare, karanlık veya sabit logo yeterli değildir. Geliştirme aracının geçici dosyaları çalışmaya göre izole edilir.
- ZIP üyesinin gerçekMKV olması tek başına bounded native probe demek değildir; Range200/uzun gövde korumasını kaldırarak kaynak çoğaltma. Kaynak/kanıt/cihaz kapsamları ayrı kalır.

## 1.6.3 kapsam ve kanıt kararları

- Kullanıcı hedefi 14 vakalık deneme listesinden daha geniştir; bu liste regresyon ve kapsam ölçümüdür. 8 küçük dosya veya128 geçen test tüm hedef tamamlandı demek değildir. Aktif goal bu yüzden açık kalır.
- Archive eksik yıl alanı, kesin başlık/yıl + dosya adı/yıl ve gerçek süreyle tamamlanır; açık çelişki aşılmaz. Tam uzunluk belirgin eksikse kaynak çoğaltmak için kabul edilmez.
- Resmi metadata’nın verdiği dosya kopyaları aynı path/isimle kullanılabilir. Keyfi host, kişisel auth/cookie aktarımı veya 401/403/429 sonrası başka kopyayla zorlama yoktur. Aynalar ayrı dosya başarısı sayılmaz.
- Yeni TV kaynağı kanonik kimlik/yıl/S-E kanıtı olmadan yalnız bir isim aramasından kabul edilmez. Eksik metadata için dar istisna ancak bağımsız kanonik içerik örnekleriyle doğrulanmış tam dosya pinidir; hash/boyut/piksel/süre ve metadata değişirse reddedilir. Anonim OpenSubtitles oturumu hesap değildir; token gizli kalır ve hash bulunmadıysa dosyayı doğrulanmış saymayız.
- Ses dili konteynerden okunmuş değer ile dosya adı tahmini ayrılır. Özgün ses veya senkron bilinmiyorsa varmış gibi sunulmaz. HLS yine doğrudan indirilemez.
- HLS’den gerçek MP4 hazırlama ayrı servis gerektirir; GitHub Pages bunu çalıştıramaz. Yerel prototipin kaynak/alan kullanımı ölçülmeden ve tamamlanan dosya doğrulanmadan canlı özellik denmez. Önceki Sites kimliği yeniden oluşturulmaz.


## 1.6.2 düzeltme kararları

- Kullanıcıdaki 1.6.1 bilgisi korunur; boşluğu yalnız cache/eski sürüm varsayımıyla açıklama. Sabit metadata kullanan bilgisayar testini iPhone/TMDB API testi diye sunma.
- Filmde festival/genel gösterim yılı farkı yalnız aynı TMDB release_dates kanıtı + kesin IMDb/başlık ile aşılır. Kişisel katalogların kanonik yıl/kimlik eşleşmesi gevşetilmez. Altyazı alternatif yılı kimliğe bağlı olmalı; TMDB süresi senkron kanıtı değildir.
- HLS isteğe bağlı ağ işleri başlatılmayarak azaltılır; Promise.race/Abort tek başına native iOS iptali sayılmaz. Hafif yol yerleşik Play/Vix içindir; kişisel HLS ayrıntılı kalır. MP4/MKV doğrulaması ve HLS indirilemez kuralı korunur.
- Ayarlardaki Tanı ağsızdır; gizli anahtar/adres yoktur. Boş sonuç günlüğü kaynak/kimlik nedenlerini ayırır; sahte oynatılabilir hata kartı yoktur. Eski ayarlar izinsiz sıfırlanmaz.
- HDHub erken ayna sayacı release kapsamını daraltmaz. Aynı CDN aynası bağımsız sağlayıcı sayılmaz. Büyük boyut tavanı yok, küçük Dune hâlâ eksik.


## 1.6.1 gerileme kararı

- Eski ana scraper ID her zaman online+dosya aramasını kapsar. Yeni scraper kurulmasını zorunlu kılan geçiş kullanılmaz. Anime bağımsız; eski online script yolu yayımlanır ama manifestte kurulmaz.
- Shameless gibi grup öneki yalnız canonicalfolder+exactleaf/S/E+IMDb bağı varsa kabul edilir; fuzzy başlık yok.
- Küçük dosya sayfası doğrulanmış medya değildir; TLS/kimlik/Range engelleri kaldırılarak başarı uydurulmaz. Büyük dosya tavanı konmaz. Archive’da eksik metadata süresi gerçek video süresiyle tamamlanır; kısa/audio-only elenir.

## 1.6.0 ek kararları

- Native destekli bağımsız scraper tamamlaması kullanılır; tek getStreams içinde progressive callback uydurulmaz. Ayarlar/sonuç sınırları ayrıdır, geçiş rehberde açık yazılır.
- Anime eşleştirmesinde sayısal TMDB+özgün ad+yıl ve tam sezon/bölüm şart; çelişkili IMDb reddedilir. API kalite/byte iddiası gerçek probe’un yerini almaz. Türkçe kaynak hard-sub kanıtı sayılmaz.
- MKV içi TR dil+codec konteynerden okunur; tam oynatma/senkron doğrulaması sayılmaz.
- Font fallback plugin tarafından düzeltildi diye sunulmaz. Altyazı tanısı yalnız sayaç ve özgün URL korunur. Özel/başka repo anahtarı kullanılmaz. Range 200 büyük video iOS tampon riski nedeniyle geçmez.

## 1.5.0 ek kararları

- TV'de yıl içermeyen release adı yalnız doğru IMDb sorgu bağı + tam özgün başlık + kesin S/E ile kabul edilir. Filmde yıl zorunluluğu aynı kalır. Sezon paketi tek bölüm diye sunulmaz. Poster bağı, HDHub'ın numeric TMDB ID göstermeyen dizi sayfasını kanonik metadata'ya bağlayan ek kanıttır.
- Kaynak çeşitliliği gerçek dosya/altyazı erişimiyle sayılır; 221 manifest tanımı veya üç kalite profili bağımsız çalışan sağlayıcı değildir. Üçüncü taraf anahtarları kopyalanmaz.
- Varsayılan boyut küçükten büyüğe. Bilinmeyen boyut sona gelir; kalite, önerilen ve gruplu sıra ayarlanabilir. Kısa başlık/metaveri native parser'ın desteklediği alanlara dağıtılır. Özel accordion/header alanı uydurulmaz.
- HLS ayrı kalite satırı ses/altyazı grubunu korumalıdır. Muxed child URL doğrudan kullanılabilir. Ayrı sesli master yalnız yayımlanmış yetenek onayı varsa seçili master servisine gider. Hesap engelinde mevcut master korunur; 404 veren yeni yol yayımlanmış gibi kullanılamaz.
- HLS boyutunda ortalama bitrate/parça örneği tercih edilir; yalnız peak varsa üst tahmin açık yazılır. Otomatik çoklu kaliteye dar tek sayı uydurulmaz; değişken denir. HTML başlığı ölçüm değildir.
- Geçersiz ilk altyazı diğer adayları engellemez; en çok 12 aday/dört farklı geçerli dosya. Hash/sürüm/gerçek senkron ayrımı sürer.

1. Güncel KMP scrapers manifesti, CommonJS getStreams(tmdbId, mediaType, season, episode), onSettings formu kullanılır. Üretilmiş providers/nuvio-tr-hd.js doğrudan düzenlenmez.
2. Film kimliği TMDB ID + normalize özgün başlık + yıl. Dizilerde sezon/bölüm de kesin olmalı. Kaynak isimleri ve uzantı tek başına film kanıtı değildir.
3. MP4/MKV gerçek konteyner, video boyutu, byte toplamı ve mümkünse süreyle doğrulanır. Dosya adındaki çözünürlük yalnız tahmin etiketi taşır. HLS profili ve bitrate×süre aktarım tahmini gerçek dosya ölçümü değildir.
4. HLS yalnız online. Native indirme filtresine uygun .m3u8 URL sağlanır; uzantısız HLS hiçbir zaman dosya diye sunulmaz.
5. Public R2 presigned GET üzerinde HEAD imzayı bozabilir; sınırlı GET Range kullanılır. Özel/engelli diğer kaynaklarda HEAD 403 zorlanmaz. İmzalı URL veya erişim başlığı commit edilmez.
6. Yeni dosya köprüsü doğrulanan R2 nesnesine SHA-256 kimlikli .mkv/.mp4 yolu verir. GET 307, HEAD bilinen metadata; keyfi URL proxy'si değildir. En çok 6 saat/imza ömrü, silinirse 410. Video byte'ları kaynakta kalır; yalnız küçük doğrulama örnekleri okunur.
7. Bulut IP'sine kaynak sayfaları 403 verdiğinden varsayılan arama telefonda. Tam ortak tarama yalnız deneysel/internal yoldur ve varsayılan kapalıdır. Köprüye yalnız public dosya URL'si+kanonik metadata gönderilir; kişisel katalog/anahtar gönderilmez.
8. Altyazı önceliği hash/tam sürüm/kaynak/sürüm benzerliği/süre/aynı film belirsiz alternatifi. Son üçü gerçek senkron kanıtı değildir. Dengeli mod varsayılan; yanlış film/yıl/bölüm/dil ve açık farklı kurgu reddedilir. Dil kodu tr, UTF-8 SRT/VTT gövdesi şart. Altyazı hatası çalışan videoyu silmez.
9. Kayma ölçülmeden otomatik zaman düzeltmesi yok. Nuvio ABI'si offset taşımıyor; iOS AutoSync desteklenmiyor. Gelecekte ayrı ölçüm+altyazı dönüştürme aşaması gerekir.
10. Varsayılan Tümü/20/HLS açık/TR tercih et. 20 üst sınır, kaynak sayısı garantisi değil. Kaynak kotaları ve üç eşzamanlı video doğrulaması korunur. Güçlü Türkçe eşleşme, gerçek indirme ve makul boyut sıralamayı etkiler.
11. Nuvio clearTimeout native sleep'i iptal etmez. Ortak scheduler 100 ms tik kullanır; 24 s mantıksal bütçe fiziksel iPhone dönüş garantisi değildir. Native ağ/gövde iptali uygulama sınırıdır.
12. Fixture/QuickJS ve canlı sınırlı aralık testleri; fiziksel telefon/tam oynatma/indirme testinden ayrı raporlanır. npm run check son kontroldür. Upstream driftte kilit körlemesine yenilenmez.

Geçici kayıt kaybolduğunda bağlantıdaki public imzalı kaynak parametresi kullanılır: SHA-256 yoluyla eşleşmeli, izinli R2/signature biçimi ve gerçek konteyner yeniden doğrulanmalıdır. Böylece cache silinmesi tek başına linki bozmaz; imzanın sona ermesi hâlâ yeniden arama gerektirir. Ephemeral URL içeren tam linkler rapora/commit’e konmaz.
