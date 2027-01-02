// Bütün ekran metinleri. Metinler diller/<kod>.json içindedir ve kabuğun dil modülünden okunur.
// Türkçe kaynak dildir. Bu modül DOM ve ağ bilmez: dil nesnesi metinBagla ile verilir.
// Her erişim o anki dili okur. Dil değişince Canvas bir sonraki karede yeni dille çizilir.
let dil = null

/** Dil nesnesini bağlar. Oyun açılırken js/dil.js çağırır. Testler sahte bir dil verebilir. */
export function metinBagla(d) {
  dil = d
}

const t = (anahtar, degerler) => dil.t(anahtar, degerler)
// Saniye: dilin ondalık ayırıcısıyla yazılır. Türkçede 0,30 olur.
const sn = (ms, hane = 2) => dil.sayi(ms / 1000, { minimumFractionDigits: hane, maximumFractionDigits: hane })
const yuzde = (n) => Math.floor(n * 100)
const puan = (n) => t('puan', { n })
const yildiz = (n) => t('yildiz', { n })

/** Oyunun adı markadır. Çevrilmez. */
export const MARKA = 'Poz Kaçtı!'
const ADLAR = ['kedi', 'tavsan', 'kurbaga', 'marti']
const MESLEKLER = ['simitci', 'kaptan', 'balikci']
const KADEMELER = ['kacti', 'kilPayi', 'net', 'cokNet']

export const M = {
  oyun: MARKA,
  get sehir() {
    return t('sehir')
  },
  get adlar() {
    return ADLAR.map((a) => t(`ad.${a}`))
  },
  get meslekler() {
    return MESLEKLER.map((a) => t(`meslek.${a}`))
  },
  sn,
  /** Süre ve birimi birlikte: "0,30 sn". */
  sure: (ms, hane) => t('birim.sn', { s: sn(ms, hane) }),
  /** Sahnenin adı. Kimlik kural verisinden gelir, ad çeviriden. */
  sahneAd: (kimlik) => t(`sahne.${kimlik}`),
  /** Sahne açılırken görünen kısa başlık. */
  hazir: (kimlik) => t(`hazir.${kimlik}`),
  sahneTarif: {
    get hayvan() {
      return t('tarif.hayvan')
    },
    get tekir() {
      return t('tarif.tekir')
    },
  },

  durum: {
    get ilerliyor() {
      return t('durum.ilerliyor')
    },
    get durdu() {
      return t('durum.durdu')
    },
    get adim() {
      return t('durum.adim')
    },
    get durakli() {
      return t('kabuk.duraklatildi')
    },
    get uclu() {
      return t('durum.uclu')
    },
    get ucluTekir() {
      return t('durum.ucluTekir')
    },
    get martiHazir() {
      return t('durum.martiHazir')
    },
    get martiTam() {
      return t('durum.martiTam')
    },
    get tam() {
      return t('durum.tam')
    },
    inceleme: (ms) => t('durum.inceleme', { s: sn(ms) }),
    get sureDoldu() {
      return t('durum.sureDoldu')
    },
    erken: (ad, ms) => t('durum.erken', { ad, s: sn(ms) }),
    gec: (ad, ms) => t('durum.gec', { ad, s: sn(ms) }),
    sahte: (ad) => t('durum.sahte', { ad }),
    martiErken: (ms) => t('durum.martiErken', { s: sn(ms) }),
    martiGec: (ms) => t('durum.martiGec', { s: sn(ms) }),
    get martiSure() {
      return t('durum.martiSure')
    },
  },

  dugme: {
    get tut() {
      return t('dugme.tut')
    },
    get tutSuruyor() {
      return t('dugme.tutSuruyor')
    },
    get tutDevam() {
      return t('dugme.tutDevam')
    },
    get tutKilit() {
      return t('dugme.tutKilit')
    },
    eksikEk: (n) => (n ? t('dugme.eksikEk', { n }) : t('dugme.yildizYok')),
    hepsiTamam: (n) => t('dugme.hepsiTamam', { yildiz: yildiz(n) }),
    get sonraki() {
      return t('dugme.sonraki')
    },
    get ilkSahne() {
      return t('dugme.ilkSahne')
    },
  },

  // Geçerli çekimin kademesi. Sıra: kaçtı, kıl payı, net, çok net. Yıldız en düşük kademedir.
  get kademe() {
    return KADEMELER.map((k) => t(`kademe.${k}`))
  },

  etiket: {
    get havada() {
      return t('etiket.havada')
    },
    get yerde() {
      return t('etiket.yerde')
    },
    get bos() {
      return t('etiket.bos')
    },
    get kacti() {
      return t('etiket.kacti')
    },
    get yanlis() {
      return t('etiket.yanlis')
    },
    get cizgiYolu() {
      return t('etiket.cizgiYolu')
    },
  },

  canli: {
    yakalandi: (ad, kademe, kac, tam) => t('canli.yakalandi', { ad, kademe, kac, tam }),
    kacti: (ad) => t('canli.kacti', { ad }),
    sahte: (ad) => t('canli.sahte', { ad }),
    meslek: (ad, kademe, kac, tam) => t('canli.meslek', { ad, kademe, kac, tam }),
    bos: (ad) => t('canli.bos', { ad }),
    get karar() {
      return t('canli.karar')
    },
    sonuc: (durum, p) => t('canli.sonuc', { durum: String(durum).replace(/[.!。！।]$/, ''), puan: puan(p) }),
    get birakildi() {
      return t('canli.birakildi')
    },
    get martiYolu() {
      return t('canli.martiYolu')
    },
    an: (ms, hane = 1) => t('canli.an', { s: sn(ms, hane) }),
    havada: (ad) => t('canli.havada', { ad }),
    yerde: (ad) => t('canli.yerde', { ad }),
    sivri: (ad) => t('canli.sivri', { ad }),
    kalanAdim: (n) => t('canli.kalanAdim', { n }),
  },

  album: {
    sonFoto: (sahne) => t('album.sonFoto', { sahne }),
    sonFotoAlt: (sahne, marti) => (marti ? t('album.sonFotoAlt4', { sahne }) : t('album.sonFotoAlt3', { sahne })),
    bosYuva: (n) => t('album.bosYuva', { n }),
    toplam: (p) => t('album.toplam', { puan: puan(p) }),
    rekor: (p) => t('album.rekor', { puan: puan(p) }),
    rekorTavan: (p) => t('album.rekorTavan', { puan: puan(p) }),
    yildiz: (y, tam) => t('album.yildiz', { y, tam }),
    get rekorYok() {
      return t('album.rekorYok')
    },
    dugmeAd: (dolu, tam, toplam) => t('album.dugmeAd', { dolu, tam, puan: puan(toplam) }),
    doldu: (p, rekor) => t('album.doldu', { puan: puan(p), rekor: puan(rekor) }),
    dolduRekor: (p) => t('album.dolduRekor', { puan: puan(p) }),
    // Tavan: üç martılı albüm. Bundan yüksek albüm olamaz, yeni rekor vaat edilmez.
    dolduTavan: (p) => t('album.dolduTavan', { puan: puan(p) }),
    dolduRekorTavan: (p, rekor) => t('album.dolduRekorTavan', { puan: puan(p), rekor: puan(rekor) }),
  },

  ayar: {
    get titresimAciklama() {
      return t('ayar.titresimAciklama')
    },
    get titresimYok() {
      return t('ayar.titresimYok')
    },
    get acik() {
      return t('ayar.acik')
    },
    get kapali() {
      return t('ayar.kapali')
    },
  },

  kart: {
    altYazi: (sahne) => `${t('sehir')} · ${sahne}`,
    get uc() {
      return t('kart.uc')
    },
    get dort() {
      return t('kart.dort')
    },
    alt: (sahne, marti) => (marti ? t('kart.alt4', { sahne }) : t('kart.alt3', { sahne })),
  },

  gonder: {
    baslik: MARKA,
    metin: (sahne) => t('gonder.metin', { sahne }),
    get paylasildi() {
      return t('gonder.paylasildi')
    },
    get iptal() {
      return t('gonder.iptal')
    },
    get indiKopya() {
      return t('gonder.indiKopya')
    },
    indiBaglanti: (url) => t('gonder.indiBaglanti', { url }),
    get kopyalandi() {
      return t('kabuk.kopyalandi')
    },
    get hata() {
      return t('gonder.hata')
    },
  },

  bildirim: {
    get sahneYok() {
      return t('bildirim.sahneYok')
    },
    get eskiSurum() {
      return t('bildirim.eskiSurum')
    },
    get kayitYok() {
      return t('bildirim.kayitYok')
    },
    get gelecekSurum() {
      return t('bildirim.gelecekSurum')
    },
    get guncelleme() {
      return t('kabuk.guncelleme.hazir')
    },
  },

  serit: {
    // Geçerli çekimin tepe anına uzaklığı. ms eksi ise erken, artı ise geç.
    fark: (ms) => {
      const s = sn(Math.abs(ms))
      if (s === sn(0)) return t('serit.tamTepe')
      return ms < 0 ? t('serit.erken', { s }) : t('serit.gec', { s })
    },
  },
  film: {
    kareAd: (no, ad, y) => t('film.kareAd', { no, ad, yildiz: y ? yildiz(y) : t('film.yildizYok') }),
  },
  // Netlik: üçlünün ne kadar tepede yakalandığı. Yüzde, sahnenin en net üçlüsüne göredir.
  netlik: {
    yildizAd: (y) => (y ? yildiz(y) : t('netlik.yildizYok')),
    sonuc: (n) => t('netlik.sonuc', { n: yuzde(n) }),
    enIyi: (n) => t('netlik.enIyi', { n: yuzde(n) }),
    get yeniEnIyi() {
      return t('netlik.yeniEnIyi')
    },
    canli: (y, n, enIyi, yeni) => t('netlik.canli', { yildiz: yildiz(y), netlik: t('netlik.sonuc', { n: yuzde(n) }), enIyi: yeni ? t('netlik.yeniEnIyi') : t('netlik.enIyi', { n: yuzde(enIyi) }) }),
  },
  // Bırakma ipucu: bir kez, oyuncu bırakmayı öğrenene kadar.
  ipucu: {
    get bekleCanli() {
      return t('ipucu.bekleCanli')
    },
  },
  sayac: (kac, tam) => `${kac} / ${tam}`,
  kalan: (ms) => t('birim.sn', { s: sn(Math.ceil(ms / 100) * 100, 1) }),
  puan,
}
