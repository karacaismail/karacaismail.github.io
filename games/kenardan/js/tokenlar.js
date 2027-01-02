// Kenardan: JS tarafındaki tek token modülü.
//
// İki işi vardır:
//   1. css/tokenlar.css içindeki değerleri okur: renk (R, saydam), süre (sure), eğri (egri).
//   2. CSS'in bilmediği değerleri T nesnesinde tutar: ses, titreşim, giriş eşiği ve Canvas ölçüleri.
// Başka hiçbir JS dosyası tasarım değeri yazmaz. test/token.test.mjs bunu her koşuda denetler.
//
// Burada olmayanlar:
//   - Oyun kuralı sayıları. Bunlar kural/ dizinindedir.
//   - Taş siluetlerinin şekil verisi. js/cizim.js içinde "cizim-verisi" bölgelerinde durur.
// Birimler: süre ms (ses grubunda saniye, Web Audio böyle ister), uzunluk CSS pikseli ya da hücre oranı.

const dondur = (x) => {
  if (x && typeof x === 'object') Object.values(x).forEach(dondur)
  return Object.freeze(x)
}

export const T = dondur({
  gelisim: { tas: 70, centik: 10 },
  // Prosedürel ses. Süreler saniye, frekanslar Hz. Tek dizi: beş sesli sol dizisi, iki oktav.
  ses: {
    ana: 0.55,
    sessiz: 0.0001,
    atak: 0.004,
    kuyruk: 0.03,
    gurultuBoy: 0.4,
    dizi: [392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51],
    // Kuru tahta tık: dar bantlı gürültü ve kısa gövde tonu.
    tik: { frekans: 1900, q: 3, sure: 0.04, kazanc: 0.5, govde: 240, govdeBitis: 170, govdeSure: 0.07, govdeKazanc: 0.3 },
    bos: { frekans: 900, q: 2, sure: 0.05, kazanc: 0.4, govde: 130, govdeBitis: 95, govdeSure: 0.1, govdeKazanc: 0.34 },
    ret: { frekans: 420, q: 1.2, sure: 0.05, kazanc: 0.28, govde: 90, govdeBitis: 70, govdeSure: 0.08, govdeKazanc: 0.22 },
    // Kalimba: temel ton ve çabuk sönen üst ses.
    kalimba: { sure: 0.6, kazanc: 0.3, ustOran: 3.01, ustKazanc: 0.12, ustSure: 0.09, enCokAdim: 9, adimBasi: 2 },
    // Kayma: süzülmüş gürültü, yöne göre sağa sola kayar.
    kayma: { frekans: 700, bitis: 2100, q: 0.8, kazanc: 0.13, yay: 0.75 },
    varis: { frekans: 130, bitis: 62, sure: 0.13, kazanc: 0.5 },
    ortak: { adimlar: [4, 7], ara: 0.09 },
    gecti: { adimlar: [2, 4], ara: 0.13 },
    temiz: { adimlar: [2, 4, 5, 7], ara: 0.11 },
    usta: { adimlar: [2, 4, 5, 7, 9], ara: 0.1 },
    olmadi: { adimlar: [3, 1], ara: 0.2 },
    sec: { adim: 5, kazanc: 0.12, sure: 0.12 },
    // Karar anları: hamle sesinden alçak, iki notalık işaret. Son fiske aynı notayı iki kez çalar, izin yükselir, usta çizgisi iner.
    an: { kazanc: 0.2, sonFiske: { adimlar: [6, 6], ara: 0.12 }, izin: { adimlar: [3, 5], ara: 0.1 }, ustaAsildi: { adimlar: [4, 2], ara: 0.14 } },
  },
  // Titreşim desenleri (ms): titre, dur, titre.
  titresim: { grup: [8], kayma: [15], ortak: [10], temiz: [10, 40, 10], sonFiske: [18, 60, 18], izin: [12, 40, 24], ustaAsildi: [26], olmadi: [30, 70, 30] },

  // Karar anında sayaç öbeği bu oranla büyür ve yerine döner. Süre --sure-an tokenıdır.
  an: { olcek: 1.14 },

  // Tuval keskinliği.
  tuval: { dprEnCok: 3 },
  // Giriş: sürükleme bu kadar CSS pikselden sonra önizleme açar.
  giris: { esik: 12 },
  // pay: satır boyu ölçümünde yuvarlama payı (px). Durum satırı bu kadar taşarsa iki satırı geçmiş sayılmaz.
  yerlesim: { pay: 2 },
  // Yardımların açıldığı başarısız deneme sayıları ve deneme başına geri alma hakkı.
  yardim: { geriAl: 3, hamleGoster: 2, gec: 3, ogreticiBolum: 2 },

  // Tepsi. kenar ve golge CSS px, kalanı hücre oranı.
  tahta: { kenar: 12, kenarKose: 14, icKose: 6, enCokHucre: 92, enAzHucre: 44, cukur: 0.4, cukurKose: 0.32, golge: 3, centik: 5, centikKalinlik: 2, dikeyOran: 0.3 },
  // Taş. Oranlar hücre boyuna göredir, kalkma ve durtme CSS px.
  tas: { yaricap: 0.36, golge: 0.07, kalkma: 3, kalkmaOlcek: 1.07, durtme: 4, kontur: 2, ortakKontur: 2.5, dizilmeBas: 0.4 },
  // Önizleme, imleç ve fiske izi (CSS px).
  isaret: { ok: 9, okKalin: 13, imlec: 4, imlecPay: 5, iz: 5, izUc: 7, retKayma: 5 },
  // Ufalanan taşın parçacıkları. Hız hücre boyu / saniye.
  parcacik: { adet: 7, hiz: 2.6, hizSacilma: 1.8, cekim: 6, boy: 0.085, boySacilma: 0.06, enCok: 260 },
  sarsinti: { genlik: 2.5, olmadiGenlik: 4 },
  dalga: { bas: 0.3, son: 1.5, kalinlik: 3 },
  // Öğretici parmak ve hamle gösterme. Oranlar hücre boyuna göredir.
  gosterge: { parmak: 0.3, halka: 0.42, yol: 2.2, bas: 0.08, son: 0.8, izKalin: 0.16, okBoy: 0.28 },
  // Saydamlıklar (0 ile 1 arası).
  alfa: {
    serit: 0.09,
    seritGecersiz: 0.05,
    seritRet: 0.2,
    golge: 0.26,
    isik: 0.16,
    parilti: 0.5,
    sir: 0.14,
    soluk: 0.42,
    eskiYer: 0.14,
    olmadi: 0.45,
    hayalet: 0.7,
    iz: 0.8,
    dalga: 0.7,
    parcacik: 0.95,
    gosterge: 0.78,
    gostergeIz: 0.28,
    secili: 0.2,
    kenarCentik: 0.35,
    kazikCivi: 0.4,
  },
})

// --- CSS tokenlarını okuma ---------------------------------------------------------
const onbellek = new Map()
let stil = null

/** Ham token değeri. Ad tam yazılır: '--egri' gibi. */
export function token(ad) {
  if (!onbellek.has(ad)) {
    if (!stil) stil = getComputedStyle(document.documentElement)
    onbellek.set(ad, stil.getPropertyValue(ad).trim())
  }
  return onbellek.get(ad)
}

/** Canvas rengi: R.tepsi, R['tas-1'] gibi. css/tokenlar.css içindeki --c-* tokenlarını okur. */
export const R = new Proxy(
  {},
  {
    get(_, ad) {
      return token('--c-' + String(ad))
    },
  }
)

/** Token rengini verilen saydamlıkla döndürür. */
export function saydam(ad, alfa) {
  const anahtar = ad + '/' + alfa
  if (!onbellek.has(anahtar)) {
    const h = R[ad].replace('#', '')
    const n = parseInt(h.length === 3 ? [...h].map((x) => x + x).join('') : h.slice(0, 6), 16)
    onbellek.set(anahtar, `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alfa})`)
  }
  return onbellek.get(anahtar)
}

/** Süre tokenı (ms). Canvas hareketleri de aynı merkezi süreleri kullanır. */
export function sure(ad) {
  const ham = token('--sure-' + ad)
  return ham.endsWith('ms') ? parseFloat(ham) : parseFloat(ham) * 1000
}

let egriNokta = null
/** --egri tokenındaki cubic-bezier eğrisi. u ve sonuç 0 ile 1 arasındadır. */
export function egri(u) {
  if (!egriNokta) {
    const sayilar = token('--egri').match(/-?\d*\.?\d+/g)
    egriNokta = sayilar && sayilar.length === 4 ? sayilar.map(Number) : [0, 0, 1, 1]
  }
  if (u <= 0) return 0
  if (u >= 1) return 1
  const [x1, y1, x2, y2] = egriNokta
  const bez = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3
  let alt = 0
  let ust = 1
  let t = u
  for (let i = 0; i < 20; i++) {
    const x = bez(x1, x2, t)
    if (Math.abs(x - u) < 0.0005) break
    if (x < u) alt = t
    else ust = t
    t = (alt + ust) / 2
  }
  return bez(y1, y2, t)
}
