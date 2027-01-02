// Kor Sekmesi arayüzü: girdi, döngü, gösterge, pencereler, kayıt.
// Kural modülü saftır. Bu dosya onu sabit adımla ilerletir ve olaylarını sese, çizime, duyuruya çevirir.
import * as K from '../kural/kural.mjs'
import { gunlukTohum, karistir } from '../kural/rastgele.mjs'
import { T, sure } from './tokenlar.js'
import { dilSeciciKur } from '../kabuk/dil-secici.mjs'
import { swKaydet } from '../kabuk/pwa-kayit.mjs'
import { M, dil, sayi, tarihYaz } from './metin.js'
import * as depo from './depo.js'
import { ses, titret, platform } from './ses.js'
import { klavyeModu } from './klavye.js'
import * as cizim from './cizim.js'

const S = K.S
const el = (id) => document.getElementById(id)
const kok = document.documentElement
const sahne = el('sahne')
const orta = document.querySelector('.orta')
const tuval = el('tuval')
const menu = el('menu')
const sonucPenceresi = el('sonuc')
const testModu = new URLSearchParams(location.search).get('test') === '1'
const azSorgu = window.matchMedia('(prefers-reduced-motion: reduce)')
const RAD = Math.PI / T.aci.yarimTur
const sinirla = (v, a, b) => (v < a ? a : v > b ? b : v)
const ACI_SAYISI = (2 * S.NISAN_ACI) / S.NISAN_CENTIK + 1
const ISARET_GUNLUK = S.GUNLUK_DUVAR * S.ISARET_EN_COK
const NEDEN_SES = { kabuk: 'sonduKabuk', tavan: 'sonduTavan', yansima: 'sonduYansima', ocak: 'sonduOcak' }

let kayit = depo.oku()
let d = null
let atisGecmisi = []
function adimEkle(metin) {
  atisGecmisi.push(metin)
  if (atisGecmisi.length > T.gelisim.adimSiniri) atisGecmisi.shift()
}
let duraklat = false
let az = false
let sonKare = 0
let devamZamani = 0
let onizleme = null
let onizlemeAci = null
let nisanBasi = 0
let sonGirdi = 'isaretci' // isaretci, fare, klavye
let surukleme = null
let tavDuyuruldu = false
let sonKacti = false
let inis = null // uçan topun iniş tahmini
let inisEski = true
let firlatYol = null // duran topun fırlatış yolu
let firlatAnahtar = ''
let tekrarZamanlayici = 0
let sonucZamanlayici = 0
let bekleyenMod = null
let kayitUyarisi = false
const girdi = { hedef: null, yon: 0, yonSure: 0, firlat: false, aci: null }
const duyurular = []
// Olay başlığı sayfaları: { grup, satirlar }. Aynı anda tek sayfa görünür, ötekiler sırayla gelir.
const bantKuyruk = []
let bantBitis = 0
let karneBitis = 0
let aciYokSon = -Infinity
// Anlatım satırı: görünen ipucu ve göründüğü an. Bir ipucu en az T.oyun.ipucuEnAz saniye kalır.
const ipucuDurum = { metin: '', bas: 0 }
// Ölçüm: fırlatış planı ve nişan taraması hesap süreleri (ms). Yalnız test kancası okur.
const olcum = { onizle: [], tarama: [] }
const olcumEkle = (liste, ms) => {
  liste.push(ms)
  if (liste.length > T.olcum.ornek) liste.shift()
}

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
  if (kayit.devam) kayit.devam.atisGecmisi = atisGecmisi.slice()
  if (!depo.yaz(kayit) && !kayitUyarisi) {
    kayitUyarisi = true
    // Daha yeni sürümün kaydı varsa üstüne yazılmaz. Bu ayrı söylenir.
    duyurular.push(depo.kayitDurumu().saltOku ? M.duyuru.kayitYeni : M.duyuru.kayitYok)
  }
}

function duyur(metin) {
  duyurular.push(metin)
}

/** Olay başlığı. Aynı gruptan en çok T.oyun.bantSatir satır bir sayfada görünür. */
function bantGoster(metin, grup = 'atis') {
  const son = bantKuyruk[bantKuyruk.length - 1]
  if (son && son.grup === grup && son.satirlar.length < T.oyun.bantSatir) son.satirlar.push(metin)
  else bantKuyruk.push({ grup, satirlar: [metin] })
  while (bantKuyruk.length > T.oyun.bantKuyruk) bantKuyruk.shift()
}

function karneGoster(satirlar, simdi) {
  const k = el('karne')
  k.textContent = satirlar.join('\n')
  k.classList.add('acik')
  karneBitis = simdi + sure('karne')
}

function karneKapat() {
  karneBitis = 0
  el('karne').classList.remove('acik')
}

function bildirimleriYaz(simdi) {
  if (duyurular.length) {
    el('duyuru').textContent = duyurular.join(' ')
    duyurular.length = 0
  }
  const b = el('bant')
  if (simdi >= bantBitis) {
    const sayfa = bantKuyruk.shift()
    if (sayfa) {
      b.textContent = sayfa.satirlar.join('\n')
      b.classList.add('acik')
      bantBitis = simdi + sure('bant')
    } else if (bantBitis) {
      bantBitis = 0
      b.classList.remove('acik')
    }
  }
  if (karneBitis && simdi >= karneBitis) karneKapat()
}

// --- Oyun ----------------------------------------------------------------------------------
const isaretToplami = () => d.isaretler.reduce((n, x) => n + x.isaret, 0)

/** Rekoru ve kişisel en iyileri yazar. Dönen: yeniRekor yalnız önceki bir rekor geçildiyse doğrudur. */
function rekorYaz() {
  const anahtar = rekorAnahtari(d.mod, d.rahat)
  const eski = rekorOku(d.mod, d.rahat)
  const yeni = d.puan > 0 && (!eski || d.puan > eski.puan)
  if (yeni) kayit.rekor[anahtar] = { puan: d.puan, duvar: d.duvarNo, tamam: d.tamamlandi, tarih: d.mod === 'gunluk' ? String(d.tohum) : '' }
  else if (eski && d.tamamlandi && d.puan === eski.puan) eski.tamam = true
  if (d.istat.enUzunAtis > kayit.enUzunZincir) kayit.enUzunZincir = d.istat.enUzunAtis
  const isaret = isaretToplami()
  const onceki = kayit.enIyi[anahtar] ?? { isaret: 0, atisPuan: 0, zincir: 0 }
  kayit.enIyi[anahtar] = {
    isaret: Math.max(onceki.isaret, isaret),
    atisPuan: Math.max(onceki.atisPuan, d.istat.enIyiAtisPuan),
    zincir: Math.max(onceki.zincir, d.istat.enUzunAtis),
  }
  if (d.mod === 'gunluk' && (d.puan > 0 || d.isaretler.length)) {
    kayit.gunlukGecmis = depo.gunlukEkle(kayit.gunlukGecmis, { tarih: String(d.tohum), puan: d.puan, isaret, tamam: d.tamamlandi, rahat: d.rahat })
  }
  return { yeniRekor: yeni && !!eski, onceki }
}

function yeniOyun(sec = {}) {
  const mod = sec.mod ?? (d ? d.mod : 'kosu')
  const rahat = sec.rahat ?? kayit.ayar.rahat
  const tohum = sec.tohum ?? (mod === 'gunluk' ? gunlukTohum(bugun()) : karistir(Date.now(), kayit.oyunSayisi))
  kayit.oyunSayisi++
  clearTimeout(sonucZamanlayici)
  d = K.yeniKosu({ tohum, mod, rahat })
  atisGecmisi = []
  cizim.efektSifirla()
  girdi.hedef = null
  girdi.yon = 0
  girdi.firlat = false
  girdi.aci = null
  onizleme = null
  surukleme = null
  tavDuyuruldu = false
  bantKuyruk.length = 0
  karneKapat()
  // Yeni oyunda anlatım satırı baştan başlar.
  ipucuDurum.metin = ''
  ipucuDurum.bas = 0
  inis = null
  inisEski = true
  firlatAnahtar = ''
  olaylariIsle()
  kaydet()
}

function bittiIsle() {
  const gunluk = d.mod === 'gunluk'
  const hedef = gunluk ? S.GUNLUK_DUVAR : S.USTA_DUVAR
  const i = d.istat
  window.KG?.finish({
    slug: 'kor-sekmesi', context: (gunluk ? `Günlük ${d.tohum}` : 'Koşu') + (d.rahat ? ' · Rahat' : ''),
    score: d.puan, unit: 'puan', win: gunluk ? d.tamamlandi : d.ustaGecildi,
    skill: Math.round(T.gelisim.duvar * Math.min(1, d.isaretler.length / hedef) + T.gelisim.atis * i.atis / Math.max(1, i.firlatma)),
    metrics: { 'Geçilen duvar': d.isaretler.length, 'Kor atışı': i.atis, 'Kaçan top': i.kacan, 'Öz': i.atisOz,
      'En uzun zincir': i.enUzunAtis, 'Atış başına öz': +(i.atisOz / Math.max(1, i.atis)).toFixed(1) },
    steps: atisGecmisi,
    tip: i.kacan ? 'Çubuğu topun ineceği yere erken taşıyın.' : 'Kor atışından önce aynı çizgideki özleri ısıtın.',
  })
  const sonucBilgi = rekorYaz()
  kaydet()
  ses.cal(d.tamamlandi ? 'duvar' : 'bitti')
  duyur(d.tamamlandi ? M.duyuru.tamam(sayi(d.puan)) : M.duyuru.bitti(sayi(d.puan)))
  clearTimeout(sonucZamanlayici)
  sonucZamanlayici = setTimeout(() => sonucGoster(sonucBilgi), sure('sonuc'))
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
        // Hedef sahnenin üst şeridinde sürekli yazılıdır. Başlıkta yinelenmez.
        bantGoster(d.mod === 'gunluk' ? M.bant.gunlukDuvar(e.no, S.GUNLUK_DUVAR) : M.bant.duvar(e.no), 'yeni')
        duyur(M.duyuru.duvar(e.no, d.kalanOz, d.hedef))
        kayitGerek = true
        break
      case 'top':
        girdi.hedef = d.top.x - T.oyun.baslangicKayma
        // Kor atıştan sonra kalan top söylenir. Kaçan top kendi duyurusunda söyler.
        if (d.istat.firlatma > 0 && !sonKacti) duyur(M.duyuru.topBitti(d.toplar))
        sonKacti = false
        kayitGerek = true
        break
      case 'firlat':
        if (d.istat.firlatma === 1 && d.top.sekme === 0) window.KG?.begin('kor-sekmesi')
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
      case 'tav':
        // Soğuk top özü ısıttı: olumlu olay. Isınan öz kor atışta zinciri iki adım uzatır.
        ses.cal('tav')
        titret(T.titresim.tav, kayit.ayar.titresim)
        inisEski = true
        if (kayit.ogrenme.nisan === 0 && !tavDuyuruldu) duyur(M.duyuru.tav)
        tavDuyuruldu = true
        break
      case 'tav-sondu':
        // Top bitti: ısıttığı özler soğur. Sıradaki top kendi atışını kendi sekmeleriyle hazırlar.
        inisEski = true
        break
      case 'red':
        ses.cal('red')
        inisEski = true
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
        K.nisanTara(d)
        olcumEkle(olcum.tarama, performance.now() - nisanBasi)
        ses.cal('nisan')
        titret(T.titresim.nisan, kayit.ayar.titresim)
        duyur(M.duyuru.nisan)
        break
      case 'yapisti':
        duyur(e.no + 1 >= e.hak ? M.duyuru.sonFirlat(e.no, e.hak) : M.duyuru.yapisti(e.no, e.hak))
        break
      case 'kor':
        karneKapat()
        ses.cal('korAt')
        titret(T.titresim.kor, kayit.ayar.titresim)
        kayit.ogrenme.nisan++
        break
      case 'oz':
        // Uzun zincirde ses ve titreşim deseni ayrışır.
        ses.cal(e.sira >= T.oyun.uzunZincir ? 'ozUzun' : 'oz', e.sira - 1)
        titret(e.sira >= T.oyun.uzunZincir ? T.titresim.zincir : T.titresim.hafif, kayit.ayar.titresim)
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
      case 'sondu': {
        adimEkle(`Kor atışı · ${e.oz} öz · ${e.zincir} zincir · ${e.puan} puan`)
        // Atış karnesi: sonuç görünür yazılır. Aynı yerden daha iyisi varsa o da söylenir.
        ses.cal(NEDEN_SES[e.neden] ?? 'sonduTavan')
        const enIyi = e.enIyiOz ?? 0
        const satirlar = [e.oz > 0 ? M.karne.sonuc(e.oz, sayi(e.puan)) : M.karne.bos]
        if (enIyi > e.oz) satirlar.push(M.karne.enIyi(enIyi))
        karneGoster(satirlar, performance.now())
        duyur(M.duyuru.atis(e.oz, sayi(e.puan), e.neden, enIyi))
        break
      }
      case 'kacti':
        adimEkle('Top kaçtı')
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
        adimEkle(`${e.no}. duvar · ${e.top} top · ${e.isaret} işaret`)
        ses.cal('duvar')
        titret(T.titresim.duvar, kayit.ayar.titresim)
        // Top ekonomisi oyunun içinde görünür: biten duvar bir top verir.
        bantGoster(d.mod === 'kosu' ? M.bant.duvarBitti : M.bant.duvarBittiGunluk, 'duvar')
        bantGoster(M.bant.isaret(e.isaret), 'duvar')
        duyur(M.duyuru.duvarBitti(e.no, e.isaret, e.top, e.hedef))
        break
      case 'usta':
        bantGoster(M.bant.usta, 'duvar')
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
/** İşaretçinin dünya birimindeki yeri. Sahnenin dışına düşen nokta kenara çekilir. hamX sürükleme için kırpılmaz. */
function dunya(olay) {
  const k = tuval.getBoundingClientRect()
  const hamX = ((olay.clientX - k.left) / k.width) * S.ALAN_G
  const hamY = ((olay.clientY - k.top) / k.height) * S.ALAN_Y
  const icte = hamX >= 0 && hamX <= S.ALAN_G && hamY >= 0 && hamY <= S.ALAN_Y
  // Dışarıdan gelen dokunuş açı cetveline düşmez: cetvel yalnız üstüne dokunulunca çalışır.
  return { x: sinirla(hamX, 0, S.ALAN_G), y: sinirla(hamY, icte ? 0 : S.UST, S.ALAN_Y), hamX, icte }
}
const topaYakin = (p) => Math.hypot(p.x - d.top.x, p.y - d.top.y) <= T.nisan.topDokunma

/** Noktanın doğru parçasına uzaklığı. */
function parcaUzakligi(p, a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const boy = dx * dx + dy * dy
  const t = boy > 0 ? sinirla(((p.x - a.x) * dx + (p.y - a.y) * dy) / boy, 0, 1) : 0
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
}

/**
 * 29 çentiğin atış yolları. Nişan boyunca duvar değişmez, yollar bir kez hesaplanır.
 * Kabukta sönen yol aynı doğrultuda alanın kenarına kadar uzatılır: kabuğun arkasına dokunmak da o atışı seçer.
 */
function nisanYollari() {
  const tarama = K.nisanTara(d)
  if (!tarama.yollar) {
    tarama.yollar = tarama.map((t) => {
      const yol = t.noktalar.map((n) => ({ x: n.x, y: n.y }))
      const son = t.noktalar[t.noktalar.length - 1]
      if (son.tur === 'kabuk' && yol.length > 1) {
        const a = yol[yol.length - 2]
        const dx = son.x - a.x
        const dy = son.y - a.y
        let kat = dy < 0 ? -son.y / dy : Infinity
        if (dx < 0) kat = Math.min(kat, -son.x / dx)
        else if (dx > 0) kat = Math.min(kat, (S.ALAN_G - son.x) / dx)
        if (Number.isFinite(kat) && kat > 0) yol[yol.length - 1] = { x: son.x + dx * kat, y: son.y + dy * kat }
      }
      return yol
    })
  }
  return tarama
}

/** Bir çentiğin yolunun noktaya uzaklığı. Yansımadan sonraki parçalar küçük bir pay öder: eşitlikte düz yol seçilir. */
function yolMaliyeti(yol, p) {
  let en = Infinity
  for (let n = 1; n < yol.length; n++) {
    const m = parcaUzakligi(p, yol[n - 1], yol[n]) + (n - 1) * T.nisan.yansimaCeza
    if (m < en) en = m
  }
  return en
}

/**
 * Dokunulan noktaya göre açı. Kural: "dokunduğunuz yerden geçen atış".
 * Yan duvardan ve aynadan seken yollar da taranır: duvara yakın topta duvardan sektirilen atış da seçilir.
 * Üstteki açı cetvelinde her çentiğin sabit bir yeri vardır: topun yerinden bağımsızdır.
 * simdiki verilirse (fare) komşu çentiğe geçmek için belirgin fark gerekir: sınırda titreme olmaz.
 * Seçim yoksa null döner.
 */
function aciSec(p, simdiki = null) {
  if (p.icte && p.y < S.UST) {
    const sira = sinirla(Math.floor((p.x / S.ALAN_G) * ACI_SAYISI), 0, ACI_SAYISI - 1)
    return sira * S.NISAN_CENTIK - S.NISAN_ACI
  }
  if (topaYakin(p) || p.y > d.top.y - T.nisan.oluBolge) return null
  const tarama = nisanYollari()
  let en = Infinity
  let secilen = 0
  let simdikiMaliyet = Infinity
  for (let k = 0; k < tarama.length; k++) {
    const m = yolMaliyeti(tarama.yollar[k], p)
    if (tarama[k].aci === simdiki) simdikiMaliyet = m
    if (m < en) {
      en = m
      secilen = tarama[k].aci
    }
  }
  return simdikiMaliyet - en <= T.nisan.yapisma ? simdiki : secilen
}

/** Seçilemeyen dokunuş sessiz kalmaz: kısa ses, başlık ve duyuru verir. */
function aciYokBildir() {
  const simdi = performance.now()
  if (simdi - aciYokSon < sure('bant')) return
  aciYokSon = simdi
  ses.cal('aciYok')
  bantGoster(M.bant.aciYok, 'uyari')
  duyur(M.duyuru.aciYok)
}

/** Uçan topta ve çubuk hizasında çubuk işaretçiye gider. Duran topta işaret edilen yere nişan alınır. */
function cubukIsaretle(p) {
  const t = d.top
  if (d.faz === 'ucus' || p.y > t.y - T.nisan.oluBolge) girdi.hedef = p.x
  else {
    const aci = sinirla(Math.atan2(p.x - t.x, t.y - p.y) / RAD, -S.CUBUK_ACI, S.CUBUK_ACI)
    girdi.hedef = t.x - (aci / S.CUBUK_ACI) * (d.cubukG / 2)
  }
}

const simdikiAci = () => K.centikle(girdi.aci ?? d.nisanAci)

orta.addEventListener('pointerdown', (o) => {
  if (o.button) return
  ses.uyandir()
  sonGirdi = o.pointerType === 'mouse' ? 'fare' : 'isaretci'
  try {
    orta.setPointerCapture(o.pointerId)
  } catch {
    // Yakalama yoksa sürükleme yine çalışır.
  }
  const p = dunya(o)
  surukleme = { id: o.pointerId, faz: d.faz, topta: topaYakin(p), basX: p.hamX, basAci: d.nisanAci, kaydi: false }
  if (duraklat) return
  if (d.faz !== 'nisan') {
    cubukIsaretle(p)
    return
  }
  const aci = aciSec(p)
  if (aci != null) girdi.aci = aci
  else if (!surukleme.topta) aciYokBildir()
  surukleme.basAci = simdikiAci()
})

orta.addEventListener('pointermove', (o) => {
  const bizim = surukleme && surukleme.id === o.pointerId
  if (duraklat || (!bizim && o.pointerType !== 'mouse')) return
  const p = dunya(o)
  if (d.faz !== 'nisan') {
    cubukIsaretle(p)
    return
  }
  if (o.pointerType === 'mouse') {
    // Fare: imleç yolu izler. Komşu çentiğe geçmek için belirgin fark gerekir.
    const aci = aciSec(p, simdikiAci())
    if (aci != null) girdi.aci = aci
    return
  }
  // Dokunma: yatay sürükleme açıyı bulunduğu yerden çevirir. Parmak sahnenin dışına taşsa da açı bozulmaz.
  const kayma = p.hamX - surukleme.basX
  if (Math.abs(kayma) > T.nisan.surukleEsik) surukleme.kaydi = true
  if (!surukleme.kaydi) return
  const ham = sinirla(surukleme.basAci + kayma * T.nisan.surukleOran, -S.NISAN_ACI, S.NISAN_ACI)
  // Çentik sınırında titreyen parmak açıyı oynatmaz.
  if (Math.abs(ham - simdikiAci()) > T.nisan.histerezis) girdi.aci = ham
})

orta.addEventListener('pointerup', (o) => {
  if (!surukleme || surukleme.id !== o.pointerId) return
  const s = surukleme
  surukleme = null
  if (duraklat || d.faz !== s.faz) return
  const p = dunya(o)
  if (s.faz === 'bekle' || s.faz === 'yapisik') girdi.firlat = true
  else if (s.faz === 'nisan') {
    // Fare: açı imleçle seçilir, tıklama atar. Dokunma: bırakmak atmaz, kora ya da düğmeye basılır.
    const fare = o.pointerType === 'mouse' && p.y < d.top.y - T.nisan.oluBolge
    if (fare || (s.topta && !s.kaydi && topaYakin(p))) korIste()
  }
})

orta.addEventListener('pointercancel', () => {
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

/** "20270102" biçimindeki Günün Duvarı tarihini okunur yazar. Tarih değilse olduğu gibi döner. */
function gunYaz(tarih) {
  const e = /^(?<yil>\d{4})(?<ay>\d{2})(?<gun>\d{2})$/.exec(tarih)
  return e ? tarihYaz(new Date(Number(e.groups.yil), Number(e.groups.ay) - 1, Number(e.groups.gun))) : tarih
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
  // Kişisel en iyiler: yalnız oynanmış olanlar görünür.
  const enIyi = (ad, alan) => Math.max(kayit.enIyi[ad]?.[alan] ?? 0, kayit.enIyi[ad + 'Rahat']?.[alan] ?? 0)
  if (enIyi('kosu', 'isaret')) satirlar.push([A.isaret, M.menu.isaret(enIyi('kosu', 'isaret'))])
  if (enIyi('gunluk', 'isaret')) satirlar.push([A.isaretGunluk, M.menu.isaretGunluk(enIyi('gunluk', 'isaret'), ISARET_GUNLUK)])
  const atis = Math.max(enIyi('kosu', 'atisPuan'), enIyi('gunluk', 'atisPuan'))
  if (atis) satirlar.push([A.atisPuan, M.menu.atisPuan(sayi(atis))])
  listeYaz(el('rekor-liste'), satirlar)
  // Günün Duvarı: tarihli son sonuçlar, yeniden eskiye.
  const liste = el('gecmis-liste')
  liste.replaceChildren()
  for (const g of kayit.gunlukGecmis.slice().reverse()) {
    const li = document.createElement('li')
    const gun = document.createElement('span')
    gun.className = 'gecmis-gun'
    gun.textContent = gunYaz(g.tarih)
    const sonuc = document.createElement('span')
    sonuc.textContent = g.isaret > 0 ? M.menu.gecmisSatir(sayi(g.puan), g.isaret, ISARET_GUNLUK, g.tamam, g.rahat) : M.menu.gecmisEski(sayi(g.puan), g.tamam, g.rahat)
    li.append(gun, sonuc)
    liste.append(li)
  }
  el('gecmis').hidden = !kayit.gunlukGecmis.length
  const kd = depo.kayitDurumu()
  el('kayit-not').textContent = kd.saltOku ? M.menu.kayitYeni : kd.kaynak === 'yedek' ? M.menu.kayitYedek : M.menu.kayitNot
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
  bildirimleriYaz(performance.now())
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
    const liste = Array.from(p.querySelectorAll('button, a[href]')).filter((b) => b.offsetParent !== null)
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
  bildirimleriYaz(performance.now())
})

// --- Sonuç -----------------------------------------------------------------------------------
/** Bir dahaki tur için tek öneri. Hedefi kaçan ilk duvarı söyler. Ceza dili yoktur. */
function oneriMetni() {
  if (!d.isaretler.length) return M.sonuc.oneriIlk
  const eksik = d.isaretler.find((x) => x.isaret < S.ISARET_EN_COK)
  if (eksik) return M.sonuc.oneriHedef(eksik.no, eksik.hedef)
  return d.istat.tav < d.istat.atis ? M.sonuc.oneriTav : M.sonuc.oneriTam
}

function sonucGoster(bilgi) {
  if (d.faz !== 'bitti' || sonucPenceresi.open) return
  if (menu.open) menu.close()
  const gunluk = d.mod === 'gunluk'
  el('sonuc-baslik').textContent = d.tamamlandi ? M.sonuc.tamam : gunluk ? M.sonuc.gunlukBitti : M.sonuc.kosuBitti
  el('sonuc-puan').textContent = sayi(d.puan)
  // "Yeni rekor" yalnız önceki bir rekor geçilince yazılır: ilk oyunda her puan rekor sayılmaz.
  el('sonuc-rekor').textContent = M.sonuc.yeniRekor
  el('sonuc-rekor').hidden = !bilgi.yeniRekor
  const rekor = rekorOku(d.mod, d.rahat)
  const A = M.sonuc.satir
  const isaret = isaretToplami()
  const olasi = gunluk ? ISARET_GUNLUK : d.isaretler.length * S.ISARET_EN_COK
  const enIyi = (metin, deger, onceki) => (onceki > 0 && deger > onceki ? M.sonuc.yeniEnIyi(metin) : metin)
  listeYaz(el('sonuc-liste'), [
    [A.duvar, gunluk ? M.sonuc.duvarGunluk(d.tamamlandi ? S.GUNLUK_DUVAR : d.duvarNo - 1, S.GUNLUK_DUVAR) : String(d.duvarNo)],
    [A.isaret, enIyi(olasi ? M.sonuc.isaretToplam(isaret, olasi) : String(isaret), isaret, bilgi.onceki.isaret)],
    [A.zincir, enIyi(M.menu.zincir(d.istat.enUzunAtis), d.istat.enUzunAtis, bilgi.onceki.zincir)],
    [A.atisPuan, enIyi(M.menu.atisPuan(sayi(d.istat.enIyiAtisPuan)), d.istat.enIyiAtisPuan, bilgi.onceki.atisPuan)],
    [A.rekor, rekor ? sayi(rekor.puan) : M.menu.rekorYok],
  ])
  // Duvar duvar kor işaretleri. İşaret şekille ve metinle yazılır, yalnız renkle değil.
  const liste = el('sonuc-isaretler')
  liste.replaceChildren()
  for (const x of d.isaretler) {
    const li = document.createElement('li')
    const ad = document.createElement('span')
    ad.className = 'isaret-ad'
    ad.textContent = M.sonuc.duvarSatir(x.no)
    const sira = document.createElement('span')
    sira.className = 'isaret-sira'
    sira.setAttribute('aria-hidden', 'true')
    for (let n = 0; n < S.ISARET_EN_COK; n++) {
      const nokta = document.createElement('span')
      nokta.className = n < x.isaret ? 'isaret dolu' : 'isaret'
      sira.append(nokta)
    }
    const metin = document.createElement('span')
    metin.className = 'isaret-metin'
    metin.textContent = M.sonuc.duvarIsaret(x.isaret, x.top, x.hedef)
    li.append(ad, sira, metin)
    liste.append(li)
  }
  el('sonuc-duvar-baslik').textContent = M.sonuc.duvarBaslik
  el('sonuc-duvarlar').hidden = !d.isaretler.length
  el('sonuc-oneri').textContent = oneriMetni()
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

/**
 * Anlatım satırında olması istenen ipucu. null: görüneni değiştirmeyin.
 * İlk topta faz başına tek ipucu vardır. Uçuşta ve kor atışta yeni ipucu istenmez: yalnız ilk uçuşun kendi ipucu vardır.
 */
function ipucuIstegi() {
  if (duraklat) return null
  if (d.faz === 'bitti') return ''
  const O = kayit.ogrenme
  const esik = T.oyun.ipucuTekrar
  const f = d.faz
  const gir = sonGirdi === 'klavye' ? 'Klavye' : sonGirdi === 'fare' ? 'Fare' : 'Isaretci'
  const gucVar = d.gucSayisi > 0 && O.guc < T.oyun.gucIpucuTekrar
  const sonFirlatis = d.top.sekme + 1 >= d.top.hak
  if (f === 'kor') return null
  if (f === 'ucus') return O.nisan === 0 && O.firlat <= 1 && d.top.sekme === 0 ? M.ipucu.ucus : null
  if (f === 'nisan') {
    if (O.nisan === 0) return M.ipucu['nisanIlk' + gir]
    if (gucVar) return M.ipucu.nisanGuc
    return O.nisan < esik ? M.ipucu['nisan' + gir] : ''
  }
  if (f === 'yapisik') {
    if (O.nisan === 0) return sonFirlatis ? M.ipucu.sonFirlat : M.ipucu.tav
    if (O.nisan < esik && sonFirlatis) return M.ipucu.sonFirlat
    return gucVar ? M.ipucu.gucDuvar : ''
  }
  if (O.firlat === 0) return M.ipucu['firlat' + gir]
  if (O.firlat === 1) return M.ipucu.ekonomi
  if (O.firlat < esik) return M.ipucu.hedef
  return gucVar ? M.ipucu.gucDuvar : ''
}

/** Görünen ipucu. Bir ipucu en az T.oyun.ipucuEnAz saniye kalır: satır okunmadan değişmez. */
function ipucuMetni(simdi) {
  const istenen = ipucuIstegi()
  if (istenen == null || istenen === ipucuDurum.metin) return ipucuDurum.metin
  const doldu = ipucuDurum.metin === '' || simdi - ipucuDurum.bas >= T.oyun.ipucuEnAz * T.oyun.msSaniye
  if (!doldu) return ipucuDurum.metin
  ipucuDurum.metin = istenen
  ipucuDurum.bas = simdi
  return istenen
}

function gosterge(simdi) {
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
  if (onizleme?.tamYol) {
    rozet.push(dil.t('kor.oz') + ' ' + sayi(onizleme.oz) + ' · +' + sayi(onizleme.puan))
  }
  if (d.top && d.top.gucler) rozet.push(M.rozet.buTop(gucAdlari(d.top.gucler)))
  if (d.tasinan) rozet.push(M.rozet.siradaki(gucAdlari(d.tasinan)))
  if (yaz('gucler', rozet.join('. '))) el('gucler').hidden = !rozet.length
  if (yaz('ipucu', ipucuMetni(simdi))) el('ipucu').hidden = !sonYazilan.ipucu
  // Öğrenme sürerken satır iki satırlık yer tutar: ipucu değişince sahne boy değiştirmez.
  const ogren = ogreniyor() || kayit.ogrenme.guc < T.oyun.gucIpucuTekrar
  if (sonYazilan.ogren !== ogren) {
    sonYazilan.ogren = ogren
    el('anlatim').classList.toggle('ogretiyor', ogren)
  }
}

const planAnahtari = () => d.cubukX + '/' + d.top.x + '/' + d.duvarNo + '/' + d.kalanOz + '/' + d.top.sekme + '/' + d.istat.tav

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
    const anahtar = planAnahtari()
    if (anahtar !== firlatAnahtar) {
      firlatAnahtar = anahtar
      const bas = performance.now()
      firlatYol = K.firlatOnizle(d)
      olcumEkle(olcum.onizle, performance.now() - bas)
    }
  } else {
    firlatYol = null
    firlatAnahtar = ''
  }
  cizim.efektIlerle(bekliyor ? 0 : dt, d, az)
  const okGoster = kayit.ogrenme.firlat < T.oyun.ipucuTekrar && !duraklat && d.faz === 'bekle'
  cizim.ciz({ d, onizleme, az, okGoster, firlatYol, inis: inisGorunur() ? inis : null, ogren: ogreniyor() })
  gosterge(simdi)
  bildirimleriYaz(simdi)
  requestAnimationFrame(kare)
}

// --- Başlangıç ---------------------------------------------------------------------------------
// Sabit ekran metinleri metin modülünden yazılır: index.html içinde çevrilecek metin yoktur.
function sayfayiCevir() {
  dil.uygula()
  el('gizlilik').href = './gizlilik.html?dil=' + dil.kod
  document.querySelector('meta[name=description]').content = M.sayfa.slogan
  for (const e of document.querySelectorAll('[data-m]')) e.textContent = M.sayfa[e.dataset.m]
  for (const e of document.querySelectorAll('[data-m-etiket]')) e.setAttribute('aria-label', M.sayfa[e.dataset.mEtiket])
}
sayfayiCevir()
const secici = dilSeciciKur(el('dil'), dil)
secici.kok.querySelector('button').id = 'dil-ac'
dil.dinle(() => {
  sayfayiCevir()
  ipucuDurum.metin = ''
  if (menu.open) menuDoldur(false)
  cizim.boyutla()
})
platform.geriEkle(() => {
  if (secici.acik) secici.kapat()
  else if (menu.open && !el('onay').hidden) el('onay-hayir').click()
  else if (menu.open) menu.close()
  else if (!sonucPenceresi.open && d.faz !== 'bitti') menuAc()
  else return false
  return true
})
platform.arkaPlanda(() => { kaydet(); menuAc() })
swKaydet()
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

{
  const kd = depo.kayitDurumu()
  if (kd.saltOku) duyur(M.duyuru.kayitYeni)
  else if (kd.kaynak === 'yedek') duyur(M.duyuru.kayitYedek)
}
const eski = depo.devamiKur(kayit.devam)
if (eski) {
  d = eski
  if (Array.isArray(eski.atisGecmisi)) atisGecmisi = eski.atisGecmisi.slice(-T.gelisim.adimSiniri).filter(x => typeof x === 'string' && x.length <= T.gelisim.metinSiniri)
  girdi.hedef = d.cubukX
  if (d.faz === 'ucus' || d.faz === 'kor') menuAc(true)
  if (d.faz === 'nisan') {
    // Kor olmuş top kayıttan açıldı: çentik taraması burada yapılır.
    const bas = performance.now()
    K.nisanTara(d)
    olcumEkle(olcum.tarama, performance.now() - bas)
  }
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
      // İlk iki nokta çıkış ve ilk değiştir. İniş yeri varsa üçüncü nokta olarak eklenir.
      firlatYol: firlatYol ? [firlatYol[0], firlatYol[1], ...(firlatYol.inis != null ? [{ x: firlatYol.inis, y: S.CUBUK_Y - S.TOP_R, inis: true, son: firlatYol.son }] : [])] : null,
      firlatInis: firlatYol ? firlatYol.inis : null,
      firlatSon: firlatYol ? firlatYol.son : false,
      planTaze: firlatYol ? firlatAnahtar === planAnahtari() : null,
      hedef: d.hedef,
      duvarTop: d.duvarTop,
      isaretler: d.isaretler.map((x) => ({ ...x })),
      tav: Array.from(d.tav).reduce((a, b) => a + b, 0),
      tavToplam: d.istat.tav,
      enIyiAtisPuan: d.istat.enIyiAtisPuan,
      kayit: depo.kayitDurumu(),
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
    olcum: () => ({ onizle: olcum.onizle.slice(), tarama: olcum.tarama.slice() }),
    /** 29 çentik taramasını belleksiz n kez yapar, süreleri (ms) verir. */
    taramaOlc: (n) => {
      const sureler = []
      for (let k = 0; k < n && d.faz === 'nisan'; k++) {
        const bas = performance.now()
        K.nisanTara(d, true)
        sureler.push(performance.now() - bas)
      }
      return sureler
    },
    /** Nişandaki 29 çentiğin sonucu. Karne ve dokunma testleri kullanır. */
    tarama: () => {
      if (d.faz !== 'nisan') return null
      const tarama = nisanYollari()
      return tarama.map((t, k) => ({ aci: t.aci, oz: t.oz, puan: t.puan, neden: t.neden, yol: tarama.yollar[k] }))
    },
    /** Dünya birimindeki bir noktaya dokunmak hangi çentiği seçer. Seçmezse null. */
    aciBul: (x, y) => (d.faz === 'nisan' ? aciSec({ x, y, hamX: x, icte: true }) : null),
    olcu: () => ({ ust: S.UST, oluBolge: T.nisan.oluBolge, topDokunma: T.nisan.topDokunma, surukleOran: T.nisan.surukleOran, surukleEsik: T.nisan.surukleEsik, ipucuEnAz: T.oyun.ipucuEnAz }),
    nokta: (x, y) => {
      const k = tuval.getBoundingClientRect()
      return { x: k.left + (x / S.ALAN_G) * k.width, y: k.top + (y / S.ALAN_Y) * k.height }
    },
  }
}

sonKare = performance.now()
requestAnimationFrame(kare)

document.body.dataset.hazir = ''
