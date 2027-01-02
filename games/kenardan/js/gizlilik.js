// Kenardan: gizlilik sayfası. Metin ortak kabuğun çevirilerinden gelir (20 dil). Sayfa veri toplamaz ve dışarı istek yollamaz.
import './klavye.js'
import { dilKur } from '../kabuk/dil.mjs'

try {
  const dil = await dilKur({ tabanlar: [new URL('../kabuk/diller/', import.meta.url)], anahtar: 'kenardan.dil' })
  dil.uygula()
  const iletisim = document.getElementById('iletisim')
  iletisim.textContent = dil.t('kabuk.gizlilik.iletisim', { adres: iletisim.dataset.adres })
  document.title = dil.t('kabuk.gizlilik.baslik')
} catch {
  document.getElementById('hata').textContent = document.querySelector('meta[name="yukleme-hatasi"]').content
}
document.body.dataset.hazir = ''
