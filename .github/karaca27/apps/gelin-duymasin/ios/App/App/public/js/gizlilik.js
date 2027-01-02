// Gizlilik sayfası. Oyunla aynı dili kullanır. Metin kabuğun ortak çevirilerinden gelir.
import './klavye.js'
import { dil, m, sayfayiDoldur } from './metinler.js'

const iletisim = document.getElementById('iletisim')
function yaz() {
  sayfayiDoldur()
  iletisim.textContent = m('kabuk.gizlilik.iletisim', { adres: iletisim.dataset.adres })
  document.title = `${m('kabuk.gizlilik.baslik')}. ${m('oyun.ad')}`
}
dil.dinle(yaz)
yaz()
// Adresteki dil seçimi oyuna dönerken korunur.
document.getElementById('baglanti-oyun').setAttribute('href', `index.html${location.search}`)
document.body.dataset.hazir = ''
