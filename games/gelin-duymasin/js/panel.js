// Salon paneli: altı salonun listesi, toplam yıldız ve ayarlar. İşletim sistemi seçim kutusu kullanılmaz.
// Panel açıkken sayfanın kalanı etkisizdir (inert). Escape, Kapat, perde ve geri hareketi kapatır.
import { SALONLAR } from '../kural/salonlar.mjs'
import { YILDIZ_EN_COK, yildiz, toplamYildiz } from '../kural/hedefler.mjs'
import { yildizlar } from './cizim.js'
import { m, salonAdi } from './metinler.js'

const IMLEC = '<svg class="imlec" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path class="imlec-sekil" d="M2 1 11 6 2 11Z"/></svg>'
const GECMIS_IZI = 'gelin-duymasin-panel'

// api: { rekor(), salonNo(), sesAcik(), titresimAcik(), salonSec(no), sesDegistir(), titresimDegistir(), acilmadan(), paylas() }
export function panelKur(api) {
  const $ = id => document.getElementById(id)
  const panel = $('panel'), kutu = $('panel-kutu'), ana = $('uygulama'), liste = $('salon-listesi')
  const kapatDugme = $('btn-kapat'), eksik = $('btn-eksik'), ses = $('btn-ses'), titresim = $('btn-titresim')
  let acik = false, acan = null, geriBekliyor = false

  const eksikSalon = () => SALONLAR.findIndex((_, i) => { const r = api.rekor()[i]; return !r || yildiz(i, r.kisi) < YILDIZ_EN_COK })
  const anahtar = (d, durum, acikMetin, kapaliMetin) => {
    d.firstElementChild.textContent = m(durum ? acikMetin : kapaliMetin)
    d.setAttribute('aria-checked', durum ? 'true' : 'false')
  }

  // Panel açıkken sayfanın kalanı etkisizdir. Paneldeki işlerin sonucu burada duyurulur.
  const durumYaz = metin => { const e = $('panel-durum'); e.textContent = ''; e.textContent = metin }

  function guncelle() {
    const rekor = api.rekor(), simdi = api.salonNo()
    $('panel-toplam').textContent = m('toplam', { n: toplamYildiz(rekor), t: SALONLAR.length * YILDIZ_EN_COK })
    const e = eksikSalon()
    eksik.hidden = e < 0
    if (e >= 0) { eksik.dataset.salon = e; eksik.firstElementChild.textContent = m('eksikYildiz', { ad: salonAdi(e) }) }
    else $('panel-toplam').textContent += ` ${m('hepsiTamam')}`
    if (liste.children.length !== SALONLAR.length) {
      liste.innerHTML = SALONLAR.map((_, i) => `<li><button type="button" class="dugme salon-sec" data-salon="${i}"><span class="salon-sec-ad">${IMLEC}<span class="dugme-metin"></span></span><span class="yildizlar"></span><span class="salon-sec-rekor"></span></button></li>`).join('')
    }
    SALONLAR.forEach((_, i) => {
      const d = liste.children[i].firstElementChild, r = rekor[i], y = r ? yildiz(i, r.kisi) : 0
      const ad = m('salonSatiri', { sira: i + 1, ad: salonAdi(i) }), ayrinti = r ? m('rekorAyrinti', { n: r.kisi, c: r.cevirme }) : m('sonucYok')
      d.querySelector('.dugme-metin').textContent = ad
      d.querySelector('.yildizlar').innerHTML = yildizlar(y, YILDIZ_EN_COK)
      d.querySelector('.salon-sec-rekor').textContent = ayrinti
      if (i === simdi) d.setAttribute('aria-current', 'true')
      else d.removeAttribute('aria-current')
      d.setAttribute('aria-label', [ad, m('yildizEtiketi', { n: y }), ayrinti, i === simdi && m('acikSalon')].filter(Boolean).join('. '))
    })
    anahtar(ses, api.sesAcik(), 'sesAcik', 'sesKapali')
    anahtar(titresim, api.titresimAcik(), 'titresimAcik', 'titresimKapali')
  }

  // hedef: 'salon' açık salonun satırına, 'ozet' eksik yıldız düğmesine odaklanır.
  function ac(hedef = 'salon', acanDugme = document.activeElement) {
    if (acik) return
    api.acilmadan()
    acik = true
    acan = acanDugme
    guncelle()
    panel.removeAttribute('inert')
    panel.setAttribute('data-acik', '')
    ana.setAttribute('inert', '')
    durumYaz('')
    kutu.scrollTop = 0
    const ilk = hedef === 'ozet' && !eksik.hidden ? eksik : liste.querySelector('[aria-current]') || kapatDugme
    ilk.focus({ preventScroll: hedef === 'ozet' })
    try { history.pushState({ [GECMIS_IZI]: true }, '') } catch {}
  }

  // Odak ve ARIA hemen güncellenir. Kapanış hareketi bunları bekletmez.
  function kapat({ gecmisten = false, odak = acan } = {}) {
    if (!acik) return
    acik = false
    ana.removeAttribute('inert')
    panel.setAttribute('inert', '')
    panel.removeAttribute('data-acik')
    const hedef = odak && !odak.hidden && odak.isConnected ? odak : $('btn-salonlar')
    hedef.focus({ preventScroll: true })
    if (!gecmisten && history.state && history.state[GECMIS_IZI]) { geriBekliyor = true; try { history.back() } catch { geriBekliyor = false } }
  }

  // Geri hareketi (Android geri tuşu, tarayıcı geri düğmesi) paneli kapatır.
  addEventListener('popstate', () => {
    if (geriBekliyor) { geriBekliyor = false; return }
    kapat({ gecmisten: true })
  })
  // Sayfa panel açıkken yenilendiyse eski iz temizlenir.
  try { if (history.state && history.state[GECMIS_IZI]) history.replaceState(null, '') } catch {}

  const odaklanabilir = () => [...kutu.querySelectorAll('button, a[href]')].filter(e => !e.hidden)
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); return kapat() }
    const l = odaklanabilir(), n = l.indexOf(document.activeElement)
    // Odak panelde kalır: son düğmeden sonra ilk düğmeye döner.
    if (e.key === 'Tab') {
      if (e.shiftKey && n <= 0) { e.preventDefault(); l[l.length - 1].focus() }
      else if (!e.shiftKey && n === l.length - 1) { e.preventDefault(); l[0].focus() }
      return
    }
    // Ok tuşları salon satırları arasında gezer.
    const satirlar = [...liste.querySelectorAll('.salon-sec')], s = satirlar.indexOf(document.activeElement)
    if (s < 0 || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
    e.preventDefault()
    satirlar[(s + (e.key === 'ArrowDown' ? 1 : satirlar.length - 1)) % satirlar.length].focus()
  })
  panel.addEventListener('click', e => {
    if (e.target === panel) return kapat()
    const d = e.target.closest('[data-salon]')
    if (!d) return
    kapat({ odak: $('btn-salonlar') })
    api.salonSec(Number(d.dataset.salon))
  })
  kapatDugme.addEventListener('click', () => kapat())
  ses.addEventListener('click', () => { api.sesDegistir(); guncelle() })
  titresim.addEventListener('click', () => { api.titresimDegistir(); guncelle() })
  // Paylaşım: yerel pencere, tarayıcı paylaşımı ya da pano. Sonuç yazıyla bildirilir.
  $('btn-paylas').addEventListener('click', async () => {
    const sonuc = await api.paylas()
    if (sonuc === 'pano') durumYaz(m('kabuk.kopyalandi'))
    else if (sonuc === 'yok') durumYaz(m('paylasimYok'))
  })

  return { ac, kapat, guncelle, durumYaz, acikMi: () => acik }
}
