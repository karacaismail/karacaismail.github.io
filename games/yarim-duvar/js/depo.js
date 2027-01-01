// Yarım Duvar kaydı. Yalnız bu cihazda, localStorage içinde durur. Sunucu yoktur.
// Her okuma ve yazma hataya dayanıklıdır: kayıt kapalıysa ya da bozuksa oyun yine çalışır.
import { BOLUM_SAYISI } from '../kural/icerik.mjs'
import { T } from './tokenlar.js'

const ANAHTAR = 'yarim-duvar:v1'
const D = T.depo
const O = T.oyun
const TARIH_DESENI = /^\d{4}-\d{2}-\d{2}$/

export function varsayilan() {
  return {
    surum: 1,
    ayar: { ses: true, titresim: true, azHareket: false, rahat: false, tutmadan: false },
    // acik: oynanabilen en ileri bölüm. bolum ve rahat: bölüm numarasına göre en iyi sonuç.
    pafta: { acik: 1, bolum: {}, rahat: {} },
    gunluk: {},
    son: null,
    devam: null,
  }
}

const sayi = (x, yedek) => (Number.isFinite(x) ? x : yedek)
const nesne = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {})

function sonucTemizle(ham) {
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
  }
  return cikti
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
  for (const ad of Object.keys(v.ayar)) if (typeof nesne(k.ayar)[ad] === 'boolean') v.ayar[ad] = k.ayar[ad]
  const p = nesne(k.pafta)
  v.pafta.acik = Math.min(BOLUM_SAYISI, Math.max(1, Math.floor(sayi(p.acik, 1))))
  v.pafta.bolum = sonucTemizle(p.bolum)
  v.pafta.rahat = sonucTemizle(p.rahat)
  const gunler = Object.entries(nesne(k.gunluk)).filter(([t, g]) => TARIH_DESENI.test(t) && Number.isFinite(nesne(g).puan))
  for (const [t, g] of gunler.sort().slice(-D.gunSayisi)) v.gunluk[t] = { puan: g.puan, gecen: sayi(g.gecen, 0) }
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

/** Kaydı okur. Hata olursa temiz bir başlangıç döner. */
export function yukle() {
  try {
    const ham = window.localStorage.getItem(ANAHTAR)
    return { kayit: ham ? temizle(JSON.parse(ham)) : varsayilan(), calisiyor: true }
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

/** Kaydı yazar. Yazamazsa false döner, hata fırlatmaz. */
export function kaydet(kayit) {
  try {
    window.localStorage.setItem(ANAHTAR, JSON.stringify(kayit))
    return true
  } catch {
    return false
  }
}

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
