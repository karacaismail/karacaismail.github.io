import UIKit
import WebKit
import Capacitor

/// Ortak yerel kabuk. Capacitor'ın CAPBridgeViewController sınıfını genişletir.
/// Web dosyaları paketin içinden açılır. Uzaktan içerik yüklenmez.
///
/// Yaptıkları:
/// - Her sayfa adresine ?kabuk=ios&dil=kod ekler.
/// - Web sayfasının iletilerini (titreşim, yazdırma, paylaşım, dil, dış bağlantı, mağaza, hazır) işler.
/// - İçerik açılamazsa ya da web süreci kapanırsa yerel bir hata ekranı gösterir.
/// - Paket dışındaki her gezinmeyi engeller.
///
/// Yeni uygulamada bu dosyayı değiştirmeyin. Alt sınıfta `ayar` değerini doldurun.
class KabukDenetleyici: CAPBridgeViewController {

    /// Uygulamaya özgü ayarlar. Alt sınıf doldurur.
    var ayar: KabukAyari {
        fatalError("Alt sınıf ayar değerini vermeli.")
    }

    // css/temel.css içindeki rakip (kiremit), krem ve koyu renkleriyle aynıdır.
    private static let marka = UIColor(red: 185 / 255, green: 51 / 255, blue: 25 / 255, alpha: 1)
    private static let krem = UIColor(red: 1, green: 244 / 255, blue: 214 / 255, alpha: 1)
    private static let koyu = UIColor(red: 27 / 255, green: 42 / 255, blue: 46 / 255, alpha: 1)
    private static let acilisEnCok: TimeInterval = 3
    // Hareket değerleri css/temel.css ile aynıdır.
    private static let hareketSuresi: TimeInterval = 0.16
    private static let hareketEgrisi = UICubicTimingParameters(controlPoint1: CGPoint(x: 0.65, y: 0), controlPoint2: CGPoint(x: 0.35, y: 1))
    private static let baskiEnCok: TimeInterval = 5

    private var kabukAyari: KabukAyari?
    private(set) var etkinDil = Diller.yedek
    private var yerelSema = "capacitor"
    private var yerelAlan = "localhost"
    private var bekci: GezinmeBekcisi?
    private var iletici: ZayifIletici?
    private var acilisPerdesi: UIView?
    private var hataEkrani: UIView?
    private var baskiGorunumu: WKWebView?
    private var baskiTemsilcisi: BaskiTemsilcisi?
    private var magaza: Magaza?
    private var kapiDenemesi = KapiDenemesi()
    private var bekleyis: Task<Void, Never>?

    // MARK: - Kuruluş

    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let yapi = super.webViewConfiguration(for: instanceConfiguration)
        // Uygulama hissi: metin seçimi, kendiliğinden açılan pencere ve veri algılama bağlantıları yok.
        yapi.preferences.isTextInteractionEnabled = false
        yapi.preferences.javaScriptCanOpenWindowsAutomatically = false
        yapi.dataDetectorTypes = []
        yapi.allowsAirPlayForMediaPlayback = false
        // iPad'de de telefon düzeni kullanılır. Yazı boyutu ayarı böyle çalışır.
        yapi.defaultWebpagePreferences.preferredContentMode = .mobile
        return yapi
    }

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let web = webView else { return }
        let ayarlar = ayar
        kabukAyari = ayarlar

        // Uygulamanın etkin dili. Ayarlar içinde uygulamaya özel dil seçildiyse o gelir.
        etkinDil = Diller.esle(Bundle.main.preferredLocalizations, desteklenen: ayarlar.diller)
        if let yerel = bridge?.config.localURL {
            yerelSema = (yerel.scheme ?? yerelSema).lowercased()
            yerelAlan = (yerel.host ?? yerelAlan).lowercased()
        }

        statusBarStyle = .lightContent
        web.backgroundColor = Self.marka
        web.scrollView.backgroundColor = Self.marka
        web.scrollView.bounces = false
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = true

        // Web sayfasından yerel tarafa ileti kanalı.
        let icerik = web.configuration.userContentController
        let yeniIletici = ZayifIletici(hedef: self)
        iletici = yeniIletici
        icerik.add(yeniIletici, name: ayarlar.kanal)
        icerik.addUserScript(WKUserScript(source: sayfaBetigi(kanal: ayarlar.kanal),
                                          injectionTime: .atDocumentStart,
                                          forMainFrameOnly: true))

        // Gezinme denetimi. Capacitor'ın kendi temsilcisi arkada çalışmaya devam eder.
        let yeniBekci = GezinmeBekcisi(sahip: self, asil: web.navigationDelegate as? WebViewDelegationHandler)
        bekci = yeniBekci
        web.navigationDelegate = yeniBekci

        // Mağaza dinleyicisi açılışta kurulur. Uygulama dışında onaylanan satın alma böyle kaçmaz.
        if let magazaAyari = ayarlar.magaza {
            magaza = Magaza(ayar: magazaAyari) { [weak self] bildirim, teslim in
                self?.magazaBildir(bildirim, islev: magazaAyari.islev, teslim: teslim)
            }
        }

        acilisPerdesiniKoy(web)
        NotificationCenter.default.addObserver(self,
                                               selector: #selector(yaziBoyutuDegisti),
                                               name: UIContentSizeCategory.didChangeNotification,
                                               object: nil)
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    /// Her sayfanın başında çalışır. Sayfanın içerik güvenlik kuralı (CSP) bu betiği etkilemez.
    private func sayfaBetigi(kanal: String) -> String {
        return """
        (function () {
          // WKWebView window.print() işlevini desteklemez. Çağrı yerel yazdırma penceresine yönlendirilir.
          window.print = function () {
            window.webkit.messageHandlers.\(kanal).postMessage('{"tur":"yazdir"}');
          };
          var kok = document.documentElement;
          if (kok) {
            // Uzun basışta bağlantı menüsü açılmaz.
            kok.style.setProperty('-webkit-touch-callout', 'none');
            // Sistemdeki yazı boyutu ayarı sayfaya taşınır.
            kok.style.setProperty('-webkit-text-size-adjust', '\(yaziYuzdesi())%');
          }
        })();
        """
    }

    // MARK: - Adres yardımcıları

    func yerelMi(_ adres: URL) -> Bool {
        return adres.scheme?.lowercased() == yerelSema && adres.host?.lowercased() == yerelAlan
    }

    private func yerelMi(_ koken: WKSecurityOrigin) -> Bool {
        return koken.protocol.lowercased() == yerelSema && koken.host.lowercased() == yerelAlan
    }

    /// Sayfa adresinde kabuk ve dil parametresi yoksa eklenmiş halini verir. Ekleme gerekmiyorsa nil döner.
    func parametreliAdres(_ adres: URL) -> URL? {
        guard var parcalar = URLComponents(url: adres, resolvingAgainstBaseURL: false) else { return nil }
        let yol = parcalar.path
        guard yol.isEmpty || yol == "/" || yol.hasSuffix(".html") else { return nil }
        var ogeler = parcalar.queryItems ?? []
        if ogeler.contains(where: { $0.name == "kabuk" }) { return nil }
        ogeler.removeAll { $0.name == "dil" }
        ogeler.append(URLQueryItem(name: "kabuk", value: "ios"))
        ogeler.append(URLQueryItem(name: "dil", value: etkinDil))
        if yol.isEmpty { parcalar.path = "/" }
        parcalar.queryItems = ogeler
        return parcalar.url
    }

    private func metin(_ anahtar: String) -> String {
        // Kullanıcı dili oyunun içinden değiştirdiyse yerel metinler de o dilde gelir.
        if let yol = Bundle.main.path(forResource: etkinDil, ofType: "lproj"), let paket = Bundle(path: yol) {
            return paket.localizedString(forKey: anahtar, value: nil, table: nil)
        }
        return NSLocalizedString(anahtar, comment: "")
    }

    // MARK: - İletiler

    fileprivate func iletiGeldi(_ ileti: WKScriptMessage) {
        guard let ayarlar = kabukAyari, ileti.name == ayarlar.kanal else { return }
        // Yalnız ana çerçeve ve paket kökeni kabul edilir.
        guard ileti.frameInfo.isMainFrame, yerelMi(ileti.frameInfo.securityOrigin) else {
            NSLog("Kabuk: ileti reddedildi. Yabancı çerçeve ya da köken.")
            return
        }
        // Bilinmeyen ya da bozuk ileti sessizce yok sayılır.
        guard let cozulen = Ileti.coz(ileti.body) else { return }
        switch cozulen {
        case .hazir:
            boslukOturuncaPerdeyiKaldir()
        case .titresim(let guc):
            titret(guc)
        case .yazdir:
            yazdir()
        case .paylas(let icerik):
            paylas(icerik)
        case .dil(let kod):
            // iOS uygulama dilini koddan değiştirmeye izin vermez. Seçim yalnız bu açılışta izlenir.
            // Kalıcı seçim web tarafında saklanır. Sistemdeki uygulama dili Ayarlar'dan değişir.
            if let dil = Diller.bul(kod, desteklenen: ayarlar.diller) { etkinDil = dil }
        case .disBaglanti(let adres):
            disBaglanti(adres, izinli: ayarlar.izinliAdresler)
        case .magaza(let istek):
            magazaIste(istek)
        }
    }

    /// Sistem dokunma geri bildirimini kullanır. Kullanıcı Ayarlar'dan kapattıysa titreşim olmaz.
    private func titret(_ guc: String) {
        switch guc {
        case "hafif":
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "basari":
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "hata":
            UINotificationFeedbackGenerator().notificationOccurred(.error)
        default:
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        }
    }

    private func paylas(_ icerik: String) {
        let sayfa = UIActivityViewController(activityItems: [icerik], applicationActivities: nil)
        // iPad'de paylaşım penceresi bir çapaya bağlanmak zorundadır.
        if let balon = sayfa.popoverPresentationController {
            balon.sourceView = view
            balon.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            balon.permittedArrowDirections = []
        }
        present(sayfa, animated: true, completion: nil)
    }

    private func disBaglanti(_ adres: String, izinli: IzinliAdres) {
        guard izinli.izinli(adres), let hedef = URL(string: adres) else {
            NSLog("Kabuk: izinli listede olmayan dış bağlantı reddedildi.")
            return
        }
        ebeveynKapisi(dogruysa: { [weak self] in
            UIApplication.shared.open(hedef, options: [:]) { acildi in
                if !acildi { self?.bilgiVer("acilamadi") }
            }
        })
    }

    // MARK: - Mağaza

    /// Durum sorusu sessizdir. Öbür işler ebeveyn kapısından geçer.
    /// Kapı yeni geçildiyse satın alma ve geri yükleme yeniden sormaz.
    private func magazaIste(_ istek: MagazaIsi) {
        guard let magaza = magaza else { return } // Bu uygulamada satın alma yok.
        if istek == .durum {
            magaza.durumIstendi()
            return
        }
        if istek == .kapi {
            guard magaza.kapiBaslat() else { return }
            ebeveynKapisi(govde: "kapi_magaza", olmazsa: { magaza.kapidanVazgecildi() }, dogruysa: {
                magaza.kapiGecildi()
                magaza.kapiyiBildir()
            })
            return
        }
        guard magaza.isBaslat() else { return }
        if magaza.kapiAcik {
            magazayiCalistir(istek)
            return
        }
        ebeveynKapisi(govde: istek == .al ? "kapi_satin_al" : "kapi_geri_yukle", olmazsa: { magaza.vazgecildi() }, dogruysa: { [weak self] in
            magaza.kapiGecildi()
            self?.magazayiCalistir(istek)
        })
    }

    private func magazayiCalistir(_ istek: MagazaIsi) {
        if istek == .al { magaza?.al(sahne: view.window?.windowScene) } else { magaza?.geriYukle() }
    }

    /// Sonucu sayfaya yollar. Yalnız paket içi sayfanın ana çerçevesinde çalışır. Sayfa aldıysa teslim(true) çağrılır.
    private func magazaBildir(_ bildirim: MagazaBildirimi, islev: String, teslim: @escaping @MainActor (Bool) -> Void) {
        guard let web = webView, let adres = web.url, yerelMi(adres) else {
            teslim(false)
            return
        }
        web.evaluateJavaScript(bildirim.betik(islev: islev)) { sonuc, _ in teslim((sonuc as? Bool) ?? false) }
    }

    // MARK: - Ebeveyn kapısı

    /// Çocuğun oyunun dışına tek başına çıkmasını ve satın alma yapmasını önler.
    /// Yanıt yanlışsa pencere yeni bir soruyla yeniden açılır ve yanlış olduğunu söyler. VoiceOver açılan pencerenin yazısını okur.
    /// Yanıt boşsa aynı soru yeniden açılır, hak azalmaz ve yanıtın yazılması istenir.
    /// Vazgeçilirse ya da kapı açılamazsa `olmazsa` çağrılır.
    /// Art arda 3 yanlıştan sonra 30 saniye soru yerine bekleme yazısı gösterilir.
    private func ebeveynKapisi(govde: String = "kapi_govde", sorulan: CarpmaSorusu? = nil, uyari: String? = nil, olmazsa: @escaping () -> Void = {}, dogruysa: @escaping () -> Void) {
        guard presentedViewController == nil, view.window != nil else {
            olmazsa()
            return
        }
        if kapiDenemesi.kalanSaniye(.now) > 0 {
            beklemeyiGoster(olmazsa)
            return
        }
        let soru = sorulan ?? CarpmaSorusu.rastgele()
        let soruMetni = String(format: metin("kapi_soru"), soru.a, soru.b)
        // Yanlış ya da boş yanıttan sonra önce uyarı söylenir, sonra soru gelir.
        let giris = uyari ?? metin(govde)
        let pencere = UIAlertController(title: metin("kapi_baslik"),
                                        message: giris + "\n\n" + soruMetni,
                                        preferredStyle: .alert)
        let ipucu = metin("kapi_ipucu")
        pencere.addTextField { alan in
            alan.keyboardType = .numberPad
            alan.placeholder = ipucu
            alan.textAlignment = .center
            alan.accessibilityLabel = soruMetni
        }
        pencere.addAction(UIAlertAction(title: metin("iptal"), style: .cancel) { _ in olmazsa() })
        pencere.addAction(UIAlertAction(title: metin("devam"), style: .default) { [weak self, weak pencere] _ in
            guard let self = self else {
                olmazsa()
                return
            }
            switch self.kapiDenemesi.yanitla(soru, pencere?.textFields?.first?.text, .now) {
            case .dogru:
                dogruysa()
            case .bos:
                self.ebeveynKapisi(govde: govde, sorulan: soru, uyari: self.metin("kapi_bos"), olmazsa: olmazsa, dogruysa: dogruysa)
            case .yanlis:
                // Üçüncü yanlışta bu çağrı soru yerine bekleme yazısını gösterir.
                let uyari = String(format: self.metin("kapi_yanlis"), self.kapiDenemesi.kalanDeneme)
                self.ebeveynKapisi(govde: govde, sorulan: CarpmaSorusu.farkli(soru), uyari: uyari, olmazsa: olmazsa, dogruysa: dogruysa)
            }
        })
        present(pencere, animated: true, completion: nil)
    }

    /// Yeni soru için kalan süreyi söyler. Saniye ilerler, süre dolunca yazı bunu söyler. Pencere kapanınca `sonra` çağrılır, sayfadaki düğme kilitli kalmaz.
    private func beklemeyiGoster(_ sonra: @escaping () -> Void) {
        guard presentedViewController == nil else {
            sonra()
            return
        }
        let pencere = UIAlertController(title: metin("kapi_bekle_baslik"),
                                        message: String(format: metin("kapi_bekle"), kapiDenemesi.kalanSaniye(.now)),
                                        preferredStyle: .alert)
        pencere.addAction(UIAlertAction(title: metin("tamam"), style: .default) { [weak self] _ in
            self?.bekleyis?.cancel()
            sonra()
        })
        present(pencere, animated: true, completion: nil)
        bekleyis?.cancel()
        bekleyis = Task { @MainActor [weak self, weak pencere] in
            while let sure = self?.kapiDenemesi.sonrakiDegisim(.now) {
                try? await Task.sleep(for: sure)
                guard !Task.isCancelled, let self = self, let pencere = pencere else { return }
                let kalan = self.kapiDenemesi.kalanSaniye(.now)
                if kalan > 0 { pencere.message = String(format: self.metin("kapi_bekle"), kalan) }
            }
            guard !Task.isCancelled, let self = self, let pencere = pencere else { return }
            // Saniyeler VoiceOver'a duyurulmaz. Yalnız sürenin dolduğu duyurulur.
            let bitti = self.metin("kapi_bekle_bitti")
            pencere.title = self.metin("kapi_baslik")
            pencere.message = bitti
            UIAccessibility.post(notification: .announcement, argument: bitti)
        }
    }

    private func bilgiVer(_ anahtar: String) {
        guard presentedViewController == nil else { return }
        let pencere = UIAlertController(title: nil, message: metin(anahtar), preferredStyle: .alert)
        pencere.addAction(UIAlertAction(title: metin("devam"), style: .default, handler: nil))
        present(pencere, animated: true, completion: nil)
    }

    // MARK: - Yazdırma

    /// Baskı sayfası açıksa onu yazdırır. Değilse baskı sayfasını görünmeyen bir web görünümünde hazırlar.
    private func yazdir() {
        guard let web = webView, let ayarlar = kabukAyari else { return }
        if let acik = web.url, yerelMi(acik), acik.path.hasSuffix("/" + ayarlar.baskiSayfasi) {
            yazdirmaPenceresiniAc(web)
            return
        }
        guard let hedef = URL(string: "\(yerelSema)://\(yerelAlan)/\(ayarlar.baskiSayfasi)?kabuk=ios&dil=\(etkinDil)") else { return }
        baskiyiTemizle()
        // Aynı yapı kullanılır. Böylece dosyalar yine paketin içinden gelir.
        let gizli = WKWebView(frame: web.bounds, configuration: web.configuration)
        gizli.isUserInteractionEnabled = false
        gizli.accessibilityElementsHidden = true
        gizli.alpha = 0
        let temsilci = BaskiTemsilcisi(enCok: Self.baskiEnCok) { [weak self, weak gizli] in
            guard let self = self, let gizli = gizli, gizli === self.baskiGorunumu else { return }
            self.yazdirmaPenceresiniAc(gizli)
        }
        gizli.navigationDelegate = temsilci
        baskiGorunumu = gizli
        baskiTemsilcisi = temsilci
        web.insertSubview(gizli, at: 0)
        gizli.load(URLRequest(url: hedef))
    }

    private func yazdirmaPenceresiniAc(_ kaynak: WKWebView) {
        let yazici = UIPrintInteractionController.shared
        let bilgi = UIPrintInfo.printInfo()
        bilgi.outputType = .general
        bilgi.jobName = (Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String) ?? ""
        yazici.printInfo = bilgi
        yazici.printFormatter = kaynak.viewPrintFormatter()
        let bitince: UIPrintInteractionController.CompletionHandler = { [weak self] _, _, _ in
            self?.baskiyiTemizle()
        }
        if traitCollection.userInterfaceIdiom == .pad {
            let orta = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            yazici.present(from: orta, in: view, animated: true, completionHandler: bitince)
        } else {
            yazici.present(animated: true, completionHandler: bitince)
        }
    }

    private func baskiyiTemizle() {
        baskiGorunumu?.navigationDelegate = nil
        baskiGorunumu?.removeFromSuperview()
        baskiGorunumu = nil
        baskiTemsilcisi = nil
    }

    // MARK: - Açılış perdesi

    /// Açılış ekranının aynısı. Web sayfası "hazir" iletisini gönderene kadar kalır. En çok 3 saniye bekler.
    private func acilisPerdesiniKoy(_ web: WKWebView) {
        let perde = UIImageView(image: UIImage(named: "Splash"))
        perde.contentMode = .scaleAspectFill
        perde.clipsToBounds = true
        perde.backgroundColor = Self.marka
        perde.isUserInteractionEnabled = true // Alttaki sayfaya dokunma geçmesin.
        perde.isAccessibilityElement = false
        kapla(perde, ust: web)
        acilisPerdesi = perde
        web.scrollView.accessibilityElementsHidden = true // Perde varken ekran okuyucu alttaki sayfayı okumasın.
        DispatchQueue.main.asyncAfter(deadline: .now() + Self.acilisEnCok) { [weak self] in
            guard let self = self, self.acilisPerdesi != nil else { return }
            NSLog("Kabuk: perde süre dolunca kalktı.")
            self.acilisPerdesiniKaldir()
        }
    }

    /// Sayfanın o an kullandığı üst ve sol boşluğu CSS pikseli olarak okur.
    private func sayfaBoslugu(_ web: WKWebView, _ sonra: @escaping ([Double]) -> Void) {
        let betik = """
        (() => { const e = document.createElement('div');
          e.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) 0 0 env(safe-area-inset-left,0px)';
          document.body.append(e); const c = getComputedStyle(e), b = [parseFloat(c.paddingTop), parseFloat(c.paddingLeft)];
          e.remove(); return b; })()
        """
        web.evaluateJavaScript(betik) { sonuc, _ in sonra(sonuc as? [Double] ?? []) }
    }

    /// iOS çentik boşluğunu sayfaya geç bildirir. Perde erken kalkarsa sayfa görünürken aşağı kayar ve ilk dokunuş boşa gider.
    /// Sayfadaki boşluk pencerenin boşluğuyla aynı olana kadar bekler. En çok bekleme süresini acilisEnCok belirler.
    private func boslukOturuncaPerdeyiKaldir() {
        guard acilisPerdesi != nil, let web = webView else { return }
        sayfaBoslugu(web) { [weak self, weak web] bosluk in
            guard let self = self, let web = web, self.acilisPerdesi != nil else { return }
            // Pencerenin boşluğu esas alınır. Görünümün kendi boşluğu ilk anda 0 okunabilir.
            if let beklenen = web.window?.safeAreaInsets, bosluk.count == 2,
               abs(bosluk[0] - Double(beklenen.top)) < 1, abs(bosluk[1] - Double(beklenen.left)) < 1 {
                NSLog("Kabuk: perde kalktı, üst boşluk %.0f", bosluk[0])
                self.acilisPerdesiniKaldir()
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self, weak web] in
                    guard let self = self, let web = web else { return }
                    self.sayfaBoslugu(web) { NSLog("Kabuk: perdeden sonra üst boşluk %.0f", $0.first ?? -1) }
                }
                return
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.03) { [weak self] in
                self?.boslukOturuncaPerdeyiKaldir()
            }
        }
    }

    private func acilisPerdesiniKaldir() {
        guard let perde = acilisPerdesi else { return }
        acilisPerdesi = nil
        webView?.scrollView.accessibilityElementsHidden = false
        UIAccessibility.post(notification: .screenChanged, argument: nil)
        guard !UIAccessibility.isReduceMotionEnabled else { perde.removeFromSuperview(); return }
        let gecis = UIViewPropertyAnimator(duration: Self.hareketSuresi, timingParameters: Self.hareketEgrisi)
        gecis.addAnimations { perde.alpha = 0 }
        gecis.addCompletion { _ in perde.removeFromSuperview() }
        gecis.startAnimation()
    }

    private func kapla(_ alt: UIView, ust: UIView) {
        alt.translatesAutoresizingMaskIntoConstraints = false
        ust.addSubview(alt)
        NSLayoutConstraint.activate([
            alt.topAnchor.constraint(equalTo: ust.topAnchor),
            alt.bottomAnchor.constraint(equalTo: ust.bottomAnchor),
            alt.leadingAnchor.constraint(equalTo: ust.leadingAnchor),
            alt.trailingAnchor.constraint(equalTo: ust.trailingAnchor)
        ])
    }

    // MARK: - Yerel hata ekranı

    fileprivate func yuklemeHatasi(_ hata: Error) {
        let ayrinti = hata as NSError
        // Kabuğun kendi iptal ettiği gezinmeler hata sayılmaz.
        if ayrinti.domain == NSURLErrorDomain && ayrinti.code == NSURLErrorCancelled { return }
        if ayrinti.domain == "WebKitErrorDomain" && ayrinti.code == 102 { return }
        hataGoster()
    }

    /// Başlık, açıklama ve tek düğmeli yerel ekran. Düğme oyunu baştan yükler. Uygulama kapanmaz.
    fileprivate func hataGoster() {
        guard hataEkrani == nil, let web = webView else { return }
        acilisPerdesiniKaldir()

        let zemin = UIView()
        zemin.backgroundColor = Self.marka

        let baslik = UILabel()
        baslik.text = metin("hata_baslik")
        baslik.font = UIFontMetrics(forTextStyle: .title1).scaledFont(for: .systemFont(ofSize: 26, weight: .bold))
        baslik.adjustsFontForContentSizeCategory = true
        baslik.textColor = Self.krem
        baslik.numberOfLines = 0
        baslik.textAlignment = .center
        baslik.accessibilityTraits = .header

        let govde = UILabel()
        govde.text = metin("hata_govde")
        govde.font = UIFont.preferredFont(forTextStyle: .body)
        govde.adjustsFontForContentSizeCategory = true
        govde.textColor = Self.krem
        govde.numberOfLines = 0
        govde.textAlignment = .center

        var gorunum = UIButton.Configuration.filled()
        gorunum.title = metin("yeniden_yukle")
        gorunum.baseBackgroundColor = Self.krem
        gorunum.baseForegroundColor = Self.koyu
        gorunum.cornerStyle = .medium
        gorunum.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 24, bottom: 14, trailing: 24)
        let dugme = UIButton(configuration: gorunum, primaryAction: UIAction { [weak self] _ in
            self?.yenidenYukle()
        })

        let sutun = UIStackView(arrangedSubviews: [baslik, govde, dugme])
        sutun.axis = .vertical
        sutun.alignment = .center
        sutun.spacing = 20
        sutun.translatesAutoresizingMaskIntoConstraints = false
        zemin.addSubview(sutun)

        kapla(zemin, ust: web)
        NSLayoutConstraint.activate([
            sutun.centerYAnchor.constraint(equalTo: zemin.safeAreaLayoutGuide.centerYAnchor),
            sutun.leadingAnchor.constraint(equalTo: zemin.safeAreaLayoutGuide.leadingAnchor, constant: 24),
            sutun.trailingAnchor.constraint(equalTo: zemin.safeAreaLayoutGuide.trailingAnchor, constant: -24),
            sutun.topAnchor.constraint(greaterThanOrEqualTo: zemin.safeAreaLayoutGuide.topAnchor, constant: 16),
            sutun.bottomAnchor.constraint(lessThanOrEqualTo: zemin.safeAreaLayoutGuide.bottomAnchor, constant: -16),
            dugme.heightAnchor.constraint(greaterThanOrEqualToConstant: 52)
        ])
        hataEkrani = zemin
        UIAccessibility.post(notification: .screenChanged, argument: baslik)
    }

    private func yenidenYukle() {
        hataEkrani?.removeFromSuperview()
        hataEkrani = nil
        loadWebView()
    }

    // MARK: - Yazı boyutu

    /// Sistemdeki yazı boyutu ayarının yüzde karşılığı. Varsayılan boyutta 100 döner.
    private func yaziYuzdesi() -> Int {
        return Int(UIFontMetrics.default.scaledValue(for: 100).rounded())
    }

    fileprivate func sayfaYuklendi() {
        yaziBoyutunuUygula()
    }

    @objc private func yaziBoyutuDegisti() {
        yaziBoyutunuUygula()
    }

    private func yaziBoyutunuUygula() {
        let betik = "document.documentElement.style.setProperty('-webkit-text-size-adjust','\(yaziYuzdesi())%')"
        webView?.evaluateJavaScript(betik, completionHandler: nil)
    }
}

// MARK: - İleti aktarıcı

/// Web görünümü ileti alıcısını güçlü tutar. Bu ara sınıf döngüsel bağı önler.
private final class ZayifIletici: NSObject, WKScriptMessageHandler {
    private weak var hedef: KabukDenetleyici?

    init(hedef: KabukDenetleyici) {
        self.hedef = hedef
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        hedef?.iletiGeldi(message)
    }
}

// MARK: - Gezinme bekçisi

/// Gezinmeyi denetler. Paket dışındaki adresleri engeller, sayfa adreslerine kabuk ve dil parametresi ekler.
/// Geri kalan işleri Capacitor'ın kendi temsilcisine aktarır.
private final class GezinmeBekcisi: NSObject, WKNavigationDelegate {
    private weak var sahip: KabukDenetleyici?
    private let asil: WebViewDelegationHandler?

    init(sahip: KabukDenetleyici, asil: WebViewDelegationHandler?) {
        self.sahip = sahip
        self.asil = asil
    }

    func webView(_ webView: WKWebView,
                 decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let sahip = sahip, let adres = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }
        let yeniPencere = navigationAction.targetFrame == nil
        let anaCerceve = navigationAction.targetFrame?.isMainFrame ?? true

        if !sahip.yerelMi(adres) {
            // WebView içinde dış adrese gezinme yoktur. Dış bağlantı yalnız disBaglanti iletisiyle açılır.
            NSLog("Kabuk: dış gezinme engellendi: %@://%@", adres.scheme ?? "?", adres.host ?? "?")
            decisionHandler(.cancel)
            return
        }
        if anaCerceve && navigationAction.navigationType != .backForward {
            if let duzeltilmis = sahip.parametreliAdres(adres) {
                decisionHandler(.cancel)
                webView.load(URLRequest(url: duzeltilmis))
                return
            }
            if yeniPencere {
                // Yeni pencere isteyen paket içi bağlantı aynı görünümde açılır.
                decisionHandler(.cancel)
                webView.load(URLRequest(url: adres))
                return
            }
        }
        if let asil = asil {
            asil.webView(webView, decidePolicyFor: navigationAction, decisionHandler: decisionHandler)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView,
                 decidePolicyFor navigationResponse: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        // Paketten eksik bir sayfa istenirse boş ekran yerine yerel hata ekranı açılır.
        if navigationResponse.isForMainFrame,
           let yanit = navigationResponse.response as? HTTPURLResponse,
           yanit.statusCode >= 400 {
            decisionHandler(.cancel)
            sahip?.hataGoster()
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        asil?.webView(webView, didStartProvisionalNavigation: navigation)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        asil?.webView(webView, didFinish: navigation)
        sahip?.sayfaYuklendi()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        asil?.webView(webView, didFail: navigation, withError: error)
        sahip?.yuklemeHatasi(error)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        asil?.webView(webView, didFailProvisionalNavigation: navigation, withError: error)
        sahip?.yuklemeHatasi(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        // Sistem web sürecini kapattı. Uygulama kapanmaz, yerel hata ekranı açılır.
        NSLog("Kabuk: web süreci kapandı.")
        sahip?.hataGoster()
    }
}

// MARK: - Baskı temsilcisi

/// Baskı sayfası çizimini bitirince html öğesine data-hazir="1" yazar. O ana kadar bekler, sonra haber verir.
private final class BaskiTemsilcisi: NSObject, WKNavigationDelegate {
    private let sonAn: Date
    private let hazirOlunca: () -> Void
    private var bildirildi = false

    init(enCok: TimeInterval, hazirOlunca: @escaping () -> Void) {
        self.sonAn = Date().addingTimeInterval(enCok)
        self.hazirOlunca = hazirOlunca
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        yokla(webView)
    }

    func webView(_ webView: WKWebView,
                 decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // Baskı görünümü yalnız ilk sayfayı yükler. Başka yere gitmez.
        decisionHandler(navigationAction.navigationType == .other ? .allow : .cancel)
    }

    private func yokla(_ webView: WKWebView) {
        if bildirildi { return }
        webView.evaluateJavaScript("document.documentElement.dataset.hazir || ''") { [weak self, weak webView] sonuc, _ in
            guard let self = self, let webView = webView, !self.bildirildi else { return }
            if (sonuc as? String) == "1" || Date() > self.sonAn {
                self.bildirildi = true
                self.hazirOlunca()
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.15) { [weak self, weak webView] in
                    guard let self = self, let webView = webView else { return }
                    self.yokla(webView)
                }
            }
        }
    }
}
