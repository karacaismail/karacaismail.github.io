// Yarım Duvar çizimi. Yalnız kural durumunu ve olay listesini okur, oyun kuralı içermez.
// Bütün ölçüler hücre boyuna orandır ve js/tokenlar.js içinden gelir. Renkler CSS tokenıdır.
import {
  G, Y, KENAR_SAGLAM, KENAR_YARIM, HUCRE_DOLU, YARI_BUYUYOR, YARI_DAYANDI,
  toplar as topListesi, kesimGorunumu,
} from '../kural/kural.mjs'
import { T, R, saydam, sure, egri, uzunluk, yaziTipi } from './tokenlar.js'
import { surukleAdimi, buyutecYeri } from './hesap.js'

const C = T.cizim
const A = T.alfa
const E = T.efekt
const B = T.buyutec
const DG = G + 1
const TAM_TUR = Math.PI * 2

let tuval = null
let c = null
let en = 0
let boy = 0
let dpr = 1
let h = 1 // hücre boyu (CSS px)
let ox = 0
let oy = 0
let cevrik = false // yatay ekranda tahta yan yatar: ekranın x ekseni kuralın y eksenidir
let yaziPx = 0

// Duran katman ayrı bir tuvaldir ve oynayan tuvalin altında durur. Yalnız tahta değişince çizilir:
// tutarken her karede bütün tahtayı yeniden kopyalamak gerekmez.
let statik = null
let statikC = null
let statikAnahtar = ''
let statikKayma = ''
// Taban: kâğıt, gölgesi ve ızgara noktaları. Tahta ne olursa olsun aynıdır, yalnız boyut değişince çizilir.
// Gölge bulanıklığı pahalıdır: her kesim sonunda yeniden hesaplanmaz.
let taban = null
let tabanAnahtar = ''

let parcaciklar = []
let yazilar = []
let dolgular = []
let izler = []
let sarsBas = -Infinity
let sarsGuc = 0
let sonCizim = 0
let sonSarsinti = 0
let sonIpucu = '' // son karede çizilen hayalet gösterim: 'hareketli', 'duran' ya da boş
let sonYol = false // son karede yol izi çizildi mi
let sonHalka = 0 // son karede bir topun çevresine çizilen en çok halka: tehlike kademesi
let sonBag = 0 // son karede çizilen bağ işareti sayısı

// --- Koordinat ------------------------------------------------------------------
const ex = (x, y) => ox + (cevrik ? y : x) * h
const ey = (x, y) => oy + (cevrik ? x : y) * h

/** el: oynayan katmanın tuvali. zemin: duran katmanın tuvali, sayfada el öğesinin altında durur. */
export function kur(el, zemin) {
  tuval = el
  c = tuval.getContext('2d')
  statik = zemin
  statikC = statik.getContext('2d')
  boyutla()
}

export function boyutla() {
  const k = tuval.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, T.tuval.dprEnCok)
  en = k.width
  boy = k.height
  tuval.width = Math.max(1, Math.round(en * dpr))
  tuval.height = Math.max(1, Math.round(boy * dpr))
  statik.width = tuval.width
  statik.height = tuval.height
  const pay = C.kenarPayi
  const dik = Math.min((en - pay * 2) / G, (boy - pay * 2) / Y)
  const yan = Math.min((en - pay * 2) / Y, (boy - pay * 2) / G)
  // Yön ekranın yönünden gelir, CSS yerleşimiyle aynı ölçüttür. Böylece tahta oyun ortasında dönmez.
  cevrik = window.matchMedia('(orientation: landscape)').matches
  h = Math.max(Math.floor((cevrik ? yan : dik) * dpr) / dpr, T.tuval.enAzHucre)
  ox = Math.round(((en - (cevrik ? Y : G) * h) / 2) * dpr) / dpr
  oy = Math.round(((boy - (cevrik ? G : Y) * h) / 2) * dpr) / dpr
  yaziPx = uzunluk('--yazi-etiket')
  statikAnahtar = ''
}

/** Tahtayı saran tuğla çerçevenin kalınlığı (CSS px). Kâğıdın dışında durur. */
const cerceveKalinligi = () => Math.min(kalinlik(C.cerceve, C.duvarEnAz), C.kenarPayi)

export const yerlesim = () => ({
  cevrik,
  hucre: h,
  yaziPx,
  cerceve: cerceveKalinligi(),
  tahta: { x: ox, y: oy, w: (cevrik ? Y : G) * h, h: (cevrik ? G : Y) * h },
})

/** Izgara köşesinin sayfadaki konumu. */
export function koseKonumu(x, y) {
  const k = tuval.getBoundingClientRect()
  return { x: k.left + ex(x, y), y: k.top + ey(x, y) }
}

/** Sayfa noktasına en yakın ızgara köşesi. */
export function noktadanKose(sx, sy) {
  const k = tuval.getBoundingClientRect()
  const u = Math.round((sx - k.left - ox) / h)
  const v = Math.round((sy - k.top - oy) / h)
  const x = cevrik ? v : u
  const y = cevrik ? u : v
  return { x: Math.min(G, Math.max(0, x)), y: Math.min(Y, Math.max(0, y)) }
}

/** Bir karelik sürükleme için gereken parmak yolu (CSS px). Kare küçükse yol uzar: dar ekranda ince ayar kolaylaşır. */
export const surukleAdim = () => surukleAdimi(h)

/** Ekrandaki kaymayı (CSS px) kural eksenlerine çevirir. */
export function kaymadanHucre(dx, dy) {
  const adim = surukleAdim()
  const u = Math.round(dx / adim)
  const v = Math.round(dy / adim)
  return cevrik ? { x: v, y: u } : { x: u, y: v }
}

/** Büyüteç yalnız kare küçükken açılır. Karar cihaza değil karenin boyuna bakar. */
export const buyutecGerekli = () => h < T.oyun.buyutecKare

/** Sayfa noktasını tuval içi noktaya çevirir. */
export function tuvalNoktasi(sx, sy) {
  const k = tuval.getBoundingClientRect()
  return { px: sx - k.left, py: sy - k.top }
}

/** Büyütecin tuval içindeki kutusu ve büyütme oranı. isaretci: tuval içi nokta. */
function buyutecOlc(isaretci) {
  const kutu = buyutecYeri({ en, boy, px: isaretci.px, py: isaretci.py })
  const zum = Math.max(B.kare / h, B.zumEnAz)
  return { ...kutu, zum, kare: h * zum }
}

/** Büyütecin sayfadaki kutusu. Test ve yerleşim bunu okur. */
export function buyutecKutusu(isaretci) {
  const k = tuval.getBoundingClientRect()
  const b = buyutecOlc(isaretci)
  return { x: k.left + b.x, y: k.top + b.y, boyut: b.boyut, kare: b.kare }
}

// --- Yardımcılar -----------------------------------------------------------------
function cizgi(k, x0, y0, x1, y1) {
  k.moveTo(ex(x0, y0), ey(x0, y0))
  k.lineTo(ex(x1, y1), ey(x1, y1))
}

function daire(k, px, py, r) {
  k.beginPath()
  k.arc(px, py, r, 0, TAM_TUR)
}

function karo(k, px, py, r) {
  k.beginPath()
  k.moveTo(px, py - r)
  k.lineTo(px + r, py)
  k.lineTo(px, py + r)
  k.lineTo(px - r, py)
  k.closePath()
}

const kalinlik = (oran, enAz) => Math.max(oran * h, enAz)

// --- Duran katman: kâğıt, dolu alan, taş, kuru duvar --------------------------------
function kenarSay(d, cx, cy) {
  let n = 0
  let yarim = 0
  let yon = null
  const bak = (tur, dx, dy) => {
    if (!tur) return
    n++
    if (tur === KENAR_YARIM) { yarim++; yon = [dx, dy] }
  }
  if (cx > 0) bak(d.yatay[cy * G + cx - 1], -1, 0)
  if (cx < G) bak(d.yatay[cy * G + cx], 1, 0)
  if (cy > 0) bak(d.dikey[(cy - 1) * DG + cx], 0, -1)
  if (cy < Y) bak(d.dikey[cy * DG + cx], 0, 1)
  return { n, yarim, yon }
}

function tabanCiz() {
  const anahtar = [en, boy, dpr, h, ox, oy, cevrik].join(':')
  if (anahtar === tabanAnahtar) return
  tabanAnahtar = anahtar
  if (!taban) taban = document.createElement('canvas')
  taban.width = statik.width
  taban.height = statik.height
  const k = taban.getContext('2d')
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  const gen = (cevrik ? Y : G) * h
  const yuk = (cevrik ? G : Y) * h

  // Kâğıt ve gölgesi
  k.save()
  k.shadowColor = saydam('golge', A.golge)
  k.shadowBlur = C.golgeBulanik * dpr
  k.shadowOffsetY = C.golgeKayma * dpr
  k.fillStyle = R.kagit
  k.fillRect(ox, oy, gen, yuk)
  k.restore()

  // Izgara noktaları: nişan alınabilen köşeler
  k.fillStyle = R['kagit-nokta']
  const nokta = kalinlik(C.nokta, C.noktaEnAz)
  for (let y = 1; y < Y; y++) {
    for (let x = 1; x < G; x++) k.fillRect(ex(x, y) - nokta / 2, ey(x, y) - nokta / 2, nokta, nokta)
  }
}

function statikCiz(d) {
  tabanCiz()
  const k = statikC
  k.setTransform(dpr, 0, 0, dpr, 0, 0)
  k.clearRect(0, 0, en, boy)
  k.drawImage(taban, 0, 0, en, boy)
  const gen = (cevrik ? Y : G) * h
  const yuk = (cevrik ? G : Y) * h

  // Kapanan alan: tuğla örgüsü. Derz çizgileri ekrana göre örülür.
  k.fillStyle = R.tugla
  for (let y = 0; y < Y; y++) {
    for (let x = 0; x < G; x++) if (d.hucre[y * G + x] === HUCRE_DOLU) k.fillRect(ex(x, y), ey(x, y), h, h)
  }
  k.strokeStyle = saydam('derz', A.derz)
  k.lineWidth = kalinlik(C.derz, C.derzEnAz)
  k.lineCap = 'butt'
  k.beginPath()
  for (let y = 0; y < Y; y++) {
    for (let x = 0; x < G; x++) {
      if (d.hucre[y * G + x] !== HUCRE_DOLU) continue
      const px = ex(x, y)
      const py = ey(x, y)
      const sutun = cevrik ? y : x
      const satir = cevrik ? x : y
      k.moveTo(px, py)
      k.lineTo(px + h, py)
      if ((sutun + satir) % 2 === 0) {
        k.moveTo(px, py)
        k.lineTo(px, py + h)
      }
    }
  }
  k.stroke()

  // Taşlar: yontulmuş blok. Üst ve sol kenarı açık, alt ve sağ kenarı koyu pahlıdır.
  for (const t of d.taslar) {
    const px = ex(t.x, t.y)
    const py = ey(t.x, t.y)
    const b = h * 2
    const pah = h * C.tasPah
    k.fillStyle = R.tas
    k.fillRect(px, py, b, b)
    k.fillStyle = R['tas-acik']
    k.beginPath()
    k.moveTo(px, py)
    k.lineTo(px + b, py)
    k.lineTo(px + b - pah, py + pah)
    k.lineTo(px + pah, py + pah)
    k.lineTo(px + pah, py + b - pah)
    k.lineTo(px, py + b)
    k.closePath()
    k.fill()
    k.fillStyle = saydam('murekkep', A.tasGolge)
    k.beginPath()
    k.moveTo(px + b, py + b)
    k.lineTo(px, py + b)
    k.lineTo(px + pah, py + b - pah)
    k.lineTo(px + b - pah, py + b - pah)
    k.lineTo(px + b - pah, py + pah)
    k.lineTo(px + b, py)
    k.closePath()
    k.fill()
  }

  // Sağlam duvar: kesintisiz mürekkep çizgisi
  k.strokeStyle = R.murekkep
  k.lineWidth = kalinlik(C.duvar, C.duvarEnAz)
  k.lineCap = 'square'
  k.beginPath()
  for (let y = 1; y < Y; y++) for (let x = 0; x < G; x++) if (d.yatay[y * G + x] === KENAR_SAGLAM) cizgi(k, x, y, x + 1, y)
  for (let y = 0; y < Y; y++) for (let x = 1; x < G; x++) if (d.dikey[y * DG + x] === KENAR_SAGLAM) cizgi(k, x, y, x, y + 1)
  k.stroke()

  // Yarım duvar: tuğla tuğla, aralıklı. Rengin yanında biçimle de ayrılır.
  k.strokeStyle = R.yarim
  k.lineWidth = kalinlik(C.yarim, C.duvarEnAz)
  k.lineCap = 'butt'
  k.beginPath()
  const bo = C.yarimBosluk
  for (let y = 1; y < Y; y++) for (let x = 0; x < G; x++) if (d.yatay[y * G + x] === KENAR_YARIM) cizgi(k, x + bo, y, x + 1 - bo, y)
  for (let y = 0; y < Y; y++) for (let x = 1; x < G; x++) if (d.dikey[y * DG + x] === KENAR_YARIM) cizgi(k, x, y + bo, x, y + 1 - bo)
  k.stroke()
  // Açık uç: bağlanınca onarım veren yer. İçi boş halka ile gösterilir.
  for (let y = 1; y < Y; y++) {
    for (let x = 1; x < G; x++) {
      const s = kenarSay(d, x, y)
      if (s.n !== 1 || s.yarim !== 1) continue
      daire(k, ex(x, y), ey(x, y), h * C.yarimUc)
      k.fillStyle = R.kagit
      k.fill()
      k.lineWidth = kalinlik(C.yarimUcCizgi, C.derzEnAz)
      k.stroke()
    }
  }

  // Çerçeve: tahtayı saran pişmiş tuğla sırası. Kâğıdın dışında durur, oyun alanını daraltmaz.
  const cerceve = cerceveKalinligi()
  k.strokeStyle = R.tugla
  k.lineWidth = cerceve
  k.lineJoin = 'miter'
  k.strokeRect(ox - cerceve / 2, oy - cerceve / 2, gen + cerceve, yuk + cerceve)
}

// --- Olaylardan efekt -----------------------------------------------------------------
function parcaSac(kx, ky, adet, renkler, hiz, simdi) {
  // Parçacık ekran hücresinde yaşar. Yan yatmış tahtada da aşağı düşer.
  const x = cevrik ? ky : kx
  const y = cevrik ? kx : ky
  for (let i = 0; i < adet; i++) {
    const aci = Math.random() * TAM_TUR
    const v = hiz * (E.hizEnAz + Math.random() * (1 - E.hizEnAz))
    parcaciklar.push({
      x, y, vx: Math.cos(aci) * v, vy: Math.sin(aci) * v - hiz * E.yukariPay,
      bas: simdi, omur: sure('parcacik') * (E.omurEnAz + Math.random() * (1 - E.omurEnAz)),
      boy: E.parcaBoy * (E.boyEnAz + Math.random() * (1 - E.boyEnAz)), don: Math.random() * TAM_TUR, renk: renkler[i % renkler.length],
    })
  }
  if (parcaciklar.length > E.enCokParca) parcaciklar.splice(0, parcaciklar.length - E.enCokParca)
}

/**
 * Kural olayını görsel geri bildirime çevirir.
 * kg: olaydan hemen önceki kesim görünümü. az: az hareket modu.
 */
export function olay(o, kg, az, simdi) {
  if (o.tur === 'kapandi') {
    let sx = 0
    let sy = 0
    const mx = kg ? kg.x : G / 2
    const my = kg ? kg.y : Y / 2
    let enUzak = 1
    const hucreler = o.hucreler.map((i) => {
      const x = i % G
      const y = (i - x) / G
      sx += x + 0.5
      sy += y + 0.5
      const u = Math.abs(x + 0.5 - mx) + Math.abs(y + 0.5 - my)
      if (u > enUzak) enUzak = u
      return { x, y, u }
    })
    if (!az) dolgular.push({ hucreler, enUzak, bas: simdi })
    yazilar.push({ metin: o.etiket, x: sx / hucreler.length, y: sy / hucreler.length, bas: simdi, renk: 'kagit', kontur: 'tugla-koyu', az })
    return
  }
  if (o.tur === 'onarim' && kg) {
    yazilar.push({ metin: o.etiket, x: kg.x, y: kg.y, bas: simdi + sure('hizli'), renk: 'beyaz', kontur: 'islak', az })
    return
  }
  if (az) return
  if (o.tur === 'yikildi' && kg) {
    const [eksi, arti] = o.uzunluklar
    const yatay = kg.eksen === 'y'
    for (let t = -eksi; t <= arti; t += E.yikimAralik) {
      parcaSac(yatay ? kg.x + t : kg.x, yatay ? kg.y : kg.y + t, 1, ['islak', 'islak-acik', 'yarim'], E.yikimHiz, simdi)
    }
    parcaSac(o.x, o.y, E.carpmaParca, ['tehlike', 'islak'], E.carpmaHiz, simdi)
    sarsBas = simdi
    sarsGuc = 1
  } else if (o.tur === 'dayandi') {
    parcaSac(o.x, o.y, E.dayanmaParca, ['murekkep', 'kagit-nokta'], E.tozHiz, simdi)
  } else if (o.tur === 'birakildi' && o.uzunluk > 0) {
    parcaSac(o.x, o.y, E.birakmaParca, ['yarim', 'kagit-nokta'], E.tozHiz, simdi)
  } else if (o.tur === 'sekme') {
    parcaSac(o.x, o.y, E.sekmeParca, ['iz'], E.sekmeHiz, simdi)
  } else if (o.tur === 'hedef') {
    sarsBas = simdi
    sarsGuc = E.hedefSarsinti
  }
}

export function temizle() {
  parcaciklar = []
  yazilar = []
  dolgular = []
  izler = []
  sarsGuc = 0
  statikAnahtar = ''
}

export const efektler = () => ({ parcacik: parcaciklar.length, yazi: yazilar.length, dolgu: dolgular.length, sarsinti: sonSarsinti, ipucu: sonIpucu, yol: sonYol, halka: sonHalka, bag: sonBag })

/** Sürmekte olan bir hareket varsa doğrudur. Döngü buna göre kare çizer. */
export const canli = () => parcaciklar.length + yazilar.length + dolgular.length > 0 || sarsGuc > 0

// --- Kare -----------------------------------------------------------------------------
/**
 * g: { durum, surum, nisan: { x, y, eksen }, bilgi, iz, akis, aski, kademe: { kademe, toplar }, bag, buyutec, ipucu, az }
 * kademe: tehlike kademesi ve her topun kademesi. bag: duvarın bağlanacağı yarım duvar köşeleri. buyutec: tuval içi işaretçi ya da null.
 * aski: kesim sürüyor ama oyun kesildi. Islak duvar ve toplar yerinde durur. Yol izi ve yön oku çizilmez:
 * askıya almak topların yolu hakkında yeni bilgi vermez.
 */
export function ciz(g, simdi) {
  const d = g.durum
  const dt = Math.min(Math.max(simdi - sonCizim, 0), E.enUzunKare) / T.oyun.binMs
  sonCizim = simdi

  const anahtar = [g.surum, d.duvarlar.length, d.dolu, d.sayac.onarim, en, boy, dpr].join(':')
  if (anahtar !== statikAnahtar) {
    statikCiz(d)
    statikAnahtar = anahtar
  }

  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, en, boy)

  // Sarsıntı: ölçülü ve kısa. Az harekette hiç başlamaz.
  let kx = 0
  let ky = 0
  sonSarsinti = 0
  if (sarsGuc > 0) {
    const p = (simdi - sarsBas) / sure('sarsinti')
    if (p >= 1) sarsGuc = 0
    else {
      const g2 = sarsGuc * C.sarsinti * (1 - egri(p))
      kx = Math.sin(p * E.sarsFrekans) * g2
      ky = Math.cos(p * E.sarsFrekans * E.sarsOran) * g2
      sonSarsinti = Math.abs(kx) + Math.abs(ky)
    }
  }
  // Duran katman sayfada kendi tuvalinde durur. Sarsıntıda oynayan katmanla birlikte kayar.
  const kayma = kx || ky ? `translate(${kx}px, ${ky}px)` : 'none'
  if (kayma !== statikKayma) {
    statik.style.setProperty('transform', kayma)
    statikKayma = kayma
  }
  c.save()
  c.translate(kx, ky)

  dolguCiz(simdi)
  const toplar = topListesi(d)
  const kg = kesimGorunumu(d)
  sonIpucu = ''
  sonYol = false
  sonHalka = 0
  sonBag = 0
  if (g.aski) {
    izler = []
  } else if (!g.akis) {
    izler = []
    yolCiz(g, toplar)
    bagCiz(g)
    nisanCiz(g, simdi)
  } else if (!g.az) {
    izBirik(toplar, simdi)
  }
  // Islak duvar ikinci kademeden başlayarak uyarı rengine döner: "bırakın" eşiği.
  if (kg) islakCiz(kg, g.kademe.kademe > 1, simdi)
  topCiz(toplar, g)
  parcaCiz(simdi, dt)
  c.restore()
  yaziCiz(simdi)
  if (g.buyutec && !g.akis && !g.aski) buyutecCiz(g)
}

/**
 * Bağ işareti: nişandan örülecek duvarın değeceği yarım duvar köşesine içi boş karo çizilir.
 * Yalnız duran tahtayı gösterir. Topların yolundan bilgi taşımaz.
 */
function bagCiz(g) {
  if (!g.bag || !g.bag.length) return
  const r = Math.max(h * C.bag, C.bagEnAz)
  c.lineJoin = 'miter'
  for (const k of g.bag) {
    karo(c, ex(k.x, k.y), ey(k.x, k.y), r)
    c.strokeStyle = R.kagit
    c.lineWidth = kalinlik(C.bagCizgi, C.duvarEnAz) * 2
    c.stroke()
    c.strokeStyle = R['tugla-koyu']
    c.lineWidth = kalinlik(C.bagCizgi, C.duvarEnAz)
    c.stroke()
    sonBag++
  }
}

/**
 * Büyüteç: nişanın çevresini parmağın dışında, büyütülmüş gösterir.
 * Çizilmiş karenin bir parçası kutuya kopyalanır. Kutu işaretçiden en az T.buyutec.uzaklik kadar uzaktadır.
 */
function buyutecCiz(g) {
  const b = buyutecOlc(g.buyutec)
  const kaynak = b.boyut / b.zum
  const sinirla = (v, ust) => Math.min(Math.max(v, 0), Math.max(ust, 0))
  const kx = sinirla(ex(g.nisan.x, g.nisan.y) - kaynak / 2, en - kaynak)
  const ky = sinirla(ey(g.nisan.x, g.nisan.y) - kaynak / 2, boy - kaynak)
  c.save()
  c.fillStyle = R.gece
  c.fillRect(b.x, b.y, b.boyut, b.boyut)
  c.drawImage(statik, kx * dpr, ky * dpr, kaynak * dpr, kaynak * dpr, b.x, b.y, b.boyut, b.boyut)
  c.drawImage(tuval, kx * dpr, ky * dpr, kaynak * dpr, kaynak * dpr, b.x, b.y, b.boyut, b.boyut)
  c.lineJoin = 'miter'
  c.strokeStyle = R.murekkep
  c.lineWidth = B.cerceve
  c.strokeRect(b.x + B.cerceve / 2, b.y + B.cerceve / 2, b.boyut - B.cerceve, b.boyut - B.cerceve)
  c.strokeStyle = R.beyaz
  c.lineWidth = B.cerceve / 2
  c.strokeRect(b.x + B.cerceve, b.y + B.cerceve, b.boyut - B.cerceve * 2, b.boyut - B.cerceve * 2)
  c.restore()
}

function dolguCiz(simdi) {
  if (!dolgular.length) return
  const sureDolgu = sure('dolgu')
  const yayilma = sure('dolgu-yayilma')
  dolgular = dolgular.filter((b) => simdi - b.bas < sureDolgu + yayilma)
  for (const b of dolgular) {
    for (const k of b.hucreler) {
      const p = (simdi - b.bas - (k.u / b.enUzak) * yayilma) / sureDolgu
      if (p >= 1) continue
      const a = 1 - egri(Math.max(p, 0))
      // Henüz dolmamış hücrenin üstü kâğıt rengiyle örtülür. Dolarken kısa bir ışık geçer.
      c.fillStyle = saydam(p > 0 ? 'derz' : 'kagit', p > 0 ? a : 1)
      c.fillRect(ex(k.x, k.y), ey(k.x, k.y), h, h)
    }
  }
}

function yolCiz(g, toplar) {
  if (!g.iz) return
  sonYol = true
  const r = kalinlik(C.izNokta, C.izNoktaEnAz)
  g.iz.forEach((iz, i) => {
    const t = toplar[i]
    if (!t) return
    const n = iz.length
    for (let j = 1; j < n; j++) {
      const p = iz[j]
      const dx = p.x - t.x
      const dy = p.y - t.y
      if (dx * dx + dy * dy < (t.r + C.izBosluk) * (t.r + C.izBosluk)) continue
      c.fillStyle = saydam('iz', A.izBas - ((A.izBas - A.izSon) * j) / n)
      daire(c, ex(p.x, p.y), ey(p.x, p.y), r)
      c.fill()
    }
  })
}

function nisanCiz(g, simdi) {
  const { x, y, eksen } = g.nisan
  const b = g.bilgi
  if (!b) return
  const yatay = eksen === 'y'
  const renk = b.gecerli ? 'islak' : 'tehlike'
  // Kılavuz: duvarın varabileceği yer. Kesik çizgi, henüz örülmedi demektir.
  if (b.eksi + b.arti > 0) {
    c.strokeStyle = saydam(renk, A.kilavuz)
    c.lineWidth = kalinlik(C.kilavuz, C.kilavuzEnAz)
    c.lineCap = 'butt'
    c.setLineDash([h * C.kesikDolu, h * C.kesikBos])
    c.beginPath()
    if (yatay) cizgi(c, x - b.eksi, y, x + b.arti, y)
    else cizgi(c, x, y - b.eksi, x, y + b.arti)
    c.stroke()
    c.setLineDash([])
    // Hayalet gösterim: duvar başlangıçtan iki yana büyür ve yeniden başlar.
    // Az harekette duran eşi çizilir: tam boy soluk duvar ve uçlarında dışa bakan ok başları.
    if (g.ipucu && b.gecerli) {
      const p = g.az ? 1 : egri(Math.min(((simdi % sure('ipucu')) / sure('ipucu')) / C.ipucuPay, 1))
      sonIpucu = g.az ? 'duran' : 'hareketli'
      c.strokeStyle = saydam('islak', A.ipucu)
      c.lineWidth = kalinlik(C.islak, C.duvarEnAz)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      const uclar = yatay ? [[x - b.eksi * p, y, -1, 0], [x + b.arti * p, y, 1, 0]] : [[x, y - b.eksi * p, 0, -1], [x, y + b.arti * p, 0, 1]]
      cizgi(c, uclar[0][0], uclar[0][1], uclar[1][0], uclar[1][1])
      c.stroke()
      if (g.az) {
        const k = C.ipucuOk
        c.strokeStyle = R.islak
        c.beginPath()
        for (const [ux, uy, dx, dy] of uclar) {
          if (ux === x && uy === y) continue // bu yöne büyüme yok
          // Ok başı ucun bir adım içinde durur, dışarı bakar.
          const bx = ux - dx * k
          const by = uy - dy * k
          cizgi(c, bx - dx * k - dy * k, by - dy * k - dx * k, bx, by)
          cizgi(c, bx - dx * k + dy * k, by - dy * k + dx * k, bx, by)
        }
        c.stroke()
      }
    }
  }
  // Nişan işareti
  const px = ex(x, y)
  const py = ey(x, y)
  const r = Math.max(h * C.nisan, C.nisanEnAz)
  daire(c, px, py, r)
  c.fillStyle = R[renk]
  c.fill()
  c.strokeStyle = R.beyaz
  c.lineWidth = kalinlik(C.nisanCizgi, C.derzEnAz)
  c.stroke()
  c.beginPath()
  const ic = r * C.nisanIc
  if (b.gecerli) {
    // Eksen çentiği: duvarın hangi yöne büyüyeceğini gösterir.
    const ekranYatay = yatay !== cevrik
    c.moveTo(px - (ekranYatay ? ic : 0), py - (ekranYatay ? 0 : ic))
    c.lineTo(px + (ekranYatay ? ic : 0), py + (ekranYatay ? 0 : ic))
  } else {
    c.moveTo(px - ic, py - ic)
    c.lineTo(px + ic, py + ic)
    c.moveTo(px + ic, py - ic)
    c.lineTo(px - ic, py + ic)
  }
  c.lineCap = 'round'
  c.stroke()
}

function islakCiz(kg, tehlike, simdi) {
  const yatay = kg.eksen === 'y'
  const e = kg.yarilar[0].uzunluk
  const a = kg.yarilar[1].uzunluk
  const uc = (t) => (yatay ? [kg.x + t, kg.y] : [kg.x, kg.y + t])
  const [x0, y0] = uc(-e)
  const [x1, y1] = uc(a)
  const renk = tehlike ? 'tehlike' : 'islak'
  c.lineCap = 'round'
  c.strokeStyle = R[renk]
  c.lineWidth = kalinlik(C.islak, C.duvarEnAz)
  c.beginPath()
  cizgi(c, x0, y0, x1, y1)
  c.stroke()
  // Islaklık: içinden akan açık çizgi
  c.strokeStyle = saydam(tehlike ? 'beyaz' : 'islak-acik', A.islakIc)
  c.lineWidth = kalinlik(C.islakIc, C.derzEnAz)
  c.setLineDash([h * C.islakKesik, h * C.islakKesik])
  c.lineDashOffset = -(simdi / sure('iz')) * h * C.islakAkis
  c.beginPath()
  cizgi(c, x0, y0, x1, y1)
  c.stroke()
  c.setLineDash([])
  c.lineDashOffset = 0
  // Uçlar: büyüyen uç yuvarlak ve açık, dayanan uç köşeli ve koyu.
  kg.yarilar.forEach((yari, j) => {
    const [x, y] = j === 0 ? [x0, y0] : [x1, y1]
    const px = ex(x, y)
    const py = ey(x, y)
    const r = Math.max(h * C.islakUc, C.nisanEnAz * C.islakUcOran)
    if (yari.durum === YARI_BUYUYOR) {
      daire(c, px, py, r)
      c.fillStyle = R.beyaz
      c.fill()
      c.strokeStyle = R[renk]
      c.lineWidth = kalinlik(C.nisanCizgi, C.derzEnAz)
      c.stroke()
    } else if (yari.durum === YARI_DAYANDI) {
      c.fillStyle = R[renk]
      c.fillRect(px - r, py - r, r * 2, r * 2)
    }
  })
}

function izBirik(toplar, simdi) {
  const omur = sure('iz')
  toplar.forEach((t, i) => izler.push({ x: t.x, y: t.y, r: t.r, bas: simdi, cevik: t.tur === 'cevik', i }))
  izler = izler.filter((k) => simdi - k.bas < omur)
  for (const k of izler) {
    const p = (simdi - k.bas) / omur
    c.fillStyle = saydam('murekkep', A.topIz * (1 - egri(p)))
    const r = k.r * h * (1 - p * C.izKuculme)
    if (k.cevik) karo(c, ex(k.x, k.y), ey(k.x, k.y), r)
    else daire(c, ex(k.x, k.y), ey(k.x, k.y), r)
    c.fill()
  }
}

function topCiz(toplar, g) {
  toplar.forEach((t, i) => {
    const px = ex(t.x, t.y)
    const py = ey(t.x, t.y)
    const r = t.r * h
    const hiz = Math.sqrt(t.vx * t.vx + t.vy * t.vy) || 1
    const ux = (cevrik ? t.vy : t.vx) / hiz
    const uy = (cevrik ? t.vx : t.vy) / hiz
    const kademe = g.kademe.toplar[i] || 0
    if (kademe > 0) {
      // Tehlike halkaları: top ıslak duvara yaklaştıkça halka sayısı artar (1, 2, 3).
      // Kademeyi halka sayısı söyler. Renk yalnız ikinci işarettir: ilk kademe mürekkep, sonrası uyarı rengi.
      const cizgi = kalinlik(C.tehlikeCizgi, C.duvarEnAz)
      const ara = Math.max(h * C.halkaAra, cizgi * 2)
      c.strokeStyle = kademe > 1 ? R.tehlike : R.murekkep
      c.lineWidth = cizgi
      c.setLineDash(kademe > 1 ? [] : [h * C.kesikBos, h * C.kesikBos])
      for (let j = 0; j < kademe; j++) {
        daire(c, px, py, r + h * C.tehlikeHalka + j * ara)
        c.stroke()
      }
      c.setLineDash([])
      if (kademe > sonHalka) sonHalka = kademe
    }
    if (t.tur === 'cevik') {
      karo(c, px, py, r)
      c.fillStyle = R.kagit
      c.fill()
      c.strokeStyle = R.murekkep
      c.lineWidth = kalinlik(C.cevikCizgi, C.duvarEnAz)
      c.lineJoin = 'round'
      c.stroke()
      karo(c, px, py, r * C.cevikIc)
      c.fillStyle = R.murekkep
      c.fill()
    } else {
      // Ağır top: kâğıda düşen gölge, mürekkep gövde, ışık halkası ve parlak nokta. Dökme demir bilye gibi durur.
      daire(c, px + r * C.topGolgeKayma, py + r * C.topGolgeKayma, r * C.topGolgeBoy)
      c.fillStyle = saydam('golge', A.topGolge)
      c.fill()
      daire(c, px, py, r)
      c.fillStyle = R.murekkep
      c.fill()
      daire(c, px - r * C.topGolgeKayma, py - r * C.topGolgeKayma, r * C.topIsik)
      c.fillStyle = saydam('beyaz', A.topIsik)
      c.fill()
      daire(c, px - r * C.parlakKayma, py - r * C.parlakKayma, r * C.parlak)
      c.fillStyle = saydam('beyaz', A.parlak)
      c.fill()
    }
    if (!g.akis && !g.aski) {
      // Duran dünyada yön oku: topun gideceği taraf
      const bas = r + h * C.okBosluk
      const son = bas + h * C.ok
      const kanat = h * C.okKanat
      const sx = px + ux * son
      const sy = py + uy * son
      c.strokeStyle = R.murekkep
      c.lineWidth = kalinlik(C.okCizgi, C.duvarEnAz)
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.beginPath()
      c.moveTo(px + ux * bas, py + uy * bas)
      c.lineTo(sx, sy)
      c.moveTo(sx - ux * kanat - uy * kanat, sy - uy * kanat + ux * kanat)
      c.lineTo(sx, sy)
      c.lineTo(sx - ux * kanat + uy * kanat, sy - uy * kanat - ux * kanat)
      c.stroke()
    }
  })
}

function parcaCiz(simdi, dt) {
  if (!parcaciklar.length) return
  parcaciklar = parcaciklar.filter((p) => simdi - p.bas < p.omur)
  for (const p of parcaciklar) {
    p.vy += E.yercekimi * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    const k = (simdi - p.bas) / p.omur
    const b = Math.max(p.boy * h, C.parcaEnAz)
    const px = ox + p.x * h
    const py = oy + p.y * h
    c.save()
    c.translate(px, py)
    c.rotate(p.don + k * E.donme)
    const gorunurluk = 1 - egri(k)
    c.fillStyle = saydam(p.renk, gorunurluk)
    c.fillRect(-b / 2, -b / 2, b, b * E.parcaOran)
    c.restore()
  }
}

function yaziCiz(simdi) {
  if (!yazilar.length) return
  const omur = sure('yazi')
  yazilar = yazilar.filter((y) => simdi - y.bas < omur)
  c.font = yaziTipi(yaziPx)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  for (const y of yazilar) {
    const p = (simdi - y.bas) / omur
    if (p < 0) continue
    const genislik = c.measureText(y.metin).width / 2 + C.yaziPay
    const px = Math.min(Math.max(ex(y.x, y.y), genislik), en - genislik)
    const py = Math.min(Math.max(ey(y.x, y.y) - (y.az ? 0 : egri(p) * h * C.yaziYukselme), yaziPx), boy - yaziPx)
    c.globalAlpha = p < A.yaziKalici ? 1 : 1 - egri((p - A.yaziKalici) / (1 - A.yaziKalici))
    c.lineWidth = C.yaziKontur
    c.strokeStyle = R[y.kontur]
    c.strokeText(y.metin, px, py)
    c.fillStyle = R[y.renk]
    c.fillText(y.metin, px, py)
  }
  c.globalAlpha = 1
}
