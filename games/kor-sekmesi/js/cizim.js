// Kor Sekmesi çizimi. Canvas 2D. Kural durumunu okur, değiştirmez.
// Dünya birimi kural alanıdır (360 x 480). Yazılar ekran biriminde çizilir, 14 CSS pikselin altına inmez.
// Tasarım değerleri js/tokenlar.js ve css/tokenlar.css içinden gelir. Şekil verisi işaretli bölgelerdedir.
import { S, KABUK, OZ, CATLAK, AYNA, GUC } from '../kural/kural.mjs'
import { T, R, saydam, yaziTipi, uzunlukPx, egri } from './tokenlar.js'
import { M } from './metin.js'

const W = S.ALAN_G
const H = S.ALAN_Y
const PX = S.TUGLA_G + S.ARALIK
const PY = S.TUGLA_Y + S.ARALIK
const TAM_TUR = Math.PI * 2
const RAD = Math.PI / T.aci.yarimTur
const ISI = ['isi0', 'isi1', 'isi2', 'isi3', 'isi4']
const PIP = ['isi1', 'isi2', 'isi3', 'isi4', 'korBeyaz']
const sinirla = (v, a, b) => (v < a ? a : v > b ? b : v)

let tuval = null
let c = null
let olcek = 1
let dpr = 1
let yaziPx = T.tuval.yaziEnAz

const parcalar = []
const halkalar = []
const yazilar = []
const parlamalar = new Map()
const topIz = []
const korIz = []
let sonKor = []
let sarsinti = 0
let zaman = 0
let giris = T.giris.bitti
let cubukNabiz = 0
let isi = 0
let azMod = false

export function tuvalKur(el) {
  tuval = el
  c = el.getContext('2d')
}

/** Tuvali kutusuna ve ekran yoğunluğuna göre boyutlar. */
export function boyutla() {
  const k = tuval.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, T.tuval.dprEnCok)
  const g = Math.max(1, Math.round(k.width * dpr))
  const y = Math.max(1, Math.round(k.height * dpr))
  if (tuval.width !== g) tuval.width = g
  if (tuval.height !== y) tuval.height = y
  olcek = k.width / W || 1
  yaziOlc()
}

/** Tuval yazısı kök yazı boyutunu izler. Sahne boy değiştirmese de yazı büyür. */
function yaziOlc() {
  yaziPx = Math.max(T.tuval.yaziEnAz, uzunlukPx('--yazi-kucuk'))
}
let kareSay = 0

// Son karede çizilen işaretler. Test kancası okur: iniş işareti, açı cetveli, hedef ve tav çizildi mi.
const cizilen = { planInis: null, planSon: false, planTam: false, cetvel: false, hedef: 0, tav: 0 }

export const tuvalBilgi = () => ({ yaziPx, olcek, dpr, parcacik: parcalar.length + halkalar.length, sarsinti, yazi: yazilar.length, cizilen: { ...cizilen } })

/** Tuğlanın sol üst köşesi (dünya birimi). */
export function hucre(d, i) {
  const r = Math.floor(i / S.SUTUN)
  return { x: S.KENAR + (i % S.SUTUN) * PX + d.satirOx[r], y: S.UST + r * PY }
}
const orta = (d, i) => {
  const h = hucre(d, i)
  return { x: h.x + S.TUGLA_G / 2, y: h.y + S.TUGLA_Y / 2 }
}

// --- Efektler -----------------------------------------------------------------------------
function sacil(x, y, tarif, renk) {
  for (let n = 0; n < tarif.adet && parcalar.length < T.parca.enCok; n++) {
    const a = Math.random() * TAM_TUR
    const v = tarif.hiz * (0.5 + Math.random() * 0.5)
    parcalar.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - tarif.kalkis, omur: 0, sure: tarif.omur * (0.5 + Math.random() * 0.5), boy: tarif.boy, renk, kare: tarif.kare === true, don: a })
  }
}
function halka(x, y, tarif, renk) {
  if (azMod) return
  halkalar.push({ x, y, omur: 0, renk, ...tarif })
}
function yaziEkle(x, y, metin, renk, buyuk = false) {
  if (yazilar.length >= T.yazi.enCok) yazilar.shift()
  yazilar.push({ x, y, metin, renk, buyuk, omur: 0 })
}

export function efektSifirla() {
  parcalar.length = 0
  halkalar.length = 0
  yazilar.length = 0
  parlamalar.clear()
  topIz.length = 0
  korIz.length = 0
  sarsinti = 0
}

/** Kural olayını görsel geri bildirime çevirir. az: az hareket. ogren: oyuncu hâlâ öğreniyor. */
export function efektOlay(d, e, az, ogren = false) {
  azMod = az
  const P = T.parca
  const HK = T.halka
  switch (e.tur) {
    case 'duvar':
      giris = 0
      parlamalar.clear()
      break
    case 'kabuk': {
      const p = orta(d, e.i)
      if (!az) sacil(p.x, p.y, P.kabuk, 'kul')
      if (!e.kirildi) parlamalar.set(e.i, T.sure.parlama)
      if (e.sira) yaziEkle(p.x, p.y, M.tuval.puan(S.PUAN_OZ * e.sira), 'korSari')
      break
    }
    case 'tav': {
      // Soğuk top özü ısıttı: sarı halka ve kıvılcım. Öğrenen oyuncuya özün üstünde de yazılır.
      const p = orta(d, e.i)
      parlamalar.set(e.i, T.sure.parlama)
      halka(p.x, p.y, HK.tav, 'korSari')
      if (!az) sacil(p.x, p.y, P.tav, 'korSari')
      if (ogren && !yazilar.some((y) => y.metin === M.tuval.tav)) yaziEkle(p.x, p.y, M.tuval.tav, 'korSari')
      break
    }
    case 'red': {
      const p = orta(d, e.i)
      parlamalar.set(e.i, T.sure.parlama)
      halka(p.x, p.y, HK.red, 'ozKenar')
      break
    }
    case 'catlak': {
      const p = orta(d, e.i)
      if (!az) sacil(p.x, p.y, P.kabuk, 'duman')
      yaziEkle(p.x, p.y, M.tuval.bos, 'duman')
      break
    }
    case 'ayna':
      parlamalar.set(e.i, T.sure.parlama)
      break
    case 'oz': {
      const p = orta(d, e.i)
      if (!az) sacil(p.x, p.y, P.oz, e.sira >= S.GUC_ISI ? 'korSari' : 'korTuruncu')
      halka(p.x, p.y, e.guc ? HK.guc : HK.oz, e.guc ? 'guc' : 'korSari')
      yaziEkle(p.x, p.y, e.sogukGuc ? M.tuval.soguk : M.tuval.puan(e.puan), e.sogukGuc ? 'duman' : 'korBeyaz', e.sira >= S.GUC_ISI)
      if (!az) sarsinti = Math.min(T.sarsinti.enCok, sarsinti + T.sarsinti.oz)
      break
    }
    case 'sekme':
      cubukNabiz = 1
      halka(d.top.x, S.CUBUK_Y, HK.sekme, PIP[sinirla(e.no - 1, 0, PIP.length - 1)])
      break
    case 'nisan':
      halka(d.top.x, d.top.y, HK.nisan, 'korSari')
      break
    case 'kor':
      korIz.length = 0
      break
    case 'sondu': {
      // Sönme nedeni üç ayrı biçim alır ve söndüğü yerde yazıyla da söylenir. Az harekette yalnız yazı kalır.
      const ilk = sonKor[0] ?? { x: e.x, y: e.y }
      for (const p of sonKor) {
        if (e.neden === 'kabuk') {
          if (!az) sacil(p.x, p.y, P.kabuk, 'kul')
          halka(p.x, p.y, HK.sonduKabuk, 'kul')
        } else if (e.neden === 'tavan') {
          if (!az) sacil(p.x, p.y, P.duman, 'duman')
          halka(p.x, p.y, HK.sonduTavan, 'korBeyaz')
        } else {
          if (!az) sacil(p.x, p.y, P.duman, 'korTuruncu')
          halka(p.x, p.y, HK.sonduYansima, 'korTuruncu')
          halka(p.x, p.y, HK.sonduYansimaIc, 'korSari')
        }
      }
      if (M.tuval.neden[e.neden]) yaziEkle(ilk.x, ilk.y, M.tuval.neden[e.neden], 'kul')
      sonKor = []
      break
    }
    case 'kacti':
      if (!az) sacil(e.x, H, P.kacti, 'korKoyu')
      halka(e.x, H, HK.oz, 'korKoyu')
      break
    case 'duvar-bitti':
      if (!az) for (const oran of T.senlik.yerler) sacil(W * oran, S.UST + PY * T.senlik.satir, P.senlik, 'korSari')
      halka(W / 2, S.UST + PY * T.senlik.satir, HK.senlik, 'korBeyaz')
      break
  }
}

export function efektIlerle(dt, d, az) {
  if (dt <= 0) return
  zaman += dt
  giris += dt
  for (let n = parcalar.length - 1; n >= 0; n--) {
    const p = parcalar[n]
    p.omur += dt
    if (p.omur >= p.sure) {
      parcalar.splice(n, 1)
      continue
    }
    p.vy += T.parca.yercekimi * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
  }
  for (let n = halkalar.length - 1; n >= 0; n--) {
    halkalar[n].omur += dt
    if (halkalar[n].omur >= halkalar[n].sure) halkalar.splice(n, 1)
  }
  for (let n = yazilar.length - 1; n >= 0; n--) {
    yazilar[n].omur += dt
    if (yazilar[n].omur >= T.yazi.sure) yazilar.splice(n, 1)
  }
  for (const [i, kalan] of parlamalar) {
    if (kalan - dt <= 0) parlamalar.delete(i)
    else parlamalar.set(i, kalan - dt)
  }
  sarsinti *= Math.exp(-dt * T.sarsinti.sonum)
  cubukNabiz = Math.max(0, cubukNabiz - dt / T.sure.cubukNabiz)
  const hedef = d.faz === 'nisan' || d.faz === 'kor' ? 1 : d.top.sekme / d.top.hak
  isi += (hedef - isi) * Math.min(1, dt * T.zemin.isiHiz)
  if (d.faz === 'ucus' && !az) {
    topIz.push({ x: d.top.x, y: d.top.y })
    if (topIz.length > T.iz.boy) topIz.shift()
  } else topIz.length = 0
  if (d.faz === 'kor') {
    d.kor.forEach((b, k) => {
      if (!korIz[k]) korIz[k] = []
      if (b.canli) {
        korIz[k].push({ x: b.x, y: b.y })
        if (korIz[k].length > T.iz.korBoy) korIz[k].shift()
      }
    })
    sonKor = d.kor.map((b) => ({ x: b.x, y: b.y }))
  }
}

// --- Şekil yardımcıları --------------------------------------------------------------------
function kutu(x, y, g, yuk, r) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + g, y, x + g, y + yuk, r)
  c.arcTo(x + g, y + yuk, x, y + yuk, r)
  c.arcTo(x, y + yuk, x, y, r)
  c.arcTo(x, y, x + g, y, r)
  c.closePath()
}
function daire(x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, TAM_TUR)
}
function isima(x, y, r, ad, alfa) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, saydam(ad, alfa))
  g.addColorStop(1, saydam(ad, 0))
  c.fillStyle = g
  daire(x, y, r)
  c.fill()
}

// <cizim-verisi: zemin>
// Fırın duvarının derzleri. Koordinatlar dünya birimidir.
function derzler() {
  c.beginPath()
  for (let y = 24, sira = 0; y < H; y += 24, sira++) {
    c.moveTo(0, y)
    c.lineTo(W, y)
    for (let x = sira % 2 ? 30 : 60; x < W; x += 60) {
      c.moveTo(x, y - 24)
      c.lineTo(x, y)
    }
  }
}
// Ocak ağzındaki közler: [x, y, yarıçap]. Koordinatlar dünya birimidir.
const KOZLER = [[14, 470, 2.2], [41, 474, 1.6], [66, 468, 2.6], [97, 473, 1.8], [124, 469, 2.3], [150, 475, 1.5], [178, 470, 2.8], [205, 474, 1.7], [232, 468, 2.2], [259, 473, 2], [286, 469, 2.5], [313, 474, 1.6], [341, 470, 2.3]]
// </cizim-verisi>

function zeminCiz(az) {
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, R.firinUst)
  g.addColorStop(1, R.firinAlt)
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
  derzler()
  c.strokeStyle = saydam('derz', T.alfa.derz)
  c.lineWidth = T.zemin.derzKalinlik
  c.stroke()
  // Ocak ağzı: ısı arttıkça alttan gelen ışık büyür.
  isima(W / 2, H + T.zemin.isikKayma, T.zemin.isikYaricap, 'korTuruncu', T.alfa.zeminIsik + isi * T.alfa.zeminIsikArti)
  c.fillStyle = saydam('korKoyu', T.alfa.ocak)
  c.fillRect(0, S.CUBUK_Y + S.CUBUK_YUK + T.zemin.ocakPay, W, H)
  KOZLER.forEach(([x, y, r], n) => {
    const nabiz = az ? 1 : 1 - T.alfa.kozNabiz * (0.5 + 0.5 * Math.sin(zaman * T.tempo.koz + n))
    c.fillStyle = saydam(n % 2 ? 'korTuruncu' : 'korSari', T.alfa.koz * nabiz)
    daire(x, y, r)
    c.fill()
  })
  // Kenarlar kararır, göz alanın ortasında kalır.
  const v = c.createRadialGradient(W / 2, H / 2, T.zemin.vinyetIc, W / 2, H / 2, T.zemin.vinyetDis)
  v.addColorStop(0, saydam('firinUst', 0))
  v.addColorStop(1, saydam('firinUst', T.alfa.vinyet))
  c.fillStyle = v
  c.fillRect(0, 0, W, H)
}

// <cizim-verisi: tugla>
// Tuğla şekilleri. Koordinatlar tuğlanın sol üst köşesine göredir (tuğla 40 x 18 birim).
const TG = { kose: 3, isikY: 2, isikYuk: 3, icPay: 3.5, icKose: 1.5, icCizgi: 1.5, kenar: 1.5, vurgu: 2.5 }
function kabukBenekleri(x, y) {
  for (const [bx, by, r] of [[8, 11, 1.3], [19, 6, 1], [30, 12, 1.5], [34, 5, 0.9]]) {
    daire(x + bx, y + by, r)
    c.fill()
  }
}
function elmas(mx, my, g, yuk) {
  c.beginPath()
  c.moveTo(mx, my - yuk)
  c.lineTo(mx + g, my)
  c.lineTo(mx, my + yuk)
  c.lineTo(mx - g, my)
  c.closePath()
}
const ELMAS = { g: 8, yuk: 5.5, icG: 3.6, icYuk: 2.4 }
function catlakYolu(x, y) {
  c.beginPath()
  c.moveTo(x + 9, y + 1)
  c.lineTo(x + 15, y + 7)
  c.lineTo(x + 12, y + 10)
  c.lineTo(x + 20, y + 17)
  c.moveTo(x + 15, y + 7)
  c.lineTo(x + 24, y + 4)
}
function aynaSeritleri(x, y) {
  c.beginPath()
  for (const bx of [4, 16, 28]) {
    c.moveTo(x + bx, y + 18)
    c.lineTo(x + bx + 10, y)
    c.lineTo(x + bx + 15, y)
    c.lineTo(x + bx + 5, y + 18)
    c.closePath()
  }
}
// Tav işareti: özün iki yanında yukarı bakan çift çentik (ısı dalgası). Renge bağlı kalmadan ayırt edilir.
function tavCentikleri(x, y) {
  c.beginPath()
  for (const bx of [3, 32]) {
    for (const by of [8, 14]) {
      c.moveTo(x + bx, y + by)
      c.lineTo(x + bx + 2.5, y + by - 4)
      c.lineTo(x + bx + 5, y + by)
    }
  }
}
// Güç simgeleri. Merkez (mx, my). İkiz: iki nokta. Geniş: çift uçlu ok. Ağır: dolu yamuk. Artı bir: artı.
function gucSimgesi(g, mx, my) {
  c.beginPath()
  if (g === GUC.IKIZ) {
    c.arc(mx - 5, my, 3.2, 0, TAM_TUR)
    c.moveTo(mx + 8.2, my)
    c.arc(mx + 5, my, 3.2, 0, TAM_TUR)
    c.fill()
  } else if (g === GUC.GENIS) {
    c.moveTo(mx - 11, my)
    c.lineTo(mx - 6, my - 5)
    c.lineTo(mx - 6, my - 1.6)
    c.lineTo(mx + 6, my - 1.6)
    c.lineTo(mx + 6, my - 5)
    c.lineTo(mx + 11, my)
    c.lineTo(mx + 6, my + 5)
    c.lineTo(mx + 6, my + 1.6)
    c.lineTo(mx - 6, my + 1.6)
    c.lineTo(mx - 6, my + 5)
    c.closePath()
    c.fill()
  } else if (g === GUC.AGIR) {
    c.moveTo(mx - 4, my - 5)
    c.lineTo(mx + 4, my - 5)
    c.lineTo(mx + 8, my + 5)
    c.lineTo(mx - 8, my + 5)
    c.closePath()
    c.fill()
  } else {
    c.rect(mx - 6, my - 1.8, 12, 3.6)
    c.rect(mx - 1.8, my - 6, 3.6, 12)
    c.fill()
  }
}
// </cizim-verisi>

function tuglaCiz(d, i, onizlenen, az) {
  const tur = d.tur[i]
  const h = hucre(d, i)
  let { x, y } = h
  let alfa = 1
  if (!az && giris < T.giris.bitti) {
    const t = egri(sinirla((giris - i * T.giris.kademe) / T.giris.sure, 0, 1))
    y -= (1 - t) * T.giris.yukseklik
    alfa = t
    if (alfa <= 0) return
  }
  const parla = parlamalar.has(i) ? parlamalar.get(i) / T.sure.parlama : 0
  if (parla > 0 && !az) x += Math.sin(parla * TAM_TUR * T.titreme.tur) * T.titreme.genlik * parla
  const mx = x + S.TUGLA_G / 2
  const my = y + S.TUGLA_Y / 2
  c.globalAlpha = alfa
  if (tur === KABUK) {
    const kalin = d.kat[i] > 1
    c.fillStyle = kalin ? R.kabukKalin : R.kabuk
    kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
    c.fill()
    c.fillStyle = saydam('kabukIsik', kalin ? T.alfa.kabukIsikKalin : T.alfa.kabukIsik)
    kutu(x + TG.isikY, y + TG.isikY, S.TUGLA_G - TG.isikY * 2, TG.isikYuk, TG.icKose)
    c.fill()
    c.fillStyle = R.kabukBenek
    kabukBenekleri(x, y)
    if (kalin) {
      // Kalın kabuk: içte ikinci bir çerçeve. Renge bağlı kalmadan ayırt edilir.
      c.strokeStyle = R.kabukIsik
      c.lineWidth = TG.icCizgi
      kutu(x + TG.icPay, y + TG.icPay, S.TUGLA_G - TG.icPay * 2, S.TUGLA_Y - TG.icPay * 2, TG.icKose)
      c.stroke()
    }
  } else if (tur === OZ || tur === CATLAK) {
    const g = d.guc[i]
    const tavli = tur === OZ && d.tav[i] > 0
    c.fillStyle = R.oz
    kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
    c.fill()
    c.strokeStyle = tavli ? R.korTuruncu : g ? R.gucKoyu : R.ozKenar
    c.lineWidth = tavli ? T.tav.kalinlik : TG.kenar
    kutu(x + TG.kenar / 2, y + TG.kenar / 2, S.TUGLA_G - TG.kenar, S.TUGLA_Y - TG.kenar, TG.kose)
    c.stroke()
    const nabiz = az ? 1 : 1 - T.alfa.ozNabiz * (0.5 + 0.5 * Math.sin(zaman * T.tempo.oz + i))
    if (g) {
      isima(mx, my, T.tugla.gucHale, 'guc', T.alfa.gucHale * nabiz)
      c.fillStyle = R.guc
      gucSimgesi(g, mx, my)
    } else {
      isima(mx, my, T.tugla.ozHale, 'korTuruncu', T.alfa.ozHale * nabiz)
      c.fillStyle = tur === CATLAK ? R.korKoyu : R.korTuruncu
      elmas(mx, my, ELMAS.g, ELMAS.yuk)
      c.fill()
      c.fillStyle = tur === CATLAK ? R.korKirmizi : R.korSari
      elmas(mx, my, ELMAS.icG, ELMAS.icYuk)
      c.fill()
      if (tur === CATLAK) {
        c.strokeStyle = R.kul
        c.lineWidth = TG.icCizgi
        catlakYolu(x, y)
        c.stroke()
      }
    }
    if (tavli) {
      // Isınan öz: sarı hale, turuncu çerçeve ve iki yanda çift çentik.
      cizilen.tav++
      isima(mx, my, T.tav.hale, 'korSari', T.alfa.tavHale * nabiz)
      c.strokeStyle = R.korSari
      c.lineWidth = T.tav.kalinlik
      c.lineCap = 'round'
      c.lineJoin = 'round'
      tavCentikleri(x, y)
      c.stroke()
    }
    if (parla > 0) {
      // Öz topu geri itti: kısa bir kalkan parlaması.
      c.strokeStyle = saydam('korBeyaz', parla)
      c.lineWidth = TG.vurgu
      kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
      c.stroke()
    }
  } else if (tur === AYNA) {
    c.fillStyle = R.ayna
    kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
    c.fill()
    c.save()
    kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
    c.clip()
    c.fillStyle = saydam('aynaIsik', T.alfa.aynaSerit + parla * T.alfa.aynaParla)
    aynaSeritleri(x, y)
    c.fill()
    c.restore()
    c.strokeStyle = R.aynaKoyu
    c.lineWidth = TG.kenar
    kutu(x + TG.kenar / 2, y + TG.kenar / 2, S.TUGLA_G - TG.kenar, S.TUGLA_Y - TG.kenar, TG.kose)
    c.stroke()
  }
  if (onizlenen) {
    // Nişan çizgisinin kıracağı öz. Güç özünde çerçeve sonucu söyler:
    // kalın ve düz çerçeve gücü alır, kesik çerçeve soğuk kırılır.
    c.fillStyle = saydam('korSari', T.alfa.onizleDolgu)
    kutu(x, y, S.TUGLA_G, S.TUGLA_Y, TG.kose)
    c.fill()
    c.strokeStyle = onizlenen === 'alir' ? R.guc : onizlenen === 'soguk' ? R.kul : R.korBeyaz
    c.lineWidth = onizlenen === 'alir' ? T.nisan.gucHalka : TG.vurgu
    if (onizlenen === 'soguk') c.setLineDash(T.nisan.sogukDesen)
    c.stroke()
    c.setLineDash([])
  }
  c.globalAlpha = 1
}

// <cizim-verisi: cubuk>
// Çubuk ve sekme sayacı. Ölçüler dünya birimidir.
const CB = { kose: 5, isikYuk: 3, pipDolu: 3.6, pipBos: 1.8, esneme: 3, haleEk: 14, okUzak: 16, okBoy: 7, okKalinlik: 3, okSalinim: 4 }
function okYolu(x, y, yon) {
  c.beginPath()
  c.moveTo(x, y - CB.okBoy)
  c.lineTo(x + yon * CB.okBoy, y)
  c.lineTo(x, y + CB.okBoy)
}
// </cizim-verisi>

function cubukCiz(d, az, okGoster) {
  const sicak = d.faz === 'nisan' || d.faz === 'kor'
  const g = d.cubukG
  const x = d.cubukX - g / 2
  const y = S.CUBUK_Y + (az ? 0 : cubukNabiz * CB.esneme)
  const my = y + S.CUBUK_YUK / 2
  if (sicak) isima(d.cubukX, my, g / 2 + CB.haleEk, 'korTuruncu', T.alfa.cubukHale)
  c.fillStyle = R.cubuk
  kutu(x, y, g, S.CUBUK_YUK, CB.kose)
  c.fill()
  c.fillStyle = saydam('cubukIsik', T.alfa.cubukIsik)
  kutu(x + CB.isikYuk, y + 1, g - CB.isikYuk * 2, CB.isikYuk, 1)
  c.fill()
  // Sekme sayacı: her değişte bir göz dolar. Dolu göz büyük, boş göz küçüktür.
  const hak = d.top.hak
  const dolu = sicak ? hak : d.top.sekme
  const ara = g / (hak + 1)
  for (let n = 0; n < hak; n++) {
    const px = x + ara * (n + 1)
    if (n < dolu) {
      c.fillStyle = R[PIP[Math.min(n, PIP.length - 1)]]
      daire(px, my, CB.pipDolu)
    } else {
      c.fillStyle = R.pipSonuk
      daire(px, my, CB.pipBos)
    }
    c.fill()
  }
  if (okGoster) {
    const kay = az ? 0 : Math.sin(zaman * T.tempo.ok) * CB.okSalinim
    c.strokeStyle = saydam('korSari', T.alfa.ok)
    c.lineWidth = CB.okKalinlik
    c.lineCap = 'round'
    c.lineJoin = 'round'
    okYolu(x - CB.okUzak - kay, my, -1)
    c.stroke()
    okYolu(x + g + CB.okUzak + kay, my, 1)
    c.stroke()
  }
}

function topCiz(d, az) {
  const t = d.top
  const seviye = sinirla(t.sekme, 0, ISI.length - 1)
  const ad = ISI[seviye]
  if (topIz.length > 1) {
    for (let n = 1; n < topIz.length; n++) {
      const oran = n / topIz.length
      c.fillStyle = saydam(ad, oran * T.alfa.iz)
      daire(topIz[n].x, topIz[n].y, S.TOP_R * oran * T.iz.oran)
      c.fill()
    }
  }
  isima(t.x, t.y, S.TOP_R * (T.top.hale + seviye * T.top.haleArti), ad, T.alfa.hale)
  c.fillStyle = R[ad]
  daire(t.x, t.y, S.TOP_R)
  c.fill()
  c.fillStyle = saydam('korBeyaz', T.alfa.topIsik)
  daire(t.x - S.TOP_R * T.top.isikKayma, t.y - S.TOP_R * T.top.isikKayma, S.TOP_R * T.top.isikOran)
  c.fill()
  // Güç taşıyan top: çevresinde kısa yaylar. Yay sayısı güç sayısıdır.
  let sira = 0
  for (const g of [GUC.IKIZ, GUC.GENIS, GUC.AGIR, GUC.ARTI]) {
    if (!(t.gucler & (1 << g))) continue
    c.strokeStyle = R.guc
    c.lineWidth = T.top.gucKalinlik
    c.beginPath()
    const bas = (az ? 0 : zaman * T.tempo.guc) + sira * Math.PI
    c.arc(t.x, t.y, S.TOP_R + T.top.gucPay, bas, bas + T.top.gucYay)
    c.stroke()
    sira++
  }
}

function korCiz(x, y, rh, az) {
  const nabiz = az ? 1 : 1 + Math.sin(zaman * T.tempo.kor) * T.kor.nabiz
  isima(x, y, rh * T.kor.haleKat * nabiz, 'korTuruncu', T.alfa.korHale)
  isima(x, y, rh * T.kor.icKat * nabiz, 'korSari', T.alfa.korIc)
  c.fillStyle = R.korBeyaz
  daire(x, y, S.KOR_CEKIRDEK_R)
  c.fill()
}

function korIzCiz() {
  c.lineCap = 'round'
  for (const iz of korIz) {
    if (!iz) continue
    for (let n = 1; n < iz.length; n++) {
      const oran = n / iz.length
      c.strokeStyle = saydam(oran > 0.5 ? 'korSari' : 'korTuruncu', oran * T.alfa.korIz)
      c.lineWidth = T.kor.izKalinlik * oran
      c.beginPath()
      c.moveTo(iz[n - 1].x, iz[n - 1].y)
      c.lineTo(iz[n].x, iz[n].y)
      c.stroke()
    }
  }
}

function nisanCiz(d, on, az) {
  const t = d.top
  const N = T.nisan
  c.lineCap = 'round'
  // Yelpaze: her çentik bir açıdır.
  for (let a = -S.NISAN_ACI; a <= S.NISAN_ACI; a += S.NISAN_CENTIK) {
    const sx = Math.sin(a * RAD)
    const cy = -Math.cos(a * RAD)
    const secili = a === d.nisanAci
    const dis = secili ? N.disSecili : a % N.buyukAdim === 0 ? N.disBuyuk : N.dis
    c.strokeStyle = secili ? R.korBeyaz : saydam('yazi', T.alfa.centik)
    c.lineWidth = secili ? N.kalinSecili : N.kalinCentik
    c.beginPath()
    c.moveTo(t.x + sx * N.ic, t.y + cy * N.ic)
    c.lineTo(t.x + sx * dis, t.y + cy * dis)
    c.stroke()
  }
  if (!on) return
  const yol = on.tamYol ? on.noktalar : on.noktalar.slice(0, 2)
  const ciz = (noktalar, alfa) => {
    c.strokeStyle = saydam('korSari', alfa)
    c.lineWidth = N.kalinlik
    c.setLineDash(N.desen)
    c.lineDashOffset = az ? 0 : -zaman * N.akis
    c.beginPath()
    noktalar.forEach((p, n) => (n ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)))
    c.stroke()
    c.setLineDash([])
  }
  ciz(yol, T.alfa.nisanYol)
  const son = yol[yol.length - 1]
  c.strokeStyle = R.korBeyaz
  c.lineWidth = N.kalinCentik
  daire(son.x, son.y, N.sonHalka)
  c.stroke()
  if (t.gucler & (1 << GUC.IKIZ)) {
    // İkiz: ayna çizginin başlangıcı.
    const a = -d.nisanAci * RAD
    ciz([{ x: t.x, y: t.y }, { x: t.x + Math.sin(a) * N.ikizBoy, y: t.y - Math.cos(a) * N.ikizBoy }], T.alfa.nisanIkiz)
  }
}

/**
 * Duran topun fırlatış planı. İnce noktalı çizgi: kor yolundan ince ve soluktur.
 * İlk duvarlarda yolun tamamı, sonra yalnız ilk değişe kadarki parça çizilir. İniş işareti hep çizilir.
 * Son hazırlık fırlatışında iniş işareti biçim değiştirir: dolu göz ve üç çentik. Kor oradan atılır.
 */
function firlatYolCiz(yol, az) {
  const noktalar = yol.tamYol ? yol.yol : yol
  c.strokeStyle = saydam('yazi', T.alfa.firlatYol)
  c.lineWidth = T.yol.kalinlik
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.setLineDash(T.yol.desen)
  c.lineDashOffset = az ? 0 : -zaman * T.nisan.akis
  c.beginPath()
  c.moveTo(noktalar[0].x, noktalar[0].y)
  for (let n = 1; n < noktalar.length; n++) c.lineTo(noktalar[n].x, noktalar[n].y)
  c.stroke()
  c.setLineDash([])
  c.fillStyle = saydam('yazi', T.alfa.firlatYol)
  daire(yol[1].x, yol[1].y, T.yol.uc)
  c.fill()
  cizilen.planTam = yol.tamYol
  if (yol.inis == null) return
  const x = yol.inis
  const y = S.CUBUK_Y - S.TOP_R
  const PL = T.plan
  cizilen.planInis = x
  cizilen.planSon = yol.son
  if (yol.son) {
    isima(x, y, PL.sonHale, 'korSari', T.alfa.planHale)
    c.strokeStyle = saydam('korSari', T.alfa.planSon)
    c.lineWidth = PL.sonKalinlik
    for (const a of [-PL.sonAci, 0, PL.sonAci]) {
      const sx = Math.sin(a * RAD)
      const cy = -Math.cos(a * RAD)
      c.beginPath()
      c.moveTo(x + sx * PL.sonIc, y + cy * PL.sonIc)
      c.lineTo(x + sx * PL.sonDis, y + cy * PL.sonDis)
      c.stroke()
    }
    c.fillStyle = saydam('korSari', T.alfa.planSon)
    daire(x, y, PL.sonYaricap)
    c.fill()
  } else {
    c.strokeStyle = saydam('yazi', T.alfa.plan)
    c.lineWidth = PL.kalinlik
    c.beginPath()
    c.moveTo(x, y - PL.yaricap - PL.cizgiBoy)
    c.lineTo(x, y - PL.yaricap)
    c.stroke()
    daire(x, y, PL.yaricap)
    c.stroke()
  }
}

/** Açı cetveli: nişanda sahnenin üstünde. Her çentiğin sabit yeri vardır, seçili çentik uzun ve üçgenlidir. */
function cetvelCiz(d) {
  const CT = T.cetvel
  const adet = (2 * S.NISAN_ACI) / S.NISAN_CENTIK + 1
  const aralik = W / adet
  c.fillStyle = saydam('firinUst', T.alfa.cetvelZemin)
  c.fillRect(0, 0, W, S.UST)
  c.lineCap = 'round'
  for (let k = 0; k < adet; k++) {
    const a = k * S.NISAN_CENTIK - S.NISAN_ACI
    const x = (k + 0.5) * aralik
    const secili = a === d.nisanAci
    const boy = secili ? CT.boySecili : a % T.nisan.buyukAdim === 0 ? CT.boyBuyuk : CT.boy
    c.strokeStyle = secili ? R.korBeyaz : saydam('yazi', T.alfa.cetvel)
    c.lineWidth = secili ? CT.kalinSecili : CT.kalin
    c.beginPath()
    c.moveTo(x, CT.orta - boy / 2)
    c.lineTo(x, CT.orta + boy / 2)
    c.stroke()
    if (secili) {
      c.fillStyle = R.korSari
      c.beginPath()
      c.moveTo(x, CT.orta + boy / 2 + CT.ucgenPay)
      c.lineTo(x - CT.ucgen, CT.orta + boy / 2 + CT.ucgenPay + CT.ucgen)
      c.lineTo(x + CT.ucgen, CT.orta + boy / 2 + CT.ucgenPay + CT.ucgen)
      c.closePath()
      c.fill()
    }
  }
  cizilen.cetvel = true
}

/** Duvar hedefi: sağ üstte top gözleri. Hedef kadar halka vardır, biten her top bir gözü doldurur. Yazısı yaziCiz içindedir. */
function hedefCiz(d) {
  const HD = T.hedef
  const giden = d.duvarTop
  c.lineWidth = HD.kalinlik
  for (let n = 0; n < d.hedef; n++) {
    const x = W - HD.kenar - HD.goz - (d.hedef - 1 - n) * HD.gozAra
    daire(x, HD.orta, HD.goz)
    if (n < giden) {
      c.fillStyle = saydam('korSari', T.alfa.hedef)
      c.fill()
    } else {
      c.strokeStyle = saydam('yazi', T.alfa.hedef)
      c.stroke()
    }
  }
  // Hedefi aşan toplar küçük sönük noktalardır.
  const fazla = Math.min(HD.fazla, Math.max(0, giden - d.hedef))
  c.fillStyle = saydam('yazi', T.alfa.hedefSonuk)
  for (let n = 0; n < fazla; n++) {
    daire(W - HD.kenar - HD.goz - (d.hedef + n) * HD.gozAra, HD.orta, HD.fazlaGoz)
    c.fill()
  }
  cizilen.hedef = d.hedef
}

/** İniş işareti: topun ineceği yerde halka ve üstünde kısa kesik çizgi. */
function inisCiz(x, az) {
  const y = S.CUBUK_Y - S.TOP_R
  const nabiz = az ? 1 : 1 + Math.sin(zaman * T.tempo.inis) * T.inis.nabiz
  c.lineWidth = T.inis.kalinlik
  c.strokeStyle = saydam('yazi', T.alfa.inisCizgi)
  c.setLineDash(T.inis.desen)
  c.beginPath()
  c.moveTo(x, y - T.inis.yaricap - T.inis.cizgiBoy)
  c.lineTo(x, y - T.inis.yaricap)
  c.stroke()
  c.setLineDash([])
  c.strokeStyle = saydam('korSari', T.alfa.inis)
  daire(x, y, T.inis.yaricap * nabiz)
  c.stroke()
}

function efektCiz() {
  for (const p of parcalar) {
    const kalan = 1 - p.omur / p.sure
    c.fillStyle = saydam(p.renk, kalan)
    if (p.kare) c.fillRect(p.x - p.boy / 2, p.y - p.boy / 2, p.boy, p.boy)
    else {
      daire(p.x, p.y, p.boy * (0.5 + kalan * 0.5))
      c.fill()
    }
  }
  for (const h of halkalar) {
    const t = egri(h.omur / h.sure)
    const kalan = 1 - t
    c.strokeStyle = saydam(h.renk, kalan)
    c.lineWidth = h.kalinlik * kalan + T.halka.enAzKalinlik
    daire(h.x, h.y, h.r0 + (h.r1 - h.r0) * t)
    c.stroke()
  }
}

function yaziCiz(hedefMetni) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  const gen = tuval.width / dpr
  // Üst şeritte duvar hedefi yazılıysa uçan yazılar onun altında kalır: iki yazı üst üste binmez.
  let seritAlt = 0
  if (hedefMetni) {
    // Duvar hedefi: sol üstte, tuğlaların üstündeki boş şeritte.
    c.font = yaziTipi(yaziPx)
    c.textAlign = 'left'
    c.globalAlpha = T.alfa.hedef
    c.strokeStyle = R.yaziKontur
    c.lineWidth = T.yazi.kontur
    const hy = Math.max(T.hedef.orta * olcek, yaziPx / 2 + 1)
    c.strokeText(hedefMetni, T.hedef.kenar * olcek, hy)
    c.fillStyle = R.yazi
    c.fillText(hedefMetni, T.hedef.kenar * olcek, hy)
    c.globalAlpha = 1
    seritAlt = hy + yaziPx / 2
  }
  c.textAlign = 'center'
  for (const y of yazilar) {
    const t = y.omur / T.yazi.sure
    const px = yaziPx * (y.buyuk ? T.yazi.buyukKat : 1)
    c.font = yaziTipi(px)
    const yarim = c.measureText(y.metin).width / 2 + T.yazi.kenarPayi
    const x = sinirla(y.x * olcek, yarim, gen - yarim)
    // Tavanda sönen korun yazısı sahnenin üstünden taşmaz.
    const yy = Math.max(seritAlt + px / 2 + T.yazi.kenarPayi, y.y * olcek - (azMod ? 0 : egri(t) * T.yazi.yukselme))
    c.globalAlpha = t < T.yazi.solmaBas ? 1 : sinirla(1 - (t - T.yazi.solmaBas) / (1 - T.yazi.solmaBas), 0, 1)
    c.strokeStyle = R.yaziKontur
    c.lineWidth = T.yazi.kontur
    c.strokeText(y.metin, x, yy)
    c.fillStyle = R[y.renk]
    c.fillText(y.metin, x, yy)
  }
  c.globalAlpha = 1
}

/**
 * Bir kare çizer.
 * g: { d, onizleme, az, okGoster, firlatYol, inis }
 */
export function ciz(g) {
  const { d, onizleme, az } = g
  if (++kareSay % T.tuval.yaziYenile === 0) yaziOlc()
  cizilen.planInis = null
  cizilen.planSon = false
  cizilen.planTam = false
  cizilen.cetvel = false
  cizilen.hedef = 0
  cizilen.tav = 0
  const k = dpr * olcek
  c.setTransform(k, 0, 0, k, 0, 0)
  // Sarsıntı kenarda eski kareyi bırakmasın diye önce bütün alan boyanır.
  c.fillStyle = R.firinUst
  c.fillRect(0, 0, W, H)
  if (!az && sarsinti > T.sarsinti.esik) c.translate((Math.random() - 0.5) * 2 * sarsinti, (Math.random() - 0.5) * 2 * sarsinti)
  zeminCiz(az)
  const nisan = d.faz === 'nisan'
  const kirilan = nisan && onizleme && onizleme.tamYol ? onizleme.kirilan : null
  const isaret = (i) => (!kirilan || !kirilan.includes(i) ? false : onizleme.gucAlan.includes(i) ? 'alir' : onizleme.gucSoguk.includes(i) ? 'soguk' : true)
  for (let i = 0; i < d.tur.length; i++) if (d.tur[i]) tuglaCiz(d, i, isaret(i), az)
  if (nisan) {
    // Zaman durdu: alan kararır, kor ve nişan öne çıkar.
    c.fillStyle = saydam('firinUst', T.alfa.nisanPerde)
    c.fillRect(0, 0, W, H)
    if (kirilan) for (const i of kirilan) if (d.tur[i]) tuglaCiz(d, i, isaret(i), az)
  }
  efektCiz()
  cubukCiz(d, az, g.okGoster)
  if (d.faz === 'kor') {
    korIzCiz()
    for (const b of d.kor) if (b.canli) korCiz(b.x, b.y, b.rh, az)
  } else if (nisan) {
    cetvelCiz(d)
    nisanCiz(d, onizleme, az)
    korCiz(d.top.x, d.top.y, S.KOR_HAR_R * (d.top.gucler & (1 << GUC.GENIS) ? S.GENIS_KOR_KAT : 1), az)
  } else if (d.faz !== 'bitti') {
    if (g.firlatYol) firlatYolCiz(g.firlatYol, az)
    if (g.inis) inisCiz(g.inis.x, az)
    topCiz(d, az)
  }
  // Hedef nişanda gizlenir: üst şerit o sırada açı cetvelidir.
  const hedefGoster = !nisan && d.faz !== 'bitti'
  if (hedefGoster) hedefCiz(d)
  yaziCiz(hedefGoster ? M.tuval.hedef(d.hedef) : '')
}
