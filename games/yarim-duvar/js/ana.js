// Yarım Duvar arayüzü: girdi, oyun akışı, gösterge, pencereler ve kayıt.
// Kural burada yoktur. Her karar kural/kural.mjs içindeki saf işlevlerden gelir.
import * as K from '../kural/kural.mjs'
import { BOLUMLER, BOLUM_SAYISI, bolumTanimi, gunlukTanimlar, tarihMetni } from '../kural/icerik.mjs'
import { T, sure, remOlarak } from './tokenlar.js'
import { M } from './metin.js'
import * as depo from './depo.js'
import * as ses from './ses.js'
import * as cizim from './cizim.js'
import './klavye.js'

const $ = (id) => document.getElementById(id)
const O = T.oyun
const V = T.titresim
const param = new URLSearchParams(location.search)
const TEST = param.get('test') === '1'
const kok = document.documentElement
const govde = document.body
const azSorgu = window.matchMedia('(prefers-reduced-motion: reduce)')
const yataySorgu = window.matchMedia('(orientation: landscape)')

const el = {
  tahta: $('tahta'), tuval: $('tuval'), tut: $('tut'), tutMetin: $('tutMetin'), tutAlt: $('tutAlt'), yon: $('yon'), yonMetin: $('yonMetin'),
  yonYatay: $('yonYatay'), yonDikey: $('yonDikey'), bitir: $('bitir'), baslik: $('baslik'), yuzde: $('yuzde'), hedef: $('hedef'),
  cubukDolgu: $('cubukDolgu'), cubukHedef: $('cubukHedef'), kesimYazi: $('kesimYazi'), kesimler: $('kesimler'), durumSatiri: $('durumSatiri'),
  pafta: $('pafta'), ayarlar: $('ayarlar'), sonuc: $('sonuc'), katlar: $('katlar'), paftaNot: $('paftaNot'),
  odakCubuk: document.querySelector('.odak-cubuk'),
}

let { kayit, calisiyor: depoCalisiyor } = depo.yukle()

// Oyun durumu. "durum" kural modülünün durumudur, gerisi arayüzündür.
// faz: nisan (dünya durur, nişan alınır), akis (tutuluyor, dünya akar), aski (kesim sürüyor ama oyun kesildi), sonuc.
const o = {
  tanim: null, durum: null, hamleler: [], surum: 0,
  mod: 'pafta', bolum: 1, gunluk: null,
  nisan: { x: G2(), y: Y2(), eksen: 'y' }, bilgi: null, iz: null, izDurum: null,
  faz: 'nisan', tutuluyor: false, birikim: 0, tehlike: [], sonKesim: null, ipucu: false,
  sonucZamani: 0, kayitBirikim: 0,
}
let kirli = true
let kare = 0
let sonZaman = 0
let dongu = 0
let duraklatildi = false
let sonGirdi = -Infinity
let sonNisanSesi = 0

function G2() { return K.G / 2 }
function Y2() { return K.Y / 2 }

const azHareket = () => kayit.ayar.azHareket || azSorgu.matches
const asagi = (x) => Math.floor(x + O.yuvarlamaPayi)
const pencereAcik = () => el.pafta.open || el.ayarlar.open || el.sonuc.open

function bugun() {
  const verilen = TEST ? param.get('tarih') : null
  if (verilen) return verilen
  const t = new Date()
  const iki = (n) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`
}

function kaydet() {
  depoCalisiyor = depo.kaydet(kayit)
}

/** Durum satırı canlı bölgedir. gorunen ekranda durur, ek yalnız ekran okuyucuya okunur. */
function duyur(gorunen, ek = '') {
  if (Array.isArray(gorunen)) [gorunen, ek] = gorunen
  const gizli = document.createElement('span')
  gizli.className = 'gorunmez'
  gizli.textContent = ek ? ' ' + ek : ''
  el.durumSatiri.replaceChildren(gorunen, gizli)
}

// --- Tahta kurma -----------------------------------------------------------------
const nisanGecerliMi = (n) => !!n && Number.isInteger(n.x) && Number.isInteger(n.y) && n.x >= 0 && n.x <= K.G && n.y >= 0 && n.y <= K.Y && (n.eksen === 'y' || n.eksen === 'd')

/** Kayıttaki yarım kesimi yeniden kurar. Kesim aynı adımda, askıda döner. Kurulamazsa null verir. */
function surenKur(durum, suren) {
  if (!nisanGecerliMi(suren)) return null
  try {
    const r = K.kesimBaslat(durum, suren.x, suren.y, suren.eksen)
    if (r.olaylar[0].tur === 'gecersiz') return null
    const d = suren.adim > 0 ? K.ilerlet(r.durum, suren.adim).durum : r.durum
    return d.kesim && K.denetle(d).length === 0 ? d : null
  } catch {
    return null
  }
}

/** ek: { suren, nisan } kayıttan gelen yarım kesim ve nişan. */
function tahtaKur(tanim, hamleler = [], ek = {}) {
  let durum
  let gecerli = hamleler
  try {
    durum = K.yenidenOynat(tanim, hamleler)
    if (K.denetle(durum).length || durum.sayac.kesim !== hamleler.length) throw new Error('kayıt tutmuyor')
  } catch {
    durum = K.durumKur(tanim)
    gecerli = []
  }
  if (durum.bitti) {
    durum = K.durumKur(tanim)
    gecerli = []
  }
  const ayni = gecerli === hamleler
  const askida = ayni && ek.suren ? surenKur(durum, ek.suren) : null
  o.tanim = tanim
  o.durum = askida || durum
  o.hamleler = gecerli.slice()
  o.surum++
  o.faz = askida ? 'aski' : 'nisan'
  o.tutuluyor = false
  o.tehlike = []
  o.sonKesim = null
  o.kayitBirikim = 0
  const ipucu = tanim.ipucu
  o.ipucu = !!ipucu && gecerli.length === 0 && !askida
  if (askida) o.nisan = { x: ek.suren.x, y: ek.suren.y, eksen: ek.suren.eksen }
  else if (ayni && nisanGecerliMi(ek.nisan)) o.nisan = { x: ek.nisan.x, y: ek.nisan.y, eksen: ek.nisan.eksen }
  else o.nisan = ipucu && gecerli.length === 0 ? { ...ipucu } : { x: G2(), y: Y2(), eksen: 'y' }
  ses.ormeDur()
  cizim.temizle()
  akisIsareti(false)
  nisanGuncelle()
  gostergeGuncelle()
  devamKaydet()
  duyur(askida ? askiMetni() : acilisIpucu())
}

const askiMetni = () => (kayit.ayar.tutmadan ? M.durum.askiTutmadan : M.durum.aski)

/** Bölümün başında durum satırında duran tek satırlık ipucu. Yoksa boş metin. */
function acilisIpucu() {
  if (o.mod !== 'pafta' || o.hamleler.length) return ''
  const anahtar = 'b' + o.bolum
  return (kayit.ayar.tutmadan && M.ogret.acilisTutmadan[anahtar]) || M.ogret.acilis[anahtar] || ''
}

function bolumAc(no) {
  o.mod = 'pafta'
  o.bolum = no
  o.gunluk = null
  kayit.son = { bolum: no }
  tahtaKur(bolumTanimi(no, { rahat: kayit.ayar.rahat }))
}

function gunlukAc(sira = 0, sonuclar = [], hamleler = [], ek = {}) {
  const tarih = bugun()
  o.mod = 'gunluk'
  o.gunluk = { tarih, sira, sonuclar }
  tahtaKur(gunlukTanimlar(tarih, { rahat: kayit.ayar.rahat })[sira], hamleler, ek)
}

/** Tahtayı, nişanı ve varsa süren kesimi kaydeder. Süren kesim geri dönüşte aynı adımda, askıda kurulur. */
function devamKaydet() {
  if (o.faz === 'sonuc') return
  const kg = o.durum.kesim ? K.kesimGorunumu(o.durum) : null
  const ortak = {
    rahat: kayit.ayar.rahat, hamleler: o.hamleler,
    suren: kg ? { x: kg.x, y: kg.y, eksen: kg.eksen, adim: kg.adim } : null,
    nisan: { ...o.nisan },
  }
  kayit.devam = o.mod === 'pafta'
    ? { mod: 'pafta', bolum: o.bolum, ...ortak }
    : { mod: 'gunluk', tarih: o.gunluk.tarih, sira: o.gunluk.sira, sonuclar: o.gunluk.sonuclar, ...ortak }
  kaydet()
}

function baslangic() {
  const d = kayit.devam
  const istenen = TEST && !kayit.son && !d ? Number(param.get('bolum')) : 0
  if (Number.isInteger(istenen) && istenen >= 1 && istenen <= BOLUM_SAYISI) {
    kayit.pafta.acik = Math.max(kayit.pafta.acik, istenen)
    return bolumAc(istenen)
  }
  const ayniMod = d && d.rahat === kayit.ayar.rahat
  if (d && d.mod === 'gunluk' && d.tarih === bugun()) {
    return gunlukAc(d.sira, d.sonuclar, ayniMod ? d.hamleler : [], ayniMod ? d : {})
  }
  if (d && d.mod === 'pafta' && d.bolum <= kayit.pafta.acik) {
    o.mod = 'pafta'
    o.bolum = d.bolum
    o.gunluk = null
    kayit.son = { bolum: d.bolum }
    return tahtaKur(bolumTanimi(d.bolum, { rahat: kayit.ayar.rahat }), ayniMod ? d.hamleler : [], ayniMod ? d : {})
  }
  bolumAc(kayit.son ? Math.min(kayit.son.bolum, kayit.pafta.acik) : 1)
}

// --- Gösterge ---------------------------------------------------------------------
function gostergeGuncelle() {
  const d = o.durum
  const y = asagi(K.yuzde(d))
  const tamam = K.hedefTamam(d)
  el.baslik.textContent = o.mod === 'pafta' ? M.baslik.bolum(o.bolum) : M.baslik.gunluk(o.gunluk.sira + 1)
  el.yuzde.textContent = M.gosterge.yuzde(y)
  el.yuzde.setAttribute('aria-label', M.gosterge.yuzdeAd(y))
  el.hedef.textContent = M.gosterge.hedef(d.hedef)
  el.cubukDolgu.style.setProperty('inline-size', K.yuzde(d) + '%')
  el.cubukHedef.style.setProperty('inset-inline-start', d.hedef + '%')
  el.kesimYazi.textContent = M.gosterge.kesim(d.kalan)
  while (el.kesimler.children.length > d.kesimHakki) el.kesimler.lastChild.remove()
  while (el.kesimler.children.length < d.kesimHakki) {
    const pip = document.createElement('span')
    pip.className = 'pip'
    el.kesimler.append(pip)
  }
  ;[...el.kesimler.children].forEach((pip, i) => pip.toggleAttribute('data-bos', i >= d.kalan))
  govde.toggleAttribute('data-hedef-tamam', tamam)
  el.bitir.setAttribute('aria-disabled', String(!(tamam && !d.bitti && o.faz === 'nisan')))
  kirli = true
}

const ekranYatay = () => (o.nisan.eksen === 'y') !== cizim.yerlesim().cevrik

function nisanGuncelle() {
  const d = o.durum
  // Kesim sürerken (askıda) nişan bilgisi kesimden önceki tahtaya göre kalır: kılavuzun boyu oradan okunur.
  o.bilgi = K.nisanBilgisi(d.kesim ? K.iptal(d).durum : d, o.nisan.x, o.nisan.y, o.nisan.eksen)
  if (o.izDurum !== d && !d.kesim) {
    o.iz = K.yolIzi(d, O.izSuresi)
    o.izDurum = d
  }
  const yatay = ekranYatay()
  const yonAdi = yatay ? M.yon.yatay : M.yon.dikey
  el.yonMetin.textContent = yonAdi
  el.yon.setAttribute('aria-label', M.yon.ad(yonAdi.toLocaleLowerCase('tr')))
  el.yonYatay.toggleAttribute('hidden', !yatay)
  el.yonDikey.toggleAttribute('hidden', yatay)
  tutGuncelle()
  kirli = true
}

function tutGuncelle() {
  const tutmadan = kayit.ayar.tutmadan
  let metin
  let kapali = false
  if (o.tutuluyor) {
    if (o.tehlike.length) metin = tutmadan ? M.tut.tehlikeTutmadan : M.tut.tehlike
    else metin = tutmadan ? M.tut.akisTutmadan : M.tut.akis
  } else if (o.faz === 'aski') {
    metin = tutmadan ? M.tut.askiTutmadan : M.tut.aski
  } else if (o.bilgi && !o.bilgi.gecerli) {
    kapali = true
    metin = o.bilgi.neden === 'hak-yok' || o.bilgi.neden === 'bolum-bitti' ? M.tut.hakYok : M.tut.gecersiz
  } else metin = tutmadan ? M.tut.hazirTutmadan : M.tut.hazir
  if (el.tutMetin.textContent !== metin) el.tutMetin.textContent = metin
  el.tut.setAttribute('aria-disabled', String(kapali))
  el.tutAlt.textContent = M.tut.klavye
  govde.toggleAttribute('data-ipucu', o.ipucu && !o.tutuluyor)
  govde.toggleAttribute('data-aski', o.faz === 'aski')
}

function akisIsareti(acik) {
  govde.toggleAttribute('data-akis', acik)
  if (!acik) govde.removeAttribute('data-tehlike')
}

// --- Nişan ------------------------------------------------------------------------
function nisanKoy(x, y, eksen = o.nisan.eksen, sesli = true) {
  const nx = Math.min(K.G, Math.max(0, x))
  const ny = Math.min(K.Y, Math.max(0, y))
  if (nx === o.nisan.x && ny === o.nisan.y && eksen === o.nisan.eksen) return
  o.nisan = { x: nx, y: ny, eksen }
  nisanGuncelle()
  const simdi = performance.now()
  if (sesli && simdi - sonNisanSesi > O.nisanSesAra) {
    sonNisanSesi = simdi
    ses.cal.nisan()
  }
}

function yonCevir() {
  if (o.faz === 'aski') duyur(askiMetni())
  if (o.faz !== 'nisan' || o.tutuluyor) return
  o.nisan = { ...o.nisan, eksen: o.nisan.eksen === 'y' ? 'd' : 'y' }
  ses.uyandir()
  ses.cal.yon()
  nisanGuncelle()
}

function nisanDuyur() {
  const b = o.bilgi
  const yon = (ekranYatay() ? M.yon.yatay : M.yon.dikey).toLocaleLowerCase('tr')
  const yer = M.tahta.nisan(o.nisan.x, o.nisan.y, yon)
  duyur('', b.gecerli ? `${yer} ${M.tahta.uzanim(b.eksi, b.arti)}` : `${yer} ${M.neden[b.neden].join(' ')}`)
}

// --- Kesim: başla, akıt, bırak, askıya al ----------------------------------------------
const ogretimBolumu = () => o.mod === 'pafta' && o.bolum === 1
const ayniNisan = (a, b) => !!a && !!b && a.x === b.x && a.y === b.y && a.eksen === b.eksen

function basla() {
  if (o.tutuluyor || pencereAcik()) return
  if (o.faz === 'aski') return surdur()
  if (o.faz !== 'nisan') return
  ses.uyandir()
  const r = K.kesimBaslat(o.durum, o.nisan.x, o.nisan.y, o.nisan.eksen)
  if (r.olaylar[0].tur === 'gecersiz') {
    duyur(M.neden[r.olaylar[0].neden] || M.tut.gecersiz)
    ses.cal.gecersiz()
    ses.titret(V.gecersiz)
    return
  }
  // İlk bölümde iki hazır nişan vardır. Birincisi dünyanın yalnız tutarken aktığını, ikincisi bırakma kararını yaşatır.
  const tutmadan = kayit.ayar.tutmadan
  let ogut = ''
  if (ogretimBolumu() && o.hamleler.length === 0) ogut = tutmadan ? M.ogret.akisTutmadan : M.ogret.akis
  else if (ogretimBolumu() && o.hamleler.length === 1 && ayniNisan(o.nisan, o.tanim.ipucu2)) ogut = tutmadan ? M.ogret.birakTutmadan : M.ogret.birak
  o.durum = r.durum
  o.tutuluyor = true
  o.birikim = 0
  o.kayitBirikim = 0
  o.faz = 'akis'
  o.ipucu = false
  o.tehlike = []
  sonZaman = performance.now()
  akisIsareti(true)
  tutGuncelle()
  gostergeGuncelle()
  ses.cal.bas()
  ses.titret(V.bas)
  // Kesim başlar başlamaz kaydedilir: sayfayı yenilemek hakkı geri getirmez.
  devamKaydet()
  duyur(ogut)
  kirli = true
}

/** Askıdaki kesim kaldığı adımdan sürer. Yeni hak harcanmaz. */
function surdur() {
  ses.uyandir()
  o.tutuluyor = true
  o.birikim = 0
  o.kayitBirikim = 0
  o.faz = 'akis'
  sonZaman = performance.now()
  akisIsareti(true)
  tutGuncelle()
  ses.cal.bas()
  ses.titret(V.bas)
  duyur('')
  kirli = true
}

function akit(dt) {
  const gecen = Math.min(dt, O.enUzunKare)
  o.birikim += (gecen * o.durum.saniyedeAdim) / O.binMs
  const n = Math.floor(o.birikim)
  if (n <= 0) return
  o.birikim -= n
  o.sonKesim = K.kesimGorunumu(o.durum)
  const r = K.ilerlet(o.durum, n)
  o.durum = r.durum
  olaylariIsle(r.olaylar)
  if (!o.durum.kesim) return kesimSonu(r.olaylar)
  o.kayitBirikim += gecen
  if (o.kayitBirikim >= O.askiKayitAra) {
    o.kayitBirikim = 0
    devamKaydet()
  }
  const tehlike = K.tehlikedekiToplar(o.durum, O.tehlikeMesafe)
  if (tehlike.length !== o.tehlike.length) {
    if (tehlike.length > o.tehlike.length) ses.titret(V.tehlike)
    o.tehlike = tehlike
    govde.toggleAttribute('data-tehlike', tehlike.length > 0)
    tutGuncelle()
  } else o.tehlike = tehlike
  const kg = K.kesimGorunumu(o.durum)
  const b = o.bilgi
  const boy = Math.max(b.eksi + b.arti, 1)
  ses.ormeSur(Math.min((kg.yarilar[0].uzunluk + kg.yarilar[1].uzunluk) / boy, 1), tehlike.length > 0)
}

function birakTut() {
  if (!o.tutuluyor) return
  if (o.durum.kesim.adim < o.durum.tuglaAdim) {
    // Bir tuğla bile bitmeden bırakıldı. Yanlışlıkla dokunuş hak harcamasın diye kesim geri alınır.
    o.durum = K.iptal(o.durum).durum
    kesimKapat()
    devamKaydet()
    duyur(M.durum.cokKisa)
    ses.cal.iptal()
    return
  }
  o.sonKesim = K.kesimGorunumu(o.durum)
  const r = K.birak(o.durum)
  o.durum = r.durum
  olaylariIsle(r.olaylar)
  kesimSonu(r.olaylar)
}

/**
 * Kesinti: sekme gizlendi, pencere odaktan çıktı, dokunma iptal oldu, bir pencere açıldı ya da sayfa kapanıyor.
 * Kesim geri alınmaz ve bitirilmez: olduğu adımda askıda bekler. Oyuncu yeniden basınca sürer.
 * Böylece kesinti ne bedava geri alma verir ne de oyuncunun elinde olmayan bir kayba yol açar.
 */
function askiyaAl() {
  if (!o.tutuluyor) return
  o.tutuluyor = false
  o.faz = 'aski'
  o.tehlike = []
  ses.ormeDur()
  akisIsareti(false)
  tutGuncelle()
  gostergeGuncelle()
  devamKaydet()
  duyur(askiMetni())
  ses.cal.iptal()
  kirli = true
}

function kesimKapat() {
  o.tutuluyor = false
  o.faz = 'nisan'
  o.tehlike = []
  ses.ormeDur()
  akisIsareti(false)
  nisanGuncelle()
  gostergeGuncelle()
}

function olaylariIsle(olaylar) {
  const simdi = performance.now()
  const az = azHareket()
  for (const olay of olaylar) {
    let e = olay
    if (olay.tur === 'kapandi') {
      e = { ...olay, etiket: M.tuval.kazanc(Math.max(1, asagi(olay.yuzdeArtisi))) }
      ses.cal.kapandi(olay.yuzdeArtisi)
      ses.titret(V.kapandi)
    } else if (olay.tur === 'onarim') {
      e = { ...olay, etiket: M.tuval.onarim }
      ses.cal.onarim()
    } else if (olay.tur === 'yikildi') {
      ses.cal.yikildi()
      ses.titret(V.yikildi)
    } else if (olay.tur === 'dayandi') {
      ses.cal.dayandi()
      ses.titret(V.dayandi)
    } else if (olay.tur === 'birakildi') {
      if (olay.uzunluk > 0) ses.cal.birakildi()
    } else if (olay.tur === 'sekme') {
      ses.cal.sekme(o.durum.ttur[olay.top] === K.TOP_TURLERI.cevik.kod)
    } else if (olay.tur === 'hedef') {
      ses.cal.hedef()
      ses.titret(V.hedef)
    }
    cizim.olay(e, o.sonKesim, az, simdi)
  }
}

function kesimSonu(olaylar) {
  const var_ = (tur) => olaylar.find((x) => x.tur === tur)
  const bitti = var_('kesimBitti')
  const k = o.sonKesim
  o.hamleler.push({ x: k.x, y: k.y, eksen: k.eksen, adim: bitti.adim })
  kesimKapat()

  const d = o.durum
  const kapanan = olaylar.filter((x) => x.tur === 'kapandi').reduce((a, x) => a + x.yuzdeArtisi, 0)
  const ipuclu = o.mod === 'pafta' && o.bolum <= O.ipucuBolum
  let gorunen
  const ek = []
  if (var_('yikildi')) {
    gorunen = ipuclu ? M.durum.yikildiIpucu : M.durum.yikildi
    ek.push(M.durum.yikildiEk)
  } else if (var_('hedef') && !d.bitti) {
    gorunen = M.durum.hedef
    ek.push(M.durum.kapandi(Math.max(1, asagi(kapanan))), M.durum.hedefEk)
  } else if (var_('onarim')) {
    gorunen = M.durum.onarim
    ek.push(M.durum.kapandi(Math.max(1, asagi(kapanan))))
  } else if (kapanan > 0) {
    const ilk = ogretimBolumu() && o.hamleler.length === 1
    gorunen = (ilk ? M.ogret.ilkKapandi : M.durum.kapandi)(Math.max(1, asagi(kapanan)))
  } else if (olaylar.some((x) => x.tur === 'birakildi' && x.uzunluk > 0)) {
    gorunen = d.sayac.yarim <= O.ipucuYarim ? M.durum.yarimIpucu : M.durum.yarim
    ek.push(M.durum.yarimEk)
  } else gorunen = M.durum.ayrildi
  ek.push(M.durum.toplam(asagi(K.yuzde(d))))
  if (!d.bitti) ek.push(M.durum.kalan(d.kalan))
  duyur(gorunen, ek.join(' '))

  // İlk bölümün ilk kesimi hazır nişanla tamamlandıysa ikinci hazır nişan gelir: orada top duvara doğru gelir.
  const ikinci = o.tanim.ipucu2
  if (!d.bitti && ogretimBolumu() && ikinci && o.hamleler.length === 1 && ayniNisan(o.hamleler[0], o.tanim.ipucu) && kapanan > 0 && K.nisanBilgisi(d, ikinci.x, ikinci.y, ikinci.eksen).gecerli) {
    o.nisan = { ...ikinci }
    nisanGuncelle()
  }
  // Yeni duvarın üstünde kalan nişan geçersizdir. Öbür yön geçerliyse nişan ona döner: T biçiminde sürdürmek kolaylaşır.
  if (!d.bitti && !o.bilgi.gecerli) {
    const obur = o.nisan.eksen === 'y' ? 'd' : 'y'
    if (K.nisanBilgisi(d, o.nisan.x, o.nisan.y, obur).gecerli) {
      o.nisan = { ...o.nisan, eksen: obur }
      nisanGuncelle()
    }
  }

  if (d.bitti) bolumBitti()
  else devamKaydet()
}

function bitir() {
  if (el.bitir.getAttribute('aria-disabled') === 'true') {
    // Kapalı düğme sessiz kalmaz: neden basılamadığını söyler.
    if (o.faz === 'aski') duyur(askiMetni())
    else if (o.faz === 'nisan') duyur(M.durum.bitirKapali(o.durum.hedef))
    ses.uyandir()
    ses.cal.gecersiz()
    return
  }
  const r = K.bitir(o.durum)
  if (r.durum === o.durum) return
  o.durum = r.durum
  ses.uyandir()
  nisanGuncelle()
  gostergeGuncelle()
  bolumBitti()
}

// --- Bölüm sonu ve sonuç --------------------------------------------------------------
function bolumBitti() {
  const d = o.durum
  o.faz = 'sonuc'
  const s = { puan: K.puan(d), tugla: K.tugla(d), gecildi: d.gecildi, yuzde: asagi(K.yuzde(d)), hedef: d.hedef, yeniRekor: false, rekor: 0 }
  if (o.mod === 'pafta') {
    const liste = kayit.ayar.rahat ? kayit.pafta.rahat : kayit.pafta.bolum
    const eski = liste[o.bolum] || { puan: 0, tugla: 0, deneme: 0, basarisiz: 0 }
    s.yeniRekor = s.gecildi && s.puan > eski.puan
    liste[o.bolum] = {
      puan: s.gecildi ? Math.max(eski.puan, s.puan) : eski.puan,
      tugla: Math.max(eski.tugla, s.tugla),
      deneme: eski.deneme + 1,
      basarisiz: s.gecildi ? 0 : eski.basarisiz + 1,
    }
    s.rekor = liste[o.bolum].puan
    s.basarisiz = liste[o.bolum].basarisiz
    if (s.gecildi && o.bolum < BOLUM_SAYISI) kayit.pafta.acik = Math.max(kayit.pafta.acik, o.bolum + 1)
    kayit.son = { bolum: s.gecildi && o.bolum < BOLUM_SAYISI ? o.bolum + 1 : o.bolum }
    kayit.devam = null
  } else {
    const g = o.gunluk
    g.sonuclar = [...g.sonuclar, { puan: s.puan, gecildi: s.gecildi }]
    s.son = g.sonuclar.length >= O.gunlukTahta
    if (s.son) {
      s.toplam = g.sonuclar.reduce((a, b) => a + b.puan, 0)
      s.gecen = g.sonuclar.filter((x) => x.gecildi).length
      const eski = kayit.gunluk[g.tarih]
      s.yeniRekor = !eski || s.toplam > eski.puan
      kayit.gunluk[g.tarih] = { puan: Math.max(eski ? eski.puan : 0, s.toplam), gecen: Math.max(eski ? eski.gecen : 0, s.gecen) }
      s.rekor = kayit.gunluk[g.tarih].puan
      kayit.devam = null
    } else {
      kayit.devam = { mod: 'gunluk', tarih: g.tarih, sira: g.sira + 1, rahat: kayit.ayar.rahat, sonuclar: g.sonuclar, hamleler: [] }
    }
  }
  kaydet()
  gostergeGuncelle()
  // Sonuç ve odak hemen gelir. Kapanma efekti pencerenin arkasında sürer, hiçbir şey onu beklemez.
  sonucAc(s)
}

function tuglaCiz(kap, adet) {
  kap.replaceChildren()
  for (let i = 0; i < O.enCokTugla; i++) {
    const t = document.createElement('span')
    t.className = 'tugla'
    t.toggleAttribute('data-dolu', i < adet)
    kap.append(t)
  }
}

let sonucIsleri = { birincil: null, ikincil: null }

function sonucAc(s) {
  const yaz = (id, metin) => { $(id).textContent = metin }
  const dugme = (id, metin) => { $(id).querySelector('.dugme-metin').textContent = metin }
  const tuglalar = $('sonucTuglalar')
  const atla = $('sonucAtla')
  atla.hidden = true
  tuglalar.hidden = false
  yaz('sonucRekorAd', kayit.ayar.rahat ? M.sonuc.rekorRahat : M.sonuc.rekor)
  yaz('sonucPuanAd', M.sonuc.puan)

  if (o.mod === 'pafta') {
    const sonBolum = o.bolum >= BOLUM_SAYISI
    yaz('sonucBaslik', s.gecildi ? (sonBolum ? M.sonuc.bitti : M.sonuc.gecti) : M.sonuc.olmadi)
    yaz('sonucOzet', M.sonuc.ozet(s.yuzde, s.hedef))
    tuglaCiz(tuglalar, s.tugla)
    tuglalar.setAttribute('aria-label', M.sonuc.tuglaAd(s.tugla))
    yaz('sonucPuan', String(s.puan))
    // Rekor yalnız geçilen bölümde yazılır. Geçilmemiş bölümde sıfır yerine "Yok" görünür ve neden söylenir.
    yaz('sonucRekor', s.rekor > 0 ? String(s.rekor) : M.sonuc.rekorYok)
    let not = [M.sonuc.rekorNeden, M.sonuc.cezaYok].join(' ')
    if (s.gecildi) {
      if (s.yeniRekor) not = M.sonuc.yeniRekor
      else not = ''
      const esik = K.TUGLA_ESIK[s.tugla]
      not = [not, s.tugla >= O.enCokTugla ? M.sonuc.ucTugla : M.sonuc.sonrakiTugla(s.hedef + esik)].filter(Boolean).join(' ')
    }
    yaz('sonucNot', not)
    if (s.gecildi && !sonBolum) {
      dugme('sonucBirincil', M.sonuc.siradaki)
      dugme('sonucIkincil', M.sonuc.yeniden)
      sonucIsleri = { birincil: () => bolumAc(o.bolum + 1), ikincil: () => bolumAc(o.bolum) }
    } else {
      dugme('sonucBirincil', M.sonuc.birDaha)
      dugme('sonucIkincil', M.sonuc.bolumlerAc)
      sonucIsleri = { birincil: () => bolumAc(o.bolum), ikincil: () => { bolumAc(o.bolum); pencereAc(el.pafta, $('paftaAc')) } }
      atla.hidden = !(s.basarisiz >= O.atlamaEsigi && !sonBolum && kayit.pafta.acik <= o.bolum)
    }
  } else if (!s.son) {
    const sira = o.gunluk.sira + 1
    yaz('sonucBaslik', s.gecildi ? M.sonuc.tahtaGecti(sira) : M.sonuc.tahtaOlmadi(sira))
    yaz('sonucOzet', M.sonuc.ozet(s.yuzde, s.hedef))
    tuglaCiz(tuglalar, s.tugla)
    tuglalar.setAttribute('aria-label', M.sonuc.tuglaAd(s.tugla))
    yaz('sonucPuan', String(s.puan))
    yaz('sonucRekorAd', M.sonuc.toplam)
    yaz('sonucRekor', String(o.gunluk.sonuclar.reduce((a, b) => a + b.puan, 0)))
    yaz('sonucNot', s.gecildi ? '' : M.sonuc.cezaYok)
    dugme('sonucBirincil', M.sonuc.siradakiTahta)
    dugme('sonucIkincil', M.sonuc.bolumlerAc)
    sonucIsleri = { birincil: () => gunlukAc(o.gunluk.sira + 1, o.gunluk.sonuclar), ikincil: paftayaDon }
  } else {
    yaz('sonucBaslik', M.sonuc.gunlukBitti)
    yaz('sonucOzet', M.sonuc.gunlukOzet(s.gecen))
    tuglalar.hidden = true
    yaz('sonucPuanAd', M.sonuc.toplam)
    yaz('sonucPuan', String(s.toplam))
    yaz('sonucRekor', String(s.rekor))
    yaz('sonucNot', [s.yeniRekor ? M.sonuc.yeniRekor : '', M.sonuc.gunlukNot].filter(Boolean).join(' '))
    dugme('sonucBirincil', M.sonuc.birDaha)
    dugme('sonucIkincil', M.sonuc.bolumlerAc)
    sonucIsleri = { birincil: () => gunlukAc(), ikincil: paftayaDon }
  }
  $('sonucNot').hidden = !$('sonucNot').textContent
  if (s.gecildi || s.son) ses.cal.gecti()
  else ses.cal.olmadi()
  ses.titret(s.gecildi ? V.gecti : V.olmadi)
  o.sonucZamani = performance.now()
  if (!el.sonuc.open) el.sonuc.showModal()
  $('sonucBirincil').focus()
}

/** Günün turundan bölümlere dönüş: son bölüm kurulur ve bölüm listesi açılır. */
function paftayaDon() {
  bolumAc(kayit.son ? Math.min(kayit.son.bolum, kayit.pafta.acik) : 1)
  pencereAc(el.pafta, $('paftaAc'))
}

function sonucSec(ad) {
  // Kısa koruma: tutarken biten turda parmağın kalkışı düğmeye basmasın.
  if (performance.now() - o.sonucZamani < sure('koruma')) return
  const is = sonucIsleri[ad]
  if (!is) return
  el.sonuc.close()
  ses.cal.dugme()
  is()
  if (!pencereAcik()) el.tut.focus({ preventScroll: true })
}

// --- Pencereler ---------------------------------------------------------------------
const acanlar = new Map()

// Pencere içinde odak alabilen öğeler. Pencere kutusunun kendisi hiçbir zaman odak durağı değildir.
const odakListesi = (pencere) => [...pencere.querySelectorAll('button, [tabindex="0"]')].filter((e) => !e.hidden && e.getClientRects().length > 0)
const acikPencere = () => [el.sonuc, el.ayarlar, el.pafta].find((p) => p.open) || null

function pencereAc(pencere, acan) {
  // Tutarken pencere açılırsa kesim geri alınmaz, askıda bekler.
  askiyaAl()
  acanlar.set(pencere, acan)
  if (pencere === el.pafta) paftaCiz()
  if (pencere === el.ayarlar) ayarCiz()
  if (!pencere.open) pencere.showModal()
  ses.uyandir()
  ses.cal.dugme()
  // Odak koddan verilir: tarayıcının kendi seçimi pencere kutusuna düşebilir (WebKit).
  const simdiki = pencere === el.pafta ? el.katlar.querySelector('[aria-current="true"]') : null
  const ilk = simdiki || odakListesi(pencere)[0]
  if (ilk) ilk.focus({ preventScroll: false })
}

// Tab turu pencerenin içinde döner. Odak pencere kutusundaysa ya da dışarıdaysa ilk ya da son düğmeye gider.
addEventListener('keydown', (olay) => {
  if (olay.key !== 'Tab' || olay.altKey || olay.ctrlKey || olay.metaKey) return
  const pencere = acikPencere()
  if (!pencere) return
  const liste = odakListesi(pencere)
  if (!liste.length) return
  olay.preventDefault()
  const i = liste.indexOf(document.activeElement)
  const adim = olay.shiftKey ? -1 : 1
  const hedef = i < 0 ? (olay.shiftKey ? liste.length - 1 : 0) : (i + adim + liste.length) % liste.length
  liste[hedef].focus()
})

function pencereKapat(pencere) {
  if (pencere.open) pencere.close()
}

for (const pencere of [el.pafta, el.ayarlar]) {
  pencere.addEventListener('close', () => {
    const acan = acanlar.get(pencere)
    if (acan && !pencereAcik()) acan.focus()
    kirli = true
  })
  // Perdeye dokunmak pencereyi kapatır.
  pencere.addEventListener('click', (olay) => {
    if (olay.target === pencere) pencereKapat(pencere)
  })
}
// Sonuç penceresi yalnız bir seçimle kapanır. Böylece bitmiş tahtada çıkışsız kalınmaz.
el.sonuc.addEventListener('cancel', (olay) => olay.preventDefault())

function paftaCiz() {
  const tarih = bugun()
  $('gunlukTarih').textContent = tarihMetni(tarih)
  const g = kayit.gunluk[tarih]
  const d = kayit.devam
  const suren = o.mod === 'gunluk' ? o.gunluk : d && d.mod === 'gunluk' && d.tarih === tarih ? d : null
  $('gunlukRekor').textContent = g ? M.pafta.gunlukRekor(g.puan) : M.pafta.gunlukYok
  $('gunlukOyna').querySelector('.dugme-metin').textContent = suren && suren.sira > 0 ? M.pafta.gunlukDevam(suren.sira + 1) : M.pafta.gunlukOyna
  el.paftaNot.textContent = ''
  el.katlar.replaceChildren()
  const kilit = $('kilitSablon')
  M.pafta.katlar.forEach((ad, katSira) => {
    const bolme = document.createElement('section')
    bolme.className = 'kat'
    const baslik = document.createElement('h3')
    baslik.textContent = ad
    const izgara = document.createElement('div')
    izgara.className = 'kat-izgara'
    for (const b of BOLUMLER.filter((x) => x.kat === katSira + 1)) {
      const dugme = document.createElement('button')
      dugme.type = 'button'
      dugme.className = 'bolum'
      dugme.dataset.bolum = b.no
      const sonuc = kayit.pafta.bolum[b.no] || kayit.pafta.rahat[b.no]
      const tugla = Math.max(kayit.pafta.bolum[b.no] ? kayit.pafta.bolum[b.no].tugla : 0, kayit.pafta.rahat[b.no] ? kayit.pafta.rahat[b.no].tugla : 0)
      const kilitli = b.no > kayit.pafta.acik
      const no = document.createElement('span')
      no.className = 'dugme-metin'
      no.textContent = b.no
      dugme.append(no)
      dugme.dataset.tugla = tugla
      if (kilitli) {
        dugme.setAttribute('aria-disabled', 'true')
        dugme.setAttribute('aria-label', M.pafta.bolumKilitli(b.no))
        dugme.append(kilit.content.cloneNode(true))
      } else {
        const rozet = document.createElement('span')
        rozet.className = 'tuglalar'
        tuglaCiz(rozet, tugla)
        dugme.append(rozet)
        dugme.setAttribute('aria-label', sonuc && tugla > 0 ? M.pafta.bolumAd(b.no, tugla, sonuc.puan) : M.pafta.bolumYeni(b.no))
      }
      if (o.mod === 'pafta' && o.bolum === b.no) dugme.setAttribute('aria-current', 'true')
      izgara.append(dugme)
    }
    bolme.append(baslik, izgara)
    el.katlar.append(bolme)
  })
}

el.katlar.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('.bolum')
  if (!dugme) return
  const no = Number(dugme.dataset.bolum)
  if (dugme.getAttribute('aria-disabled') === 'true') {
    el.paftaNot.textContent = M.pafta.kilitNotu(kayit.pafta.acik)
    ses.cal.gecersiz()
    return
  }
  acanlar.set(el.pafta, el.tut)
  pencereKapat(el.pafta)
  bolumAc(no)
})

$('gunlukOyna').addEventListener('click', () => {
  const d = kayit.devam
  acanlar.set(el.pafta, el.tut)
  pencereKapat(el.pafta)
  if (o.mod === 'gunluk' && o.gunluk.tarih === bugun()) return
  if (d && d.mod === 'gunluk' && d.tarih === bugun() && d.rahat === kayit.ayar.rahat) gunlukAc(d.sira, d.sonuclar, d.hamleler, d)
  else gunlukAc()
  duyur(M.durum.gunlukBasladi)
})

// Ayarlar
const AYARLAR = [
  { id: 'anahtarSes', ad: 'ses', metin: M.ayar.ses },
  { id: 'anahtarTitresim', ad: 'titresim', metin: M.ayar.titresim },
  { id: 'anahtarHareket', ad: 'azHareket', metin: M.ayar.hareket },
  { id: 'anahtarRahat', ad: 'rahat', metin: M.ayar.rahat },
  { id: 'anahtarTutmadan', ad: 'tutmadan', metin: M.ayar.tutmadan },
]

function ayarKur() {
  const liste = $('ayarListe')
  const sablon = $('anahtarSablon')
  for (const a of AYARLAR) {
    const satir = sablon.content.cloneNode(true)
    const dugme = satir.querySelector('.anahtar')
    dugme.id = a.id
    dugme.querySelector('.dugme-metin').textContent = a.metin[0]
    dugme.addEventListener('click', () => ayarDegistir(a))
    liste.append(satir)
  }
  M.nasil.forEach((metin) => {
    const madde = document.createElement('li')
    madde.textContent = metin
    $('nasilListe').append(madde)
  })
}

function ayarCiz() {
  for (const a of AYARLAR) {
    const dugme = $(a.id)
    let acik = kayit.ayar[a.ad]
    let kilitli = false
    let aciklama = a.metin[1]
    if (a.ad === 'titresim' && !ses.titresimVar()) {
      acik = false
      kilitli = true
      aciklama = M.ayar.titresimYok
    }
    if (a.ad === 'azHareket' && azSorgu.matches) {
      acik = true
      kilitli = true
      aciklama = M.ayar.hareketSistem
    }
    dugme.setAttribute('aria-checked', String(acik))
    dugme.setAttribute('aria-disabled', String(kilitli))
    dugme.querySelector('.anahtar-aciklama').textContent = aciklama
    dugme.querySelector('.anahtar-durum').textContent = acik ? M.ayar.acik : M.ayar.kapali
  }
  silGorunum(false)
}

function ayarDegistir(a) {
  const dugme = $(a.id)
  if (dugme.getAttribute('aria-disabled') === 'true') return
  kayit.ayar[a.ad] = !kayit.ayar[a.ad]
  ayarUygula()
  kaydet()
  ayarCiz()
  ses.uyandir()
  ses.cal.dugme()
  if (a.ad === 'titresim' && kayit.ayar.titresim) ses.titret(V.kapandi)
  if (a.ad === 'rahat') {
    // Rahat mod kesim sayısını ve zamanı değiştirir. Adil olsun diye tahta baştan kurulur.
    if (o.mod === 'pafta') bolumAc(o.bolum)
    else gunlukAc()
    duyur(kayit.ayar.rahat ? M.durum.rahatAcik : M.durum.rahatKapali)
  }
  if (a.ad === 'tutmadan' && o.faz === 'nisan') duyur(acilisIpucu())
  tutGuncelle()
}

function ayarUygula() {
  ses.ayarla(kayit.ayar)
  kok.toggleAttribute('data-az-hareket', azHareket())
  kirli = true
}

function silGorunum(onay) {
  $('silAc').hidden = onay
  $('silOnay').hidden = !onay
  $('silVazgec').hidden = !onay
  $('silMetin').textContent = onay ? M.ayar.silUyari : M.ayar.silAciklama
}

$('silAc').addEventListener('click', () => {
  silGorunum(true)
  $('silVazgec').focus()
})
$('silVazgec').addEventListener('click', () => {
  silGorunum(false)
  $('silAc').focus()
})
$('silOnay').addEventListener('click', () => {
  depo.sil()
  kayit = depo.varsayilan()
  ayarUygula()
  pencereKapat(el.ayarlar)
  bolumAc(1)
  duyur(M.durum.silindi)
})

// --- Girdi: tahta -------------------------------------------------------------------
let isaret = null

el.tahta.addEventListener('pointerdown', (olay) => {
  if (!olay.button && o.faz === 'aski') duyur(askiMetni())
  if (olay.button || o.faz !== 'nisan' || o.tutuluyor) return
  ses.uyandir()
  isaret = { id: olay.pointerId, bx: olay.clientX, by: olay.clientY, nx: o.nisan.x, ny: o.nisan.y, surukle: false }
  try {
    el.tahta.setPointerCapture(olay.pointerId)
  } catch {
    /* yakalama yoksa da dokunuş çalışır */
  }
})

el.tahta.addEventListener('pointermove', (olay) => {
  if (!isaret || olay.pointerId !== isaret.id || o.faz !== 'nisan') return
  const dx = olay.clientX - isaret.bx
  const dy = olay.clientY - isaret.by
  if (!isaret.surukle && dx * dx + dy * dy > O.surukleEsik * O.surukleEsik) isaret.surukle = true
  if (!isaret.surukle) return
  // Sürükleme nişanı göreli taşır. Parmak nişanın üstünde durmak zorunda değildir.
  const k = cizim.kaymadanHucre(dx, dy)
  nisanKoy(isaret.nx + k.x, isaret.ny + k.y)
})

el.tahta.addEventListener('pointerup', (olay) => {
  if (!isaret || olay.pointerId !== isaret.id) return
  const surukle = isaret.surukle
  isaret = null
  if (surukle || o.faz !== 'nisan') return
  const k = cizim.noktadanKose(olay.clientX, olay.clientY)
  if (k.x === o.nisan.x && k.y === o.nisan.y) yonCevir()
  else nisanKoy(k.x, k.y)
})

el.tahta.addEventListener('pointercancel', () => {
  if (isaret) nisanKoy(isaret.nx, isaret.ny, o.nisan.eksen, false)
  isaret = null
})

// --- Girdi: tutma düğmesi --------------------------------------------------------------
function tutBasildi() {
  sonGirdi = performance.now()
  if (kayit.ayar.tutmadan) {
    if (o.tutuluyor) birakTut()
    else basla()
  } else basla()
}

function tutBirakildi() {
  sonGirdi = performance.now()
  if (!kayit.ayar.tutmadan) birakTut()
}

el.tut.addEventListener('pointerdown', (olay) => {
  if (olay.button) return
  try {
    el.tut.setPointerCapture(olay.pointerId)
  } catch {
    /* yakalama yoksa da düğme çalışır */
  }
  tutBasildi()
})
el.tut.addEventListener('pointerup', tutBirakildi)
el.tut.addEventListener('pointercancel', () => {
  sonGirdi = performance.now()
  if (!kayit.ayar.tutmadan) askiyaAl()
})
el.tut.addEventListener('contextmenu', (olay) => olay.preventDefault())
// Ekran okuyucu ve anahtar erişimi düğmeye "tıklar": basılı tutamaz. Bu yüzden tıklama başlatır, ikinci tıklama bırakır.
el.tut.addEventListener('click', () => {
  if (performance.now() - sonGirdi < O.tikKoruma) return
  if (o.tutuluyor) birakTut()
  else basla()
})

el.yon.addEventListener('click', yonCevir)
el.bitir.addEventListener('click', bitir)
$('bastan').addEventListener('click', () => {
  if (o.mod === 'pafta') bolumAc(o.bolum)
  else gunlukAc(o.gunluk.sira, o.gunluk.sonuclar)
  ses.uyandir()
  ses.cal.dugme()
  duyur(acilisIpucu() || M.durum.bastan)
})
$('paftaAc').addEventListener('click', () => pencereAc(el.pafta, $('paftaAc')))
$('ayarlarAc').addEventListener('click', () => pencereAc(el.ayarlar, $('ayarlarAc')))
$('paftaKapat').addEventListener('click', () => pencereKapat(el.pafta))
$('ayarlarKapat').addEventListener('click', () => pencereKapat(el.ayarlar))
$('sonucBirincil').addEventListener('click', () => sonucSec('birincil'))
$('sonucIkincil').addEventListener('click', () => sonucSec('ikincil'))
$('sonucAtla').addEventListener('click', () => {
  kayit.pafta.acik = Math.min(BOLUM_SAYISI, Math.max(kayit.pafta.acik, o.bolum + 1))
  sonucIsleri.atla = () => bolumAc(o.bolum + 1)
  sonucSec('atla')
})

// --- Girdi: klavye ---------------------------------------------------------------------
const OKLAR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const tutTusu = (olay) => olay.code === 'Space' || olay.key === ' ' || olay.key === 'Enter'
// Boşluk ve Enter başka bir düğmedeyken o düğmeye aittir.
const baskaDugmede = (olay) => {
  const h = olay.target
  return h instanceof Element && h !== el.tut && !!h.closest('button, a, input, [role=switch]')
}

addEventListener('keydown', (olay) => {
  if (olay.altKey || olay.ctrlKey || olay.metaKey) return
  if (pencereAcik()) return
  if (olay.key === 'Escape') {
    olay.preventDefault()
    pencereAc(el.pafta, $('paftaAc'))
    return
  }
  if (OKLAR[olay.key]) {
    if (o.faz === 'aski') duyur(askiMetni())
    if (o.faz !== 'nisan' || o.tutuluyor) return
    olay.preventDefault()
    const [dx, dy] = OKLAR[olay.key]
    const k = cizim.yerlesim().cevrik ? { x: dy, y: dx } : { x: dx, y: dy }
    const carpan = olay.shiftKey ? O.hizliAdim : 1
    nisanKoy(o.nisan.x + k.x * carpan, o.nisan.y + k.y * carpan)
    nisanDuyur()
    return
  }
  if ((olay.key === 'd' || olay.key === 'D') && !baskaDugmede(olay)) {
    olay.preventDefault()
    yonCevir()
    nisanDuyur()
    return
  }
  if (tutTusu(olay) && !baskaDugmede(olay)) {
    olay.preventDefault()
    if (!olay.repeat) tutBasildi()
  }
})

addEventListener('keyup', (olay) => {
  if (tutTusu(olay) && !baskaDugmede(olay) && !pencereAcik()) {
    olay.preventDefault()
    tutBirakildi()
  } else if (tutTusu(olay) && o.tutuluyor && !kayit.ayar.tutmadan) tutBirakildi()
})

// --- Kesinti ve görünürlük ---------------------------------------------------------------
// Kesintide kesim askıya alınır ve kaydedilir. Nişan da kaydedilir: geri dönüşte yerinde durur.
function kesinti() {
  if (o.tutuluyor) askiyaAl()
  else if (o.faz !== 'sonuc') devamKaydet()
}

addEventListener('blur', kesinti)
addEventListener('pagehide', kesinti)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    kesinti()
    duraklatildi = true
    cancelAnimationFrame(dongu)
    dongu = 0
  } else if (duraklatildi) {
    duraklatildi = false
    sonZaman = performance.now()
    kirli = true
    dongu = requestAnimationFrame(tik)
  }
})
azSorgu.addEventListener('change', ayarUygula)

// --- Döngü ------------------------------------------------------------------------------
function kareCiz(simdi) {
  kirli = false
  cizim.ciz({ durum: o.durum, surum: o.surum, nisan: o.nisan, bilgi: o.bilgi, iz: o.iz, akis: o.tutuluyor, aski: o.faz === 'aski', tehlike: o.tehlike, ipucu: o.ipucu, az: azHareket() }, simdi)
}

function tik(simdi) {
  dongu = requestAnimationFrame(tik)
  kare++
  const dt = simdi - sonZaman
  sonZaman = simdi
  if (o.tutuluyor) akit(dt)
  if (!(kirli || o.tutuluyor || cizim.canli() || (o.ipucu && !azHareket()))) return
  kareCiz(simdi)
}

// --- Yerleşim ----------------------------------------------------------------------------
/** Sıkı yerleşim: dikey ekran metne göre çok küçükse açılır. Karar cihaza değil, ekranın rem cinsinden boyuna bakar. */
function sikiGuncelle() {
  const siki = !yataySorgu.matches && (remOlarak(window.innerHeight) < T.yerlesim.sikiBoy || remOlarak(window.innerWidth) < T.yerlesim.sikiEn)
  if (siki !== kok.hasAttribute('data-siki')) kok.toggleAttribute('data-siki', siki)
}

/** Tahta odak çubuğu çizilen tahtanın hemen altına, tahta genişliğinde oturur. */
function odakCubuguYerlestir() {
  const y = cizim.yerlesim()
  const c = el.odakCubuk.style
  c.setProperty('inset-inline-start', `${y.tahta.x - y.cerceve}px`)
  c.setProperty('inline-size', `${y.tahta.w + y.cerceve * 2}px`)
  c.setProperty('inset-block-start', `${y.tahta.y + y.tahta.h + y.cerceve}px`)
  c.setProperty('inset-block-end', 'auto')
}

function yenidenBoyutla() {
  cizim.boyutla()
  odakCubuguYerlestir()
  nisanGuncelle()
  // Boyut değişince tuval silinir. Döngü dursa da (gizli sekme) tahta hemen yeniden çizilir.
  kareCiz(performance.now())
}

new ResizeObserver(yenidenBoyutla).observe(el.tahta)
// Sıkı yerleşim kararı tahta gözlemcisinden ayrıdır: pencere boyutu ve kök yazı boyutu değişince verilir.
// Ölçer kutu gövdenin doğrudan çocuğudur. Tahta ondan derindedir, bu yüzden aynı karede yeniden ölçülür.
addEventListener('resize', sikiGuncelle)
new ResizeObserver(sikiGuncelle).observe($('remOlcer'))

// --- Başlat ------------------------------------------------------------------------------
sikiGuncelle()
cizim.kur(el.tuval)
ayarKur()
ayarUygula()
baslangic()
odakCubuguYerlestir()
if (!depoCalisiyor) duyur(M.durum.kayitYok)
if (document.fonts && document.fonts.ready) document.fonts.ready.then(yenidenBoyutla)
if (document.hidden) duraklatildi = true
else dongu = requestAnimationFrame(tik)

// --- Test kancası: yalnız ?test=1 ile ------------------------------------------------------
if (TEST) {
  window.__OYUN__ = {
    durum() {
      const d = o.durum
      const y = cizim.yerlesim()
      return {
        kare, duraklatildi, faz: o.faz, mod: o.mod, bolum: o.mod === 'pafta' ? o.bolum : null, tahtaSira: o.gunluk ? o.gunluk.sira : null,
        yuzde: K.yuzde(d), hedef: d.hedef, kalan: d.kalan, bitti: d.bitti, gecildi: d.gecildi, hedefTamam: K.hedefTamam(d), rahat: d.rahat,
        kesimVar: !!d.kesim, kesimAdim: d.kesim ? d.kesim.adim : 0, sayac: { ...d.sayac },
        nisan: { ...o.nisan, gecerli: o.bilgi.gecerli, neden: o.bilgi.neden },
        ozet: K.ozet(d), hamleler: o.hamleler.map((h) => ({ ...h })), tanim: JSON.parse(JSON.stringify(o.tanim)),
        ipucu: o.ipucu, azHareket: azHareket(), efekt: cizim.efektler(),
        cevrik: y.cevrik, hucre: y.hucre, tuvalYazi: y.yaziPx, tahta: y.tahta,
      }
    },
    kose: (x, y) => cizim.koseKonumu(x, y),
    nisan: (x, y, eksen) => nisanKoy(x, y, eksen, false),
    siki: () => kok.hasAttribute('data-siki'),
    depo: () => depo.ham(),
  }
}
