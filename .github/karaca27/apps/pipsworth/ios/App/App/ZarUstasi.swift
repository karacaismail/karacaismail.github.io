import Foundation

/// Zar Ustası'na özgü ayarlar. Ortak davranış Kabuk klasöründedir.
final class ZarUstasiDenetleyici: KabukDenetleyici {
    override var ayar: KabukAyari {
        return KabukAyari(
            kanal: "ZarYerel",
            // js/diller.js ve Info.plist içindeki CFBundleLocalizations ile aynı liste
            diller: ["tr", "en", "de", "fr", "es", "it", "pt", "nl", "pl", "sv", "ru", "uk",
                     "ar", "hi", "id", "vi", "th", "ja", "ko", "zh-Hans", "el"],
            izinliAdresler: IzinliAdres(
                httpsOnEkleri: ["https://karacaismail.github.io/pipsworth/"],
                postaAdresleri: ["karacahanismail@gmail.com"]),
            baskiSayfasi: "yazdir.html",
            magaza: MagazaAyari(
                urun: "com.titanlar.pipsworth.tamoyun",
                islev: "zarMagaza",
                // 0.1.0 sürümü (derleme 1 ve 2) 20 rakiple ücretsizdi.
                eskiHakSiniri: 3))
    }
}
