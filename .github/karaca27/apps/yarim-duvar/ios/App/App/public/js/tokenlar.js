// Yarım Duvar JS tarafındaki tek token modülü.
//
// İki işi vardır:
//   1. css/tokenlar.css içindeki değerleri okur: renk (R, saydam), süre (sure), eğri (egri), uzunluk, yazı.
//   2. CSS'in bilmediği değerleri T nesnesinde tutar: ses, titreşim, Canvas oranları ve arayüz eşikleri.
// Başka hiçbir JS dosyası tasarım değeri yazmaz. test/token.test.mjs bunu her koşuda denetler.
//
// Burada olmayanlar: oyun kuralı sayıları. Onlar kural/kural.mjs ve kural/icerik.mjs içindedir.
// Birimler: süre ms (ses grubunda saniye, Web Audio böyle ister). Çizim oranları hücre boyuna göredir.

const dondur = (x) => {
  if (x && typeof x === 'object') Object.values(x).forEach(dondur)
  return Object.freeze(x)
}

export const T = dondur({
  gelisim: { alan: 75, tugla: 25 },
  // Prosedürel ses. Süreler saniye, frekanslar Hz. Ton ailesi: re minör beşli (re, fa, sol, la, do).
  ses: {
    anaKazanc: 0.7,
    kazanc: 0.1,
    sessiz: 0.0001,
    atak: 0.01,
    kuyruk: 0.03,
    gurultuMerkez: 900,
    // Tutarken süren örme sesi: duvar uzadıkça incelir. Tehlike kademesi arttıkça taban ve kazanç tekdüze yükselir.
    // Kademeler: 0 uzak (re), 1 yaklaşıyor (fa), 2 bırakın (la), 3 hemen bırakın (re, bir oktav üstü).
    orme: {
      tur: 'triangle', aralik: 146.83, yumusama: 0.04, kapanma: 0.25,
      kademe: [{ frekans: 146.83, kazanc: 0.05 }, { frekans: 174.61, kazanc: 0.065 }, { frekans: 220, kazanc: 0.09 }, { frekans: 293.66, kazanc: 0.12 }],
    },
    bas: { frekans: 196, bitis: 146.83, sure: 0.09, tur: 'triangle', kazanc: 0.12 },
    nisan: { frekans: 587.33, sure: 0.035, tur: 'sine', kazanc: 0.035 },
    yon: { frekans: 440, bitis: 587.33, sure: 0.07, tur: 'sine', kazanc: 0.06 },
    gecersiz: { frekans: 130.81, bitis: 98, sure: 0.16, tur: 'square', kazanc: 0.05 },
    iptal: { frekans: 293.66, bitis: 196, sure: 0.18, tur: 'sine', kazanc: 0.07 },
    dayandi: { frekans: 110, bitis: 73.42, sure: 0.12, tur: 'sine', kazanc: 0.2, gurultu: { kazanc: 0.12, merkez: 500 } },
    birakildi: { sure: 0.07, kazanc: 0.14, merkez: 1800 },
    sekme: { agir: 174.61, cevik: 349.23, sure: 0.05, tur: 'sine', kazanc: 0.045, enAzAra: 0.05 },
    kapandi: { notalar: [293.66, 349.23, 392, 440, 523.25, 587.33], enAz: 2, notaBasina: 8, sure: 0.16, ara: 0.06, tur: 'triangle', kazanc: 0.11 },
    yikildi: { frekans: 196, bitis: 55, sure: 0.38, tur: 'sawtooth', kazanc: 0.09, gurultu: { kazanc: 0.3, merkez: 700 } },
    onarim: { notalar: [587.33, 880], sure: 0.2, ara: 0.09, tur: 'sine', kazanc: 0.1 },
    hedef: { notalar: [392, 523.25, 587.33, 783.99], sure: 0.22, ara: 0.08, tur: 'triangle', kazanc: 0.1 },
    gecti: { notalar: [293.66, 440, 587.33, 880], sure: 0.3, ara: 0.11, tur: 'triangle', kazanc: 0.12 },
    olmadi: { notalar: [293.66, 233.08], sure: 0.32, ara: 0.18, tur: 'sine', kazanc: 0.09 },
    dugme: { frekans: 523.25, sure: 0.04, tur: 'sine', kazanc: 0.04 },
  },
  // Titreşim desenleri (ms): titre, dur, titre.
  titresim: {
    bas: [8],
    gecersiz: [20, 40, 20],
    // Tehlike kademeleri: yaklaşıyor tek vuruş, bırakın çift vuruş, hemen bırakın üç vuruş. Her geçişte bir kez çalar.
    kademe: [[10], [12, 40, 12], [16, 30, 16, 30, 16]],
    dayandi: [14],
    kapandi: [18, 30, 24],
    yikildi: [50, 40, 70],
    onarim: [10, 30, 10, 30, 36],
    hedef: [16, 40, 16, 40, 30],
    gecti: [20, 50, 20, 50, 40],
    olmadi: [40],
  },
  // Yerel uygulamada (Capacitor) titreşim desen çalmaz, tür çalar. Her desenin yereldeki karşılığı burada durur.
  // Türler kabuk/platform.mjs içindeki adlardır: hafif, orta, agir, basari, uyari, hata.
  titresimTuru: {
    bas: 'hafif', gecersiz: 'uyari', kademe: ['hafif', 'orta', 'agir'], dayandi: 'orta', kapandi: 'basari',
    yikildi: 'hata', onarim: 'basari', hedef: 'basari', gecti: 'basari', olmadi: 'uyari',
  },
  // Kayıtta tutulan günlük sonuç sayısı.
  // surum: kayıt şemasının sürümü. gecmisGun: günün turu kartında gösterilen gün sayısı.
  // dilAnahtari: seçilen dilin saklandığı ayrı anahtar. Oyun kaydının şemasına girmez, kaydı silmek dili değiştirmez.
  depo: { gunSayisi: 30, surum: 2, gecmisGun: 7, dilAnahtari: 'yarim-duvar.dil' },
  // Büyüteç: dar ekranda sürüklerken nişanın çevresini parmağın dışında gösterir. Ölçüler CSS px.
  // uzaklik: işaretçi ile büyüteç kutusu arası (en az 44). kare: büyüteçte bir karenin görünen boyu.
  buyutec: { boy: 104, boyEnAz: 72, uzaklik: 48, kare: 24, zumEnAz: 2, cerceve: 3 },
  // Tuval keskinliği ve en küçük hücre (CSS px).
  tuval: { dprEnCok: 3, enAzHucre: 4 },
  // Sıkı yerleşim eşikleri. Dikey ekranın boyu ya da eni bu kadar rem değerinin altındaysa üst bölüm ve kumanda sıkışır.
  // Ölçü cihaz adı değil, ekranın metne oranıdır: 320 x 568 ekran yüzde 200 metinde 10 x 17,75 rem eder.
  yerlesim: { sikiBoy: 24, sikiEn: 15 },
  // Arayüz eşikleri. Süreler ms, uzunluklar CSS px ya da hücre.
  oyun: {
    binMs: 1000,
    yuvarlamaPayi: 1e-9, // yüzde aşağı yuvarlanırken kayan nokta hatasını yutar
    izSuresi: 1, // topların gösterilen yolu (sn). TASARIM.md: bir saniyeden uzun olmamalı
    // Rahat modda yol izi uzar. Ölçüm (kural/OLCUM.md, "Rahat mod"): izi uzatmak, ek kesim ya da daha yavaş zamandan çok rahatlatır.
    izSuresiRahat: 1.5,
    // Tehlike kademeleri (kare): top ıslak duvara bu kadar yaklaşınca 1 yaklaşıyor, 2 bırakın, 3 hemen bırakın.
    // İkinci kademe eski tek eşikle aynıdır. Kademe K.tehlikedekiToplar üç mesafeyle çağrılarak bulunur.
    tehlikeKademe: [3.5, 2, 1],
    surukleAdim: 12, // kare bundan küçükse bir karelik sürükleme bu kadar CSS px ister: dar ekranda ince ayar kolaylaşır
    buyutecKare: 20, // kare bundan küçükse sürüklerken büyüteç açılır (CSS px)
    enUzunKare: 100, // tek karede akıtılan en uzun süre
    nisanSesAra: 45,
    surukleEsik: 8, // bu kadar kayınca dokunuş sürükleme sayılır
    tikKoruma: 700, // işaretçi ya da tuştan sonra gelen tıklama yok sayılır
    hizliAdim: 4, // Shift ile ok tuşu
    ipucuBolum: 3, // bu bölüme kadar yıkılma iletisi ipucu taşır
    ipucuYarim: 2, // ilk yarım duvarlarda onarım ipucu verilir
    gunlukTahta: 3,
    enCokTugla: 3,
    atlamaEsigi: 3, // art arda bu kadar başarısız denemeden sonra atlama önerilir
    askiKayitAra: 400, // tutarken süren kesim bu aralıkla kaydedilir (ms). Sayfa çökse de kesim geri gelmez, askıda döner
  },
  // Çizim. Aksi yazmıyorsa hücre boyuna oran. "EnAz" ile bitenler ve px yazanlar CSS pikselidir.
  cizim: {
    kenarPayi: 7, // px: çerçeve ve gölge için tahta çevresindeki boşluk
    golgeBulanik: 10, // px
    golgeKayma: 3, // px
    nokta: 0.1,
    noktaEnAz: 1.5,
    derz: 0.07,
    derzEnAz: 1,
    tasPah: 0.3,
    duvar: 0.34,
    duvarEnAz: 2.5,
    yarim: 0.3,
    yarimBosluk: 0.14,
    yarimUc: 0.32,
    yarimUcCizgi: 0.14,
    cerceve: 0.38,
    sarsinti: 5, // px
    izNokta: 0.13,
    izNoktaEnAz: 1.5,
    izBosluk: 0.3,
    izKuculme: 0.6,
    kilavuz: 0.14,
    kilavuzEnAz: 2,
    kesikDolu: 0.5,
    kesikBos: 0.35,
    ipucuPay: 0.7, // hayalet duvar dönemin bu kadarında büyür, kalanında bekler
    ipucuOk: 0.7, // duran ipucunda duvar uçlarındaki ok başının boyu
    topGolgeKayma: 0.16, // topun kâğıda düşen gölgesi
    topGolgeBoy: 1.06,
    topIsik: 0.55, // toptaki ışık halkasının yarıçapı
    nisan: 0.55,
    nisanEnAz: 7,
    nisanCizgi: 0.12,
    nisanIc: 0.55,
    islak: 0.44,
    islakIc: 0.12,
    islakKesik: 0.5,
    islakAkis: 0.9,
    islakUc: 0.4,
    islakUcOran: 0.7,
    tehlikeCizgi: 0.16,
    tehlikeHalka: 0.5,
    halkaAra: 0.42, // kademe halkaları arası boşluk: halka sayısı kademeyi biçimle söyler
    bag: 1.15, // yarım duvara bağlanan köşedeki karo işaretinin yarıçapı: nişan dairesinin dışında kalır
    bagEnAz: 12, // px
    bagCizgi: 0.16,
    cevikCizgi: 0.24,
    cevikIc: 0.38,
    parlak: 0.22,
    parlakKayma: 0.36,
    okBosluk: 0.35,
    ok: 1.1,
    okKanat: 0.4,
    okCizgi: 0.18,
    parcaEnAz: 2.5,
    yaziPay: 6, // px
    yaziYukselme: 2.2,
    yaziKontur: 4, // px
  },
  // Saydamlıklar (0 ile 1 arası).
  alfa: { golge: 0.45, topGolge: 0.22, topIsik: 0.16,
    tasGolge: 0.35, derz: 0.55, izBas: 0.9, izSon: 0.3, kilavuz: 0.8, ipucu: 0.45, islakIc: 0.8, topIz: 0.2, parlak: 0.35, yaziKalici: 0.65 },
  // Parçacık ve sarsıntı. Hızlar hücre/sn, süre oranları 0 ile 1 arası.
  efekt: {
    enUzunKare: 100, // ms
    hizEnAz: 0.35,
    yukariPay: 0.4,
    omurEnAz: 0.5,
    parcaBoy: 0.36,
    boyEnAz: 0.5,
    parcaOran: 0.6,
    enCokParca: 160,
    yikimAralik: 0.45,
    yikimHiz: 7,
    carpmaParca: 10,
    carpmaHiz: 9,
    dayanmaParca: 5,
    birakmaParca: 4,
    tozHiz: 3,
    sekmeParca: 2,
    sekmeHiz: 2,
    hedefSarsinti: 0.5,
    sarsFrekans: 38,
    sarsOran: 0.8,
    yercekimi: 16,
    donme: 5,
  },
})

// --- CSS tokenlarını okuma ---------------------------------------------------------
const onbellek = new Map()
let stil = null

function ham(ad) {
  if (!stil) stil = getComputedStyle(document.documentElement)
  return stil.getPropertyValue(ad).trim()
}

/** Token adından renk. R.kagit, R['islak-acik'] gibi. Değerler --c-* tokenlarıdır. */
export const R = new Proxy(
  {},
  {
    get(_, ad) {
      if (!onbellek.has(ad)) onbellek.set(ad, ham('--c-' + String(ad)))
      return onbellek.get(ad)
    },
  }
)

/** Token rengini verilen saydamlıkla döndürür. */
export function saydam(ad, alfa) {
  const a = Math.round(Math.min(Math.max(alfa, 0), 1) * 100) / 100
  const anahtar = ad + '/' + a
  if (!onbellek.has(anahtar)) {
    const h = R[ad].replace('#', '')
    const n = parseInt(h.length === 3 ? [...h].map((x) => x + x).join('') : h.slice(0, 6), 16)
    onbellek.set(anahtar, `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${a})`)
  }
  return onbellek.get(anahtar)
}

/** Kök yazı boyutunun 16 px'e oranı. Metin büyütme Canvas yazısına da yansır. */
export function kokOlcek() {
  return (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16
}

/** CSS pikselini rem değerine çevirir. Yerleşim kararı ekranın metne oranına bakar. */
export function remOlarak(px) {
  return px / (16 * kokOlcek())
}

/** Süre tokenı (ms). Canvas hareketleri de aynı merkezi süreleri kullanır. */
export function sure(ad) {
  const anahtar = 'sure:' + ad
  if (!onbellek.has(anahtar)) {
    const deger = ham('--sure-' + ad)
    onbellek.set(anahtar, deger.endsWith('ms') ? parseFloat(deger) : parseFloat(deger) * 1000)
  }
  return onbellek.get(anahtar)
}

let egriNokta = null
/** --egri tokenındaki cubic-bezier eğrisi. u ve sonuç 0 ile 1 arasındadır. */
export function egri(u) {
  if (!egriNokta) {
    const sayilar = ham('--egri').match(/-?\d*\.?\d+/g)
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
  if (!onbellek.has(ad)) onbellek.set(ad, ham(ad))
  return onbellek.get(ad)
}

/** Uzunluk tokenı, CSS pikseli olarak. rem kök yazı boyutuyla çarpılır. Önbelleğe alınmaz: metin büyüyebilir. */
export function uzunluk(ad) {
  const deger = token(ad)
  const n = parseFloat(deger) || 0
  return deger.endsWith('rem') ? n * 16 * kokOlcek() : n
}

/** Canvas yazı tipi. Aile ve ağırlık tokenlardan gelir. */
export function yaziTipi(px, agirlik = '--agirlik-etiket') {
  return `${token(agirlik)} ${px}px ${token('--yazi-ailesi')}`
}
