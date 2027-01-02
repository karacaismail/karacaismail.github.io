// Gizlilik sayfası: oyunla aynı dili ve aynı klavye modunu kullanır. Metinler kabuk/diller altındadır (20 dil).
import { T } from './tokenlar.js'
import './klavye.js'
import { dilKur } from '../kabuk/dil.mjs'

const dil = await dilKur({ tabanlar: [new URL('../kabuk/diller/', import.meta.url)], anahtar: T.depo.dilAnahtari })
dil.uygula()
const iletisim = document.getElementById('iletisim')
iletisim.textContent = dil.t('kabuk.gizlilik.iletisim', { adres: iletisim.dataset.adres })
document.title = dil.t('kabuk.gizlilik.baslik')
document.body.dataset.hazir = ''
