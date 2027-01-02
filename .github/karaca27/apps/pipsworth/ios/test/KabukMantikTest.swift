// Kabuğun saf mantığının testi. Xcode gerektirmez. Çalıştırma: bash paket/ios-test.sh
// Android'deki KabukMantikTest.java ile aynı örnekleri dener.

let DILLER = ["tr", "en", "de", "fr", "es", "it", "pt", "nl", "pl", "sv", "ru", "uk",
              "ar", "hi", "id", "vi", "th", "ja", "ko", "zh-Hans", "el"]
let IZINLI = IzinliAdres(httpsOnEkleri: ["https://karacaismail.github.io/pipsworth/"],
                         postaAdresleri: ["karacahanismail@gmail.com"])

var basarisiz = 0
var toplam = 0
func bekle(_ kosul: Bool, _ ad: String) {
    toplam += 1
    if !kosul {
        basarisiz += 1
        print("BAŞARISIZ: \(ad)")
    }
}

// Dil eşleme
bekle(Diller.bul("tr-TR", desteklenen: DILLER) == "tr", "tr-TR")
bekle(Diller.bul("de-AT", desteklenen: DILLER) == "de", "de-AT")
bekle(Diller.bul("PT-br", desteklenen: DILLER) == "pt", "PT-br")
bekle(Diller.bul("zh_CN", desteklenen: DILLER) == "zh-Hans", "zh_CN")
bekle(Diller.bul("zh-Hans-CN", desteklenen: DILLER) == "zh-Hans", "zh-Hans-CN")
bekle(Diller.bul("zh", desteklenen: DILLER) == "zh-Hans", "zh")
bekle(Diller.bul("in-ID", desteklenen: DILLER) == "id", "in-ID")
bekle(Diller.bul("zh-TW", desteklenen: DILLER) == nil, "zh-TW")
bekle(Diller.bul("zh-Hant-HK", desteklenen: DILLER) == nil, "zh-Hant-HK")
bekle(Diller.bul("fi-FI", desteklenen: DILLER) == nil, "fi-FI")
bekle(Diller.bul("", desteklenen: DILLER) == nil, "boş etiket")
bekle(Diller.bul(nil, desteklenen: DILLER) == nil, "nil etiket")
bekle(Diller.esle(["zh-TW", "ja-JP"], desteklenen: DILLER) == "ja", "zh-TW sonra ja")
bekle(Diller.esle(["fi-FI", "nb"], desteklenen: DILLER) == "en", "bilinmeyen en olur")
bekle(Diller.esle([], desteklenen: DILLER) == "en", "boş liste en olur")
bekle(Diller.esle(["fi", "el-GR", "tr"], desteklenen: DILLER) == "el", "ilk desteklenen")

// İleti ayrıştırma
bekle(Ileti.coz("{\"tur\":\"hazir\"}") == .hazir, "hazir")
bekle(Ileti.coz("{\"tur\":\"yazdir\"}") == .yazdir, "yazdir")
bekle(Ileti.coz("{\"tur\":\"titresim\",\"guc\":\"basari\"}") == .titresim("basari"), "titresim")
bekle(Ileti.coz("{\"tur\":\"paylas\",\"metin\":\"Merhaba\"}") == .paylas("Merhaba"), "paylas")
bekle(Ileti.coz("{\"tur\":\"dil\",\"kod\":\"zh-Hans\"}") == .dil("zh-Hans"), "dil")
bekle(Ileti.coz("{\"tur\":\"disBaglanti\",\"adres\":\"mailto:a@b.c\"}") == .disBaglanti("mailto:a@b.c"), "disBaglanti")
bekle(Ileti.coz("{\"tur\":\"magaza\",\"is\":\"durum\"}") == .magaza(.durum), "magaza durum")
bekle(Ileti.coz("{\"tur\":\"magaza\",\"is\":\"al\"}") == .magaza(.al), "magaza al")
bekle(Ileti.coz("{\"tur\":\"magaza\",\"is\":\"geriYukle\"}") == .magaza(.geriYukle), "magaza geriYukle")
bekle(Ileti.coz("{\"tur\":\"magaza\",\"is\":\"kapi\"}") == .magaza(.kapi), "magaza kapi")
let bozuklar: [Any?] = [
    "{\"tur\":\"magaza\"}", "{\"tur\":\"magaza\",\"is\":\"\"}", "{\"tur\":\"magaza\",\"is\":\"AL\"}",
    "{\"tur\":\"magaza\",\"is\":\"iade\"}", "{\"tur\":\"magaza\",\"is\":1}", "{\"tur\":\"magaza\",\"is\":[\"al\"]}",
    nil, "", "hazir", "[1,2]", 5, ["tur": "hazir"],
    "{\"tur\":5}", "{\"tur\":\"bilinmeyen\"}", "{\"tur\":\"titresim\"}",
    "{\"tur\":\"titresim\",\"guc\":\"deprem\"}", "{\"tur\":\"titresim\",\"guc\":3}",
    "{\"tur\":\"paylas\",\"metin\":\"   \"}", "{\"tur\":\"dil\",\"kod\":\"../x\"}", "{\"tur\":\"disBaglanti\"}"
]
for (sira, bozuk) in bozuklar.enumerated() {
    bekle(Ileti.coz(bozuk) == nil, "bozuk ileti \(sira)")
}
let uzun = String(repeating: "a", count: Ileti.enUzunMetin + 1)
bekle(Ileti.coz("{\"tur\":\"paylas\",\"metin\":\"\(uzun)\"}") == nil, "uzun metin")
let sinirda = String(repeating: "a", count: Ileti.enUzunMetin)
bekle(Ileti.coz("{\"tur\":\"paylas\",\"metin\":\"\(sinirda)\"}") != nil, "sınırdaki metin")
bekle(Ileti.coz("{\"tur\":\"hazir\"}" + String(repeating: " ", count: Ileti.enUzunIleti)) == nil, "uzun ileti")

// İzinli adres
for iyi in ["https://karacaismail.github.io/pipsworth/",
            "https://karacaismail.github.io/pipsworth/privacy.html",
            "https://KaracaIsmail.github.io/pipsworth/gizlilik.html?dil=tr#ust",
            "mailto:karacahanismail@gmail.com",
            "mailto:KaracahanIsmail@Gmail.com?subject=Pipsworth"] {
    bekle(IZINLI.izinli(iyi), "izinli olmalı: \(iyi)")
}
let kotuler: [String?] = [
    nil, "", "karacaismail.github.io/pipsworth/",
    "http://karacaismail.github.io/pipsworth/",
    "https://karacaismail.github.io/",
    "https://karacaismail.github.io/pipsworth",
    "https://karacaismail.github.io/baska/",
    "https://karacaismail.github.io/pipsworth/../baska/",
    "https://karacaismail.github.io/pipsworth/%2e%2e/baska/",
    "https://karacaismail.github.io/pipsworth/a%2Fb",
    "https://karacaismail.github.io.kotu.example/pipsworth/",
    "https://kotu.example/karacaismail.github.io/pipsworth/",
    "https://karacaismail.github.io@kotu.example/pipsworth/",
    "https://kullanici:parola@karacaismail.github.io/pipsworth/",
    "https://karacaismail.github.io:8443/pipsworth/",
    "https://karacaismail.github.io\\@kotu.example/pipsworth/",
    "https://karacaismail.github.io/pipsworth/ x",
    "javascript:alert(1)", "file:///etc/hosts", "tel:112", "itms-apps://x", "data:text/html,x",
    "mailto:baskasi@example.com",
    "mailto:karacahanismail@gmail.com,baskasi@example.com",
    "mailto:karacahanismail@gmail.com?cc=baskasi@example.com",
    "mailto:karacahanismail@gmail.com?subject=a&bcc=baskasi@example.com",
    "mailto:?to=karacahanismail@gmail.com"
]
for kotu in kotuler {
    bekle(!IZINLI.izinli(kotu), "reddedilmeli: \(kotu ?? "nil")")
}

// Ebeveyn kapısı sorusu: 12-19 çarpı 6-9
for _ in 0..<500 {
    let s = CarpmaSorusu.rastgele()
    bekle(s.a >= 12 && s.a <= 19 && s.b >= 6 && s.b <= 9, "sayı aralığı")
    bekle(s.dogruMu(String(s.a * s.b)), "doğru yanıt")
    bekle(!s.dogruMu(String(s.a + s.b)), "toplam yanlıştır")
}
let soru = CarpmaSorusu(a: 14, b: 7)
bekle(soru.dogruMu("98"), "98")
bekle(soru.dogruMu(" 98 "), "boşluklu 98")
bekle(soru.dogruMu("٩٨"), "Arap rakamları")
for yanlis in ["89", "", "9 8", "98.0", "-98", "0098"] {
    bekle(!soru.dogruMu(yanlis), "yanlış: \(yanlis)")
}
bekle(!soru.dogruMu(nil), "nil yanıt")
bekle(CarpmaSorusu(a: 19, b: 9).dogruMu("171"), "üç basamaklı yanıt")

// Ebeveyn kapısı: art arda 3 yanlıştan sonra 30 saniye soru açılmaz
let bas = ContinuousClock.now
var deneme = KapiDenemesi()
bekle(deneme.kalanSaniye(bas) == 0, "başta bekleme yok")
deneme.yanlis(bas)
deneme.yanlis(bas)
bekle(deneme.kalanSaniye(bas) == 0, "iki yanlışta bekleme yok")
deneme.dogru()
deneme.yanlis(bas)
deneme.yanlis(bas)
bekle(deneme.kalanSaniye(bas) == 0, "doğru yanıt sayacı sıfırlar")
deneme.yanlis(bas)
bekle(deneme.kalanSaniye(bas) == 30, "üçüncü yanlışta 30 saniye")
bekle(deneme.kalanSaniye(bas.advanced(by: .milliseconds(29_001))) == 1, "son saniye yukarı yuvarlanır")
bekle(deneme.kalanSaniye(bas.advanced(by: .seconds(30))) == 0, "30 saniyede biter")
deneme.yanlis(bas.advanced(by: .seconds(31)))
deneme.yanlis(bas.advanced(by: .seconds(31)))
bekle(deneme.kalanSaniye(bas.advanced(by: .seconds(31))) == 0, "bekleme sonrası sayaç baştan başlar")
deneme.yanlis(bas.advanced(by: .seconds(31)))
bekle(deneme.kalanSaniye(bas.advanced(by: .seconds(31))) == 30, "yeniden üç yanlış")

var hak = KapiDenemesi()
bekle(hak.kalanDeneme == 3, "başta üç deneme")
hak.yanlis(bas)
bekle(hak.kalanDeneme == 2, "ilk yanlıştan sonra iki deneme")
hak.yanlis(bas)
bekle(hak.kalanDeneme == 1, "ikinci yanlıştan sonra bir deneme")
hak.yanlis(bas)
bekle(hak.kalanDeneme == 3, "beklemeden sonraki soru üç denemeyle açılır")
hak.yanlis(bas)
hak.dogru()
bekle(hak.kalanDeneme == 3, "doğru yanıt denemeleri yeniler")

// Ebeveyn kapısı: boş yanıt hak azaltmaz
var bosHak = KapiDenemesi()
for bos in [nil, "", "  ", "\n", ""] as [String?] {
    bekle(bosHak.yanitla(soru, bos, bas) == .bos, "boş yanıt")
}
bekle(bosHak.kalanDeneme == 3 && bosHak.kalanSaniye(bas) == 0, "boş yanıt hak azaltmaz")
bekle(bosHak.yanitla(soru, "89", bas) == .yanlis, "yanlış yanıt")
bekle(bosHak.yanitla(soru, "", bas) == .bos && bosHak.kalanDeneme == 2, "yanlıştan sonra boş yanıt")
bekle(bosHak.yanitla(soru, "98", bas) == .dogru && bosHak.kalanDeneme == 3, "doğru yanıt")

// Ebeveyn kapısı: bekleme yazısı saniyede bir değişir
var sayac = KapiDenemesi()
bekle(sayac.sonrakiDegisim(bas) == nil, "bekleme yoksa değişim yok")
for _ in 0..<3 { sayac.yanlis(bas) }
bekle(sayac.sonrakiDegisim(bas) == .seconds(1), "ilk değişim bir saniye sonra")
bekle(sayac.sonrakiDegisim(bas.advanced(by: .milliseconds(400))) == .milliseconds(600), "saniye ortasında kalan süre")
bekle(sayac.sonrakiDegisim(bas.advanced(by: .seconds(30))) == nil, "süre dolunca değişim yok")
var sayacAni = bas.advanced(by: .milliseconds(400))
var adim = 0
while let sure = sayac.sonrakiDegisim(sayacAni) {
    let once = sayac.kalanSaniye(sayacAni)
    sayacAni = sayacAni.advanced(by: sure)
    bekle(sayac.kalanSaniye(sayacAni) == once - 1, "saniye atlanmaz")
    adim += 1
}
bekle(adim == 30, "30 adım")

var oncekiSoru = CarpmaSorusu.rastgele()
for _ in 0..<500 {
    let yeni = CarpmaSorusu.farkli(oncekiSoru)
    bekle(yeni.a != oncekiSoru.a || yeni.b != oncekiSoru.b, "yanlıştan sonra soru değişir")
    oncekiSoru = yeni
}

// Mağaza: kapı sorusu süren mağaza işinden bağımsızdır
var sira = MagazaSirasi()
bekle(sira.isBaslat(), "iş başlar")
bekle(!sira.isBaslat(), "ikinci iş başlamaz")
bekle(sira.kapiBaslat(), "iş sürerken kapı sorulur")
bekle(!sira.kapiBaslat(), "kapı bir kez sorulur")
sira.kapiBitti()
bekle(!sira.isBaslat(), "kapı yanıtı süren işi bitirmez")
bekle(sira.kapiBaslat(), "kapı yeniden sorulur")
sira.isBitti()
bekle(!sira.kapiBaslat(), "işin sonucu kapı sorusunu bitirmez")
bekle(sira.isBaslat(), "iş bitince yenisi başlar")

// Mağaza: hak kararı
bekle(HakKarari.karar(islem: .gecerli, eski: .hayir, magazayaUlasildi: false) == .acik, "internetsizken kayıtlı hak açık")
bekle(HakKarari.karar(islem: .gecerli, eski: .bilinmiyor, magazayaUlasildi: true) == .acik, "geçerli işlem yeter")
bekle(HakKarari.karar(islem: .yok, eski: .evet, magazayaUlasildi: false) == .acik, "eski kullanıcı açık")
bekle(HakKarari.karar(islem: .geriAlindi, eski: .evet, magazayaUlasildi: true) == .acik, "iade eski hakkı silmez")
bekle(HakKarari.karar(islem: .geriAlindi, eski: .hayir, magazayaUlasildi: false) == .kapali, "iade kapatır")
bekle(HakKarari.karar(islem: .yok, eski: .hayir, magazayaUlasildi: true) == .kapali, "hak yok")
bekle(HakKarari.karar(islem: .yok, eski: .hayir, magazayaUlasildi: false) == .bilinmiyor, "mağazaya ulaşılamadı")
bekle(HakKarari.karar(islem: .yok, eski: .bilinmiyor, magazayaUlasildi: true) == .bilinmiyor, "eski hak okunamadı")
bekle(HakKarari.karar(islem: .dogrulanamadi, eski: .hayir, magazayaUlasildi: true) == .bilinmiyor, "doğrulanamayan işlem")

// Mağaza: eski kullanıcı. Üretimde özgün derleme sınırdan küçükse tam oyun açıktır.
bekle(HakKarari.eskiHak(ozgunDerleme: "1", uretim: true, sinir: 3) == .evet, "derleme 1")
bekle(HakKarari.eskiHak(ozgunDerleme: "2", uretim: true, sinir: 3) == .evet, "derleme 2")
bekle(HakKarari.eskiHak(ozgunDerleme: "3", uretim: true, sinir: 3) == .hayir, "derleme 3")
bekle(HakKarari.eskiHak(ozgunDerleme: "10", uretim: true, sinir: 3) == .hayir, "10 metin olarak 3'ten küçük sayılmaz")
bekle(HakKarari.eskiHak(ozgunDerleme: "1.0", uretim: false, sinir: 3) == .hayir, "sandbox her zaman 1.0 verir")
bekle(HakKarari.eskiHak(ozgunDerleme: "1", uretim: false, sinir: 3) == .hayir, "üretim dışı")
bekle(HakKarari.eskiHak(ozgunDerleme: "1", uretim: true, sinir: nil) == .hayir, "sınır yoksa eski hak yok")
for belirsiz in ["", "1.0", "0.1.0", "-1", "+1", "abc"] {
    bekle(HakKarari.eskiHak(ozgunDerleme: belirsiz, uretim: true, sinir: 3) == .bilinmiyor, "belirsiz derleme: \(belirsiz)")
}

// Mağaza: ebeveyn kapısı izni 5 dakika sürer
let an = ContinuousClock.now
var izin = KapiIzni()
bekle(!izin.gecerli(an), "başta izin yok")
izin.ver(an)
bekle(izin.gecerli(an), "izin hemen geçerli")
bekle(izin.gecerli(an.advanced(by: .seconds(299))), "299 saniye geçerli")
bekle(!izin.gecerli(an.advanced(by: .seconds(300))), "300 saniyede biter")
bekle(!izin.gecerli(an.advanced(by: .seconds(86_400))), "ertesi gün geçersiz")
izin.ver(an.advanced(by: .seconds(200)))
bekle(izin.gecerli(an.advanced(by: .seconds(400))), "yeni kapı süreyi baştan başlatır")
izin.birak()
bekle(!izin.gecerli(an.advanced(by: .seconds(201))), "bırakılan izin geçersiz")

// Mağaza: sayfaya giden nesne
bekle(MagazaBildirimi(durum: .bilinmiyor, fiyat: nil, olay: nil).json
      == "{\"durum\":\"bilinmiyor\",\"fiyat\":null,\"olay\":null}", "boş alanlar null")
bekle(MagazaBildirimi(durum: .acik, fiyat: "₺149,99", olay: .geriYuklendi).json
      == "{\"durum\":\"acik\",\"fiyat\":\"₺149,99\",\"olay\":\"geriYuklendi\"}", "dolu alanlar")
bekle(MagazaBildirimi(durum: .kapali, fiyat: nil, olay: nil).betik(islev: "zarMagaza")
      == "window.zarMagaza && (window.zarMagaza({\"durum\":\"kapali\",\"fiyat\":null,\"olay\":null}), true)", "betik")
let tuzak = "1\"'\\</script>\n\u{2028}\u{2029}\u{00A0}€"
let tuzakli = MagazaBildirimi(durum: .kapali, fiyat: tuzak, olay: .hata).json
bekle(!tuzakli.contains("\u{2028}") && !tuzakli.contains("\u{2029}") && !tuzakli.contains("\n") && !tuzakli.contains("<"), "tehlikeli karakter kalmaz")
let geri = (try? JSONSerialization.jsonObject(with: Data(tuzakli.utf8))) as? [String: Any]
bekle(geri?["fiyat"] as? String == tuzak, "fiyat bozulmadan geri okunur")
bekle([MagazaOlayi.kapiAcildi, .kapiIptal, .alindi, .geriYuklendi, .bulunamadi, .iptal, .bekliyor, .hata, .magazaYok].map { $0.rawValue }
      == ["kapiAcildi", "kapiIptal", "alindi", "geriYuklendi", "bulunamadi", "iptal", "bekliyor", "hata", "magazaYok"], "olay adları")

print("\(toplam) denetim, \(basarisiz) başarısız")
if basarisiz > 0 { exit(1) }
