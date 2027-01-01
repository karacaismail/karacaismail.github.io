// Yarım Duvar içerik verisi: 24 bölüm ve tarihten türeyen "Günün turu" (üç tahta).
// Sayılar bot ölçümüyle ayarlanmıştır. Ölçüm: kural/OLCUM.md.
import { metinTohumu, rastgeleUret } from './kural.mjs';

const A = 'agir', C = 'cevik';

// Her satır: toplar, taş sayısı, hedef yüzde, kesim hakkı, top hızı çarpanı.
// Eğri insana yakın "ufuklu" bota göre hedeflenir: Kat 1 yaklaşık yüzde 85, Kat 2 yüzde 70, Kat 3 yüzde 60, Kat 4 yüzde 45 geçme.
// Ustalık alanı hedefte değil, üç tuğlada ve puandadır. Ölçüm: kural/OLCUM.md.
export const BOLUMLER = [
  // Kat 1: öğrenme. Tek top, sonra çevik top, sonra iki ve üç top.
  { no: 1, kat: 1, toplar: [A], tas: 0, hedef: 45, kesim: 5, hiz: 1.0,
    ozel: { toplar: [{ tur: A, x: 12, y: 6, vx: 3, vy: -4 }], ipucu: { x: 12, y: 20, eksen: 'y' }, ipucu2: { x: 20, y: 18, eksen: 'd' } } },
  { no: 2, kat: 1, toplar: [A], tas: 0, hedef: 50, kesim: 5, hiz: 1.0,
    ozel: { toplar: [{ tur: A, x: 4.8, y: 17.5, vx: 4, vy: 3 }], ipucu: { x: 12, y: 16, eksen: 'd' } } },
  { no: 3, kat: 1, toplar: [A], tas: 0, hedef: 55, kesim: 6, hiz: 1.0 },
  { no: 4, kat: 1, toplar: [C], tas: 0, hedef: 55, kesim: 6, hiz: 1.0 },
  { no: 5, kat: 1, toplar: [A, C], tas: 0, hedef: 55, kesim: 8, hiz: 1.0 },
  { no: 6, kat: 1, toplar: [A, A, C], tas: 0, hedef: 58, kesim: 8, hiz: 1.0 },
  // Kat 2: taşlar
  { no: 7, kat: 2, toplar: [A, A, C], tas: 2, hedef: 65, kesim: 8, hiz: 1.0 },
  { no: 8, kat: 2, toplar: [A, C, C], tas: 2, hedef: 65, kesim: 8, hiz: 1.0 },
  { no: 9, kat: 2, toplar: [A, A, C], tas: 3, hedef: 67, kesim: 8, hiz: 1.0 },
  { no: 10, kat: 2, toplar: [A, C, C], tas: 3, hedef: 67, kesim: 8, hiz: 1.0 },
  { no: 11, kat: 2, toplar: [A, A, C], tas: 4, hedef: 68, kesim: 8, hiz: 1.0 },
  { no: 12, kat: 2, toplar: [A, C, C], tas: 4, hedef: 70, kesim: 8, hiz: 1.0 },
  // Kat 3: kalabalık. Dört top, dokuz kesim.
  { no: 13, kat: 3, toplar: [A, A, C, C], tas: 0, hedef: 60, kesim: 9, hiz: 1.1 },
  { no: 14, kat: 3, toplar: [A, A, C, C], tas: 1, hedef: 62, kesim: 9, hiz: 1.1 },
  { no: 15, kat: 3, toplar: [A, A, A, C], tas: 1, hedef: 64, kesim: 9, hiz: 1.1 },
  { no: 16, kat: 3, toplar: [A, C, C, C], tas: 2, hedef: 64, kesim: 9, hiz: 1.1 },
  { no: 17, kat: 3, toplar: [A, A, C, C], tas: 2, hedef: 65, kesim: 9, hiz: 1.1 },
  { no: 18, kat: 3, toplar: [A, A, C, C], tas: 3, hedef: 66, kesim: 9, hiz: 1.1 },
  // Kat 4: ustalık. Hızlı toplar, sonra beş top ve on bir kesim.
  { no: 19, kat: 4, toplar: [A, A, C, C], tas: 2, hedef: 67, kesim: 9, hiz: 1.2 },
  { no: 20, kat: 4, toplar: [A, A, C, C], tas: 3, hedef: 69, kesim: 9, hiz: 1.2 },
  { no: 21, kat: 4, toplar: [A, A, C, C, C], tas: 2, hedef: 66, kesim: 11, hiz: 1.2 },
  { no: 22, kat: 4, toplar: [A, A, A, C, C], tas: 3, hedef: 67, kesim: 11, hiz: 1.2 },
  { no: 23, kat: 4, toplar: [A, A, C, C, C], tas: 4, hedef: 67, kesim: 11, hiz: 1.2 },
  { no: 24, kat: 4, toplar: [A, A, C, C, C], tas: 4, hedef: 69, kesim: 11, hiz: 1.2 },
];

export const BOLUM_SAYISI = BOLUMLER.length;

export function bolumTohumu(no, sira = 0) { return no * 100003 + sira; }

// Kural modülüne verilecek tanım. "tohumSira" verilirse aynı ayarlarla başka bir diziliş kurulur (ölçüm için).
export function bolumTanimi(no, secenek = {}) {
  const b = BOLUMLER[no - 1];
  if (!b) throw new RangeError('Bölüm yok: ' + no);
  const sira = secenek.tohumSira ?? 0;
  const tanim = {
    mod: 'pafta', bolum: no, tohum: bolumTohumu(no, sira),
    toplar: b.toplar.map((tur) => ({ tur })), tasSayisi: b.tas,
    hedef: b.hedef, kesim: b.kesim, hizCarpani: b.hiz, rahat: !!secenek.rahat,
  };
  if (b.ozel && sira === 0) {
    tanim.toplar = b.ozel.toplar.map((t) => ({ ...t }));
    tanim.ipucu = { ...b.ozel.ipucu };
    if (b.ozel.ipucu2) tanim.ipucu2 = { ...b.ozel.ipucu2 };
  }
  return tanim;
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

// "2027-01-01" -> "1 Ocak 2027 Cuma günü"
export function tarihMetni(tarih) {
  const [y, a, g] = tarih.split('-').map(Number);
  const hafta = new Date(Date.UTC(y, a - 1, g)).getUTCDay();
  return `${g} ${AYLAR[a - 1]} ${y} ${GUNLER[hafta]} günü`;
}

// Günün turu: üç tahta. Yapı her gün aynıdır, yalnız diziliş değişir. Böylece günler adil kalır.
export const GUNLUK_TAHTALAR = [
  { toplar: [A, A, C], tas: 2, hedef: 65, kesim: 8, hiz: 1.0 },
  { toplar: [A, A, C, C], tas: 1, hedef: 62, kesim: 9, hiz: 1.1 },
  { toplar: [A, A, C, C], tas: 3, hedef: 66, kesim: 9, hiz: 1.1 },
];

export function gunlukTanimlar(tarih, secenek = {}) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) throw new RangeError('Tarih "YYYY-AA-GG" biçiminde olmalı.');
  const r = rastgeleUret(metinTohumu('yarim-duvar:' + tarih));
  return GUNLUK_TAHTALAR.map((b, i) => ({
    mod: 'gunluk', tarih, tahtaSira: i, tohum: Math.floor(r() * 2147483647) + 1,
    toplar: b.toplar.map((tur) => ({ tur })), tasSayisi: b.tas,
    hedef: b.hedef, kesim: b.kesim, hizCarpani: b.hiz, rahat: !!secenek.rahat,
  }));
}
