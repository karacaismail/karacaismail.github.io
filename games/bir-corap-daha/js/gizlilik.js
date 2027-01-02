// Gizlilik sayfası: oyunla aynı dil seçimini kullanır. Metinler kabuğun 20 dildeki ortak metinleridir.
import './klavye.js';
import { dilKur } from '../kabuk/dil.mjs';

const dil = await dilKur({ tabanlar: [new URL('../kabuk/diller/', import.meta.url)], anahtar: 'bir-corap-daha.dil' });
dil.uygula();
const iletisim = document.getElementById('iletisim');
iletisim.textContent = dil.t('kabuk.gizlilik.iletisim', { adres: iletisim.dataset.adres });
document.body.dataset.hazir = '';
