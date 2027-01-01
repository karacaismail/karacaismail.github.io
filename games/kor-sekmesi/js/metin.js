// Kor Sekmesi ekran metinleri. Yalın Türkçe, "siz" hitabı. Noktalı virgül ve uzun çizgi yoktur.
const sayiBicimi = new Intl.NumberFormat('tr-TR')
const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })

/** 1250 → "1.250" */
export const sayi = (n) => sayiBicimi.format(Math.round(Number(n) || 0))

/** Tarihi "13 Kasım 2026 Cuma günü" biçiminde yazar. */
export function tarihYaz(tarih) {
  const p = {}
  for (const x of tarihBicimi.formatToParts(tarih)) p[x.type] = x.value
  return `${p.day} ${p.month} ${p.year} ${p.weekday} günü`
}

const GUC_ADI = ['', 'İkiz', 'Geniş', 'Ağır', 'Artı bir']
const GUC_ETKI = ['', 'Kor atış iki çizgiye bölünür.', 'Çubuk ve kor genişler.', 'Kor kabukta sönmez.', 'Kor tavandan bir kez seker.']

export const M = {
  gucAdi: GUC_ADI,
  gucEtki: GUC_ETKI,
  eylem: {
    // Düğme metinleri tek kısa sözdür: büyük yazıda satır atlamaz, düğme sahneyi örtmez.
    firlat: 'Fırlatın',
    ucuyor: 'Uçuyor',
    korAt: 'Kor atın',
    bitti: 'Bitti',
  },
  // Anlatım satırı. Sahnenin altında durur, sahneyi örtmez. Her ipucu en çok iki kısa cümledir.
  ipucu: {
    firlatIsaretci: 'Hedefe dokunun, çizgi yolu gösterir. Bırakınca top çıkar.',
    firlatFare: 'İmleçle nişan alın. Tıklayınca top çıkar.',
    firlatKlavye: 'Ok tuşları nişan alır. Boşluk tuşu fırlatır.',
    ucus: 'Top dönünce çubukla karşılayın.',
    karsila: 'Halkanın olduğu yerde topu karşılayın.',
    red: 'Soğuk top özden seker. Yalnız kor top deler.',
    dur: (no, hak) => `Sekme ${no} / ${hak}. Top ısınıyor. Yeniden fırlatın.`,
    nisanIlkIsaretci: 'Top kor oldu, özleri deler. Açıyı seçin, sonra Kor atın.',
    nisanIlkFare: 'Top kor oldu, özleri deler. Açıyı seçin ve tıklayın.',
    nisanIlkKlavye: 'Top kor oldu, özleri deler. Ok tuşları açıyı seçer, boşluk atar.',
    nisanIsaretci: 'Açıyı seçin. Sonra Kor atın düğmesine basın.',
    nisanFare: 'Açıyı seçin. Tıklayınca kor çıkar.',
    nisanKlavye: 'Ok tuşlarıyla açıyı seçin. Boşluk tuşu atar.',
    nisanGuc: 'Güç özü atışın en az üçüncü özü olursa güç verir.',
    korYolda: 'Kor özleri deler. Kabukta ve tavanda söner.',
    ekonomi: 'Her top bir kor atıştır. Biten duvar bir top verir.',
    gucDuvar: 'Simgeli öz güç taşır. Onu atışın üçüncü özü yapın.',
  },
  bant: {
    duvar: (no) => `Duvar ${no}`,
    gunlukDuvar: (no, toplam) => `Günün Duvarı ${no} / ${toplam}`,
    duvarBitti: 'Duvar bitti. +1 top',
    tekAtis: (puan) => `Tek atış! +${puan}`,
    usta: 'Usta fırını geçtiniz',
    guc: (ad) => `${ad} sıradaki topta`,
    sogukGuc: 'Güç özü soğuk kırıldı',
    ekTop: 'Uzun zincir. +1 top',
  },
  rozet: {
    buTop: (adlar) => `Bu top: ${adlar}`,
    siradaki: (adlar) => `Sıradaki top: ${adlar}`,
  },
  duyuru: {
    duvar: (no, oz) => `Duvar ${no}. ${oz} öz var.`,
    sekme: (no, hak) => `Sekme ${no} / ${hak}.`,
    nisan: 'Top kor oldu, özleri deler. Açıyı seçin, sonra atın.',
    yapisti: (no, hak) => `Sekme ${no} / ${hak}. Top çubukta durdu. Nişan alın, sonra fırlatın.`,
    red: 'Soğuk top özden sekti. Yalnız kor top deler.',
    aci: (aci, oz, guc) => `${aci === 0 ? 'Açı dik' : `Açı ${Math.abs(aci)} derece ${aci < 0 ? 'sol' : 'sağ'}`}. ${oz} öz kırar.${guc === 'alir' ? ' Gücü alır.' : guc === 'soguk' ? ' Güç özü soğuk kırılır.' : ''}`,
    aciGizli: (aci) => (aci === 0 ? 'Açı dik.' : `Açı ${Math.abs(aci)} derece ${aci < 0 ? 'sol' : 'sağ'}.`),
    atis: (oz, puan) => (oz > 0 ? `Kor ${oz} öz kırdı. ${puan} puan.` : 'Kor öz kırmadan söndü.'),
    kacti: (kalan) => `Top kaçtı. ${kalan} top kaldı.`,
    topBitti: (kalan) => `${kalan} top kaldı.`,
    duvarBitti: (no) => `Duvar ${no} bitti.`,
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
    },
    zincir: (n) => `${n} öz`,
  },
  sonuc: {
    kosuBitti: 'Koşu bitti',
    gunlukBitti: 'Toplar bitti',
    tamam: 'Beş duvar tamam',
    yeniRekor: 'Yeni rekor',
    satir: { duvar: 'Ulaştığınız duvar', zincir: 'En uzun zincir', atis: 'Kor atış', rekor: 'Rekorunuz' },
    duvarGunluk: (biten, toplam) => `${biten} / ${toplam}`,
    gunlugeGec: "Günün Duvarı'nı oynayın",
    kosuyaGec: 'Koşuya geçin',
  },
  tuval: {
    puan: (p) => `+${p}`,
    soguk: 'soğuk',
    red: 'Soğuk top',
    bos: '0',
  },
}
