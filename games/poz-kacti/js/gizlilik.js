// Gizlilik sayfası. Metinler kabuğun ortak çevirilerinden gelir, 20 dilde aynı anahtarlar kullanılır.
// Dil seçimi oyunla aynı anahtardan okunur.
import { dilKur } from '../kabuk/dil.mjs'
import './klavye.js'

const dil = await dilKur({ tabanlar: [new URL('../kabuk/diller/', import.meta.url)], anahtar: 'poz-kacti.dil' })
dil.uygula()
const iletisim = document.getElementById('iletisim')
iletisim.textContent = dil.t('kabuk.gizlilik.iletisim', { adres: iletisim.dataset.adres })
document.title = `${dil.t('kabuk.gizlilik.baslik')} · Poz Kaçtı!`
document.body.dataset.hazir = ''
