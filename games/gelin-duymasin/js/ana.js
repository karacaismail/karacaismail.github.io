// Gelin Duymasın: girdi, zincir gösterimi ve kayıt. Kural kural/ klasöründedir.
import './klavye.js'
import { EN, BOS, GELIN } from '../kural/fisilti.mjs'
import { SALONLAR, AD } from '../kural/salonlar.mjs'
import {
  oyunKur, cevir, cevirmeEngeli, fisilda, geriAl, yenidenDene,
  kalanHak, sonZincir, disaAktar, iceAktar, EN_COK_CEVIRME
} from '../kural/oyun.mjs'
import { salonuKur, hucreCiz, ZARF, TUR_ADI, YON_ADI } from './cizim.js'
import { sesMotoru } from './ses.js'
import { sayi } from './tokenlar.js'

const ANAHTAR = 'gelin-duymasin-v1'
// Süre ve eşik css/tokenlar.css içinde durur. Burada yalnız adı yazılır, değer oradan okunur.
const TOKEN = {
  adim: '--sure-zincir-adim', // zincirde kişi başına süre
  donma: '--sure-donma', // gelin duyunca kısa donma
  cift: '--sure-cift-dokunma', // çift dokunma aralığı
  koruma: '--sure-kip-koruma', // düğme değişince aynı yerdeki basışın yutulduğu süre
  esik: '--surukleme-esigi' // sürükleme eşiği
}
const token = ad => sayi(TOKEN[ad])
const IPUCU = 'Bir davetli seçin.'
const azHareket = matchMedia('(prefers-reduced-motion: reduce)')
const NEDEN = {
  'fisilti-bitti': 'Önce geri alın.',
  'sir-kupu': 'Sır küpü çevrilmez.',
  'hak-yok': 'Çevirme hakkınız bitti.',
  secim: 'Önce bir davetli seçin.'
}

const $ = id => document.getElementById(id)
const kok = $('uygulama'), salonEl = $('salon'), durumEl = $('durum'), canliEl = $('canli')
const haklarEl = $('haklar'), listeEl = $('zincir-listesi')
const btn = { fisilda: $('btn-fisilda'), cevir: $('btn-cevir'), geri: $('btn-geri'), yeniden: $('btn-yeniden'), sonraki: $('btn-sonraki'), ses: $('btn-ses') }

let salonNo = 0
let oyun = null
let secili = -1
let hucreler = []
let aci = []
let mesaj = ''
let gorunen = 0 // zincirde gösterilen adım sayısı
let sucluGorunur = false
let oynuyor = false
let oynatma = 0
let zamanlayici = 0
let surukleme = null
let sonDokunma = null
let tanisti = false // oyuncu en az bir kez davetli seçti
let sonKip = ''
let sonBasis = null // alt düğmeleri değiştiren son basış: düğme, an, yer
let yenidenOnce = null // Yeniden düğmesinin sildiği plan. Geri al onu geri getirir.
const ses = sesMotoru(true)

const salon = () => SALONLAR[salonNo]
const kisiMi = i => oyun.tur[i] !== undefined && oyun.tur[i] !== BOS && oyun.tur[i] !== GELIN
const toplamAdim = z => z.adimlar.length + (z.gelinDuydu ? 1 : 0)
const sekmeHedefi = () => (secili >= 0 ? secili : oyun.tur.findIndex((_, i) => kisiMi(i)))

function duyur(metin) {
  canliEl.textContent = ''
  canliEl.textContent = metin
}

function kaydet() {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify({ surum: 1, salon: salonNo, oyun: disaAktar(oyun), onceki: yenidenOnce && disaAktar(yenidenOnce), secili, ses: ses.ayar.acik, tanisti }))
  } catch {}
}

function yukle() {
  try {
    const v = JSON.parse(localStorage.getItem(ANAHTAR))
    if (!v || v.surum !== 1) return
    ses.ayar.acik = v.ses !== false
    tanisti = v.tanisti === true
    if (!Number.isInteger(v.salon) || !SALONLAR[v.salon]) return
    salonNo = v.salon
    oyun = iceAktar(salon(), v.oyun)
    if (oyun && Number.isInteger(v.secili) && kisiMi(v.secili)) { secili = v.secili; tanisti = true }
    // Silinen plan yalnız salon hâlâ ilk halindeyse geri getirilebilir.
    if (oyun && v.onceki && oyun.fisilti === null && !oyun.gecmis.length) yenidenOnce = iceAktar(salon(), v.onceki)
  } catch {}
}

function durumMetni(z) {
  if (mesaj) return mesaj
  // Hareket azaltma açıkken nefes hareketi yoktur. İlk adım ipucu yazıyla verilir.
  if (!z && secili < 0) return !tanisti && azHareket.matches ? IPUCU : ''
  if (!z) return [AD[secili], TUR_ADI[oyun.tur[secili]]].filter(Boolean).join(', ')
  if (z.gelinDuydu && gorunen > z.adimlar.length) return sucluGorunur ? `Suçlu: ${AD[z.suclu]}. En iyisi ${salon().enIyi}.` : 'Gelin duydu.'
  const n = Math.min(gorunen, z.adimlar.length)
  return oynuyor ? `${n} kişi duydu.` : `${n} kişi duydu. En iyisi ${salon().enIyi}.`
}

function dugmeAyarla(d, { gizli = false, engelli = false }) {
  d.hidden = gizli
  d.setAttribute('aria-disabled', engelli ? 'true' : 'false')
}

// Ekranı durumdan baştan çizer. Değer, seçim ve ARIA animasyonu beklemez.
function ciz() {
  const z = sonZincir(oyun)
  const plan = !z
  const adimlar = z ? z.adimlar.slice(0, gorunen) : []
  const gelinGorunur = !!z && z.gelinDuydu && gorunen > z.adimlar.length
  const duyan = new Set(adimlar.map(a => a.kim))
  const anlat = new Map()
  const anlatEkle = (kim, yon) => anlat.set(kim, [...(anlat.get(kim) || []), (yon - oyun.yon[kim] + 4) % 4])
  for (const a of adimlar) if (a.kimden >= 0) anlatEkle(a.kimden, a.yon)
  if (gelinGorunur) anlatEkle(z.suclu, z.sucluYon)
  const hedef = sekmeHedefi()

  hucreler.forEach((e, i) => {
    if (!e) return
    if (oyun.tur[i] === GELIN) return hucreCiz(e, i, { tur: GELIN, duydu: gelinGorunur })
    if (!(surukleme?.basladi && surukleme.i === i)) aci[i] += ((oyun.yon[i] * 90 - aci[i]) % 360 + 540) % 360 - 180
    hucreCiz(e, i, {
      tur: oyun.tur[i], yon: oyun.yon[i], aci: aci[i], secili: i === secili, sekme: i === hedef,
      cevrildi: oyun.yon[i] !== oyun.ilkYon[i], duydu: duyan.has(i),
      suclu: gelinGorunur && sucluGorunur && z.suclu === i, anlat: anlat.get(i) || []
    })
  })

  kok.dataset.durum = plan ? 'plan' : oynuyor ? 'zincir' : 'bitti'
  kok.toggleAttribute('data-ipucu', plan && secili < 0 && !tanisti)
  sonKip = plan ? 'plan' : 'sonuc'
  $('salon-adi').textContent = salon().ad
  const kalan = kalanHak(oyun)
  haklarEl.setAttribute('aria-label', `Kalan çevirme hakkı: ${kalan}`)
  ;[...haklarEl.children].forEach((e, n) => e.classList.toggle('harcandi', n >= kalan))
  durumEl.textContent = durumMetni(z)

  const odakli = document.activeElement
  dugmeAyarla(btn.fisilda, { gizli: !plan, engelli: secili < 0 })
  dugmeAyarla(btn.cevir, { gizli: !plan, engelli: secili < 0 || !!cevirmeEngeli(oyun, secili) })
  dugmeAyarla(btn.geri, { engelli: plan && !oyun.gecmis.length && !yenidenOnce })
  dugmeAyarla(btn.yeniden, { gizli: plan })
  dugmeAyarla(btn.sonraki, { gizli: plan })
  const son = salonNo === SALONLAR.length - 1
  btn.sonraki.firstElementChild.textContent = son ? 'Baştan' : 'Sonraki'
  btn.sonraki.setAttribute('aria-label', son ? 'Baştan başla' : 'Sonraki salon')
  // Kayıpta vurgu yeniden denemeye, başarıda sonraki salona gider. Zincir sürerken sonuç belli edilmez.
  btn.yeniden.classList.toggle('dugme-birincil', gelinGorunur)
  btn.sonraki.classList.toggle('dugme-birincil', !!z && !oynuyor && !z.gelinDuydu)
  btn.ses.firstElementChild.textContent = ses.ayar.acik ? 'Ses: açık' : 'Ses: kapalı'
  btn.ses.setAttribute('aria-checked', ses.ayar.acik ? 'true' : 'false')
  // Odaktaki düğme gizlendiyse odak yeri değişmeyen Geri al düğmesine geçer. Plan kipinde salona döner.
  if (odakli && odakli.hidden) (plan ? hucreler[hedef] : btn.geri)?.focus({ preventScroll: true })

  listeEl.textContent = ''
  if (z) {
    const satir = metin => { const li = document.createElement('li'); li.textContent = metin; listeEl.append(li) }
    z.adimlar.forEach(a => satir(a.kimden < 0 ? `${AD[a.kim]}. Siz fısıldadınız.` : `${AD[a.kim]} duydu. Anlatan: ${AD[a.kimden]}.`))
    if (z.gelinDuydu) satir(`Gelin duydu. Anlatan: ${AD[z.suclu]}.`)
  }
}

function salonAc() {
  durdur()
  hucreler = salonuKur(salonEl, oyun.tur)
  aci = oyun.yon.map(y => y * 90)
  const z = sonZincir(oyun)
  gorunen = z ? toplamAdim(z) : 0
  sucluGorunur = !!z
  mesaj = ''
  ciz()
}

function durdur() {
  oynatma++
  clearTimeout(zamanlayici)
  oynuyor = false
}

// Zinciri kişi başına adım süresiyle gösterir. Sonuç baştan bellidir, burada yalnız anlatılır.
function oynat() {
  const z = sonZincir(oyun), toplam = toplamAdim(z), jeton = ++oynatma
  gorunen = 0
  sucluGorunur = false
  oynuyor = true
  const bekle = (is, ms) => { zamanlayici = setTimeout(() => jeton === oynatma && is(), ms) }
  const bitir = () => {
    oynuyor = false
    sucluGorunur = true
    mesaj = ''
    ciz()
    if (!z.gelinDuydu) ses.bitti()
    duyur((z.gelinDuydu ? 'Gelin duydu. ' : '') + durumMetni(z))
  }
  const ilerle = () => {
    gorunen++
    if (gorunen <= z.adimlar.length) ses.nota(gorunen - 1)
    else ses.gelin()
    ciz()
    if (gorunen < toplam) bekle(ilerle, token('adim'))
    else bekle(bitir, token(z.gelinDuydu ? 'donma' : 'adim'))
  }
  ilerle()
}

function sarsil(e) {
  if (!e) return
  e.classList.remove('sarsil')
  void e.getBoundingClientRect()
  e.classList.add('sarsil')
}
// Sarsma süresi yalnız CSS'tedir. Hareket bitince sınıf kalkar.
kok.addEventListener('animationend', e => {
  if (e.animationName === 'sarsma') e.target.closest('.sarsil')?.classList.remove('sarsil')
})

function reddet(neden, i = -1) {
  mesaj = NEDEN[neden] || ''
  if (!mesaj) return
  ses.ret()
  sarsil(neden === 'hak-yok' ? haklarEl : hucreler[i])
  duyur(mesaj)
  ciz()
}

function sec(i) {
  if (!kisiMi(i)) return
  const degisti = i !== secili
  secili = i
  tanisti = true
  mesaj = ''
  if (degisti) { ses.tik(); kaydet() }
  ciz()
}

function cevirUygula(i, yeniYon) {
  const r = cevir(oyun, i, yeniYon)
  if (!r.tamam) {
    if (NEDEN[r.neden]) reddet(r.neden, i)
    else ciz()
    return
  }
  oyun = r.oyun
  yenidenOnce = null
  mesaj = ''
  ses.cevir()
  kaydet()
  ciz()
  duyur(`${AD[i]}, ${YON_ADI[yeniYon]}. Kalan hak: ${kalanHak(oyun)}.`)
}

function fisildaUygula(i) {
  const r = fisilda(oyun, i)
  if (!r.tamam) return
  oyun = r.oyun
  yenidenOnce = null
  secili = i
  mesaj = ''
  sonDokunma = null
  kaydet()
  oynat()
}

// Oyunu verilen duruma getirir. Fısıltı varsa sonuç bekletmeden tam görünür.
function durumaGec(yeni, duyuru, silinen = null) {
  durdur()
  oyun = yeni
  yenidenOnce = silinen
  const z = sonZincir(oyun)
  gorunen = z ? toplamAdim(z) : 0
  sucluGorunur = !!z
  mesaj = ''
  kaydet()
  ciz()
  duyur(duyuru)
}

// Düğmeler
const engelliMi = d => d.getAttribute('aria-disabled') === 'true'

// Alt düğmelerin üç yuvası sabittir. Kip değişince iki yuvada başka eylem görünür.
// Değişimi başlatan basışın hemen ardından aynı yere gelen basış o eski düğmeye aittir ve yutulur.
// Başka yerdeki düğme bekletilmez.
const icinde = (k, e) => e.clientX >= k.left && e.clientX <= k.right && e.clientY >= k.top && e.clientY <= k.bottom
const altDugme = (d, is) => d.addEventListener('click', e => {
  const b = sonBasis, klavye = e.detail === 0
  if (b && b.d !== d && performance.now() - b.an < token('koruma') && (klavye ? b.klavye : icinde(b.kutu, e))) return
  const kutu = d.getBoundingClientRect(), kipOnce = sonKip
  is()
  sonBasis = sonKip === kipOnce ? null : { d, kutu, klavye, an: performance.now() }
})
// Basılı tutulan Enter ya da Boşluk, odağın taşındığı yeni düğmeyi çalıştırmaz.
$('dugmeler').addEventListener('keydown', e => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
})

altDugme(btn.fisilda, () => (secili < 0 ? reddet('secim') : fisildaUygula(secili)))
altDugme(btn.cevir, () => {
  if (secili < 0) return reddet('secim')
  cevirUygula(secili, (oyun.yon[secili] + 1) % 4)
})
altDugme(btn.geri, () => {
  if (engelliMi(btn.geri)) return
  if (yenidenOnce) durumaGec(yenidenOnce, 'Eski plan geri geldi.')
  else durumaGec(geriAl(oyun), 'Geri alındı.')
})
// Yeniden planı silmez, saklar. Geri al düğmesi onu geri getirir.
altDugme(btn.yeniden, () => durumaGec(yenidenDene(oyun), 'Salon ilk haline döndü. Geri al eski planı getirir.', oyun))
altDugme(btn.sonraki, () => {
  salonNo = (salonNo + 1) % SALONLAR.length
  oyun = oyunKur(salon())
  yenidenOnce = null
  secili = -1
  salonAc()
  kaydet()
  duyur(`${salon().ad} salonu.`)
})
btn.ses.addEventListener('click', () => {
  ses.ayar.acik = !ses.ayar.acik
  kaydet()
  ciz()
  ses.tik()
})

// Klavye: oklar seçer, Boşluk çevirir, Enter fısıldar.
const OK_YONU = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }

function yondeki(i, d) {
  const x0 = i % EN, y0 = Math.floor(i / EN)
  let en = -1, enPuan = Infinity
  oyun.tur.forEach((_, j) => {
    if (j === i || !kisiMi(j)) return
    const dx = j % EN - x0, dy = Math.floor(j / EN) - y0
    const ileri = [-dy, dx, dy, -dx][d], yan = Math.abs(d % 2 ? dy : dx)
    if (ileri <= 0) return
    const puan = yan === 0 ? ileri : 100 + yan * 10 + ileri
    if (puan < enPuan) { enPuan = puan; en = j }
  })
  return en
}

salonEl.addEventListener('keydown', e => {
  const b = e.target.closest('.davetli')
  if (!b || e.altKey || e.ctrlKey || e.metaKey) return
  const i = Number(b.dataset.i)
  if (e.key in OK_YONU) {
    e.preventDefault()
    const j = yondeki(i, OK_YONU[e.key])
    if (j < 0) return
    sec(j)
    hucreler[j].focus({ preventScroll: true })
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    if (e.repeat) return
    sec(i)
    // Sonuç kipinde hamle yok sayılmaz. Oyuncu ne yapacağını görür.
    if (oyun.fisilti !== null) return reddet('fisilti-bitti', i)
    if (e.key === 'Enter') fisildaUygula(i)
    else cevirUygula(i, (oyun.yon[i] + (e.shiftKey ? 3 : 1)) % 4)
  }
})

// Klavye kipinde odak seçimi de taşır.
salonEl.addEventListener('focusin', e => {
  const b = e.target.closest('.davetli')
  if (b && 'klavye' in document.documentElement.dataset && Number(b.dataset.i) !== secili) sec(Number(b.dataset.i))
})

// Yardımcı teknoloji tıklaması seçer. İşaretçi dokunuşu aşağıda işlenir.
salonEl.addEventListener('click', e => {
  const b = e.target.closest('.davetli')
  if (b && e.detail === 0) sec(Number(b.dataset.i))
})

// İşaretçi: dokunma seçer, çift dokunma fısıldar, sürükleme çevirir.
const isaretAcisi = (e, b) => {
  const r = b.getBoundingClientRect()
  return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI
}

salonEl.addEventListener('pointerdown', e => {
  const b = e.target.closest('.davetli')
  if (!b || !e.isPrimary || e.button > 0) return
  const i = Number(b.dataset.i)
  // Sayfa kayıyorsa parmağın dikey hareketi kaydırmadır. O zaman çevirme yatay sürüklemeyle başlar.
  const kayar = e.pointerType === 'touch' && document.documentElement.hasAttribute('data-kayar')
  surukleme = { i, b, kimlik: e.pointerId, x: e.clientX, y: e.clientY, basladi: false, engel: '', kayar, kaydi: false }
  try { b.setPointerCapture(e.pointerId) } catch {}
  sec(i)
})

salonEl.addEventListener('pointermove', e => {
  const s = surukleme
  if (!s || e.pointerId !== s.kimlik) return
  if (!s.basladi) {
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.hypot(dx, dy) < token('esik')) return
    s.kaydi = true
    if (s.kayar && Math.abs(dy) > Math.abs(dx)) return
    s.basladi = true
    sonDokunma = null
    s.engel = cevirmeEngeli(oyun, s.i)
    if (s.engel) return reddet(s.engel, s.i)
    s.b.classList.add('surukleniyor')
  }
  if (s.engel) return
  // Burun parmağı izler.
  aci[s.i] = isaretAcisi(e, s.b)
  s.b.style.setProperty('--aci', `${aci[s.i]}deg`)
})

function suruklemeBitir(e, iptal) {
  const s = surukleme
  if (!s || e.pointerId !== s.kimlik) return
  surukleme = null
  s.b.classList.remove('surukleniyor')
  if (s.basladi) {
    if (s.engel || iptal) return ciz()
    // Bırakınca en yakın dört yönden birine oturur.
    return cevirUygula(s.i, ((Math.round(aci[s.i] / 90) % 4) + 4) % 4)
  }
  // Eşiği aşan ama çevirmeyen hareket kaydırmadır, dokunma sayılmaz.
  if (iptal || s.kaydi) return
  const simdi = performance.now()
  if (sonDokunma && sonDokunma.i === s.i && simdi - sonDokunma.an < token('cift')) {
    sonDokunma = null
    if (oyun.fisilti === null) fisildaUygula(s.i)
    else reddet('fisilti-bitti', s.i)
  } else {
    sonDokunma = { i: s.i, an: simdi }
  }
}

salonEl.addEventListener('pointerup', e => suruklemeBitir(e, false))
salonEl.addEventListener('pointercancel', e => suruklemeBitir(e, true))
salonEl.addEventListener('contextmenu', e => e.target.closest('.davetli') && e.preventDefault())

// Sayfa ekrana sığmıyorsa (büyük yazı, alçak ekran) kaydırma kipi açılır. Cihaz adına bakılmaz.
function kayarGuncelle() {
  const se = document.scrollingElement
  document.documentElement.toggleAttribute('data-kayar', se.scrollHeight > se.clientHeight + 1)
}
new ResizeObserver(kayarGuncelle).observe(kok)
addEventListener('resize', kayarGuncelle)
azHareket.addEventListener('change', () => ciz())

// Açılış: kayıt varsa kaldığı yerden devam eder.
haklarEl.innerHTML = ZARF.repeat(EN_COK_CEVIRME)
yukle()
if (!oyun) oyun = oyunKur(salon())
salonAc()
