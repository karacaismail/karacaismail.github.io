// Kenardan: tohumlu tahta üreticisi. Saf işlevler.
import { rastgeleUret, tohumKar, durumOlustur, tahtaOku, BOS, KAZIK } from './kural.mjs';
import { planla } from './botlar.mjs';
import { BOLUMLER, PERDE_ADLARI } from './bolumler.mjs';

// p: { w, h, renk, doluluk (0-1), kazik, kume (0-1) }
// kume: bir taşın rengini dolu komşusundan alma olasılığı. Büyüdükçe öbekler büyür.
export function tahtaUret(tohum, p) {
  const rnd = rastgeleUret(tohum);
  const { w, h } = p;
  const n = w * h;
  const hucre = new Uint8Array(n);
  const karistir = (dizi) => {
    for (let i = dizi.length - 1; i > 0; i--) {
      const j = rnd.tam(i + 1);
      const t = dizi[i]; dizi[i] = dizi[j]; dizi[j] = t;
    }
    return dizi;
  };
  // Kazıklar: köşeye konmaz, iki kazık yan yana gelmez.
  let kazik = 0;
  const kose = new Set([0, w - 1, n - w, n - 1]);
  for (const i of karistir(Array.from({ length: n }, (_, k) => k))) {
    if (kazik >= (p.kazik ?? 0)) break;
    if (kose.has(i)) continue;
    const x = i % w;
    if ((x > 0 && hucre[i - 1] === KAZIK) || (x < w - 1 && hucre[i + 1] === KAZIK) ||
        (i >= w && hucre[i - w] === KAZIK) || (i < n - w && hucre[i + w] === KAZIK)) continue;
    hucre[i] = KAZIK; kazik++;
  }
  const bos = [];
  for (let i = 0; i < n; i++) if (hucre[i] === BOS) bos.push(i);
  karistir(bos);
  const adet = Math.max(2, Math.round(bos.length * p.doluluk));
  // Dengeli renk torbası.
  const torba = [];
  for (let k = 0; k < adet; k++) torba.push(1 + (k % p.renk));
  karistir(torba);
  const kume = p.kume ?? 0;
  for (let k = 0; k < adet; k++) {
    const i = bos[k];
    let renk = torba[k];
    if (kume > 0 && rnd.kesir() < kume) {
      const x = i % w;
      const komsu = [];
      if (x > 0 && hucre[i - 1] >= 1 && hucre[i - 1] <= 5) komsu.push(hucre[i - 1]);
      if (x < w - 1 && hucre[i + 1] >= 1 && hucre[i + 1] <= 5) komsu.push(hucre[i + 1]);
      if (i >= w && hucre[i - w] >= 1 && hucre[i - w] <= 5) komsu.push(hucre[i - w]);
      if (i < n - w && hucre[i + w] >= 1 && hucre[i + w] <= 5) komsu.push(hucre[i + w]);
      if (komsu.length) renk = komsu[rnd.tam(komsu.length)];
    }
    hucre[i] = renk;
  }
  return { w, h, hucre };
}

// Döndürme ve yansıma altında ortak gösterim. Aynı tahtalar aynı metni verir.
export function kanonik(tahta) {
  const { w, h, hucre } = tahta;
  const al = (x, y) => hucre[y * w + x];
  const bicimler = [];
  const yaz = (W, H, f) => {
    let s = W + 'x' + H + ':';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s += f(x, y);
    bicimler.push(s);
  };
  yaz(w, h, (x, y) => al(x, y));
  yaz(w, h, (x, y) => al(w - 1 - x, y));
  yaz(w, h, (x, y) => al(x, h - 1 - y));
  yaz(w, h, (x, y) => al(w - 1 - x, h - 1 - y));
  yaz(h, w, (x, y) => al(y, x));
  yaz(h, w, (x, y) => al(w - 1 - y, x));
  yaz(h, w, (x, y) => al(y, h - 1 - x));
  yaz(h, w, (x, y) => al(w - 1 - y, h - 1 - x));
  bicimler.sort();
  return bicimler[0];
}

// ---------- Bölüm paketi ----------

export const BOLUM_SAYISI = BOLUMLER.length;

export function bolumBilgisi(no) {
  const b = BOLUMLER[no - 1];
  if (!b || b.no !== no) throw new Error('Bölüm yok: ' + no);
  return { ...b, butce: b.usta + b.pay, perdeAdi: PERDE_ADLARI[b.perde] };
}

export function bolumTahtasi(no) {
  const b = bolumBilgisi(no);
  return b.el ? tahtaOku(b.el) : tahtaUret(b.tohum, b.p);
}

// Bölümün başlangıç durumu. Aynı numara her cihazda aynı tahtayı verir.
export function bolumDurumu(no) {
  const b = bolumBilgisi(no);
  return durumOlustur({ ...bolumTahtasi(no), fiske: b.butce, izin: b.izin, usta: b.usta, ortakAcik: b.ortakAcik });
}

// ---------- Günün tepsisi ----------

export const GUNLUK = Object.freeze({ enCokFiske: 14, pay: 4, izin: 4, enCokDeneme: 64 });
export const GUNLUK_YAPILAR = Object.freeze([
  Object.freeze({ w: 6, h: 7, renk: 4, doluluk: 0.68, kazik: 3 }),
  Object.freeze({ w: 6, h: 7, renk: 4, doluluk: 0.75, kazik: 4 }),
  Object.freeze({ w: 6, h: 7, renk: 5, doluluk: 0.72, kazik: 3 }),
]);

// İlk tahta boşaltılamazsa sonraki denemeler bu yapıyı kullanır: daha küçük, neredeyse her zaman boşaltılır, araması kısadır.
export const GUNLUK_YEDEK = Object.freeze({ w: 6, h: 6, renk: 4, doluluk: 0.65, kazik: 0 });

// tarih: yerel tarih, "YYYY-AA-GG". Saati arayüz okur, bu modül okumaz.
// Planlayan bot en çok 14 fiskede boşaltana kadar k = 0, 1, 2... denenir.
export function gunlukUret(tarih) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tarih);
  if (!m) throw new Error('Tarih "YYYY-AA-GG" biçiminde olmalı.');
  const sayi = Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
  const ilkYapi = GUNLUK_YAPILAR[tohumKar(sayi, 77) % GUNLUK_YAPILAR.length];
  let dugum = 0;
  for (let k = 0; k < GUNLUK.enCokDeneme; k++) {
    const p = k === 0 ? ilkYapi : GUNLUK_YEDEK;
    const tohum = tohumKar(sayi, k);
    const tahta = tahtaUret(tohum, p);
    const ana = durumOlustur({ ...tahta, fiske: GUNLUK.enCokFiske, ortakAcik: true });
    const plan = planla(ana, { genislik: 64, erkenDur: true });
    dugum += plan.dugum;
    if (!plan.temiz) continue;
    const usta = plan.fiske;
    const durum = durumOlustur({ ...tahta, fiske: usta + GUNLUK.pay, izin: GUNLUK.izin, usta, ortakAcik: true });
    return { tarih, tohum, k, p, usta, butce: usta + GUNLUK.pay, izin: GUNLUK.izin, durum, dugum };
  }
  throw new Error('Günün tepsisi üretilemedi: ' + tarih);
}

export { tohumKar, durumOlustur };
