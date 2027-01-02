// Pota ekran metinleri. Metinler diller/<kod>.json dosyalarındadır, kaynak dil diller/tr.json dosyasıdır.
// Bu modül kabuğun dil modülünü kurar ve oyunun geri kalanına metin() ile ondalik() verir.
// Tarayıcı dışında (birim testleri) dil kurulmaz, metin() anahtarı olduğu gibi döndürür.
import { dilKur } from '../kabuk/dil.mjs';

export const dil =
  typeof document === 'undefined'
    ? null
    : await dilKur({
        tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)],
        anahtar: 'pota.dil'
      });

// Anahtarı etkin dildeki metne çevirir. Değişkenler {ad} biçimindedir. Sayılar dilin biçimiyle yazılır.
export function metin(anahtar, degiskenler = null) {
  if (!dil) return anahtar;
  return dil.t(anahtar, degiskenler || undefined);
}

// Ondalık sayıyı etkin dilin ayracıyla yazar (zincir çarpanı için).
export function ondalik(sayi, basamak = 1) {
  if (!dil) return Number(sayi).toFixed(basamak);
  return dil.sayi(Number(sayi), { minimumFractionDigits: basamak, maximumFractionDigits: basamak });
}
