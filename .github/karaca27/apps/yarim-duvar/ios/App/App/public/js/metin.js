// Yarım Duvar ekran metinleri. Ekranda görünen ve ekran okuyucuya okunan her metin bu modülden geçer.
// Metnin kendisi burada durmaz: diller/<kod>.json dosyalarındadır (20 dil, kaynak dil tr).
// Bu modül anahtarları oyunun kullandığı biçime bağlar. Dil değişince aynı M nesnesi yeni dili verir.
// index.html içindeki sabit metinler data-dil ve data-dil-ozellik ile aynı anahtarları kullanır.
// Sayılar düz yazılır: puan ve yüzde her dilde aynı rakamlarla görünür.
import * as K from '../kural/kural.mjs'

// Çeviri işlevi. Kabuktaki dil modülü bağlanana kadar anahtarın kendisini verir.
let t = (ad) => '[' + ad + ']'

/** ceviri: (anahtar, degerler) => metin. js/ana.js kabuk/dil.mjs içindeki dil.t işlevini bağlar. */
export function metinBagla(ceviri) {
  t = ceviri
}

const s = (deger) => String(deger)
const terim = (ad, anlam) => ({ get ad() { return ad() }, get anlam() { return anlam() } })

// Sözlük: her kavramın ekranda tek adı vardır. Çeviriler de yalnız bu adları kullanır (diller/TERIMLER.md).
// Eş anlamlısı yazılmaz: test/derinlik.test.mjs yasak eş anlamlıları her koşuda arar.
//   ad: ekranda geçen biçim. anlam: Ayarlar penceresindeki "Kelimeler" listesinde oyuncuya gösterilen açıklama.
export const SOZLUK = {
  bolum: terim(() => t('sozluk.bolum.ad'), () => t('sozluk.bolum.anlam')),
  kat: terim(() => t('sozluk.kat.ad'), () => t('sozluk.kat.anlam')),
  tahta: terim(() => t('sozluk.tahta.ad'), () => t('sozluk.tahta.anlam')),
  tur: terim(() => t('sozluk.tur.ad'), () => t('sozluk.tur.anlam')),
  kesim: terim(() => t('sozluk.kesim.ad'), () => t('sozluk.kesim.anlam')),
  kesimHakki: terim(() => t('sozluk.kesimHakki.ad'), () => t('sozluk.kesimHakki.anlam')),
  kare: terim(() => t('sozluk.kare.ad'), () => t('sozluk.kare.anlam')),
  tugla: terim(() => t('sozluk.tugla.ad'), () => t('sozluk.tugla.anlam')),
  usta: terim(() => t('sozluk.usta.ad'), () => t('sozluk.usta.anlam')),
  yarimDuvar: terim(() => t('sozluk.yarimDuvar.ad'), () => t('sozluk.yarimDuvar.anlam')),
  rekor: terim(() => t('sozluk.rekor.ad'), () => t('sozluk.rekor.anlam')),
}

export const M = {
  sabit: {
    get ad() { return t('sabit.ad') },
    get kayitIsaret() { return t('sabit.kayitIsaret') },
  },
  baslik: {
    bolum: (no) => t('baslik.bolum', { no: s(no) }),
    gunluk: (sira) => t('baslik.gunluk', { sira: s(sira) }),
  },
  gosterge: {
    yuzde: (y) => t('gosterge.yuzde', { y: s(y) }),
    yuzdeAd: (y) => t('gosterge.yuzdeAd', { y: s(y) }),
    kesim: (k) => t('gosterge.kesim', { n: s(k) }),
    kesimAd: (k) => t('gosterge.kesimAd', { n: s(k) }),
    puan: (p) => t('gosterge.puan', { n: s(p) }),
  },
  yon: {
    get yatay() { return t('yon.yatay') },
    get dikey() { return t('yon.dikey') },
    // Düğmenin erişilebilir adı. Yön adı cümlenin içinde çevrilir: küçük harfe çevirme dile bırakılmaz.
    ad: (yatay) => (yatay ? t('yon.adYatay') : t('yon.adDikey')),
  },
  tut: {
    get hazir() { return t('tut.hazir') },
    get hazirTutmadan() { return t('tut.hazirTutmadan') },
    // Tutarken düğme metni tehlike kademesini söyler: 0 uzak, 1 yaklaşıyor, 2 bırakın, 3 hemen bırakın.
    get kademe() { return [t('tut.kademe0'), t('tut.kademe1'), t('tut.kademe2'), t('tut.kademe3')] },
    get kademeTutmadan() { return [t('tut.kademeTutmadan0'), t('tut.kademe1'), t('tut.kademeTutmadan2'), t('tut.kademeTutmadan3')] },
    get gecersiz() { return t('tut.gecersiz') },
    get hakYok() { return t('tut.hakYok') },
    get bolumBitti() { return t('tut.bolumBitti') },
    get aski() { return t('tut.aski') },
    get askiTutmadan() { return t('tut.askiTutmadan') },
    get klavye() { return t('tut.klavye') },
    get bag() { return t('tut.bag') },
  },
  // Öğretim: ilk bölümlerde durum satırında görünen tek satırlık ipuçları. Her biri tek iş söyler.
  // acilis anahtarı bölüm numarasıdır: b1 birinci bölümün açılış ipucudur.
  ogret: {
    acilis: {
      get b1() { return t('ogret.b1') },
      get b2() { return t('ogret.b2') },
      get b3() { return t('ogret.b3') },
      get b4() { return t('ogret.b4') },
      get b5() { return t('ogret.b5') },
      get b7() { return t('ogret.b7') },
    },
    acilisTutmadan: { get b1() { return t('ogret.b1Tutmadan') } },
    get akis() { return t('ogret.akis') },
    get akisTutmadan() { return t('ogret.akisTutmadan') },
    ilkKapandi: (artis) => t('ogret.ilkKapandi', { y: s(artis) }),
    get birak() { return t('ogret.birak') },
    get birakTutmadan() { return t('ogret.birakTutmadan') },
  },
  tahta: {
    get ad() { return t('tahta.ad') },
    nisan: (sutun, satir, yatay) => (yatay ? t('tahta.nisanYatay', { sutun: s(sutun), satir: s(satir) }) : t('tahta.nisanDikey', { sutun: s(sutun), satir: s(satir) })),
    uzanim: (a, b) => t('tahta.uzanim', { a: s(a), b: s(b) }),
    get bag() { return t('tahta.bag') },
  },
  // Durum satırı iki parçadır: [görünen kısa metin, ekran okuyucuya okunan ek ayrıntı].
  neden: {
    get 'top-ustunde'() { return [t('neden.topUstunde'), t('neden.topUstundeEk')] },
    get 'yer-yok'() { return [t('neden.yerYok'), t('neden.yerYokEk')] },
    get 'hak-yok'() { return [t('neden.hakYok'), ''] },
    get 'bolum-bitti'() { return [t('neden.bolumBitti'), ''] },
    get 'kesim-suruyor'() { return [t('neden.kesimSuruyor'), ''] },
    get 'tahta-disi'() { return [t('neden.tahtaDisi'), ''] },
  },
  durum: {
    kapandi: (artis) => t('durum.kapandi', { y: s(artis) }),
    toplam: (toplam) => t('durum.toplam', { y: s(toplam) }),
    puan: (p) => t('durum.puan', { n: s(p) }),
    get yarim() { return t('durum.yarim') },
    // Onarım öğretimi: ilk yarım duvarlardan sonra görünen tek cümle.
    get yarimIpucu() { return t('durum.yarimIpucu') },
    get yarimEk() { return t('durum.yarimEk') },
    get ayrildi() { return t('durum.ayrildi') },
    get yikildi() { return t('durum.yikildi') },
    get yikildiIpucu() { return t('durum.yikildiIpucu') },
    get yikildiEk() { return t('durum.yikildiEk') },
    get onarim() { return t('durum.onarim') },
    get hedef() { return t('durum.hedef') },
    get hedefEk() { return t('durum.hedefEk') },
    kalan: (k) => t('durum.kalan', { n: s(k) }),
    get aski() { return [t('durum.aski'), t('durum.askiEk')] },
    get askiTutmadan() { return [t('durum.aski'), t('durum.askiEkTutmadan')] },
    bitirKapali: (hedef) => t('durum.bitirKapali', { y: s(hedef) }),
    get cokKisa() { return [t('durum.cokKisa'), t('durum.cokKisaEk')] },
    get bastan() { return t('durum.bastan') },
    get rahatAcik() { return t('durum.rahatAcik') },
    get rahatKapali() { return t('durum.rahatKapali') },
    get silindi() { return t('durum.silindi') },
    // Kayıt yazılamayınca bir kez söylenir. Kalıcı açıklama Ayarlar penceresinde durur.
    kayitSorunu: {
      get kota() { return [t('durum.kayitKota'), t('durum.kayitKotaEk')] },
      get kapali() { return [t('durum.kayitKapali'), t('durum.kayitKapaliEk')] },
    },
    get gunlukBasladi() { return [t('durum.gunlukBasladi'), t('durum.gunlukBasladiEk')] },
  },
  // Tahtanın üstünde beliren kısa Canvas yazıları.
  tuval: {
    kazanc: (y) => t('tuval.kazanc', { y: s(y) }),
    get onarim() { return t('tuval.onarim') },
  },
  pafta: {
    get katlar() { return [t('pafta.kat1'), t('pafta.kat2'), t('pafta.kat3'), t('pafta.kat4')] },
    ozetTugla: (alinan, hepsi) => t('pafta.ozetTugla', { alinan: s(alinan), hepsi: s(hepsi) }),
    ozetUsta: (alinan, hepsi) => t('pafta.ozetUsta', { alinan: s(alinan), hepsi: s(hepsi) }),
    get ozetRahat() { return t('pafta.ozetRahat') },
    get usta() { return t('pafta.usta') },
    // Bölüm düğmesinin erişilebilir adı bu parçalardan kurulur. Görünen sayı ve usta yazısı adın içindedir.
    bolumAd: (no) => t('pafta.bolumAd', { no: s(no) }),
    bolumTugla: (tugla) => t('pafta.bolumTugla', { n: s(tugla) }),
    bolumRekor: (puan) => t('pafta.bolumRekor', { n: s(puan) }),
    get bolumUsta() { return t('pafta.bolumUsta') },
    get bolumYeni() { return t('pafta.bolumYeni') },
    bolumKilitli: (no) => t('pafta.bolumKilitli', { no: s(no) }),
    kilitNotu: (onceki) => t('pafta.kilitNotu', { no: s(onceki) }),
    gunlukRekor: (puan) => t('pafta.gunlukRekor', { n: s(puan) }),
    get gunlukYok() { return t('pafta.gunlukYok') },
    gunlukEnIyi: (puan, tarih) => t('pafta.gunlukEnIyi', { n: s(puan), tarih: s(tarih) }),
    gecmisBaslik: (gun) => t('pafta.gecmisBaslik', { n: s(gun) }),
    gunlukDevam: (sira) => t('pafta.gunlukDevam', { sira: s(sira) }),
    get gunlukOyna() { return t('pafta.gunlukOyna') },
  },
  ayar: {
    get acik() { return t('ayar.acik') },
    get kapali() { return t('ayar.kapali') },
    get ses() { return [t('ayar.ses'), t('ayar.sesAciklama')] },
    get titresim() { return [t('ayar.titresim'), t('ayar.titresimAciklama')] },
    get titresimYok() { return t('ayar.titresimYok') },
    get hareket() { return [t('ayar.hareket'), t('ayar.hareketAciklama')] },
    get hareketSistem() { return t('ayar.hareketSistem') },
    rahat: (ekKesim) => [t('ayar.rahat'), t('ayar.rahatAciklama', { n: s(ekKesim) })],
    get tutmadan() { return [t('ayar.tutmadan'), t('ayar.tutmadanAciklama')] },
    get silUyari() { return t('ayar.silUyari') },
    get silAciklama() { return t('ayar.silAciklama') },
    get surumHazir() { return t('ayar.surumHazir') },
  },
  // Anlatımdaki sayılar kural modülünden gelir: çeviri sayıyı yanlış yazamaz.
  get nasil() {
    const sayilar = { kesim: s(K.KESIM_PUANI), iki: s(K.TUGLA_ESIK[1]), uc: s(K.TUGLA_ESIK[K.TUGLA_ESIK.length - 1]) }
    return [
      t('nasil.1'), t('nasil.2'), t('nasil.3'), t('nasil.4'), t('nasil.5'), t('nasil.6'), t('nasil.7'), t('nasil.8'), t('nasil.9'),
      t('nasil.10', sayilar), t('nasil.11', sayilar), t('nasil.12'), t('nasil.13'), t('nasil.14'),
    ]
  },
  sonuc: {
    get gecti() { return t('sonuc.gecti') },
    get bitti() { return t('sonuc.bitti') },
    get olmadi() { return t('sonuc.olmadi') },
    tahtaGecti: (sira) => t('sonuc.tahtaGecti', { sira: s(sira) }),
    tahtaOlmadi: (sira) => t('sonuc.tahtaOlmadi', { sira: s(sira) }),
    get gunlukBitti() { return t('sonuc.gunlukBitti') },
    ozet: (y, h) => t('sonuc.ozet', { y: s(y), h: s(h) }),
    // Başarısız sonuç neyin eksik kaldığını söyler.
    eksik: (kalan) => t('sonuc.eksik', { y: s(kalan) }),
    yikilan: (adet) => t('sonuc.yikilan', { n: s(adet) }),
    gunlukOzet: (gecen) => t('sonuc.gunlukOzet', { n: s(gecen) }),
    tuglaAd: (tugla) => t('sonuc.tuglaAd', { n: s(tugla) }),
    get alanAd() { return t('sonuc.alanAd') },
    kesimAd: (k) => t('sonuc.kesimAd', { n: s(k) }),
    get puan() { return t('sonuc.puan') },
    get toplam() { return t('sonuc.toplam') },
    get rekor() { return t('sonuc.rekor') },
    get rekorRahat() { return t('sonuc.rekorRahat') },
    get rekorYok() { return t('sonuc.rekorYok') },
    get rekorNeden() { return t('sonuc.rekorNeden') },
    get yeniRekor() { return t('sonuc.yeniRekor') },
    get rekorEsit() { return t('sonuc.rekorEsit') },
    rekorFarki: (fark) => t('sonuc.rekorFarki', { n: s(fark) }),
    get ustaTamam() { return t('sonuc.ustaTamam') },
    ustaKaldi: (esik, fark) => t('sonuc.ustaKaldi', { esik: s(esik), fark: s(fark) }),
    sonrakiTugla: (y) => t('sonuc.sonrakiTugla', { y: s(y) }),
    get ucTugla() { return t('sonuc.ucTugla') },
    get cezaYok() { return t('sonuc.cezaYok') },
    get gunlukNot() { return t('sonuc.gunlukNot') },
    get siradaki() { return t('sonuc.siradaki') },
    get siradakiTahta() { return t('sonuc.siradakiTahta') },
    get birDaha() { return t('sonuc.birDaha') },
    get yeniden() { return t('sonuc.yeniden') },
    get bolumlerAc() { return t('sonuc.bolumlerAc') },
    get atla() { return t('sonuc.atla') },
  },
  // Paylaşılan metin: yalnız oyunun adı, bölüm ve sonuç. Adres ve kişisel bilgi taşımaz.
  paylas: {
    bolum: (no, puan, tugla) => t('paylas.bolum', { no: s(no), puan: s(puan), tugla: s(tugla) }),
    gunluk: (puan) => t('paylas.gunluk', { puan: s(puan) }),
    get olmadi() { return t('paylas.olmadi') },
  },
  // Ortak kabuk metinleri (kabuk/diller): çıkış onayı, paylaşım, güncelleme.
  kabuk: {
    get kopyalandi() { return t('kabuk.kopyalandi') },
  },
}
