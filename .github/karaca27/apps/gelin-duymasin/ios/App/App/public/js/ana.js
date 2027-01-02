// Gelin Duymasın: girdi, zincir gösterimi ve kayıt. Kural kural/ klasöründedir. Ekran metni diller/ klasöründedir.
// Geri tuşu, arka plan, paylaşım ve dış bağlantı kabuk/platform.mjs üzerinden geçer.
import './klavye.js'
import { EN, BOS, GEVEZE, SIR_KUPU, GELIN } from '../kural/fisilti.mjs'
import { SALONLAR, AD } from '../kural/salonlar.mjs'
import {
  oyunKur, cevir, cevirmeEngeli, fisilda, geriAl, yenidenDene, planaDon,
  kalanHak, cevrilenler, sonZincir, EN_COK_CEVIRME
} from '../kural/oyun.mjs'
import { ESIKLER, YILDIZ_EN_COK, yildiz, sonrakiEsik, toplamYildiz } from '../kural/hedefler.mjs'
import { duranUclar, fisiltiOzeti } from '../kural/uclar.mjs'
import { ANAHTAR, YEDEK_ANAHTAR, kayitCoz, kayitKur, rekorIsle } from '../kural/kayit.mjs'
import { salonuKur, hucreCiz, yildizlar, yonAdi, ZARF } from './cizim.js'
import { sesMotoru } from './ses.js'
import { titresimMotoru } from './titresim.js'
import { panelKur } from './panel.js'
import { dil, m, salonAdi, sayfayiDoldur } from './metinler.js'
import { cikisKur } from './cikis.js'
import { dilSeciciKur } from '../kabuk/dil-secici.mjs'
import { platformKur } from '../kabuk/platform.mjs'
import { swKaydet } from '../kabuk/pwa-kayit.mjs'
import { sayi } from './tokenlar.js'

// Süre ve eşik css/tokenlar.css içinde durur. Burada yalnız adı yazılır, değer oradan okunur.
const TOKEN = {
  adim: '--sure-zincir-adim', // zincirde kişi başına süre
  enCok: '--sure-zincir-en-cok', // uzun zincirin toplam süre sınırı
  donma: '--sure-donma', // gelin duyunca kısa donma
  cift: '--sure-cift-dokunma', // çift dokunma aralığı
  koruma: '--sure-kip-koruma', // düğme değişince aynı yerdeki basışın yutulduğu süre
  esik: '--surukleme-esigi' // sürükleme eşiği
}
const token = ad => sayi(TOKEN[ad])
const BITIS_TITRESIMI = ['--titresim-bitis-0', '--titresim-bitis-1', '--titresim-bitis-2', '--titresim-bitis-3']
const NEDEN = { 'sir-kupu': 'retSirKupu', 'hak-yok': 'retHakYok', secim: 'retSecim' }
const UC_METNI = { 'sir-kupu': 'ucSirKupu', duvar: 'ucDuvar', bos: 'ucBos', duymus: 'ucDuymus' }
const UC_YERI = ['on', 'sag', '', 'sol'], YER_METNI = ['yerOn', 'yerSag', '', 'yerSol']
// İpuçları yalnız ilk üç salonda çıkar. Çevirme ipucu ikinci salonda başlar.
const IPUCU_SON_SALON = 2, CEVIR_IPUCU_SALONU = 1

const $ = id => document.getElementById(id)
const kok = $('uygulama'), salonAlan = $('salon-alan'), salonEl = $('salon'), durumEl = $('durum'), canliEl = $('canli')
const hedefYildizEl = $('hedef-yildiz'), hedefMetinEl = $('hedef-metin')
const haklarEl = $('haklar'), listeEl = $('zincir-listesi'), ucListeEl = $('uc-listesi')
const btn = { fisilda: $('btn-fisilda'), cevir: $('btn-cevir'), geri: $('btn-geri'), yeniden: $('btn-yeniden'), sonraki: $('btn-sonraki'), salonlar: $('btn-salonlar') }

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
let atlandi = false // bu dokunuş zinciri geçti, başka iş yapmaz
let tanisti = false // oyuncu en az bir kez davetli seçti
let sonKip = ''
let sonBasis = null // alt düğmeleri değiştiren son basış: düğme, an, yer
let yenidenOnce = null // Yeniden düğmesinin sildiği plan. Geri al onu geri getirir.
let rekor = SALONLAR.map(() => null) // salon başına en iyi sonuç: { kisi, cevirme }
let deneme = SALONLAR.map(() => null) // salon başına son deneme. Gelin duyduysa -1.
let planlar = SALONLAR.map(() => null) // öbür salonlarda bırakılan planlar
let ipucu = { fisilda: false, cevir: false } // oyuncunun bir kez yaptığı işler
let oncekiSonuc = null // bu fısıltıdan önceki deneme. Yalnız yeni sonuçta gösterilir.
let yeniRekor = '' // bu fısıltı rekor kırdıysa türü
let bitis = -1 // bitiş kademesi: yeni sonuçta yıldız sayısı, yoksa -1
let hedefAnahtari = ''
let hucreIzi = [] // hücre başına son çizilen durum
let sonListeIzi = ''
let sonUcIzi = ''
const ses = sesMotoru(true)
const titresim = titresimMotoru(true)
// His: ses ve titreşim birlikte verilir. Her biri kendi anahtarıyla kapanır.
const his = {
  tik: () => ses.tik(),
  cevir: () => { ses.cevir(); titresim.titret('--titresim-cevir') },
  ret: () => { ses.ret(); titresim.titret('--titresim-ret') },
  nota: n => ses.nota(n),
  gelin: () => { ses.gelin(); titresim.titret('--titresim-gelin') },
  bitis: y => { ses.bitis(y); titresim.titret(BITIS_TITRESIMI[y]) }
}

const salon = () => SALONLAR[salonNo]
const kisiMi = i => oyun.tur[i] !== undefined && oyun.tur[i] !== BOS && oyun.tur[i] !== GELIN
const toplamAdim = z => z.adimlar.length + (z.gelinDuydu ? 1 : 0)
const sekmeHedefi = () => (secili >= 0 ? secili : oyun.tur.findIndex((_, i) => kisiMi(i)))
const sonSalonMu = () => salonNo === SALONLAR.length - 1

function duyur(metin) {
  canliEl.textContent = ''
  canliEl.textContent = metin
}

// Depolama doluysa ya da kapalıysa oyun sürer, yalnız kayıt yazılmaz.
function kaydet() {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(kayitKur({
      salonNo, oyun, yenidenOnce, secili, ses: ses.ayar.acik, titresim: titresim.ayar.acik, tanisti, rekor, deneme, planlar, ipucu
    })))
  } catch {}
}

let kayitBekliyor = false
function bekleyeniKaydet() {
  if (!kayitBekliyor) return
  kayitBekliyor = false
  kaydet()
}

function yukle() {
  let ham = null
  try { ham = localStorage.getItem(ANAHTAR) } catch {}
  const k = kayitCoz(ham, SALONLAR)
  // Okunamayan ya da tanınmayan kayıt silinmeden önce yedeğe alınır.
  if (k.durum === 'bozuk' || k.durum === 'yabanci') { try { localStorage.setItem(YEDEK_ANAHTAR, ham) } catch {} }
  salonNo = k.salonNo
  oyun = k.oyun
  yenidenOnce = k.yenidenOnce
  secili = k.secili
  tanisti = k.tanisti
  ses.ayar.acik = k.ses
  titresim.ayar.acik = k.titresim
  rekor = k.rekor
  deneme = k.deneme
  planlar = k.planlar
  ipucu = k.ipucu
}

// Plan kipinde ikinci satır: salonun rekoru ve bir sonraki hedef.
function rekorSatiri() {
  const r = rekor[salonNo]
  if (!r) return { yildiz: 0, etiketli: true, metin: m('ilkYildiz', { n: ESIKLER[salonNo][0] }) }
  const e = sonrakiEsik(salonNo, r.kisi)
  return { yildiz: yildiz(salonNo, r.kisi), etiketli: true, metin: e ? `${m('rekor', { n: r.kisi })} ${m('sonrakiYildiz', { n: e })}` : m('rekorCevirme', { n: r.kisi, c: r.cevirme }) }
}

// İlk üç salonda, oyuncu işi bir kez yapana kadar çıkan ipucu. Yoksa boş metin.
function ipucuMetni() {
  if (salonNo > IPUCU_SON_SALON) return ''
  if (!ipucu.fisilda) return secili >= 0 ? m('ipucuFisilda') : ''
  if (!ipucu.cevir && salonNo >= CEVIR_IPUCU_SALONU) return m('ipucuCevir')
  return ''
}

// İki satır: durum (ne oldu) ve hedef (yıldız, rekor, ipucu). hedef.yildiz null ise yıldız çizilmez.
function satirlar(z) {
  const duz = metin => ({ yildiz: null, etiketli: false, metin })
  if (!z) {
    const ipucuYaDaRekor = () => { const i = ipucuMetni(); return i ? duz(i) : rekorSatiri() }
    if (secili < 0) return { durum: mesaj || m(tanisti ? 'davetliSecin' : 'amac'), hedef: tanisti ? ipucuYaDaRekor() : duz(m('davetliSecin')) }
    const t = oyun.tur[secili]
    return { durum: mesaj || AD[secili], hedef: t === GEVEZE ? duz(m('kuralGeveze')) : t === SIR_KUPU ? duz(m('kuralSirKupu')) : ipucuYaDaRekor() }
  }
  const n = Math.min(gorunen, z.adimlar.length), gelinGorunur = z.gelinDuydu && gorunen > z.adimlar.length
  // Zincir sürerken sonuç belli edilmez.
  if (oynuyor || (gelinGorunur && !sucluGorunur)) return { durum: mesaj || (gelinGorunur ? m('gelinDuydu') : m('kisiDuydu', { n })), hedef: duz('') }
  const r = rekor[salonNo]
  const rekorParcasi = yeniRekor === 'kisi' ? m('yeniRekor') : yeniRekor === 'cevirme' ? m('dahaAzCevirme') : r && yeniRekor !== 'ilk' ? m('rekor', { n: r.kisi }) : ''
  const oncekiParcasi = oncekiSonuc > 0 && yeniRekor !== 'cevirme' ? m('onceki', { n: oncekiSonuc }) : ''
  if (z.gelinDuydu) {
    const hedefParcasi = r ? m('rekor', { n: r.kisi }) : m('ilkYildiz', { n: ESIKLER[salonNo][0] })
    return { durum: mesaj || m('suclu', { ad: AD[z.suclu] }), hedef: { yildiz: 0, etiketli: false, metin: `${m('yildizYok')} ${hedefParcasi}` } }
  }
  const y = yildiz(salonNo, z.sonuc), e = sonrakiEsik(salonNo, z.sonuc)
  const hedefParcasi = e ? m(y ? 'sonrakiYildiz' : 'ilkYildiz', { n: e }) : m('enIyiSonuc')
  return {
    durum: mesaj || `${m('kisiDuydu', { n: z.sonuc })} ${hedefParcasi}`,
    hedef: { yildiz: y, etiketli: false, metin: [y ? m('yildizSayisi', { n: y }) : m('yildizYok'), rekorParcasi, oncekiParcasi].filter(Boolean).join(' ') }
  }
}

// Yalnız değişen metin ve öznitelik yazılır. Böylece zincirin her adımı sayfayı baştan ölçtürmez.
const yaz = (e, metin) => { if (e.textContent !== metin) e.textContent = metin }
const oznitelik = (e, ad, deger) => { if (e.getAttribute(ad) !== deger) e.setAttribute(ad, deger) }

function dugmeAyarla(d, { gizli = false, engelli = false }) {
  if (d.hidden !== gizli) d.hidden = gizli
  oznitelik(d, 'aria-disabled', engelli ? 'true' : 'false')
}

// Ekranı durumdan baştan çizer. Değer, seçim ve ARIA animasyonu beklemez.
function ciz() {
  const z = sonZincir(oyun)
  const plan = !z
  const adimlar = z ? z.adimlar.slice(0, gorunen) : []
  const gelinGorunur = !!z && z.gelinDuydu && gorunen > z.adimlar.length
  const sonucTamam = !!z && !oynuyor
  const duyan = new Set(adimlar.map(a => a.kim))
  const anlat = new Map()
  const anlatEkle = (kim, yon) => anlat.set(kim, [...(anlat.get(kim) || []), (yon - oyun.yon[kim] + 4) % 4])
  for (const a of adimlar) if (a.kimden >= 0) anlatEkle(a.kimden, a.yon)
  if (gelinGorunur) anlatEkle(z.suclu, z.sucluYon)
  // Haberin durduğu uçlar yalnız zincir bitince görünür.
  const uclar = sonucTamam ? duranUclar(oyun, z) : [], ucHarita = new Map()
  for (const u of uclar) {
    const g = ucHarita.get(u.kim) || {}
    if (u.neden === 'sir-kupu') g.dur = true
    else g[UC_YERI[u.goreli]] = u.neden
    ucHarita.set(u.kim, g)
  }
  const hedef = sekmeHedefi()

  // Yalnız durumu değişen hücre yeniden yazılır. Zincirin her adımında bir iki hücre değişir.
  hucreler.forEach((e, i) => {
    if (!e) return
    const gelin = oyun.tur[i] === GELIN
    if (!gelin && !(surukleme?.basladi && surukleme.i === i)) aci[i] += ((oyun.yon[i] * 90 - aci[i]) % 360 + 540) % 360 - 180
    const g = gelin ? { tur: GELIN, duydu: gelinGorunur } : {
      tur: oyun.tur[i], yon: oyun.yon[i], aci: aci[i], secili: i === secili, sekme: i === hedef,
      cevrildi: oyun.yon[i] !== oyun.ilkYon[i], duydu: duyan.has(i),
      suclu: gelinGorunur && sucluGorunur && z.suclu === i, anlat: anlat.get(i) || [], uc: ucHarita.get(i)
    }
    const iz = JSON.stringify(g)
    if (hucreIzi[i] === iz) return
    hucreIzi[i] = iz
    hucreCiz(e, i, g)
  })

  kok.dataset.durum = plan ? 'plan' : oynuyor ? 'zincir' : 'bitti'
  kok.toggleAttribute('data-ipucu', plan && secili < 0 && !tanisti)
  if (sonucTamam && bitis >= 0) kok.dataset.bitis = bitis
  else delete kok.dataset.bitis
  sonKip = plan ? 'plan' : 'sonuc'
  yaz($('salon-adi'), salonAdi(salonNo))
  oznitelik(btn.salonlar, 'aria-label', m('salonDugmesi', { ad: salonAdi(salonNo) }))
  const kalan = kalanHak(oyun)
  oznitelik(haklarEl, 'aria-label', m('hakEtiketi', { n: kalan }))
  ;[...haklarEl.children].forEach((e, n) => e.classList.toggle('harcandi', n >= kalan))
  const s = satirlar(z)
  yaz(durumEl, s.durum)
  // Yıldızlar yalnız değişince yeniden çizilir. Böylece bitiş hareketi yarıda kesilmez.
  const anahtar = `${s.hedef.yildiz}|${s.hedef.etiketli}`
  if (anahtar !== hedefAnahtari) {
    hedefAnahtari = anahtar
    hedefYildizEl.innerHTML = s.hedef.yildiz === null ? '' : yildizlar(s.hedef.yildiz, YILDIZ_EN_COK)
    hedefYildizEl.hidden = s.hedef.yildiz === null
    // Metin yıldız sayısını söylüyorsa şekil süs sayılır. Söylemiyorsa şekle ad verilir.
    if (s.hedef.etiketli) { hedefYildizEl.setAttribute('role', 'img'); hedefYildizEl.setAttribute('aria-label', m('yildizEtiketi', { n: s.hedef.yildiz })); hedefYildizEl.removeAttribute('aria-hidden') }
    else { hedefYildizEl.removeAttribute('role'); hedefYildizEl.removeAttribute('aria-label'); hedefYildizEl.setAttribute('aria-hidden', 'true') }
  }
  yaz(hedefMetinEl, s.hedef.metin)

  const odakli = document.activeElement
  dugmeAyarla(btn.fisilda, { gizli: !plan, engelli: secili < 0 })
  dugmeAyarla(btn.cevir, { gizli: !plan, engelli: secili < 0 || !!cevirmeEngeli(oyun, secili) })
  dugmeAyarla(btn.geri, { engelli: plan && !oyun.gecmis.length && !yenidenOnce })
  dugmeAyarla(btn.yeniden, { gizli: plan })
  dugmeAyarla(btn.sonraki, { gizli: plan })
  const son = sonSalonMu()
  yaz(btn.sonraki.firstElementChild, m(son ? 'ozet' : 'sonraki'))
  oznitelik(btn.sonraki, 'aria-label', m(son ? 'ozetEtiketi' : 'sonrakiEtiketi'))
  if (son) btn.sonraki.setAttribute('aria-haspopup', 'dialog')
  else btn.sonraki.removeAttribute('aria-haspopup')
  // Yıldız kazanılınca vurgu ilerlemeye, kazanılmayınca yeniden denemeye gider. Zincir sürerken sonuç belli edilmez.
  const kazandi = sonucTamam && !z.gelinDuydu && yildiz(salonNo, z.sonuc) > 0
  btn.yeniden.classList.toggle('dugme-birincil', sonucTamam && !kazandi)
  btn.sonraki.classList.toggle('dugme-birincil', kazandi)
  // Odaktaki düğme gizlendiyse odak yeri değişmeyen Geri al düğmesine geçer. Plan kipinde salona döner.
  if (odakli && odakli.hidden) (plan ? hucreler[hedef] : btn.geri)?.focus({ preventScroll: true })

  // Gizli listeler zincir değişince yazılır. Zincirin adımları listeyi yeniden kurmaz.
  const satir = (kap, metin) => { const li = document.createElement('li'); li.textContent = metin; kap.append(li) }
  const listeIzi = z ? `${salonNo}|${oyun.fisilti}|${oyun.yon.join('')}` : ''
  if (listeIzi !== sonListeIzi) {
    sonListeIzi = listeIzi
    listeEl.textContent = ''
    if (z) {
      z.adimlar.forEach(a => satir(listeEl, a.kimden < 0 ? m('listeSiz', { ad: AD[a.kim] }) : m('listeDuydu', { ad: AD[a.kim], kim: AD[a.kimden] })))
      if (z.gelinDuydu) satir(listeEl, m('listeGelin', { kim: AD[z.suclu] }))
    }
  }
  const ucIzi = uclar.length ? listeIzi : ''
  if (ucIzi !== sonUcIzi) {
    sonUcIzi = ucIzi
    ucListeEl.textContent = ''
    for (const u of uclar) satir(ucListeEl, m(UC_METNI[u.neden], { ad: AD[u.kim], yer: m(YER_METNI[u.goreli]) }))
  }
}

function salonAc() {
  durdur()
  hucreler = salonuKur(salonEl, oyun.tur)
  hucreIzi = []
  aci = oyun.yon.map(y => y * 90)
  const z = sonZincir(oyun)
  gorunen = z ? toplamAdim(z) : 0
  sucluGorunur = !!z
  mesaj = ''
  oncekiSonuc = null
  yeniRekor = ''
  bitis = -1
  ciz()
}

function durdur() {
  oynatma++
  clearTimeout(zamanlayici)
  oynuyor = false
}

// Zincir biter: sonuç, kademeli bitiş ve tek duyuru. sessiz: uygulama arka plandayken ses ve titreşim verilmez.
function sonucuGoster(sessiz = false) {
  const z = sonZincir(oyun)
  oynuyor = false
  gorunen = toplamAdim(z)
  sucluGorunur = true
  mesaj = ''
  bitis = z.gelinDuydu ? -1 : yildiz(salonNo, z.sonuc)
  window.KG?.finish(fisiltiOzeti(oyun, z, AD, cevrilenler(oyun), salon(), Math.max(0, bitis)))
  // Ses ve titreşim tokenları çizimden önce okunur. Sonra okunursa tarayıcı stili iki kez hesaplar.
  if (!z.gelinDuydu && !sessiz) his.bitis(bitis)
  ciz()
  const s = satirlar(z)
  duyur([z.gelinDuydu && m('gelinDuydu'), s.durum, s.hedef.metin].filter(Boolean).join(' '))
}

// Zinciri kişi başına adım süresiyle gösterir. Sonuç baştan bellidir, burada yalnız anlatılır.
// Uzun zincirde adım kısalır. Toplam süre --sure-zincir-en-cok değerini geçmez.
function oynat() {
  const z = sonZincir(oyun), toplam = toplamAdim(z), jeton = ++oynatma
  const adim = Math.min(token('adim'), token('enCok') / toplam)
  gorunen = 0
  sucluGorunur = false
  oynuyor = true
  const bekle = (is, ms) => { zamanlayici = setTimeout(() => jeton === oynatma && is(), ms) }
  const ilerle = () => {
    gorunen++
    if (gorunen <= z.adimlar.length) his.nota(gorunen - 1)
    else his.gelin()
    ciz()
    if (gorunen < toplam) bekle(ilerle, adim)
    else bekle(sonucuGoster, z.gelinDuydu ? token('donma') : adim)
  }
  ilerle()
}

// Oyuncu zinciri beklemek istemezse sonuç hemen görünür.
function zinciriGec() {
  if (!oynuyor) return false
  const z = sonZincir(oyun)
  durdur()
  if (z.gelinDuydu && gorunen <= z.adimlar.length) his.gelin()
  sonucuGoster()
  return true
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
  mesaj = m(NEDEN[neden])
  if (!mesaj) return
  his.ret()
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
  if (degisti) { his.tik(); kaydet() }
  ciz()
}

// Sonuç kipinde çevirme fısıltıyı kendiliğinden geri alır. Geri al önce çevirmeyi, sonra eski sonucu getirir.
function cevirUygula(i, yeniYon) {
  const r = cevir(planaDon(oyun), i, yeniYon)
  if (!r.tamam) {
    if (NEDEN[r.neden]) reddet(r.neden, i)
    else ciz()
    return
  }
  durdur()
  oyun = r.oyun
  yenidenOnce = null
  mesaj = ''
  oncekiSonuc = null
  yeniRekor = ''
  bitis = -1
  ipucu.cevir = true
  his.cevir()
  kaydet()
  ciz()
  duyur(m('cevrildi', { ad: AD[i], yon: yonAdi(yeniYon), n: kalanHak(oyun) }))
}

// Sonuç kipinde yeni fısıltı da eski sonucu geçmişe yazar. Rekor ve kayıt zinciri beklemez.
function fisildaUygula(i) {
  const r = fisilda(planaDon(oyun), i)
  if (!r.tamam) return
  window.KG?.begin('gelin-duymasin')
  durdur()
  oyun = r.oyun
  yenidenOnce = null
  secili = i
  tanisti = true
  mesaj = ''
  sonDokunma = null
  ipucu.fisilda = true
  const sonuc = r.zincir.sonuc, kayit = rekorIsle(rekor[salonNo], sonuc, cevrilenler(oyun).length)
  rekor[salonNo] = kayit.rekor
  yeniRekor = kayit.kirildi
  oncekiSonuc = deneme[salonNo]
  deneme[salonNo] = sonuc
  bitis = -1
  // Kayıt zincirin ilk karesinden hemen sonra yazılır. Sayfa o arada kapanırsa pagehide yazar.
  kayitBekliyor = true
  setTimeout(bekleyeniKaydet)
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
  oncekiSonuc = null
  yeniRekor = ''
  bitis = -1
  kaydet()
  ciz()
  duyur(duyuru)
}

// Salon değişir. Bırakılan salonun planı saklanır, gidilen salonun planı varsa geri gelir.
function salonaGec(no) {
  if (!SALONLAR[no]) return
  durdur()
  let planVar = false
  if (no !== salonNo) {
    planlar[salonNo] = oyun
    salonNo = no
    const p = planlar[no]
    planlar[no] = null
    planVar = !!p && cevrilenler(p).length > 0
    // Saklanan planın çevirmeleri gelir. Eski sonuç gelmez, oyuncu yeniden fısıldar.
    oyun = p ? { ...p, fisilti: null } : oyunKur(salon())
    yenidenOnce = null
    secili = -1
  }
  salonAc()
  kaydet()
  duyur(m(planVar ? 'salonPlanDuruyor' : 'salonAcildi', { ad: salonAdi(salonNo) }))
}

// Platform köprüsü: uygulama paketinde yerel eklentiler, tarayıcıda yedekleri çalışır.
const platform = platformKur()

const panel = panelKur({
  rekor: () => rekor,
  salonNo: () => salonNo,
  sesAcik: () => ses.ayar.acik,
  titresimAcik: () => titresim.ayar.acik,
  // Panel rekoru gösterir. Zincir sürüyorsa önce sonuç görünür.
  acilmadan: () => { zinciriGec() },
  salonSec: no => salonaGec(no),
  sesDegistir: () => { ses.ayar.acik = !ses.ayar.acik; kaydet(); his.tik() },
  titresimDegistir: () => { titresim.ayar.acik = !titresim.ayar.acik; kaydet(); titresim.titret('--titresim-cevir') },
  // Paylaşılan metin yalnız toplam yıldızı söyler. Adres ve kişisel bilgi taşımaz.
  paylas: () => platform.paylas({ baslik: m('oyun.ad'), metin: m('paylasMetni', { n: toplamYildiz(rekor), t: SALONLAR.length * YILDIZ_EN_COK }) })
})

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

btn.salonlar.addEventListener('click', () => panel.ac('salon', btn.salonlar))
altDugme(btn.fisilda, () => (secili < 0 ? reddet('secim') : fisildaUygula(secili)))
altDugme(btn.cevir, () => {
  if (secili < 0) return reddet('secim')
  cevirUygula(secili, (oyun.yon[secili] + 1) % 4)
})
altDugme(btn.geri, () => {
  if (engelliMi(btn.geri)) return
  if (yenidenOnce) durumaGec(yenidenOnce, m('eskiPlanGeldi'))
  else durumaGec(geriAl(oyun), m('geriAlindi'))
})
// Yeniden planı silmez, saklar. Geri al düğmesi onu geri getirir.
altDugme(btn.yeniden, () => durumaGec(yenidenDene(oyun), m('ilkHaleDondu'), oyun))
// Son salonda bu düğme özeti açar: toplam yıldız ve eksik yıldızlı ilk salon.
altDugme(btn.sonraki, () => (sonSalonMu() ? panel.ac('ozet', btn.sonraki) : salonaGec(salonNo + 1)))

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
  // Zincir oynarken Enter ya da Boşluk sonucu hemen gösterir.
  if (oynuyor && (e.key === ' ' || e.key === 'Enter')) {
    e.preventDefault()
    if (!e.repeat) zinciriGec()
    return
  }
  if (e.key in OK_YONU) {
    e.preventDefault()
    const j = yondeki(i, OK_YONU[e.key])
    if (j < 0) return
    sec(j)
    hucreler[j].focus({ preventScroll: true })
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    if (e.repeat) return
    // Sonuç kipinde de çalışır: eski fısıltı kendiliğinden geri alınır.
    // Fısıltı seçimi kendisi yapar. Böylece ekran bir kez çizilir.
    if (e.key === 'Enter') return fisildaUygula(i)
    sec(i)
    cevirUygula(i, (oyun.yon[i] + (e.shiftKey ? 3 : 1)) % 4)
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

// Zincir oynarken salona dokunmak sonucu hemen gösterir. O dokunuş başka iş yapmaz.
salonAlan.addEventListener('pointerdown', e => {
  atlandi = e.isPrimary && zinciriGec()
  if (atlandi) sonDokunma = null
}, true)

salonEl.addEventListener('pointerdown', e => {
  const b = e.target.closest('.davetli')
  if (!b || !e.isPrimary || e.button > 0 || atlandi) return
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
    s.engel = cevirmeEngeli(planaDon(oyun), s.i)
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
  hucreIzi[s.i] = ''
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
    fisildaUygula(s.i)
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

// Uygulama arka plana geçince zincir sessizce biter, ses durur ve kayıt yazılır.
// Sekme gizlenince, sayfa kapanınca ve uygulama duraklayınca çalışır.
platform.arkaPlanda(() => {
  if (oynuyor) { durdur(); sonucuGoster(true) }
  ses.sus()
  // Yalnız bekleyen değişikliği yaz. Başka sekmenin daha yeni planını ezme.
  bekleyeniKaydet()
})

// Çıkış onayı yalnız uygulama paketinde vardır. Tarayıcıda geri tuşu tarayıcınındır.
const cikis = cikisKur({ cik: () => { kaydet(); platform.cik() } })
const dilSecici = dilSeciciKur($('dil-yeri'), dil, { yon: 'yukari' })
// Geri tuşu sırası: son eklenen önce çalışır. Çıkış onayı, dil listesi, panel, zincir, en son çıkış sorusu.
platform.geriEkle(() => { if (!platform.yerel) return false; cikis.ac(); return true })
platform.geriEkle(() => zinciriGec())
platform.geriEkle(() => { if (!panel.acikMi()) return false; panel.kapat(); return true })
platform.geriEkle(() => { if (!dilSecici.acik) return false; dilSecici.kapat(); return true })
platform.geriEkle(() => cikis.kapat())

// Dil değişince bütün ekran yeni dilde baştan yazılır. Oyun durumu değişmez.
function sabitMetinleriYaz() {
  sayfayiDoldur()
  document.title = m('oyun.ad')
  guncellemeYaz()
}
function metinleriYaz() {
  sabitMetinleriYaz()
  mesaj = ''
  hucreIzi = []
  hedefAnahtari = ''
  sonListeIzi = null
  sonUcIzi = null
  ciz()
  panel.guncelle()
}

// Yeni sürüm oyunu yarıda kesmez. Oyuncu paneldeki düğmeyle yeniler.
let guncellemeUygula = null
function guncellemeYaz() {
  const d = $('btn-guncelle')
  d.hidden = !guncellemeUygula
  d.firstElementChild.textContent = `${m('kabuk.guncelleme.hazir')} ${m('kabuk.guncelleme.yenile')}`
}
$('btn-guncelle').addEventListener('click', () => { kaydet(); guncellemeUygula?.() })

// Gizlilik sayfası oyunun dilinde açılır.
$('baglanti-gizlilik').setAttribute('href', `gizlilik.html${location.search}`)
$('btn-paylas').hidden = !platform.paylasimVar
platform.disBaglantilariBagla()
platform.durumCubugu('acik')

// Açılış: kayıt varsa kaldığı yerden devam eder.
haklarEl.innerHTML = ZARF.repeat(EN_COK_CEVIRME)
yukle()
if (!oyun) oyun = oyunKur(salon())
sabitMetinleriYaz()
salonAc()
dil.dinle(metinleriYaz)
document.body.dataset.hazir = ''
swKaydet({ guncellemeHazir: uygula => { guncellemeUygula = uygula; guncellemeYaz() } })
