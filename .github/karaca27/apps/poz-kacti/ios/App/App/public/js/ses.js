// Prosedürel ses (Web Audio) ve titreşim. Ses dosyası yoktur. İkisi bağımsız açılıp kapanır.
// Ses ve titreşim yalnız pekiştirir. Aynı bilgi ekranda şekil ve metinle de verilir.
// Frekans, süre, kazanç ve titreşim desenleri js/tokenlar.js içindedir.
import { T } from './tokenlar.js'

const S = T.ses

/**
 * kopru: kabuğun platform nesnesi. Yerel pakette titreşim Capacitor Haptics ile verilir.
 * Köprü yoksa ya da tarayıcıdaysa navigator.vibrate deseni kullanılır.
 */
export function duyuOlustur(ayar, kopru = null) {
  let baglam = null
  // Ses istekleri. Yalnız ses açıkken artar. Test ve hata ayıklama içindir.
  const istek = { cekim: 0, ritim: 0 }

  function ac() {
    if (!ayar.ses) return null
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

  function ton(frekans, sure, { tur = 'sine', kazanc = S.kazanc, gecikme = 0, bitis = frekans } = {}) {
    const a = ac()
    if (!a) return
    const t = a.currentTime + gecikme
    const o = a.createOscillator()
    const g = a.createGain()
    o.type = tur
    o.frequency.setValueAtTime(frekans, t)
    if (bitis !== frekans) o.frequency.exponentialRampToValueAtTime(Math.max(S.enAzFrekans, bitis), t + sure)
    g.gain.setValueAtTime(S.sessiz, t)
    g.gain.exponentialRampToValueAtTime(kazanc, t + S.atak)
    g.gain.exponentialRampToValueAtTime(S.sessiz, t + sure)
    o.connect(g).connect(a.destination)
    o.start(t)
    o.stop(t + sure + S.kuyruk)
  }

  // Deklanşör: iki kısa gürültü patlaması (perde açılır, kapanır)
  function deklansor() {
    const a = ac()
    if (!a) return
    const p = S.patlama
    for (const [gecikme, merkez] of p.dizi) {
      const uz = Math.floor(a.sampleRate * p.sure)
      const tampon = a.createBuffer(1, uz, a.sampleRate)
      const veri = tampon.getChannelData(0)
      for (let i = 0; i < uz; i++) veri[i] = (Math.random() * 2 - 1) * (1 - i / uz) ** p.sonum
      const kaynak = a.createBufferSource()
      kaynak.buffer = tampon
      const suzgec = a.createBiquadFilter()
      suzgec.type = 'bandpass'
      suzgec.frequency.value = merkez
      suzgec.Q.value = p.q
      const g = a.createGain()
      g.gain.value = p.kazanc
      kaynak.connect(suzgec).connect(g).connect(a.destination)
      kaynak.start(a.currentTime + gecikme)
    }
  }

  const tarayiciTitresimi = typeof navigator.vibrate === 'function'
  function titret(desen, tur) {
    if (!ayar.titresim) return
    // Yerel pakette kademe, sistemin dokunsal türüyle verilir. Hata olursa köprü tarayıcı yedeğini dener.
    if (kopru && kopru.yerel) {
      kopru.titret(tur)
      return
    }
    if (!tarayiciTitresimi) return
    try {
      navigator.vibrate(desen)
    } catch {}
  }

  return {
    titresimVar: tarayiciTitresimi || Boolean(kopru && kopru.yerel),
    uyandir: ac,
    olcum: () => ({ ...istek }),
    /**
     * Çekim anı. sira 0, 1, 2 ya da 3 (martı). kademe 0 kaçtı, 1 kıl payı, 2 net, 3 çok net.
     * Kademe perdeyle ve titreşim deseniyle ayrışır. Aynı bilgi ekranda metin ve şekille de verilir.
     */
    cekim(sira, kademe) {
      if (ayar.ses) istek.cekim++
      deklansor()
      if (kademe > 0) {
        const k = S.kademe[Math.min(S.kademe.length, kademe) - 1]
        const nota = S.notalar[Math.min(S.notalar.length - 1, sira)]
        ton(nota * k.kat, k.sure, { tur: k.tur, gecikme: S.gecerli.gecikme })
        if (k.ekKat > 0) ton(nota * k.ekKat, S.gecerli.sure, { tur: S.gecerli.tur, gecikme: S.gecerli.gecikme + k.ekGecikme })
        titret(T.titresim.kademe[Math.min(T.titresim.kademe.length, kademe) - 1], T.titresim.yerel.kademe[Math.min(T.titresim.yerel.kademe.length, kademe) - 1])
      } else {
        const m = S.kacti
        ton(m.frekans, m.sure, { tur: m.tur, kazanc: m.kazanc, gecikme: m.gecikme, bitis: m.bitis })
        titret(T.titresim.kacti, T.titresim.yerel.kacti)
      }
    },
    /** Sıçrayışın başladığı an: kısa ve kısık vuruş. Ses kapalıysa çalmaz. Titreşim yoktur. */
    ritim(sira) {
      if (!ayar.ses) return
      istek.ritim++
      const m = S.ritim
      ton(m.frekanslar[Math.min(m.frekanslar.length - 1, sira)], m.sure, { tur: m.tur, kazanc: m.kazanc })
    },
    tam() {
      const m = S.tam
      S.notalar.slice(0, m.adet).forEach((n, i) => ton(n * m.kat, m.sure, { gecikme: m.gecikme + i * m.ara, kazanc: m.kazanc }))
      titret(T.titresim.tam, T.titresim.yerel.tam)
    },
    baski() {
      const m = S.baski
      ton(m.frekans, m.sure, { tur: m.tur, kazanc: m.kazanc, bitis: m.bitis })
    },
    dene() {
      const m = S.dene
      ton(m.frekans, m.sure, { tur: m.tur })
      titret(T.titresim.dene, T.titresim.yerel.dene)
    },
  }
}
