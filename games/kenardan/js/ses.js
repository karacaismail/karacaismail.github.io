// Kenardan: prosedürel Web Audio ve titreşim. Ses dosyası yoktur. Müzik döngüsü yoktur.
// Ahşap ve kalimba ailesi, beş sesli tek dizi. Bütün sayılar js/tokenlar.js içindeki T.ses ve T.titresim gruplarından gelir.
import { T } from './tokenlar.js'

const S = T.ses
let baglam = null
let cikis = null
let gurultu = null
let acik = true
let titresimAcik = true

function hazirla() {
  if (baglam) return baglam
  const Tur = window.AudioContext || window.webkitAudioContext
  if (!Tur) return null
  try {
    baglam = new Tur()
    cikis = baglam.createGain()
    cikis.gain.value = S.ana
    cikis.connect(baglam.destination)
    const boy = Math.floor(baglam.sampleRate * S.gurultuBoy)
    gurultu = baglam.createBuffer(1, boy, baglam.sampleRate)
    const veri = gurultu.getChannelData(0)
    // Gürültü yalnız sestir, oyun kuralına girmez. Kural modülü kendi tohumlu üretecini kullanır.
    for (let i = 0; i < boy; i++) veri[i] = Math.random() * 2 - 1
  } catch {
    baglam = null
  }
  return baglam
}

/** İlk kullanıcı hareketinde çağrılır. Tarayıcı sesi ancak o zaman açar. */
export function uyandir() {
  if (!acik) return
  const b = hazirla()
  if (b && b.state === 'suspended') b.resume().catch(() => {})
}

export function sesAyarla(deger) {
  acik = deger
  if (!acik && baglam && baglam.state === 'running') baglam.suspend().catch(() => {})
}
export function titresimAyarla(deger) {
  titresimAcik = deger
}

// Titreşim iki yoldan geçer. Önce yerel köprü denenir (Capacitor Haptics, mobil pakette). iOS'ta tarayıcı titreşimi yoktur, köprü gerekir.
// Köprü yoksa tarayıcının navigator.vibrate işlevi kullanılır. İkisi de yoksa hiçbir şey olmaz ve hata çıkmaz.
function kopru() {
  try {
    const c = window.Capacitor
    const h = c && c.Plugins && c.Plugins.Haptics
    if (h && typeof h.vibrate === 'function') return h
    // Eklenti nesnesi kurulmamışsa köprünün kendisi kullanılır (derleme adımı olmayan paket).
    if (c && typeof c.isNativePlatform === 'function' && c.isNativePlatform() && typeof c.nativePromise === 'function') return { vibrate: (secenek) => c.nativePromise('Haptics', 'vibrate', secenek) }
    return null
  } catch {
    return null
  }
}
const tarayiciTitresimi = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
export const titresimYolu = () => (kopru() ? 'kopru' : tarayiciTitresimi() ? 'tarayici' : 'yok')
export const titresimDestegi = () => titresimYolu() !== 'yok'
// Son titreşim isteği. Test kancası okur.
let sonTitresim = null
export const titresimKaydi = () => sonTitresim

/** Sekme gizlenince ses durur, dönünce sürer. */
export function sesDuraklat(durdu) {
  if (!baglam) return
  if (durdu && baglam.state === 'running') baglam.suspend().catch(() => {})
  else if (!durdu && acik && baglam.state === 'suspended') baglam.resume().catch(() => {})
}

function zarf(kazanc, bas, tepe, sure) {
  kazanc.gain.setValueAtTime(S.sessiz, bas)
  kazanc.gain.exponentialRampToValueAtTime(tepe, bas + S.atak)
  kazanc.gain.exponentialRampToValueAtTime(S.sessiz, bas + sure)
}

function ton(frekans, bitis, sure, tepe, bas, hedef) {
  const o = baglam.createOscillator()
  const k = baglam.createGain()
  o.frequency.setValueAtTime(frekans, bas)
  if (bitis !== frekans) o.frequency.exponentialRampToValueAtTime(bitis, bas + sure)
  zarf(k, bas, tepe, sure)
  o.connect(k).connect(hedef || cikis)
  o.start(bas)
  o.stop(bas + sure + S.kuyruk)
}

function hisirti(frekans, bitis, q, sure, tepe, bas, yay) {
  const kaynak = baglam.createBufferSource()
  kaynak.buffer = gurultu
  kaynak.loop = true
  const suzgec = baglam.createBiquadFilter()
  suzgec.type = 'bandpass'
  suzgec.Q.value = q
  suzgec.frequency.setValueAtTime(frekans, bas)
  if (bitis !== frekans) suzgec.frequency.exponentialRampToValueAtTime(bitis, bas + sure)
  const k = baglam.createGain()
  zarf(k, bas, tepe, sure)
  let son = k
  if (yay && baglam.createStereoPanner) {
    const p = baglam.createStereoPanner()
    p.pan.setValueAtTime(-yay, bas)
    p.pan.linearRampToValueAtTime(yay, bas + sure)
    k.connect(p)
    son = p
  }
  kaynak.connect(suzgec).connect(k)
  son.connect(cikis)
  kaynak.start(bas)
  kaynak.stop(bas + sure + S.kuyruk)
}

// Ses kapalıysa ya da tarayıcı sesi açmadıysa hiçbir şey çalmaz. Oyun sessiz de tam oynanır.
function cal(gecikmeMs, is) {
  if (!acik || !hazirla() || baglam.state !== 'running') return
  try {
    is(baglam.currentTime + gecikmeMs / 1000)
  } catch {
    /* ses hatası oyunu durdurmaz */
  }
}

function tikCal(t, bas) {
  hisirti(t.frekans, t.frekans, t.q, t.sure, t.kazanc, bas, 0)
  ton(t.govde, t.govdeBitis, t.govdeSure, t.govdeKazanc, bas)
}

function nota(adim, bas, kazanc = S.kalimba.kazanc, sure = S.kalimba.sure) {
  const f = S.dizi[Math.max(0, Math.min(S.dizi.length - 1, adim))]
  ton(f, f, sure, kazanc, bas)
  ton(f * S.kalimba.ustOran, f * S.kalimba.ustOran, S.kalimba.ustSure, S.kalimba.ustKazanc, bas)
}

const dizi = (tarif, gecikmeMs, kazanc) => cal(gecikmeMs, (bas) => tarif.adimlar.forEach((a, i) => nota(a, bas + i * tarif.ara, kazanc)))

export const ses = {
  fiske: (gecikmeMs = 0) => cal(gecikmeMs, (bas) => tikCal(S.tik, bas)),
  bos: (gecikmeMs = 0) => cal(gecikmeMs, (bas) => tikCal(S.bos, bas)),
  ret: () => cal(0, (bas) => tikCal(S.ret, bas)),
  sec: () => cal(0, (bas) => nota(S.sec.adim, bas, S.sec.kazanc, S.sec.sure)),
  /** Grup büyüdükçe nota tizleşir. */
  grup: (boy, gecikmeMs) => cal(gecikmeMs, (bas) => nota(Math.min(S.kalimba.enCokAdim, Math.max(0, boy - S.kalimba.adimBasi)), bas)),
  /** yatay: -1 sola, 1 sağa, 0 dikey. Hışırtı o yöne kayar, varışta tok vuruş gelir. */
  kayma: (yatay, gecikmeMs, sureMs) =>
    cal(gecikmeMs, (bas) => {
      const sn = sureMs / 1000
      hisirti(S.kayma.frekans, S.kayma.bitis, S.kayma.q, sn, S.kayma.kazanc, bas, yatay * S.kayma.yay)
      ton(S.varis.frekans, S.varis.bitis, S.varis.sure, S.varis.kazanc, bas + sn)
    }),
  ortak: (gecikmeMs) => dizi(S.ortak, gecikmeMs),
  gecti: (gecikmeMs) => dizi(S.gecti, gecikmeMs),
  temiz: (gecikmeMs) => dizi(S.temiz, gecikmeMs),
  usta: (gecikmeMs) => dizi(S.usta, gecikmeMs),
  olmadi: (gecikmeMs) => dizi(S.olmadi, gecikmeMs),
  /** Karar anı: kısa ve alçak kalimba işareti. tarif T.ses.an içinden gelir. */
  an: (tarif, gecikmeMs) => dizi(tarif, gecikmeMs, S.an.kazanc),
}

/** desen: titre, dur, titre (ms). Dönen değer kullanılan yoldur: 'kopru', 'tarayici' ya da 'yok'. */
export function titret(desen) {
  if (!titresimAcik) return 'yok'
  const yol = titresimYolu()
  sonTitresim = { yol, desen: [...desen] }
  try {
    if (yol === 'kopru') {
      // Köprü tek süre alır. Desenin titreşen parçaları sırayla yollanır.
      const k = kopru()
      let an = 0
      desen.forEach((sure, i) => {
        const titrer = i % 2 === 0
        if (titrer && an === 0) Promise.resolve(k.vibrate({ duration: sure })).catch(() => {})
        else if (titrer) setTimeout(() => Promise.resolve(k.vibrate({ duration: sure })).catch(() => {}), an)
        an += sure
      })
    } else if (yol === 'tarayici') navigator.vibrate(desen)
  } catch {
    /* titreşim hatası oyunu durdurmaz */
  }
  return yol
}
