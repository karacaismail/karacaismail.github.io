// Kor Sekmesi sesi. Prosedürel Web Audio. Ses dosyası yoktur.
// Bütün frekans, süre ve yükseklik değerleri js/tokenlar.js içindeki T.ses grubundadır.
import { T } from './tokenlar.js'

import { platformKur } from '../kabuk/platform.mjs'
export const platform = platformKur()

const A = T.ses
let baglam = null
let cikis = null
let gurultuTamponu = null
let acik = true
const sonCalis = new Map()

function hazirla() {
  if (baglam) return baglam
  const Tur = window.AudioContext || window.webkitAudioContext
  if (!Tur) return null
  baglam = new Tur()
  cikis = baglam.createGain()
  cikis.gain.value = A.ana
  const sikistirici = baglam.createDynamicsCompressor()
  cikis.connect(sikistirici)
  sikistirici.connect(baglam.destination)
  const boy = Math.floor(baglam.sampleRate * A.gurultuSure)
  gurultuTamponu = baglam.createBuffer(1, boy, baglam.sampleRate)
  const veri = gurultuTamponu.getChannelData(0)
  for (let n = 0; n < boy; n++) veri[n] = Math.random() * 2 - 1
  return baglam
}

function zarf(dugum, bas, sure, kazanc) {
  dugum.gain.setValueAtTime(A.sessiz, bas)
  dugum.gain.exponentialRampToValueAtTime(kazanc, bas + A.atak)
  dugum.gain.exponentialRampToValueAtTime(A.sessiz, bas + sure)
}

function sesCikar(s, k) {
  const bas = baglam.currentTime + (s.gecikme || 0)
  const kazanc = baglam.createGain()
  zarf(kazanc, bas, s.sure, s.kazanc)
  kazanc.connect(cikis)
  let f = s.f
  if (s.gam != null) f = A.gam[Math.min(A.gam.length - 1, Math.max(0, s.gam + k))] * (s.kat || 1)
  if (s.gurultu) {
    const kaynak = baglam.createBufferSource()
    kaynak.buffer = gurultuTamponu
    const suzgec = baglam.createBiquadFilter()
    suzgec.type = 'bandpass'
    suzgec.Q.value = s.q
    suzgec.frequency.setValueAtTime(f, bas)
    if (s.f2) suzgec.frequency.exponentialRampToValueAtTime(s.f2, bas + s.sure)
    kaynak.connect(suzgec)
    suzgec.connect(kazanc)
    kaynak.start(bas)
    kaynak.stop(bas + s.sure + A.kuyruk)
  } else {
    const osilator = baglam.createOscillator()
    osilator.type = s.tur
    osilator.frequency.setValueAtTime(f, bas)
    if (s.f2) osilator.frequency.exponentialRampToValueAtTime(s.f2, bas + s.sure)
    osilator.connect(kazanc)
    osilator.start(bas)
    osilator.stop(bas + s.sure + A.kuyruk)
  }
}

export const ses = {
  ayarla(deger) {
    acik = deger
  },
  /** Tarayıcı sesi ilk kullanıcı hareketinden sonra açar. */
  uyandir() {
    if (!acik) return
    try {
      const b = hazirla()
      if (b && b.state === 'suspended') b.resume()
    } catch {
      baglam = null
    }
  },
  /** ad: T.ses.tarif içindeki tarif. k: gam içinde kaydırma (sekme numarası, zincir sırası). */
  cal(ad, k = 0) {
    if (!acik || !baglam || baglam.state !== 'running') return
    const tarif = A.tarif[ad]
    if (!tarif) return
    const simdi = baglam.currentTime
    const anahtar = ad + k
    if (simdi - (sonCalis.get(anahtar) ?? -1) < A.enAzAra) return
    sonCalis.set(anahtar, simdi)
    try {
      for (const s of tarif) sesCikar(s, k)
    } catch {
      // Ses çıkmazsa oyun sürer.
    }
  },
  durum: () => (baglam ? baglam.state : 'yok'),
}

/** desen: T.titresim içindeki bir desen. Desteklemeyen cihazda sessizce geçer. */
export function titret(desen, izin) {
  if (!izin) return
  if (platform.yerel) {
    const t = T.titresim
    return platform.titret(desen === t.duvar ? 'basari' : desen === t.kacti ? 'uyari' : desen === t.kor ? 'agir' : 'hafif')
  }
  if (typeof navigator.vibrate !== 'function') return
  try {
    navigator.vibrate(desen)
  } catch {
    // Titreşim yoksa oyun sürer.
  }
}
