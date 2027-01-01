// Yarım Duvar sesi ve titreşimi. Ses prosedüreldir: dosya yoktur, Web Audio ile üretilir.
// Bütün frekans, süre ve desenler js/tokenlar.js içindedir. Ses ve titreşim ayrı ayrı kapatılabilir.
import { T } from './tokenlar.js'

const S = T.ses

let baglam = null
let ana = null
let sesAcik = true
let titresimAcik = true
let orme = null
let sonSekme = 0

export function ayarla({ ses, titresim }) {
  sesAcik = !!ses
  titresimAcik = !!titresim
  if (!sesAcik) ormeDur()
}

export const titresimVar = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'

/** Ses bağlamı ilk kullanıcı hareketinde kurulur. Tarayıcı bunu ister. */
export function uyandir() {
  if (!sesAcik) return
  try {
    if (!baglam) {
      const Tur = window.AudioContext || window.webkitAudioContext
      if (!Tur) return
      baglam = new Tur()
      ana = baglam.createGain()
      ana.gain.value = S.anaKazanc
      ana.connect(baglam.destination)
    }
    if (baglam.state === 'suspended') baglam.resume()
  } catch {
    baglam = null
  }
}

function ton(frekans, sure, { tur = 'sine', kazanc = S.kazanc, bitis = 0, gecikme = 0 } = {}) {
  if (!sesAcik || !baglam) return
  try {
    const t = baglam.currentTime + gecikme
    const o = baglam.createOscillator()
    const g = baglam.createGain()
    o.type = tur
    o.frequency.setValueAtTime(frekans, t)
    if (bitis) o.frequency.exponentialRampToValueAtTime(bitis, t + sure)
    g.gain.setValueAtTime(S.sessiz, t)
    g.gain.exponentialRampToValueAtTime(kazanc, t + S.atak)
    g.gain.exponentialRampToValueAtTime(S.sessiz, t + sure)
    o.connect(g)
    g.connect(ana)
    o.start(t)
    o.stop(t + sure + S.kuyruk)
  } catch {
    /* ses çalınamadıysa oyun sürer */
  }
}

function gurultu(sure, { kazanc = S.kazanc, merkez = S.gurultuMerkez, gecikme = 0 } = {}) {
  if (!sesAcik || !baglam) return
  try {
    const t = baglam.currentTime + gecikme
    const n = Math.max(1, Math.floor(baglam.sampleRate * sure))
    const tampon = baglam.createBuffer(1, n, baglam.sampleRate)
    const veri = tampon.getChannelData(0)
    for (let i = 0; i < n; i++) veri[i] = (Math.random() * 2 - 1) * (1 - i / n)
    const k = baglam.createBufferSource()
    k.buffer = tampon
    const f = baglam.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = merkez
    const g = baglam.createGain()
    g.gain.value = kazanc
    k.connect(f)
    f.connect(g)
    g.connect(ana)
    k.start(t)
  } catch {
    /* ses çalınamadıysa oyun sürer */
  }
}

const dizi = (notalar, { sure, ara, tur, kazanc }) => notalar.forEach((f, i) => ton(f, sure, { tur, kazanc, gecikme: i * ara }))

/** Tutarken süren örme sesi. oran: duvarın ne kadarının örüldüğü (0 ile 1). */
export function ormeSur(oran, tehlike) {
  if (!sesAcik || !baglam) return
  try {
    if (!orme) {
      const o = baglam.createOscillator()
      const g = baglam.createGain()
      o.type = S.orme.tur
      g.gain.value = S.sessiz
      o.connect(g)
      g.connect(ana)
      o.start()
      orme = { o, g }
    }
    const t = baglam.currentTime
    const hedef = (tehlike ? S.orme.tehlike : S.orme.taban) + oran * S.orme.aralik
    orme.o.frequency.setTargetAtTime(hedef, t, S.orme.yumusama)
    orme.g.gain.setTargetAtTime(tehlike ? S.orme.tehlikeKazanc : S.orme.kazanc, t, S.orme.yumusama)
  } catch {
    orme = null
  }
}

export function ormeDur() {
  if (!orme) return
  try {
    const t = baglam.currentTime
    orme.g.gain.setTargetAtTime(S.sessiz, t, S.orme.yumusama)
    orme.o.stop(t + S.orme.kapanma)
  } catch {
    /* zaten durmuş */
  }
  orme = null
}

/** desen: js/tokenlar.js içindeki T.titresim desenlerinden biri. */
export function titret(desen) {
  if (!titresimAcik || !titresimVar()) return
  try {
    navigator.vibrate(desen)
  } catch {
    /* titreşim yoksa oyun sürer */
  }
}

export const cal = {
  bas: () => ton(S.bas.frekans, S.bas.sure, S.bas),
  nisan: () => ton(S.nisan.frekans, S.nisan.sure, S.nisan),
  yon: () => ton(S.yon.frekans, S.yon.sure, S.yon),
  gecersiz: () => ton(S.gecersiz.frekans, S.gecersiz.sure, S.gecersiz),
  iptal: () => ton(S.iptal.frekans, S.iptal.sure, S.iptal),
  dayandi: () => {
    ton(S.dayandi.frekans, S.dayandi.sure, S.dayandi)
    gurultu(S.dayandi.sure, S.dayandi.gurultu)
  },
  birakildi: () => gurultu(S.birakildi.sure, S.birakildi),
  sekme(cevik) {
    if (!baglam || baglam.currentTime - sonSekme < S.sekme.enAzAra) return
    sonSekme = baglam.currentTime
    ton(cevik ? S.sekme.cevik : S.sekme.agir, S.sekme.sure, S.sekme)
  },
  /** Kapanan alan büyüdükçe dizi uzar. */
  kapandi(yuzdeArtisi) {
    const adet = Math.min(S.kapandi.notalar.length, S.kapandi.enAz + Math.floor(yuzdeArtisi / S.kapandi.notaBasina))
    dizi(S.kapandi.notalar.slice(0, adet), S.kapandi)
  },
  yikildi: () => {
    gurultu(S.yikildi.sure, S.yikildi.gurultu)
    ton(S.yikildi.frekans, S.yikildi.sure, S.yikildi)
  },
  onarim: () => dizi(S.onarim.notalar, S.onarim),
  hedef: () => dizi(S.hedef.notalar, S.hedef),
  gecti: () => dizi(S.gecti.notalar, S.gecti),
  olmadi: () => dizi(S.olmadi.notalar, S.olmadi),
  dugme: () => ton(S.dugme.frekans, S.dugme.sure, S.dugme),
}
