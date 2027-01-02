// Service worker kaydı. Capacitor içinde kayıt yapılmaz: dosyalar zaten paketin içindedir.
// Yeni sürüm oyunu yarıda kesmez. Oyun guncellemeHazir çağrısında uygun anı seçer ve uygula() çağırır.
export async function swKaydet({yol = './sw.js', pencere = globalThis, guncellemeHazir = null} = {}) {
  const sw = pencere.navigator?.serviceWorker
  if (pencere.Capacitor?.isNativePlatform?.()) return {durum: 'yerel'}
  if (!sw || !pencere.isSecureContext) return {durum: 'yok'}
  try {
    const kayit = await sw.register(yol, {scope: './', updateViaCache: 'none'})
    let yenileniyor = false
    const uygula = () => {
      const bekleyen = kayit.waiting
      if (!bekleyen) return false
      sw.addEventListener('controllerchange', () => { if (!yenileniyor) { yenileniyor = true; pencere.location.reload() } })
      bekleyen.postMessage({tur: 'GEC'})
      return true
    }
    const haberVer = () => { if (kayit.waiting && sw.controller) guncellemeHazir?.(uygula) }
    kayit.addEventListener('updatefound', () => {
      const yeni = kayit.installing
      yeni?.addEventListener('statechange', () => { if (yeni.state === 'installed') haberVer() })
    })
    haberVer()
    return {durum: 'kayitli', kayit, uygula, denetle: () => kayit.update().catch(() => {})}
  } catch (hata) {
    return {durum: 'hata', hata}
  }
}
