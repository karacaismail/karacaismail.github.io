// Kısa prosedürel Web Audio sesleri ve titreşim. Müzik yok.
// Frekans, süre, kazanç ve titreşim deseni css/tokenlar.css içindedir.
import { sayi, sayilar, parcalar } from './tokenlar.js'

const MS = 1000 // tokenlar milisaniyedir, Web Audio saniye ister
const YARIM_TON = 12, OKTAV = 2

export function sesMotoru(acik = true) {
  let baglam = null
  const ayar = { acik }

  function ac() {
    if (!ayar.acik) return null
    const Tur = window.AudioContext || window.webkitAudioContext
    if (!Tur) return null
    try {
      if (!baglam) baglam = new Tur()
      if (baglam.state === 'suspended') baglam.resume().catch(() => {})
    } catch {
      return null
    }
    return baglam
  }

  // Token sırası: başlangıç frekansı, bitiş frekansı, süre, kazanç, dalga.
  function cal(ad, kat = 1) {
    const a = ac()
    if (!a) return
    const [ilk, son, sureMs, kazanc] = sayilar(ad), dalga = parcalar(ad).pop()
    const sure = sureMs / MS, sessiz = sayi('--ses-sessiz')
    const t = a.currentTime, osc = a.createOscillator(), g = a.createGain()
    osc.type = dalga
    osc.frequency.setValueAtTime(ilk * kat, t)
    if (son !== ilk) osc.frequency.exponentialRampToValueAtTime(Math.max(sayi('--ses-frekans-en-az'), son * kat), t + sure)
    g.gain.setValueAtTime(sessiz, t)
    g.gain.exponentialRampToValueAtTime(kazanc, t + sayi('--ses-atak') / MS)
    g.gain.exponentialRampToValueAtTime(sessiz, t + sure)
    osc.connect(g)
    g.connect(a.destination)
    osc.start(t)
    osc.stop(t + sure + sayi('--ses-kuyruk') / MS)
  }

  function titret(ad) {
    if (typeof navigator.vibrate !== 'function') return
    try { navigator.vibrate(sayilar(ad)) } catch {}
  }

  return {
    ayar,
    tik: () => cal('--ses-tik'),
    cevir: () => { cal('--ses-cevir'); titret('--titresim-cevir') },
    ret: () => { cal('--ses-ret'); titret('--titresim-ret') },
    // Zincirde her kişide nota bir basamak yükselir.
    nota: adim => {
      const basamak = sayilar('--ses-nota-basamak'), k = Math.min(adim, sayi('--ses-nota-en-cok'))
      cal('--ses-nota', OKTAV ** (Math.floor(k / basamak.length) + basamak[k % basamak.length] / YARIM_TON))
    },
    gelin: () => { cal('--ses-gelin'); titret('--titresim-gelin') },
    bitti: () => { cal('--ses-bitti'); titret('--titresim-bitti') }
  }
}
