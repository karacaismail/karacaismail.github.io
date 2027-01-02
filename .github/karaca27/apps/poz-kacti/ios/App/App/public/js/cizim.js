// Sahne çizimi. Kural bilgisini kural.mjs verir. Renkler tokenlardan okunur.
// Dünya birimi prototiple aynıdır: fotoğraf alanı 600 birim genişliktedir, yer çizgisi y = 413.
import { gorunum, jump, karakter, pencereler, SABITLER, MARTI } from '../kural/kural.mjs'
import { kademe } from '../kural/netlik.mjs'
// Arayüz değerleri (etiket, çizgi, saydamlık, tempo) js/tokenlar.js içindedir.
// Bu dosyada sayı yalnız şekil verisi bölgelerinde durur: orası illüstrasyonun koordinatlarıdır.
// Bölgelerin listesi ve gerekçesi test/token-denetim.mjs içindedir.
import { R, saydam, kokOlcek, sure, egri, yaziTipi, uzunluk, T } from './tokenlar.js'
import { M } from './metin.js'

const PI = Math.PI
const E = T.etiket
const A = T.alfa
const TEMPO = T.tempo

// <cizim-verisi: dunya>
const EN = 600 // fotoğraf alanının genişliği
const FOTO_BOY = 500 // 6:5 fotoğrafın yüksekliği
const YER = 413
const SICRAMA = 173 // tepe anında karakterin yerden yüksekliği
// Sıçrayışın tepesinde en yüksek çizim: sivri külah 398, Tekir'in simidi 389 birim (ölçek 1).
const TEPE = 404
// Martı süzülürken gövdesi karakterlerin tepesinden yukarıdadır. Şapkasının ucu 550 birimdir.
const MARTI_SEYIR = 460
const MARTI_DALIS = 240
const MARTI_TEPE = 556
const ALT_BIRIM = 26 // yer ile etiket arası
export const MARTI_HIZ = 0.15 // dünya birimi / ms. Geçerli yarı aralık (500 ms) sütun yarı genişliğine (75) eşittir.
// Donmuş yüzün ve bekleyen martının kutusu. Önizleme bu kutulara girmez.
const YUZ = { yari: 58, ust: 140, alt: 45 }
const MARTI_KUTU = { yari: 100, ust: 92, alt: 52 }
// Tekir sepetin içinden çıkar: sepet ağzının yüksekliği ve kedinin ölçeği.
const SEPET = { agiz: 45, olcek: 0.89 }
// </cizim-verisi>

let c = null

// --- Temel çizim yardımcıları ------------------------------------------------
// <cizim-verisi: yardimci>
function boya(f, b, l) {
  if (f) {
    c.fillStyle = f
    c.fill()
  }
  if (b) {
    c.lineWidth = l
    c.strokeStyle = b
    c.stroke()
  }
}
function kutu(x, y, w, h, r, f, b = null, l = 4) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  boya(f, b, l)
}
function yol(a, f = null, b = null, l = 4) {
  const p = new Path2D(a)
  if (f) {
    c.fillStyle = f
    c.fill(p)
  }
  if (b) {
    c.strokeStyle = b
    c.lineWidth = l
    c.stroke(p)
  }
}
function elips(x, y, w, h, f, b = null, l = 4, rot = 0) {
  c.beginPath()
  c.ellipse(x, y, Math.max(0.1, w), Math.max(0.1, h), rot, 0, 2 * PI)
  boya(f, b, l)
}
function cizgi(x, y, u, v, k, l = 3) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = k
  c.lineWidth = l
  c.stroke()
}
const YILDIZ = 'M0 -12 Q2 -2 10 0 Q2 2 0 12 Q-2 2 -10 0 Q-2 -2 0 -12Z'
// </cizim-verisi>

// --- Yerleşim ------------------------------------------------------------------
let olcer = null
function yaziEni(metin, px) {
  if (!olcer) olcer = document.createElement('canvas').getContext('2d')
  olcer.font = yaziTipi(px)
  return olcer.measureText(metin).width
}
const simgeEni = (px) => px * E.simgeOran
const etiketBoyu = (px) => px + E.dikeyDolgu

// Bir sütun etiketinin alabileceği en geniş kutu. Yerleşim buna göre satır ayırır.
function enGenisEtiket(px) {
  let en = 0
  for (const m of [...M.adlar, ...M.meslekler]) en = Math.max(en, yaziEni(m, px))
  for (const m of [...M.meslekler, ...M.kademe, M.etiket.havada, M.etiket.yerde, M.etiket.bos, M.etiket.kacti, M.etiket.yanlis, M.sure(E.enGenisAnMs)]) en = Math.max(en, yaziEni(m, px) + simgeEni(px))
  return en + E.dolgu * 2
}

// Etiket kutusunu tuvalin içinde tutar.
function kutuSinirla(merkez, en, W) {
  const x0 = Math.max(E.kenarPayi, Math.min(W - E.kenarPayi - en, merkez - en / 2))
  return [x0, x0 + en]
}

// Etiketler sığmazsa yazı küçülmez ve sıkışmaz. Sütunlar sırayla alt satıra iner.
function satirSayisi(adet, en, W, s, ox) {
  for (let satir = 1; satir < adet; satir++) {
    let sigar = true
    const son = new Array(satir).fill(-Infinity)
    for (let i = 0; i < adet && sigar; i++) {
      const [x0, x1] = kutuSinirla(ox + ((i + 0.5) * EN * s) / adet, en, W)
      if (x0 < son[i % satir] + E.ara) sigar = false
      son[i % satir] = x1
    }
    if (sigar) return satir
  }
  return adet
}

/**
 * Sahneyi bozmadan sığdırır. Fotoğraf alanının tamamı (600 birim) her zaman görünür.
 * Fazla alan gökyüzü, deniz ve iskeleyle dolar. ust ve alt, sahnenin üstüne binen başlık ve şerit payıdır (CSS px).
 * Sıçrayışın tepesi, aksesuar, martı ve etiketler bu iki payın arasında kalır.
 */
export function yerlesimHesapla(W, H, ust, alt) {
  const D = T.yerlesim
  const kok = kokOlcek()
  // Etiket yazısı en küçük okunan yazıdır. Kök yazı boyutuyla birlikte büyür.
  const yaziPx = uzunluk('--yazi-kucuk')
  const satirBoy = etiketBoyu(yaziPx) + E.ara
  const enCok = enGenisEtiket(yaziPx)
  const bosY = Math.max(1, H - ust - alt)
  let satir3 = 1
  let satir4 = 1
  let s = 0
  let ox = 0
  let bant = 0
  for (let tur = 0; tur < D.turSayisi; tur++) {
    bant = Math.max(satir3, satir4) * satirBoy + D.bantPayi
    s = Math.max(D.enAzOlcek, Math.min(W / EN, (bosY - bant) / (TEPE + ALT_BIRIM)))
    ox = (W - EN * s) / 2
    const y3 = satirSayisi(3, enCok, W, s, ox)
    const y4 = satirSayisi(4, enCok, W, s, ox)
    if (y3 <= satir3 && y4 <= satir4) break
    satir3 = Math.max(satir3, y3)
    satir4 = Math.max(satir4, y4)
  }
  const artan = Math.max(0, bosY - ((TEPE + ALT_BIRIM) * s + bant))
  const ustArtan = Math.min(artan, D.ustBosluk * s) + Math.max(0, artan - D.ustBosluk * s) * D.ustPay
  const yerPx = ust + ustArtan + TEPE * s
  const bas = (yerPx - ust) / s
  const kz = Math.max(1, Math.min(D.buyutmeEnCok, bas / TEPE))
  const kzDort = Math.min(kz * D.dortOran, D.dortEnCok, bas / MARTI_TEPE)
  const oy = yerPx - YER * s
  const etiketY = yerPx + ALT_BIRIM * s + E.ara
  return { W, H, ust, alt, s, ox, oy, kz, kzDort, kok, yaziPx, yerPx, etiketY, satirBoy, satir3, satir4, solPx: ox, sagPx: ox + EN * s }
}

// --- Arka plan -------------------------------------------------------------------
// <cizim-verisi: sahne>
// katman verilmezse bütün arka plan sırayla çizilir (kartpostal böyle çizilir).
// 'zemin': gök rengi. 'gok': güneş, bulut ve kuşlar. 'sabit': kıyı, köprü, su zemini ve iskele. 'su': parıltı ve vapur.
// 'zemin' ve 'sabit' hiç hareket etmez. Oyun ekranı onları bir kez çizer ve her karede hazır görüntüyü basar.
function arkaPlan(v, sus, vapurX, az, katman = null) {
  c.lineJoin = c.lineCap = 'round'
  const zemin = !katman || katman === 'zemin'
  const gok = !katman || katman === 'gok'
  const sabit = !katman || katman === 'sabit'
  const su = !katman || katman === 'su'
  if (zemin) {
  const gokUst = Math.min(0, v.y0)
  const g = c.createLinearGradient(0, gokUst, 0, 350)
  g.addColorStop(0, R['gok-ust'])
  g.addColorStop(0.8, R['gok-orta'])
  g.addColorStop(1, R['gok-alt'])
  kutu(v.x0, gokUst, v.x1 - v.x0, 400 - gokUst, 0, g)
  }
  if (gok) {
  // Sarı ışık
  const isik = az ? 0 : Math.sin(sus / TEMPO.gunes) * 3
  elips(465, 102, 86 + isik, 86 + isik, saydam('gunes', A.gunesHale))
  elips(465, 102, 60, 60, R.gunes)
  const bulutlar = [[90, 105, 1], [367, 149, 0.68], [530, 137, 0.78], [190, 176, 0.52], [300, -60, 0.9], [60, -190, 0.7], [470, -290, 1], [-150, 120, 0.8], [740, 96, 0.9], [160, -420, 0.8]]
  bulutlar.forEach(([x, y, k], j) => {
    c.save()
    c.translate(x + (az ? 0 : Math.sin(sus / TEMPO.bulut + j * 1.7) * 9), y)
    c.scale(k, k)
    yol('M-87 1 Q-85 -10 -62 -11 Q-53 -42 -25 -32 Q-14 -72 17 -57 Q35 -51 36 -25 Q69 -25 71 -11 Q88 -12 95 1Z', saydam('bulut', A.bulut))
    c.restore()
  })
  ;[[246, 70], [271, 58], [540, 183], [120, 154], [80, -110], [420, -170]].forEach(([x, y], j) => {
    c.save()
    c.translate(x + (az ? 0 : Math.sin(sus / TEMPO.kusGezi + j) * 14), y + (az ? 0 : Math.cos(sus / TEMPO.kusDalga + j * 2) * 4))
    const kanat = az ? 0 : Math.sin(sus / TEMPO.kusKanat + j * 2) * 2.4
    yol(`M-10 ${-4 + kanat} Q-4 -5 0 1 Q4 -5 11 ${-3 + kanat}`, null, R.kus, 3)
    c.restore()
  })
  }
  if (sabit) {
  // Tepeler, evler, kule, köprü
  yol('M0 233 Q77 185 153 221 T349 248 Q435 213 600 200 V340 H0Z', R.tepe)
  if (v.x0 < 0) kutu(v.x0, 233, -v.x0 + 1, 110, 0, R.tepe)
  if (v.x1 > 600) kutu(599, 200, v.x1 - 599, 140, 0, R.tepe)
  const evler = ['ev-1', 'ev-2', 'ev-3', 'ev-4']
  for (let j = Math.floor(v.x0 / 21) - 1; j <= Math.ceil(v.x1 / 21); j++) {
    const x = j * 21
    const y = 249 + Math.round(Math.cos(j * 1.71) * 15 + Math.sin(j * 0.73) * 10)
    kutu(x, y, 22, 68, 2, R[evler[((j % 4) + 4) % 4]])
    kutu(x + 5, y + 8, 5, 7, 1, saydam('pencere', A.pencere))
  }
  c.save()
  c.translate(91, 276)
  yol('M-19 0 L-15 -63 H16 L22 0Z', R.kule)
  kutu(-20, -62, 42, 8, 2, R['kule-sacak'])
  kutu(-16, -83, 34, 21, 3, R['kule-ust'])
  yol('M-22 -82 L2 -132 L24 -82Z', R['kule-cati'])
  cizgi(2, -130, 2, -142, R['kule-cati'], 2)
  for (let i = -11; i < 16; i += 8) kutu(i, -77, 4, 11, 2, R['kule-pencere'])
  c.restore()
  for (const i of [342, 555]) {
    cizgi(i, 173, i, 274, R.kopru, 7)
    cizgi(i - 8, 181, i + 8, 181, R.kopru, 4)
  }
  yol('M224 253 Q274 245 342 178 Q443 292 555 178 Q578 212 607 226', null, R['kopru-ince'], 3)
  for (let j = 1; j < 14; j++) {
    const u = j / 14
    cizgi(342 + 213 * u, 178 + 228 * u * (1 - u), 342 + 213 * u, 251, R['kopru-ince'], 1.7)
  }
  cizgi(238, 253, Math.max(600, v.x1), 247, R.kopru, 6)
  // Turkuaz su ve parıltı
  kutu(v.x0, 275, v.x1 - v.x0, 125, 0, R.su)
  kutu(v.x0, 275, v.x1 - v.x0, 14, 0, saydam('su-koyu', A.suKoyu))
  }
  if (su) {
  for (let k = Math.floor(v.x0 / 600); k <= Math.floor(v.x1 / 600); k++) {
    for (let j = 0; j < 30; j++) {
      const faz = sus / TEMPO.su + j * 1.9
      const x = k * 600 + ((j * 93) % 600) + (az ? 0 : Math.sin(faz * 0.6) * 5)
      const y = 284 + ((j * 19) % 84)
      const uz = 13 + (j % 7) * 6
      const parlak = az ? A.parilti : A.pariltiTaban + A.pariltiSalinim * Math.sin(faz)
      cizgi(x, y, x + uz * (az ? 1 : 0.8 + 0.2 * Math.sin(faz + 1)), y, saydam('su-isik', Math.max(A.pariltiEnAz, parlak)), 2.7)
    }
  }
  if (!az) {
    // Güneşin sudaki yolu
    for (let j = 0; j < 6; j++) {
      const p = 0.5 + 0.5 * Math.sin(sus / TEMPO.gunesYolu + j * 1.3)
      elips(465 + Math.sin(sus / TEMPO.gunesYoluKayma + j) * 6, 290 + j * 13, 16 - j * 1.6 + p * 5, 2.2, saydam('sari-isik', A.gunesYolu + A.gunesYoluSalinim * p))
    }
  }
  // Vapur
  c.save()
  c.translate(vapurX, 317 + (az ? 0 : Math.sin(sus / TEMPO.vapurDalga) * 1.6))
  if (!az) c.rotate(Math.sin(sus / TEMPO.vapurYalpa) * 0.012)
  if (!az) {
    for (let j = 0; j < 3; j++) {
      const u = (sus / TEMPO.duman + j / 3) % 1
      elips(-24 - u * 34, -58 - u * 30, 5 + u * 9, 4 + u * 7, saydam('bulut', A.duman * (1 - u)))
    }
  }
  yol('M-76 -10 H75 L54 6 H-58Z', R['vapur-govde'])
  kutu(-58, -27, 113, 19, 4, R.krem)
  kutu(-48, -38, 86, 12, 2, R['gok-alt'])
  kutu(-31, -50, 15, 13, 2, R['vapur-baca'])
  for (let j = -51; j < 55; j += 11) kutu(j, -22, 7, 7, 1, R['vapur-cam'])
  cizgi(-65, 7, 66, 7, R['vapur-su'], 3)
  c.restore()
  }
  if (!sabit) return
  // İskele
  kutu(v.x0, 379, v.x1 - v.x0, Math.max(130, v.y1 - 379), 0, R.iskele)
  kutu(v.x0, 374, v.x1 - v.x0, 9, 0, R['iskele-kenar'])
  const dip = Math.max(505, v.y1)
  for (let j = Math.floor(v.x0 / 86) - 6; j <= Math.ceil(v.x1 / 86) + 6; j++) {
    const egim = (j * 20 - 63) / 121
    cizgi(j * 86, 384, j * 86 + egim * (dip - 384), dip, R['iskele-cizgi'], 2)
  }
  for (let y = 418; y < dip; y += 45 + (y - 418) * 0.25) cizgi(v.x0, y, v.x1, y, saydam('iskele-kenar', A.iskeleCizgi), 2)
}

// --- Karakterler -----------------------------------------------------------------
function yuz(y, kacti, aralik = 24) {
  for (const isaret of [-1, 1]) {
    const x = aralik * isaret
    elips(x * 1.52, y + 14, 9, 5, saydam('yanak', A.yanak))
    if (kacti) {
      c.save()
      c.translate(x, y)
      yol('M-6 -2 Q0 5 7 -2', null, R.kontur, 4.3)
      c.restore()
    } else {
      elips(x, y, 5, 7, R.kontur)
      elips(x + 1.4, y - 2.8, 1.5, 2, R.beyaz)
    }
  }
}

// Sahte hâli ayıran şapkalar. Şekilleri farklıdır: yassı bere geçerli, sivri külah geçersiz.
function sapka(tur, y) {
  const b = R.kontur
  if (tur === 'yanlis') {
    yol(`M-26 ${y} L0 ${y - 74} L26 ${y}Z`, R.mercan, b, 4)
    yol(`M-17 ${y - 24} L17 ${y - 24} M-9 ${y - 48} L9 ${y - 48}`, null, R.krem, 6)
    elips(0, y - 76, 9, 9, R.krem, b, 3.4)
  } else {
    elips(0, y - 9, 40, 15, R.kaptan, b, 4)
    kutu(-33, y - 6, 66, 10, 4, R.krem, b, 3.4)
    elips(0, y - 24, 6, 6, R.sari, b, 3)
  }
}

function hayvan(i, h, x, o = {}) {
  const z = o.z ?? 1
  const cok = o.cokme ?? 0
  const b = R.kontur
  const w = R.krem
  c.save()
  c.translate(x, YER)
  c.scale(z, z)
  elips(1, 9, 52 - h * 22, 9 - h * 3, saydam('golge', A.golge))
  c.scale(1 + 0.1 * cok, 1 - 0.17 * cok)
  c.translate(0, -Math.max(0, h) * SICRAMA)
  if (h > 0.23 && !o.donuk) {
    cizgi(-13, 26, -13, 44, saydam('hiz', A.hizIz), 4)
    cizgi(14, 28, 14, 56, saydam('hiz', A.hizIzGuclu), 5)
  }
  c.rotate(h * [0.11, -0.11, 0.07, -0.09][i])
  c.scale(1 - 0.032 * h, 1 + 0.035 * h)
  const kacti = Boolean(o.kacti)
  let sapkaY = -140
  if (i === 0) {
    const m = R.kedi
    yol('M36 -28 Q75 -26 70 -65', null, b, 21)
    yol('M36 -28 Q75 -26 70 -65', null, m, 13)
    for (const k of [-1, 1]) elips(k * 25, h > 0.2 ? -4 : 0, 16, 9, m, b, 4, k * h * 0.4)
    elips(0, -37, 45, 42, m, b, 4.3)
    elips(0, -31, 26, 27, w)
    for (const k of [-1, 1]) elips(k * 44, -39 - 23 * h, 11, 18, m, b, 4, k * (0.5 + h * 0.9))
    yol('M-56 -92 L-58 -140 Q-57 -148 -50 -146 L-22 -129 Q0 -136 21 -129 L49 -146 Q58 -150 58 -139 L56 -92 C76 -25 -73 -28 -56 -92Z', m, b, 4.5)
    yol('M-50 -134 L-48 -116 L-34 -125Z M49 -134 L49 -115 L35 -125Z', R['kedi-kulak'])
    yol('M-18 -129 L-12 -113 L-7 -130 M-2 -131 L4 -110 L9 -130 M13 -128 L20 -114 L23 -127', R['kedi-cizgi'])
    elips(0, -76, 22, 14, w)
    yuz(-94, kacti)
    yol('M-5 -82 Q0 -86 5 -82 L0 -77Z', b)
    yol('M-10 -76 Q-6 -70 0 -77 Q6 -70 10 -76', null, b, 3.5)
    for (const k of [-1, 1]) for (let j = 0; j < 2; j++) cizgi(k * 48, -79 + 8 * j, k * 62, -81 + 12 * j, b, 2.4)
    sapkaY = -130
  } else if (i === 1) {
    for (const k of [-1, 1]) {
      elips(k * 25, -135, 17, 46, w, b, 4, k * (0.17 + 0.16 * h))
      elips(k * 25, -138, 7, 31, R['tavsan-kulak'], null, 0, k * (0.17 + 0.16 * h))
      elips(k * 22, -2, 15, 10, w, b, 4)
    }
    elips(0, -38, 40, 42, w, b, 4)
    for (const k of [-1, 1]) elips(k * 40, -39 - 21 * h, 10, 17, w, b, 4, k * (0.5 + h * 0.8))
    yol('M-37 -56 Q0 -50 36 -56 L40 -20 Q0 -8 -40 -20Z', R['tavsan-yelek'], b, 4)
    for (const k of [-1, 1]) elips(k * 16, -40, 4, 4, w)
    elips(0, -89, 57, 44, w, b, 4.3)
    yuz(-88, kacti, 23)
    elips(0, -79, 4.5, 3.3, R['tavsan-burun'])
    yol('M-8 -74 Q-1 -68 7 -74', null, b, 3.4)
    sapkaY = -126
  } else if (i === 2) {
    const yesil = R.kurbaga
    for (const k of [-1, 1]) {
      elips(k * 35, -10, 22, 14, yesil, b, 4, k * 0.24)
      elips(k * 56, -4 - h * 17, 17, 7, yesil, b, 3, k * 0.24)
    }
    elips(0, -33, 45, 41, yesil, b, 4.3)
    elips(0, -24, 30, 22, R['kurbaga-karin'])
    for (const k of [-1, 1]) elips(k * 48, -36 - 23 * h, 12, 18, yesil, b, 4, k * (0.5 + h * 0.8))
    yol('M-57 -87 Q-60 -96 -50 -106 C-52 -142 -15 -146 -9 -117 Q0 -119 9 -117 C15 -146 52 -142 50 -106 Q60 -96 57 -87 C66 -31 -64 -31 -57 -87Z', yesil, b, 4.4)
    for (const k of [-1, 1]) {
      elips(k * 29, -115, 14, 16, w)
      if (kacti) cizgi(k * 29 - 6, -114, k * 29 + 6, -114, b, 3.8)
      else elips(k * 29, -114, 6, 8, b)
      elips(k * 41, -83, 8, 5, R['kurbaga-yanak'])
    }
    yol('M-23 -87 Q-1 -81 23 -87 C15 -63 -13 -64 -23 -87Z', R['kurbaga-agiz'], b, 3.6)
    sapkaY = -128
  }
  if (o.sapka) sapka(o.sapka, sapkaY)
  if (o.donuk && h > 0 && !kacti) {
    const pop = 0.55 + 0.45 * (o.pop ?? 1)
    for (const [j, k] of [[-58, -148], [60, -112], [6, -176]]) {
      c.save()
      c.translate(j, k)
      c.scale(pop * 1.25, pop * 1.25)
      yol(YILDIZ, R.yildiz, R['yildiz-kenar'], 1.7)
      c.restore()
    }
  }
  c.restore()
}

// Martı uçar. kanat -1 ile 1 arasıdır. Merkez gövdededir.
function marti(x, y, z, kanat, o = {}) {
  const b = R.kontur
  const w = R.krem
  c.save()
  c.translate(x, y)
  c.scale(z, z)
  if (o.hayalet) c.globalAlpha = A.hayalet
  c.rotate(0.1)
  c.translate(0, 70)
  const k2 = 0.45 + 0.55 * kanat
  for (const k of [-1, 1]) elips(k * 58, -62 - 20 * k2, 17, 40, R['marti-kanat'], b, 4, k * (1.05 + k2 * 0.8))
  elips(0, -64, 42, 40, w, b, 4)
  for (const k of [-1, 1]) elips(k * 15, -24, 9, 5, R.kedi, b, 3)
  elips(0, -104, 48, 40, w, b, 4.3)
  yuz(-106, Boolean(o.kacti), 21)
  yol('M-13 -94 Q0 -105 13 -94 L0 -84Z', R.sari, b, 3.5)
  yol('M-31 -139 Q12 -167 33 -135 L28 -130 L-32 -133Z', R.mercan, b, 4)
  cizgi(12, -132, 46, -130, b, 5)
  if (o.donuk) {
    for (const [j, k] of [[-66, -140], [70, -96]]) {
      c.save()
      c.translate(j, k)
      c.scale(1.3, 1.3)
      yol(YILDIZ, R.yildiz, R['yildiz-kenar'], 1.7)
      c.restore()
    }
  }
  c.restore()
}

// Tekir sepetten çıkar. Simit, kaptan şapkası ve balık küçük ekranda ayırt edilsin diye iri çizilir.
function tekir(i, h, x, o = {}) {
  const z = o.z ?? 1
  const dark = R.kontur
  c.save()
  c.translate(x, YER)
  c.scale(z, z)
  elips(0, 10, 72, 11, saydam('golge', A.golgeSepet))
  yol('M-62 -37 L-51 5 Q0 22 51 5 L62 -37Z', R.sepet, dark, 4)
  for (let j = -3; j <= 3; j++) cizgi(j * 15, -29, j * 13, 4, R['sepet-cizgi'], 3)
  for (let j = 1; j <= 2; j++) yol(`M-54 ${-33 + 12 * j} Q0 ${-11 + 12 * j} 54 ${-33 + 12 * j}`, null, R['sepet-bant'], 5)
  elips(0, -38, 63, 14, R['sepet-agiz'], dark, 4)
  elips(0, -38, 55, 9, R['sepet-ic'])
  if (o.cokme) {
    // Sepet sıçramadan hemen önce kıpırdar.
    for (const k of [-1, 1]) yol(`M${k * 30} -46 L${k * 24} -58 L${k * 14} -48`, R.kedi, dark, 3.4)
  }
  c.restore()
  if (!(h > 0)) return
  c.save()
  c.translate(x, YER - SEPET.agiz * z)
  c.scale(z * SEPET.olcek, z * SEPET.olcek)
  c.beginPath()
  c.rect(-150, -520, 300, 474)
  c.clip()
  c.translate(0, -YER + 1)
  hayvan(0, h, 0, { donuk: o.donuk, pop: o.pop })
  c.translate(0, YER - h * SICRAMA)
  c.rotate(h * 0.11)
  c.scale(1 - 0.032 * h, 1 + 0.035 * h)
  if (i === 0) {
    // Simitçi: başının üstünde iki iri simit
    for (let k = 0; k < 2; k++) {
      const yy = -158 - k * 27
      const en = 62 - k * 6
      elips(0, yy, en, 19, R.simit, dark, 4.6)
      elips(0, yy - 2, en - 34, 6.5, R['simit-ic'], dark, 3)
      for (let j = 0; j < 16; j++) {
        const a = (j * PI * 2) / 16 + k
        elips(Math.cos(a) * (en - 16), yy - 1 + Math.sin(a) * 11, 3.6, 2.2, R.susam, null, 0, a * 0.6)
      }
    }
  } else if (i === 1) {
    // Kaptan: beyaz tepeli, lacivert bantlı, siperli şapka
    elips(0, -166, 70, 27, R.krem, dark, 4.6)
    kutu(-54, -160, 108, 26, 8, R.kaptan, dark, 4.6)
    yol('M-52 -136 Q0 -104 52 -136Z', dark, dark, 4)
    elips(0, -148, 14, 14, R.sari, dark, 3)
    yol('M0 -157 L0 -139 M-8 -148 L8 -148', null, dark, 3)
  } else {
    // Balıkçı: sarı yağmur şapkası ve oltadaki iri balık
    yol('M-52 -137 L-38 -178 Q0 -198 38 -178 L52 -137Z', R['sapka-sari'], dark, 4.6)
    elips(1, -137, 76, 13, R['sapka-sari-kenar'], dark, 4.6)
    yol('M-44 -72 Q-86 -118 -92 -70', null, dark, 3.4)
    c.save()
    c.translate(-92, -30)
    c.rotate(-0.22)
    c.scale(1.75, 1.75)
    yol('M0 -27 C25 -17 20 4 3 17 L16 28 L-16 28 L-3 17 C-18 2 -23 -17 0 -27Z', R.balik, dark, 2.6)
    elips(4, -13, 3, 3, dark)
    yol('M-9 -2 Q0 4 9 -2', null, dark, 1.8)
    c.restore()
  }
  c.restore()
}
// </cizim-verisi>

// Bir karakterin o andaki hâli. Hazırlık çökmesi ve sıradaki şapka da buradan çıkar.
function canliHal(sahne, i, t) {
  const g = gorunum(sahne, i, t)
  const k = karakter(sahne, i)
  let cokme = 0
  let sapkaTur = null
  if (g.h === 0) {
    const cokmeMs = sure('cokme')
    const ileri = gorunum(sahne, i, t + cokmeMs)
    if (ileri.h > 0) {
      // Pencerenin açılmasına kalan süreyi bul: 150 ms içinde 0'dan 1'e çıkar.
      let kalan = cokmeMs
      for (let d = T.hesap.cokmeAdim; d <= cokmeMs; d += T.hesap.cokmeAdim) {
        if (gorunum(sahne, i, t + d).h > 0) {
          kalan = d
          break
        }
      }
      cokme = 1 - kalan / cokmeMs
    }
  }
  if (k.sahte.length) {
    if (g.h > 0) sapkaTur = g.sahte ? 'yanlis' : 'dogru'
    else {
      const gercek = pencereler(sahne, i, t, t + T.hesap.sapkaUfuk)[0]
      const sahte = pencereler(sahne, i, t, t + T.hesap.sapkaUfuk, { sahte: true })[0]
      if (gercek || sahte) sapkaTur = sahte && (!gercek || sahte.bas < gercek.bas) ? 'yanlis' : 'dogru'
    }
  }
  const bitti = k.tek && g.h === 0 && t >= k.p + k.genislik
  return { ...g, cokme, sapka: sapkaTur, bitti }
}

export function martiKonum(t, kolonX, z) {
  const hv = jump(null, 3, t)
  return { x: kolonX - (MARTI.p - t) * MARTI_HIZ, y: YER - (MARTI_SEYIR - MARTI_DALIS * hv) * z, hv }
}

function kesikCizgi(noktalar, renk, kalin) {
  c.save()
  c.setLineDash(T.marti.yolDesen)
  c.beginPath()
  noktalar.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.strokeStyle = renk
  c.lineWidth = kalin
  c.stroke()
  c.restore()
}

// --- Ekran uzayı etiketleri (CSS pikseli, en az --yazi-kucuk) -----------------------
// Yazı hiçbir durumda sıkıştırılmaz ve kök ölçeğin altına inmez. Kutu yazıya göre büyür.
function etiketCiz(Y, e) {
  const px = Y.yaziPx
  c.font = yaziTipi(px)
  const simge = e.tur === 'iyi' || e.tur === 'kotu' ? simgeEni(px) : 0
  const yaziEn = c.measureText(e.metin).width
  const en = yaziEn + simge + E.dolgu * 2
  const boy = etiketBoyu(px)
  const [x] = kutuSinirla(e.x, en, Y.W)
  const y = Math.max(Y.ust + E.kenarPayi, e.y)
  const cizgili = e.tur === 'ad' || e.tur === 'yazi'
  const zemin = e.tur === 'iyi' ? R.gecerli : e.tur === 'kotu' ? R['mercan-koyu'] : saydam('krem', A.etiket)
  const yazi = cizgili ? R.kontur : R.krem
  // Şekil de durumu söyler: geçerli yuvarlak hap, kaçan köşeli etiket.
  kutu(x, y, en, boy, e.tur === 'kotu' ? E.koseKacti : boy / 2, zemin, cizgili ? R.kontur : null, e.hedef ? E.konturHedef : E.kontur)
  if (e.hedef) {
    // Sıradaki hedef: etiketin üstünde yukarı bakan küçük ok.
    const ox = Math.max(x + E.okPay, Math.min(x + en - E.okPay, e.x))
    yol(`M${ox - E.okYarim} ${y - E.okBosluk} L${ox + E.okYarim} ${y - E.okBosluk} L${ox} ${y - E.okUc}Z`, R.kontur)
  }
  let tx = x + E.dolgu
  const oy = y + boy / 2
  if (e.tur === 'iyi') {
    // Kademe şekille de ayrışır: çok net yıldız, net dolu daire, kıl payı içi boş halka.
    const mx = tx + simge * E.simgeMerkez
    if (e.kademe === 2) elips(mx, oy, px * E.noktaOran, px * E.noktaOran, R.yildiz)
    else if (e.kademe === 1) elips(mx, oy, px * E.halkaOran, px * E.halkaOran, null, R.yildiz, E.halkaKalinlik)
    else {
      c.save()
      c.translate(mx, oy)
      c.scale(px / E.yildizOran, px / E.yildizOran)
      yol(YILDIZ, R.yildiz)
      c.restore()
    }
    tx += simge
  } else if (e.tur === 'kotu') {
    const r = px * E.carpiOran
    const mx = tx + simge * E.simgeMerkez
    cizgi(mx - r, oy - r, mx + r, oy + r, R.krem, E.carpiKalinlik)
    cizgi(mx - r, oy + r, mx + r, oy - r, R.krem, E.carpiKalinlik)
    tx += simge
  }
  c.fillStyle = yazi
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.fillText(e.metin, tx, oy + px * E.yaziKayma)
  return { metin: e.metin, tur: e.tur, kademe: e.kademe ?? null, x0: x, y0: y, x1: x + en, y1: y + boy, px }
}

// --- Sabit katman ------------------------------------------------------------------
// Kıyı, köprü, su zemini ve iskele hiç değişmez. Boyut değişene kadar bir kez ayrı tuvale çizilir.
let sabit = null
let sabitSayac = 0
/** Sabit katmanın kaç kez yeniden çizildiği. Test ve ölçüm içindir. */
export const sabitKatmanSayisi = () => sabitSayac

// Gökteki hareketli şekiller ile kıyıdaki sabit şekiller yalnız bu satır aralığında üst üste gelebilir.
// Aralığın üstünde sabit şekil, altında hareketli gök şekli yoktur.
const ORTUSME = T.katman

/**
 * Hareket etmeyen arka planı hazırlar. Boyut ya da ölçek değişince yeniden çizer.
 * tam: gök rengi ile sabit şekiller, bütün ekran, saydamsız.
 * gokSerit: örtüşme aralığında yalnız gök rengi. onSerit: aynı aralıkta yalnız sabit şekiller.
 * Karede sıra: tam, gokSerit, hareketli gök, onSerit. Sonuç tek parça çizimle aynı sıradadır.
 */
function sabitKatman(Y, dpr, v) {
  const pw = Math.max(1, Math.round(Y.W * dpr))
  const ph = Math.max(1, Math.round(Y.H * dpr))
  const anahtar = [pw, ph, dpr, Y.ox, Y.oy, Y.s].join(' ')
  if (!sabit || sabit.anahtar !== anahtar) {
    const y0 = Math.max(0, Math.min(ph, Math.floor((Y.oy + ORTUSME.ortusmeUst * Y.s) * dpr)))
    const y1 = Math.max(y0, Math.min(ph, Math.ceil((Y.oy + ORTUSME.ortusmeAlt * Y.s) * dpr)))
    const asil = c
    const hazirla = (eski, boy, kay, katmanlar) => {
      const tuval = eski || document.createElement('canvas')
      // Boyut ataması tuvali de temizler.
      tuval.width = pw
      tuval.height = Math.max(1, boy)
      c = tuval.getContext('2d')
      c.setTransform(dpr, 0, 0, dpr, 0, -kay)
      c.translate(Y.ox, Y.oy)
      c.scale(Y.s, Y.s)
      for (const k of katmanlar) arkaPlan(v, 0, 0, true, k)
      return tuval
    }
    const tam = hazirla(sabit && sabit.tam, ph, 0, ['zemin', 'sabit'])
    const gokSerit = hazirla(sabit && sabit.gokSerit, y1 - y0, y0, ['zemin'])
    const onSerit = hazirla(sabit && sabit.onSerit, y1 - y0, y0, ['sabit'])
    c = asil
    sabit = { tam, gokSerit, onSerit, y0, boy: y1 - y0, anahtar }
    sabitSayac++
  }
  return sabit
}

let sonOlcu = null
/** Son çizimin ekran ölçüleri (CSS px): etiket kutuları, başlangıç işareti, martı ve yüz kutuları. */
export const cizimOlcusu = () => sonOlcu

/**
 * Bütün sahneyi çizer.
 * g: { yer, dpr, sahne, dort, bonus, faz, t, held, cekimler, basili, adim, incele, sus, flaslar, az, ipucu, kagit, kacan }
 */
export function ciz(ctx, g) {
  c = ctx
  const Y = g.yer
  const s = Y.s
  const v = { x0: -Y.ox / s, x1: (Y.W - Y.ox) / s, y0: -Y.oy / s, y1: (Y.H - Y.oy) / s }
  const sahne = g.sahne
  const tekirSahne = sahne.kimlik === 'tekir'
  const adet = g.dort ? 4 : 3
  const l = EN / adet
  const C = T.cizgi
  const N = T.nabiz
  const SU = T.sutun
  const MT = T.marti
  const z = g.dort ? Y.kzDort : Y.kz
  const bitti = g.faz === 'bitti'
  const an = g.incele ?? g.t
  const etiketler = []
  const satir = g.dort ? Y.satir4 : Y.satir3
  const etiketY = (i) => Y.etiketY + (i % satir) * Y.satirBoy
  const olcu = { etiketler: [], isaret: null, marti: null, yuzler: [], canli: [], cizgiOnde: false }
  const ekranKutu = (x0, y0, x1, y1) => ({ x0: Y.ox + x0 * s, y0: Y.oy + y0 * s, x1: Y.ox + x1 * s, y1: Y.oy + y1 * s })
  // Başlık ve şerit sahnenin üstündeyse çizgi onların arasında kalır.
  const cizgiUst = (Y.ust - Y.oy) / s
  const cizgiAlt = (Y.H - Y.alt - Y.oy) / s

  // Bir kez görünen karakteri vapur haber verir: vapur tam o anda sütunun arkasından geçer.
  let vapurX = T.vapur.x + (g.az ? 0 : Math.sin(g.sus / TEMPO.vapurGezi) * T.vapur.salinim)
  for (let i = 0; i < 3; i++) {
    const k = karakter(sahne, i)
    if (k.tek) vapurX = (i + 0.5) * l + (an - k.p) * T.vapur.hiz
  }
  const sahneDonusumu = () => {
    c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0)
    c.save()
    c.translate(Y.ox, Y.oy)
    c.scale(s, s)
  }
  if (g.kagit || g.tekParca) {
    c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0)
    c.clearRect(0, 0, Y.W, Y.H)
    sahneDonusumu()
    arkaPlan(v, g.sus, vapurX, g.az)
  } else {
    // Hazır katman saydamsızdır ve bütün tuvali kaplar. Ayrıca silmek gerekmez.
    const katman = sabitKatman(Y, g.dpr, v)
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'copy'
    c.drawImage(katman.tam, 0, 0)
    c.globalCompositeOperation = 'source-over'
    if (katman.boy) c.drawImage(katman.gokSerit, 0, katman.y0)
    sahneDonusumu()
    arkaPlan(v, g.sus, vapurX, g.az, 'gok')
    if (katman.boy) {
      c.save()
      c.setTransform(1, 0, 0, 1, 0, 0)
      c.drawImage(katman.onSerit, 0, katman.y0)
      c.restore()
    }
    arkaPlan(v, g.sus, vapurX, g.az, 'su')
  }

  // Vizör: fotoğraf alanının dışı hafifçe kararır.
  if (!g.kagit) {
    if (v.x0 < -1) kutu(v.x0, v.y0, -v.x0, v.y1 - v.y0, 0, saydam('kontur', A.vizorDisi))
    if (v.x1 > EN + 1) kutu(EN, v.y0, v.x1 - EN, v.y1 - v.y0, 0, saydam('kontur', A.vizorDisi))
  }

  // Tarama çizgisi. Karar anında karakterlerin arkasından geçer, donmuş yüzü örtmez.
  const cizgiGorunur = !g.kagit && g.incele === null && !bitti
  const cizgiArkada = g.faz === 'karar'
  const taramaCizgisi = () => {
    // Martı çekiminde çizgi üçüncü sütunun ortasından dördüncünün ortasına gider. Sütun genişliği l birimdir.
    let cx = g.bonus || g.faz === 'karar' ? (3 - 0.5) * l + ((g.faz === 'karar' ? 0 : g.held) / SABITLER.MARTI_HEDEF) * l : (g.held / SABITLER.SUTUN_ARASI) * l
    cx = Math.max(C.kenarPayi, Math.min(EN - C.kenarPayi, cx))
    const durmus = g.faz === 'suruyor' && !g.basili && !g.adim
    const bekliyor = g.faz === 'hazir'
    c.save()
    c.shadowColor = R['sari-isik']
    c.shadowBlur = C.isima
    cizgi(cx, cizgiUst, cx, cizgiAlt, R['sari-isik'], C.isimaKalinlik)
    c.restore()
    cizgi(cx, cizgiUst, cx, cizgiAlt, R['mercan-cizgi'], C.kalinlik)
    const tb = C.tutamak / s
    const tbBoy = tb * C.tutamakOran
    kutu(cx - tb / 2, cizgiUst + C.tutamakPay / s, tb, tbBoy, C.tutamakKose / s, R.mercan, R.kontur, C.tutamakKontur / s)
    kutu(cx - tb / 2, cizgiAlt - C.tutamakPay / s - tbBoy, tb, tbBoy, C.tutamakKose / s, R.mercan, R.kontur, C.tutamakKontur / s)
    if (!(durmus || bekliyor)) return
    // Duran çizgide nabız: çizgi durdu, dünya akıyor. İşaret her ekranda tam görünür.
    const my = (Y.yerPx - N.yukseklik * s * z - Y.oy) / s
    const yaricap = N.yaricap
    const mx = Math.max(v.x0 + (yaricap + N.kenarPayi) / s, Math.min(v.x1 - (yaricap + N.kenarPayi) / s, cx))
    if (mx !== cx) cizgi(cx, my, mx, my, R['mercan-cizgi'], C.kalinlik / s)
    const nabiz = g.az ? 0 : (g.sus % sure('nabiz')) / sure('nabiz')
    for (const k of N.halkalar) {
      const u = g.az ? N.azTaban + k * N.azAdim : egri((nabiz + k) % 1)
      c.beginPath()
      c.arc(mx, my, (N.icYaricap + u * (yaricap - N.icYaricap)) / s, 0, 2 * PI)
      c.strokeStyle = saydam('mercan-cizgi', g.az ? A.nabizAz : A.nabiz * (1 - u))
      c.lineWidth = N.halkaKalinlik / s
      c.stroke()
    }
    elips(mx, my, N.merkez / s, N.merkez / s, R.krem, R.kontur, N.merkezKontur / s)
    olcu.isaret = { x: Y.ox + mx * s, y: Y.oy + my * s, r: yaricap + N.olcuPayi }
    // <cizim-verisi: isaret>
    if (durmus) {
      // Duraklama işareti: iki dik çubuk
      kutu(mx - 6 / s, my - 6 / s, 4 / s, 12 / s, 1 / s, R.kontur)
      kutu(mx + 2 / s, my - 6 / s, 4 / s, 12 / s, 1 / s, R.kontur)
    } else {
      // Yön işareti: çizgi sağa gidecek
      yol(`M${mx - 4 / s} ${my - 6 / s} L${mx + 6 / s} ${my} L${mx - 4 / s} ${my + 6 / s}Z`, R.kontur)
      const kay = g.az ? 0 : egri((g.sus % sure('baski')) / sure('baski')) * 16
      for (let j = 0; j < 3; j++) {
        const ax = mx + (26 + j * 18 + kay) / s
        const soluk = (j * 18 + kay) / 60
        c.globalAlpha = g.az ? A.okAz : Math.max(0, 1 - soluk)
        yol(`M${ax} ${my - 8 / s} L${ax + 8 / s} ${my} L${ax} ${my + 8 / s}`, null, R['mercan-cizgi'], 4 / s)
      }
      c.globalAlpha = 1
    }
    // </cizim-verisi>
  }
  if (cizgiGorunur && cizgiArkada) taramaCizgisi()

  const bonusInceleme = g.incele !== null && g.bonus
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * l
    const q = g.cekimler[i]
    if (i && !g.kagit) cizgi(i * l, v.y0, i * l, v.y1, saydam('krem', A.sutunCizgi), SU.cizgi)
    const canli = g.incele !== null && !g.bonus
    let hal
    if (canli) hal = canliHal(sahne, i, g.incele)
    else if (q) hal = { ...gorunum(sahne, i, q.an), cokme: 0, sapka: null, bitti: false }
    else if (bitti) hal = { h: 0, gecerli: false, sahte: false, cokme: 0, sapka: null, bitti: true }
    else hal = canliHal(sahne, i, g.t)
    const donuk = Boolean(q) && !canli
    if (donuk) hal.sapka = karakter(sahne, i).sahte.length ? (hal.sahte ? 'yanlis' : hal.gecerli ? 'dogru' : null) : null
    const kacti = donuk ? !hal.gecerli : hal.bitti
    // Sütun tonu: geçerli çekim sıcak, kaçan çekim taralı
    if (donuk && !g.kagit) {
      if (hal.gecerli) kutu(i * l, v.y0, l, v.y1 - v.y0, 0, saydam('sicak', A.gecerliSutun))
      else {
        kutu(i * l, v.y0, l, v.y1 - v.y0, 0, saydam('kacti', A.kacanSutun))
        c.save()
        c.beginPath()
        c.rect(i * l, v.y0, l, v.y1 - v.y0)
        c.clip()
        for (let d = v.y0 - l; d < v.y1; d += SU.taramaAralik) cizgi(i * l, d + l, i * l + l, d, saydam('mercan-koyu', A.tarama), SU.taramaKalinlik)
        c.restore()
      }
    } else if (bitti && !q && !g.kagit && !canli) {
      kutu(i * l, v.y0, l, v.y1 - v.y0, 0, saydam('kontur', A.bosSutun))
    }
    const flas = g.flaslar.find((f) => f.i === i)
    const pop = flas ? egri((g.sus - flas.bas) / sure('pop')) : 1
    const o = { z, kacti, donuk, cokme: hal.cokme, sapka: hal.sapka, pop: g.az ? 1 : pop }
    if (tekirSahne) tekir(i, hal.h, x, o)
    else hayvan(i, hal.sahte || hal.gecerli ? hal.h : 0, x, o)
    if (flas && !g.az) {
      const u = (g.sus - flas.bas) / sure('flas')
      if (u < 1) kutu(i * l, v.y0, l, v.y1 - v.y0, 0, saydam('sari-isik', A.flas * (1 - egri(u))))
    }
    if (g.kagit) continue
    // Etiketler
    const ad = tekirSahne ? M.meslekler[i] : M.adlar[i]
    {
      // Yüzün kutusu. Donmuş yüz "yuzler", hareketli yüz "canli" listesine girer.
      // Martı önizlemesi ve ekran ipuçları bu kutulara girmez.
      const yukari = Math.max(0, hal.sahte || hal.gecerli ? hal.h : 0) * SICRAMA
      const [ustB, altB] = tekirSahne ? [(yukari + YUZ.ust) * SEPET.olcek + SEPET.agiz, (yukari + YUZ.alt) * SEPET.olcek + SEPET.agiz] : [yukari + YUZ.ust, yukari + YUZ.alt]
      ;(donuk ? olcu.yuzler : olcu.canli).push(ekranKutu(x - YUZ.yari * z, YER - ustB * z, x + YUZ.yari * z, YER - altB * z))
    }
    // Geçerli çekimin kademesi: etiketin yazısı ve simgesi bunu taşır.
    const kd = q && !canli ? kademe(sahne, i, q.an) : 0
    const e = { x: Y.ox + x * s, y: etiketY(i), tur: 'ad', metin: ad }
    if (canli) {
      const havada = hal.gecerli
      e.tur = havada ? 'iyi' : 'ad'
      e.metin = hal.sahte ? M.etiket.yanlis : tekirSahne ? (havada ? ad : M.etiket.bos) : havada ? M.etiket.havada : M.etiket.yerde
    } else if (bitti) {
      e.tur = q && q.gecerli ? 'iyi' : 'kotu'
      e.metin = q ? M.sure(q.an) : M.etiket.kacti
      e.kademe = kd
    } else if (q) {
      e.tur = q.gecerli ? 'iyi' : 'kotu'
      e.metin = q.gecerli ? M.kademe[kd] : hal.sahte ? M.etiket.yanlis : tekirSahne ? M.etiket.bos : M.etiket.yerde
      e.kademe = kd
    }
    // Sıradaki hedefi etiketi gösterir. Sıçrayışın tepesine ek işaret binmez.
    if (!bitti && g.faz !== 'karar' && !g.bonus && i === g.cekimler.length && g.incele === null) e.hedef = true
    etiketler.push(e)
  }

  // Martı: dördüncü sütun, uçuş yolu ve kendisi
  if (g.dort) {
    const kx = (3 + 0.5) * l
    const mq = g.cekimler[3]
    if (!g.kagit) cizgi(3 * l, v.y0, 3 * l, v.y1, saydam('krem', A.sutunCizgi), SU.cizgi)
    if (!g.kagit) {
      const yolNoktalari = []
      for (let tt = 0; tt <= MARTI.p + MARTI.genislik; tt += MT.yolAdim) {
        const p = martiKonum(tt, kx, z)
        yolNoktalari.push([p.x, p.y])
      }
      if (!mq || bonusInceleme) {
        kesikCizgi(yolNoktalari, R.kontur, MT.yolKalinlik)
        for (let tt = 0; tt <= MT.isaretSon; tt += MT.isaretAra) {
          const p = martiKonum(tt, kx, z)
          cizgi(p.x, p.y - MT.isaretBoy, p.x, p.y + MT.isaretBoy, R.kontur, MT.isaretKalinlik)
          // Süre etiketi yolun üstünde durur. Donmuş pozların üstüne inmez.
          if (tt && tt % MT.etiketAra === 0) etiketler.push({ x: Y.ox + p.x * s, y: Y.oy + (p.y - MT.isaretBoy) * s - E.yolBosluk - etiketBoyu(Y.yaziPx), tur: 'yazi', metin: M.sure(tt, 0) })
        }
        // Poz alanı: martı bu çerçevenin içindeyken geçerlidir.
        c.save()
        c.setLineDash(MT.alanDesen)
        c.strokeStyle = R.kontur
        c.lineWidth = MT.alanKalinlik
        c.strokeRect(3 * l + MT.alanIc, YER - (MARTI_SEYIR + MT.alanUst) * z, l - MT.alanIc * 2, (MARTI_SEYIR - MT.alanAlt) * z)
        c.restore()
      }
    }
    if (mq && !bonusInceleme) {
      if (!g.kagit) kutu(3 * l, v.y0, l, v.y1 - v.y0, 0, mq.gecerli ? saydam('sicak', A.gecerliSutun) : saydam('kacti', A.kacanSutun))
      if (mq.gecerli) {
        const p = martiKonum(mq.an, kx, z)
        marti(p.x, p.y, z, MT.kanatDonuk, { donuk: true })
      } else if (!g.kagit) {
        c.save()
        c.beginPath()
        c.rect(3 * l, v.y0, l, v.y1 - v.y0)
        c.clip()
        for (let d = v.y0 - l; d < v.y1; d += SU.taramaAralik) cizgi(3 * l, d + l, 4 * l, d, saydam('mercan-koyu', A.tarama), SU.taramaKalinlik)
        c.restore()
      }
      const flas = g.flaslar.find((f) => f.i === 3)
      if (flas && !g.az) {
        const u = (g.sus - flas.bas) / sure('flas')
        if (u < 1) kutu(3 * l, v.y0, l, v.y1 - v.y0, 0, saydam('sari-isik', A.flas * (1 - egri(u))))
      }
      const mk = kademe(sahne, 3, mq.an)
      if (!g.kagit) etiketler.push({ x: Y.ox + kx * s, y: etiketY(3), tur: mq.gecerli ? 'iyi' : 'kotu', kademe: mk, metin: bitti ? M.sure(mq.an) : mq.gecerli ? M.kademe[mk] : M.etiket.kacti })
    } else if (!g.kagit) {
      let mt = bonusInceleme ? g.incele : g.bonus ? g.t : 0
      if (g.faz === 'karar' && !g.az) {
        // Karardan önce yol ve hız görünür: hayalet martı yolu baştan sona uçar.
        // Örnek martı yolu baştan poz alanının sonuna kadar uçar. Tuvalin dışına çıkmaz.
        const tur = (g.sus % sure('marti-tur')) - sure('marti-bekleme')
        const p = martiKonum(Math.max(0, Math.min(MARTI.p + MARTI.genislik, tur)), kx, z)
        marti(p.x, p.y, z * MT.hayaletOlcek, Math.sin(g.sus / TEMPO.martiKanat), { hayalet: true })
        mt = 0
      }
      const bittiKacti = bitti && !mq
      if (!bittiKacti || bonusInceleme) {
        const p = martiKonum(mt, kx, z)
        const kanat = g.az || (g.faz !== 'suruyor' && !bonusInceleme) ? MT.kanatDuran : Math.sin(mt / TEMPO.martiKanatCanli)
        if (g.faz !== 'karar' || g.az) marti(p.x, p.y, z, kanat)
        else marti(p.x, p.y, z, MT.kanatDuran)
        olcu.marti = ekranKutu(p.x - MARTI_KUTU.yari * z, p.y - MARTI_KUTU.ust * z, p.x + MARTI_KUTU.yari * z, p.y + MARTI_KUTU.alt * z)
      }
      const canliMarti = bonusInceleme ? jump(null, 3, g.incele) > 0 : false
      etiketler.push({ x: Y.ox + kx * s, y: etiketY(3), tur: bittiKacti && !bonusInceleme ? 'kotu' : canliMarti ? 'iyi' : 'ad', metin: bittiKacti && !bonusInceleme ? M.etiket.kacti : bonusInceleme ? (canliMarti ? M.etiket.havada : M.adlar[3]) : M.adlar[3] })
      if ((g.faz === 'karar' || (g.bonus && g.faz === 'hazir')) && g.incele === null) {
        // Çizginin yolu: 1,2 saniye
        // <cizim-verisi: cizgi-yolu>
        const ay = YER + 4
        cizgi(382, ay, 516, ay, R['mercan-cizgi'], 4)
        cizgi(516, ay, 504, ay - 8, R['mercan-cizgi'], 4)
        cizgi(516, ay, 504, ay + 8, R['mercan-cizgi'], 4)
        const yolEtiket = { x: 450, y: ay - 12 }
        // </cizim-verisi>
        etiketler.push({ x: Y.ox + yolEtiket.x * s, y: Y.oy + yolEtiket.y * s - etiketBoyu(Y.yaziPx), tur: 'yazi', metin: M.etiket.cizgiYolu })
      }
    }
  }

  if (cizgiGorunur && !cizgiArkada) {
    taramaCizgisi()
    olcu.cizgiOnde = true
  }
  c.restore()

  // İlk sahnede basma alanı kendini gösterir.
  if (g.ipucu && g.faz === 'hazir' && !g.kagit) {
    const IP = T.ipucu
    const px = Y.W / 2
    const py = Y.ust + IP.ust
    const u = g.az ? 0 : (g.sus % sure('belirme')) / sure('belirme')
    const bas = g.az ? 0 : Math.sin(egri(Math.min(1, u * 2)) * PI) * IP.basma
    for (const k of N.halkalar) {
      const uu = g.az ? IP.azTaban + k : egri((u + k) % 1)
      c.beginPath()
      c.arc(px, py, IP.yaricap + uu * IP.yayilma, 0, 2 * PI)
      c.strokeStyle = saydam('kontur', g.az ? A.ipucuAz : A.ipucu * (1 - uu))
      c.lineWidth = IP.kalinlik
      c.stroke()
    }
    elips(px, py, IP.yaricap, IP.yaricap, saydam('krem', A.ipucuZemin), R.kontur, IP.kalinlik)
    // Parmak: basan bir parmak ucu
    // <cizim-verisi: parmak>
    c.save()
    c.translate(px + 10, py + 14 + bas)
    c.rotate(-0.5)
    kutu(-10, -10, 20, 44, 10, R.krem, R.kontur, 3)
    yol('M-6 -3 Q0 -8 6 -3', null, R.kontur, 2.4)
    c.restore()
    // </cizim-verisi>
  }

  for (const e of etiketler) olcu.etiketler.push(etiketCiz(Y, e))
  if (!g.kagit) sonOlcu = olcu
}

/** Temiz fotoğraf: çizgi, etiket ve süre yok. w ve h hedef piksel boyutudur (6:5). */
export function fotografCiz(ctx, w, h, veri) {
  const s = w / EN
  // Fotoğrafta martı da kadraja sığar: dört pozda ölçek buna göre seçilir.
  const yerPx = h - FOTO_BOY * s + YER * s
  const yer = { W: w, H: h, ust: 0, alt: 0, s, ox: 0, oy: h - FOTO_BOY * s, kz: 1, kzDort: Math.min(T.yerlesim.dortOran, yerPx / s / MARTI_TEPE), kok: 1, yaziPx: uzunluk('--yazi-kucuk'), yerPx, etiketY: h, satirBoy: 0, satir3: 1, satir4: 1, solPx: 0, sagPx: w }
  ciz(ctx, {
    yer,
    dpr: 1,
    sahne: veri.sahne,
    dort: veri.cekimler.length === 4,
    bonus: veri.cekimler.length === 4,
    faz: 'bitti',
    t: 0,
    held: 0,
    cekimler: veri.cekimler,
    basili: false,
    adim: false,
    incele: null,
    sus: 0,
    flaslar: [],
    az: true,
    ipucu: false,
    kagit: true,
  })
}
