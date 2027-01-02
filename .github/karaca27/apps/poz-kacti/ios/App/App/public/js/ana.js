// Poz Kaçtı! oyun denetçisi. Kural kural.mjs içindedir ve burada yeniden yazılmaz.
// Zaman yalnız advance() ile ilerler. Kare hızı sonucu değiştirmez.
import { dil } from './dil.js'
import { dilSeciciKur } from '../kabuk/dil-secici.mjs'
import { platformKur } from '../kabuk/platform.mjs'
import { swKaydet } from '../kabuk/pwa-kayit.mjs'
import { KURAL_SURUMU, SABITLER, MARTI, SAHNELER, EK_SAHNELER, advance, yeniDurum, martiDurumu, gorunum, pencereler, jump } from '../kural/kural.mjs'
import { YILDIZ_EN_COK, kademe, tepeFarki } from '../kural/netlik.mjs'
import { ritimOlaylari } from '../kural/ritim.mjs'
import { ciz, yerlesimHesapla, cizimOlcusu, sabitKatmanSayisi } from './cizim.js'
import { duyuOlustur } from './ses.js'
import * as depo from './depo.js'
import { gonder as kartGonder, onizlemeCiz } from './kart.js'
import { M } from './metin.js'
import { izBaslat, izIlerle, izCekim, izBitis } from './ipucu.js'
import { klavyeModu } from './klavye.js'
import { sure, sayi, uzunluk, T } from './tokenlar.js'

const TUM = [...SAHNELER, ...EK_SAHNELER]
const $ = (id) => document.getElementById(id)
const simdi = () => performance.now()
// Süreler ve paylar css/tokenlar.css içindedir: --sure-karar-koruma, --sure-sonuc-gecikme, --alan-payi.
// Albüm boyu ve tuval ölçüleri js/tokenlar.js içindedir.
const ALBUM_BOYU = T.album.boy

const { veri: kayit, not: kayitNotu } = depo.okuAyrintili()
// Platform köprüsü: Capacitor içinde yerel titreşim, paylaşım ve geri tuşu. Tarayıcıda aynı kod yedekle çalışır.
const platform = platformKur({ titresimAcik: kayit.ayar.titresim })
const duyu = duyuOlustur(kayit.ayar, platform)
const azSorgu = matchMedia('(prefers-reduced-motion: reduce)')
const tuval = $('tuval')
const cx = tuval.getContext('2d')
const kok = $('oyun')

const S = {
  no: 0,
  sahne: TUM[0],
  faz: 'hazir', // hazir | suruyor | karar | bitti
  d: yeniDurum(),
  bonus: false,
  ana: null, // üç geçerli ana çekim
  puan: 0,
  basili: false,
  pid: null, // basılı tutan kaynak: 'p<id>', 'tus' ya da 'kilit'
  tus: null,
  son: 0,
  gizli: document.hidden,
  durak: false, // süren çekim duraklatıldı. Saat, oyuncu devam edene kadar akmaz.
  pencere: false,
  incele: null,
  flaslar: [],
  kacan: [],
  farklar: [],
  kartAcik: false,
  kartSayac: 0,
  kararKilit: false,
  kararSayac: 0,
  albumde: false, // süren çekim albüme yazıldı mı
  bekleyenOdak: false,
  adimdaCekim: false,
  kayitUyari: false,
  gonderiyor: false,
  iz: izBaslat(), // bırakma ipucu için: bu denemede oyuncu bıraktı mı, ne kadar bekledi
  ipucuAcik: false, // bırakma ipucu bu denemede görünüyor mu. Deneme boyunca değişmez.
  netlik: null, // bu üçlünün netliği ve kişisel en iyi: { netlik, yildiz, enIyi, enIyiYildiz, yeniEnIyi }
  hizliKilit: false, // "Yeniden çekin" kısa süre korumalıdır
  hizliSayac: 0,
  ertelenenNot: '', // çekim sürerken gösterilmeyen albüm iletisi. Sonuç ekranında çıkar.
  sonSoz: '', // son çekimin canlı bölge cümlesi
  ritim: [0, 0, 0, 0], // sütun başına ritim olayı sayısı
  kareSayisi: 0,
  yer: yerlesimHesapla(1, 1, 0, 0), // ilk ölçümden önceki yer tutucu
  dpr: 1,
}

const kimlik = () => S.sahne.kimlik
const tekirMi = () => kimlik() === 'tekir'
const adi = (i) => (i === 3 ? M.adlar[3] : tekirMi() ? M.meslekler[i] : M.adlar[i])
const oyunda = () => S.faz === 'hazir' || S.faz === 'suruyor'
const oynanir = () => oyunda() && !S.gizli && !S.pencere && S.incele === null
const sureSiniri = () => (S.bonus ? SABITLER.MARTI_SURE : SABITLER.SURE)
const yildizi = (i) => depo.yildizSayisi(kayit, TUM[i])
const ALBUM_TAVAN = ALBUM_BOYU * SABITLER.PUAN_MARTI

// --- Kayıt -----------------------------------------------------------------------
function kaydet() {
  kayit.sahne = kimlik()
  if (!depo.yaz(kayit) && !S.kayitUyari) {
    S.kayitUyari = true
    bildir(M.bildirim.kayitYok)
    duyur(M.bildirim.kayitYok)
  }
}

function duyur(metin) {
  $('canli').textContent = metin
}

// Bildirim panelin akışında, film şeridinin üstünde durur. Hiçbir öğeyi örtmez, kendine yer açar.
// Sonuçla aynı anda yazılır: düğmeler sonradan parmağın altından kaymaz. Oyuncu kapatabilir.
let bildirimEylemi = null
function bildir(metin, eylem = null) {
  const kutu = $('bildirim')
  bildirimEylemi = metin ? eylem : null
  $('bildirimEylem').hidden = !bildirimEylemi
  bildirimEylemi ? (kutu.dataset.eylem = '') : delete kutu.dataset.eylem
  const odakta = kutu.contains(document.activeElement)
  $('bildirimMetin').textContent = metin
  kutu.hidden = !metin
  if (metin) kutu.scrollIntoView({ block: 'nearest' })
  else if (odakta) birincilDugme().focus({ preventScroll: true })
  devamYaz()
}

// Kayan kutunun altında içerik kaldıysa işaretler. CSS kenara aşağı oku koyar.
function devamIsaretle(kap) {
  const kaldi = kap.scrollHeight - kap.clientHeight - kap.scrollTop > T.tuval.tasmaPayi
  if (kaldi) kap.dataset.devam = ''
  else delete kap.dataset.devam
}
const KAYANLAR = [$('panel'), ...document.querySelectorAll('.pencere-govde')]
function devamYaz() {
  // Panel kayıyorsa ana düğmeler üstte sabit durur. Panel kısaysa sabitlenmez: film şeridi altında kalmasın.
  const panel = $('panel')
  const pay = T.tuval.tasmaPayi
  const gereken = panel.querySelector('.sira-ana').offsetHeight + $('bildirim').offsetHeight + $('film').offsetHeight
  const sabit = panel.scrollHeight - panel.clientHeight > pay && panel.clientHeight >= gereken + uzunluk('--film-ok-en') + uzunluk('--b-5')
  if (sabit) panel.dataset.sabit = ''
  else delete panel.dataset.sabit
  // Bildirim kendine yer açarken sahne küçülmez. Sayfa bildirim ve satır arası kadar uzar.
  const kutu = $('bildirim')
  const acilan = kutu.hidden ? 0 : kutu.offsetHeight + uzunluk('--b-2')
  kok.style.setProperty('--bildirim-pay', `${acilan}px`)
  KAYANLAR.forEach(devamIsaretle)
}

// --- Albüm: her çekim bir kez girer, üç fotoğrafta kapanır ---------------------------
function albumEkle(puan) {
  const a = kayit.album
  if (a.kapandi || a.puanlar.length >= ALBUM_BOYU) {
    // Dolan albüm hangi yoldan gelirse gelsin önce rekorla karşılaştırılır. Sonra yeni albüm başlar.
    kesinlestir()
    a.puanlar = []
    a.sahneler = []
    a.kapandi = false
  }
  a.puanlar.push(puan)
  a.sahneler.push(kimlik())
}

function albumSon(puan) {
  const a = kayit.album
  if (a.puanlar.length) a.puanlar[a.puanlar.length - 1] = puan
}

// Çekim saat başladığı an albüme 0 puanla girer. Nasıl biterse bitsin bir kez sayılır.
// Yarıda bırakılan çekim 0 puan kalır.
function cekimBasladi() {
  // Yeni çekim başlarken eski ileti ekranda kalmaz.
  bildir('')
  if (S.bonus || S.albumde) return
  window.KG?.begin('poz-kacti')
  S.albumde = true
  albumEkle(SABITLER.PUAN_EKSIK)
  kaydet()
}

/**
 * Albüm dolduysa toplamı rekorla karşılaştırır ve iletisini döndürür. Dolmadıysa boş metin döner.
 * Karar beklenirken çağrılmaz. İletiyi göstermek çağıranın işidir.
 */
function kesinlestir() {
  const a = kayit.album
  if (a.puanlar.length < ALBUM_BOYU || a.kapandi) return ''
  const toplam = a.puanlar.reduce((x, y) => x + y, 0)
  const yeniRekor = toplam > kayit.rekor
  if (yeniRekor) kayit.rekor = toplam
  a.kapandi = true
  kayit.sonAlbum = { toplam, yeniRekor }
  // Tavandaki albüm yeni rekor vaat etmez: bundan yükseği yoktur.
  if (toplam >= ALBUM_TAVAN) return M.album.dolduTavan(toplam)
  if (yeniRekor) return M.album.dolduRekor(toplam)
  return kayit.rekor >= ALBUM_TAVAN ? M.album.dolduRekorTavan(toplam, kayit.rekor) : M.album.doldu(toplam, kayit.rekor)
}

// --- Oyun akışı ------------------------------------------------------------------
function basla(no, { acilis = false, bilerek = false } = {}) {
  // Yarıda kalan ana çekim albümde 0 puan kalır. Karar ya da yarım martı çekimi bırakılırsa puan olduğu gibi kalır.
  const birakildi = S.faz === 'suruyor' && !S.bonus && S.albumde
  bildir('')
  // Açılışta albüm ac() içinde ele alınır. Karar bekleyen albüm burada kapanmaz.
  const albumNotu = acilis ? '' : kesinlestir()
  // Yarıda kalan çekim albümü doldurduysa iletisi ertelenir. Hazır ekranında ve süren çekimde çıkmaz,
  // bir sonraki sonuç ekranında çıkar. Rekor ve albüm kaydı hemen güncellenir, yalnız ileti bekler.
  const ertele = birakildi && Boolean(albumNotu)
  if (ertele) S.ertelenenNot = albumNotu
  const hemen = ertele ? '' : albumNotu
  // "Baştan" bedelini üstünde yazar. Sahne değişince aynı bilgi ekranda da görünür.
  const okunan = [birakildi ? M.canli.birakildi : '', hemen].filter(Boolean).join(' ')
  const gorunen = [birakildi && !bilerek ? M.canli.birakildi : '', hemen].filter(Boolean).join(' ')
  S.albumde = false
  clearTimeout(S.kararSayac)
  S.kararKilit = false
  clearTimeout(S.hizliSayac)
  S.hizliKilit = false
  S.iz = izBaslat()
  S.netlik = null
  S.no = no
  S.sahne = TUM[no]
  S.faz = 'hazir'
  S.d = yeniDurum()
  S.bonus = false
  S.ana = null
  S.puan = 0
  S.basili = false
  S.pid = null
  S.durak = false
  S.incele = null
  S.flaslar = []
  S.kacan = []
  S.farklar = []
  kartKapat()
  kayit.sonuc = null
  ipucuKur()
  kaydet()
  arayuz()
  if (gorunen) bildir(gorunen)
  // Adım adım modunda görsel ipucu yoktur. Aynı bilgi burada okunur.
  const bekleNotu = kayit.ipucu.birakma === 'goster' && kayit.ayar.adim && !acilis ? M.ipucu.bekleCanli : ''
  const soz = [okunan, bekleNotu].filter(Boolean).join(' ')
  if (soz) duyur(soz)
}

// Bırakma ipucu hazır ekranında açılır ve deneme bitene kadar yerinde durur. Çekim sürerken kaybolmaz:
// düğmeler parmağın altında kaymaz. Adım adım modunda ve martı çekiminde görünmez.
function ipucuKur() {
  S.ipucuAcik = kayit.ipucu.birakma === 'goster' && !kayit.ayar.adim && !S.bonus && S.faz === 'hazir'
}

// Zaman yalnız buradan ilerler. Ritim ve ipucu izi aynı aralığı görür.
function zamanIlerlet(ms, go) {
  const once = S.d.t
  const cekilen = S.d.cekimler.length
  if (!S.bonus) S.iz = izIlerle(S.iz, ms, go)
  const yeni = advance(S.d, S.sahne, ms, go)
  // Sıçrayışın başladığı an kısa bir vuruş çalar. Sırası gelmemiş karakterler de duyulur.
  for (const o of ritimOlaylari(S.sahne, once, yeni.t, { bonus: S.bonus, cekilen })) {
    S.ritim[o.i]++
    duyu.ritim(o.i)
  }
  uygula(yeni)
}

// Duraklama: geri tuşu ve arka plan süren çekimi durdurur. Saat oyuncu devam edene kadar akmaz.
// Adım adım modunda zaman kendiliğinden akmaz, duraklama gerekmez.
function duraklat() {
  if (S.faz !== 'suruyor' || kayit.ayar.adim || S.durak) return false
  esitle(simdi())
  birak()
  if (S.faz !== 'suruyor') return false
  S.durak = true
  arayuz()
  duyur(M.durum.durakli)
  return true
}

function devamEt(an = simdi()) {
  if (!S.durak) return
  S.durak = false
  S.son = an
  arayuz()
}

function bas(kaynak, an = simdi()) {
  if (!oynanir() || S.pid !== null) return
  duyu.uyandir()
  devamEt(an)
  if (S.faz === 'hazir') {
    S.faz = 'suruyor'
    S.son = an
    cekimBasladi()
  } else if (!kayit.ayar.adim) esitle(an)
  if (S.faz !== 'suruyor') return
  if (kayit.ayar.adim) adimAt(true)
  else {
    S.pid = kaynak
    S.basili = true
    arayuz()
  }
}

function birak(kaynak) {
  if (S.pid === null || (kaynak !== undefined && kaynak !== S.pid)) return
  esitle(simdi())
  S.pid = null
  S.basili = false
  arayuz()
}

// Adım adım: her dokunuş 0,1 saniye. İlerlet çizgiyi taşır, Bekle yalnız zamanı geçirir.
function adimAt(ilerlet) {
  if (!oynanir() || !kayit.ayar.adim) return
  if (S.faz === 'hazir') {
    S.faz = 'suruyor'
    cekimBasladi()
  }
  S.adimdaCekim = false
  zamanIlerlet(SABITLER.ADIM, ilerlet)
  if (!S.adimdaCekim && S.faz === 'suruyor') {
    const parca = [M.canli.an(S.d.t)]
    if (S.bonus) parca.push(jump(S.sahne, 3, S.d.t) > 0 ? M.canli.havada(M.adlar[3]) : M.canli.yerde(M.adlar[3]))
    else {
      for (let i = S.d.cekimler.length; i < 3; i++) {
        const g = gorunum(S.sahne, i, S.d.t)
        parca.push(g.sahte ? M.canli.sivri(adi(i)) : g.gecerli ? M.canli.havada(adi(i)) : M.canli.yerde(adi(i)))
      }
    }
    const hedef = S.bonus ? SABITLER.MARTI_HEDEF : SABITLER.HEDEFLER[0] + S.d.cekimler.length * SABITLER.SUTUN_ARASI
    parca.push(M.canli.kalanAdim(Math.ceil((hedef - S.d.held) / SABITLER.ADIM)))
    duyur(parca.join(' '))
  }
  arayuz()
}

function esitle(an) {
  const dt = an - S.son
  S.son = an
  if (S.faz !== 'suruyor' || kayit.ayar.adim || S.gizli || S.pencere || S.durak || !(dt > 0)) return
  zamanIlerlet(dt, S.basili)
}

function uygula(yeni) {
  const eski = S.d
  if (yeni === eski) return
  S.sonSoz = ''
  S.d = yeni
  for (let i = eski.cekimler.length; i < yeni.cekimler.length; i++) cekimOldu(i, yeni.cekimler[i])
  if (yeni.faz !== 'suruyor') bitis()
  else if (yeni.cekimler.length !== eski.cekimler.length) arayuz()
}

function cekimOldu(i, q) {
  const an = simdi()
  S.flaslar = S.flaslar.filter((f) => an - f.bas < sure('flas-omur'))
  S.flaslar.push({ i, bas: an })
  S.adimdaCekim = true
  // Kademe: 0 kaçtı, 1 kıl payı, 2 net, 3 çok net. Ses, titreşim, etiket ve canlı bölge aynı kademeyi verir.
  const k = kademe(S.sahne, i, q.an)
  duyu.cekim(i, k)
  const tam = S.bonus ? 4 : 3
  const kac = S.d.cekimler.filter((c) => c.gecerli).length
  let soz
  if (q.gecerli) soz = tekirMi() && i < 3 ? M.canli.meslek(adi(i), M.kademe[k], kac, tam) : M.canli.yakalandi(adi(i), M.kademe[k], kac, tam)
  else if (i < 3 && gorunum(S.sahne, i, q.an).sahte) soz = M.canli.sahte(adi(i))
  else soz = tekirMi() && i < 3 ? M.canli.bos(adi(i)) : M.canli.kacti(adi(i))
  // Son çekimin cümlesi sonuç duyurusunun başına eklenir. Kademe sonuçla birlikte de okunur.
  S.sonSoz = soz
  duyur(soz)
  if (i < 3) {
    const sonra = izCekim(kayit.ipucu.birakma, S.iz, q.gecerli)
    kayit.ipucu.birakma = sonra.ipucu
    S.iz = sonra.iz
    // İlk kaçan poz: çekim artık üçlü olamaz. "Yeniden çekin" kısa korumayla açılır.
    if (!q.gecerli && !S.hizliKilit && S.d.cekimler.filter((c) => !c.gecerli).length === 1) hizliKoru()
  }
}

// Düğme parmağın tam bastığı anda belirir. Art arda dokunuş istemeden yeniden başlatmaz.
function hizliKoru() {
  clearTimeout(S.hizliSayac)
  S.hizliKilit = true
  S.hizliSayac = setTimeout(() => {
    S.hizliKilit = false
    arayuz()
  }, sure('karar-koruma'))
}

const kacanVar = () => S.faz === 'suruyor' && !S.bonus && S.d.cekimler.some((c) => !c.gecerli)

function hizliYeniden() {
  if (!kacanVar() || S.hizliKilit || kayit.ayar.adim) return
  basla(S.no, { bilerek: true })
}

// Sonuç ekranında bekleyen albüm iletisi varsa yeni iletiyle birlikte döner.
function notlariAl(ek) {
  const hepsi = [S.ertelenenNot, ek].filter(Boolean).join(' ')
  S.ertelenenNot = ''
  return hepsi
}

const netlikSozu = () => (S.netlik && S.netlik.netlik > 0 ? M.netlik.canli(S.netlik.yildiz, S.netlik.netlik, S.netlik.enIyi, S.netlik.yeniEnIyi) : '')

// Kaçan çekimin en yakın sıçrayışa uzaklığı. Şerit ve durum başlığı bunu gösterir.
function farkBul(i, an) {
  const sahte = i < 3 && gorunum(S.sahne, i, an).sahte
  let en = null
  for (const w of pencereler(S.sahne, i, -SABITLER.SURE, sureSiniri() + SABITLER.SURE)) {
    const erken = an <= w.bas
    const ms = Math.round(erken ? w.bas - an : an - w.son)
    if (ms >= 0 && (!en || ms < en.ms)) en = { ms, yon: erken ? 'erken' : 'gec', kenar: erken ? w.bas : w.son }
  }
  return en ? { i, an, sahte, ...en } : null
}

function kayipHesapla() {
  const c = S.d.cekimler
  const sutun = S.bonus ? [3] : [0, 1, 2]
  S.kacan = sutun.filter((i) => !c[i] || !c[i].gecerli)
  S.farklar = S.kacan.filter((i) => c[i]).map((i) => farkBul(i, c[i].an)).filter(Boolean)
}

function cekimOzeti() {
  const pozlar = S.bonus ? [0, 1, 2, 3] : [0, 1, 2]
  const steps = []
  const kadraj = []
  let zayif = null
  for (const i of pozlar) {
    if (i === 3) steps.push('Üç puanı riske atıp martıyı denediniz.')
    const c = S.d.cekimler[i]
    if (c?.gecerli) kadraj.push(adi(i))
    const tepe = c && tepeFarki(S.sahne, i, c.an)
    const fark = c && !tepe ? farkBul(i, c.an) : null
    const ms = tepe ? Math.round(tepe.ms) : fark ? (fark.yon === 'erken' ? -fark.ms : fark.ms) : null
    const an = !c ? 'Süre doldu' : ms === null ? 'Kaçtı' : ms === 0 && tepe ? 'Tepede'
      : `${tepe ? 'Tepeye' : 'Sıçrayışa'} göre ${Math.abs(ms)} ms ${ms < 0 ? 'erken' : 'geç'}`
    steps.push(`${adi(i)} · ${c ? Math.round(c.an) + ' ms · ' : ''}${an}${c && !c.gecerli ? ' · Kadraj dışında' : ''}`)
    const h = c?.yukseklik ?? 0
    if (!zayif || h < zayif.h) zayif = { i, h, ms }
  }
  if (!S.bonus && S.ana) steps.push('Üç puanı aldınız.')
  let art
  if (S.ana) {
    const tuval = document.createElement('canvas')
    onizlemeCiz(tuval, { sahne: S.sahne, cekimler: fotoCekimler() })
    art = tuval.toDataURL('image/jpeg', 1 / 2)
  }
  const skill = Math.round(100 * (S.netlik?.netlik ?? 0))
  const tip = zayif.ms === null ? 'Süre dolmadan çizgiyi bir sonraki sütuna taşıyın.'
    : !zayif.ms ? 'Pozları korumak için aynı çekim ritmini tekrarlayın.'
    : `${adi(zayif.i)} için çizgiyi biraz daha ${zayif.ms < 0 ? 'geç' : 'erken'} geçirin.`
  window.KG.finish({
    slug: 'poz-kacti', scene: kimlik(), context: S.sahne.ad, score: S.puan, unit: 'puan', win: !!S.ana,
    skill, steps, tip, art,
    metrics: { 'Üçlü netliği': `%${skill}`, 'Kadraj': kadraj.join(', ') || 'Boş', 'Yıldız': S.netlik?.yildiz ?? 0,
      'Martı': S.bonus ? S.d.cekimler[3]?.gecerli ? 'Yakalandı' : 'Kaçtı' : 'Denenmedi' }
  })
}

function sonucYaz() {
  if (window.KG && S.faz === 'bitti') cekimOzeti()
  kayit.sonuc = { sahne: kimlik(), ana: (S.ana ?? S.d.cekimler).slice(0, 3), marti: S.bonus ? S.d.cekimler[3] ?? null : null, puan: S.puan, bonus: S.bonus, karar: S.faz === 'karar' }
}

// Karar düğmeleri kısa süre kapalı görünür. Art arda dokunuş istenmeyen karar vermez.
function kararKoru() {
  clearTimeout(S.kararSayac)
  S.kararKilit = true
  S.kararSayac = setTimeout(() => {
    S.kararKilit = false
    arayuz()
  }, sure('karar-koruma'))
}

function bitis() {
  S.basili = false
  S.pid = null
  S.durak = false
  const d = S.d
  let ek = ''
  clearTimeout(S.hizliSayac)
  S.hizliKilit = false
  if (!S.bonus) {
    kayit.cekimSayisi++
    kayit.ipucu.birakma = izBitis(kayit.ipucu.birakma, S.iz, d.faz === 'karar')
    if (d.faz === 'karar') {
      S.faz = 'karar'
      S.puan = SABITLER.PUAN_UCLU
      S.ana = d.cekimler.slice(0, 3)
      kararKoru()
      albumSon(S.puan)
      kayit.cozulen[kimlik()] = true
      // Netlik üçlüyle birlikte kesinleşir. Martı kararı yıldızı değiştirmez. En iyi yalnız yükselir.
      S.netlik = depo.enIyiGuncelle(kayit, S.sahne, S.ana)
      kayit.sonFoto = { sahne: kimlik(), cekimler: S.ana, puan: S.puan }
      duyu.tam()
      sonucYaz()
      kaydet()
      arayuz()
      duyur([S.sonSoz, M.canli.karar, M.canli.martiYolu].filter(Boolean).join(' '))
      return
    }
    S.faz = 'bitti'
    S.puan = SABITLER.PUAN_EKSIK
    albumSon(S.puan)
    kayipHesapla()
    ek = kesinlestir()
  } else {
    S.faz = 'bitti'
    S.puan = d.puan
    albumSon(S.puan)
    if (S.puan === SABITLER.PUAN_MARTI) {
      kayit.sonFoto = { sahne: kimlik(), cekimler: d.cekimler.slice(0, 4), puan: S.puan }
      duyu.tam()
      ek = kesinlestir()
      kartAc(0)
    } else {
      // Martı kaçtı: üçlü fotoğraf oyuncuda kalır. Sahne önce bir saniye görünür.
      kayipHesapla()
      ek = kesinlestir()
      kartAc(sure('sonuc-gecikme'))
    }
  }
  ek = notlariAl(ek)
  sonucYaz()
  kaydet()
  arayuz()
  if (ek) bildir(ek)
  duyur([S.bonus ? S.sonSoz : '', M.canli.sonuc(durumMetni(), S.puan), netlikSozu(), ek].filter(Boolean).join(' '))
}

function ucPuaniAl() {
  if (S.faz !== 'karar' || S.kararKilit) return
  S.faz = 'bitti'
  const ek = notlariAl(kesinlestir())
  sonucYaz()
  kaydet()
  kartAc(0)
  arayuz()
  if (ek) bildir(ek)
  duyur([M.canli.sonuc(M.durum.tam, S.puan), netlikSozu(), ek].filter(Boolean).join(' '))
}

function martiDene() {
  if (S.faz !== 'karar' || S.kararKilit) return
  // Karar verildi: üç puan riske girer. Sayfa kapanırsa çekim 1 puan sayılır.
  S.bonus = true
  S.d = martiDurumu(S.ana)
  S.faz = 'hazir'
  S.puan = SABITLER.PUAN_MARTI_KACTI
  albumSon(S.puan)
  sonucYaz()
  ipucuKur()
  kaydet()
  duyu.dene()
  arayuz()
  duyur(M.canli.martiYolu)
}

function fotoCekimler() {
  const c = S.d.cekimler
  if (S.bonus && c[3] && c[3].gecerli) return c.slice(0, 4)
  return (S.ana ?? c).slice(0, 3)
}

function kartAc(gecikme) {
  clearTimeout(S.kartSayac)
  const ac = () => {
    if (S.faz !== 'bitti') return
    const cekimler = fotoCekimler()
    S.kartAcik = true
    $('kart').hidden = false
    kartYaz()
    onizlemeCiz($('kartTuval'), { sahne: S.sahne, cekimler })
    duyu.baski()
  }
  if (gecikme > 0) S.kartSayac = setTimeout(ac, gecikme)
  else ac()
}

// Kartın yazıları. Dil değişince yeniden yazılır.
function kartYaz() {
  $('kartYazi').textContent = M.kart.altYazi(M.sahneAd(kimlik()))
  $('kartTuval').setAttribute('aria-label', M.kart.alt(M.sahneAd(kimlik()), fotoCekimler().length === 4))
}

function kartKapat() {
  clearTimeout(S.kartSayac)
  S.kartAcik = false
  $('kart').hidden = true
}

function inceleDegistir() {
  if (S.faz !== 'bitti') return
  if (S.incele !== null) S.incele = null
  else {
    const c = S.d.cekimler
    const ilkKacan = S.bonus ? c[3] : c.slice(0, 3).find((q) => !q.gecerli)
    const secili = ilkKacan ?? (S.bonus ? { an: MARTI.p } : c[c.length - 1] ?? { an: 0 })
    // Kaydırıcının adımı index.html içindeki step değeridir.
    const adim = Number($('kaydirici').step) || 1
    S.incele = Math.round(secili.an / adim) * adim
    $('kaydirici').max = String(sureSiniri())
    $('kaydirici').value = String(S.incele)
  }
  arayuz()
  if (S.incele !== null) duyur(inceleMetni())
}

function inceleMetni() {
  const t = S.incele
  const parca = [M.canli.an(t, 2)]
  if (S.bonus) parca.push(jump(S.sahne, 3, t) > 0 ? M.canli.havada(M.adlar[3]) : M.canli.yerde(M.adlar[3]))
  else {
    for (let i = 0; i < 3; i++) {
      const g = gorunum(S.sahne, i, t)
      parca.push(g.sahte ? M.canli.sivri(adi(i)) : g.gecerli ? M.canli.havada(adi(i)) : M.canli.yerde(adi(i)))
    }
  }
  return parca.join(' ')
}

// --- Metinler ----------------------------------------------------------------------
function sonucMetni() {
  if (S.bonus) {
    if (S.puan === SABITLER.PUAN_MARTI) return M.durum.martiTam
    const f = S.farklar.find((x) => x.i === 3)
    if (!f) return M.durum.martiSure
    return f.yon === 'erken' ? M.durum.martiErken(f.ms) : M.durum.martiGec(f.ms)
  }
  if (S.puan === SABITLER.PUAN_UCLU) return M.durum.tam
  const f = S.farklar[0]
  if (!f) return M.durum.sureDoldu
  if (f.sahte) return M.durum.sahte(adi(f.i))
  return f.yon === 'erken' ? M.durum.erken(adi(f.i), f.ms) : M.durum.gec(adi(f.i), f.ms)
}

function durumMetni() {
  if (S.incele !== null) return M.durum.inceleme(S.incele)
  if (S.faz === 'hazir') return S.bonus ? M.durum.martiHazir : M.hazir(kimlik())
  if (S.faz === 'suruyor' && S.durak) return M.durum.durakli
  if (S.faz === 'suruyor') return kayit.ayar.adim ? M.durum.adim : S.basili ? M.durum.ilerliyor : M.durum.durdu
  if (S.faz === 'karar') return tekirMi() ? M.durum.ucluTekir : M.durum.uclu
  return sonucMetni()
}

// --- Arayüz ------------------------------------------------------------------------
function yaz(el, metin) {
  if (el.textContent !== metin) el.textContent = metin
}

function seritCiz() {
  const kap = $('seritSatirlar')
  kap.textContent = ''
  const sure = sureSiniri()
  const yuzde = (ms) => (Math.max(0, Math.min(sure, ms)) / sure) * 100 + '%'
  const acik = S.faz === 'bitti'
  for (const i of S.bonus ? [3] : [0, 1, 2]) {
    const satir = document.createElement('div')
    satir.className = 'serit-satir'
    if (S.bonus) satir.dataset.tek = ''
    const no = document.createElement('span')
    no.className = 'serit-no'
    no.textContent = S.bonus ? M.adlar[3][0] : String(i + 1)
    no.setAttribute('aria-hidden', 'true')
    const iz = document.createElement('div')
    iz.className = 'serit-iz'
    if (acik) {
      for (const sahte of [true, false]) {
        for (const w of pencereler(S.sahne, i, 0, sure, { sahte })) {
          const p = document.createElement('span')
          p.className = 'serit-pencere'
          if (sahte) p.dataset.sahte = ''
          p.style.left = yuzde(w.bas)
          p.style.width = ((Math.min(sure, w.son) - Math.max(0, w.bas)) / sure) * 100 + '%'
          iz.appendChild(p)
          // Tepe işareti: pencerenin en net anı. Yalnız geçerli pencerede ve süre içindeyse çizilir.
          if (!sahte && w.tepe >= 0 && w.tepe <= sure) {
            const tepe = document.createElement('span')
            tepe.className = 'serit-tepe'
            tepe.style.left = yuzde(w.tepe)
            iz.appendChild(tepe)
          }
        }
      }
      const f = S.farklar.find((x) => x.i === i)
      if (f && f.ms > 0) {
        const fark = document.createElement('span')
        fark.className = 'serit-fark'
        fark.dataset.yon = f.yon
        fark.dataset.ms = String(f.ms)
        const a = Math.max(0, Math.min(sure, Math.min(f.an, f.kenar)))
        const b = Math.max(0, Math.min(sure, Math.max(f.an, f.kenar)))
        fark.style.left = (a / sure) * 100 + '%'
        fark.style.width = ((b - a) / sure) * 100 + '%'
        iz.appendChild(fark)
      }
    }
    const q = S.d.cekimler[i]
    if (q) {
      const isaret = document.createElement('span')
      isaret.className = 'serit-isaret'
      isaret.dataset.gecerli = String(q.gecerli)
      isaret.style.left = yuzde(q.an)
      iz.appendChild(isaret)
    }
    // Satırın sonucu yazıyla da okunur: tepeye uzaklık ya da "Kaçtı".
    const metin = document.createElement('span')
    metin.className = 'serit-metin'
    if (acik) {
      const fark = q && q.gecerli ? tepeFarki(S.sahne, i, q.an) : null
      metin.textContent = fark ? M.serit.fark(fark.ms) : M.serit.kacti
    }
    satir.append(no, iz, metin)
    kap.appendChild(satir)
  }
  seritMetinOlc()
}

// Satır sonundaki yazı dile ve yazı boyutuna göre uzar. Sütun en geniş yazıya göre açılır, iz o kadar daralır.
// Yazı şeridin belli bir payını aşarsa alt satıra sarar. Yazı kırpılmaz ve sayfayı taşırmaz.
function seritMetinOlc() {
  const serit = $('serit')
  serit.style.removeProperty('--serit-metin-en')
  delete serit.dataset.sarili
  let en = 0
  for (const m of serit.querySelectorAll('.serit-metin')) en = Math.max(en, m.scrollWidth)
  if (en <= uzunluk('--serit-metin-en')) return
  const sinir = Math.floor($('seritSatirlar').clientWidth * sayi('serit-metin-oran'))
  if (sinir > 0 && en > sinir) {
    serit.dataset.sarili = ''
    en = sinir
  }
  serit.style.setProperty('--serit-metin-en', `${Math.ceil(en)}px`)
}

function filmKur() {
  const liste = $('filmListe')
  TUM.forEach((s, i) => {
    const li = document.createElement('li')
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'kare'
    b.dataset.kimlik = s.kimlik
    const no = document.createElement('span')
    no.className = 'dugme-metin'
    no.textContent = String(i + 1)
    const yildiz = document.createElement('span')
    yildiz.className = 'yildizlar'
    yildiz.setAttribute('aria-hidden', 'true')
    for (let k = 0; k < YILDIZ_EN_COK; k++) {
      const im = document.createElement('span')
      im.className = 'yildiz-im'
      yildiz.appendChild(im)
    }
    b.append(no, yildiz)
    b.addEventListener('click', () => basla(i))
    li.appendChild(b)
    liste.appendChild(li)
  })
}

function filmGuncelle() {
  const liste = $('filmListe')
  liste.querySelectorAll('.kare').forEach((b, i) => {
    const secili = i === S.no
    const cozuldu = kayit.cozulen[TUM[i].kimlik] === true
    const y = yildizi(i)
    if (secili) b.setAttribute('aria-current', 'true')
    else b.removeAttribute('aria-current')
    b.dataset.cozuldu = String(cozuldu)
    yildizYaz(b.querySelector('.yildizlar'), y)
    // Erişilebilir ad görünen rakamla başlar ve yıldızı söyler: "2. Geç kalan, 2 yıldız".
    b.setAttribute('aria-label', M.film.kareAd(i + 1, M.sahneAd(TUM[i].kimlik), y))
    b.title = M.sahneAd(TUM[i].kimlik)
    if (secili) {
      const sol = b.offsetLeft - liste.offsetLeft
      if (sol < liste.scrollLeft) liste.scrollLeft = sol
      else if (sol + b.offsetWidth > liste.scrollLeft + liste.clientWidth) liste.scrollLeft = sol + b.offsetWidth - liste.clientWidth
    }
  })
  filmTasma()
}

// Üç şekilden ilk "adet" tanesi dolu yıldızdır, kalanı noktadır.
function yildizYaz(kap, adet) {
  kap.querySelectorAll('.yildiz-im').forEach((im, k) => (k < adet ? (im.dataset.dolu = '') : delete im.dataset.dolu))
}

// Sonuç ekranındaki netlik satırı: bu üçlünün yıldızı ve netliği, yanında kişisel en iyi.
function netlikYaz() {
  const n = S.faz === 'bitti' ? S.netlik : null
  const y = n ? n.yildiz : 0
  yildizYaz($('netlikYildiz'), y)
  $('netlikYildiz').setAttribute('aria-label', M.netlik.yildizAd(y))
  const enIyi = n ? n.enIyi : kayit.enIyi[kimlik()] ?? 0
  yaz($('netlikMetin'), n && n.netlik > 0 ? M.netlik.sonuc(n.netlik) : M.netlik.yildizAd(0))
  yaz($('netlikEnIyi'), n && n.yeniEnIyi ? M.netlik.yeniEnIyi : enIyi > 0 ? M.netlik.enIyi(enIyi) : '')
}

/**
 * "Sıradaki" düğmesinin hedefi. Son sahnede ve 3 yıldız alınan sahnede en az yıldızlı sahneye götürür.
 * Eksik yıldızlı başka sahne yoksa sıradaki sahneye gider ve bunu açıkça yazar. Sahte hedef üretmez.
 */
function sonrakiHedef() {
  const son = S.no === TUM.length - 1
  const sirali = { no: (S.no + 1) % TUM.length, metin: son ? M.dugme.ilkSahne : M.dugme.sonraki, ek: '' }
  if (!son && yildizi(S.no) < YILDIZ_EN_COK) return sirali
  let en = -1
  TUM.forEach((_, i) => {
    if (i !== S.no && yildizi(i) < YILDIZ_EN_COK && (en < 0 || yildizi(i) < yildizi(en))) en = i
  })
  if (en >= 0) return { no: en, metin: M.sahneAd(TUM[en].kimlik), ek: M.dugme.eksikEk(yildizi(en)) }
  const toplam = depo.toplamYildiz(kayit, TUM)
  return toplam === TUM.length * YILDIZ_EN_COK ? { ...sirali, ek: M.dugme.hepsiTamam(toplam) } : sirali
}

// Şerit sığmıyorsa kenardaki ok devamı olduğunu söyler.
function filmTasma() {
  const liste = $('filmListe')
  const film = $('film')
  const isaret = (ad, acik) => (acik ? (film.dataset[ad] = '') : delete film.dataset[ad])
  isaret('sol', liste.scrollLeft > T.tuval.tasmaPayi)
  isaret('sag', liste.scrollLeft + liste.clientWidth < liste.scrollWidth - T.tuval.tasmaPayi)
}

function albumGuncelle() {
  const a = kayit.album
  const toplam = a.puanlar.reduce((x, y) => x + y, 0)
  document.querySelectorAll('#albumAc .yuva').forEach((y, i) => {
    const dolu = i < a.puanlar.length
    y.textContent = dolu ? String(a.puanlar[i]) : ''
    if (dolu) y.dataset.dolu = ''
    else delete y.dataset.dolu
  })
  $('albumAc').setAttribute('aria-label', M.album.dugmeAd(a.puanlar.length, ALBUM_BOYU, toplam))
}

function albumPencereYaz() {
  const a = kayit.album
  const liste = $('albumListe')
  liste.textContent = ''
  for (let i = 0; i < ALBUM_BOYU; i++) {
    const li = document.createElement('li')
    if (i < a.puanlar.length) {
      const sahne = TUM.find((s) => s.kimlik === a.sahneler[i])
      const sol = document.createElement('span')
      sol.textContent = `${i + 1}. ${sahne ? M.sahneAd(sahne.kimlik) : ''}`
      const sag = document.createElement('span')
      sag.textContent = M.puan(a.puanlar[i])
      li.append(sol, sag)
    } else {
      li.dataset.bos = ''
      li.textContent = M.album.bosYuva(i + 1)
    }
    liste.appendChild(li)
  }
  $('albumToplam').textContent = M.album.toplam(a.puanlar.reduce((x, y) => x + y, 0))
  $('albumRekor').textContent = kayit.rekor >= ALBUM_TAVAN ? M.album.rekorTavan(kayit.rekor) : kayit.rekor > 0 ? M.album.rekor(kayit.rekor) : M.album.rekorYok
  $('albumYildiz').textContent = M.album.yildiz(depo.toplamYildiz(kayit, TUM), TUM.length * YILDIZ_EN_COK)
  // Son fotoğraf sahne değişse de oyuncuda kalır. Buradan görülür ve gönderilir.
  const foto = sonFotoVerisi()
  $('sonFoto').hidden = !foto
  $('sonFotoDurum').textContent = ''
  if (foto) {
    $('sonFotoYazi').textContent = M.album.sonFoto(M.sahneAd(foto.sahne.kimlik))
    $('sonFotoTuval').setAttribute('aria-label', M.album.sonFotoAlt(M.sahneAd(foto.sahne.kimlik), foto.cekimler.length === 4))
    onizlemeCiz($('sonFotoTuval'), foto)
  }
}

function sonFotoVerisi() {
  const f = kayit.sonFoto
  const sahne = f && TUM.find((s) => s.kimlik === f.sahne)
  return sahne ? { sahne, cekimler: f.cekimler } : null
}

function anahtarYaz() {
  const yaz1 = (id, acik) => {
    const el = $(id)
    el.setAttribute('aria-checked', String(acik))
    el.querySelector('.anahtar-yazi').textContent = acik ? M.ayar.acik : M.ayar.kapali
  }
  yaz1('anahtarSes', kayit.ayar.ses)
  yaz1('anahtarAdim', kayit.ayar.adim)
  yaz1('anahtarTitresim', kayit.ayar.titresim && duyu.titresimVar)
  if (!duyu.titresimVar) $('anahtarTitresim').setAttribute('aria-disabled', 'true')
  $('titresimAciklama').textContent = duyu.titresimVar ? M.ayar.titresimAciklama : M.ayar.titresimYok
}

function birincilDugme() {
  if (oyunda()) return kayit.ayar.adim ? $('ilerlet') : $('tut')
  if (S.faz === 'karar') return $('al')
  return S.puan === 0 ? $('yeniden') : $('sonraki')
}

function odakDuzelt(onceki) {
  const a = document.activeElement
  const eskiKayip = onceki && onceki !== document.body && onceki.closest('#oyun') && (onceki.offsetParent === null || getComputedStyle(onceki).visibility === 'hidden')
  const bosta = (!a || a === document.body) && klavyeModu()
  if (!eskiKayip && !(bosta && S.bekleyenOdak)) return
  if (S.tus) {
    S.bekleyenOdak = true
    return
  }
  S.bekleyenOdak = false
  birincilDugme().focus({ preventScroll: true })
}

function arayuz() {
  const onceki = document.activeElement
  const adim = kayit.ayar.adim
  const oyun = oyunda()
  const bitti = S.faz === 'bitti'
  kok.dataset.faz = S.faz
  const bayrak = (ad, acik) => (acik ? (kok.dataset[ad] = '') : delete kok.dataset[ad])
  bayrak('incele', S.incele !== null)
  bayrak('bonus', S.bonus)
  bayrak('durak', S.durak)
  $('devam').hidden = !(S.durak && S.faz === 'suruyor')
  bayrak('cagri', S.faz === 'hazir' && !adim && !azSorgu.matches)
  // Ayar değişirse ipucu hazır ekranında yeniden değerlendirilir. Süren çekimde yerinde kalır.
  if (S.faz === 'hazir') ipucuKur()
  const ipucuGorunur = S.ipucuAcik && oyun && !adim && !S.bonus
  bayrak('ipucu', ipucuGorunur)
  $('birakIpucu').hidden = !ipucuGorunur

  yaz($('sahneAdi'), M.sahneAd(kimlik()))
  const tam = S.bonus ? 4 : 3
  yaz($('sayac'), M.sayac(S.d.cekimler.filter((c) => c.gecerli).length, tam))
  yaz($('durum'), durumMetni())
  tuval.setAttribute('aria-label', tekirMi() ? M.sahneTarif.tekir : M.sahneTarif.hayvan)

  $('tut').hidden = !(oyun && !adim)
  yaz($('tutMetin'), S.basili ? (S.pid === 'kilit' ? M.dugme.tutKilit : M.dugme.tutSuruyor) : S.faz === 'suruyor' ? M.dugme.tutDevam : M.dugme.tut)
  if (S.basili) $('tut').dataset.basili = ''
  else delete $('tut').dataset.basili
  $('ilerlet').hidden = $('bekle').hidden = !(oyun && adim)
  $('al').hidden = $('marti').hidden = S.faz !== 'karar'
  for (const id of ['al', 'marti']) S.kararKilit ? $(id).setAttribute('aria-disabled', 'true') : $(id).removeAttribute('aria-disabled')
  // "Yeniden çekin": akıcı modda yeri hep ayrılıdır, ilk kaçan pozdan sonra görünür.
  const kacan = kacanVar()
  $('hizli').hidden = !(oyun && !adim)
  kacan ? delete $('hizli').dataset.gizli : ($('hizli').dataset.gizli = '')
  S.hizliKilit ? $('hizli').setAttribute('aria-disabled', 'true') : $('hizli').removeAttribute('aria-disabled')
  $('yeniden').hidden = $('sonraki').hidden = !bitti
  $('yeniden').classList.toggle('dugme-birincil', S.puan === 0)
  $('sonraki').classList.toggle('dugme-birincil', S.puan !== 0)
  if (bitti) {
    const hedef = sonrakiHedef()
    yaz($('sonrakiMetin'), hedef.metin)
    yaz($('sonrakiEk'), hedef.ek)
    $('sonrakiEk').hidden = !hedef.ek
  }
  // Akıcı modda kaçan pozdan sonra aynı iş birincil sıradaki düğmededir. İkisi birlikte görünmez.
  $('bastan').hidden = !(S.faz === 'suruyor' && !S.bonus) || (kacan && !adim)
  $('gonder').hidden = !(bitti && S.puan >= 1)
  $('incele').hidden = !bitti
  $('incele').setAttribute('aria-pressed', String(S.incele !== null))
  $('kaydirici').hidden = S.incele === null
  if (S.incele !== null) $('kaydirici').setAttribute('aria-valuetext', inceleMetni())

  seritCiz()
  netlikYaz()
  filmGuncelle()
  albumGuncelle()
  saatYaz()
  odakDuzelt(onceki)
  devamYaz()
}

let sonSaat = ''
function saatYaz() {
  const metin = S.faz === 'bitti' || S.faz === 'karar' ? M.puan(S.puan) : M.kalan(Math.max(0, sureSiniri() - S.d.t))
  if (metin !== sonSaat) {
    sonSaat = metin
    $('saat').textContent = metin
  }
  $('seritAn').style.left = (Math.min(1, S.d.t / sureSiniri()) * 100).toFixed(2) + '%'
}

// --- Çizim döngüsü -----------------------------------------------------------------
function olc() {
  seritMetinOlc()
  const vizor = $('vizor')
  let v = vizor.getBoundingClientRect()
  let ur = $('ust').getBoundingClientRect()
  let sr = $('serit').getBoundingClientRect()
  // Büyük yazıda başlık ve şerit sahnenin çoğunu kaplar. O zaman sahnenin altına iner.
  const dikey = v.width >= innerWidth - 1
  const sikisik = dikey && ur.height + sr.height > v.height * sayi('sikisik-oran')
  if (sikisik !== ('sikisik' in kok.dataset)) {
    if (sikisik) kok.dataset.sikisik = ''
    else delete kok.dataset.sikisik
    v = vizor.getBoundingClientRect()
    ur = $('ust').getBoundingClientRect()
    sr = $('serit').getBoundingClientRect()
  }
  const W = Math.max(1, Math.round(v.width))
  const H = Math.max(1, Math.round(v.height))
  const dpr = Math.min(T.tuval.dprEnCok, window.devicePixelRatio || 1)
  const pw = Math.round(W * dpr)
  const ph = Math.round(H * dpr)
  if (tuval.width !== pw) tuval.width = pw
  if (tuval.height !== ph) tuval.height = ph
  const ustUste = (r) => r.left < v.right - 1 && r.right > v.left + 1 && r.top < v.bottom - 1 && r.bottom > v.top + 1
  const ust = ustUste(ur) ? Math.max(0, ur.bottom - v.top) : 0
  const alt = ustUste(sr) ? Math.max(0, v.bottom - sr.top) : 0
  S.dpr = dpr
  S.yer = yerlesimHesapla(W, H, ust, alt)
  // Kart, başlık ile süre etiketleri arasına sığar. Etiketleri örtmez.
  const pay = uzunluk('--b-4')
  vizor.style.setProperty('--kart-ust', `${Math.round(ust + pay)}px`)
  vizor.style.setProperty('--kart-boy', `${Math.max(0, Math.round(S.yer.etiketY - ust - pay * 2))}px`)
  filmTasma()
  devamYaz()
}

function sahneCiz(an) {
  ciz(cx, {
    yer: S.yer,
    dpr: S.dpr,
    sahne: S.sahne,
    dort: S.bonus || S.faz === 'karar',
    bonus: S.bonus,
    faz: S.faz,
    t: S.d.t,
    held: S.d.held,
    cekimler: S.d.cekimler,
    basili: S.basili,
    adim: kayit.ayar.adim,
    incele: S.incele,
    sus: an,
    flaslar: S.flaslar,
    az: azSorgu.matches,
    ipucu: ipucuVar(),
    kagit: false,
    // Ölçüm ve test içindir: hazır katman yerine bütün arka planı her karede baştan çizer.
    tekParca: Boolean(globalThis.__POZ_TEK_PARCA__),
  })
}

// İlk kez oynayan kişi hangi sahnede başlarsa başlasın basma ipucunu görür.
const ipucuVar = () => kayit.cekimSayisi === 0 && !kayit.ayar.adim && !S.bonus

function kare(an) {
  // Sekme gizliyken zaman, ritim ve çizim durur.
  if (!S.gizli) {
    esitle(an)
    sahneCiz(an)
    saatYaz()
    S.kareSayisi++
  }
  requestAnimationFrame(kare)
}

// --- Girdi: işaretçi, klavye, görünürlük ----------------------------------------------
for (const hedef of [tuval, $('tut')]) {
  hedef.addEventListener('pointerdown', (e) => {
    // İkinci parmak ve sağ tık çekim başlatmaz.
    if (e.button !== 0 || S.pid !== null || !oynanir()) return
    e.preventDefault()
    if (kayit.ayar.adim) return adimAt(true)
    try {
      hedef.setPointerCapture(e.pointerId)
    } catch {}
    bas('p' + e.pointerId, simdi())
  })
  for (const tur of ['pointerup', 'pointercancel', 'lostpointercapture']) hedef.addEventListener(tur, (e) => birak('p' + e.pointerId))
  hedef.addEventListener('pointermove', (e) => {
    if (S.pid !== 'p' + e.pointerId) return
    const r = hedef.getBoundingClientRect()
    const ALAN_PAYI = uzunluk('--alan-payi')
    // Alanın dışına çıkan parmak çizgiyi durdurur. Yanlışlıkla çekim olmaz.
    if (e.clientX < r.left - ALAN_PAYI || e.clientX > r.right + ALAN_PAYI || e.clientY < r.top - ALAN_PAYI || e.clientY > r.bottom + ALAN_PAYI) birak(S.pid)
  })
  hedef.addEventListener('contextmenu', (e) => e.preventDefault())
}

// Ekran okuyucu basılı tutamaz. Sanal tıklama çizgiyi kilitler, ikinci tıklama durdurur.
$('tut').addEventListener('click', (e) => {
  if (e.detail !== 0 || kayit.ayar.adim) return
  if (S.pid === 'kilit') birak('kilit')
  else bas('kilit')
})

addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  if (e.code !== 'Space' && e.code !== 'Enter') return
  if (S.tus) {
    if (e.code === S.tus) e.preventDefault()
    return
  }
  if (S.pencere) return
  const a = document.activeElement
  const govde = !a || a === document.body
  const tutta = a === $('tut')
  if (!(tutta || (govde && e.code === 'Space'))) return
  e.preventDefault()
  if (!oynanir()) return
  // Basılı kalan tuş yinelenir. Adım adım modunda da bir basış tek adımdır.
  if (e.repeat) return
  if (kayit.ayar.adim) return adimAt(true)
  bas('tus')
  if (S.pid === 'tus') S.tus = e.code
})

addEventListener('keyup', (e) => {
  if (!S.tus || e.code !== S.tus) return
  e.preventDefault()
  S.tus = null
  birak('tus')
  if (S.bekleyenOdak) {
    S.bekleyenOdak = false
    birincilDugme().focus({ preventScroll: true })
  }
})

// Uygulama arka plana geçince çekim duraklar ve kayıt yazılır. Geri gelince oyun durakta bekler.
function arkaPlanaGit() {
  esitle(simdi())
  birak()
  if (S.faz === 'suruyor' && !kayit.ayar.adim) S.durak = true
  kaydet()
}

function gorunurluk() {
  const gizli = document.hidden
  if (gizli && !S.gizli) {
    arkaPlanaGit()
    S.gizli = true
  } else if (!gizli && S.gizli) {
    S.gizli = false
    S.son = simdi()
    arayuz()
  }
}
document.addEventListener('visibilitychange', gorunurluk)
addEventListener('pagehide', () => birak())
addEventListener('blur', () => {
  birak()
  if (S.tus) S.tus = null
})

// --- Düğmeler ---------------------------------------------------------------------
$('ilerlet').addEventListener('click', () => adimAt(true))
$('bekle').addEventListener('click', () => adimAt(false))
// Düğmede basılı kalan Enter tıklamayı yineler. Bir basış tek adım olsun diye yineleme durdurulur.
for (const id of ['ilerlet', 'bekle']) {
  $(id).addEventListener('keydown', (e) => {
    if (e.repeat && (e.code === 'Enter' || e.code === 'Space')) e.preventDefault()
  })
}
$('devam').addEventListener('click', () => devamEt())
$('al').addEventListener('click', ucPuaniAl)
$('marti').addEventListener('click', martiDene)
$('hizli').addEventListener('click', hizliYeniden)
$('yeniden').addEventListener('click', () => basla(S.no))
$('bastan').addEventListener('click', () => basla(S.no, { bilerek: true }))
$('sonraki').addEventListener('click', () => basla(sonrakiHedef().no))
$('incele').addEventListener('click', inceleDegistir)
$('kaydirici').addEventListener('input', (e) => {
  if (S.incele === null) return
  S.incele = Number(e.target.value)
  e.target.setAttribute('aria-valuetext', inceleMetni())
  yaz($('durum'), durumMetni())
})

// Fotoğrafı gönderir. Sonuç bildirimde ve canlı bölgede yazar.
async function fotoGonder(dugme, veri) {
  if (S.gonderiyor || !veri) return ''
  S.gonderiyor = true
  dugme.setAttribute('aria-disabled', 'true')
  let m
  try {
    const r = await kartGonder(veri, platform)
    m = r.yol === 'paylasildi' ? M.gonder.paylasildi : r.yol === 'iptal' ? M.gonder.iptal : r.yol === 'kopya' ? M.gonder.kopyalandi : r.kopya ? M.gonder.indiKopya : M.gonder.indiBaglanti(r.url)
  } catch {
    m = M.gonder.hata
  }
  S.gonderiyor = false
  dugme.removeAttribute('aria-disabled')
  bildir(m)
  duyur(m)
  return m
}

$('gonder').addEventListener('click', () => {
  if (S.faz === 'bitti') fotoGonder($('gonder'), { sahne: S.sahne, cekimler: fotoCekimler() })
})
$('sonFotoGonder').addEventListener('click', async () => {
  $('sonFotoDurum').textContent = await fotoGonder($('sonFotoGonder'), sonFotoVerisi())
})
$('bildirimKapat').addEventListener('click', () => bildir(''))
$('bildirimEylem').addEventListener('click', () => bildirimEylemi?.())
$('filmListe').addEventListener('scroll', filmTasma, { passive: true })
for (const kap of KAYANLAR) kap.addEventListener('scroll', () => devamIsaretle(kap), { passive: true })

// Pencereler: açıkken saat durur. Kapanınca odak açan düğmeye döner.
function pencereKur(pencere, acan, kapatan, acilirken) {
  acan.addEventListener('click', () => {
    esitle(simdi())
    birak()
    S.pencere = true
    pencere.showModal()
    acilirken?.()
    devamYaz()
  })
  // close olayı gecikmeli gelir. Kapat düğmesi durumu hemen günceller.
  const kapandi = () => {
    if (pencere.open || !S.pencere) return
    S.pencere = false
    S.son = simdi()
    acan.focus({ preventScroll: true })
  }
  kapatan.addEventListener('click', () => {
    pencere.close()
    kapandi()
  })
  // Yalnız perdeye, yani kutunun dışına yapılan tıklama kapatır. Kutunun dolgusu ve boşlukları kapatmaz.
  pencere.addEventListener('click', (e) => {
    if (e.target !== pencere) return
    const r = pencere.getBoundingClientRect()
    const icinde = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    if (!icinde) pencere.close()
  })
  pencere.addEventListener('close', kapandi)
  // Geri tuşu için: açıksa kapatır ve true döner.
  return () => {
    if (!pencere.open) return false
    pencere.close()
    kapandi()
    return true
  }
}
const ayarlarKapat = pencereKur($('ayarlarPencere'), $('ayarlarAc'), $('ayarlarKapat'), anahtarYaz)
const albumKapat = pencereKur($('albumPencere'), $('albumAc'), $('albumKapat'), albumPencereYaz)

// Çıkış onayı: yalnız yerel pakette, sistem geri tuşu başka iş bulamayınca açılır. Odak güvenli seçenekte başlar.
let cikisOncesi = null
function cikisAc() {
  const p = $('cikisPencere')
  if (p.open) return
  esitle(simdi())
  birak()
  cikisOncesi = { odak: document.activeElement, pencere: S.pencere }
  S.pencere = true
  p.showModal()
  $('cikisHayir').focus({ preventScroll: true })
}
function cikisKapat() {
  const p = $('cikisPencere')
  if (!cikisOncesi) return false
  if (p.open) p.close()
  S.pencere = cikisOncesi.pencere
  S.son = simdi()
  cikisOncesi.odak?.focus?.({ preventScroll: true })
  cikisOncesi = null
  return true
}
$('cikisHayir').addEventListener('click', cikisKapat)
$('cikisEvet').addEventListener('click', () => {
  kaydet()
  cikisKapat()
  platform.cik()
})
$('cikisPencere').addEventListener('close', cikisKapat)

// Geri sırası. Son eklenen önce çalışır: çıkış penceresi, açık pencere, inceleme, süren çekim, çıkış onayı.
platform.geriEkle(() => {
  cikisAc()
  return true
})
platform.geriEkle(duraklat)
platform.geriEkle(() => {
  if (S.incele === null) return false
  inceleDegistir()
  return true
})
platform.geriEkle(() => ayarlarKapat() || albumKapat())
platform.geriEkle(cikisKapat)
platform.arkaPlanda(() => {
  arkaPlanaGit()
  arayuz()
})
platform.durumCubugu('acik')
platform.disBaglantilariBagla()

$('anahtarSes').addEventListener('click', () => {
  kayit.ayar.ses = !kayit.ayar.ses
  anahtarYaz()
  kaydet()
  if (kayit.ayar.ses) duyu.dene()
})
$('anahtarTitresim').addEventListener('click', () => {
  if (!duyu.titresimVar) return
  kayit.ayar.titresim = !kayit.ayar.titresim
  platform.titresimAyarla(kayit.ayar.titresim)
  anahtarYaz()
  kaydet()
  if (kayit.ayar.titresim) duyu.dene()
})
$('anahtarAdim').addEventListener('click', () => {
  kayit.ayar.adim = !kayit.ayar.adim
  anahtarYaz()
  kaydet()
  arayuz()
})

// --- Açılış ------------------------------------------------------------------------
function geriYukle(s) {
  const isle = (c) => ({ an: c.an, yukseklik: c.yukseklik, gecerli: c.yukseklik > 0 })
  const ana = s.ana.map(isle)
  const uclu = ana.length === 3 && ana.every((c) => c.gecerli)
  if (s.puan >= 1 && !uclu) return
  if (s.karar && uclu) {
    // Karar ekranında kapanan oturum karar ekranında açılır. Martı hakkı kaybolmaz.
    S.faz = 'karar'
    S.puan = SABITLER.PUAN_UCLU
    S.ana = ana
    S.d = { faz: 'karar', bonus: false, t: ana[2].an, held: SABITLER.HEDEFLER[2], cekimler: ana, puan: S.puan }
    S.netlik = depo.enIyiGuncelle(kayit, S.sahne, ana)
    kayit.sonuc = s
    kararKoru()
    arayuz()
    return
  }
  S.faz = 'bitti'
  S.puan = s.puan
  S.bonus = Boolean(s.bonus) && uclu
  S.ana = uclu ? ana : null
  const marti = S.bonus && s.marti ? [isle(s.marti)] : []
  const son = marti[0] ?? ana[ana.length - 1]
  S.d = { faz: 'bitti', bonus: S.bonus, t: son ? son.an : 0, held: 0, cekimler: [...ana, ...marti], puan: s.puan }
  if (S.puan === 0 || (S.bonus && S.puan === SABITLER.PUAN_MARTI_KACTI)) kayipHesapla()
  if (uclu) S.netlik = depo.enIyiGuncelle(kayit, S.sahne, ana)
  kayit.sonuc = s
  arayuz()
  if (S.puan >= 1) kartAc(0)
}

// HTML içindeki metinler çeviri dosyalarından yazılır (data-dil, data-dil-ozellik).
function metinleriYaz() {
  dil.uygula()
  document.title = `${M.oyun} · ${M.sehir}`
}

// Dil değişince ekrandaki her metin yeniden yazılır. Canvas bir sonraki karede yeni dille çizilir.
// Oyun durumu, süren çekim ve kayıt değişmez.
dil.dinle(() => {
  metinleriYaz()
  anahtarYaz()
  sonSaat = ''
  arayuz()
  if (S.kartAcik) kartYaz()
  if ($('albumPencere').open) albumPencereYaz()
  olc()
})

// Yeni sürüm hazır olunca oyun yarıda kesilmez. Oyuncu "Yenileyin" düğmesiyle kendi seçtiği anda geçer.
let guncelle = null
function guncellemeGoster() {
  if (!guncelle || S.faz === 'suruyor' || !$('bildirim').hidden) return
  const uygula = guncelle
  guncelle = null
  bildir(M.bildirim.guncelleme, () => {
    kaydet()
    uygula()
  })
  duyur(M.bildirim.guncelleme)
}

function ac() {
  metinleriYaz()
  filmKur()
  anahtarYaz()
  // Karar bekleyen albüm kapanmaz. Oyuncu kararını açılışta verir.
  if (!kayit.sonuc?.karar) kesinlestir()
  const eskiSonuc = kayit.sonuc
  const p = new URLSearchParams(location.search)
  const istenen = p.get('sahne')
  let no = 0
  const notlar = []
  // Kayıt bu sürümün bilmediği bir sürümle yazılmışsa oyuncu üstüne yazılmadan önce bir kez öğrenir.
  // Özgün kayıt ayrı anahtarda saklandı. Bu oturumun ilk kaydı sürümü bilinen değere çeker.
  if (kayitNotu === 'gelecek') notlar.push(M.bildirim.gelecekSurum)
  if (istenen !== null) {
    const i = TUM.findIndex((s) => s.kimlik === istenen)
    if (i < 0) notlar.push(M.bildirim.sahneYok)
    else {
      no = i
      const surum = p.get('surum')
      if (surum !== null && surum !== String(KURAL_SURUMU)) notlar.push(M.bildirim.eskiSurum)
    }
  } else if (kayit.sahne) {
    const i = TUM.findIndex((s) => s.kimlik === kayit.sahne)
    if (i >= 0) no = i
  }
  olc()
  dilSeciciKur($('dilYeri'), dil, { yon: 'yukari' })
  basla(no, { acilis: true })
  // Bağlantıyla açılan oturum da kaldığı yerden sürer: son sonuç aynı sahnedeyse geri gelir.
  if (eskiSonuc && eskiSonuc.sahne === kimlik()) geriYukle(eskiSonuc)
  // Karar başka bir sahnede bekliyorduysa oyuncu o karara dönemez. Üç puan kesinleşir.
  // Dolan albüm rekorla karşılaştırılır ve sonucu ekrana yazılır.
  if (S.faz !== 'karar') {
    const albumNotu = kesinlestir()
    if (albumNotu) notlar.push(albumNotu)
  }
  kaydet()
  if (notlar.length) {
    bildir(notlar.join(' '))
    duyur(notlar.join(' '))
  }

  const gozlemci = new ResizeObserver(olc)
  for (const el of [$('vizor'), $('ust'), $('serit'), document.documentElement]) gozlemci.observe(el)
  addEventListener('resize', olc)
  azSorgu.addEventListener?.('change', arayuz)
  document.fonts.ready.then(olc)
  requestAnimationFrame(kare)
  swKaydet({
    guncellemeHazir: (uygula) => {
      guncelle = uygula
      guncellemeGoster()
    },
  })
  document.body.dataset.hazir = ''
}

// Test ve hata ayıklama için salt okunur durum.
window.__POZ__ = {
  durum: () => ({
    sahne: kimlik(),
    faz: S.faz,
    bonus: S.bonus,
    t: S.d.t,
    held: S.d.held,
    basili: S.basili,
    adim: kayit.ayar.adim,
    cekimler: S.d.cekimler.map((c, i) => ({ an: c.an, gecerli: c.gecerli, sahte: i < 3 && gorunum(S.sahne, i, c.an).sahte, kademe: kademe(S.sahne, i, c.an) })),
    netlik: S.netlik ? { ...S.netlik } : null,
    enIyi: { ...kayit.enIyi },
    yildizlar: TUM.map((_, i) => yildizi(i)),
    ipucuDurum: kayit.ipucu.birakma,
    ritim: S.ritim.slice(),
    ses: duyu.olcum(),
    kare: S.kareSayisi,
    sabitKatman: sabitKatmanSayisi(),
    puan: S.puan,
    album: { puanlar: kayit.album.puanlar.slice(), kapandi: kayit.album.kapandi },
    rekor: kayit.rekor,
    kacan: S.kacan.slice(),
    incele: S.incele,
    gizli: S.gizli,
    durak: S.durak,
    dil: dil.kod,
    kartAcik: S.kartAcik,
    azHareket: azSorgu.matches,
    martiOnizleme: S.faz === 'karar' || (S.bonus && S.faz !== 'bitti'),
    yaziPx: S.yer.yaziPx,
    yerlesim: { s: S.yer.s, kz: S.yer.kz, solPx: S.yer.solPx, sagPx: S.yer.sagPx, ust: S.yer.ust, alt: S.yer.alt, yerPx: S.yer.yerPx, etiketY: S.yer.etiketY },
    olcu: cizimOlcusu(),
    ipucu: ipucuVar() && S.faz === 'hazir',
    sonFoto: kayit.sonFoto,
    ayar: { ...kayit.ayar },
  }),
  // Sistem geri tuşunun yaptığını yapar. Döner: 'islendi' | 'kaldi' | 'kucultuldu'.
  geri: () => platform.geri(),
  // Bu oturumda yedek dile düşen çeviri sayısı.
  eksikler: () => dil.eksikler.size,
}

ac()
