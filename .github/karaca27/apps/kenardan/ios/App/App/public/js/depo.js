// Kenardan: kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
// Her okuma ve yazma dene-yakala içindedir. Bozuk, eski ya da daha yeni kayıt oyunu durdurmaz.
//
// Kayıt güvenliği:
//   - Anahtar değişmez: kenardan.v1. Şema sürümü kaydın içindeki "surum" alanıdır.
//   - Eski sürüm göç tablosuyla (GOC) adım adım güncellenir. Göç yalnız alan ekler, hiçbir alanı silmez ve yeniden adlandırmaz.
//   - Daha yeni sürümlü kayıt silinmez ve üzerine yazılmaz. Ham metin yedek anahtarına alınır, oyun bellekte sürer.
//   - Ayrıştırılamayan kayıt önce yedek anahtarına alınır. Yedek alınabildiyse oyun yeniden kaydeder.
//   - Yazma hatası saklanmaz: kayitDurumu() bildirir, arayüz oyuncuya bir kez söyler.
import { BOLUM_SAYISI } from '../kural/uretici.mjs'

export const ANAHTAR = 'kenardan.v1'
export const YEDEK_ANAHTAR = ANAHTAR + '.yedek'
export const SURUM = 2
const EN_COK_CENTIK = 3
const AYAR_ANAHTARLARI = ['ses', 'titresim', 'sinirsizGeriAl', 'kaymaOnizleme', 'tekBasis']

// Göç tablosu. GOC[n], sürüm n kaydını sürüm n + 1 yapar.
// Sürüm 2 (2 Ocak 2027 Cumartesi günü): isteğe bağlı alanlar eklendi. Eski alanların adı ve anlamı aynıdır.
//   ilerleme.bolum[no].enAzKalan, gunluk[tarih].enAzFiske, gunluk[tarih].enAzKalan, yedek
const GOC = {
  1: (k) => ({ ...k, surum: 2 }),
}

export function varsayilan() {
  return {
    surum: SURUM,
    ayar: { ses: true, titresim: true, hareket: 'sistem', sinirsizGeriAl: false, kaymaOnizleme: false, tekBasis: false },
    ilerleme: { acik: 1, bolum: {} },
    gunluk: {},
    devam: null,
    // yedek: baştan alınan yarım tur. "Baştan almayı geri alın" sayfa yenilense de çalışsın diye saklanır.
    yedek: null,
    ogretici: { kaydirma: false, ortak: false, kazik: false },
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0
const TARIH = /^\d{4}-\d{2}-\d{2}$/
const HAMLE = /^[SK]\d{1,2}[<>v^]$/
const tarihMi = (x) => TARIH.test(x)
const hamleMi = (x) => typeof x === 'string' && HAMLE.test(x)
const surumMu = (x) => Number.isInteger(x) && x >= 1

/** Eski sürümlü kaydı güncel sürüme taşır. Güncel kayıt olduğu gibi döner. İki kez çalışınca sonuç aynıdır. */
export function gocEt(ham) {
  let k = ham
  while (k.surum < SURUM && GOC[k.surum]) k = GOC[k.surum](k)
  return k
}

// Tur kimliği: bölüm numarası ya da günün tarihi.
const kimlikGecerli = (tur, kimlik) =>
  typeof kimlik === 'string' && (tur === 'bolum' ? Number.isInteger(Number(kimlik)) && Number(kimlik) >= 1 && Number(kimlik) <= BOLUM_SAYISI : tur === 'gunluk' && tarihMi(kimlik))

function onar(ham) {
  const v = varsayilan()
  for (const k of AYAR_ANAHTARLARI) if (typeof ham.ayar?.[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (ham.ayar?.hareket === 'az') v.ayar.hareket = 'az'
  const il = ham.ilerleme
  if (il && typeof il === 'object') {
    if (Number.isInteger(il.acik) && il.acik >= 1) v.ilerleme.acik = Math.min(il.acik, BOLUM_SAYISI)
    if (il.bolum && typeof il.bolum === 'object') {
      for (const [no, b] of Object.entries(il.bolum)) {
        const n = Number(no)
        if (!Number.isInteger(n) || n < 1 || n > BOLUM_SAYISI || !b || typeof b !== 'object') continue
        const yeni = {
          centik: sayi(b.centik) ? Math.min(Math.floor(b.centik), EN_COK_CENTIK) : 0,
          enAzFiske: sayi(b.enAzFiske) ? b.enAzFiske : null,
          puan: sayi(b.puan) ? b.puan : 0,
          deneme: sayi(b.deneme) ? b.deneme : 0,
          basarisiz: sayi(b.basarisiz) ? b.basarisiz : 0,
        }
        // İsteğe bağlı alan: yoksa eklenmez. Eski kayıt olduğu gibi kalır.
        if (sayi(b.enAzKalan)) yeni.enAzKalan = b.enAzKalan
        v.ilerleme.bolum[no] = yeni
      }
    }
  }
  if (ham.gunluk && typeof ham.gunluk === 'object') {
    for (const [tarih, g] of Object.entries(ham.gunluk)) {
      if (!tarihMi(tarih) || !g || typeof g !== 'object') continue
      const yeni = { centik: sayi(g.centik) ? Math.min(Math.floor(g.centik), EN_COK_CENTIK) : 0, puan: sayi(g.puan) ? g.puan : 0, fiske: sayi(g.fiske) ? g.fiske : 0, kalan: sayi(g.kalan) ? g.kalan : 0, basarisiz: sayi(g.basarisiz) ? g.basarisiz : 0 }
      if (sayi(g.enAzFiske)) yeni.enAzFiske = g.enAzFiske
      if (sayi(g.enAzKalan)) yeni.enAzKalan = g.enAzKalan
      v.gunluk[tarih] = yeni
    }
  }
  const d = ham.devam
  if (d && kimlikGecerli(d.tur, d.kimlik) && Array.isArray(d.hamleler) && d.hamleler.every(hamleMi)) {
    // bitti: tur sonuç ekranında bırakıldı. erken: tur "Burada bitirin" ile kapandı.
    v.devam = { tur: d.tur, kimlik: d.kimlik, hamleler: d.hamleler.slice(), geriAlKalan: sayi(d.geriAlKalan) ? d.geriAlKalan : 0, bitti: d.bitti === true, erken: d.erken === true }
  }
  const y = ham.yedek
  if (y && kimlikGecerli(y.tur, y.kimlik) && Array.isArray(y.hamleler) && y.hamleler.length && y.hamleler.every(hamleMi)) {
    v.yedek = { tur: y.tur, kimlik: y.kimlik, hamleler: y.hamleler.slice(), geriAlKalan: sayi(y.geriAlKalan) ? y.geriAlKalan : 0, sayildi: y.sayildi === true, sayilan: y.sayilan === true }
  }
  for (const k of Object.keys(v.ogretici)) if (ham.ogretici?.[k] === true) v.ogretici[k] = true
  return v
}

// Oturum durumu. yazilir: ana anahtara yazmak güvenli mi. neden: 'yeni' (daha yeni sürüm) ya da 'bozuk' (ayrıştırılamadı).
let yazilir = true
let neden = null
let yazmaHatasi = false
export const kayitDurumu = () => ({ yazilir, neden, yazmaHatasi })

function yedekle(metin) {
  try {
    localStorage.setItem(YEDEK_ANAHTAR, metin)
    return true
  } catch {
    return false
  }
}

export function oku() {
  yazilir = true
  neden = null
  let metin = null
  try {
    metin = localStorage.getItem(ANAHTAR)
  } catch {
    return varsayilan()
  }
  if (metin === null) return varsayilan()
  let ham = null
  try {
    ham = JSON.parse(metin)
  } catch {
    ham = null
  }
  if (!ham || typeof ham !== 'object' || Array.isArray(ham) || !surumMu(ham.surum)) {
    // Ham metin yedekte durmadan ana anahtara yazılmaz.
    neden = 'bozuk'
    yazilir = yedekle(metin)
    return varsayilan()
  }
  if (ham.surum > SURUM) {
    // Daha yeni bir sürümün kaydı. Bu sürüm onu anlayamaz ve ona dokunmaz.
    neden = 'yeni'
    yazilir = false
    yedekle(metin)
    return varsayilan()
  }
  try {
    return onar(gocEt(ham))
  } catch {
    neden = 'bozuk'
    yazilir = yedekle(metin)
    return varsayilan()
  }
}

/** Yazılamazsa (gizli sekme, dolu alan, korunan kayıt) oyun bellekteki durumla sürer. Dönen değer yazmanın sonucudur. */
export function yaz(kayit) {
  if (!yazilir) return false
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(kayit))
    yazmaHatasi = false
    return true
  } catch {
    yazmaHatasi = true
    return false
  }
}
