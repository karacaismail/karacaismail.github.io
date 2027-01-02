// Kenardan: Canvas çizimi. Kural durumunu değiştirmez, yalnız gösterir.
// Bütün hareket zamanın saf işlevidir: konum = f(şimdi). Kare hızı çizimi değiştirmez.
// Yeni hamle eski hareketi beklemez: kayan taş bulunduğu yerden yeni hedefine gider.
// Tuvalde yazı yoktur. Okunan bütün metin DOM içindedir.
import { T, R, saydam, sure, egri } from './tokenlar.js'
import { BOS, ORTAK, KAZIK } from '../kural/kural.mjs'

const DX = [1, -1, 0, 0]
const DY = [0, 0, 1, -1]
const TAS_RENK = ['', 'tas-1', 'tas-2', 'tas-3', 'tas-4', 'tas-5', 'ortak', 'kazik']
const TAM_TUR = Math.PI * 2

// <cizim-verisi: bicim>
// Her rengin kendi silueti vardır: daire, yumuşak kare, üçgen, artı, elmas. Ortak taş halka, kazık sekizgendir.
const KOSE = { kare: 0.42, ucgen: 0.3, arti: 0.17, elmas: 0.22, sekizgen: 0.12 }
const NOKTA = {
  kare: [[-0.88, -0.88], [0.88, -0.88], [0.88, 0.88], [-0.88, 0.88]],
  ucgen: [[0, -1.12], [1.1, 0.8], [-1.1, 0.8]],
  arti: [[-0.37, -1], [0.37, -1], [0.37, -0.37], [1, -0.37], [1, 0.37], [0.37, 0.37], [0.37, 1], [-0.37, 1], [-0.37, 0.37], [-1, 0.37], [-1, -0.37], [-0.37, -0.37]],
  elmas: [[0, -1.12], [0.9, 0], [0, 1.12], [-0.9, 0]],
  sekizgen: [[0.41, -1], [1, -0.41], [1, 0.41], [0.41, 1], [-0.41, 1], [-1, 0.41], [-1, -0.41], [-0.41, -1]],
}
const HALKA_IC = 0.5
const CIVI = 0.26
const SIR = { x: -0.14, y: -0.32, r: 1.16 }
const PARILTI = {
  daire: { x: -0.36, y: -0.44, rx: 0.27, ry: 0.13, aci: -0.62 },
  kare: { x: -0.4, y: -0.46, rx: 0.25, ry: 0.12, aci: -0.62 },
  ucgen: { x: -0.16, y: -0.5, rx: 0.2, ry: 0.1, aci: -1.05 },
  arti: { x: -0.1, y: -0.68, rx: 0.17, ry: 0.09, aci: -0.3 },
  elmas: { x: -0.22, y: -0.46, rx: 0.22, ry: 0.1, aci: -0.9 },
}
const UCGEN_KAYMA = 0.1
// Renk numarasından silüete. Sıra kural modülündeki renk sırasıdır.
const BICIM = ['', 'daire', 'kare', 'ucgen', 'arti', 'elmas']
// </cizim-verisi>

function cokgen(c, noktalar, r) {
  const n = noktalar.length
  const son = noktalar[n - 1]
  const ilk = noktalar[0]
  c.moveTo((son[0] + ilk[0]) / 2, (son[1] + ilk[1]) / 2)
  for (let i = 0; i < n; i++) {
    const a = noktalar[i]
    const b = noktalar[(i + 1) % n]
    c.arcTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, r)
  }
  c.closePath()
}

function kutu(c, x, y, w, h, r) {
  cokgen(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], Math.min(r, w / 2, h / 2))
}

/** Taşın yolunu birim yarıçapla kurar. */
function tasYolu(c, tur) {
  c.beginPath()
  const ad = BICIM[tur]
  if (ad === 'daire') c.arc(0, 0, 1, 0, TAM_TUR)
  else if (ad) cokgen(c, NOKTA[ad], KOSE[ad])
  else if (tur === ORTAK) {
    c.arc(0, 0, 1, 0, TAM_TUR)
    c.moveTo(HALKA_IC, 0)
    c.arc(0, 0, HALKA_IC, 0, TAM_TUR, true)
  } else cokgen(c, NOKTA.sekizgen, KOSE.sekizgen)
}
const bicimKayma = (tur) => (BICIM[tur] === 'ucgen' ? UCGEN_KAYMA : 0)

export function sahneOlustur(tuval) {
  const c = tuval.getContext('2d')
  let dpr = 1
  let genislik = 0
  let yukseklik = 0
  let w = 0
  let h = 0
  let hucre = T.tahta.enAzHucre
  let ox = 0
  let oy = 0
  let dikeyOran = T.tahta.dikeyOran
  let taslar = [] // hücre dizini -> taş
  let olenler = []
  let parcaciklar = []
  let iz = null
  let dalga = null
  let sarsinti = null
  let ret = null
  let gorseller = new Map()
  const sayac = { parcacik: 0, sarsinti: false, hareket: false }

  const yaricap = () => hucre * T.tas.yaricap
  const mx = (x) => ox + (x + 1 / 2) * hucre
  const my = (y) => oy + (y + 1 / 2) * hucre

  function yerlestir() {
    if (!w || !h) return
    const kenar = T.tahta.kenar
    const sigan = Math.floor(Math.min((genislik - kenar * 2) / w, (yukseklik - kenar * 2 - T.tahta.golge) / h))
    const yeni = Math.max(T.tahta.enAzHucre, Math.min(T.tahta.enCokHucre, sigan))
    if (yeni !== hucre) gorseller = new Map()
    hucre = yeni
    ox = Math.round((genislik - w * hucre) / 2)
    oy = Math.round(Math.max(T.tahta.kenar, (yukseklik - T.tahta.golge - h * hucre - T.tahta.kenar * 2) * dikeyOran + T.tahta.kenar))
  }

  function boyutla(cssEn, cssBoy, oran, ustte) {
    dikeyOran = ustte ? 0 : T.tahta.dikeyOran
    const yeniDpr = Math.min(T.tuval.dprEnCok, oran || 1)
    if (yeniDpr !== dpr) gorseller = new Map()
    dpr = yeniDpr
    genislik = cssEn
    yukseklik = cssBoy
    tuval.width = Math.round(cssEn * dpr)
    tuval.height = Math.round(cssBoy * dpr)
    yerlestir()
  }

  // Taş görseli bir kez çizilir, sonra kopyalanır. Boyut ya da keskinlik değişince yenilenir.
  function gorsel(tur) {
    if (gorseller.has(tur)) return gorseller.get(tur)
    const t = document.createElement('canvas')
    const boy = Math.ceil(hucre * dpr)
    t.width = boy
    t.height = boy
    const g = t.getContext('2d')
    const r = yaricap()
    g.scale(dpr, dpr)
    g.translate(hucre / 2, hucre / 2 + bicimKayma(tur) * r)
    // Düz gölge: taşın altında, aşağı kaymış aynı siluet.
    g.save()
    g.translate(0, hucre * T.tas.golge)
    g.scale(r, r)
    tasYolu(g, tur)
    g.fillStyle = saydam('murekkep', T.alfa.golge)
    g.fill('evenodd')
    g.restore()
    g.save()
    g.scale(r, r)
    tasYolu(g, tur)
    g.fillStyle = R[TAS_RENK[tur]]
    g.fill('evenodd')
    if (tur === ORTAK) {
      g.lineWidth = T.tas.ortakKontur / r
      g.strokeStyle = R.murekkep
      g.stroke()
    } else {
      // Mat sır: altta koyu hilal, üstte küçük parıltı.
      g.clip('evenodd')
      g.fillStyle = saydam('murekkep', T.alfa.sir)
      g.fillRect(-2, -2, 2 + 2, 2 + 2)
      g.beginPath()
      g.arc(SIR.x, SIR.y, SIR.r, 0, TAM_TUR)
      g.fillStyle = R[TAS_RENK[tur]]
      g.fill()
      g.beginPath()
      if (tur === KAZIK) {
        g.arc(0, 0, CIVI, 0, TAM_TUR)
        g.fillStyle = saydam('isik', T.alfa.kazikCivi)
      } else {
        const p = PARILTI[BICIM[tur]]
        g.ellipse(p.x, p.y, p.rx, p.ry, p.aci, 0, TAM_TUR)
        g.fillStyle = saydam('isik', T.alfa.parilti)
      }
      g.fill()
    }
    g.restore()
    gorseller.set(tur, t)
    return t
  }

  const yeniTas = (tur, x, y) => ({ tur, x, y, bx: x, by: y, t0: 0, sure: 0, dogum: null, olum: null, salla: null, yon: 0 })

  /** Tahtayı durumdan yeniden kurar. Hareket kuyruğu boşalır. */
  function tahtaKur(durum, { dizilme = false, simdi = 0 } = {}) {
    w = durum.w
    h = durum.h
    yerlestir()
    taslar = new Array(w * h).fill(null)
    olenler = []
    parcaciklar = []
    iz = dalga = sarsinti = ret = null
    sayac.parcacik = 0
    sayac.sarsinti = false
    sayac.hareket = dizilme
    let sira = 0
    for (let i = 0; i < w * h; i++) {
      const v = durum.hucre[i]
      if (v === BOS) continue
      const t = yeniTas(v, i % w, Math.floor(i / w))
      if (dizilme) t.dogum = { t0: simdi + sira++ * sure('dizilme-sira'), sure: sure('dizilme'), bas: T.tas.dizilmeBas }
      taslar[i] = t
    }
  }

  const konum = (t, simdi) => {
    if (!t.sure || simdi >= t.t0 + t.sure) return [t.x, t.y]
    if (simdi <= t.t0) return [t.bx, t.by]
    const u = egri((simdi - t.t0) / t.sure)
    return [t.bx + (t.x - t.bx) * u, t.by + (t.y - t.by) * u]
  }

  function parcacikSac(t, simdi) {
    const renk = R[TAS_RENK[t.tur]]
    for (let i = 0; i < T.parcacik.adet && parcaciklar.length < T.parcacik.enCok; i++) {
      const aci = Math.random() * TAM_TUR
      const hiz = T.parcacik.hiz + Math.random() * T.parcacik.hizSacilma
      parcaciklar.push({ x: t.x, y: t.y, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz - T.parcacik.hiz / 2, t0: simdi, sure: sure('parcacik'), boy: T.parcacik.boy + Math.random() * T.parcacik.boySacilma, renk })
      sayac.parcacik++
    }
  }

  /**
   * Kural olayını gösterime çevirir. Kural durumu çoktan güncellenmiştir.
   * Dönen değer seslerin eşleneceği anları verir (ms, şimdiden sonra).
   */
  function hamle(olay, yon, simdi, az) {
    // Süren hareket: ölenler hemen gider, kayanlar bulunduğu yerden devam eder.
    olenler = []
    for (const t of taslar) {
      if (!t) continue
      const [x, y] = konum(t, simdi)
      t.bx = x
      t.by = y
      t.t0 = simdi
      t.sure = 0
      t.dogum = null
      t.salla = null
    }
    sayac.parcacik = 0
    sayac.sarsinti = false
    sayac.hareket = true
    iz = dalga = sarsinti = ret = null

    const izSure = az ? 0 : sure('hizli')
    const bas = olay.isabet
    const bx = bas >= 0 ? bas % w : 0
    const by = bas >= 0 ? Math.floor(bas / w) : 0
    let enUzak = 0
    for (const g of olay.grup) {
      const t = taslar[g]
      taslar[g] = null
      if (!t) continue
      const uzaklik = Math.abs((g % w) - bx) + Math.abs(Math.floor(g / w) - by)
      enUzak = Math.max(enUzak, uzaklik)
      t.olum = { t0: simdi + izSure + (az ? 0 : uzaklik * sure('sira')), sure: az ? sure('az') : sure('ufalanma'), parcacik: !az, sacildi: false }
      olenler.push(t)
    }
    const grupBitis = olay.grup.length ? izSure + (az ? sure('az') : enUzak * sure('sira') + sure('ufalanma')) : izSure + (az ? 0 : sure('az'))
    if (olay.ortakDogdu) {
      const t = yeniTas(ORTAK, olay.ortakHucre % w, Math.floor(olay.ortakHucre / w))
      t.dogum = { t0: simdi + izSure, sure: az ? sure('az') : sure('dogum'), bas: 0 }
      taslar[olay.ortakHucre] = t
      if (!az) dalga = { x: t.x, y: t.y, t0: simdi + izSure, sure: sure('dalga') }
    }
    if (olay.bosFiske && bas >= 0 && taslar[bas] && !az) taslar[bas].salla = { t0: simdi + izSure, sure: sure('ret'), yon }
    // Kayma: kaynaklar boşalır, hedefler dolar.
    const kaymaSure = az ? sure('az') : sure('kayma')
    const yeni = taslar.slice()
    for (const k of olay.kayma) yeni[k.nereden] = null
    for (const k of olay.kayma) {
      const t = taslar[k.nereden]
      if (!t) continue
      t.x = k.nereye % w
      t.y = Math.floor(k.nereye / w)
      t.t0 = simdi + grupBitis
      t.sure = kaymaSure
      yeni[k.nereye] = t
    }
    taslar = yeni
    if (!az) {
      const uc = bas >= 0 ? [bx, by] : [yon < 2 ? (yon === 0 ? w - 1 : 0) : olaySira(olay), yon < 2 ? olaySira(olay) : yon === 2 ? h - 1 : 0]
      iz = { yon, x: uc[0], y: uc[1], t0: simdi, sure: izSure }
      if (olay.kayma.length) {
        sarsinti = { yon, t0: simdi + grupBitis + kaymaSure, sure: sure('sarsinti') }
        sayac.sarsinti = true
      }
    }
    return { grupAni: izSure, kaymaAni: grupBitis, kaymaSure, bitis: grupBitis + kaymaSure }
  }
  const olaySira = (olay) => Number(olay.hamle.slice(1, -1)) - 1

  /** Olmadı anı: tepsi iki yana kısa sarsılır. Az harekette çağrılmaz. */
  function sars(simdi, gecikme = 0) {
    sarsinti = { yon: 0, t0: simdi + gecikme, sure: sure('sarsinti') * 2, olmadi: true }
    sayac.sarsinti = true
  }

  function retGoster(yon, sira, simdi) {
    ret = { yon, sira, t0: simdi, sure: sure('ret') }
  }

  /** Bütün hareketi bitmiş sayar. Sekme gizlenince ve geri dönünce kullanılır. */
  function bitir() {
    olenler = []
    parcaciklar = []
    iz = dalga = sarsinti = ret = null
    for (const t of taslar) {
      if (!t) continue
      t.sure = 0
      t.dogum = null
      t.salla = null
    }
  }

  function serit(yon, sira, renk) {
    c.fillStyle = renk
    c.beginPath()
    if (yon < 2) kutu(c, ox, oy + sira * hucre, w * hucre, hucre, T.tahta.icKose)
    else kutu(c, ox + sira * hucre, oy, hucre, h * hucre, T.tahta.icKose)
    c.fill()
  }

  // Tepsi her karede doğrudan çizilir. Ayrı tuvale çizip kopyalamak denendi (2 Ocak 2027 Cumartesi günü):
  // JS çizim süresi düştü ama Chromium, 3 piksel oranında atlanan kareyi %0'dan %6-14'e çıkardı. Bu yüzden geri alındı.
  // Ölçüm: test/kare.test.mjs.
  function tepsi() {
    const k = T.tahta.kenar
    const x = ox - k
    const y = oy - k
    const en = w * hucre + k * 2
    const boy = h * hucre + k * 2
    c.fillStyle = R['kenar-koyu']
    c.beginPath()
    kutu(c, x, y + T.tahta.golge, en, boy, T.tahta.kenarKose)
    c.fill()
    c.fillStyle = R.kenar
    c.beginPath()
    kutu(c, x, y, en, boy, T.tahta.kenarKose)
    c.fill()
    c.fillStyle = R.tepsi
    c.beginPath()
    kutu(c, ox, oy, w * hucre, h * hucre, T.tahta.icKose)
    c.fill()
    // Kenardaki çentikler: her sıranın giriş yeri.
    c.strokeStyle = saydam('kenar-koyu', T.alfa.kenarCentik)
    c.lineWidth = T.tahta.centikKalinlik
    c.lineCap = 'round'
    c.beginPath()
    const a = (k - T.tahta.centik) / 2
    for (let i = 0; i < h; i++) {
      c.moveTo(x + a, my(i))
      c.lineTo(x + k - a, my(i))
      c.moveTo(x + en - a, my(i))
      c.lineTo(x + en - k + a, my(i))
    }
    for (let i = 0; i < w; i++) {
      c.moveTo(mx(i), y + a)
      c.lineTo(mx(i), y + k - a)
      c.moveTo(mx(i), y + boy - a)
      c.lineTo(mx(i), y + boy - k + a)
    }
    c.stroke()
    // Çukurlar.
    c.fillStyle = R.cukur
    const r = hucre * T.tahta.cukur
    c.beginPath()
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) kutu(c, mx(xx) - r, my(yy) - r, r * 2, r * 2, hucre * T.tahta.cukurKose)
    c.fill()
  }

  function girisOku(yon, sira, dolu) {
    // Fiskenin girdiği kenarda, içeri bakan üçgen.
    const k = T.tahta.kenar
    const yatay = yon < 2
    const px = yatay ? (yon === 0 ? ox : ox + w * hucre) : mx(sira)
    const py = yatay ? my(sira) : yon === 2 ? oy : oy + h * hucre
    c.save()
    c.translate(px, py)
    c.rotate(Math.atan2(DY[yon], DX[yon]))
    c.beginPath()
    c.moveTo(T.isaret.ok - k / 2, 0)
    c.lineTo(-k - 1, -T.isaret.okKalin)
    c.lineTo(-k - 1, T.isaret.okKalin)
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = T.tas.kontur
    c.strokeStyle = R.murekkep
    c.fillStyle = dolu ? R.murekkep : R.isik
    c.fill()
    c.stroke()
    c.restore()
  }

  function tasCiz(t, simdi, g) {
    let [x, y] = konum(t, simdi)
    let olcek = 1
    let alfa = g.soluk && t.tur !== KAZIK ? T.alfa.olmadi : 1
    if (t.dogum) {
      const u = egri((simdi - t.dogum.t0) / t.dogum.sure)
      if (u <= 0) return
      olcek *= t.dogum.bas + (1 - t.dogum.bas) * u
      alfa *= u
      if (u >= 1) t.dogum = null
    }
    if (t.olum) {
      const u = egri((simdi - t.olum.t0) / t.olum.sure)
      olcek *= 1 - u
      alfa *= 1 - u
      if (u > 0 && t.olum.parcacik && !t.olum.sacildi) {
        t.olum.sacildi = true
        parcacikSac(t, simdi)
      }
    }
    let px = mx(x)
    let py = my(y)
    if (t.salla) {
      const u = (simdi - t.salla.t0) / t.salla.sure
      if (u >= 1) t.salla = null
      else if (u > 0) {
        const s = Math.sin(u * TAM_TUR * 2) * (1 - u) * T.isaret.retKayma
        px += DX[t.salla.yon] * s
        py += DY[t.salla.yon] * s
      }
    }
    const on = g.onizleme
    let kontur = false
    if (on && !t.olum) {
      const no = t.y * w + t.x
      if (on.grup.has(no)) {
        py -= T.tas.kalkma
        olcek *= T.tas.kalkmaOlcek
        kontur = true
      } else if (on.gecerli && t.tur !== KAZIK && !on.sonrasi) {
        px += DX[on.yon] * T.tas.durtme
        py += DY[on.yon] * T.tas.durtme
      }
      if (on.sonrasi && t.tur !== KAZIK) alfa *= on.grup.has(no) ? T.alfa.soluk : T.alfa.eskiYer
    }
    if (olcek <= 0 || alfa <= 0) return
    const boy = hucre * olcek
    c.globalAlpha = alfa
    c.drawImage(gorsel(t.tur), px - boy / 2, py - boy / 2, boy, boy)
    c.globalAlpha = 1
    if (kontur) {
      const r = yaricap() * olcek
      c.save()
      c.translate(px, py + bicimKayma(t.tur) * r)
      c.scale(r, r)
      tasYolu(c, t.tur)
      c.lineWidth = T.tas.kontur / r
      c.lineJoin = 'round'
      c.strokeStyle = t.tur === ORTAK ? R.isik : R.murekkep
      c.stroke()
      c.restore()
    }
  }

  // Kayma önizlemesi: taşlar yığılacakları yerde yarı saydam görünür. Şimdiki yerleri soluklaşır.
  function hayaletler(sonrasi) {
    c.globalAlpha = T.alfa.hayalet
    for (let i = 0; i < sonrasi.length; i++) {
      const v = sonrasi[i]
      if (v === BOS || v === KAZIK) continue
      c.drawImage(gorsel(v), mx(i % w) - hucre / 2, my(Math.floor(i / w)) - hucre / 2, hucre, hucre)
    }
    c.globalAlpha = 1
  }

  function gostergeCiz(g, simdi, az) {
    const { yon, sira } = g
    const yatay = yon < 2
    const uzun = yatay ? w : h
    const yol = Math.min(T.gosterge.yol, uzun - 1)
    const basX = yatay ? (yon === 0 ? 0 : w - 1) : sira
    const basY = yatay ? sira : yon === 2 ? 0 : h - 1
    const devir = az ? 1 : ((simdi - g.t0) % sure('gosterge')) / sure('gosterge')
    const u = az ? 1 : egri(Math.min(1, Math.max(0, (devir - T.gosterge.bas) / (T.gosterge.son - T.gosterge.bas))))
    const gorunur = az ? 1 : Math.min(1, devir / T.gosterge.bas, (1 - devir) / (1 - T.gosterge.son))
    const x0 = mx(basX)
    const y0 = my(basY)
    const x1 = x0 + DX[yon] * yol * hucre * u
    const y1 = y0 + DY[yon] * yol * hucre * u
    c.lineCap = 'round'
    c.strokeStyle = saydam('murekkep', T.alfa.gostergeIz * gorunur)
    c.lineWidth = hucre * T.gosterge.izKalin
    c.beginPath()
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
    c.stroke()
    if (az) {
      // Duran ok: yön ucu.
      const b = hucre * T.gosterge.okBoy
      c.save()
      c.translate(x1, y1)
      c.rotate(Math.atan2(DY[yon], DX[yon]))
      c.fillStyle = saydam('murekkep', T.alfa.gosterge)
      c.beginPath()
      c.moveTo(b, 0)
      c.lineTo(-b / 2, -b)
      c.lineTo(-b / 2, b)
      c.closePath()
      c.fill()
      c.restore()
      return
    }
    c.fillStyle = saydam('murekkep', T.alfa.gosterge * gorunur)
    c.beginPath()
    c.arc(x1, y1, hucre * T.gosterge.parmak, 0, TAM_TUR)
    c.fill()
    c.strokeStyle = saydam('isik', gorunur)
    c.lineWidth = T.tas.kontur
    c.beginPath()
    c.arc(x1, y1, hucre * T.gosterge.halka, 0, TAM_TUR)
    c.stroke()
  }

  /** Bir kare çizer. Hareket sürüyorsa true döner. */
  function ciz(simdi, g) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.clearRect(0, 0, genislik, yukseklik)
    if (!w) return (sayac.hareket = false)
    let canli = false
    let kx = 0
    let ky = 0
    if (sarsinti) {
      const u = (simdi - sarsinti.t0) / sarsinti.sure
      if (u >= 1) sarsinti = null
      else {
        canli = true
        if (u > 0) {
          // Kayma sarsıntısı tek yöne gider gelir. Olmadı sarsıntısı iki yana sallanır ve söner.
          const s = sarsinti.olmadi ? Math.sin(u * TAM_TUR * 2) * (1 - u) * T.sarsinti.olmadiGenlik : Math.sin(u * Math.PI) * T.sarsinti.genlik
          kx = DX[sarsinti.yon] * s
          ky = DY[sarsinti.yon] * s
        }
      }
    }
    c.setTransform(dpr, 0, 0, dpr, kx * dpr, ky * dpr)
    tepsi()

    const on = g.onizleme
    if (g.secili && !on) {
      serit(0, g.secili.y, saydam('murekkep', T.alfa.seritGecersiz))
      serit(2, g.secili.x, saydam('murekkep', T.alfa.seritGecersiz))
    }
    if (on) serit(on.yon, on.sira, saydam('murekkep', on.gecerli ? T.alfa.serit : T.alfa.seritGecersiz))
    if (g.gosterge) serit(g.gosterge.yon, g.gosterge.sira, saydam('murekkep', T.alfa.serit))
    if (ret) {
      const u = (simdi - ret.t0) / ret.sure
      if (u >= 1) ret = null
      else {
        canli = true
        serit(ret.yon, ret.sira, saydam('murekkep', T.alfa.seritRet * (1 - egri(Math.max(0, u)))))
      }
    }
    if (g.secili) {
      // Seçili hücre: çukur koyulaşır. Çevreyi saran çizgi yoktur.
      const r = hucre * T.tahta.cukur
      c.fillStyle = saydam('murekkep', T.alfa.secili)
      c.beginPath()
      kutu(c, mx(g.secili.x) - r, my(g.secili.y) - r, r * 2, r * 2, hucre * T.tahta.cukurKose)
      c.fill()
    }

    for (const t of olenler) {
      tasCiz(t, simdi, g)
      canli = true
    }
    olenler = olenler.filter((t) => simdi < t.olum.t0 + t.olum.sure)
    for (const t of taslar) {
      if (!t) continue
      tasCiz(t, simdi, g)
      if (t.dogum || t.salla || (t.sure && simdi < t.t0 + t.sure)) canli = true
    }
    if (on && on.sonrasi) hayaletler(on.sonrasi)
    if (on) girisOku(on.yon, on.sira, on.gecerli)

    // Klavye imleci: hücrenin alt kenarında düz çubuk. Çevreyi sarmaz.
    if (g.imlec && g.secili) {
      const pay = T.isaret.imlecPay
      c.fillStyle = R.murekkep
      c.fillRect(ox + g.secili.x * hucre + pay, oy + (g.secili.y + 1) * hucre - T.isaret.imlec - 1, hucre - pay * 2, T.isaret.imlec)
    }

    if (iz) {
      const u = (simdi - iz.t0) / iz.sure
      if (!(u < 2)) iz = null
      else {
        canli = true
        const yatay = iz.yon < 2
        const k = T.tahta.kenar
        const x0 = yatay ? (iz.yon === 0 ? ox - k / 2 : ox + w * hucre + k / 2) : mx(iz.x)
        const y0 = yatay ? my(iz.y) : iz.yon === 2 ? oy - k / 2 : oy + h * hucre + k / 2
        const ilerleme = egri(Math.min(1, u))
        const x1 = x0 + (mx(iz.x) - x0) * ilerleme
        const y1 = y0 + (my(iz.y) - y0) * ilerleme
        c.strokeStyle = saydam('murekkep', T.alfa.iz * Math.min(1, 2 - u))
        c.lineWidth = T.isaret.iz
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(x0, y0)
        c.lineTo(x1, y1)
        c.stroke()
        c.fillStyle = c.strokeStyle
        c.beginPath()
        c.arc(x1, y1, T.isaret.izUc, 0, TAM_TUR)
        c.fill()
      }
    }
    if (dalga) {
      const u = (simdi - dalga.t0) / dalga.sure
      if (u >= 1) dalga = null
      else {
        canli = true
        if (u > 0) {
          const e = egri(u)
          c.strokeStyle = saydam('murekkep', T.alfa.dalga * (1 - e))
          c.lineWidth = T.dalga.kalinlik
          c.beginPath()
          c.arc(mx(dalga.x), my(dalga.y), hucre * (T.dalga.bas + (T.dalga.son - T.dalga.bas) * e), 0, TAM_TUR)
          c.stroke()
        }
      }
    }
    if (parcaciklar.length) {
      canli = true
      parcaciklar = parcaciklar.filter((p) => simdi < p.t0 + p.sure)
      for (const p of parcaciklar) {
        const sn = (simdi - p.t0) / 1000
        const u = (simdi - p.t0) / p.sure
        const boy = hucre * p.boy * (1 - u / 2)
        c.globalAlpha = T.alfa.parcacik * (1 - u * u)
        c.fillStyle = p.renk
        c.beginPath()
        c.arc(mx(p.x + p.vx * sn), my(p.y + p.vy * sn + (T.parcacik.cekim * sn * sn) / 2), boy, 0, TAM_TUR)
        c.fill()
      }
      c.globalAlpha = 1
    }
    sayac.hareket = canli
    if (g.gosterge) {
      gostergeCiz(g.gosterge, simdi, g.az)
      if (!g.az) canli = true
    }
    return canli
  }

  function hucreBul(px, py) {
    const x = Math.floor((px - ox) / hucre)
    const y = Math.floor((py - oy) / hucre)
    return x >= 0 && y >= 0 && x < w && y < h ? { x, y } : null
  }

  return {
    boyutla,
    tahtaKur,
    hamle,
    retGoster,
    sars,
    bitir,
    ciz,
    hucreBul,
    sayac,
    hucreMerkez: (x, y) => ({ x: mx(x), y: my(y) }),
    yerlesim: () => ({ x: ox - T.tahta.kenar, y: oy - T.tahta.kenar, w: w * hucre + T.tahta.kenar * 2, h: h * hucre + T.tahta.kenar * 2 + T.tahta.golge, hucre, dpr }),
  }
}
