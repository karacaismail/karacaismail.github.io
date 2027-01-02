import StoreKit
import UIKit

/// Tek seferlik satın alma. StoreKit 2 kullanır. Sunucu, hesap ve üçüncü taraf SDK yoktur.
/// Hak her zaman Apple'ın imzaladığı ve StoreKit'in doğruladığı kayıttan okunur. Uygulama ayrıca kayıt tutmaz.
@MainActor
final class Magaza {
    typealias Alici = @MainActor (_ bildirim: MagazaBildirimi, _ teslim: @escaping @MainActor (Bool) -> Void) -> Void

    /// Mağaza bu süre içinde yanıt vermezse ulaşılamadı sayılır.
    private static let enCokBekleme: TimeInterval = 15

    private let ayar: MagazaAyari
    private let alici: Alici
    private var dinleyici: Task<Void, Never>?
    private var gozlemciler: [NSObjectProtocol] = []

    private var durum: HakDurumu = .bilinmiyor
    /// Mağazadan son okumada gelen ürün. Mağazaya ulaşılamazsa boşalır, eski fiyat gösterilmez.
    private var urun: Product?
    private var fiyat: String? { urun?.displayPrice }
    private var eskiHak: HakKarari.EskiHak = .bilinmiyor
    private var sonBildirim: MagazaBildirimi?
    /// Hak açılınca artar. Daha önce başlayan okuma yeni hakkın üstüne yazamaz.
    private var nesil = 0
    private var sira = MagazaSirasi()
    private var izin = KapiIzni()
    /// Satın alma ya da parola penceresi açık olabilir.
    private var magazaPenceresi = false
    /// Sayfaya "alindi" olayı verilen işlemler
    private var duyurulan: Set<UInt64> = []
    /// Sayfa hazır değilken gelen "alindi" olayı sonraki bildirime kalır.
    private var alindiBekliyor = false

    init(ayar: MagazaAyari, alici: @escaping Alici) {
        self.ayar = ayar
        self.alici = alici
        if ayar.eskiHakSiniri == nil { eskiHak = .hayir }
        // Aile onayı, başka cihazdaki satın alma ve iade buradan gelir.
        dinleyici = Task { [weak self] in
            for await sonuc in StoreKit.Transaction.updates {
                guard let self = self else { return }
                await self.islemGeldi(sonuc)
            }
        }
        let merkez = NotificationCenter.default
        gozlemciler = [
            merkez.addObserver(forName: UIApplication.willEnterForegroundNotification, object: nil, queue: .main) { [weak self] _ in
                Task { @MainActor [weak self] in await self?.degistiyseBildir() }
            },
            merkez.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { self?.arkaPlanaGecildi() }
            }
        ]
    }

    deinit {
        dinleyici?.cancel()
        gozlemciler.forEach { NotificationCenter.default.removeObserver($0) }
    }

    // MARK: - Sayfanın istekleri

    /// Sessizdir. Pencere açmaz, parola istemez.
    func durumIstendi() {
        Task {
            await tazele()
            bildir(nil)
        }
    }

    /// Satın alma ya da geri yükleme başlıyorsa true döner. Süren bir iş varsa yalnız durumu bildirir. Olayı süren iş verir.
    func isBaslat() -> Bool {
        if sira.isBaslat() { return true }
        bildir(nil)
        return false
    }

    /// Satın alma ya da geri yükleme için sorulan kapı geçilmedi. Önceki izin de düşer.
    func vazgecildi() {
        izin.birak()
        sira.isBitti()
        bildir(.iptal)
    }

    func al(sahne: UIWindowScene?) {
        calistir { await self.satinAl(sahne) }
    }

    func geriYukle() {
        calistir { await self.hakkiAra() }
    }

    private func calistir(_ isi: @escaping @MainActor () async -> MagazaOlayi) {
        magazaPenceresi = true
        Task {
            let olay = await isi()
            magazaPenceresi = false
            sira.isBitti()
            // Pencere açıkken uygulamadan çıkıldıysa izin şimdi düşer.
            if UIApplication.shared.applicationState == .background { izin.birak() }
            bildir(olay)
        }
    }

    // MARK: - Ebeveyn kapısı izni

    var kapiAcik: Bool { izin.gecerli(.now) }

    func kapiGecildi() {
        izin.ver(.now)
    }

    /// Yalnız kapı istendi. Süren mağaza işi kapıyı engellemez. Soru zaten açıksa false döner, yanıtı o soru verir.
    func kapiBaslat() -> Bool {
        return sira.kapiBaslat()
    }

    /// Yalnız kapı istendi ve geçilmedi. Süren mağaza işi etkilenmez, sonucu ayrı olayla gelir.
    func kapidanVazgecildi() {
        sira.kapiBitti()
        izin.birak()
        bildir(.kapiIptal)
    }

    /// Yalnız kapı istendiyse sonucu hemen söyler. Fiyat değiştiyse ardından ayrıca bildirilir.
    func kapiyiBildir() {
        sira.kapiBitti()
        bildir(.kapiAcildi)
        Task { await degistiyseBildir() }
    }

    private func arkaPlanaGecildi() {
        if !magazaPenceresi { izin.birak() }
    }

    // MARK: - İşler

    private func satinAl(_ sahne: UIWindowScene?) async -> MagazaOlayi {
        await tazele()
        // Hakkı olan kullanıcıdan ikinci kez para istenmez.
        if durum == .acik { return .geriYuklendi }
        // Ekran Süresi satın almayı kapattıysa ya da ürün gelmediyse satın alma açılamaz.
        guard AppStore.canMakePayments, let urun = urun else { return .magazaYok }
        do {
            let sonuc: Product.PurchaseResult
            if #available(iOS 17.0, *), let sahne = sahne {
                sonuc = try await urun.purchase(confirmIn: sahne)
            } else {
                sonuc = try await urun.purchase()
            }
            switch sonuc {
            case .success(let dogrulama):
                guard case .verified(let islem) = dogrulama, islem.revocationDate == nil else { return .hata }
                hakAcildi()
                duyurulan.insert(islem.id)
                await islem.finish()
                return .alindi
            case .pending:
                return .bekliyor // Onay gelince Transaction.updates haber verir.
            case .userCancelled:
                return .iptal
            @unknown default:
                return .hata
            }
        } catch {
            return Self.olay(error)
        }
    }

    /// Önce cihazdaki kayda bakar. Hak yoksa App Store ile eşitler. Eşitleme parola isteyebilir.
    /// Bu yüzden yalnız yetişkin düğmeye basıp kapıyı geçince çağrılır.
    private func hakkiAra() async -> MagazaOlayi {
        await tazele()
        if durum == .acik { return .geriYuklendi }
        do {
            try await AppStore.sync()
            await tazele()
            if durum != .acik && eskiHak == .bilinmiyor {
                eskiHak = eskiHakkiCoz(try await AppTransaction.refresh())
                await tazele()
            }
        } catch {
            return Self.olay(error)
        }
        switch durum {
        case .acik: return .geriYuklendi
        case .kapali: return .bulunamadi
        case .bilinmiyor: return .magazaYok
        }
    }

    private static func olay(_ hata: Error) -> MagazaOlayi {
        if let hata = hata as? StoreKitError {
            switch hata {
            case .userCancelled: return .iptal
            case .networkError, .notAvailableInStorefront: return .magazaYok
            default: return .hata
            }
        }
        if let hata = hata as? Product.PurchaseError {
            switch hata {
            case .productUnavailable, .purchaseNotAllowed: return .magazaYok
            default: return .hata
            }
        }
        return .hata
    }

    // MARK: - Hak

    private func hakAcildi() {
        nesil += 1
        durum = .acik
        urun = nil
    }

    /// Hakkı ve fiyatı yeniden okur. Hak cihazdaki kayıtta varsa ağ beklenmez.
    private func tazele() async {
        let baslangic = nesil
        let islem = await islemiOku()
        if islem != .gecerli && eskiHak == .bilinmiyor {
            // refresh() parola penceresi açar. Bu yüzden burada yalnız shared okunur.
            if let sonuc = await Self.sureli({ try await AppTransaction.shared }) { eskiHak = eskiHakkiCoz(sonuc) }
        }
        var gelen: [Product]?
        if islem != .gecerli && eskiHak != .evet {
            let kimlik = ayar.urun
            gelen = await Self.sureli { try await Product.products(for: [kimlik]) }
        }
        guard baslangic == nesil else { return }
        urun = gelen?.first { $0.id == ayar.urun }
        durum = HakKarari.karar(islem: islem, eski: eskiHak, magazayaUlasildi: gelen != nil)
    }

    /// Ürünün cihazdaki kaydını okur. İnternetsiz de çalışır.
    private func islemiOku() async -> HakKarari.Islem {
        var dogrulanamadi = false
        for await sonuc in StoreKit.Transaction.currentEntitlements {
            switch sonuc {
            case .verified(let islem):
                if islem.productID == ayar.urun && islem.revocationDate == nil { return .gecerli }
            case .unverified(let islem, _):
                if islem.productID == ayar.urun { dogrulanamadi = true }
            }
        }
        if dogrulanamadi { return .dogrulanamadi }
        // İade edilen ürün currentEntitlements içinde görünmez. Son kayıt iade tarihini taşır.
        if let son = await StoreKit.Transaction.latest(for: ayar.urun), case .verified(let islem) = son, islem.revocationDate != nil {
            return .geriAlindi
        }
        return .yok
    }

    private func eskiHakkiCoz(_ sonuc: VerificationResult<AppTransaction>) -> HakKarari.EskiHak {
        guard case .verified(let kayit) = sonuc else { return .bilinmiyor }
        return HakKarari.eskiHak(ozgunDerleme: kayit.originalAppVersion,
                                 uretim: kayit.environment == .production,
                                 sinir: ayar.eskiHakSiniri)
    }

    private func islemGeldi(_ sonuc: VerificationResult<StoreKit.Transaction>) async {
        guard case .verified(let islem) = sonuc, islem.productID == ayar.urun else { return }
        if islem.revocationDate == nil {
            hakAcildi()
            bildir(duyurulan.insert(islem.id).inserted ? .alindi : nil)
        } else {
            await degistiyseBildir()
        }
        await islem.finish()
    }

    // MARK: - Bildirim

    private func degistiyseBildir() async {
        await tazele()
        if MagazaBildirimi(durum: durum, fiyat: fiyat, olay: nil) != sonBildirim { bildir(nil) }
    }

    private func bildir(_ olay: MagazaOlayi?) {
        sonBildirim = MagazaBildirimi(durum: durum, fiyat: fiyat, olay: nil)
        let gidecek = olay ?? (alindiBekliyor && durum == .acik ? .alindi : nil)
        alici(MagazaBildirimi(durum: durum, fiyat: fiyat, olay: gidecek)) { [weak self] teslimEdildi in
            if gidecek == .alindi { self?.alindiBekliyor = !teslimEdildi }
        }
    }

    // MARK: - Süre sınırı

    /// İş süresinde bitmezse ya da hata verirse nil döner. Sayfa yanıtsız kalmaz.
    private static func sureli<T: Sendable>(_ isi: @escaping @Sendable () async throws -> T) async -> T? {
        await withCheckedContinuation { devam in
            let yanit = TekYanit(devam)
            let istek = Task { yanit.ver(try? await isi()) }
            Task {
                try? await Task.sleep(nanoseconds: UInt64(enCokBekleme * 1_000_000_000))
                istek.cancel()
                yanit.ver(nil)
            }
        }
    }
}

/// İlk yanıtı verir, sonrakileri yok sayar.
@MainActor
private final class TekYanit<T: Sendable> {
    private var devam: CheckedContinuation<T?, Never>?

    init(_ devam: CheckedContinuation<T?, Never>) {
        self.devam = devam
    }

    func ver(_ deger: T?) {
        devam?.resume(returning: deger)
        devam = nil
    }
}
