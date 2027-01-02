// Kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
//
// Şema ekleyerek büyür. Anahtar ve eski alanların adı ile anlamı değişmez. Yeni alanlar isteğe bağlıdır:
//   enIyi  : { sahneKimliği: netlik } sahnedeki en iyi netlik, 0 ile 1 arası. Asla düşmez.
//   ipucu  : { birakma: 'yok' | 'goster' | 'bitti' } bırakma ipucunun durumu.
// Eski kayıt (bu alanlar yokken yazılan) her okumada göç eder. Göç iki kez çalışınca sonuç değişmez.
import { SABITLER, SAHNELER, EK_SAHNELER } from '../kural/kural.mjs'
import { netlik, yildizNetlikten } from '../kural/netlik.mjs'
import { T } from './tokenlar.js'

const ANAHTAR = 'poz-kacti:v1'
/** Bilinmeyen sürümle yazılmış kaydın özgün metni burada saklanır. Üstüne yazılmadan önce kopyalanır. */
export const YEDEK_ANAHTAR = ANAHTAR + ':yedek'
// Geçerli puanlar ve poz sayıları kural modülünden gelir. Albüm boyu js/tokenlar.js içindedir.
const PUANLAR = [SABITLER.PUAN_EKSIK, SABITLER.PUAN_MARTI_KACTI, SABITLER.PUAN_UCLU, SABITLER.PUAN_MARTI]
const POZ = SABITLER.HEDEFLER.length
const ALBUM = T.album.boy
const TUM = [...SAHNELER, ...EK_SAHNELER]
const IPUCU = ['yok', 'goster', 'bitti']
// Bu sahne hiç bırakmadan çözülür. Bırakmayı öğretmez.
const BIRAKMASIZ = TUM[0].kimlik

export function varsayilan() {
  return {
    surum: 1,
    ayar: { ses: true, titresim: true, adim: false },
    sahne: null, // son açık sahnenin kimliği
    album: { puanlar: [], sahneler: [], kapandi: false },
    sonAlbum: null, // { toplam, yeniRekor }
    rekor: 0,
    sonuc: null, // son biten çekim: { sahne, ana, marti, puan, bonus }
    sonFoto: null, // son üçlü fotoğraf: { sahne, cekimler, puan }
    cozulen: {},
    cekimSayisi: 0,
    enIyi: {},
    ipucu: { birakma: IPUCU[0] },
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x)
const nesne = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x)
const cekimMi = (c) => nesne(c) && sayi(c.an) && sayi(c.yukseklik)
const cekimler = (d, kac) => Array.isArray(d) && d.length <= kac && d.every(cekimMi)
const sahneBul = (kimlik) => TUM.find((s) => s.kimlik === kimlik)

/**
 * Ham kaydı güvenli biçime getirir. Hiçbir girdide istisna fırlatmaz.
 * Her alan kendi başına denetlenir: geçersiz alan varsayılana döner, geçerli alan korunur.
 * Sürüm alanı kaydı atmak için kullanılmaz. Bilinmeyen sürümü oku() ayrıca bildirir.
 */
export function onar(ham) {
  const v = varsayilan()
  if (!nesne(ham)) return v
  for (const k of ['ses', 'titresim', 'adim']) if (nesne(ham.ayar) && typeof ham.ayar[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (typeof ham.sahne === 'string') v.sahne = ham.sahne
  const p = nesne(ham.album) ? ham.album.puanlar : null
  if (Array.isArray(p) && p.length <= ALBUM && p.every((x) => PUANLAR.includes(x))) {
    v.album.puanlar = p.slice()
    v.album.sahneler = Array.isArray(ham.album.sahneler) ? ham.album.sahneler.slice(0, p.length).map(String) : []
    v.album.kapandi = Boolean(ham.album.kapandi) && p.length === ALBUM
  }
  if (nesne(ham.sonAlbum) && sayi(ham.sonAlbum.toplam)) v.sonAlbum = { toplam: ham.sonAlbum.toplam, yeniRekor: Boolean(ham.sonAlbum.yeniRekor) }
  if (sayi(ham.rekor) && ham.rekor >= 0 && ham.rekor <= ALBUM * SABITLER.PUAN_MARTI) v.rekor = ham.rekor
  const s = ham.sonuc
  if (nesne(s) && typeof s.sahne === 'string' && cekimler(s.ana, POZ) && PUANLAR.includes(s.puan)) {
    v.sonuc = { sahne: s.sahne, ana: s.ana, marti: cekimMi(s.marti) ? s.marti : null, puan: s.puan, bonus: Boolean(s.bonus), karar: Boolean(s.karar) && s.puan === SABITLER.PUAN_UCLU }
  }
  const f = ham.sonFoto
  if (nesne(f) && typeof f.sahne === 'string' && cekimler(f.cekimler, POZ + 1) && f.cekimler.length >= POZ) v.sonFoto = { sahne: f.sahne, cekimler: f.cekimler, puan: f.puan }
  if (nesne(ham.cozulen)) for (const k of Object.keys(ham.cozulen)) if (ham.cozulen[k] === true) v.cozulen[k] = true
  if (sayi(ham.cekimSayisi)) v.cekimSayisi = ham.cekimSayisi

  // Yeni alanlar. Yoksa eski alanlardan türetilir (göç).
  if (nesne(ham.enIyi)) for (const k of Object.keys(ham.enIyi)) if (sayi(ham.enIyi[k]) && ham.enIyi[k] > 0 && ham.enIyi[k] <= 1) v.enIyi[k] = ham.enIyi[k]
  // Son fotoğraf ve son sonuç çekim anlarını taşır. Netlik hesaplanabiliyorsa en iyi olarak alınır.
  for (const [kimlik, uclu] of [[v.sonFoto?.sahne, v.sonFoto?.cekimler], [v.sonuc?.sahne, v.sonuc?.ana]]) {
    const sahne = sahneBul(kimlik)
    const n = sahne ? netlik(sahne, uclu) : 0
    if (n > (v.enIyi[kimlik] ?? 0)) v.enIyi[kimlik] = n
  }
  if (nesne(ham.ipucu) && IPUCU.includes(ham.ipucu.birakma)) v.ipucu.birakma = ham.ipucu.birakma
  // Bırakmayı gerektiren bir sahneyi çözen oyuncu bırakmayı biliyordur.
  if (Object.keys(v.cozulen).some((k) => k !== BIRAKMASIZ)) v.ipucu.birakma = IPUCU[IPUCU.length - 1]
  return v
}

/** Sahnenin yıldızı: 0 ile 3 arası. Yalnız "çözüldü" bilgisi olan eski kayıt 1 yıldızdır. */
export function yildizSayisi(veri, sahne) {
  const y = yildizNetlikten(veri.enIyi[sahne.kimlik] ?? 0, sahne)
  return veri.cozulen[sahne.kimlik] === true ? Math.max(1, y) : y
}

export function toplamYildiz(veri, sahneler) {
  return sahneler.reduce((t, s) => t + yildizSayisi(veri, s), 0)
}

/**
 * Yeni üçlünün netliğini kayıttaki en iyiyle karşılaştırır. En iyi yalnız yükselir.
 * Döner: { netlik, yildiz, enIyi, enIyiYildiz, yeniEnIyi }
 */
export function enIyiGuncelle(veri, sahne, uclu) {
  const n = netlik(sahne, uclu)
  const onceki = veri.enIyi[sahne.kimlik] ?? 0
  const yeniEnIyi = n > onceki
  if (yeniEnIyi) veri.enIyi[sahne.kimlik] = n
  const enIyi = Math.max(n, onceki)
  return { netlik: n, yildiz: yildizNetlikten(n, sahne), enIyi, enIyiYildiz: yildizNetlikten(enIyi, sahne), yeniEnIyi }
}

/**
 * Kaydı okur. not: null ya da 'gelecek' (kayıt bu sürümün bilmediği bir sürümle yazılmış).
 * 'gelecek' durumunda özgün metin YEDEK_ANAHTAR altına kopyalanır. Asıl kayda bu işlev dokunmaz.
 */
export function okuAyrintili() {
  let metin = null
  let ham = null
  try {
    metin = localStorage.getItem(ANAHTAR)
    ham = JSON.parse(metin)
  } catch {
    return { veri: varsayilan(), not: null }
  }
  const gelecek = nesne(ham) && sayi(ham.surum) && ham.surum > 1
  if (gelecek) {
    try {
      localStorage.setItem(YEDEK_ANAHTAR, metin)
    } catch {}
  }
  return { veri: onar(ham), not: gelecek ? 'gelecek' : null }
}

export function oku() {
  return okuAyrintili().veri
}

/** Yazabildiyse true döner. Özel sekmede ya da dolu alanda false döner. */
export function yaz(veri) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(veri))
    return true
  } catch {
    return false
  }
}
