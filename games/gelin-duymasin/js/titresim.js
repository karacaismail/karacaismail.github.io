// Titreşim tek kapıdan geçer. Desenler css/tokenlar.css içindedir: titre, dur, titre.
// Sıra: Capacitor Haptics eklentisi (iOS ve Android paketi), sonra navigator.vibrate (Android tarayıcı).
// Pakette eklenti nesnesi yoksa yerel köprü doğrudan çağrılır (kabuk/platform.mjs ile aynı yol).
// İkisi de yoksa sessizce geçer. Tarayıcıda hata vermez.
import { sayilar } from './tokenlar.js'

export function titresimMotoru(acik = true) {
  const ayar = { acik }
  const yerel = () => {
    const c = globalThis.Capacitor, h = c?.Plugins?.Haptics
    if (h && typeof h.vibrate === 'function') return h
    const kopru = c && typeof c.isNativePlatform === 'function' && c.isNativePlatform() && typeof c.nativePromise === 'function'
    return kopru ? { vibrate: secenek => c.nativePromise('Haptics', 'vibrate', secenek) } : null
  }

  // Dönen değer: 'yerel', 'web' ya da '' (titreşim yok).
  function titret(ad) {
    if (!ayar.acik) return ''
    const desen = sayilar(ad)
    if (!desen.length) return ''
    try {
      const h = yerel()
      if (h) {
        // Eklenti tek süre alır. Desenin titreşen dilimleri sırayla gönderilir.
        const vur = sure => { try { Promise.resolve(h.vibrate({ duration: sure })).catch(() => {}) } catch {} }
        let an = 0
        desen.forEach((sure, n) => {
          if (n % 2 === 0) { if (an === 0) vur(sure); else setTimeout(vur, an, sure) }
          an += sure
        })
        return 'yerel'
      }
      if (typeof navigator.vibrate === 'function') { navigator.vibrate(desen); return 'web' }
    } catch {}
    return ''
  }

  return { ayar, titret, yerelMi: () => !!yerel() }
}
