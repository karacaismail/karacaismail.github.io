import Foundation

/// Uygulamaya özgü kabuk ayarları. Yeni uygulamada yalnız bu değerler değişir.
struct KabukAyari {
    /// Web sayfasının ileti gönderdiği kanalın adı. Örnek: ZarYerel
    let kanal: String
    /// Uygulamanın desteklediği dil kodları. Info.plist içindeki CFBundleLocalizations ile aynı olmalı.
    let diller: [String]
    /// Dışarıda açılabilecek adresler.
    let izinliAdresler: IzinliAdres
    /// Baskı sayfası. Örnek: yazdir.html
    let baskiSayfasi: String
    /// Uygulama içi satın alma. Verilmezse mağaza özelliği kapalıdır.
    var magaza: MagazaAyari?
}

/// Tek seferlik satın alma ayarları.
struct MagazaAyari {
    /// App Store Connect'teki ürün kimliği. Tür: tüketilmeyen ürün (non-consumable).
    let urun: String
    /// Sayfada sonucu alan işlevin adı. Örnek: zarMagaza
    let islev: String
    /// Satın almanın geldiği ilk derleme numarası (CFBundleVersion). Uygulamayı daha önceki derlemeyle alanların hakkı açıktır.
    /// Oyun eskiden ücretsiz değildiyse nil verin.
    let eskiHakSiniri: Int?
}
