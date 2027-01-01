// Kenardan: oyun akışı. Kural kural/ dizinindedir, çizim js/cizim.js içindedir.
// Kural durumu, sayaçlar, ARIA ve odak hemen güncellenir. Hareket yalnız gösterimdir ve hiçbir şeyi bekletmez.
import { klavyeModu, klavyeDinle } from './klavye.js'
import { T, sure } from './tokenlar.js'
import { M, tarihYaz } from './metin.js'
import * as depo from './depo.js'
import { ses, titret, uyandir, sesAyarla, titresimAyarla, titresimDestegi, sesDuraklat } from './ses.js'
import { sahneOlustur } from './cizim.js'
import { YONLER, BOS, ORTAK, KAZIK, hamleUygula, onizle, kalanTas, sonuc as sonucHesapla, yenidenOynat, burayaKadar, gecerliHamleler, tahtaYaz } from '../kural/kural.mjs'
import { BOLUM_SAYISI, bolumBilgisi, bolumDurumu, gunlukUret } from '../kural/uretici.mjs'
import { ipucu as ipucuBul } from '../kural/botlar.mjs'

const al = (id) => document.getElementById(id)
const kok = document.documentElement
const el = {
  oyun: al('oyun'), tahta: al('tahta'), tuval: al('tuval'), durum: al('durumSatiri'), canli: al('canli'),
  bolumAc: al('bolumAc'), bolumAdi: al('bolumAdi'), menuAc: al('menuAc'),
  fiske: al('fiskeSayi'), tas: al('tasSayi'), usta: al('ustaSayi'),
  eylemler: al('eylemler'), geriAl: al('geriAl'), yeniden: al('yeniden'), bitir: al('bitir'), ipucu: al('ipucu'),
  yonler: al('yonler'), yonVazgec: al('yonVazgec'),
  sonuc: al('sonuc'), sonucBaslik: al('sonucBaslik'), sonucAciklama: al('sonucAciklama'), centikler: al('centikler'), centikYazi: al('centikYazi'),
  sonucBak: al('sonucBak'), sonucPuan: al('sonucPuan'), sonucRekor: al('sonucRekor'), sonucBirincil: al('sonucBirincil'), sonucTekrar: al('sonucTekrar'), sonucGeri: al('sonucGeri'), sonucGec: al('sonucGec'),
  menu: al('menu'), menuKapat: al('menuKapat'), menuBolumler: al('menuBolumler'), menuGunluk: al('menuGunluk'), titresimNot: al('titresimNot'),
  bolumler: al('bolumler'), bolumlerKapat: al('bolumlerKapat'), bolumToplam: al('bolumToplam'), gunlukAc: al('gunlukAc'), gunlukAd: al('gunlukAd'), gunlukNot: al('gunlukNot'), bolumNot: al('bolumNot'), bolumListe: al('bolumListe'),
}
// Çentik sayısı sonuç yaprağındaki çentik izlerinden okunur.
const CENTIK_SAYISI = el.centikler.children.length
const yonDugmeleri = [...el.yonler.querySelectorAll('[data-yon]')]
const metinYaz = (dugme, metin) => { dugme.querySelector('.dugme-metin').textContent = metin }
const kapali = (dugme) => dugme.getAttribute('aria-disabled') === 'true'
const kapat = (dugme, deger) => (deger ? dugme.setAttribute('aria-disabled', 'true') : dugme.removeAttribute('aria-disabled'))

const sorgu = new URLSearchParams(location.search)
const TEST = sorgu.get('test') === '1'
const azSorgusu = matchMedia('(prefers-reduced-motion: reduce)')
const yataySorgusu = matchMedia('(orientation: landscape)')
const kayit = depo.oku()
const sahne = sahneOlustur(el.tuval)
const simdi = () => performance.now()
const hareketAz = () => kayit.ayar.hareket === 'az' || azSorgusu.matches

// Ortak taşın ve kazığın ilk göründüğü bölümler veriden bulunur.
const bilgiler = Array.from({ length: BOLUM_SAYISI }, (_, i) => bolumBilgisi(i + 1))
const ILK_ORTAK = (bilgiler.find((b) => b.ortakAcik) || {}).no
const ILK_KAZIK = (bilgiler.find((b) => b.p && b.p.kazik > 0) || {}).no

function bugun() {
  const verilen = TEST && sorgu.get('tarih')
  if (verilen && /^\d{4}-\d{2}-\d{2}$/.test(verilen)) return verilen
  const g = new Date()
  const iki = (n) => String(n).padStart(2, '0')
  return `${g.getFullYear()}-${iki(g.getMonth() + 1)}-${iki(g.getDate())}`
}
const gunlukler = new Map()
function gunlukBul(tarih) {
  if (!gunlukler.has(tarih)) gunlukler.set(tarih, gunlukUret(tarih))
  return gunlukler.get(tarih)
}

// ---------- Oyun durumu ----------
const o = {
  tur: 'bolum', kimlik: '1', baslangic: null, durum: null, hamleler: [], geriAlKalan: T.yardim.geriAl,
  bitti: false, sayildi: false, secili: { x: 0, y: 0 }, yonKipi: false, onizleme: null, gosterge: null, surukleme: null, sonSonuc: null, yeniRekor: false,
  // erken: tur "Burada bitirin" ile kapandı. yedek: baştan alınan yarım tur, geri alınabilsin diye tutulur.
  erken: false, yedek: null,
}

const bolumNo = () => (o.tur === 'bolum' ? Number(o.kimlik) : 0)
function karne() {
  if (o.tur === 'bolum') return (kayit.ilerleme.bolum[o.kimlik] ||= { centik: 0, enAzFiske: null, puan: 0, deneme: 0, basarisiz: 0 })
  if (o.tur === 'gunluk') return (kayit.gunluk[o.kimlik] ||= { centik: 0, puan: 0, fiske: 0, kalan: 0, basarisiz: 0 })
  return { centik: 0, puan: 0, basarisiz: 0 }
}
const basarisizSayisi = () => (o.tur === 'bolum' ? kayit.ilerleme.bolum[o.kimlik]?.basarisiz : kayit.gunluk[o.kimlik]?.basarisiz) || 0
const sinirsiz = () => kayit.ayar.sinirsizGeriAl

function kaydet() {
  if (o.tur === 'ozel') kayit.devam = null
  // Biten tur da kaydedilir. Geri dönen oyuncu son tahtayı ve sonucu görür.
  else kayit.devam = { tur: o.tur, kimlik: o.kimlik, hamleler: o.hamleler.slice(), geriAlKalan: o.geriAlKalan, bitti: o.bitti, erken: o.erken }
  depo.yaz(kayit)
}

/** Kısa metin ekranda görünür, tam metin ekran okuyucuya gider. */
function duyur(kisa, tam = kisa) {
  el.durum.textContent = kisa
  el.canli.textContent = tam
}

// ---------- Çizim döngüsü: yalnız hareket varken döner ----------
let kare = 0
let canli = false
function iste() {
  // Sekme gizliyken ve pencere açıkken (oyun duraklamışken) çizim döngüsü dönmez.
  if (!kare && !document.hidden && !acikPencere()) kare = requestAnimationFrame(kareCiz)
}
function cizimiDurdur() {
  cancelAnimationFrame(kare)
  kare = 0
  canli = false
}
function kareCiz() {
  kare = 0
  canli = sahne.ciz(simdi(), {
    secili: o.yonKipi || imlecGorunur() ? o.secili : null,
    imlec: imlecGorunur(),
    onizleme: o.onizleme,
    gosterge: o.gosterge,
    soluk: o.bitti && o.sonSonuc && o.sonSonuc.durum === 'olmadi',
    az: hareketAz(),
  })
  if (canli) iste()
}
// Tur bitince de tahta odak alabilir. İmleç o zaman da çizilir, oyuncu son tahtayı hücre hücre gezebilir.
const imlecGorunur = () => klavyeModu() && document.activeElement === el.tahta

function boyutla() {
  const k = el.tahta.getBoundingClientRect()
  // Yatayda tahta panelin başlığıyla aynı hizada başlar.
  sahne.boyutla(k.width, k.height, window.devicePixelRatio, yataySorgusu.matches)
  iste()
}

// ---------- Öğretici: giriş yoksa önce parmak, sonra yazı ----------
let parmakSayaci = 0
let yaziSayaci = 0
function ogreticiKur() {
  clearTimeout(parmakSayaci)
  clearTimeout(yaziSayaci)
  if (o.gosterge && o.gosterge.tur === 'ogretici') o.gosterge = null
  if (o.tur !== 'bolum' || bolumNo() > T.yardim.ogreticiBolum || o.hamleler.length || o.bitti) return
  parmakSayaci = setTimeout(() => {
    if (o.hamleler.length || o.yonKipi || o.surukleme || acikPencere()) return
    gostergeAc(ipucuBul(o.durum), 'ogretici')
  }, sure('gosterge-bekle'))
  yaziSayaci = setTimeout(() => {
    if (!o.hamleler.length && !acikPencere()) duyur(M.kaydirin)
  }, sure('yazi-bekle'))
}
function gostergeAc(hamle, tur) {
  if (!hamle) return false
  o.gosterge = { hamle, tur, yon: YONLER.indexOf(hamle.at(-1)), sira: Number(hamle.slice(1, -1)) - 1, t0: simdi() }
  iste()
  return true
}
const acikPencere = () => el.menu.open || el.bolumler.open

// ---------- Tur açma ----------
function ac(tur, kimlik, devam = null) {
  let baslangic
  if (tur === 'bolum') baslangic = bolumDurumu(Number(kimlik))
  else if (tur === 'gunluk') baslangic = gunlukBul(kimlik).durum
  else baslangic = kimlik
  let hamleler = devam ? devam.hamleler.slice() : []
  let durum = baslangic
  let bitmis = null
  let erken = false
  if (hamleler.length) {
    durum = yenidenOynat(baslangic, hamleler)
    if (devam.bitti && devam.erken && burayaKadar(durum)) {
      durum = burayaKadar(durum)
      erken = true
    }
    const s = sonucHesapla(durum)
    // Sonuç ekranında bırakılan tur sonucuyla açılır. Biçimi bozuk bitmiş kayıt devam sayılmaz.
    if (s.durum !== 'suruyor' && devam.bitti) bitmis = s
    else if (s.durum !== 'suruyor') {
      durum = baslangic
      hamleler = []
    }
  }
  const odakSonucta = el.sonuc.contains(document.activeElement) || el.yonler.contains(document.activeElement)
  Object.assign(o, {
    tur, kimlik: tur === 'ozel' ? 'ozel' : String(kimlik), baslangic, durum, hamleler,
    geriAlKalan: devam && hamleler.length ? Math.min(devam.geriAlKalan, T.yardim.geriAl) : T.yardim.geriAl,
    bitti: false, sayildi: false, secili: { x: 0, y: 0 }, yonKipi: false, onizleme: null, gosterge: null, surukleme: null, sonSonuc: null, yeniRekor: false,
    erken, yedek: null,
  })
  sahne.tahtaKur(durum, { dizilme: !hareketAz() && !hamleler.length, simdi: simdi() })
  el.sonuc.hidden = true
  const no = bolumNo()
  if (no && no === ILK_ORTAK && !hamleler.length) duyur(M.yeniOrtak)
  else if (no && no === ILK_KAZIK && !hamleler.length) duyur(M.yeniKazik)
  else if (no && M.ogretici[no] && !hamleler.length) duyur(M.ogretici[no](durum.izin))
  else duyur(M.baslangic(durum.izin))
  if (bitmis) {
    // Deneme daha önce sayıldı. Ses ve titreşim yinelenmez.
    Object.assign(o, { bitti: true, sayildi: true, sonSonuc: bitmis })
    duyur(M.donus)
    sonucGoster(bitmis, karne())
  }
  kaydet()
  arayuzGuncelle()
  if (odakSonucta) el.tahta.focus({ preventScroll: true })
  boyutla()
  ogreticiKur()
}

function bolumuAc(no) {
  ac('bolum', Math.max(1, Math.min(BOLUM_SAYISI, no)))
}
function gunluguAc() {
  duyur(M.hazirlaniyor)
  try {
    const tarih = bugun()
    ac('gunluk', tarih, kayit.devam && kayit.devam.tur === 'gunluk' && kayit.devam.kimlik === tarih ? kayit.devam : null)
  } catch {
    duyur(M.gunlukHata)
  }
}

// ---------- Arayüzü duruma eşitleme ----------
function arayuzGuncelle() {
  const d = o.durum
  el.bolumAdi.textContent = o.tur === 'bolum' ? M.bolum(o.kimlik) : o.tur === 'gunluk' ? M.gunluk : M.ozel
  el.fiske.textContent = String(d.fiske)
  el.tas.textContent = String(kalanTas(d))
  el.usta.textContent = String(d.usta)
  el.tahta.setAttribute('aria-label', M.tahtaAdi(d.w, d.h))
  const bastanGeri = !o.hamleler.length && o.yedek !== null
  metinYaz(el.geriAl, bastanGeri ? M.dugme.bastanGeri : M.dugme.geriAl(sinirsiz() ? -1 : o.geriAlKalan))
  kapat(el.geriAl, !bastanGeri && (!o.hamleler.length || (!sinirsiz() && o.geriAlKalan <= 0)))
  el.bitir.hidden = burayaKadar(d) === null
  el.ipucu.hidden = basarisizSayisi() < T.yardim.hamleGoster
  const odakYonde = el.yonler.contains(document.activeElement)
  el.eylemler.hidden = o.yonKipi || o.bitti
  el.yonler.hidden = !o.yonKipi || o.bitti
  if (odakYonde && el.yonler.hidden && !o.bitti) el.tahta.focus({ preventScroll: true })
  if (o.yonKipi) {
    for (const dugme of yonDugmeleri) {
      const yon = dugme.dataset.yon
      const hamle = hamleKur(o.secili, yon)
      const secili = o.onizleme !== null && o.onizleme.hamle === hamle
      const gecerli = onizle(d, hamle).gecerli
      dugme.setAttribute('aria-pressed', String(secili))
      dugme.setAttribute('aria-label', !gecerli ? M.yonKapali[yon] : secili ? M.yonYolla[yon] : M.yonAdi[yon])
      kapat(dugme, !gecerli)
    }
  }
  kok.dataset.hareket = hareketAz() ? 'az' : 'tam'
  iste()
}

const hamleKur = (hucre, yon) => (yon === '>' || yon === '<' ? 'S' + (hucre.y + 1) : 'K' + (hucre.x + 1)) + yon

// ---------- Önizleme ve hamle ----------
function onizlemeAc(hamle, kaynak) {
  const b = onizle(o.durum, hamle)
  o.onizleme = {
    hamle, yon: YONLER.indexOf(b.yon), sira: Number(hamle.slice(1, -1)) - 1, grup: new Set(b.grup), gecerli: b.gecerli,
    sonrasi: kayit.ayar.kaymaOnizleme && b.gecerli ? hamleUygula(o.durum, hamle).durum.hucre : null,
  }
  o.gosterge = null
  const kisa = !b.gecerli ? M.onizleRet : b.bosFiske ? M.onizleBos(hamle) : M.onizleGider(hamle, b.grup.length, b.renk)
  duyur(kisa, M.onizleTam(hamle, kisa))
  if (kaynak !== 'surukle') arayuzGuncelle()
  iste()
}
function onizlemeKapat() {
  if (!o.onizleme) return
  o.onizleme = null
  iste()
}
function vazgec() {
  o.yonKipi = false
  o.onizleme = null
  duyur(M.vazgecildi)
  arayuzGuncelle()
}

function hamleYap(hamle) {
  if (o.bitti) return false
  girisOldu()
  const yon = YONLER.indexOf(hamle.at(-1))
  const sira = Number(hamle.slice(1, -1)) - 1
  const r = hamleUygula(o.durum, hamle)
  o.onizleme = null
  o.gosterge = null
  if (!r) {
    sahne.retGoster(yon, sira, simdi())
    ses.ret()
    duyur(M.ret)
    arayuzGuncelle()
    return false
  }
  o.durum = r.durum
  o.hamleler.push(hamle)
  o.yedek = null
  o.yonKipi = false
  kayit.ogretici.kaydirma = true
  const olay = r.olay
  const an = sahne.hamle(olay, yon, simdi(), hareketAz())
  const yatay = yon === 0 ? 1 : yon === 1 ? -1 : 0
  if (olay.bosFiske) ses.bos()
  else {
    ses.fiske()
    ses.grup(olay.grup.length, an.grupAni)
  }
  if (olay.ortakDogdu) ses.ortak(an.grupAni + sure('hizli'))
  if (olay.kayma.length) ses.kayma(yatay, an.kaymaAni, an.kaymaSure)
  const kisa = olay.bosFiske ? M.bosKisa(hamle) : olay.ortakDogdu ? M.gittiOrtakKisa(olay.grup.length, olay.renk) : M.gittiKisa(olay.grup.length, olay.renk)
  duyur(kisa, M.hamleTam(hamle, kisa, kalanTas(o.durum), o.durum.fiske))
  const s = sonucHesapla(o.durum)
  if (s.durum !== 'suruyor') bitir(s, an.bitis)
  else {
    titret(olay.ortakDogdu ? T.titresim.ortak : olay.bosFiske ? T.titresim.kayma : T.titresim.grup)
    kaydet()
    arayuzGuncelle()
  }
  return true
}

// ---------- Bitiş ve sonuç ----------
function bitir(s, gecikme = 0) {
  o.bitti = true
  o.sonSonuc = s
  o.yonKipi = false
  const k = karne()
  if (!o.sayildi) {
    o.sayildi = true
    if ('deneme' in k) k.deneme++
    if (s.durum === 'olmadi') k.basarisiz++
  }
  o.yeniRekor = false
  if (s.centik > 0) {
    o.yeniRekor = k.puan > 0 && s.puan > k.puan
    k.centik = Math.max(k.centik, s.centik)
    k.puan = Math.max(k.puan, s.puan)
    if (o.tur === 'bolum') {
      if (s.durum === 'temiz') k.enAzFiske = k.enAzFiske === null ? s.kullanilan : Math.min(k.enAzFiske, s.kullanilan)
      kayit.ilerleme.acik = Math.max(kayit.ilerleme.acik, Math.min(BOLUM_SAYISI, bolumNo() + 1))
    }
  }
  if (o.tur === 'gunluk') {
    k.fiske = s.kullanilan
    k.kalan = s.kalan
  }
  if (s.durum === 'temiz' && s.kullanilan <= s.usta) ses.usta(gecikme)
  else if (s.durum === 'temiz') ses.temiz(gecikme)
  else if (s.durum === 'gecti') ses.gecti(gecikme)
  else ses.olmadi(gecikme)
  if (s.durum === 'temiz') titret(T.titresim.temiz)
  kaydet()
  sonucGoster(s, k)
  arayuzGuncelle()
}

function sonrakiAdim() {
  const s = o.sonSonuc
  if (!s || s.centik === 0) return { metin: M.dugme.yenidenDene, is: () => bastanAl() }
  if (o.tur === 'bolum' && bolumNo() < BOLUM_SAYISI) return { metin: M.dugme.sonraki, is: () => bolumuAc(bolumNo() + 1) }
  if (o.tur === 'bolum') return { metin: M.gunluk, is: gunluguAc }
  return { metin: M.dugme.bolumlereDon, is: () => bolumuAc(kayit.ilerleme.acik) }
}

function sonucGoster(s, k) {
  const ustaIsi = s.durum === 'temiz' && s.kullanilan <= s.usta
  el.sonucBaslik.textContent = ustaIsi ? M.sonuc.usta : M.sonuc[s.durum]
  const aciklama = ustaIsi ? M.sonuc.ustaAciklama(s.kullanilan) : s.durum === 'temiz' ? M.sonuc.temizAciklama(s.kullanilan, s.usta) : s.durum === 'gecti' ? M.sonuc.gectiAciklama(s.kalan) : M.sonuc.olmadiAciklama(s.kalan, s.izin)
  el.sonucAciklama.textContent = aciklama
  ;[...el.centikler.children].forEach((c, i) => c.toggleAttribute('data-dolu', i < s.centik))
  el.centikYazi.textContent = M.sonuc.centik(s.centik)
  const gecti = s.centik > 0
  el.sonucPuan.textContent = gecti ? M.sonuc.puan(s.puan) : ''
  el.sonucRekor.textContent = !gecti ? '' : o.yeniRekor ? M.sonuc.yeniRekor : k.puan > s.puan ? M.sonuc.rekor(k.puan) : ''
  el.sonucPuan.parentElement.hidden = !gecti
  metinYaz(el.sonucBirincil, sonrakiAdim().metin)
  el.sonucTekrar.hidden = !gecti
  metinYaz(el.sonucTekrar, ustaIsi ? M.dugme.tekrar : M.dugme.daha)
  el.sonucGeri.hidden = gecti || !o.hamleler.length || (!sinirsiz() && o.geriAlKalan <= 0)
  el.sonucGec.hidden = gecti || o.tur !== 'bolum' || bolumNo() >= BOLUM_SAYISI || k.basarisiz < T.yardim.gec
  sonucIndir(false)
  el.sonuc.hidden = false
  const son = o.tur === 'bolum' && bolumNo() === BOLUM_SAYISI && gecti ? ' ' + M.sonuc.sonBolum : ''
  duyur(el.durum.textContent, `${el.canli.textContent} ${el.sonucBaslik.textContent}. ${aciklama}${son}`)
  // Odak hemen birincil düğmeye geçer. Açık pencere varsa odağı oradan almaz.
  if (!acikPencere()) el.sonucBirincil.focus({ preventScroll: true })
}

/** Dikey ekranda sonuç yaprağı indirilebilir. İnik yaprak tahtayı ve sayaçları örtmez. */
function sonucIndir(inik) {
  el.sonuc.toggleAttribute('data-inik', inik)
  el.sonucBak.setAttribute('aria-expanded', String(!inik))
  metinYaz(el.sonucBak, inik ? M.dugme.sonucuGoster : M.dugme.tahtayaBak)
}
el.sonucBak.addEventListener('click', () => sonucIndir(!el.sonuc.hasAttribute('data-inik')))

// ---------- Geri alma, baştan alma, yardımlar ----------
function geriAl() {
  girisOldu()
  if (!o.hamleler.length && o.yedek) return bastanAlmayiGeriAl()
  if (!o.hamleler.length) return
  if (!sinirsiz() && o.geriAlKalan <= 0) return duyur(M.geriAlYok)
  const odakSonucta = el.sonuc.contains(document.activeElement)
  o.hamleler.pop()
  o.durum = yenidenOynat(o.baslangic, o.hamleler)
  if (!sinirsiz()) o.geriAlKalan--
  Object.assign(o, { bitti: false, sonSonuc: null, yonKipi: false, onizleme: null, gosterge: null, erken: false })
  sahne.tahtaKur(o.durum)
  el.sonuc.hidden = true
  duyur(M.geriAlindi(sinirsiz() ? -1 : o.geriAlKalan))
  kaydet()
  arayuzGuncelle()
  if (odakSonucta) el.tahta.focus({ preventScroll: true })
}

function bastanAl() {
  // Hamle yapılmış ve bitmemiş tur baştan alınırsa başarısız deneme sayılır. Ceza yoktur, yalnız yardımlar erken açılır.
  const sayilan = !o.bitti && !o.sayildi && o.hamleler.length > 0 && o.tur !== 'ozel'
  if (sayilan) {
    const k = karne()
    if ('deneme' in k) k.deneme++
    k.basarisiz++
  }
  // Yarım tur saklanır. Yanlışlıkla baştan alan oyuncu tek adımda geri döner.
  const yedek = !o.bitti && o.hamleler.length ? { hamleler: o.hamleler.slice(), geriAlKalan: o.geriAlKalan, sayildi: o.sayildi, sayilan } : null
  ac(o.tur, o.tur === 'ozel' ? o.baslangic : o.kimlik)
  o.yedek = yedek
  if (yedek) {
    duyur(M.bastanGeriVar)
    arayuzGuncelle()
  } else el.canli.textContent = M.bastan + ' ' + el.durum.textContent
}

function bastanAlmayiGeriAl() {
  const y = o.yedek
  if (y.sayilan) {
    const k = karne()
    if ('deneme' in k) k.deneme = Math.max(0, k.deneme - 1)
    k.basarisiz = Math.max(0, k.basarisiz - 1)
  }
  ac(o.tur, o.tur === 'ozel' ? o.baslangic : o.kimlik, { hamleler: y.hamleler, geriAlKalan: y.geriAlKalan })
  o.sayildi = y.sayildi
  duyur(M.bastanGeriAlindi)
  kaydet()
  arayuzGuncelle()
}

function hamleGoster() {
  girisOldu()
  if (o.bitti || el.ipucu.hidden) return
  const hamle = ipucuBul(o.durum)
  if (!gostergeAc(hamle, 'ipucu')) return duyur(M.oneriYok)
  o.onizleme = null
  o.yonKipi = false
  duyur(M.oneri(hamle))
  arayuzGuncelle()
}

function bolumuGec() {
  const no = bolumNo()
  kayit.ilerleme.acik = Math.max(kayit.ilerleme.acik, Math.min(BOLUM_SAYISI, no + 1))
  bolumuAc(no + 1)
}

// ---------- İşaretçi: sürükleme ve dokunma ----------
function girisOldu() {
  uyandir()
  if (o.gosterge && o.gosterge.tur === 'ogretici') {
    o.gosterge = null
    iste()
  }
  ogreticiKur()
}
const yerel = (olay) => {
  const k = el.tuval.getBoundingClientRect()
  return { x: olay.clientX - k.left, y: olay.clientY - k.top }
}

el.tahta.addEventListener('pointerdown', (olay) => {
  if (olay.button || o.surukleme) return
  girisOldu()
  if (o.bitti) return
  const k = yerel(olay)
  const hucre = sahne.hucreBul(k.x, k.y)
  if (!hucre) return
  o.surukleme = { id: olay.pointerId, x: olay.clientX, y: olay.clientY, hucre, hamle: null, oynadi: false }
  try {
    el.tahta.setPointerCapture(olay.pointerId)
  } catch {
    /* yakalama yoksa da sürükleme çalışır */
  }
})
el.tahta.addEventListener('pointermove', (olay) => {
  const s = o.surukleme
  if (!s || s.id !== olay.pointerId) return
  const dx = olay.clientX - s.x
  const dy = olay.clientY - s.y
  if (Math.max(Math.abs(dx), Math.abs(dy)) < T.giris.esik) {
    // Başa dönmek iptal eder.
    if (s.hamle) {
      s.hamle = null
      onizlemeKapat()
      duyur(M.vazgecildi)
    }
    return
  }
  const yon = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? '>' : '<') : dy > 0 ? 'v' : '^'
  const hamle = hamleKur(s.hucre, yon)
  if (hamle === s.hamle) return
  s.hamle = hamle
  s.oynadi = true
  if (o.yonKipi) {
    o.yonKipi = false
    arayuzGuncelle()
  }
  o.secili = s.hucre
  onizlemeAc(hamle, 'surukle')
})
function suruklemeBitir(olay, iptal) {
  const s = o.surukleme
  if (!s || s.id !== olay.pointerId) return
  o.surukleme = null
  if (iptal) return onizlemeKapat()
  if (s.hamle) return void hamleYap(s.hamle)
  if (s.oynadi) return onizlemeKapat()
  hucreSec(s.hucre)
}
el.tahta.addEventListener('pointerup', (olay) => suruklemeBitir(olay, false))
el.tahta.addEventListener('pointercancel', (olay) => suruklemeBitir(olay, true))
el.tahta.addEventListener('contextmenu', (olay) => olay.preventDefault())

/** Dokunma seçeneği: hücreye dokunulur, sonra yön düğmesine basılır. Sürükleme zorunlu değildir. */
function hucreSec(hucre) {
  if (o.yonKipi && o.secili.x === hucre.x && o.secili.y === hucre.y) return vazgec()
  o.secili = hucre
  o.yonKipi = true
  o.onizleme = null
  o.gosterge = null
  ses.sec()
  duyur(M.yonSecin(hucre.x + 1, hucre.y + 1))
  arayuzGuncelle()
}

function yonBas(yon) {
  girisOldu()
  const hamle = hamleKur(o.secili, yon)
  if (!onizle(o.durum, hamle).gecerli) {
    sahne.retGoster(YONLER.indexOf(yon), Number(hamle.slice(1, -1)) - 1, simdi())
    ses.ret()
    duyur(M.ret)
    return iste()
  }
  if (kayit.ayar.tekBasis || (o.onizleme && o.onizleme.hamle === hamle)) return void hamleYap(hamle)
  onizlemeAc(hamle, 'dugme')
}
for (const dugme of yonDugmeleri) dugme.addEventListener('click', () => yonBas(dugme.dataset.yon))
el.yonVazgec.addEventListener('click', () => {
  vazgec()
  el.tahta.focus({ preventScroll: true })
})

// ---------- Klavye ----------
const OKLAR = { ArrowRight: '>', ArrowLeft: '<', ArrowDown: 'v', ArrowUp: '^' }
const ADIM = { '>': [1, 0], '<': [-1, 0], v: [0, 1], '^': [0, -1] }
function hucreIcerigi(x, y) {
  const v = o.durum.hucre[y * o.durum.w + x]
  return v === BOS ? M.hucre.bos : v === ORTAK ? M.hucre.ortak : v === KAZIK ? M.hucre.kazik : M.hucre.tas(v)
}
el.tahta.addEventListener('keydown', (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return
  const yon = OKLAR[olay.key]
  if (yon) {
    olay.preventDefault()
    girisOldu()
    if (o.yonKipi) return yonBas(yon)
    const x = Math.max(0, Math.min(o.durum.w - 1, o.secili.x + ADIM[yon][0]))
    const y = Math.max(0, Math.min(o.durum.h - 1, o.secili.y + ADIM[yon][1]))
    o.secili = { x, y }
    el.canli.textContent = M.imlec(x + 1, y + 1, hucreIcerigi(x, y))
    return iste()
  }
  if (olay.key === ' ' || olay.key === 'Enter') {
    olay.preventDefault()
    if (o.bitti || olay.repeat) return
    girisOldu()
    if (o.yonKipi && o.onizleme) return void hamleYap(o.onizleme.hamle)
    if (o.yonKipi) return
    o.yonKipi = true
    duyur(M.yonSecin(o.secili.x + 1, o.secili.y + 1))
    return arayuzGuncelle()
  }
  if (olay.key === 'Escape' && o.yonKipi) {
    olay.preventDefault()
    return vazgec()
  }
  // Tek harfli kısayollar yalnız odak tahtadayken çalışır (WCAG 2.1.4). Düğmede ya da sayfada yanlış tuş turu bozmaz.
  if (olay.repeat) return
  const tus = olay.key.toLocaleLowerCase('tr')
  if (tus === 'z') geriAl()
  else if (tus === 'r') bastanAl()
  else if (tus === 'p') menuyuAc()
  else if (tus === 'i' || tus === 'ı') hamleGoster()
})
el.tahta.addEventListener('focus', iste)
el.tahta.addEventListener('blur', iste)
klavyeDinle(iste)

document.addEventListener('keydown', (olay) => {
  // Basılı tutulan tuş yeni açılan sonuç düğmesini tetiklemesin.
  if (olay.repeat && el.sonuc.contains(olay.target)) return olay.preventDefault()
  if (olay.ctrlKey || olay.metaKey || olay.altKey || olay.repeat || acikPencere()) return
  if (olay.key === 'Escape' && o.yonKipi && olay.target !== el.tahta) {
    vazgec()
    el.tahta.focus({ preventScroll: true })
  }
})

// ---------- Düğmeler ----------
el.geriAl.addEventListener('click', () => !kapali(el.geriAl) && geriAl())
el.yeniden.addEventListener('click', bastanAl)
el.bitir.addEventListener('click', () => {
  const d = burayaKadar(o.durum)
  if (!d) return
  o.durum = d
  o.erken = true
  bitir(sonucHesapla(d))
})
el.ipucu.addEventListener('click', hamleGoster)
el.sonucBirincil.addEventListener('click', () => sonrakiAdim().is())
el.sonucTekrar.addEventListener('click', bastanAl)
el.sonucGeri.addEventListener('click', geriAl)
el.sonucGec.addEventListener('click', bolumuGec)

// ---------- Pencereler ----------
let sonrakiOdak = null
function pencereAc(pencere) {
  if (pencere.open) return
  girisOldu()
  const donus = document.activeElement
  pencere.showModal()
  pencere.scrollTop = 0
  // Oyun duraklar: pencerenin arkasında çizim dönmez.
  cizimiDurdur()
  pencere.addEventListener('close', () => {
    // Odak açan öğeye döner. Öğe gizlendiyse tahtaya geçer.
    const hedef = sonrakiOdak || (donus && donus.isConnected && donus.getClientRects().length ? donus : el.tahta)
    sonrakiOdak = null
    if (!acikPencere()) hedef.focus({ preventScroll: true })
    ogreticiKur()
    iste()
  }, { once: true })
}
const odaklanabilenler = (pencere) => [...pencere.querySelectorAll('button')].filter((e) => e.getClientRects().length)
for (const pencere of [el.menu, el.bolumler]) {
  pencere.addEventListener('click', (olay) => {
    if (olay.target === pencere) pencere.close()
  })
  // Odak pencerenin içinde döner. Pencerenin kendisi ve sayfa gövdesi odak durağı olmaz:
  // o duraklarda gösterge çizilemez, bu yüzden odak oraya hiç gitmez.
  pencere.addEventListener('keydown', (olay) => {
    if (olay.key !== 'Tab') return
    const liste = odaklanabilenler(pencere)
    if (!liste.length) return
    const ilk = liste[0]
    const son = liste.at(-1)
    const simdiki = document.activeElement
    const icinde = liste.includes(simdiki)
    if (olay.shiftKey && (simdiki === ilk || !icinde)) {
      olay.preventDefault()
      son.focus()
    } else if (!olay.shiftKey && (simdiki === son || !icinde)) {
      olay.preventDefault()
      ilk.focus()
    }
  })
  pencere.addEventListener('focusin', (olay) => {
    if (olay.target === pencere) odaklanabilenler(pencere)[0]?.focus()
  })
}

const ANAHTARLAR = { ayarSes: 'ses', ayarTitresim: 'titresim', ayarGeriAl: 'sinirsizGeriAl', ayarOnizleme: 'kaymaOnizleme', ayarTekBasis: 'tekBasis' }
function ayarlariUygula() {
  for (const [id, ad] of Object.entries(ANAHTARLAR)) al(id).setAttribute('aria-checked', String(kayit.ayar[ad]))
  al('ayarHareket').setAttribute('aria-checked', String(kayit.ayar.hareket === 'az'))
  el.titresimNot.textContent = titresimDestegi() ? M.titresimVar : M.titresimYok
  sesAyarla(kayit.ayar.ses)
  titresimAyarla(kayit.ayar.titresim)
  arayuzGuncelle()
}
for (const [id, ad] of Object.entries(ANAHTARLAR)) {
  al(id).addEventListener('click', () => {
    kayit.ayar[ad] = !kayit.ayar[ad]
    depo.yaz(kayit)
    ayarlariUygula()
    if (ad === 'ses' && kayit.ayar.ses) {
      uyandir()
      ses.sec()
    }
    if (ad === 'titresim' && kayit.ayar.titresim) titret(T.titresim.grup)
  })
}
al('ayarHareket').addEventListener('click', () => {
  kayit.ayar.hareket = kayit.ayar.hareket === 'az' ? 'sistem' : 'az'
  depo.yaz(kayit)
  if (hareketAz()) sahne.bitir()
  ayarlariUygula()
})
azSorgusu.addEventListener('change', arayuzGuncelle)

function menuyuAc() {
  pencereAc(el.menu)
}
el.menuAc.addEventListener('click', menuyuAc)
el.menuKapat.addEventListener('click', () => el.menu.close())
el.menuBolumler.addEventListener('click', () => {
  el.menu.close()
  bolumleriAc()
})
el.menuGunluk.addEventListener('click', () => {
  sonrakiOdak = el.tahta
  el.menu.close()
  gunluguAc()
})

function centikIzi(n) {
  const kutu = document.createElement('span')
  kutu.className = 'bolum-centik'
  kutu.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < CENTIK_SAYISI; i++) {
    const c = document.createElement('span')
    c.className = 'centik'
    c.toggleAttribute('data-dolu', i < n)
    kutu.append(c)
  }
  return kutu
}
function bolumleriAc() {
  const acik = kayit.ilerleme.acik
  let toplam = 0
  let perde = 0
  let izgara = null
  el.bolumListe.textContent = ''
  for (const b of bilgiler) {
    if (b.perde !== perde) {
      perde = b.perde
      const baslik = document.createElement('h3')
      baslik.className = 'perde-baslik'
      baslik.textContent = M.perde(b.perde, b.perdeAdi)
      izgara = document.createElement('div')
      izgara.className = 'perde-izgara'
      el.bolumListe.append(baslik, izgara)
    }
    const centik = kayit.ilerleme.bolum[b.no]?.centik || 0
    toplam += centik
    const dugme = document.createElement('button')
    dugme.type = 'button'
    dugme.className = 'bolum-dugme'
    dugme.dataset.bolum = String(b.no)
    const kilitli = b.no > acik
    dugme.setAttribute('aria-label', kilitli ? M.bolumler.kilitli(b.no) : M.bolumler.ad(b.no, centik))
    if (kilitli) dugme.setAttribute('aria-disabled', 'true')
    if (o.tur === 'bolum' && bolumNo() === b.no) dugme.setAttribute('aria-current', 'true')
    const yazi = document.createElement('span')
    yazi.className = 'dugme-metin'
    yazi.textContent = String(b.no)
    dugme.append(yazi, centikIzi(centik))
    izgara.append(dugme)
  }
  el.bolumToplam.textContent = M.bolumler.toplam(toplam, BOLUM_SAYISI * CENTIK_SAYISI)
  const tarih = bugun()
  const g = kayit.gunluk[tarih]
  el.gunlukAd.textContent = M.bolumler.gunluk(tarihYaz(tarih))
  el.gunlukNot.textContent = g ? M.bolumler.gunlukSonuc(g.centik, g.puan) : M.bolumler.gunlukYeni
  el.bolumNot.textContent = ''
  pencereAc(el.bolumler)
}
el.bolumAc.addEventListener('click', bolumleriAc)
el.bolumlerKapat.addEventListener('click', () => el.bolumler.close())
el.bolumListe.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('[data-bolum]')
  if (!dugme) return
  const no = Number(dugme.dataset.bolum)
  if (kapali(dugme)) {
    el.bolumNot.textContent = M.bolumler.kilitNotu(no, kayit.ilerleme.acik)
    return
  }
  sonrakiOdak = el.tahta
  el.bolumler.close()
  bolumuAc(no)
})
el.gunlukAc.addEventListener('click', () => {
  sonrakiOdak = el.tahta
  el.bolumler.close()
  gunluguAc()
})

// ---------- Boyut, sekme, kayıt ----------
new ResizeObserver(boyutla).observe(el.tahta)
addEventListener('resize', boyutla)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Sekme gizlenince çizim ve ses durur. Hareket bitmiş sayılır, durum zaten kayıtlıdır.
    cizimiDurdur()
    sahne.bitir()
    sesDuraklat(true)
    depo.yaz(kayit)
  } else {
    sesDuraklat(false)
    iste()
  }
})
addEventListener('pagehide', () => depo.yaz(kayit))

// ---------- Başlangıç: ilk ekran doğrudan oyundur ----------
function basla() {
  const d = kayit.devam
  try {
    if (d && (d.tur === 'bolum' || d.kimlik === bugun())) return ac(d.tur, d.kimlik, d)
  } catch {
    kayit.devam = null
  }
  bolumuAc(kayit.ilerleme.acik)
}
basla()
ayarlariUygula()
if (document.fonts && document.fonts.ready) document.fonts.ready.then(boyutla)

// ---------- Test kancası: yalnız ?test=1 ile ----------
if (TEST) {
  window.__OYUN__ = {
    durum() {
      const s = sonucHesapla(o.durum)
      const y = sahne.yerlesim()
      const k = el.tuval.getBoundingClientRect()
      return {
        tur: o.tur, kimlik: o.kimlik, satirlar: tahtaYaz(o.durum), w: o.durum.w, h: o.durum.h,
        fiske: o.durum.fiske, kalan: s.kalan, izin: o.durum.izin, usta: o.durum.usta, hamleler: o.hamleler.slice(), geriAlKalan: o.geriAlKalan,
        sonuc: s.durum, centik: s.centik, puan: s.puan, secili: { ...o.secili }, yonKipi: o.yonKipi, onizleme: o.onizleme ? o.onizleme.hamle : null,
        gosterge: o.gosterge ? o.gosterge.hamle : null, ekran: o.bitti ? 'sonuc' : 'oyun', imlecGorunur: imlecGorunur(), sonucInik: el.sonuc.hasAttribute('data-inik'),
        canli: kare !== 0 && sahne.sayac.hareket, parcacik: sahne.sayac.parcacik, sarsinti: sahne.sayac.sarsinti, hareketAz: hareketAz(),
        hucrePx: y.hucre, dpr: y.dpr, kutu: { x: k.left + y.x, y: k.top + y.y, w: y.w, h: y.h },
        kayit: JSON.parse(JSON.stringify(kayit)),
      }
    },
    bolumAc: (no) => ac('bolum', no),
    ozelAc: (durum) => ac('ozel', durum),
    hamle: (h) => hamleYap(h),
    gecerli: () => gecerliHamleler(o.durum),
    cozum: () => bolumBilgisi(bolumNo()).cozum.slice(),
    hucreMerkez(x, y) {
      const k = el.tuval.getBoundingClientRect()
      const m = sahne.hucreMerkez(x, y)
      return { x: k.left + m.x, y: k.top + m.y }
    },
  }
}
