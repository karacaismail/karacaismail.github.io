import Foundation

// Kabuğun ekrana bağlı olmayan mantığı. Yalnız Foundation kullanır.
// Android tarafındaki Diller, Ileti, IzinliAdres, CarpmaSorusu, KapiDenemesi, MagazaSirasi, HakKarari, KapiIzni ve MagazaBildirimi sınıflarıyla aynı kuralları uygular.

/// Sistem dil etiketini uygulamanın desteklediği dile çevirir. Kural js/diller.js ile aynıdır.
enum Diller {
    static let yedek = "en"
    /// Geleneksel Çince okuru basitleştirilmiş yazıya zorlanmaz.
    private static let geleneksel: Set<String> = ["hant", "tw", "hk", "mo"]

    /// "de-AT", "zh_CN", "PT-br" gibi bir etiketi desteklenen koda çevirir. Eşleşme yoksa nil döner.
    static func bul(_ etiket: String?, desteklenen: [String]) -> String? {
        guard let etiket = etiket else { return nil }
        let temiz = etiket.trimmingCharacters(in: .whitespacesAndNewlines).lowercased().replacingOccurrences(of: "_", with: "-")
        if temiz.isEmpty || temiz.count > 35 { return nil }
        if let tam = desteklenen.first(where: { $0.lowercased() == temiz }) { return tam }
        let parcalar = temiz.split(separator: "-").map(String.init)
        guard var ana = parcalar.first else { return nil }
        if ana == "in" { ana = "id" } // Endonezce için eski kod
        if ana == "zh" {
            if parcalar.contains(where: { geleneksel.contains($0) }) { return nil }
            return desteklenen.contains("zh-Hans") ? "zh-Hans" : nil
        }
        return desteklenen.contains(ana) ? ana : nil
    }

    /// Tercih sırasındaki ilk desteklenen dili verir. Hiçbiri uymazsa İngilizce döner.
    static func esle(_ etiketler: [String], desteklenen: [String]) -> String {
        for etiket in etiketler {
            if let kod = bul(etiket, desteklenen: desteklenen) { return kod }
        }
        return yedek
    }
}

/// Web sayfasından gelen ileti. Gövde JSON metnidir. Örnek: {"tur":"titresim","guc":"hafif"}
enum Ileti: Equatable {
    case hazir
    case yazdir
    case titresim(String)
    case paylas(String)
    case dil(String)
    case disBaglanti(String)
    case magaza(MagazaIsi)

    static let enUzunIleti = 4096
    static let enUzunMetin = 2000
    static let enUzunAdres = 2048

    /// Geçersiz ya da bilinmeyen ileti için nil döner. Çağıran onu sessizce yok sayar.
    static func coz(_ ham: Any?) -> Ileti? {
        guard let metin = ham as? String, !metin.isEmpty, metin.utf16.count <= enUzunIleti,
              let veri = metin.data(using: .utf8),
              let nesne = (try? JSONSerialization.jsonObject(with: veri, options: [])) as? [String: Any],
              let tur = alan(nesne, "tur", enUzun: 32) else { return nil }
        switch tur {
        case "hazir":
            return .hazir
        case "yazdir":
            return .yazdir
        case "titresim":
            guard let guc = alan(nesne, "guc", enUzun: 16), ["hafif", "orta", "basari", "hata"].contains(guc) else { return nil }
            return .titresim(guc)
        case "paylas":
            guard let icerik = alan(nesne, "metin", enUzun: enUzunMetin),
                  !icerik.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return nil }
            return .paylas(icerik)
        case "dil":
            guard let kod = alan(nesne, "kod", enUzun: 16),
                  kod.range(of: "^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$", options: .regularExpression) != nil else { return nil }
            return .dil(kod)
        case "disBaglanti":
            guard let adres = alan(nesne, "adres", enUzun: enUzunAdres) else { return nil }
            return .disBaglanti(adres)
        case "magaza":
            guard let ad = alan(nesne, "is", enUzun: 16), let istek = MagazaIsi(rawValue: ad) else { return nil }
            return .magaza(istek)
        default:
            return nil
        }
    }

    /// Alan yoksa, metin değilse, boşsa ya da uzunsa nil döner.
    private static func alan(_ nesne: [String: Any], _ ad: String, enUzun: Int) -> String? {
        guard let deger = nesne[ad] as? String, !deger.isEmpty, deger.utf16.count <= enUzun else { return nil }
        return deger
    }
}

/// Uygulamanın dışarıda açabileceği adreslerin listesi. Yalnız verilen https ön ekinin altı ve verilen posta adresi geçer.
struct IzinliAdres {
    /// "https://ornek.com/klasor/" biçiminde, sonu / ile biten adresler
    let httpsOnEkleri: [String]
    /// "ad@ornek.com" biçiminde adresler
    let postaAdresleri: [String]

    func izinli(_ ham: String?) -> Bool {
        guard let ham = ham, !ham.isEmpty, ham.utf16.count <= Ileti.enUzunAdres else { return false }
        // Boşluk, denetim karakteri, ters bölü ve ASCII dışı karakter kabul edilmez.
        for harf in ham.unicodeScalars where harf.value <= 0x20 || harf.value >= 0x7f || harf.value == 0x5c {
            return false
        }
        let kucuk = ham.lowercased()
        if kucuk.hasPrefix("mailto:") { return postaIzinli(String(ham.dropFirst(7))) }
        if kucuk.hasPrefix("https://") { return httpsIzinli(ham) }
        return false
    }

    private func httpsIzinli(_ ham: String) -> Bool {
        guard let adres = URLComponents(string: ham), adres.user == nil, adres.password == nil,
              let alan = adres.host?.lowercased(), !alan.isEmpty else { return false }
        if let kapi = adres.port, kapi != 443 { return false }
        let yol = adres.percentEncodedPath
        // Kodlanmış nokta, bölü ve ters bölü ile yol dışına çıkış denemesi reddedilir.
        let kucukYol = yol.lowercased()
        if kucukYol.contains("%2e") || kucukYol.contains("%2f") || kucukYol.contains("%5c") { return false }
        if yol.split(separator: "/", omittingEmptySubsequences: false).contains(where: { $0 == ".." || $0 == "." }) { return false }
        for onEk in httpsOnEkleri {
            guard let izinli = URLComponents(string: onEk), let izinliAlan = izinli.host?.lowercased() else { continue }
            if izinliAlan == alan && yol.hasPrefix(izinli.percentEncodedPath) { return true }
        }
        return false
    }

    private func postaIzinli(_ govde: String) -> Bool {
        let parcalar = govde.split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false).map(String.init)
        guard let alici = parcalar.first?.lowercased(), postaAdresleri.map({ $0.lowercased() }).contains(alici) else { return false }
        if parcalar.count < 2 { return true }
        // Yalnız konu ve gövde eklenebilir. Başka alıcı (to, cc, bcc) eklenemez.
        for cift in parcalar[1].split(separator: "&", omittingEmptySubsequences: false) {
            let ad = cift.split(separator: "=", maxSplits: 1, omittingEmptySubsequences: false).first.map { $0.lowercased() } ?? ""
            if ad != "subject" && ad != "body" { return false }
        }
        return true
    }
}

/// Ebeveyn kapısının sorusu: 12 ile 19 arasındaki sayı çarpı 6 ile 9 arasındaki sayı.
/// Oyunun çocuktan beklediği toplama becerisinden zordur. Soru cümlesi paket/metinler.json içindedir.
struct CarpmaSorusu {
    let a: Int
    let b: Int

    static func rastgele() -> CarpmaSorusu {
        return CarpmaSorusu(a: Int.random(in: 12...19), b: Int.random(in: 6...9))
    }

    /// Yanlış yanıttan sonra gelen soru öncekinden farklıdır.
    static func farkli(_ onceki: CarpmaSorusu) -> CarpmaSorusu {
        var yeni = rastgele()
        while yeni.a == onceki.a && yeni.b == onceki.b { yeni = rastgele() }
        return yeni
    }

    /// Boş yanıt yanlış sayılmaz.
    static func bosMu(_ yanit: String?) -> Bool {
        return (yanit ?? "").trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    func dogruMu(_ yanit: String?) -> Bool {
        guard let temiz = yanit?.trimmingCharacters(in: .whitespacesAndNewlines), !temiz.isEmpty, temiz.count <= 3 else { return false }
        var deger = 0
        for harf in temiz {
            // Arap ve Hint rakamları da sayılır. Klavye dili ne olursa olsun yanıt verilebilir.
            guard let rakam = harf.wholeNumberValue, rakam >= 0, rakam <= 9 else { return false }
            deger = deger * 10 + rakam
        }
        return deger == a * b
    }
}

/// Art arda yanlış yanıtları sayar. Üçüncü yanlıştan sonra 30 saniye yeni soru açılmaz.
/// Vazgeçmek sayacı değiştirmez. ContinuousClock kullanılır. Sistem saatini değiştirmek süreyi kısaltmaz.
struct KapiDenemesi {
    enum Sonuc { case bos, dogru, yanlis }

    static let enCokYanlis = 3
    static let bekleme: Duration = .seconds(30)

    private var yanlisSayisi = 0
    private var bitis: ContinuousClock.Instant?

    /// Yanıtı değerlendirir. Boş yanıt hak azaltmaz.
    mutating func yanitla(_ soru: CarpmaSorusu, _ yanit: String?, _ an: ContinuousClock.Instant) -> Sonuc {
        if CarpmaSorusu.bosMu(yanit) { return .bos }
        if soru.dogruMu(yanit) {
            dogru()
            return .dogru
        }
        yanlis(an)
        return .yanlis
    }

    mutating func yanlis(_ an: ContinuousClock.Instant) {
        yanlisSayisi += 1
        if yanlisSayisi < Self.enCokYanlis { return }
        yanlisSayisi = 0
        bitis = an.advanced(by: Self.bekleme)
    }

    mutating func dogru() {
        yanlisSayisi = 0
    }

    /// Beklemeden önce kalan deneme. Pencerede gösterilir.
    var kalanDeneme: Int { return Self.enCokYanlis - yanlisSayisi }

    /// Kalan süre, yukarı yuvarlanmış saniye. Bekleme yoksa 0 döner.
    func kalanSaniye(_ an: ContinuousClock.Instant) -> Int {
        guard let bitis = bitis, an < bitis else { return 0 }
        let kalan = an.duration(to: bitis).components
        return Int(kalan.seconds) + (kalan.attoseconds > 0 ? 1 : 0)
    }

    /// Gösterilen saniyenin değişmesine kalan süre. Bekleme yoksa nil döner.
    func sonrakiDegisim(_ an: ContinuousClock.Instant) -> Duration? {
        guard let bitis = bitis, an < bitis else { return nil }
        return an.duration(to: bitis) - .seconds(kalanSaniye(an) - 1)
    }
}

// MARK: - Mağaza

/// Süren mağaza işini ve açık kapı sorusunu ayrı izler. Kapı sorusu süren işi beklemez ve onu bitirmez.
struct MagazaSirasi {
    private var isSuruyor = false
    private var kapiSoruluyor = false

    /// Süren iş varsa false döner.
    mutating func isBaslat() -> Bool {
        if isSuruyor { return false }
        isSuruyor = true
        return true
    }

    mutating func isBitti() {
        isSuruyor = false
    }

    /// Kapı sorusu zaten açıksa false döner. Yanıtı açık olan soru verir.
    mutating func kapiBaslat() -> Bool {
        if kapiSoruluyor { return false }
        kapiSoruluyor = true
        return true
    }

    mutating func kapiBitti() {
        kapiSoruluyor = false
    }
}

/// Web sayfasının mağazadan isteyebileceği işler. Başka değer reddedilir.
enum MagazaIsi: String {
    case durum, kapi, al, geriYukle
}

/// Tam oyun hakkının durumu. Mağazaya ulaşılamadıysa "bilinmiyor" olur, "kapali" olmaz.
enum HakDurumu: String {
    case acik, kapali, bilinmiyor
}

/// Bir mağaza işinin ya da kapı sorusunun sonucu. kapiAcildi ve kapiIptal yalnız "kapi" isteğinin yanıtıdır.
enum MagazaOlayi: String {
    case kapiAcildi, kapiIptal, alindi, geriYuklendi, bulunamadi, iptal, bekliyor, hata, magazaYok
}

/// Mağazadan okunan bilgiden hakkı çıkarır.
enum HakKarari {
    /// Ürünün bu cihazdaki işlem kaydı.
    enum Islem {
        case yok, gecerli, geriAlindi, dogrulanamadi
    }

    /// Kullanıcı uygulamayı oyunun tamamı ücretsizken mi aldı?
    enum EskiHak {
        case evet, hayir, bilinmiyor
    }

    static func karar(islem: Islem, eski: EskiHak, magazayaUlasildi: Bool) -> HakDurumu {
        if islem == .gecerli || eski == .evet { return .acik }
        // Emin olunamayan durumda hak kapatılmaz.
        if eski == .bilinmiyor || islem == .dogrulanamadi { return .bilinmiyor }
        if islem == .geriAlindi { return .kapali }
        return magazayaUlasildi ? .kapali : .bilinmiyor
    }

    /// iOS'ta özgün sürüm, ilk indirilen paketin CFBundleVersion değeridir (derleme numarası).
    /// Sandbox ortamı her zaman "1.0" verir. Bu yüzden yalnız üretim ortamı sayılır.
    /// Karşılaştırma sayıyla yapılır. Metinle yapılsaydı "10" değeri "3" değerinden küçük çıkardı.
    static func eskiHak(ozgunDerleme: String, uretim: Bool, sinir: Int?) -> EskiHak {
        guard uretim, let sinir = sinir else { return .hayir }
        guard !ozgunDerleme.isEmpty, ozgunDerleme.allSatisfy({ $0.isASCII && $0.isNumber }),
              let derleme = Int(ozgunDerleme) else { return .bilinmiyor }
        return derleme < sinir ? .evet : .hayir
    }
}

/// Ebeveyn kapısı geçilince kısa süre yeniden sorulmaz. İzin yalnız bellektedir.
/// ContinuousClock kullanılır. Kullanıcı sistem saatini değiştirerek süreyi uzatamaz.
struct KapiIzni {
    static let sure: Duration = .seconds(5 * 60)

    private var verildi: ContinuousClock.Instant?

    mutating func ver(_ an: ContinuousClock.Instant) {
        verildi = an
    }

    mutating func birak() {
        verildi = nil
    }

    func gecerli(_ an: ContinuousClock.Instant) -> Bool {
        guard let verildi = verildi else { return false }
        return verildi.duration(to: an) < Self.sure
    }
}

/// Web sayfasına giden nesne: {"durum":…,"fiyat":…,"olay":…}
struct MagazaBildirimi: Equatable {
    let durum: HakDurumu
    /// Mağazanın yerelleştirdiği fiyat metni
    let fiyat: String?
    let olay: MagazaOlayi?

    var json: String {
        return "{\"durum\":\(Self.metin(durum.rawValue)),\"fiyat\":\(Self.metin(fiyat)),\"olay\":\(Self.metin(olay?.rawValue))}"
    }

    /// Sayfada çalışacak betik. Sayfa işlevi tanımladıysa true döner.
    func betik(islev: String) -> String {
        return "window.\(islev) && (window.\(islev)(\(json)), true)"
    }

    /// Metni JSON olarak kodlar. Betiği bölebilecek karakterler kaçışla yazılır.
    private static func metin(_ deger: String?) -> String {
        guard let deger = deger, let veri = try? JSONSerialization.data(withJSONObject: [deger]),
              let dizi = String(data: veri, encoding: .utf8) else { return "null" }
        return String(dizi.dropFirst().dropLast())
            .replacingOccurrences(of: "<", with: "\\u003c")
            .replacingOccurrences(of: "\u{2028}", with: "\\u2028")
            .replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }
}
