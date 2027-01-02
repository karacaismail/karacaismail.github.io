// Dil seçici: işletim sisteminin açılır menüsü yerine erişilebilir özel liste.
// Kalıp: düğme + listbox. Klavye: Enter, Boşluk, oklar, Home, End, Escape, Tab ve harfle arama.
// Görünüm dil-secici.css içindedir ve bütün değerleri --ds- tokenlarından okur.
let sayac = 0
const SIMGE_OK = '<svg class="dil-secici-ok" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>'
const SIMGE_TIK = '<svg class="dil-secici-tik" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

export function dilSeciciKur(kapsayici, dil, {etiketAnahtari = 'kabuk.dil.etiket', yon = 'asagi', secildi = null} = {}) {
  const belge = kapsayici.ownerDocument
  const no = ++sayac
  const kok = belge.createElement('div')
  kok.className = 'dil-secici'
  kok.dataset.yon = yon
  kok.innerHTML = `<button type="button" class="dil-secici-dugme" aria-haspopup="listbox" aria-expanded="false" aria-controls="dilSeciciListe${no}">
<span class="dil-secici-etiket"></span><span class="dil-secici-deger"></span>${SIMGE_OK}</button>
<ul class="dil-secici-liste" id="dilSeciciListe${no}" role="listbox" tabindex="-1"></ul>`
  const dugme = kok.querySelector('button')
  const etiket = kok.querySelector('.dil-secici-etiket')
  const deger = kok.querySelector('.dil-secici-deger')
  const liste = kok.querySelector('ul')
  for (const d of dil.diller) {
    const li = belge.createElement('li')
    li.className = 'dil-secici-secenek'
    li.id = `dilSecici${no}-${d.kod}`
    li.setAttribute('role', 'option')
    li.setAttribute('lang', d.kod)
    li.setAttribute('dir', d.yon)
    li.tabIndex = -1
    li.dataset.kod = d.kod
    li.innerHTML = `<span class="dil-secici-ad"></span>${SIMGE_TIK}`
    li.firstChild.textContent = d.ad
    liste.append(li)
  }
  const secenekler = [...liste.children]
  let acik = false

  function yaz() {
    const ad = dil.t(etiketAnahtari)
    etiket.textContent = ad
    liste.setAttribute('aria-label', ad)
    const simdiki = dil.diller.find((d) => d.kod === dil.kod)
    deger.textContent = simdiki?.ad || dil.kod
    deger.setAttribute('lang', dil.kod)
    for (const li of secenekler) li.setAttribute('aria-selected', String(li.dataset.kod === dil.kod))
  }
  function odakla(li) { li?.focus({preventScroll: false}) }
  function ac() {
    if (acik) return
    acik = true
    kok.dataset.acik = ''
    dugme.setAttribute('aria-expanded', 'true')
    odakla(secenekler.find((li) => li.dataset.kod === dil.kod) || secenekler[0])
  }
  function kapat({odak = true} = {}) {
    if (!acik) return
    acik = false
    delete kok.dataset.acik
    dugme.setAttribute('aria-expanded', 'false')
    if (odak) dugme.focus()
  }
  async function sec(li) {
    const kod = li.dataset.kod
    kapat()
    if (kod !== dil.kod) {
      await dil.degistir(kod)
      secildi?.(kod)
    }
  }

  let arama = ''
  let aramaZamani = 0
  function harfleAra(harf, simdiki) {
    const an = Date.now()
    arama = an - aramaZamani > 700 ? harf : arama + harf
    aramaZamani = an
    const i = secenekler.indexOf(simdiki)
    const sirali = [...secenekler.slice(i + (arama.length === 1 ? 1 : 0)), ...secenekler.slice(0, i + (arama.length === 1 ? 1 : 0))]
    const uyan = sirali.find((li) => li.textContent.trim().toLocaleLowerCase().startsWith(arama.toLocaleLowerCase()) || li.dataset.kod.startsWith(arama.toLowerCase()))
    if (uyan) odakla(uyan)
  }

  dugme.addEventListener('click', () => (acik ? kapat() : ac()))
  dugme.addEventListener('keydown', (olay) => {
    if (olay.key === 'ArrowDown' || olay.key === 'ArrowUp') { olay.preventDefault(); ac() }
  })
  liste.addEventListener('click', (olay) => {
    const li = olay.target.closest('[role="option"]')
    if (li) sec(li)
  })
  liste.addEventListener('keydown', (olay) => {
    const li = olay.target.closest('[role="option"]')
    if (!li) return
    const i = secenekler.indexOf(li)
    const git = (hedef) => { olay.preventDefault(); odakla(secenekler[Math.max(0, Math.min(secenekler.length - 1, hedef))]) }
    if (olay.key === 'ArrowDown') git(i + 1)
    else if (olay.key === 'ArrowUp') git(i - 1)
    else if (olay.key === 'Home' || olay.key === 'PageUp') git(0)
    else if (olay.key === 'End' || olay.key === 'PageDown') git(secenekler.length - 1)
    else if (olay.key === 'Enter' || olay.key === ' ') { olay.preventDefault(); sec(li) }
    else if (olay.key === 'Escape') { olay.preventDefault(); olay.stopPropagation(); kapat() }
    else if (olay.key === 'Tab') kapat({odak: false})
    else if (olay.key.length === 1 && !olay.ctrlKey && !olay.metaKey && !olay.altKey) harfleAra(olay.key, li)
  })
  const disari = (olay) => { if (acik && !kok.contains(olay.target)) kapat({odak: false}) }
  belge.addEventListener('pointerdown', disari, true)
  kok.addEventListener('focusout', (olay) => { if (acik && olay.relatedTarget && !kok.contains(olay.relatedTarget)) kapat({odak: false}) })

  const birak = dil.dinle(yaz)
  yaz()
  kapsayici.append(kok)
  return {kok, ac, kapat, get acik() { return acik }, kaldir() { birak(); belge.removeEventListener('pointerdown', disari, true); kok.remove() }}
}
