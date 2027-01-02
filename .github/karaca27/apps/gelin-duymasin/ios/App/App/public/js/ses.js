// Kısa prosedürel Web Audio sesleri. Müzik yok. Titreşim js/titresim.js içindedir.
// Frekans, süre ve kazanç css/tokenlar.css içindedir.
import { sayi, sayilar, parcalar } from './tokenlar.js'

const MS = 1000 // tokenlar milisaniyedir, Web Audio saniye ister
const YARIM_TON = 12, OKTAV = 2
// Bitiş basamakları: yıldız sayısına göre. Sıfır yıldızın kendi sesi vardır.
const BITIS_BASAMAK = ['', '--ses-bitis-basamak-1', '--ses-bitis-basamak-2', '--ses-bitis-basamak-3']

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
  function cal(ad, kat = 1, gecikmeMs = 0) {
    const a = ac()
    if (!a) return
    const [ilk, son, sureMs, kazanc] = sayilar(ad), dalga = parcalar(ad).pop()
    const sure = sureMs / MS, sessiz = sayi('--ses-sessiz')
    const t = a.currentTime + gecikmeMs / MS, osc = a.createOscillator(), g = a.createGain()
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

  // Uygulama arka plana geçince ses durur. Sonraki ses bağlamı yeniden açar.
  function sus() {
    try { if (baglam && baglam.state === 'running') baglam.suspend().catch(() => {}) } catch {}
  }

  return {
    ayar,
    sus,
    tik: () => cal('--ses-tik'),
    cevir: () => cal('--ses-cevir'),
    ret: () => cal('--ses-ret'),
    // Zincirde her kişide nota bir basamak yükselir.
    nota: adim => {
      if (!ayar.acik) return
      const basamak = sayilar('--ses-nota-basamak'), k = Math.min(adim, sayi('--ses-nota-en-cok'))
      cal('--ses-nota', OKTAV ** (Math.floor(k / basamak.length) + basamak[k % basamak.length] / YARIM_TON))
    },
    gelin: () => cal('--ses-gelin'),
    // Bitiş: yıldız sayısı kadar kademe. Çok yıldız daha uzun ve daha tiz biter.
    bitis: yildiz => {
      if (!ayar.acik) return
      const ad = BITIS_BASAMAK[yildiz]
      if (!ad) return cal('--ses-bitis-0')
      const aralik = sayi('--ses-bitis-aralik')
      sayilar(ad).forEach((yarimTon, n) => cal('--ses-bitis', OKTAV ** (yarimTon / YARIM_TON), n * aralik))
    }
  }
}
