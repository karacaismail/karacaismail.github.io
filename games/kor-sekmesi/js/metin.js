import { yerellestir } from './yerel.js'
import { dilKur } from '../kabuk/dil.mjs'

export const dil = typeof document === 'undefined' ? null : await dilKur({
  tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)],
  anahtar: 'son-sekme.dil'
})
export const sayi = n => dil.sayi(Math.round(Number(n) || 0))
export const tarihYaz = tarih => dil.tarih(tarih)

const GUC_ADI = ['', 'İkiz', 'Geniş', 'Ağır', 'Artı bir']
const GUC_ETKI = ['', 'Kor atış iki çizgiye bölünür.', 'Çubuk ve kor genişler.', 'Kor kabukta sönmez.', 'Kor tavandan bir kez seker.']
const aciSozu = (aci) => (aci === 0 ? 'Açı dik' : `Açı ${Math.abs(aci)} derece ${aci < 0 ? 'sol' : 'sağ'}`)
// Korun neden söndüğü. Tuvalde kısa, duyuruda tam cümle.
const NEDEN_KISA = { kabuk: 'kabuk', tavan: 'tavan', yansima: '3. yansıma', ocak: 'ocak' }
const NEDEN_CUMLE = { kabuk: 'Kabukta söndü.', tavan: 'Tavanda söndü.', yansima: 'Üçüncü yansımada söndü.', ocak: 'Ocağa döndü.' }

const turkce = {
  gucAdi: GUC_ADI,
  gucEtki: GUC_ETKI,
  eylem: {
    // Düğme metinleri tek kısa sözdür: büyük yazıda satır atlamaz, düğme sahneyi örtmez.
    firlat: 'Fırlatın',
    ucuyor: 'Uçuyor',
    korAt: 'Kor atın',
    bitti: 'Bitti',
  },
  // Anlatım satırı. Sahnenin altında durur, sahneyi örtmez. Her ipucu kısadır: büyük yazıda üç satırı geçmez.
  // İlk topta faz başına tek ipucu vardır. Isınmayı metin değil, çubuktaki beş göz ve özdeki tav işareti anlatır.
  ipucu: {
    firlatIsaretci: 'Hedefe dokunun. Bırakınca top çıkar.',
    firlatFare: 'İmleçle nişan alın. Tıklayınca top çıkar.',
    firlatKlavye: 'Ok tuşları nişan alır. Boşluk fırlatır.',
    ucus: 'Top dönünce çubukla karşılayın.',
    tav: 'Soğuk top özü ısıtır. Kor top deler.',
    sonFirlat: 'Son fırlatış. Kor, işaretli yerden atılır.',
    nisanIlkIsaretci: 'Top kor oldu. Açıyı seçin, sonra Kor atın.',
    nisanIlkFare: 'Top kor oldu. Açıyı seçin ve tıklayın.',
    nisanIlkKlavye: 'Top kor oldu. Oklar açıyı seçer, boşluk atar.',
    nisanIsaretci: 'Atış yoluna dokunun. Kaydırınca açı döner.',
    nisanFare: 'Açıyı seçin. Tıklayınca kor çıkar.',
    nisanKlavye: 'Oklarla açıyı seçin. Boşluk atar.',
    nisanGuc: 'Güç özü zincirin üçüncü adımında güç verir.',
    ekonomi: 'Her top bir kor atıştır. Biten duvar bir top verir.',
    hedef: 'Duvarı hedef top sayısında bitirin. Üç kor işareti alırsınız.',
    gucDuvar: 'Simgeli öz güç taşır. Önce altındaki özleri ısıtın.',
  },
  // Olay başlığı. Aynı anda en çok iki kısa satır görünür, ötekiler sırayla gelir.
  bant: {
    duvar: (no) => `Duvar ${no}`,
    gunlukDuvar: (no, toplam) => `Günün Duvarı ${no} / ${toplam}`,
    duvarBitti: 'Duvar bitti. +1 top',
    duvarBittiGunluk: 'Duvar bitti',
    isaret: (n) => `${n} kor işareti`,
    tekAtis: (puan) => `Tek atış! +${puan}`,
    usta: 'Usta fırını geçtiniz',
    guc: (ad) => `${ad} sıradaki topta`,
    sogukGuc: 'Güç özü soğuk kırıldı',
    ekTop: 'Uzun zincir. +1 top',
    aciYok: 'Açı için duvara doğru dokunun',
  },
  // Atış karnesi: kor atıştan sonra görünür. Bilgi verir, puan kırmaz.
  karne: {
    sonuc: (oz, puan) => `${oz} öz, ${puan} puan`,
    bos: 'Kor öz delmedi',
    enIyi: (oz) => `Bu yerden en iyisi ${oz} öz`,
  },
  rozet: {
    buTop: (adlar) => `Bu top: ${adlar}`,
    siradaki: (adlar) => `Sıradaki top: ${adlar}`,
  },
  duyuru: {
    duvar: (no, oz, hedef) => `Duvar ${no}. ${oz} öz var. Hedef ${hedef} top.`,
    sekme: (no, hak) => `Sekme ${no} / ${hak}.`,
    nisan: 'Top kor oldu, özleri deler. Açıyı seçin, sonra atın.',
    yapisti: (no, hak) => `Sekme ${no} / ${hak}. Top çubukta durdu. Nişan alın, sonra fırlatın.`,
    sonFirlat: (no, hak) => `Sekme ${no} / ${hak}. Bu son fırlatış. Kor, topun ineceği yerden atılır.`,
    tav: 'Soğuk top bir özü ısıttı. Isınan öz zinciri iki adım uzatır.',
    aci: (aci, oz, guc) => `${aciSozu(aci)}. ${oz} öz kırar.${guc === 'alir' ? ' Gücü alır.' : guc === 'soguk' ? ' Güç özü soğuk kırılır.' : ''}`,
    aciGizli: (aci) => `${aciSozu(aci)}.`,
    aciYok: 'Açı seçilmedi. Açı için duvara doğru dokunun ya da ok düğmelerini kullanın.',
    atis: (oz, puan, neden, enIyi) =>
      `${oz > 0 ? `Kor ${oz} öz kırdı. ${puan} puan.` : 'Kor öz kırmadı.'} ${NEDEN_CUMLE[neden] ?? ''}${enIyi > oz ? ` Bu yerden en iyisi ${enIyi} öz.` : ''}`.trim(),
    kacti: (kalan) => `Top kaçtı. ${kalan} top kaldı.`,
    topBitti: (kalan) => `${kalan} top kaldı.`,
    duvarBitti: (no, isaret, top, hedef) => `Duvar ${no} bitti. ${isaret} kor işareti. ${top} top kullandınız, hedef ${hedef} toptu.`,
    guc: (ad, etki) => `${ad} gücünü aldınız. ${etki} Sıradaki topta geçerli.`,
    sogukGuc: 'Güç özü soğuk kırıldı. Güç gitti.',
    ekTop: 'Bir top kazandınız.',
    bitti: (puan) => `Oyun bitti. ${puan} puan.`,
    tamam: (puan) => `Günün Duvarı tamamlandı. ${puan} puan.`,
    durdu: 'Oyun duraklatıldı.',
    surdu: 'Oyun sürüyor.',
    yeni: 'Yeni oyun başladı.',
    rahatSonra: 'Rahat mod sonraki oyunda değişir.',
    kayitYok: 'Kayıt yazılamadı. Rekorunuz bu oturumda kalır.',
    kayitYeni: 'Bu cihazda daha yeni bir kayıt var. Oyun o kaydı değiştirmez.',
    kayitYedek: 'Kayıt bozulmuştu. Son sağlam yedek açıldı.',
  },
  menu: {
    baslikDur: 'Oyun durdu',
    baslikDevam: 'Oyununuz bekliyor',
    acik: 'Açık',
    kapali: 'Kapalı',
    kosu: 'Koşu',
    gunluk: 'Günün Duvarı',
    rahatEk: 'rahat',
    turDurum: (tur, rahat) => `Şimdi oynadığınız: ${tur}${rahat ? ', rahat mod' : ''}.`,
    gunlukAciklama: (tarih) => `${tarih}. Beş duvar, on dört top. Herkese aynı duvarlar gelir.`,
    rahatAciklama: 'Rahat modda top yavaşlar, çubuk genişler. İniş yeri hep görünür. Rekoru ayrı tutulur.',
    rahatBekliyor: 'Rahat mod sonraki oyunda değişir. Şimdiki oyununuz aynı kalır.',
    rekorYok: 'Henüz yok',
    rekorPuan: (puan, duvar) => `${puan} puan, duvar ${duvar}`,
    rekorGunluk: (puan, tamam) => (tamam ? `${puan} puan, tamamlandı` : `${puan} puan`),
    satir: {
      kosu: 'Koşu',
      kosuRahat: 'Koşu, rahat mod',
      gunluk: 'Günün Duvarı, bugün',
      gunlukRahat: 'Günün Duvarı, rahat mod',
      zincir: 'En uzun zincir',
      isaret: 'En çok kor işareti, koşu',
      isaretGunluk: 'En çok kor işareti, Günün Duvarı',
      atisPuan: 'En iyi tek atış',
    },
    zincir: (n) => `${n} adım`,
    isaret: (n) => `${n} işaret`,
    isaretGunluk: (n, toplam) => `${n} / ${toplam}`,
    atisPuan: (p) => `${p} puan`,
    gecmisSatir: (puan, isaret, toplam, tamam, rahat) => `${puan} puan, ${isaret} / ${toplam} işaret${tamam ? ', tamamlandı' : ''}${rahat ? ', rahat mod' : ''}`,
    gecmisEski: (puan, tamam, rahat) => `${puan} puan${tamam ? ', tamamlandı' : ''}${rahat ? ', rahat mod' : ''}`,
    kayitNot: 'Kayıt yalnız bu cihazda durur.',
    kayitYeni: 'Bu cihazda oyunun daha yeni bir kaydı var. Oyun o kaydı değiştirmez. Bu oturum kaydedilmez.',
    kayitYedek: 'Kayıt bozulmuştu. Son sağlam yedek açıldı. Kayıt yalnız bu cihazda durur.',
  },
  sonuc: {
    kosuBitti: 'Koşu bitti',
    gunlukBitti: 'Toplar bitti',
    tamam: 'Beş duvar tamam',
    yeniRekor: 'Yeni rekor',
    satir: { duvar: 'Ulaştığınız duvar', isaret: 'Kor işareti', zincir: 'En uzun zincir', atisPuan: 'En iyi atış', atis: 'Kor atış', rekor: 'Rekorunuz' },
    duvarGunluk: (biten, toplam) => `${biten} / ${toplam}`,
    isaretToplam: (n, toplam) => `${n} / ${toplam}`,
    yeniEnIyi: (metin) => `${metin}, yeni en iyi`,
    duvarBaslik: 'Duvar duvar',
    duvarSatir: (no) => `Duvar ${no}`,
    duvarIsaret: (isaret, top, hedef) => `${isaret} işaret, ${top} top, hedef ${hedef}`,
    // Bir dahaki tur için tek öneri. Ceza dili yoktur.
    oneriHedef: (no, hedef) => `Deneyin: ${no}. duvar ${hedef} topta biter.`,
    oneriTav: 'Deneyin: soğuk topla özleri ısıtın. Zincir uzar.',
    oneriIlk: 'Deneyin: son sekmede topu özlerin altına indirin.',
    oneriTam: 'Bütün duvarlarda üç kor işareti aldınız.',
    gunlugeGec: "Günün Duvarı'nı oynayın",
    kosuyaGec: 'Koşuya geçin',
  },
  tuval: {
    puan: (p) => `+${p}`,
    soguk: 'soğuk',
    tav: 'ısındı',
    bos: '0',
    hedef: (n) => `Hedef ${n} top`,
    neden: NEDEN_KISA,
  },
  // index.html içindeki sabit metinler. Öğeler data-m ile bu anahtarları gösterir.
  sayfa: {
    slogan: 'Top beş sekmede ısınır. Beşinci sekme özleri deler.',
    sayacPuan: 'Puan',
    sayacDuvar: 'Duvar',
    sayacTop: 'Top',
    duraklat: 'Duraklatın ve ayarları açın',
    oyunAlani: 'Oyun alanı',
    oyunDugmeleri: 'Oyun düğmeleri',
    sola: 'Sola',
    saga: 'Sağa',
    yardim: 'Ok tuşları duran topta nişan alır, uçan topta çubuğu kaydırır. Boşluk tuşu fırlatır. Top kor olunca ok tuşları açıyı seçer, boşluk tuşu atar. Escape tuşu duraklatır.',
    surdur: 'Sürdürün',
    turBaslik: 'Oyun türü',
    yeniKosu: 'Yeni koşu başlatın',
    gunlukOyna: "Günün Duvarı'nı oynayın",
    onayMetin: 'Şimdiki oyununuz biter. Puanınız rekor listesine yazılır.',
    onayEvet: 'Bitirin ve yenisini başlatın',
    onayHayir: 'Vazgeçin',
    ayarBaslik: 'Ayarlar',
    ayarSes: 'Ses',
    ayarTitresim: 'Titreşim',
    ayarHareket: 'Az hareket',
    ayarRahat: 'Rahat mod',
    rekorBaslik: 'Rekorlar',
    gecmisBaslik: 'Günün Duvarı, son yedi sonuç',
    nasilBaslik: 'Nasıl oynanır',
    adim1: 'Nişan alın ve topu fırlatın. Top dönünce çubukla karşılayın.',
    adim2: 'Top her sekmede çubukta durur ve ısınır. Beş sekmesi var.',
    adim3: 'İlk dört atışta top kabuğu kırar, özleri ısıtır.',
    adim4: 'Beşinci sekmede top kor olur. Kor top özleri deler.',
    adim5: 'Isınan öz zinciri iki adım uzatır. Isı, top bitince söner.',
    adim6: 'Her top bir kor atıştır. Biten duvar bir top verir.',
    adim7: 'Duvarı hedef top sayısında bitirin. Üç kor işareti alırsınız.',
    adim8: 'Güç özünü zincirin en az üçüncü adımında delin.',
    sonucBirim: 'puan',
    tekrar: 'Bir tur daha',
  },
}

const metinler = () => !dil || dil.kod === 'tr' ? turkce : yerellestir(dil)
export let M = metinler()
dil?.dinle(() => { M = metinler() })
