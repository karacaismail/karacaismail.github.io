// Küçük, bağımlılıksız dil yardımcısı. Tarayıcıda ve Capacitor içinde aynı çalışır.
// Çeviri dosyası biçimi: <taban>/<kod>.json. Değer düz metin ya da çoğul nesnesidir:
//   "selam": "Merhaba {ad}"      "hamle": {"one": "{n} hamle", "other": "{n} hamle"}
// Çoğul biçimini "n" değeri ve Intl.PluralRules seçer.

export const DILLER = Object.freeze([
  ['tr', 'Türkçe'], ['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'],
  ['it', 'Italiano'], ['pt', 'Português'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['ro', 'Română'],
  ['el', 'Ελληνικά'], ['ru', 'Русский'], ['uk', 'Українська'], ['sv', 'Svenska'], ['id', 'Bahasa Indonesia'],
  ['hi', 'हिन्दी'], ['ar', 'العربية'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文'],
].map(([kod, ad]) => Object.freeze({kod, ad, yon: kod === 'ar' ? 'rtl' : 'ltr'})))

const KODLAR = DILLER.map((d) => d.kod)
export const dilBilgisi = (kod) => DILLER.find((d) => d.kod === kod)

function sadelestir(etiket, desteklenen) {
  if (typeof etiket !== 'string') return null
  const kod = etiket.trim().toLowerCase().split(/[-_]/)[0]
  return desteklenen.includes(kod) ? kod : null
}

// Sıra: ?dil= ya da ?lang=, kayıtlı seçim, tarayıcı dilleri, yedek.
export function dilSec({sorgu = '', kayitli = null, tercihler = [], desteklenen = KODLAR, yedek = 'en'} = {}) {
  let adresten = null
  try {
    const p = new URLSearchParams(sorgu)
    adresten = p.get('dil') ?? p.get('lang')
  } catch { adresten = null }
  for (const aday of [adresten, kayitli, ...(Array.isArray(tercihler) ? tercihler : [])]) {
    const kod = sadelestir(aday, desteklenen)
    if (kod) return kod
  }
  return desteklenen.includes(yedek) ? yedek : desteklenen[0]
}

const cogulKurali = new Map()
const sayiBicimi = new Map()
function kural(kod) {
  if (!cogulKurali.has(kod)) cogulKurali.set(kod, new Intl.PluralRules(kod))
  return cogulKurali.get(kod)
}
function sayiYaz(n, kod) {
  if (!sayiBicimi.has(kod)) sayiBicimi.set(kod, new Intl.NumberFormat(kod))
  return sayiBicimi.get(kod).format(n)
}

// Şablondaki {ad} yer tutucularını doldurur. Sayı değerleri dilin biçimiyle yazılır.
export function bicimle(sablon, degerler = {}, kod = 'en') {
  let metin = sablon
  if (sablon && typeof sablon === 'object') {
    const n = Number(degerler.n)
    metin = sablon[Number.isFinite(n) ? kural(kod).select(n) : 'other'] ?? sablon.other ?? ''
  }
  return String(metin).replace(/\{([a-zA-Z0-9_]+)\}/g, (hepsi, ad) => {
    if (!(ad in degerler)) return hepsi
    const d = degerler[ad]
    return typeof d === 'number' ? sayiYaz(d, kod) : String(d)
  })
}

async function agdanYukle(taban, kod) {
  const yanit = await fetch(new URL(kod + '.json', taban))
  if (!yanit.ok) throw new Error('Çeviri dosyası açılamadı: ' + kod)
  return yanit.json()
}

// tabanlar: çeviri dizinlerinin adresleri. Sonraki dizin öncekinin anahtarını ezer.
export async function dilKur({tabanlar, anahtar = 'kabuk.dil', yedek = 'en', desteklenen = KODLAR, pencere = globalThis, yukle = agdanYukle} = {}) {
  if (!Array.isArray(tabanlar) || !tabanlar.length) throw new Error('tabanlar gerekli')
  const dinleyenler = new Set()
  const onbellek = new Map()
  const oku = () => { try { return pencere.localStorage?.getItem(anahtar) ?? null } catch { return null } }
  const yaz = (kod) => { try { pencere.localStorage?.setItem(anahtar, kod) } catch { /* depolama kapalı olabilir */ } }

  async function paket(kod) {
    if (!onbellek.has(kod)) {
      const parcalar = await Promise.all(tabanlar.map((t) => yukle(t, kod)))
      onbellek.set(kod, Object.assign({}, ...parcalar))
    }
    return onbellek.get(kod)
  }

  const dil = {
    kod: yedek, yon: 'ltr', eksikler: new Set(), diller: DILLER.filter((d) => desteklenen.includes(d.kod)),
    t(ad, degerler) {
      let deger = onbellek.get(dil.kod)?.[ad]
      if (deger === undefined || deger === '') {
        dil.eksikler.add(dil.kod + ':' + ad)
        deger = onbellek.get(yedek)?.[ad]
        if (deger === undefined) return '[' + ad + ']'
        return bicimle(deger, degerler, yedek)
      }
      return bicimle(deger, degerler, dil.kod)
    },
    sayi: (n, secenek) => (secenek ? new Intl.NumberFormat(dil.kod, secenek).format(n) : sayiYaz(n, dil.kod)),
    tarih(gun, secenek = {}) {
      const tam = {day: 'numeric', month: 'long', year: 'numeric', weekday: 'long', ...secenek}
      const bicim = new Intl.DateTimeFormat(dil.kod, tam)
      if (dil.kod !== 'tr' || secenek.dateStyle || tam.weekday !== 'long') return bicim.format(gun)
      // Türkçe kalıp: 13 Kasım 2026 Cuma günü
      const p = Object.fromEntries(bicim.formatToParts(gun).map((x) => [x.type, x.value]))
      return `${p.day} ${p.month} ${p.year} ${p.weekday} günü`
    },
    cogul: (n) => kural(dil.kod).select(n),
    dinle(fn) { dinleyenler.add(fn); return () => dinleyenler.delete(fn) },
    // data-dil="anahtar" metni, data-dil-ozellik="aria-label:anahtar,title:anahtar" özellikleri doldurur.
    uygula(kok = pencere.document) {
      for (const oge of kok.querySelectorAll('[data-dil]')) oge.textContent = dil.t(oge.getAttribute('data-dil'))
      for (const oge of kok.querySelectorAll('[data-dil-ozellik]')) {
        for (const cift of oge.getAttribute('data-dil-ozellik').split(',')) {
          const [ozellik, ad] = cift.split(':').map((x) => x.trim())
          if (ozellik && ad) oge.setAttribute(ozellik, dil.t(ad))
        }
      }
    },
    async degistir(kod, {sakla = true} = {}) {
      if (!desteklenen.includes(kod)) throw new Error('Desteklenmeyen dil: ' + kod)
      await paket(kod)
      if (kod !== yedek && desteklenen.includes(yedek)) await paket(yedek).catch(() => {})
      dil.kod = kod
      dil.yon = dilBilgisi(kod)?.yon || 'ltr'
      const html = pencere.document?.documentElement
      if (html) { html.setAttribute('lang', kod); html.setAttribute('dir', dil.yon) }
      if (sakla) yaz(kod)
      for (const fn of [...dinleyenler]) { try { fn(dil) } catch { /* bir dinleyici ötekileri durdurmaz */ } }
      return dil
    },
  }

  const ilk = dilSec({sorgu: pencere.location?.search || '', kayitli: oku(), tercihler: pencere.navigator?.languages || [pencere.navigator?.language], desteklenen, yedek})
  try { await dil.degistir(ilk, {sakla: false}) } catch (hata) {
    if (ilk === yedek) throw hata
    await dil.degistir(yedek, {sakla: false})
  }
  return dil
}
