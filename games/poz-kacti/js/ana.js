// Poz Kaçtı! oyun denetçisi. Kural kural.mjs içindedir ve burada yeniden yazılmaz.
// Zaman yalnız advance() ile ilerler. Kare hızı sonucu değiştirmez.
import { KURAL_SURUMU, SABITLER, MARTI, SAHNELER, EK_SAHNELER, advance, yeniDurum, martiDurumu, gorunum, pencereler, jump } from '../kural/kural.mjs'
import { ciz, yerlesimHesapla, cizimOlcusu } from './cizim.js'
import { duyuOlustur } from './ses.js'
import * as depo from './depo.js'
import { gonder as kartGonder, onizlemeCiz } from './kart.js'
import { M } from './metin.js'
import { klavyeModu } from './klavye.js'
import { sure, sayi, uzunluk, T } from './tokenlar.js'

const TUM = [...SAHNELER, ...EK_SAHNELER]
const $ = (id) => document.getElementById(id)
const simdi = () => performance.now()
// Süreler ve paylar css/tokenlar.css içindedir: --sure-karar-koruma, --sure-sonuc-gecikme, --alan-payi.
// Albüm boyu ve tuval ölçüleri js/tokenlar.js içindedir.
const ALBUM_BOYU = T.album.boy

const kayit = depo.oku()
const duyu = duyuOlustur(kayit.ayar)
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
  yer: yerlesimHesapla(1, 1, 0, 0), // ilk ölçümden önceki yer tutucu
  dpr: 1,
}

const kimlik = () => S.sahne.kimlik
const tekirMi = () => kimlik() === 'tekir'
const adi = (i) => (i === 3 ? M.adlar[3] : tekirMi() ? M.meslekler[i] : M.adlar[i])
const oyunda = () => S.faz === 'hazir' || S.faz === 'suruyor'
const oynanir = () => oyunda() && !S.gizli && !S.pencere && S.incele === null
const sureSiniri = () => (S.bonus ? SABITLER.MARTI_SURE : SABITLER.SURE)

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
function bildir(metin) {
  const kutu = $('bildirim')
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
  return yeniRekor ? M.album.dolduRekor(toplam) : M.album.doldu(toplam, kayit.rekor)
}

// --- Oyun akışı ------------------------------------------------------------------
function basla(no, { acilis = false, bilerek = false } = {}) {
  // Yarıda kalan ana çekim albümde 0 puan kalır. Karar ya da yarım martı çekimi bırakılırsa puan olduğu gibi kalır.
  const birakildi = S.faz === 'suruyor' && !S.bonus && S.albumde
  bildir('')
  // Açılışta albüm ac() içinde ele alınır. Karar bekleyen albüm burada kapanmaz.
  const albumNotu = acilis ? '' : kesinlestir()
  // "Baştan" bedelini üstünde yazar. Sahne değişince aynı bilgi ekranda da görünür.
  const okunan = [birakildi ? M.canli.birakildi : '', albumNotu].filter(Boolean).join(' ')
  const gorunen = [birakildi && !bilerek ? M.canli.birakildi : '', albumNotu].filter(Boolean).join(' ')
  S.albumde = false
  clearTimeout(S.kararSayac)
  S.kararKilit = false
  S.no = no
  S.sahne = TUM[no]
  S.faz = 'hazir'
  S.d = yeniDurum()
  S.bonus = false
  S.ana = null
  S.puan = 0
  S.basili = false
  S.pid = null
  S.incele = null
  S.flaslar = []
  S.kacan = []
  S.farklar = []
  kartKapat()
  kayit.sonuc = null
  kaydet()
  arayuz()
  if (gorunen) bildir(gorunen)
  if (okunan) duyur(okunan)
}

function bas(kaynak, an = simdi()) {
  if (!oynanir() || S.pid !== null) return
  duyu.uyandir()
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
  uygula(advance(S.d, S.sahne, SABITLER.ADIM, ilerlet))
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
  if (S.faz !== 'suruyor' || kayit.ayar.adim || S.gizli || S.pencere || !(dt > 0)) return
  uygula(advance(S.d, S.sahne, dt, S.basili))
}

function uygula(yeni) {
  const eski = S.d
  if (yeni === eski) return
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
  duyu.cekim(i, q.gecerli)
  const tam = S.bonus ? 4 : 3
  const kac = S.d.cekimler.filter((c) => c.gecerli).length
  if (q.gecerli) duyur(tekirMi() && i < 3 ? M.canli.meslek(adi(i), kac, tam) : M.canli.yakalandi(adi(i), kac, tam))
  else if (i < 3 && gorunum(S.sahne, i, q.an).sahte) duyur(M.canli.sahte(adi(i)))
  else duyur(tekirMi() && i < 3 ? M.canli.bos(adi(i)) : M.canli.kacti(adi(i)))
}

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

function sonucYaz() {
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
  const d = S.d
  let ek = ''
  if (!S.bonus) {
    kayit.cekimSayisi++
    if (d.faz === 'karar') {
      S.faz = 'karar'
      S.puan = SABITLER.PUAN_UCLU
      S.ana = d.cekimler.slice(0, 3)
      kararKoru()
      albumSon(S.puan)
      kayit.cozulen[kimlik()] = true
      kayit.sonFoto = { sahne: kimlik(), cekimler: S.ana, puan: S.puan }
      duyu.tam()
      sonucYaz()
      kaydet()
      arayuz()
      duyur(M.canli.karar + ' ' + M.canli.martiYolu)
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
  sonucYaz()
  kaydet()
  arayuz()
  if (ek) bildir(ek)
  duyur((M.canli.sonuc(durumMetni(), S.puan) + ' ' + ek).trim())
}

function ucPuaniAl() {
  if (S.faz !== 'karar' || S.kararKilit) return
  S.faz = 'bitti'
  const ek = kesinlestir()
  sonucYaz()
  kaydet()
  kartAc(0)
  arayuz()
  if (ek) bildir(ek)
  duyur((M.canli.sonuc(M.durum.tam, S.puan) + ' ' + ek).trim())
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
    $('kartYazi').textContent = M.kart.altYazi(S.sahne.ad)
    $('kartTuval').setAttribute('aria-label', M.kart.alt(S.sahne.ad, cekimler.length === 4))
    onizlemeCiz($('kartTuval'), { sahne: S.sahne, cekimler })
    duyu.baski()
  }
  if (gecikme > 0) S.kartSayac = setTimeout(ac, gecikme)
  else ac()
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
  const parca = [M.sn(t) + ' sn.']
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
  if (S.faz === 'hazir') return S.bonus ? M.durum.martiHazir : M.hazir[kimlik()]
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
    satir.append(no, iz)
    kap.appendChild(satir)
  }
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
    yildiz.className = 'kare-yildiz'
    yildiz.setAttribute('aria-hidden', 'true')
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
    if (secili) b.setAttribute('aria-current', 'true')
    else b.removeAttribute('aria-current')
    b.dataset.cozuldu = String(cozuldu)
    // Erişilebilir ad görünen rakamla başlar: "1. İlk çekim".
    b.setAttribute('aria-label', M.film.kareAd(i + 1, TUM[i].ad, cozuldu))
    b.title = TUM[i].ad
    if (secili) {
      const sol = b.offsetLeft - liste.offsetLeft
      if (sol < liste.scrollLeft) liste.scrollLeft = sol
      else if (sol + b.offsetWidth > liste.scrollLeft + liste.clientWidth) liste.scrollLeft = sol + b.offsetWidth - liste.clientWidth
    }
  })
  filmTasma()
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
  $('albumAc').setAttribute('aria-label', M.album.dugmeAd(a.puanlar.length, toplam))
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
      sol.textContent = `${i + 1}. ${sahne ? sahne.ad : ''}`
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
  $('albumRekor').textContent = kayit.rekor > 0 ? M.album.rekor(kayit.rekor) : M.album.rekorYok
  // Son fotoğraf sahne değişse de oyuncuda kalır. Buradan görülür ve gönderilir.
  const foto = sonFotoVerisi()
  $('sonFoto').hidden = !foto
  $('sonFotoDurum').textContent = ''
  if (foto) {
    $('sonFotoYazi').textContent = M.album.sonFoto(foto.sahne.ad)
    $('sonFotoTuval').setAttribute('aria-label', M.album.sonFotoAlt(foto.sahne.ad, foto.cekimler.length === 4))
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
  if (!duyu.titresimVar) {
    $('anahtarTitresim').setAttribute('aria-disabled', 'true')
    $('titresimAciklama').textContent = M.ayar.titresimYok
  }
}

function birincilDugme() {
  if (oyunda()) return kayit.ayar.adim ? $('ilerlet') : $('tut')
  if (S.faz === 'karar') return $('al')
  return S.puan === 0 ? $('yeniden') : $('sonraki')
}

function odakDuzelt(onceki) {
  const a = document.activeElement
  const eskiKayip = onceki && onceki !== document.body && onceki.closest('#oyun') && onceki.offsetParent === null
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
  bayrak('cagri', S.faz === 'hazir' && !adim && !azSorgu.matches)

  yaz($('sahneAdi'), S.sahne.ad)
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
  $('yeniden').hidden = $('sonraki').hidden = !bitti
  $('yeniden').classList.toggle('dugme-birincil', S.puan === 0)
  $('sonraki').classList.toggle('dugme-birincil', S.puan !== 0)
  yaz($('sonrakiMetin'), S.no === TUM.length - 1 ? M.dugme.ilkSahne : M.dugme.sonraki)
  $('bastan').hidden = !(S.faz === 'suruyor' && !S.bonus)
  $('gonder').hidden = !(bitti && S.puan >= 1)
  $('incele').hidden = !bitti
  $('incele').setAttribute('aria-pressed', String(S.incele !== null))
  $('kaydirici').hidden = S.incele === null
  if (S.incele !== null) $('kaydirici').setAttribute('aria-valuetext', inceleMetni())

  seritCiz()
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
  })
}

// İlk kez oynayan kişi hangi sahnede başlarsa başlasın basma ipucunu görür.
const ipucuVar = () => kayit.cekimSayisi === 0 && !kayit.ayar.adim && !S.bonus

function kare(an) {
  if (!S.gizli) {
    esitle(an)
    sahneCiz(an)
    saatYaz()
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

// Sekme arka plana geçince saat durur. Geri gelince kaldığı yerden sürer.
function gorunurluk() {
  const gizli = document.hidden
  if (gizli && !S.gizli) {
    esitle(simdi())
    birak()
    S.gizli = true
  } else if (!gizli && S.gizli) {
    S.gizli = false
    S.son = simdi()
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
$('al').addEventListener('click', ucPuaniAl)
$('marti').addEventListener('click', martiDene)
$('yeniden').addEventListener('click', () => basla(S.no))
$('bastan').addEventListener('click', () => basla(S.no, { bilerek: true }))
$('sonraki').addEventListener('click', () => basla((S.no + 1) % TUM.length))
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
    const r = await kartGonder(veri)
    m = r.yol === 'paylasildi' ? M.gonder.paylasildi : r.yol === 'iptal' ? M.gonder.iptal : r.kopya ? M.gonder.indiKopya : M.gonder.indiBaglanti(r.url)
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
}
pencereKur($('ayarlarPencere'), $('ayarlarAc'), $('ayarlarKapat'), anahtarYaz)
pencereKur($('albumPencere'), $('albumAc'), $('albumKapat'), albumPencereYaz)

$('anahtarSes').addEventListener('click', () => {
  kayit.ayar.ses = !kayit.ayar.ses
  anahtarYaz()
  kaydet()
  if (kayit.ayar.ses) duyu.dene()
})
$('anahtarTitresim').addEventListener('click', () => {
  if (!duyu.titresimVar) return
  kayit.ayar.titresim = !kayit.ayar.titresim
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
  kayit.sonuc = s
  arayuz()
  if (S.puan >= 1) kartAc(0)
}

function ac() {
  filmKur()
  anahtarYaz()
  // Karar bekleyen albüm kapanmaz. Oyuncu kararını açılışta verir.
  if (!kayit.sonuc?.karar) kesinlestir()
  const eskiSonuc = kayit.sonuc
  const p = new URLSearchParams(location.search)
  const istenen = p.get('sahne')
  let no = 0
  const notlar = []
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
    cekimler: S.d.cekimler.map((c, i) => ({ an: c.an, gecerli: c.gecerli, sahte: i < 3 && gorunum(S.sahne, i, c.an).sahte })),
    puan: S.puan,
    album: { puanlar: kayit.album.puanlar.slice(), kapandi: kayit.album.kapandi },
    rekor: kayit.rekor,
    kacan: S.kacan.slice(),
    incele: S.incele,
    gizli: S.gizli,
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
}

ac()
