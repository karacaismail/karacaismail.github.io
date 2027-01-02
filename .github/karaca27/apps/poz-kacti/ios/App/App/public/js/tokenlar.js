// Poz Kaçtı! JS tarafındaki tek token modülü.
//
// İki işi vardır:
//   1. css/tokenlar.css içindeki değerleri okur: renk (R, saydam), süre (sure), eğri (egri), uzunluk, yazı.
//   2. CSS'in bilmediği değerleri T nesnesinde tutar: ses, titreşim ve Canvas arayüz ölçüleri.
// Başka hiçbir JS dosyası tasarım değeri yazmaz. test/token.test.mjs bunu her koşuda denetler.
//
// Burada olmayanlar:
//   - Oyun kuralı sayıları. Bunlar kural/kural.mjs içindedir (SABITLER, MARTI, sahne verisi).
//   - İllüstrasyonun şekil verisi. js/cizim.js içinde "cizim-verisi" bölgelerinde durur.
// Birimler: süre ms (ses grubunda saniye, Web Audio böyle ister), uzunluk CSS pikseli ya da dünya birimi.

const dondur = (x) => {
  if (x && typeof x === 'object') Object.values(x).forEach(dondur)
  return Object.freeze(x)
}

export const T = dondur({
  // Prosedürel ses. Süreler saniye, frekanslar Hz.
  ses: {
    notalar: [523.25, 659.25, 783.99, 1046.5], // yükselen do, mi, sol, ince do
    kazanc: 0.11, // varsayılan ton yüksekliği
    sessiz: 0.0001, // zarfın başı ve sonu
    atak: 0.012,
    kuyruk: 0.02, // ton bittikten sonra osilatörün kapanma payı
    enAzFrekans: 30,
    // Deklanşör: iki kısa gürültü patlaması. dizi: [gecikme, süzgeç merkezi].
    patlama: { sure: 0.035, q: 1.1, kazanc: 0.32, sonum: 2, dizi: [[0, 2600], [0.055, 1500]] },
    gecerli: { sure: 0.22, tur: 'triangle', gecikme: 0.07 },
    // Geçerli çekimin kademesi perdeyle de duyulur. Sıra: kıl payı, net, çok net.
    // kat: notanın çarpanı. Kıl payı bir oktav pes ve kısadır. Çok net, üstüne bir oktav tiz ikinci nota alır.
    kademe: [
      { kat: 0.5, sure: 0.12, tur: 'sine', ekKat: 0, ekGecikme: 0 },
      { kat: 1, sure: 0.22, tur: 'triangle', ekKat: 0, ekGecikme: 0 },
      { kat: 1, sure: 0.22, tur: 'triangle', ekKat: 2, ekGecikme: 0.11 },
    ],
    // Sıçrayışın başladığı an: kısa ve kısık vuruş. Her sütunun perdesi ayrıdır (sol, la, si, martı re).
    ritim: { frekanslar: [196, 220, 246.94, 293.66], sure: 0.05, kazanc: 0.03, tur: 'sine' },
    kacti: { frekans: 196, bitis: 110, sure: 0.2, tur: 'sawtooth', kazanc: 0.06, gecikme: 0.07 },
    tam: { kat: 2, adet: 3, sure: 0.16, gecikme: 0.28, ara: 0.09, kazanc: 0.07 }, // üç nota, bir oktav üstte
    baski: { frekans: 150, bitis: 210, sure: 0.5, tur: 'sawtooth', kazanc: 0.035 },
    dene: { frekans: 660, sure: 0.09, tur: 'triangle' },
  },
  // Titreşim desenleri (ms): titre, dur, titre.
  // kademe sırası: kıl payı, net, çok net. Desen kademeye göre uzar.
  // yerel: Capacitor içinde aynı kademeler sistemin dokunsal türleriyle verilir (kabuk/platform.mjs).
  titresim: { kademe: [[8], [14], [14, 30, 22]], kacti: [30, 40, 30], tam: [16, 50, 16, 50, 28], dene: [10], yerel: { kademe: ['hafif', 'orta', 'agir'], kacti: 'uyari', tam: 'basari', dene: 'secim' } },
  // Oyunun yayın adresi. Yalnız yerel pakette, paylaşılan bağlantıyı kurmak için kullanılır. Oyun bu adrese istek göndermez.
  yayin: { adres: 'https://karacaismail.github.io/games/poz-kacti/' },

  // Albüm üç fotoğrafta kapanır. Kural modülü albümü bilmez, bu yüzden sayı burada durur.
  album: { boy: 3 },
  // Tuval keskinliği ve kaydırma ölçümündeki yuvarlama payı (CSS px).
  tuval: { dprEnCok: 3, tasmaPayi: 2 },

  // Canvas etiketleri (CSS px). Yazı boyutu --yazi-kucuk tokenından gelir.
  etiket: {
    dolgu: 9,
    ara: 4,
    dikeyDolgu: 12,
    kenarPayi: 2,
    koseKacti: 2, // kaçan poz köşeli etikettir
    kontur: 1.5,
    konturHedef: 3,
    simgeOran: 0.95, // simge alanı, yazı boyutuna oranla
    simgeMerkez: 0.4,
    yildizOran: 22, // yıldız şekli bu boydaki yazıya göre çizilmiştir
    carpiOran: 0.26,
    carpiKalinlik: 2.4,
    yaziKayma: 0.04,
    okPay: 12,
    okYarim: 7,
    okBosluk: 3,
    okUc: 11,
    yolBosluk: 3, // yol üstündeki süre etiketinin yola uzaklığı
    enGenisAnMs: 8880, // en geniş süre yazısı: "8,88 sn"
    // Kademe simgeleri, yazı boyutuna oranla. Çok net yıldız, net dolu daire, kıl payı içi boş halkadır.
    noktaOran: 0.3,
    halkaOran: 0.24,
    halkaKalinlik: 2.4,
  },
  // Sahnenin tuvale yerleşimi.
  yerlesim: {
    turSayisi: 5,
    bantPayi: 6,
    enAzOlcek: 0.05,
    ustBosluk: 100, // dünya birimi: artan yüksekliğin önce bu kadarı göğe gider
    ustPay: 0.55,
    buyutmeEnCok: 1.3,
    dortOran: 0.78, // martılı karede karakter ölçeği
    dortEnCok: 0.95,
  },
  // Saydamlıklar (0 ile 1 arası).
  alfa: {
    gunesHale: 0.28,
    bulut: 0.73,
    pencere: 0.58,
    suKoyu: 0.5,
    parilti: 0.6,
    pariltiTaban: 0.42,
    pariltiSalinim: 0.34,
    pariltiEnAz: 0.12,
    gunesYolu: 0.25,
    gunesYoluSalinim: 0.3,
    duman: 0.55,
    iskeleCizgi: 0.35,
    yanak: 0.69,
    golge: 0.36,
    golgeSepet: 0.35,
    hizIz: 0.81,
    hizIzGuclu: 0.94,
    hayalet: 0.5,
    etiket: 0.95,
    vizorDisi: 0.28,
    nabiz: 0.85,
    nabizAz: 0.7,
    okAz: 0.8,
    sutunCizgi: 0.3,
    gecerliSutun: 0.2,
    kacanSutun: 0.1,
    tarama: 0.3,
    bosSutun: 0.16,
    flas: 0.85,
    ipucu: 0.6,
    ipucuAz: 0.55,
    ipucuZemin: 0.92,
  },
  // Süs hareketlerinin temposu (ms): sinüs bu kadar sürede bir radyan ilerler. Az harekette hepsi durur.
  tempo: {
    gunes: 2600,
    bulut: 9000,
    kusGezi: 5200,
    kusDalga: 3100,
    kusKanat: 260,
    su: 650,
    gunesYolu: 420,
    gunesYoluKayma: 900,
    vapurDalga: 800,
    vapurYalpa: 1100,
    duman: 1800,
    vapurGezi: 4200,
    martiKanat: 110,
    martiKanatCanli: 90,
  },
  // Tarama çizgisi. kenarPayi dünya birimi, kalanı CSS px.
  cizgi: { kenarPayi: 6, isima: 14, isimaKalinlik: 10, kalinlik: 4, tutamak: 15, tutamakOran: 0.9, tutamakPay: 2, tutamakKose: 3, tutamakKontur: 2 },
  // Duran çizgideki nabız işareti. yukseklik dünya birimi, kalanı CSS px.
  nabiz: { yukseklik: 150, yaricap: 36, icYaricap: 10, kenarPayi: 4, halkalar: [0, 0.5], azTaban: 0.5, azAdim: 0.6, halkaKalinlik: 3.5, merkez: 13, merkezKontur: 2.5, olcuPayi: 2 },
  // Sütun ayırıcı ve kaçan sütunun taraması (dünya birimi).
  sutun: { cizgi: 2, taramaAralik: 26, taramaKalinlik: 2.5 },
  // Martının yolu ve poz alanı. Süreler ms, ölçüler dünya birimi.
  marti: {
    yolAdim: 100,
    yolKalinlik: 5,
    yolDesen: [2, 13],
    isaretSon: 2500,
    isaretAra: 500,
    isaretBoy: 9,
    isaretKalinlik: 3,
    etiketAra: 1000,
    alanDesen: [12, 10],
    alanKalinlik: 3,
    alanIc: 5,
    alanUst: 20,
    alanAlt: 120,
    kanatDonuk: 0.8,
    kanatDuran: 0.4,
    hayaletOlcek: 0.92,
  },
  // Vapurun duruşu (dünya birimi) ve bir kez görünen karakteri haber verirken hızı (birim / ms).
  vapur: { x: 301, salinim: 12, hiz: 0.055 },
  // Hazır arka plan: gökteki hareketli şekiller ile kıyıdaki sabit şekiller yalnız bu satırlar arasında üst üste gelebilir (sahne birimi).
  katman: { ortusmeUst: 128, ortusmeAlt: 198 },
  // İlk çekimdeki basma ipucu (CSS px).
  ipucu: { ust: 40, basma: 5, yaricap: 22, yayilma: 30, azTaban: 0.45, kalinlik: 3 },
  // Çizimin ileriye bakan hesapları (ms).
  hesap: { cokmeAdim: 10, sapkaUfuk: 8000 },
  // Kartpostal PNG'si (görsel pikseli).
  kart: {
    en: 1200,
    boy: 1400,
    kenar: 60,
    cerceve: 6,
    markaPx: 118,
    markaY: 170,
    markaGolge: [5, 6],
    altYaziPx: 52,
    altYaziY: 262,
    aciklamaPx: 44,
    aciklamaY: 332,
    seritSol: 250,
    seritAdim: 86,
    seritEn: 62,
    seritEgim: 26,
    seritUst: 252,
    onizlemeEnAz: 240,
    onizlemeYedek: 600,
  },
})

// --- CSS tokenlarını okuma ---------------------------------------------------------
// Canvas renkleri css/tokenlar.css içindeki --c-* tokenlarından okunur.
const onbellek = new Map()
let stil = null

function oku(ad) {
  if (!stil) stil = getComputedStyle(document.documentElement)
  return stil.getPropertyValue('--c-' + ad).trim()
}

/** Token adından renk. R.kontur, R['ev-1'] gibi. */
export const R = new Proxy(
  {},
  {
    get(_, ad) {
      if (!onbellek.has(ad)) onbellek.set(ad, oku(String(ad)))
      return onbellek.get(ad)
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

/** Kök yazı boyutunun 16 px'e oranı. Metin büyütme Canvas etiketlerine de yansır. */
export function kokOlcek() {
  return (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16
}

/** Süre tokenı (ms). Canvas hareketleri de aynı merkezi süreleri kullanır. */
export function sure(ad) {
  const anahtar = 'sure:' + ad
  if (!onbellek.has(anahtar)) {
    if (!stil) stil = getComputedStyle(document.documentElement)
    const ham = stil.getPropertyValue('--sure-' + ad).trim()
    onbellek.set(anahtar, ham.endsWith('ms') ? parseFloat(ham) : parseFloat(ham) * 1000)
  }
  return onbellek.get(anahtar)
}

let egriNokta = null
/** --egri tokenındaki cubic-bezier eğrisi. u ve sonuç 0 ile 1 arasındadır. */
export function egri(u) {
  if (!egriNokta) {
    if (!stil) stil = getComputedStyle(document.documentElement)
    const sayilar = stil.getPropertyValue('--egri').match(/-?\d*\.?\d+/g)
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

/** Ham token değeri. Ad tam yazılır: '--yazi-ailesi' gibi. */
export function token(ad) {
  if (!onbellek.has(ad)) {
    if (!stil) stil = getComputedStyle(document.documentElement)
    onbellek.set(ad, stil.getPropertyValue(ad).trim())
  }
  return onbellek.get(ad)
}

/** Birimsiz sayı tokenı: --sayi-<ad>. */
export function sayi(ad) {
  return parseFloat(token('--sayi-' + ad)) || 0
}

/** Birimsiz oran tokenı. Ad tam yazılır: '--foto-en-boy' gibi. */
export function oran(ad) {
  return parseFloat(token(ad)) || 1
}

/** Uzunluk tokenı, CSS pikseli olarak. rem kök yazı boyutuyla çarpılır. */
export function uzunluk(ad) {
  const ham = token(ad)
  const n = parseFloat(ham) || 0
  return ham.endsWith('rem') ? n * 16 * kokOlcek() : n
}

/** Canvas yazı tipi. Aile ve ağırlık tokenlardan gelir. */
export function yaziTipi(px, agirlik = '--agirlik-etiket', egik = false) {
  return `${egik ? 'italic ' : ''}${token(agirlik)} ${px}px ${token('--yazi-ailesi')}`
}
