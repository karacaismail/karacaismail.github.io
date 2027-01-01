// Salonun DOM ve SVG çizimi. Kuralı bilmez, yalnız verilen durumu gösterir.
import { EN, BOY, BOS, GEVEZE, SIR_KUPU, GELIN } from '../kural/fisilti.mjs'
import { AD, hucreAdi } from '../kural/salonlar.mjs'

const SVG_BAS = '<svg class="kisi" viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
export const ZARF = '<svg class="zarf" viewBox="0 0 28 20" aria-hidden="true" focusable="false"><rect class="zarf-govde" x="1.5" y="1.5" width="25" height="17" rx="1"/><path class="zarf-kapak" d="M2 2.5 14 11 26 2.5"/></svg>'

const AGIZ = {
  1: '<path class="cizgi" d="M42 65H58"/>',
  // Geveze: açık ağız
  2: '<ellipse class="iz" cx="50" cy="66" rx="11" ry="9"/>',
  // Sır küpü: fermuar ağız
  3: '<path class="cizgi" d="M32 65H62M37 60V70M44 60V70M51 60V70M58 60V70"/><rect class="iz" x="62" y="59" width="8" height="12" rx="2"/>'
}

function davetliSvg(tur) {
  const yan = tur === GEVEZE ? '<polygon class="govde" points="95,50 80,40 80,60"/><polygon class="govde" points="5,50 20,40 20,60"/>' : ''
  return `${SVG_BAS}
    <g class="yon-grup">
      <polygon class="govde" points="50,1 36,24 64,24"/>${yan}
      <polygon class="ok ok-on" points="50,-10 39,2 61,2"/>
      <polygon class="ok ok-sag" points="110,50 98,39 98,61"/>
      <polygon class="ok ok-sol" points="-10,50 2,39 2,61"/>
    </g>
    <circle class="govde" cx="50" cy="50" r="33"/>
    <g class="goz-kapali iz"><circle cx="39" cy="43" r="3.5"/><circle cx="61" cy="43" r="3.5"/></g>
    <g class="goz-acik"><circle class="iz" cx="39" cy="42" r="7"/><circle class="iz" cx="61" cy="42" r="7"/><circle class="goz-bebek" cx="39" cy="42" r="2.5"/><circle class="goz-bebek" cx="61" cy="42" r="2.5"/></g>
    ${AGIZ[tur]}
    <g class="zarf-isaret"><rect class="isaret-dolgu" x="2" y="78" width="26" height="18" rx="1"/><path class="isaret-cizgi" d="M3 79 15 88 27 79"/></g>
    <g class="suclu-isaret"><circle class="isaret-dolgu" cx="82" cy="18" r="15"/><rect class="isaret-koyu" x="79.5" y="7" width="5" height="13" rx="1"/><circle class="isaret-koyu" cx="82" cy="26" r="3"/></g>
  </svg>`
}

const GELIN_SVG = `${SVG_BAS}
    <path class="duvak" d="M16 50Q10 92 34 97H66Q90 92 84 50Z"/>
    <circle class="gelin-kafa" cx="50" cy="52" r="32"/>
    <polygon class="tac" points="32,27 32,5 42,15 50,2 58,15 68,5 68,27"/>
    <g class="goz-kapali gelin-iz"><circle cx="39" cy="47" r="3.5"/><circle cx="61" cy="47" r="3.5"/></g>
    <g class="goz-acik"><circle class="gelin-cizgi" cx="39" cy="46" r="6"/><circle class="gelin-cizgi" cx="61" cy="46" r="6"/><circle class="gelin-iz" cx="39" cy="46" r="2.5"/><circle class="gelin-iz" cx="61" cy="46" r="2.5"/></g>
    <path class="gelin-cizgi agiz-sakin" d="M42 64Q50 71 58 64"/>
    <ellipse class="gelin-iz agiz-sok" cx="50" cy="67" rx="7" ry="8"/>
  </svg>`

export const TUR_ADI = { 1: '', 2: 'geveze', 3: 'sır küpü' }
export const YON_ADI = ['yukarı bakıyor', 'sağa bakıyor', 'aşağı bakıyor', 'sola bakıyor']

// Salonu baştan kurar. Dönen dizi: hücre numarasına göre öğe ya da null.
export function salonuKur(kok, tur) {
  kok.textContent = ''
  const olcek = metin => {
    const e = document.createElement('span')
    e.className = 'olcek'
    e.setAttribute('aria-hidden', 'true')
    e.textContent = metin
    kok.append(e)
  }
  olcek('')
  for (const harf of 'ABCDE') olcek(harf)
  const hucreler = []
  for (let y = 0; y < BOY; y++) {
    olcek(String(y + 1))
    for (let x = 0; x < EN; x++) {
      const i = y * EN + x, t = tur[i]
      let e
      if (t === BOS) {
        e = document.createElement('div')
        e.className = 'hucre bos'
        e.setAttribute('aria-hidden', 'true')
      } else if (t === GELIN) {
        e = document.createElement('div')
        e.className = 'hucre gelin'
        e.setAttribute('role', 'img')
        e.innerHTML = GELIN_SVG
      } else {
        e = document.createElement('button')
        e.type = 'button'
        e.className = 'hucre davetli'
        e.tabIndex = -1
        e.dataset.i = i
        e.dataset.tur = t
        e.innerHTML = davetliSvg(t)
      }
      e.dataset.hucre = hucreAdi(i)
      kok.append(e)
      hucreler.push(t === BOS ? null : e)
    }
  }
  return hucreler
}

// Bir hücreyi verilen duruma getirir. Değer ve ARIA hemen güncellenir.
export function hucreCiz(e, i, g) {
  const sinif = (ad, acik) => e.classList.toggle(ad, !!acik)
  sinif('duydu', g.duydu)
  if (g.tur === GELIN) {
    e.setAttribute('aria-label', `Gelin, ${hucreAdi(i)}${g.duydu ? ', duydu' : ''}`)
    return
  }
  sinif('secili', g.secili)
  sinif('cevrildi', g.cevrildi)
  sinif('suclu', g.suclu)
  sinif('anlat-on', g.anlat.includes(0))
  sinif('anlat-sag', g.anlat.includes(1))
  sinif('anlat-sol', g.anlat.includes(3))
  e.dataset.yon = g.yon
  e.tabIndex = g.sekme ? 0 : -1
  e.setAttribute('aria-pressed', g.secili ? 'true' : 'false')
  e.style.setProperty('--aci', `${g.aci}deg`)
  const parca = [AD[i], hucreAdi(i), TUR_ADI[g.tur], YON_ADI[g.yon]]
  if (g.tur === SIR_KUPU) parca.push('çevrilmez')
  if (g.cevrildi) parca.push('çevrildi')
  if (g.duydu) parca.push('duydu')
  if (g.suclu) parca.push('suçlu')
  e.setAttribute('aria-label', parca.filter(Boolean).join(', '))
}
