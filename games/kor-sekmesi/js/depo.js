// Kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
// Bozuk ya da eski kayıt oyunu durdurmaz. Geçersiz alan varsayılana döner.
import { S, iceAktar } from '../kural/kural.mjs'
import { T } from './tokenlar.js'

const ANAHTAR = 'kor-sekmesi:v1'
const SURUM = 1
const HUCRE = S.SUTUN * S.SATIR
const FAZLAR = ['bekle', 'ucus', 'yapisik', 'nisan', 'kor']
export const REKOR_ANAHTARLARI = ['kosu', 'kosuRahat', 'gunluk', 'gunlukRahat']

export function varsayilan() {
  return {
    surum: SURUM,
    // azHareket: null ise cihazın tercihi geçerlidir.
    ayar: { ses: true, titresim: true, azHareket: null, rahat: false },
    rekor: {}, // anahtar: { puan, duvar, tamam, tarih }
    enUzunZincir: 0,
    oyunSayisi: 0,
    // firlat: fırlatılan yeni top. nisan: kor atış. guc: alınan güç. İpuçları bunlara göre susar.
    ogrenme: { firlat: 0, nisan: 0, guc: 0 },
    devam: null, // yarım kalan oyunun düz nesnesi
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x)
const sayac = (x, ust = T.depo.sayacTavan) => sayi(x) && x >= 0 && x <= ust
const dizi = (x, boy) => Array.isArray(x) && x.length === boy && x.every(sayi)

/** Yarım kalan oyun geçerliyse kural durumuna çevirir. Değilse null döner. */
export function devamiKur(o) {
  try {
    if (!o || typeof o !== 'object' || o.surum !== SURUM) return null
    if (!FAZLAR.includes(o.faz) || !['kosu', 'gunluk'].includes(o.mod)) return null
    for (const k of ['tur', 'kat', 'guc']) if (!dizi(o[k], HUCRE)) return null
    for (const k of ['satirOx', 'satirV', 'satirMin', 'satirMax']) if (!dizi(o[k], S.SATIR)) return null
    for (const k of ['tohum', 'puan', 'duvarNo', 'toplar', 'adimNo', 'kalanOz', 'cubukX', 'cubukG', 'nisanAci', 'tasinan', 'birikim', 'gucSayisi']) if (!sayi(o[k])) return null
    if (o.toplar < 1 || o.kalanOz < 1 || !o.top || !o.atis || !o.istat) return null
    for (const k of ['x', 'y', 'vx', 'vy', 'hiz', 'sekme', 'hak', 'gucler']) if (!sayi(o.top[k])) return null
    return iceAktar(o)
  } catch {
    return null
  }
}

function onar(ham) {
  const v = varsayilan()
  if (!ham || typeof ham !== 'object' || ham.surum !== SURUM) return v
  for (const k of ['ses', 'titresim', 'rahat']) if (typeof ham.ayar?.[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (typeof ham.ayar?.azHareket === 'boolean') v.ayar.azHareket = ham.ayar.azHareket
  for (const k of REKOR_ANAHTARLARI) {
    const r = ham.rekor?.[k]
    if (r && sayac(r.puan) && sayac(r.duvar)) v.rekor[k] = { puan: r.puan, duvar: r.duvar, tamam: r.tamam === true, tarih: typeof r.tarih === 'string' ? r.tarih : '' }
  }
  if (sayac(ham.enUzunZincir)) v.enUzunZincir = ham.enUzunZincir
  if (sayac(ham.oyunSayisi)) v.oyunSayisi = ham.oyunSayisi
  for (const k of ['firlat', 'nisan', 'guc']) if (sayac(ham.ogrenme?.[k])) v.ogrenme[k] = ham.ogrenme[k]
  if (devamiKur(ham.devam)) v.devam = ham.devam
  return v
}

export function oku() {
  try {
    return onar(JSON.parse(localStorage.getItem(ANAHTAR)))
  } catch {
    return varsayilan()
  }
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
