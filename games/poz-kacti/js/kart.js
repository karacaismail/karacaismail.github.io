// Kartpostal: çözüm sürelerini göstermeyen temiz PNG ve paylaşım.
import { KURAL_SURUMU, SABITLER } from '../kural/kural.mjs'
import { fotografCiz } from './cizim.js'
import { R, sure, yaziTipi, oran, T } from './tokenlar.js'
import { M } from './metin.js'

// Kartpostalın ölçüleri js/tokenlar.js içindedir. Fotoğrafın en boy oranı --foto-en-boy tokenıdır.
const K = T.kart
const EN = K.en
const BOY = K.boy
const KENAR = K.kenar
const martili = (veri) => veri.cekimler.length > SABITLER.HEDEFLER.length

/** Aynı sahneyi açan bağlantı. Alt yolda da çalışır. */
export function baglanti(kimlik, taban = location.href) {
  const u = new URL(taban)
  u.search = ''
  u.hash = ''
  u.searchParams.set('sahne', kimlik)
  u.searchParams.set('surum', String(KURAL_SURUMU))
  return u.toString()
}

/** Ekrandaki kart için yalnız fotoğrafı çizer. */
export function onizlemeCiz(tuval, veri) {
  const dpr = Math.min(T.tuval.dprEnCok, window.devicePixelRatio || 1)
  const en = Math.max(K.onizlemeEnAz, Math.round(tuval.clientWidth * dpr)) || K.onizlemeYedek
  tuval.width = en
  tuval.height = Math.round(en / oran('--foto-en-boy'))
  fotografCiz(tuval.getContext('2d'), tuval.width, tuval.height, veri)
}

function kartTuvali(veri) {
  const t = document.createElement('canvas')
  t.width = EN
  t.height = BOY
  const c = t.getContext('2d')
  c.fillStyle = R.kagit
  c.fillRect(0, 0, EN, BOY)
  // Fotoğraf
  const fw = EN - KENAR * 2
  const fh = Math.round(fw / oran('--foto-en-boy'))
  const foto = document.createElement('canvas')
  foto.width = fw
  foto.height = fh
  fotografCiz(foto.getContext('2d'), fw, fh, veri)
  c.drawImage(foto, KENAR, KENAR)
  c.strokeStyle = R.kontur
  c.lineWidth = K.cerceve
  c.strokeRect(KENAR, KENAR, fw, fh)
  // Alt yazı
  const y = KENAR + fh
  c.textBaseline = 'alphabetic'
  c.textAlign = 'left'
  c.font = yaziTipi(K.markaPx, '--agirlik-siyah', true)
  c.fillStyle = R.sari
  c.fillText(M.oyun.toLocaleUpperCase('tr'), KENAR + K.markaGolge[0], y + K.markaY + K.markaGolge[1])
  c.fillStyle = R.kontur
  c.fillText(M.oyun.toLocaleUpperCase('tr'), KENAR, y + K.markaY)
  c.font = yaziTipi(K.altYaziPx, '--agirlik-orta')
  c.fillText(M.kart.altYazi(M.sahneAd(veri.sahne.kimlik)), KENAR, y + K.altYaziY)
  c.font = yaziTipi(K.aciklamaPx, '--agirlik-govde')
  c.fillText(martili(veri) ? M.kart.dort : M.kart.uc, KENAR, y + K.aciklamaY)
  // Üç renk şeridi
  const renkler = [R.mercan, R.sari, R.gecerli]
  renkler.forEach((r, i) => {
    c.fillStyle = r
    c.beginPath()
    const x = EN - KENAR - K.seritSol + i * K.seritAdim
    c.moveTo(x, y + K.aciklamaY)
    c.lineTo(x + K.seritEn, y + K.aciklamaY)
    c.lineTo(x + K.seritEn + K.seritEgim, y + K.seritUst)
    c.lineTo(x + K.seritEgim, y + K.seritUst)
    c.fill()
  })
  return t
}

export async function kartBlob(veri) {
  await document.fonts.ready
  const t = kartTuvali(veri)
  return new Promise((tamam, hata) => t.toBlob((b) => (b ? tamam(b) : hata(new Error('png'))), 'image/png'))
}

function indir(blob, ad) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = ad
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), sure('indirme'))
}

/**
 * Görseli ve bağlantıyı paylaşır. Destek yoksa görseli indirir ve bağlantıyı kopyalar.
 * Sonuç: { yol: 'paylasildi' | 'iptal' | 'indirildi', kopya, url }
 */
export async function gonder(veri, platform = null) {
  const sahneAdi = M.sahneAd(veri.sahne.kimlik)
  // Yerel pakette sayfa adresi cihazın içindedir. Paylaşılan bağlantı oyunun yayın adresidir.
  // Sistem paylaşım penceresi metni ve bağlantıyı taşır. Görsel yerel pakette gönderilmez.
  if (platform && platform.yerel) {
    const s = await platform.paylas({ baslik: M.gonder.baslik, metin: M.gonder.metin(sahneAdi), url: baglanti(veri.sahne.kimlik, T.yayin.adres) })
    if (s === 'yerel' || s === 'web') return { yol: 'paylasildi', kopya: false, url: '' }
    if (s === 'vazgecildi') return { yol: 'iptal', kopya: false, url: '' }
    if (s === 'pano') return { yol: 'kopya', kopya: true, url: '' }
    throw new Error('paylasim')
  }
  const url = baglanti(veri.sahne.kimlik)
  const ad = `poz-kacti-${veri.sahne.kimlik}.png`
  const blob = await kartBlob(veri)
  let dosya = null
  try {
    dosya = new File([blob], ad, { type: 'image/png' })
  } catch {}
  if (dosya && typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [dosya] })) {
    try {
      await navigator.share({ files: [dosya], title: M.gonder.baslik, text: M.gonder.metin(sahneAdi), url })
      return { yol: 'paylasildi', kopya: false, url }
    } catch (e) {
      if (e && e.name === 'AbortError') return { yol: 'iptal', kopya: false, url }
    }
  }
  let kopya = false
  try {
    await navigator.clipboard.writeText(url)
    kopya = true
  } catch {}
  indir(blob, ad)
  return { yol: 'indirildi', kopya, url }
}
