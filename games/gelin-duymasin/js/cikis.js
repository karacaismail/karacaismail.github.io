// Çıkış onayı. Yalnız uygulama paketinde, geri tuşu son ekranda basılınca açılır.
// Odak güvenli seçenekte başlar. Escape ve geri tuşu oyunda bırakır.
export function cikisKur({ cik }) {
  const $ = id => document.getElementById(id)
  const kutu = $('cikis'), ana = $('uygulama'), evet = $('btn-cikis-evet'), hayir = $('btn-cikis-hayir')
  let acik = false, onceki = null

  function ac() {
    if (acik) return
    acik = true
    onceki = document.activeElement
    kutu.removeAttribute('inert')
    kutu.setAttribute('data-acik', '')
    ana.setAttribute('inert', '')
    hayir.focus({ preventScroll: true })
  }

  function kapat() {
    if (!acik) return false
    acik = false
    ana.removeAttribute('inert')
    kutu.setAttribute('inert', '')
    kutu.removeAttribute('data-acik')
    if (onceki && onceki.isConnected && !onceki.hidden) onceki.focus({ preventScroll: true })
    return true
  }

  hayir.addEventListener('click', kapat)
  evet.addEventListener('click', () => { kapat(); cik() })
  kutu.addEventListener('click', e => { if (e.target === kutu) kapat() })
  kutu.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); return kapat() }
    // Odak iki düğme arasında kalır.
    if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === hayir ? evet : hayir).focus() }
  })

  return { ac, kapat, acikMi: () => acik }
}
