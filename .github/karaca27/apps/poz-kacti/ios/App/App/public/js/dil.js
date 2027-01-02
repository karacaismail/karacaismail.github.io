// Dil: kabuğun dil modülü 20 dili yükler. Seçim sırası: adresteki ?dil=, kayıtlı seçim, cihazın dili, İngilizce.
// Seçim oyun kaydından ayrı bir anahtarda durur. Oyun kaydının şeması değişmez.
import { dilKur } from '../kabuk/dil.mjs'
import { metinBagla } from './metin.js'

export const dil = await dilKur({
  tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)],
  anahtar: 'poz-kacti.dil',
})
metinBagla(dil)
