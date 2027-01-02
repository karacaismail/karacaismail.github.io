// Yarım Duvar arayüzü: girdi, oyun akışı, gösterge, pencereler ve kayıt.
// Kural burada yoktur. Her karar kural/kural.mjs içindeki saf işlevlerden gelir.
import * as K from '../kural/kural.mjs'
import { BOLUMLER, BOLUM_SAYISI, bolumTanimi, gunlukTanimlar } from '../kural/icerik.mjs'
import { ustaEsigi, ustaMi } from '../kural/usta.mjs'
import { T, sure, remOlarak } from './tokenlar.js'
import { M, SOZLUK, metinBagla } from './metin.js'
import { puanDokumu, hedefeKalan, kademeBul, yarimBagi, gunlukGecmis } from './hesap.js'
import * as depo from './depo.js'
import * as ses from './ses.js'
import * as cizim from './cizim.js'
import './klavye.js'
import { dilKur } from '../kabuk/dil.mjs'
import { dilSeciciKur } from '../kabuk/dil-secici.mjs'
import { platformKur } from '../kabuk/platform.mjs'
import { swKaydet } from '../kabuk/pwa-kayit.mjs'

const $ = (id) => document.getElementById(id)
const O = T.oyun
const V = T.titresim
const D = T.depo
const param = new URLSearchParams(location.search)
const TEST = param.get('test') === '1'
const kok = document.documentElement
const govde = document.body
const azSorgu = window.matchMedia('(prefers-reduced-motion: reduce)')
const yataySorgu = window.matchMedia('(orientation: landscape)')

// Dil: 20 dil, metinler diller/ ve kabuk/diller/ altındadır. Sıra: adresteki ?dil=, kayıtlı seçim, cihaz dili, İngilizce.
const dil = await dilKur({ tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)], anahtar: D.dilAnahtari })
metinBagla(dil.t)

const el = {
  tahta: $('tahta'), tuval: $('tuval'), tut: $('tut'), tutMetin: $('tutMetin'), tutAlt: $('tutAlt'), yon: $('yon'), yonMetin: $('yonMetin'),
  yonYatay: $('yonYatay'), yonDikey: $('yonDikey'), bitir: $('bitir'), baslik: $('baslik'), yuzde: $('yuzde'), hedef: $('hedefDeger'),
  cubukDolgu: $('cubukDolgu'), cubukHedef: $('cubukHedef'), kesimYazi: $('kesimYazi'), kesimler: $('kesimler'), durumSatiri: $('durumSatiri'),
  pafta: $('pafta'), ayarlar: $('ayarlar'), sonuc: $('sonuc'), katlar: $('katlar'), paftaNot: $('paftaNot'),
  puan: $('puan'), bitirPuan: $('bitirPuan'), cubukEsik2: $('cubukEsik2'), cubukEsik3: $('cubukEsik3'), tutKademe: $('tutKademe'),
  odakCubuk: document.querySelector('.odak-cubuk'), cikis: $('cikis'), kesimAd: $('kesimAd'),
}

let { kayit } = depo.yukle()
// Kayıt yazılamıyorsa nedeni: 'kota' ya da 'kapali'. Boşsa sorun yoktur.
let kayitSorunu = ''
const KADEME_YOK = { kademe: 0, toplar: [] }

// Oyun durumu. "durum" kural modülünün durumudur, gerisi arayüzündür.
// faz: nisan (dünya durur, nişan alınır), akis (tutuluyor, dünya akar), aski (kesim sürüyor ama oyun kesildi), sonuc.
const o = {
  tanim: null, durum: null, hamleler: [], surum: 0,
  mod: 'pafta', bolum: 1, gunluk: null,
  nisan: { x: G2(), y: Y2(), eksen: 'y' }, bilgi: null, iz: null, izDurum: null,
  faz: 'nisan', tutuluyor: false, birikim: 0, kademe: KADEME_YOK, bag: [], sonKesim: null, ipucu: false,
  sonucZamani: 0, kayitBirikim: 0,
}
let kirli = true
let kare = 0
let sonZaman = 0
let dongu = 0
let duraklatildi = false
let sonGirdi = -Infinity
let sonNisanSesi = 0
let cizilen = 0
// Test kancası: açıkken dünya yalnız kancanın verdiği adımla akar. Döngü çizmeyi sürdürür.
let elle = false
// Test kancası: açıkken her karenin arası ve o karede harcanan iş süresi tutulur (test/performans.mjs).
let kareOlcum = null

function G2() { return K.G / 2 }
function Y2() { return K.Y / 2 }

const azHareket = () => kayit.ayar.azHareket || azSorgu.matches
const asagi = (x) => Math.floor(x + O.yuvarlamaPayi)
const pencereAcik = () => el.pafta.open || el.ayarlar.open || el.sonuc.open || el.cikis.open

/** "YYYY-AA-GG" tarihini seçili dilin biçimiyle yazar. Türkçede: 13 Kasım 2026 Cuma günü. */
function tarihYaz(tarih) {
  const [yil, ay, gun] = tarih.split('-').map(Number)
  return dil.tarih(new Date(yil, ay - 1, gun))
}

function bugun() {
  const verilen = TEST ? param.get('tarih') : null
  if (verilen) return verilen
  const t = new Date()
  const iki = (n) => String(n).padStart(2, '0')
  return `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`
}

/**
 * Kaydı yazar. Yazılamazsa oyun sürer: kayıt bellekte durur ve sonraki yazmada son haliyle yeniden denenir.
 * Oyuncu bir kez görünür iletiyle uyarılır. Uyarı işareti ilk başarılı yazmada kalkar.
 */
function kaydet() {
  const sonuc = depo.kaydet(kayit)
  if (sonuc.tamam) {
    if (kayitSorunu) {
      kayitSorunu = ''
      kayitSorunuGoster()
    }
    return
  }
  if (kayitSorunu) return
  kayitSorunu = sonuc.neden
  kayitSorunuGoster()
  // İleti o anki oyun iletisinin üstüne yazılır: bir kez söylenir, sonraki yazmalarda yinelenmez.
  queueMicrotask(() => {
    if (kayitSorunu) duyur(M.durum.kayitSorunu[kayitSorunu])
  })
}

function kayitSorunuGoster() {
  const sorun = !!kayitSorunu
  govde.toggleAttribute('data-kayit-sorunu', sorun)
  $('kayitIsaret').toggleAttribute('hidden', !sorun)
  $('kayitIsaretAd').textContent = sorun ? M.sabit.kayitIsaret : ''
  $('kayitDurum').hidden = !sorun
  $('kayitDurum').textContent = sorun ? M.durum.kayitSorunu[kayitSorunu].join(' ') : ''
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
  o.kademe = KADEME_YOK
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
  el.hedef.textContent = M.gosterge.yuzde(d.hedef)
  el.cubukDolgu.style.setProperty('inline-size', K.yuzde(d) + '%')
  el.cubukHedef.style.setProperty('inset-inline-start', d.hedef + '%')
  el.kesimYazi.textContent = M.gosterge.kesim(d.kalan)
  el.kesimAd.textContent = M.gosterge.kesimAd(d.kalan)
  // Canlı puan: formül kural modülündedir, burada yalnız gösterilir. Dar yerleşimde Bitirin düğmesinde durur.
  const puanMetni = M.gosterge.puan(K.puan(d))
  el.puan.textContent = puanMetni
  el.bitirPuan.textContent = puanMetni
  // İkinci ve üçüncü tuğlanın eşiği: hedefin üstüne K.TUGLA_ESIK kadar.
  el.cubukEsik2.style.setProperty('inset-inline-start', `${d.hedef + K.TUGLA_ESIK[1]}%`)
  el.cubukEsik3.style.setProperty('inset-inline-start', `${d.hedef + K.TUGLA_ESIK[2]}%`)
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
    // Rahat modda yol izi daha uzundur: oyuncu topun gideceği yeri daha ileriye kadar görür.
    o.iz = K.yolIzi(d, d.rahat ? O.izSuresiRahat : O.izSuresi)
    o.izDurum = d
  }
  const yatay = ekranYatay()
  el.yonMetin.textContent = yatay ? M.yon.yatay : M.yon.dikey
  el.yon.setAttribute('aria-label', M.yon.ad(yatay))
  el.yonYatay.toggleAttribute('hidden', !yatay)
  el.yonDikey.toggleAttribute('hidden', yatay)
  // Bağ işareti: bu nişandan örülecek duvar yarım duvara bağlanacak mı. Yalnız duran tahtadan okunur.
  o.bag = !d.kesim && !d.bitti && o.bilgi.gecerli ? yarimBagi(d, o.nisan, o.bilgi) : []
  tutGuncelle()
  kirli = true
}

function tutGuncelle() {
  const tutmadan = kayit.ayar.tutmadan
  let metin
  let kapali = false
  if (o.tutuluyor) {
    // Tutarken düğme kademeyi yazıyla söyler: uzak, yaklaşıyor, bırakın, hemen bırakın.
    metin = (tutmadan ? M.tut.kademeTutmadan : M.tut.kademe)[o.kademe.kademe]
  } else if (o.faz === 'aski') {
    metin = tutmadan ? M.tut.askiTutmadan : M.tut.aski
  } else if (o.durum.bitti) {
    // Bölüm bittiyse düğme bunu söyler. Kesim hakkı bitmiş gibi görünmez.
    kapali = true
    metin = M.tut.bolumBitti
  } else if (o.bilgi && !o.bilgi.gecerli) {
    kapali = true
    metin = o.bilgi.neden === 'bolum-bitti' ? M.tut.bolumBitti : o.bilgi.neden === 'hak-yok' ? M.tut.hakYok : M.tut.gecersiz
  } else metin = tutmadan ? M.tut.hazirTutmadan : M.tut.hazir
  if (el.tutMetin.textContent !== metin) el.tutMetin.textContent = metin
  el.tut.setAttribute('aria-disabled', String(kapali))
  const bagli = o.bag.length > 0 && !o.tutuluyor && o.faz === 'nisan'
  govde.toggleAttribute('data-bag', bagli)
  const alt = bagli ? M.tut.bag : M.tut.klavye
  if (el.tutAlt.textContent !== alt) el.tutAlt.textContent = alt
  govde.toggleAttribute('data-ipucu', o.ipucu && !o.tutuluyor)
  govde.toggleAttribute('data-aski', o.faz === 'aski')
}

function akisIsareti(acik) {
  govde.toggleAttribute('data-akis', acik)
  if (!acik) kademeIsareti()
}

/** Kademeyi gövdeye ve düğmedeki üç işarete yazar. Bırakma uyarısı ikinci kademede başlar. */
function kademeIsareti() {
  const k = o.tutuluyor ? o.kademe.kademe : 0
  if (k > 0) govde.dataset.kademe = k
  else delete govde.dataset.kademe
  govde.toggleAttribute('data-tehlike', k > 1)
  ;[...el.tutKademe.children].forEach((isaret, i) => isaret.toggleAttribute('data-dolu', i < k))
}

/**
 * Tehlike kademesi: en yakın top ıslak duvara ne kadar yakın. K.tehlikedekiToplar üç mesafeyle çağrılır.
 * Her yukarı geçişte o kademenin titreşimi bir kez çalar. Ses, düğme ve tahta aynı kademeyi gösterir.
 */
function kademeGuncelle() {
  const yeni = kademeBul(o.durum, O.tehlikeKademe)
  const onceki = o.kademe.kademe
  o.kademe = yeni
  if (yeni.kademe === onceki) return
  if (yeni.kademe > onceki) ses.titret(V.kademe[yeni.kademe - 1])
  kademeIsareti()
  tutGuncelle()
}

// --- Nişan ------------------------------------------------------------------------
function nisanKoy(x, y, eksen = o.nisan.eksen, sesli = true) {
  const nx = Math.min(K.G, Math.max(0, x))
  const ny = Math.min(K.Y, Math.max(0, y))
  if (nx === o.nisan.x && ny === o.nisan.y && eksen === o.nisan.eksen) return
  const bagliydi = o.bag.length > 0
  o.nisan = { x: nx, y: ny, eksen }
  nisanGuncelle()
  // Bağlanan nişan ekran okuyucuya da söylenir. Görünen durum satırı değişmez.
  if (sesli && !bagliydi && o.bag.length > 0) bagDuyur()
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
  const yer = M.tahta.nisan(o.nisan.x, o.nisan.y, ekranYatay())
  const bag = o.bag.length > 0 ? ' ' + M.tahta.bag : ''
  duyur('', b.gecerli ? `${yer} ${M.tahta.uzanim(b.eksi, b.arti)}${bag}` : `${yer} ${M.neden[b.neden].join(' ')}`)
}

/** Görünen durum metnini koruyarak bağ bilgisini ekran okuyucuya okutur. */
function bagDuyur() {
  const gorunen = [...el.durumSatiri.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join('')
  duyur(gorunen, M.tahta.bag)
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
  o.kademe = KADEME_YOK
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
  akitAdim(n, gecen)
}

/** Dünyayı n adım ilerletir. gecen: bu adımların karşılığı olan gerçek süre (ms), aralıklı kayıt için. */
function akitAdim(n, gecen) {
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
  kademeGuncelle()
  const kg = K.kesimGorunumu(o.durum)
  const b = o.bilgi
  const boy = Math.max(b.eksi + b.arti, 1)
  ses.ormeSur(Math.min((kg.yarilar[0].uzunluk + kg.yarilar[1].uzunluk) / boy, 1), o.kademe.kademe)
}

/** kisaSay: test kancası kural günlüğünü yeniden oynatırken kısa kesimi de sayar. Oyuncunun yolu bunu açmaz. */
function birakTut(kisaSay = false) {
  if (!o.tutuluyor) return
  if (!kisaSay && o.durum.kesim.adim < o.durum.tuglaAdim) {
    // Bir kare bile bitmeden bırakıldı. Yanlışlıkla dokunuş kesim hakkı harcamasın diye kesim geri alınır.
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
  o.kademe = KADEME_YOK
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
  o.kademe = KADEME_YOK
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
      ses.titret(V.onarim)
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
  if (!o.hamleler.length) window.KG?.begin('yarim-duvar')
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
  ek.push(M.durum.toplam(asagi(K.yuzde(d))), M.durum.puan(K.puan(d)))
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
  const s = {
    puan: K.puan(d), tugla: K.tugla(d), gecildi: d.gecildi, yuzde: asagi(K.yuzde(d)), hedef: d.hedef, yeniRekor: false, rekor: 0,
    dokum: puanDokumu(d), kalanKesim: d.kalan, hedefeKalan: hedefeKalan(d), yikilan: d.sayac.yikilan, eskiRekor: 0, usta: false, ustaEsik: 0,
  }
  if (o.mod === 'pafta') {
    const rahat = kayit.ayar.rahat
    const liste = rahat ? kayit.pafta.rahat : kayit.pafta.bolum
    const eski = liste[o.bolum] || { puan: 0, tugla: 0, deneme: 0, basarisiz: 0 }
    s.yeniRekor = s.gecildi && s.puan > eski.puan
    s.eskiRekor = eski.puan
    liste[o.bolum] = {
      puan: s.gecildi ? Math.max(eski.puan, s.puan) : eski.puan,
      tugla: Math.max(eski.tugla, s.tugla),
      deneme: eski.deneme + 1,
      basarisiz: s.gecildi ? 0 : eski.basarisiz + 1,
    }
    // Usta hedefi yalnız normal modda sayılır. Bir kez alınan işaret kalır.
    if (!rahat) {
      s.ustaEsik = ustaEsigi(o.bolum)
      s.usta = s.gecildi && ustaMi(o.bolum, s.puan)
      liste[o.bolum].usta = !!eski.usta || s.usta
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
      // Bütün zamanların günün turu rekoru ayrı tutulur: gün kayıtları otuz günden sonra silinir.
      if (!kayit.gunlukRekor || s.toplam > kayit.gunlukRekor.puan) kayit.gunlukRekor = { puan: s.toplam, tarih: g.tarih }
      kayit.devam = null
    } else {
      kayit.devam = { mod: 'gunluk', tarih: g.tarih, sira: g.sira + 1, rahat: kayit.ayar.rahat, sonuclar: g.sonuclar, hamleler: [] }
    }
  }
  kaydet()
  gostergeGuncelle()
  // Sonuç ve odak hemen gelir. Kapanma efekti pencerenin arkasında sürer, hiçbir şey onu beklemez.
  const tahta = o.gunluk ? `Günlük ${o.gunluk.tarih} · ${o.gunluk.sira + 1}` : `Bölüm ${o.bolum}`
  window.KG?.finish({
    slug: 'yarim-duvar', context: tahta + (kayit.ayar.rahat ? ' · Rahat' : ''),
    score: s.puan, unit: 'puan', win: s.gecildi,
    skill: Math.round(T.gelisim.alan * Math.min(1, s.yuzde / s.hedef) + T.gelisim.tugla * s.tugla / O.enCokTugla),
    metrics: { 'Alan (%)': s.yuzde, 'Hedef (%)': s.hedef, 'Kesim': o.hamleler.length,
      'Yıkılan': s.yikilan, 'Kesim başına alan (%)': +(s.yuzde / Math.max(1, o.hamleler.length)).toFixed(1) },
    steps: o.hamleler.map((h, i) => `${i + 1}. ${h.eksen === 'y' ? 'Yatay' : 'Dikey'} (${h.x}, ${h.y}) · ${h.adim} adım`),
    tip: s.yikilan ? 'Top yaklaşırken duvarı erken bırakın ve karşı uçtan tamamlayın.'
      : 'Daha az kesim için topların aynı tarafta toplanmasını bekleyin.',
  })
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
let paylasMetni = ''

function sonucAc(s) {
  const yaz = (id, metin) => { $(id).textContent = metin }
  const dugme = (id, metin) => { $(id).querySelector('.dugme-metin').textContent = metin }
  const tuglalar = $('sonucTuglalar')
  const atla = $('sonucAtla')
  atla.hidden = true
  tuglalar.hidden = false
  yaz('sonucRekorAd', kayit.ayar.rahat ? M.sonuc.rekorRahat : M.sonuc.rekor)
  yaz('sonucPuanAd', M.sonuc.puan)
  // Puanın iki parçası. Toplamları her zaman gösterilen puandır.
  const dokum = $('sonucDokum')
  dokum.hidden = false
  yaz('sonucAlanAd', M.sonuc.alanAd)
  yaz('sonucAlan', String(s.dokum.alan))
  yaz('sonucKesimAd', M.sonuc.kesimAd(s.kalanKesim))
  yaz('sonucKesim', String(s.dokum.kesim))
  // Geçilemeyen tahtada özet neyin eksik kaldığını söyler.
  const ozet = s.gecildi ? M.sonuc.ozet(s.yuzde, s.hedef) : [M.sonuc.eksik(s.hedefeKalan), s.yikilan > 0 ? M.sonuc.yikilan(s.yikilan) : ''].filter(Boolean).join(' ')
  const usta = $('sonucUsta')
  usta.hidden = true
  // Paylaşılan metin: geçilen bölüm ya da biten günün turu. Geçilemeyen tahtada paylaşım düğmesi görünmez.
  paylasMetni = ''
  $('sonucDurum').textContent = ''

  if (o.mod === 'pafta') {
    const sonBolum = o.bolum >= BOLUM_SAYISI
    yaz('sonucBaslik', s.gecildi ? (sonBolum ? M.sonuc.bitti : M.sonuc.gecti) : M.sonuc.olmadi)
    yaz('sonucOzet', ozet)
    // Usta hedefi: ulaşıldıysa işaret, ulaşılmadıysa hedef puan ve kalan fark yazılır. Hiçbir şeyi kilitlemez.
    if (s.gecildi && s.ustaEsik > 0) {
      usta.hidden = false
      usta.toggleAttribute('data-tamam', s.usta)
      yaz('sonucUstaMetin', s.usta ? M.sonuc.ustaTamam : M.sonuc.ustaKaldi(s.ustaEsik, s.ustaEsik - s.puan))
    }
    tuglaCiz(tuglalar, s.tugla)
    tuglalar.setAttribute('aria-label', M.sonuc.tuglaAd(s.tugla))
    yaz('sonucPuan', String(s.puan))
    if (s.gecildi) paylasMetni = M.paylas.bolum(o.bolum, s.puan, s.tugla)
    // Rekor yalnız geçilen bölümde yazılır. Geçilmemiş bölümde sıfır yerine "Yok" görünür ve neden söylenir.
    yaz('sonucRekor', s.rekor > 0 ? String(s.rekor) : M.sonuc.rekorYok)
    let not = [M.sonuc.rekorNeden, M.sonuc.cezaYok].join(' ')
    if (s.gecildi) {
      // Rekorla fark: yeni rekor, eşit ya da kaç puan az.
      if (s.yeniRekor) not = M.sonuc.yeniRekor
      else not = s.puan === s.eskiRekor ? M.sonuc.rekorEsit : M.sonuc.rekorFarki(s.eskiRekor - s.puan)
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
    yaz('sonucOzet', ozet)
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
    dokum.hidden = true
    yaz('sonucPuanAd', M.sonuc.toplam)
    yaz('sonucPuan', String(s.toplam))
    paylasMetni = M.paylas.gunluk(s.toplam)
    yaz('sonucRekor', String(s.rekor))
    yaz('sonucNot', [s.yeniRekor ? M.sonuc.yeniRekor : '', M.sonuc.gunlukNot].filter(Boolean).join(' '))
    dugme('sonucBirincil', M.sonuc.birDaha)
    dugme('sonucIkincil', M.sonuc.bolumlerAc)
    sonucIsleri = { birincil: () => gunlukAc(), ikincil: paftayaDon }
  }
  $('sonucNot').hidden = !$('sonucNot').textContent
  $('sonucPaylas').hidden = !(paylasMetni && platform.paylasimVar)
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
const odakListesi = (pencere) => [...pencere.querySelectorAll('button, a[href], [tabindex="0"]')].filter((e) => !e.hidden && e.getClientRects().length > 0)
const acikPencere = () => [el.cikis, el.sonuc, el.ayarlar, el.pafta].find((p) => p.open) || null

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
  // Dil listesindeki seçenek odak durağı sayılmaz: tur, listeyi açan düğmeden sürer.
  const simdiki = document.activeElement
  const secici = simdiki instanceof Element ? simdiki.closest('.dil-secici') : null
  const i = liste.indexOf(secici ? secici.querySelector('button') : simdiki)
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
  $('gunlukTarih').textContent = tarihYaz(tarih)
  const g = kayit.gunluk[tarih]
  const d = kayit.devam
  const suren = o.mod === 'gunluk' ? o.gunluk : d && d.mod === 'gunluk' && d.tarih === tarih ? d : null
  $('gunlukRekor').textContent = g ? M.pafta.gunlukRekor(g.puan) : M.pafta.gunlukYok
  $('gunlukOyna').querySelector('.dugme-metin').textContent = suren && suren.sira > 0 ? M.pafta.gunlukDevam(suren.sira + 1) : M.pafta.gunlukOyna
  // Günün turu kartı: bugün, bütün zamanların rekoru ve son günlerde oynanan turlar.
  // Yalnız oynanan günler yazılır. Oynanmayan gün sayılmaz, gösterilmez ve hiçbir şeyi düşürmez.
  const enIyi = kayit.gunlukRekor
  $('gunlukEnIyi').hidden = !enIyi
  $('gunlukEnIyi').textContent = enIyi ? M.pafta.gunlukEnIyi(enIyi.puan, tarihYaz(enIyi.tarih)) : ''
  const gecmis = gunlukGecmis(kayit.gunluk, tarih, D.gecmisGun)
  $('gunlukGecmisKutu').hidden = gecmis.length === 0
  $('gunlukGecmisBaslik').textContent = M.pafta.gecmisBaslik(D.gecmisGun)
  $('gunlukGecmis').replaceChildren(
    ...gecmis.map((gun) => {
      const satir = document.createElement('li')
      const ad = document.createElement('span')
      ad.textContent = tarihYaz(gun.tarih)
      const puan = document.createElement('span')
      puan.textContent = M.gosterge.puan(gun.puan)
      satir.append(ad, ' ', puan)
      return satir
    })
  )

  // Bölüm özeti: toplam tuğla ve usta sayısı görünür metindir.
  const rahat = kayit.ayar.rahat
  const normalListe = kayit.pafta.bolum
  const rahatListe = kayit.pafta.rahat
  const tuglaSay = (no) => Math.max(normalListe[no] ? normalListe[no].tugla : 0, rahatListe[no] ? rahatListe[no].tugla : 0)
  const ustaVar = (no) => !!(normalListe[no] && normalListe[no].usta)
  const toplamTugla = BOLUMLER.reduce((a, b) => a + tuglaSay(b.no), 0)
  const toplamUsta = BOLUMLER.filter((b) => ustaVar(b.no)).length
  const ozetParca = (metin) => {
    const parca = document.createElement('span')
    parca.textContent = metin
    return parca
  }
  const ozet = [ozetParca(M.pafta.ozetTugla(toplamTugla, BOLUM_SAYISI * O.enCokTugla)), ozetParca(M.pafta.ozetUsta(toplamUsta, BOLUM_SAYISI))]
  if (rahat) ozet.push(ozetParca(M.pafta.ozetRahat))
  $('paftaOzet').replaceChildren(...ozet)

  el.paftaNot.textContent = ''
  el.katlar.replaceChildren()
  const kilit = $('kilitSablon')
  const katAdlari = M.pafta.katlar
  katAdlari.forEach((ad, katSira) => {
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
      // Rekor oynanan modun rekorudur: rahat mod rekoru ayrı tutulur. Tuğla ve ilerleme ortaktır.
      const kayitli = (rahat ? rahatListe : normalListe)[b.no]
      const rekor = kayitli ? kayitli.puan : 0
      const tugla = tuglaSay(b.no)
      const usta = ustaVar(b.no)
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
        // Rekor ve usta işareti görünür metindir. Usta yalnız renkle değil, yazıyla gösterilir.
        if (rekor > 0) {
          const puan = document.createElement('span')
          puan.className = 'bolum-rekor'
          puan.textContent = rekor
          dugme.append(puan)
        }
        if (usta) {
          const isaret = document.createElement('span')
          isaret.className = 'bolum-usta'
          isaret.textContent = M.pafta.usta
          dugme.append(isaret)
        }
        const adParca = [M.pafta.bolumAd(b.no), tugla > 0 ? M.pafta.bolumTugla(tugla) : M.pafta.bolumYeni, rekor > 0 ? M.pafta.bolumRekor(rekor) : '', usta ? M.pafta.bolumUsta : '']
        dugme.setAttribute('aria-label', adParca.filter(Boolean).join(' '))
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
let dilSecici = null
const AYARLAR = [
  { id: 'anahtarSes', ad: 'ses', metin: () => M.ayar.ses },
  { id: 'anahtarTitresim', ad: 'titresim', metin: () => M.ayar.titresim },
  { id: 'anahtarHareket', ad: 'azHareket', metin: () => M.ayar.hareket },
  { id: 'anahtarRahat', ad: 'rahat', metin: () => M.ayar.rahat(K.RAHAT_EK_KESIM) },
  { id: 'anahtarTutmadan', ad: 'tutmadan', metin: () => M.ayar.tutmadan },
]

function ayarKur() {
  const liste = $('ayarListe')
  const sablon = $('anahtarSablon')
  for (const a of AYARLAR) {
    const satir = sablon.content.cloneNode(true)
    const dugme = satir.querySelector('.anahtar')
    dugme.id = a.id
    dugme.addEventListener('click', () => ayarDegistir(a))
    liste.append(satir)
  }
  // Dil seçici işletim sisteminin menüsü değildir: düğme ve liste kalıbıdır (kabuk/dil-secici.mjs).
  dilSecici = dilSeciciKur($('dilYeri'), dil)
}

/**
 * Sabit metinleri seçili dilde yazar: index.html içindeki data-dil öğeleri, sayfa başlığı, anlatım ve kelime listesi.
 * Açılışta ve dil her değiştiğinde çağrılır.
 */
function sabitMetinleriYaz() {
  dil.uygula()
  document.title = M.sabit.ad
  $('nasilListe').replaceChildren(
    ...M.nasil.map((metin) => {
      const madde = document.createElement('li')
      madde.textContent = metin
      return madde
    })
  )
  // Kelimeler: metin modülünün başındaki sözlük. Ekrandaki her ad buradaki anlamla kullanılır.
  $('kelimeListe').replaceChildren(
    ...Object.values(SOZLUK).map((terim) => {
      const satir = document.createElement('div')
      const ad = document.createElement('dt')
      ad.textContent = terim.ad
      const anlam = document.createElement('dd')
      anlam.textContent = terim.anlam
      satir.append(ad, anlam)
      return satir
    })
  )
}

/** Dil değişti: oyun durmaz ve hiçbir durum kaybolmaz. Yalnız görünen ve okunan metinler yeniden yazılır. */
function dilDegisti() {
  sabitMetinleriYaz()
  kayitSorunuGoster()
  gostergeGuncelle()
  nisanGuncelle()
  if (el.pafta.open) paftaCiz()
  if (el.ayarlar.open) ayarCiz()
  duyur(o.faz === 'aski' ? askiMetni() : acilisIpucu())
  kirli = true
}

function ayarCiz() {
  for (const a of AYARLAR) {
    const dugme = $(a.id)
    let acik = kayit.ayar[a.ad]
    let kilitli = false
    const [ad, ilkAciklama] = a.metin()
    let aciklama = ilkAciklama
    dugme.querySelector('.dugme-metin').textContent = ad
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
  isaret = { id: olay.pointerId, bx: olay.clientX, by: olay.clientY, sx: olay.clientX, sy: olay.clientY, nx: o.nisan.x, ny: o.nisan.y, surukle: false }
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
  isaret.sx = olay.clientX
  isaret.sy = olay.clientY
  // Sürükleme nişanı göreli taşır. Parmak nişanın üstünde durmak zorunda değildir.
  // Kare küçükse bir karelik yol uzar (cizim.surukleAdim) ve büyüteç nişanı parmağın dışında gösterir.
  const k = cizim.kaymadanHucre(dx, dy)
  nisanKoy(isaret.nx + k.x, isaret.ny + k.y)
  kirli = true
})

/** Büyütecin işaretçisi: yalnız sürüklerken ve kare küçükken vardır. Tuval içi noktadır. */
const buyutecIsaretcisi = () => (isaret && isaret.surukle && o.faz === 'nisan' && cizim.buyutecGerekli() ? cizim.tuvalNoktasi(isaret.sx, isaret.sy) : null)

el.tahta.addEventListener('pointerup', (olay) => {
  if (!isaret || olay.pointerId !== isaret.id) return
  const surukle = isaret.surukle
  isaret = null
  kirli = true
  if (surukle || o.faz !== 'nisan') return
  const k = cizim.noktadanKose(olay.clientX, olay.clientY)
  if (k.x === o.nisan.x && k.y === o.nisan.y) yonCevir()
  else nisanKoy(k.x, k.y)
})

el.tahta.addEventListener('pointercancel', () => {
  if (isaret) nisanKoy(isaret.nx, isaret.ny, o.nisan.eksen, false)
  isaret = null
  kirli = true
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
  cizilen++
  cizim.ciz({
    durum: o.durum, surum: o.surum, nisan: o.nisan, bilgi: o.bilgi, iz: o.iz, akis: o.tutuluyor, aski: o.faz === 'aski',
    kademe: o.kademe, bag: o.faz === 'nisan' ? o.bag : [], buyutec: buyutecIsaretcisi(), ipucu: o.ipucu, az: azHareket(),
  }, simdi)
}

function tik(simdi) {
  dongu = requestAnimationFrame(tik)
  kare++
  const dt = simdi - sonZaman
  sonZaman = simdi
  const tutuluyordu = o.tutuluyor
  const isBasi = kareOlcum ? performance.now() : 0
  if (o.tutuluyor && !elle) akit(dt)
  // Nişan beklerken dünya durur: değişen bir şey yoksa kare çizilmez.
  if (kirli || o.tutuluyor || cizim.canli() || (o.ipucu && !azHareket())) kareCiz(simdi)
  if (kareOlcum) kareOlcum.push({ ara: dt, is: performance.now() - isBasi, tutus: tutuluyordu })
}

// --- Yerleşim ----------------------------------------------------------------------------
/**
 * Sıkı yerleşim: dikey ekran metne göre çok küçükse açılır. Karar cihaza değil, ekranın rem cinsinden boyuna bakar.
 * Ekran metne göre kısaysa (dikeyde sıkı yerleşim, yatayda kısa ekran) canlı puan göstergeden Bitirin düğmesine taşınır.
 */
function sikiGuncelle() {
  const kisa = remOlarak(window.innerHeight) < T.yerlesim.sikiBoy
  const siki = !yataySorgu.matches && (kisa || remOlarak(window.innerWidth) < T.yerlesim.sikiEn)
  const puanDugmede = siki || (yataySorgu.matches && kisa)
  if (siki !== kok.hasAttribute('data-siki')) kok.toggleAttribute('data-siki', siki)
  if (puanDugmede !== kok.hasAttribute('data-puan-dugmede')) kok.toggleAttribute('data-puan-dugmede', puanDugmede)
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
// --- Platform: geri tuşu, arka plan, titreşim, paylaşım, çıkış onayı ---------------------------
let cikisYaniti = null

/** Çıkış onayı: yalnız hiçbir pencere açık değilken ve tutuş yokken geri basılırsa sorulur. */
function cikisSor() {
  return new Promise((coz) => {
    cikisYaniti = (yanit) => {
      cikisYaniti = null
      if (el.cikis.open) el.cikis.close()
      coz(yanit)
      if (!yanit) el.tut.focus({ preventScroll: true })
    }
    el.cikis.showModal()
    $('cikisHayir').focus()
  })
}
$('cikisHayir').addEventListener('click', () => cikisYaniti && cikisYaniti(false))
$('cikisEvet').addEventListener('click', () => {
  kesinti()
  if (cikisYaniti) cikisYaniti(true)
})
el.cikis.addEventListener('cancel', (olay) => {
  olay.preventDefault()
  if (cikisYaniti) cikisYaniti(false)
})

const platform = platformKur({ cikisOnayi: cikisSor, titresimAcik: true })
ses.kopruBagla(platform)
platform.durumCubugu('koyu')
platform.disBaglantilariBagla()

/**
 * Geri tuşu (Android) sırası: çıkış sorusu, dil listesi, sonuç, silme onayı, Ayarlar, Bölümler, süren tutuş.
 * Hiçbiri yoksa false döner ve platform çıkış onayını sorar. Geri tuşu kesim hakkı harcamaz: tutuş askıya alınır.
 */
function geriIsle() {
  if (el.cikis.open) {
    if (cikisYaniti) cikisYaniti(false)
    return true
  }
  if (dilSecici && dilSecici.acik) {
    dilSecici.kapat()
    return true
  }
  if (el.sonuc.open) {
    el.sonuc.close()
    paftayaDon()
    return true
  }
  if (el.ayarlar.open && !$('silOnay').hidden) {
    silGorunum(false)
    $('silAc').focus()
    return true
  }
  for (const pencere of [el.ayarlar, el.pafta]) {
    if (pencere.open) {
      pencereKapat(pencere)
      return true
    }
  }
  if (o.tutuluyor) {
    askiyaAl()
    return true
  }
  return false
}
platform.geriEkle(geriIsle)
// Uygulama arka plana gidince tutuş askıya alınır ve kayıt yazılır. Tarayıcıda görünürlük olayları aynı işi yapar.
platform.arkaPlanda(kesinti)

$('sonucPaylas').addEventListener('click', async () => {
  if (!paylasMetni) return
  const sonuc = await platform.paylas({ baslik: M.sabit.ad, metin: paylasMetni })
  $('sonucDurum').textContent = sonuc === 'pano' ? M.kabuk.kopyalandi : sonuc === 'yok' ? M.paylas.olmadi : ''
})

if (TEST) ses.gunlukAc()
ayarKur()
sabitMetinleriYaz()
sikiGuncelle()
cizim.kur(el.tuval, $('zemin'))
ayarUygula()
baslangic()
odakCubuguYerlestir()
dil.dinle(dilDegisti)

// Çevrimdışı çalışma: service worker yalnız tarayıcıda kurulur. Capacitor paketinde dosyalar zaten cihazdadır.
// Yeni sürüm oyunu yarıda kesmez: Ayarlar penceresinde bekler, oyuncu "Yenileyin" deyince uygulanır.
if (!TEST || param.get('sw')) {
  swKaydet({
    guncellemeHazir: (uygula) => {
      $('guncelleme').hidden = false
      $('guncellemeUygula').onclick = () => {
        kesinti()
        uygula()
      }
    },
  }).then((sonuc) => {
    govde.dataset.sw = sonuc.durum
  })
}
govde.dataset.hazir = ''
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
        puan: K.puan(d), kademe: o.kademe.kademe, cizilen, bag: o.bag.map((k) => ({ ...k })), surukleAdim: cizim.surukleAdim(),
        buyutec: buyutecIsaretcisi() ? cizim.buyutecKutusu(buyutecIsaretcisi()) : null,
      }
    },
    kose: (x, y) => cizim.koseKonumu(x, y),
    nisan: (x, y, eksen) => nisanKoy(x, y, eksen, false),
    siki: () => kok.hasAttribute('data-siki'),
    depo: () => depo.ham(),
    // Aşağıdaki kancalar oyunu zamana bağlı olmadan sürer: aynı adım her koşuda aynı sonucu verir.
    elle: (acik) => { elle = !!acik },
    adim: (n) => { if (o.tutuluyor) akitAdim(n, 0) },
    ciz: () => kareCiz(performance.now()),
    tut: (acik) => (acik ? basla() : birakTut(true)),
    /** Kural günlüğündeki bir hamleyi arayüzün kendi yolundan uygular: nişan, başla, akıt, bırak. */
    hamle(h) {
      if (h.bitir) return bitir()
      nisanKoy(h.x, h.y, h.eksen, false)
      basla()
      if (!o.tutuluyor) return
      akitAdim(h.adim, 0)
      if (o.tutuluyor) birakTut(true)
    },
    bolumAc(no) {
      if (!Number.isInteger(no) || no < 1 || no > kayit.pafta.acik) return
      if (el.sonuc.open) el.sonuc.close()
      bolumAc(no)
    },
    ses: () => ses.gunlukOku(),
    sesSifirla: () => ses.gunlukAc(),
    kayit: () => ({ yazma: depo.sayac().yazma, sorun: !!kayitSorunu }),
    olcumAc: () => { kareOlcum = [] },
    olcumOku: () => kareOlcum,
    // Yayın testleri: geri tuşu, eksik çeviri anahtarları ve platform adı.
    geri: () => platform.geri(),
    eksik: () => [...dil.eksikler],
    platform: () => platform.ad,
  }
}
