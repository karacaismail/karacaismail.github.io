// Kor Sekmesi JS tarafındaki tek token modülü.
//
// İki işi vardır:
//   1. css/tokenlar.css içindeki değerleri okur: renk (R, saydam), süre (sure), eğri (egri), uzunluk, yazı.
//   2. CSS'in bilmediği değerleri T nesnesinde tutar: ses, titreşim, girdi ve Canvas ölçüleri.
// Başka hiçbir JS dosyası tasarım değeri yazmaz. test/token.test.mjs bunu her koşuda denetler.
//
// Burada olmayanlar:
//   - Oyun kuralı sayıları. Bunlar kural/fizik.mjs içindeki S nesnesindedir.
//   - Tuğla, çubuk ve zemin şekil verisi. js/cizim.js içinde "cizim-verisi" bölgelerinde durur.
// Birimler: süre saniye (CSS süreleri ms), uzunluk dünya birimi (alan 360 x 480) ya da belirtilmişse CSS pikseli.

const dondur = (x) => {
  if (x && typeof x === 'object') Object.values(x).forEach(dondur)
  return Object.freeze(x)
}

export const T = dondur({
  aci: { yarimTur: 180 },
  // Tuval keskinliği ve Canvas yazısının alt sınırı (CSS px).
  // yaziYenile: kök yazı boyutu bu kadar karede bir yeniden okunur.
  tuval: { dprEnCok: 3, yaziEnAz: 14, yaziYenile: 20 },

  // Girdi. Hızlar dünya birimi / sn.
  oyun: {
    msSaniye: 1000,
    enCokDt: 0.1, // tek karede işlenen en uzun süre (sn)
    klavyeHiz0: 200, // tuşa ilk basışta çubuk hızı
    klavyeIvme: 2400,
    klavyeHiz: 640,
    beklemeOran: 0.9, // bekleyen topun altında çubuğun gidebildiği pay
    baslangicKayma: 14, // yeni topta çubuk bu kadar solda durur, top dik gitmez
    dugmeAdim: 24, // yön düğmesine klavyeyle basışta çubuk adımı
    nisanHiz: 42, // duran topta ok tuşu çubuğu bu hızla kaydırır: bütün açı aralığı yaklaşık 1,4 sn
    nisanAdim: 5, // duran topta yön düğmesine klavyeyle basışta çubuk adımı
    ipucuTekrar: 3, // ipucu ilk üç topta ve ilk üç kor atışta görünür
    gucIpucuTekrar: 2, // güç ipucu ilk iki güç alınana kadar görünür
    kuralIpucuSure: 5, // öz topu geri itince kural ipucunun kaldığı süre (sn)
  },
  // Nişan. Açılar derece.
  nisan: {
    oluBolge: 12, // topun bu kadar üstünden aşağısı açı seçmez
    histerezis: 3.2, // çentik yarısı 2,5 derecedir
    topDokunma: 30, // kora dokunup atma alanının yarıçapı
    ic: 16,
    dis: 26,
    disBuyuk: 31,
    disSecili: 46,
    buyukAdim: 30,
    kalinCentik: 1.5,
    kalinSecili: 3.5,
    kalinlik: 2.5,
    desen: [2, 7],
    akis: 26, // kesik çizginin akış hızı
    sonHalka: 5,
    ikizBoy: 70,
    gucHalka: 3, // alınacak güç özünün çerçeve kalınlığı
    sogukDesen: [3, 3], // soğuk kırılacak güç özünün kesik çerçevesi
  },
  // Fırlatış yolu ve iniş işareti. Ölçüler dünya birimi.
  yol: { kalinlik: 2, desen: [1, 6], uc: 3.5 },
  inis: { yaricap: 9, kalinlik: 2, cizgiBoy: 26, desen: [3, 4], nabiz: 0.18 },

  // Süreler (sn).
  sure: { parlama: 0.28, cubukNabiz: 0.18 },
  // Süs hareketlerinin açısal hızı (radyan / sn). Az harekette hepsi durur.
  tempo: { oz: 2.4, ok: 5, guc: 3, kor: 9, koz: 1.3, inis: 7 },
  // Özün topu geri ittiği andaki titreme.
  titreme: { tur: 3, genlik: 1.6 },
  // Yeni duvarın inişi.
  giris: { bitti: 1.4, kademe: 0.008, sure: 0.5, yukseklik: 26 },
  // Ekran sarsıntısı (dünya birimi). Az harekette yoktur.
  sarsinti: { enCok: 3.2, oz: 0.9, sonum: 9, esik: 0.15 },
  zemin: { isiHiz: 3, derzKalinlik: 1, isikKayma: 40, isikYaricap: 300, ocakPay: 12, vinyetIc: 190, vinyetDis: 330 },
  tugla: { gucHale: 16, ozHale: 14 },
  iz: { boy: 9, korBoy: 22, oran: 0.85 },
  top: { hale: 2.2, haleArti: 0.55, isikKayma: 0.3, isikOran: 0.32, gucKalinlik: 2, gucPay: 4, gucYay: 1.7 },
  kor: { nabiz: 0.1, haleKat: 4.2, icKat: 2.2, izKalinlik: 9 },
  senlik: { yerler: [0.2, 0.5, 0.8], satir: 4 },

  // Saydamlıklar (0 ile 1 arası).
  alfa: {
    derz: 0.1,
    vinyet: 0.6,
    koz: 0.75,
    kozNabiz: 0.5,
    zeminIsik: 0.14,
    zeminIsikArti: 0.3,
    ocak: 0.22,
    kabukIsik: 0.55,
    kabukIsikKalin: 0.3,
    ozNabiz: 0.35,
    gucHale: 0.4,
    ozHale: 0.38,
    aynaSerit: 0.55,
    aynaParla: 0.4,
    onizleDolgu: 0.35,
    cubukHale: 0.5,
    cubukIsik: 0.6,
    ok: 0.9,
    iz: 0.35,
    hale: 0.5,
    topIsik: 0.7,
    korHale: 0.55,
    korIc: 0.8,
    korIz: 0.85,
    centik: 0.5,
    nisanYol: 0.95,
    nisanIkiz: 0.6,
    nisanPerde: 0.42,
    firlatYol: 0.7,
    inis: 0.9,
    inisCizgi: 0.45,
  },

  // Parçacıklar. hiz birim / sn, omur sn, boy birim. kalkis: yukarı doğru ilk itiş.
  parca: {
    enCok: 260,
    yercekimi: 380,
    kabuk: { adet: 7, hiz: 95, omur: 0.55, boy: 3.2, kalkis: 40, kare: true },
    oz: { adet: 14, hiz: 190, omur: 0.6, boy: 2.6, kalkis: 30 },
    duman: { adet: 8, hiz: 45, omur: 0.8, boy: 4.5, kalkis: 70 },
    kacti: { adet: 10, hiz: 120, omur: 0.6, boy: 3, kalkis: 160 },
    senlik: { adet: 26, hiz: 230, omur: 1, boy: 2.8, kalkis: 90 },
  },
  // Genişleyen halkalar. r0 ve r1 birim, sure sn.
  halka: {
    enAzKalinlik: 0.6,
    red: { r0: 8, r1: 24, sure: 0.28, kalinlik: 2.5 },
    oz: { r0: 8, r1: 36, sure: 0.4, kalinlik: 3 },
    guc: { r0: 10, r1: 70, sure: 0.7, kalinlik: 4 },
    sekme: { r0: 10, r1: 44, sure: 0.35, kalinlik: 3 },
    nisan: { r0: 12, r1: 120, sure: 0.7, kalinlik: 5 },
    senlik: { r0: 20, r1: 260, sure: 0.9, kalinlik: 6 },
  },
  // Tuval üstündeki puan yazıları. Boy CSS px olarak --yazi-kucuk tokenından gelir.
  yazi: { enCok: 24, sure: 0.9, buyukKat: 1.3, kenarPayi: 4, yukselme: 34, solmaBas: 0.6, kontur: 4 },

  // Prosedürel ses. Süreler saniye, frekanslar Hz.
  ses: {
    ana: 0.55,
    sessiz: 0.0001, // zarfın başı ve sonu
    atak: 0.006,
    kuyruk: 0.03,
    gurultuSure: 1,
    enAzAra: 0.03, // aynı ses bu süreden sık çalmaz
    // Do majör pentatonik. Sekme ve zincir bu gamda yükselir.
    gam: [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093],
    tarif: {
      dugme: [{ tur: 'triangle', f: 560, sure: 0.05, kazanc: 0.07 }],
      firlat: [{ tur: 'triangle', f: 196, f2: 392, sure: 0.12, kazanc: 0.14 }],
      kenar: [{ tur: 'sine', f: 230, sure: 0.05, kazanc: 0.06 }],
      // Sekme: her değişte gamda bir basamak yükselir.
      sekme: [
        { tur: 'triangle', gam: 0, sure: 0.2, kazanc: 0.2 },
        { tur: 'sine', gam: 0, kat: 2, sure: 0.12, kazanc: 0.07 },
      ],
      kabuk: [{ gurultu: true, f: 1500, f2: 500, q: 0.9, sure: 0.09, kazanc: 0.3 }],
      // Öz topu geri iter: metalik "tın".
      red: [
        { tur: 'sine', f: 2349, sure: 0.24, kazanc: 0.08 },
        { tur: 'sine', f: 3530, sure: 0.14, kazanc: 0.04 },
      ],
      catlak: [
        { gurultu: true, f: 700, f2: 250, q: 1.2, sure: 0.16, kazanc: 0.22 },
        { tur: 'sine', f: 300, f2: 150, sure: 0.18, kazanc: 0.08 },
      ],
      ayna: [{ tur: 'sine', f: 1320, sure: 0.09, kazanc: 0.07 }],
      // Top kor oldu: zaman durur, akor açılır.
      nisan: [
        { tur: 'triangle', gam: 5, sure: 0.5, kazanc: 0.14 },
        { tur: 'triangle', gam: 7, sure: 0.55, kazanc: 0.12, gecikme: 0.05 },
        { tur: 'triangle', gam: 9, sure: 0.7, kazanc: 0.12, gecikme: 0.1 },
        { gurultu: true, f: 400, f2: 2400, q: 0.7, sure: 0.4, kazanc: 0.1 },
      ],
      korAt: [
        { gurultu: true, f: 500, f2: 3200, q: 0.8, sure: 0.3, kazanc: 0.28 },
        { tur: 'sawtooth', f: 130, f2: 65, sure: 0.25, kazanc: 0.12 },
      ],
      // Delinen öz: zincir uzadıkça ses incelir.
      oz: [
        { tur: 'sine', gam: 5, sure: 0.32, kazanc: 0.2 },
        { tur: 'sine', gam: 5, kat: 2.01, sure: 0.2, kazanc: 0.07 },
        { gurultu: true, f: 3200, q: 1.5, sure: 0.05, kazanc: 0.12 },
      ],
      guc: [
        { tur: 'sine', gam: 10, sure: 0.2, kazanc: 0.12 },
        { tur: 'sine', gam: 12, sure: 0.25, kazanc: 0.12, gecikme: 0.08 },
        { tur: 'sine', gam: 14, sure: 0.4, kazanc: 0.12, gecikme: 0.16 },
      ],
      sondu: [{ gurultu: true, f: 600, f2: 160, q: 0.6, sure: 0.3, kazanc: 0.14 }],
      kacti: [{ tur: 'sawtooth', f: 220, f2: 62, sure: 0.4, kazanc: 0.1 }],
      ekTop: [
        { tur: 'triangle', gam: 7, sure: 0.12, kazanc: 0.12, gecikme: 0.12 },
        { tur: 'triangle', gam: 10, sure: 0.2, kazanc: 0.12, gecikme: 0.22 },
      ],
      duvar: [
        { tur: 'triangle', gam: 5, sure: 0.16, kazanc: 0.16 },
        { tur: 'triangle', gam: 7, sure: 0.16, kazanc: 0.16, gecikme: 0.1 },
        { tur: 'triangle', gam: 8, sure: 0.16, kazanc: 0.16, gecikme: 0.2 },
        { tur: 'triangle', gam: 10, sure: 0.5, kazanc: 0.18, gecikme: 0.3 },
      ],
      bitti: [
        { tur: 'triangle', gam: 4, sure: 0.25, kazanc: 0.14 },
        { tur: 'triangle', gam: 2, sure: 0.25, kazanc: 0.14, gecikme: 0.18 },
        { tur: 'triangle', gam: 0, sure: 0.6, kazanc: 0.14, gecikme: 0.36 },
      ],
    },
  },
  // Titreşim desenleri (ms): titre, dur, titre.
  titresim: { hafif: [8], sekme: [14], nisan: [20, 40, 30], kor: [30], kacti: [40, 50, 40], duvar: [16, 50, 16, 50, 30] },
  // Kayıt denetimi: sayaçların kabul edilen üst sınırı.
  depo: { sayacTavan: 100000000 },
})

// --- CSS tokenlarını okuma ---------------------------------------------------------
const onbellek = new Map()
let stil = null
const ham = (ad) => {
  if (!stil) stil = getComputedStyle(document.documentElement)
  return stil.getPropertyValue(ad).trim()
}

/** Canvas rengi. R.kabuk, R[ad] gibi. css/tokenlar.css içindeki --c-* tokenını okur. */
export const R = new Proxy(
  {},
  {
    get(_, ad) {
      if (!onbellek.has(ad)) onbellek.set(ad, ham('--c-' + String(ad)))
      return onbellek.get(ad)
    },
  }
)

/** Token rengini verilen saydamlıkla döndürür. Saydamlık yüzde bire yuvarlanır. */
export function saydam(ad, alfa) {
  const a = Math.round(Math.min(1, Math.max(0, alfa)) * 100) / 100
  const anahtar = ad + '/' + a
  if (!onbellek.has(anahtar)) {
    const h = R[ad].replace('#', '')
    const n = parseInt(h.length === 3 ? [...h].map((x) => x + x).join('') : h.slice(0, 6), 16)
    onbellek.set(anahtar, `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`)
  }
  return onbellek.get(anahtar)
}

/** CSS süre tokenı, milisaniye. sure('bant') → --sure-bant. */
export function sure(ad) {
  const v = ham('--sure-' + ad)
  return parseFloat(v) * (v.endsWith('ms') ? 1 : 1000)
}

/** rem ya da px tokenını CSS pikseline çevirir. Kök yazı boyutu değişirse yeniden okunur. */
export function uzunlukPx(ad) {
  const v = ham(ad)
  const kokPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return v.endsWith('rem') ? parseFloat(v) * kokPx : parseFloat(v)
}

/** Canvas yazı tipi. Aile ve ağırlık CSS tokenından gelir. */
export function yaziTipi(px) {
  return `${ham('--agirlik-kalin')} ${px}px ${ham('--yazi-ailesi')}`
}

// Hareket eğrisi: --egri tokenındaki cubic-bezier, Canvas animasyonları için çözülür.
let egriNokta = null
export function egri(t) {
  if (!egriNokta) egriNokta = (ham('--egri').match(/-?[\d.]+/g) || []).map(Number)
  const [x1, y1, x2, y2] = egriNokta
  if (t <= 0) return 0
  if (t >= 1) return 1
  const bezier = (u, a, b) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u
  let alt = 0
  let ust = 1
  for (let n = 0; n < 14; n++) {
    const orta = (alt + ust) / 2
    if (bezier(orta, x1, x2) < t) alt = orta
    else ust = orta
  }
  return bezier((alt + ust) / 2, y1, y2)
}
