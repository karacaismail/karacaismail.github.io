// Platform köprüsü. Capacitor varsa yerel eklentileri, yoksa tarayıcı yedeklerini kullanır.
// Köprü yoksa hiçbir çağrı hata vermez. Derleme adımı gerekmez: window.Capacitor doğrudan okunur.
// Gerekli eklentiler: @capacitor/haptics, @capacitor/share, @capacitor/app. SystemBars çekirdekte gelir.

const TITRESIM = {
  hafif: {yerel: ['impact', {style: 'LIGHT'}], web: 12},
  orta: {yerel: ['impact', {style: 'MEDIUM'}], web: 22},
  agir: {yerel: ['impact', {style: 'HEAVY'}], web: 36},
  secim: {yerel: ['impact', {style: 'LIGHT'}], web: 8},
  basari: {yerel: ['notification', {type: 'SUCCESS'}], web: [14, 50, 24]},
  uyari: {yerel: ['notification', {type: 'WARNING'}], web: [24, 60, 24]},
  hata: {yerel: ['notification', {type: 'ERROR'}], web: [36, 50, 36, 50, 36]},
}
const CUBUK = {koyu: 'DARK', acik: 'LIGHT', varsayilan: 'DEFAULT'}
const EN_UZUN_METIN = 2000

function guvenliAdres(adres, taban) {
  if (typeof adres !== 'string' || adres.length > 2000) return null
  try {
    const u = new URL(adres, taban)
    if (u.protocol === 'https:' && u.hostname) return u
    if (u.protocol === 'mailto:' && u.pathname.includes('@')) return u
  } catch { /* geçersiz adres */ }
  return null
}

export function platformKur({pencere = globalThis, cikisOnayi = null, titresimAcik = true} = {}) {
  const cap = pencere.Capacitor
  const yerel = Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && typeof cap.nativePromise === 'function')
  const ad = yerel ? String(cap.getPlatform?.() || 'android') : 'web'
  const gezgin = pencere.navigator || {}
  const belge = pencere.document
  let titresim = Boolean(titresimAcik)

  async function cagir(eklenti, yontem, secenek = {}) {
    if (!yerel) return {tamam: false}
    try { return {tamam: true, deger: await cap.nativePromise(eklenti, yontem, secenek)} } catch (hata) { return {tamam: false, hata} }
  }
  function dinle(eklenti, olay, fn) {
    if (!yerel || typeof cap.addListener !== 'function') return
    try { cap.addListener(eklenti, olay, fn) } catch { /* köprü dinleyici kabul etmedi */ }
  }
  const guvenli = (fn, ...a) => { try { return fn(...a) } catch { return undefined } }

  // --- Titreşim ---
  async function titret(tur = 'hafif') {
    const t = Object.hasOwn(TITRESIM, tur) ? TITRESIM[tur] : null
    if (!t) return 'yok'
    if (!titresim) return 'kapali'
    if (yerel && (await cagir('Haptics', t.yerel[0], t.yerel[1])).tamam) return 'yerel'
    if (typeof gezgin.vibrate === 'function') { try { if (gezgin.vibrate(t.web) !== false) return 'web' } catch { /* izin yok */ } }
    return 'yok'
  }

  // --- Paylaşım ---
  async function paylas({baslik = '', metin = '', url = ''} = {}) {
    if (typeof baslik !== 'string' || typeof metin !== 'string' || typeof url !== 'string') return 'yok'
    if (baslik.length > 200 || metin.length > EN_UZUN_METIN) return 'yok'
    let adres = ''
    if (url) {
      const u = guvenliAdres(url, pencere.location?.href)
      if (!u || u.protocol !== 'https:') return 'yok'
      adres = u.href
    }
    if (!metin && !adres) return 'yok'
    if (yerel) {
      const s = await cagir('Share', 'share', {title: baslik, text: metin, ...(adres ? {url: adres} : {}), dialogTitle: baslik})
      if (s.tamam) return 'yerel'
      if (/cancel/i.test(String(s.hata?.message || ''))) return 'vazgecildi'
    }
    if (typeof gezgin.share === 'function') {
      try { await gezgin.share({title: baslik, text: metin, ...(adres ? {url: adres} : {})}); return 'web' } catch (hata) { if (hata?.name === 'AbortError') return 'vazgecildi' }
    }
    if (typeof gezgin.clipboard?.writeText === 'function') {
      try { await gezgin.clipboard.writeText([metin, adres].filter(Boolean).join(' ')); return 'pano' } catch { /* pano izni yok */ }
    }
    return 'yok'
  }

  // --- Dış bağlantı: WebView içinde açılmaz. Capacitor izinli olmayan adresi sistem tarayıcısına verir. ---
  function disAc(adres) {
    const u = guvenliAdres(adres)
    if (!u) return false
    try { pencere.open(u.href, '_blank', 'noopener,noreferrer'); return true } catch { return false }
  }
  function disBaglantilariBagla(kok = belge) {
    const tik = (olay) => {
      const a = olay.target?.closest?.('a[href]')
      if (!a) return
      const ham = a.getAttribute('href') || ''
      if (!/^(https?:|mailto:)/i.test(ham)) return
      const u = guvenliAdres(ham)
      if (u && u.protocol === 'https:' && u.origin === pencere.location?.origin) return
      olay.preventDefault()
      disAc(ham)
    }
    kok.addEventListener('click', tik)
    return () => kok.removeEventListener('click', tik)
  }

  // --- Durum çubuğu ---
  async function durumCubugu(stil = 'varsayilan') {
    if (!Object.hasOwn(CUBUK, stil)) return false
    return (await cagir('SystemBars', 'setStyle', {style: CUBUK[stil]})).tamam
  }

  // --- Geri: duraklat, pencere kapat, son ekranda çıkış onayı ---
  const geriYigini = []
  function geriEkle(fn) {
    geriYigini.push(fn)
    return () => { const i = geriYigini.lastIndexOf(fn); if (i >= 0) geriYigini.splice(i, 1) }
  }
  async function cik() { return (await cagir('App', 'exitApp')).tamam }
  let geriSuruyor = false
  async function geri() {
    if (geriSuruyor) return 'islendi'
    geriSuruyor = true
    try {
      for (const fn of [...geriYigini].reverse()) {
        try { if (await fn()) return 'islendi' } catch { /* bozuk işleyici sıradakini engellemez */ }
      }
      if (typeof cikisOnayi === 'function') {
        let onay = false
        try { onay = await cikisOnayi() } catch { onay = false }
        if (!onay) return 'kaldi'
        await cik()
        return 'cikis'
      }
      if ((await cagir('App', 'minimizeApp')).tamam) return 'kucultuldu'
      return 'kaldi'
    } finally { geriSuruyor = false }
  }
  dinle('App', 'backButton', () => geri())

  // --- Arka plan ve ön plan ---
  const arkaIsleyiciler = new Set()
  const onIsleyiciler = new Set()
  let arkada = false
  const arkayaGit = () => { if (arkada) return; arkada = true; for (const fn of [...arkaIsleyiciler]) guvenli(fn) }
  const oneGel = () => { if (!arkada) return; arkada = false; for (const fn of [...onIsleyiciler]) guvenli(fn) }
  if (belge?.addEventListener) belge.addEventListener('visibilitychange', () => (belge.visibilityState === 'hidden' ? arkayaGit() : oneGel()))
  if (pencere.addEventListener) {
    pencere.addEventListener('pagehide', arkayaGit)
    pencere.addEventListener('pageshow', oneGel)
  }
  dinle('App', 'pause', arkayaGit)
  dinle('App', 'resume', oneGel)
  const arkaPlanda = (fn) => { arkaIsleyiciler.add(fn); return () => arkaIsleyiciler.delete(fn) }
  const onPlanda = (fn) => { onIsleyiciler.add(fn); return () => onIsleyiciler.delete(fn) }

  return {
    yerel, ad, titret, titresimAyarla: (acik) => { titresim = Boolean(acik) }, titresimVar: yerel || typeof gezgin.vibrate === 'function',
    paylas, paylasimVar: yerel || typeof gezgin.share === 'function' || typeof gezgin.clipboard?.writeText === 'function',
    disAc, disBaglantilariBagla, durumCubugu, geriEkle, geri, cik, arkaPlanda, onPlanda,
  }
}
