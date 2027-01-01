// Kenardan: kalıcı durum. Yalnız bu cihazın localStorage alanı kullanılır. Sunucu ve hesap yoktur.
// Her okuma ve yazma dene-yakala içindedir. Bozuk ya da eski kayıt oyunu durdurmaz.
import { BOLUM_SAYISI } from '../kural/uretici.mjs'

const ANAHTAR = 'kenardan.v1'
const SURUM = 1
const AYAR_ANAHTARLARI = ['ses', 'titresim', 'sinirsizGeriAl', 'kaymaOnizleme', 'tekBasis']

export function varsayilan() {
  return {
    surum: SURUM,
    ayar: { ses: true, titresim: true, hareket: 'sistem', sinirsizGeriAl: false, kaymaOnizleme: false, tekBasis: false },
    ilerleme: { acik: 1, bolum: {} },
    gunluk: {},
    devam: null,
    ogretici: { kaydirma: false, ortak: false, kazik: false },
  }
}

const sayi = (x) => typeof x === 'number' && Number.isFinite(x) && x >= 0
const TARIH = /^\d{4}-\d{2}-\d{2}$/
const HAMLE = /^[SK]\d{1,2}[<>v^]$/
const tarihMi = (x) => TARIH.test(x)
const hamleMi = (x) => typeof x === 'string' && HAMLE.test(x)

function onar(ham) {
  const v = varsayilan()
  if (!ham || typeof ham !== 'object' || ham.surum !== SURUM) return v
  for (const k of AYAR_ANAHTARLARI) if (typeof ham.ayar?.[k] === 'boolean') v.ayar[k] = ham.ayar[k]
  if (ham.ayar?.hareket === 'az') v.ayar.hareket = 'az'
  const il = ham.ilerleme
  if (il && typeof il === 'object') {
    if (Number.isInteger(il.acik) && il.acik >= 1) v.ilerleme.acik = Math.min(il.acik, BOLUM_SAYISI)
    if (il.bolum && typeof il.bolum === 'object') {
      for (const [no, b] of Object.entries(il.bolum)) {
        const n = Number(no)
        if (!Number.isInteger(n) || n < 1 || n > BOLUM_SAYISI || !b || typeof b !== 'object') continue
        v.ilerleme.bolum[no] = {
          centik: sayi(b.centik) ? Math.min(Math.floor(b.centik), 3) : 0,
          enAzFiske: sayi(b.enAzFiske) ? b.enAzFiske : null,
          puan: sayi(b.puan) ? b.puan : 0,
          deneme: sayi(b.deneme) ? b.deneme : 0,
          basarisiz: sayi(b.basarisiz) ? b.basarisiz : 0,
        }
      }
    }
  }
  if (ham.gunluk && typeof ham.gunluk === 'object') {
    for (const [tarih, g] of Object.entries(ham.gunluk)) {
      if (!tarihMi(tarih) || !g || typeof g !== 'object') continue
      v.gunluk[tarih] = { centik: sayi(g.centik) ? Math.min(Math.floor(g.centik), 3) : 0, puan: sayi(g.puan) ? g.puan : 0, fiske: sayi(g.fiske) ? g.fiske : 0, kalan: sayi(g.kalan) ? g.kalan : 0, basarisiz: sayi(g.basarisiz) ? g.basarisiz : 0 }
    }
  }
  const d = ham.devam
  if (d && (d.tur === 'bolum' || d.tur === 'gunluk') && typeof d.kimlik === 'string' && Array.isArray(d.hamleler) && d.hamleler.every(hamleMi)) {
    const gecerli = d.tur === 'bolum' ? Number.isInteger(Number(d.kimlik)) && Number(d.kimlik) >= 1 && Number(d.kimlik) <= BOLUM_SAYISI : tarihMi(d.kimlik)
    // bitti: tur sonuç ekranında bırakıldı. erken: tur "Burada bitirin" ile kapandı.
    if (gecerli) v.devam = { tur: d.tur, kimlik: d.kimlik, hamleler: d.hamleler.slice(), geriAlKalan: sayi(d.geriAlKalan) ? d.geriAlKalan : 0, bitti: d.bitti === true, erken: d.erken === true }
  }
  for (const k of Object.keys(v.ogretici)) if (ham.ogretici?.[k] === true) v.ogretici[k] = true
  return v
}

export function oku() {
  try {
    return onar(JSON.parse(localStorage.getItem(ANAHTAR)))
  } catch {
    return varsayilan()
  }
}

/** Yazılamazsa (gizli sekme, dolu alan) oyun bellekteki durumla sürer. */
export function yaz(kayit) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(kayit))
    return true
  } catch {
    return false
  }
}
