// Kor Sekmesi arayüzü: girdi, döngü, gösterge, pencereler, kayıt.
// Kural modülü saftır. Bu dosya onu sabit adımla ilerletir ve olaylarını sese, çizime, duyuruya çevirir.
import * as K from '../kural/kural.mjs'
import { gunlukTohum, karistir } from '../kural/rastgele.mjs'
import { T, sure } from './tokenlar.js'
import { M, sayi, tarihYaz } from './metin.js'
import * as depo from './depo.js'
import { ses, titret } from './ses.js'
import { klavyeModu } from './klavye.js'
import * as cizim from './cizim.js'

const S = K.S
const el = (id) => document.getElementById(id)
const kok = document.documentElement
const sahne = el('sahne')
const tuval = el('tuval')
const menu = el('menu')
const sonucPenceresi = el('sonuc')
const testModu = new URLSearchParams(location.search).get('test') === '1'
const azSorgu = window.matchMedia('(prefers-reduced-motion: reduce)')
const RAD = Math.PI / T.aci.yarimTur
const sinirla = (v, a, b) => (v < a ? a : v > b ? b : v)

let kayit = depo.oku()
let d = null
let duraklat = false
let az = false
let sonKare = 0
let devamZamani = 0
let onizleme = null
let onizlemeAci = null
let nisanBasi = 0
let sonGirdi = 'isaretci' // isaretci, fare, klavye
let surukleme = null
let redIpucu = 0 // öz topu geri itti: kural ipucu bu kadar saniye kalır
let redDuyuruldu = false
let sonKacti = false
let inis = null // uçan topun iniş tahmini
let inisEski = true
let firlatYol = null // duran topun fırlatış yolu
let firlatAnahtar = ''
let bantZamanlayici = 0
let tekrarZamanlayici = 0
let sonucZamanlayici = 0
let bekleyenMod = null
let kayitUyarisi = false
const girdi = { hedef: null, yon: 0, yonSure: 0, firlat: false, aci: null }
const duyurular = []
const bantlar = []

// --- Yardımcılar ---------------------------------------------------------------------------
function bugun() {
  const t = new Date()
  const iki = (n) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`
}
const rekorAnahtari = (mod, rahat) => mod + (rahat ? 'Rahat' : '')
const gunlukTarih = () => String(gunlukTohum(bugun()))
const oyunBasladi = () => d.faz !== 'bitti' && (d.istat.firlatma > 0 || d.puan > 0 || d.duvarNo > 1)
const gucAdlari = (maske) =>
  Object.values(K.GUC)
    .filter((g) => maske & (1 << g))
    .map((g) => M.gucAdi[g])
    .join(', ')

/** Geçerli rekor. Günün Duvarı rekoru yalnız bugünün tohumu için geçerlidir. */
function rekorOku(mod, rahat) {
  const r = kayit.rekor[rekorAnahtari(mod, rahat)]
  if (!r) return null
  if (mod === 'gunluk' && r.tarih !== gunlukTarih()) return null
  return r
}

function hareketUygula() {
  az = kayit.ayar.azHareket ?? azSorgu.matches
  kok.dataset.hareket = az ? 'az' : 'tam'
}

function kaydet() {
  kayit.devam = d && d.faz !== 'bitti' ? K.disaAktar(d) : null
  if (!depo.yaz(kayit) && !kayitUyarisi) {
    kayitUyarisi = true
    duyurular.push(M.duyuru.kayitYok)
  }
}

function duyur(metin) {
  duyurular.push(metin)
}

function bantGoster(metin) {
  bantlar.push(metin)
}

function bildirimleriYaz() {
  if (duyurular.length) {
    el('duyuru').textContent = duyurular.join(' ')
    duyurular.length = 0
  }
  if (bantlar.length) {
    const b = el('bant')
    b.textContent = bantlar.join('\n')
    bantlar.length = 0
    b.classList.add('acik')
    clearTimeout(bantZamanlayici)
    bantZamanlayici = setTimeout(() => b.classList.remove('acik'), sure('bant'))
  }
}

// --- Oyun ----------------------------------------------------------------------------------
function rekorYaz() {
  const anahtar = rekorAnahtari(d.mod, d.rahat)
  const eski = rekorOku(d.mod, d.rahat)
  const yeni = d.puan > 0 && (!eski || d.puan > eski.puan)
  if (yeni) kayit.rekor[anahtar] = { puan: d.puan, duvar: d.duvarNo, tamam: d.tamamlandi, tarih: d.mod === 'gunluk' ? String(d.tohum) : '' }
  else if (eski && d.tamamlandi && d.puan === eski.puan) eski.tamam = true
  if (d.istat.enUzunAtis > kayit.enUzunZincir) kayit.enUzunZincir = d.istat.enUzunAtis
  return yeni
}

function yeniOyun(sec = {}) {
  const mod = sec.mod ?? (d ? d.mod : 'kosu')
  const rahat = sec.rahat ?? kayit.ayar.rahat
  const tohum = sec.tohum ?? (mod === 'gunluk' ? gunlukTohum(bugun()) : karistir(Date.now(), kayit.oyunSayisi))
  kayit.oyunSayisi++
  clearTimeout(sonucZamanlayici)
  d = K.yeniKosu({ tohum, mod, rahat })
  cizim.efektSifirla()
  girdi.hedef = null
  girdi.yon = 0
  girdi.firlat = false
  girdi.aci = null
  onizleme = null
  surukleme = null
  redIpucu = 0
  inis = null
  inisEski = true
  firlatAnahtar = ''
  olaylariIsle()
  kaydet()
}

function bittiIsle() {
  const yeniRekor = rekorYaz()
  kaydet()
  ses.cal(d.tamamlandi ? 'duvar' : 'bitti')
  duyur(d.tamamlandi ? M.duyuru.tamam(sayi(d.puan)) : M.duyuru.bitti(sayi(d.puan)))
  clearTimeout(sonucZamanlayici)
  sonucZamanlayici = setTimeout(() => sonucGoster(yeniRekor), sure('sonuc'))
}

function olaylariIsle() {
  const liste = d.olaylar
  if (!liste || !liste.length) return
  let kayitGerek = false
  for (let n = 0; n < liste.length; n++) {
    const e = liste[n]
    cizim.efektOlay(d, e, az, ogreniyor())
    switch (e.tur) {
      case 'duvar':
        bantGoster(d.mod === 'gunluk' ? M.bant.gunlukDuvar(e.no, S.GUNLUK_DUVAR) : M.bant.duvar(e.no))
        duyur(M.duyuru.duvar(e.no, d.kalanOz))
        kayitGerek = true
        break
      case 'top':
        girdi.hedef = d.top.x - T.oyun.baslangicKayma
        // Kor atıştan sonra kalan top söylenir. Kaçan top kendi duyurusunda söyler.
        if (d.istat.firlatma > 0 && !sonKacti) duyur(M.duyuru.topBitti(d.toplar))
        sonKacti = false
        redDuyuruldu = false
        kayitGerek = true
        break
      case 'firlat':
        ses.cal('firlat')
        // Yalnız yeni top sayılır. Duran topun yeniden fırlatılışı sayılmaz.
        if (d.top.sekme === 0) kayit.ogrenme.firlat++
        inisEski = true
        break
      case 'kenar':
      case 'tavan':
        ses.cal('kenar')
        inisEski = true
        break
      case 'kabuk':
        ses.cal('kabuk')
        titret(T.titresim.hafif, kayit.ayar.titresim)
        inisEski = true
        break
      case 'red':
        ses.cal('red')
        titret(T.titresim.hafif, kayit.ayar.titresim)
        inisEski = true
        // Ana kural ilk topun içinde söylenir: soğuk top özü kıramaz.
        if (kayit.ogrenme.nisan === 0) {
          redIpucu = T.oyun.kuralIpucuSure
          if (!redDuyuruldu) duyur(M.duyuru.red)
          redDuyuruldu = true
        }
        break
      case 'catlak':
        ses.cal('catlak')
        inisEski = true
        break
      case 'ayna':
      case 'donus':
        ses.cal('ayna')
        inisEski = true
        break
      case 'sekme':
        ses.cal('sekme', e.no - 1)
        titret(T.titresim.sekme, kayit.ayar.titresim)
        if (d.akici && e.no < e.hak) duyur(M.duyuru.sekme(e.no, e.hak))
        kayitGerek = true
        break
      case 'nisan':
        nisanBasi = performance.now()
        onizleme = null
        ses.cal('nisan')
        titret(T.titresim.nisan, kayit.ayar.titresim)
        duyur(M.duyuru.nisan)
        break
      case 'yapisti':
        duyur(M.duyuru.yapisti(e.no, e.hak))
        break
      case 'kor':
        ses.cal('korAt')
        titret(T.titresim.kor, kayit.ayar.titresim)
        kayit.ogrenme.nisan++
        break
      case 'oz':
        ses.cal('oz', e.sira - 1)
        titret(T.titresim.hafif, kayit.ayar.titresim)
        if (e.sogukGuc) {
          bantGoster(M.bant.sogukGuc)
          duyur(M.duyuru.sogukGuc)
        }
        break
      case 'guc':
        ses.cal('guc')
        kayit.ogrenme.guc++
        bantGoster(M.bant.guc(M.gucAdi[e.guc]))
        duyur(M.duyuru.guc(M.gucAdi[e.guc], M.gucEtki[e.guc]))
        break
      case 'sondu':
        ses.cal('sondu')
        duyur(M.duyuru.atis(e.oz, sayi(e.puan)))
        break
      case 'kacti':
        ses.cal('kacti')
        sonKacti = true
        titret(T.titresim.kacti, kayit.ayar.titresim)
        duyur(M.duyuru.kacti(Math.max(0, d.toplar)))
        break
      case 'ek-top':
        ses.cal('ekTop')
        if (e.neden === 'uzun-atis') bantGoster(M.bant.ekTop)
        duyur(M.duyuru.ekTop)
        break
      case 'tek-atis':
        bantGoster(M.bant.tekAtis(S.PUAN_TEK_ATIS))
        break
      case 'duvar-bitti':
        ses.cal('duvar')
        titret(T.titresim.duvar, kayit.ayar.titresim)
        // Top ekonomisi oyunun içinde görünür: biten duvar bir top verir.
        if (d.mod === 'kosu') bantGoster(M.bant.duvarBitti)
        duyur(M.duyuru.duvarBitti(e.no))
        break
      case 'usta':
        bantGoster(M.bant.usta)
        break
      case 'bitti':
        bittiIsle()
        break
    }
  }
  liste.length = 0
  if (kayitGerek) kaydet()
}

/** Her sabit adım için girdi. Klavye hızı adım başına işlenir, kare hızından bağımsızdır. */
function girdiVer() {
  const g = {}
  const f = d.faz
  if (f === 'bekle' || f === 'yapisik' || f === 'ucus') {
    let h = girdi.hedef
    if (girdi.yon) {
      girdi.yonSure += S.ADIM
      const hiz = Math.min(T.oyun.klavyeHiz, T.oyun.klavyeHiz0 + girdi.yonSure * T.oyun.klavyeIvme)
      // Uçan topta ok çubuğu taşır. Duran topta ok nişanı çevirir: sağ ok topu sağa yollar, çubuk sola kayar.
      h = f === 'ucus' ? d.cubukX + girdi.yon * hiz * S.ADIM : d.cubukX - girdi.yon * T.oyun.nisanHiz * S.ADIM
      girdi.hedef = null
    }
    if (f !== 'ucus') {
      // Bekleyen top çubuğun üstünde kalır. Değme yeri fırlatma açısını verir.
      const pay = (d.cubukG / 2) * T.oyun.beklemeOran
      h = sinirla(h ?? d.cubukX, d.top.x - pay, d.top.x + pay)
    }
    if (h != null) g.hedefX = h
  }
  if (f === 'nisan' && girdi.aci != null) {
    g.aci = girdi.aci
    girdi.aci = null
  }
  if (girdi.firlat) {
    g.firlat = true
    girdi.firlat = false
  }
  return g
}

function eylem() {
  ses.uyandir()
  if (duraklat) return
  if (d.faz === 'bekle' || d.faz === 'yapisik') girdi.firlat = true
  else if (d.faz === 'nisan') korIste()
}

function korIste() {
  // Yakalama anındaki basış koru atmaz. Kısa bir koruma süresi vardır.
  if (d.faz !== 'nisan' || performance.now() - nisanBasi < sure('nisan-koruma')) return
  girdi.firlat = true
}

function aciAdim(yon) {
  if (d.faz !== 'nisan') return
  // Aynı karede gelen iki basış da sayılır: bekleyen açı varsa ondan devam edilir.
  const yeni = K.centikle(K.centikle(girdi.aci ?? d.nisanAci) + yon * S.NISAN_CENTIK)
  girdi.aci = yeni
  const on = K.atisOnizle(d, yeni)
  duyur(on.tamYol ? M.duyuru.aci(yeni, on.oz, on.gucAlan.length ? 'alir' : on.gucSoguk.length ? 'soguk' : '') : M.duyuru.aciGizli(yeni))
}

// --- İşaretçi ------------------------------------------------------------------------------
function dunya(olay) {
  const k = tuval.getBoundingClientRect()
  return { x: ((olay.clientX - k.left) / k.width) * S.ALAN_G, y: ((olay.clientY - k.top) / k.height) * S.ALAN_Y }
}
const topaYakin = (p) => Math.hypot(p.x - d.top.x, p.y - d.top.y) <= T.nisan.topDokunma

function isaretle(p) {
  if (duraklat) return
  const t = d.top
  if (d.faz !== 'nisan') {
    // Uçan topta ve çubuk hizasında: çubuk işaretçiye gider.
    // Duran topta ve çubuğun üstünde: işaret edilen yere nişan alınır, çubuk ona göre kayar.
    if (d.faz === 'ucus' || p.y > t.y - T.nisan.oluBolge) girdi.hedef = p.x
    else {
      const aci = sinirla(Math.atan2(p.x - t.x, t.y - p.y) / RAD, -S.CUBUK_ACI, S.CUBUK_ACI)
      girdi.hedef = t.x - (aci / S.CUBUK_ACI) * (d.cubukG / 2)
    }
    return
  }
  if (topaYakin(p) || p.y > t.y - T.nisan.oluBolge) return
  const ham = Math.atan2(p.x - t.x, t.y - p.y) / RAD
  // Çentik sınırında titreyen parmak açıyı oynatmaz.
  if (Math.abs(ham - d.nisanAci) > T.nisan.histerezis) girdi.aci = ham
}

sahne.addEventListener('pointerdown', (o) => {
  if (o.button) return
  ses.uyandir()
  sonGirdi = o.pointerType === 'mouse' ? 'fare' : 'isaretci'
  try {
    sahne.setPointerCapture(o.pointerId)
  } catch {
    // Yakalama yoksa sürükleme yine çalışır.
  }
  const p = dunya(o)
  surukleme = { id: o.pointerId, faz: d.faz, topta: topaYakin(p) }
  isaretle(p)
})

sahne.addEventListener('pointermove', (o) => {
  if ((surukleme && surukleme.id === o.pointerId) || o.pointerType === 'mouse') isaretle(dunya(o))
})

sahne.addEventListener('pointerup', (o) => {
  if (!surukleme || surukleme.id !== o.pointerId) return
  const s = surukleme
  surukleme = null
  if (duraklat || d.faz !== s.faz) return
  const p = dunya(o)
  if (s.faz === 'bekle' || s.faz === 'yapisik') girdi.firlat = true
  else if (s.faz === 'nisan') {
    // Fare: açı imleçle seçilir, tıklama atar. Dokunma: bırakmak atmaz, kora ya da düğmeye basılır.
    const fare = o.pointerType === 'mouse' && p.y < d.top.y - T.nisan.oluBolge
    if (fare || (s.topta && topaYakin(p))) korIste()
  }
})

sahne.addEventListener('pointercancel', () => {
  surukleme = null
})

// --- Klavye --------------------------------------------------------------------------------
function yonTusu(yon, o) {
  o.preventDefault()
  sonGirdi = 'klavye'
  ses.uyandir()
  if (d.faz === 'nisan') aciAdim(yon)
  else if (girdi.yon !== yon) {
    girdi.yon = yon
    girdi.yonSure = 0
  }
}

addEventListener('keydown', (o) => {
  sonGirdi = 'klavye'
  if (o.altKey || o.ctrlKey || o.metaKey || menu.open || sonucPenceresi.open) return
  const dugmede = o.target instanceof Element && o.target.closest('button')
  if (o.key === 'ArrowLeft') yonTusu(-1, o)
  else if (o.key === 'ArrowRight') yonTusu(1, o)
  else if ((o.key === ' ' || o.key === 'Enter') && !dugmede) {
    o.preventDefault()
    sonGirdi = 'klavye'
    if (!o.repeat) eylem()
  } else if (o.key === 'Escape') {
    o.preventDefault()
    menuAc()
  }
})

addEventListener('keyup', (o) => {
  if ((o.key === 'ArrowLeft' && girdi.yon < 0) || (o.key === 'ArrowRight' && girdi.yon > 0)) girdi.yon = 0
})

addEventListener('blur', () => {
  girdi.yon = 0
})

// --- Alt düğmeler ----------------------------------------------------------------------------
function yonBirak(yon) {
  clearInterval(tekrarZamanlayici)
  if (girdi.yon === yon) girdi.yon = 0
}

for (const [id, yon] of [
  ['sol', -1],
  ['sag', 1],
]) {
  const b = el(id)
  b.addEventListener('pointerdown', (o) => {
    if (o.button || duraklat) return
    ses.uyandir()
    sonGirdi = 'isaretci'
    try {
      b.setPointerCapture(o.pointerId)
    } catch {
      // Yakalama yoksa düğme yine çalışır.
    }
    clearInterval(tekrarZamanlayici)
    if (d.faz === 'nisan') {
      aciAdim(yon)
      tekrarZamanlayici = setInterval(() => aciAdim(yon), sure('tekrar'))
    } else {
      girdi.yon = yon
      girdi.yonSure = 0
    }
  })
  for (const tur of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(tur, () => yonBirak(yon))
  b.addEventListener('click', (o) => {
    // Klavyeyle basış: tek adım.
    if (o.detail !== 0 || duraklat) return
    if (d.faz === 'nisan') aciAdim(yon)
    else if (d.faz === 'ucus') girdi.hedef = d.cubukX + yon * T.oyun.dugmeAdim
    else girdi.hedef = d.cubukX - yon * T.oyun.nisanAdim
  })
}

el('eylem').addEventListener('click', () => {
  if (d.faz === 'bekle' || d.faz === 'yapisik' || d.faz === 'nisan') ses.cal('dugme')
  eylem()
})

// --- Menü ve ayarlar -------------------------------------------------------------------------
function anahtarYaz(id, acik) {
  const b = el(id)
  b.setAttribute('aria-checked', String(acik))
  b.querySelector('.anahtar-durum').textContent = acik ? M.menu.acik : M.menu.kapali
}

function listeYaz(hedef, satirlar) {
  hedef.replaceChildren()
  for (const [ad, deger] of satirlar) {
    const dt = document.createElement('dt')
    dt.textContent = ad
    const dd = document.createElement('dd')
    dd.textContent = deger
    hedef.append(dt, dd)
  }
}

function menuDoldur(devam) {
  el('menu-baslik').textContent = devam ? M.menu.baslikDevam : M.menu.baslikDur
  el('tur-durum').textContent = M.menu.turDurum(d.mod === 'gunluk' ? M.menu.gunluk : M.menu.kosu, d.rahat)
  el('gunluk-aciklama').textContent = M.menu.gunlukAciklama(tarihYaz(new Date()))
  el('onay').hidden = true
  anahtarYaz('ayar-ses', kayit.ayar.ses)
  anahtarYaz('ayar-titresim', kayit.ayar.titresim)
  anahtarYaz('ayar-hareket', az)
  anahtarYaz('ayar-rahat', kayit.ayar.rahat)
  el('rahat-not').textContent = d.rahat !== kayit.ayar.rahat && oyunBasladi() ? M.menu.rahatBekliyor : M.menu.rahatAciklama
  const A = M.menu.satir
  const puanli = (r) => (r ? M.menu.rekorPuan(sayi(r.puan), r.duvar) : M.menu.rekorYok)
  const gunluk = (r) => (r ? M.menu.rekorGunluk(sayi(r.puan), r.tamam) : M.menu.rekorYok)
  const satirlar = [
    [A.kosu, puanli(rekorOku('kosu', false))],
    [A.gunluk, gunluk(rekorOku('gunluk', false))],
  ]
  if (kayit.ayar.rahat || kayit.rekor.kosuRahat || kayit.rekor.gunlukRahat) {
    satirlar.push([A.kosuRahat, puanli(rekorOku('kosu', true))], [A.gunlukRahat, gunluk(rekorOku('gunluk', true))])
  }
  satirlar.push([A.zincir, kayit.enUzunZincir ? M.menu.zincir(kayit.enUzunZincir) : M.menu.rekorYok])
  listeYaz(el('rekor-liste'), satirlar)
}

function menuAc(devam = false) {
  if (menu.open || sonucPenceresi.open || d.faz === 'bitti') return
  duraklat = true
  girdi.yon = 0
  surukleme = null
  clearInterval(tekrarZamanlayici)
  menuDoldur(devam)
  menu.showModal()
  el('surdur').focus()
  duyur(M.duyuru.durdu)
  bildirimleriYaz()
  kaydet()
}

menu.addEventListener('close', () => {
  duraklat = false
  // Uçan topa dönerken kısa bir hazırlık payı verilir.
  if (d.faz === 'ucus' || d.faz === 'kor') devamZamani = performance.now() + sure('devam')
  // Odak oyun alanına döner. Boşluk tuşu menüyü yeniden açmaz, topu fırlatır.
  sahne.focus()
  duyur(M.duyuru.surdu)
})

menu.addEventListener('click', (o) => {
  // Pencerenin dışına basmak sürdürür.
  if (o.target !== menu) return
  const k = menu.getBoundingClientRect()
  if (o.clientX < k.left || o.clientX > k.right || o.clientY < k.top || o.clientY > k.bottom) menu.close()
})

// Pencerede Tab döner: son düğmeden ilkine, ilkinden sona geçer. Odak pencerenin kendisine ve sayfaya düşmez.
for (const p of [menu, sonucPenceresi]) {
  p.addEventListener('keydown', (o) => {
    if (o.key !== 'Tab') return
    const liste = Array.from(p.querySelectorAll('button')).filter((b) => b.offsetParent !== null)
    if (!liste.length) return
    const ilk = liste[0]
    const son = liste[liste.length - 1]
    const su = document.activeElement
    const icte = liste.includes(su)
    if (o.shiftKey && (su === ilk || !icte)) {
      o.preventDefault()
      son.focus()
    } else if (!o.shiftKey && (su === son || !icte)) {
      o.preventDefault()
      ilk.focus()
    }
  })
}

el('duraklat').addEventListener('click', () => {
  ses.uyandir()
  ses.cal('dugme')
  menuAc()
})
el('surdur').addEventListener('click', () => menu.close())

function modBaslat(mod) {
  yeniOyun({ mod })
  menu.close()
  duyur(M.duyuru.yeni)
}

function modIste(mod, dugme) {
  ses.cal('dugme')
  if (!oyunBasladi()) {
    modBaslat(mod)
    return
  }
  bekleyenMod = { mod, dugme }
  el('onay').hidden = false
  el('onay-evet').focus()
}
el('mod-kosu').addEventListener('click', (o) => modIste('kosu', o.currentTarget))
el('mod-gunluk').addEventListener('click', (o) => modIste('gunluk', o.currentTarget))
el('onay-evet').addEventListener('click', () => {
  rekorYaz()
  modBaslat(bekleyenMod.mod)
})
el('onay-hayir').addEventListener('click', () => {
  el('onay').hidden = true
  bekleyenMod.dugme.focus()
})

el('ayar-ses').addEventListener('click', () => {
  kayit.ayar.ses = !kayit.ayar.ses
  ses.ayarla(kayit.ayar.ses)
  ses.uyandir()
  ses.cal('dugme')
  anahtarYaz('ayar-ses', kayit.ayar.ses)
  kaydet()
})
el('ayar-titresim').addEventListener('click', () => {
  kayit.ayar.titresim = !kayit.ayar.titresim
  titret(T.titresim.sekme, kayit.ayar.titresim)
  ses.cal('dugme')
  anahtarYaz('ayar-titresim', kayit.ayar.titresim)
  kaydet()
})
el('ayar-hareket').addEventListener('click', () => {
  kayit.ayar.azHareket = !az
  hareketUygula()
  ses.cal('dugme')
  anahtarYaz('ayar-hareket', az)
  kaydet()
})
el('ayar-rahat').addEventListener('click', () => {
  kayit.ayar.rahat = !kayit.ayar.rahat
  ses.cal('dugme')
  // Başlamamış oyunda hemen geçerli olur. Başlamış oyun bozulmaz.
  if (!oyunBasladi()) yeniOyun({ rahat: kayit.ayar.rahat })
  else if (d.rahat !== kayit.ayar.rahat) duyur(M.duyuru.rahatSonra)
  kaydet()
  menuDoldur(false)
  bildirimleriYaz()
})

// --- Sonuç -----------------------------------------------------------------------------------
function sonucGoster(yeniRekor) {
  if (d.faz !== 'bitti' || sonucPenceresi.open) return
  if (menu.open) menu.close()
  const gunluk = d.mod === 'gunluk'
  el('sonuc-baslik').textContent = d.tamamlandi ? M.sonuc.tamam : gunluk ? M.sonuc.gunlukBitti : M.sonuc.kosuBitti
  el('sonuc-puan').textContent = sayi(d.puan)
  el('sonuc-rekor').hidden = !yeniRekor
  const rekor = rekorOku(d.mod, d.rahat)
  const A = M.sonuc.satir
  listeYaz(el('sonuc-liste'), [
    [A.duvar, gunluk ? M.sonuc.duvarGunluk(d.tamamlandi ? S.GUNLUK_DUVAR : d.duvarNo - 1, S.GUNLUK_DUVAR) : String(d.duvarNo)],
    [A.zincir, M.menu.zincir(d.istat.enUzunAtis)],
    [A.atis, String(d.istat.atis)],
    [A.rekor, rekor ? sayi(rekor.puan) : M.menu.rekorYok],
  ])
  el('diger-mod').querySelector('.etiket').textContent = gunluk ? M.sonuc.kosuyaGec : M.sonuc.gunlugeGec
  sonucPenceresi.showModal()
  el('tekrar').focus()
}

function sonuctanBasla(mod) {
  ses.uyandir()
  ses.cal('dugme')
  sonucPenceresi.close()
  yeniOyun({ mod })
  sahne.focus()
  duyur(M.duyuru.yeni)
}
el('tekrar').addEventListener('click', () => sonuctanBasla(d.mod))
el('diger-mod').addEventListener('click', () => sonuctanBasla(d.mod === 'gunluk' ? 'kosu' : 'gunluk'))
// Sonuç penceresi Escape ile kapanmaz. Kapanırsa ekranda eylem kalmazdı.
sonucPenceresi.addEventListener('cancel', (o) => o.preventDefault())

// --- Gösterge --------------------------------------------------------------------------------
const sonYazilan = {}
function yaz(id, deger) {
  if (sonYazilan[id] === deger) return false
  sonYazilan[id] = deger
  el(id).textContent = deger
  return true
}

const ogreniyor = () => kayit.ogrenme.firlat < T.oyun.ipucuTekrar || kayit.ogrenme.nisan < T.oyun.ipucuTekrar
const inisGorunur = () => d.faz === 'ucus' && inis != null && (inis.kesin || d.rahat)

/** Anlatım satırı. Ana kural ve top ekonomisi ilk topların içinde, menü açmadan söylenir. */
function ipucuMetni() {
  if (duraklat || d.faz === 'bitti') return ''
  const O = kayit.ogrenme
  const esik = T.oyun.ipucuTekrar
  const f = d.faz
  const gir = sonGirdi === 'klavye' ? 'Klavye' : sonGirdi === 'fare' ? 'Fare' : 'Isaretci'
  const gucVar = d.gucSayisi > 0 && O.guc < T.oyun.gucIpucuTekrar
  if (f === 'nisan') {
    if (O.nisan === 0) return M.ipucu['nisanIlk' + gir]
    if (gucVar) return M.ipucu.nisanGuc
    return O.nisan < esik ? M.ipucu['nisan' + gir] : ''
  }
  if (f === 'kor') return O.nisan <= 1 ? M.ipucu.korYolda : ''
  if (f === 'ucus') {
    if (O.nisan > 0) return ''
    if (redIpucu > 0) return M.ipucu.red
    return inisGorunur() ? M.ipucu.karsila : M.ipucu.ucus
  }
  if (f === 'yapisik') {
    if (O.nisan === 0) return M.ipucu.dur(d.top.sekme, d.top.hak)
    return gucVar ? M.ipucu.gucDuvar : ''
  }
  if (O.firlat === 0) return M.ipucu['firlat' + gir]
  if (O.firlat < esik) return M.ipucu.ekonomi
  return gucVar ? M.ipucu.gucDuvar : ''
}

function gosterge() {
  yaz('puan', sayi(d.puan))
  yaz('duvar', d.mod === 'gunluk' ? M.sonuc.duvarGunluk(d.duvarNo, S.GUNLUK_DUVAR) : String(d.duvarNo))
  yaz('toplar', String(d.toplar))
  const yuva = d.mod === 'gunluk' ? S.GUNLUK_TOP : S.TOP_TAVAN
  const anahtar = yuva + '/' + d.toplar
  if (sonYazilan.nokta !== anahtar) {
    sonYazilan.nokta = anahtar
    const kutu = el('noktalar')
    while (kutu.children.length < yuva) kutu.append(document.createElement('span'))
    while (kutu.children.length > yuva) kutu.lastChild.remove()
    Array.from(kutu.children).forEach((n, sira) => n.classList.toggle('dolu', sira < d.toplar))
  }
  const E = M.eylem
  const etiket = { bekle: E.firlat, yapisik: E.firlat, ucus: E.ucuyor, nisan: E.korAt, kor: E.ucuyor, bitti: E.bitti }[d.faz]
  if (yaz('eylem-etiket', etiket)) el('eylem').setAttribute('aria-disabled', String(d.faz === 'ucus' || d.faz === 'kor' || d.faz === 'bitti'))
  const rozet = []
  if (d.top && d.top.gucler) rozet.push(M.rozet.buTop(gucAdlari(d.top.gucler)))
  if (d.tasinan) rozet.push(M.rozet.siradaki(gucAdlari(d.tasinan)))
  if (yaz('gucler', rozet.join('. '))) el('gucler').hidden = !rozet.length
  if (yaz('ipucu', ipucuMetni())) el('ipucu').hidden = !sonYazilan.ipucu
  // Öğrenme sürerken satır iki satırlık yer tutar: ipucu değişince sahne boy değiştirmez.
  const ogren = ogreniyor() || kayit.ogrenme.guc < T.oyun.gucIpucuTekrar
  if (sonYazilan.ogren !== ogren) {
    sonYazilan.ogren = ogren
    el('anlatim').classList.toggle('ogretiyor', ogren)
  }
}

// --- Döngü -----------------------------------------------------------------------------------
function kare(simdi) {
  const dt = Math.min(Math.max(0, simdi - sonKare) / T.oyun.msSaniye, T.oyun.enCokDt)
  sonKare = simdi
  const bekliyor = duraklat || simdi < devamZamani
  if (!bekliyor && d.faz !== 'bitti') K.ilerlet(d, dt, girdiVer)
  olaylariIsle()
  if (d.faz === 'nisan') {
    if (!onizleme || onizlemeAci !== d.nisanAci) {
      onizleme = K.atisOnizle(d, d.nisanAci)
      onizlemeAci = d.nisanAci
    }
  } else onizleme = null
  // İniş tahmini yalnız topun yönü değişince yeniden hesaplanır.
  if (d.faz !== 'ucus') inis = null
  else if (inisEski) inis = K.inisTahmini(d)
  inisEski = d.faz !== 'ucus'
  // Fırlatış yolu yalnız çubuk ya da top yer değiştirince yeniden hesaplanır.
  if (d.faz === 'bekle' || d.faz === 'yapisik') {
    const anahtar = d.cubukX + '/' + d.top.x + '/' + d.duvarNo + '/' + d.kalanOz + '/' + d.top.sekme
    if (anahtar !== firlatAnahtar) {
      firlatAnahtar = anahtar
      firlatYol = K.firlatOnizle(d)
    }
  } else {
    firlatYol = null
    firlatAnahtar = ''
  }
  if (redIpucu > 0 && !bekliyor) redIpucu -= dt
  cizim.efektIlerle(bekliyor ? 0 : dt, d, az)
  const okGoster = kayit.ogrenme.firlat < T.oyun.ipucuTekrar && !duraklat && d.faz === 'bekle'
  cizim.ciz({ d, onizleme, az, okGoster, firlatYol, inis: inisGorunur() ? inis : null })
  gosterge()
  bildirimleriYaz()
  requestAnimationFrame(kare)
}

// --- Başlangıç ---------------------------------------------------------------------------------
hareketUygula()
azSorgu.addEventListener('change', hareketUygula)
ses.ayarla(kayit.ayar.ses)
cizim.tuvalKur(tuval)
cizim.boyutla()
const boyutIzle = new ResizeObserver(() => cizim.boyutla())
boyutIzle.observe(sahne)
// Üst bilgi metindir. Kök yazı boyu değişince kutusu da değişir, tuval yazısı hemen güncellenir.
boyutIzle.observe(document.querySelector('.ust'))
addEventListener('resize', () => cizim.boyutla())
document.fonts.ready.then(() => cizim.boyutla())

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  girdi.yon = 0
  kaydet()
  // Sekme gizlenince uçan top durur. Dönüşte oyun sizi bekler.
  if (d.faz === 'ucus' || d.faz === 'kor') menuAc()
})
addEventListener('pagehide', kaydet)

const eski = depo.devamiKur(kayit.devam)
if (eski) {
  d = eski
  girdi.hedef = d.cubukX
  if (d.faz === 'ucus' || d.faz === 'kor') menuAc(true)
} else yeniOyun({ mod: 'kosu' })

if (testModu) {
  // Test kancası. Yalnız ?test=1 ile açılır. Durumu okur, tohum verir.
  window.__OYUN__ = {
    durum: () => ({
      faz: d.faz,
      mod: d.mod,
      rahat: d.rahat,
      tohum: d.tohum,
      puan: d.puan,
      toplar: d.toplar,
      duvarNo: d.duvarNo,
      kalanOz: d.kalanOz,
      cubukX: d.cubukX,
      cubukG: d.cubukG,
      nisanAci: d.nisanAci,
      tasinan: d.tasinan,
      top: { x: d.top.x, y: d.top.y, sekme: d.top.sekme, hak: d.top.hak, gucler: d.top.gucler },
      atis: d.istat.atis,
      firlatma: d.istat.firlatma,
      duraklat,
      az,
      klavye: klavyeModu(),
      ses: ses.durum(),
      inis: inisGorunur() ? inis.x : null,
      firlatYol,
      ogrenme: { ...kayit.ogrenme },
      ...cizim.tuvalBilgi(),
    }),
    basla: (sec) => {
      yeniOyun(sec)
      return d.tohum
    },
    inis: () => {
      if (d.faz !== 'ucus') return null
      const k = K.kopya(d)
      K.ucusuBitir(k)
      return k.faz === 'ucus' && k.duvarNo === d.duvarNo ? k.top.x : null
    },
    onizle: (aci) => {
      const o = K.atisOnizle(d, aci)
      return { oz: o.oz, puan: o.puan }
    },
    nokta: (x, y) => {
      const k = tuval.getBoundingClientRect()
      return { x: k.left + (x / S.ALAN_G) * k.width, y: k.top + (y / S.ALAN_Y) * k.height }
    },
  }
}

sonKare = performance.now()
requestAnimationFrame(kare)
