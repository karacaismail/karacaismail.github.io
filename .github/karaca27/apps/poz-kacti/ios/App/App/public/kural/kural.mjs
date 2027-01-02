// Poz Kaçtı! kural çekirdeği.
// Kaynak: kaynak/Poz_Kacti_baslangic.html içindeki jump(), advance(), end(), tally(), limit().
// Bu dosya DOM, Canvas ve saat bilmez. Bütün süreler milisaniyedir.
// Aynı girdi her zaman aynı çıktıyı verir. Rastgelelik ve genel durum yoktur.

export const KURAL_SURUMU = 1

export const SABITLER = Object.freeze({
  SURE: 7200, // ana çekimin süresi, ilk hareketten itibaren
  MARTI_SURE: 3000, // martı çekiminin ayrı saati
  HEDEFLER: Object.freeze([600, 1800, 3000]), // çizginin birikmiş hareket süresi
  MARTI_HEDEF: 1200,
  SUTUN_ARASI: 1200, // iki çekim arasındaki en kısa süre
  PERIYOT: 3600,
  GENISLIK: 600, // tepe anının iki yanındaki geçerli yarı aralık
  ADIM: 100, // adım adım modunda bir dokunuş
  PUAN_UCLU: 3,
  PUAN_MARTI: 5,
  PUAN_MARTI_KACTI: 1,
  PUAN_EKSIK: 0,
})

// Martı bütün sahnelerde aynıdır. Bir kez görünür, tekrar etmez.
export const MARTI = Object.freeze({ ad: 'Martı', p: 2200, genislik: 500, tek: true })

// İlk dört sahne. Prototipteki levels dizisiyle aynı p değerleri.
export const SAHNELER = Object.freeze([
  Object.freeze({ kimlik: 'ilk-cekim', ad: 'İlk çekim', p: Object.freeze([600, 1800, 3000]) }),
  Object.freeze({ kimlik: 'gec-kalan', ad: 'Geç kalan', p: Object.freeze([600, 3000, 600]) }),
  Object.freeze({ kimlik: 'ters-sira', ad: 'Ters sıra', p: Object.freeze([600, 3000, 1800]) }),
  Object.freeze({ kimlik: 'tekir', ad: 'Tekir', p: Object.freeze([1500, 2700, 300]) }),
])

// Önerilen ek sahneler. Kural aynıdır, yalnız sahne verisi zenginleşir:
//   periyot  : karakterin tekrar süresi (varsayılan 3600)
//   genislik : geçerli yarı aralık (varsayılan 600)
//   tek      : true ise karakter yalnız bir kez görünür, p mutlak andır
//   sahte    : görünen ama geçersiz sayılan hâller (yanlış poz). Çekilirse yükseklik 0 sayılır.
// Sayıların gerekçesi ve ölçümü OLCUM.md dosyasındadır.
export const EK_SAHNELER = Object.freeze([
  {
    kimlik: 'aksak-ritim',
    ad: 'Aksak ritim',
    yon: 'Farklı periyotlu karakterler',
    karakterler: [
      { p: 700, periyot: 3200, genislik: 500 },
      { p: 1200, periyot: 2800, genislik: 500 },
      { p: 2000, periyot: 3000, genislik: 500 },
    ],
  },
  {
    kimlik: 'son-vapur',
    ad: 'Son vapur',
    yon: 'Kapanan pencere, geriye doğru planlama',
    karakterler: [
      { p: 1400, periyot: 3600, genislik: 600 },
      { p: 2200, periyot: 3600, genislik: 600 },
      { p: 4600, genislik: 450, tek: true },
    ],
  },
  {
    kimlik: 'yanlis-sapka',
    ad: 'Yanlış şapka',
    yon: 'İki kez görünen, yalnız bir hâli geçerli karakter',
    karakterler: [
      { p: 1200, periyot: 3600, genislik: 500, sahte: [{ p: 3000, periyot: 3600, genislik: 500 }] },
      { p: 900, periyot: 3600, genislik: 500, sahte: [{ p: 2100, periyot: 3600, genislik: 500 }] },
      { p: 2100, periyot: 3600, genislik: 500, sahte: [{ p: 300, periyot: 3600, genislik: 500 }] },
    ],
  },
  {
    kimlik: 'kalabalik-iskele',
    ad: 'Kalabalık iskele',
    yon: 'Farklı periyot, sahte hâl ve kapanan pencere birlikte',
    karakterler: [
      { p: 1500, periyot: 2800, genislik: 500 },
      { p: 900, periyot: 3200, genislik: 500, sahte: [{ p: 2300, periyot: 3200, genislik: 500 }] },
      { p: 5200, genislik: 500, tek: true, sahte: [{ p: 3700, genislik: 500, tek: true }] },
    ],
  },
].map(dondur))

function dondur(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    for (const k of Object.keys(x)) dondur(x[k])
    Object.freeze(x)
  }
  return x
}

// ---------------------------------------------------------------------------
// Sahne verisi
// ---------------------------------------------------------------------------

/** i. karakterin tanımını tek biçime getirir. i === 3 martıdır. */
export function karakter(sahne, i) {
  if (i === 3) return { p: MARTI.p, periyot: null, genislik: MARTI.genislik, tek: true, sahte: [] }
  const k = sahne.karakterler ? sahne.karakterler[i] : { p: sahne.p[i] }
  return {
    p: k.p,
    periyot: k.tek ? null : k.periyot ?? SABITLER.PERIYOT,
    genislik: k.genislik ?? SABITLER.GENISLIK,
    tek: Boolean(k.tek),
    sahte: (k.sahte ?? []).map((s) => ({
      p: s.p,
      periyot: s.tek ? null : s.periyot ?? SABITLER.PERIYOT,
      genislik: s.genislik ?? SABITLER.GENISLIK,
      tek: Boolean(s.tek),
    })),
  }
}

// Prototipteki formülün aynısı. Periyot 3600 iken ofset 5400 olur:
//   Math.abs(((time - p + 5400) % 3600) - 1800)
function uzaklik(k, t) {
  if (k.tek) return Math.abs(t - k.p)
  return Math.abs(((t - k.p + k.periyot * 1.5) % k.periyot) - k.periyot / 2)
}

function yukseklik(k, t) {
  const d = uzaklik(k, t)
  return d < k.genislik ? 1 - (d / k.genislik) ** 2 : 0
}

/**
 * Prototipteki jump(i, time). 0 ile 1 arasında yükseklik verir.
 * Sonuç 0'dan büyükse poz geçerlidir. i === 3 martıdır.
 */
export function jump(sahne, i, t) {
  return yukseklik(karakter(sahne, i), t)
}

/**
 * Oyuncunun o anda gördüğü şey. Sahte hâl görünür ama geçerli değildir.
 * Çizim katmanı ve "gördüğüne atlayan" oyuncu modeli bunu kullanır.
 */
export function gorunum(sahne, i, t) {
  const k = karakter(sahne, i)
  const h = yukseklik(k, t)
  if (h > 0) return { h, gecerli: true, sahte: false }
  for (const s of k.sahte) {
    const hs = yukseklik(s, t)
    if (hs > 0) return { h: hs, gecerli: false, sahte: true }
  }
  return { h: 0, gecerli: false, sahte: false }
}

function pencereListesi(k, bas, son) {
  const liste = []
  if (k.tek) {
    if (k.p + k.genislik > bas && k.p - k.genislik < son) liste.push({ tepe: k.p, bas: k.p - k.genislik, son: k.p + k.genislik })
    return liste
  }
  const ilk = Math.ceil((bas - k.genislik - k.p) / k.periyot)
  for (let j = ilk; ; j++) {
    const tepe = k.p + j * k.periyot
    if (tepe - k.genislik >= son) break
    if (tepe + k.genislik > bas) liste.push({ tepe, bas: tepe - k.genislik, son: tepe + k.genislik })
  }
  return liste
}

/**
 * [bas, son] aralığına değen geçerli aralıklar. Uçlar dışarıdadır: bas < t < son.
 * secenek.sahte true ise sahte hâllerin aralıklarını verir.
 */
export function pencereler(sahne, i, bas = 0, son = SABITLER.SURE, secenek = {}) {
  const k = karakter(sahne, i)
  if (!secenek.sahte) return pencereListesi(k, bas, son)
  return k.sahte.flatMap((s) => pencereListesi(s, bas, son)).sort((a, b) => a.tepe - b.tepe)
}

/** Sahne verisinin tutarlılığını denetler. Sorun listesini döndürür. */
export function sahneDenetle(sahne) {
  const sorun = []
  const sayi = sahne.karakterler ? sahne.karakterler.length : sahne.p?.length
  if (sayi !== 3) sorun.push('Sahnede tam üç karakter olmalı.')
  for (let i = 0; i < 3 && i < sayi; i++) {
    const k = karakter(sahne, i)
    for (const x of [k, ...k.sahte]) {
      if (!(x.genislik > 0)) sorun.push(`Karakter ${i}: genişlik sıfırdan büyük olmalı.`)
      if (!x.tek && !(x.p >= 0 && x.p < x.periyot)) sorun.push(`Karakter ${i}: p, 0 ile periyot arasında olmalı.`)
      if (!x.tek && x.genislik * 2 >= x.periyot) sorun.push(`Karakter ${i}: karakter hiç yere inmiyor.`)
    }
    const gercek = pencereListesi(k, 0, SABITLER.SURE)
    for (const s of k.sahte.flatMap((x) => pencereListesi(x, 0, SABITLER.SURE))) {
      if (gercek.some((g) => s.bas < g.son && g.bas < s.son)) sorun.push(`Karakter ${i}: sahte hâl geçerli hâlle çakışıyor.`)
    }
  }
  return sorun
}

// ---------------------------------------------------------------------------
// Durum ve ilerleme
// ---------------------------------------------------------------------------

const gecerliSayisi = (cekimler) => cekimler.filter((c) => c.yukseklik > 0).length
const sureSiniri = (durum) => (durum.bonus ? SABITLER.MARTI_SURE : SABITLER.SURE)

/**
 * Yeni ana çekim durumu. Saat ilk hareketle başlar, bu yüzden faz 'suruyor' olur.
 * faz: 'suruyor' | 'karar' (üçü de geçerli, oyuncu seçecek) | 'bitti'
 */
export function yeniDurum() {
  return { faz: 'suruyor', bonus: false, t: 0, held: 0, cekimler: [], puan: 0 }
}

/** Üç geçerli çekimden sonra martı çekimini açar. Prototipteki "Martıyı dene". */
export function martiDurumu(anaCekimler) {
  if (anaCekimler.length !== 3 || gecerliSayisi(anaCekimler) !== 3) {
    throw new Error('Martı çekimi yalnız üç geçerli çekimden sonra açılır.')
  }
  return { faz: 'suruyor', bonus: true, t: 0, held: 0, cekimler: anaCekimler.slice(0, 3), puan: 0 }
}

// Prototipteki end().
function bitir(d) {
  if (d.bonus) return { ...d, faz: 'bitti', puan: gecerliSayisi(d.cekimler) === 4 ? SABITLER.PUAN_MARTI : SABITLER.PUAN_MARTI_KACTI }
  if (gecerliSayisi(d.cekimler) === 3) return { ...d, faz: 'karar', puan: SABITLER.PUAN_UCLU }
  return { ...d, faz: 'bitti', puan: SABITLER.PUAN_EKSIK }
}

/**
 * Prototipteki advance(ms, go). Durumu değiştirmez, yeni durum döndürür.
 * go true ise çizgi ve zaman birlikte ilerler. go false ise yalnız zaman ilerler.
 * ms ne kadar büyük olursa olsun aradaki bütün çekimler doğru anda alınır.
 */
export function advance(durum, sahne, ms, go) {
  if (durum.faz !== 'suruyor' || !(ms > 0)) return durum
  let { t, held } = durum
  const cekimler = durum.cekimler.slice()
  const sinir = sureSiniri(durum)
  const tam = durum.bonus ? 4 : 3
  let kalan = ms
  for (;;) {
    const dt = Math.min(kalan, sinir - t)
    let used = 0
    if (go) {
      const goal = durum.bonus ? SABITLER.MARTI_HEDEF : SABITLER.HEDEFLER[0] + cekimler.length * SABITLER.SUTUN_ARASI
      const gap = goal - held
      if (dt >= gap) {
        t += gap
        held = goal
        used = gap
        const h = jump(sahne, cekimler.length, t)
        cekimler.push({ an: t, yukseklik: h, gecerli: h > 0 })
        if (cekimler.length === tam) return bitir({ ...durum, t, held, cekimler })
        if (dt > gap) {
          kalan = dt - gap
          continue
        }
      } else held += dt
    }
    t += dt - used
    const yeni = { ...durum, t, held, cekimler }
    return t >= sinir ? bitir(yeni) : yeni
  }
}

// ---------------------------------------------------------------------------
// Olay dizisiyle oynama
// ---------------------------------------------------------------------------

function olaylariYurut(durum, sahne, olaylar, baslangic) {
  let basili = false
  let saat = baslangic // null ise saat ilk basışta başlar
  let onceki = -Infinity
  for (const o of olaylar) {
    if (!(o.t >= onceki)) throw new Error('Olaylar zamana göre sıralı olmalı.')
    onceki = o.t
    if (saat === null) {
      if (!o.basili) continue // basmadan bırakmak prototipte de etkisizdir
      saat = o.t
      basili = true
      continue
    }
    if (o.t > saat) {
      durum = advance(durum, sahne, o.t - saat, basili)
      saat = o.t
    }
    basili = Boolean(o.basili)
  }
  if (saat === null) return { ...durum, faz: 'baslamadi' }
  return advance(durum, sahne, Infinity, basili)
}

function sonuc(d) {
  return { faz: d.faz, puan: d.puan, cekimler: d.cekimler, gecerliSayisi: gecerliSayisi(d.cekimler), sure: d.t }
}

/**
 * Ana çekimi oynar.
 * olaylar: [{ t, basili }] zamana göre sıralı. t milisaniyedir.
 * Saat ilk basışta başlar (prototipteki akıcı mod). secenek.baslangic sayı verilirse saat o anda başlar
 * ve ilk basıştan önceki bekleme de sayılır (adım adım modundaki "Bekle" ile başlamak gibi).
 * Son olaydan sonra parmağın durumu süre bitene kadar değişmez.
 * Çıktı: { faz, puan, cekimler: [{ an, yukseklik, gecerli }], gecerliSayisi, sure }
 */
export function oyna(sahne, olaylar, secenek = {}) {
  return sonuc(olaylariYurut(yeniDurum(), sahne, olaylar, secenek.baslangic ?? null))
}

/** Martı çekimini oynar. anaCekimler üç geçerli çekim olmalıdır. Puan 5 ya da 1 olur. */
export function oynaMarti(sahne, anaCekimler, olaylar, secenek = {}) {
  return sonuc(olaylariYurut(martiDurumu(anaCekimler), sahne, olaylar, secenek.baslangic ?? null))
}

/**
 * Bütün turu oynar ve son puanı verir.
 * martiOlaylari null ise oyuncu üç puanı alır. Dizi ise martıyı dener.
 * Puan: eksik 0, üçlü 3, martı 5, martı kaçtı 1.
 */
export function oynaTur(sahne, olaylar, martiOlaylari = null, secenek = {}) {
  const ana = oyna(sahne, olaylar, secenek)
  if (ana.faz !== 'karar') return { puan: SABITLER.PUAN_EKSIK, ana, marti: null }
  if (!martiOlaylari) return { puan: SABITLER.PUAN_UCLU, ana, marti: null }
  const marti = oynaMarti(sahne, ana.cekimler, martiOlaylari, secenek)
  if (marti.faz === 'baslamadi') return { puan: SABITLER.PUAN_UCLU, ana, marti }
  return { puan: marti.puan, ana, marti }
}

/**
 * Adım adım modu. adimlar: 'I' (İlerlet) ve 'B' (Bekle) harfleri. Her harf 0,1 saniyedir.
 * Saat ilk adımla başlar. anaCekimler verilirse martı çekimi oynanır.
 */
export function oynaAdim(sahne, adimlar, anaCekimler = null) {
  let d = anaCekimler ? martiDurumu(anaCekimler) : yeniDurum()
  for (const a of adimlar) {
    if (a !== 'I' && a !== 'B') throw new Error('Adım yalnız I ya da B olabilir.')
    d = advance(d, sahne, SABITLER.ADIM, a === 'I')
  }
  return sonuc(d)
}

// ---------------------------------------------------------------------------
// Çekim anlarıyla çalışma (tarama ve kayıt için)
// ---------------------------------------------------------------------------

/** Verilen çekim anları parmak hareketiyle üretilebilir mi? */
export function anlarMumkun(anlar, bonus = false) {
  if (bonus) return anlar.length === 1 && anlar[0] >= SABITLER.MARTI_HEDEF && anlar[0] <= SABITLER.MARTI_SURE
  if (anlar.length !== 3) return false
  return (
    anlar[0] >= SABITLER.HEDEFLER[0] &&
    anlar[1] >= anlar[0] + SABITLER.SUTUN_ARASI &&
    anlar[2] >= anlar[1] + SABITLER.SUTUN_ARASI &&
    anlar[2] <= SABITLER.SURE
  )
}

/**
 * Verilen çekim anlarını üreten yalın bir olay dizisi. Bekleme varsa çizgi iki sütunun
 * tam ortasında durur (ilk çekimde yolun ortasında). Böylece küçük parmak hatası çekim sırasını bozmaz.
 * Saat 0'da ilk basışla başlar.
 */
export function anlardanOlaylar(anlar, bonus = false) {
  if (!anlarMumkun(anlar, bonus)) throw new Error('Bu çekim anları üretilemez.')
  const olaylar = [{ t: 0, basili: true }]
  let onceki = 0
  let yol = bonus ? SABITLER.MARTI_HEDEF : SABITLER.HEDEFLER[0]
  for (const an of anlar) {
    const bekleme = an - onceki - yol
    if (bekleme > 0) {
      olaylar.push({ t: onceki + yol / 2, basili: false })
      olaylar.push({ t: an - yol / 2, basili: true })
    }
    onceki = an
    yol = SABITLER.SUTUN_ARASI
  }
  return olaylar
}

/** Çekim anlarının her biri için yükseklik ve geçerlilik. */
export function anlariDegerlendir(sahne, anlar, bonus = false) {
  return anlar.map((an, j) => {
    const h = jump(sahne, bonus ? 3 : j, an)
    return { an, yukseklik: h, gecerli: h > 0 }
  })
}

/** Çekimin geçerli aralığın kenarına uzaklığı. Çekim bu kadar ms kayarsa geçersiz olur. Geçersizse 0. */
export function pay(sahne, i, t) {
  const k = karakter(sahne, i)
  const d = uzaklik(k, t)
  return d < k.genislik ? k.genislik - d : 0
}
