# Proje hafızası

- 26 Aralık 2026 Windows Desktop `1.1.45` (`D:\Nuvio`) yerel düzeltmesi: kullanıcı yeni kurduğu PC Nuvio'da (`1.1.45`, Java 25.0.5.1, `composeApp-desktop-b83d102a736882775b646548b4c0a7.jar`, SHA-256 `bc1f95b9...ec88fd`) kaynakların görünmediğini bildirdi. Bytecode incelemesinde `AddonPlatform_desktopKt$httpRequestRaw$2` içinde aynı iki upstream hatasının sürdüğü doğrulandı: (1) yanıt gövdesi `readResponseBodyLimited(...): String` ile metin okunup `RawHttpResponse.bodyBytes = null` geçildiği için ikili MP4/MKV Range 206 yanıtları UTF-8 dönüşümünde bozuluyor; (2) `desktopHttpClient` 60 sn timeout + `callTimeout` olmadan kurulduğu için tek bir yanıtsız sunucu 60 sn `PLUGIN_TIMEOUT_MS` sınırına takılıp online yayınları da düşürebiliyor. `patches/desktop-binary-response/PatchDesktopJar.java` `1.1.45` SHA'sı ve Java 25 (major 69) desteğiyle güncellendi. Orijinal `D:\Nuvio` değiştirilmeden `%LOCALAPPDATA%\NuvioTRHD\DesktopFix-1.1.45` altında düzeltilmiş kopya (`composeApp-desktop-http-fixed.jar`, SHA-256 `5AAF7AB7...D6FB4FA6`), `Start-NuvioTRHD.ps1` ve masaüstü (`OneDrive\Masaüstü\Nuvio TR HD.lnk`) + kullanıcı Başlat menüsü (`Programs\Nuvio TR HD.lnk`) kısayolları kuruldu. `-CheckOnly` (`PackageValid=True`) ve penceresiz gömülü Java 25.0.5.1 + QuickJS doğrulaması geçti: `131.072/131.072` byte `0` fark, `10.006 ms` çağrı sınırı, **Six Feet Under S01E02** `7` akış (`Archive` 0,30/0,39 GB, `4KHDHub` 2,00–3,96 GB, `VixSrc`, `DiziBak`, 12,3 sn), **Harry Potter 2026 S01E01** `16` akış (`MoviesDrive` 0,63/1,38 GB, `4KHDHub` 2,51–7,47 GB, `DiziBak`, 9,0 sn). Eklenti paketi değişmedi (`2.0.13`); UI ekranı, tam oynatım ve tam indirme test edilmedi.
- 12 Kasım ek bilgi: kullanıcı Windows Son aramalar listesindeki Nuvio girişinden açtığını ekran görüntüsüyle gösterdi. Bu önbellek girdisinin hedefi doğrudan okunmadı. Ayrı ve aranabilir `Programs/Nuvio TR HD.lnk` kullanıcı Başlat menüsüne eklendi; kontrollü başlatıcı argümanı yeniden okunarak doğrulandı. Kullanıcı aramada tam Nuvio TR HD adını veya masaüstü aynı adlı kısayolu seçmeli. Açık uygulamaya dokunulmadı.

## 2.0.13 — 25 Aralık 2026: dizilerde düşük boyutlu Archive TV eşlemesi ve MoviesDrive 480p koruması

Kullanıcı Six Feet Under'ın diğer bölümlerinde kaynakların çıkmaya başladığını (4KHDHub 1,85–4,5 GB 1080p MKV), ancak bölüm başına ~2 GB yerine daha düşük boyutlu indirilebilir kaynaklar istediğini bildirdi.

- **Teşhis (canlı Node):**
  - `4KHDHub` (`4khdhub.lol/six-feet-under-series-3106/`) yalnız 1080p (1,73–4,49 GB) barındırıyor; `FzTvSeries` (`tvseries.in`) zaman aşımına düşüyor (`fztvseries.net` park sayfası, `tvshows4mobile.org` CAPTCHA korumalı, `fztvseries.ng` kimlik/yıl kanıtı zayıf ve SFU yok).
  - `Internet Archive` üzerinde **Six Feet Under**'ın tüm 5 sezonu (63 bölüm, 126 dosya: `six-feet-under_202209`, 209–512 MB MP4/MKV, HTTP 206 Range), **Band of Brothers** (`hee_20251027`, 438–989 MB) ve **Chernobyl** (`chernobyl_202407`, 361–788 MB) hazır duruyordu; fakat bu yüklemelerde `metadata.year` ve `imdb_id` boş olduğu için `archiveQuery` (`year:YYYY OR title:YYYY`) bunları hiç döndürmüyor, `loadDoc` da reddediyordu.
  - `MoviesDrive` TV `releaseEntries` planında çift 2160p varken `secondHigh` en küçük `480p` (~250 MB) sürümü 4'lü plandan çıkarıyordu.
- **Uygulama (`src/matching.cjs`, `src/providers/archive.cjs`, `src/core.cjs`, `src/providers/moviesdrive.cjs`):**
  - `resolveSeasonDetails`: mevcut TMDB `/tv/{id}/season/{s}` isteğini (tek paylaşımlı önbellekle) kullanarak `seasonReleaseYear`, `episodeAirYear`, `runtimeMinutes`, `episodeTitle` ve `seasonEpisodes` döndürür (`resolveSeasonEpisode` çıktısı bozulmadı).
  - `archiveTvQuery` + `tvEpisodeProof`: yılsız/IMDb'siz Archive TV kayıtlarını yalnızca kanonik dizi adı + kesin `SxxExx` + çelişmeyen yıl + bağımsız TMDB kanıtı (özgül bölüm adı, bölüm adı+yayın yılı veya aynı kayıtta en az 2 ayrı TMDB sezon bölüm adı) + gerçek video süresiyle açar. Yanlış yeniden yapımlar (The Office UK ↔ US) ve çıplak `Pilot` kayıtları reddedilir.
  - `moviesdrive.cjs`: TV `plan` sırası `[small[0], small.find(r=>r.quality===720)||small[1], full[0], high[0], secondHigh]` olarak güncellendi.
- **Canlı Node sonuçları (`nuvio-tr-hd` ana tarama):**
  - **Six Feet Under:** S01E01 `0,51 GB` MKV (7,3 sn), S01E02 `0,30 GB` MP4 & `0,39 GB` MKV (`SENKRON +0,9 sn`, 7,2 sn), S02E01 `0,33 GB` MP4 & `0,40 GB` MKV (10,0 sn), S03E01 `0,21 GB` MKV & `0,28 GB` MP4 (8,5 sn), S05E12 `0,32 GB` MKV & `0,41 GB` MP4 (12,8 sn); tamamı 4–5 Türkçe altyazılı.
  - **Band of Brothers S01E01:** `0,44 GB` 480p MP4 & `0,99 GB` 1080p MKV (`Senkron doğrulandı`, 7,6 sn).
  - **Chernobyl S01E01:** `0,36 GB` 480p MP4 & `0,72 GB` 1080p MKV (10,2 sn).
- **Testler:** 433/433 (`npm run check`). Fiziksel telefon/cihaz, tam film/bölüm oynatımı ve tam indirme testi yapılmadı.

## 2.0.12 — 25 Aralık 2026: SubSense/SubDL düz-SRT vekil adresleri ve Harry Potter (2026) Türkçe altyazısı

Kullanıcı 1x1 seçince Harry Potter (2026) kaynaklarının geldiğini, ancak Türkçe altyazının bulunmadığını bildirdi.

- **Teşhis (25 açık altyazı servisi/eklentisi canlı taraması):**
  - `SubSense` (`subsense.nepiraw.com`) Harry Potter (2026) S01E01 için zaten temiz UTF-8 **SubDL** Türkçe SRT (`724 satır`, `-0,06 sn` sapma, `alreadySynced: true`) döndürüyordu; fakat proxy URL yolu `.../api/subdl/proxy/subtitle%2F3905246-8833012.zip?season=1&episode=1...` biçiminde olduğu için `src/subtitles.cjs` ve `src/core.cjs` içindeki `/\.(zip|ass|ssa|rar)(?:\/?$|[?#])/i` filtresi tüm SubDL proxy altyazılarını daha indirmeden eliyordu.
  - Diğer incelenenler: `OpenSubtitles v3/v3+`, `AltyazıDB`, `Gestdown` S01E01 için henüz boştu; `Wyzie` 401 anahtar istedi; `AltyaziTR` topluluk örnekleri (`beamup`/`mycodelab`) kapalı/404; `SubPool` kullanıcı API anahtarı istiyor; `TurkceAltyazi.org` yalnız POST/ZIP veriyor.
- **Uygulama (`src/subtitles.cjs`, `src/subtitle-discovery.cjs`, `src/core.cjs`):**
  - `isBlockedSubtitleUrl`: yalnız `^https:\/\/subsense\.nepiraw\.com\/api\/[a-z0-9-]+\/proxy\//i` adreslerini `.zip` URL ön filtresinden muaf tutar; `fetchSubtitlePayload` yine `content-type` ve `subtitleFormat` denetimiyle ham ZIP/HTML yanıtlarını reddeder. `SubSense` kaynak etiketlemesine `SubDL`/`SubSource` eklendi.
- **Canlı Node sonuçları:** Harry Potter (2026) **S01E01**'in 18 akışının tamamında `SubDL` Türkçe SRT (`HDRezka`'da `Senkron doğrulandı`, `MoviesDrive`/`4KHDHub`'da `Süre/sürüm senkronu`), **S01E02**'nin 18 akışının tamamında 2 Türkçe SRT (`HDRezka`'da `Senkron doğrulandı`) doğrulandı.
- **Testler:** 429/429 (`npm run check`). Fiziksel telefon/cihaz, tam film/bölüm oynatımı ve tam indirme testi yapılmadı.

## 2.0.11 — 25 Aralık 2026: HDRezka 2026 küçük MP4'ler, R2 tekilleştirme ve 5 altyazı senkron hatası düzeltmesi

Kullanıcı telefonda Harry Potter (2026) için hâlâ "yayın bulunamadı" gördüğünü, 7 GB harici daha küçük indirilebilir dosyalar istediğini, Paris, Texas indirmesinin hâlâ tam senkron olmadığını ve Six Feet Under 1x1/1x2 senkronunu kontrol etmemizi bildirdi.

- **Teşhis (canlı Node):**
  - **Harry Potter (2026) S01E01:** 2.0.10'da `4KHDHub` + `MoviesDrive` (0,63–7,47 GB) + `DiziBox` çalışıyordu ama **hiçbir kaynakta henüz Türkçe altyazı yoktu (`tr=0`)** (`subtitlePolicy='require'` açıksa tüm yayınlar gizlenir). Ayrıca `HDRezka` (`88460-garri-potter-2026-latest.html`) 240p–720p (0,16–1,21 GB) küçük MP4 + EN VTT sunmasına rağmen yeni sayfada IMDb rozeti henüz olmadığı için `pageIdentity` reddediyordu; `4KHDHub`/`MoviesDrive` R2 aynaları 5 yinelenen satır üretiyordu.
  - **Paris, Texas & Six Feet Under S01E02 senkronu:**
    1. `syncPairSubtitles` yalnız `alreadySynced <= 0,45 sn` olan HTTP izlerini yükseltiyordu; `-0,6 sn` sapmalı `HETeam|NTb` (SFU S01E02) veya `Tigole` (Paris, Texas HDRezka) hiç puan artışı almayıp `+9,4 sn` / `+67,3 sn` kayık HTTP izlerinin gerisinde kalıyordu.
    2. `loadSubtitles` ve `acceptBatch` 4. TR altyazıda durduğu için `Tigole` gibi gerçek senkron HTTP adayları senkron motoruna hiç ulaşmıyordu.
    3. `finalizePairsSync` içindeki `allTracks` tekilleştirilmediği için 6 akışta tekrarlanan tek bozuk `span` (`8090,8 sn`) `computeNormalSpan`'ı bozup tüm gerçek `8190 sn` altyazılardan `-35` puan kesiyordu.
    4. 24 sn `searchTimeout` tetiklendiğinde `finalizePairsSync` hiç çağrılmadan sonuç dönüyordu.
    5. `sameTimingCluster` ham `_lastCue` kullandığından sonundaki çevirmen satırı yüzünden `OpenSubtitles` ve `SubSense` aynı sürüm kopyalarını farklı küme sanıyordu.
- **Canlı Node sonuçları (2.0.11):**
  - **Harry Potter (2026) S01E01:** `HDRezka` 4 küçük MP4 (`0,16 GB`, `0,28 GB`, `0,51 GB`, `1,21 GB`) + `MoviesDrive` (`1,38 GB`, `7,35 GB`) + `4KHDHub` (`2,84 GB`, `4,43 GB`, `7,44 GB`, `7,47 GB`) + `DiziBox` (`1080p HLS`). Türkçe altyazı henüz hiçbir açık serviste yayımlanmadığından (`tr=0`) `subtitlePolicy` ayarı "Videoyu göster" konumunda olmalıdır.
  - **Paris, Texas (tüm 6 indirilebilir dosya):** `Archive 480p/2160p` (`[YTS.MX]` #1 + 3 ayrı küme), `FzMovies 360p/720p` ve `Archive 1080p` (`anoXmous` #1 + `YIFY`, `LamB`, `Tigole`/`r00t`), `HDRezka` (`Tigole · Yakın senkron` HTTP #1 + 3 ayrı küme).
  - **Six Feet Under S01E02:** `HDRezka` `[MEM] SENKRON (-0,6 sn)` + `HTTP #1 AltyazıDB HETeam|NTb · Yakın senkron (-0,6 sn)`; `Goojara` `HTTP #1 OpenSubtitles 03 · Süre/sürüm senkronu`.
- **Testler:** 428/428 (`npm run check`). Fiziksel telefon/cihaz, tam film/bölüm oynatımı ve tam indirme testi yapılmadı.

## 2.0.10 — 25 Aralık 2026: yeni çıkan 2026 yapımları (Harry Potter 2026) ve alan adı geçişleri

Kullanıcı yeni çıkan 2026 yapımlarının (özellikle HBO Harry Potter 2026 dizisi, TMDB `224377`, IMDb `tt13918446`) ve güncel yapımların çok az göründüğünü veya hiç çıkmadığını bildirdi.

- **Teşhis (canlı Node — 19 sağlayıcı sağlık taraması + Harry Potter 2026 S01E01 adım adım izleme):**
  - 4 mevcut tarama (`main`, `fastOnline`, `hdrezka`, `goojara`) Harry Potter (2026) S01E01 için `0` sonuç dönüyordu.
  - **4KHDHub (`hdhub.cjs`):** `4khdhub.one` → `4khdhub.lol` 302 geçişi sonrası `new URL(pageUrl).origin !== HDHUB_ORIGIN` tüm aramaları boş döndürüyordu.
  - **JetFilmizle (`jetfilmizle.cjs`):** `jetfilmizle.app` → `jetfilmizle.uk` 302 geçişi sonrası katı origin + `cards()` içindeki sabit `.app` regex'i tüm aramaları boş döndürüyordu.
  - **MoviesDrive (`moviesdrive.cjs`):** `new5` → `new7.moviesdrive.cyou` 302 RTT harcıyordu; `fileMatches` sezon/kitap alt başlıklı (`Harry.Potter.and.the.Philosophers.Stone.S01E01...mkv`) dosya adını reddediyordu; Pixeldrain bulunmayan 720p/4K sürümlerde `FSLv2`/`FSL` R2 bağlantıları okunmuyordu.
  - **DiziBox (`dizibox.cjs`):** Bölüm bulunup AES oynatıcıdan 1080p HLS çözülmesine rağmen yeni dizi sayfasında henüz `/yil/2026/` etiketi olmadığı için `seriesMatches` reddediyordu.
  - **FilmEkseni (`filmekseni.cjs`):** Site `App\Models\TVSeries` (1080p DUAL TR/EN + eşlenmiş TR/EN VTT) sunmasına rağmen tarama yalnız `movie` ile sınırlıydı.
- **Uygulama:**
  - `hdhub.cjs`: `HDHUB_ORIGIN = 'https://4khdhub.lol'` + güvenli aynı-yayıncı `hdhubOrigin` TLD geçiş desteği.
  - `jetfilmizle.cjs`: `ORIGIN = 'https://jetfilmizle.uk'` + `jetOrigin` ile dinamik `cards(html, origin)` ve `jetplayer` origin takibi.
  - `moviesdrive.cjs` + `core.cjs`: `ORIGIN = 'https://new7.moviesdrive.cyou'`; `fileMatches` içinde IMDb bağlı dizilerde bağlaçla başlayan sezon/kitap alt başlığına izin (`Example Series Two` reddedilmeye devam eder); Pixeldrain yoksa/reddedilirse `FSLv2`/`FSL` Cloudflare R2 / `.workers.dev` doğrudan MKV/MP4 yedeği (`allowExtensionless` + `registerDownloads` köprü kurallarıyla).
  - `dizibox.cjs`: `/yil/YYYY/` varsa eskisi gibi tek yetkili kalır; yoksa yalnızca `seasons-list` tek `1. Sezon` içeriyorsa ve `#category-posts` `icon-clock` en eski yılı `target.year` ile eşleşiyorsa kabul edilir.
  - `filmekseni.cjs` + `core.cjs`: `App\Models\TVSeries` (`dizi/<slug>/sezon-N/bolum-M/`) desteği; `pageMatches` TV başlığında `izle` sonekini soyar, `playerCandidate` tam IMDb + yapışık/ayrık tam `SxxExx` (`playerEpisodeMatches`) doğrular.
- **Canlı Node doğrulaması:**
  - **Harry Potter (2026) S01E01:** 0 → `4KHDHub` 2× 4K 2160p MKV (`3840×1744`, 7,4 GB, EN ses, indirilebilir), `MoviesDrive` 4K 2160p + 720p MKV (`3840×1744` & `1280×582`, indirilebilir), `DiziBox` 1080p Türkçe altyazılı HLS (`1920×1080`, 2,35 sn).
  - **Stranger Things S01E01 (`FilmEkseni TV`):** 1080p + 480p DUAL TR/EN HLS + 2 eşlenmiş VTT (`tur`, `eng`), 2,37 sn.
  - **Inception (`JetFilmizle .uk`):** 371 MB indirilebilir MP4 (`640×266`, 148,1 dk, `Range 206`).
- **Testler:** 426/426 (`npm run check`). Fiziksel telefon/cihaz, tam film/bölüm oynatımı ve tam indirme testi yapılmadı.

## 2.0.9 — 25 Aralık 2026: indirilebilir kaynaklarda süre/span/küme tabanlı altyazı senkronizasyonu

Kullanıcı 2.0.8'i telefonda Paris, Texas'ı indirerek denedi ve hâlâ tam senkron olmadığını bildirdi.

- **Teşhis (canlı Node `diag-paris-all.cjs` + `diag-paris-subs-matrix.cjs` + `DownloadSubtitles.kt`):**
  - Nuvio'nun indirme motoru (`DownloadSubtitles.kt:32`) yalnızca `http://` ve `https://` URL'leri diske kaydeder; `memory://` izleri çevrimdışı indirmeye dahil edilmez.
  - 2.0.8'de `Archive` (480p/1080p/2160p), `FzMovies` (360p/720p) ve `Goojara` (480p) üzerinde `paired` veya ≥95 EN bulunmadığı için `syncPairSubtitles` hiç çalışmamıştı; `Archive 1080p` (8697,8 sn) ve `FzMovies 360p` (8710,4 sn) üzerinde 1. sırada +60 sn kayık `Tigole` (8756 sn sürümü) yer alıyordu.
  - 4 HTTP slotuna aynı zamanlama kümesinin kopyaları (ör. 2 ayrı `YIFY` veya `CHD`+`MySiLU`) doluyordu.
- **Uygulama (`src/subtitle-sync.cjs`, `src/subtitles.cjs`, `src/core.cjs`):**
  - `computeNormalSpan`: 23,976/24 FPS ana diyalog aralığını bulup etiketsiz 25 FPS (~0,959 oranı) ve kırpılmış/bozuk `span` altyazıları puanlamada düşürür.
  - `finalizePairsSync` (sıfır ek HTTP): aramadaki tüm indirilmiş altyazı havuzundan (`sharedTracks`, eski kaynak etiketleri temizlenerek) ve güçlü eşleşmelerden öğrenilen `creditsDur = video.duration - refLastCue` değerinden her MP4/MKV'nin beklenen son diyalog zamanını hesaplar; doğru sürümü üste çıkarır.
  - `syncPairSubtitles`: `alreadySynced` eşiği `<=0,45 sn` / `driftEnd <=0,7 sn` / `quarterDrift <=0,9 sn` olarak sıkılaştırıldı; `paired` / `>=95` / `HLS VTT` yanında sürüm ailesi (`>=74`) ve `creditsDur` doğrulanmış EN referansları da eklendi (`estimated` olanlarda `Süre/sürüm senkronu`, kesin olanlarda `Senkron doğrulandı`).
  - `selectSubtitles`: 1. HTTP slottan sonra 2.–4. slotlarda farklı zamanlama kümelerinden (`sameTimingCluster`, `>=3,5 sn` fark) adaylara öncelik verilir.
- **Canlı Node sonuçları (`Paris, Texas` + `The Godfather` + `Inception` + `Breaking Bad S1E1` + `Stranger Things S1E1`):**
  - `Archive 480p/2160p` (8806 sn): `[YTS.MX]` 4K UHD `b0mbardiers` EN ile doğrulandı + 3 farklı küme (`r00t`, `Tigole`, `YIFY`).
  - `Archive 1080p` (8698 sn) & `FzMovies 360p/720p` (8710 sn): +60 sn kayık `Tigole` 1. sıradan indirildi; `anoXmous` (295 sn) 1. sırada + 3 farklı küme (`Tigole`, `YIFY`, `CHD`).
  - `HDRezka` (8756 sn, 24 fps): `SENKRON (+67,3 sn, 24 fps)` + 4 farklı kümeli HTTP TR (`RARBG`, `r00t`, `REMUX`, `YIFY`).
  - `VixSrc`: gerçek HTTP `BluRay 720p` (315,9 sn) `Senkron doğrulandı` ile 1. sırada. `Purstream`: `SENKRON (+6,2 sn + FPS)` + 4 farklı küme. `FilmEkseni`: eşlenmiş VTT.
- **Testler:** 420/420 (`npm run check`). Fiziksel telefon/cihaz, tam oynatım ve tam indirme testi yapılmadı.

## 2.0.8 — 25 Aralık 2026: otomatik altyazı senkronizasyonu, yeni altyazı kaynakları, performans ve HDFilmIzle

Kullanıcı altyazı senkronizasyonunun farklı film ve dizilerde (özellikle Nuvio'nun ±60 sn manuel gecikme sınırını aşan Paris, Texas gibi örneklerde) geliştirilmesini, mevcut HTTP altyazılar ve manuel ayarın korunmasını, mümkünse altyazı/video kaynaklarının artırılmasını ve genel performans iyileştirmesi istedi. Ölçümler bu bilgisayarda canlı Node, QuickJS WASM (`npm run check`) ve yerel `.cache/mpv182/mpv.exe` ile yapıldı.

- **Paris, Texas (1984) ve kayık altyazı teşhisi:**
  - YIFY (8698 sn), HDRezka (8756 sn) ve 4K Criterion/StudioCanal (8806 sn) sürümleri arasında 58–108 sn fark var; Nuvio iOS `MPVPlayerBridge.swift` manuel `sub-delay` aralığı ±60 sn ile sınırlı.
  - Eski kodda 25 fps / 23.976 fps farkı (~370 sn kayma) ve bölünmüş CD1/CD2 altyazılar ayıklanmıyordu; HLS akışlarında `durationSource === 'tmdb'` olduğu için yarım dosya filtresi çalışmıyordu; kesik dosya adı (`Paris,.Texas.1984.1080p....mp4`) tüm 1080p BluRay altyazılara yanlışlıkla 95 "Tam sürüm" puanı veriyordu.
- **Altyazı senkronizasyon motoru (`src/subtitle-sync.cjs`, `src/core.cjs`, `src/subtitles.cjs`, `src/media/containers.cjs`, `src/media/probe.cjs`, `src/media/hls.cjs`, `src/providers/vixsrc.cjs`):**
  - Saf JS (QuickJS uyumlu): SRT/VTT ayrıştırıcı, baş/son reklam-çevirmen satırı temizliği, bölünmüş CD1/CD2/Part1 tespiti (`isSplitSubtitle`; film adında `Part` geçiyorsa ör. Dune Part 2 korunur), FPS okuma (`parseSubtitleFps`).
  - MP4 (`mdhd` + `stts`) ve MKV (`DefaultDuration`) ek ağ isteği açmadan gerçek video FPS'ini okur; `scoreSubtitle` FPS uyumu (+4) / 25↔23.976 uyumsuzluğu (-22) uygular ve kesik dosya adında yanlış 95 puanını engeller.
  - Referans zaman çizelgesi: kaynakla eşlenmiş EN altyazı (HDRezka, VixSrc tek-VTT EN yedeği, Purstream, vb.), ≥95 puanlı EN altyazı veya HLS tek-VTT altyazı izi (`hlsSubtitleUrls`, FORCED hariç).
  - İki işaretçili + Poisson yoğunluk düzeltmeli (`inlierLift >= 0.26`, `tightLift >= 0.19`) afin (±600 sn kayma + 23.976/24/25/29.97 FPS) + parçalı kesit hizalama + Q0–Q3 çeyrek sürüklenme denetimi. İlgisiz yapımlar (ör. Breaking Bad S1E1 ↔ Stranger Things S1E1) yanlış pozitif üretmeden reddedilir.
  - Zaten senkron olan HTTP Türkçe altyazı 98 puanla en üste çıkarılır (`Senkron doğrulandı`, gereksiz sentetik iz üretilmez). Tüm HTTP Türkçe altyazılar kayıksa MPV için yeniden zamanlanmış tek bir `memory://<utf8-srt>` (`Türkçe · SENKRON`, 180 KB tavanlı) izi 99 puanla en üste eklenir; 4 orijinal HTTP Türkçe altyazı indirme ve manuel ayar için altına korunur (`selectSubtitles` sentetik izi 4 HTTP kotasından düşmez).
  - MPV `memory://` protokolü yerel `mpv.exe` ile 169 KB Türkçe UTF-8 SRT gövdesiyle doğrulandı; Nuvio kaynak kodu (`PluginRuntime.kt`, `MPVPlayerBridge.swift`, `DownloadSubtitles.kt`, `PlayerStartupSubtitles.kt`) incelendi (indirme yalnızca `http/https` alır, `memory://` indirmeyi bozmaz).
  - `autoSyncSubtitles` ayarı (varsayılan açık) eklendi.
  - Canlı Node sonuçları (`test-e2e-sync.cjs`): Paris, Texas VixSrc (`+16,2 sn` / `-28,0 sn + FPS`), Paris, Texas Purstream (`+22,5 sn + FPS`), The Godfather HDRezka (`-3,7 sn`) otomatik `memory://` SENKRON + 4 HTTP izi üretti; Paris, Texas HDRezka (`Tigole 23.976`), Inception, Breaking Bad S1E1 ve Stranger Things S1E1 mevcut senkron HTTP izini `Senkron doğrulandı` ile üste taşıdı.
- **Yeni altyazı kaynakları (`src/subtitle-discovery.cjs`):**
  - **SubSense** (`subsense.nepiraw.com`, yalnız TR): `SubtitleCat` (makine çeviri), `Xray` ve MicroDVD `.sub` ayıklanır; UTF-8 YTS-Subs vekil SRT'leri ve ek OpenSubtitles kayıtları gelir.
  - **Gestdown / Addic7ed** (`api.gestdown.info`, yalnız dizi): `Number(show.tmdbId) === target.tmdbId` ile sıkı bağlanır; geçerli UTF-8 TR ve sürüm etiketli EN referans altyazılar sağlar (Windows-1254 olanlar mevcut sıkı UTF-8 denetiminde zaten elenir).
- **Genel performans iyileştirmeleri:**
  - `src/http.cjs`: yönlendirme adımında tek `new URL` ayrıştırması, boş başlık/gövdede hızlı `denialKey`.
  - `src/util.cjs`: `normalizeTitle` için 512 girdilik önbellek.
  - `src/subtitles.cjs`: `TextDecoder('utf-8', { fatal: true })` + hızlı hex fallback, ayrıştırılmış gövde önbelleği (`fetchSubtitlePayload`), tekilleştirilmiş sıralama, 3'lü gövde doğrulama grubu (arama geneli 4/1 havuzu korunur).
  - `src/media/probe.cjs`: MP4 metadata okuması dosya sonuna ulaştıysa OpenSubtitles hash için ikinci tail Range isteği atlanır.
  - `src/core.cjs`: `loadSeasonEp` ve `loadTranslated` önbelleğe alındı; `sourceJobs` paralelliği 4 → 5; `Internet Archive` 11 sn kapsama alındı (`archive.cjs` `loadDoc` paralelliği 2 → 3, zaman aşımı 6500 → 4500 ms).
  - `dizibal.cjs`, `dizibox.cjs`, `kultfilmler.cjs`, `purstream.cjs`, `fztvseries.cjs`, `fzmovies.cjs`, `moviesdrive.cjs`: `timeout_or_network` veya devre kesici durumunda alternatif sorgu/slug yeniden denemeleri erken kesilir.
  - Canlı A/B ölçümü (`profile-perf-live.cjs`): `stranger-things-s1e1 [main]` 12,0 sn → 4,5 sn (-%62,5), `stranger-things-s1e1 [fastOnline]` 5,3 sn → 3,5 sn (-%33,6), `inception/matrix [fastOnline]` 4,5 sn → 3,5 sn (-%22), `matrix [main]` Archive 9,3 sn → 1,96 sn (-%79).
- **Yeni online film sağlayıcısı: HDFilmIzle (`src/providers/hdfilmizle.cjs`):**
  - `hdfilmizle.biz` açık JSON arama (`/ara?q=`), izleme sayfası (`window.__*` dublaj/altyazı kaynak listesi) ve `/go` → `vidmoly.biz` HLS (`master.m3u8`).
  - Çift kimlik denetimi: aramada ad + tam yıl, VidMoly `<title>` içinde tam IMDb kimliği (`tt... === target.imdbId`) ve varsa yıl. Yanlış kurgu/IMDb (ör. `Kill Bill: The Whole Bloody Affair` sayfasında `tt0266697` Kill Bill Vol 1) otomatik reddedilir.
  - `fastOnline`, `online` ve `all` taramalarına eklendi (`hdfilmizleEnabled`, varsayılan açık). Dublaj `claimedAudioLanguages:['tr']`, altyazılı sekme `burnedSubtitleLanguage:'tr'`, `burnedSubtitleBasis:'site-label'`.
  - Canlı Node (6 film): Inception (4 akış, 480p–720p, TR dublaj + altyazı, 2,9 sn), Interstellar (4 akış, 480p–900p, 2,0 sn), Casino (2 akış, 480p–1080p, sunucu 0 atlanıp 1'den VidMoly, 2,1 sn), Spider-Man: Across the Spider-Verse (4 akış, 480p–1080p, 1,6 sn), Kill Bill: The Whole Bloody Affair (IMDb çelişkisinden 0, 0,6 sn).
- **Testler:** 419/419 (`npm run check`, 16 yeni birim + QuickJS WASM testi dahil: `tests/subtitle-sync.test.cjs`, `tests/hdfilmizle.test.cjs`, `tests/quickjs.test.mjs`). ABI değişmedi.
- **Yapılmayanlar:** Fiziksel telefon (iOS/Android), cihazda `memory://` altyazı oynatımı, tam film/bölüm oynatımı ve tam indirme testi yapılmadı.

## 2.0.7 — 28 Kasım 2026: dizi bölümü süre penceresi, iki gün sonra tam test turu, Nuvio ana dal kilidi

Kullanıcı son testten iki gün sonra ayrıntılı test ve düzeltme istedi. Ölçümler bu bilgisayarda canlı Node, `test-coverage-live.mjs` ve `phone-sim.cjs` (iOS kuralı `IOS=1`, 60 sn) ile yapıldı. `phone-sim` elle kurulmuş TMDB sabitleri kullanır; kapsam aracı `validation/titles.json` sabitlerini kullanır.

- **Bulgu (hata):** Goojara Breaking Bad S1E1 doğru dosyayı reddediyordu.
  - TV hedefinde `runtimeMinutes = episode_run_time[0]`, yani dizi geneli değerdir. Sim sabitinde bu değer 47, sezon sabitinde bölüm 58 dk. Gerçek TMDB değeri bu turda okunmadı.
  - Sıkı ±%10 pencere (`durationTolerance:0.1`) bu yüzden uzun pilotu atıyordu.
  - A/B (yalnız `probe.cjs` HEAD ile değiştirilerek, sim): HDRezka Breaking Bad S1E1 eski probe ile 0, yeni probe ile 4 satır.
- **Uygulama:**
  - `probe.cjs`: sıkı pencere film için veya `identity.runtimeBasis === 'episode'` olan dizi bölümü için. Diğer dizi adayları geniş pencereyi (0,7–1,35) alır.
  - `goojara.cjs`: `scanGoojara(http,target,{loadSeason})`. TV'de sezon isteği taramanın başında başlar, sonda beklenir. Bölüm süresi geçerliyse kimliğe `runtimeMinutes` ve `runtimeBasis:'episode'` konur; hata veya eksikte dizi geneli değer ve geniş pencere kalır.
  - `core.cjs`: Goojara işi aynı 12 sn kapsamla `resolveSeasonEpisode` verir.
  - `moviesdrive.cjs`: 2+ sezonda okunan bölüm süresine `runtimeBasis:'episode'` eklendi (davranış sıkı kalır).
  - `archive.cjs` (zayıf bağlamalar) ve `waploaded.cjs`: adaya `strictShowRuntime:true`; probe bunlarda dizi geneli süreyle de sıkı pencereyi uygular (2.0.6 davranışı).
  - `resolveSeasonEpisode` istenen bölümün kendi `runtime` değerini döndürüyor (okundu).
  - Testler:
    - Goojara: bölüm süresi 33 → sıkı kabul, 26 → ret, sezon hatası → geniş, 40 dk dosya geniş pencerede de ret, filmde sezon çağrılmaz.
    - FzTvSeries probe: dizi geneli 43 dk, 54 dk dosya kabul; bölüm tabanlıda ret; filmde ret; `strictShowRuntime` ile ret, 45 dk kabul.
    - Archive takma ad ve Waploaded adaylarında bayrak var; Waploaded'da 1 dk değerle 60 sn dosya kabul.
- **Yalnız geniş pencereyle kabul edilenler:**
  - Kapsam aracı bir probe sarmalayıcısıyla çalıştırıldı. Sarmalayıcı, süresi 0,9–1,1 dışında kalıp yine kabul edilen dizi dosyalarını kaydetti.
  - 14 bölümde bu satırların hepsi HDRezka Stranger Things S5E2'dendi: 3473 sn, dizi geneli 48 dk, ×1,206.
  - DiziBak'ın ayrı online dosyası aynı süreyi verdi; ayrı kaynaktan aynı süre, dosyanın doğru bölüm olduğunu destekliyor.
  - Archive ve Waploaded için bu sayım bir şey göstermez: Waploaded 14 bölümde 0 aday verdi, Archive yalnız pinli dosya verdi. Bu yüzden iki kaynak sıkı kaldı (KARARLAR 2.0.7).
  - Kapsam aracının TMDB sabitlerinde yalnız Stranger Things S3/S5 için sezon yanıtı var; diğer bölümlerde sezon isteği 404 alır ve Goojara geniş pencereye düşer. Goojara'nın bölüm süresi yolu sim'in sezon sabitleriyle çalıştı (Breaking Bad 58, Game of Thrones 62 dk).
  - Not: `titles.json` içinde bazı `episode_run_time` değerleri dizi genelidir (Stranger Things 48), bazıları bölümün kendisidir (Breaking Bad 58).
- **Film kapsamı (`.cache/coverage-207-movie*.json`):**
  - 23/23 filmde doğrulanmış indirilebilir dosya, Türkçe altyazılı küçük dosya ve Türkçe online var. 4 filmde 3840 genişlik var.
  - Dosya sayıları 2–14 (Eye 2008 ve No Way Home 2, Fury 14).
  - Kaynak dağılımı: Archive 77, HDRezka 60, MoviesDrive 12, 4KHDHub HubCloud 11 / Pixeldrain 10, Goojara 11, JetFilmizle 7, SonAnime 6.
- **Dizi kapsamı (`.cache/coverage-207-tv*.json`):**
  - 14 bölümün 13'ünde dosya var, 12'sinde Türkçe altyazılı küçük dosya, 14'ünde Türkçe online.
  - Stranger Things S5E2 7 dosya ve S1E2 7. S1E1 5 dosya (2.0.6 raporunda 7; FzTvSeries ve Goojara eksik). S3E1 5 (6; FzTvSeries eksik).
  - Fleabag S1E1 8, S1E2 7, S2E1 1 (HDRezka'nın 4 adayından 3'ü `video_unavailable`).
  - Severance 6 (7; FzTvSeries eksik, Türkçe yine yalnız 4KHDHub MKV gömülü izinde). Shameless 0 (1; tek kaynağı FzTvSeries).
  - Game of Thrones 8, Death Note 4.
  - Breaking Bad 6 (2.0.6 raporunda 3; HDRezka 1 → 4). Bu artış sunucu değişkenliği: `titles.json` değeri 58 dk, yani bölümün kendisi, ve sarmalayıcı Breaking Bad'de yalnız-geniş satır kaydetmedi. Düzeltmenin kanıtı sim A/B'si ve Stranger Things S5E2'dir.
- **iOS kurallı sim matrisi (31 senaryo, son kodla, sırayla):**
  - Ana liste: Inception 8, Matrix 5 (ilk koşu ağ kopukluğunda 0 ve `NATIVE-SETTLED` 67 sn; tekrar 19,8 sn), Breaking Bad 3, Stranger Things S1E1 10, Severance 5, Your Name 6, Game of Thrones 6, Death Note 0 (beklenen; anime ayrı listede).
  - Hızlı İzle: Inception 6, Breaking Bad 3, Stranger Things S5E1 3.
  - Goojara: Inception, Breaking Bad S1E1 (480p, 0,36 GB, TR/EN altyazı, 16,8 sn), Game of Thrones, Dune ve Stranger Things birer satır. Breaking Bad bu turun ilk koşusunda 60 sn asılan bir video düğümüne düşmüştü.
  - HDRezka: Stranger Things, Inception, Breaking Bad ve Game of Thrones 4'er satır.
  - CizgiMax: Gravity Falls 1 (Drive), Adventure Time 0.
  - Anime listesi: Frieren 9, Death Note 4, Solo Leveling 8, JJK 8, Your Name 3 satır.
  - Ek anime: 0 (SeiCode bu sezonları barındırmıyor).
  - Ağ kopukluğu dışında hiçbir senaryoda `NATIVE-SETTLED` 26 sn'yi geçmedi (en uzun Goojara Game of Thrones 25,5 sn).
- **SeiCode 1. sezon 0:** Detay yanıtı yalnız sitedeki sezonları listeliyor: Solo Leveling yalnız 2. sezon (13 bölüm, tau-video 3 MP4), Jujutsu Kaisen yalnız 3. sezon. Frieren ve Death Note aramada çıkmıyor. Kod hatası değil.
- **Ağ kopuklukları:** Test sırasında bu bilgisayarın bağlantısı birkaç kez koptu, her seferinde art arda 2–4 vaka etkilendi. Tanıda yalnız TMDB 200, diğer alanlar `timeout_or_network` göründü. Etkilenen vakalar yeniden çalıştırıldı ve yukarıdaki sayılar tekrarlardır.
- **Dış durumlar (kod değişmedi):** FzMovies/FzTvSeries CDN'i açılmadı. Goojara düğüm dönüşü bazen ölü düğüme düşüyor. PlayIMDb 403, CizgiMax akış API'si 502, tau-video 429. AltyazıDB 502 ve stremio.homes zaman aşımı görüldü, altyazılar diğer kaynaklardan geldi. Fury'de JetFilmizle bir kez 0 verdi, tekrarında 1.
- **Nuvio upstream:**
  - `verify:upstream` ana dalda (`8f19c9d` → `6a4c781`) 6 izlenen dosyada fark buldu; sürüm hâlâ 1.0.1.
  - Farkların tamamı okundu: Usenet kaynak grubu, profil önyüklemesi, iOS MPV `vulkan-disable-interop` kaldırıldı. Android'de AutoSync için ses tabanlı yedek, gece modu ve Usenet başlangıç ölçümü eklendi. Ayrıntı UYUMLULUK 2.0.7.
  - Kilit yalnız bildirilen 6 dosya değişmişse güncelleyen betikle taşındı. Sonra drift 0 ve 17/17 ABI denetimi geçti.
- **Testler:** 403/403 (`npm run check`). ABI değişmedi.
- **Yapılmayanlar:** Fiziksel telefon, cihazda online oynatma, tam bölüm/film oynatımı ve indirme testi yapılmadı. Goojara ve HDRezka'nın yeni kabul edilen dizi dosyaları baştan sona izlenmedi.

## 2.0.6 — 26 Kasım 2026: dizi dosya kapsamı (HDRezka uzun sayfa, animasyon), MoviesDrive new5, JetFilmizle altyazılı orijinal ses

İkinci geliştirme turu: dizilerde indirilebilir kaynak boşlukları, Türkçe dublajlı/altyazılı film dosyaları ve altyazı kaynakları. Ölçümler bu bilgisayarda canlı Node ve `phone-sim.cjs` (iOS kuralı `IOS=1`, 60 sn) ile, elle kurulmuş TMDB sabitleriyle yapıldı.

- **HDRezka (bağımsız lane):**
  - **Bulgu:** Uzun dizi sayfaları 300 KB sınırını aşıyordu ve sayfa hiç okunmuyordu: Stranger Things ~319 KB, The Simpsons ~737 KB. 2.0.5'te Stranger Things S1E1'de HDRezka satırı yoktu.
  - **Uygulama:** `hdrezka.cjs` sayfa okuması `PAGE_MAX_CHARS` 1 000 000 (taşıma katmanının kendi tavanı); arama 200 000, `get_cdn_series` 300 000 karakter kaldı. `pageKinds(target)`: dizide `/series/` ve `/cartoons/`; filmde `/films/`, `/cartoons/` ve `/animation/`. Anime dizisi (`/animation/` + tv) alınmaz: sezon gruplaması TMDB'den sık ayrılır ve S/B tahmini başka bölüm seçmemeli. `origtitle` "Romaji / English" biçimindeyse her parça ayrı ad olarak tam eşleşir (alt dize eşleşmesi yok); IMDb, yıl ve tam bölüm listesi yine bağlar.
  - **Ölçüm (canlı Node, `rezka-scan.cjs`):** Stranger Things, Grey's Anatomy, Supernatural, Friends, Severance, Futurama, The Simpsons Movie, Shrek ve Spirited Away (Japonca özgün adla da) için 4'er MP4 adayı. One Piece S1E1 beklendiği gibi 0 (anime dizisi).
  - **Tasarım gereği 0:** Shameless yalnız RU/UA/GE dublaj; Rick and Morty ve The Simpsons dizisinde "Оригинал" premium; Your Name'de özgün ses izi yok.
  - **iOS kurallı simülasyon:** Stranger Things S1E1 HDRezka lane 4 satır (240p–720p, Ses: EN, TR/EN altyazı), 6,5 sn; `NATIVE-SETTLED` 6,7 sn.
- **Dizi kapsam raporu (`test-coverage-live.mjs`, tv, `.cache/coverage-206-tv.json`):** Stranger Things S1E1 7 dosya (MoviesDrive 1, FzTvSeries 1, Goojara 1, HDRezka 4; hepsinde TR altyazı), S3E1 6 dosya, Severance 7 (4KHDHub 2 MKV'de gömülü TR izi; HDRezka 4 ve FzTvSeries'te dış TR altyazı yok), 2.0.5 raporunda Stranger Things S1E1 3 dosyaydı (HDRezka 0), Shameless 1 (FzTvSeries 360p), Breaking Bad 3 (Archive 2, HDRezka 1).
- **MoviesDrive:**
  - Yayıncı alan adı new4 → new5. new4 çıplak `/search.php` isteğini sorguyu düşürerek new5'e 302 ile gönderiyordu; mevcut tek yeniden gönderim bunu karşılıyordu ama her aramada 2 istek fazlaydı. `ORIGIN` artık `new5.moviesdrive.cyou`.
  - Tasarım gereği 0: Breaking Bad ve Game of Thrones çok sezonlu paket sayfası, IMDb kimliği yok. Severance, Fleabag ve Shameless sitede yok.
- **4KHDHub dizi:** Shameless sitede yok. Breaking Bad ve Stranger Things S1E1 bağlaması TMDB afiş eşleşmesi ister; kapsam aracı görsel uç noktası sunmadığı ve iki sabitte `poster_path` olmadığı için araçta 0. Yayından sonra elle denendi (`hdhub-tv-chain.cjs`, sayfanın kendi afişi `posterPath` olarak verildi, 8 sn kapsam): Breaking Bad S1E1 bağlandı, 4 aday 3,9 sn; probe'da Pixeldrain 1080p MKV 2,41 GB (1920×1080, 3487 sn) geçti, 3 HubCloud adayı bu bilgisayardan null. Üretimde TMDB afiş bağlaması cihazda doğrulanmadı.
- **JetFilmizle altyazılı orijinal ses (yeni satır ailesi):**
  - **Bulgu:** Film sayfasında `dublaj` dışında `altyazili` ("Türkçe Altyazılı Orijinal Ses") sekmesi var. Bu sekmenin Gold düğmesi aynı oynatıcıyı açar; go kimliği dil ekli (`<rakam>-en`). Oynatıcıda ve worker bilgisinde altyazı izi yok; Türkçe altyazı büyük olasılıkla görüntüye işlenmiş, doğrulanmadı (bu bilgisayarda ffmpeg yok, ikili kurulmadı).
  - **Örneklem:** Ana sayfadaki 24 filmde dublaj Gold 11, altyazılı sekme 20, altyazılı Gold 7; altyazılı Gold'u olan 7 filmin hepsinde dublaj Gold da vardı. Sonraki 30 kartlık örnekte altyazılı Gold'lu 7 filmin hepsinde dublaj Gold da vardı.
  - **Uygulama:** `goldIndexes(html,type)` sekme başına en çok 2 Gold düğmesi (ikincisi yalnız yeniden deneme). `goPlayer(html,type)`: dublaj kimliği yalnız rakam; altyazılı kimlik `\d{1,12}(?:-[a-z]{2})?`. İki sekme paralel çözülür. Altyazılı satır: `claimedAudioLanguages:[originalLanguage]`, `burnedSubtitleLanguage:'tr'`, `burnedSubtitleBasis:'site-label'` (DiziBox deseni; kart "Sitede Türkçe altyazılı olarak etiketlenmiş" der, gömülü TR sayılmaz). Aynı worker dosyası iki sekmede çıkarsa yalnız dublaj satırı kalır. Ayar anahtarı aynı (`jetfilmizleEnabled`), etiket "Türkçe dublajlı ve altyazılı".
  - **Canlı (`jet-scan.cjs`, 10 sn kapsam):** The Matrix 2 satır, 5,0 sn: dublaj 360p 0,51 GB ve altyazılı 1080p 1920×800 3,12 GB, ses izi `eng` ölçüldü. Shadow's Edge (2025) ve The Mummy (2026): dublaj 360p + altyazılı 360p; iki dosyada da ses izi dili okunamadı (yalnız sitenin iddiası). Night Patrol (2025): altyazılı Gold var, Range 206 geçen dosya yok, yalnız dublaj. Inception ve Fury: yalnız dublaj. Yayından sonra gecikme ölçüldü (yalnız tarama, ikişer koşu): The Mummy altyazılı sekme kapalı 2,3/3,6 sn, açık 3,5/4,2 sn; Night Patrol kapalı 3,6/4,8 sn, açık 5,6/6,4 sn. Dublaj satırı hiçbir koşuda düşmedi.
  - Diğer: Interstellar dublaj sekmesinde Gold yok (Apollo, TRPlay, Moly); Dune (2021) sitede yok; Vip `/api/stream` yalnız HLS (`mp4Sources` 0). Ana sayfa bu bilgisayarda Node fetch ile boş gövde döndü (curl 200); sağlayıcı ana sayfayı kullanmaz.
- **`http.cjs` 401/403/404/410 reddi POST gövdesine göre:** Ret anahtarı yöntem, adres ve başlıklardı; aynı adrese farklı gövdeyle giden POST da reddedilmiş sayılıyordu (JetFilmizle'de bir Gold düğmesinin 404'ü ikinci düğmeyi engellerdi). Anahtara metin gövdesi eklendi. Diğer POST kullanan sağlayıcılar incelendi: HDRezka adresine zaman damgası ekler, AniMom en çok 2 başlık, Goojara ve Waploaded sabit adım; döngü sınırsızlaşmadı.
- **`core.cjs` birleştirme:** Aynı dosya iki kaynaktan gelince `burnedSubtitleLanguage` ile birlikte `burnedSubtitleBasis` de taşınır (site etiketi metni kaybolmaz).
- **Altyazı:** Severance S1E1 için AltyazıDB, OpenSubtitles v3 ve stremio.homes TR'de Türkçe dış altyazı 0 (Türkçe yalnız 4KHDHub MKV'lerinin gömülü izinde). Wyzie artık anahtar istiyor (`sub.wyzie.ru` → 301 `sub.wyzie.io` → 401); eklenmedi. subtitlecat makine çevirisi; eklenmedi. Waploaded yalnız yeni listelemeleri kapsar.
- **Ana liste iOS kurallı simülasyon (The Matrix, 4 koşu, sırayla):** 9, 10, 8 ve 10 satır; mantıksal dönüş 22,8 / 19,2 / 9,5 / 24,1 sn. İlk koşuda 4KHDHub/HubCloud tarafındaki bir `workers.dev` isteği 60 sn başlık vermedi; `NATIVE-SETTLED` 64 sn oldu ve iOS kuralına göre Nuvio bütün satırları düşürürdü. Asılan alan JetFilmizle'nin worker alanı değildi (yalnız eşitlik sonucu karşılaştırıldı; alan adı kaydedilmedi). Diğer üç koşu 60 sn içinde bitti. Üçüncü koşuda JetFilmizle satırı yoktu; nedeni incelenmedi. Yeni JetFilmizle zinciri o koşularda 60 sn sınırına yaklaşmadı.
- **Yayın:** `6ec9cb5`: Test ve paket `45883477156` (ubuntu+windows) başarılı, Pages `45883477139` başarılı; 10 public dosya HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Testler:** 401/401 (`npm run check`). Yeni: HDRezka uzun sayfa ve `/cartoons/`–`/animation/` testleri; JetFilmizle altyazılı sekme (site etiketi, ikinci Gold'a geçiş, iki sekmede aynı dosya, kapatma, kimlik eki); `download-stability` POST gövdesine göre ret. MoviesDrive testleri new5. ABI değişmedi.
- **Yapılmayanlar:** Fiziksel telefon, cihazda online oynatma, tam film/bölüm oynatımı ve indirme testi yapılmadı. Altyazılı JetFilmizle dosyasındaki Türkçe altyazının görüntüde olduğu görülmedi.

## 2.0.5 sonrası son test turu — 26 Kasım 2026 (eklenti kodu ve sürüm değişmedi)

- **Kapsam ve yöntem:** CHANGELOG 2.0.0–2.0.5 maddeleri. `src/` üzerinden `phone-sim.cjs` (iOS kuralı `IOS=1`, 60 sn) ve canlı Node betikleri, sırayla ve tek başlıkla çalıştırıldı. TMDB yanıtları elle kurulmuş sabitlerdi; yayımlanan paket ve gerçek TMDB yanıtı kullanılmadı. Simülasyona Türkçe başlık sabiti eklendi (`SIM_TR`). İlk koşudaki DiziBal 0 sonucu, simülasyonun sahte anahtarıyla `/translations` isteğinin 401 dönmesiydi.
- **CizgiMax (bağımsız lane):**
  - Gravity Falls S1E1: 2 satır (İndirilebilir 1080p MP4 0,47 GB ve Online 720p İndirilemez), 7,2 sn.
  - Gravity Falls S1E1 akışı: 121 parça, ENDLIST. İlk, orta ve son parça Referer'lı ve Referer'sız, mpv/AVPlayer UA ile 206 MPEG-TS döndü. HTTP düzeyinde oynatılabilir; cihazda oynatılmadı.
  - Gravity Falls S1E1 ana listesi ilk istekte 7,3 sn (soğuk), sonra ~0,4 sn. Önceki soğuk örnek 3,6 sn.
  - Scooby-Doo MI S1E1: Drive 1080p satırı geldi (8,4 sn); akış 502.
  - Adventure Time S1E1: 0 satır (Drive `.ts`, akış 502).
  - 16:53–16:56 UTC arası akış: Gravity Falls S1E2, We Bare Bears S1E3, Adventure Time S1E1 ve Scooby-Doo S1E1 tekrarlarda ~1,2 sn'de 502. Yalnız önceden hazırlanmış Gravity Falls S1E1 200. Site tarafı.
  - Kullanıcının "Gravity Falls'ta satır gelmedi" bildirimi açıklanmadı: Drive satırı akıştan bağımsız geliyor.
- **Hızlı İzle:**
  - Inception: 6 satır (KultFilmler 1080p ve 720p, HDFilmDelisi, Purstream, DiziBal 720p TR/EN ses, FilmEkseni), 6,2 sn.
  - Stranger Things S5E1: 3 satır, DiziBox 1080p dahil, 3,9 sn.
  - Breaking Bad S1E1: 3 satır (Purstream, DiziBal, DiziBox 1080p), 9,0 sn. Eski bölüm adresi `-hd-1-izle` biçimine 301 ile gidiyor; yönlendirme izlendi.
  - Adventure Time S1E1: DiziBox'ta yok. Site bilinmeyen adrese 143 B'lık "Böyle bir sayfa yok" sayfası (200/206) veriyor; başlık denetimi eliyor. 0 satır, 2,1 sn.
  - Grey's Anatomy S20E1 (canlı Node): düz ve kıvrık kesme işareti aynı `greys-anatomy` adresine gidiyor; 1080p satır geldi. Bir denemede site Range'siz 200 verdi ve satır çıkmadı (2.0.0'da kayıtlı davranış). Sonraki iki denemede satır geldi.
  - **DiziBox yavaş pencere (~16:58–17:07 UTC):**
    - Önbellekte olmayan adresler 17–50 sn'de döndü: 301 33–38 sn, 404 46–50 sn, arama 40 sn'de 520.
    - O sırada Breaking Bad S1E1 Hızlı İzle mantıksal olarak 4,6 sn'de bitti, ama native istek 41,9 sn sürdü (`NATIVE-SETTLED` 42 sn). iOS kuralına göre bütün Hızlı İzle satırları bu kadar gecikir.
    - 17:11 UTC'de aynı adresler 0,3–0,5 sn'de döndü. Önceki oturum kayıtlarında başka yavaş DiziBox penceresi yok. Kod değişmedi (KARARLAR).
- **Ana liste:**
  - Inception: 8 satır (7 İndirilebilir 360p–2160p ve VixSrc), 21,9 sn.
  - Breaking Bad S1E1: 3 satır (Archive 480p ve 720p, VixSrc), 6,9 sn. 20 Kasım koşusuyla aynı satırlar.
  - FzTvSeries CDN'ine bu bilgisayardan bağlanılamadı; PlayIMDb dosyası 403. 20 Kasım koşusunda da bu iki kaynaktan satır yoktu.
- **RareFilmm (canlı Node):**
  - RATZ (2000): 3 satır (206, ftyp).
  - THE MOST (1962): bu kez 0. ok.ru embed'i anonim VK giriş yönlendirmesine gitti; form gönderilmez, kaynak boş döner.
  - THE YELLOW CANARY: 0, önceki gibi.
- **Testler:** 397/397 (`npm run check`). Eklenti kodu değişmedi; yayın yok.
- **Yapılmayanlar:** Fiziksel telefon, cihazda online oynatma, tam bölüm oynatımı ve indirme testi yapılmadı.

## 2.0.5 — 26 Kasım 2026: Nuvio 1.0.1 incelemesi, kilit ve yenile önerisi

- **Uygulama:** Yalnız `core.cjs` `cizgimaxOnlineEnabled` açıklaması: "satır gelmezse kaynak listesinin başındaki yenile düğmesine basın (Nuvio sonuç bulan aramayı bir süre saklar…)". Site, AYARLAR, SORUN_GIDERME aynı. Eklenti davranışı değişmedi.
- **Nuvio 1.0.1 (etiket `3cfc311`, 21 Kasım) okunan dosyalar** (raw.githubusercontent):
  - `StreamSearchSessions.kt`: eklenti çağrısı `launchStreamSearchTasks` içinde; `executeScraper(scraper, pluginContentId(videoId, season, episode), type, season, episode)`, `includeScraperNameInSubtitle=false`, hata metni aynı.
  - Oturum anahtarı: profil, tür, videoId, sezon, bölüm, `sourceConfiguration` (eklenti, sunucu ve tarayıcı kimlikleri ile debrid). Süren arama paylaşılır. Sonuçlu arama `COMPLETED_TTL_MS` 15 dk tutulur (`MAX_SESSIONS` 12); sonuçsuz arama silinir. `forceRefresh` eskisini iptal eder.
  - `StreamsScreen.kt` ve `ProviderFilterRow.kt` (etikette okundu): `RefreshChip` → `reloadStreams` → `StreamsRepository.reload` (`forceRefresh=true`). `load` aynı `activeRequestKey` için 0.6.5-beta'da da atlıyordu.
  - `PluginRuntime.runWhenSearchActive` (0.6.5-beta'dan beri aynı): duraklatma çağrıyı iptal eder, sürünce baştan çalıştırır. `clear()`/`cancelLoading()` duraklatır; çağıranlar izlenmedi.
- **Sürüm ile ana dal (`upstream-heads.mjs`, 26 dosya, üç commit):**
  - Etikette kilitle aynı (değişiklik yalnız ana dalda): `PluginRepository` (`jsPluginMediaType`) ve `PlayerScreenRuntimeTrackActions` (ASS stil, altyazı seçimini bekleme).
  - Etiketle ana dal arasında: `libs.versions.toml` (mpv-android-lib 0.1.12 → 0.2.1), `DownloadsRepository` (`resumePausedDownloads`), `AddonPlatform.android` (16 MB metin sınırı; eklenti `httpRequestRaw` yolu değişmedi), `MPVPlayerBridge`/`PlayerEngine.android` (altyazı stili, biçim rozeti; ağ ve HLS seçeneklerinde fark görülmedi).
  - `PlayerSubtitleMatching` 0d20af8 → 4777b31: yalnız regex sabite alındı.
  - iOS MPVKit etikette ve ana dalda `da4b7da`.
  - Android ExoPlayer `PlaybackMediaItems.android.kt`: stream türü yoksa sorgudaki `format=.m3u8` → HLS. Media3 uzantısız parça işleyişi okunmadı.
- **ABI:** Doğrulayıcının 16 regex'i ve yeni çağrı denetimi (`abi-at.mjs`) etiket ve ana dal dosyalarında 17/17 geçti.
- **Kilit:** `release` 1.0.1, `releaseCommit` `3cfc311`, `defaultHead` `8f19c9d`. 24 dosya; `StreamSearchSessions.kt` yeni. `verify:upstream`: drift yok, başarısız denetim yok. Ana dal 4777b31 → 8f19c9d ilerledi ama izlenen dosyalar aynı.
- **Testler ve yayın:** 397/397 (`npm run check`). Plugin ABI'si değişmedi. Yayın `3331704`: Test ve paket `45855931852` (ubuntu+windows) başarılı, Pages `45855931799` başarılı; 10 public dosya HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, Kotlin derlemesi, yenile düğmesinin cihazda denenmesi, online oynatma, tam oynatma ve indirme testi yapılmadı.

## 2.0.4 — 26 Kasım 2026: CizgiMax RubyVidHub online dublaj (HLS)

- **Uygulama:**
  - `cizgimax.cjs`: `driveServers` → `episodeServers` (`{drive, media}`); aynı `serversByLang` ayrıştırması ve TVEpisode denetimi. `media`: `type:'media'`, `lang:'dub'`, etiket `RubyVidHub`, `streamUrl` `/api/stream/media/?t=[A-Za-z0-9._-]{20,600}` → `ORIGIN+streamUrl+'&format=.m3u8'` (en çok 1). `mediaStream(http,url,runtime)`: TMDB süresi yoksa null; ana liste `Referer: ORIGIN/` ile (4 sn, 20 000 karakter), son adres site alanında ve `.m3u8` ile bitmeli, bütün varyantlar site alanında; ilk alt liste (4 sn, 300 000 karakter) site alanında, bitmiş, parçalar site alanında, süre `outsideRuntime` (0,7–1,35) içinde. Drive zinciri ve akış denetimi `Promise.all` ile paralel, hatalar ayrı. Satır: `headers:{Referer}`, `hlsMaster`, `filename …m3u8`, `claimedAudioLanguages:['tr']`, `identityConfidence:90`; Drive satırlarından sonra.
  - `hls.cjs`: `outsideRuntime` dışa açıldı. `probe.cjs`: `hlsMaster` önbelleği VixSrc + CizgiMax. `core.cjs`: `lightweightHls` listesine CizgiMax; tarama `online: includeHls!==false && cizgimaxOnlineEnabled!==false` alır; yeni ayar (yalnız CizgiMax sağlayıcısında), açıklamalar ve lane bilgisi güncellendi. `diagnostics.cjs`: `cizgimaxOnlineEnabled`.
  - Manifest: CizgiMax `formats: ['mp4','hls']`, açıklama "ve online izleme".
  - Testler: `cizgimax.test.cjs` 4 yeni test (olumlu satır, Referer, çağrı alanları, probe'un ek istek açmaması; 10 olumsuz akış durumu + 5 yanlış girdi + yalnız-akış bölümü; ana liste 502 iken iki Drive sunucusu açılır ve iki dosya kalır, 502 ikinci `/oynat/` isteğinden önce gelir; `createProvider({lane:'cizgimax'})` uçtan uca ve ayar/HLS kapalıyken akışa 0 istek). `quickjs.test.mjs`: paket içinde HLS satırı ve yeni ayar. `contract.test.mjs`: biçimler.
- **Canlı ölçüm (bu bilgisayar, Node):** We Bare Bears S1E3, Gravity Falls S1E1, Adventure Time S1E1 ve Scooby-Doo MI S1E1'de RubyVidHub girdisi var, filtreye uyuyor. Ana listede tek varyant ve I-FRAME satırı: We Bare Bears ve Gravity Falls 1280×720, Adventure Time 960×540. Adventure Time'ın Drive dosyası `.ts`; yalnız online satır beklenir (502 sırasındaki tam taramada görülmedi; API çalışırken simülasyonda geldi, aşağıda). Alt liste ve parça adresleri site alt alanında, uzantısız (`/api/stream/media/?p=…`). Ömür: aynı ana/alt liste ve parçalar t+2/5/10/15/25 dk açıldı. Referer ve libmpv/AVPlayer UA ile alt liste 200, parçalar GET 206 / HEAD 200. Yabancı Referer'la alt liste 200. Ana liste en az 12:15:13 UTC'ye kadar 200, 12:29/12:31 UTC'den itibaren bütün bölümlerde ~1,2 sn'de 502; site sayfaları açılıyordu.
- **FFmpeg uzantı denetimi (kaynak okuması):** FFmpeg `hls.c` `test_segment` `extension_picky` açıkken izinli uzantısı olmayan parçayı reddeder; denetim n8.0 ve geriye taşındığı n6.1.3, n7.0.3, n7.1.1, n7.1.2, n7.1.3'te var; n6.1.2, n7.0, n7.0.2, n7.1'de yok. mpv `demux_lavf.c` v0.40.0'dan beri HLS için `extension_picky=0` verir (v0.39.0'da yok). Riskli eşleşme: denetimli FFmpeg ile 0.40'tan eski mpv. Nuvio Android `io.github.abdallahmehiz:mpv-android-lib` (0.6.5-beta ve 1.0.1 sürümü 0.1.12, Maven 13 Şubat 2026; 0.2.1 14 Kasım 2026, yalnız ana dal); derleme betiği mpv ve FFmpeg'i git ana dalından alıyor (CI'de FFmpeg n7.0.2). iOS: `MPVKit` alt modülü (NuvioMedia/MPVKit; 0.6.5-beta `bfeb6fc`, 1.0.1 `da4b7da`) `Libmpv` ikilisini `0.41.0-n8.1.2-nuvio.5` (1.0.1'de `…-long-form-video.2`) etiketli derlemeden alıyor. Nuvio oynatıcıları `extension_picky` vermiyor. Kaynak düzeyinde iki platformda da mpv ≥0.40; ikili derlemeler ve cihaz doğrulanmadı.
- **iOS kurallı simülasyon (502 sırasında):** Gravity Falls S1E1 8,6 sn ve Scooby-Doo S1E1 5,4 sn; Drive satırları değişmedi, online satır yok. Fiziksel iPhone dönüş süresi garantisi değildir.
- **Akış API'si geri geldi (12:49 UTC, `cmx-uptime.cjs`).** Yayımlanan `mediaStream` canlı (`cmx-live.cjs`, Node):
  - We Bare Bears S1E3 OK 0,87 sn (ana 416 ms, alt 381 ms, 1280×720; Drive 0).
  - Gravity Falls S1E1: önce ana liste 4 sn'de zaman aşımı, ikinci denemede OK 0,86 sn.
  - Adventure Time S1E1: iki kez 4 sn zaman aşımı, sonra 200 (420 ms). Adventure Time S1E2 ilk istek 502 (3,86 sn).
  - Yorum: bölümün ilk isteği yavaş/502, sonra hızlı 200 (sunucu tarafında hazırlama olabilir). 4 sn sınırı korunuyor: soğuk yanıtlar ~4 sn'de 502 geldiği için uzun beklemek satır üretmiyor, lane'i geciktiriyor. Ayar açıklamasına "satır gelmezse kaynak ekranını yeniden açın" eklendi (2.0.4 yayımlanmadan, sürüm artışı yok).
- **iOS kurallı simülasyon, yayımlanan paket (API çalışırken):** Gravity Falls S1E1 7,1 sn, 2 satır (İndirilebilir 1080p MP4 0,47 GB + Online 720p İndirilemez, TMDB süresi 1380 sn). Adventure Time S1E1 4,4 sn, 1 satır (Online 540p İndirilemez, TR/EN altyazı eşleşti). İlk Gravity Falls koşusu (12:52, soğuk) yalnız Drive satırı verdi; ana liste 5,5 sn'de 502.
- **Upstream:** `verify:upstream` Nuvio 1.0.1 (21 Kasım), 9 dosyada drift, 16 ABI denetimi geçti. İncelenen: `jsPluginMediaType` yalnız `series` bildiren tarayıcılar; DownloadsRepository altyazı istek ekleri ve duraklatılmış indirmelerin sürdürülmesi; iOS indirme klasörü yedekten hariç; mpv-android 0.2.1; ASS altyazı stili. StreamsRepository'deki eklenti çağrısı başka dosyaya taşındı, o dosya incelenmedi. Kilit güncellenmedi. (2.0.5 düzeltmesi: bu karşılaştırma ana daldaydı; jsPluginMediaType, duraklatılmış indirmelerin sürdürülmesi, mpv-android 0.2.1 ve ASS stil anahtarı 1.0.1 sürümünde yok. İnceleme ve kilit 2.0.5 bölümünde.)
- **Testler ve yayın:** 397/397 (`npm run check`). ABI değişmedi. Yayın `ebd9b22`: Test ve paket `45824418450` (ubuntu+windows) başarılı, Pages `45824418430` başarılı; 10 public dosya HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Altyazı kaynakları turu (kod değişmedi):** YIFY 1/403 Türkçe ve ZIP; SubSource 401; SubDL ve turkcealtyazi doğrulama sayfası; Podnapisi/planetdp bu ağdan bağlantı yok; Gestdown anahtarsız düz SRT, TMDB kimlikli, ama 8 dizide S1E1 Türkçe 0–2 (5 dosyanın 1'i Windows-1254) ve mevcut servisler aynı bölümlerde 3–34 Türkçe veriyor. Eklenmedi. AltyazıDB indirmeleri yeniden 200/UTF-8. Ayrıntı KAYNAK_ARASTIRMASI.
- **Yapılmayanlar:** Fiziksel telefon, Referer'lı HLS'nin cihazda oynatımı, tam bölüm oynatımı ve indirme testi yapılmadı.

## 2.0.3 — 26 Kasım 2026: CizgiMax dolgulu MP4 düzeni

- **Uygulama:**
  - `containers.cjs`: `mp4VideoBrand` (mp4Info'daki marka denetimi ayrıldı, davranış aynı). `mp4PaddedHead(bytes,total)` yalnız `ftyp` + tamamlanmış dolgular + bitmemiş `free/skip/wide` ve `last.end < total-8` ise true. `mp4LeadingBoxes(bytes)` aralığın başındaki tamamlanmış `free/skip/wide/mdat` kutularını (en çok 4) `moov`'a kadar atlar; `moov` yoksa 0.
  - `probe.cjs`: `candidate.followMp4Boxes === true` ise dolgulu baş `{container:'mp4'}` sayılır. Metadata aşaması döngü oldu: bayraksız 1 atlama (eski davranış), bayraklı 2 atlama; her atlamada `sameFile`. Sonraki adres `mp4MetadataOffset(chunk, kalan)`. Dolgulu başta piksel ve süre yoksa null.
  - `cizgimax.cjs`: satırlara `followMp4Boxes:true`.
  - Testler: `download-expansion.test.cjs`'e iki test (bayraklı tam Range dizisi; bayraksız tek Range ve null; moov'suz ve yalnız ses izli dosya null; `mp4PaddedHead` sınırları). `cizgimax.test.cjs` satır bayrağı.
- **Ölçüm (iOS kurallı):** Gravity Falls S1E1 1080p 0,47 GB, 1294 sn, 7,2 sn (Range: 0, 732789, 466658479, son 64 KB). Scooby-Doo S1E1 5,4 sn aynı satır. Inception ana liste 10 akış, 18,3 sn.
- **Testler ve yayın:** 393/393 (`npm run check`). ABI değişmedi. Yayın `8284773`: Test ve paket `45817192160` (ubuntu+windows) başarılı, Pages `45817192182` başarılı; 10 public dosya HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, tam bölüm oynatımı ve indirme testi yapılmadı.

## 2.0.2 — 26 Kasım 2026: CizgiMax bağımsız scraper

Uzun kaynak turunun eksik kapatma adımı. Yeni kaynak eklenmedi.

- **Bulgu:** CizgiMax sitesinin sunucusu çöktüğünde bağlantı ve TLS kuruluyor, ilk bayt gelmiyordu (`phase.mjs`). Başka bir ölçümde 60 sn sonra Cloudflare 522 ve `Retry-After: 120` döndü. `phone-sim.cjs` artık 20 sn'yi aşan native isteği `NATIVE-LONG` diye yazıyor. iOS kurallı simülasyonda (`IOS=1`) Adventure Time S1E1 ana listesi 60,6 sn'de döndü; Nuvio tüm satırları düşürürdü. Site birkaç saat sonra düzeldi (200, ilk bayt ~340 ms).
- **Uygulama:**
  - `src/entry-cizgimax.cjs` (`createEntry('cizgimax', {scanCizgiMax})`); `entry-files.cjs`'ten `scanCizgiMax` çıkarıldı. `index.cjs` (`all`) değişmedi.
  - `core.cjs`: `ISOLATED_LANES`'e `cizgimax`. Lane erken dönüşü: `tv && isAnimation && !isAnime` değilse `report.reason='not_cartoon_series'`, altyazı keşfinden ve site isteğinden önce. Kaynak kapısı `['cizgimax','all'].includes(lane)`. Ayar `only.cizgimax=['cizgimaxEnabled']`; `only.files`'tan çıkarıldı. Lane bilgi metni ve tanı etiketi `CizgiMax`.
  - `scripts/build.mjs` yeni giriş ve 7 scraper denetimi; `test-coverage-live.mjs` cizgimax lane'i; manifest yeni scraper (`supportedTypes:['tv']`, `formats:['mp4']`).
  - Testler: contract (7 scraper), desktop manifest, QuickJS cizgimax paketi (animasyon dışı başlıkta yalnız TMDB çağrısı; ana pakette kayıtlı `cizgimaxEnabled:true` siteye veya Drive'a istek açmaz), `cizgimax.test.cjs` lane testi.
- **Sonrası (iOS kurallı, sırayla):** Adventure Time S1E1 ana liste siteye 0 istekle 7,7 sn. CizgiMax lane: Scooby-Doo MI S1E1 5,7 sn, 2.0.1 ile aynı satır (1080p, 0,41 GB, süre 1395 sn). Adventure Time S1E1 3,0 sn, 0 satır (Drive dosyası `S1 B1.ts`). Gravity Falls S1E1 4,5 sn, 0 satır (`video_unavailable`).
- **CizgiMax verimi (Node, `cmx-yield.cjs`, sayı kuralı uygulanmadan, 8 dizi S1E1):** Drive'da `.mp4` adı 3 (Gravity Falls, Scooby-Doo MI, Phineas and Ferb); `.ts` 1 (Adventure Time); Drive sunucusu yok 4 (Gumball, Regular Show, Avatar, Teen Titans Go!). Dosyası doğrulanmış satır yalnız Scooby-Doo. "Dosya adı geçti" sonucu probe'un geçtiği anlamına gelmez.
- **Gravity Falls probe reddi (`cmx-probe.cjs`):** Dosya gerçek MP4 (467 MB): `ftyp` 20 B + `free` 732.769 B + `mdat` 465.925.690 B; `moov` sonda ~733.697 B. İlk 128 KB yalnız `ftyp` + dolgu içerdiği için `inspectContainer` null döner (moov/mdat yok). Dolgu kabul edilse bile mevcut tek metadata atlaması `mdat`'a düşer, 256 KB kuyruk okuması `moov` başlığının gerisinde kalır. 2.0.1'de de aynıydı; gerileme değil.
- **RareFilmm (Node, varsayılan başlıklar, UA yok):** THE MOST (1962) 3 satır (206), RATZ (2000) 3 satır (206), THE YELLOW CANARY (1963) 0 (neden incelenmedi). Her embed oynatıcı verisini (`data-options`) döndürdü. Kod değişmedi.
- **Testler ve yayın:** 391/391 (`npm run check`). ABI değişmedi. Yayın `2d8374b`: Test ve paket `45816189128` (ubuntu+windows) başarılı, Pages `45816189100` başarılı. Manifest, yedi `?v=2.0.2` sağlayıcı (yeni `nuvio-tr-hd-cizgimax.js` dahil), sabit online adı ve ana sayfa (10 dosya) public HTTP 200 döndü; SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yayından sonra ölçülen kutu düzeni (`cmx-layout.cjs`, 16 baytlık Range okumalarıyla):**
  - Gravity Falls S1E1: `ftyp` 20 → `free` 732.769 → `mdat` 465.925.690 → `mdat` 138 → `moov` 733.559. `moov` başından 256 KB: 1920×1080, 1293,8 sn.
  - Phineas and Ferb S1E1: `ftyp` 32 → `free` 8 → `mdat` → `moov` 1.269.601. Mevcut tek atlama bunu okur: 1920×1080, 1351,4 sn.
  - Scooby-Doo MI S1E1: `moov` başta (954.194).
- **Yapılmayanlar:** Fiziksel telefon, tam bölüm oynatımı ve indirme testi yapılmadı.

## 2.0.1 — 26 Kasım 2026: CizgiMax Türkçe dublajlı çizgi dizi dosyaları

Uzun kaynak turunun ikinci kaynağı. Ana `Nuvio TR HD` taramasına (dosya hattı) eklendi.

- **Kaynak zinciri:**
  1. `/ara/?q=<ad>`: düz alt dize araması. Site adlardaki noktalama işaretlerini atar; sorgular `[özgün ad, noktalamasız özgün ad, ...searchTitles]`, en fazla 3. Sonuç `<a class="film-name" href="/diziler/<slug>-izle/" data-alt-title>`.
  2. Dizi sayfası (~0,6 MB, Range yok sayılır): `TVSeries` ld+json (`url`, `name`/`alternateName`, `datePublished` = ilk yayın yılı). Bölüm düğmeleri `/<slug>-S-sezon-E-bolum-izle/` + `ep-num-label`; başlık "Ad : S.Sezon E.Bölüm" ise href ile aynı olmalı, yoksa bölüm adıdır.
  3. TMDB sezon kaydı (`resolveSeasonEpisodes`): yayınlanmış bölüm sayısı ve süre. Arama ile paralel başlar. Sitenin bölüm sayısı birebir aynı değilse bölüm sayfası istenmez.
  4. Bölüm sayfası (~0,8 MB): `TVEpisode` ld+json sezon/bölüm/dizi adresi. `var serversByLang= JSON.parse(atob("..."))` (base64, `\/` kaçışlı; ad ilk önce yorumda geçer). Yalnız `dub` listesindeki etiketi tam "Drive" olan iframe'ler (`/oynat/?t=<belirteç>`), en fazla 2.
  5. `/oynat/` → 302 Drive önizleme sayfası (~83 KB). `og:url` kendi dosya kimliğini verir; sayfadaki tüm `/file/d/` kimlikleri aynı olmalı. Başlık "S1 B1.mp4 - Google Drive": `.mp4`, Part değil, varsa S/B aynı.
  6. Satır: `drive.usercontent.google.com/download?id=<id>&export=download&confirm=t`, boş başlık, `expectedContainer:'mp4'`, süre ve piksel zorunlu, `claimedAudioLanguages:['tr']`, güven 90.
- **Uygulama:** `src/providers/cizgimax.cjs`; `matching.cjs`'e `isAnimation` (tür 16) ve `resolveSeasonEpisodes`; `core.cjs` işi MoviesDrive'dan sonra, yalnız `target.isAnimation && !target.isAnime`, `http.scope(10000)`. Ayar `cizgimaxEnabled` ve `only.files` listesinde.
- **Canlı ölçüm (Node):** Scooby-Doo! Mystery Incorporated S1E1/E2/E5 birer satır. Adventure Time S5E36 boş (`.ts`). SpongeBob red (bölüm sayısı). Telefon benzetimi (varsayılan ayar): Scooby S1E1 "01 · İndirilebilir · CizgiMax || 1080p · 1920×1080 · 0,41 GB · Ses: TR · TR altyazı yok", süre 1395 sn. Telefon profili (`IOS=1 LAT=600 CAP=6 BPS=2000000`): keşif 7,3 sn, bitiş 11,8 sn, 60 sn içinde yerleşti. The 100 S5E5'te CizgiMax çağrılmadı, 4 satır aynı.
- **QuickJS:** Kayıtlı canlı sayfalarda ayrıştırma dizi 15 ms, bölüm 5 ms. Tam boyutlu sayfalar ayrıştırıcı düzeyinde sınandı; paket testi 0,2 ölçekli sayfalarla (aşağıdaki düzenek sorunu).
- **Testler ve yayın:** 391/391 (`npm run check`). ABI değişmedi. Yayın `51082f7`: Test ve paket `45779861170` (ubuntu+windows) başarılı, Pages `45779861123` başarılı. Manifest, altı `?v=2.0.1` sağlayıcı, sabit online adı ve ana sayfa (9 dosya) public HTTP 200 döndü; SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, tam bölüm oynatımı ve indirme testi yapılmadı. iOS'un yönlendirme sonrası adresi bildirmesi doğrulanmadı.

## 2.0.0 — 26 Kasım 2026: DiziBox online dizi kaynağı ve tipografik ad eşleşmesi

Kullanıcı 1.9.9 sonrası kısa testlerde sorun görmediğini söyledi ve uzun bir kaynak genişletme turu istedi. Bu turda tek kaynak eklendi: DiziBox. MovieBox elendi.

- **Kaynak zinciri:**
  1. Bölüm sayfası `/<slug>-<S>-sezon-<E>-bolum-izle/`. Bilinmeyen slug ana sayfaya yönlenir; başlık denetimi bunu eler. Sayfa ~1,8 MB; yalnız son 320 KB `Range` ile alınır (206).
  2. İlk `<h1>`: dizi adı, `S.Sezon E.Bölüm` ve dil bayrağı (`altyazi.png`). Dizi sayfası bağlantısı `archive-title`.
  3. Dizi sayfası: başlık bağlantısı ve `/yil/YYYY/` etiketi (ilk yayın yılı). Akış zinciriyle paralel istenir.
  4. `video-area` içindeki King iframe'i (`/player/king/king.php?v=<hex>`). Değilse "DBX Pro" seçeneği bir kez izlenir ve başlık yeniden doğrulanır.
  5. King sayfası → oynatıcı hostunda `/embed/<n>-<hex>` iframe'i.
  6. Embed sayfası: `CryptoJS.AES.decrypt("<zarf>","<parola>")`. Çözülen metinde `file` aynı hostta `/embed/sheila/<aynı kimlik>` olmalı ve tür `application/vnd.apple.mpegurl` olmalı.
  7. Uzantısız master'a `?format=.m3u8` işareti eklenir (DiziBal deseni). Varyant da uzantısız; parçalar `.png` adlı MPEG-TS.
- **Uygulama:**
  - `src/providers/dizibox.cjs` yazıldı ve `src/media/cryptojs.cjs` eklendi (MD5, EVP_BytesToKey, AES-256-CBC çözme, PKCS7 denetimi). Rastgele ve gerçek zarfta node:crypto ile aynı çıktı verdi. QuickJS'te 11,5 KB yük ~60–90 ms (masaüstü wasm).
  - Hızlı İzle, sabit online paket ve `all` hattında çalışır. Ana tarama dışındadır. Hafif HLS listesindedir.
  - Tüm istekler ve akış başlıkları iPhone Safari `User-Agent` taşır; akışta `Referer` oynatıcı hostunun kökü.
  - `normalizeTitle` U+2000–U+303F aralığını ayırıcı sayar (`Grey’s` = `Grey's`). Bu tüm kaynakların ad eşleşmesini etkiler; mevcut testlerin hiçbiri değişmeden geçti.
- **Canlı ölçüm (Node, bu bilgisayar):** 12 ilk denemenin 7'si satır verdi. İki red doğruydu (Shameless UK, The Office UK). Üç boşluk sitede olmayan, ana sayfaya yönlenen veya yalnız Moly olan bölümlerdi (Game of Thrones, The Bear, Grey's Anatomy S1E1). Kesme işaretli The Queen's Gambit S1E1 ve Grey's Anatomy S20E1 düzeltmeden sonra 1080p verdi.
- **iOS kurallı simülasyon (Hızlı İzle):** Stranger Things S5E1 2 → 3 satır, 3,6 → 5,6 sn. The 100 S5E5 2 satır, 4,7 sn. Yayılan satırın URL'si ve başlıkları (`Referer`, `User-Agent`) aynen tekrar oynatıldı: master, varyant ve ortadaki parça (TS senkron baytı) açıldı; UA'sız parça 403.
- **Testler ve yayın:** 378/378 yerel birim + QuickJS paket testi geçti (`npm run check`). ABI değişmedi. Yayın `fa5acb2`: Test ve paket `45773314376` (ubuntu+windows) başarılı, Pages `45773314401` başarılı. Manifest, altı `?v=2.0.0` sağlayıcı, sabit online adı ve ana sayfa (9 dosya) public HTTP 200 döndü; SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, tam bölüm oynatımı ve indirme testi yapılmadı. `.png` adlı HLS parçalarının ve sabit TR altyazının iPhone'da görünmesi doğrulanmadı.

## 1.9.9 — 26 Kasım 2026: KultFilmler online film kaynağı

Kullanıcı 1.9.8 ölçümlerinin kendi deneyimiyle uyuştuğunu söyledi ve kaynak genişletme turlarının sürmesini istedi. Bu turda tek kaynak eklendi: KultFilmler.

- **Kaynak zinciri:**
  1. WordPress araması: `a.mcard` kartları; ad "Özgün – Türkçe" biçiminde, yıl `.pyear`da.
  2. Film sayfası: `kf-srcdata` JSON'unda oynatıcı iframe'leri ve "Altyazılı" / "Türkçe Dublaj" etiketleri.
  3. Oynatıcı sayfası: paketli (taban 62) FirePlayer çağrısı. İçinde IMDb kimliği (`tt… dublaj` biçiminde dublaj işareti) ve TR SRT izi var.
  4. `getVideo` POST: yaklaşık 2 saat geçerli, imzalı HLS master bağlantısı. Master'da tek varyant ve ses grubu yok.
- **Uygulama:**
  - `src/providers/kultfilmler.cjs` yazıldı.
  - `page-data.cjs` içine `unpackPacked` eklendi. Taban 2–62 desteklenir; yük 60.000 karakter, sözlük 1.500 kelimeyle sınırlı; betik çalıştırılmaz. DiziBak'ın taban 10 çözücüsü değişmedi.
  - Kaynak Hızlı İzle ve sabit online pakette çalışır, `all` hattında da vardır. Ana tarama dışındadır.
  - Hafif HLS listesine alındı: master yerelde okunur, parça isteği yapılmaz.
  - Altyazı yolu, akışla aynı yükleme kimliğini taşımalıdır.
- **Canlı ölçüm (Node, bu bilgisayar):**
  - 2 akış: Inception, Fight Club, The Godfather, Parasite.
  - 1 akış: Matrix, Interstellar, Oppenheimer.
  - 0 akış: Dune 2021 (sitede yok).
  - Bu filmlerde tek kaynak taraması 0,6–2,9 sn sürdü.
- **iOS kurallı simülasyon (Hızlı İzle, sırayla, önce 1.9.8 → sonra):**
  - Inception: 3 → 5 satır; 8,7 → 6,5 sn.
  - Matrix: 2 → 3 satır; 5,1 → 4,4 sn.
  - KultFilmler satırları: Inception altyazılı 1920×800 ve dublaj 1280×720; Matrix altyazılı 1920×800. 60 sn askı görülmedi.
  - Parasite simülasyonda `identity_unavailable` döndü; simülasyonun TMDB referansında bu kayıt yok.
- **Testler ve yayın:** 370/370 yerel birim + QuickJS paket testi geçti (`npm run check`). ABI değişmedi. Yayın `580c575` (sürüm) + `b653608` (site sayfası satırı). `b653608` için Test ve paket `45701344984` (ubuntu+windows) başarılı, Pages `45701345092` başarılı. Manifest, altı `?v=1.9.9` sağlayıcı, sabit online adı ve ana sayfa (9 dosya) public HTTP 200 döndü; SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, tam film oynatımı ve indirme testi yapılmadı. `.html` adlı HLS parçalarının iPhone'da oynatılması doğrulanmadı.

## 1.9.8 — 25 Kasım 2026: anime geri geldi, düşen kaynaklar onarıldı, HDRezka bağımsız scraper

Kullanıcı Gemini ile 1.9.7'yi yayımlamış; bu oturumda Gemini işi incelendi. 1.9.7 yayın kaydı anonim GitHub API ile yeniden doğrulandı: `ea01076` üzerinde Test ve paket `45683585388` ve Pages `45683585479` başarılı. 1.9.6/1.9.7 yapısı (lane bazlı paketler, Goojara ayrımı, JetFilmizle) sağlam bulundu.

- **Anime neden çıkmıyordu (kullanıcı şikâyeti):**
  - Anizone sunucusu aramayı yanıtsız bekletiyordu. iOS kurallı simülasyonda Death Note `Anime` dönüşü 64,6 sn oldu; Nuvio 60 sn'de keser ve aynı taramadaki tüm satırları düşürür. AniMOM `Ek Anime`de aynı etkiyi yaptı (64,7 sn).
  - SonAnime API'si arama listesinden `tmdb_id` alanını kaldırdı ve bağlantı süresini epoch saniye olarak vermeye başladı; tüm satırlar eleniyordu.
  - SeiCode'un MP4Upload bağlantıları çoğu bölümde kalkmıştı.
  - Kesme işaretli adlar (`Frieren: Beyond Journey's End`) `safeUrl` tarafından reddediliyordu.
  - Animecix bu IP'ye bir süre Cloudflare 403/502/503 verdi (dış neden); sonraki ölçümde yeniden çalıştı.
- **Anime düzeltmeleri:** Anizone ve AniMOM `Anime`den çıkarıldı. Yalnız `Ek Anime`de, yeni `anizoneOptInEnabled` / `animomOptInEnabled` anahtarlarıyla, varsayılan kapalı olarak duruyorlar. SonAnime adayı ad/yıl/türle seçilir; TMDB kimliği ayrıntı kaydında zorunludur. SeiCode'a aynı bölümün tau-video MP4 dosyaları eklendi. `'` artık `%27` olarak kodlanır.
- **iOS kurallı simülasyon sonrası (sırayla):**
  - Death Note `Anime`: 4 akış, 3,3 sn.
  - Frieren `Anime`: 7 akış, 15,3 sn.
  - JJK `Anime`: 9 akış, 11,4 sn.
  - Solo Leveling `Anime`: 9 akış, 10,0 sn.
  - Solo Leveling S2 `Ek Anime`: 3 MP4, 18,3 sn.
- **Düşen kaynaklar:**
  - **VixSrc:** 0/37'ye düşmüştü; `h=1` artık yalnız `canPlayFHD = true` olan sayfada istenir.
  - **FilmEkseni:** Alan adı taşındı.
  - **PlayIMDb:** `stream_urls` → `cast_urls` değişikliğine uyuldu.
  - **Yeniden tarama (18 başlık):** VixSrc 14/18, PlayIMDb 13/18, FilmEkseni 6/12.
  - **Kapsam dışı kalan boş başlıklar:** Avatar, Oppenheimer, Crow ve Breaking Bad S1E1'de ilgisiz hostlar eşzamanlı zaman aşımına düştü (yerel ağ gürültüsü; regresyon ayrıca ölçülmedi).
- **HDRezka askısı:** `stream.voidboost.one` her dosyayı sabit bir düğüme 302 ile yönlendirir. Bu bilgisayardan bazı düğümler TCP bağlantısını sessizce düşürdü. Sessiz Inception koşusunda tek bir yanıtsız düğüm ana listeyi 61,9 sn'ye taşıdı. Yanıtsız düğüm sayıları: ilk tarama 0/37, sonra 10/37, sonra 7/18; her seferinde farklı düğümler. Neden (CDN'in IP kısıtlaması mı, düğüm arızası mı) ayrıştırılmadı. Telefon aynı Wi-Fi'de aynı IP'yi kullanıyorsa ana listenin iPhone'da boş dönmesini bu açıklayabilir. HDRezka 6. bağımsız scraper oldu.
  - **Sonrası (iOS kurallı, sırayla):** Inception ana 25,0 sn; Dune 31,5 sn, 7 akış; Interstellar 24,2 sn, 4 akış. Hiçbirinde askı yok.
  - **Yayın sonrası HDRezka hattı (iOS kurallı, sırayla):**
    - **Interstellar:** `hdrezka` hattında 4 aday çıktı. 4 probun 4'ü de 4,5 sn'de `timeout_or_network` aldı. Bir düğüm 60 sn askıda kaldı; dönüş 64,5 sn oldu, yani bu aramada HDRezka scraper'ının satırları zaten düşerdi. Ana liste bundan etkilenmez.
    - **Aynı başlık `all` hattında:** Aynı 4 aday ve aynı `timeout_or_network` sonucu alındı. Hata hat mantığında değil, ağ/CDN tarafında.
    - **Dune, `hdrezka` hattında:** 0 aday çıktı. Simülasyonda sahte TMDB anahtarı yüzünden alternatif adlar 401 dönüyor; HDRezka özgün adı bu adlarla eşleştirir. Bu bir simülasyon eksiğidir; aynı akşamki kapsam taramasında Dune 3 HDRezka dosyası vermişti.
    - **Sonuç:** Bu ağdan bu akşam HDRezka uygulamada büyük olasılıkla boş döner.
- **Waploaded ve RareFilmm:** Waploaded site haritası yalnız son 50 filmi listeliyor; düz arama yalnız forum yazısı döndürdü, türlü arama 4 denemenin 3'ünde yanıt vermedi. Sonuçsuz, düzeltilmedi. RareFilmm incelenmedi.
- **Testler ve yayın:** 365/365 yerel birim + QuickJS paket testi geçti (`npm run check`). ABI değişmedi. Kaynak commit `55b732d`: Test ve paket `45692600060` (ubuntu+windows) başarılı, Pages `45692600154` başarılı; manifest, altı `?v=1.9.8` sağlayıcı (yeni `nuvio-tr-hd-hdrezka.js` dahil), sabit online adı ve ana sayfa (9 dosya) public HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API).
- **Yapılmayanlar:** Fiziksel telefon, tam oynatma, indirme, çevrimdışı altyazı ve senkron testi yapılmadı. Ölçümler bu bilgisayardandır; telefon dönüş süresi garantisi değildir.
- **Dikkat:** Bu IP'den gün içinde çok sayıda tam kapsam taraması yapıldı. Animecix ve voidboost kısıtlaması bununla ilişkili olabilir. Aynı gün yeni tam tarama yapılmamalı; tek başlık simülasyonları yeterli.

## 1.9.7 — 25 Kasım 2026: JetFilmizle TR dublaj MP4, büyük moov ses izi, hız/sıralama ve lane bazlı hafif paketler

363/363 yerel birim + QuickJS WASM paket testi geçti (`npm run check`, 11,8 sn). ABI değişmedi. Kullanıcı onayıyla `codex/publish-nuvio-tr-hd` dalına gönderildi. Kaynak commit `ea01076`: Test ve paket `45683585388` (ubuntu+windows) başarılı, Pages `45683585479` başarılı; manifest, beş `?v=1.9.7` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API). Fiziksel telefon, tam oynatma, indirme, çevrimdışı altyazı ve sahne senkronu testi yapılmadı. Kök dizindeki geçici `hang-nara.txt` ve `hh.txt` temizlendi.

- **Faz 1 — JetFilmizle (yalnız film, Gold MP4) + MP4 büyük `moov` ses izi:**
  - `src/providers/jetfilmizle.cjs` tamamlanıp `main` hattına bağlandı (`jetfilmizleEnabled`, varsayılan açık, 10 sn kapsam).
  - `POST /jetplayer` isteği Node'un varsayılan UA'sıyla 403 veriyordu; standart tarayıcı `User-Agent` ve `Origin` ile HTTP 200 döndü. `subtitles: []` ve `syntheticFilename` eksikliği giderildi; 404/boş aramada gereksiz TMDB `/translations` çağrısı engellendi.
  - Çok kaliteli kayıtlarda (`[1080, 720, 360]`) bazı üst varyantlar Range yok sayıp 200 akış veriyor; `HEAD Range: bytes=0-15` ön kontrolü yalnız gerçek `206` yanıtı verenleri probe'a geçirir ve `variantUrls` hem en küçük (206 olasılığı yüksek) hem en yüksek varyantları 4'lü kota içine alır.
  - Canlı tekil kontrol (bu bilgisayar, 6 film): Inception (640×266, 0,37 GB, 8888 sn), Fury (640×272, 0,61 GB, 8078 sn), Matrix (640×266, 0,51 GB, 8179 sn) ve John Wick (640×360, 0,25 GB, 6073 sn) 206 MP4 doğrulandı; Dark Knight ve Avatar tüm varyantlarda 206 vermediği için GET açılmadan elendi. İncelenen canlı dosyalarda MP4 `mdhd` dili `und` geldiğinden ölçülmüş ses uydurulmadı; `claimedAudioLanguages: ['tr']` yalnız kaynak iddiası olarak kalır.
  - `src/media/containers.cjs` (`mp4NextTrackOffset`, `mp4TrackAt`) ve `src/media/probe.cjs` (`readAudioTracks: true`): 5–8 MB `moov` içinde ilk 128–256 KiB dışında kalan `soun` track'ini en fazla 2×64 KiB Range okumasıyla gerçek konteynerden okur; birim ve QuickJS testleriyle doğrulandı.
- **Faz 2 — Hız, sıralama, ayna önceliği ve altyazı optimizasyonu:**
  - `src/http.cjs` + `src/media/probe.cjs`: aynı aramada taşıma hatası veren ayna hostu (`hostFailed`) sonraki dosyalarda deneme listesinin sonuna itilir (`dune` ve `inception` canlı ölçümünde FzMovies bozuk ayna hatası 2→1 düştü).
  - `src/core.cjs`: TMDB `/translations` ve `/alternative_titles` çağrıları arama başına tekilleştirildi. Filmlerde `4KHDHub / HubCloud`, `FzMovies`'in hemen ardına (online kaynakların önüne) alındı ve 10 sn kapsam verildi (dizilerde 8 sn korundu); `VixSrc` 5 sn, `PlayIMDb` 4 sn, `RareFilmm` 5 sn kapsamla sınırlandı.
  - `src/subtitle-discovery.cjs`: varsayılan listede `opensubtitles-v3.strem.io`, `opensubtitles.stremio.homes` önüne alındı; `429` almış origin için (`isRateLimited`) gereksiz hash sorgusu kapatıldı ve hash sorgusu 3 sn ile sınırlandı.
- **Faz 3 — Lane bazlı paket ayrımı + minify + QuickJS köprü hizalaması:**
  - Çekirdek `src/core.cjs` olarak ayrıldı (`src/index.cjs` tüm adaptörlerle geriye dönük tam uyumlu). Her `src/entry-*.cjs` yalnız kendi hattının sağlayıcılarını paketler; `scripts/build.mjs` `minify: true` ile derler.
  - Paket boyutları (5 aktif scraper toplamı **1.650 KB → 583 KB, -%65**): `nuvio-tr-hd.js` 330→168 KB, `fast-online` 330→109 KB, `anime` 330→103 KB, `extra-anime` 330→102 KB, `goojara` 330→101 KB.
  - `tests/quickjs.test.mjs` `URL.searchParams` köprüsüne kilitli `JsBindings.kt` ile uyumlu `has`/`keys`/`values`/`entries` eklendi.
- **Faz 4 — Canlı aday taraması (bu bilgisayar):**
  - `todaytvseries.one` (`/tvshows/the-100/`) IMDb kimliği ve bölüm/MP4 indirme bağlantısı içermiyor; `todaytvseries2.com` araması 0 sonuç verdi. Eklenmedi.
  - `HDHub4u` (`search.pingora.fyi`): The 100 (`tt2661044`) aramasında ilgisiz film döndürdü; 20 Kasım karar koşulu (5 başlıkta Pixeldrain) hâlâ sağlanmadı. Parkta kaldı.
  - `VixSrc` canlı 200 döndü (aktif korundu); `PlayIMDb` 404, `FilmEkseni` sertifika hatası (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`, <1 sn) verdi.
- **Canlı 6 başlık kıyası (`.cache/coverage-197-sample.json` + `.cache/coverage-197-got.json`, bu bilgisayar, 1.9.5 baseline ile):**
  - `stranger-things-s5e1` (12,96→12,52 sn, 4→4 dosya), `fury` (20,13→22,32 sn, 17→19 dosya, JF +1), `dune` (14,88→14,56 sn, 12→13 dosya), `matrix` (17,67→22,92 sn, 9→8 dosya, JF +1), `inception` (20,08→24,02 sn, 15→13 dosya, JF +1) — 5/5 ölçüt sağlandı. `4KHDHub` film başlangıcı 3,6–4,7 sn'den **1,15–1,25 sn**'ye düştü. `opensubtitles.stremio.homes` timeout/429 sayısı **0** oldu. `fastOnline` 4/5 başlıkta 4,2–7,0 sn'de `ok` döndü. `got-s1e1` ayrı koşumda geçici toplu ağ zaman aşımıyla 0 döndü (saklandı).

## 1.9.6 — 25 Kasım 2026: iOS 60 sn askı koruması (DiziYou kapalı, Goojara bağımsız)

357/357 yerel birim + QuickJS WASM paket testi geçti (`npm run check`). ABI değişmedi. Kullanıcı onayıyla `codex/publish-nuvio-tr-hd` dalına gönderildi. Kaynak commit `f2263d1`: Test ve paket `45637051671` (ubuntu+windows) başarılı, Pages `45637051709` başarılı; manifest, beş `?v=1.9.6` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel `dist/` ile aynı (`compatibility/github-publication.json`, anonim GitHub API). Fiziksel telefon, tam oynatma ve indirme testi yapılmadı. Yarım kalan JetFilmizle taslağı bu sürüme katılmadan çalışma dizininde korundu.

- **Tetik:** kullanıcı 1.9.5'te The 100 S5E5 ve ilk sezon bölümünde ana eklentiden hiç satır görmediğini, Fury'de (film) sonuç çıktığını bildirdi.
- **Kök neden (önceki ölçüm + upstream kaynak):** Nuvio her scraper'ı `PLUGIN_TIMEOUT_MS = 60_000` ile sarar; iOS Ktor Darwin 60 sn timeout kullanır, `AbortSignal` ve `redirect: 'manual'` yok sayılır; `quickjs-kt` tüm aktif native işler bitmeden dönmez. Ana taramada (`nuvio-tr-hd`) tek bir sessiz SYN-drop isteği tüm satırları siler. Ev ağında iki kaynak buna yol açıyordu:
  1. `www.diziyou.one` (yalnız dizi): İSS engel sunucusu bağlantıyı bazen yanıtsız bırakıyor; 0 isabet.
  2. `Goojara` (`web.wootly.ch/source` → `nara.nebula.to`): The 100 S5E5'te 16 yönlendirmenin 11'i yanıt vermeyen ölü düğüme gitti.
- **Düzeltme:**
  - **DiziYou:** ana/online yolda varsayılan kapalı yapıldı. Daha önce ayar kaydeden kullanıcılarda eski `diziyouEnabled: true` değeri yeni varsayılanı ezmesin diye yeni `diziyouOptInEnabled` (`defaultValue: false`) anahtarına geçildi; eski `diziyouEnabled` anahtarı yok sayılır.
  - **Goojara bağımsız scraper (`nuvio-tr-hd-goojara`):** Goojara ana `nuvio-tr-hd` taramasından çıkarıldı (eski kayıtlı `goojaraEnabled: true` ana taramada etkili değil) ve manifestte 5. bağımsız scraper (`providers/nuvio-tr-hd-goojara.js?v=1.9.6`) olarak ayrıldı. Kendi 60 sn VM'inde çalışır; ölü CDN düğümü askıda kalsa bile ana `nuvio-tr-hd` (FzTvSeries, 4KHDHub, MoviesDrive, HDRezka, Archive, FzMovies, DiziBak, FilmModu) sonuçları etkilenmez. Ayrıca `extraAnime` gibi dosya doğrulanmadan altyazı ön-sorgusu açmaz.
  - **Probe yeniden deneme koruması (`src/media/probe.cjs`):** Goojara'da dönen yönlendirme yalnız anlık taşıma hatasında (`failure.network === true`, ör. ECONNREFUSED/TLS) bir kez yenilenir; sessiz zaman aşımında (`network !== true`) ikinci native askı açılmaz.

## 1.9.5 — 25 Kasım 2026: FzMovies film kaynağı

Tüm ölçümler bu bilgisayardan (TR ISS). 356 test geçti (FzMovies için bir QuickJS paket testi dahil). ABI değişmedi. Kullanıcının önceden verdiği yayın izniyle codex/publish-nuvio-tr-hd dalına gönderildi. Kaynak commit 87cd2ea: Test ve paket 45623009512 (ubuntu+windows) başarılı, Pages 45623009898 başarılı; manifest, dört `?v=1.9.5` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel dist ile aynı (compatibility/github-publication.json, anonim GitHub API). Telefon, tam oynatma ve indirme testi yapılmadı.

- **Tetik:** kullanıcı filmlerde tek kaynağın yetmediğini, birden fazla kararlı indirilebilir kaynak istediğini söyledi. Aday 1.9.4 SONRAKI_ISLER madde 4'teydi.
- **Kapsam temeli (1.9.4 kodu, 25 Kasım, gecikmesiz):** `.cache/coverage-194-nov25.json`, 37 durumun 35'i ölçütü sağladı; eksikler severance-s1e1 ve shameless-s1e1.
  - **Kapsam (1.9.5, 25 Kasım, gecikmesiz, bu bilgisayar):** 37 durumun 34'ü ölçütü sağladı (aynı gün 1.9.4: 35). Değişen tek durum Stranger Things S3E2: Goojara adayı dosya kontrolünde `video_unavailable` ile düştü, yalnız FzTvSeries kaldı; FzMovies dizilerde çalışmaz. Doğrulanmış dosya 304'ten 326'ya çıktı; FzMovies 23 filmin 19'unda 37 dosya verdi. Filmlerde MoviesDrive 16→16, HDRezka 64→60, Goojara 15→12, 4KHDHub/HubCloud 30→27, 4KHDHub/Pixeldrain 10→12. The Dark Knight'ta HDRezka 4→0: HDRezka'nın kendi sitesi ilk saniyede zaman aşımına uğradı, FzMovies başlamadan önce (site dalgalanması). En yüksek çözünürlük Matrix'te (3840×2160→1920×800), Dune'da (3840×1608→1920×804) ve Fury'de (3840×2160→3840×1606) düştü; No Way Home ve Interstellar'da 3840×2160 eklendi. Düşen 4K satırlarında 4KHDHub aynı adayları buldu, Worker aynaları 403 verdi (dosya kotası, bkz. 19 Kasım kararı); zaman aşımı değil. Goojara dizilerde de 9→6 düştü; bu kısım FzMovies'e bağlanamaz (Goojara düğüm dalgalanması).
- **Ağ (25 Kasım, bu bilgisayar):** iki kapsam çalıştırmasında `*.<worker>.workers.dev` hostları 206 ve 403 verdi; 20 Kasım'daki engel bu gün görülmedi. Telefon benzetiminde 4KHDHub film satırı yine yok (keşif 8 sn kapsamında).
- **FzMovies (`fzmovies.live`) zinciri:**
  1. `csearch.php?searchname=<ad>&searchby=Name&category=All`. Kart adı başlıkla veya "başlık (yıl)" ile tam tutmalı; yılı tutan kart önce, en fazla 3 film sayfası.
  2. Film sayfası: tek `imdb.com/title/tt…` kimliği hedefle aynı. Dublajlı sayfa yolları reddedilir.
  3. Sayfa `Set-Cookie: PHPSESSID` verir. Seçenek anahtarı `download1.php?downloadoptionskey=<sayısal önek><anahtar>`; önek korunmalı, başka seçeneğin anahtarı kabul edilmez.
  4. `download1.php` ardından `download.php`, ikisi de aynı oturumla. Oturumsuz istekte süre dolmuş sayfa geliyor.
  5. `download.php`: üç salt okunur `<input value='https://<srv>.<dosya-alanı>/res/<32 hex>/<32 hex>/<Ad>_(<yıl>)_BluRay_(high|720p)_(fzmovies.net)_<hash>.(mp4|mkv)?fromwebsite'>`. `dlink.php` ara sayfasına gidilmez.
  6. Dosya adında başlık (veya sayfa adı) ve hemen ardından yıl.
  - Sunucular: aynı alan adı altında rastgele adlı üç host. 25 Kasım'da A her filmde TLS hatası verdi, B 206 veriyor. Probe FzMovies için iki yedeğe kadar dener.
  - Ham boşluk: bazı adlarda "BluRay v2". `safeUrl` boşluğu reddettiği için The Dark Knight ve Spider-Verse 0 satırdı; `%20` ile B sunucusu 206 verdi.
  - Kalite: "high" MP4 çoğunlukla 640×360 (0,24–0,50 GB); 720p MKV 0,7–1,19 GB. Night of the Living Dead 640×466 ve 1280×932.
  - Bağlantı ömrü: kaynak ~12 saat diyor; 25 dakikalık bağlantı çalıştı, uzun ömür ölçülmedi.
  - Genişlik (gecikmesiz, yalnız FzMovies açık): doğrulama listesindeki 23 filmin 19'unda doğrulanmış satır, çoğunda 2. Totoro ve Your Name'de benzetimdeki kimlikte yalnız Japonca özgün ad var. Obsession (2026) yok. Bridge at Remagen: tek sunucu, 403; doğru elendi.
  - Toplu döngüde geçici sıfırlar (John Wick, Dark Knight, Avatar) tekrarda düzeldi. FzMovies istek zamanlamasında hem site duraklaması (kuyruk beklemesiz, ~4,5 sn'lik ilk istek zaman aşımı) hem kuyruk beklemesi görüldü; kod hatası bulunmadı.
- **Sıra ölçümü (benzetim `LAT=600 CAP=6`, ardışık; gerçek telefon değil).** A, B ve C Inception/Oppenheimer/Dune ile; A, D ve E Matrix/Fury/Spider-Verse/Oppenheimer ile ölçüldü. Kapalı çalıştırmalar aynı turlarda sırayla alındı; yalnız Oppenheimer'ın kapalı ve A çalıştırmaları A/B/C turlarından, D ve E çalıştırmaları sonraki turlardan.

  | Seçenek | FzMovies satırı | Not |
  | --- | --- | --- |
  | A: Goojara'nın ardı | 13/18 | Matrix HDRezka 720p 0/3 (kapalı 3/3); 4KHDHub başlangıcı +2,5–4,6 sn |
  | B: A + 7,5 sn kapsam | 3/9 | Sağlıklı keşif 6,2–7,4 sn; 7,5 sn bunları kesiyor |
  | C: 4KHDHub'ın ardı | 1/9 | FzMovies ~13 sn'de başlıyor |
  | D: MoviesDrive'ın ardı, 10 sn (seçilen) | 8/12 | Matrix 1/3, Fury 2/3, Spider-Verse 2/3, Oppenheimer 3/3; Matrix HDRezka 720p 3/3 |
  | E: D + MoviesDrive 12 sn | 7/12 | MoviesDrive Fury 1/3, Spider-Verse 1/3; sonuçsuz, alınmadı |

  - **MoviesDrive (Fury, Spider-Verse):** aynı turlarda kapalı 4/6, A 0/6, D 0/6, E 2/6; sonradan iki kapalı turda 1/4. Kapalıyken de keşif 9,4–10 sn, 10 sn kapsamının sınırında. Site dalgalanması ile çekişme payı ayrılamadı; bilinen olası maliyet.
  - **HDRezka Oppenheimer:** kapalı 3/3 (A/B/C turlarında), D 1/3. Açık kollarda 480p (1,48 GB) yerine sık 360p (0,81 GB). voidboost zaman aşımları gürültülü.
  - **4KHDHub filmlerde:** hiçbir benzetimde (kapalı dahil) film satırı yok; keşif neredeyse her çalıştırmada 8 sn kapsamına takılıyor. D'de başlangıç medyanda 1,6–3,1 sn gecikiyor. FzMovies'ten bağımsız ayrı iş.

## 1.9.4 — 20 Kasım 2026: FzTvSeries dizi kaynağı

Tüm ölçümler bu bilgisayardan (TR ISS). 349 test geçti (FzTvSeries için bir QuickJS paket testi dahil). ABI değişmedi. Kullanıcının önceden verdiği yayın izniyle codex/publish-nuvio-tr-hd dalına gönderildi. Kaynak commit 11f9212: Test ve paket 44704295963 (ubuntu+windows) başarılı, Pages 44704295451 başarılı; manifest, dört `?v=1.9.4` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel dist ile aynı (compatibility/github-publication.json, anonim GitHub API). Telefon, tam oynatma ve indirme testi yapılmadı.

- **Tetik:** kullanıcının LTE ekran görüntüleri. The 100 S1E1 ve S1E10'da yalnız Goojara 480p, VixSrc, DiziBak ve DiziBal; 4KHDHub yok.
  - LTE olduğu için ev hattındaki `workers.dev` engeli bunu açıklamıyor.
- **4KHDHub/Pixeldrain nedeni:** HubCloud `var pxl` kimliğinin `/info` sonucu (20 Kasım):
  - S1E1 (dün doğrulanmıştı), S1E3, S1E10 ve S3E5: `file_rate_limited_captcha_required`.
  - S2E1 ve S4E2: açık.
  - Durum gün içinde değişiyor. Diğer sunucu (10Gbps) `pixel.hubcloud.mov` → `*.<worker>.workers.dev`; `direct` filtresi bunu kabul etmiyor ve bu hattan doğrulanamıyor.
- **HDRezka The 100:** yalnız RU/UA sesli; özgün ses seçeneği yok.
- **FzTvSeries (`tvseries.in`) zinciri:**
  1. `search.php?search=<ad>&by=series`. Yalnız `<main class='site-content'>` içindeki `series-card-title` kartları okunur; tam ad önce, en fazla 3 kart. Adlardan kesme işareti atılır.
  2. Dizi sayfası: tek `imdb.com/title/tt…` kimliği hedefle aynı olmalı.
  3. Sezon bağlantısı: `class='season-pill'` ve `title='Season N'` (NCIS gibi sıkışık listelerde metin yalnız sayı). Slug büyük/küçük harf duyarsız aynı olmalı.
  4. Sezon sayfası sayfalanmıyor (NCIS S3: 24 bölüm, 182 KB). Tam bir `ep-card-badge` SxxEyy kartı, `ftype=2` (High MP4).
  5. Bölüm sayfası: `Set-Cookie: PHPSESSID` ve `downloadmp4.php?fileid=…&dkey=<32 hex>`. Anahtar oturuma bağlı; oturum olmadan "Download key expired".
  6. İndirme sayfası: `filelink.php?sn=<host>&id=<yol>&ep=<fileid>`. Ara sayfaya gidilmez; `https://<sn><id>` kurulur.
  7. Dosya adı dizi adı + SxxEyy ile denetlenir.
  - Sunucular: `*.<dosya-alanı>.cyou` altında rastgele adlı hostlar. 20 Kasım'da The 100 için A sunucusunun sertifikası süresi dolmuş, B 206 veriyor. Breaking Bad için C (ECONNREFUSED) ve D (sertifika) ikisi de açılmadı.
  - Kapsam örneği (8 dizi): The 100, Fleabag, GoT, Severance, Stranger Things, TLOU ve Wednesday'de dosya 206; Breaking Bad'de sunucular kapalı. Shameless "Shameless US/UK" adıyla listeli, IMDb ile ayrılıyor (canlı sağlayıcıda S2E1 bulundu).
  - Kalite: High MP4 640×360 (The 100 S1E1 2518 sn, 116 MB). Bazı dizilerde 480p olabilir; doğrulanmadı.
  - Canlı süre (bu bilgisayar): keşif ~4 sn (5 istek), probe ~2,7 sn.
- **İş sırası (telefon benzetimi `LAT=600 CAP=6`, ardışık; gerçek cihaz değil):**
  - İlk sürüm: FzTvSeries Goojara'nın ardında, 4KHDHub 10. sırada. The 100 S2E1 ve Stranger Things S5E1'de 4KHDHub 8 sn sınırına takıldı, 0 aday. Kapalıyken aynı bölümlerde 1080p (3,30 GB) ve 2160p (7,57 GB) vardı.
  - Neden: 4KHDHub zinciri 7 ardışık istek, gecikmeyle tek başına ~7,2 sn. Geç başlayınca ilk biten kaynakların probe/altyazı isteklerine denk geliyor; bir istekte ~400 ms bekleme, birinde ~800 ms yavaşlama sınırı aşırıyor. Kapsam iş başlangıcından sayılıyor; gecikmenin kendisi değil, denk gelinen yoğunluk sorun.
  - İkinci deneme: FzTvSeries 4KHDHub'ın ardına. 4KHDHub kurtuldu ama FzTvSeries ~9 sn'de başladı: S2E1'de keşif 12 sn sınırında 0, Stranger Things'te probe 24 sn bütçesinden sonra bitti.
  - Son: dizilerde 4KHDHub ve FzTvSeries Archive/Goojara'nın hemen ardından (en uzun zincir önce). Sonuçlar: The 100 S2E1 FzTvSeries 360p + Goojara 480p + 4KHDHub 1080p; Stranger Things S5E1 FzTvSeries 480p + Goojara 480p + 4KHDHub 2160p; The 100 S1E1 FzTvSeries + Goojara; GoT S1E1 4 indirilebilir satır (kapalıyken 2); Breaking Bad değişmedi.
  - Filmlerde sıra değişmedi. Inception benzetiminde 4KHDHub 12,6 sn'de başlıyor (mevcut durum, bu sürümde ölçülmedi).
  - S3E5 (gecikmesiz canlı): Goojara iki denemede de zaman aşımı; FzTvSeries kaldı.
  - **Yayın sonrası ölçüm (20 Kasım), geride kalan işler:** Stranger Things S5E1, 1.9.3 kodu (`a97fbfd`) ile 1.9.4 (FzTvSeries açık/kapalı), `LAT=600 CAP=6`, ardışık. S5 bölüm süreleri (E1–E5) TMDB'nin public sezon sayfasından benzetime eklendi; önceki benzetimlerde süre boş olduğu için MoviesDrive bu bölümü hiç aramıyordu.
    - MoviesDrive: 1.9.4'te 7,4–8,6 sn'de başlıyor (1.9.3'te 0,6 sn), üç 1.9.4 çalıştırmasının üçünde de 720p/1080p/2160p satırları çıktı. 1.9.3 çalıştırmalarında 0 ve 2 satır (ağ dalgalanması). Bu örnekte kayıp görülmedi.
    - HDRezka: Stranger Things'te her çalıştırmada 0 aday, bu bölümde ölçülemedi. GoT'ta açık/kapalı ikisinde de satır var; kalite farkı (240p/480p ve 360p) zamanlamadan mı kaynaktan mı ayrılmadı.
    - DiziBak (ana yoldaki online HLS satırı): FzTvSeries açıkken iki çalıştırmada da 12,5 sn'de başladı ve probe'u 24 sn bütçesinin sonuna kaldı, satır çıkmadı. Kapalıyken ve 1.9.3'te çıktı. The 100 S2E1'de açıkken çıkmıştı. İndirilebilir değil; VixSrc satırı korunuyor. Bilinen kayıp.
    - 4KHDHub bu ölçümde dört çalıştırmanın üçünde 8 sn sınırına takıldı, 0,6 sn'de başladığı halde. 1.9.3 sırasında 10–11 sn'de başladı ve hiç aday vermedi. Sıra değişikliği 4KHDHub'ı garanti etmiyor. Çıktığı tek çalıştırmadaki 2160p dosya MoviesDrive'ın 7,57 GB Pixeldrain dosyasıyla aynı.
- **Sıralama puanı:** `identityConfidence` 90 (Goojara TV ve MoviesDrive ile aynı). 95 verilseydi 5000 puan farkı pikselin (en çok 2160) önüne geçer, 360p dosya MoviesDrive 1080p'nin üstüne çıkardı. Önerilen sırada altyazı puanı yine baskın; The 100'de FzTvSeries 360p bu yüzden Goojara 480p'nin üstünde görünebiliyor.
- **HubCloud 10Gbps denemesi (20 Kasım, yayınlanmadı):**
  - Tetik: kullanıcı 1.9.4 ile telefonda (LTE) "FzTvSeries göründü, diğerleri yok" dedi.
  - Yerel taslak: terminal sayfasındaki `[Server : 10Gbps]` bağlantısı Pixeldrain'den sonra aday olacak, yönlendirmeyi telefondaki probe izleyecek, son adresin uzantısı gerçek kapla aynı değilse satır elenecekti. Birim ve QuickJS fixture testleri geçti.
  - Gerçek sayfa (The 100 S1E1, bu bilgisayar) 0 aday verdi. Bağlantının `id` değeri `<değer>::<32 hex>` biçiminde; taslağın `[A-Za-z0-9_-]` deseni bunu kabul etmiyordu. Fixture'lar gerçek işaretlemeyi değil varsayımı sınıyordu.
  - Aynı sayfada düğmenin altında "Resume Not Supported in 10Gbps" notu var. Sayfa sürdürmenin desteklenmediğini söylüyor; Range ölçülmedi (`workers.dev` bu bilgisayardan açılmıyor).
  - Karar: eklenmedi, sürüm yükseltilmedi (KARARLAR). Taslak commit'i yayınlanmadan geri alındı.
  - Ek bulgu: taslağın ilk QuickJS hatası (`searchParams.keys()`) yalnız test köprüsündendi. Kilitli `JsBindings.kt`'de `URLSearchParams.prototype.keys` var; test köprüsü yalnız `get` sunuyor.
  - Aynı gün tekrar ölçüm (bu bilgisayar, yalnız 4KHDHub açık): The 100 S2E1 Pixeldrain 1080p (3,30 GB) probe ile doğrulandı; S1E1'de 0 aday (Pixeldrain captcha).

## 1.9.3 — 20 Kasım 2026: 4KHDHub dizi posteri, Goojara düğüm tekrarı, ağ engeli

Tüm ölçümler bu bilgisayardan (TR ISS). 342 test/QuickJS geçti. ABI değişmedi. Kullanıcının önceden verdiği yayın izniyle codex/publish-nuvio-tr-hd dalına gönderildi. Kaynak commit 5692a9c: Test ve paket 44643809819 (ubuntu+windows) başarılı, Pages 44643809837 başarılı; manifest, dört `?v=1.9.3` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel dist ile aynı (compatibility/github-publication.json, anonim GitHub API). Telefon, tam film ve indirme testi yapılmadı. Kullanıcı şikâyeti: The 100'de yalnız Goojara çıkıyordu, o da bazen.

- **4KHDHub dizi bağı:**
  - Kök neden: dizi sayfaları LD JSON `image` alanında TMDB'nin ana olmayan bir posterini gösterebiliyor; katı ana poster kuralı sayfayı düşürüyordu.
  - The 100: sayfada `/wcaDIAG1QdXQLRaj4vC1EFdBT2.jpg` (ana `/wHIMM…`). Stranger Things: sezon 5 posteri `/vzPjV6m9IH8GChvskv8ZYGBzwDT.jpg`.
  - Düzeltme: `resolvePosterPaths` yalnız tür/ad/yıl tuttuktan sonra `/3/tv/{id}/images` (dil parametresiz, tüm diller) ile istenen ve son sezonun `/season/{n}/images` listelerini okur. Dizi yanıtında `id` hedef kimlikle aynı olmalı; sezon yanıtının `id` alanı sezon kimliğidir, o yüzden onda aranmaz.
  - Kanıt: canlı izlemede TMDB yanıtları elle yazılmış sabit veri (poster yolları TMDB'nin herkese açık poster sayfalarından kısmen kontrol edildi; site Node'a 403 veriyor). Gerçek anahtarla telefonda doğrulanmadı.
  - Sonuç: The 100 S1E1'de +4KHDHub/Pixeldrain 1080p 3,07 GB. Stranger Things S5E1'de probe ile doğrulanmış 2 dosya (1080p 3,95 GB, 2160p 7,57 GB), önce 0. Keşifte 5 aday vardı, 3'ü `workers.dev` olduğu için düştü.
  - The 100 S3E5: Pixeldrain info `availability: file_rate_limited_captcha_required` (doğru reddediliyor). Terminalde yalnız PixelServer, 10Gbps ve Telegram var; bu dosya şu an alınamıyor.
- **Goojara/wootly:**
  - Kök neden: `web.wootly.ch/source` her istekte 302 ile farklı bir düğüme gidiyor (`*.nebula.to`, `*.jabroni.mov`). `nara`, `wakiki`, `johor`, `wind`, `ibex`, `vigo` gibi düğümler bağlantı zaman aşımı/ECONNREFUSED veya 4,5 sn aşımı verdi. Yeni istek çoğu zaman başka düğüme düşüyor; aynı ölü düğüm art arda da gelebiliyor.
  - Soğuk ilk istek toplam süreleri: 1,3 / 1,8 / 4,3 / 4,4 / 8,2 sn, bir 15 sn zaman aşımı ve iki ağ hatası. Sıcak istekler ~0,5–1 sn.
  - Düzeltme: probe'daki AniMOM kuralı Goojara'ya genişletildi (yalnız `timeout_or_network` sonrası bir kez). Probe çalışan düğümün son adresini döndürdüğü için oynatma/indirme o düğümle başlar.
  - Ölçüm: 24 farklı bölüm, dönüşümlü; tekrarlı 10/12, tekrarsız 8/12. Üç tekrarın biri kurtardı. Küçük örnek.
- **Ağ (20 Kasım):**
  - `*.workers.dev`, `workers.dev` ve `*.r2.dev` engelli: ara kutu düz HTTP 307 ile ISS'nin özel ağdaki uyarı sayfasına yönlendiriyor (ISS filtre uyarısı). DNS ve DoH aynı Cloudflare IP'leri.
  - 1.9.1 kaydında engelli, 1.9.2 kaydında erişilebilir, şimdi yine engelli; nedeni bilinmiyor.
  - `pixel.hubcloud.mov`/`gpdl.hubcloud.mov` 302 ile `*.<worker>.workers.dev`'e gidiyor; yani HubCloud 10Gbps de bu engelin içinde.
  - Erişilebilir hostlar (HTTPS 2xx/3xx): 4khdhub.one, hubcloud.mov, gamerxyt.com, greenmotors.club/.cc, pixeldrain.dev/.com, goojara, wootly, moviesdrive, archive.org, rezka.ag, a.111477.xyz, waploaded, meetdownload, vixsrc, new15.hdhub4u.cl, ok.ru, strem.io, altyazidb.
  - `www.diziyou.one` kendinden imzalı sertifika, `hubcdn.fans` sertifika zinciri hatası verdi.
  - `<rastgele>.r2.cloudflarestorage.com` denemesi farklı bir el sıkışma hatası verdi; ad uydurma olduğu için sonuç belirsiz, engelli sayılmamalı.
- **HDHub4u (park edildi):**
  - Arama: typesense `search.pingora.fyi`, `query_by=imdb_id`, Referer zorunlu. Kalıcı bağlantılar eski hostlu; yol `new15.hdhub4u.cl` köküne taşınmalı. Sayfa ~350 KB, imdb bağlantısı içeriyor.
  - Inception: 480p `hubcdn.wiki`, 720p/1080p `greenmotors` → `hblinks.lol/archives/N` (ara sayfa: hubcdn, hubcloud, hubdrive, gofile), 4K `hubdrive.blog` → hubcloud.
  - Dosyalar 4KHDHub'dan farklı (1,0/1,4/2,3/3,3/7 GB). Ancak HubCloud terminallerinde Pixeldrain yok, aynalar `workers.dev`.
  - `hubcdn` → `inventoryidea.com?r=<base64>` → `hubcdn.club/dl/?link=` → `video-downloads.googleusercontent.com`: gerçek MKV, Content-Length var, fakat Range yok sayılıyor (200).
- **Pixeldrain:** bazı dosyalar `file_rate_limited_captcha_required`; captcha çözülmez.

## 1.9.2 — 19 Kasım 2026: MoviesDrive hızı ve kaynak taraması

Tüm ölçümler bu bilgisayardan (TR ISS). 339 test/QuickJS geçti. Kullanıcı isteğiyle 1.9.2 olarak codex/publish-nuvio-tr-hd dalına gönderildi; ABI değişmedi. Kaynak commit 745b3ae: Test ve paket 44599273308 (ubuntu+windows) başarılı, Pages 44599273347 başarılı; manifest, dört `?v=1.9.2` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel dist ile aynı (compatibility/github-publication.json, anonim GitHub API). Telefon, tam film ve indirme testi yapılmadı.

- **MoviesDrive:**
  - `new2` kökü 302 ile `new4`'ün sorgusuz `/search.php` adresine gidiyordu; arama başına iki fazla istek. ORIGIN `new4` yapıldı.
  - Sürüm zinciri (archive → hub → gamerxyt → Pixeldrain info) 2 yerine 3 paralel çalışır.
  - Dune keşfi 8,9 → 4,3 sn (3 MKV), Inception 5,4 sn (1080p 2,50 GB + 2160p 7,59 GB). Her iki tarafta tek ölçüm, farklı saatlerde; kök ve eşzamanlılığın payı ayrı ölçülmedi.
  - TV: BB/GoT için yalnız çok sezonlu paket sayfaları var ("Season 1–5", "Season1 - 8"). Arama satırında da sayfanın kendisinde de IMDb bağlantısı yok (BB sayfası kontrol edildi). Kimlik kuralı gevşetilmeden eklenemez; eklenmedi.
- **`*.workers.dev` 19 Kasım'da erişilebilirdi** (20 Kasım'da yeniden engelli; bkz. 1.9.3). 1.9.1 kaydında SNI engelli görünüyordu; gözlemlerin hepsi aynı bilgisayardan, farklı günlerde/saatlerde.
  - 4KHDHub Worker aynaları Google Drive'ı vekil ediyor. 403 gövdesi "download quota for this file has been exceeded"; kota dosya başına ve zamanla değişiyor.
  - Yedi aynada 12'şer Range isteği (1,5 sn arayla): 9, 1, 8, 0, 7, 1, 12 başarı.
  - Inception 4KHDHub: 1080p 7,09 GB, 2160p 32,25 GB ve 70,82 GB MKV (HI/EN ses, TR/EN harici altyazı).
- **GoT S1E1 (elle yazılmış sabit sezon fixture'ıyla, gerçek TMDB yanıtı değil):** iki turda 9 ve 10 sonuç; HDRezka 4 MP4 (240–720p), Goojara 720p, 4KHDHub 1080p 6,40/14,63 GB ve 2160p 23,14/28,80 GB, VixSrc online.
  - 4KHDHub dosyalarının hepsi workers.dev hostlarından geldi. Aynı dosyada baş Range 206 iken kuyruk Range 403 görülebiliyor; tekrarlarda bir 1080p kota 403'üyle düştü.
  - Önceki HDRezka yokluğu büyük olasılıkla izleme düzeneğinin sahte anahtarla sezon uç noktasından aldığı 401'di. Gerçek anahtarla/telefonda doğrulanmadı.
- **Elenen aday kaynaklar (19 Kasım):**
  - DahmerMovies dosya hostu: Cloudflare challenge.
  - MovieBox: tüm uç noktalar 403 "invalid region" (TR bölge engeli).
  - XDMovies: arama API'si sayfadaki herkese açık belirteçle TMDB id'ye göre çalışıyor, fakat içerik sayfaları Cloudflare challenge.
  - Bollyflix: alan adının süresi dolmuş.
  - GDFlix, dizibox.live: Cloudflare challenge.
  - Cinevood: boş dizin.
  - NiakVIO: 47 kayıt tek genel HLS paketinde; kimlik/dosya kanıtı yok.
  - HDFilmDelisi medya sunucusu hâlâ 502.

## 1.9.1 — 19 Kasım 2026: altyazı bütçesi, ölü yayınlar, HDFilmDelisi yapısı

Kod incelemesi ve canlı kaynak testleri yalnız bu bilgisayardan (TR ISS) yapıldı. Kullanıcı isteğiyle 1.9.1 olarak codex/publish-nuvio-tr-hd dalına gönderildi. 338 test/QuickJS geçti. Kaynak commit a6f26df: Test ve paket 44592718363 (ubuntu+windows) başarılı, Pages 44592717789 başarılı; manifest, dört `?v=1.9.1` sağlayıcı, sabit online adı ve ana sayfa public HTTP 200 ve SHA-256 yerel dist ile aynı (compatibility/github-publication.json, anonim GitHub API). Telefon/tam film/indirme testi yapılmadı.

- **TR altyazı:**
  - Kök neden: AltyazıDB listesi çalışıyor, fakat `/subtitle/<base64>` indirme yolu her istekte 502 veriyor. Kaynağının API'si `X-API-Key` istiyor (401), anahtarsız onarılamaz.
  - Bu 502'ler aday başına 12 TR hakkını dolduruyordu. Dune indirme dosyalarında TR 0'dı.
  - Düzeltme: yol bazlı devre kesici, 5xx iadesi, servis başına ilk tur 4 sınırı ve ertelenen adaylar için ikinci tur.
  - Canlı sonuç: Dune'un Pixeldrain, MoviesDrive 480/720/1080, Archive ve Goojara dosyalarının hepsinde TR var. Inception'da tüm dosyalarda TR, GoT S1E1 Goojara'da 7 TR var. AltyazıDB yalnız 3 istek alıyor.
- **FilmModu:** segment sunucusu `sx1.ytenconline.xyz` her çözücüde NXDOMAIN. Bazı dublaj listeleri film süresinin 1,5–2 katı. İkisi de artık eleniyor. Inception taraması 24 sn → 18,7 sn, 13 yayın, hepsi TR altyazılı.
- **HDFilmDelisi:**
  - Yeni yapı:
    - Arama satırlarında imdbId/accessLevel yok.
    - Film sayfası hdfilmdelisi1.com'a 301 ile yönleniyor.
    - Kimlik JSON-LD Movie `sameAs` alanındaki IMDb adresinde, erişim kapısı Next RSC verisindeki `accessLevel/requireAuthForWatch` alanında, oynatıcı adresi `sources[].url` alanında.
    - Oynatıcı literali hex→ters→base64→anahtar çıkarma→base64→UTF-8 ile çözülüyor ve `AYAR.kaynak`/`videoId` içeriyor.
  - Ayrıştırıcı bu yapıya göre onarıldı. Canlı keşif Inception ve Interstellar'da doğru `ha.vixolity.com/vs/<imdb>` adresini yaklaşık 1,7 sn'de buldu.
  - Medya sunucusu 502 veriyor (Cloudflare "Host Error", cf-cache DYNAMIC). Bu bir istek biçimi sorunu değil: sitenin kendi oynatıcısı tarayıcıda "Bağlantı yeniden kuruluyor" gösterdi.
  - Oynatma/TR dublaj doğrulanmadı.
- **Ağ gözlemleri (bu bilgisayar):**
  - `*.workers.dev` SNI engelli.
  - DiziYou ECONNRESET ve FilmEkseni sahte sertifika hatası 80–160 ms içinde düşüyor, yani aramayı geciktirmiyor.
  - Purstream API yeniden çalışıyor: Inception/GoT için 720p FR/EN; Dune sayfası Fransızca başlıkla, TMDB alternatif adlarına bağlı.
- Fiziksel telefon, tam film oynatma, indirme ve senkron testi yapılmadı.

## 12 Kasım 2026 — kontrollü Windows başlatıcısı

Kullanıcı yeniden aynı hatayı bildirdi; çalışan iki Nuvio işlemi yine özgün Program Files yolundaydı. Önceki kısayolların hedefleri doğruydu; kullanıcının hangi girişten açtığı ve neden özgün kopyanın çalıştığı kesinleşmedi. Yerel exe/cfg Nuvio TR HD olarak ayrıca adlandırıldı. Start-NuvioTRHD.ps1 paket SHA/ilk classpath kontrolünden sonra başka Nuvio kopyası varsa kullanıcı onayıyla CloseMainWindow dener; zorla kapatma yapmaz, kapanmazsa açılışı durdurur. Masaüstü ve kullanıcı Başlat menüsü kısayolları bu başlatıcıya bağlandı. Kullanıcının açık penceresine dokunulmadı. CheckOnly eski iki işlemi saptadı; ayrı penceresiz jpackage probe özgün gömülü Java17.0.20.1 ile düzeltilmiş JAR'ın öncelikli ve helper'ın mevcut olduğunu doğruladı. Bu UI/kaynak ekranı testi değildir. Kullanıcının masaüstü kısayolunu yeniden denemesi bekleniyor.

## 12 Kasım 2026 — Windows açılış kısayolları

Kullanıcı S1E17'de yeniden boş ekran bildirdiğinde çalışan işlem özgün Program Files kurulumuydu. Kullanıcı bilgisayarı kullandığı için açık uygulama kapatılmadı veya UI girdisi gönderilmedi. Masaüstü Nuvio TR HD ve kullanıcı Başlat menüsü Programs/Nuvio/Nuvio kısayolları final düzeltilmiş yerel kopyaya yönlendirildi; hedefler yeniden okunarak doğrulandı. Ortak Başlat menüsü ve sabitlenmiş bağlantıların değiştiği iddia edilmemeli. Final paketle ayrı JVM testinde Black Clover S1E17 7651ms/3MP4/0ret döndü. Bu son tur normal UI testi değildir; kullanıcının açık eski uygulamayı tamamen kapatıp masaüstü Nuvio TR HD ile yeniden açması ve sınaması bekleniyor. Tam oynatma/indirme/offline testi yapılmadı.

## 11 Kasım 2026 — Black Clover Windows ikili veri düzeltmesi

Son normal Windows UI kontrolünde Black Clover S1E17 480p/0.13GB, 720p/0.24GB, 1080p/0.42GB indirilebilir Animecix satırları tek Nuvio TR HD altında göründü. EN altyazı etiketi var, TR yok. Kullanıcının devam kaydı inceleme sırasında 16'dan 17'ye geçti; bölüm16 native ayrı işlemde 3MP4. Geçici yerel args/boş sonuç tanısı ile doğru73223/tv/1/17 doğrulandı. Kullanıcı bilgisayarı kullandığını bildirdi; UI girişleri durduruldu. Çalışan tanı kopyası yeniden kapatılmadı, başlatıcı cfg bir sonraki açılışta tanı hook'u içermeyen final JAR'ına ayarlandı. FinalSHA0602c8471d075842341ac91ebbb417eb471c25240806fb62792b00679c0ad6cd. Özgün kurulumSHA aynı. compatibility/windows-http-2026-11-11.json. Eklenti326check geçti.

Kullanıcı Black Clover S1E16 Friends ekranında Yayınlar yüklenemedi bildirdi. Kurulu motorun ayrı işleminde Animecix 3 aday buldu, üç 206 yanıtı da video_unavailable oldu. Gerçek kurulum JAR'ı C96931A3AAC6572B45DB5655738CFBD325CD718CF8438CFD20FE53E1787E7933. AddonPlatform.desktop httpRequestRaw body'yi String okuyor ve RawHttpResponse.bodyBytes varsayılanıyla tekrar UTF-8 kodluyordu. Kontrollü HTTP 131072 byte ->262144 byte ve 97536 farklı konum üretti. Düzeltilmiş aynı native test 131072/0 fark; Türkçe metin, boyut sınırı ve boş gövde testleri geçti. Uzun native connect IP tekrarları için yalnız raw HTTP Call.timeout 10s eklendi. Cevap vermeyen yerel sunucu testinde JVM başlangıcı dahil 11.44s sonra status0 döndü.

Program Files yedek kopyasına erişim reddedildi, kurulum hash'i aynı. Kullanıcı LocalAppData/NuvioTRHD/DesktopFix-1.1.35 içinde aynı kurulumun runtime'ını ve kütüphanelerini kullanan düzeltilmiş başlatıcı oluşturuldu. Masaüstündeki Nuvio TR HD.lnk bu kopyayı açar. Resmî kurulum güncellemesinde yeniden incelenmeli. Yardımcı sınıflar --release17 ile derlenir; bilgisayardaki JDK21 varsayılanı gömülü Java17'de yüklenmez. Kaynak ve testler patches/desktop-binary-response içinde. Plugin sürümü 1.9.0.

## 1.9.0 — Windows boş yayın araması

Yayın eec49466efc32ff5db6aacde8e2164f9ae0e091d. 326 test, Windows/Linux CI ve Pages geçti. Yedi public dosya yayın paketiyle eşleşti. Windows 1.1.35'te depo 1.9.0'a yenilendi ve Dune normal yayın ekranı tek Nuvio TR HD başlığında bir TR altyazı etiketli HLS gösterdi. İndirilebilir satır görünmedi. Kurulu motor ayrı işlemde Dune 1, Fleabag S1E1 4 online sonuç verdi. [Kontrol](../../compatibility/desktop-190-check.json).

Nuvio Desktop 1.1.35 normal Dune (2021) ekranı 1.8.9'da yüklenip boş döndü. Kurulu QuickJS motorundaki ayrı tanı işleminde Hızlı İzle TMDB yanıtını yaklaşık 7,98 saniyede aldı. Eski 8 saniyelik sınırda dört kaynak da boş kaldı. Ana aramada arşiv adaylarının Range istekleri ve başka kaynaklar zaman aşımına uğradı. Hızlı İzle 18 saniye toplam ve kimlikten sonra en çok 8 saniye ile çalışır. TMDB geçici ağ veya 5xx hatasında bir kez 3,5 saniyelik aynı kimlik isteği açar. 401/403/404/429 için tekrar yok. Nuvio'nun yerel ağ işleri mantıksal sınırdan uzun sürebilir.

MoviesDrive new5.beer → new1.cyou → new2.cyou geçişi gözlendi. new2 Dune katalog sorgusu HTTP 200 döndürdü. Kaynak odaklı canlı Node taramasında ilk tur 567 MB, 948 MB ve 2,07 GB MKV, ikinci tur yalnız 948 MB MKV verdi. Tümünde dört harici TR seçeneği vardı. İkinci turda arşiv bağlantılarının zaman aşımları sürdü. HDFilmDelisi'nin yeni alanı ilk denemede doğrulanmış oynatma listesi üretmedi. Tam oynatma, indirme, çevrimdışı altyazı, senkron ve fiziksel telefon sınanmadı.

## 1.8.9 — mevcut çalışma

1.8.9 yayımlandı: bacb0f15723f2c080ad62f9f784ae907f1581f2c; Test 42894719311 ve Pages 42894717940 başarılı, yedi public dosya içerik kontrolü geçti (Windows CRLF metinler Git LF ile karşılaştırıldı). Windows uygulamasında repo yenilendi: 0 → 4 sağlayıcı, 1.8.9. Gerçek uygulama Matrix yerleşik sağlayıcı testi 10 sonuç döndürdü; ilk Dune uygulama araması boş kaldı. Kurulu Desktop JVM QuickJS ile ayrı işlemde Dune 10 sonuç, ancak bu arayüz testi değildir. compatibility/desktop-189-check.json içinde ayrıldı; tam oynatma/indirme sınanmadı.

MoviesDrive new5 adresine taşınması aramada q/page kaybı yaratıyordu; yalnız aynı yayıncıya tek yeniden arama eklendi. Dune 567MB/948MB/2,07GB, No Way Home 904MB ve Spider-Verse 402MB örnekleri geri bulundu; bunlar yeni bağımsız sağlayıcı değildir. Fleabag ilk tur 0, tekrarda 8; Shameless dosya 0. FilmEkseni ve Anizone online HLS ekler, indirilemez. Entegre kanıtlar compatibility/coverage-189.json ve online-expansion-189.json. Masaüstü 1.1.35 kurulu; 1.8.8 deposunda 0 sağlayıcı görüntülendi. Desktop platform filtresi gerçek kurulu JAR ve upstream kaynakta doğrulandı; manifestte desktop eklendi. Fiziksel telefon/tam indirme/offline/senkron test edilmedi.


## 28 Ekim 2026 — kapsam ve ekosistem değerlendirmesi

Kullanıcının durum/karşılaştırma isteği için 21 erişilebilir manifest (466 girdi; bağımsız çalışan kaynak sayısı değildir), 11 seçili sağlayıcı dosyası ve test belgeleri statik olarak incelendi. Sonuç [DEGERLENDIRME.md](DEGERLENDIRME.md) içinde. Rakip kodu çalıştırılmadı/kopyalanmadı; eşit katalog canlı hız/başarı kıyası yapılmadı. Bu tur ürün sürümü ve sağlayıcı davranışı değiştirilmedi. Son npm run check 312/312 geçti; build üretilmiş dosyalarda fark oluşturmadı.

Temel açıklar bağımsız dosya kaynağı, farklı dizi/anime bölümü, ölçülmüş TR ses ve iPhone tam indirme/offline deneyimidir. Son sürümlerde mevcut Archive/MoviesDrive/HDHub yollarının iyileşmesi, aynı sayıda bağımsız yeni kaynak eklenmesi değildir. 37 kanonik giriş 23 film/14 bölüm; dört Japonca/anime giriş bunlarla örtüşür. Genel katalog başarı yüzdesi yok. Kalıcı aramalar-arası cache ve bütünüyle köprüsüz mimari mevcutmuş gibi anlatılmamalı. Raporun çalışma sırası öneridir; uygulanmış değişiklik sayılmaz.

## 1.8.8 — resmî dosya adları ve film 4K

Archive item kimliği/ad/yıl bağlandıktan sonra dosya adını yalnız İngilizce bilmek yeterli olmuyordu. Aynı TMDB kaydının resmî TR/EN çevirisi yalnız gerektiğinde tembel olarak istenir. İstenen yılı taşıyan, örnek olmayan ve bilinen süresi makul video adları kontrol edilir. İngilizce dosya mevcut olsa da farklı resmî Türkçe dosya kaçırılmaz. Ad tahmini yapılmaz; gerçek dosya yılı ve %90–110 süre zorunludur. Bir shared titleJob en fazla bir ek3s çeviri isteği açar; iki Archive sorgusu/12 metadata sınırı değişmez.

MoviesDrive'da aynı yıl/özgün ad ipucu veya tam IMDb, resmî US/GB/TR alternatif başlık listesine bakma gerekçesidir; ipucu tek başına kabul değildir. Başlık/yıl, sayfa ve gerçek dosya ancak aynı TMDB'den gelen adla eşleşir. Aynı memoized promise arama/sayfa/dosyaya paylaşılır. Yanlış yıl veya video olmayan wrapper için gereksiz metadata çağrısı yok. Yeni query/route yok; aynı4route/2resolver/10s. Film ve Archive birer isteği gerektiğinde ekleyebilir; tüm ağ işlerinin aynı kaldığını söyleme. Main24s/video3/sub4/EN1 ve dört scraperID korunur.

Önceki kodla tam canlı baseline: Dark5 dosya/MovieDrive0, Stuart11,Death5,Vikings11. Yeni iki tur Dark8/3yeniMKV; Stuart13URL ama aynı boyut/piksel/süre/original adındaki .ia kopyası muhafazakâr tek yeni dosya sayılır; Deathilk7/tekrar6 içinde2yeniMP4. Vikings11/11eski kontrol. Üç filmde toplam6yeni dosya,1yeni4K. Dark17722031014byte3840×2160/9133.312s,1363716511byte1280×528/9133.249s,474541833byte720×298/9133.478s. Sonuncuyu dosyadaki480p etiketiyle sunma. Gerçek EN+HI;4KdaTA/TE de var. DublajTR değildir.

Küçük Kardeşim1310002168byte1280×720/5075.859s, Ölüm Avı1640304149 ve1670968421byte1280×720/5818.747–5818.750s. Yeni3MP4 metadata.title ve language:tur ile TRdub olarak yayımlanmış; gerçek audioLanguages boş. Bunlar publisherLabelledTR3,verifiedTRdub0 olarak ayrı tutulur; dosya veya parent adından ses ölçümü uydurma. Hepsinde gerçek hash ve3–4mevcut hariciTR alternatifi var; senkron testi değildir. Yeni TV/anime0. Batman: The Dark Knight US aliası public TMDB155 titles sayfasında; TR dosya adları aynıID EN/TR public sayfalarda bağımsız doğrulandı. Fixture TMDB yanıtı gerçek telefon key/taşıma testi değildir.

Regresyon S5E1 3/Fury11/Hotel6/Inception8/Flea10/YourName9; eski4K ve ölçülmüşFury/HotelTR korundu. Fury24s mantıksal sınıra geldi; hız artışı garantisi verme. Dune/Interstellar yeni yüksek kalite yolu çözülemedi; mevcutInception4K yeni katkı sayılmaz. Diğer TR arşiv kayıtları zaten desteklenen iki dilli dosya biçimini kullanıyordu, yeni sayılmadı. Beşroute genişletmesi veya yeni/pinli kaynak eklenmedi.

312check/QuickJS geçti. Upstream anonimGitHubAPI403 yüzünden ilk kontrol tamamlanmadı; mevcutGitHub kimlik bilgisi yalnız bellekte kullanılarak tekrarlandı:0.6.5-beta/23blob drift0, lock değişmedi. Runtime eklentiye hesap/key/sunucu eklenmedi. Fiziksel cihaz/tam indirme/oynatma/offline/senkron/font sınanmadı. Yayımlandı: kaynak 4c824c1002600687eca10c88f92ce11fad15b38b; Windows/Linux testleri ve Pages başarılı. Yedi public dosya HTTP 200 döndü; SHA/byte yerel paketle aynı. Test https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40609766518; Pages https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40609766742. Kanıt compatibility/github-publication.json içinde.


## 1.8.7 — doğrulanmış sonraki sezonlar ve ikinci 4K

MoviesDrive'ın ilk sezon sınırı, kanonik sezon metadata'sı ile kontrollü genişletildi. resolveSeasonEpisode yalnız TVde aynı /tv/TMDB/season/N yolundan,3s source scope içinde season_number,air_date ve tam episode_number/show_id/season_number/runtime ister. Eksik/yanlış show veya sezon, duplicate bölüm, boş süre reddedilir. Season yılının seri ilk yılına eşit olması aranmaz; seri year2016 olarak korunurken seasonReleaseYear2025 ve aday runtime72/58 olur. Film ve S1 yeni metadata isteği açmaz. Sonraki TV için bir kaynak işi ve bir TMDB isteği artık uygundur; iş yükünün aynı kaldığını söyleme.

Searchdoc/articleIMDb, kanonik ad/sezon, source Released Year=kanonik sezon yılı, arşiv sayfası/EpNN ve gerçek filename S/E birlikte gerekir. Başlıkta yıl yoksa kaynak metadata satırı zorunlu; yanlış/yok satır fallback ile tamamlanmaz. Dosyada yıl varsa yalnız kanonik seri/sezon yılları kabul edilir. Gerçek süre %90–110, ses/piksel/byte/container/hash kontrolleri korunur. TMDB resmi OpenAPI'de show_id ve runtime alanları incelendi. Canlı test sezon API yanıtı, bağımsız public TMDB sayfasından yıl/süre doğrulanmış fixed ref'tir; gerçek telefon key/taşıması sınanmadı.

TVde aynı4route/2resolver içinde1080p,ilk4K,küçük720p ve varsa ikinci2160p ayrılır. İlk4K7.568GB info file_rate_limited_captcha_required döndü, indirme veya alternatif host denenmedi. Ayrı yayımlanan11.171GB4K dosya kontrol edildi. Native main24s/video3/sub4/EN1 ve kaynak10s korunur; yeni native süre garantisi yok.

İki tam pipeline turunda S5E1/S5E2 her biri3 yeni dosya: E1 1224546340byte1920×960,508917660byte1280×640,11171197456byte3840×2160; E2 992820355byte1920×960,415290112byte1280×640,9031097416byte3840×2160.6gerçekMKV/hash,2yeni4K,hepsinde2–3hariciTR. EN+HI,4KlardaTA/TE de var; yeniTRdub0/anime0/film0. Eski1.8.6 aynı S5 örneklerinde indirme0 ve sonraki sezon MoviesDrive isteği yoktu. Kaynak/başlık/video pini eklenmedi. S3E1bir eski480p/S3E2sıfır; yeni MoviesDrive0, kapsam tamamlanmadı.

Regresyon önce S1E2 3/Fury11/Hotel7/Dune7(24s)/Inception0/Flea0/YourName0. Son üçte farklı origin timeoutları vardı; tekrarda9/10/9 ve eski4Klar geri geldi. EskiFury/HotelTR korunur. İlk doğrulama işleri kısmen paraleldi; tüm kötü turlar ve tekrarlar coverage-187 içinde. Bunu fiziksel iPhone hızı/kararlılığı diye sunma. TR katalog taraması31çift-dilli kayıt ve iki4Ketiketli kayıt buldu; yeni doğrulanmışTRdub yok. StepDogs2013/2023 çelişkisi zorlanmadı.

303check/QuickJS geçti; upstream0.6.5-beta/23blob drift0, lock değişmedi. Fiziksel cihaz/tam indirme/oynatma/offline/senkron/font sınanmadı. Yayımlandı: kaynak ffe3ee430254d2e9a6f19f622758dad7399854d6; Windows/Linux testleri ve Pages başarılı. Yedi public dosya HTTP 200 döndü; SHA/byte yerel paketle aynı. Test https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40606575896; Pages https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40606575720. Kanıt compatibility/github-publication.json içinde.


## 1.8.6 — eksik yıl ve kısmi bölüm yolu

Archive HD sorgusuna aynı kanonik ad/yılın nokta veya tireyle kurulan identifier önekleri eklendi. Baştan joker yok; deneyde beş geniş joker sorgusu timeout oldu, üretime alınmadı. AND dalı OR'dan önce açık gruplanmalıdır: Archive canlı sorgusu gruplama olmadan farklı sonuç verdi. İki sorgu/12 metadata kotası aynı. Eksik yıl kabulü için metadata başlığı tam ad veya sınırlı dil etiketi olmalı; identifier ve her dosya aynı kanonik ad/yılı taşımalı; gerçek süre %90–110 zorunlu. Çelişen metadata IMDb/TMDB/yıl, farklı dosya ve tarih reddedilir. TV Archive davranışı değişmedi.

Fury eski Archive0 -> yeni2 aday; eski kaynak koduyla tam pipeline9, yeni ilk11/tekrar10 dosya. Yalnız yeni Archive MKV2226751288byte/1920×808/8078.212s/TR+EN ve MP4838098828byte/1141×480/8078.136s sayılır. MP4 ses ölçülmedi; orijinalden TR türetilmez. İkisinde hash ve dört harici TR var. Kanonik TMDB135min, IMDb134min; gerçek süre toleransı geçer.

MoviesDrive artık IMDb'si bulunan ilk sezonlarda çalışır. Search doc ve h1 kanonik ad/ilk yıl/sezon, docIMDb ve articleIMDb eşit olmalı; arşiv sayfasının ad/sezonu, EpNN başlığı ve HubCloud/Pixel dosyasının tam S/E'si tekrar denetlenir. Sonraki sezonlar desteklenmez; onların yayın yılı seri yılı yerine kullanılamaz. ZIP/çoklu/yanlış bölüm, farklı dosya/başlık ve kısıtlı dosya elenir. Dört route/iki resolver/10s korunur; TVde1080/high/720 sonra küçük denenir. Main24s/video3/sub4/EN1 aynı; ilk sezon için bir kaynak işi artık uygun olduğundan iş yükü aynı değildir, fiziksel süre garantisi verme.

Son canlı pipeline: Stranger Things S1E1 yeni1032593814byte/1920×960/2911.562s; S1E2 yeni468517988byte/1280×640/3322.978s ve905088292byte/1920×960/3323.978s. Hepsinde HI+EN, EN gömülü ve dört harici TR. Önceki ara tur S1E1 boş, S1E2 iki yeni; sonraki tur ikisi de yeni dosya bulamadı (HubCloud/gamerxyt/Pixel timeout), son sıra düzeltmeli tur1/2 yeni dosya verdi. Başarısız turlar saklanır; kararlılık/tümkatalog hedefi tamamlanmadı.

Bu tur toplam5yeni dosya (4MKV/1MP4),1ölçülmüş TRdublaj,3TVdosyası,0yeni4K/anime. Hotel7/Dune8/Inception9/Flea10/Death4/YourName9 regresyon; Inception,YourName,Flea4K ve eskiTRdub korundu. Yeni backend/hesap/key/pin/scraperID yok. UHDMovies public film sayfasında gerçek indirme yolu yok; MoviesMod sadece arama kanıtı; Flea/Severance0 ve Shameless alakasız sonuçlar zorlanmadı. Pianist etiketli arşivde aslında Atlas/Hypnotic dosyaları vardı, kabul edilmedi.

297check/QuickJS; upstream0.6.5-beta/23blob drift0, lock değişmedi. Fiziksel cihaz, tam indirme/oynatma/offline/senkron/font test edilmedi. Yayımlandı: kaynak 2aa334fff0b90f9ef59a73de278ce5e010c84f07; Windows/Linux testleri ve Pages başarılı. Yedi public dosya HTTP 200 döndü, SHA/byte yerel paketle aynı. Test https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40604773258; Pages https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40604773251. Kanıt compatibility/github-publication.json içinde.


## 1.8.5 — kanonik alternatif adla anime indirmeleri

Archive eşleştirmede bildiği alternatif TMDB adını arama sorgusunda kullanmıyordu. Yeni kod özgün adı ve aynı kayıttaki en fazla bir farklı gösterim adını mevcut iki sorguda birlikte arar. Tekrarlanan adlar kaldırılır; dizi araması özgün adında kalır. Alternatif ad aramasında gerçek süre, kanonik sürenin %90–110 aralığında olmalıdır. Açık yıl, IMDb veya TMDB çelişkileri reddedilir. İki sorgu/12 metadata sınırı ve ana aramada 24 saniye, video/altyazı/EN altyazı için 3/4/1 native iş kotası değişmedi.

Üç anime filminde 12 yeni dosya doğrulandı; önceki sürümün bulduğu sekiz Archive dosyası ayrıca korundu. İlk tanısız baseline denemesi sıfır döndü; yeni katkı bunun üzerinden hesaplanmadı. HTTP 200 dönen tekrarda eski kod Spirited Away için altı, Totoro için iki, Your Name için sıfır aday buldu. Aynı item, özgün dosya adı, boyut, piksel ve süreye sahip bir .ia.mp4 kopyası ek dosya sayılmadı.

Yeni dosyaların dördü Japonca/İngilizce sesli MKV: Your Name 4K (3,014 GB) ve 1080p (1,452 GB), Totoro 1080p (0,910 GB), Spirited Away 1080p (1,601 GB). Diğer sekiz MP4'ün ses dili ölçülmedi. On iki dosyada da mevcut TR altyazı alternatifleri var; bu, sahne senkronu kanıtı değildir. Bu tur yeni Türkçe dublaj, dizi veya anime bölümü doğrulanmadı. Yeni sağlayıcı kimliği, video pini, hesap, anahtar veya sunucu eklenmedi.

Matroska Language alanı eksikse kullanılan eng varsayılanı ve BCP47 önceliği, resmi format belgesi ve masaüstü MPV metadata karşılaştırmasıyla düzeltildi. Varsayılan yalnız tam TrackEntry içinde alan yoksa geçerlidir; açık und/boş/bozuk veya kesilmiş alan İngilizce sayılmaz. Your Name 1080p'deki EN ses ve EN ASS izi artık okunur. Ses dilinin metadata bilgisi konuşmanın dinlendiği anlamına gelmez.

Dosya adında Hin-Eng yazan başka bir Your Name kaynağı gerçekte yalnız Hintçe ses taşıyordu; MPV metadata da bunu doğruladı. Archive için rejectHindiOnly bu dosyayı eler ve aynı dosyayı başka aynada tekrar kontrol etmez. mediaFamily yalnız aynı item içindeki mevcut original dosya bağına dayanır. Yalnız Hintçe olduğu doğrulanan asıl dosyadan türetilmiş, sesi okunamayan MP4 de sonuçlardan çıkarılır; bağımsız ölçülen EN/JA gibi başka sesi varsa korunur. Dune'daki eski Hintçe asıl/türev çifti bilerek kaldırıldı; geçerli EN/TR seçenekler korunur.

Regresyonun ilk turunda Hotel 7, Dune 9, Inception 8; Fleabag ve Death Note sıfır sonuç verdi. Son ikisinde birbirinden bağımsız kaynaklar ağ zaman aşımına uğramıştı; tekrarda 9 ve 4 dosya bulundu. Son aile filtresiyle Dune 8, Your Name 9 sonuç verdi. Başarısız turlar da coverage-185 içinde tutulur. Bunlar fiziksel iPhone süre veya katalog kararlılığı garantisi değildir. Bazı canlı raporlar sürüm etiketi yükseltilmeden önce toplandı; içlerindeki 1.8.4/dev etiketi bu nedenle korunur.

128 KiB başlık örneklerinde MPV ses izlerini doğruladı. Your Name 4K'nın 1 MiB örneği büyük Attachments bölümü yüzünden Cluster'a ulaşmadı; tek kare çözme denemesi başarısız (exit 2). Bu durum tam dosyanın bozuk olduğunu veya oynatıldığını göstermez. Fiziksel cihaz, tam indirme/oynatma, offline altyazı, sahne senkronu ve font testi yapılmadı.

288 test/QuickJS kontrolü geçti. Nuvio 0.6.5-beta aynı; geliştirme dalı 86e0d5bb45f20d541d17f92146d60746420db71d'ye ilerledi, ancak izlenen 23 dosyada değişiklik yok. Kilit güncellenmedi. Anizium sabit token/Cf-Control yöntemi kullanılmadı; kimliksiz Mononoke dosyaları zorla eşleştirilmedi; Totoro 4K item'ında video yoktu. Yeni uygun Türkçe dublaj adaptasyonu doğrulanmadı.

Yayımlandı: kaynak commit e454421efc8ed2ec642640ef51a1a0d0a79ae74b; Windows/Linux testleri ve Pages başarılı. Yedi public dosya HTTP 200 döndü, SHA/byte karşılaştırmaları yerel paketle aynı. Test: https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40601281450; Pages: https://github.com/burhanb3/nuvio-tr-hd/actions/runs/40601281261. Kanıt compatibility/github-publication.json içinde.

## 1.8.4 — bölüm indirmeleri ve gerçek 4K

HDHub terminalindeki literal pxl/PixelServer bağlantıları eski kodda yok sayılıyordu. Yeni ortak pixeldrain.cjs, mevcut MoviesDrive doğrulamasını paylaşır; MoviesDrive film-only davranışı ve dört sürüm kuralı değişmedi. Yeni HDHub Pixel yolu filmde aynıTMDB/özgünad/yıl; TVde aynıad/yıl/kanonikposter + tamS/E; release/HubCloud/info adının normalize eşitliği gerektirir. Yıl içermeyenTVdosyası ancak seri sayfası bağı kurulduktan sonra kabul edilir. Yanlış yıl/pack/sample/HI-only elenir. InfoID/name/size/MIME/can_download ve unrestricted alanları, gerçekRange/byte/container/piksel/süre/%90–110/uygunölçülmüşses birlikte kontrol edilir. Public dosya adı veya ID üretimepinlenmedi.

HDHub aynı8s/12release/2resolver,main24s,video3/sub4/EN1. Pixelinfo ve eskiFSL callback paralel; eskibridge beklerken yeniaday teslim olur. registerDownloads yalnız explicitMKVoptin+expectedContainer+pozitifexpectedSize adayını doğrudan gerçekprobe'a geçirir; yeniPixel için backendçağrısı yok. GenelJSON/HLS formatkorumaları aynı. Per-rowNuvioABI veya fizikseliPhoneiptal/süregarantisi yok. DörtID/ayarlar korunur. hdhubEnabled açıklaması yenilendi.

Canlı15yeniMKV/5yapım: Fleabag3bölümde9,Severance1bölümde2,3filmde4. FleaS1E1/S1E2/S2E1 herbirinde1080p+iki2160p(HDR10+/diğersürüm); toplam6yeni4K. Flea1080 1.59–1.69GB,4K2.92–3.89GB. Severance2.02/2.36GB1080. Oppenheimer2.72GB,DarkKnight6.44GB,JohnWick4.05/8.26GB1080. Tümü gerçekhash+TR;11inde gömülüTR metin izi, diğer4ünde hariciTR. YeniTRdub0/anime0. EN+HI dublajTR değildir. DillerarasımaxsubtitleBestScore TRsenkronpuanı değildir.

İlkFeature turları versionbumpöncesi1.8.3paketetiketini korur; yeni1.8.4kod yolu bu turlarda vardır. Sontekrar1.8.4 FleaS1E1yeni3/Sevyeni2 yinebulundu; eskifiletotal10->8/6->7 değişti. Severanceküçük<=1GiB/ikikalitesınıfıaçığısürüyor. RegresyonHotel7/Dune7/Inception8/Death4; eskiTRdub veInception4Kkorundu. Avatarnew0. coverage-184 tümeksiklerle saklanır.

MasaüstüMPVilk4MiBfetch12s timeout,playerçalışmadı. Sonra1MiBRange206 başarılı; .mp4adlıgerçekMKV 3840×1600HEVCbirkaresiçözüldü,EN-USses/TR-TRsubripiziseçildi. Truncatedsampleuyarısıbeklenen;tamdosyasağlamlığı/senkron/telefon/offlinekanıtıdeğil.276fixture/QuickJS,upstream0.6.5-beta/23blobdrift0. Lockdeğişmedi. Fizikselcihaz/tamindirme/oynatma/offline/senkron/fontyok.

Yeniaraştırma: AnimeWorldsourceAPICloudflare;AniPubsearch404;Ultime403;DiziWatchself-signedTLS;NakiosDNSyok. TLS/challengekorumasıaşılmadı. MoviesDriveOppenheimerlegacyrecoverfarklı2022filmverdi,reject;yeniyolentegredeğil. StrangerThingsgerçek1080/4KfileölçüldüamaHDHubposterigüncelkanonikTMDB'denfarklı;pipelinebaşarısıyasayılmadı/fixtureposteriuydurulmadı. Bu başarısızlarıyenidurumolmadantekrarlama. YeniTVposterinresmiaynıIDimagesdoğrulamasıgelecekteincelenebilir;ilkresmiTMDBenposterlistesindeeskiyolbulunmadı. 1.8.4 yayımlandı: kod 9172166ee08173ef444fe4b636a6934053dd2485; Windows/Linux Test 40578064383 ve Pages 40578064386 başarılı. Yedi public varlık HTTP200/yerel SHA eşit; github-publication.json güncel.

## 1.8.3 — iki dilli indirme ve ölçülmüş TR dublaj

Archive genel eşleştirmesi geliştirildi; yeni adaptör veya üretim video pini yok. Resmi aynıTMDB TR/EN adlarıyla iki sıralı birleşim kabul edilebilir. Alternatif olarak yalnız açık "yerel - Original (year)" / "Original - yerel (year)" dosya biçiminden birleşik başlık etiketi çıkarılır; yerel etiket resmi çeviri sayılmaz. Ecel Köprüsü bu yapıyla kabul edilir; TMDB TR adı Remagen Köprüsü olarak korunur. Özgün ad/yıl hem gerçek dosya adında hem aynı birleşik kayıt başlığında gerekir. Çelişen metadata yıl/IMDb/TMDB önce reddedilir. Gerçek süre %90–110 zorunlu; fan edit/workprint/koleksiyon etiketleri engellenir. TV eşleştirmesi gevşetilmedi.

HD film sorgusu yalnız year alanına bağlıydı; yıl başlıkta da aranır. İki sorgu,12satır/kaynak ve main24s/video3/sub4/EN1 aynı. Resmi çeviri yalnız gerekirse tembel tek ortak promise; normal kayıt yeni TMDB işi açmaz. Aynı yakalanmış public metadata replay:1.8.2 aday0,1.8.3 Bridge4/Crow4/Eye2/Hotel2. Bu replay gerçek video testi değildir; ayrı canlı pipeline gerçek dosya/altyazı okudu.

Canlı12 yeni dosya/4film; altıMKV ölçülmüş TR+EN, altıMP4sesdiliölçülmedi. KüçükMP4 yaklaşık0.58–0.72GB/gerçek480p. Crow1.94/2.09GB1920×1036,Eye1.72GB1920×816,Hotel2.12GB1920×816;Bridge6.23GB1280×544/10.60GB1920×816. Hepsindehash+mevcutTRalternatifleri var; subtitleBestScore dillerarasımax, TRsenkronpuanı değil. Üretimvideopini yok; validation4kanonikreferans eklendi.

İlk Crow4/Eye0/Hotel6; sorgu düzeltmesi sonrası Crow10/Eye2/Hotel0. Hotel başarısız tekrarı saklanır. Bridge6 içindeki iki eski kayıt aynıvideo olabilir; yalnız4yeni sayıldı. İlk regresyon Dune7/Inception6/Flea4/Death4/YourName5. Flea24sdeadline hazır4sonucu korudu. Son kodla Dune/Inception tekrar kanıtı coverage-183 içinde; Inception mevcut4K korundu. Yeni4K0/TV0/anime0; hedefler tamamlandı deme.

269 fixture/QuickJS geçti; upstream0.6.5-beta/23blob drift0, lock değişmedi. Fiziksel cihaz/tamoynatım/tamindirme/offline/senkron/font yok. Kaynak araştırma ve başarısız yollar download-expansion-183 içinde. HDFilmCehennemi sabitdeşifreanahtarı kopyalanmadı, HDHub4u challenge çözülmedi, MoviesDriveTV çelişen2023yılı zorlanmadı. 1.8.3 yayımlandı: kod 7bb885fe547f2c14e82292c0df499b3a0e82e4c3; Windows/Linux Test40567450137 ve Pages40567450138 başarılı. Yedi public varlık HTTP200 ve yerel SHA eşit; github-publication.json güncel.

## 1.8.2 — gerçek MKV ve ek 4K dosya

Uzantısız MKV kararı yeniden incelendi. Nuvio'nun dosyaya .mp4 adı vermesi, gerçek MKV'nin MPV'de açılamayacağını göstermiyor. iOS indirme kodu byte'ları doğrudan yazıyor; iOS/Android MPV yolları dosyayı loadfile ile açıyor. Bu üç kaynak elle incelenip kilitlendi: 23 blob doğrulandı, release/head değiştirilmedi. Resmî MPV Windows CI derlemesinde 1080p ve 4K dosyaların 4 MiB başlangıcı .mp4 adıyla tanındı ve bir kare çözüldü; 4K örneğinde EN ses seçildi. Bunlar telefon, tam film, tam indirme veya offline altyazı testleri değildir.

Genel format reddi korunuyor. Yalnız kaynak adayının allowExtensionlessMkv izni, beklenen MKV formatı ve gerçek Range toplamına eşit expectedSize varsa istisna uygulanıyor. Çıktı türü mkv; nativeStoredExtension:mp4 içeride tutuluyor. Açık .mp4 yolu taşıyan MKV, HTML/HLS, çelişen boyut/format ve eksik video bilgisi yine reddediliyor. Dışarı aktarılan dosyanın .mkv olarak yeniden adlandırılması gerekebilir.

Yeni genel MoviesDrive/Pixeldrain adaptörü main/files grubunda moviesdriveEnabled ile varsayılan açık. Public arama -> tam başlık/yıl ve varsa IMDb -> yayımlanmış mdrive arşiv bağlantısı -> HubCloud dosya adı -> gamerxyt literal pxl -> Pixeldrain public info -> gerçek dosya kontrolü. Aynı ad, beklenen byte/format, piksel, kanonik sürenin %90–110'u ve uygun ölçülmüş ses aranır. TR/EN veya yapımın Hintçe dışındaki özgün sesi kabul edilir; HI-only elenir. Hesap, sabit key, challenge, uzak eval, yapay görüntüleme sayısı veya rate-limit bypass yok. Kısıt/403 sonrası alan adı değiştirilmez. Yeni backend, bağımlılık veya üretim video pini eklenmedi.

Dört sürüm, küçük/1080p/yüksek/ikinci küçük dengesiyle ve iki resolver ile incelenir. Aynı dosya URL'si tekilleştirilir. Kaynak 10 saniye, main 24 saniye mantıksal bütçede; video3/sub4/EN1 native kotaları ve dört scraper kimliği aynı. Hızlı İzle işi değiştirilmedi. Resmî searchTitles, anime filmlerinde kanonik İngilizce arama için kullanılabilir; The kaldırılması yalnız arama ipucudur. Yanlış ad/yıl gevşetilmez.

Canlı pipeline altı yapımda dokuz yeni MKV ve mevcut TR alternatifleri verdi. Dune: 0,57/0,95/2,07 GB; Inception: 2,50 GB/1920×800 ve 7,59 GB/3840×1598; No Way Home: 0,90 GB/1280×674; Spider-Verse: 0,40 GB/720×302; Interstellar: 0,74 GB/856×480; Your Name: 0,76 GB/1280×720. Ayrıntılı byte/hash/piksel kanıtı compatibility/download-expansion-182.json içinde. Hepsinde gerçek HI+EN var; Your Name'de JA yok, EN dublaj var. Yeni TR dublaj0, TV dosyası0, anime filmi1, anime bölümü0. subtitleBestScore diller arası maksimumdur; TR senkron puanı değildir. Yeni Your Name validation referansı üretim video pini değil.

İlk birleşik tur: NoWay6, Spider2, Dune9, Matrix5, Inception8, Interstellar10, Fleabag2, DeathNote0. Son iki örnekte birçok origin zaman aşımına uğradı. Recovery Fleabag5/DeathNote4/YourName5 verdi; Your Name hazır sonuçlarını 24 saniye deadline'ında korudu. Başarısız tur kanıttan çıkarılmadı. MoviesDrive TV'ye iş açmadığından bu bölüm değişkenliğini yeni adaptörün düzeltmesi veya kesin performans regresyonu gibi sunma. Node testleri sabit kanonik metadata ve gerçek HTTP kullanır; telefon hızı/kararlılığı garantisi değildir.

261 fixture/QuickJS ve Nuvio 0.6.5-beta/23 blob kontrolü geçti. Kanıtlar: download-expansion-182, coverage-182, upstream-182-check. Fiziksel iPhone/Android, tam oynatma/indirme, offline altyazı, senkron ve font testi yok. MPV test ikilisi yalnız .cache içinde. MoviesDrive Game of Thrones/Breaking Bad arama kayıtlarında yıl/IMDb eksikti; Shameless sonuçları ilgisizdi, TV entegrasyonu yapılmadı. Spirited Away0 ve Dune2160 kullanılabilir dosya0; bu başarısız yollar yeni durum olmadan tekrarlanmasın.

1.8.2 yayımlandı: kod be767570da27096bc1bddd0c11d699b68e16dbf1; Windows/Linux Test40557879614 ve Pages40557879693 başarılı. Yedi public varlık HTTP200 ve yerel SHA eşit; github-publication.json güncel.

## 1.8.1 — kaynak incelemesi ve online açıklar

İndirme/4K/TR dublaj önceliği sürüyor. Bu tur yeni uygun indirme veya 4K/TRdub dosyası sıfır; bunu online katkıyla kapanmış sayma. MoviesDrive güncel .beer public search.php -> mdrive archive -> HubCloud -> Pixeldrain literal yolu Dune için gerçek 2071642223byte MKV/1920×804/9325.001s verdi; ölçülmüş HI+EN, embedded EN/ES. Ancak API uzantısız, Nuvio DownloadsRepository .mp4 kaydeder. Gerçek dosya adı path ve ID.mkv aliasları404; mevcut R2 köprüsü bu hostu desteklemez. Entegre edilmedi, yeni helper/backend/hesap eklenmedi. Kaynak 19/21GB 4K linkleri terminal sayfaya ulaştı ama Worker/Pixel SSL_PACKET_LENGTH_TOO_LONG; gerçek4K kanıtı yok.

Purstream yeni genel online adaptörü yalnız fastOnline/all/legacy online'da varsayılan açık (purstreamEnabled). Main dosya aramasına iş/ayar eklenmez, dörtID aynı. Public search -> max3 aynı tür/yıl adayı -> tam sheet internalID/TMDBID/tür/yıl/published/kanonik veya aynıTMDBTR-EN-FRçeviri başlığı -> TV kendi episode endpoint S/E + tam TMDB/S/E media yolu. İlksonuç/fuzzy/titlepin yok. Yalnız free.finepulfe.xyz mevcut movie/tv master HLS yolları, kaynak claimed1080/1440p atılır. HLS online/indirilemez, master EN/FR ses korunur. Kaynak5.5s/fast8s mantıksal, main24s/native3/sub4/EN1 değişmedi; fizikseliPhonegarantisi değil. resolveTranslatedTitles isteğe bağlı FR; eski TR/EN varsayılanı aynı.

Tam canlı adaptör+probe+altyazı turunda NoWayHome,Matrix,Fleabag1x1/2x1,Shameless1x1 beş yeni720pHLS+TR; EN/FRses. MevcutTR/EN harici alternatifler çoğunlukla35puan aynıfilm/bölüm; senkron ölçümü yok. Tur1 kaynakformatfixture eksikleri düzeltildi: search SQL datetime, series sheet başlangıç-bitiş yıl aralığı. Son tur1.75–4.59s Node sabitkanonikmetadata+TR/ENçeviri fixture; fizikselTMDBçeviri/APIanahtarı kanıtı değil. İlk NoWay8sdeadline/1sonuç da araştırma notudur. Dune/Avatar publicID ile player720 doğrulandı ama DuneFRkatalogadı üretimTMDBaliası bu tur kanıtlanmadı; beş adaptebaşarısına dahil değil. DeathNoteaynıID sheet var ama /animes/...premium... yolu mevcut serbestpathallowlist dışında; eklenmedi, yeniAnime0.

Birleşikregresyon Dune7/Matrix5/Fleabag1x1 6/DeathNote4 eski dosya; onlineTRvar. 4başlık için yerel kapsam eşiği geçti; düşükten4Kya tümhedefler tamamlandı demek değil.254fixture/QuickJS, Nuvio0.6.5-beta/20blob drift0, lock değişmedi. Kanıt download-research-181/coverage-181/upstream-181-check.json. Fizikselcihaz/tamoynatım/indirme/offline/senkron/fontyok.

Diğer yeni araştırma: SineMerkez doğru /arama?ara=&s=1 publicJSON; film/IMDbposter bulundu, Epikembed referer ile/yok timeout. CineFreakENOTFOUND, Fib403challenge, PersianTLS, SineWix/Anizium doğrulanmışguestyok. SeiCodeOKru3nullmetadata, SendVid3timeout; SonAnime yeni4Ksesalanıyok. Archive4exactimdb0, TRgenişaramalar ilgisiz/VCD; FilmModuDune1984 doğruelendi, diğerleriHLS. Dışdurum değişmeden aynı başarısız originleri tekrarlama. Eski indirme/online yollar korunur.

1.8.1 yayımlandı: kod 071bda9bba5b12dec1dab157d98a6fb3bd9d5932; Windows/Linux Test40552547300 ve Pages40552547175 başarılı; yedi public varlıkHTTP200/yerelSHAeşit. github-publication.json güncel, dörtID aynı.


## 1.8.0 — film/dizi indirme kaliteleri

Yeni HDRezka genel adaptörü ana grupta varsayılan açık (hdrezkaEnabled). Public arama -> en fazla iki tür/yıl aday sayfası -> aynı IMDb (sayfanın kendi base64/percent kodlu IMDb bağlantısı), kanonik başlık ve yıl -> yalnız özgün ses veya açık Türkçe çeviri -> çevirinin kendi tam S/E listesi -> ücretsiz literal MP4 URL'leri. Hesap, Cookie, sabit key, challenge/PoW, remote script/eval yok. HTML MIME'lı JSON yalnız kendi kesin AJAX endpointinde bounded JSON.parse ile okunur. Premium etiket/kayıt, camrip/reklam/director sürümü ve kısa teaser reddedilir; gizli çeviri ID zorlanmaz.

Ad farklıysa resolveAlternativeTitles aynı TMDB kimliğinden US/GB/TR kayıtlarını yükler; yalnız IMDb/yıl zaten doğruysa, bir aramada bir kez. Üretimde başlık pini/fuzzy fallback yok. Dune:PartOne alias doğrulama fixture'ında bilinen sabit referanstır; gerçek telefon TMDB alternatif başlık API yanıtı sınanmadı. TMDB public titles sayfası bu araçta erişilemedi. Yanlış IMDb/yıl/ID ve başka bölüm kabul edilmez. Kaynak4ücretsizvariant/çeviri, en fazla2ses; yüksek/küçük/ikinciyüksek/ikinciküçük sırası, gerçek piksel üstündür. Keşif10s/main24s/native3/sub4/EN1 aynı. Dört scraper ID korunur; yeni helper/backend/hesap/videoPin yok.

Birleşik ana turda 6 film/bölümde 24 yeni MP4+TR (NoWayHome,Dune,Matrix,Inception,Fleabag1x1,GoT1x1 her biri4). Ek Fleabag2x1 üç ve BreakingBad1x1 dört: 8 örnekte31 farklı boyutlu/hash doğrulanmış MP4+TR; 58976791–3066517972byte, gerçek240/360/480/720p. 1080 kaynak etiketi yaklaşık1280piksel/720p çıktı; 4K/Ultra/2K premium atlandı. Yeni canlı4K ve TRdub sıfır. Ses source-original/kanonik dil ipucudur, ölçülmüş EN veya yeniTRdublaj kanıtı değildir. Source pairedEN çoğunlukla90score; subtitleBestScore diller arası max, TR puanı gibi sunma. TR gövdeleri bulundu; görsel senkron yok.

Ana tur toplam dosya sayıları: NoWay5, SpiderVerse2 (yeniHD0), Dune7, Matrix5, Inception6, Fleabag1x1 6, Shameless0, GoT5, DeathNote4 (yeniHD0). Yeni Matrix dosyaları önceki boşluğu kısmen doldurdu. Bir tekrarda Dune24s/0: HDCDN, Archive replikaları, Goojara ve başka originler timeout; bu başarısızlık kanıtta korunur. Sonraki sıralı karşılaştırmada HDkapalı Dune3/7497ms; açıkrecovery6/9749ms, HD4+eski2. Bu kontrollü ağ veya iPhone hız garantisi değildir. Matrix tekrarHD3, Fleabag2x1HD3, BreakingHD4. 31 tarihsel dosya örneği her tekrarda31 anlamına gelmez. Eski online/yüksek dosya yolları silinmedi.

Coverage helper düzeltildi: iki kırpılmış480p iki kalite sayılmaz; pixelGroups ve pGrades ayrı. externalTurkishTracks artık gerçekTRadedi, externalTrackCount tüm harici; önceki179raporlarda eski yanlış isim notunu koru.248check/gerçekQuickJS geçti; Nuvio0.6.5-beta/20blob drift0, lock değişmedi. Kanıt download-expansion-180/coverage-180/upstream-180-check.json. Fiziksel cihaz/tamoynatım/indirme/offline/senkron/font testi yok.

Araştırma: HDHub göz ardı edilenPixel/10Gbps publicyollar metadata404 veyaWorkerSSL_PACKET_LENGTH_TOO_LONG; curl35 de aynı, TLS koruması kapatılmadı. Jet.net searchtimeout, FilmEkseni search404, Cizgi searchtimeout; adapter eklenmedi. Archive4K sonuçları trailer/clip; Sintel0. Shameless HDRezka doğru2011/IMDb ama yalnız RU/UA/KA çeviriler, özgün/TRyok; boşluğu gizlemek için ses uydurma. Animecix language=tr tekbaşınaTRses değildir. Aynı başarısız yolları yeni durum olmadan tekrar döndürme.

1.8.0 yayımlandı: kod 7ea52b8609fa1e236147bff1d359753b37be1be2; Windows/Linux Test 40522695904, Pages 40522696038 başarılı; yedi public dosya HTTP200 ve yerel SHA eşit. github-publication.json güncel.

## 1.7.9 — küçük film ve bölüm dosyaları

Yeni Goojara genel film/dizi adaptörü ana grupta varsayılan açık (goojaraEnabled). Public anonim oturum ve sayfanın kendi nonce'u ile normal arama yapılır; kullanıcı çerezi, hesap, kopya sabit key, challenge çözümü veya uzak script çalıştırma yok. Tam başlık/yıl; filmde IMDb; dizide üst kayıt, seçilmiş sezon ve tam bölüm, breadcrumb ve oynatıcı dosya adı birlikte kontrol edilir. Dosya başına gerçek Range/konteyner/byte/piksel/süre/hash ve mevcut TR/EN eşleştirmesi. Keşif payı 12s; ana bütçe 24s, native video3/altyazı4/EN1 değişmedi. Dört scraper kimliği korundu; yeni helper/backend/hesap/video pini yok. Geçici oturum ve imzalı adresler kalıcı tutulmaz.

Altı yeni doğrulanmış MP4 örneği: Dune 506588493 byte/852×362; Spider-Verse 1178669652/850×356; Fleabag1x1 120769545/853×476; Fleabag2x1 94263471/850×356; GoT1x1 777811986/1280×720; BreakingBad1x1 361196120/853×480. Hepsinde hash ve mevcut TR altyazı var; gerçek piksele göre GoT720p, diğer beşi480p. Dosya adı 720p/1080p iddiası piksel kanıtını geçmez. GoT HCSubs işaretli: dili bilinmeyen sabit altyazı bildirimi, kartta Sabit altyazı; görsel doğrulama veya temiz altyazı kanıtı değil. Yeni TR dublaj ve 4K doğrulaması sıfır. AudioLanguages boş: EN fallback ölçülmüş ses demek değil.

Birleşik 11 başlık/bölüm: Dune3, Spider-Verse2, Fleabag1x1/2x1 üçer, GoT1, BreakingBad3 dosya. Eski Archive seçenekleri yeni sağlayıcı başarısı sayılmaz. Fleabag1x1 ve GoT tekrar geçti; Dune önce tekil turda CDN timeout, sonra geçti. Matrix0 ve Shameless0 dosya açığı sürüyor; Inception2 eski dosya var, yeni CDN timeout. NoWayHome kaynak oyuncu yılı2022/kanonik2021; ShamelessUS üst kayıt2010/kanonik2011 reddedildi. Yılı veya IMDb bağını gevşetme. Eski online yollar korundu. Node süreleri sabit metadata ile yaklaşık3,4–9,9s; iPhone garantisi değil.

238 fixture/gerçek QuickJS testi geçti; Nuvio0.6.5-beta/20 kilitli dosyada drift0, lock değişmedi. compatibility/download-expansion-179.json, coverage-179.json, upstream-179-check.json. Coverage eski piksel-grup gate'i iki farklı kırpılmış480p'yi iki kalite sanabiliyor: rapor artık gerçek p sınıflarını ayrıca ayırır; tam kapsam tamamlandı denmez. externalTurkishTracks eski test yardımcı alanı aslında toplam harici TR+EN; kanıtta externalTrackCount diye düzeltildi. subtitleBestScore diller arası max; TR'ye özgü senkron puanı değildir.

Kod commit'i sonrası iki film tekrar tarandı: Dune yeni Goojara dosyası aynı506588493byte ile tekrar geçti, toplam3dosya. Spider-Verse yeni aday probe'da geçmedi; yalnız eski Archive2016133619byte/1920×800 kaldı. Altı yeni örnek tarihsel başarıdır, her tekrarın sonucu veya kararlılık garantisi değildir. postCommitRepeat kanıtı iki JSON raporda bulunur.

HTTP publicCookieRedirectOrigin yalnız açık anonim katalog oturumuna opt-in; manual redirect'te çerez düşer, Authorization her zaman reddedilir, seçenek fetch'e geçmez. iOS otomatik yönlendirmede fiziksel header aktarımı sınanmadı, JS garantisini native'ye yayma. Video sonucu yalnız Referer taşır. Fiziksel cihaz/tam oynatım/indirme/offline/senkron/font testi yok.

1.7.9 yayımlandı: kod 9cc51c8c95ad77579812f2818541ad512e92e6d9; Windows/Linux Test 40516316789, Pages 40516317132 başarılı; yedi public dosya HTTP200 ve yerel SHA eşit. github-publication.json güncel.

## 1.7.8 — indirme önceliği ve kısmi film arşivi

Kullanıcı önceliği indirme/dublaj/altyazı/4K kapsamını büyütmek. Yeni RareFilmm genel film adaptörü main'de varsayılan açık, rarefilmmEnabled. TV/anime atlanır. Tam kanonik başlık/yıl; arama h2 ve primary article iframe; oynatıcının kendi ID/başlık/durum/süre kontrolü; gerçek Range/konteyner/boyut/piksel/hash. Public data-options JSON okunur; script/eval/login/challenge yok. Üç variant: yüksek/küçük/orta, kaynak keşfi8s, main24s/native3/sub4/EN1 değişmedi. Yeni scraper/helper/backend/hesap/videoPin0; dörtID aynı. MP4 uzantısız URL native varsayılan.mp4 ile uyumlu, imzalıadres aramalar arasında tutulmaz.

Son canlı tur: Hush-a-Bye Baby3dosya150702891–334799252byte/240-360-480p/ENpaired90/TRyok/ENhard; GüneşeYolculuk3dosya238514374–975107840byte/240-480-720p/TR35filmlevel+EN65/ENhard; Yol3dosya256668430–958648903byte/240-360-480p/TR66duration. 9gerçekMP4/hash, tekrar9aynıbyte/piksel/süre (repeat autoSubtitlesfalse, hash tekrar karşılaştırılmadı). Güneş/Yol TR özgün ses; yeni TR dublaj diye sunma. Güneş kaynaktan TR/KU/NL, HushEN/GA. EN görüntüde etiketi yalnız açık hard bildirimi; Yol player ENG SUBS tekbaşına hardkanıtı sayılmadı. Kayıtlı testmetadata ID/IMDb bağlı sabit referans; günler sentetik1Ocak yalnız bilinenyılı taşır, gerçekTMDBAPIgünkanıtı değil. Türksenkron fiziksel doğrulanmadı.

Yeni downloadFirst varsayılanaçık: indirme/online ayrımı maxResults uygulanmadan önce; boyut/kalite/grup her tür içinde. false eski karışık sıra. KüçükHLS büyükdosyayı ilk20dışınaitemez. Native dosyaadı sorgu/hashöncesiuzantı; query .mkv yanlış kaydetmeyi gizlemez; gerçekuzantısızMP4korunur. Nuvio0.6.5-beta20kilit drift0; kilit değişmedi.229check/QuickJS.

Regresyon5başlık: Dune2/Fleabag2/DeathNote4dosya; Matrix/Shameless0dosya+onlineTR. Node3,4–6s sabitmetadatayla, iPhonegarantisi değil. Yeni canlı4K0/TRdub0; genel film/dizi/anime indirme hedefi açık. MoviesMod yeni.meme publicnormalformlar Matrixgerçek502MBMKVyeulaştı amaRange200/tümgövde+uzantısız/HIonly; nativeyeeklenmedi. UHD.beauty Dune4K22,62GBGenerateUnknownerror; MatrixResumeUploadinprogress hazırdosyadeğil. HDHub5workerNodeağhatası; fullhd403,sezon/jet/nkiri/CTGağhatası,Sibnet403. Aynı düğümleri yeni durum yokken tekrarlama. Kanıt compatibility/download-expansion-178.json,coverage-178.json,upstream-178-check.json. Fizikselcihaz/tamoynatım/indirme/offline/senkronyok.

1.7.8 yayımlandı: kodfa935e2aca48cfb1c324a942971272c9c10e2b42; Windows/Linux Test40509886549, Pages40509886492 başarılı; 7publicHTTP200/yerelSHAeşit. github-publication.json güncel.

## 1.7.7 — kaynaklar, hız ve depo düzeni

Yeni kullanıcı önceliği film/dizi/anime indirme ve düşükten4K'ya gerçek seçenekler, ses/dublaj kapsamı, hız ve profesyonel repo görünümü. Yeni genel MP4/MKV adaptörü bu tur doğrulanmadı; bunu HLS ile kapandı sayma. Eski kaynak/ayar kimlikleri3 korunur; dördüncü ID nuvio-tr-hd-fast-online, Hızlı İzle, movie/tv/HLS, varsayılan açık. HDFilmDelisi main'den bu gruba taşındı; yeni DiziBal da yalnız fastOnline/all'da. Main PlayIMDb/VixSrc/DiziYou/DiziBak/FilmModu ve dosyaları korur. HDF/DiziBal iki grupta yinelenmez. Native completion birleştirmesi kullanılır, yeni satır-callback yok. Yeni satırın telefonda etkinliği kontrol edilmeli; fiziksel cihaz yok.

DiziBal public suggest -> exactname/year/type -> canonical page + exactheading/S/E -> public player JSON -> aynı gerçek HLS endpointinde format=.m3u8. Ana sayfa SEO mp4 vs kullanılmaz. Pilavyerplay root/playN kökeni sayfadan alınır; accessCode/yanlışplayerbaşlığı/dışhost reddedilir. Movie release başlığı exactoriginal+year ise ipucu olarak korunur; gerçek HLS pikseli üstündür. Katalog Türkçe adında yalnız aynıTMDBID translations tr/en. Fiziksel ses/senkron kanıtı değil. Sabitçeviri test referansları yalnız validation/; üretime yeni film/bölüm pini yok.

DiziBal gerçek kaynak tekil: Fleabag1x1 TR/EN VTT, Shameless1x1 TR VTT, DeathNote1x1 TR VTT; Matrix/Inception HLS TR/EN ses ve TR VTT. Yaklaşık0,6–1,2s Node kaynak yolu; bazı HLS'de piksel yok. Bunlar online, yeni indirme değil. Üçeski grup/ID korundu; yeni backend/hesap/key0. Kaynak testleri sabitkanonikmetadata/çevirireferansı; gerçektelefonTMDBanahtarı sınanmadı.

Hız: sourceJobs keşfi bitince pending probe/altyazı kuyruğuna bırakır, kaynak slotunu tutmaz. Physical media3/subbody4/EN1 perinvocation aynı. Title subtitle lookup9s->4,5s; hash yalnız katalog JSON subtitles array yanıtı verdiyse başlar (boş array sağlıklıdır). Hash/tek gövde cache korunur. http.scope, ortak failure/nativelease durumunu paylaşır; HDHub keşif8s/DiziBal7s, fastOnline top8s. Bu fiziksel iPhone iptali veya süre garantisi değildir. İlk5 HLS sınırı kalktı; master zaten16varyanta sınırlı, ekchildisteği yok. Ayrı sesli profile video-only URL döndürme.

README ve kullanıcı belgeleri ürün odaklı yenilendi, geçmiş changelog/uyumluluk docs/arsiv'e alındı; hafıza korunur. GitHub About/homepage/topics güncellendi; issue/PR formları ve CONTRIBUTING eklendi. Branch aynıcodex/publish-nuvio-tr-hd. Nuvio0.6.5-beta yeni release bugün: releasecommitaf58a32b05741963beec861255f5b18f7ede69cf/tree20blob eski lock ile aynı; manueldenetim sonrası lockrelease/headmeta güncellendi. Tekrar verify başarılı; sourceDrift0,222check/QuickJS. Fizikselcihaz/tamoynatım/indirme/offline/senkronyok. 1.7.7 yayımlandı: kodfe0eed0d323268f186a3f17e85612de2e1bc18f4; Windows/Linux Test40499840365, Pages40499840426 başarılı; 7publicHTTP200/yerelSHAeşit. github-publication.json güncel.

## 1.7.6 — 27 Ekim, kartlar ve TR dublaj

Güncel kullanıcı talimatı eski zorunlu bilinmiyor/?/~ görünümünü geçersiz kılar: kartlarda en olası destekli tek değer; sıfır kanıtta alan boş, rastgele sayı yok. qualityChoice/probableSize, gerçek piksel/byte önceliği; dosya/kaynak/originalLanguage ve bitrate/codec/süre modelleri yalnız sunum ipucu, doğrulanmış piksel değil. Kırpılmış1920×800=1080p,1024×512=512p; p+tam piksel. Dil TR>EN>FR>ES>DE…HIson,5+N; ses ve altyazı ayrı. ÖlçülmüşHI-only üzerine EN ekleme.

Yeni HDFilmDelisi genel film adaptörü ana sağlayıcıda varsayılan açık hdfilmdelisiEnabled; yeni scraper/backend/account/videoPin0. Public arama exactoriginal/year/IMDb ve publicfilmJSON-LD; SEO sahteMP4 kullanılmaz. Sayfanın kodlanmış public literal oynatıcı verisi JS içinde çözülür, script/key/license kopyası yok. Aynı exactHLS uç noktası ?format=.m3u8 ile probe edilir ve native indirilebilir filtresi dışlar. Dune/Matrix/NoWayHome TR/EN ses+TR altyazı HLS listelerinde bulundu; bu yeni dosya değil, sahne/dil gövdesi/senkron kanıtı değil. Sourcealone0,5–1s; bütünarama/cihaz garantisi değil.

HDHub MB/MiB/GB/GiB iç sıra düzeltildi; aynı12release bütçesinde küçük/yüksek/büyük interleave, en yüksek dosya adına göre probe sırası yalnız ipucu. Nativekota/scheduler/boyut üst sınırı değişmedi. Birleşikson: Dune2dosya+TR/2piksel10,5s; Fleabag2dosya+TR/tekpiksel6,2s; Shameless0indirme8,6s. Yeni genel MP4/MKV sağlayıcısı0; eskiArchive dosyalarını yeni başarı sayma. HDFilmCehennemi/FilmMakinesi403, DiziPal2140ağhatası, Vidmodyağhatası,Sinema yönlendirme/kanıtyok,PuhuTVsabitkeyyolukullanılmadı. Aynı bozuk yolları tekrarlama.

210check/QuickJS; Nuvio0.6.4-beta/güncelaf58a32b05741963beec861255f5b18f7ede69cf,20lockeddrift0,kilitdeğişmedi. ÜçID aynı. Fizikselcihaz/tamoynatım/indirme/offline/senkronyok. compatibility/cards-and-dub-176,coverage-176,upstream-176-check ve docs/KARTLAR_VE_DUBLAJ_176.md. 1.7.6 aynı adreste yayımlandı: kodc785f7544cdc94de70f7c4c33db63bedf07814b2; Windows/Linux Test40423385497, Pages40423385471 başarılı; altıpublicHTTP200/yerelSHAeşit. compatibility/github-publication.json güncel.

## 1.7.5 — 27 Ekim, film/dizi indirme odağı

Yeni Waploaded genel adaptörü ana sağlayıcıya eklendi; varsayılan açık `waploadedEnabled`. Yeni scraper yok; üç kimlik/ayar korunur. Ücretsiz/hesapsız; yeni PC/backend/film-bölüm pini yok. Kaynağın araması boş döndü; film ve dizi sitemap'leri yalnız son güncellenen 50'şer kayıt içeriyor. Bu **kısmi güncel liste**, tam arşiv veya Dune/Fleabag/Shameless çözümü değildir. Başarılı küçük indeks aynı JS ömründe 5 dakika tutulur, imzalı adres tutulmaz.

Kimlik: tam kanonik ad/yıl, açık IMDb çelişkisini reddetme; TV üst kayıt/sezon/bölüm zinciri. Film alternatif yılı yalnız gerçek TMDB release_dates + aynı açık IMDb. Normal public bilet POST ve yanıtın kendi kodlama anahtarı kullanılır; native atob/C-string NUL kesilmesi QuickJS testinde görüldü, binary çözüm JS içinde kaldı. Yayıncının son dosya adı segmenti .mkv/.mp4 kabul ediyor; bu tam URL gerçek Range/konteyner/byte/piksel/süre/hash ile doğrulanıyor. Kaynak sayacı episode range sanılmıyor; gerçek bölüm aralığı reddediliyor. HLS yine indirilemez.

Southland Tales: 421.697.346 byte, 1024×512, 8.682,751s, hash0a6c46f98bbaf195; dört TR ve bir EN SRT, 35 puan/film düzeyi; senkron belirsiz. Kaynak2006/kanonik2007: canlı test **verilmiş festival tarihi olan sabit metadata** kullanır; güncel TMDB yanıtının 2006'yı içerdiği doğrulanmadı. Telefonda gerçek release_dates olmadan bu yıl aşılmaz. Heartland S20E04:169.427.901 byte,1024×512,2.651,044s,hashd0ea16b14bb14ea3,EN ses/gömülüEN ve hariciEN69;TR yok. S20E01 dosya CDN timeout oldu.

Diğer varsayılan kaynaklar açık ve köprü kapalı birleşik Node testinde Wap dosyaları korundu; 10,1/11,2s, online HLS de var. Eski Archive seçenekleri kaldı. Regresyon Dune2 dosya+TR, Fleabag2 dosya+TR/tek piksel grubu, Shameless0 indirme. Bunları yeni kaynak kapsamı sayma.199test/QuickJS;Nuvio0.6.4-beta/güncel168aeaf3477edd42129f63252a7746d56de81d93,20dosya drift yok. Kanıt download-research-175/coverage-175/upstream-175-check. Fiziksel iPhone/tam indirme/offline/senkron yok. 1.7.5 yayımlandı: kod327a3765269ef2d1b8059bf6d43696bc76470630; Windows/Linux Test40419829204 ve Pages40419829111 başarılı. Altı public varlık HTTP200/yerelSHA eşit; github-publication.json güncel.

## 1.7.4 — 27 Ekim, kısmi kapsama izin

Kullanıcı birkaç seri/bölümde sağlam çalışan sağlayıcıları da kullanmamızı istedi. Bu talimat eski “birden çok bölüm/birleşik kararlılık yoksa varsayılan açma” kapısının önüne geçer; yanlış kimlik/yıl/bölüm veya sahte dosya kabul edilmez. YeniID nuvio-tr-hd-extra-anime, TV, varsayılan açık; ana+animeID/ayarları aynı. AniMOM bu bağımsız taramaya taşındı, eskiAnime’de tekrar çalışmaz. Yeni SeiCode/MP4Upload genel adaptörü: tamtmdbID/ad/yıl/ilkdate ve açıkS/E, yalnız gerçekVideo.jsMP4, fallbackbaşkabölüm yok.

CanlıSeiCodeSHIBOYUGIS1E3:293996724byte/1920×1080/1456,914s/hash8acf34a189bc23f8;E11:291531575byte/1920×1080/1465,959s/hash623b30874f041a0b; ENvar/TRyok. İkisindeek5,351/4,657s, olağananime20,013/15,371s ayrı. E2a3başarısız. DN1birparalelturAniMOM0,36GB+TR/EN, pikselnull; DN2veDN1tekrarındaek0; olağan4seçenekkorundu. Hepsikararlı/tümsezon/TReşleşti deme. Webflixsonpozitifyol451oldu,eklenmedi.

Ekprobe1,diğer3 herinvocationiçin; appgenelitoplamkotası değildir. Ekmetadata3s,baş MP4/Range/size geçerseisteğebağlımetadatabaşarısızlığıdosyayıdüşürmez; kalite/hashuydurulmaz. Zorunlusüre/pineskiadaylardakorunur. BoşekdosyaaltyazıAPIsorgusuaçmaz. DiziYou/FilmModuHLSkapalıgerçekMP4taramasıfixturebugfix; yenicanlıfilm/dizikaynağısayma.189check/QuickJS;20upstreamdriftyok. docs/KISMI_KAYNAKLAR_174.md,partial-sources-174.json. YeniPC/backend/hesap/videoPin0. Fizikselcihaz/tamindirme/offline/senkronyok.

**1.7.4 yayın tamamlandı:** kod c6815144c5586d999f5509d907ef41c9f820d7f3; Windows/Linux Test40414456692 ve Pages40414456949 başarılı.189test/QuickJS; altıpublicvarlık HTTP200/yerelSHAeşit. Aynı manifest/iki eskiID ve üçüncü nuvio-tr-hd-extra-anime açık. compatibility/github-publication.json güncel. Film/dizi dosya açığı sürer; source/QuickJS kanıtı telefon testi değildir.

## 1.7.3 — kaynak araştırması ve gerçek MP4 metadata

Varsayılan yeni kararlı film/dizi dosya sağlayıcısı0. AniMOM/YourUpload genel anime adaptörü tekil DeathNoteS01E01’de356493310byte/1280×720/1390,661s MP4+dörtTR68–69 puan verdi; başka bölüm ve birleşik aramalar kararsız, bu yüzden animomEnabled===true ile deneysel/varsayılan kapalı. Sezon/episode tahmini yok; yeni pin/hesap/backend0. Webflix tek AoT dosyası doğrulansa da film/TV451/5xx; SineWix/Anizium401, Nakios timeout, Movix embed/UqloadHLS+downloadSecurityerror/Dood403, VidZeeHLS, Soaperforsale/HydraBacksoon, Anizm/Sibnet403. Anahtar/imza/koruma aşılmadı.

Gerçek kod: büyük moov için gerçek mdat kutu sınırına en fazla1 ek<=256KiBRange; video handler/tkhd ile piksel. Sonraki Range’ler ilk byte’ın gerçek CDN adresinde kalır; URL/boyut/ETag koruması sürer. Deneysel YourUpload7s mantıksal pay/yalnız ağ hatasında1resmi yenileme; auth/HTML tekrar yok, toplam bütçe/native3/altyazı4/EN1 aynı. 178test/QuickJS;20upstream drift yok. source-pool/fair-scheduling denemesi üretime alınmadı; mevcut FIFO/kotalar aynı.

Canlı Dune1/Fleabag2 dosya ilk; Dune1/Fleabag1 tekrar. Archive ağ arızaları açık. DN ham6 çift/farklı4, mevcut kaynaklar; AniMOM birleşik turda0. Kapsam arttı/kararlı diye sunma. compatibility/download-research-173.json; fiziksel cihaz/tam indirme/offline/senkron yok.

**1.7.3 yayın tamamlandı:** kod a46d6838c257d7a21320e432a0c6be766b24fadd; Windows/Linux Test40391651511 ve Pages40391651671 başarılı.178test/QuickJS; beş public varlık HTTP200/yerelSHA eşit. compatibility/github-publication.json güncel. Aynı manifest/ID’ler, AniMOM varsayılan kapalı; film/dizi kapsamı hedefi açık.

## 1.7.2 — tek kart düzeni ve TR/EN

Kullanıcı her satırın aynı alanları göstermesini, TR yok yerine TR altyazı yok yazılmasını ve İngilizce altyazının aynı kontrollerle eklenmesini istedi. Kalite/GB/ses/altyazı her zaman doludur; bilinmeyen bilgi uydurulmaz. Boyut decimal GB (10^9 byte), iki hane/Türkçe virgül; HLS ~ veya ≤~ ve değişken/bilinmiyor ayrımı sürer. Ses:EN ile TR/EN altyazı ayrıdır; Animecix uzun kredisi kart adından çıkarıldı.

Yeni EN homes servisi ve eşlenmiş DiziYou/Animecix/Archive/dizin/JSON/Stremio EN SRT/VTT. MKV/HLS gömülü diller tespit edildiği ölçüde gösterilir. Aynı scoreSubtitle motoru; kanonik farklı dil adları yalnız kimliği bağlı sorguda; her dil4 seçenek (toplam8), TR önce. TR zorunlu EN-only ile geçmez. Otomatik aday bütçeleri TR12/EN8, hash dil başına3; ortak gövde native4, EN fiziksel ve mantıksal en fazla1. body cache arama içinde paylaşılır, nativeGroup fetch’e gitmez. Aynı URL farklı açık headers ile farklı dil gövdeleri korunabilir; aynı içerik aynası iki dil sayılmaz.

168 test/gerçek QuickJS;20 kilitli upstream dosyada drift yok. Native0.6.4-beta parser dil/string/liste alanları ve kart sırası kontrol edildi. Canlı Dune/Fleabag/DeathNote çift dilli; Dune2/DeathNote2 dosya+TR/EN. Fleabag Archive ilk1/tekrar0 indirme, ağ/Range zaman aşımı; düzelmiş veya korunmuş2 dosya denmez. compatibility/subtitles-and-cards-172.json. Fiziksel iPhone/tam oynatma/iki dil birlikte indirme/offline/sahne senkronu yok. Altyazı cache tam gövde yerine biçim/son cue/içerik parmak izini saklar; aynı gövde farklı kalite için yeniden çözülmez.

**1.7.2 yayın tamamlandı:** kod f6cdc270f3534d528bfd1df53834a8f23902a23b; Windows/Linux Test40383064585 ve Pages40383064008 başarılı. Beş public varlık HTTP200 ve yerel SHA eşit; compatibility/github-publication.json. Aynı manifest adresi/ID’ler; yeni video sağlayıcısı0, fiziksel cihaz testi yok. Kullanıcı için Pluginler ekranında mevcut depoyu yenilemek yeterli.


## 1.7.1 indirme araştırması — 26 Ekim 2026

**1.7.1 yayın tamamlandı:** kod37c70e5817f0c303a6fa278af3b8b58385686c2e; Windows/Linux Test40377335403 ve Pages40377335426 başarılı.156 test/QuickJS; beş public varlık HTTP200+yerel SHA eşit. Aynı kurulum adresi/ID’ler. Yeni çalışan indirme sağlayıcısı0; kapsam/fiziksel test hedefi açık.

Kullanıcı harici ses birleştirmeyi bıraktı; kendi içinde uygun ses olan kaynaklarla devam. Font için uygulama kodunu değiştirmeden mevcut harici VLC yolu0.6.4-beta kaynaklarında doğrulandı; VLC font seçer ve iOS bridge request’teki ilk subtitle URL’sini alabilir. Native hazırlık addon/language/local subtitle yoluna bağlı; bizim pluginin ilk TR’si kesin aktarılır veya offline sorunsuz demeyin. Fiziksel telefon yok. docs/IPHONE_TURKCE_FONT.md. Dahili Nuvio fontu hâlâ pluginle seçilemiyor.

**Bu tur yeni çalışan indirme sağlayıcısı doğrulanmadı.** RedFlix12embed, ShowBox/FebBoxpubliclistsonrasılogin, CinemaCity/Webteizle/HDHub4u-search403, eskiDiziBoxbölümleri404,6Workeruçdosya ağ hatası. MoviesDrive güncelsearch.php çalışıyor ama MatrixkurtarmaHubCloudqueryHarryPotter2009döndürdü; yanlışfilm reddedildi. Hiçbirinden artış diye sonuç eklenmedi. Publicformgeçiciparametreleri/anahtarlar commit edilmedi. Yeni account/helper/pin yok. Aynı başarısız yolu dış durum değişmeden tekrar tekrar denemeyin; dosya GET yolunu önce doğrulayın, sonra genel katalog bağlayın. compatibility/download-research-171.json ve docs/INDIRME_ARASTIRMASI_171.md.

Gerçek kod: ayrıHEAD kalktı, boundedGETboyut/format/piksel/auth koşulları sürer. NativeBitmemişmedia-probe3 lease hamfetch bitene kadar tutulur; subtitle4 ayrı, nativeGroupfetch’e gitmez. Bu fiziksel iPhone süre garantisi değildir. KaynakMP4adlı uzantısız aday doğrudan probe; MKV/HLS/HTML MP4 yapılmaz.156test/QuickJS;20upstream dosya drift yok. Yayın/CI/Pages/public SHA tamamlandı. Canlı Dune2/Fleabag2 dosya+TR korunur; Shameless online+TR/indirme0; AoT9MP4/TR/3piksel. Fiziksel cihaz yok.


## 1.7.0 genel sağlayıcı çalışması — 26 Ekim 2026

**1.7.0 yayın tamamlandı:** kod ab9f1391df6a5a2d4a12838d3ebe417f975ab6f6. Windows/Linux Test ve paket40370600453, Pages40370600251 başarılı;153 yerel test/QuickJS ve beş public varlık HTTP200+yerel SHA eşit. Aynı manifest adresi/kimlikler; compatibility/github-publication.json. Kapsam/fiziksel test hedefi tamamlanmadı.

Kullanıcı artık tek tek film pinleri/görüntü senkron incelemelerini ana yöntem istemiyor. Yeni yardımcı PC/sunucu/backend yok; topluluk depolarından fikir edin, uygulamalarını kopyalama. Bu talimat eski PC remux önerilerinin önüne geçer. Şu an goal aracı null; eski “aktif goal” ifadeleri tarihsel, otomasyon/goal oluşturma yetkisi değildir.

DiziYou, DiziBak, FilmModu, SonAnime genel adaptörleri eklendi; Animecix kanonik çok dilli ad eşleşmesi ve genel Archive TV tam bölüm araması. Yeni video pini yok. SonAnime MP4 gerçek480/720; AoT genel test9 MP4/üç ölçülen piksel/TR. Film/dizi yeni örnekleri HLS’dir, indirilebilir sayılmaz. Eski dosya kotası küçülmez;40 aday/3 probe,4 altyazı temel fetch sınırı sürer. Mevcut pin metadata’sı genel aramayı beklemeden başlar. EN/TR/JA kodları, kaynak iddiası ?, önerilen seste özgün/TR/EN tercihi; boyut/kalite sırası korunur. Aynı hash/boyut/piksel aynaları birleşir; ES sabit altyazı ses diline dönüştürülmez.

Yılsız tam TV release puanı, sentetik adın güçlü kanıt sayılmaması,65–69 süre yakınlık tahmini ve mojibake eleme. Remote altyazı gövdesi onarılmış değildir. iOS eksik glif sorunu plugin ABI’siyle çözülmez; patches/nuvio-ios-subtitle-font.patch0.6.4-beta üzerinde git apply --check geçti, uygulama derlenmedi/kurulmadı. Ayrı sesURL/mux yok.

153 test/QuickJS;20 upstream dosya drift yok, güncelHEAD7de46ead80c28ccd008cfd92bd69947e487992d0; lock değişmedi. Kapsam tam tur12online/10küçük, GOT/Breaking Bad çoklu-hosttimeout; tekrar online+BDdosyaları döndü. Son gözlemler14online/11küçük/10temiz/6kaynakölçütü, tek kesintisiz tur gibi sunma. Matrix/Shameless/GoT indirme eksik. Fiziksel iPhone/tam film/indirme/offline/senkron yok. Yayın/CI/Pages/public SHA tamamlandı.


## 1.6.4 çalışma durumu — 26 Ekim 2026

**Yayın tamamlandı:** kod b673412696a172a5f77967558a8bdaf9aa7ff4fb. Windows/Linux Test ve paket 40335362672 ve Pages 40335362557 başarılı. 140/140 yerel test/QuickJS; beş public varlık HTTP200 + yerel SHA eşit. Aynı manifest adresi ve kimlikler. Kanıt compatibility/github-publication.json. Aktif goal açık; kaynak ve fiziksel test eksikleri sürer.

Önceki goal turu ilerlemeydi: 1.6.3 yayımlandı ve yeni adaylar araştırıldı. Bu turda Breaking Bad S01E01 (329 MiB MP4 / 465 MiB MKV), Inception (830/861 MiB MP4) ve Fleabag S01E01 MP4 türevi (155 MiB) kesin dosya pinleriyle eklendi. Fleabag S02E01 (147/604 MiB) iki kanonik örnekle doğrulandı ama görüntüye işlenmiş İspanyolca altyazı var; ES görüntüde etiketi, önerilende temiz online önceliği ve temiz kapsam hedefine saymama uygulanır. Diğer sezon/bölümlere onay taşınmaz.

Canlı 14 vakada online+TR14, küçük dosya+TR11, bilinen yabancı sabit altyazısız küçük dosya+TR10, bütün kaynak ölçütleri6. Matrix, Shameless ABD S01E01 ve GoT S01E01 indirme hâlâ sıfır; Spider-Man ek kaliteleri ve Inception/Fleabag S01E01 ikinci çözünürlük eksik. compatibility/coverage-164.json / content-164.json ve docs/ALTYAZI_VE_DIZI_164.md. İlk tam tur Dune’da yavaş altyazı yüzünden dosyalar TR’siz kaldı; bu saklanmadı, altyazı bekleme hatası düzeltildi ve yeni tam tur ölçüldü. Node sabit TMDB referansı, fiziksel telefon değildir.

Altyazı API grupları ve tekil geçerli gövdeler onBatch/onTrack ile sağlayıcı içinde hemen korunur; daha güçlü sonuçlar sonra birleşir, aynı gövde tekilleşir. Native ABI’ye canlı liste alanı eklenmedi. Toplam12 URL, hash varsa başlangıçta8 genel+4 güçlü; dört dosya bulunmamışsa kalan kapasite açılır. http.subtitlePool mantıksal iş, http.fetchNetwork subtitle-body kotası alttaki native fetch bitene kadar tutulur (4); nativeGroup fetch seçeneklerine aktarılmaz. Abort yok sayılan simülasyon kotayı geçmez; iOS fiziksel60s/job-drain riski sürer.

Görüntü geliştirme aracı scripts/verify-archive-content.mjs ve content-fingerprint.mjs: UUID çalışma klasörü, sabit/karanlık örnek reddi, sıralı iki hareketli sahne, hassas25fps referans, display-width/16:9 crop ile letterbox farkı giderilir. Önceki araştırmada geçici dosya adı çakışması fark edildi; o yeni aday raporları kullanılmadan ayrı çalışmalarda yeniden üretildi. 1.6.3 bu adayları içermiyordu. Görüntü eşleşmesi altyazı offset’i veya kurgu/ses/senkron kanıtı değildir. Çekilen kareler commit edilmedi; yalnız sayısal özet/hash var.

1.6.4 kod/manifest/build hazır; son check140/140 + QuickJS. Güncel0.6.4-beta ve20 kilitli dosya drift yok; upstream-164-check.json. 1.6.4 CI/Pages/publicSHA tamamlandı; yayın kanıtı güncellendi. Aynı kurulum adresi/ID’ler. Mevcut Sites köprüsü1.4 değişmedi; PC hazırlama servisi veya tünel kurulmadı. Fiziksel cihaz/tam film/indirme/uçak modu/senkron yok. Kullanıcının telefon ve ses tercihi sorularına yanıt henüz gelmedi; tekrarlama.

Archive ZIP araştırması: Matrix1080p ve GOTSeason1 dosyaları ZIP içinde; resmi üye linkleri mevcut. GOT üye GET200 gerçekMKV prefix döndü ama Range/Content-Length yok; native fetch tam dosyayı doğrulama sırasında tüketebilir. ZIP parent Range d1/d2 timeout, Matrix üye HEAD timeout. Üretime eklenmedi; Range200 koruması gevşetilmedi. Gelecekte doğrulanmış dosya hazırlama/backend olmadan bunları hazır kaynak sayma.

## 1.6.3 kapsam çalışması — 26 Ekim 2026

**Yayın tamamlandı:** kod edc8a0527477b8208c8a4274691d44cb4f89e8c4. Windows/Linux Test ve paket 40326657313 ve Pages 40326657180 başarılı. 128/128 yerel test ve gerçek QuickJS; beş public varlık oturumsuz HTTP 200 + yerel SHA eşit. Aynı manifest adresi ve scraper kimlikleri; kanıt compatibility/github-publication.json. Bu sürüm ilk kazanımdır, aktif kapsam hedefi tamamlanmadı.

**Hedef aktif; tamamlanmadı.** Kullanıcı kendi seçtiğimiz farklı film/dizi listesinde makul boyutlu ve farklı gerçek çözünürlükte online/indirilebilir + TR kaynaklar olana kadar çalışmamızı istedi. validation/titles.json ve npm run test:coverage ile 14 vaka ölçülüyor. Başlangıçta küçük dosya+TR 3/14, bütün kaynak ölçütleri 2/14 idi. Yeni turda 8/14 küçük dosya+TR ve 5/14 kaynak ölçütü; 14/14 online+TR. Bu ölçütler ses tercihini, fiziksel oynatımı ve senkronu kanıtlamaz. docs/KAPSAM_MATRISI.md gerçek eksikleri listeler. Son tur compatibility/coverage-163.json; başlangıç coverage-baseline-163.json.

Gerçek küçük Dune ilk kez bulundu: Archive’da 792.903.325 byte 1280×536 MKV, 949.160.267 byte 1146×480 MP4; süre yaklaşık9326,7s. MKV audio track Hintçe. No Way Home 881.009.469 byte 720×304 MP4, Fransızca dosya adı ipucu; Spider-Verse 2.016.133.619 byte 1920×800 MP4. TR dosyaları bulundu, ancak süre/sürüm uyumu sahne senkronu değildir. No Way Home önceki turlarda yönlendirme/timeout nedeniyle bazen kayboldu; Archive’ın d1/d2/workable_servers ve dir alanlarından aynı dosyanın resmi doğrudan sunucusu seçiliyor, varsa ikinci resmi kopya yalnız ağ hatasında. 401/403/429 zorlanmaz.

Archive artık yıl alanı boşsa tam başlık+yıl + tam dosya adı+yıl + gerçek süre ister; açık yıl/IMDb/TMDB çelişkisi reddedilir. Bu yolda süre toleransı ±%10; asıl yıldan önceki date değeri reddedilir. İki arama, önceliklendirilmiş en çok12 metadata/ikili çözümleme, erken onCandidates ve mevcut aday kotası kullanılır. HEAD yerine küçük GET Range dosya kontrolü; 200 büyük gövde/yanlış format reddi sürer. HDHub uzantısız gösterim adını atlamaz; host uzantısı sadece isim ipucu, gerçek probe şarttır. No Way Home Marvel Phase4 koleksiyon etiketi ve doğrulanmış Obsession gösterim yılları doğru ID ile desteklenir.

Ses track dilleri MP4 mdhd / MKV TrackType2’den okunur. Kaynak dosya adı dil iddiası tahmini yazılır; başlığın French gibi sözcükleri çıkarılır. Mevcut boyut/kalite sırası korunur, özgün ses filtresi henüz yok. Kullanıcıya ses tercihi için isteğe bağlı soru gönderildi; yanıt gelmedi. Soruya yanıt gelmeden yalnız özgün sese filtreleme uygulanmadı.

Üretime eklenmeyen araştırmalar: MoviesDrive/Pixel 566.912.339 byte gerçek Dune MKV, fakat uzantısız ve Nuvio MP4 adı riski; doğru adlı endpoint denemeleri404. FilmModu.one HLS+TR gerçek ama MP4 değil. StreamFlix metadata kanonik; dosya hostları ENOTFOUND/404, Firebase REST401. HDRezka Anubis kontrolü istiyor, çözülmedi. Archive TV dosyalarında genel yıl/kimlik eksiği sürer. Fleabag S01E01 daha sonra kanonik bölüm HLS’siyle iki 20 saniyelik sıralı görüntü karşılaştırmasında 40/40 ve 40/40 kareyle eşleşti; yaklaşık 99 MiB MKV yalnız kesin dosya hash/piksel/süre/metadata pinleriyle eklendi. Diğer bölüm/sezonlara onay taşınmaz. OpenSubtitles XML-RPC anonim oturum normal API ile200; Fleabag hash cb34679d109bcf50 bulunmadı; filename sorgusunun doğru diziyi bulması dosya kimlik kanıtı değildir. Tokenlar yalnız bellek/ignored araştırmada, commit yok.

1.6.3 yayımlandı: 128 yerel test/QuickJS, Windows/Linux ve Pages başarılı; public SHA eşitliği tamamlandı. Kod/manifest sürümü1.6.3, aynı scraper ID’leri. Mevcut Sites köprüsü1.4 değişmedi. Bir sonraki uygulanabilir yol, PC’de HLS’yi gerçek MP4’e hazırlayan ayrı bir servis prototipidir; henüz servis veya internet erişimi yok. Medya incelemesi için portable FFmpeg, resmi Windows build sağlayıcısının SHA-256 değeriyle kullanıcı LocalAppData dizinine SHA-256 doğrulamasıyla indirildi; ffmpeg/ffprobe yalnız kendi LocalAppData klasörüne çıkarıldı, sistem kurulumu yok. HLS hazır olmadan indirilebilir etiketlenmeyecek. Fiziksel iPhone/tam indirme/çevrimdışı/senkron hâlâ yapılmadı.


Dune kaydında date:2004 çelişkisi son kontrolde yakalandı. Genel eski-date reddi korunur. İki ayrı 20 saniyelik sıralı görüntü örneği kanonik TMDB/IMDb’ye bağlı HLS ile örtüştü; örnekler yaklaşık 0,959 referans hız oranı verdi. Bu kimlik kanıtıdır, tam film hızı veya altyazı senkronu değildir; otomatik offset/rate uygulanmaz. Dune MKV ve ona metadata’da bağlı MP4 türevi ile Fleabag S01E01 için dar src/providers/archive-verified.cjs pinleri kullanılır. Her kullanımda metadata sha1/size ve gerçek Range OpenSubtitles hash/piksel/süre gerekir; altyazı araması kapalı olsa da hash zorunlu. Metadata SHA-1 yerelde tam dosya indirilerek hesaplanmadı. Kanıt compatibility/content-163.json. Son kapsam compatibility/coverage-163.json: 8/14 küçük dosya+TR, 5/14 kaynak ölçütü; 14/14 online+TR.


## 1.6.2 güncel durum — 26 Ekim 2026

**Yayın tamamlandı:** kod commit’i 5b298cdeda6dfbcc10b55b053fdbe25022dce446. Windows/Linux Test ve paket 40309193725 ve Pages 40309193727 başarılı. Yerel 114/114; oturumsuz manifest, iki sürümlü sağlayıcı, eski online JS yolu ve sayfa HTTP 200 + yerel SHA eşit. Kanıt compatibility/github-publication.json. İlk Linux denemesi süre sonu rapor yarışını yakaladı; 5b298cd düzeltmesi tamamlanan videoyu koruyup doğru deadline nedeni verir. Fiziksel telefon boş sonuç nedeni hâlâ doğrulanmadı.

Kullanıcı iPhone’da 1.6.1 gördüğünü doğruladı; eski sürüm varsayımı geçersiz. Fleabag ilk bölüm S01E01 olarak alındı; Obsession son Curry Barker filmi, 1339713/tt37287335. Telefonda ortak boş sonuç kök nedeni henüz bilinmiyor. Canlı pipeline TMDB metadata’sını sabit verir; Nuvio’nun enjekte ettiği anahtarla gerçek TMDB API adımını sınamaz.

Somut Obsession hatası: TMDB public başlığı 2026, PlayIMDb aynı IMDb ile dosya yılı 2025; TMDB gösterim sayfasında 2025 prömiyerleri var. Metadata’ya external_ids,release_dates aynı istekte eklenir; yalnız aynı TMDB’nin type 1–4 ve asıl yıla en çok bir yıl uzak gerçek gösterim yılları alınır. PlayIMDb alternatif yıl kabulünde aynı IMDb ve kesin dosya başlığı şart; genel yıl toleransı yok. Altyazıda alternatif yıl doğru kimlik sorgusuna veya IMDb bağı olan eşlenmiş kaynağa bağlıdır; çelişen kimlikler reddedilir.

Yerleşik PlayIMDb/VixSrc HLS varsayılanı hafif metadata: gerçek master doğrulanır, ek child/segment HEAD başlatılmaz; Vix master tekrar istenmez. Ayrı sesli master korunur. İsteğe bağlı detailedHlsMetadata açılabilir. Kişisel JSON/Stremio eski ayrıntılı yolda kalır; MP4/MKV gerçek probe şart. TMDB süresi yalnız boyut tahmini; altyazı süre uyumu sayılmaz. HDHub erken ayna sayacı kaldırıldı, en çok 12 release/ikili çözümleme; büyük dosya tavanı yok.

Tanı info alanı ağsız sürüm/ayar/anahtar varlığı gösterir; anahtarın geçerlilik testi değildir. Boş sonuç günlüğünde kimlik nedeni, sayaçlar ve HTTP host/durum bulunur; anahtar/tam URL/metin yok. Zorunlu kimlik sorgusuna 10 saniye JS süresi ayrılır; toplam bütçe geçerlidir. iOS native 60 saniye, iptal eksikliği ve bekleyen işlerin tüketilmesi riski sürer; telefonda düzeldi iddiası yok.

Canlı referans: Obsession 10 online/TR 2,9 saniye, Fleabag 10 online/TR 3,8 saniye, Dune 10 online/TR 4,3 saniye. Dune’da 5 dosya adayı Workers TLS/ağ hatası verdi; gerçek indirme sıfır, küçük Dune çözülmedi. Bu raporlar sabit metadata ve canlı kaynaktır, telefon testi değildir. Yerel check 114/114; yayın ve SHA kanıtı tamamlandı. Köprü 1.4 değişmedi/Sites erişimi açılmadı. Rehber docs/IPHONE_BOS_SONUC_162.md; upstream 20 dosyada drift yok; lock değişmedi.


## 1.6.1 güncel durum — 26 Ekim 2026

**Yayın tamamlandı:** kod commit’i e5824c9005805b366c52770f086c967c85ecdee8. Test ve paket 40303952952 (Windows/Linux) ve Pages 40303952928 başarılı. Yerel 107/107; oturumsuz manifest, sürümlü iki sağlayıcı URL’si, eski online JS yolu ve sayfa HTTP 200 + yerel SHA eşit. Kanıt compatibility/github-publication.json. Scraper kimliği değişmeden kod URL’sine ?v=1.6.1 eklendi. Yeni küçük Dune indirmesi hâlâ doğrulanmadı; büyük dosya desteği korunur.

Kullanıcı Dune18–71GB büyük dosyaların kalmasını, küçük indirmeler eklenmesini istedi; online sonuçların gittiğini ve Shameless/Fleabag boşluğunu bildirdi.1.6.0’da eski nuvio-tr-hd ID’sini files-only yapmak geçiş/filtre gerilemesiydi. **Eski ana ID bir daha yalnız dosya arar hale getirilmemeli.**1.6.1 createEntry(main) files+online birlikte,24 saniye mantıksal bütçe; Anime ayrı20 saniye. Manifestte ana+anime2kayıt, online kaldırıldı; eski providers/nuvio-tr-hd-online.js uyumluluk/tanı için üretilir. src/entry-files.cjs adı tarihseldir, artık main çağırır. Ayarlar eski ID’de korunur; tek ana liste per-stream streaming değildir.

Shameless ABD34307/tt1586680 API filename Shameless.US.S01.../untouchables-shameless.us.s01e01... idi. Klasörü atmadan canonical folder + exact title leaf + exactS/E + IMDb kontrolü eklendi; diğer başlık/bölüm/sample reddedilir. Fleabag için canlı online vardı; files-only eski ID bunu gizleyebiliyordu, kullanıcı cihazı/etkin scraper durumu kesinleşmedi.

Archive rows12/popularity/bariz fragman önfiltre; en küçük3+HD3; eksik metadata süresi varsa candidate.requireDuration ile gerçek konteyner süresi şart. MP4 tail moov boyut+duration, audio-only tail reddi; IMDb tam token, prefix değil. Büyük HDHub dosyalarına boyut tavanı yok. Yeni küçük Dune dosyası **henüz doğrulanmadı**.

MoviesDrive title araması Dune2021 kaydını bulur (IMDb alanı boş);550MB/900MB/1,3GB/1,9GB/3,8GB sayfaları ve HubCloud pointer’ları incelendi. İlk iki10Gbps zinciri <worker>.workers.dev uçlarında ERR_SSL_PACKET_LENGTH_TOO_LONG; diğerleri aynı terminal aileleri, gerçek dosya probe yok. Sayfa iddiaları verified byte/piksel değildir. Archive Dune yanlış2004yılı ve fragman kayıtları reddedildi. MovieBox v1 boş, v2 invalid token; eklenmedi. Sites get_site yineNOT_FOUND, yeniden create/checkout düzenleme/hesap değiştirme sorusu yok.

Canlı ana arama: Dune: 10 online/TR ~6s, Fleabag S01E01: 10 online/TR ~4s, Shameless (ABD) S01E01: 7 online/TR ~5s. Metadata sabit kanonik referans; gerçek kaynak/altyazı sorguları; fiziksel cihaz değil. Night of Living Dead 318/388 MiB gerçek MP4+TR verdi; bu Dune küçük dosyası bulundu diye sunulamaz. Yerel 107 test/QuickJS ve Windows/Linux CI başarılı; authenticated upstream tekrar 20 dosyada drift bulmadı (ilk oturumsuz 403 rate-limit raporu değil, başarılı yeni rapor saklandı). GitHub yayını/HTTP/SHA kontrolü tamamlandı. Son ek Fleabag kontrolünde gerçek HLS playlist süresi PlayIMDb 1566s, VixSrc 1612s ile 26 dakikalık referansa yakındı; bu tam oynatma/sahne senkronu testi değildir.

## 1.6.0 çalışma durumu — 26 Ekim 2026

**GitHub yayını tamamlandı:** af89edae8999303b56e3191411fa6ead0e340d3c kod commit'i. Windows/Linux Test ve paket 40298554965 ve Pages40298554973 başarılı. Yerel100/100; oturumsuz manifest, üç sağlayıcı ve sayfa HTTP200 ve yerel SHA eşitliği compatibility/github-publication.json ile doğrulandı. Kurulum adresi aynı. Köprü1.4 ve fiziksel cihaz/tam oynatma/indirme/senkron sınırları değişmedi.

Üç bağımsız scraper hazır: eski nuvio-tr-hd kimliği Dosyalar, yeni nuvio-tr-hd-online Hızlı kaynaklar ve nuvio-tr-hd-anime Anime. Native StreamsRepository her scraper tamamlandığında ekler (release/current SHA aynı); bir çağrıda per-stream callback yok. Mantıksal bütçeler 28/16/20 sn; native iPhone drain garantisi yok. Ayarlar/20 sonuç sınırı scraper başına; eski kişisel JSON/Stremio ayarları Dosyalar’da korunur. Global sıralama native gruplara bağlıdır.

Animecix/Tau doğru TMDB ID+özgün ad+yıl ve exact title/season/episode ile çalışır; ilk sonuç/fuzzy/mutlak bölüm fallback yok. TMDB görünen başlığı arama yardımıdır. API boyut/kalitesi kanıt sayılmaz. Canlı Death Note 4 MP4 (90–229 MiB; 480/720) +4 TR; AoT 9 MP4 (165–569 MiB; 480/720/1080)+3 TR. Süre benzerliği gerçek senkron değildir; TR kaynak hard-sub kanıtı değildir.

HDHub erken çözümleme→probe kuyruğu, max12 release, poster/kimlik kuralları korunur. MKV’de gerçek TR subtitle track (type17, tur/tr/IETF, desteklenen codec) algılanır; sıkı TR’de kalır. Altyazı gövdesi bir kez decode edilir, hash sorguları ilk3 farklı istekle sınırlıdır. Karakter tanısı yalnız sayaç; URL/metin loglanmaz.

iOS 0.6.4-beta ve güncel MPVPlayerBridge varsayılan sub-font Noto Sans CJK SC. Gerçek bundled OTF cmap tablosu 240.929 byte range ile okundu: ş/Ş/ğ/Ğ/ı/İ glifleri0 (eksik), ç/ö/ü ve büyükleri mevcut. compatibility/ios-font-160.json kanıtı; npm run verify:ios-font yeniden inceler. Bu somut uygulama/font bulgusudur; kullanıcı cihazının kurulu sürümü/görseli doğrulanmadı. Plugin ABI font ailesi/inline body vermez. Bu sürüm font sorunu düzeldi diye sunulamaz. Kodlama/inline-font/combining sayaçları ayırt etmeye yardım eder.

26 Ekim canlı: Spider-Man ilk online4,2s, dosyalar14,1s; 665,6/835,3 MiB MP4 ve2,64GiB MKV+TR. Dune online4,6s/TR, GOT online3,5s/TR; ikisinde bu kontrolde dosya aynaları ağ hatası. Önceki1.5 büyük dosya başarısı bugünün erişim garantisi değildir. MoviesMod sayfasında1,3GB listelenen Dune public zinciri Google MKV’ye ulaştı; URL uzantısız+Range200, üretime alınmadı. MoviesDrive IMDb benzer ama yanlış kimlikler verdi, eklenmedi.

Ücretsiz/hesapsız, sa deposuna yazmama, Sites eski kimliğini yeniden oluşturmama sınırları sürer. Mevcut köprü1.4 değişmedi; yeni HLS profile servisi yayımlanmadı. Yeni docs/ANIME_HIZ_VE_ALTYAZI.md. Yerel npm run check 100/100; gerçek QuickJS’te üç paket ve upstream20 dosya geçti. GitHub yayını ve SHA doğrulaması tamamlandı. Fiziksel iPhone/tam oynatma/indirme/senkron yok.

## Güncel yönlendirme — 1.5.0, 25 Ekim 2026

**1.5.0 GitHub yayını tamamlandı:** 62bf0b31ae1a767cd63b442c3bbde113a4601dfb kod commit'i. Test ve paket 40229105237 (Windows/Linux) ve Pages 40229105202 başarılı; yerel check 92/92, güncel upstream drift yok. Manifest/provider/sayfa HTTP 200 ve yerel SHA eşitliği compatibility/github-publication.json ile doğrulanır. Ayrı Sites servisinin yeni kodu yayımlanmadı; mevcut köprü 1.4.0, aşağıdaki capability gate sınırı geçerli.

Kullanıcı Game of Thrones ve Fleabag dizilerinde boş sonuç/eklenti görünmüyor dedi; ayrıca daha çok indirilebilir+TR seçenek, dar HLS boyut tahmini, ayrı kalite satırları, boyut/kalite sırası, gruplama ve kısa başlık istedi. İki dizinin S01E01 bölümleri referans alındı; kullanıcı sezon/bölüm belirtmedi.

- PlayIMDb doğru IMDb+başlık+S/E dosya adı döndürmesine rağmen yıl yok diye eleniyordu; düzeltildi. VixSrc yalnız movie API'sini kullanıyordu; /api/tv/id/season/episode eklendi. Native normalizePluginType diğer/series/show türlerini TV sayar; yerel kimlik aynı normalizasyonu izler. Manifest movie/tv zaten doğruydu. ProviderFilterRow boş ve yüklenmeyen grupları gizler; bu nedenle boş tarama sağlayıcı görünmüyor gibi olur.
- HDHub TVSeries JSON-LD adı/yılı ve TMDB'den gelen poster yolu ile bağlanır. Tek bölüm MKV seçilir; sezon ZIP/RAR asla video sayılmaz. 902 KB Game of Thrones sayfası için kontrollü 1.000.000 karakter text sınırı eklendi; native 1 MiB sınırı büyütülmedi.
- Public Worker dosya terminalleri eklendi; URL'deki literal boşluklar tek kez %20 yapılır. HEAD 403 ama GET 206 olan bu terminallerde getOnly flag'iyle yalnız sınırlı GET kullanılır; genel erişim reddi kuralı korunur. İlk küçük aynalar ölüyse en çok altı release incelenir.
- AltyazıDB hesapsız Türkçe SRT yedeği eklendi. Kimliğe bağlı sürüm notu tam sürüm/hash kanıtına çevrilmez. Dizi sezon/bölüm adları doğrulanır; yılın ilk yayın yılından sonraki episode release yılı olması doğru IMDb sorgusuna bağlıysa kabul edilebilir. En çok 12 adaydan dört farklı geçerli altyazıda durulur; bozuk ilk URL sonraki alternatifi engellemez.
- Kısa kartlar native name + quality/size/language alanlarına ayrıldı. Varsayılan sortOrder=size_asc; quality_asc/desc, size_desc, recommended seçilebilir. groupResults=none/type/source/quality satırları bitişik sıralar; gerçek accordion oluşturmaz. hlsView=separate/auto/both vardır.
- HLS renditions her profile kendi boyut tahmini verir. Average bandwidth varsa o, yoksa üç uygun HEAD parça örneği; HEAD HTML/eksikse tepe bitrate üst tahmini. Hatalı örnek kökenine aynı aramada tekrar yüklenilmez. Çoklu otomatik kalitede geniş aralık yerine değişken bilgi yazılır. Ayrı ses grubunu video child URL'siyle koparmayın.
- **Sites erişimi tekrar kayboldu:** mevcut dosya köprüsü appgprj_6ade5021d6b88191818ece53a5d5f1e0 için get_site ve credential NOT_FOUND. Kullanıcı hesap/çalışma alanını değiştirdiğini ve şu an kamilbsr03'e dönemediğini doğruladı. Yeniden Site oluşturulmadı, download-bridge checkout'una kaynak kopyalanmadı. Mevcut public köprü 1.4.0 çalışır. hosting/worker.mjs 1.5.0 stateless /hls/profile.m3u8 hazır ama **yayımlanmadı**. Plugin /api/health features.hlsProfiles true görmeden kullanmaz. Ses birlikteyse doğrudan ayrı kalite; ayrı sesli VixSrc otomatik master kalır.
- Kaynak envanteri: dokuz repo denendi, sekizi 221 tanım/134 normalize kimlik verdi. Hepsi çalışan bağımsız sağlayıcı değildir. Araştırma docs/KAYNAK_ARASTIRMASI.md ve compatibility/source-inventory-150.json. MP4Hydra HTML, MovieBox web 404, Wyzie anahtarsız 401, TürkçeAltyazıOrg 502; çalışma iddiasıyla eklenmedi. Ücretsiz+hesapsız kapsam ve sa deposuna yazmama yasağı sürer.
- Son canlı geliştirme kontrolü: GOT S01E01 4,41/5,96/13,63 GiB gerçek 1920×1080 MKV ve TR altyazı; Fleabag S01E01 online/TR var, indirilebilir doğrulanmadı. Dune'da sonraki sürümlerden 18,24 GiB ve üzeri MKV+TR çıktı; telefonda makul boyutlu Dune hâlâ eksik. Spider-Man 730,3 MiB/1280×720 MP4 ve 2,64 GiB MKV dahil TR sonuçları verdi. Raporların kendi sürüm/tarihleri korunur; bazı erken testler 1.4.0 sürüm etiketiyle geliştirme kodudur. Fiziksel iPhone, tam oynatma/indirme, codec ve sahne senkronu yapılmadı.

Aşağıdaki 1.4.0 kayıtları tarihsel bağlamdır; yayın durumu compatibility/github-publication.json'dan doğrulanır.

Son güncelleme: 25 Ekim 2026. Geliştirilen sürüm: **1.4.0**. Kullanıcı **yalnız ücretsiz ve hesapsız** kaynak istedi. Kendi film/bölüm seçimiyle otomatik çoklu kaynak, gerçek MP4/MKV, Türkçe mevcut SRT/VTT, online/çevrimdışı birlikte sunma hedefi sürer. Telefon iPhone; test filmi Dune (2021). JSON/Stremio ek kaynak olarak korunur. Varsayılan Tümü/20/HLS açık, TR tercih et, dengeli altyazı eşleşmesi.

## Yetki ve dağıtım

- Kullanıcı **sa deposuna yükleme, adıyla yeni aç** dedi. Yalnız https://github.com/burhanb3/nuvio-tr-hd kullanılır; burhanb3/sa'ya yazılmadı.
- Yerel/uzak varsayılan dal codex/publish-nuvio-tr-hd. Manifest https://burhanb3.github.io/nuvio-tr-hd/manifest.json . **1.4.0 yayımlandı:** kod commit'i 1d7ca3d630a63bd30879f8872e735616eb05ec2b. Windows/Linux Actions 40225594715 ve Pages 40225594674 başarılı; oturumsuz manifest/provider/sayfa HTTP 200 ve yerel SHA eşitliği compatibility/github-publication.json ile kanıtlı.
- Eski Sites projesi appgprj_6ade23835f7c81919a2a9bb960abd631, plugin-host/, hayatimbitmiss adresi 1.2.0'da kaldı. Hesap değişti, NOT_FOUND; aynı eski Site'ı yeniden oluşturmaya çalışmayın.
- **Ayrı dosya köprüsü**: appgprj_6ade5021d6b88191818ece53a5d5f1e0, download-bridge/.openai/hosting.json; https://nuvio-tr-hd-download-bridge.kamilbsr03.chatgpt.site . Public erişim. Kimliği koruyun, yeniden create_site çağırmayın. Yayın kanıtı compatibility/download-bridge-publication.json içinde tutulmalıdır.
- Credential Manager mevcut burhanb3 oturumuyla Git push/API çalıştı. Token yalnız çocuk süreç belleğinde; komut satırına/dosyaya/günlüğe yazmayın. Sites credential gizli stdin ile verilir.

## 1.4.0 gerçek durum

- HDHub kanonik TMDB + JSON-LD başlık/yıl doğrulaması → public kısa bağlantı → HubCloud → FSL/R2 akışı kendi kodumuzla eklendi. CAPTCHA/DRM/uzak eval yok. Yalnız filmler. İlk üç küçük aday incelenir.
- İmzalı GET URL’sinde HEAD 403 beklenebilir. HEAD atlanır, sınırlı GET Range ve konteyner doğrulanır. Normal engelli HEAD'e tekrar yüklenilmez.
- Bilgisayarda canlı Spider-Man: 2.830.708.974 byte, 1920×800 MKV; ayrıca yaklaşık 8,28 ve 10,40 GB MKV. Dune HDHub zinciri indirilebilir dosya vermedi. Bu gözlem kalıcı erişim garantisi değildir.
- Bulut sunucusundan HDHub/PlayIMDb 403, VixSrc boş dönüyor. **Tam ortak tarama varsayılan kapalı** kalır. Kaynaklar telefondan aranır; köprü yalnız telefonun bulduğu public imzalı R2 dosyasını tekrar doğrulayıp dosya adını koruyan yönlendirme kaydeder. Public dosya URL’si ve kanonik metadata köprüye gider; kişisel kataloglar/anahtarlar gitmez.
- Köprü GET 307 ile kaynağa yönlendirir; tam video saklamaz/proxy’lemez. HEAD doğrulanmış boyut/MIME döner. Geçici kayıt en çok 6 saat/gerçek imza süresi; cache yoksa URL'deki public kaynak parametresiyle yeniden doğrulanır. İmza eskirse 410 ve yeniden arama gerekir. Cache kalıcı veritabanı değildir.
- HLS listesi gerçek çözünürlük profillerini, EXTINF süresini ve bitrate bazlı yaklaşık aktarım boyutunu sunar. Bu gerçek dosya boyutu/piksel doğrulaması değildir. HLS asla indirilebilir olmaz.
- Dengeli altyazı modu aynı film/yıl alternatiflerini belirsiz etiketle sunar; yanlış kimlik/dil/yıl/kurgu hâlâ reddedilir. Geçersiz bir altyazı diğer geçerli altyazıları çökertmez.
- **1 saniye otomatik düzeltme uygulanmadı.** Plugin ABI’sinde offset yok. Nuvio AutoSync yalnız Android dahili ExoPlayer ve kullanılabilir gömülü referans altyazı yolunda; iOS'ta yok. Zaman farkını ölçmeden rastgele kaydırmayın. Gelecek ayrı servis audio/VAD veya güvenilir zamanlı referans ve dönüştürülmüş VTT/SRT gerektirir.

## Uyumluluk ve test sınırları

Nuvio 0.6.4-beta; kilitli 19 dosya güncel cmp-rewrite HEAD 56ae37081afaff820b6073da84e711320238de36 üzerinde aynı bulundu. Kilit yalnız inceleyerek güncellenir. npm run check ve npm run verify:upstream çalıştırılır. Node ve gerçek QuickJS WASM, Kotlin/telefon testi yerine geçmez. Fiziksel iPhone, tam film oynatma/indirme ve çevrimdışı altyazı testi henüz yapılmadı. Kullanıcı önceki küçük Spider-Man MP4 + üç TR altyazının açıldığını/senkron göründüğünü bildirdi; yeni sürüm testi sayılmaz.

Nuvio clearTimeout native sleep'i iptal etmez; src/scheduler.cjs en çok 100 ms uyku bırakır. 24 saniyelik JS bütçesi gerçek iPhone dönüş garantisi değildir. Native fetch bütün gövdeyi tamponlayabilir ve AbortSignal'ı aktarmayabilir.

**1.4.0 son canlı kanıt:** public köprü kayıt → HEAD 200 / 2.830.708.974 byte → GET Range 206 / gerçek 1920×800 MKV; tekrar üç kayıt başarılı. Source discovery bilgisayardan, köprü üretimden sınandı. Tam Spider-Man sağlayıcı akışı yaklaşık 13,25 saniyede 10 alternatif ve Türkçe VTT verdi. Raporlar compatibility/download-bridge-live-140.json ve pipeline-spider-man-140.json. Bunlar iPhone/tam film indirme testi değildir.

Geçici kayıt kaybolduğunda bağlantıdaki public imzalı kaynak parametresi kullanılır: SHA-256 yoluyla eşleşmeli, izinli R2/signature biçimi ve gerçek konteyner yeniden doğrulanmalıdır. Böylece cache silinmesi tek başına linki bozmaz; imzanın sona ermesi hâlâ yeniden arama gerektirir. Ephemeral URL içeren tam linkler rapora/commit’e konmaz.
