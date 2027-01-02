# Zar Ustası iOS projesi

Bu klasör Capacitor 9.2.1 ile üretildi. Derleme GitHub'ın Mac makinesinde yapılır. Sizin Mac almanız gerekmez.

## Yapılan ve yapılmayan

| İş | Durum |
| --- | --- |
| Proje dosyalarının üretimi (`npx cap add ios`, `npx cap sync ios`) | Yapıldı |
| Swift dosyalarının sözdizimi denetimi (Swift 6.2.3, Linux) | Yapıldı |
| Saf mantık testi (`bash paket/ios-test.sh`, Linux Foundation) | Yapıldı, geçti |
| Derleme (Xcode 26.6, GitHub Mac makinesi) | Yapıldı, geçti. Satın alma kodu eklendikten sonra: `not_run` |
| Satın alma (Xcode, sandbox, gerçek cihaz) | `not_run` |
| Simülatörde oynatma (iPhone Pro Max, iPad Pro 13) | Yapıldı, geçti. iPhone'da 36 soğuk açılışta ilk dokunuş 36 kez çalıştı |
| Gerçek iPhone ve iPad'de çalıştırma | `not_run` |
| İmzasız mağaza arşivi (`.xcarchive`) | Yapıldı, geçti |
| İmzalama ve App Store Connect yüklemesi | `not_run`, Apple üyeliği gerekir |

## Mac olmadan yükleme

Bu yol hazırlandı ama Apple üyeliği olmadan denenemedi (`not_run`).

1. Apple Developer üyeliğini açın.
2. App Store Connect'te `com.titanlar.pipsworth` kimliğiyle uygulama kaydını oluşturun.
3. App Store Connect'te Admin yetkili bir API anahtarı üretin.
4. Gizli depoya şu değerleri ekleyin: `ASC_ANAHTAR`, `ASC_ANAHTAR_KIMLIGI`, `ASC_VEREN_KIMLIGI`, `APPLE_TAKIM`.
5. GitHub'da Actions sayfasını açın ve “iOS yükle” işini başlatın.

İş paketi imzalar ve yükler. İncelemeye göndermez.

## Gerekenler

- Xcode 16 ya da daha yenisi. Capacitor iOS paketi `swift-tools-version: 6.0` ister. Capacitor belgesindeki güncel alt sınır doğrulanmadı.
- Node.js 24 ya da daha yenisi.
- Apple Developer Program üyeliği.
- CocoaPods gerekmez. Bağımlılıklar Swift Package Manager ile çözülür.
- En düşük iOS sürümü 16.0. Capacitor 9 iOS 15 desteklemez.

## Mac ile yükleme

1. Deponun tamamını Mac'e alın. Yalnız `mobil/ios` klasörü yetmez.
2. Terminalde proje kökünde `bash paket/ios.sh` çalıştırın. Betik paketleri kurar, web dosyalarını kopyalar ve projeyi eşitler.
3. `mobil/ios/App/App.xcodeproj` dosyasını Xcode ile açın.
4. Xcode paketleri kendisi çözer. Çözmezse File, Packages, Resolve Package Versions yolunu izleyin.
5. Soldan App hedefini seçin. Signing & Capabilities sekmesini açın.
6. Team alanında kendi takımınızı seçin. “Automatically manage signing” işaretli kalsın.
7. Bundle Identifier `com.titanlar.pipsworth` olmalı. İlk yüklemeden sonra bu kimlik değişmez.
8. Önce bir simülatör seçin ve Run düğmesine basın. Aşağıdaki deneme listesini uygulayın.
9. Hedef olarak “Any iOS Device (arm64)” seçin.
10. Product, Archive yolunu izleyin.
11. Organizer penceresinde Distribute App, App Store Connect, Upload yolunu izleyin.
12. App Store Connect'te uygulama kaydını açın. Metinler ve görseller `magaza/ios/metadata` altındadır.
13. İnceleme notunu `magaza/inceleme-notu-apple.md` dosyasından kopyalayın.

## Mac'te denenecekler

- Oyun açılıyor mu? Açılış ekranından oyuna geçişte beyaz parlama var mı?
- Uçak kipinde oyun açılıyor ve oynanıyor mu?
- Zar atınca titreşim geliyor mu?
- Baskı setinde “Yazdırın” düğmesi yazdırma penceresini açıyor mu? Çıktı A4'e sığıyor mu?
- Gizlilik sayfasındaki dış bağlantı önce toplama sorusunu gösteriyor mu? Yanlış yanıtta pencere kapanıyor mu?
- iPad'de bölünmüş ekran ve döndürme oyun durumunu koruyor mu?
- Ayarlar, Pipsworth, Dil altında 21 dil görünüyor mu? Dil değişince oyun o dilde açılıyor mu?
- Uygulamayı kapatıp açınca ilerleme duruyor mu?
- En büyük yazı boyutunda ekran taşıyor mu?
- VoiceOver ile düğmeler okunuyor mu?

## Satın alma denemesi

Mağaza bağlantısı olmadan denemek için Xcode'da şu yolu izleyin.

1. Product, Scheme, Edit Scheme yolunu açın. Run, Options sekmesine geçin.
2. StoreKit Configuration alanında `Pipsworth.storekit` dosyasını seçin. Uygulamayı çalıştırın.
3. Satın alın, uygulamayı silip yeniden kurun ve geri yükleyin.
4. Debug, StoreKit, Manage Transactions penceresinde iade edin. Tam oyun kapanmalı.
5. Aynı pencerede aile onayını (Ask to Buy) açın ve satın alın. Önce “bekliyor”, onaydan sonra “alındı” gelmeli.
6. Uçak kipinde açın. Satın alınmış oyun açık kalmalı.
7. Ebeveyn kapısında yanlış yanıt verin. “Yanıt doğru değil” sözü ve yeni soru görünmeli, VoiceOver sözü okumalı. Sonra kapıyı geçin. 5 dakika yeniden sorulmamalı. Uygulamadan çıkıp dönünce yeniden sorulmalı.

Eski kullanıcı hakkı yalnız App Store sürümünde denenebilir. Sandbox ve TestFlight özgün sürümü her zaman `1.0` verir. Satın almalı ilk paketin derleme numarası en az 3 olmalı. Sınır `App/App/ZarUstasi.swift` içindeki `eskiHakSiniri` değeridir.

## Dosyalar

| Dosya | İş |
| --- | --- |
| `App/App/Kabuk/KabukDenetleyici.swift` | Ortak kabuk: ileti kanalı, gezinme denetimi, hata ekranı, ebeveyn kapısı, yazdırma, paylaşım |
| `App/App/Kabuk/KabukMantik.swift` | Saf mantık: dil eşleme, ileti ayrıştırma, izinli adres, toplama sorusu, satın alma hakkı |
| `App/App/Kabuk/Magaza.swift` | Tek seferlik satın alma (StoreKit 2) |
| `App/Pipsworth.storekit` | Xcode'da satın alma denemesi. Fiyatı örnektir. Ürün paketine girmez |
| `App/App/Kabuk/KabukAyari.swift` | Uygulamaya özgü ayar alanları |
| `App/App/ZarUstasi.swift` | Zar Ustası'nın ayarları |
| `App/App/PrivacyInfo.xcprivacy` | Gizlilik bildirimi: izleme yok, veri toplama yok |
| `App/App/<dil>.lproj/` | Uygulama adı ve yerel metinler. `paket/metin-uret.py` üretir |
| `App/App/public/` | Web dosyalarının kopyası. `paket/ios.sh` üretir. Depoya girmez |
| `test/KabukMantikTest.swift` | Saf mantık testi |

## Bilmeniz gerekenler

- Uygulama `capacitor://localhost` kökeninden açılır. Oyun ilerlemesi bu kökene bağlıdır. `server.hostname` ya da `server.iosScheme` değişirse ilerleme kaybolur.
- iOS, uygulama dilini koddan değiştirmeye izin vermez. Oyunun içindeki dil seçimi web tarafında saklanır. Ayarlar'daki uygulama dili ayrıca değişir.
- Yeni dil eklerseniz `paket/metinler.json` dosyasına ekleyin. Sonra `bash paket/ios.sh` çalıştırın. `Info.plist` içindeki `CFBundleLocalizations` listesine de ekleyin.
- Yerel ekranlar sistem yazı tipini kullanır. Outfit yalnız woff2 olarak var ve iOS bunu yerel ekranda yükleyemez.
