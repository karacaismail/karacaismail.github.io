// Kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
// Bozuk ya da eski kayıt oyunu durdurmaz. Geçersiz alan varsayılana döner.
//
// Şema sürümleri (anahtar adı hep aynıdır, sürüm kaydın içindeki "surum" alanıdır):
//   1  ayar, rekor, enUzunZincir, oyunSayisi, ogrenme, devam
//   2  ek olarak enIyi (kişisel en iyiler) ve gunlukGecmis (Günün Duvarı, son 7 gün).
//      Yarım oyunda (devam) ek olarak tav, hedef, duvarTop ve isaretler.
// Şema yalnız ekleme yoluyla büyür. Eski kayıt goc() ile yükseltilir, hiçbir alan silinmez.
// Daha yeni, bilinmeyen bir sürümün üstüne yazılmaz. Son sağlam kayıt yedek alanında tutulur.
import { S, iceAktar, DURUM_SURUM } from '../kural/kural.mjs'
import { T } from './tokenlar.js'

const ANAHTAR = 'kor-sekmesi:v1'
const YEDEK = ANAHTAR + ':yedek'
// Kayıt şeması ile koşu durumu şeması birlikte büyür: sürüm kural modülünden gelir.
export const SURUM = DURUM_SURUM
const HUCRE = S.SUTUN * S.SATIR
const FAZLAR = ['bekle', 'ucus', 'yapisik', 'nisan', 'kor']
export const REKOR_ANAHTARLARI = ['kosu', 'kosuRahat', 'gunluk', 'gunlukRahat']

// kaynak: 'ana' (olağan), 'yedek' (ana kayıt bozuktu), 'yeni-surum' (üstüne yazılmaz), 'yok' (kayıt yok ya da kurtarılamadı).
const durum = { kaynak: 'yok', saltOku: false }
export const kayitDurumu = () => ({ ...durum })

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
    enIyi: {}, // rekor anahtarı: { isaret, atisPuan, zincir }
    gunlukGecmis: [], // { tarih, puan, isaret, tamam, rahat }, eskiden yeniye, en çok T.depo.gunlukGecmis kayıt
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x)
const sayac = (x, ust = T.depo.sayacTavan) => sayi(x) && x >= 0 && x <= ust
const dizi = (x, boy) => Array.isArray(x) && x.length === boy && x.every(sayi)
const nesne = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
const tarihMi = (x) => typeof x === 'string' && /^\d+$/.test(x)

/** Günün Duvarı geçmişine bir sonuç ekler. Aynı gün ve aynı modda en iyi puan kalır. En yeni kayıtlar tutulur. */
export function gunlukEkle(gecmis, sonuc) {
  const liste = gecmis.map((g) => ({ ...g }))
  const yer = liste.findIndex((g) => g.tarih === sonuc.tarih && g.rahat === sonuc.rahat)
  if (yer < 0) liste.push({ ...sonuc })
  else if (sonuc.puan > liste[yer].puan) liste[yer] = { ...sonuc }
  liste.sort((a, b) => Number(a.tarih) - Number(b.tarih) || Number(a.rahat) - Number(b.rahat))
  return liste.slice(-T.depo.gunlukGecmis)
}

/**
 * Eski sürüm kaydı bugünkü şemaya yükseltir. Girdiyi değiştirmez. İki kez çalışınca sonuç aynıdır.
 * Tanımadığı biçimde null döner.
 */
export function goc(ham) {
  if (!nesne(ham) || !sayi(ham.surum) || ham.surum < 1 || ham.surum > SURUM) return null
  const v = JSON.parse(JSON.stringify(ham))
  if (v.surum === 1) {
    v.surum = SURUM
    v.enIyi = {}
    // Eski Günün Duvarı rekorları tarihleriyle geçmişe taşınır. Rekor alanı yerinde kalır.
    let gecmis = []
    for (const [anahtar, rahat] of [['gunluk', false], ['gunlukRahat', true]]) {
      const r = nesne(v.rekor) ? v.rekor[anahtar] : null
      if (nesne(r) && sayac(r.puan) && tarihMi(r.tarih)) gecmis = gunlukEkle(gecmis, { tarih: r.tarih, puan: r.puan, isaret: 0, tamam: r.tamam === true, rahat })
    }
    v.gunlukGecmis = gecmis
  }
  if (nesne(v.devam) && v.devam.surum === 1) {
    // Yarım oyun: tav yoktu, duvar tavsız açılır. Hedef duvarın özgün halinden yeniden hesaplanır (kural modülü).
    v.devam.surum = SURUM
    v.devam.tav = new Array(HUCRE).fill(0)
    v.devam.duvarTop = 0
    v.devam.isaretler = []
  }
  return v
}

/** Yarım kalan oyun geçerliyse kural durumuna çevirir. Değilse null döner. */
export function devamiKur(o) {
  try {
    if (!nesne(o) || (o.surum !== 1 && o.surum !== SURUM)) return null
    if (!FAZLAR.includes(o.faz) || !['kosu', 'gunluk'].includes(o.mod)) return null
    for (const k of ['tur', 'kat', 'guc']) if (!dizi(o[k], HUCRE)) return null
    if (o.tav != null && !dizi(o.tav, HUCRE)) return null
    for (const k of ['satirOx', 'satirV', 'satirMin', 'satirMax']) if (!dizi(o[k], S.SATIR)) return null
    for (const k of ['tohum', 'puan', 'duvarNo', 'toplar', 'adimNo', 'kalanOz', 'cubukX', 'cubukG', 'nisanAci', 'tasinan', 'birikim', 'gucSayisi']) if (!sayi(o[k])) return null
    if (o.toplar < 1 || o.kalanOz < 1 || !o.top || !o.atis || !o.istat) return null
    for (const k of ['x', 'y', 'vx', 'vy', 'hiz', 'sekme', 'hak', 'gucler']) if (!sayi(o.top[k])) return null
    if (o.isaretler != null && !(Array.isArray(o.isaretler) && o.isaretler.every((x) => nesne(x) && sayac(x.no) && sayac(x.hedef) && sayac(x.top) && sayac(x.isaret)))) return null
    return iceAktar(o)
  } catch {
    return null
  }
}

/** Alan alan denetler. Geçerli değer kalır, geçersiz değer varsayılana döner. */
function onar(ham) {
  const v = varsayilan()
  for (const k of ['ses', 'titresim', 'rahat']) if (typeof ham.ayar?.[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (typeof ham.ayar?.azHareket === 'boolean') v.ayar.azHareket = ham.ayar.azHareket
  for (const k of REKOR_ANAHTARLARI) {
    const r = ham.rekor?.[k]
    if (nesne(r) && sayac(r.puan) && sayac(r.duvar)) v.rekor[k] = { puan: r.puan, duvar: r.duvar, tamam: r.tamam === true, tarih: typeof r.tarih === 'string' ? r.tarih : '' }
    const e = ham.enIyi?.[k]
    if (nesne(e)) v.enIyi[k] = { isaret: sayac(e.isaret, T.depo.isaretTavan) ? e.isaret : 0, atisPuan: sayac(e.atisPuan) ? e.atisPuan : 0, zincir: sayac(e.zincir) ? e.zincir : 0 }
  }
  if (sayac(ham.enUzunZincir)) v.enUzunZincir = ham.enUzunZincir
  if (sayac(ham.oyunSayisi)) v.oyunSayisi = ham.oyunSayisi
  for (const k of ['firlat', 'nisan', 'guc']) if (sayac(ham.ogrenme?.[k])) v.ogrenme[k] = ham.ogrenme[k]
  if (Array.isArray(ham.gunlukGecmis)) {
    for (const g of ham.gunlukGecmis) {
      if (nesne(g) && tarihMi(g.tarih) && sayac(g.puan)) v.gunlukGecmis = gunlukEkle(v.gunlukGecmis, { tarih: g.tarih, puan: g.puan, isaret: sayac(g.isaret, T.depo.isaretTavan) ? g.isaret : 0, tamam: g.tamam === true, rahat: g.rahat === true })
    }
  }
  if (devamiKur(ham.devam)) v.devam = ham.devam
  return v
}

/** Ham metni çözer. tur: 'tamam', 'bos', 'bozuk' ya da 'yeni'. */
function coz(metin) {
  if (metin == null) return { tur: 'bos' }
  let ham
  try {
    ham = JSON.parse(metin)
  } catch {
    return { tur: 'bozuk' }
  }
  if (!nesne(ham) || !sayi(ham.surum) || ham.surum < 1) return { tur: 'bozuk' }
  if (ham.surum > SURUM) return { tur: 'yeni' }
  const yeni = goc(ham)
  return yeni ? { tur: 'tamam', veri: onar(yeni) } : { tur: 'bozuk' }
}

const alanBul = () => globalThis.localStorage

/**
 * Kaydı okur. Hiçbir durumda hata fırlatmaz ve var olan veriyi silmez.
 * Ana kayıt bozuksa yedekten döner. Daha yeni sürüm görürse boş kayıtla açar ve yazmayı kapatır.
 */
export function oku(alan) {
  durum.kaynak = 'yok'
  durum.saltOku = false
  try {
    const depo = alan ?? alanBul()
    const metin = depo.getItem(ANAHTAR)
    const ana = coz(metin)
    if (ana.tur === 'tamam') {
      durum.kaynak = 'ana'
      // Son sağlam kayıt, okunduğu haliyle yedeklenir. Yedek yazılamazsa oyun sürer.
      try {
        if (depo.getItem(YEDEK) !== metin) depo.setItem(YEDEK, metin)
      } catch {
        // Yedek alınamadı. Ana kayıt yerinde durur.
      }
      return ana.veri
    }
    if (ana.tur === 'yeni') {
      durum.kaynak = 'yeni-surum'
      durum.saltOku = true
      return varsayilan()
    }
    const yedek = coz(depo.getItem(YEDEK))
    if (yedek.tur === 'tamam') {
      durum.kaynak = 'yedek'
      return yedek.veri
    }
  } catch {
    // Depolama alanı yok ya da kapalı. Oyun varsayılanla açılır.
  }
  return varsayilan()
}

/** Yazabildiyse true döner. Özel sekmede, dolu alanda ya da daha yeni sürümün kaydı varken false döner. */
export function yaz(veri, alan) {
  if (durum.saltOku) return false
  try {
    ;(alan ?? alanBul()).setItem(ANAHTAR, JSON.stringify(veri))
    return true
  } catch {
    return false
  }
}
