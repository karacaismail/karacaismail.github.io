// Kenardan: ekran metinleri. Cümleler diller/<kod>.json içindedir. Türkçe kaynak dildir.
// Bu modül cümle yazmaz: anahtarı seçer, sayıları ve adları yerine koyar. Çeviri için yalnız diller/ değişir.
// index.html yalnız anahtar taşır (data-m), metni js/ana.js yerleştirir. Bu modül DOM kullanmaz.
// M nesnesinin biçimi sabittir. Değerler her okumada geçerli dilden gelir: dil değişince M de değişir.

let t = (anahtar) => '[' + anahtar + ']'
let tarihBicimi = (gun) => gun.toDateString()

/** Metin kaynağını bağlar. kaynak: { t(anahtar, degerler), tarih(Date) }. Tarayıcıda kabuk/dil.mjs nesnesidir. */
export function metinBagla(kaynak) {
  t = (anahtar, degerler) => kaynak.t(anahtar, degerler)
  tarihBicimi = (gun) => kaynak.tarih(gun)
}

const YON = { '>': 'sag', '<': 'sol', v: 'asagi', '^': 'yukari' }
const RENKLER = ['', 'kiremit', 'zeytin', 'deniz', 'hardal', 'erik', 'ortak']

const coz = (hamle) => {
  const m = /^([SK])(\d+)([<>v^])$/.exec(String(hamle))
  return m ? { satir: m[1] === 'S', sira: Number(m[2]), yon: m[3] } : { satir: true, sira: 1, yon: '>' }
}
// "Soldan 3. satır", "Üstten 2. sütun"
const sira = (hamle) => {
  const h = coz(hamle)
  return t(`sira.${YON[h.yon]}`, { n: h.sira })
}
// "sağa", "aşağı"
const yone = (hamle) => t(`yon.${YON[coz(hamle).yon]}`)
const renk = (no) => t(`renk.${RENKLER[no] || 'ortak'}`)

/** Düz metin taşıyan anahtarlardan canlı bir nesne kurar. Her okuma geçerli dili verir. */
const duz = (on, adlar, ek = {}) => Object.assign(Object.defineProperties({}, Object.fromEntries(adlar.map((ad) => [ad, { enumerable: true, get: () => t(on + ad) }]))), ek)
const yonTablosu = (on) => Object.defineProperties({}, Object.fromEntries(Object.entries(YON).map(([isaret, ad]) => [isaret, { enumerable: true, get: () => t(on + ad) }])))
const liste = (anahtar) => ({ enumerable: true, get: () => t(anahtar).split('\n') })

/** "YYYY-AA-GG" metnini geçerli dilin uzun tarihiyle yazar. Türkçede: "1 Ocak 2027 Cuma günü". */
export function tarihYaz(tarih) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tarih))
  if (!m) return ''
  return tarihBicimi(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
}

// Tanıtım adımı. talimat: oyuncudan bir iş ister (en çok 10 kelime). Değilse açıklamadır (en çok 15 kelime).
// Her adım tek cümle ve tek düşüncedir.
const adim = (anahtar, talimat = false) => ({ talimat, yaz: (izin) => t(anahtar, { izin }) })
const adimlar = (no, turler) => turler.map((talimat, i) => adim(`ogretici.${no}.${i}`, talimat))

const ekran = duz('ekran.', [
  'bolumAcYardim', 'menuAc', 'tahtaYardim', 'geriAl', 'yeniden', 'bitir', 'ipucu', 'yonler', 'vazgec', 'sonucGeri', 'sonucGec', 'menuBaslik', 'devam', 'bolumler', 'ayarlar',
  'ses', 'titresim', 'azHareket', 'azHareketNot', 'rahat', 'rahatNot', 'sinirsiz', 'sinirsizNot', 'onizleme', 'onizlemeNot', 'tekBasis', 'tekBasisNot', 'nasil', 'klavye', 'kapat',
])
Object.defineProperties(ekran, { kurallar: liste('ekran.kurallar'), klavyeListe: liste('ekran.klavyeListe') })

export const M = duz('', ['ad', 'gunluk', 'ozel', 'kaydirin', 'donus', 'hazirlaniyor', 'gunlukHata', 'ret', 'onizleRet', 'vazgecildi', 'oneriYok', 'geriAlYok', 'bastan', 'bastanGeriVar', 'bastanGeriAlindi', 'titresimYok', 'titresimVar'], {
  bolum: (no) => t('bolum', { n: Number(no) }),
  perde: (no) => t('perde', { n: no, ad: t(`perde.ad.${no}`) }),
  tahtaAdi: (w, h) => t('tahtaAdi', { w, h }),
  tarih: tarihYaz,

  // index.html içindeki sabit metinler. Anahtar HTML'de data-m, data-m-ad ya da data-m-liste ile verilir.
  ekran,
  // Ortak kabuğun hazır metinleri: dil, çıkış onayı, güncelleme, çevrimdışı, paylaşım, gizlilik.
  kabuk: duz('kabuk.', ['paylas', 'kopyalandi', 'cevrimdisi', 'geri']),
  cikis: duz('kabuk.cikis.', ['soru', 'evet', 'hayir']),
  guncelleme: duz('kabuk.guncelleme.', ['hazir', 'yenile']),
  gizlilik: duz('kabuk.gizlilik.', ['baslik']),
  paylasMetni: (centik, enCok) => t('paylas.metin', { centik, enCok }),
  paylasYok: () => t('paylas.yok'),

  // Başlıktaki iki öbek. Görünen parça kısadır, ekran okuyucu tam cümleyi okur.
  sayac: duz('sayac.', ['fiske', 'tas', 'ustaAsildi', 'izinTamam'], {
    usta: (n) => t('sayac.usta', { n }),
    kalan: (n) => t('sayac.kalan', { n }),
    izin: (n) => t('sayac.izin', { n }),
    fazla: (n) => t('sayac.fazla', { n }),
    fiskeTam: (harcanan, usta, kalan) => t('sayac.fiskeTam', { harcanan, usta, kalan }),
    fiskeTamAsildi: (harcanan, usta, kalan) => t('sayac.fiskeTamAsildi', { harcanan, usta, kalan }),
    tasTam: (kalan, izin) => t('sayac.tasTam', { kalan, izin }),
    tasTamIzinde: (kalan, izin) => t('sayac.tasTamIzinde', { kalan, izin }),
  }),

  baslangic: (izin) => (izin > 0 ? t('baslangic.izinli', { izin }) : t('baslangic')),
  // İlk üç bölüm terimleri ilk görüldükleri yerde açıklar. Adım numarası yapılan hamle sayısıdır.
  ogretici: {
    1: adimlar(1, [true, false, false]),
    2: adimlar(2, [true, false, false]),
    3: adimlar(3, [false, false, false]),
  },
  // Ortak taş ve kazık: cümle, öğe tahtada ilk kez işe karışana kadar gösterilir. Sonra ikinci cümle bir kez söylenir.
  ortakTanitim: { bekleyen: adim('ortakTanitim.bekleyen'), karisti: adim('ortakTanitim.karisti') },
  kazikTanitim: { bekleyen: adim('kazikTanitim.bekleyen'), isabet: adim('kazikTanitim.isabet'), dayandi: adim('kazikTanitim.dayandi') },

  // Kısa metin ekranda görünür. Tam metin ekran okuyucuya gider: sıra, sonuç ve kalan sayılar.
  gittiKisa: (n, renkNo) => t('gittiKisa', { n, renk: renk(renkNo) }),
  gittiOrtakKisa: (n, renkNo) => t('gittiOrtakKisa', { n, renk: renk(renkNo) }),
  bosKisa: (hamle) => t('bosKisa', { yon: yone(hamle) }),
  // Yanına ikinci bir cümle gelecekse kısa biçim kullanılır. Satır iki satırı geçmez.
  bosEnKisa: (hamle) => t('bosEnKisa', { yon: yone(hamle) }),
  hamleTam: (hamle, kisa, kalan, fiske) => t('hamleTam', { sira: sira(hamle), kisa, kalan, fiske }),
  onizleGider: (hamle, n, renkNo) => t('onizleGider', { n, renk: renk(renkNo), yon: yone(hamle) }),
  onizleBos: (hamle) => t('onizleBos', { yon: yone(hamle) }),
  onizleTam: (hamle, kisa) => t('onizleTam', { sira: sira(hamle), kisa }),
  yonAdi: yonTablosu('yonAdi.'),
  yonYolla: yonTablosu('yonYolla.'),
  yonKapali: yonTablosu('yonKapali.'),
  yonSecin: (x, y) => t('yonSecin', { x, y }),
  imlec: (x, y, icerik) => t('imlec', { x, y, icerik }),
  hucre: duz('hucre.', ['bos', 'ortak', 'kazik'], { tas: (renkNo) => t('hucre.tas', { renk: renk(renkNo) }) }),
  oneri: (hamle) => {
    const h = coz(hamle)
    return t(h.satir ? 'oneri.satir' : 'oneri.sutun', { n: h.sira, yon: yone(hamle) })
  },
  geriAlindi: (kalan) => (kalan >= 0 ? t('geriAlindi.kalan', { kalan }) : t('geriAlindi')),

  // Karar anları. Her biri bir turda en çok bir kez söylenir.
  an: duz('an.', ['sonFiske', 'izin', 'ustaAsildi']),

  dugme: duz('dugme.', ['bastanGeri', 'tahtayaBak', 'sonucuGoster', 'sonraki', 'yenidenDene', 'bolumlereDon', 'tekrar', 'daha', 'bosalt'], {
    geriAl: (kalan) => (kalan >= 0 ? t('dugme.geriAl.kalan', { kalan }) : t('ekran.geriAl')),
  }),

  sonuc: duz('sonuc.', ['usta', 'temiz', 'gecti', 'olmadi', 'yeniRekor', 'sonBolum'], {
    ustaAciklama: (fiske) => t('sonuc.ustaAciklama', { fiske }),
    temizAciklama: (fiske, usta) => t('sonuc.temizAciklama', { fiske, usta }),
    gectiAciklama: (kalan, izin) => t('sonuc.gectiAciklama', { kalan, izin }),
    olmadiAciklama: (kalan, izin) => (izin > 0 ? t('sonuc.olmadiAciklama.izinli', { kalan, izin }) : t('sonuc.olmadiAciklama', { kalan })),
    // Sıradaki hedef: her sonuçta tek cümle.
    hedefOlmadi: (fazla) => t('sonuc.hedefOlmadi', { fazla }),
    hedefGecti: (kalan) => t('sonuc.hedefGecti', { kalan }),
    hedefTemiz: (fark) => t('sonuc.hedefTemiz', { fark }),
    enIyiYeni: (fiske) => t('sonuc.enIyiYeni', { fiske }),
    enIyiEsit: (fiske) => t('sonuc.enIyiEsit', { fiske }),
    enIyiGeride: (enIyi) => t('sonuc.enIyiGeride', { enIyi }),
    centik: (n) => t('sonuc.centik', { n }),
    puan: (p) => t('sonuc.puan', { p }),
    rekor: (p) => t('sonuc.rekor', { p }),
  }),

  bolumler: duz('bolumler.', ['gunlukYeni'], {
    ad: (no, centik) => (centik > 0 ? t('bolumler.ad', { no, centik }) : t('bolumler.ad.yeni', { no })),
    // Erişilebilir adın devamı ve düğmede görünen kısa not.
    adEnIyi: (fiske) => t('bolumler.adEnIyi', { fiske }),
    adEnAzKalan: (kalan) => t('bolumler.adEnAzKalan', { kalan }),
    adUsta: (usta) => t('bolumler.adUsta', { usta }),
    notTemiz: (fiske, usta) => t('bolumler.notTemiz', { fiske, usta }),
    notGecti: (kalan, usta) => t('bolumler.notGecti', { kalan, usta }),
    notUsta: (usta) => t('bolumler.notUsta', { usta }),
    kilitli: (no) => t('bolumler.kilitli', { no }),
    kilitNotu: (no, onceki) => t('bolumler.kilitNotu', { no, onceki }),
    gunluk: (tarih) => t('bolumler.gunluk', { tarih }),
    gunlukSonuc: (centik, puan) => (centik > 0 ? t('bolumler.gunlukSonuc', { centik, puan }) : t('bolumler.gunlukSonuc.yok', { puan })),
    toplam: (centik, enCok) => t('bolumler.toplam', { centik, enCok }),
  }),

  // Kayıt durumu. Oyuncuya bir kez söylenir, menüdeki not kalıcıdır.
  kayit: duz('kayit.', ['cihazda', 'yazilamadi', 'yazilamiyor', 'yeniSurum', 'okunamadi']),
})
