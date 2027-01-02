// Metin erişimi. Bütün ekran metinleri dil tablosundan gelir.
import { TR } from './tr.mjs';

let tablo = TR;
let ceviri;
export function dilBagla(dil) { ceviri = dil; }
export const dilTablosu = () => tablo;
export function dilAyarla(yeni) { tablo = yeni || TR; }

function bul(yol) {
  let d = tablo;
  for (const parca of yol.split('.')) {
    if (d === null || d === undefined) return undefined;
    d = d[parca];
  }
  return d;
}

// t('menu.devam', { n: 3 }) -> 'Devam edin: 3. bölüm'
export function t(yol, degisken) {
  if (ceviri) return ceviri.t(yol, degisken);
  const ham = bul(yol);
  if (typeof ham !== 'string') return yol;
  if (!degisken) return ham;
  return ham.replace(/\{(\w+)\}/g, (tum, ad) => (ad in degisken ? String(degisken[ad]) : tum));
}

export const liste = (yol) => {
  const d = bul(yol);
  return Array.isArray(d) ? d.map((_,i)=>t(yol + "." + i)) : [];
};

// data-metin ve data-metin-aria taşıyan öğeleri doldurur.
export function metinleriYerlestir(kok = document) {
  for (const el of kok.querySelectorAll('[data-metin]')) el.textContent = t(el.dataset.metin);
  for (const el of kok.querySelectorAll('[data-metin-aria]')) el.setAttribute('aria-label', t(el.dataset.metinAria));
}

// 12345 ms -> '00:12,3'
export function sureMetni(ms) {
  const onda = Math.floor(Math.max(0, ms) / 100);
  const dk = Math.floor(onda / 600);
  const sn = Math.floor((onda % 600) / 10);
  return `${String(dk).padStart(2, '0')}:${String(sn).padStart(2, '0')},${onda % 10}`;
}

// HUD için saniye çözünürlüğü: '00:12'
export function saatMetni(ms) {
  const sn = Math.floor(Math.max(0, ms) / 1000);
  return `${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`;
}

// Süre hedefi: 17 -> '00:17'
export const hedefSureMetni = (sn) => saatMetni(sn * 1000);
