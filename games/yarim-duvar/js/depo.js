// Yarım Duvar kaydı. Yalnız bu cihazda, localStorage içinde durur. Sunucu yoktur.
// Her okuma ve yazma hataya dayanıklıdır: kayıt kapalıysa ya da bozuksa oyun yine çalışır.
//
// Şema sürümü kaydın içindeki "surum" alanıdır. Anahtar adı hiçbir sürümde değişmez.
//   Sürüm 1: ayar, pafta (acik, bolum, rahat), gunluk, son, devam.
//   Sürüm 2: sürüm 1 alanlarının hepsi aynı ad ve anlamla durur. İki alan eklenir:
//     pafta.bolum[no].usta  Bölümün usta hedefine normal modda ulaşıldı mı.
//     gunlukRekor           Günün turunun bütün zamanlardaki rekoru: { puan, tarih }. gunluk yalnız son 30 günü tutar.
// Göç yalnız alan ekler. Kayıtlı puan, tuğla, deneme ve ilerleme yeniden hesaplanmaz ve düşürülmez.
import { BOLUM_SAYISI } from '../kural/icerik.mjs'
import { ustaMi } from '../kural/usta.mjs'
import { T } from './tokenlar.js'

export const ANAHTAR = 'yarim-duvar:v1'
const D = T.depo
const O = T.oyun
const SURUM = D.surum
const TARIH_DESENI = /^\d{4}-\d{2}-\d{2}$/
const BILINEN = ['surum', 'ayar', 'pafta', 'gunluk', 'gunlukRekor', 'son', 'devam']
let yazma = 0

export function varsayilan() {
  return {
    surum: SURUM,
    ayar: { ses: true, titresim: true, azHareket: false, rahat: false, tutmadan: false },
    // acik: oynanabilen en ileri bölüm. bolum ve rahat: bölüm numarasına göre en iyi sonuç.
    pafta: { acik: 1, bolum: {}, rahat: {} },
    gunluk: {},
    gunlukRekor: null,
    son: null,
    devam: null,
  }
}

const sayi = (x, yedek) => (Number.isFinite(x) ? x : yedek)
const nesne = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {})

/** ustali: normal mod listesi usta işaretini taşır. Rahat mod listesinde usta yoktur. */
function sonucTemizle(ham, ustali) {
  const cikti = {}
  for (const [no, s] of Object.entries(nesne(ham))) {
    const n = Number(no)
    if (!Number.isInteger(n) || n < 1 || n > BOLUM_SAYISI) continue
    cikti[n] = {
      puan: Math.max(0, sayi(nesne(s).puan, 0)),
      tugla: Math.min(O.enCokTugla, Math.max(0, sayi(nesne(s).tugla, 0))),
      deneme: Math.max(0, sayi(nesne(s).deneme, 0)),
      basarisiz: Math.max(0, sayi(nesne(s).basarisiz, 0)),
    }
    if (ustali) cikti[n].usta = nesne(s).usta === true
  }
  return cikti
}

const gunGecerli = (tarih, g) => TARIH_DESENI.test(tarih) && Number.isFinite(nesne(g).puan)

/** Gün kayıtlarının en yüksek puanlısı. Eşitlikte ilk gün kalır. Kayıt yoksa null. */
function gunlerdenRekor(gunluk) {
  let rekor = null
  for (const [tarih, g] of Object.entries(nesne(gunluk))) {
    if (gunGecerli(tarih, g) && (!rekor || g.puan > rekor.puan)) rekor = { puan: g.puan, tarih }
  }
  return rekor
}

/**
 * Göç: eski sürüm kaydını güncel şemaya taşır. Girdiyi değiştirmez. Güncel kayıt olduğu gibi döner.
 * Sürüm 1 -> 2: eski rekoru usta eşiğini geçen bölüme usta işareti verilir, günün turu rekoru gün kayıtlarından çıkarılır.
 * İki kez çalışınca sonuç değişmez.
 */
export function goc(ham) {
  const k = nesne(ham)
  const surum = Number.isInteger(k.surum) ? k.surum : 1
  if (surum >= SURUM) return k
  const p = nesne(k.pafta)
  const bolum = {}
  for (const [no, s] of Object.entries(nesne(p.bolum))) bolum[no] = { ...nesne(s), usta: ustaMi(Number(no), sayi(nesne(s).puan, 0)) }
  return { ...k, surum: SURUM, pafta: { ...p, bolum }, gunlukRekor: gunlerdenRekor(k.gunluk) }
}

function hamleTemizle(ham) {
  if (!Array.isArray(ham)) return []
  const cikti = []
  for (const h of ham) {
    const k = nesne(h)
    if (!Number.isInteger(k.x) || !Number.isInteger(k.y) || !Number.isInteger(k.adim) || (k.eksen !== 'y' && k.eksen !== 'd')) return []
    cikti.push({ x: k.x, y: k.y, eksen: k.eksen, adim: k.adim })
  }
  return cikti
}

const eksenMi = (e) => e === 'y' || e === 'd'

/** Yarım kalan kesim: başlangıç köşesi, eksen ve akmış adım sayısı. Geçersizse null döner. */
function surenTemizle(ham) {
  const k = nesne(ham)
  if (!Number.isInteger(k.x) || !Number.isInteger(k.y) || !Number.isInteger(k.adim) || k.adim < 0 || !eksenMi(k.eksen)) return null
  return { x: k.x, y: k.y, eksen: k.eksen, adim: k.adim }
}

function nisanTemizle(ham) {
  const k = nesne(ham)
  if (!Number.isInteger(k.x) || !Number.isInteger(k.y) || !eksenMi(k.eksen)) return null
  return { x: k.x, y: k.y, eksen: k.eksen }
}

function temizle(ham) {
  const v = varsayilan()
  const k = nesne(ham)
  // Daha yeni bir sürümün kaydı ezilmez: bilinmeyen alanlar ve sürüm numarası olduğu gibi taşınır.
  if (Number.isInteger(k.surum) && k.surum > SURUM) {
    v.surum = k.surum
    for (const ad of Object.keys(k)) if (!BILINEN.includes(ad)) v[ad] = k[ad]
  }
  for (const ad of Object.keys(v.ayar)) if (typeof nesne(k.ayar)[ad] === 'boolean') v.ayar[ad] = k.ayar[ad]
  const p = nesne(k.pafta)
  v.pafta.acik = Math.min(BOLUM_SAYISI, Math.max(1, Math.floor(sayi(p.acik, 1))))
  v.pafta.bolum = sonucTemizle(p.bolum, true)
  v.pafta.rahat = sonucTemizle(p.rahat, false)
  const gunler = Object.entries(nesne(k.gunluk)).filter(([t, g]) => gunGecerli(t, g))
  for (const [t, g] of gunler.sort().slice(-D.gunSayisi)) v.gunluk[t] = { puan: g.puan, gecen: sayi(g.gecen, 0) }
  // Günün turu rekoru: kayıtlı değer geçerliyse korunur. Yoksa ya da gün kayıtlarının altındaysa onlardan çıkarılır.
  const r = nesne(k.gunlukRekor)
  const kayitli = Number.isFinite(r.puan) && r.puan >= 0 && typeof r.tarih === 'string' && TARIH_DESENI.test(r.tarih) ? { puan: r.puan, tarih: r.tarih } : null
  const gunlerden = gunlerdenRekor(v.gunluk)
  v.gunlukRekor = kayitli && (!gunlerden || kayitli.puan >= gunlerden.puan) ? kayitli : gunlerden
  const s = nesne(k.son)
  if (Number.isInteger(s.bolum) && s.bolum >= 1 && s.bolum <= BOLUM_SAYISI) v.son = { bolum: s.bolum }
  const d = nesne(k.devam)
  if (d.mod === 'pafta' && Number.isInteger(d.bolum) && d.bolum >= 1 && d.bolum <= BOLUM_SAYISI) {
    v.devam = { mod: 'pafta', bolum: d.bolum, rahat: !!d.rahat, hamleler: hamleTemizle(d.hamleler), suren: surenTemizle(d.suren), nisan: nisanTemizle(d.nisan) }
  } else if (d.mod === 'gunluk' && typeof d.tarih === 'string' && Number.isInteger(d.sira) && d.sira >= 0 && d.sira < O.gunlukTahta) {
    const sonuclar = Array.isArray(d.sonuclar) ? d.sonuclar.filter((x) => Number.isFinite(nesne(x).puan)).map((x) => ({ puan: x.puan, gecildi: !!x.gecildi })) : []
    if (sonuclar.length === d.sira) v.devam = { mod: 'gunluk', tarih: d.tarih, sira: d.sira, rahat: !!d.rahat, sonuclar, hamleler: hamleTemizle(d.hamleler), suren: surenTemizle(d.suren), nisan: nisanTemizle(d.nisan) }
  }
  return v
}

/** Ham kayıt nesnesini güncel şemaya taşır ve temizler. Her girdiyle geçerli bir kayıt döner. */
export function oku(ham) {
  return temizle(goc(ham))
}

/** Kayıt metnini okur. Metin bozuksa temiz bir başlangıç döner. */
export function metindenOku(metin) {
  try {
    return metin ? oku(JSON.parse(metin)) : varsayilan()
  } catch {
    return varsayilan()
  }
}

/** Kaydı okur. Hata olursa temiz bir başlangıç döner. */
export function yukle() {
  try {
    return { kayit: metindenOku(window.localStorage.getItem(ANAHTAR)), calisiyor: true }
  } catch {
    return { kayit: varsayilan(), calisiyor: depoVarMi() }
  }
}

function depoVarMi() {
  try {
    return !!window.localStorage
  } catch {
    return false
  }
}

/**
 * Kaydı yazar. Hata fırlatmaz. Dönen neden: 'kota' cihazda yer kalmadı, 'kapali' kayıt hiç yazılamıyor.
 * Yazılamayan kayıt bellekte durur. Sonraki çağrı oyunun son halini yeniden yazmayı dener.
 */
export function kaydet(kayit) {
  yazma++
  try {
    window.localStorage.setItem(ANAHTAR, JSON.stringify(kayit))
    return { tamam: true, neden: '' }
  } catch (hata) {
    const ad = String((hata && hata.name) || '')
    return { tamam: false, neden: /quota/i.test(ad) ? 'kota' : 'kapali' }
  }
}

/** Yazma denemesi sayısı. Test, tutarken yazma sıklığını buradan okur. */
export const sayac = () => ({ yazma })

export function sil() {
  try {
    window.localStorage.removeItem(ANAHTAR)
    return true
  } catch {
    return false
  }
}

/** Test kancası için ham kayıt. */
export function ham() {
  try {
    return JSON.parse(window.localStorage.getItem(ANAHTAR))
  } catch {
    return null
  }
}
